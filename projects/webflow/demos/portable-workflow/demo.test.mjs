import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateWebFlowTaskIntentV2 } from '../../src/task-intent-contract.js';
import { resolveWebFlowV2FixedTarget } from '../../../../src/native-agent/webflow-v2-target.js';
import { validateChatGPTCreateResult } from '../../../../task-packs/chatgpt.conversation.create/contracts/result-v2.js';
import release from '../../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json' with { type: 'json' };
import { createFakeWebFlowExecutor, simulatedWorkflowDelivery } from './fake-webflow-executor.mjs';
import { localExecutor } from './local-executor.mjs';
import { runWorkflow } from './runner.mjs';
import { parseWorkflowYaml } from './workflow-loader.mjs';

const source = readFileSync(new URL('./workflow.yaml', import.meta.url), 'utf8');
const fixture = readFileSync(new URL('./workflow.normalized.json', import.meta.url), 'utf8');
const spec = parseWorkflowYaml(source);
const normalized = definition => JSON.stringify(definition, null, 2) + '\n';
const localRun = () => runWorkflow(spec, localExecutor);
const fakeRun = options => runWorkflow(spec, createFakeWebFlowExecutor(options));

test('T01 parses the YAML 1.2 definition, comments and nested references', () => {
  assert.equal(spec.workflowId, 'math-chain-demo');
  assert.deepEqual(spec.inputs, { a: 12, b: 8, c: 3 });
  assert.deepEqual(spec.tasks[1].input.x, { $ref: 'tasks.sum.output.x' });
  assert.deepEqual(parseWorkflowYaml('%YAML 1.2\n---\n' + source), spec);
});

test('T02 emits the checked-in normalized JSON', () => {
  assert.equal(normalized(spec), fixture);
  assert.deepEqual(JSON.parse(fixture), spec);
});

test('T03 normalizes map order deterministically and keeps task order', () => {
  const reordered = source.replace('  a: 12\n  b: 8\n  c: 3', '  c: 3\n  b: 8\n  a: 12');
  assert.notEqual(reordered, source);
  assert.equal(normalized(parseWorkflowYaml(reordered)), fixture);
  assert.equal(normalized(parseWorkflowYaml(source)), fixture);
  assert.deepEqual(spec.tasks.map(task => task.id), ['sum', 'multiply']);
});

test('T04 rejects duplicate keys, invalid YAML and unsupported YAML features', () => {
  const variants = [
    source.replace('schemaVersion: 1', 'schemaVersion: 1\nschemaVersion: 1'),
    source.replace('a: 12', 'a: 12\n  "a": 13'),
    source.replace('a: 12', 'a: [12'),
    source.replace('a: 12', 'a: &a 12\n  alias: *a'),
    source.replace('a: 12', 'a: &a 12'),
    source.replace('a: 12', 'a: !demo 12'),
    source.replace('a: 12', 'a: !!str 12'),
    source.replace('a: 12', '<<: {a: 12}'),
    source.replace('a: 12', 'a: 12\n  [compound, key]: 1'),
    source.replace('a: 12', 'a: 12\n  true: 1'),
    '%YAML 1.1\n---\n' + source,
    '%TAG !test! tag:example.com,2026:\n---\n' + source,
    source + '\n---\nfoo: bar\n',
  ];
  for (const variant of variants) {
    assert.notEqual(variant, source);
    assert.throws(() => parseWorkflowYaml(variant), Error, variant);
  }
});

test('T05 rejects unknown fields, invalid types and non-finite numbers', () => {
  for (const [before, after] of [
    ['schemaVersion: 1', 'schemaVersion: "1"'],
    ['schemaVersion: 1', 'schemaVersion: 1\nexecutor: local'],
    ['id: sum', 'id: sum\n    runId: unexpected'],
    ['dependsOn: []', 'dependsOn: sum'],
    ['x: number', 'x: integer'],
    ['a: 12', 'a: .nan'],
    ['a: 12', 'a: .inf'],
    ['a: 12', 'a: 9007199254740993'],
    ['$ref: inputs.a', '$ref: inputs.a\n        extra: 1'],
  ]) {
    assert.throws(() => parseWorkflowYaml(source.replace(before, after)), TypeError, after);
  }
});

