#!/usr/bin/env python3
"""T01–T23 against an unpacked build and a fresh browser profile.

Requires Python Playwright and a real Chrome/Edge binary (or Playwright's
full Chromium channel). Uses browser UI for permission and enable toggles.
Only writes temporary Markdown fixtures and the requested evidence directory.
"""
import argparse
import base64
import json
import os
import pathlib
import platform
import re
import subprocess
import tempfile
import time
from contextlib import contextmanager

from playwright.sync_api import Error, expect, sync_playwright

NL = chr(10)
HOST = '[data-od-markdown-viewer]'
CODE = 'const n = 1;'
PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII='


def fixture():
    head = ['# Local QA', '', '[Relative](./中文%20文档.markdown)', '', '![Local](./tiny.png)', '',
            '![Private](https://example.invalid/private-odmv.png)', '',
            '<script>document.body.dataset.executed="yes"</script>', '', '- [x] task', '',
            chr(96) * 3 + 'js', CODE, chr(96) * 3, '']
    table = [['Wide Markdown column'] * 16, ['---'] * 16, ['Table value'] * 16]
    head += ['| ' + ' | '.join(row) + ' |' for row in table] + ['']
    for i in range(1, 26):
        head += [f'## Section {i}', '', f'A stable paragraph for section {i}. ' * 90, '']
    return NL.join(head)


def save(path, content, *, atomic=False):
    target = path.with_suffix('.tmp') if atomic else path
    target.write_text(content, encoding='utf-8')
    if atomic:
        os.replace(target, path)


def wait_heading(page, title, timeout=4000):
    expect(page.locator('.article h1')).to_have_text(title, timeout=timeout)


def worker_for(ctx, extid=None):
    def matches(worker):
        return worker.url.startswith('chrome-extension://' + (extid + '/' if extid else '')) and worker.url.endswith('/sw.js')
    return next((w for w in ctx.service_workers if matches(w)), None) or ctx.wait_for_event(
        'serviceworker', predicate=matches, timeout=12000)


