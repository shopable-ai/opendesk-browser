import {validExactSiteOrigins} from '../local-project-site-scope.js';
import {CONTROLLER_SOURCE_LIMIT,TASK_PACKAGE_LIMIT} from '../source-budgets.js';
import {canonical, digest, digestUtf8, invariant} from '../protocol.js';
import {checkParamsSchemaV2,validateTaskParamsV2} from './params-v2.js';

export const TASK_PACKAGE_FORMAT = 'opendesk.task-package.v1';
export const TASK_MANIFEST_FORMAT = 'opendesk.task.v1';
const SHA256 = /^[a-f0-9]{64}$/;
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,59}$/;
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const KINDS = new Set(['string','number','integer','boolean']);

function object(value, allowed, required = allowed) {
  invariant(value && typeof value === 'object' && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null) &&
    Object.keys(value).every(key => allowed.includes(key)) && required.every(key => Object.hasOwn(value,key)),
    'E_SCHEMA', 'Unexpected task package fields');
}
function label(value, max = 128) {
  invariant(typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= max,
    'E_SCHEMA','Invalid task package text');
}
function validValue(rule, value) {
  if (rule.type === 'string') {
    invariant(typeof value === 'string' && value.length <= (rule.maxLength ?? 1024) &&
      value.length >= (rule.minLength ?? 0),'E_PARAMS','Invalid string parameter');
  } else if (rule.type === 'boolean') invariant(typeof value === 'boolean','E_PARAMS','Invalid boolean parameter');
  else invariant(typeof value === 'number' && Number.isFinite(value) &&
    (rule.type !== 'integer' || Number.isSafeInteger(value)) &&
    (rule.minimum === undefined || value >= rule.minimum) &&
    (rule.maximum === undefined || value <= rule.maximum),'E_PARAMS','Invalid numeric parameter');
  if (rule.enum) invariant(rule.enum.includes(value),'E_PARAMS','Parameter not in allowed choices');
}
export function checkParamsSchema(schema,version=1,paramsUi) {
  if(version===2)return checkParamsSchemaV2(schema,paramsUi);
  invariant(version===1&&paramsUi===undefined,'E_SCHEMA','Unsupported Task parameter schema version or legacy UI metadata');
  object(schema,['type','properties','required','additionalProperties']);
  invariant(schema.type === 'object' && schema.additionalProperties === false,'E_SCHEMA','Parameters must be a closed object');
  invariant(schema.properties && typeof schema.properties==='object' && !Array.isArray(schema.properties),
    'E_SCHEMA','Parameter properties must be an object');
  object(schema.properties,Object.keys(schema.properties));
  const keys = Object.keys(schema.properties);
  invariant(keys.length <= 16 && keys.every(key=>/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(key)),
    'E_SCHEMA','Invalid parameter names');
  invariant(Array.isArray(schema.required) && schema.required.length <= keys.length &&
    new Set(schema.required).size === schema.required.length &&
    schema.required.every(key=>keys.includes(key)),'E_SCHEMA','Invalid required parameters');
  for (const rule of Object.values(schema.properties)) {
    object(rule,['type','title','description','default','enum','minLength','maxLength','minimum','maximum'],
      ['type','title']);
    invariant(KINDS.has(rule.type),'E_SCHEMA','Unsupported parameter type');
    label(rule.title,60);
    if (rule.description !== undefined) label(rule.description,240);
    invariant(['minLength','maxLength'].every(key=>rule[key]===undefined ||
      rule.type==='string' && Number.isSafeInteger(rule[key]) && rule[key]>=0 && rule[key]<=4096),'E_SCHEMA');
    invariant(['minimum','maximum'].every(key=>rule[key]===undefined ||
      ['number','integer'].includes(rule.type) && typeof rule[key]==='number' && Number.isFinite(rule[key])),'E_SCHEMA');
    invariant(rule.minimum===undefined || rule.maximum===undefined || rule.minimum<=rule.maximum,'E_SCHEMA');
    invariant(rule.minLength===undefined || rule.maxLength===undefined || rule.minLength<=rule.maxLength,'E_SCHEMA');
    if (rule.enum !== undefined) invariant(Array.isArray(rule.enum) && rule.enum.length > 0 && rule.enum.length <= 32 &&
      new Set(rule.enum.map(value=>canonical(value))).size===rule.enum.length,'E_SCHEMA','Invalid parameter choices');
    for (const value of rule.enum || []) validValue({...rule,enum:undefined},value);
    if (Object.hasOwn(rule,'default')) validValue(rule,rule.default);
  }
  canonical(schema);
  return schema;
}
export function validateTaskParams(schema, params,version=1,paramsUi) {
  if(version===2)return validateTaskParamsV2(schema,params,paramsUi);
  checkParamsSchema(schema,version,paramsUi);
  object(params,Object.keys(schema.properties),[]);
  const normalized = {};
  for (const [key,rule] of Object.entries(schema.properties)) {
    const supplied = Object.hasOwn(params,key);
    if (!supplied && !Object.hasOwn(rule,'default')) {
      invariant(!schema.required.includes(key),'E_PARAMS',`Missing required parameter: ${key}`);
      continue;
    }
    const value=supplied?params[key]:rule.default;
    validValue(rule,value);
    normalized[key]=value;
  }
  canonical(normalized);
  return normalized;
}
export function validateManifestTaskParams(manifest,params) {
  return validateTaskParams(manifest.paramsSchema,params,manifest.paramsSchemaVersion,manifest.paramsUi);
}
export function requireLegacyTaskParams(manifest) {
  invariant(manifest.paramsSchemaVersion===undefined||manifest.paramsSchemaVersion===1,
    'E_SCHEMA','此入口暂不支持 v2 任务参数，请从「我的 → 参数与运行」打开任务');
}
export function taskScriptId(taskId, version) {
  invariant(ID.test(taskId) && VERSION.test(version) && version.length <= 24,'E_SCHEMA','Invalid task identity');
  return `task:${taskId}:${version}`;
}
export function taskKey(namespace, taskId, version) {
  taskScriptId(taskId,version);
  return `task-candidate:${canonical([namespace,taskId,version])}`;
}
export function installedKey(namespace,taskId) {
  invariant(ID.test(taskId),'E_SCHEMA','Invalid task ID');
  return `task-installed:${canonical([namespace,taskId])}`;
}
export function scriptStorageKey(namespace,id,revision) {
  return `script:${canonical(revision === undefined ? [namespace,id] : [namespace,id,revision])}`;
}
// Optional, hash-covered natural-language contract for NEW immutable Task
// versions. An author-provided description/title alone never proves intent or
// result. These templates only bind explicit Schema parameters; execution
// still requires normal installation identity, permissions and TaskWorkbench.
export function checkTaskIntent(intent, schema) {
  object(intent,['templates','resultTexts'],['templates']);
  invariant(Array.isArray(intent.templates) && intent.templates.length>=1 &&
    intent.templates.length<=6 && new Set(intent.templates).size===intent.templates.length,
    'E_SCHEMA','Task intent needs 1–6 distinct templates');
  const namesOf=text=>{
    const matches=[...text.matchAll(/\{([A-Za-z][A-Za-z0-9_]{0,39})\}/gu)];
    invariant(!/[{}]/u.test(text.replace(/\{[A-Za-z][A-Za-z0-9_]{0,39}\}/gu,'')) &&
      matches.every(match=>Object.hasOwn(schema.properties,match[1])),
    'E_SCHEMA','Task intent uses an undeclared parameter or malformed template');
    return matches.map(match=>match[1]);
  };
  for(const template of intent.templates){
    label(template,320);
    invariant(!/[\r\n]/u.test(template),'E_SCHEMA','Task intent must be one line');
    const names=namesOf(template);
    invariant(schema.required.every(name=>names.includes(name)),
      'E_SCHEMA','Each intent template must bind every required parameter');
  }
  if(intent.resultTexts!==undefined){
    invariant(Array.isArray(intent.resultTexts) && intent.resultTexts.length>=1 &&
      intent.resultTexts.length<=4 && new Set(intent.resultTexts).size===intent.resultTexts.length,
      'E_SCHEMA','Task readback needs 1–4 distinct visible text claims');
    const all=new Set();
    for(const value of intent.resultTexts){
      label(value,160);
      invariant(!/[\r\n\u0000-\u001f\u007f]/u.test(value),'E_SCHEMA','Task readback must be a single JSON-safe line');
      invariant(!/[<>]/u.test(value)&&!/\$\{/u.test(value),'E_SCHEMA','Task readback must be pure JSON text');
      for(const name of namesOf(value))all.add(name);
    }
    invariant(Array.isArray(intent.resultTexts)&&Reflect.ownKeys(intent.resultTexts).length===intent.resultTexts.length+1,
      'E_SCHEMA','Task readback must be a dense JSON array');
    invariant(schema.required.length===0||schema.required.some(name=>all.has(name)),
      'E_SCHEMA','Task readback must include a user-bound parameter');
  }
  return intent;
}

const TARGET_MODES=new Set(['owned','borrowed']);
const TRIGGER_PROTOCOLS=new Set(['webflow.task.intent.v1','webflow.task.intent.v2']);
const TRIGGER_RETURN_MODES=new Set(['none','draft','send']);
const PHASE_ID=/^[a-zA-Z0-9._-]{1,32}$/;

function validEntryUrl(value){
  if(typeof value!=='string'||!value||value.length>2048||/[\s\u0000-\u001f\u007f\\]/u.test(value))return null;
  try{
    const u=new URL(value);
    return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname&&!u.hostname.includes('*')?u:null;
  }catch{return null;}
}
function checkUniqueList(v,max,checkItem,msg,min=1){
  invariant(Array.isArray(v)&&v.length>=min&&v.length<=max&&new Set(v).size===v.length&&v.every(checkItem),'E_SCHEMA',msg);
}
function checkBooleans(obj,keys,scope){
  for(const k of keys)invariant(obj[k]===undefined||typeof obj[k]==='boolean','E_SCHEMA',`Bad ${scope}.${k}`);
}
function checkDeclarativeExecution(execution,manifest){
  invariant(execution&&typeof execution==='object'&&!Array.isArray(execution)&&!Object.hasOwn(execution,'targetDisposition')&&
    execution.targetMode!=='active-tab'&&execution.defaultTargetMode!=='active-tab'&&
    !(Array.isArray(execution.targetModes)&&execution.targetModes.includes('active-tab')),'E_SCHEMA','Invalid execution');
  object(execution,['targetModes','defaultTargetMode','fixedEntryUrl','readOnly'],[]);
  invariant(Object.keys(execution).length>=1,'E_SCHEMA','Empty execution');
  if(execution.targetModes!==undefined)checkUniqueList(execution.targetModes,2,m=>TARGET_MODES.has(m),'Invalid targetModes');
  if(execution.defaultTargetMode!==undefined){
    invariant(TARGET_MODES.has(execution.defaultTargetMode),'E_SCHEMA','Invalid defaultTargetMode');
    if(execution.targetModes!==undefined)invariant(execution.targetModes.includes(execution.defaultTargetMode),'E_SCHEMA','Mismatched defaultTargetMode');
  }
  if(execution.fixedEntryUrl!==undefined){
    const url=validEntryUrl(execution.fixedEntryUrl);
    invariant(url&&manifest.siteOrigins.includes(url.origin),'E_PERMISSION','fixedEntryUrl origin mismatch');
  }
  checkBooleans(execution,['readOnly'],'execution');
}
function checkPageTriggerPolicy(policy){
  object(policy,['protocols','returnModes','allowedPhases','requireExplicitParams','allowAutoGrant','requireOneShotPermit'],[]);
  invariant(Object.keys(policy).length>=1,'E_SCHEMA','Empty pageTriggerPolicy');
  if(policy.protocols!==undefined)checkUniqueList(policy.protocols,2,p=>TRIGGER_PROTOCOLS.has(p),'Invalid protocols');
  if(policy.returnModes!==undefined)checkUniqueList(policy.returnModes,3,m=>TRIGGER_RETURN_MODES.has(m),'Invalid returnModes');
  if(policy.allowedPhases!==undefined)checkUniqueList(policy.allowedPhases,8,p=>typeof p==='string'&&PHASE_ID.test(p),'Invalid allowedPhases');
  checkBooleans(policy,['requireExplicitParams','allowAutoGrant','requireOneShotPermit'],'pageTriggerPolicy');
}
function checkVariableParamPolicy(policy,manifest){
  object(policy,['variableKeys','fixedValues','allowDefaults','requireDeclaredRequired'],[]);
  invariant(Object.keys(policy).length>=1,'E_SCHEMA','Empty variableParamPolicy');
  const props=Object.keys(manifest.paramsSchema.properties),variableSet=new Set();
  if(policy.variableKeys!==undefined){
    checkUniqueList(policy.variableKeys,16,key=>typeof key==='string'&&props.includes(key),'Invalid variableKeys');
    for(const key of policy.variableKeys)variableSet.add(key);
  }
  if(policy.fixedValues!==undefined){
    invariant(policy.fixedValues&&typeof policy.fixedValues==='object'&&!Array.isArray(policy.fixedValues)&&
      [Object.prototype,null].includes(Object.getPrototypeOf(policy.fixedValues)),'E_SCHEMA','Invalid fixedValues');
    invariant(Object.keys(policy.fixedValues).every(key=>props.includes(key)&&!variableSet.has(key)),'E_SCHEMA','Invalid fixedValues keys');
    for(const [key,val] of Object.entries(policy.fixedValues)){
      try{
        if(manifest.paramsSchemaVersion===2)
          validateTaskParamsV2({type:'object',additionalProperties:false,required:[key],properties:{[key]:manifest.paramsSchema.properties[key]}},{[key]:val});
        else validValue(manifest.paramsSchema.properties[key],val);
      }catch{invariant(false,'E_SCHEMA',`Invalid fixedValues.${key}`);}
    }
  }
  checkBooleans(policy,['allowDefaults','requireDeclaredRequired'],'variableParamPolicy');
}

export function validateTaskManifest(manifest) {
  const required=['format','taskId','version','title','description','author','source','siteOrigins',
    'permissions','entryFormat','program','paramsSchema'];
  object(manifest,[...required,'intent','deadlineMs','targetDisposition','paramsSchemaVersion','paramsUi',
    'execution','pageTriggerPolicy','variableParamPolicy'],required);
  // Target retention must be explicitly reviewed in the immutable manifest.
  // Legacy packages omit the field and continue closing owned tabs.
  invariant(manifest.targetDisposition===undefined ||
    manifest.targetDisposition==='retain-on-success','E_SCHEMA','Unreviewed Task target disposition');
  invariant(manifest.format===TASK_MANIFEST_FORMAT && ID.test(manifest.taskId) &&
    VERSION.test(manifest.version) && manifest.version.length<=24,'E_SCHEMA','Unsupported task version');
  for(const key of ['title','author','source']) label(manifest[key],key==='title'?100:160);
  label(manifest.description,800);
  invariant(validExactSiteOrigins(manifest.siteOrigins),'E_PERMISSION',
    'Task requires 1–8 unique canonical exact HTTP(S) origins');
  invariant(Array.isArray(manifest.permissions) && manifest.permissions.length>=1 && manifest.permissions.length<=5 &&
    manifest.permissions[0]==='page.automation' &&
    new Set(manifest.permissions).size===manifest.permissions.length &&
    manifest.permissions.slice(1).every(permission=>['storage.persistent','network','network.localRelay','media.read'].includes(permission)) &&
    (!manifest.permissions.includes('network.localRelay') || manifest.permissions.includes('network')),
    'E_PERMISSION','Task v1 requires page.automation; local relay additionally requires network and network.localRelay');
  invariant(manifest.deadlineMs===undefined || Number.isSafeInteger(manifest.deadlineMs) &&
    manifest.deadlineMs>=1000 && manifest.deadlineMs<=120000,'E_SCHEMA','Invalid Task deadlineMs');
  invariant(manifest.entryFormat==='async-main','E_SCHEMA','Task entry must be async main()');
  object(manifest.program,['revision','sourceHash']);
  invariant(Number.isSafeInteger(manifest.program.revision) && manifest.program.revision>0 &&
    SHA256.test(manifest.program.sourceHash),'E_SCHEMA','Invalid immutable program reference');
  checkParamsSchema(manifest.paramsSchema,manifest.paramsSchemaVersion,manifest.paramsUi);
  if(manifest.intent!==undefined)checkTaskIntent(manifest.intent,manifest.paramsSchema);
  if(manifest.execution!==undefined)checkDeclarativeExecution(manifest.execution,manifest);
  if(manifest.pageTriggerPolicy!==undefined)checkPageTriggerPolicy(manifest.pageTriggerPolicy);
  if(manifest.variableParamPolicy!==undefined)checkVariableParamPolicy(manifest.variableParamPolicy,manifest);
  canonical(manifest);
  return manifest;
}
export async function verifyTaskPackage(value) {
  object(value,['format','manifest','manifestHash','sourceUtf8']);
  invariant(value.format===TASK_PACKAGE_FORMAT && typeof value.sourceUtf8==='string' &&
    new TextEncoder().encode(value.sourceUtf8).byteLength<=CONTROLLER_SOURCE_LIMIT &&
    new TextEncoder().encode(JSON.stringify(value)).byteLength<=TASK_PACKAGE_LIMIT,'E_LIMIT','Invalid or oversized task package');
  validateTaskManifest(value.manifest);
  invariant(SHA256.test(value.manifestHash) &&
    await digest(value.manifest)===value.manifestHash,'E_HASH','Task manifest checksum mismatch');
  invariant(await digestUtf8(value.sourceUtf8)===value.manifest.program.sourceHash,'E_HASH','Task script checksum mismatch');
  invariant(/\basync\s+function\s+main\s*\(/.test(value.sourceUtf8),'E_SCHEMA','Task v1 requires async function main()');
  return structuredClone(value);
}
export async function createTaskPackage(manifest, sourceUtf8) {
  validateTaskManifest(manifest);
  invariant(await digestUtf8(sourceUtf8)===manifest.program.sourceHash,'E_HASH','Script does not match revision');
  return verifyTaskPackage({format:TASK_PACKAGE_FORMAT,manifest,manifestHash:await digest(manifest),sourceUtf8});
}