test('T06 sum returns x=20', async () => {
  assert.deepEqual((await localRun()).tasks[0].output, { x: 20 });
});

test('T07 multiply uses the actual sum output, including a changed executor result', async () => {
  const run = await runWorkflow(spec, {
    executeTask(request) {
      const result = localExecutor.executeTask(request);
      return request.workflowTaskId === 'sum' ? { ...result, output: { x: 7 } } : result;
    },
  });
  assert.deepEqual(run.tasks[1].input, { c: 3, x: 7 });
  assert.equal(run.finalOutput, 21);
});

test('T08 starts multiply after sum even when declared first', async () => {
  const calls = [];
  const run = await runWorkflow({ ...spec, tasks: spec.tasks.toReversed() }, {
    async executeTask(request) {
      calls.push('start:' + request.workflowTaskId);
      await Promise.resolve();
      const result = localExecutor.executeTask(request);
      calls.push('complete:' + request.workflowTaskId);
      return result;
    },
  });
  assert.deepEqual(calls, ['start:sum', 'complete:sum', 'start:multiply', 'complete:multiply']);
  assert.equal(run.status, 'completed');
});

test('T09 produces final output 60', async () => {
  const run = await localRun();
  assert.equal(run.finalOutput, 60);
  assert.equal(run.status, 'completed');
});

test('T10 stops after a failed sum without retrying', async () => {
  const calls = [];
  const run = await runWorkflow(spec, {
    executeTask({ workflowTaskId }) {
      calls.push(workflowTaskId);
      throw new Error('intentional failure');
    },
  });
  assert.deepEqual(calls, ['sum']);
  assert.equal(run.status, 'failed');
  assert.deepEqual(run.tasks.map(task => task.status), ['failed', 'pending']);
  assert.equal(Object.hasOwn(run, 'finalOutput'), false);

  const fakeCalls = [];
  const fake = await fakeRun({ completionEvents({ complete, workflowTaskId }) {
    fakeCalls.push(workflowTaskId);
    return [{ ...complete(), executionStatus: 'failed' }];
  } });
  assert.deepEqual(fakeCalls, ['sum']);
  assert.deepEqual(fake.tasks.map(task => task.status), ['failed', 'pending']);
  assert.equal(fake.tasks[0].evidence.resultId, null);
});

test('T11 rejects missing/duplicate dependencies, duplicate IDs and cycles', async () => {
  const [sum, multiply] = spec.tasks;
  for (const [tasks, error] of [
    [[sum, { ...multiply, dependsOn: ['missing'] }], /Unknown dependency/],
    [[sum, { ...multiply, dependsOn: ['sum', 'sum'] }], /Duplicate dependency/],
    [[sum, { ...multiply, id: 'sum' }], /Duplicate task ID/],
    [[{ ...sum, dependsOn: ['multiply'] }, multiply], /Circular/],
    [[{ ...sum, dependsOn: ['sum'] }, multiply], /Circular/],
  ]) {
    await assert.rejects(runWorkflow({ ...spec, tasks }, localExecutor), error);
  }
});

test('T12 rejects unresolved paths, undeclared references and invalid outputs', async () => {
  for (const [before, after, error] of [
    ['inputs.a', 'inputs.missing', /Unresolved/],
    ['tasks.sum.output.x', 'tasks.sum.output.missing', /producer output schema/],
    ['tasks.sum.output.x', 'tasks.sum.output.x.child', /producer output schema/],
    ['dependsOn:\n      - sum', 'dependsOn: []', /declared dependency/],
    ['tasks.multiply.output.y', 'tasks.multiply.output.y.', /Invalid reference path/],
  ]) {
    assert.throws(() => parseWorkflowYaml(source.replace(before, after)), error);
  }
  for (const output of [{ x: '20' }, { x: 20, extra: 1 }, { x: Infinity }]) {
    const run = await runWorkflow(spec, {
      executeTask: request => ({ ...localExecutor.executeTask(request), output }),
    });
    assert.equal(run.status, 'failed');
    assert.equal(run.tasks[1].status, 'pending');
    assert.equal(Object.hasOwn(run.tasks[0], 'output'), false);
  }

  // The flat schema establishes the root type; a missing nested path is only knowable at runtime.
  const [sum, multiply] = spec.tasks;
  const nested = { ...spec, tasks: [
    { ...sum, outputSchema: { x: 'object' } },
    { ...multiply, input: { x: { $ref: 'tasks.sum.output.x.missing' } } },
  ] };
  const calls = [];
  const run = await runWorkflow(nested, {
    executeTask(request) {
      calls.push(request.workflowTaskId);
      return { ...localExecutor.executeTask(request), output: { x: {} } };
    },
  });
  assert.deepEqual(calls, ['sum']);
  assert.match(run.tasks[1].error, /Unresolved reference/);
});

