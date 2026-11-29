// Usage: node projects/page-modifier/tests/chrome-acceptance.mjs CFT EXTENSION OUT PACKAGE BUILD_RECEIPT EXPECTED_SHA256 [--persistence-only|--site-access-only]
// Pass --bootstrap-only in place of PACKAGE only to validate the isolated harness.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, mkdir, realpath, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, join, dirname, isAbsolute, relative} from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {launchChrome} from '../../../tests/framework/k5-sdk-native-launcher.mjs';
import {packageFingerprint} from '../../../scripts/verify-package.mjs';
import {SIDEBAR_TOOL_STORE, serializeSidebarToolPackage} from '../../../src/ui/sidebar-tools/package.js';
import {createChromeDriver, until} from './chrome-harness.mjs';
import {exercisePageModifier, exerciseRestartPersistence} from './chrome-scenario.mjs';
import {exerciseChromeSiteAccess} from './chrome-site-access.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const [binaryArg, extensionArg, outArg, fileArg, receiptArg, expectedSha, mode] = process.argv.slice(2);
assert(binaryArg && extensionArg && outArg && fileArg && receiptArg,
  'Usage: CFT EXTENSION OUT PACKAGE|--bootstrap-only BUILD_RECEIPT [EXPECTED_SHA256] [--persistence-only|--site-access-only]');
const bootstrapOnly = fileArg === '--bootstrap-only';
const persistenceOnly = mode === '--persistence-only';
const siteAccessOnly = mode === '--site-access-only';
assert(mode===undefined || (!bootstrapOnly&&(persistenceOnly||siteAccessOnly)), 'Unknown verification mode');
if (siteAccessOnly) assert.equal(process.platform, 'darwin', 'Site access needs the owned macOS Chrome menu');
if (!bootstrapOnly) assert.match(expectedSha ?? '', /^[a-f0-9]{64}$/, 'Pin the reviewed candidate SHA-256 before running Chrome');
const holdOnFailure = process.env.PAGE_MODIFIER_HOLD_CHROME === '1';
const holdAfterPersistence = process.env.PAGE_MODIFIER_HOLD_AFTER_PERSISTENCE === '1';
if (holdOnFailure||holdAfterPersistence) assert(process.stdin.isTTY, 'Use a managed terminal to retain and later close the isolated Chrome');
const binary = await realpath(binaryArg), extension = await realpath(extensionArg);
assert.match(binary, /Google Chrome for Testing(?:\.exe)?$/, 'Explicit CFT binary required');
const sharedOutput = await realpath(join(root, 'dist')).catch(error => {
  if (error.code === 'ENOENT') return join(root, 'dist');
  throw error;
});
const fromShared = relative(sharedOutput, extension);
assert(fromShared.startsWith('..') || isAbsolute(fromShared), 'Do not load shared repository dist');
const evidence = resolve(outArg);
await mkdir(evidence, {mode:0o700}); // Exclusive: never overwrite an existing run.
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const report = {status:'RUNNING', startedAt:new Date().toISOString(), production:true, isolatedProfile:true,
  browserBinary:binary, extension, input:[], panels:[], checks:[]};
async function save() {
  await writeFile(join(evidence, 'acceptance.json'), JSON.stringify(report, null, 2)+'\n');
}
async function record(id, evidence) {
  report.checks.push({id, ...evidence, at:new Date().toISOString()});
  console.log(id, evidence ? JSON.stringify(evidence) : '');
  await save();
}

const fixture = await readFile(new URL('./fixtures/replacement.html', import.meta.url));
const fixtures = createServer((request, response) => {
  if (!['/fixture','/fixture/route'].includes(new URL(request.url,'http://127.0.0.1').pathname)) {
    response.writeHead(404).end(); return;
  }
  response.writeHead(200, {'content-type':'text/html;charset=utf-8','cache-control':'no-store'}).end(fixture);
});
let browser, driver;
let heldRestartRequested = false;