def run(ctx, root, evidence, results, edge):
    def check(case, condition, **metrics):
        assert condition, f'{case}: {metrics}'
        results['passed'][case] = metrics
        print(case, 'PASS', metrics, flush=True)

    def screenshot(page, name):
        page.screenshot(path=str(evidence / (name + '.png')), timeout=12000)

    source = fixture()
    main = root / 'QA 中文.md'
    linked = root / '中文 文档.markdown'
    save(main, source)
    save(linked, '# Linked document' + NL)
    (root / 'tiny.png').write_bytes(base64.b64decode(PNG))
    worker = worker_for(ctx)
    extid = worker.url.split('/')[2]
    results['extensionId'] = extid
    manager = ctx.new_page()
    internal = 'edge://extensions/' if edge else 'chrome://extensions/'
    manager.goto(internal + '?id=' + extid)
    if edge:
        developer_toggle = manager.locator('fluent-switch#dev-switch:visible')
        file_toggle = manager.locator('access-section fluent-switch#checkbox-3')
        enable_toggle = manager.locator('header-section fluent-switch[aria-label]')
    else:
        developer_toggle = manager.locator('extensions-toolbar #devMode')
        detail = manager.locator('extensions-detail-view')
        file_toggle = detail.locator('#allow-on-file-urls cr-toggle')
        enable_toggle = detail.locator('#enableToggle')
    # The browser otherwise disables unpacked extensions when reloading them.
    developer_toggle.wait_for(timeout=12000)
    if not developer_toggle.evaluate('(e) => e.checked'):
        developer_toggle.click()
    expect(developer_toggle).to_have_js_property('checked', True)
    file_toggle.wait_for(timeout=12000)
    page = ctx.new_page()
    page.on('pageerror', lambda error: results['pageErrors'].append(str(error)))
    ctx.on('request', lambda req: results['remoteImageRequests'].append(req.url)
           if req.url.startswith('https://example.invalid/private-odmv.png') else None)

    def file_access(enabled):
        expect(enable_toggle).to_have_js_property('checked', True, timeout=5000)
        if file_toggle.evaluate('(e) => e.checked') != enabled:
            file_toggle.click()
        expect(file_toggle).to_have_js_property('checked', enabled, timeout=7000)
        # Toggling permission reloads the extension and closes existing options tabs.
        for attempt in range(8):
            settings = ctx.new_page()
            try:
                settings.goto(f'chrome-extension://{extid}/native-agent/settings.html')
                permission = settings.locator('#markdown-viewer-permission')
                expect(permission).to_contain_text('File URL access ' + ('enabled' if enabled else 'disabled'), timeout=7000)
                if not enabled:
                    screenshot(settings, 'file-access-denied')
                return
            except Error as error:
                if attempt == 7 or ('ERR_BLOCKED_BY_CLIENT' not in str(error) and not settings.is_closed()):
                    raise
            finally:
                settings.close()
            manager.wait_for_timeout(250)

    native = {}
    file_access(False)
    for path, contents in ((main, source), (linked, '# Linked document' + NL)):
        page.goto(path.as_uri())
        expect(page.locator('body > pre')).to_have_text(contents, use_inner_text=False)
        assert not page.locator(HOST).count(), 'Viewer injected while file access was denied'
        native[path.suffix] = page.evaluate('document.contentType')
        assert re.fullmatch(r'text/(?:plain|(?:x-)?markdown)', native[path.suffix]), native
    file_access(True)
    page.bring_to_front()
    page.goto(main.as_uri())
    wait_heading(page, 'Local QA', 10000)
    status = page.locator('.status')
    expect(status).to_have_attribute('data-state', 'live', timeout=10000)
    screenshot(page, 'reader')
    check('T16', True, deniedNativeText=True, grantedLiveReader=True)
    check('T01', page.url == main.as_uri(), nativeMime=native, liveStatus=True)
    check('T09', page.url == main.as_uri() and page.locator('.filename').inner_text() == main.name)
    table = page.locator('.odmv-table')
    scroll = table.evaluate('(e) => { e.scrollLeft = 120; return e.scrollLeft; }')
    check('T10', page.locator('table th').count() == 16 and scroll > 0, scrolledPx=scroll)
    check('T20', not page.locator('.article script').count()
          and '<script>' in page.locator('.article').inner_text()
          and page.evaluate('document.body.dataset.executed === undefined')
          and page.locator('.odmv-image-placeholder').count() == 1 and not results['remoteImageRequests'])
    image = page.locator('.article img').first
    image.scroll_into_view_if_needed()
    expect(image).to_have_js_property('naturalWidth', 1, timeout=6000)
    check('T08', image.evaluate('(img) => img.currentSrc') == (root / 'tiny.png').as_uri())

    host = page.locator(HOST)
    count = host.get_attribute('data-render-count')
    page.wait_for_timeout(2300)  # At least two unchanged poll intervals.
    check('T04', host.get_attribute('data-render-count') == count)
    started = time.monotonic()
    save(main, source.replace('Local QA', 'External save'))
    wait_heading(page, 'External save', 2500)
    elapsed = time.monotonic() - started
    check('T02', elapsed <= 2 and page.url == main.as_uri(), seconds=round(elapsed, 3))
    for n in range(3):
        save(main, source.replace('Local QA', f'Save {n}'))
        if n < 2:
            page.wait_for_timeout(150)
    wait_heading(page, 'Save 2')
    check('T03', True)

    page.locator('.toc').get_by_role('link', name='Section 12', exact=True).click()
    anchor = page.locator('.article').get_by_role('heading', name='Section 12', exact=True)
    before = anchor.bounding_box()['y']
    expect(page.locator('.toc a[aria-current=location]')).to_have_text('Section 12')
    check('T12', page.locator('.toc a').count() == 26 and page.url.endswith('#section-12'))
    updated = source.replace('Local QA', 'Atomic update').replace('## Section 2' + NL * 2,
                              '## Section 2' + NL * 2 + 'Inserted above. ' * 1200 + NL * 2)
    anchored_url = page.url
    save(main, updated, atomic=True)
    wait_heading(page, 'Atomic update')
    delta = abs(anchor.bounding_box()['y'] - before)
    check('T18', page.url == anchored_url)
    check('T05', page.locator('.toc a[aria-current=location]').inner_text() == 'Section 12')
    check('T06', delta <= 24, anchorDeltaPx=round(delta, 3))
    screenshot(page, 'anchor-after-save')

    page.get_by_role('button', name='Source', exact=True).click()
    assert page.locator('.raw').text_content() == updated
    page.get_by_role('button', name='Read', exact=True).click()
    over_budget_table = '| name ' * 350 + '|' + NL + '| --- ' * 350 + '|' + NL + ('| cell |' + NL) * 350
    count = host.get_attribute('data-render-count')
    save(main, over_budget_table, atomic=True)
    expect(status).to_have_attribute('title', 'E_RENDER_LIMIT', timeout=5000)
    wait_heading(page, 'Atomic update')
    page.get_by_role('button', name='Source', exact=True).click()
    assert page.locator('.raw').text_content() == over_budget_table
    save(main, updated, atomic=True)
    expect(status).to_have_attribute('data-state', 'live', timeout=4000)
    check('T13', page.locator('.raw').text_content() == updated and host.get_attribute('data-render-count') == count,
          latestSourceOnRenderLimit=True, revertedWithoutRebuild=True)
    page.get_by_role('button', name='Read', exact=True).click()
    live = page.get_by_role('checkbox', name='Live update', exact=True)
    live.uncheck()
    count = host.get_attribute('data-render-count')
    save(main, source.replace('Local QA', 'Paused file'))
    page.wait_for_timeout(2200)
    check('T14', host.get_attribute('data-render-count') == count and status.get_attribute('data-state') == 'paused')
    started = time.monotonic()
    live.check()
    wait_heading(page, 'Paused file')
    elapsed = time.monotonic() - started
    check('T15', elapsed <= 2, seconds=round(elapsed, 3))
    main.unlink()
    expect(status).to_have_attribute('data-state', 'error', timeout=8500)
    wait_heading(page, 'Paused file')
    save(main, source.replace('Local QA', 'Recovered'), atomic=True)
    wait_heading(page, 'Recovered')
    check('T19', True)

    highlighted = page.locator('.article pre code .token.keyword').inner_text() == 'const'
    page.locator('.article').get_by_role('button', name='Copy', exact=True).click()
    expect(page.locator('.odmv-copy-feedback')).to_have_text('Copied', timeout=1500)
    # Read back from the real browser clipboard using a browser-targeted paste.
    page.evaluate("""() => {
      const field = document.createElement('textarea'); field.id = 'clipboard-probe';
      document.body.append(field); field.focus();
    }""")
    clipboard = page.locator('#clipboard-probe')
    clipboard.press('Meta+V' if platform.system() == 'Darwin' else 'Control+V')
    pasted = clipboard.input_value()
    clipboard.evaluate('(e) => e.remove()')
    check('T11', highlighted and pasted == CODE, clipboardExact=pasted == CODE)
    page.locator('.article').get_by_role('link', name='Relative', exact=True).click()
    wait_heading(page, 'Linked document', 10000)
    check('T07', page.url == linked.as_uri())
    large = '# Large document' + NL * 2 + ('A moderately sized line of text. ' * 31 + NL * 2) * 3700
    large_bytes = len(large.encode('utf-8'))
    assert 3 * 1024**2 < large_bytes < 4 * 1024**2
    started = time.monotonic()
    save(linked, large, atomic=True)
    wait_heading(page, 'Large document', 8000)
    elapsed = time.monotonic() - started
    count = host.get_attribute('data-render-count')
    page.wait_for_timeout(2350)
    assert elapsed <= 3 and host.get_attribute('data-render-count') == count and page.locator('.article p').count() == 3700
    columns, rows = 64, 224
    dense = ('# Dense table' + NL * 2 + '| Label ' * columns + '|' + NL + '| --- ' * columns + '|' + NL
             + (('| ' + 'Table cell content ' * 14) * columns + '|' + NL) * rows)
    dense_bytes = len(dense.encode('utf-8'))
    assert 3 * 1024**2 < dense_bytes < 4 * 1024**2
    started = time.monotonic()
    save(linked, dense, atomic=True)
    wait_heading(page, 'Dense table', 8000)
    dense_elapsed = time.monotonic() - started
    table_count = host.get_attribute('data-render-count')
    page.wait_for_timeout(2150)
    check('T22', dense_elapsed <= 3 and host.get_attribute('data-render-count') == table_count
          and page.locator('.article td').count() == columns * rows,
          bytes=large_bytes, paragraphs=3700, updateSeconds=round(elapsed, 3), unchangedRenderCount=count,
          tableBytes=dense_bytes, tableCells=columns * rows, tableUpdateSeconds=round(dense_elapsed, 3),
          tableUnchangedRenderCount=table_count)

    manager.bring_to_front()
    enable_toggle.click()
    expect(enable_toggle).to_have_js_property('checked', False, timeout=7000)
    page.bring_to_front()
    page.goto(main.as_uri())
    expect(page.locator('body > pre')).to_contain_text('# Recovered')
    check('T23', page.url == main.as_uri() and not page.locator(HOST).count())
    screenshot(page, 'native-after-disable')
    assert not results['pageErrors'], results['pageErrors']
    assert not results['remoteImageRequests'], results['remoteImageRequests']


