"""Capture the real local English studio; no printer or external writes."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
out = repo / 'dist' / 'guide-images'
out.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), functools.partial(Quiet, directory=str(repo / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 600, 'height': 1000}, device_scale_factor=1.5)
        page.goto('http://127.0.0.1:8767/', wait_until='networkidle')
        page.locator('#enter-studio').click()
        page.locator('#studio-workspace').wait_for(state='visible', timeout=18000);page.locator('#mode-detailed').click()
        page.add_style_tag(content='html{scroll-behavior:auto!important}*[data-guide-highlight]{outline:4px solid #ffcf58!important;outline-offset:4px!important;box-shadow:0 0 0 8px #ffcf5825!important}')
        def shot(name, target, region):
            page.locator('[data-guide-highlight]').evaluate_all('els=>els.forEach(el=>el.removeAttribute("data-guide-highlight"))')
            target.evaluate('el=>el.setAttribute("data-guide-highlight", "")')
            region.scroll_into_view_if_needed()
            region.screenshot(path=str(out / name), animations='disabled')
        page.locator('#phone-brand').select_option(label='Apple')
        shot('ipad-03-edit.png', page.locator('#phone-brand'), page.locator('#phone-options'))
        page.locator('#phone-family').select_option(label='iPad')
        shot('ipad-04-family.png', page.locator('#phone-family'), page.locator('#phone-options'))
        page.locator('#phone-model').select_option(label='iPad (A16)')
        shot('ipad-05-model.png', page.locator('#phone-model'), page.locator('#phone-options'))
        assert page.locator('#request').input_value() == ''
        assert page.locator('#preview-phone-width').inner_text() == '179.5'
        assert page.locator('#preview-phone-height').inner_text() == '248.6'
        assert page.locator('#preview-phone-thickness').inner_text() == '7'
        shot('ipad-06-fit.png', page.locator('#preview-device-name'), page.locator('#preview-device'))
        print(json.dumps({'screenshots': 4, 'directory': str(out), 'dimensions': [179.5, 248.6, 7], 'description': 'empty', 'examples_used': False}))
        browser.close()
finally:
    server.shutdown()