test('T13 rejects invalid normalized objects before any executor call', async () => {
  let calls = 0;
  const spy = { executeTask() { calls++; } };
  for (const inputs of [
    { a: undefined }, { a: NaN }, { a: Infinity }, { a: new Date() }, { a: [, 2] },
    { a: Number.MAX_SAFE_INTEGER + 1 },
  ]) {
    await assert.rejects(runWorkflow({ ...spec, inputs }, spy), TypeError);
  }
  await assert.rejects(runWorkflow({ ...spec, finalOutput: { $ref: 'tasks.missing.output.z' } }, spy), TypeError);
  assert.equal(calls, 0);
});

test('T14 accepts the same serialized normalized JSON with the Fake WebFlow executor', async () => {
  const run = await runWorkflow(JSON.parse(fixture), createFakeWebFlowExecutor());
  assert.equal(run.finalOutput, 60);
  assert.equal(run.status, 'completed');
});

test('T15 produces an independent candidate for each workflow task', async () => {
  const { tasks } = await fakeRun();
  const [sum, multiply] = tasks.map(task => task.evidence);
  assert.notEqual(sum.candidateId, multiply.candidateId);
  for (const evidence of [sum, multiply]) {
    assert.equal(evidence.candidateId, evidence.candidate.candidateId);
    assert.match(evidence.candidateId, /^sim:candidate:/);
  }
});

test('T16 passes the real V2 parser and fixed-entry resolver with exact fields', async () => {
  const { tasks } = await fakeRun();
  for (const { evidence } of tasks) {
    const { candidate, installation } = evidence;
    assert.deepEqual(Object.keys(candidate).sort(), ['args', 'candidateId', 'protocol', 'returnMode', 'taskId']);
    assert.deepEqual(Object.keys(candidate.args).sort(), ['prompt', 'send']);
    assert.deepEqual(validateWebFlowTaskIntentV2(JSON.stringify(candidate)), candidate);
    const bound = resolveWebFlowV2FixedTarget({ intent: candidate, manifest: release.manifest, installation });
    assert.equal(bound.targetUrl, 'https://chatgpt.com/');
    assert.equal(bound.installation.version, '0.2.3');
    assert.equal(candidate.returnMode, 'none');
    assert.equal(candidate.args.send, true);
    assert.throws(() => validateWebFlowTaskIntentV2(JSON.stringify({ ...candidate, workflowId: spec.workflowId })));
    assert.throws(() => validateWebFlowTaskIntentV2('{"returnMode":"draft",' + JSON.stringify(candidate).slice(1)),
      { code: 'E_BRIDGE_FORMAT' });
    assert.throws(() => validateWebFlowTaskIntentV2(JSON.stringify({ ...candidate, candidateId: 'sim' })),
      { code: 'E_BRIDGE_SCHEMA' });
    const longIntent = { ...candidate, args: { ...candidate.args, prompt: 'x'.repeat(3001) } };
    assert.throws(() => resolveWebFlowV2FixedTarget({ intent: longIntent, manifest: release.manifest, installation }),
      { code: 'E_WEBFLOW_V2_SCHEMA' });
    assert.throws(() => resolveWebFlowV2FixedTarget({
      intent: { ...candidate, returnMode: 'draft' }, manifest: release.manifest, installation,
    }), { code: 'E_WEBFLOW_RETURN_MODE_SCOPE' });
  }
});

