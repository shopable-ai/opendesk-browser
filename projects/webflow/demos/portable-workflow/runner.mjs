import { canonicalJson, resolveReferences, validateOutput, validateWorkflow } from './workflow-validator.mjs';

export async function runWorkflow(definition, executor) {
  const { spec, ordered } = validateWorkflow(definition);
  if (typeof executor?.executeTask !== 'function') throw new TypeError('An executeTask adapter is required');

  const { workflowId } = spec;
  const tasks = ordered.map(task => ({ workflowTaskId: task.id, status: 'pending' }));
  const completed = new Map();
  for (const [index, task] of ordered.entries()) {
    const entry = tasks[index];
    entry.status = 'running';
    try {
      entry.input = canonicalJson(resolveReferences(task.input, spec.inputs, completed), 'input');
      const result = await executor.executeTask({ workflowId, workflowTaskId: task.id, task, input: entry.input });
      if (!['completed', 'failed', 'unknown'].includes(result?.status) ||
          typeof result.executionRef !== 'string' || !result.executionRef ||
          !result.evidence || typeof result.evidence !== 'object' || Array.isArray(result.evidence)) {
        throw new TypeError('Invalid executor receipt');
      }
      entry.executionRef = result.executionRef;
      entry.evidence = canonicalJson(result.evidence, 'evidence');
      if (result.status !== 'completed') {
        entry.status = result.status;
        entry.error = typeof result.error === 'string' ? result.error : 'Task did not complete';
        return { workflowId, status: entry.status, tasks };
      }
      entry.output = validateOutput(result.output, task.outputSchema);
      completed.set(task.id, entry.output);
      entry.status = 'completed';
    } catch (error) {
      entry.status = 'failed';
      entry.error = error instanceof Error ? error.message : String(error);
      return { workflowId, status: 'failed', tasks };
    }
  }

  try {
    const finalOutput = canonicalJson(resolveReferences(spec.finalOutput, spec.inputs, completed), 'finalOutput');
    return { workflowId, status: 'completed', tasks, finalOutput };
  } catch (error) {
    return { workflowId, status: 'failed', tasks, error: error.message };
  }
}
