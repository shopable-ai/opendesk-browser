// Upgrade a verified, held Chrome session through the real import review.
// Usage: chrome-upgrade.mjs ORIGINAL_EVIDENCE NEW_EVIDENCE FORMAL_PACKAGE SHA256
// Resume without importing: append --resume UPGRADE_RECEIPT FRESH_DOCUMENTS_RECEIPT.
// Upgrade after a previous core pass: append --from-core PREVIOUS_CORE_RECEIPT.
// When skipping an uninstalled patch, also append --target-version VERSION.
// Continue an untouched final draft: append --resume-final HELD_RECEIPT DIAGNOSIS_RECEIPT.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {join, resolve} from 'node:path';
import {createChromeDriver, until} from './chrome-harness.mjs';
import {exercisePageModifier, exercisePreservedRulesUpgrade} from './chrome-scenario.mjs';
import {packageFingerprint} from '../../../scripts/verify-package.mjs';
import {SIDEBAR_TOOL_STORE, serializeSidebarToolPackage} from '../../../src/ui/sidebar-tools/package.js';

const [originalArg, evidenceArg, formalArg, expected, ...options] = process.argv.slice(2);
const [mode, upgradeReceipt, third, fourth] = options;
const resumeFinal = mode==='--resume-final';
const documentsReceipt = mode==='--resume' ? third : undefined;
const targetVersion = mode==='--from-core' && third==='--target-version' ? fourth : undefined;
assert(originalArg && evidenceArg && formalArg, 'Original evidence, new evidence, formal package, and package SHA are required');
assert(options.length===0 || ((mode==='--resume'||resumeFinal)&&options.length===3) ||
  (mode==='--from-core'&&(options.length===2 || (options.length===4&&targetVersion))),
  'Invalid held-session mode or missing receipt');
