const operations = new Map([
  ['math.add', ({ a, b }) => ({ x: operand(a) + operand(b) })],
  ['math.multiply', ({ x, c }) => ({ y: operand(x) * operand(c) })],
]);

function operand(value) {
  if (!Number.isFinite(value)) throw new TypeError('Math operands must be finite numbers');
  return value;
}

export function computeDemoOutput(capability, input) {
  const operation = operations.get(capability);
  if (!operation) throw new TypeError('Unsupported demo capability: ' + capability);
  return operation(input);
}

export const localExecutor = Object.freeze({
  executeTask({ workflowTaskId, task, input }) {
    return {
      status: 'completed',
      output: computeDemoOutput(task.capability, input),
      executionRef: 'local:' + workflowTaskId,
      evidence: { executor: 'local', capability: task.capability },
    };
  },
});
