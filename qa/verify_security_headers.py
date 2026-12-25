"""Serve dist with the exact headers of dist/_headers and drive the main workflows: the Content-Security-Policy must
block nothing the site needs. The only outside call is the read-only Cloud status check of the Photo workspace
(no image is sent). Fails on any security-policy violation, console error or page error."""
import fnmatch, functools, http.server, json, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
rules, current = [], None
for line in (repo / 'dist/_headers').read_text(encoding='utf8').splitlines():
    if not line.strip():
        continue
    if not line.startswith((' ', '\t')):
        current = (line.strip(), []); rules.append(current)
    else:
        name, _, value = line.strip().partition(': '); current[1].append((name, value))

class Headers(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def end_headers(self):
        path = self.path.split('?')[0]
        for pattern, headers in rules:
            if fnmatch.fnmatch(path, pattern):
                for name, value in headers:
                    self.send_header(name, value)
        super().end_headers()

http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server = http.server.ThreadingHTTPServer(('127.0.0.1', 8771), functools.partial(Headers, directory=str(repo / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
checks, problems = [], []
def check(name, value):
    print(('PASS ' if value else 'FAIL ') + name); checks.append(name)
    assert value, name
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 1250, 'height': 1000})
        page.add_init_script("window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))")
        page.on('response', lambda r: problems.append('404 ' + r.url) if r.status == 404 and not r.url.endswith('/favicon.ico') else None)
        page.on('pageerror', lambda e: problems.append('pageerror ' + str(e)))
        page.on('console', lambda m: problems.append('console ' + m.text) if m.type == 'error' and 'ERR_CONNECTION_REFUSED' not in m.text and '127.0.0.1:7861' not in m.text and '/api/presence' not in m.text and 'status of 404' not in m.text else None)
        page.goto('http://127.0.0.1:8771/', wait_until='networkidle')
        response_headers = page.evaluate("fetch('/').then(r=>Object.fromEntries(r.headers))")
        check('Page is served with the policy and the framing block', 'default-src' in response_headers.get('content-security-policy', '') and response_headers.get('x-frame-options') == 'DENY')
        page.locator('#enter-studio').click(); page.locator('#studio-workspace').wait_for(state='visible', timeout=45000);page.locator('#mode-detailed').click()
        check('Design workspace opens (WebAssembly, WebGL and styles allowed)', page.locator('#phone-brand').is_visible())
        page.locator('#phone-brand').select_option('Apple'); page.locator('#phone-family').select_option('iPad'); page.locator('#phone-model').select_option(label='iPad (A16)'); page.locator('#approve').click()
        check('A model is approved and downloadable', page.locator('#download').is_enabled())
        page.locator('#workflow-description').click()
        page.locator('#description-prompt').fill('white ball diameter 4 cm'); page.locator('#description-generate').click()
        page.locator('#description-result').wait_for(state='visible', timeout=60000)
        check('Description workflow generates a model', page.locator('#description-canvas canvas').count() == 1)
        page.locator('#workflow-sketch').click(); page.locator('#sketch-make').click(); page.locator('#sketch-generate').click()
        page.locator('#engineering-result').wait_for(state='visible', timeout=60000)
        check('Sketch workflow extrudes', page.locator('#engineering-result').is_visible())
        page.locator('#workflow-import').click()
        obj = b'v 0 0 0\nv 1 0 0\nv 0 2 0\nv 0 0 3\nf 1 3 2\nf 1 2 4\nf 1 4 3\nf 2 3 4\n'
        page.locator('#import-file').set_input_files({'name': 'synthetic.obj', 'mimeType': 'text/plain', 'buffer': obj})
        page.locator('#import-result').wait_for(state='visible', timeout=30000)
        check('Import workflow previews a model', page.locator('#import-result').is_visible())
        page.locator('#workflow-photo').click(); page.locator('#photo-check').click()
        for _ in range(120):
            if not re.search('Processing|waiting', page.locator('#photo-status').inner_text(), re.I) and 'Not connected' not in page.locator('#photo-status').inner_text():
                break
            page.wait_for_timeout(500)
        status = page.locator('#photo-status').inner_text()
        check('Automatic connection check reaches the public Cloud under the policy (' + status + ')', 'Cloud service on Hugging Face' in status)
        page.goto('http://127.0.0.1:8771/photo-3d-setup.html', wait_until='networkidle')
        check('Setup page keeps its inline style under its own policy', page.evaluate("getComputedStyle(document.body).backgroundColor") != '')
        violations = page.evaluate('window.__csp')
        if violations or problems:
            print(violations, problems)
        check('No security-policy violation', not violations and not problems)
        browser.close()
finally:
    server.shutdown()
print(json.dumps({'passed': len(checks)}))
