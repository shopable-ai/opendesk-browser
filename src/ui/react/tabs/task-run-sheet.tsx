import * as React from 'react';
import {MyControl} from './my-controls.tsx';
import {MyTaskParams,TaskResultRevealIcon} from './my-sections.tsx';
import {TaskGlyph} from './tasks.tsx';
import {Button,IconButton} from '../components/ui/button.tsx';
import {Switch} from '../components/ui/switch.tsx';

// Trusted presentation only. TaskWorkbench/Host owns selection, drafts,
// captured installation identity, phase transitions and all execution authority.
// taskRunSheet: null | {identity,title,source:'my'|'tool'|'page',
//   phase:'editing'|'preparing'|'prepared'|'submitted'|'unknown'|'cancelled'|'settled',
//   preparationId?,status?,busy?,trigger?}
// trigger is a trusted host DOM focus target, never sandbox request data.
// taskSheetClose(); taskSheet{Prepare,Confirm}Click(event,identity);
// taskSheet{Query,Stop,Cancel}Click(event). The owner guards stale identities.
// Icons decorate the existing trusted actions; never replace their text or handlers.
function SheetActionIcon({kind}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {kind==='close'?<path d="M18 6 6 18M6 6l12 12"/>:
      kind==='query'?<><path d="M20 11a8 8 0 1 0-2.4 5.7M20 4v7h-7"/></>:
      kind==='stop'?<rect x="6" y="6" width="12" height="12" rx="2"/>:
      kind==='cancel'?<><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6m0-6-6 6"/></>:
      kind==='prepare'?<><path d="M5 3h10l4 4v14H5zM14 3v5h5"/><path d="m8 15 2.5 2.5L16 12"/></>:
      kind==='confirm'?<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>:
      <path d="m8 5 11 7-11 7Z"/>}
  </svg>;
}