async function observeNative(panel) {
  return driver.read(panel, '('+async function () {
    const permissions = await chrome.permissions.getAll();
    let userScripts;
    try { userScripts = {available:true, registered:(await chrome.userScripts.getScripts()).map(row=>row.id)}; }
    catch (error) { userScripts = {available:false, reason:String(error?.message||error)}; }
    return {permissions, userScripts};
  }+')()');
}
async function connectRun(dir=evidence, receipt=report) {
  driver = await createChromeDriver(browser.endpoint, dir, receipt, {pid:browser.metadata.pid});
  const version = await driver.send('Browser.getVersion');
  assert(!/HeadlessChrome/i.test(version.product+version.userAgent));
  const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
  const sw = await until(async () => (await driver.targets()).find(item=>item.type==='service_worker' &&
    item.url.startsWith('chrome-extension://') && new URL(item.url).pathname==='/'+manifest.background.service_worker),
  'Chrome loaded the snapshot service worker');
  const extensionId = new URL(sw.url).host;
  const catalog = await driver.tab('chrome-extension://'+extensionId+'/sidepanel.html');
  const panel = await driver.openPanel(extensionId, catalog);
  return {driver, version, extensionId, catalog, panel};
}

const toggle = ['extensions-manager', 'extensions-detail-view', '#allow-user-scripts', 'cr-toggle#crToggle'];
const details = 'document.querySelector("extensions-manager")?.shadowRoot?.querySelector("extensions-detail-view")';
const toggleRead = '(' + details + ')?.shadowRoot?.querySelector("#allow-user-scripts")?.shadowRoot?.querySelector("cr-toggle#crToggle")';
async function allowUserScripts(run) {
  const before = await observeNative(run.panel);
  assert.equal(before.userScripts.available, false, 'Fresh profile should have user scripts withheld');
  const settings = await driver.tab('chrome://extensions/?id='+run.extensionId);
  await driver.activate(settings);
  await until(()=>driver.read(settings, '('+details+')?.data?.id==='+JSON.stringify(run.extensionId)+'&&!!('+toggleRead+')'),
    'Chrome original Allow user scripts switch for this loaded extension');
  assert.equal(await driver.read(settings, '('+toggleRead+').checked'), false);
  await driver.click(settings, toggle);
  await until(()=>driver.read(settings, '('+toggleRead+').checked===true'), 'Chrome User Scripts switch is on');
  await driver.screenshot(settings, 'chrome-user-scripts-on');
  const after = await until(async()=>{
    const check = await observeNative(run.panel);
    return check.userScripts.available ? check : null;
  }, 'native chrome.userScripts.getScripts() succeeds');
  assert.deepEqual(after.permissions, before.permissions, 'User Scripts switch did not expand host origins');
  await driver.closeTab(settings);
  await record('CHROME_USER_SCRIPTS_CONSENT', {before, after});
}

const nativePackage = (run) => driver.read(run.panel, 'chrome.storage.local.get('+JSON.stringify(SIDEBAR_TOOL_STORE)+')'
  +'.then(x=>(x['+JSON.stringify(SIDEBAR_TOOL_STORE)+']||[]).find(p=>p.id==="page-modifier")||null)');

