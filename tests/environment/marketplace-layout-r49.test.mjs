import {renderSidebarFixture} from '../helpers/sidebar-react-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=path=>readFile(path,'utf8');

test('R4.9 tool header groups storefront and import as accessible icon-only actions',async()=>{
  const [html,css,design]=await Promise.all([renderSidebarFixture(),read('src/ui/tool-shell.css'),read('src/ui/design-system.css')]);
  const view=html.match(/<div class="sidebar-tools-head od-toolbar od-page-head">([\s\S]*?)<\/div>\s*<\/div>/)?.[0];
  assert.ok(view,'tool list header and actions group');
  assert.match(view,/<strong class="od-page-title">已安装工具<\/strong>/);
  assert.match(view,/<div class="sidebar-tools-actions od-toolbar od-page-actions" role="group" aria-label="添加和管理工具">/);
  for(const [id,label] of [['sidebar-tool-market','打开应用市场'],['sidebar-tool-import-trigger','导入工具文件']]){
    const button=view.match(new RegExp('<button[^>]*id="'+id+'"[^>]*>[\\s\\S]*?<\\/button>'))?.[0];
    assert.ok(button,id+' button is present');
    assert.match(button,/class="od-icon-button"/);
    assert.ok(button.includes('aria-label="'+label+'"'));
    assert.match(button,/title="[^"]+"/);
    assert.match(button,/<svg[^>]*aria-hidden="true"/);
    assert.doesNotMatch(button,/>\s*(?:应用市场|导入|＋)/,'visible button text not allowed');
    assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
  }
  assert.match(view,/id="sidebar-tool-import-trigger"[^>]*aria-expanded="false" aria-controls="sidebar-tool-import"/);
  assert.match(html,/id="installed-page-tools-refresh"[^>]*aria-label="刷新已安装网页工具"[^>]*><svg/);
  assert.match(css,/\.sidebar-tools-actions\{display:flex;align-items:center;justify-content:flex-end;/);
  assert.match(design,/\.od-icon-button\{[^}]*width:var\(--od-icon-size\);height:var\(--od-icon-size\);/);
  assert.doesNotMatch(css,/\.sidebar-tools-actions \.od-icon-button\{/);
});
