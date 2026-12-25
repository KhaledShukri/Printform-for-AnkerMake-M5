"""Headless local QA for the realistic shape library: the Description card loads dist/library/<kind>.bin only when
that shape is asked for, builds the detailed model at the written size, and keeps code shapes for the others."""
import functools
import http.server
import struct
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
out = Path(tempfile.mkdtemp(prefix='printform-library-qa-'))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
http.server.ThreadingHTTPServer.request_queue_size = 128
server = http.server.ThreadingHTTPServer(('127.0.0.1', 8772), functools.partial(Quiet, directory=str(repo / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
errors, fetched = [], []
def check(name, value):
    assert value, name
    print('PASS ' + name, flush=True)
def triangles(path):
    data = path.read_bytes(); count = struct.unpack_from('<I', data, 80)[0]
    assert len(data) == 84 + 50 * count
    return count
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 1400, 'height': 1000})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: fetched.append(r.url) if '/library/' in r.url else None)
        page.route('**/api/**', lambda route: route.abort())
        page.goto('http://127.0.0.1:8772/', wait_until='networkidle'); page.locator('#enter-studio').click()
        page.locator('#studio-workspace').wait_for(state='visible', timeout=45000); page.locator('#mode-detailed').click()
        page.locator('#workflow-description').click()
        check('No library file is loaded before a shape is asked for', not fetched)
        page.locator('#description-prompt').fill('apple diameter 6 cm'); page.locator('#description-generate').click()
        page.locator('#description-result').wait_for(state='visible', timeout=60000)
        check('The apple file was loaded once', [u for u in fetched if u.endswith('/library/apple.bin')] and len(fetched) == 1)
        check('Realistic apple is 60 mm across (its widest side)', page.locator('#description-dimensions').inner_text().count('60.00') == 1)
        check('The preview shows the 1 cm grid note with the model', page.locator('#description-studio .preview-scale').first.is_visible())
        check('The realistic apple shows no thin-part warning', 'Thin parts' not in page.locator('#description-status').inner_text())
        page.locator('#description-approve').click()
        with page.expect_download() as dl: page.locator('#description-stl').click()
        path = out / 'apple.stl'; dl.value.save_as(path)
        check('Downloaded apple STL is the detailed model (over 30,000 triangles)', triangles(path) > 30000)
        page.locator('#description-prompt').fill('rocket height 40 mm'); page.locator('#description-generate').click()
        page.locator('#description-status').filter(has_text='Thin parts').wait_for(timeout=60000)
        warning = page.locator('#description-status').inner_text()
        check('A 40 mm realistic rocket warns about thin parts and suggests a bigger size', 'under 0.8 mm' in warning and 'longest side about' in warning)
        page.locator('#description-prompt').fill('cube 30 mm'); page.locator('#description-generate').click()
        page.wait_for_timeout(1500)
        check('A shape outside the library loads no file and keeps its code shape', len(fetched) == 2 and page.locator('#description-dimensions').inner_text().count('30.00') == 3)
        check('No JavaScript errors', not errors)
        browser.close()
finally:
    server.shutdown()