// Only the running owner has the launcher's control channel. The attached
// upgrade executor saves core evidence and disconnects before invoking this.
async function restartAfterHeldCore(coreFile, expectedSha) {
  assert(!heldRestartRequested && (browser.metadata.generation??1)===1, 'The single managed restart has already been requested');
  assert.match(expectedSha, /^[a-f0-9]{64}$/);
  const source = await realpath(coreFile);
  const core = JSON.parse(await readFile(source,'utf8'));
  assert.equal(core.status,'CORE_PASS');
  assert.equal(core.core,'PASS');
  assert.equal(await realpath(core.originalReceipt),await realpath(join(evidence,'acceptance.json')));
  assert.equal(core.candidate.sha256,expectedSha);
  assert.equal(core.extensionId,report.extensionId);
  assert.equal(core.extensionPackageHash,report.extensionPackageHash);
  assert.deepEqual(core.profile,report.profile);
  assert.deepEqual(core.fixture,report.fixture);
  const upgraded = core.checks.find(row=>row.id==='UPGRADED_CANONICAL_FINAL_SHA_NO_HOST_GRANT_EXPANSION');
  assert.equal(upgraded?.canonicalSha256,expectedSha);
  const registration=core.checks.find(row=>row.id==='REPLACEMENT_BOOTSTRAP_REGISTERED_BEFORE_NAVIGATION');
  assert.equal(registration?.owner?.owner,expectedSha);
  assert(registration.owner.nativeId,'Core evidence must name the Chrome registration');
  for (const id of ['FINAL_SIDEBAR_ADD_AND_CHAIN','FINAL_CUSTOM_ONCLICK_TEXT_AND_HANDLER_PRESERVED',
    'FINAL_SITE_RESUME_REAPPLIES_WITHOUT_REFRESH','FINAL_PC_ROUTE_SEES_SIDEBAR_ADD']) {
    assert(core.checks.some(row=>row.id===id),'Missing final native check '+id);
  }
  const catalogUrl = 'chrome-extension://'+report.extensionId+'/sidepanel.html';
  const catalogs = (await driver.targets()).filter(target=>target.type==='page'&&target.url===catalogUrl);
  assert(catalogs.length>0, 'A live extension catalog is required before restarting');
  const catalog=await driver.attach(catalogs[0]);
  const before=await nativePackage({panel:catalog});
  assert.equal(sha(serializeSidebarToolPackage(before)),expectedSha);
  const beforeNative=await observeNative(catalog);
  assert.equal(beforeNative.userScripts.available,true);
  assert.deepEqual(beforeNative.permissions,upgraded.afterGrants.permissions);
  assert(beforeNative.userScripts.registered.includes(registration.owner.nativeId));
  const outputDir=dirname(source), receipt=join(outputDir,'persistence.json');
  const proof={status:'RUNNING', coreReceipt:source, sha256:expectedSha, version:before.version,
    revision:before.pageModule.revision, extensionId:report.extensionId, previousPid:browser.metadata.pid,
    profile:browser.metadata.profile, before:beforeNative, input:[], panels:[], startedAt:new Date().toISOString()};
  const saveProof = opts => writeFile(receipt,JSON.stringify(proof,null,2)+'\n',opts);
  await saveProof({flag:'wx',mode:0o600});
  heldRestartRequested=true;
  try {
    const closing=driver.send('Browser.close').catch(()=>{});
    await browser.restart();
    await closing;
    driver.disconnect();
    const next=await connectRun(outputDir,proof);
    assert.equal(next.extensionId,proof.extensionId);
    const after=await nativePackage(next);
    assert.equal(sha(serializeSidebarToolPackage(after)),expectedSha);
    const afterNative=await until(async()=> {
      const state=await observeNative(next.panel);
      return state.userScripts.registered?.includes(registration.owner.nativeId)&&state;
    },'same native Page bootstrap after restart');
    assert.deepEqual(afterNative.permissions,beforeNative.permissions);
    assert.equal(afterNative.userScripts.available,true);
    const fixtureUrl=new URL(core.fixture.first);
    fixtureUrl.searchParams.set('after-restart',String(browser.metadata.pid));
    const host=await driver.tab(fixtureUrl.href);
    await until(()=>driver.read(host,'document.querySelector("#original")?.textContent.trim()==="OpenAI OpenAI / OpenAI" && '
      +'document.querySelector("#regex")?.textContent.trim()==="#42 #61"'), 'stored chain and capture on new document after restart');
    const documentToken=await driver.read(host,'document.documentElement.dataset.documentToken');
    assert(documentToken&&documentToken!==core.checks.find(row=>row.id==='FINAL_SIDEBAR_ADD_AND_CHAIN')?.documentToken);
    await driver.activate(host);
    await driver.click(next.panel,'#tab-tools');
    await driver.click(next.panel,'#extension-center-list button[data-extension-key="app:page-modifier"]:is([data-extension-action="main"],[data-extension-action="primary"])');
    const side=await driver.sandbox(next.panel,'document.querySelector("#pm-add")?.disabled===false');
    const rules=await until(async()=>{
      const rows=await driver.read(side,'[...document.querySelectorAll("#pm-rules > li")].map(row=>row.innerText)');
      return rows.length===3&&rows;
    },'three actual rules on reopened Side Panel');
    for (const name of ['Local apple','Chained product','Ticket capture']) assert(rules.some(row=>row.includes(name)),name);
    Object.assign(proof,{status:'PASS', pid:browser.metadata.pid, ...browser.metadata.restartObserved,
      after:afterNative, nativeRegistration:registration.owner.nativeId, documentToken, rules,
      display:'OpenAI OpenAI / OpenAI', capture:'#42 #61'});
  } catch(error) {
    proof.status='FAIL'; proof.failure=error.stack; throw error;
  } finally {
    proof.finishedAt=new Date().toISOString();
    await saveProof();
    console.log(receipt,proof.status);
  }
}
async function install(run, source, candidate, candidateHash) {
  const before = await observeNative(run.panel);
  assert.equal(await nativePackage(run), null, 'Project is absent before real install review');
  await driver.activate(run.catalog);
  await driver.click(run.panel, '#tab-tools');
  await driver.importFile(run.panel, source);
  const preview = await until(()=>driver.read(run.panel, '('+function () {
    const review = document.querySelector('#sidebar-tool-preview');
    const button = document.querySelector('#sidebar-tool-install');
    return review?.getClientRects().length && button && !button.disabled
      ? {title:document.querySelector('#sidebar-tool-preview-title').textContent,
        version:document.querySelector('#sidebar-tool-preview-version').textContent,
        description:document.querySelector('#sidebar-tool-preview-description').textContent,
        capabilities:document.querySelector('#sidebar-tool-preview-capabilities').textContent,
        identity:document.querySelector('#sidebar-tool-preview-file').textContent, button:button.textContent} : null;
  }+')()'), 'OpenDesk original install review');
  assert.equal(preview.title.trim(), candidate.title);
  assert.equal(preview.version.trim(), 'v'+candidate.version);
  assert(preview.identity.includes(candidateHash) && preview.identity.includes(run.extensionId));
  for (const match of candidate.pageModule.pageRules.matches) assert(preview.description.includes(match));
  await driver.screenshot(run.panel, 'real-install-review');
  assert.equal(await nativePackage(run), null, 'Review has no install side effect');
  await record('OPEN_DESK_REVIEW', preview);
  await driver.click(run.panel, '#sidebar-tool-install');
  const installed = await until(()=>nativePackage(run), 'confirmed installed package and page module');
  assert.equal(sha(serializeSidebarToolPackage(installed)), candidateHash, 'Read-only installed bytes match reviewed candidate');
  const native = await until(async()=>{
    const observed = await observeNative(run.panel);
    return observed.userScripts.registered?.some(id=>!before.userScripts.registered.includes(id)) ? observed : null;
  }, 'native registration for newly installed page module');
  assert.deepEqual(native.permissions, before.permissions, 'Install reuses existing Chrome host grants');
  await record('OPEN_DESK_INSTALL', {toolId:installed.id, version:installed.version,
    canonicalSha256:candidateHash, sourceHash:installed.pageModule.sourceHash,
    native});
}

