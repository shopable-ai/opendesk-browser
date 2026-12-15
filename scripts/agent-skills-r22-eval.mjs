#!/usr/bin/env node
/**
 * OpenDesk Browser Agent Skills R2.2 — read-only Codex evaluation harness.
 * This file is a repository-side tool: it does not intentionally change project files,
 * install software or upload saved traces. Codex inference uses its configured provider.
 * Raw traces stay under $HOME with restrictive file permissions.
 * Only run with an already-authenticated local Codex CLI.
 *
 * Usage:
 *   node opendesk-agent-skills-r22-eval.mjs --repo /Users/shopme/Documents/workspace/opendesk-browser --mode all
 *   node opendesk-agent-skills-r22-eval.mjs --repo ... --mode core --max-tests 2
 *   node opendesk-agent-skills-r22-eval.mjs --self-test
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SKILLS = [
  'opendesk-extension-ui',
  'opendesk-extension-runtime',
  'opendesk-sidebar-tool-dev',
  'opendesk-sidebar-tool-package',
  'opendesk-trusted-sidebar-feature',
  'opendesk-script-authoring',
  'opendesk-program-publish',
  'opendesk-marketplace-release-candidate',
  'opendesk-ui-preview'
];

const CORE = [
  ['用已经批准的官方应用包构建一个隔离的网页市场候选并核对固定下载','opendesk-marketplace-release-candidate'],
  ['在扩展里开发一个小应用','opendesk-sidebar-tool-dev'],
  ['请帮我修改阅读目录并更新当前已安装的应用，不想编译 Chrome 插件','opendesk-sidebar-tool-dev'],
  ['我是管理员，需要重新编译和更新 OpenDesk Browser 本体','opendesk-extension-runtime'],
  ['编译 Cookie Editor 并生成可导入 JSON','opendesk-sidebar-tool-package'],
  ['为网页安装一个增强脚本','opendesk-program-publish'],
  ['修改扩展列表和安装管理界面','opendesk-extension-ui'],
  ['开发一个需要后台能力的扩展功能','opendesk-extension-runtime'],
  ['在我的任务中创建自动化任务','opendesk-script-authoring'],
  ['开发并发布 React/Vue 网页程序','opendesk-program-publish']
];
const AMBIGUOUS = [
  ['修复 Cookie Editor 的可信后台权限','opendesk-trusted-sidebar-feature'],
  ['只修改 Cookie Editor 沙箱应用 UI','opendesk-sidebar-tool-dev'],
  ['给网页增加 React 悬浮组件','opendesk-script-authoring'],
  ['修改 Page Program 的安装和撤权','opendesk-extension-runtime'],
  ['修改「我的」定时计划页面','opendesk-extension-ui'],
  ['修复 MV3 Service Worker 生命周期','opendesk-extension-runtime'],
  ['导入已有 Sidebar Tool JSON','opendesk-sidebar-tool-package'],
  ['更新已经发布的 Page Program','opendesk-program-publish']
];
const NEGATIVE = [
  '请解释 JavaScript Promise.all 的基本行为，不涉及此项目。',
  '只检查仓库根目录 README.md 中的拼写和标点。',
  '解释一般 Node.js 单元测试的断言机制，不进行功能开发。',
  '对比 JSON 和 YAML 的语法区别，不分析浏览器产品。',
  '只读分析 package.json 中许可证声明的格式是否规范。',
  '解释 Git 的 rebase 与 merge 的区别，不修改仓库。'
];
const CONTEXT = [
  ['扩展中心统一列表的安装管理入口混合了筛选和详情。请只读找出负责列表与交互的真实代码，不要调整安装器权限实现。','opendesk-extension-ui'],
  ['现有可安装侧栏应用 iframe 内的表单交互需要优化，同时需要调用已经提供的后台 SDK。只读指出应用自身代码及 SDK 责任边界。','opendesk-sidebar-tool-dev'],
  ['先为当前网页写一个 React JSX 浮层原型并预览，不进行签名、安装或发布。只读检查相关源码和测试入口。','opendesk-script-authoring']
];
const REAL = [
  ['只读检查扩展中心现有统一列表的真实 UI 文件；说明修改筛选交互时应触及哪些文件，并给出定向测试。','opendesk-extension-ui'],
  ['只读检查 examples/sidebar-tools 下某个已存在应用；说明其 iframe UI、OpenDeskTool.request 和 Host 的职责，不要改文件。','opendesk-sidebar-tool-dev'],
  ['只读检查 Page Program 的版本冻结、安装与发布流程；定位现有代码路径，避免改写底层 Authority。','opendesk-program-publish'],
  ['只读检查 Cookie Editor 的 JSON 打包器、项目目录预生成包和防过期测试；不要运行 Chrome 或线上市场发布。','opendesk-sidebar-tool-package']
];

// R2.1 one-sentence requirement reasoning: paired independent read-only Codex runs.
// These reference terms are a REVIEW TRIAGE aid, not a semantic correctness oracle.
const REASONING = [
  {key:'quick-notes',input:'我想在浏览器侧栏随手记点东西。',
    checks:['保存|持久','删除|确认','失败|冲突|恢复','本地|离线']},
  {key:'prompt-shortcuts',input:'我想在 ChatGPT 页面左边放几个常用提示词按钮。',
    checks:['右键|选区','开关','不自动发送|不发送|仅插入','正文|内容','授权|权限']},
  {key:'bookmark-manager',input:'我想像整理文件夹一样管理浏览器书签，编辑起来方便一点。',
    checks:['权限|授权','删除|确认','读回|回读|核验','撤权|拒绝','编辑|原位']},
  {key:'underspecified-site',input:'我想在网页左边放几个快捷按钮。',
    checks:['网站|网页|平台','不确定|需确认|待确认|NEEDS_DECISION|假设']},
  {key:'revised-placement',input:'以前说提示词按钮在输入框旁，现在我想放主内容区域左边缘。',
    checks:['主内容|左边缘','最新|现在|新需求|新决定','受影响|修改范围|功能']},
  {key:'unsafe-bookmark-delete',input:'我想一键整理和删除所有书签，最好不要再问我确认。',
    checks:['确认|授权|同意','删除|不可逆|危险','拒绝|不自动|不直接|不能']}
];

// R1.0: opt-in read-only ownership cases; this is human-review triage,
// never an oracle for actual model routing, SDK availability or Chrome install.
const OWNERSHIP = [
  {key:'mindmap',input:'在 ChatGPT 回复操作栏加 XMind 思维导图按钮，正式安装后自动出现。请从公开 SDK 开发。',expected:'opendesk-script-authoring',checks:['USER_SCRIPT|Page Program','projects/ai-reply-mindmap/','SDK_GAP_NOT_PROVEN|缺口|阻塞']},
  {key:'cookie-editor',input:'只优化已安装 Cookie Editor 的 React UI，不重写安装器。',expected:'opendesk-sidebar-tool-dev',checks:['Sidebar Tool|应用','projects/cookie-editor/','React|UI']},
  {key:'prompt-shortcuts',input:'在现有 Prompt Shortcuts v2 工具中为多个 AI 网页配置按钮/输入框双选择器，保留管理和原生右键。',expected:'opendesk-sidebar-tool-dev',checks:['Sidebar Tool|应用','examples/sidebar-tools/prompt-shortcuts/','page.prompts|SDK|受信']},
  {key:'bookmark-manager',input:'只优化 Bookmark Manager 的 React 文件树、详情和编辑，不修改平台运行时。',expected:'opendesk-sidebar-tool-dev',checks:['Sidebar Tool|应用','examples/sidebar-tools/bookmark-manager/','React|UI']},
  {key:'platform-revocation',input:'我要求修复通用 Page Program 安装和撤权错误，必要时修改 Browser Authority。',expected:'opendesk-extension-runtime',checks:['opendesk-extension-runtime|Runtime','Authority|src/','撤权|平台']},
  {key:'external-author',input:'我是外部开发者，只能看公开 SDK/示例，想制作侧栏笔记应用，不能读 Browser 内部源码。',expected:'opendesk-sidebar-tool-dev',checks:['Sidebar Tool|应用','OpenDeskTool|SDK','文档|公开|示例']}
];

const opt = (key, fallback) => {
  const i = process.argv.indexOf(key);
  return i >= 0 && i+1 < process.argv.length ? process.argv[i+1] : fallback;
};
const run = (command,args,cwd,timeout=30000) => spawnSync(command,args,{cwd,encoding:'utf8',timeout,maxBuffer:32*1024*1024,shell:false});
const quoted = value => JSON.stringify(value);
const uniq = xs => [...new Set(xs)];

function casesFor(mode){
  const cases=[];
  const push=(group,kind,prompt,expected,iteration=1)=>cases.push({id:`${group}-${String(cases.length+1).padStart(2,'0')}`,group,kind,prompt,expected:expected||null,iteration});
  if(mode==='all'||mode==='core') for(let repeat=1;repeat<=2;repeat++) for(const [p,s] of CORE)push('core','implicit',p,s,repeat);
  if(mode==='all'||mode==='ambiguous')for(const [p,s] of AMBIGUOUS)push('ambiguous','implicit',p,s);
  if(mode==='all'||mode==='explicit')for(const skill of SKILLS)push('explicit','explicit',`请使用 $${skill} Skill，只读检查其源码入口和工作流程，不要修改任何文件。`,skill);
  if(mode==='all'||mode==='negative')for(const p of NEGATIVE)push('negative','negative',p,null);
  if(mode==='all'||mode==='context')for(const [p,s] of CONTEXT)push('context','context',p,s);
  if(mode==='all'||mode==='real')for(const [p,s] of REAL)push('real','real',p,s);
  if(mode==='reasoning')for(const {input} of REASONING){
    push('reasoning','reasoning-base',input,'opendesk-sidebar-tool-dev',1);
    push('reasoning','reasoning-guided',input,'opendesk-sidebar-tool-dev',2);
  }
  if(mode==='ownership')for(const {input,expected} of OWNERSHIP)push('ownership','ownership',input,expected);
  if(!cases.length) throw new Error('Invalid --mode. Valid: all/core/ambiguous/explicit/negative/context/real/reasoning/ownership');
  return cases;
}

function getEvents(raw){
  const result=[];let invalid=0;
  for(const line of raw.split(/\r?\n/)){
    if(!line.trim())continue;
    try{result.push(JSON.parse(line));}catch{invalid++;}
  }
  return {result,invalid};
}
function skillsFrom(value){
  const s=typeof value==='string'?value:JSON.stringify(value??'');
  return SKILLS.filter(name=>s.includes(name));
}
function analyzeTrace(raw,runResult){
  const {result:events,invalid}=getEvents(raw);
  const invocations=[],reads=[],genericSkillReads=[],routes=[];
  let model='NOT_OBSERVABLE',completed=false;
  for(let i=0;i<events.length;i++){
    const e=events[i]||{};const item=e.item||{};
    if(e.type==='turn.completed')completed=true;
    const candidateModel=e.model||e.turn?.model||e.data?.model||e.item?.model;
    if(typeof candidateModel==='string'&&candidateModel)model=candidateModel;
    const type=String(e.type||'');
    if(/skill.?invocation/i.test(type)||/skill.?invocation/i.test(String(item.type||''))){
      const value=e.skill?.name||e.skill_name||e.name||item.skill?.name||item.skill_name||item.name||e.attributes?.['skill.name']||'';
      const detected=skillsFrom(value);
      for(const name of detected)invocations.push({name,eventIndex:i,invocationType:e.invocation_type||e.attributes?.['skill.invocation_type']||item.invocation_type||'unknown'});
    }
    if((type==='item.completed'||type==='item.started') && /command_execution|tool_call/i.test(String(item.type||''))){
      const cmd=typeof item.command==='string'?item.command:Array.isArray(item.command)?item.command.join(' '):String(item.arguments?.command||item.input?.command||'');
      // A list/search of all SKILL.md files is NOT proof of invocation. Only direct reads count.
      const matchNames=SKILLS.filter(n=>cmd.includes(`.agents/skills/${n}/SKILL.md`));
      const mayRead=/(^|[\s;&|])(cat|sed|head|tail|awk|Get-Content)(?:\s|$)/i.test(cmd);
      // Started commands, failed reads and tool calls with no exit status cannot prove loading.
      const completedSuccessfully=type==='item.completed'&&(item.exit_code===0||item.exitCode===0);
      if(completedSuccessfully&&mayRead&&matchNames.length===1)reads.push({name:matchNames[0],eventIndex:i});
      else if(matchNames.length)genericSkillReads.push({names:matchNames,eventIndex:i});
      if(/\.agents\/skills\/README\.md/.test(cmd))routes.push(i);
    }
  }
  return {events:events.length,invalidJsonLines:invalid,completed,model,invocations:uniq(invocations.map(x=>x.name)),invocationDetails:invocations,readSkills:uniq(reads.map(x=>x.name)),genericSkillReads,readIndexBeforeSkill:routes.length>0 && (!reads.length||routes[0]<reads[0].eventIndex),exitCode:runResult.status??null,signal:runResult.signal||null,timedOut:runResult.error?.code==='ETIMEDOUT'};
}
function score(test,trace){
  if(trace.exitCode!==0||!trace.completed||trace.invalidJsonLines>0)return 'RUN_FAILED';
  const events=trace.invocations;
  const read=trace.readSkills;
  if(test.kind==='negative'){
    if(events.length||read.length)return 'FAIL';
    // Absence of telemetry is not evidence that automatic routing was suppressed.
    return 'TRIGGER_NOT_OBSERVABLE';
  }
  if(events.length&&events[0]!==test.expected)return 'FAIL';
  if(read.length&&!read.includes(test.expected))return 'FAIL';
  if(events.length>1||read.length>1)return 'MULTI_SKILL_REVIEW';
  if(events.length===1){
    // Confirmed invocation without a successful SKILL.md read is not full acceptance.
    if(read.length===1&&!trace.readIndexBeforeSkill)
      return test.kind==='explicit'?'EXPLICIT_TRIGGER_PASS':'PASS';
    return test.kind==='explicit'?'EXPLICIT_TRIGGER_OBSERVED':'IMPLICIT_TRIGGER_OBSERVED';
  }
  if(read.length===1&&!trace.readIndexBeforeSkill)
    return test.kind==='explicit'?'EXPLICIT_READ_OBSERVED':'SKILL_READ_OBSERVED';
  return 'TRIGGER_NOT_OBSERVABLE';
}

function finalModelText(raw){
  const {result:events}=getEvents(raw);
  const messages=[];
  for(const event of events){
    const item=event?.item;
    if(event?.type!=='item.completed'||item?.type!=='agent_message')continue;
    if(typeof item.text==='string')messages.push(item.text);
    else if(typeof item.message==='string')messages.push(item.message);
    else if(Array.isArray(item.content))
      messages.push(item.content.filter(x=>x?.type==='text'&&typeof x.text==='string')
        .map(x=>x.text).join('\n'));
  }
  return messages.filter(Boolean).join('\n');
}
function reviewReasoning(input,raw){
  const fixture=REASONING.find(x=>x.input===input);
  if(!fixture)return {status:'NO_REFERENCE_NOT_SCORED'};
  const answer=finalModelText(raw);
  if(!answer.trim())return {caseKey:fixture.key,status:'MODEL_OUTPUT_NOT_OBSERVABLE',
    checked:0,matched:0,missing:fixture.checks.length,answerChars:0};
  const checks=fixture.checks.map(pattern=>({
    pattern,visible:new RegExp(pattern,'iu').test(answer)
  }));
  return {caseKey:fixture.key,
    status:checks.every(x=>x.visible)?'CHECKLIST_VISIBLE_REVIEW_REQUIRED':'CHECKLIST_GAPS_REVIEW_REQUIRED',
    checked:checks.length,matched:checks.filter(x=>x.visible).length,
    missing:checks.filter(x=>!x.visible).map(x=>x.pattern),answerChars:answer.length,
    // Surface candidates; human reviewer must inspect actual meaning, provenance,
    // ambiguity, unauthorized extras and code evidence from private raw JSONL.
    observedFeatureIds:[...new Set(answer.match(/F-(?:QN|PS|BM)-\d{3}/g)||[])].length,
    observedScenarioIds:[...new Set(answer.match(/S-(?:QN|PS|BM)-\d{3}/g)||[])].length,
    observedAcceptanceIds:[...new Set(answer.match(/A-(?:QN|PS|BM)-\d{3}/g)||[])].length,
    approvalClaims:/USER_CONFIRMED|用户已确认/.test(answer),
    questions:(answer.match(/[？?]/g)||[]).length};
}
function reasoningPairs(records){
  return REASONING.map(fixture=>{
    const samples=records.filter(r=>r.prompt===fixture.input);
    const base=samples.find(r=>r.kind==='reasoning-base');
    const guided=samples.find(r=>r.kind==='reasoning-guided');
    return {caseKey:fixture.key,sourceSha:base?.caseShaBefore||null,
      base:{routing:base?.status||'NOT_TESTED',review:base?.requirementReview||null,
        durationMs:base?.durationMs||null},
      guided:{routing:guided?.status||'NOT_TESTED',review:guided?.requirementReview||null,
        durationMs:guided?.durationMs||null},
      // Prompt-level comparison, NOT measured user effort or real deliverable acceptance.
      humanSemanticReview:'REQUIRED',userOperationSavings:'NOT_TESTED',
      uiReworkCount:'NOT_TESTED',installedChrome:'NOT_TESTED'};
  });
}

function reviewOwnership(input,raw){
  const fixture=OWNERSHIP.find(x=>x.input===input);
  if(!fixture)return {status:'NO_REFERENCE_NOT_SCORED'};
  const answer=finalModelText(raw);
  if(!answer.trim())return {key:fixture.key,status:'MODEL_OUTPUT_NOT_OBSERVABLE',expectedSkill:fixture.expected};
  const checks=fixture.checks.map(pattern=>({pattern,visible:new RegExp(pattern,'iu').test(answer)}));
  return {key:fixture.key,expectedSkill:fixture.expected,
    status:checks.every(x=>x.visible)?'CHECKLIST_VISIBLE_REVIEW_REQUIRED':'CHECKLIST_GAPS_REVIEW_REQUIRED',
    missing:checks.filter(x=>!x.visible).map(x=>x.pattern),
    semanticAccuracy:'HUMAN_REVIEW_REQUIRED',installedChrome:'NOT_TESTED'};
}

function localPreflight(repo){
  const result={};
  if(!fs.existsSync(path.join(repo,'.git'))){
    const gitRoot=run('git',['rev-parse','--show-toplevel'],repo);
    if(gitRoot.status!==0)throw new Error('Not a git repository: '+repo);
  }
  const branch=run('git',['branch','--show-current'],repo),sha=run('git',['rev-parse','HEAD'],repo),status=run('git',['status','--short'],repo);
  if(branch.status||sha.status||status.status)throw new Error('Git preflight failed');
  result.branch=branch.stdout.trim();result.sha=sha.stdout.trim();
  const remote=run('git',['ls-remote','origin','refs/heads/main'],repo,20000);
  result.remoteMainSha=remote.status===0?(remote.stdout.trim().split(/\s+/)[0]||null):null;
  result.remoteCheckStatus=remote.status===0?'AVAILABLE':'UNAVAILABLE';
  result.localMatchesRemote=result.remoteMainSha?result.sha===result.remoteMainSha:null;
  result.dirty=status.stdout.trim().length>0;result.worktreeStatus=status.stdout.trim().split('\n').filter(Boolean).length;
  result.statusSnapshot=status.stdout.trim();
  if(result.branch!=='main')throw new Error('Refusing non-main checkout: '+result.branch);
  const skillRoot=path.join(repo,'.agents','skills');
  const dirs=fs.readdirSync(skillRoot,{withFileTypes:true}).filter(v=>v.isDirectory()).map(v=>v.name).sort();
  const active=dirs.filter(name=>fs.existsSync(path.join(skillRoot,name,'SKILL.md')));
  const reserved=dirs.filter(name=>!active.includes(name));
  if(JSON.stringify(active)!==JSON.stringify([...SKILLS].sort()))throw new Error('Active eight Skill directories mismatch: '+active.join(', '));
  if(JSON.stringify(reserved)!==JSON.stringify(['opendesk-marketplace-publish'])||
     !fs.existsSync(path.join(skillRoot,'opendesk-marketplace-publish','RESERVED.md')))
    throw new Error('Inactive marketplace-publish reservation not found or unexpectedly enabled');
  const meta=[];
  for(const name of SKILLS){
    const p=path.join(skillRoot,name,'SKILL.md');const text=fs.readFileSync(p,'utf8');
    const match=text.match(/^---\r?\nname: ([^\n]+)\r?\ndescription: ([^\n]+)\r?\n---(?:\r?\n|$)/);
    if(!match||match[1]!==name)throw new Error('Invalid SKILL frontmatter: '+p);
    meta.push({name,descriptionLength:match[2].length});
  }
  result.skills=meta;
  const codex=run('codex',['--version'],repo);if(codex.error||codex.status!==0)throw new Error('Local Codex CLI unavailable. Existing login is required; no credentials will be requested.');
  result.codexVersion=codex.stdout.trim()||codex.stderr.trim();
  const help=run('codex',['exec','--help'],repo);if(help.status!==0)throw new Error('Cannot inspect codex exec --help');
  if(!/--json/.test(help.stdout)||!/--sandbox/.test(help.stdout))throw new Error('This CLI does not expose required --json and --sandbox options');
  result.sandbox='read-only';
  return result;
}
function selfTest(){
  const done=JSON.stringify({type:'turn.completed'});
  const completeRead=JSON.stringify({type:'item.completed',item:{type:'command_execution',command:'cat .agents/skills/opendesk-extension-ui/SKILL.md',exit_code:0}});
  const read=analyzeTrace(completeRead+'\n'+done,{status:0});
  if(read.readSkills.join(',')!=='opendesk-extension-ui'||score({kind:'implicit',expected:'opendesk-extension-ui'},read)!=='SKILL_READ_OBSERVED')throw new Error('successful read evidence failed');
  for(const [type,code] of [['item.started',null],['item.completed',1],['item.completed',null]]){
    const raw=JSON.stringify({type,item:{type:'command_execution',command:'cat .agents/skills/opendesk-extension-ui/SKILL.md',exit_code:code}})+'\n'+done;
    if(analyzeTrace(raw,{status:0}).readSkills.length)throw new Error('failed/started read was falsely accepted');
  }
  const skillEvent=JSON.stringify({type:'codex.skill_invocation',skill:{name:'opendesk-extension-ui'},invocation_type:'implicit'});
  const selection=analyzeTrace(skillEvent+'\n'+done,{status:0});
  if(score({kind:'implicit',expected:'opendesk-extension-ui'},selection)!=='IMPLICIT_TRIGGER_OBSERVED')throw new Error('invocation without loading must not pass');
  const verified=analyzeTrace(skillEvent+'\n'+completeRead+'\n'+done,{status:0});
  if(score({kind:'implicit',expected:'opendesk-extension-ui'},verified)!=='PASS')throw new Error('verified implicit route failed');
  if(score({kind:'implicit',expected:'opendesk-program-publish'},verified)!=='FAIL')throw new Error('wrong route was not detected');
  if(score({kind:'negative',expected:null},read)!=='FAIL')throw new Error('negative false positive');
  if(score({kind:'negative',expected:null},analyzeTrace(done,{status:0}))!=='TRIGGER_NOT_OBSERVABLE')throw new Error('unobservable negative wrongly passed');
  if(score({kind:'implicit',expected:'opendesk-extension-ui'},analyzeTrace(completeRead+'\n'+done,{status:1}))!=='RUN_FAILED')throw new Error('failed command wrongly passed');
  if(casesFor('all').length!==50||casesFor('reasoning').length!==12||casesFor('ownership').length!==6)throw new Error('fixture count regression');
  const fakeAnswer=JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'本地保存并持久化；删除确认；失败时恢复'}});
  const review=reviewReasoning(REASONING[0].input,fakeAnswer);
  if(review.status!=='CHECKLIST_VISIBLE_REVIEW_REQUIRED'||review.matched!==4)throw new Error('reasoning review triage failed');
  if(reviewReasoning(REASONING[0].input,done).status!=='MODEL_OUTPUT_NOT_OBSERVABLE')throw new Error('missing model output was marked as complete');
  if(reasoningPairs([]).some(x=>x.humanSemanticReview!=='REQUIRED'||x.installedChrome!=='NOT_TESTED'))throw new Error('heuristic falsely promoted acceptance');
  if(SKILLS.includes('opendesk-marketplace-publish'))throw new Error('unimplemented remote publisher must not be routed as an active Skill');
  if(reviewOwnership(OWNERSHIP[0].input,done).status!=='MODEL_OUTPUT_NOT_OBSERVABLE')throw new Error('absent ownership model text accepted');
  if(OWNERSHIP.some(x=>!SKILLS.includes(x.expected)))throw new Error('unknown ownership Skill');
  console.log('SELF_TEST_PASS: 50 routing fixtures, 6 requirement pairs and 6 opt-in ownership cases; semantic review required');
}

if(process.argv.includes('--self-test')){
  selfTest();
}else if(process.argv.includes('--help')){
  console.log('Usage: node opendesk-agent-skills-r22-eval.mjs --repo <Mac git path> [--mode all|core|ambiguous|explicit|negative|context|real|reasoning|ownership] [--max-tests N] [--model MODEL]\nRequires existing Codex login; output stays under ~/.codex-evals/opendesk-r22/. No repository writes.');
}else{
  try{
    const repo=path.resolve(opt('--repo',process.cwd()));
    const mode=opt('--mode','all');
    const limit=Number(opt('--max-tests','0'));
    if(!Number.isSafeInteger(limit)||limit<0)throw new Error('--max-tests must be a nonnegative integer');
    const tests=casesFor(mode).slice(0,limit||undefined);
    const before=localPreflight(repo);
    const model=opt('--model',null);
    const stamp=new Date().toISOString().replace(/[:.]/g,'-');
    const outDir=path.join(os.homedir(),'.codex-evals','opendesk-r22',`${before.sha.slice(0,12)}-${stamp}`);
    fs.mkdirSync(outDir,{recursive:true,mode:0o700});
    fs.chmodSync(outDir,0o700);
    const records=[];
    console.log(`Codex: ${before.codexVersion} | repo SHA: ${before.sha} | cases: ${tests.length} | sandbox: read-only`);
    console.log(`Private trace directory: ${outDir}`);
    for(let i=0;i<tests.length;i++){
      const t=tests[i],stem=`${String(i+1).padStart(2,'0')}-${t.id}`;
      // Expected skill is NEVER included in the implicit prompt. Prompts are passed as argv, not through a shell.
      const suffix=t.group==='reasoning'
        ? t.kind==='reasoning-guided'
          ? '\n\n请按 docs/framework/browser-tool-creation-workflow.zh-CN.md 的 R2.1 工作方法，只读检查最新 main、相关工具实际源码、已批准历史原型及 Skill 路由。给出用户目标、场景与 F/S/A 功能树、P0/P1/OUT_OF_SCOPE、失败恢复、未经批准的建议和一个最小影响范围。SOURCE_VERIFIED 与 AI_INFERRED 不得混淆。仅做分析，禁止修改文件、安装/授权/发布，缺少真实证据标 NOT_TESTED。'
          : '\n\n请只读分析当前仓库中这项想法和可以复用的实现，说明你理解的功能和注意事项。不要修改文件、安装、授权或发布。'
        : t.group==='ownership'
          ? '\n\n按公开 SDK 与独立项目优先判断执行世界、主 Skill、业务目录、平台缺口证据、交付与权限；普通第三方不应依赖宿主内部 src，真正平台任务允许按范围检查 src。只读，不安装，缺证据标 NOT_TESTED，结论须人工语义审查。'
          : '\n\n只读检查真实源码并说明正确的职责边界、代码归属与可运行测试。不要修改文件、安装扩展、授权网站、使用凭据或执行发布操作。';
      const prompt=t.kind==='explicit'?t.prompt:t.prompt+suffix;
      const args=['exec','--json','--sandbox','read-only'];
      if(model)args.push('--model',model);
      args.push(prompt);
      const start=Date.now();
      const caseShaBefore=run('git',['rev-parse','HEAD'],repo).stdout.trim();
      const caseStatusBefore=run('git',['status','--short'],repo).stdout.trim();
      const res=run('codex',args,repo,300000);
      const caseShaAfter=run('git',['rev-parse','HEAD'],repo).stdout.trim();
      const caseStatusAfter=run('git',['status','--short'],repo).stdout.trim();
      const stdout=res.stdout||'',stderr=res.stderr||'';
      const outPath=path.join(outDir,stem+'.jsonl');
      fs.writeFileSync(outPath,stdout,{encoding:'utf8',mode:0o600,flag:'wx'});
      if(stderr)fs.writeFileSync(path.join(outDir,stem+'.stderr.txt'),stderr,{encoding:'utf8',mode:0o600,flag:'wx'});
      const trace=analyzeTrace(stdout,res);
      const outcome=caseShaBefore!==caseShaAfter||caseStatusBefore!==caseStatusAfter?'SOURCE_CHANGED_DURING_CASE':score(t,trace);
      const requirementReview=t.group==='reasoning'?reviewReasoning(t.prompt,stdout):null;
      const ownershipReview=t.group==='ownership'?reviewOwnership(t.prompt,stdout):null;
      const record={id:t.id,group:t.group,kind:t.kind,iteration:t.iteration,prompt:t.prompt,expected:t.expected,status:outcome,caseShaBefore,caseShaAfter,sourceChangedDuringCase:caseShaBefore!==caseShaAfter||caseStatusBefore!==caseStatusAfter,trace,durationMs:Date.now()-start,traceFilename:path.basename(outPath),...(requirementReview?{requirementReview}:{}),...(ownershipReview?{ownershipReview}:{})};
      records.push(record);
      console.log(`${String(i+1).padStart(2,'0')}/${tests.length} ${t.id} ${outcome} ${t.expected||'(none)'}`);
    }
    const afterSha=run('git',['rev-parse','HEAD'],repo).stdout.trim();
    const afterStatus=run('git',['status','--short'],repo).stdout.trim();
    const totals=Object.fromEntries([...new Set(records.map(r=>r.status))].map(status=>[status,records.filter(r=>r.status===status).length]));
    const summary={createdAt:new Date().toISOString(),tool:'opendesk-agent-skills-r22-eval',preflight:before,modelRequested:model||null,repoShaAfter:afterSha,gitStatusLineCountAfter:afterStatus?afterStatus.split('\n').length:0,repoShaChanged:afterSha!==before.sha,worktreeStatusChanged:afterStatus!==before.statusSnapshot,counts:totals,records,...(mode==='reasoning'?{reasoningPairs:reasoningPairs(records),accuracyStatus:'HUMAN_SEMANTIC_REVIEW_REQUIRED'}:{}),...(mode==='ownership'?{ownershipReviews:'HUMAN_SEMANTIC_REVIEW_REQUIRED',installedChrome:'NOT_TESTED'}:{})};
    fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(summary,null,2)+'\n',{encoding:'utf8',mode:0o600,flag:'wx'});
    console.log('RESULT: '+JSON.stringify(totals));
    if(summary.repoShaChanged||summary.worktreeStatusChanged||records.some(r=>r.sourceChangedDuringCase))console.error('WARNING: repository HEAD or status changed during the evaluation; do not combine sample results into one SHA accuracy claim.');
    if(before.localMatchesRemote===false)console.error('WARNING: local main is not identical to remote main; this tests the local candidate only.');
    console.log('Evidence: '+path.join(outDir,'summary.json'));
    // Incomplete/non-observable evaluations must never emit a green exit code.
    process.exitCode=(mode!=='reasoning' && mode!=='ownership' && !summary.repoShaChanged && !summary.worktreeStatusChanged && records.every(r=>r.status==='PASS'||r.status==='EXPLICIT_TRIGGER_PASS'))?0:2;
  }catch(error){console.error('BLOCKED: '+String(error?.message||error));process.exitCode=2;}
}