def visibility_run(ctx, root, evidence, results):
    # This phase uses actual foreground tabs and does not use the clipboard.
    worker = worker_for(ctx)
    assert worker.url.split('/')[2] == results['extensionId']
    one, two = root / 'First.md', root / 'Second.markdown'
    save(one, '# First' + NL)
    save(two, '# Second' + NL)
    page = ctx.pages[0]
    page.goto(one.as_uri())
    wait_heading(page, 'First', 10000)
    status = page.locator('.status')
    expect(status).to_have_attribute('data-state', 'live')
    page2 = ctx.new_page()
    page2.bring_to_front()
    page2.goto(two.as_uri())
    wait_heading(page2, 'Second', 10000)
    expect(page2.locator('.status')).to_have_attribute('data-state', 'live')
    expect(status).to_have_attribute('data-state', 'hidden', timeout=5000)
    assert page.evaluate('document.visibilityState') == 'hidden'
    count = page2.locator(HOST).get_attribute('data-render-count')
    save(one, '# Background edit' + NL)
    page2.wait_for_timeout(1400)
    wait_heading(page, 'First')
    started = time.monotonic()
    page.bring_to_front()
    wait_heading(page, 'Background edit')
    elapsed = time.monotonic() - started
    assert elapsed <= 2, f'T17: foreground update took {elapsed:.3f}s'
    results['passed']['T17'] = dict(seconds=round(elapsed, 3), hiddenBeforeActivation=True)
    print('T17 PASS', results['passed']['T17'], flush=True)
    wait_heading(page2, 'Second')
    assert page2.locator(HOST).get_attribute('data-render-count') == count
    save(two, '# Second edit' + NL)
    page2.bring_to_front()
    wait_heading(page2, 'Second edit')
    wait_heading(page, 'Background edit')
    results['passed']['T21'] = dict(independentEdits=True)
    print('T21 PASS', results['passed']['T21'], flush=True)
    page2.screenshot(path=str(evidence / 'independent-tab.png'), timeout=12000)