try {
  // The isolated build runs the source-bound verifier. Rehash the exact output
  // here so parallel source changes in the shared checkout cannot affect it.
  const receiptPath = await realpath(receiptArg);
  const buildReceipt = JSON.parse(await readFile(receiptPath, 'utf8'));
  assert.equal(buildReceipt.status, 'passed', 'A successful WXT build receipt is required');
  assert.equal(buildReceipt.mode, 'production');
  assert.equal(buildReceipt.report?.mode, 'production');
  assert.equal(buildReceipt.sourceDriftDuringBuild?.length, 0);
  assert.equal(await realpath(join(buildReceipt.cwd, 'dist', 'production')), extension);
  const fingerprint = await packageFingerprint(extension);
  assert.equal(fingerprint.packageHash, buildReceipt.report.packageHash, 'Production build bytes changed');
  report.extensionPackageHash = fingerprint.packageHash;
  report.build = {receipt:receiptPath, attemptId:buildReceipt.attemptId};
  let candidate, source, candidateHash;
  if (!bootstrapOnly) {
    source = await realpath(fileArg);
    const bytes = await readFile(source);
    candidate = JSON.parse(bytes);
    candidateHash = sha(bytes);
    assert.equal(candidateHash, expectedSha, 'Local input differs from the approved test candidate');
    assert.equal(candidate.id, 'page-modifier');
    if (siteAccessOnly) assert.equal(candidate.version, '0.1.7', 'Site access requires the reviewed Page Modifier 0.1.7');
    assert.equal(candidateHash, sha(serializeSidebarToolPackage(candidate)), 'Candidate must be canonical build output');
    report.candidate={source, id:candidate.id, version:candidate.version, sha256:candidateHash};
    const shell = buildReceipt.bundleModules?.find(bundle=>bundle.target==='ui/tool-shell.js');
    const route = shell?.modules.find(module=>module.path==='projects/page-modifier/src/app-page-routes.js');
    assert(route?.renderedLength > 0 && route.reviewedFirstPartyBlob,
      'The verified production tool shell needs the reviewed Page Modifier PC route before starting Chrome');
    report.build.route = route;
  }
  await new Promise((ok, fail)=>{fixtures.once('error', fail);fixtures.listen(0,'127.0.0.1',ok);});
  const port = fixtures.address().port;
  report.fixture = {first:'http://127.0.0.1:'+port+'/fixture', second:'http://localhost:'+port+'/fixture', sha256:sha(fixture)};
  browser = await launchChrome({root,binary,extension,directory:evidence,headed:true,label:'page-modifier',sameProfileRestart:!siteAccessOnly});
  const run = await connectRun();
  report.extensionId=run.extensionId; report.browser=run.version;
  report.profile={path:browser.metadata.profile, pid:browser.metadata.pid, fresh:browser.metadata.freshProfileObserved};
  await record('HEADFUL_NATIVE_SIDE_PANEL', {context:report.panels.at(-1).context.contextType});
  if (siteAccessOnly) {
    await exerciseChromeSiteAccess({run, pid:browser.metadata.pid, fixture:report.fixture, record,
      observeNative:()=>observeNative(run.panel), allowUserScripts:()=>allowUserScripts(run),
      install:()=>install(run, source, candidate, candidateHash)});
  } else {
    await allowUserScripts(run);
    if (!bootstrapOnly) {
      await install(run, source, candidate, candidateHash);
      const exercise = persistenceOnly ? exerciseRestartPersistence : exercisePageModifier;
      await exercise({run, fixture:report.fixture, record, restart:async ()=>{
        const closing = driver.send('Browser.close').catch(()=>{});
        await browser.restart();
        await closing;
        driver.disconnect();
        const next=await connectRun();
        assert.equal(next.extensionId, run.extensionId);
        assert.equal(sha(serializeSidebarToolPackage(await nativePackage(next))), candidateHash);
        assert.equal((await observeNative(next.panel)).userScripts.available, true);
        await record('WHOLE_BROWSER_RESTART', {sameProfile:browser.metadata.profile===report.profile.path,
          previousPid:report.profile.pid, pid:browser.metadata.pid, ...browser.metadata.restartObserved});
        return next;
      }});
    }
  }
  if (bootstrapOnly) report.status='BOOTSTRAP_PASS';
  else {
    assert.equal(sha(await readFile(source)), candidateHash, 'Candidate must remain unchanged through the whole verification');
    assert.equal((await packageFingerprint(extension)).packageHash, fingerprint.packageHash,
      'Production build must remain unchanged through the whole verification');
    report.status=siteAccessOnly?'SITE_ACCESS_PASS':persistenceOnly?'PERSISTENCE_PASS':'PASS';
    if (persistenceOnly&&holdAfterPersistence) {
      report.held={at:new Date().toISOString(), pid:browser.metadata.pid, profile:browser.metadata.profile, commands:['close']};
      await save();
      console.log(join(evidence,'acceptance.json'),report.status,'; enter close to clean up.');
      const input=createInterface({input:process.stdin});
      try {
        input.on('SIGINT',()=>input.close());
        for await(const line of input) if(line.trim()==='close') break;
      } finally {input.close();}
    }
  }
} catch (error) {
  report.status='FAIL'; report.failure=error.stack; process.exitCode=1;
  if (error.cleanup) report.cleanup=error.cleanup;
  console.error(error);
  if (holdOnFailure && browser && driver) {
    const commands=!siteAccessOnly&&(browser.metadata.generation??1)===1 ? ['close','restart-once'] : ['close'];
    report.held = {at:new Date().toISOString(), pid:browser.metadata.pid, profile:browser.metadata.profile, commands};
    await browser.copyLog();
    await save();
    console.log('Isolated Chrome retained: '+join(evidence,'acceptance.json')+'; enter close to clean up.');
    if(commands.includes('restart-once')) console.log('After attached CORE_PASS, enter restart-once SHA256 /absolute/path/to/acceptance.json');
    const input = createInterface({input:process.stdin});
    try {
      input.on('SIGINT', ()=>input.close());
      for await (const line of input) {
        if (line.trim() === 'close') break;
        const request=line.trim().match(/^restart-once ([a-f0-9]{64}) (\/.*)$/);
        if (request&&commands.includes('restart-once')) {
          try { await restartAfterHeldCore(request[2],request[1]); }
          catch(error) { console.error('Managed restart verification:',error); }
        }
      }
    } finally { input.close(); }
  }
} finally {
  if (driver) driver.disconnect();
  if (browser) {
    await browser.copyLog();
    report.cleanup=await browser.stop();
    if (report.cleanup.cleanupStatus !== 'PASS') {
      report.status='FAIL';
      process.exitCode=1;
    }
  }
  fixtures.closeAllConnections();
  await new Promise(ok=>fixtures.close(ok));
  report.finishedAt=new Date().toISOString();
  await save();
  console.log(join(evidence,'acceptance.json'), report.status);
}
