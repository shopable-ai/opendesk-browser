// style.css is compiled by the original public-style extractor in Vite.
// This is the same approved CSS slice the installable packer embeds.
import * as React from 'react';
import {createRoot} from 'react-dom/client';
import VipApp from '../src/App.jsx';
import '../src/style.css';
import '../src/main.js';
import {installPreviewFixture} from './sdk-fixture.js';

// The laboratory stays outside #tool-app. Nothing here is packaged into the
// installable tool's Sandbox JS or UI tree.
const fixture=installPreviewFixture(document.getElementById('tool-root'));
const note=document.getElementById('preview-note');
const tell=message=>{note.textContent=message+'（只修改隔离演示，未操作 Chrome。）';};

const scene=document.getElementById('preview-scene');
const allowed=new Set([
  'development','connect','first','empty','unconfigured','error','member','expired','link','permission',
  'proxy-on','conflict','stop-pending','session','redeem','recovery','quota','guest','offline'
]);
const requested=new URL(location.href).searchParams.get('scene');
scene.value=allowed.has(requested)?requested:'connect';
const startLink=document.getElementById('preview-start-link');
const fillCode=document.getElementById('preview-fill-code');
const supportsDemoCode=['connect','empty','expired','redeem','recovery'].includes(scene.value);
fillCode.hidden=!supportsDemoCode;
startLink.hidden=supportsDemoCode;
document.getElementById('preview-start-note').hidden=!supportsDemoCode;
startLink.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  scene.value='connect';
  scene.dispatchEvent(new Event('change'));
});
scene.addEventListener('change',()=>{
  if(!allowed.has(scene.value))return;
  const url=new URL(location.href);
  if(scene.value==='connect')url.searchParams.delete('scene');
  else url.searchParams.set('scene',scene.value);
  url.searchParams.delete('run');
  url.searchParams.set('width',width.value);
  if(theme.value!=='system')url.searchParams.set('theme',theme.value);
  location.assign(url.href); // A new isolated Fixture, never a real account transition.
});

const width=document.getElementById('preview-width');
width.addEventListener('change',()=>{
  if(!['320','360','390','400','440','520'].includes(width.value))return;
  document.documentElement.style.setProperty('--frame-width',width.value+'px');
});
const savedWidth=new URL(location.href).searchParams.get('width');
if(['320','360','390','400','440','520'].includes(savedWidth))width.value=savedWidth;
width.dispatchEvent(new Event('change'));

fillCode.addEventListener('click',()=>{
  const input=document.getElementById('ai-vip-redeem-code');
  if(!input||input.disabled){tell('当前状态无法填入体验激活码');return;}
  input.closest('details').open=true;
  input.value='DEMO-VIP-01';
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.focus({preventScroll:true});
  tell('体验激活码已填入；预检与最终确认仍需在正式产品界面主动点击');
});
const failureButton=document.getElementById('preview-member-failure');
if(scene.value==='error'){
  failureButton.setAttribute('aria-pressed','true');
  failureButton.textContent='恢复会员查询';
}
failureButton.addEventListener('click',()=>{
  const button=failureButton;
  const failed=button.getAttribute('aria-pressed')!=='true';
  fixture.setMemberFailure(failed);
  button.setAttribute('aria-pressed',String(failed));
  button.textContent=failed?'恢复会员查询':'模拟会员查询中断';
  tell(failed?'会员连接已模拟中断；点会员卡的刷新检查历史资料保留但新操作锁定':
    '模拟会员服务已恢复；点会员卡刷新重新核验');
});
const theme=document.getElementById('preview-theme');
const applyToolTheme=()=>{
  const app=document.querySelector('.ai-vip');
  if(app)app.dataset.theme=theme.value==='dark'?'dark':
    theme.value==='system'&&matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
};
const toolMount=document.getElementById('tool-app');
const mounted=new MutationObserver(()=>{
  if(!toolMount.querySelector('.ai-vip'))return;
  applyToolTheme();mounted.disconnect();
});
mounted.observe(toolMount,{childList:true});
addEventListener('pagehide',()=>mounted.disconnect(),{once:true});
theme.addEventListener('change',()=>{
  if(theme.value==='system')delete document.documentElement.dataset.previewTheme;
  else document.documentElement.dataset.previewTheme=theme.value;
  applyToolTheme();
});
const savedTheme=new URL(location.href).searchParams.get('theme');
if(['light','dark'].includes(savedTheme)){
  theme.value=savedTheme;theme.dispatchEvent(new Event('change'));
}
document.getElementById('preview-cookie').addEventListener('change',event=>{
  fixture.cookieOutcome=event.target.value;
  tell('下一次 Cookie 逐项写入将返回「'+event.target.selectedOptions[0].text+'」');
});
const proxy=document.getElementById('preview-proxy');
const release=document.getElementById('preview-release-stop');
const releaseWrap=document.getElementById('preview-release-wrap');
proxy.addEventListener('change',()=>{
  fixture.setProxyScenario(proxy.value);
  releaseWrap.hidden=proxy.value!=='pending';
  tell('代理状态已改变；请在产品内点刷新，以当前可信 SDK 读取状态');
});
release.addEventListener('click',()=>{
  fixture.releaseStop();
  releaseWrap.hidden=true;
  proxy.value='disabled';
  tell('模拟 STOP 已返回停用回执');
});
if(scene.value==='development'){
  await import('../dev/main.jsx');
}else{
  const reactRoot=createRoot(document.getElementById('tool-app'));
  reactRoot.render(<VipApp serviceDefinition={fixture.service}/>);
  addEventListener('pagehide',()=>reactRoot.unmount(),{once:true});
}
