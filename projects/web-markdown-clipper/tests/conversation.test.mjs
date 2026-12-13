import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {captureConversation} from '../trusted/conversation.js';
import {initPageClip} from '../trusted/page.js';
import {CLIP_PROTOCOL,CLIP_SITE_STORE,changeClipGrant} from '../trusted/policy.js';
import {officialToolFixture} from '../../../tests/helpers/official-tools.mjs';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';

const url='https://chatgpt.com/c/example';
const fixture=await readFile(new URL('./fixtures/chatgpt.html',import.meta.url),'utf8');
const page=html=>new JSDOM(html,{url,pretendToBeVisual:true}).window.document;
const capture=(html,scope='all')=>captureConversation(page('<main>'+html+'</main>'),url,scope);
const user=(text,id='')=>'<div data-message-author-role="user" data-message-id="'+id+'">'+text+'</div>';
const reply=text=>'<div data-message-author-role="assistant">'+text+'</div>';

test('three capture tabs default to fragments with separate selection, quote and link controls',async()=>{
  const doc=page(await readFile(new URL('../src/index.html',import.meta.url),'utf8'));
  const tabs=[...doc.querySelectorAll('[data-clip-mode]')];
  assert.deepEqual(tabs.map(node=>node.textContent),['片段','对话','文章']);
  assert.deepEqual(tabs.filter(node=>node.getAttribute('aria-pressed')==='true'),[tabs[0]]);
  assert.equal(doc.querySelector('#clip-selection').hidden,false);
  assert.equal(doc.querySelector('#clip-quote-option').hidden,true);
  const link=doc.querySelector('#clip-make-link');
  assert.ok(doc.querySelector('.clip-actions').contains(link));
  assert.equal(link.previousElementSibling.id,'clip-source-options');
  assert.equal(link.getAttribute('aria-label'),'生成网页链接');
  assert.equal(doc.querySelector('#clip-conversation-scope'),null);
  const hint=doc.querySelector('#clip-conversation-hint');
  assert.equal(hint.textContent,'仅提取已加载消息。向上滚动加载更多。');
  assert.equal(doc.querySelector('#clip-conversation-latest'),null);
  assert.deepEqual([...doc.querySelectorAll('.clip-fetch-actions button')].map(button=>button.id),['clip-fetch','clip-selection']);
});

test('mixed ChatGPT layouts produce four ordered messages, preserving user lines, list and code',()=>{
  const doc=page(fixture),before=doc.body.innerHTML;
  const all=captureConversation(doc,url,'all');
  assert.deepEqual(all.summary,{scope:'all',rounds:2,messages:4,warning:''});
  const first=[
    '> 我有一组数字 2、1、2，怎么用 Python 去重？','> 请保留原来的顺序。','',
    '1. 用字典保留每个数字第一次出现的顺序。','',
    '\x60\x60\x60python','print(list(dict.fromkeys([2, 1, 2])))','\x60\x60\x60'
  ].join('\n');
  const second='> 如果我改成 1、2、1，输出会变吗？\n\n会。输出从 \x60[2, 1]\x60 变成 \x60[1, 2]\x60，因为这次 1 先出现。\n';
  assert.equal(all.markdown,first+'\n\n------\n\n'+second);
  const last=captureConversation(doc,url,'latest');
  assert.deepEqual(last.summary,{scope:'latest',rounds:1,messages:2,warning:''});
  assert.equal(last.markdown,second);
  assert.doesNotMatch(last.markdown,/dict|去重|第二|旧分支|重新生成|未发送/);
  assert.equal(doc.body.innerHTML,before);
});

test('ChatGPT guest messages exclude account prompts and keep the language inside the fence',()=>{
  const doc=page('<main>'+user('问题')+'<li data-message-role="assistant" data-message-complete>'+
    '<h4 data-message-attribution aria-label="ChatGPT 说："></h4>'+
    '<div data-assistant-markdown-root><p>示例：</p><div>'+
    '<span data-message-content-controls><button>复制</button></span><div><span>python</span></div>'+
    '<pre><code data-code-language="python">print(1)</code></pre></div></div>'+
    '<div data-assistant-markdown-root><p>解释</p></div>'+
    '<div data-conversation-inline-beacon-slot><section><p>登录即可获得个性化的分步指导。</p></section></div>'+
    '<div><section data-conversation-inline-beacon><div>登录即可获得更个性化的 ChatGPT 体验。</div></section></div>'+
    '<section data-conversation-ads-supplement>推荐</section></li></main>');
  const before=doc.body.innerHTML;
  const result=captureConversation(doc,url,'all');
  assert.equal(result.markdown,
    ['> 问题','','示例：','','\x60\x60\x60python','print(1)','\x60\x60\x60','','解释',''].join('\n'));
  assert.equal(result.isCurrent(),true);
  assert.equal(doc.body.innerHTML,before);
  assert.match(capture(user('Q')+reply('<p>python</p><pre><code data-code-language="python">x</code></pre>')).markdown,
    /python\n\n\x60\x60\x60python/);
});

