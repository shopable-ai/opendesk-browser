// Serve the repo root on EGO_TEST_PORT (default 62824), bound to 127.0.0.1.
// Prepend const EGO_TEST_SPACE=<your isolated TaskSpace ID>; then pipe to ego-browser nodejs.
// Reuses p1. Finish that TaskSpace separately after collecting results.
// Optional EGO_TEST_CASES: a subset of the keys in regressions below.
const task=await taskSpace(EGO_TEST_SPACE);
const page=task.page('p1');
const port=typeof EGO_TEST_PORT==='undefined'?62824:EGO_TEST_PORT;
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Expected a local fixture port');
await page.cdp('Network.enable');
await page.cdp('Network.setCacheDisabled',{cacheDisabled:true});
const base='http://127.0.0.1:'+port+'/projects/ai-send-queue/tests/fixtures/chatgpt-remount.html';
const expected=['QUEUE_LOCAL_A','QUEUE_LOCAL_B','QUEUE_LOCAL_C'];
const originalRoute='c/fixture-remount';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const assert=(condition,message)=>{if(!condition)throw Error(message);};
const fixture=(method,arg)=>page.evaluate(([name,input])=>window.chatgptRemountFixture[name](input),[method,arg]);
const state=()=>fixture('state');
const step=ms=>fixture('step',ms);
const settle=async()=>{for(let n=0;n<6;n++)await step(n?1200:0);};
const assertClicks=(s,count)=>assert(same(s.clicks,expected.slice(0,count).map(text=>({control:'send-button',text,route:originalRoute}))),
  'Unexpected native click sequence: '+JSON.stringify(s.clicks));
const assertQueue=(s,start)=>assert(same(s.items.map(item=>item.text),expected.slice(start))&&
  same(s.visibleRows,expected.slice(start)),'Unexpected queue rows: '+JSON.stringify(s.items)+' / '+JSON.stringify(s.visibleRows));
function assertReceipts(s,count){
  assert(same(s.receipts.map(({text})=>text),expected.slice(0,count))&&
    new Set(s.receipts.map(({id})=>id)).size===count&&
    s.receipts.every(({id,route})=>route===originalRoute&&s.history.includes(id)),
    'Expected exactly these original-route receipts in the visible history: '+JSON.stringify(s.receipts));
}
function assertUnknown(s){
  assertClicks(s,1);
  assertQueue(s,0);
  assert(s.queueRoute===originalRoute&&s.flight==='unknown'&&!s.answerGate&&s.draft===''&&
    s.items[0].state==='unknown'&&s.items.slice(1).every(item=>item.state==='queued')&&
    s.unknownCue?.includes('发送结果未知'),
    'A must remain visible with an unknown result while B/C stay queued');
}

async function openAndQueue({olderTurn=false,work=false}={}){
  await page.goto(work?base+'?work=1':base);
  await page.waitForFunction(()=>!!window.chatgptRemountFixture,undefined,{timeout:5000});
  if(olderTurn)await fixture('addOlderTurn');
  const initial=await state();
  assert(initial.crownPlaced&&initial.control==='stop-button'&&initial.busy,'Fixture must start with the prior reply streaming');
  if(work)assert(initial.draft===''&&!initial.rich,'The Work suggestion and editing separator must leave the composer empty');
  for(const text of expected){
    await page.focus('[role="textbox"]');
    await page.keyboard.insertText(text);
    await page.click('button.sq-send',{label:'Add local queue item'});
    assert((await state()).draft==='','Queue crown did not clear the draft');
  }
  await settle();
  const queued=await state();
  assertClicks(queued,0);
  assertQueue(queued,0);
  assert(queued.items.every(item=>item.state==='queued'),'All items must wait for the prior reply');
  if(work)await fixture('setAttachment',true);
  await fixture('finishReply');
  await settle();
  if(work){
    const blocked=await state();
    assertClicks(blocked,0);assertQueue(blocked,0);
    assert(blocked.rich&&blocked.draft==='', 'A real attachment must still block auto-send');
    await fixture('setAttachment',false);
    await settle();
  }
  const clicked=await state();
  assertClicks(clicked,1);
  assert(clicked.flight==='await-confirm','A must wait for a native acknowledgement');
  return clicked;
}