function ScriptDescription({text,compact}){
  const [expanded,setExpanded]=React.useState(false),[truncated,setTruncated]=React.useState(false);
  const paragraph=React.useRef(null);
  React.useLayoutEffect(()=>{
    if(expanded)return;
    const node=paragraph.current;
    const measure=()=>setTruncated(node.scrollHeight>node.clientHeight);
    measure();
    if(typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(measure);
    observer.observe(node);
    return ()=>observer.disconnect();
  },[expanded,text]);
  return <div className="task-sheet-script-description" data-expanded={expanded} data-compact={compact}>
    <p ref={paragraph} id="task-sheet-script-description">{text}</p>
    {(truncated||expanded)&&<Button variant="quiet" aria-controls="task-sheet-script-description" aria-expanded={expanded}
      aria-label={expanded?'收起脚本说明':'展开脚本说明'} onClick={()=>setExpanded(value=>!value)}>{expanded?'收起':'展开'}</Button>}
  </div>;
}

function SheetResult({row,historyState,active,stopping}){
  const [revealed,setRevealed]=React.useState(null);
  const [technical,setTechnical]=React.useState(null);
  const showTechnical=Boolean(!active&&row?.technical&&technical===row);
  const show=Boolean(!active&&row&&revealed===row);
  const label=show?'隐藏完整原值':'查看完整原值';
  const tone=active?'running':row?.outcomeUncertain?'warning':row?.runState;
  const state=active?(stopping?'正在停止…':'运行中'):row?(row.outcomeUncertain?'上次 · 结果未知':'上次 · '+row.state):
    historyState==='loading'?'正在读取…':historyState==='error'?'读取失败':'尚未运行';
  return <details className="task-sheet-result od-disclosure od-disclosure--icon" data-tone={tone}
    onToggle={event=>{if(!event.currentTarget.open){setRevealed(null);setTechnical(null);}}}>
    <summary><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/></svg>
      <span>运行结果</span><span className="task-sheet-result-state" role="status">{state}</span>
      <svg className="od-disclosure-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
    </summary>
    <div className="task-sheet-result-body">
      <pre id="task-sheet-result-text" className="task-run-result" aria-label={showTechnical?'调试详情':undefined}>{active?'任务正在运行。':showTechnical?row.technical:show?row.fullText:row?.text||
        (historyState==='loading'?'正在读取运行记录…':historyState==='error'?'暂时无法读取运行记录。':'尚未运行。')}</pre>
      {!active&&row&&<div className="task-sheet-result-meta"><span>{row.time}</span>
        {!showTechnical&&typeof row.fullText==='string'&&<IconButton className="task-result-reveal" label={label} aria-pressed={show}
          title={show?label:label+'（可能包含敏感信息）'} aria-controls="task-sheet-result-text"
          onClick={()=>setRevealed(show?null:row)}><TaskResultRevealIcon revealed={show}/></IconButton>}
        {row.technical&&<Button variant="quiet" className="task-sheet-result-debug" aria-controls="task-sheet-result-text"
          onClick={()=>{setRevealed(null);setTechnical(showTechnical?null:row);}}>{showTechnical?'返回结果':'调试详情'}</Button>}
      </div>}
    </div>
  </details>;
}

function TaskV2Param({view,model,disabled}){
  const {name,rule,required,config,widget,fixed}=model;
  const id='task-param-'+name,field=view.field(id),present=!field.omitted;
  const row=React.useRef(null),restoreFieldFocus=React.useRef(false);
  React.useLayoutEffect(()=>{
    if(!restoreFieldFocus.current)return;
    restoreFieldFocus.current=false;
    row.current?.querySelector('.task-param-control :is(input,select,textarea,output,button):not(.task-param-clear)')?.focus();
  });
  const label=rule.title,help=rule.description,error=field.error;
  const options=rule.enum??rule.items?.enum;
  const boolean=widget==='checkbox'||widget==='switch';
  const optionLabel=index=>config.optionLabels?.[index]??String(options[index]);
  const describedBy=[help?id+'-help':null,boolean&&!present?id+'-presence':null,error?id+'-error':null]
    .filter(Boolean).join(' ')||undefined;
  const attrs={id,disabled,'data-task-type':rule.type,'aria-label':label,
    'aria-describedby':describedBy,'aria-invalid':error?true:undefined};
  const edit=value=>view.actions.taskParamsV2Edit?.(name,true,value);
  const removable=!required&&!Object.hasOwn(rule,'default');
  const selected=present&&options?.findIndex(value=>value===field.value);
  const multiline=widget==='text'&&typeof field.value==='string'&&/[\r\n]/u.test(field.value);
  const textEntry=(as,props={})=><MyControl view={view} as={as} controlBase="aria" className="od-field"
    {...attrs} {...props} aria-required={required||undefined} placeholder={config.placeholder}
    onInput={event=>edit(event.currentTarget.value)} onCompositionCommit={()=>{}}/>;
  let control;
  if(fixed){
    const value=Object.hasOwn(rule,'const')?rule.const:options[0];
    const display=rule.enum?optionLabel(rule.enum.indexOf(value)):value===''?'空字符串':String(value);
    control=present?<output id={id} tabIndex={-1} aria-describedby={describedBy}>{display}</output>:
      <Button {...attrs} variant="quiet" aria-label={label+'，使用固定值 '+display} onClick={()=>{
        restoreFieldFocus.current=true;
        edit(value);
      }}>使用 {display}</Button>;
  }else if(boolean){
    control=widget==='switch'?<Switch id={id} isDisabled={disabled} isSelected={present&&field.value===true}
      aria-label={label} aria-describedby={describedBy} aria-invalid={error?true:undefined} onChange={edit}/>:
      <input {...attrs} className="task-param-execution-checkbox" type="checkbox"
        aria-required={required||undefined} checked={present&&field.value===true} onChange={event=>edit(event.currentTarget.checked)}/>;
  }else if(widget==='select'){
    control=<select {...attrs} className="od-field" aria-required={required||undefined}
      value={present?String(selected):''} onChange={event=>edit(options[Number(event.currentTarget.value)])}>
      <option value="" disabled>{config.placeholder??'请选择'}</option>
      {options.map((_,index)=><option key={index} value={index}>{optionLabel(index)}</option>)}
    </select>;
  }else if(widget==='radio'||widget==='multi-checkbox'){
    const radio=widget==='radio',values=present&&!radio?field.value:[];
    control=<div className="task-param-v2-choices" role={radio?'radiogroup':'group'} aria-labelledby={id+'-label'}
      aria-required={radio&&required||undefined} aria-describedby={describedBy}>
      {options.map((value,index)=>{
        const checked=radio?selected===index:values.includes(value);
        return <label key={index}><input {...attrs} id={index?id+'-'+index:id} name={id}
          aria-label={optionLabel(index)} type={radio?'radio':'checkbox'} checked={checked}
          onChange={()=>edit(radio?value:checked?values.filter(item=>item!==value):[...values,value])}/>
          <span>{optionLabel(index)}</span></label>;
      })}
      {!radio&&!present&&!rule.minItems&&<Button variant="quiet" className="task-param-clear" disabled={disabled}
        onClick={()=>{restoreFieldFocus.current=true;edit([]);}}>设为空列表</Button>}
    </div>;
  }else if(widget==='slider'){
    control=<div className="task-param-v2-slider">
      <input className="od-field" {...attrs} type="range" min={rule.minimum} max={rule.maximum}
        step={rule.multipleOf??1} value={error||!present?rule.default:field.value}
        onChange={event=>edit(event.currentTarget.value)}/>
      <input className="od-field" {...attrs} id={id+'-number'} aria-label={label+'精确值'}
        type="text" inputMode="decimal" value={field.value} onChange={event=>edit(event.currentTarget.value)}/>
    </div>;
  }else if(widget==='textarea'||multiline){
    control=textEntry('textarea',{rows:3});
  }else{
    control=textEntry('input',{type:widget==='date'||widget==='time'?widget:'text',
      inputMode:widget==='number'?'decimal':widget==='url'?'url':undefined,
      onPaste:widget==='text'?event=>{
        const pasted=event.clipboardData?.getData('text/plain');
        if(!pasted||!/[\r\n]/u.test(pasted))return;
        event.preventDefault();
        const {value,selectionStart,selectionEnd}=event.currentTarget;
        restoreFieldFocus.current=true;
        edit(value.slice(0,selectionStart)+pasted+value.slice(selectionEnd));
      }:undefined});
  }
  return <div className="od-form-field task-param-field" ref={row}>
    <div className="od-input-group task-param-control task-param-control--v2" data-required={required} data-fixed-display={fixed&&present||undefined}>
      <label className="od-field-label" id={id+'-label'} htmlFor={id} title={help||label}>
        <span>{label}{required&&<span className="task-param-required" aria-hidden="true"> *</span>}</span>
        {help&&!boolean&&<span className="task-param-v2-help" id={id+'-help'}>{help}</span>}
      </label>
      {removable||boolean||fixed||config.unit?<div className="task-param-v2-value" data-align-end={boolean}>
        {help&&boolean&&<span className="task-param-v2-help task-param-v2-boolean-help" id={id+'-help'}>{help}</span>}
        {!present&&boolean&&<span id={id+'-presence'} className="task-param-toggle-state">未填写</span>}
        {control}{config.unit&&<span className="task-param-v2-unit">{config.unit}</span>}
        {removable&&present&&<Button variant="quiet" className="task-param-clear" disabled={disabled}
          aria-label={'不填写'+label} onClick={()=>{
            restoreFieldFocus.current=true;
            view.actions.taskParamsV2Edit?.(name,false);
          }}>清除</Button>}
      </div>:control}
    </div>
    {error&&<p id={id+'-error'} className="od-field-help task-param-error">{error}</p>}
  </div>;
}

export function TaskRunSheet({view}){
  React.useSyncExternalStore(view.subscribe,view.getSnapshot,view.getSnapshot);
  const request=view.data.taskRunSheet;
  const dialog=React.useRef(null),composing=React.useRef(false),focusInvalid=React.useRef(false);
  const escapeFromIme=React.useRef(false);
  const opening=React.useRef(null),backdropPress=React.useRef(false),returnFocus=React.useRef(null);
  const stopFocus=React.useRef(false),closeButton=React.useRef(null);
  const tool=['tool','page'].includes(request?.source),phase=request?.phase||'editing';
  const my=request?.source==='my';
  const v2=Boolean(request?.v2Params)&&(my||request?.source==='tool');
  const control=my?view.data.taskSheetRunControl:null;
  const review=my?view.data.taskSheetOutcomeReview:null;
  const reconcile=my?view.data.taskSheetReconcile:null;
  const stale=my&&phase==='stale';
  const recovery=view.data.taskRuntimeRecovery;
  const recoveryAction=my&&phase==='editing'&&recovery;
  const blocked=!request||request.busy||request.recoveryOnly||!(tool?['editing','prepared']:['editing']).includes(phase);
  const fieldsDisabled=Boolean(!request||request.busy||request.paramsLocked||stale||
    (tool&&phase!=='editing')||(v2&&view.data.taskParamsDisabled));
  const recentResult=my&&!stale?view.data.taskSheetRecentResult:null;
  const historyState=view.data.taskHistoryState;
  const showResult=my&&!stale&&(control||recentResult||historyState==='loading'||historyState==='error');
  const reason=view.data.taskRunBlockedReason;
  const runBlocker=my&&(control?.issue||recoveryAction&&request.recoveryStatus||reason);
  const owned=request?.target?.mode==='owned';
  const action=tool?(phase==='editing'?view.actions.taskSheetPrepareClick:
    phase==='prepared'?view.actions.taskSheetConfirmClick:null):view.actions.taskRunClick;
  const result=request?.snapshot?.results?.find(result=>result.runId===request.snapshot.run?.runId&&result.resultId===request.snapshot.run?.resultId);
  const fields=view.data.taskParams||[];
  const hasParams=fields.length>0;
  const compactConstants=v2&&!stale&&fields.length>1?fields.filter(({name,rule,required,config,fixed})=>
    fixed&&required&&Number.isSafeInteger(rule.const)&&!rule.description&&!config.unit&&
    !view.field('task-param-'+name).omitted):[];
  const inlineConstant=compactConstants.length===1?compactConstants[0]:null;
  const description=phase==='settled'||phase==='cancelled'?'原请求已结束；请关闭后打开新配置。':
    request?.recoveryOnly?'原准备参数只读；可查询或取消原请求。':
    tool?'保存并核对后，需再次点击“确认执行一次”才会执行。':
    stale?'请重新打开「参数与运行」。':
    recoveryAction?(recovery==='update'?'请先审阅并确认更新安装。':recovery==='edit'?'请打开开发草稿，试运行后再更新安装。':'请在任务目录将此版本设为可用。'):
    hasParams?'关闭后保留草稿；点击“运行任务”才会执行。':'此任务无需填写参数，可直接运行。';
  const status=stale?'':tool?(request.status||''):(view.field('task-status').text||request?.status||'');
  const fieldExplainsStatus=status&&(view.field('task-params-json').error===status||(view.data.taskParams||[]).some(({name})=>
    view.field('task-param-'+name).error?.endsWith(status)));
  const resultNotice=view.data.taskStatusResultNotice;
  const resultShowsStatus=showResult&&!control&&recentResult?.runId&&
    resultNotice?.resultRunId===recentResult.runId&&resultNotice.message===status;
  const close=()=>{
    if(!request)return;
    backdropPress.current=false;
    composing.current=false;escapeFromIme.current=false;focusInvalid.current=false;
    view.actions.taskSheetClose?.();
  };
  // Stay mounted outside every hidden Tab/ToolHost. Phase/status publications
  // do not replace the form, reset IME or move focus away from an active field.
  React.useLayoutEffect(()=>{
    const node=dialog.current;
    const key=request?JSON.stringify(request.identity):null;
    if(request){
      if(node.open&&opening.current!==key)node.close();
      if(!node.open){
        backdropPress.current=false;
        returnFocus.current=request.trigger||null;
        composing.current=false;
        escapeFromIme.current=false;
        request.trigger?.focus({preventScroll:true});
        node.showModal();
        const editor=node.querySelector(view.data.taskParamsMode==='json'?'#task-params-json:not(:disabled)':
          '#task-params-form :is(input,textarea)[data-task-type="string"]:not(:disabled)')||
          (v2?node.querySelector('#task-params-form .task-param-fields :is(input,select,textarea,button):not(:disabled)'):null);
        editor?.focus();
      }
    }else if(node.open){node.close();composing.current=false;}
    opening.current=key;
    if(stopFocus.current&&(!control||control.pending)){
      if(node.open)closeButton.current?.focus({preventScroll:true});
      stopFocus.current=false;
    }
    if(focusInvalid.current){
      focusInvalid.current=false;
      node.querySelector('#task-params-form > :not([hidden]) [aria-invalid="true"]')?.focus();
    }
  });
  React.useEffect(()=>{
    const node=dialog.current;
    return ()=>{if(node?.open)node.close();};
  },[]);
  const run=event=>{
    if(blocked||composing.current||event.nativeEvent.isComposing)return;
    // Keep the synchronous trusted gesture chain. Async owners publish pending,
    // errors and the next phase themselves; a Promise is never execution success.
    if(action?.(event.nativeEvent,request.identity)===true){
      if(my&&view.data.taskRunSheet===request)closeButton.current?.focus({preventScroll:true});
    }else focusInvalid.current=true;
  };
  const isBackdrop=event=>{
    if(event.target!==event.currentTarget)return false;
    const {left,right,top,bottom}=event.currentTarget.getBoundingClientRect();
    return event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom;
  };
  const restoreTrigger=()=>{
    const trigger=returnFocus.current;returnFocus.current=null;
    if(!trigger?.isConnected)return;
    // Focusing the row first reveals its hover/focus-only run button.
    trigger.closest('.task-card-group')?.querySelector('[data-task-id]')?.focus({preventScroll:true});
    trigger.focus({preventScroll:true});
  };
  // Chromium owns modal focus, inertness and focus return. Both pointer ends
  // must be outside: drags from fields and clicks on dialog padding stay open.
  return (<dialog ref={dialog} id="task-parameters-sheet" className="task-params-sheet" data-source={request?.source} aria-labelledby="task-parameters-title" aria-describedby="task-parameters-description"
  onClose={event=>{if(!event.currentTarget.open){close();restoreTrigger();}}}
  onCancel={event=>{
    event.preventDefault();event.stopPropagation();
    const ime=composing.current||escapeFromIme.current;
    escapeFromIme.current=false;
    if(!ime)close();
  }}
  onPointerDown={event=>{backdropPress.current=event.button===0&&isBackdrop(event);}}
  onPointerCancel={()=>{backdropPress.current=false;}}
  onClick={event=>{
    const dismiss=backdropPress.current&&isBackdrop(event);
    backdropPress.current=false;
    if(dismiss)close();
  }}
  onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}}
  onBlurCapture={()=>{composing.current=false;}}
  onKeyDownCapture={event=>{
    const escape=event.key==='Escape'||event.code==='Escape';
    const enter=event.key==='Enter'||event.code==='Enter'||event.code==='NumpadEnter';
    if(!escape&&!enter)return;
    const ime=composing.current||event.nativeEvent.isComposing||event.nativeEvent.keyCode===229;
    // Native cancel can arrive after compositionend. Remember which Escape
    // belonged to the IME, while leaving the key's default action to the browser.
    if(!event.repeat)escapeFromIme.current=escape&&ime;
    if(ime){event.stopPropagation();return;}
    if(event.repeat){event.preventDefault();event.stopPropagation();return;}
  }}>
<header className="task-params-sheet-heading">
<span className="task-card-icon">{my?<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>:<TaskGlyph/>}</span>
<div><p className="task-params-sheet-kicker">参数与运行</p><h2 id="task-parameters-title">{request?.title||'当前任务'}</h2></div>
<IconButton className="od-icon-button--quiet" label="关闭任务参数" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></IconButton>
</header>
<div className="task-params-sheet-content">
{!my&&request?.sites?.length>0&&<p className="hint">适用网站：{request.sites.join('、')}</p>}
{request?.pageBinding&&<p className="hint">来源网页：{request.pageBinding.url}<br/>网页程序：{request.pageBinding.programId} · 任务版本：{request.identity.version}</p>}
{!my&&request?.target&&<p className="hint">{owned?'将新建独立网页：':'已核对网页：'}{owned?request.target.url:request.target.expectedUrl}</p>}
{my&&request.description&&<ScriptDescription key={'intro:'+JSON.stringify(request.identity)}
  text={request.description} compact={Boolean(v2||request.compactParamsLayout)}/>}
<p id="task-parameters-description" className={my?'visually-hidden':'hint'}>{description}</p>
{request?.recoveryOnly&&<pre aria-label="原准备参数" className="task-run-result">{JSON.stringify(request.originalParams,null,2)}</pre>}
<fieldset className="task-params-editor-fields" hidden={request?.recoveryOnly||!hasParams} disabled={fieldsDisabled}>
<div className="task-params-toolbar">
<div className="task-params-heading-tools">
  <span className="task-params-section-label">{my?'脚本参数':'运行参数'}</span>
  {my&&<IconButton className="task-params-reset od-icon-button--quiet" label="恢复脚本默认参数"
    aria-disabled={fieldsDisabled||!view.data.taskParamsCanReset} onClick={event=>{
      if(fieldsDisabled||!view.data.taskParamsCanReset||composing.current)return;
      if(view.actions.taskParamsResetClick?.(event.nativeEvent,request.identity)===true)
        dialog.current?.querySelector(view.data.taskParamsMode==='json'?'#task-params-json':'#task-params-form .task-param-fields :is(input,select,textarea,button):not(:disabled)')?.focus({preventScroll:true});
    }}><SheetActionIcon kind="query"/></IconButton>}
</div>
{inlineConstant&&view.data.taskParamsMode!=='json'&&<div className="task-param-inline-constant">
  <label htmlFor={'task-param-'+inlineConstant.name}>{inlineConstant.rule.title}
    <span className="task-param-required" aria-hidden="true"> *</span></label>
  <output id={'task-param-'+inlineConstant.name}>{inlineConstant.rule.const}</output>
</div>}
<div className="task-params-mode od-segmented" role="group" aria-label="参数编辑方式">
{[['form','表单'],['json','JSON']].map(([mode,label])=><Button key={mode} variant="quiet"
  aria-pressed={(view.data.taskParamsMode||'form')===mode} disabled={fieldsDisabled} onClick={()=>{
    if(composing.current)return;
    if(view.actions.taskParamsModeChange?.(mode)===false)focusInvalid.current=true;
  }}>{label}</Button>)}
</div>
</div>
<MyControl view={view} as="form" id="task-params-form" onInput={event=>view.actions.taskParamsFormInput?.(event.nativeEvent)} onChange={event=>view.actions.taskParamsFormChange?.(event.nativeEvent)} onSubmit={event=>view.actions.taskParamsFormSubmit?.(event.nativeEvent)} autoComplete="off" aria-label="任务参数">
<div className="task-param-fields" hidden={view.data.taskParamsMode==='json'}>
{v2?(stale?null:fields.filter(model=>model!==inlineConstant).map(model=><TaskV2Param key={model.name} view={view} model={model} disabled={fieldsDisabled}/>)):
  <MyTaskParams view={view} disabled={fieldsDisabled} compactExecutionLayout={request?.compactParamsLayout} compact={my}/>}
</div>
<div className="task-param-json" hidden={view.data.taskParamsMode!=='json'}>
<label htmlFor="task-params-json" className={my?'visually-hidden':'od-field-label'}>参数 JSON</label>
<MyControl view={view} as="textarea" controlBase="aria" id="task-params-json" disabled={fieldsDisabled} className="od-field" rows={my?7:8} spellCheck={false} maxLength={65536}
  aria-invalid={view.field('task-params-json').error?'true':undefined}
  aria-describedby={[my?'task-params-json-help':null,view.field('task-params-json').error?'task-params-json-error':null].filter(Boolean).join(' ')||undefined}
  onCompositionCommit={event=>view.actions.taskParamsFormInput?.(event.nativeEvent)}
  onInput={()=>{
    if(v2)return;
    const field=view.field('task-params-json'),status=view.field('task-status');
    if(field.error&&status.text===field.error)status.text='';
    field.error='';view.publish();
  }}/>
{my&&<p id="task-params-json-help" className="od-field-help">缺失字段仅补入已声明的默认值；只接受脚本声明的参数。</p>}
{view.field('task-params-json').error&&<p id="task-params-json-error" className="od-field-help task-param-error" role="alert">{view.field('task-params-json').error}</p>}
</div>
</MyControl>
</fieldset>
{request&&<p className="task-params-sheet-status hint" role="status">{!fieldExplainsStatus&&!resultShowsStatus&&status!==runBlocker?status:''}</p>}
{showResult&&<SheetResult key={'result:'+JSON.stringify(request.identity)} row={recentResult} historyState={historyState}
  active={Boolean(control)} stopping={control?.pending}/>}
{review&&<details className="hint"><summary>查看原运行记录</summary><pre className="task-run-result">{review.record}</pre></details>}
{request?.snapshot&&<section aria-label="原运行结果">
<p role="status">运行状态：{request.snapshot.run?.state||'待核对'} · {request.snapshot.run?.retirementState==='released'?'资源已释放':'资源释放未确认'}</p>
{request.resultText&&<pre className="task-run-result">{request.resultText}</pre>}
{result?.outcome?.error&&<p role="alert">{result.outcome.error.message||result.outcome.error.code}</p>}
</section>}
</div>
<footer className="task-params-sheet-footer">
{my&&<p id="task-run-blocker" className={runBlocker?'task-run-blocker':'visually-hidden'} role="status">{runBlocker||''}</p>}
<div className="task-params-sheet-actions"><Button ref={closeButton} variant={my?'secondary':'quiet'} onClick={close}>{!my&&<SheetActionIcon kind="close"/>}{tool||stale||control||review||reconcile?'关闭':'取消'}</Button>{tool&&request?.preparationId&&view.actions.taskSheetQueryClick&&<Button variant="quiet" disabled={request.busy} onClick={event=>view.actions.taskSheetQueryClick(event.nativeEvent)}><SheetActionIcon kind="query"/>查询状态</Button>}
{reconcile&&<Button variant={reconcile.requestId?'danger':'quiet'} disabled={reconcile.pending} aria-describedby="task-run-blocker"
  onClick={event=>{closeButton.current?.focus({preventScroll:true});view.actions.taskSheetReconcileClick?.(event.nativeEvent,reconcile.sheet,reconcile.requestId);}}><SheetActionIcon kind={reconcile.requestId?'stop':'query'}/>{reconcile.requestId?(reconcile.pending?'正在取消…':'取消原启动'):'查询原运行'}</Button>}
{control&&<Button id="task-sheet-stop" variant="danger" disabled={control.pending} aria-describedby="task-run-blocker"
  aria-label={control.label+'：'+control.title} onClick={event=>{
    // The next click of a double-click on Run can reach its replacement Stop button.
    if(event.detail>1)return;
    stopFocus.current=true;
    view.actions.taskSheetStopOwnedClick?.(event.nativeEvent,control.token,control.sheet);
  }}><SheetActionIcon kind="stop"/>{control.pending?'正在停止…':control.label}</Button>}
{review?.required&&!control&&!stale&&<Button id="task-sheet-review" variant="quiet" disabled={!review.canConfirm} aria-describedby="task-run-blocker"
  onClick={event=>{
    stopFocus.current=true;
    view.actions.taskSheetReviewOutcomeClick?.(event.nativeEvent,review.runId,review.sheet);
  }}>已核对网页和原记录</Button>}
{tool&&request?.preparationId&&['submitted','unknown'].includes(phase)&&view.actions.taskSheetStopClick&&<Button variant="danger" disabled={request.busy} onClick={event=>view.actions.taskSheetStopClick(event.nativeEvent)}><SheetActionIcon kind="stop"/>停止</Button>}
{tool&&request?.preparationId&&['editing','preparing','prepared','unknown'].includes(phase)&&view.actions.taskSheetCancelClick&&<Button variant="quiet" disabled={request.busy} onClick={event=>view.actions.taskSheetCancelClick(event.nativeEvent)}><SheetActionIcon kind="cancel"/>取消准备</Button>}
{tool&&request?.reprepareAllowed&&view.actions.taskSheetReprepareClick&&<Button variant="primary" disabled={request.busy} onClick={event=>view.actions.taskSheetReprepareClick(event.nativeEvent)}><SheetActionIcon kind="prepare"/>安全重新准备</Button>}
{recoveryAction&&<Button variant="primary" disabled={request.busy||view.data.taskRuntimeRecoveryDisabled}
  aria-describedby={runBlocker?'task-run-blocker':undefined}
  onClick={event=>view.actions.taskSheetRuntimeRecoveryClick?.(event.nativeEvent,request.identity,recovery)}>{recovery==='edit'?'打开开发草稿':recovery==='update'?'更新安装':'打开任务目录'}</Button>}
{!control&&!recoveryAction&&(!tool||(['editing','prepared'].includes(phase)&&!request?.recoveryOnly))&&<Button id="task-run" variant="primary" disabled={blocked||(!tool&&(view.field('task-run').disabled||view.field('task-run').hidden))||!action}
  aria-describedby={runBlocker?'task-run-blocker':undefined}
  onClick={run}><SheetActionIcon kind={tool?(phase==='editing'?'prepare':'confirm'):'run'}/>{tool?(phase==='editing'?'保存并核对':'确认执行一次'):'运行任务'}</Button>}</div></footer>
</dialog>);
}
