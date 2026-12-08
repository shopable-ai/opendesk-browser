import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {load} from 'cheerio';
import postcss from 'postcss';
import {renderSidebarFixture} from '../helpers/sidebar-react-fixture.mjs';
import {composeExtensionEntries,resolveExtensionPrimaryAction} from '../../src/ui/extension-center-model.js';
import {extensionCenterText} from '../../src/ui/extension-center-localization.js';

test('A newer release does not change which installed app can be opened',()=>{
  const installed={id:'notes',title:'Notes',description:'编辑笔记',version:'1.0.0'};
  const latest={toolId:'notes',packageTitle:'Notes',description:'新版',version:'1.1.0'};
  const missing={toolId:'mind-map',packageTitle:'Mind Map',description:'思维导图',version:'1.0.0',installationPolicy:'preinstalled'};
  const rows=composeExtensionEntries({installed:[installed],official:[latest,missing]});
  assert.equal(rows.find(row=>row.id==='notes').update,true);
  assert.equal(resolveExtensionPrimaryAction(rows.find(row=>row.id==='notes'))?.id,'open');
  assert.equal(resolveExtensionPrimaryAction(rows.find(row=>row.id==='mind-map')),null);
});

test('R4.7 main action is genuinely optional for disabled/unknown/Page/candidates',()=>{
  for(const enabled of [false,undefined,null]){
    const row={installed:true,kind:'app',enabled};
    assert.equal(resolveExtensionPrimaryAction(row),null);
  }
  for(const enabled of [true,false]){
    const row={installed:true,kind:'page',enabled};
    assert.equal(resolveExtensionPrimaryAction(row),null);
  }
  for(const row of [
    null,{installed:false,kind:'app',release:{id:'genuine'},enabled:false},
    {installed:true,kind:'app',enabled:true,stateKnown:false},
    {installed:true,kind:'unknown',enabled:true}
  ]){
    assert.equal(resolveExtensionPrimaryAction(row),null,'unverified preview/open cannot be invented');
  }
  assert.deepEqual(resolveExtensionPrimaryAction({installed:true,kind:'app',enabled:true}),
    {id:'open',label:'打开'});
});

test('Extension rows label known disabled installations and leave default enabled rows unmarked',async()=>{
  const rows=[
    {key:'app:notes',title:'Notes',kind:'app',type:'App',installed:true,enabled:true},
    {key:'page:reader',title:'Reader',kind:'page',type:'Web enhancement',installed:true,enabled:false},
    {key:'app:unknown',title:'Unverified',kind:'app',installed:true,stateKnown:false,enabled:false},
    {key:'app:available',title:'Available',kind:'app',installed:false,enabled:false}
  ];
  for(const locale of ['zh-CN','en','ja','zh-TW']){
    const $=load(await renderSidebarFixture({activeTab:'tools',extensionProps:{toolbarModel:{locale},rowsModel:{rows}}}));
    const row=$('[data-extension-id="page:reader"]');
    const status=row.find('.ec-row-status');
    const button=row.find('.ec-row-main');
    assert.equal(row.attr('data-enablement'),'disabled');
    assert.equal(status.text(),extensionCenterText(locale,'disabled'));
    assert.equal(button.attr('aria-describedby'),status.attr('id'));
    assert.equal(button.is(':disabled'),false);
    assert.equal(row.find('.ec-glyph circle').length,1);
    assert.equal(row.find('.ec-type').text(),'Web enhancement');

    const otherRows=$('[data-extension-id="app:notes"],[data-extension-id="app:unknown"],[data-extension-id="app:available"]');
    assert.equal(otherRows.find('.ec-row-status,.ec-glyph circle,.ec-row-main[aria-describedby]').length,0);
  }
});

