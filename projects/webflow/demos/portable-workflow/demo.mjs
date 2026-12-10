import { readFile } from 'node:fs/promises';
import { parseWorkflowYaml } from './workflow-loader.mjs';
import { runWorkflow } from './runner.mjs';
import { localExecutor } from './local-executor.mjs';

const [flag, name, ...extra] = process.argv.slice(2);
if (flag !== '--executor' || !['local', 'fake-webflow'].includes(name) || extra.length) {
  console.error('Usage: node demo.mjs --executor local|fake-webflow');
  process.exitCode = 2;
} else {
  const spec = parseWorkflowYaml(await readFile(new URL('./workflow.yaml', import.meta.url), 'utf8'));
  const fake = name === 'fake-webflow' ? await import('./fake-webflow-executor.mjs') : null;
  const run = await runWorkflow(spec, fake ? fake.createFakeWebFlowExecutor() : localExecutor);
  const report = { executor: name, ...run };
  if (fake) {
    report.simulation = true;
    report.finalDelivery = fake.simulatedWorkflowDelivery(run);
  }
  console.log(JSON.stringify(report, null, 2));
  if (run.status !== 'completed') process.exitCode = 1;
}
