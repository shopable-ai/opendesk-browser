const workflowFields = ['schemaVersion', 'workflowId', 'name', 'inputs', 'tasks', 'finalOutput'];
const taskFields = ['id', 'capability', 'instruction', 'dependsOn', 'input', 'outputSchema'];
const valueTypes = new Set(['number', 'string', 'boolean', 'object', 'array', 'null']);
const idPattern = /^[A-Za-z0-9][A-Za-z0-9_-]*$/u;
const pathSegment = /^[A-Za-z0-9_-]+$/u;
const arrayIndex = /^(0|[1-9][0-9]*)$/u;

function isRecord(value) {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}

export function canonicalJson(value, label = 'value', ancestors = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      throw new TypeError(label + ' exceeds the JSON safe integer range');
    }
    return value === 0 ? 0 : value;
  }
  const array = Array.isArray(value);
  if ((!array && !isRecord(value)) || ancestors.has(value)) {
    throw new TypeError(label + ' must be finite, acyclic JSON data');
  }

  const keys = Object.keys(value);
  if (Reflect.ownKeys(value).length !== keys.length + (array ? 1 : 0) ||
      (array && (keys.length !== value.length || keys.some((key, index) => key !== String(index))))) {
    throw new TypeError(label + ' must contain only JSON properties');
  }
  ancestors.add(value);
  const copyProperty = key => {
    const property = Object.getOwnPropertyDescriptor(value, key);
    if (!Object.hasOwn(property, 'value')) throw new TypeError(label + ' must contain only JSON data');
    return canonicalJson(property.value, label + '.' + key, ancestors);
  };
  const copy = array ? keys.map(copyProperty) : Object.fromEntries(keys.sort().map(key => [key, copyProperty(key)]));
  ancestors.delete(value);
  return Object.freeze(copy);
}

function requireFields(value, fields, label) {
  if (!isRecord(value) || Object.keys(value).length !== fields.length ||
      fields.some(key => !Object.hasOwn(value, key))) {
    throw new TypeError(label + ' requires exactly ' + fields.join(', '));
  }
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function readPath(value, path, ref) {
  for (const key of path) {
    if ((!Array.isArray(value) && !isRecord(value)) ||
        (Array.isArray(value) && !arrayIndex.test(key)) || !Object.hasOwn(value, key)) {
      throw new TypeError('Unresolved reference ' + ref);
    }
    value = value[key];
  }
  return value;
}

// References are whole values, so a number stays a number and arrays keep their shape.
function mapReferences(value, resolve) {
  if (Array.isArray(value)) return value.map(item => mapReferences(item, resolve));
  if (!isRecord(value)) return value;
  if (!Object.hasOwn(value, '$ref')) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapReferences(item, resolve)]));
  }
  const ref = value.$ref;
  if (Object.keys(value).length !== 1 || typeof ref !== 'string') {
    throw new TypeError('A reference must contain exactly one string $ref');
  }
  const [root, ...path] = ref.split('.');
  if (!path.every(key => pathSegment.test(key)) ||
      !(root === 'inputs' && path.length >= 1 || root === 'tasks' && path[1] === 'output')) {
    throw new TypeError('Invalid reference path ' + ref);
  }
  return resolve(root, path, ref);
}

function validateReferences(template, inputs, tasks, owner) {
  mapReferences(template, (root, path, ref) => {
    if (root === 'inputs') return readPath(inputs, path, ref);
    const [id, , field, ...rest] = path;
    const producer = tasks.get(id);
    if (!producer || (owner && !owner.dependsOn.includes(id))) {
      throw new TypeError('Reference must target a declared dependency: ' + ref);
    }
    if (field !== undefined && (!Object.hasOwn(producer.outputSchema, field) ||
        (rest.length && !['object', 'array'].includes(producer.outputSchema[field])) ||
        (rest.length && producer.outputSchema[field] === 'array' && !arrayIndex.test(rest[0])))) {
      throw new TypeError('Reference does not match the producer output schema: ' + ref);
    }
  });
}

export function validateWorkflow(definition) {
  const spec = canonicalJson(definition, 'workflow');
  requireFields(spec, workflowFields, 'workflow');
  if (spec.schemaVersion !== 1 || !isText(spec.workflowId) || !idPattern.test(spec.workflowId) ||
      !isText(spec.name) || !isRecord(spec.inputs) || !Array.isArray(spec.tasks) || !spec.tasks.length) {
    throw new TypeError('Invalid workflow metadata, inputs or tasks');
  }

  const tasks = new Map();
  for (const task of spec.tasks) {
    requireFields(task, taskFields, 'task');
    if (!isText(task.id) || !idPattern.test(task.id) || !isText(task.capability) ||
        !isText(task.instruction) || !isRecord(task.input) || !isRecord(task.outputSchema) ||
        Object.values(task.outputSchema).some(type => !valueTypes.has(type)) ||
        !Array.isArray(task.dependsOn) || task.dependsOn.some(id => !isText(id) || !idPattern.test(id))) {
      throw new TypeError('Invalid task fields, dependencies or output schema');
    }
    if (tasks.has(task.id)) throw new TypeError('Duplicate task ID ' + task.id);
    if (new Set(task.dependsOn).size !== task.dependsOn.length) {
      throw new TypeError('Duplicate dependency for ' + task.id);
    }
    tasks.set(task.id, task);
  }

  for (const task of spec.tasks) {
    for (const id of task.dependsOn) {
      if (!tasks.has(id)) throw new TypeError('Unknown dependency ' + id + ' for ' + task.id);
    }
    validateReferences(task.input, spec.inputs, tasks, task);
  }
  validateReferences(spec.finalOutput, spec.inputs, tasks);

  const pending = new Map(tasks);
  const ordered = [];
  while (pending.size) {
    const ready = [...pending.values()].find(task => task.dependsOn.every(id => !pending.has(id)));
    if (!ready) throw new TypeError('Circular task dependency');
    ordered.push(ready);
    pending.delete(ready.id);
  }
  return { spec, ordered };
}

export function resolveReferences(template, inputs, completed) {
  return mapReferences(template, (root, path, ref) => {
    if (root === 'inputs') return readPath(inputs, path, ref);
    const output = completed.get(path[0]);
    if (!output) throw new TypeError('Referenced task has no verified output: ' + ref);
    return readPath(output, path.slice(2), ref);
  });
}

export function validateOutput(value, outputSchema) {
  const output = canonicalJson(value, 'output');
  requireFields(output, Object.keys(outputSchema), 'output');
  for (const [key, type] of Object.entries(outputSchema)) {
    const item = output[key];
    const actual = item === null ? 'null' : Array.isArray(item) ? 'array' : typeof item;
    if (actual !== type) throw new TypeError('Output ' + key + ' must be ' + type);
  }
  return output;
}
