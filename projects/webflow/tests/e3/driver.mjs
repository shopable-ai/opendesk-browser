// From the repo root: node projects/webflow/tests/e3/driver.mjs <isolated snapshot>/dist/production-developer
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, writeFile, realpath} from 'node:fs/promises';
import path from 'node:path';
import {launchChrome} from '../../../../tests/framework/k5-sdk-native-launcher.mjs';
import {preflight, binary, root, output} from './preflight.mjs';
import {nativeSession, draftUrl} from './native.mjs';
import {intent, scenario} from './scenario.mjs';

const args = process.argv.slice(2);
const release = args[0] === '--release';
if (release) args.shift();
const inspectOnly = args[0] === '--preflight';
if (inspectOnly) args.shift();
assert.equal(args.length, 1, 'usage: node projects/webflow/tests/e3/driver.mjs [--release] [--preflight] <snapshot>/dist/production-developer');
const abortT2 = process.env.WEBFLOW_E3_ABORT_T2 === '1';
const candidate = await preflight(args[0]);
if (inspectOnly) console.log(JSON.stringify(candidate.info, null, 2));
else await run();

async function run() {
  assert.equal(await realpath(path.dirname(output)), path.dirname(output));
  await mkdir(output, {recursive: true, mode: 0o700});
  assert.equal(await realpath(output), output);
  const directory = await mkdtemp(path.join(output, 'run-'));
  const file = path.join(directory, 'report.json');
  console.log('E3 evidence ' + file);
  const report = {status: 'RUNNING', official: 'NOT_RUN', started: new Date(), steps: []};
  const save = () => writeFile(file, JSON.stringify(report, null, 2) + '\n');
  const record = async (name, data) => {
    const seq = report.steps.length + 1;
    report.steps.push({seq, name, time: new Date(), data: structuredClone(data)});
    await save();
    console.log(seq, name, data?.selector || data?.id || '');
  };
  const fail = (stage, error) => {
    const detail = {stage, message: String(error?.message || error).slice(0, 1200),
      stack: String(error?.stack || '').split('\n').filter(s => s.includes('/tests/e3/')).slice(0, 5)};
    report.firstFailure ??= detail;
    console.error(detail);
    process.exitCode = 1;
  };
  let launcher, native;
  try {
    await record('preflight', candidate.info);
    const source = draftUrl + 'c/' + crypto.randomUUID();
    const draft = '请把发版安排整理成待办清单。\n小林周三测支付，小陈周四发版。';
    const inputs = release ? ['请用 Web Flow 新开一个 ChatGPT 对话，把下面两行原样放进输入框。只拟稿，不发送，也不要回填当前对话。\n' + draft, '新对话只拟稿「检查退款流程」，不发送，不回填。'] : undefined;
    const turns = release ? [intent(draft), intent('检查退款流程')] : [intent('逐字保留 🌱  中文\n\n第二行  末尾空行\n'), intent('第二轮 · 只核对新通知，不批准')];
    launcher = await launchChrome({root, directory, binary, label: 'e3', extension: candidate.extension,
      headed: false, sameProfileRestart: true});
    native = await nativeSession(launcher.endpoint, source, turns, record, directory);
    await scenario(native, record, candidate, source, turns, {abortT2, endpoint: launcher.endpoint, inputs});
  } catch (error) {
    fail(report.steps.at(-1)?.name ?? 'startup', error);
    if (error.cleanup) report.cleanup = error.cleanup;
  } finally {
    if (native) {
      try { await native.close(); report.interceptionRemoved = true; }
      catch (error) { fail('close targets', error); }
      report.network = native.network;
    }
    if (launcher) {
      try {
        const {cleanupStatus, residual, profileRemoved, pidAliveAfterExit} = await launcher.stop();
        report.cleanup = {cleanupStatus, residual, profileRemoved, pidAliveAfterExit};
        assert.equal(cleanupStatus, 'PASS');
        assert.ok(profileRemoved && pidAliveAfterExit === false && residual.length === 0);
      } catch (error) { fail('K5 cleanup', error); }
    }
    native?.disconnect();
    report.status = report.firstFailure ? 'FAIL' : 'PASS';
    report.finished = new Date();
    await save();
    console.log(report.status, file);
  }
}
