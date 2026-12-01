from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, sys
BASE=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else BASE
OUT.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as p:
    executable=os.environ.get('CHROMIUM_EXECUTABLE') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
    b=p.chromium.launch(executable_path=executable,headless=True,args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1000,'height':900},offline=True);ctx.set_default_timeout(3500)
    page=None; errors=[]; requests=[]
    def reset(fixture='normal',fault='none'):
        global page
        if page: page.close()
        page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
        page.set_content((BASE/'index.html').read_text(),wait_until='load'); page.locator('#fixture').select_option(fixture); page.locator('#fault').select_option(fault)
    def click(a): page.locator('[data-a="'+a+'"]').first.click(timeout=2500)
    def contains(s): assert s in page.locator('#status').inner_text(),page.locator('#status').inner_text()
    def num(n): assert '当前窗口 '+str(n)+' 页' in page.locator('#mock-info').inner_text(),page.locator('#mock-info').inner_text()
    def save(scope='current',dest='new',close=False,name='新主题'):
        click('scope:'+scope);page.locator('#dest').select_option(dest)
        if dest=='new': page.locator('#new-name').fill(name)
        if close:click('mode:close')
        click('save')
        if close:click('confirm')
    def check(id,fn):
        try:fn();results.append({'id':id,'status':'PASS'})
        except Exception as e:results.append({'id':id,'status':'FAIL','detail':str(e)[:1000]})
        print(results[-1],flush=True)
    def ui01():
        reset(); assert page.locator('#list .entry').count()==5;assert '选中页 3' in page.locator('[data-a="scope:selected"]').inner_text();reset('empty');assert page.locator('#empty').is_visible();click('new');page.locator('#name').fill('首次主题');page.get_by_role('button',name='保存',exact=True).click();assert page.locator('#list .entry').count()==1
    check('UI-01',ui01)
    def ui02():
        reset();save();contains('已保存 1');num(12);assert page.get_by_text('新主题',exact=True).is_visible()
    check('UI-02',ui02)
    def ui03():
        reset();save('selected');contains('已保存 3');num(12)
    check('UI-03',ui03)
    def ui04():
        reset();save('window');contains('已保存 11');contains('跳过 1');num(12)
    check('UI-04',ui04)
    def ui05():
        reset();save('selected','1');contains('已保存 2');contains('跳过 1');assert '10 页' in page.locator('[data-a="topic:1"]').inner_text();click('topic:1');click('scope:current');assert page.locator('#dest').input_value()=='1';assert page.locator('[data-a="save"]').is_disabled();click('cancel')
    check('UI-05',ui05)
    def ui06():
        reset();click('scope:current');assert page.locator('[data-a="mode:save"]').get_attribute('aria-pressed')=='true';assert page.locator('[data-a="mode:close"]').get_attribute('aria-pressed')=='false';page.locator('#new-name').fill('测试');click('mode:close');click('save');assert page.get_by_text('保存并关闭原标签页？').is_visible();click('cancelConfirm');num(12);click('cancel');num(12)
    check('UI-06',ui06)
    def ui07():
        reset();click('scope:window');page.locator('#dest').select_option('1');click('mode:close');s=page.locator('#impact').inner_text();assert all(x in s for x in ['将保存 10','将关闭 9','保留 3','跳过 2','固定 1 保留']),s;click('save');assert page.locator('[data-a="cancelConfirm"]').evaluate('(e)=>e===document.activeElement');click('confirm');contains('已关闭 9');num(3)
    check('UI-07',ui07)
    def ui08():
        reset();save('selected','new',True);contains('已关闭 2');num(10);assert '固定 1 页' in page.locator('#mock-info').inner_text()
    check('UI-08',ui08)
    def ui09():
        for fault,needle in [('write','存储写入失败'),('partial','1 页保存失败'),('unknown','保存结果未知'),('changed','发生变化')]:
            reset(fault=fault);save('selected','new',True);contains(needle);num(12)
            if fault=='unknown':assert page.locator('#reset').is_disabled();click('reconcile');contains('原标签页全部保留');num(12)
    check('UI-09',ui09)
    def ui10():
        reset();click('topic:2');first=page.locator('[data-mark]').first.get_attribute('data-mark');click('restore:'+first);contains('已打开 1');num(13);page.locator('[data-mark]').nth(1).check();page.locator('[data-mark]').nth(2).check();click('restoreMarked');contains('已打开 2');num(15);page.locator('#all').check();click('restoreMarked');contains('已打开 9');num(24);reset(fault='restore');click('restoreTopic:2');contains('失败 1');num(23)
    check('UI-10',ui10)
    def ui11():
        reset();click('menu:1');click('rename:1');page.locator('#name').fill('新名称');page.get_by_role('button',name='保存',exact=True).click();assert page.get_by_text('新名称',exact=True).is_visible();click('topic:1');first=page.locator('[data-mark]').first.get_attribute('data-mark');second=page.locator('[data-mark]').nth(1).get_attribute('data-mark');click('entrymenu:'+first);click('movedown:'+first);assert page.locator('[data-mark]').first.get_attribute('data-mark')==second;click('deleteEntry:'+first);click('confirm');assert page.locator('[data-mark]').count()==7;page.locator('[data-mark]').first.check();page.locator('[data-mark]').nth(1).check();click('deleteMarked');click('confirm');assert page.locator('[data-mark]').count()==5;click('topicmenu');click('deleteTopic:1');click('confirm');assert page.locator('#list .entry').count()==4;num(12)
    check('UI-11',ui11)
    def ui12():
        reset();save('selected','1');contains('跳过 1');click('topic:1');click('scope:current');assert '重复 1' in page.locator('#impact').inner_text();assert page.locator('[data-a="save"]').is_disabled()
    check('UI-12',ui12)
    def ui13():
        for w in ['320','360','400','pc']:
            reset();page.set_viewport_size({'width':int(w) if w!='pc' else 1000,'height':900});page.locator('#width').select_option(w);assert page.locator('#device').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');click('topic:1');assert page.locator('#device').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');click('scope:current');assert page.locator('#device').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');click('cancel');
    check('UI-13',ui13)
    page.set_viewport_size({'width':1000,'height':900})
    def ui14():
        reset();assert page.locator('#sidebar-tool-title').inner_text()=='标签收纳';assert page.locator('#od-preview-app h1').count()==0;click('topic:1');assert page.locator('#sidebar-tool-title').inner_text()=='AI 原生研发';assert page.locator('#od-preview-app [aria-label="返回"]').count()==0;page.locator('#back').click();assert page.locator('#list').is_visible()
    check('UI-14',ui14)
    def ui15():
        reset('long');page.locator('#width').select_option('320');click('topic:1');assert page.locator('[data-mark]').count()==100;assert page.locator('#device').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');page.locator('#all').check();assert '打开选中 100' in page.locator('[data-a="restoreMarked"]').inner_text()
    check('UI-15',ui15)
    def ui16():
        reset();click('scope:current');assert page.locator('#new-name').evaluate('(e)=>e===document.activeElement');page.keyboard.press('Escape');assert page.locator('[data-a="scope:current"]').evaluate('(e)=>e===document.activeElement');click('new');page.keyboard.press('Escape');assert page.locator('[data-a="new"]').evaluate('(e)=>e===document.activeElement');click('topic:1');page.locator('#back').click();assert page.locator('[data-a="topic:1"]').evaluate('(e)=>e===document.activeElement')
    check('UI-16',ui16)
    def ui17():
        reset();page.locator('#search').fill('不存在');assert page.locator('#empty').is_visible();page.locator('#search').fill('AI');assert page.locator('#list .entry').count()==1;page.locator('#search').fill('');click('menu:1');click('deleteTopic:1');click('cancelConfirm');assert page.locator('#list .entry').count()==5;page.locator('#back').click();click('home');assert page.locator('#list .entry').count()==5
    check('UI-17',ui17)
    def extra():
        reset();page.locator('#selection').select_option('single');assert page.locator('[data-a="scope:selected"]').is_disabled();page.locator('#active-tab').select_option('2');save('current','new',True);contains('已关闭 0');num(12);reset();page.locator('#selection').select_option('all');assert '选中页 12' in page.locator('[data-a="scope:selected"]').inner_text();reset();click('topic:2');first=page.locator('[data-mark]').first.get_attribute('data-mark');click('restore:'+first);num(13);click('entrymenu:'+first);click('forceRestore:'+first);num(14);reset();page.get_by_role('tab',name='扩展').focus();page.keyboard.press('ArrowRight');assert page.get_by_role('tab',name='工作流').get_attribute('aria-selected')=='true';click('home');assert page.get_by_role('tab',name='扩展').get_attribute('aria-selected')=='true'
    check('EXTRA-01',extra)
    def ui18():
        reset();assert not errors,errors;assert not [r for r in requests if not r.startswith('file:')],requests
    check('UI-18-network-isolation',ui18)
    direct=ctx.new_page()
    try:
        direct.goto((BASE/'index.html').as_uri(),wait_until='load',timeout=5000)
        assert direct.locator('#list .entry').count()==5
        results.append({'id':'UI-18-file-url','status':'PASS'})
    except Exception as e:
        results.append({'id':'UI-18-file-url','status':'BLOCKED' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else 'FAIL','detail':str(e)[:400]})
    finally:direct.close()
    reset();page.locator('#device').screenshot(path=str(OUT/'home.png'));click('scope:selected');page.locator('#dest').select_option('1');click('mode:close');page.locator('#device').screenshot(path=str(OUT/'save.png'));click('cancel');click('topic:1');page.locator('#device').screenshot(path=str(OUT/'detail.png'))
    b.close()
(OUT/'test-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(results,ensure_ascii=False,indent=2)); print('PASS',sum(x['status']=='PASS' for x in results),'FAIL',sum(x['status']=='FAIL' for x in results))

if any(x['status']=='FAIL' for x in results):sys.exit(1)
if any(x['status']=='BLOCKED' for x in results):sys.exit(2)
