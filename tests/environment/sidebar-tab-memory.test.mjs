import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {load} from 'cheerio';
import {renderSidebarFixture,loadSidebarReact} from '../helpers/sidebar-react-fixture.mjs';

test('only accepted workbench navigation can supersede the Sidebar default',async()=>{
  const [shell,work]=await Promise.all([
    readFile('src/ui/tool-shell.js','utf8'),readFile('src/ui/task-workbench.js','utf8')
  ]);
  assert.match(shell,/const actualSidePanel=await isActualSidePanelContext\(\{api:chrome,href:hostUrl\.href\}\)/);
  assert.match(shell,/if\(defaultToExtensions&&!hasExplicitNavigation\)\{[\s\S]*?taskWorkbench\.navigate\('tools',\{initial:true\}\)/);
  assert.match(shell,/onTabSelected:\(view,options\)=>\{\s*if\(options.initial\)return;\s*hasExplicitNavigation=true;/);
  const navigateStart=work.indexOf('function navigate(name,{initial=false}={})');
  const veto=work.indexOf("if(toolsViewListener?.((name==='tools'||name==='app-debug')&&!catalogSurface,name)===false)return false;",navigateStart);
  const recorded=work.indexOf('onTabSelected?.(name,{initial});',navigateStart);
  assert.ok(navigateStart>=0 && veto>navigateStart && recorded>veto);
  assert.match(work,/navigate\('tasks',\{initial:true\}\);update\(\)/);
  assert.match(work,/name==='app-debug'&&!isAppDebugAllowed\(\)/);
  assert.match(shell,/onStopAppDebug:\(\)=>void stopPanelDevelopment\(\)/);
});

test('R1.2 Side Panel conceals one tool host for preview and locale management without losing its mount',async()=>{
  const [shell,tools]=await Promise.all([
    readFile('src/ui/tool-shell.js','utf8'),
    readFile('src/ui/sidebar-tools.js','utf8')
  ]);
  assert.match(shell,/const keepDeveloperPreview=verifiedSidePanel&&Boolean\(panelPreviewId\)&&\s+sidebarTools\.isPreviewActive\(\)/);
  assert.doesNotMatch(shell,/destination==='develop'&&sidebarTools\.isPreviewActive\(\)/);
  const {createSidebarToolsView}=await loadSidebarReact();
  const view=createSidebarToolsView();
  view.patch('sidebar-tool-display',{hidden:false});
  try{
    for(const [activeTab,preview,localeOpen,concealed,listHidden] of [
      ['tools',false,false,false,true],
      ['tools',true,false,true,false],
      ['tools',false,true,true,false],
      ['tools',true,true,true,false],
      ['app-debug',true,false,false,true],
      ['tools',false,false,false,true]
    ]){
      view.patch('sidebar-tool-readonly-banner',{hidden:!preview});
      const $=load(await renderSidebarFixture({activeTab,appDebugEnabled:true,toolView:view,
        extensionProps:{toolbarModel:{localeManager:localeOpen?{session:'test-locale'}:null}}}));
      const context=JSON.stringify({activeTab,preview,localeOpen});
      assert.equal($('.sidebar-tool-host').length,1,'one ToolHost: '+context);
      assert.equal($('.sidebar-tool-host').is('[hidden]'),false,'host remains mounted: '+context);
      assert.equal($('#sidebar-tool-display').is('[hidden]'),concealed,'display visibility: '+context);
      assert.equal($('#sidebar-tool-back').is('[hidden]'),activeTab==='app-debug'&&preview,'debug back action: '+context);
      assert.equal($('#sidebar-tool-list-view').is('[hidden]'),listHidden,'list visibility: '+context);
      assert.equal($('#sidebar-tool-display #sidebar-tool-frame').length,1,'sandbox mount remains: '+context);
      if(activeTab==='tools'&&preview)
        assert.match($('#sidebar-tool-list-view [role=status]').text(),/应用调试正在运行；打开已安装应用前/);
    }
    assert.equal(view.getSnapshot().fields['sidebar-tool-display'].hidden,false,'concealment preserves display state');
  }finally{view.dispose();}
  assert.match(tools,/if\(readOnlyPreview\)\{notice\('本地应用正在调试/);
});