test('T17 uses the real Task result validator and rejects invalid replies', async () => {
  const { tasks } = await fakeRun();
  for (const { evidence, output } of tasks) {
    const checked = validateChatGPTCreateResult(evidence.taskResult, evidence.candidate.args);
    assert.equal(checked.version, 2);
    assert.equal(checked.status, 'reply-complete');
    assert.deepEqual(JSON.parse(checked.replyText), output);
  }
  for (const change of [
    { readbackConfirmed: false }, { replyText: 'invalid JSON' }, { replyText: '{"x":"20"}' },
    { replyText: '{"x":20,"x":999}' }, { replyText: '{"x":20,"\u0078":999}' },
  ]) {
    const run = await fakeRun({ completionEvents({ complete }) {
      const event = complete();
      return [{ ...event, taskResult: { ...event.taskResult, ...change } }];
    } });
    assert.equal(run.status, 'failed');
    assert.equal(run.tasks[1].status, 'pending');
    assert.deepEqual(simulatedWorkflowDelivery(run), []);
  }
});

test('T18 gives each child distinct, aligned Request, Run, Result and conversation identities', async () => {
  const run = await fakeRun();
  const [sum, multiply] = run.tasks.map(task => task.evidence);
  const rerun = await fakeRun();
  for (const key of ['requestId', 'runId', 'resultId', 'conversationId']) {
    assert.ok(sum[key] && multiply[key]);
    assert.notEqual(sum[key], multiply[key]);
    assert.notEqual(sum[key], rerun.tasks[0].evidence[key]);
  }
  for (const { workflowTaskId, executionRef, evidence } of run.tasks) {
    assert.equal(evidence.workflowTaskId, workflowTaskId);
    assert.equal(evidence.workflowId, run.workflowId);
    assert.equal(evidence.taskId, 'chatgpt.conversation.create');
    assert.equal(executionRef, evidence.runId);
    assert.equal(evidence.taskResult.conversationId, evidence.conversationId);
    assert.equal(evidence.executionStatus, 'completed');
    assert.equal(evidence.retirementStatus, 'released');
    assert.equal(evidence.resultPersistenceStatus, 'verified');
  }
});

test('T19 places the verified sum result in multiply input and its prompt', async () => {
  const run = await fakeRun({ completionEvents({ complete, workflowTaskId }) {
    const event = complete();
    if (workflowTaskId === 'sum') event.taskResult.replyText = '{"x":21}';
    return [event];
  } });
  const [sum, multiply] = run.tasks;
  assert.equal(sum.output.x, 21);
  assert.equal(multiply.input.x, 21);
  const line = multiply.evidence.candidate.args.prompt.split('\n').find(text => text.startsWith('Input JSON: '));
  assert.deepEqual(JSON.parse(line.slice('Input JSON: '.length)), multiply.input);
  assert.equal(run.finalOutput, 63);
});

test('T20 marks the handoff and delivery as simulations and uses test-only identities', async () => {
  const run = await fakeRun();
  for (const { evidence } of run.tasks) {
    assert.equal(evidence.simulation, true);
    assert.equal(evidence.taskVersion, '0.2.3');
    assert.match(evidence.installation.installationId, /^sim:/);
    assert.match(evidence.conversationId, /^00000000-0000-0000-0000-1[0-9a-f]{11}$/);
    assert.match(evidence.taskResult.userMessageRef, /^00000000-0000-0000-0000-2[0-9a-f]{11}$/);
    assert.match(evidence.taskResult.assistantMessageRef, /^00000000-0000-0000-0000-3[0-9a-f]{11}$/);
    assert.match(evidence.candidate.args.prompt, /^\[SIMULATION\]/);
  }
  assert.equal(simulatedWorkflowDelivery(run)[0].simulation, true);
});