async function remountWhileAbsent(onAbsent){
  const clicks=(await state()).clicks;
  assert(await fixture('unmountComposer'),'The old composer must be absent');
  const history=await fixture('remountHistory');
  assert(history.count>=2&&history.sameIds&&history.allReplaced,'Expected new role nodes with identical stable IDs');
  await onAbsent?.();
  await step(1200);
  assert(await fixture('mountWithoutControl'),'The new composer must initially have no native control');
  await step(1200);
  const absent=await state();
  assert(absent.control===null&&same(absent.clicks,clicks),'No native click may occur during composer or control absence');
  await fixture('showControl');
  return history.count;
}

async function fifo(remountDuringAck){
  await openAndQueue();
  const ackNodes=remountDuringAck?await remountWhileAbsent(()=>fixture('acknowledge')):0;
  if(!remountDuringAck)await fixture('acknowledge');
  await settle();
  return {ackNodes,...await finishQueue({remountReply:true,historyCount:8})};
}

async function finishQueue({firstReplyFinished=false,remountReply=false,historyCount}){
  let s=await state();
  assertClicks(s,1);
  assertQueue(s,1);
  assertReceipts(s,1);
  assert(s.answerGate&&s.busy===!firstReplyFinished&&s.flight===null,'A must be acknowledged before B is sent');

  if(!firstReplyFinished)await fixture('finishReply');
  await settle();
  s=await state();
  assertClicks(s,2);
  assert(s.flight==='await-confirm','B must wait for a native acknowledgement');
  await fixture('acknowledge');
  await settle();
  s=await state();
  assertClicks(s,2);
  assertQueue(s,2);
  assertReceipts(s,2);
  assert(s.answerGate&&s.busy,'B must hold C while its reply is busy');

  const replyNodes=remountReply?await remountWhileAbsent():0;
  if(remountReply){
    await settle();
    s=await state();
    assertClicks(s,2);
    assertQueue(s,2);
    assert(s.answerGate&&s.busy,'Replacing B’s streaming reply must not release C');
  }
  await fixture('finishReply');
  await settle();
  s=await state();
  assert(s.clicks.length===3,'C did not dispatch after the remounted reply completed');
  assertClicks(s,3);
  assert(s.flight==='await-confirm','C must wait for a native acknowledgement');
  await fixture('acknowledge');
  await step(0);
  await fixture('finishReply');
  await settle();
  s=await state();
  assertClicks(s,3);
  assertQueue(s,3);
  assertReceipts(s,3);
  assert(s.crownPlaced&&s.emptyCue&&!s.answerGate&&s.flight===null&&s.draft===''&&s.answerComplete&&
    s.history.length===historyCount&&new Set(s.history).size===historyCount,
    'Expected the visible empty queue after three distinct acknowledged turns');
  return {sends:s.clicks.map(({text})=>text),receipts:s.receipts,replyNodes,emptyCue:s.emptyCue};
}

async function noAck(){
  const before=await openAndQueue();
  const remountedNodes=await remountWhileAbsent(()=>fixture('dropAcknowledgement'));
  await step(16000);
  await settle();
  const s=await state();
  assertUnknown(s);
  assertReceipts(s,0);
  assert(s.answerComplete&&s.lastUser===expected[0]&&same(s.history,before.history),
    'Only the already visible historical match must remain');
  return {attempts:s.clicks.length,remountedNodes,states:s.items.map(({state})=>state)};
}

async function virtualizedHistory(){
  const before=await openAndQueue({olderTurn:true});
  assert(before.history.length===4,'Expected two pre-send turns');
  await fixture('keepHistoryTail',2);
  const remounted=await fixture('remountHistory');
  await step(1200);
  const waiting=await state(),overlap=waiting.history;
  assert(remounted.count===2&&remounted.sameIds&&remounted.allReplaced&&same(overlap,before.history.slice(2)),
    'Only a recreated tail with overlapping IDs should survive virtualization');
  assertClicks(waiting,1);
  assertQueue(waiting,0);
  assert(waiting.flight==='await-confirm','The retained historical match must still wait for a new receipt');
  await fixture('acknowledge');
  await settle();
  const admitted=await state();
  assertReceipts(admitted,1);
  assert(admitted.answerGate&&admitted.busy&&same(admitted.history.slice(0,2),overlap),
    'The newly admitted receipt must be recognized while the prefix is still detached');
  await fixture('restoreHistoryPrefix');
  const restored=(await state()).history;
  assert(same(restored,[...before.history.slice(0,2),...admitted.history]),
    'The older prefix must restore without replacing the active reply');
  return {before:before.history,overlap,restored,...await finishQueue({historyCount:10})};
}