assert.match(expected ?? '', /^[a-f0-9]{64}$/);
const original = await realpath(originalArg), evidence = resolve(evidenceArg), formal = await realpath(formalArg);
const load = async (dir, name) => JSON.parse(await readFile(join(dir, name+'.json'), 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [prior, launcher, selectProbe, bytes] = await Promise.all([
  load(original,'acceptance'), load(original,'launcher-page-modifier-verified'),
  load(original,'select-typeahead-probe'), readFile(formal),
]);
const candidate = JSON.parse(bytes);
assert.equal(sha(bytes),expected,'Formal package must have the nominated hash');
assert.equal(sha(serializeSidebarToolPackage(candidate)),expected,'Formal package must be canonical');
assert.equal(candidate.id,'page-modifier');
assert.equal(prior.candidate.version,'0.1.0');
assert(prior.checks.some(check=>check.id==='OPEN_DESK_INSTALL' && check.canonicalSha256===prior.candidate.sha256));
assert(prior.held?.pid===launcher.pid && prior.held.profile===launcher.profile);
assert(selectProbe.events.some(event=>event.type==='change' && event.trusted && event.value==='all'));
assert.equal((await packageFingerprint(prior.extension)).packageHash,prior.extensionPackageHash);
const held = resumeFinal ? JSON.parse(await readFile(upgradeReceipt,'utf8')) : null;
const diagnosis = resumeFinal ? JSON.parse(await readFile(third,'utf8')) : null;
const previousCorePath = mode==='--from-core' ? upgradeReceipt : held?.previousCoreReceipt;
const previousCore = previousCorePath ? JSON.parse(await readFile(previousCorePath,'utf8')) : null;
const fromPreservedRules = previousCore?.checks.find(check=>check.id==='FINAL_SIDEBAR_AND_PC_PRESERVE_ALL_THREE_RULES');
const priorFresh = fromPreservedRules && previousCore.checks.find(check=>check.id==='FINAL_FRESH_DOCUMENTS_USE_EXISTING_CHAIN_CAPTURE_AND_EXACT_HOSTNAME')?.first;
const priorAnchor = fromPreservedRules ? {panel:previousCore.panels.at(-1)?.target, url:priorFresh?.url} :
  previousCore?.checks.find(check=>check.id==='REUSED_VERIFIED_UPDATE_AND_OWNED_ACTIVE_TAB');
const inheritedThree = fromPreservedRules ? {documentToken:priorFresh?.token, display:priorFresh?.display} :
  previousCore?.checks.find(check=>check.id==='FINAL_FRESH_RELOAD_AUTOMATIC_REPLACEMENT');
const keyboardFixtureBytes = fromPreservedRules && await readFile(new URL('./fixtures/keyboard-controls.html',import.meta.url));
if (previousCore) {
  assert.equal(previousCore.status,'CORE_PASS');
  assert.equal(previousCore.extensionId,prior.extensionId);
  assert.equal(previousCore.extensionPackageHash,prior.extensionPackageHash);
  assert.deepEqual(previousCore.profile,prior.profile);
  assert.deepEqual(previousCore.fixture,prior.fixture);
  if (inheritedThree) {
    assert.equal(previousCore.core,'PASS');
    if (fromPreservedRules) {
      assert.equal(fromPreservedRules.configUnchanged,true);
      assert.equal(fromPreservedRules.rules.length,3);
      assert(priorAnchor.panel && priorFresh?.url && priorFresh?.capture==='#42 #61');
      const priorUpgrade = previousCore.checks.find(check=>check.id==='UPGRADED_CANONICAL_FINAL_SHA_NO_HOST_GRANT_EXPANSION');
      assert.equal(priorUpgrade?.canonicalSha256,previousCore.candidate.sha256);
      assert.deepEqual(priorUpgrade.beforeGrants.permissions,priorUpgrade.afterGrants.permissions);
      assert(previousCore.input.some(input=>input.selector==='#sidebar-tool-install'&&input.trusted&&input.activation));
    } else {
      assert.equal(previousCore.checks.find(check=>check.id==='FINAL_PC_ROUTE_SEES_SIDEBAR_ADD')?.rules,3);
      assert.equal(priorAnchor?.canonicalSha256,previousCore.candidate.sha256);
      assert.equal(priorAnchor.pid,launcher.pid);
    }
    assert(inheritedThree.documentToken && inheritedThree.display==='OpenAI OpenAI / OpenAI');
  } else {
    assert(previousCore.checks.some(check=>check.id==='PANEL_CLOSED_AND_FRESH_RELOAD'));
  }
}
const predecessor = previousCore?.candidate ?? prior.candidate;
if (resumeFinal) {
  assert(previousCore && held.status==='HELD' && held.extensionId===prior.extensionId &&
    held.extensionPackageHash===prior.extensionPackageHash && held.candidate.sha256===expected);
  assert.deepEqual(held.profile,prior.profile);
  assert.deepEqual(held.fixture,prior.fixture);
  assert.equal(diagnosis.pid,launcher.pid);
  assert.equal(diagnosis.panelId,held.panels.at(-1).target.targetId);
  assert(held.checks.some(check=>check.id==='UPGRADED_CANONICAL_FINAL_SHA_NO_HOST_GRANT_EXPANSION' && check.canonicalSha256===expected));
  assert(held.checks.some(check=>check.id==='UPGRADE_PRESERVES_BOTH_PREDECESSOR_TEST_RULES'));
  assert.equal(held.input.at(-1)?.selector,'#pm-add');
  assert.equal(held.input.at(-1)?.trusted,true);
  assert(!held.input.some(input=>input.selector==='#pm-save'),'Do not replay a save with an unknown outcome');
}
if (mode!=='--resume' && !resumeFinal) {
  const patch = version => {
    assert.match(version,/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
    const parts=version.split('.').map(Number);
    assert(parts.every(Number.isSafeInteger));
    return parts;
  };
  const [major,minor,previousPatch]=patch(predecessor.version);
  assert.equal(candidate.version,targetVersion??[major,minor,previousPatch+1].join('.'),
    'The reviewed package must match the explicitly nominated target version');
  const [nextMajor,nextMinor,nextPatch]=patch(candidate.version);
  assert(nextMajor===major&&nextMinor===minor&&nextPatch>previousPatch,
    'The target must be a newer patch than the verified predecessor');
  assert(Number.isSafeInteger(candidate.pageModule.revision)&&candidate.pageModule.revision>(predecessor.revision??1),
    'The companion Page revision must advance');
}
const processLine = pid => execFileSync('/bin/ps',['-p', String(pid), '-o','pid=,ppid=,command='], {encoding:'utf8'}).trim();
const shell = processLine(launcher.pid);
assert.equal(Number(shell.split(/\s+/)[1]),launcher.launcherPid);
assert(shell.includes(launcher.executable) && shell.includes('--user-data-dir='+launcher.profile));

// Preflight is safe while another lane is still using the held browser.
if (process.env.PAGE_MODIFIER_PREFLIGHT_ONLY==='1') {
  console.log(JSON.stringify({status:'PREFLIGHT_PASS', pid:launcher.pid, extensionId:prior.extensionId,
    predecessor:{version:predecessor.version, sha256:predecessor.sha256},
    version:candidate.version, revision:candidate.pageModule.revision, sha256:expected,
    ...(keyboardFixtureBytes?{keyboardFixtureSha256:sha(keyboardFixtureBytes)}:{}),
    managedRestart:prior.held?.commands?.includes('restart-once')??false}));
  process.exit(0);
}

if (fromPreservedRules) assert.equal(formal,await realpath(new URL('../page-modifier.opendesk-tool.json',import.meta.url)),
  'The focused native upgrade accepts only the promoted formal package');
await mkdir(evidence,{mode:0o700});
const report = {status:'RUNNING', startedAt:new Date().toISOString(), production:true,
  browser:prior.browser, browserBinary:launcher.executable, extension:prior.extension,
  extensionId:prior.extensionId, extensionPackageHash:prior.extensionPackageHash,
  build:prior.build, profile:prior.profile, fixture:prior.fixture, input:[], panels:[], checks:[],
  originalReceipt:join(original,'acceptance.json'),
  ...(previousCore?{previousCoreReceipt:resolve(previousCorePath)}:{}),
  ...(resumeFinal?{resumesReceipt:resolve(upgradeReceipt),diagnosisReceipt:resolve(third)}:{}),
  candidate:{source:formal, id:candidate.id, version:candidate.version, revision:candidate.pageModule.revision, sha256:expected}};
const receipt = join(evidence,'acceptance.json');
report.core = 'NOT_TESTED';
report.persistence = {status:'NOT_TESTED', reason:prior.held?.commands?.includes('restart-once') ?
  'Only the original holder can request the single managed restart after the core smoke' :
  'The original running Node holder did not expose restart-once in its held receipt; launcher control belongs to that holder'};
if (inheritedThree) report.nativeSiteRestriction = previousCore.nativeSiteRestriction ?? {status:'NOT_TESTED',
  reason:'The inspected Chrome controls did not expose a deny-only rule for the fixture origin',
  assessment:join(resolve(previousCorePath,'..'),'native-site-access-assessment.json')};
const persist = () => writeFile(receipt,JSON.stringify(report,null,2)+'\n');
async function record(id, data) {
  report.checks.push({id,...data,at:new Date().toISOString()});
  console.log(id,JSON.stringify(data));
  await persist();
}

let driver, keyboardServer, keyboardFixture;
const installed = (d,panel) => d.read(panel,'chrome.storage.local.get('+JSON.stringify(SIDEBAR_TOOL_STORE)+')'
  +'.then(x=>(x['+JSON.stringify(SIDEBAR_TOOL_STORE)+']||[]).find(p=>p.id==="page-modifier")||null)');
const grants = (d,panel) => d.read(panel,'(async()=>({permissions:await chrome.permissions.getAll(),scripts:(await chrome.userScripts.getScripts()).map(x=>({id:x.id,matches:x.matches}))}))()');
const visible = (d,row,selector) => d.read(row,'!!document.querySelector('+JSON.stringify(selector)+')?.getClientRects().length');
const companion = (d,panel) => d.read(panel,'('+async function () {
  const known=(await indexedDB.databases()).find(db=>db.name==='opendesk-browser');
  if(!known) return null;
  const db=await new Promise((ok,fail)=>{const r=indexedDB.open(known.name,known.version);
    r.onupgradeneeded=()=>r.transaction.abort();r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
  try {
    const key='page-installed:'+JSON.stringify(['tool:'+chrome.runtime.id,'app.page-modifier']);
    const row=await new Promise((ok,fail)=>{const r=db.transaction('frameworkKV','readonly').objectStore('frameworkKV').get(key);
      r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
    return row && {revision:row.revision, nativeId:row.nativeId, nativeState:row.nativeState, sourceHash:row.sourceHash,
      owner:row.appOwner?.packageHash, status:row.authorization?.status,error:row.error};
  } finally {db.close();}
}+')()');
try {
  if (keyboardFixtureBytes) {
    keyboardServer=createServer((req,res)=>{
      if(req.method!=='GET'||req.url!=='/keyboard-controls') return res.writeHead(404).end();
      res.writeHead(200,{'content-type':'text/html;charset=utf-8','cache-control':'no-store'}).end(keyboardFixtureBytes);
    });
    keyboardServer.listen(0,'127.0.0.1');
    await once(keyboardServer,'listening');
    keyboardFixture={url:'http://127.0.0.1:'+keyboardServer.address().port+'/keyboard-controls',sha256:sha(keyboardFixtureBytes)};
  }
  driver = await createChromeDriver(launcher.endpoint,evidence,report,{pid:launcher.pid});
  const targets = await driver.targets(), panelId = prior.panels.at(-1).target.targetId;
  const exact = async (predicate, list=targets) => {
    const found=list.filter(predicate);
    assert.equal(found.length,1,'Unique target in the held isolated session');
    return driver.attach(found[0]);
  };
  const catalog = resumeFinal || inheritedThree ? null : await exact(target=>target.type==='page' && target.targetId!==panelId &&
    target.url.startsWith('chrome-extension://'+prior.extensionId+'/sidepanel.html'));
  const panel = inheritedThree ? await exact(target=>target.targetId===priorAnchor.panel) :
    resumeFinal ? await exact(target=>target.targetId===diagnosis.panelId) :
    previousCore ? await driver.openPanel(prior.extensionId,catalog) :
    await exact(target=>target.targetId===panelId);
  const nativePanel = await driver.read(panel,'chrome.runtime.getContexts({contextTypes:["SIDE_PANEL"]}).then(rows=>rows.filter(r=>r.documentUrl===location.href))');
  assert.equal(nativePanel.length,1);
  if (!previousCore || resumeFinal || inheritedThree) report.panels.push({target:panel.targetId, context:nativePanel[0]});
  const fixture = prior.fixture;
  async function exercise(host, other, initialSide, resumeDraft=false) {
    report.core = 'RUNNING';
    await exercisePageModifier({run:{driver,panel,catalog,initialSide,extensionId:prior.extensionId},fixture,record,
      inherited:{host,other,regex:!!previousCore},smoke:!!previousCore,resumeDraft});
    assert.equal(sha(await readFile(formal)),expected);
    report.core='PASS';
    report.status='CORE_PASS';
  }
  async function documentFromProof(proof, originalUrl) {
    const observed = new URL(proof.href);
    assert.equal(observed.origin+observed.pathname, originalUrl);
    const target = await exact(row=>row.targetId===proof.targetId && row.url===observed.href);
    assert.equal(await driver.read(target,'document.documentElement.dataset.documentToken'),proof.token);
    return target;
  }
  if (resumeFinal) {
    const [current, grant, owner] = await Promise.all([installed(driver,panel),grants(driver,panel),companion(driver,panel)]);
    assert.equal(sha(serializeSidebarToolPackage(current)),expected);
    assert.equal(owner?.owner,expected);
    assert.equal(owner.revision,candidate.pageModule.revision);
    assert.equal(owner.sourceHash,candidate.pageModule.sourceHash);
    assert.equal(owner.nativeState,'registered');
    assert.equal(owner.status,'active');
    assert(!owner.error && grant.scripts.some(script=>script.id===owner.nativeId));
    const proof = url=> {
      const observed = diagnosis.fixtures.find(row=>{const entry=new URL(row.url);return entry.origin+entry.pathname===url;});
      return {href:observed.url,targetId:observed.targetId,token:observed.document.token};
    };
    const host = await documentFromProof(proof(fixture.first),fixture.first);
    const other = await documentFromProof(proof(fixture.second),fixture.second);
    const expectedUrl = await driver.read(host,'location.href');
    await driver.activate(host);
    await until(()=>driver.read(panel,'chrome.tabs.query({active:true,currentWindow:true}).then(rows=>rows.length===1&&rows[0].url==='+JSON.stringify(expectedUrl)+')'),'Chrome active tab matches the owned fixture');
    const editor = await driver.sandbox(panel,'!!document.querySelector("#pm-editor")');
    await until(()=>driver.read(editor,'OpenDeskTool.request("currentPage.info",{}).then(info=>info.status==="available"&&info.url==='+JSON.stringify(expectedUrl)+')'),'the existing native side panel reports the same fixture tab');
    const draftOpen = await driver.read(editor,'!document.querySelector("#pm-editor").hidden');
    await record('REUSED_VERIFIED_UPDATE_AND_OWNED_ACTIVE_TAB',{canonicalSha256:expected,pid:launcher.pid,panel:panel.targetId,url:expectedUrl,owner,draftOpen});
    await exercise(host,other,editor,draftOpen);
  } else if (mode==='--resume') {
    const [oldReceipt, docReceipt] = await Promise.all([upgradeReceipt, documentsReceipt].map(async p=>JSON.parse(await readFile(p,'utf8'))));
    assert(oldReceipt.checks.some(check=>check.id==='UPGRADED_CANONICAL_FINAL_SHA_NO_HOST_GRANT_EXPANSION'&&check.canonicalSha256===expected));
    assert.equal(oldReceipt.extensionId,prior.extensionId);
    assert.equal(docReceipt.pid,launcher.pid);
    assert.equal(docReceipt.installed.sha256,expected);
    assert.equal(docReceipt.status,'PASS');
    assert.equal(sha(serializeSidebarToolPackage(await installed(driver,panel))),expected);
    const host = await documentFromProof(docReceipt.documents.find(row=>row.entry==='first'),fixture.first);
    const other = await documentFromProof(docReceipt.documents.find(row=>row.entry==='second'),fixture.second);
    await record('REUSED_UPGRADE_AND_FRESH_DOCUMENTS',{upgradeReceipt:resolve(upgradeReceipt), documentsReceipt:resolve(documentsReceipt), canonicalSha256:expected});
    await exercise(host, other);
  } else {
  const oldRows = priorAnchor ? targets.filter(target=>target.type==='page' && target.url===priorAnchor.url) : [];
  const oldRow = oldRows.length===1 ? oldRows[0] : null;
  const oldHost = oldRow && await driver.attach(oldRow);
  const oldToken = oldHost && await driver.read(oldHost,'document.documentElement.dataset.documentToken');
  const surviving = oldToken && oldToken===inheritedThree.documentToken ? {host:oldHost, token:oldToken, url:priorAnchor.url} : null;
  const host = previousCore ? oldHost : await exact(target=>target.type==='page' && target.url===fixture.first);
  const other = previousCore ? null : await exact(target=>target.type==='page' && target.url===fixture.second);
  if (host) await driver.activate(host);
  const before = await installed(driver,panel), beforeGrants = await grants(driver,panel);
  assert.equal(before?.version,predecessor.version);
  assert.equal(sha(serializeSidebarToolPackage(before)),predecessor.sha256);
  const beforeCompanion=await companion(driver,panel);
  assert.equal(beforeCompanion?.owner,predecessor.sha256);
  assert.equal(beforeCompanion.revision,before.pageModule.revision);
  assert.equal(beforeCompanion.sourceHash,before.pageModule.sourceHash);
  assert.equal(beforeCompanion.status,'active');
  assert.equal(beforeCompanion.nativeState,'registered');
  assert(!beforeCompanion.error && beforeGrants.scripts.some(script=>script.id===beforeCompanion.nativeId),
    'The exact installed predecessor must still be registered in Chrome');
  await record('REUSED_NATIVE_PANEL_AND_VERIFIED_PREDECESSOR', {pid:launcher.pid, profile:launcher.profile,
    extensionId:prior.extensionId, priorVersion:before.version, priorSha256:predecessor.sha256});

  const ready = '!!document.querySelector("#pm-editor") && typeof OpenDeskTool?.request==="function"';
  const openTool = async () => {
    if (!await visible(driver,panel,'#sidebar-tool-back')) {
      await driver.click(panel,'#tab-tools');
      await driver.click(panel,'#extension-center-list button[data-extension-key="app:page-modifier"]:is([data-extension-action="main"],[data-extension-action="primary"])');
    }
    return driver.sandbox(panel,ready);
  };
  const readRules = side=>driver.read(side,'OpenDeskTool.request("storage.get",{key:"rules"})');
  let beforeRules;
  if (inheritedThree) {
    assert(!resumeFinal);
    const side = await openTool();
    beforeRules = await readRules(side);
    assert.deepEqual(beforeRules.value.rules.map(rule=>rule.name),['Local apple','Ticket capture','Chained product']);
    const rules=beforeRules.value.rules.map(({id,name,order})=>({id,name,order}));
    if (fromPreservedRules) assert.deepEqual(rules,fromPreservedRules.rules);
    await record('PREDECESSOR_THREE_SAVED_RULES',{rules,
      survivingDocument:surviving ? {token:surviving.token,url:surviving.url} : null});
  }

  if (await visible(driver,panel,'#sidebar-tool-back')) {
   const oldSide = await driver.sandbox(panel,'!!document.querySelector("#pm-editor")');
   if (await visible(driver,oldSide,'#pm-editor')) {
    await driver.press(oldSide,'#pm-cancel');
    const decision=await until(async()=>{
      if (!await visible(driver,oldSide,'#pm-editor')) return 'closed';
      if (await visible(driver,panel,'#sidebar-tool-action-continue')) return 'host';
      if (await visible(driver,oldSide,'#pm-confirm[open] #pm-confirm-action')) return 'sandbox';
    },'discard only the unsaved predecessor test draft');
    if (decision==='host') await driver.click(panel,'#sidebar-tool-action-continue');
    if (decision==='sandbox') await driver.press(oldSide,'#pm-confirm-action');
    await until(async()=>!await visible(driver,oldSide,'#pm-editor'),'old test draft is closed');
   }
   await driver.click(panel,'#sidebar-tool-back');
  }

  await driver.click(panel,'#tab-tools');
  await driver.importFile(panel,formal);
  const review = await until(()=>driver.read(panel,'('+function () {
    const el = id => document.getElementById('sidebar-tool-'+id);
    return el('preview').getClientRects().length && !el('install').disabled &&
      Object.fromEntries(['preview-title','preview-version','preview-file','update-versions','install'].map(id=>[id,el(id).textContent.trim()]));
  }+')()'),'real OpenDesk same-identity update review');
  assert.equal(review['preview-title'],candidate.title);
  assert.equal(review['preview-version'],'v'+candidate.version);
  assert(review['preview-file'].includes(expected) && review['preview-file'].includes(prior.extensionId));
  assert(review['update-versions'].includes(before.version) && review['update-versions'].includes(candidate.version));
  assert.equal(review.install,'确认更新');
  assert.equal(sha(serializeSidebarToolPackage(await installed(driver,panel))),predecessor.sha256,
    'Review alone must leave the old install intact');
  await driver.screenshot(panel,'native-upgrade-review');
  await record('USER_VISIBLE_UPGRADE_REVIEW',review);
  await driver.click(panel,'#sidebar-tool-install');
  const updated = await until(async()=>{
    const observed=await installed(driver,panel);
    return observed?.version===candidate.version && observed;
  },'same-identity update installed through the review');
  assert.equal(sha(serializeSidebarToolPackage(updated)),expected);
  assert.equal(updated.pageModule.revision,candidate.pageModule.revision);
  const afterGrants=await grants(driver,panel);
  assert.deepEqual(afterGrants.permissions,beforeGrants.permissions);
  await record('UPGRADED_CANONICAL_FINAL_SHA_NO_HOST_GRANT_EXPANSION',{
    version:updated.version,revision:updated.pageModule.revision,canonicalSha256:expected,
    sourceHash:updated.pageModule.sourceHash, beforeGrants, afterGrants,
  });
  const registered = await until(async()=>{
    const [current,owner]=await Promise.all([grants(driver,panel),companion(driver,panel)]);
    if (owner?.error) throw Error(JSON.stringify(owner));
    return owner?.owner===expected&&owner.revision===candidate.pageModule.revision&&
      owner.sourceHash===candidate.pageModule.sourceHash&&owner.status==='active'&&owner.nativeState==='registered'&&
      current.scripts.some(script=>script.id===owner.nativeId)&&{...current,owner};
  }, 'Chrome registered the replacement Page bootstrap');
  assert.deepEqual(registered.permissions,beforeGrants.permissions);
  await record('REPLACEMENT_BOOTSTRAP_REGISTERED_BEFORE_NAVIGATION',registered);
  if (previousCore) {
    const nextFixture = url => {
      const next = new URL(url);
      next.searchParams.set('acceptance',expected.slice(0,12));
      return driver.tab(next.href);
    };
    if (inheritedThree) {
      report.core='RUNNING';
      const result=await exercisePreservedRulesUpgrade({driver,panel,record,openTool,readRules,beforeRules,surviving,
        fresh:()=>nextFixture(fixture.first),other:()=>nextFixture(fixture.second),keyboardFixture});
      report.oldDocumentWarning=result.oldDocumentWarning;
      assert.equal(sha(await readFile(formal)),expected);
      report.core='PASS';
      report.status='CORE_PASS';
    } else {
      await exercise(await nextFixture(fixture.first),await nextFixture(fixture.second));
    }
  } else {
  for (const target of [host,other]) {
    const oldToken = await driver.read(target,'document.documentElement.dataset.documentToken');
    await driver.send('Page.reload',{},target);
    await until(()=>driver.read(target,'!!document.documentElement.dataset.documentToken && document.documentElement.dataset.documentToken!=='+JSON.stringify(oldToken)),
      'supported fresh fixture document after an app update');
  }
  await exercise(host,other);
  }
  }
} catch(error) {
  report.status='HELD'; report.failure=error.stack;
  if (report.core==='RUNNING') report.core='FAIL';
  console.error(error);
  process.exitCode=1;
} finally {
  driver?.disconnect();
  keyboardServer?.close();
  await persist();
  console.log(receipt,report.status);
}
