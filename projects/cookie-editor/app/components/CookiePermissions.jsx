import * as React from 'react';
import {Button} from '@opendesk/ui';

// Authorization is owned by the trusted Host. This surface only describes the
// current page/read state. Offline files remain independent of page navigation.
const noPage=new Set(['E_NO_ACTIVE_TAB','E_WINDOW_UNAVAILABLE']);
const granting=new Set(['E_SITE_GRANT_REQUIRED','E_GRANT_REVOKED','E_PERMISSION_REQUIRED']);
const chromeDenied=new Set(['E_CHROME_PERMISSION_REQUIRED','E_SITE_PERMISSION_REVOKED']);
const hostLost=new Set(['E_TOOL_CHANGED','E_TOOL_DISABLED','E_OWNER','E_CONTEXT',
  'E_HOST_CLOSED','E_COOKIE_SDK_NOT_READY']);
const openWebsite='请切换到你想管理 Cookie 的网站标签页，或在地址栏打开该网站。';
function content(phase,reason){
  if(phase==='idle')return ['需要重新检查','当前列表已失效，请手动检查当前网页。',true];
  if(noPage.has(reason))return ['请先打开一个网站','打开你想管理 Cookie 的网页，然后回到 Cookie Editor。',false];
  if(reason==='E_CHROME_WEB_STORE')return ['Chrome 网上应用店无法管理 Cookie',openWebsite,false];
  if(reason==='E_UNSUPPORTED_SCHEME')return ['当前页面无法管理 Cookie',openWebsite,false];
  if(reason==='E_INCOGNITO')return ['隐身窗口无法管理 Cookie',
    '请在普通浏览窗口打开你想管理 Cookie 的网站，再打开 Cookie Editor。',false];
  if(reason==='E_DOCUMENT_CHANGED')return ['网页已发生变化','请重新确认活动网页后，再手动检查 Cookie。',true];
  if(reason==='E_DOCUMENT_UNRESOLVED')return ['暂时无法确认当前网页','网页就绪后会自动检查。若网页已加载完成，可手动重新检查。',true];
  if(granting.has(reason))return ['Cookie 授权未生效','请通过顶部设置检查 Cookie 授权，然后重新检查。',true];
  if(chromeDenied.has(reason))return ['Chrome Cookie 权限不足','请在 Chrome 扩展权限中恢复 Cookie 或网站访问，再重新检查。',true];
  if(hostLost.has(reason))return ['工具宿主不可用','请核对工具启用状态与安装版本，重新打开 Cookie Editor。',true];
  if(reason==='E_OUTCOME_UNKNOWN')return ['读取结果未确认','请核对当前 Chrome Cookie 状态，不会自动重试。',true];
  if(reason==='E_RATE_LIMIT')return ['读取请求过于频繁','请等待一分钟后重新检查。',true];
  return ['暂时无法读取 Cookie',
    '请等网页加载完成，再点击「重新检查」。如果仍然失败，请打开 Cookie Editor 的设置，确认已允许管理网站 Cookie。',true];
}
export default function CookiePermissions({phase,reason,target,disabled=false,onRetry,onOffline,readDiagnostic,checking=false}){
  if(!checking&&(phase==='ready'||granting.has(reason)))return null;
  if(!checking&&phase==='loading')return <section className="cookie-permission od-surface od-surface--padded" role="status" aria-live="polite">
    正在读取 Cookie…
  </section>;
  const [heading,help,canRetry]=content(phase,checking?'E_DOCUMENT_UNRESOLVED':reason);
  const unresolved=checking||reason==='E_DOCUMENT_UNRESOLVED';
  return <section className={'cookie-permission od-surface od-surface--padded'+(unresolved?' cookie-check-recovery':'')}
    role={unresolved?'region':'status'} aria-label={unresolved?heading:undefined}>
    <strong>{heading}</strong>
    <p>{readDiagnostic?.code==='E_RATE_LIMIT'&&checking
      ?'请求频率受限。重新检查仍需等待限流结束。':help}</p>
    {target&&<p className="cookie-editor-scope">{target.hostname}</p>}
    {canRetry&&<div className="cookie-permission-actions">
      <Button type="button" disabled={disabled} onClick={onRetry}>重新检查</Button>
      {!unresolved&&<Button type="button" variant="secondary"
        disabled={disabled} onClick={onOffline}>离线文件</Button>}
    </div>}
  </section>;
}