async function missingAnchors(){
  const before=await openAndQueue();
  await fixture('keepHistoryTail',0);
  assert((await state()).history.length===0,'Every pre-send anchor must be detached');
  await fixture('acknowledge');
  await fixture('finishReply');
  await settle();
  const waiting=await state();
  assertClicks(waiting,1);
  assertQueue(waiting,0);
  assertReceipts(waiting,1);
  assert(waiting.flight==='await-confirm'&&!waiting.answerGate&&waiting.answerComplete&&
    waiting.lastUser===expected[0]&&waiting.history.every(id=>!before.history.includes(id)),
    'A matching new turn and a completed reply cannot confirm A without a retained anchor');
  await step(16000);
  await settle();
  const unknown=await state();
  assertUnknown(unknown);
  assert(same(unknown.history,waiting.history),'The same unanchored receipt must remain visible at timeout');
  await fixture('restoreHistoryPrefix');
  const restored=(await state()).history;
  assert(same(restored,[...before.history,...waiting.history]),'Restore the original IDs before the same receipt');
  await step(0);
  return {unanchored:waiting.history,restored,unknownReason:unknown.reason,
    ...await finishQueue({firstReplyFinished:true,historyCount:8})};
}

async function otherConversation(){
  const before=await openAndQueue();
  await fixture('openOtherConversation');
  await settle();
  const away=await state();
  assertClicks(away,1);
  assert(away.route==='c/fixture-other'&&away.queueRoute===originalRoute&&away.flight==='await-confirm'&&
    away.crownPlaced&&away.emptyCue&&away.visibleRows.length===0&&away.unknownCue===null&&away.draft===''&&
    same(away.items,before.items)&&away.lastUser===expected[0]&&away.answerComplete&&
    away.history.length===before.history.length+2&&same(away.history.slice(0,-2),before.history),
    'The other conversation must hide the queue and its matching new turn must not confirm A');
  await step(16000);
  await settle();
  const timedOut=await state();
  assertClicks(timedOut,1);
  assert(timedOut.flight==='unknown'&&timedOut.emptyCue&&timedOut.visibleRows.length===0&&timedOut.unknownCue===null,
    'The other conversation must still hide the timed-out item');
  await fixture('returnToOriginalConversation');
  await settle();
  const returned=await state();
  assertUnknown(returned);
  assertReceipts(returned,0);
  assert(returned.route===originalRoute&&same(returned.history,before.history),
    'Returning must restore the original history and queue without retrying A');
  await fixture('acknowledge');
  await settle();
  return {otherRoute:away.route,otherRows:away.visibleRows,unknownReason:returned.reason,
    ...await finishQueue({historyCount:8})};
}

const regressions={fifo:()=>fifo(true),'reply-gate':()=>fifo(false),'no-ack':noAck,
  'work-composer':async()=>{
    await openAndQueue({work:true});
    await fixture('acknowledge');await settle();
    return finishQueue({historyCount:8});
  },
  'virtualized-history':virtualizedHistory,'missing-anchors':missingAnchors,'other-conversation':otherConversation};
const cases=typeof EGO_TEST_CASES==='undefined'?Object.keys(regressions):EGO_TEST_CASES;
let failures=0;
for(const name of cases){
  try{
    assert(Object.hasOwn(regressions,name),'Unknown regression case: '+name);
    console.log(JSON.stringify({case:name,status:'PASS',...await regressions[name]()}));
  }catch(error){
    failures++;
    const snapshot=await state().catch(()=>null);
    console.log(JSON.stringify({case:name,status:'FAIL',message:error.message,state:snapshot}));
  }
}
if(failures)throw Error(failures+' ChatGPT remount regression case(s) failed');
