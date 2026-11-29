import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {renderMarkdown} from '../src/render.js';
import {mountReader} from '../src/view.js';
test('GFM, Unicode, links, local images, code copy and strict DOM allowlist',()=>{
  const {window}=new JSDOM('',{url:'file:///Users/test/docs/a.md'});
  const fence=String.fromCharCode(96).repeat(3);
  const sample='# 中文\n\n## 重复\n\n## 重复\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- [x] Done\n- [ ] Todo\n\n[local](../A%20B.markdown) ![img](./x.png) [jump](#重复)\n\n[bad](javascript:alert(1)) ![remote](https://example.com/x.png)\n\n<script>globalThis.pwned=1</script>\n\n<img src=x onerror=alert(1)>\n\n'+fence+'js\nconst x=1;\n'+fence+'\n';
  let copied;
  const result=renderMarkdown(window.document,sample,window.location.href,{copy:t=>copied=t});
  window.document.body.append(result.root);
  const body=window.document.body;
  assert.deepEqual(result.headings.map(h=>h.id),['中文','重复','重复-1']);
  assert.equal(body.querySelectorAll('table tr').length,2);
  assert.equal(body.querySelectorAll('input[disabled]').length,2);
  assert.equal(body.querySelector('input').checked,true);
  assert.equal(body.querySelector('a').href,'file:///Users/test/A%20B.markdown');
  assert.equal(body.querySelector('img').src,'file:///Users/test/docs/x.png');
  assert.equal(body.querySelectorAll('img').length,1);
  assert.equal(body.querySelector('a[href^="javascript:"]'),null);
  assert.equal(body.querySelector('script,[onerror]'),null);
  assert.match(body.textContent,/<script>/);
  assert.equal(body.querySelector('.token.keyword').textContent,'const');
  body.querySelector('button').click();assert.equal(copied,'const x=1;');
  window.close();
});

test('loose task list renders one checkbox per task',()=>{
  const {window}=new JSDOM('',{url:'file:///tmp/tasks.md'});
  try{
    const source='- [x] Complete\n\n  Extra paragraph.\n\n- [ ] Pending\n';
    const {root}=renderMarkdown(window.document,source,window.location.href);
    assert.deepEqual([...root.querySelectorAll('li')].map(li=>
      [...li.querySelectorAll('input[type=checkbox]')].map(input=>input.checked)),[[true],[false]]);
  }finally{window.close();}
});

test('a visible heading near the end stays selected and anchored after a save',async()=>{
  const {window}=new JSDOM('',{url:'file:///tmp/guide.md',pretendToBeVisual:true});
  const doc=window.document;
  let finish, reader, pixel=0;
  const initial='# Guide\n\n## Previous\n\n## Final\n';
  const updated=initial.replace('## Final','New paragraphs\n\n## Final');
  try{
    reader=mountReader({doc,base:window.location.href,initial,preview:true,read:()=>new Promise(resolve=>{finish=resolve;})});
    const shadow=reader.host.shadowRoot, viewport=shadow.querySelector('.viewport');
    const selected=()=>shadow.querySelector('.toc [aria-current="location"]')?.textContent;
    const inserted=()=>shadow.querySelector('.article p')?200:0;
    Object.defineProperty(viewport,'scrollTop',{
      get:()=>pixel,set:value=>{pixel=Math.min(500+inserted(),Math.max(0,value));}
    });
    const positions={guide:20,previous:530,final:700};
    window.HTMLElement.prototype.getBoundingClientRect=function(){
      const top=Object.hasOwn(positions,this.id)?positions[this.id]+(this.id==='final'?inserted():0)-pixel:0;
      return {top,bottom:top+(this===viewport?400:28)};
    };
    shadow.querySelector('.toc [data-heading="final"]').click();
    assert.equal(pixel,500);
    assert.equal(selected(),'Final');
    finish({ok:true,text:updated});
    await Promise.resolve();
    assert.equal(shadow.querySelector('#final').getBoundingClientRect().top,200);
    assert.equal(selected(),'Final');
    viewport.scrollTop=490;
    viewport.dispatchEvent(new window.Event('scroll'));
    await new Promise(resolve=>window.requestAnimationFrame(resolve));
    assert.notEqual(selected(),'Final');
  }finally{reader?.dispose();window.close();}
});

const expandedTable='| name '.repeat(350)+'|\n'+'| --- '.repeat(350)+'|\n'+'| cell |\n'.repeat(350);

test('over-budget table leaves the original visible until a readable version arrives',async()=>{
  const {window}=new JSDOM('',{url:'file:///tmp/table.md',pretendToBeVisual:true});
  const doc=window.document;
  const initial=expandedTable;
  let finish;
  let reader;
  try{
    reader=mountReader({doc,base:window.location.href,initial,read:()=>new Promise(resolve=>{finish=resolve;})});
    const shadow=reader.host.shadowRoot;
    const raw=shadow.querySelector('.raw');
    const article=shadow.querySelector('article');
    assert.equal(reader.renderCount,0);
    assert.equal(raw.hidden,false);
    assert.equal(raw.textContent,initial);
    assert.equal(article.hidden,true);
    finish({ok:true,text:'# Recovered'});
    await Promise.resolve();
    assert.equal(reader.renderCount,1);
    assert.equal(article.querySelector('h1').textContent,'Recovered');
    assert.equal(article.hidden,false);
    assert.equal(raw.hidden,true);
  }finally{reader?.dispose();window.close();}
});

test('an update over the render limit preserves the reading view and exposes the latest source',async()=>{
  const {window}=new JSDOM('',{url:'file:///tmp/table.md',pretendToBeVisual:true});
  const initial='# Last readable version';
  const reader=mountReader({doc:window.document,base:window.location.href,initial,read:async()=>({ok:true,text:expandedTable})});
  try{
    await Promise.resolve();
    const shadow=reader.host.shadowRoot;
    assert.equal(reader.renderCount,1);
    assert.equal(shadow.querySelector('article h1').textContent,'Last readable version');
    shadow.querySelector('[aria-pressed]').click();
    const raw=shadow.querySelector('.raw');
    assert.equal(raw.hidden,false);
    assert.equal(raw.textContent,expandedTable);
    assert.equal(shadow.querySelector('.status').title,'E_RENDER_LIMIT');
  }finally{reader.dispose();window.close();}
});