@contextmanager
def headed_browser(pw, executable, profile, extension):
    # Playwright's launch API emulates focus in every page. Connect to a normal
    # browser with no_defaults so real tab visibility drives the reader.
    with subprocess.Popen([executable, '--user-data-dir=' + str(profile), '--no-first-run',
                           '--no-default-browser-check', '--remote-debugging-address=127.0.0.1',
                           '--remote-debugging-port=0', '--disable-extensions-except=' + str(extension),
                           '--load-extension=' + str(extension), 'about:blank'],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as process:
        browser = None
        try:
            deadline = time.monotonic() + 12
            port_file = profile / 'DevToolsActivePort'
            while time.monotonic() < deadline and process.poll() is None:
                if port_file.is_file():
                    lines = port_file.read_text().splitlines()
                    if len(lines) >= 2:
                        break
                time.sleep(0.05)
            else:
                raise RuntimeError('Headed acceptance browser did not start a local CDP session')
            browser = pw.chromium.connect_over_cdp('ws://127.0.0.1:' + lines[0] + lines[1], no_defaults=True)
            yield browser.contexts[0]
        finally:
            if browser and browser.is_connected():
                try:
                    browser.new_browser_cdp_session().send('Browser.close')
                except Error:
                    if browser.is_connected():
                        browser.close()
            try:
                process.wait(timeout=4)
            except subprocess.TimeoutExpired:
                process.terminate()
                process.wait(timeout=4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('extension', type=pathlib.Path)
    parser.add_argument('browser', nargs='?', help='full Chrome or Edge executable path')
    parser.add_argument('--edge', action='store_true', help='use Edge extension management UI')
    parser.add_argument('--evidence', type=pathlib.Path, default=pathlib.Path('browser-smoke-evidence'))
    args = parser.parse_args()
    dist = args.extension.resolve()
    manifest = dist / 'manifest.json'
    if not manifest.is_file():
        parser.error('pass an actual unpacked extension directory')
    evidence = args.evidence.resolve()
    evidence.mkdir(parents=True, exist_ok=True)
    results = dict(extension=str(dist), extensionVersion=json.loads(manifest.read_text())['version'],
                   platform=platform.platform(), executable=args.browser,
                   modes={'T17': 'headed', 'T21': 'headed', 'other': 'headless'},
                   passed={}, pageErrors=[], remoteImageRequests=[])
    started = time.monotonic()
    with tempfile.TemporaryDirectory(prefix='odmv-') as work, sync_playwright() as pw:
        root = pathlib.Path(work).resolve()
        options = {'executable_path': args.browser} if args.browser else {'channel': 'chromium'}
        def launch():
            return pw.chromium.launch_persistent_context(
                str(root / 'headless-profile'), headless=True, chromium_sandbox=True, locale='en-US',
                viewport={'width': 1280, 'height': 900},
                ignore_default_args=['--disable-background-timer-throttling', '--disable-renderer-backgrounding',
                                     '--disable-backgrounding-occluded-windows'],
                args=['--disable-extensions-except=' + str(dist), '--load-extension=' + str(dist)], **options)

        ctx = None
        try:
            ctx = launch()
            ver = ctx.new_cdp_session(ctx.pages[0]).send('Browser.getVersion')
            results.update(browser=ver['product'], userAgent=ver['userAgent'])
            run(ctx, root, evidence, results, args.edge)
            ctx.close()
            ctx = None
            with headed_browser(pw, args.browser or pw.chromium.executable_path,
                                root / 'headed-profile', dist) as headed:
                headed_ver = headed.new_cdp_session(headed.pages[0]).send('Browser.getVersion')
                assert headed_ver['product'] == results['browser']
                results['headedUserAgent'] = headed_ver['userAgent']
                visibility_run(headed, root, evidence, results)
        except Exception as error:
            results['error'] = str(error)
            raise
        finally:
            results['seconds'] = round(time.monotonic() - started, 3)
            (evidence / 'result.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + NL, encoding='utf-8')
            if ctx:
                ctx.close()


if __name__ == '__main__':
    main()
