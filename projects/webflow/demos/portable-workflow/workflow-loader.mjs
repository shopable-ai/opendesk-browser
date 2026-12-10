import { isScalar, parseDocument, visit } from 'yaml';
import { validateWorkflow } from './workflow-validator.mjs';

export function parseWorkflowYaml(text) {
  const document = parseDocument(text, {
    version: '1.2', schema: 'core', strict: true, uniqueKeys: true, intAsBigInt: true,
  });
  const issue = document.errors[0] ?? document.warnings[0];
  if (issue) throw issue;
  const { yaml, tags } = document.directives;
  if (yaml.version !== '1.2' || Object.keys(tags).length !== 1 || tags['!!'] !== 'tag:yaml.org,2002:') {
    throw new TypeError('Only YAML 1.2 with standard directives is supported');
  }
  visit(document, {
    Alias() { throw new TypeError('YAML aliases are unsupported'); },
    Node(_key, node) {
      if (node.anchor || node.tag) throw new TypeError('YAML anchors and explicit tags are unsupported');
      if (isScalar(node) && typeof node.value === 'bigint') {
        const number = Number(node.value);
        if (!Number.isSafeInteger(number)) throw new TypeError('YAML integer exceeds the JSON safe integer range');
        node.value = number;
      }
    },
    Pair(_key, { key }) {
      if (!isScalar(key) || typeof key.value !== 'string' || key.value === '<<') {
        throw new TypeError('YAML map keys must be strings and cannot be merge keys');
      }
    },
  });
  return validateWorkflow(document.toJS({ maxAliasCount: 0 })).spec;
}