test('an empty pending ChatGPT reply reports generation before the first token',()=>{
  const waiting=user('追问')+'<li data-message-role="assistant"><h4 data-message-attribution></h4></li>';
  for(const scope of ['all','latest'])assert.throws(()=>capture(waiting,scope),/仍在生成/);
});

test('pre-wrapped messages keep visible line breaks alongside links and in replies',()=>{
  const wrapped=body=>'<div style="white-space:pre-wrap">'+body+'</div>';
  const all=capture(user(wrapped('第一行\n参考 <a href="/help">地址</a>'))+reply(wrapped('甲\n乙')));
  assert.ok(all.markdown.includes('> 第一行  \n> 参考 [地址](https://chatgpt.com/help)'));
  assert.ok(all.markdown.endsWith('甲  \n乙\n'));
});

test('identity removes duplicated containers only, excluding hidden controls and nested role markers',()=>{
  const html='<div data-turn="user">'+user('相同','1')+'</div>'+user('相同','1')+user('相同','2')+
    '<div aria-hidden="true">'+user('隐藏')+'</div><aside>'+user('无关')+'</aside>'+
    reply('<a href="/help">参考</a><span role="button">重试</span><textarea>草稿</textarea>')+
    user('相同','3')+reply('同文')+reply('同文');
  const all=capture(html);
  assert.equal(all.summary.messages,6);
  assert.equal(all.summary.rounds,2);
  assert.equal(all.markdown,'> 相同\n\n> 相同\n\n[参考](https://chatgpt.com/help)\n\n------\n\n> 相同\n\n同文\n\n同文\n');
  assert.doesNotMatch(all.markdown,/隐藏|无关|重试|草稿/);
  assert.equal(capture(html,'latest').summary.messages,3);
  assert.throws(()=>capture(user('A','1')+user('B','1')),/不同版本/);
});

test('unpaired, loading and missing turns never borrow a previous answer',()=>{
  const pair=user('前问')+reply('前答');
  const gap='<article data-testid="conversation-turn-7"></article>';
  for(const html of [reply('无问题'),pair+user('末问'),pair+gap,pair+user('末问')+gap+reply('无法归属')]){
    assert.throws(()=>capture(html,'latest'),/无法确认/);
    const all=capture(html);
    assert.match(all.summary.warning,/缺失|未配对/);
    assert.ok(all.markdown.includes(all.summary.warning));
  }
  const discontinuous='<article data-testid="conversation-turn-1">'+user('问题')+'</article>'+
    '<article data-testid="conversation-turn-3">'+reply('回答')+'</article>';
  assert.throws(()=>capture(discontinuous,'latest'),/无法确认/);
  assert.match(capture(discontinuous).markdown,/前文缺失/);
  assert.throws(()=>capture(user('Q')+reply('<button>复制</button>'),'latest'),/未加载/);
  assert.throws(()=>captureConversation(page(fixture),'https://chatgpt.com.example.org/c/1','all'),/仅支持 ChatGPT/);
});

test('streaming and virtualized histories warn and refuse an uncertain tail',()=>{
  const html=user('问题')+reply('回答');
  const list=state=>user('问题')+'<li data-message-role="assistant" '+state+'>回答</li>';
  assert.throws(()=>capture(list(''),'latest'),/生成/);
  assert.equal(capture(list('data-message-complete'),'latest').summary.messages,2);
  for(const state of ['<form><button data-testid="stop-button">停止</button></form>','<span class="result-streaming"></span>']){
    const all=capture(html+state);
    assert.match(all.summary.warning,/生成/);
    assert.match(all.markdown,/生成/);
    assert.throws(()=>capture(html+state,'latest'),/生成/);
  }
  const doc=page('<main data-app-action-timeline-scroll>'+html+'</main>');
  Object.defineProperty(doc.querySelector('main'),'scrollHeight',{value:1200});
  assert.throws(()=>captureConversation(doc,url,'latest'),/末尾/);
  assert.match(captureConversation(doc,url,'all').summary.warning,/加载/);
});

