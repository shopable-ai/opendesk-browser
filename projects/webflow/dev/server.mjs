import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {assertPackagedTask, PACKAGED_TASK_RESOURCES} from '../../../src/platform/tasks/builtin-releases.js';
import {validateManifestTaskParams} from '../../../src/platform/tasks/contract.js';
import {assertWebFlowV2Binding, webFlowV2ReviewedEntry} from '../../../src/native-agent/webflow-v2-entry.js';
import {readScriptBindings} from '../trusted/core-runtime-health.js';
import {previewTask} from '../src/task-intent-editor.js';
import {checkBinding} from './simulation.js';
import {createDraftSession, restartFixtureDraft} from '../tests/fixtures/controlled-draft.mjs';

// Pin the same offline release as controlled-draft-runtime. No page-supplied package or entry.
const fixtureRelease = PACKAGED_TASK_RESOURCES.find(row =>
  row.taskId === 'chatgpt.conversation.create' && row.version === '0.2.3');
const packageUrl = new URL('../../../' + fixtureRelease.sourcePath, import.meta.url);
const {manifest, manifestHash} = await assertPackagedTask(JSON.parse(await readFile(packageUrl, 'utf8')));
if (manifestHash !== fixtureRelease.manifestHash) throw new Error('Unexpected fixture release');

const files = new Map([
  ['/src/native-agent/webflow-v2-entry.js', '../../../src/native-agent/webflow-v2-entry.js'],
  ['/projects/webflow/src/task-intent-contract.js', '../src/task-intent-contract.js'],
  ['/trusted/chatgpt-conversation-route.js', '../trusted/chatgpt-conversation-route.js'],
  ['/page.js', './page.js'], ['/simulation.js', './simulation.js'],
  ['/src/task-intent-editor.js', '../src/task-intent-editor.js'],
  ['/src/task-intent-contract.js', '../src/task-intent-contract.js'],
  ['/src/native-agent/chatgpt-task-discovery.js', '../../../src/native-agent/chatgpt-task-discovery.js'],
]);

export function simulationServer({fixture, now = Date.now} = {}) {
  const sessions = new Map();
  function release(id) {
    const session = sessions.get(id);
    if (!session) return;
    sessions.delete(id);
    clearTimeout(session.timer);
    void session.drafts.close();
  }
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + server.address().port;
    const headers = req.headers;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    function reply(status, data = {}, type = 'application/json') {
      res.writeHead(status, {'Content-Type': type + '; charset=utf-8'});
      res.end(typeof data === 'string' ? data : JSON.stringify(data));
    }
    try {
      if (headers.host !== host || !['none', 'same-origin'].includes(headers['sec-fetch-site'])) return reply(403);
      for (const [key, session] of sessions) if (session.expires <= now()) release(key);
      if (req.method === 'GET' && req.url === '/' && headers['sec-fetch-dest'] === 'document') {
        if (sessions.size >= 64) return reply(429);
        const page = await readFile(new URL('index.html', import.meta.url), 'utf8');
        const id = randomUUID();
        const timer = setTimeout(() => release(id), 900000).unref();
        sessions.set(id, {expires: now() + 900000, timer, drafts: createDraftSession(), candidates: new Map()});
        return reply(200, page.replace('SESSION_ID', id), 'text/html');
      }
      if (req.method === 'GET' && files.has(req.url)) {
        return reply(200, await readFile(new URL(files.get(req.url), import.meta.url), 'utf8'), 'text/javascript');
      }
      const session = sessions.get(headers['x-test-session']);
      if (!session || req.method !== 'POST' || headers.origin !== 'http://' + host ||
          headers['sec-fetch-site'] !== 'same-origin' || headers['content-type'] !== 'application/json' ||
          !(Number(headers['content-length']) <= 32768)) return reply(403);
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) body += chunk;
      if (sessions.get(headers['x-test-session']) !== session || session.expires <= now() || session.running)
        return reply(403);
      const admission = /^\/admit(?:\/(before-start|before-readback|before-persist|after-persist))?$/u.exec(req.url);
      if (admission) {
        session.pending = null;
        const {intent} = previewTask(body, 'json');
        checkBinding(intent);
        assertWebFlowV2Binding(readScriptBindings(), intent.taskId, fixtureRelease.version, manifest);
        webFlowV2ReviewedEntry(intent.taskId, manifest);
        validateManifestTaskParams(manifest, intent.args);
        const {candidateId, args: {prompt}} = intent;
        const previous = session.candidates.get(candidateId);
        if (previous) {
          if (previous.prompt !== prompt) return reply(200, {status: '候选改参拒绝'});
          return reply(200, {status: '重投', receipt: previous.receipt});
        }
        if (session.candidates.size >= 256) return reply(429);
        session.candidates.set(candidateId, {prompt});
        const ticket = randomUUID();
        session.pending = {ticket, candidateId, prompt, restartAt: admission[1], expires: now() + 120000};
        return reply(200, {status: '模拟准入', ticket});
      }
      if (req.url !== '/fixture' || !session.pending || session.pending.expires <= now() ||
          body !== JSON.stringify({approveOnce: session.pending.ticket})) return reply(403);
      const {prompt, candidateId, restartAt} = session.pending;
      session.pending = null;
      session.running = true;
      try {
        const args = {prompt, candidateId};
        if (restartAt) args.restartAt = restartAt;
        const execute = fixture ?? (restartAt ? restartFixtureDraft : session.drafts.run);
        const receipt = await execute(args);
        if (session.expires <= now()) return reply(403);
        const {readbackConfirmed, runId, resultId, jobId, requestId, controllerStarts, writes, submissions} = receipt;
        if (!jobId || !requestId) return reply(502);
        const counts = {controllerStarts, writes, submissions};
        if (restartAt) {
          const {recoveryStarts, recoveryWrites, recoverySubmissions} = receipt;
          Object.assign(counts, {recoveryStarts, recoveryWrites, recoverySubmissions});
        }
        if (!Object.values(counts).every(n => Number.isSafeInteger(n) && n >= 0)) return reply(502);
        const record = session.candidates.get(candidateId);
        if (restartAt) {
          if (receipt.source !== 'fixture' || receipt.restartAt !== restartAt) return reply(502);
          const {status, execution, historyPersistence, workerReadback} = receipt;
          record.receipt = {restartAt, jobId, requestId, runId, resultId, status, execution, ...counts,
            historyPersistence, workerReadback, readbackConfirmed};
        } else {
          if (typeof runId !== 'string' || typeof resultId !== 'string' || !runId || !resultId) return reply(502);
          const {windowId, tabId, historyCount} = receipt;
          record.receipt = {readbackConfirmed: readbackConfirmed === true, jobId, requestId, runId, resultId,
            windowId, tabId, historyCount, ...counts};
        }
        return reply(200, record.receipt);
      } catch { return reply(502); }
      finally {
        session.running = false;
        if (restartAt) release(headers['x-test-session']);
      }
    } catch { return reply(400); }
  });
  server.once('close', () => {
    for (const id of sessions.keys()) release(id);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = simulationServer();
  server.listen(Number(process.argv[2] ?? 0), '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port + '/'));
}