test('T21 stops on UNKNOWN, absent or unconfirmed persistence, and unreleased retirement', async () => {
  for (const change of [null, { executionStatus: 'UNKNOWN' }, { executionStatus: 'pending' },
    { resultPersistenceStatus: 'not-confirmed' }, { retirementStatus: 'retiring' }]) {
    const calls = [];
    const run = await fakeRun({ completionEvents({ complete, workflowTaskId }) {
      calls.push(workflowTaskId);
      return change ? [{ ...complete(), ...change }] : [];
    } });
    assert.deepEqual(calls, ['sum']);
    assert.equal(run.status, 'unknown');
    assert.equal(run.tasks[0].evidence.resultId, null);
    assert.equal(run.tasks[1].status, 'pending');
    assert.deepEqual(simulatedWorkflowDelivery(run), []);
  }
});

test('T22 ignores duplicate completion, writes one result, and stops on conflicting identity or value', async () => {
  const calls = [];
  const run = await fakeRun({ completionEvents({ complete, workflowTaskId }) {
    calls.push(workflowTaskId);
    const event = complete();
    return [event, structuredClone(event)];
  } });
  assert.deepEqual(calls, ['sum', 'multiply']);
  for (const { evidence } of run.tasks) {
    assert.equal(evidence.duplicateCompletionEvents, 1);
    assert.equal(evidence.resultWrites, 1);
  }
  assert.equal(run.finalOutput, 60);
  for (const change of [
    event => ({ ...event, resultId: 'sim:result:foreign' }),
    event => ({ ...event, taskResult: { ...event.taskResult, replyText: '{"x":40}' } }),
  ]) {
    const conflicted = await fakeRun({ completionEvents({ complete }) {
      const event = complete();
      return [event, change(event)];
    } });
    assert.equal(conflicted.status, 'unknown');
    assert.equal(conflicted.tasks[0].evidence.resultWrites, 1);
    assert.equal(conflicted.tasks[0].evidence.resultPersistenceStatus, 'verified');
    assert.match(conflicted.tasks[0].evidence.resultId, /^sim:result:/);
    assert.equal(conflicted.tasks[0].evidence.taskResult.replyText, '{"x":20}');
    assert.equal(Object.hasOwn(conflicted.tasks[0], 'output'), false);
    assert.equal(conflicted.tasks[1].status, 'pending');
    assert.deepEqual(simulatedWorkflowDelivery(conflicted), []);
  }
});

test('T23 uses none per child and projects one stable original-A delivery receipt', async () => {
  const run = await fakeRun();
  assert.deepEqual(run.tasks.map(({ evidence }) => [evidence.candidate.returnMode, evidence.childReturnStatus]),
    [['none', 'not-required'], ['none', 'not-required']]);
  const delivery = simulatedWorkflowDelivery(run);
  assert.equal(delivery.length, 1);
  assert.equal(delivery[0].destination, 'original-conversation-A');
  assert.equal(delivery[0].status, 'simulated-only');
  assert.equal(delivery[0].output, 60);
  assert.deepEqual(simulatedWorkflowDelivery(run), delivery);
  assert.deepEqual(simulatedWorkflowDelivery(await localRun()), []);
});

test('T24 runs the same normalized spec and produces identical scheduling and typed I/O', async () => {
  const transportedSpec = JSON.parse(fixture);
  const local = await runWorkflow(transportedSpec, localExecutor);
  const fake = await runWorkflow(transportedSpec, createFakeWebFlowExecutor());
  const view = run => run.tasks.map(({ workflowTaskId, status, input, output }) => ({ workflowTaskId, status, input, output }));
  assert.equal(normalized(transportedSpec), fixture);
  assert.deepEqual(view(fake), view(local));
  assert.equal(local.finalOutput, 60);
  assert.equal(fake.finalOutput, 60);
});

test('T25 resolves exact nested references in arrays and preserves types', async () => {
  const run = await runWorkflow(parseWorkflowYaml(source
    .replace('  a: 12', '  a: { values: [12, 99] }')
    .replace('inputs.a', 'inputs.a.values.0')
    .replace('  $ref: tasks.multiply.output.y', '  results: [{ $ref: tasks.multiply.output.y }, { $ref: inputs.a.values }]')
  ), localExecutor);
  assert.deepEqual(run.finalOutput, { results: [60, [12, 99]] });
});