test('R5.11 hover and keyboard reveal one overlay; touch retains one 44px menu',async()=>{
  const css=await readFile('src/ui/extension-center.css','utf8');
  const row=postcss.parse(css).nodes.find(node=>node.selector==='.ec-row');
  assert.ok(parseFloat(row.nodes.find(node=>node.prop==='min-height').value)>=44,
    'the complete row remains a usable click target without imposing a fixed density');
  assert.match(css,/\.ec-row-actions\{position:absolute;[^}]*opacity:0;pointer-events:none/);
  assert.match(css,/\.ec-row--action-visible \.ec-row-actions\{opacity:1;pointer-events:auto\}/);
  assert.match(css,/@media\(hover:none\),\(pointer:coarse\)\{/);
  assert.match(css,/\.ec-row-more\{width:44px;min-width:44px;min-height:44px\}/);
  assert.match(css,/@media\(max-width:240px\)/);
  assert.match(css,/\.ec-context-menu\{position:fixed;z-index:1000/);
  assert.match(css,/#extension-center \.ec-row-main:focus-visible/);
  assert.doesNotMatch(css,/padding-right:132px|padding-right:160px/);
});

test('R5.13 last-hovered installed row retains the only desktop More affordance',async()=>{
  const [react,css]=await Promise.all([
    readFile('src/ui/react/tabs/tools.tsx','utf8'),
    readFile('src/ui/extension-center.css','utf8')
  ]);
  assert.match(react,/const \[lastInteractedKey,setLastInteractedKey\]=React\.useState\(null\)/);
  assert.match(react,/const activeActionKey=rows\.some\(row=>row\.installed&&row\.key===lastInteractedKey\)/);
  assert.match(react,/event\.pointerType!=='touch'\)setLastInteractedKey\(row\.key\)/);
  assert.match(react,/onFocusCapture=\{\(\)=>\{/);
  const rows=[
    {key:'app:first',title:'第一项',kind:'app',installed:true},
    {key:'app:second',title:'第二项',kind:'app',installed:true},
    {key:'catalog:third',title:'未安装',kind:'app',installed:false}
  ];
  const $=load(await renderSidebarFixture({activeTab:'tools',extensionProps:{rowsModel:{rows}}}));
  assert.equal($('#extension-center-list .ec-row--action-visible').length,1);
  assert.equal($('#extension-center-list .ec-row--action-visible').attr('data-extension-id'),'app:first');
  assert.match(css,/\.ec-row--action-visible \.ec-row-actions\{opacity:1;pointer-events:auto\}/);
  const rules=postcss.parse(css).nodes;
  const main=rules.find(node=>node.selector==='.ec-row-main');
  assert.equal(main.nodes.find(node=>node.prop==='padding').value,'var(--space-3)',
    'row content uses the normal gutter without reserving a menu column');
  assert.equal(rules.some(node=>node.selector==='.ec-row--action-visible .ec-row-main'),false,
    'revealing More does not change content geometry');
  assert.doesNotMatch(css,/\.ec-row:hover \.ec-row-actions|\.ec-row:focus-within \.ec-row-actions/);
  assert.match(css,/@media\(hover:none\),\(pointer:coarse\)\{/);
  assert.doesNotMatch(css,/padding-right:(48|54)px/);
  assert.doesNotMatch(react,/data-extension-action="uninstall"|data-extension-action="primary"/);
});

test('R4.3 list and detail foregrounds remain readable against normal and hover surfaces in both themes',async()=>{
  const css=await readFile('src/ui/extension-center.css','utf8');
  const tokens=await readFile('src/ui/design-tokens.css','utf8');
  const declarations=body=>Object.fromEntries([...body.matchAll(/(--[\w-]+):([^;]+);/g)].map(([,key,value])=>[key,value]));
  const roots=[...tokens.matchAll(/:root\{([^}]+)\}/g)].map(([,body])=>declarations(body));
  const luminance=hex=>{
    const full=hex.length===4?'#'+[...hex.slice(1)].map(c=>c+c).join(''):hex;
    return [0.2126,0.7152,0.0722].reduce((sum,weight,i)=>{
      const v=parseInt(full.slice(1+2*i,3+2*i),16)/255;
      return sum+weight*(v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    },0);
  };
  for(const theme of ['light','dark']){
    const palette={...roots[0],...(theme==='dark'?roots[1]:{})};
    const resolve=value=>value.replace(/var\((--[\w-]+)\)/g,(_,name)=>resolve(palette[name]));
    for(const [selector,minimum] of [['.ec-row-more',3],['.ec-detail-back',4.5],['.ec-detail-actions .od-button',4.5],['.ec-glyph',3],
      ['.ec-row[data-enablement=disabled] .ec-glyph',3],['.ec-row[data-enablement=disabled] .ec-name',4.5],['.ec-row-status',4.5]]){
      const rule=css.slice(css.indexOf(selector+'{')+selector.length+1).split('}')[0];
      const foreground=resolve(rule.match(/(?:^|;)color:([^;]+)/)[1]);
      for(const background of ['--od-paper','--od-muted']){
        const values=[luminance(foreground),luminance(resolve(palette[background]))].sort((a,b)=>a-b);
        const ratio=(values[1]+0.05)/(values[0]+0.05);
        assert.ok(ratio>=minimum,`${theme} ${selector} against ${background}: ${ratio.toFixed(2)} < ${minimum}`);
      }
    }
  }
});
