from pathlib import Path
from base64 import b64encode
import json
from os import environ
from playwright.sync_api import sync_playwright, expect

# Synthetic Chromium test only; no live site navigation, no installation.
root=Path(__file__).resolve().parents[1]
def data_url(source): return 'data:text/javascript;base64,'+b64encode(source.encode()).decode()
destinations=data_url((root/'src/destinations.js').read_text())
buttons=data_url((root/'src/buttons.js').read_text().replace('./destinations.js',destinations))
locale=json.loads((root/'locales.json').read_text())
english={key:value['text'] for key,value in locale['messages']['en'].items()}
messages='data:application/json;base64,'+b64encode((root/'locales.json').read_bytes()).decode()
html=(root/'tests/fixtures/project-hover.html').read_text().replace('../../src/buttons.js',buttons).replace('../../locales.json',messages)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM_EXECUTABLE') or None)
    page=browser.new_page(viewport={'width':900,'height':750})
    errors=[]; page.on('pageerror',lambda error: errors.append(str(error)))
    page.set_content(html); page.wait_for_function('!!window.__fixture',timeout=5000)
    mark='[data-opendesk-new-chat-window]'
    project='[data-opendesk-new-chat-window="project"]'
    ordinary='[data-opendesk-new-chat-window="ordinary"]'
    def assert_count(selector,n): expect(page.locator(selector)).to_have_count(n)
    def button(row): return page.locator(row+' '+mark+' button')
    def calls(): return page.evaluate('window.__fixture.calls')
    def expected(id): return [f'https://chatgpt.com/g/g-p-{id}abf8a999a548191919851197b47446f/project','_blank','noopener,noreferrer']
    assert_count(project,3); assert_count(ordinary,1)
    for row in ['#project-row','#project-only','#project-dynamic']:
        assert_count(row+' '+mark,1); expect(button(row)).to_be_hidden()
    for row in ['#history','#history2','#unknown','#conflict','#invalid-link','#invalid-legacy']:
        assert_count(row+' '+mark,0)
    page.locator('#project-row').hover(); expect(button('#project-row')).to_be_visible()
    expect(button('#project-row')).to_have_accessible_name(english['projectTab'])
    expect(button('#project-row')).to_have_attribute('title',english['projectTab'])
    page.locator('#outside').hover(); expect(button('#project-row')).to_be_hidden()
    page.locator('#history').hover(); expect(button('#project-row')).to_be_hidden()
    print('PASS default/hover/leave; no history/conflict/unknown; project versus ordinary counts')
    page.locator('#project-row').hover(); button('#project-row').dblclick(); assert calls()==[expected('6')],calls()
    expect(page.locator('#draft')).to_have_value('preserved synthetic draft'); assert page.url=='about:blank'
    page.locator('#project-only').hover(); button('#project-only').click(); assert calls()==[expected('6'),expected('4')],calls()
    top=page.locator('#global-new + '+ordinary+' button')
    expect(top).to_have_attribute('aria-label',english['chatWindow'])
    expect(top).to_have_attribute('title',english['chatWindow'])
    top.click()
    assert calls()[-1]==['https://chatgpt.com/','_blank','noopener,noreferrer,popup=yes,width=1240,height=860']
    assert len(calls())==3
    print('PASS real trusted mouse clicks / double click, correct two synthetic projects, ordinary, source fixture draft and URL')
    create='#project-header button[data-app-action-sidebar-project-create]'
    header_menu=page.locator('#project-header button[aria-haspopup="menu"]')
    def assert_create_hit():
        assert_count(create,1)
        assert page.locator(create).evaluate('''button=>{
            const {x,y,width,height}=button.getBoundingClientRect();
            return button.contains(document.elementFromPoint(x+width/2,y+height/2));
        }''')
    page.locator('#outside').hover(); assert_create_hit(); expect(header_menu).to_be_hidden()
    page.locator(create).click(); expect(page.get_by_role('dialog',name='Create project')).to_be_visible()
    assert len(calls())==3
    page.get_by_role('button',name='Close',exact=True).click()
    page.locator('#outside').click()
    page.locator('#project-header').evaluate('header=>header.replaceChildren(...header.cloneNode(true).children)')
    assert_create_hit(); expect(header_menu).to_be_hidden()
    page.locator('#project-header').hover(); expect(header_menu).to_be_visible(); assert_create_hit()
    print('PASS original project create action visible at rest and after re-render, opens native fixture dialog, menu on hover')
    page.locator('#project-row').hover(); page.locator('#native-plus').click(); page.locator('#menu').click()
    assert page.evaluate('window.__fixture.native')==1; assert page.evaluate('window.__fixture.menu')==1
    page.locator('#global-new').click(); assert page.evaluate('window.__fixture.native')==2
    page.locator('#project-dynamic').hover(); expect(page.locator('#dynamic-plus')).to_be_visible(); assert_count('#project-dynamic '+mark,1)
    page.locator('#outside').hover(); expect(page.locator('#dynamic-plus')).to_have_count(0); assert_count('#project-dynamic '+mark,1)
    print('PASS native new/menu and dynamic native control coexist without duplicate')
    # A DOM change after pointerdown but before click: current identity read, never stale cached URL.
    page.locator('#project-only').hover(); page.evaluate("document.querySelector('#project-only').addEventListener('pointerdown',()=>document.querySelector('#project-two').setAttribute('data-sidebar-project-container-id','project:g-p-aabf8a999a548191919851197b47446f'),{once:true})")
    page.wait_for_timeout(470); button('#project-only').click(); assert calls()[-1]==expected('a'),calls()
    page.locator('#project-row').hover(); page.evaluate("document.querySelector('#project-row').addEventListener('pointerdown',()=>document.querySelector('#project-one').setAttribute('data-sidebar-project-container-id','project:g-p-babf8a999a548191919851197b47446f'),{once:true})")
    old_count=len(calls()); button('#project-row').click(); assert len(calls())==old_count
    page.wait_for_timeout(100); assert_count('#project-row '+mark,0)
    page.evaluate("document.querySelector('#project-one').setAttribute('data-sidebar-project-container-id','project:g-p-6abf8a999a548191919851197b47446f')")
    expect(page.locator('#project-row '+mark)).to_have_count(1)
    assert page.evaluate('window.__fixture.toasts.length')==1
    assert page.evaluate('window.__fixture.toasts[0].variant')=='error'
    assert page.evaluate('window.__fixture.toasts[0].message')==english['staleEntry']
    print('PASS click-time updated ID; conflicting href prevents stale/ordinary open and requests error toast; attribute refresh')
    # Replace title row; browser observer remounts exactly once.
    page.evaluate("let row=document.querySelector('#project-only');let copy=row.cloneNode(true);copy.querySelector('[data-opendesk-new-chat-window]')?.remove();row.replaceWith(copy)")
    expect(page.locator('#project-only '+mark)).to_have_count(1)
    page.evaluate('window.__fixture.mount.refresh();window.__fixture.mount.refresh()'); assert_count(project,3)
    page.locator('#outside').hover(); page.locator('#project-only .title').focus(); page.keyboard.press('Tab'); page.keyboard.press('Tab')
    expect(button('#project-only')).to_be_focused(); page.keyboard.press('Enter'); assert calls()[-1]==expected('a')
    print('PASS SPA row replacement / repeated refresh / actual keyboard focus and Enter')
    # An explicit bad link appearing just before click must not fall back to the container ID.
    page.locator('#project-only').hover(); page.wait_for_timeout(470)
    page.evaluate("document.querySelector('#project-only').addEventListener('pointerdown',()=>{const a=document.createElement('a');a.id='late-invalid';a.hidden=true;a.href='https://example.invalid/g/g-p-malformed/project';document.querySelector('#project-only').append(a)},{once:true})")
    old_count=len(calls()); button('#project-only').click(); assert len(calls())==old_count
    assert page.evaluate('window.__fixture.toasts.length')==2
    expect(page.locator('#project-only '+mark)).to_have_count(0)
    page.evaluate("document.querySelector('#late-invalid').remove()")
    expect(page.locator('#project-only '+mark)).to_have_count(1)
    print('PASS explicit invalid href at click cannot fall back to container ID; invalid legacy row not ordinary')
    # Distinguish definite request failures from normal noopener null return.
    page.evaluate('window.__fixture.fakeWindow.open=null')
    page.locator(ordinary+' button').click(); assert len(calls())==old_count
    page.evaluate("()=>{window.__fixture.fakeWindow.open=()=>{throw new Error('synthetic open failure')}}")
    page.locator('#project-row').hover(); button('#project-row').click(); assert len(calls())==old_count
    toasts=page.evaluate('window.__fixture.toasts'); assert len(toasts)==4,toasts
    assert all(t['variant']=='error' and t['duration']==0 and t['dismissible'] and t['message'] for t in toasts),toasts
    page.evaluate('()=>{window.__fixture.fakeWindow.open=(...args)=>{window.__fixture.calls.push(args);return null}}')
    button('#project-row').click(); assert calls()[-1]==expected('6')
    assert page.evaluate('window.__fixture.toasts.length')==4
    print('PASS invalid opener and thrown error request persistent toast; noopener null not misreported')
    # Use the browser's real opener with a local blank substitute, never a live site.
    page.evaluate('()=>{window.__fixture.fakeWindow.open=(url,target,features)=>window.open("about:blank",target,features)}')
    page.wait_for_timeout(470)
    before=len(page.context.pages)
    with page.context.expect_page(timeout=5000) as pop:
        button('#project-row').dblclick()
    new_page=pop.value; new_page.wait_for_load_state(); assert len(page.context.pages)==before+1
    assert new_page.evaluate('window.opener===null'); assert page.url=='about:blank'
    expect(page.locator('#draft')).to_have_value('preserved synthetic draft')
    new_page.close()
    print('PASS real Chromium new-page event / one independent blank page / no opener; synthetic destination substitute')
    source_window=page.context.new_cdp_session(page).send('Browser.getWindowForTarget')['windowId']
    with page.context.expect_page(timeout=5000) as pop:
        top.click()
    new_window=pop.value
    new_window.wait_for_load_state()
    assert page.context.new_cdp_session(new_window).send('Browser.getWindowForTarget')['windowId']!=source_window
    assert new_window.evaluate('window.opener===null') and page.url=='about:blank'
    new_window.close()
    print('PASS top shortcut opens a different Chromium window / source document preserved')
    # A native main action that changes before its companion click is not a new-chat entry.
    page.evaluate("()=>{const state=window.__fixture;state.fakeWindow.location.href='https://chatgpt.com/g/g-p-6abf8a999a548191919851197b47446f/project';const main=document.createElement('main');main.id='project-main';main.innerHTML='<button aria-label=\"New chat\">New chat</button>';document.body.append(main);state.mount.refresh();main.addEventListener('pointerdown',()=>{const native=main.querySelector('button');native.setAttribute('aria-label','Other action');native.textContent='Other action'},{once:true})}")
    page.evaluate('()=>{window.__fixture.fakeWindow.open=(...args)=>{window.__fixture.calls.push(args);return null}}')
    assert_count('#project-main '+project,1)
    old_count=len(calls()); old_toasts=page.evaluate('window.__fixture.toasts.length')
    # Keep the native button geometry stable during the trusted click.
    page.locator('#project-main > button').evaluate("node=>{node.style.width='120px'}")
    button('#project-main').click(); assert len(calls())==old_count
    assert page.evaluate('window.__fixture.toasts.length')==old_toasts+1
    page.evaluate("()=>{document.querySelector('#project-main').remove();window.__fixture.fakeWindow.location.href='https://chatgpt.com/c/old-conversation';window.__fixture.mount.refresh()}")
    print('PASS stale project landing main action does not open a tab')
    # Match the real nested ChatGPT row and its right-side presentation slot.
    page.locator('#sidebar').evaluate("""nav=>{
      const project=document.createElement('div');
      const id='project:g-p-cabf8a999a548191919851197b47446f';
      project.setAttribute('data-sidebar-project-container-id',id);
      project.innerHTML='<div><div><div id="marked" class="item" role="button" tabindex="0" aria-expanded="false" data-app-action-sidebar-project-row><span class="title">Nested project</span><div><div role="presentation" style="display:flex;gap:6px"><button aria-haspopup="menu">Menu</button><button aria-label="New chat in project">+</button></div></div></div></div></div><a id="marked-history" href="/c/old">History</a>';
      const row=project.querySelector('#marked');row.setAttribute('data-app-action-sidebar-project-id',id.slice('project:'.length));
      const menuWrapper=document.createElement('span');menuWrapper.setAttribute('data-sidebar-project-container-id',id);
      const menu=row.querySelector('[aria-haspopup]');menu.before(menuWrapper);menuWrapper.append(menu);
      const state=window.__fixture;state.rowActivations=0;
      row.addEventListener('click',()=>state.rowActivations++);
      row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')state.rowActivations++});
      nav.prepend(project);
    }""")
    slot='#marked [role="presentation"]'
    expect(page.locator(slot+' > '+mark)).to_have_count(1)
    expect(button('#marked')).to_be_hidden()
    menu=page.locator(slot+' button[aria-haspopup="menu"]')
    plus=page.locator(slot+' button[aria-label="New chat in project"]')
    native_positions=[menu.bounding_box(),plus.bounding_box()]
    page.locator('#marked').hover(); expect(button('#marked')).to_be_visible()
    companion=button('#marked').bounding_box()
    assert companion['x']+companion['width']<=native_positions[0]['x']
    assert [menu.bounding_box(),plus.bounding_box()]==native_positions
    assert_count(slot+' button:not([type=button])',2); assert_count('#marked-history '+mark,0)
    old_count=len(calls()); button('#marked').click()
    assert len(calls())==old_count+1 and calls()[-1]==expected('c')
    page.locator('#outside').hover(); expect(button('#marked')).to_be_hidden()
    assert [menu.bounding_box(),plus.bounding_box()]==native_positions
    page.locator('#marked').focus(); page.keyboard.press('Tab')
    expect(button('#marked')).to_be_focused(); page.wait_for_timeout(470)
    page.keyboard.press('Space'); assert len(calls())==old_count+2 and calls()[-1]==expected('c')
    assert page.evaluate('window.__fixture.rowActivations')==0
    menu.evaluate("node=>node.removeAttribute('aria-haspopup')")
    expect(page.locator(slot+' > '+mark)).to_have_count(0)
    page.locator(slot+' button').first.evaluate("node=>node.setAttribute('aria-haspopup','menu')")
    expect(page.locator(slot+' > '+mark+' + span button[aria-haspopup=menu]')).to_have_count(1)
    page.locator('#marked').evaluate("row=>row.setAttribute('data-app-action-sidebar-project-id','g-p-dabf8a999a548191919851197b47446f')")
    expect(page.locator('#marked '+mark)).to_have_count(0)
    page.locator('#marked').evaluate("row=>row.setAttribute('data-app-action-sidebar-project-id','g-p-cabf8a999a548191919851197b47446f')")
    expect(page.locator(slot+' > '+mark)).to_have_count(1)
    nested=slot+' span[data-sidebar-project-container-id]'
    page.locator(nested).evaluate("n=>n.setAttribute('data-sidebar-project-container-id','project:g-p-dabf8a999a548191919851197b47446f')")
    expect(page.locator(slot+' > '+mark)).to_have_count(0)
    page.locator(nested).evaluate("n=>n.setAttribute('data-sidebar-project-container-id','project:g-p-cabf8a999a548191919851197b47446f')")
    expect(page.locator(slot+' > '+mark)).to_have_count(1)
    page.locator(slot).evaluate("slot=>{const next=slot.cloneNode(true);next.querySelector('[data-opendesk-new-chat-window]').remove();slot.replaceWith(next)}")
    expect(page.locator(slot+' > '+mark)).to_have_count(1)
    # A second live variant owns the expansion state on the leading toggle.
    page.locator('#marked').evaluate("""row=>{
      row.removeAttribute('aria-expanded');
      row.setAttribute('data-app-action-sidebar-project-collapsed','true');
      const id=row.closest('[data-sidebar-project-container-id]').getAttribute('data-sidebar-project-container-id');
      row.querySelector('[data-sidebar-project-container-id]').removeAttribute('data-sidebar-project-container-id');
      row.firstElementChild.outerHTML='<div><div><span role="presentation"><span><span id="leading-marker"></span></span><button aria-expanded="false">Toggle</button></span></div><div>Nested project</div></div>';
      row.querySelector('#leading-marker').setAttribute('data-sidebar-project-container-id',id);
    }""")
    trailing='#marked > div:last-child > [role="presentation"]'
    expect(page.locator(trailing+' > '+mark)).to_have_count(1)
    page.locator('#marked').evaluate("row=>row.setAttribute('data-app-action-sidebar-project-collapsed','unknown')")
    expect(page.locator(trailing+' > '+mark)).to_have_count(0)
    page.locator('#marked').evaluate("row=>row.setAttribute('data-app-action-sidebar-project-collapsed','true')")
    expect(page.locator(trailing+' > '+mark)).to_have_count(1)
    page.locator('#marked').evaluate("row=>row.append(row.querySelector('#leading-marker'))")
    expect(page.locator('#marked '+mark)).to_have_count(0)
    page.locator('#marked').evaluate("row=>{row.firstElementChild.querySelector('[role=presentation]').append(row.querySelector('#leading-marker'));row.firstElementChild.querySelector('button').remove();row.setAttribute('aria-expanded','false')}")
    expect(page.locator(trailing+' > '+mark)).to_have_count(1)
    page.locator('#marked').evaluate("row=>row.closest('[data-sidebar-project-container-id]').remove()")
    print('PASS nested live-layout fixture / native slot / isolated mouse and keyboard activation / ID mismatch and slot replacement')
    # The project row retains its identity if ChatGPT moves the action wrappers
    # or drops the separate container marker. Its sibling history is unrelated.
    page.locator('#sidebar').evaluate("""nav=>{
      const id='g-p-eabf8a999a548191919851197b47446f';
      const section=document.createElement('section');
      section.id='restructured-project';
      section.innerHTML=`<div id="restructured-row" class="item" role="button" tabindex="0"
          data-app-action-sidebar-project-row data-app-action-sidebar-project-id="${id}"
          data-app-action-sidebar-project-collapsed="false">
          <div><div><span role="presentation"><div><button aria-expanded="true">Toggle</button></div></span></div>
            <span>Restructured project</span></div>
          <div><div><div role="presentation" style="display:flex;gap:6px">
            <span><button aria-haspopup="menu">Menu</button></span>
          </div></div></div><span></span>
        </div>
        <div id="restructured-history" class="item">
          <a href="/g/${id}/c/existing-conversation">New chat</a>
          <button aria-haspopup="menu">Menu</button>
        </div>`;
      section.setAttribute('data-sidebar-project-container-id','project:'+id);
      nav.prepend(section);
    }""")
    restructured='#restructured-row'
    actions=restructured+' div[role="presentation"]'
    mark_row=page.locator(actions+' > '+project)
    expect(mark_row).to_have_count(1)
    assert_count('#restructured-history '+mark,0)
    assert_count(ordinary,1)
    # Current ChatGPT uses a group with a native disclosure and matching owner.
    row=page.locator(restructured)
    row.evaluate("node=>node.setAttribute('role','group')")
    expect(mark_row).to_have_count(1)
    container=page.locator('#restructured-project')
    container.evaluate("node=>node.removeAttribute('data-sidebar-project-container-id')")
    expect(mark_row).to_have_count(0)
    container.evaluate("node=>node.setAttribute('data-sidebar-project-container-id','project:g-p-fabf8a999a548191919851197b47446f')")
    expect(mark_row).to_have_count(0)
    container.evaluate("node=>node.setAttribute('data-sidebar-project-container-id','project:g-p-eabf8a999a548191919851197b47446f')")
    expect(mark_row).to_have_count(1)
    toggle=row.locator('button[aria-expanded]')
    toggle.evaluate("node=>node.setAttribute('aria-expanded','false')")
    expect(mark_row).to_have_count(0)
    row.evaluate("node=>node.setAttribute('data-app-action-sidebar-project-collapsed','true')")
    expect(mark_row).to_have_count(1)
    row.hover()
    expect(button(restructured)).to_be_visible()
    print('PASS group rows require a matching project container and native disclosure')
    row.evaluate("node=>node.setAttribute('role','button')")
    previous_host=mark_row.element_handle()
    page.locator('#restructured-project').evaluate("section=>section.removeAttribute('data-sidebar-project-container-id')")
    page.wait_for_function('host=>!host.isConnected',arg=previous_host)
    expect(mark_row).to_have_count(1)
    page.locator(restructured).hover()
    expect(button(restructured)).to_be_visible()
    assert_count(actions+' > '+project+' + span button[aria-haspopup=menu]',1)
    # Let Chrome open the exact URL. Fulfil it locally to avoid live site traffic.
    target_url=expected('e')[0]
    page.context.route(target_url,lambda route: route.fulfill(body='Synthetic project landing'))
    page.evaluate("""()=>{
      window.__sourceDocument=document;
      window.__fixture.fakeWindow.open=(...args)=>{
        window.__fixture.calls.push(args);
        return window.open(...args);
      };
    }""")
    old_count=len(calls()); before=len(page.context.pages); source_url=page.url
    with page.context.expect_page(timeout=5000) as popup:
        button(restructured).click()
        assert calls()[old_count:]==[expected('e')], (calls()[old_count:],page.evaluate('window.__fixture.toasts'))
    opened=popup.value
    opened.wait_for_url(target_url)
    assert len(page.context.pages)==before+1 and opened.evaluate('window.opener===null')
    def window_id(tab):
        session=tab.context.new_cdp_session(tab)
        try:
            return session.send('Browser.getWindowForTarget')['windowId']
        finally:
            session.detach()
    assert window_id(page)==window_id(opened)
    assert page.url==source_url and page.evaluate('window.__sourceDocument===document')
    expect(page.locator('#draft')).to_have_value('preserved synthetic draft')
    opened.close()
    page.context.unroute(target_url)
    page.locator(restructured).evaluate("row=>{const next=row.cloneNode(true);next.querySelector('[data-opendesk-new-chat-window]').remove();row.replaceWith(next)}")
    expect(mark_row).to_have_count(1)
    page.locator('#restructured-project').evaluate("section=>section.remove()")
    print('PASS moved wrappers, standalone project identity, history exclusion, exact new-tab URL and source isolation')
    page.evaluate('window.__fixture.dispose()'); assert_count(mark,0)
    page.evaluate('window.__fixture.reinstall()'); assert_count(mark,4)
    assert errors==[],errors
    print('PASS dispose/reinstall; no pageerror')
    # Same visible name, distinct identities, including a rename after binding.
    page.close()
    page=browser.new_page(viewport={'width':900,'height':750})
    page.set_content(html)
    page.wait_for_function('!!window.__fixture',timeout=5000)
    page.locator('#project-title').evaluate("title=>title.textContent='Same QA name'")
    page.locator('#project-only .title').evaluate("title=>title.textContent='Same QA name'")
    page.evaluate("""()=>{
      const port=document.createElement('section');port.id='source-scroll';
      port.style.cssText='height:80px;width:240px;overflow:auto';
      const content=document.createElement('p');content.style.height='700px';
      content.textContent='Synthetic source conversation';port.append(content);document.body.append(port);
      window.__sourceDocument=document;
      window.__fixture.fakeWindow.open=(url,target,features)=>{
        window.__fixture.calls.push([url,target,features]);
        return window.open('about:blank',target,features);
      };
    }""")
    port=page.locator('#source-scroll')
    port.evaluate('node=>node.scrollTop=240')
    source_url=page.url
    old_count=len(calls())
    for row,identity in [('#project-row','6'),('#project-only','4')]:
        page.locator(row).hover()
        before=len(page.context.pages)
        with page.context.expect_page(timeout=5000) as popup:
            button(row).click()
        opened=popup.value
        opened.wait_for_load_state()
        assert len(page.context.pages)==before+1 and opened.evaluate('window.opener===null')
        assert calls()[-1]==expected(identity)
        opened.close()
        assert page.url==source_url and page.evaluate('window.__sourceDocument===document')
        assert port.evaluate('node=>node.scrollTop')==240
        expect(page.locator('#draft')).to_have_value('preserved synthetic draft')
    assert calls()[old_count:]==[expected('6'),expected('4')]
    page.locator('#project-only .title').evaluate("title=>title.textContent='Renamed QA project'")
    page.wait_for_timeout(470)
    page.locator('#project-only').hover()
    with page.context.expect_page(timeout=5000) as renamed_popup:
        button('#project-only').click()
    renamed_popup.value.close()
    assert calls()[old_count:]==[expected('6'),expected('4'),expected('4')]
    print('PASS same-name and renamed project IDs, independent tabs, source document, draft and transcript scroll')
    page.close()

    page=browser.new_page(viewport={'width':900,'height':750})
    gemini='https://gemini.google.com/app'
    fixture=(root/'tests/fixtures/gemini-sidebar.html').read_text().replace('../../src/buttons.js',buttons).replace('../../locales.json',messages)
    page.context.route(gemini+'**',lambda route:route.fulfill(content_type='text/html',body=fixture))
    source_url=gemini+'/old'
    page.goto(source_url)
    native=page.get_by_role('link',name='创建新对话')
    shortcut=page.get_by_role('button',name='在新标签页打开新对话')
    composer=page.get_by_role('textbox',name='输入消息')
    expect(shortcut).to_have_count(1)
    original_host=page.locator(ordinary).element_handle()
    page.locator('mat-nav-list').evaluate("nav=>nav.append(document.createElement('span'))")
    for width in (272,160):
        page.locator('mat-nav-list').evaluate('(nav,width)=>nav.style.width=width+"px"',width)
        assert page.locator(ordinary).evaluate('''host=>{
          const link=host.previousElementSibling;
          const box=node=>node.getBoundingClientRect();
          const hit=node=>{const b=box(node);return node.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));};
          const label=link.firstElementChild;
          return hit(link)&&hit(host)&&box(link).right<=box(host).left&&box(host).right<=box(link.parentElement).right&&
            box(label).height<32&&box(host).top>=box(link).top&&box(host).bottom<=box(link).bottom;
        }''')
    composer.fill('preserved synthetic draft')
    page.evaluate('window.__sourceDocument=document')
    for action in ('click','Enter','Space'):
        before=len(page.context.pages)
        with page.context.expect_page(timeout=5000) as new_tab:
            if action=='click': shortcut.click()
            else:
                native.focus()
                page.keyboard.press('Tab')
                expect(shortcut).to_be_focused()
                page.keyboard.press(action)
        opened=new_tab.value
        opened.wait_for_url(gemini)
        assert len(page.context.pages)==before+1 and window_id(page)==window_id(opened)
        expect(opened.get_by_role('textbox',name='输入消息')).to_have_value('')
        assert page.url==source_url and page.evaluate('window.__sourceDocument===document')
        expect(composer).to_have_value('preserved synthetic draft')
        opened.close()
    assert original_host.evaluate('host=>host.isConnected')
    native.click()
    assert page.url==gemini and len(page.context.pages)==1 and page.evaluate('window.__sourceDocument===document')
    expect(shortcut).to_have_count(1)
    page.locator('#toggle').click()
    expect(shortcut).to_be_hidden()
    page.locator('#toggle').click()
    expect(shortcut).to_have_count(1)
    page.reload()
    expect(shortcut).to_have_count(1)
    print('PASS Gemini Chinese layout, mouse and keyboard same-window tabs, native navigation, draft and lifecycle')
    browser.close()
