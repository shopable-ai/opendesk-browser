import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,sidebarToolLifecycleChanged} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';
import {isSidebarToolHostSender} from '../../../src/sidebar-tools/sender.js';
import {CLIP_SITE_STORE,CLIP_PROTOCOL,CLIP_OPERATIONS,CLIP_READY_OPERATION,clipGrantAllowed} from './policy.js';
import {chooseArticle,domToMarkdown,safeClipSource} from '../../../examples/shared/markdown/convert.js';
import {beginRegionPick,REGION_PICK_TIMEOUT_MS} from './region-picker.js';
import {articleOrSelectionMarkdown,captureConversation} from './conversation.js';

import {cloneVisibleSelection} from '../../../examples/shared/markdown/selection.js';
export {cloneVisibleSelection} from '../../../examples/shared/markdown/selection.js';

export function initPageClip({api=globalThis.chrome,doc=globalThis.document,win=globalThis.window}={}){
  if(!api?.runtime?.onMessage||!api?.storage?.local||!doc||!win||win.top!==win)return null;
  let disposed=false;const policyEpochs=new Map();
  let activeRegion=null,latestRegionId=null,appendOffer=null;
  const cancelledRegionIds=new Set();
  const cancelRegion=(reason='区域点选已取消')=>{
    activeRegion?.session.cancel(reason);activeRegion=null;latestRegionId=null;appendOffer=null;
  };
  const handle=async(message,sender)=>{
    if(!isSidebarToolHostSender(api,sender,message?.toolId)||message?.protocol!==CLIP_PROTOCOL||
      (!CLIP_OPERATIONS.includes(message.operation)&&message.operation!==CLIP_READY_OPERATION)||typeof message.toolId!=='string'||
      message.expectedUrl!==win.location.href)
      return {ok:false,error:'剪藏来源或文档已变化'};
    if(!policyEpochs.has(message.toolId))policyEpochs.set(message.toolId,0);
    const currentUrl=win.location.href,epoch=policyEpochs.get(message.toolId);
    const saved=await api.storage.local.get([SIDEBAR_TOOL_STORE,CLIP_SITE_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
    if(disposed||epoch!==policyEpochs.get(message.toolId)||currentUrl!==win.location.href||
      !clipGrantAllowed(saved[SIDEBAR_TOOL_STORE],saved[CLIP_SITE_STORE],message.toolId,currentUrl,saved[SIDEBAR_TOOL_ENABLE_STORE]))
      return {ok:false,error:'剪藏工具或网站未授权'};
    if((message.installEpoch??null)!==(saved[TOOL_REVOCATION_EPOCHS_STORE]?.[message.toolId]??null))
      return {ok:false,error:'剪藏请求已撤销'};
    if(message.operation===CLIP_READY_OPERATION)return {ok:true,data:{ready:true}};
    if(message.operation==='clip.region.cancel'){
      if(typeof message.pickId!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(message.pickId))
        return {ok:false,error:'区域点选会话无效'};
      cancelledRegionIds.add(message.pickId);
      if(cancelledRegionIds.size>16)cancelledRegionIds.delete(cancelledRegionIds.values().next().value);
      if(activeRegion?.toolId===message.toolId&&activeRegion?.id===message.pickId)
        cancelRegion();
      else if(latestRegionId===message.pickId){latestRegionId=null;appendOffer=null;}
      return {ok:true,data:{cancelled:true}};
    }
    const title=String(doc.title||win.location.hostname).slice(0,500);
    const site=String(win.location.hostname).slice(0,250);
    const canonical=safeClipSource(currentUrl);
    if(!canonical)return {ok:false,error:'当前网页地址不支持剪藏'};
    let markdown,streaming=false,loadedOnly=false,append=false,selectedNodes=null,conversation=null;
    try{
      if(message.operation==='clip.link'){
        const label=title.replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim()||'网页链接';
        markdown='['+label.replace(/[\[\]\\]/g,'\\$&')+']('+canonical+')\n';
      }
      else if(message.operation==='clip.selection'){
        const selection=win.getSelection();
        if(!selection||selection.isCollapsed||!selection.rangeCount||
           (selection.getRangeAt(0).commonAncestorContainer.ownerDocument||selection.getRangeAt(0).commonAncestorContainer)!==doc)
          throw new Error('没有选中网页文字，请在网页选中内容后重试');
        markdown=articleOrSelectionMarkdown(cloneVisibleSelection(selection.getRangeAt(0),doc,win),canonical);
      }else if(message.operation==='clip.conversation'||message.operation==='clip.conversation.latest'){
        conversation=captureConversation(doc,canonical,message.operation==='clip.conversation.latest'?'latest':'all');
        markdown=conversation.markdown;
      }else if(message.operation==='clip.region'){
        const id=message.pickId;
        if(typeof id!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(id))
          throw new Error('区域点选会话无效');
        if(cancelledRegionIds.has(id)){
          cancelledRegionIds.delete(id);
          throw new Error('区域点选已取消');
        }
        const previousPickId=message.previousPickId;
        const continuing=previousPickId!==undefined;
        const previous=appendOffer;
        if(continuing&&(!previous||previous.id!==previousPickId||previous.toolId!==message.toolId||
            previous.url!==currentUrl||previous.epoch!==epoch||Date.now()>=previous.expiresAt))
          throw new Error('连续追加会话已失效，请重新点选');
        cancelRegion('已开始新的区域点选');
        latestRegionId=id;
        selectedNodes=continuing?previous.selectedNodes:new Set();
        const session=beginRegionPick({doc,win,validate:node=>{
          for(const ref of selectedNodes){
            const selected=ref.deref();
            if(!selected){selectedNodes.delete(ref);continue;}
            if(node.contains(selected)||selected.contains(node))return '此区域与已追加内容重叠，请选择其他区域';
          }
        },extract:(node,adding)=>{
          const snapshot=domToMarkdown(node,canonical,{maxBytes:160000});
          if(adding)selectedNodes.add(new WeakRef(node));
          return snapshot;
        }});
        activeRegion={session,id,toolId:message.toolId};
        try{
          const result=await session.promise;
          markdown=result.markdown;
          streaming=result.streaming===true;loadedOnly=true;append=result.append===true;
        }finally{
          if(activeRegion?.session===session)activeRegion=null;
          cancelledRegionIds.delete(id);
        }
      }else markdown=articleOrSelectionMarkdown(chooseArticle(doc),canonical);
    }catch(error){return {ok:false,error:String(error?.message||error).slice(0,200)};}
    const confirmed=await api.storage.local.get([SIDEBAR_TOOL_STORE,CLIP_SITE_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
    if(disposed||epoch!==policyEpochs.get(message.toolId)||win.location.href!==currentUrl||
      !clipGrantAllowed(confirmed[SIDEBAR_TOOL_STORE],confirmed[CLIP_SITE_STORE],message.toolId,currentUrl,confirmed[SIDEBAR_TOOL_ENABLE_STORE]))
      return {ok:false,error:'读取期间文档或授权已失效'};
    if((saved[TOOL_REVOCATION_EPOCHS_STORE]?.[message.toolId]??null)!==(confirmed[TOOL_REVOCATION_EPOCHS_STORE]?.[message.toolId]??null))
      return {ok:false,error:'读取期间工具实例已撤销'};
    if(conversation&&!conversation.isCurrent())return {ok:false,error:'对话分支或消息已变化，请重新提取'};
    if(loadedOnly){
      if(latestRegionId!==message.pickId)return {ok:false,error:'区域点选会话已取消或失效'};
      if(append)appendOffer={id:message.pickId,toolId:message.toolId,url:currentUrl,epoch,selectedNodes,
        expiresAt:Date.now()+REGION_PICK_TIMEOUT_MS};
      else latestRegionId=null;
    }
    return {ok:true,data:{markdown,title,source:canonical,site,capturedAt:new Date().toISOString(),mode:message.operation,
      ...(conversation?{conversation:conversation.summary}:{}),
      ...(loadedOnly?{loadedOnly:true,streaming,append}:{} )}};
  };
  const listener=(message,sender,reply)=>{
    if(message?.protocol!==CLIP_PROTOCOL)return false;
    void handle(message,sender).then(reply,e=>reply({ok:false,error:String(e?.message||e).slice(0,150)}));
    return true;
  };
  api.runtime.onMessage.addListener(listener);
  const storageChanged=(changes,area)=>{
    if(area!=='local')return;
    for(const [id,epoch] of policyEpochs)if([SIDEBAR_TOOL_STORE,CLIP_SITE_STORE].some(key=>Object.hasOwn(changes,key))||sidebarToolLifecycleChanged(changes,id)){
      policyEpochs.set(id,epoch+1);
      if(activeRegion?.toolId===id||appendOffer?.toolId===id)cancelRegion('网站授权或工具身份已变化');
    }
  };
  api.storage.onChanged?.addListener(storageChanged);
  const dispose=()=>{if(disposed)return;disposed=true;cancelRegion('网页已离开');api.runtime.onMessage.removeListener(listener);api.storage.onChanged?.removeListener(storageChanged);};
  win.addEventListener('pagehide',dispose,{once:true});
  return Object.freeze({dispose});
}