test('a large earlier round cannot truncate the clip or block a small final pair',()=>{
  const html=user('长'.repeat(50000))+reply('答')+user('最后')+reply('结束');
  assert.throws(()=>capture(html),/超过/);
  assert.match(capture(html,'latest').markdown,/最后/);
});

test('changing visible versions inside one message invalidates a pending capture without a textContent change',()=>{
  const doc=page('<main>'+user('问题')+reply('<p>答案 A</p><p hidden>答案 B</p>')+'</main>');
  const snapshot=captureConversation(doc,url,'all');
  assert.match(snapshot.markdown,/答案 A/);
  assert.doesNotMatch(snapshot.markdown,/答案 B/);
  for(const p of doc.querySelectorAll('p'))p.hidden=!p.hidden;
  assert.equal(snapshot.isCurrent(),false);
});

async function openRelay(t,html){
  const tool=await officialToolFixture('web-markdown-clipper');
  const doc=page(html),win=doc.defaultView;
  let listener,onRead;
  const saved={[SIDEBAR_TOOL_STORE]:[tool]};
  const api={runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path,
    onMessage:{addListener(fn){listener=fn;},removeListener(){}}},
    storage:{local:{async get(){onRead?.();return saved;}}}};
  const relay=initPageClip({api,doc,win});
  t.after(()=>{relay.dispose();win.close();});
  const sender={id:'test',url:'chrome-extension://test/sidepanel.html?hostInstanceId=12345678-1234-4234-8234-123456789abc'};
  const ask=(operation='clip.conversation')=>new Promise(resolve=>listener({protocol:CLIP_PROTOCOL,
    toolId:tool.id,expectedUrl:url,operation},sender,resolve));
  const grant=allowed=>{saved[CLIP_SITE_STORE]=changeClipGrant({},tool.id,url,allowed);};
  return {doc,ask,grant,watchReads(fn){onRead=fn;}};
}

test('guest selection and article use the numbered answer list, not the outer transcript position',async t=>{
  const {doc,ask,grant}=await openRelay(t,'<main><ol data-conversation-transcript>'+
    '<li data-message-role="user">'+'第一条消息'.repeat(25)+'</li>'+
    '<li data-message-role="assistant"><h4 data-message-attribution></h4>'+
    '<div><span data-message-content-controls>复制</span><div>python</div>'+
    '<pre><code data-code-language="python">if ready:\n    print(1)</code></pre>'+
    '<ol start="4"><li>前一项</li><li><div><p>保留<strong>第五项</strong></p></div></li></ol>'+
    '<p style="display:none">隐藏文字</p></div></li></ol></main>');
  grant(true);
  const before=doc.body.innerHTML;
  const range=doc.createRange();
  range.selectNodeContents(doc.querySelector('li li p'));
  doc.defaultView.getSelection().addRange(range);
  const selection=await ask('clip.selection');
  assert.equal(selection.data.markdown,'5. 保留**第五项**\n');
  const article=await ask('clip.article');
  assert.match(article.data.markdown,/\x60\x60\x60python\nif ready:\n    print\(1\)\n\x60\x60\x60/);
  assert.match(article.data.markdown,/4\. 前一项\n5\. 保留\*\*第五项\*\*/);
  assert.doesNotMatch(article.data.markdown,/####|复制|隐藏文字/);
  assert.equal(doc.body.innerHTML,before);
});

test('page.clip checks grants before DOM access and rejects a same-URL branch change during revalidation',async t=>{
  const {doc,ask,grant,watchReads}=await openRelay(t,fixture);
  const scan=t.mock.method(doc,'querySelectorAll');
  grant(false);
  assert.match((await ask()).error,/授权/);
  assert.equal(scan.mock.callCount(),0);
  grant(true);
  assert.equal((await ask()).data.conversation.messages,4);
  assert.equal((await ask('clip.conversation.latest')).data.conversation.messages,2);
  let reads=0;
  watchReads(()=>{
    if(++reads===2)doc.querySelector('[data-content-search-unit-key="a2:assistant"]').textContent='其他分支';
  });
  const stale=await ask();
  assert.equal(stale.ok,false);
  assert.match(stale.error,/分支/);
});
