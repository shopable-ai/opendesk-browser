import {validCosmeticSelector} from './cosmetic-policy.js';
import {IYF_PLAYER_ORIGIN,iyfPlaybackUrl} from './iyf-main.js';

const JAVBUS_HOSTS=Object.freeze(['javbus.com','www.javbus.com']);
export const ADBLOCK_COSMETIC_HOSTS=Object.freeze([
  ...JAVBUS_HOSTS,new URL(IYF_PLAYER_ORIGIN).hostname
]);

const STYLE_ID='opendesk-adblock-cosmetic';
// Collapse labelled ad slots in the playback layout. The video, controls,
// author details and playlist sit outside the matched slots.
const IYF_BANNER_SELECTORS=Object.freeze([
  '.playPageTop .v-page-content .video-player > .dabf.block-mt:has(.gg-tips-text)',
  '.playPageTop .v-page-content .pggf > .bl:has(> .dabf .video-page-right .gg-tips-text)'
]);
const normalizeHost=host=>typeof host==='string'?host.toLowerCase().replace(/\.$/,''):'';

// Single stylesheet owner for existing first-party cosmetic rules AND manual
// site-scoped rules. Removing a rule restores the page without deleting DOM.
export function createAdblockCosmeticController({
  document=globalThis.document,location=globalThis.location
}={}){
  let style=null,disposed=false;
  const removeStyle=()=>{style?.remove();style=null;};
  function apply(state){
    const actualHost=normalizeHost(location?.hostname);
    if(disposed||!state||typeof state!=='object'||Array.isArray(state)||
       state.enabled!==true||!['http:','https:'].includes(location?.protocol)||
       normalizeHost(state.host)!==actualHost){
      removeStyle();return false;
    }
    const manual=Array.isArray(state.rules)?state.rules.filter(rule=>
      rule&&validCosmeticSelector(rule.selector)).map(rule=>rule.selector):[];
    if(validCosmeticSelector(state.pendingSelector))manual.push(state.pendingSelector);
    const fixed=JAVBUS_HOSTS.includes(actualHost)?['.ad-box']:
      iyfPlaybackUrl(location?.href)?IYF_BANNER_SELECTORS:[];
    const selectors=new Set([...fixed,...manual]);
    if(!selectors.size){removeStyle();return false;}
    const parent=document?.head||document?.documentElement;
    if(!parent||typeof document?.createElement!=='function'){
      removeStyle();return false;
    }
    if(!style){style=document.createElement('style');style.id=STYLE_ID;}
    const next=[...selectors].map(selector=>selector+' { display: none !important; }').join('\n');
    if(style.textContent!==next)style.textContent=next;
    if(style.parentNode!==parent)parent.appendChild(style);
    return true;
  }
  return {apply,dispose(){disposed=true;removeStyle();}};
}
