"""The public website printing through the helper on this computer. The page is served under the real site address
from dist/ and the real print-local.py server runs on 127.0.0.1:8765 with a FAKE slicer and a FAKE ankerctl."""
import functools
import importlib.util
import json
import mimetypes
import sys
import tempfile
import threading
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(repo))
spec = importlib.util.spec_from_file_location('print_local_site', repo / 'print-local.py')
print_local = importlib.util.module_from_spec(spec)
spec.loader.exec_module(print_local)
SITE = print_local.SITE
CSP = next(line.split(':', 1)[1].strip() for line in (repo / 'dist/_headers').read_text().splitlines() if 'Content-Security-Policy:' in line)
GCODE = ('G90\nM82\nG1 X10 Y10 Z0.2\nG1 X50 Y50 E1\n'
         '; filament used [g] = 12.34\n; estimated printing time (normal mode) = 1h 2m 3s\n')
OBJ = b'v 0 0 0\nv 1 0 0\nv 0 2 0\nv 0 0 3\nf 1 3 2\nf 1 2 4\nf 1 4 3\nf 2 3 4\n'
passed, jobs, errors, slices = [], [], [], []


def check(name, value):
    assert value, name
    passed.append(name)
    print('PASS ' + name, flush=True)


def fake_run(args, **kwargs):
    if '--export-gcode' in args:
        loads = [args[i + 1] for i, a in enumerate(args) if a == '--load']
        slices.append(Path(loads[-1]).read_text(encoding='ascii'))   # the settings the page asked for
        Path(args[args.index('--output') + 1]).write_text(GCODE)
        return SimpleNamespace(returncode=0, stdout='', stderr='')
    if 'print-file' in args:
        jobs.append(args)
        return SimpleNamespace(returncode=0, stdout='Successfully sent print job', stderr='')
    return SimpleNamespace(returncode=0, stdout='printer: 0\n  id: qa\n  name: Fake M5\n  model: V8111\n', stderr='')


class Quiet(print_local.PrintHandler):
    def log_message(self, *args):
        pass


def resliced(page, count):
    # A new quality closes the confirmation and slices again; wait for that slice and the reopened confirmation.
    for _ in range(300):
        if len(slices) >= count:
            break
        page.wait_for_timeout(100)
    page.locator('#m5-confirm').wait_for(state='visible', timeout=30000)


def site_files(route):
    name = route.request.url[len(SITE):].split('?')[0].lstrip('/') or 'index.html'
    path = repo / 'dist' / name
    if not path.is_file():
        return route.fulfill(status=404, body='')
    headers = {'Content-Security-Policy': CSP}
    route.fulfill(status=200, body=path.read_bytes(), headers=headers,
                  content_type=mimetypes.guess_type(path.name)[0] or 'application/octet-stream')


def open_import(browser):
    context = browser.new_context(viewport={'width': 1100, 'height': 1000})
    try:
        context.grant_permissions(['local-network-access'], origin=SITE)
    except Exception as error:
        print('note: permission not granted:', str(error).splitlines()[0])
    context.route(SITE + '/**', site_files)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(SITE + '/', wait_until='networkidle')
    page.locator('#enter-studio').click()
    page.locator('#studio-workspace').wait_for(state='visible', timeout=45000)
    page.locator('#mode-detailed').click()
    page.locator('#workflow-import').click()
    page.locator('#import-file').set_input_files({'name': 'synthetic.obj', 'mimeType': 'text/plain', 'buffer': OBJ})
    page.locator('#import-result').wait_for(state='visible')
    page.locator('#import-size').fill('40')
    page.locator('#import-approve').click()
    return context, page


import socket
with socket.socket() as probe:
    if probe.connect_ex(('127.0.0.1', 8765)) == 0:
        sys.exit('Port 8765 is in use (an installed Printform helper?). Stop it for this check, then start it again.')

with tempfile.TemporaryDirectory() as directory, sync_playwright() as p, patch.object(print_local.subprocess, 'run', fake_run):
    profile = Path(directory) / 'm5.ini'
    profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n')
    browser = p.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])

    context, page = open_import(browser)
    page.locator('#import-print').click()
    page.locator('#m5-setup-status').filter(has_text='No print helper').wait_for(timeout=30000)
    check('Without a helper the site says what to install and sends nothing', not jobs)
    context.close()

    server = print_local.ExclusiveServer(('127.0.0.1', 8765), functools.partial(Quiet, directory=str(repo / 'dist')))
    server.options = SimpleNamespace(slicer='fake', profile=profile, ankerctl=Path('fake'), ankerctl_home=None,
                                     prepare_only=False, site=SITE)
    server.job = threading.Lock()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        context, page = open_import(browser)
        page.locator('#import-check').click()
        page.locator('#import-profile').filter(has_text='PLA').wait_for(timeout=30000)
        check('The website reads the M5 profile from the helper', True)
        page.locator('#import-print').click()
        page.locator('#m5-printers').wait_for(state='visible', timeout=30000)
        check('The website recognises the registered M5', 'Fake M5' in page.locator('#m5-printers').inner_text())
        page.locator('#m5-save').click()
        page.locator('#m5-confirm').wait_for(state='visible', timeout=30000)
        check('Nothing is sent before Confirm', not jobs)
        check('Import uses its own panel settings with Arachne walls',
              len(slices) == 1 and 'perimeter_generator = arachne' in slices[0] and 'fill_density' in slices[0])
        check('Import does not show the quality choice', page.locator('#m5-quality').is_hidden())
        estimate = page.locator('#m5-estimate').inner_text()
        check('The confirmation shows the slicer time and grams', '1h 2m 3s' in estimate and '12.3 g' in estimate)
        page.locator('#m5-confirm button[value=send]').click()
        page.locator('#import-print-status').filter(has_text='Job sent').wait_for(timeout=30000)
        check('Confirm sends exactly one job through the helper', len(jobs) == 1)
        check('After a sent job a card asks how it printed', page.locator('#print-feedback').is_visible())
        page.locator('#print-feedback [data-result=tight]').click()
        saved = page.evaluate("JSON.parse(localStorage.getItem('printform.print.feedback')||'[]')")
        check('The answer is saved in this browser with a fit tip', len(saved) == 1 and saved[0]['result'] == 'tight' and 'clearance' in page.locator('#print-feedback').inner_text())
        page.locator('#print-feedback .print-feedback-later').click()

        # Quality choice on a described shape (owner request 10 Dec 2026).
        page.locator('#workflow-description').click()
        base = len(slices)
        page.locator('#description-prompt').fill('white ball diameter 40 mm'); page.locator('#description-generate').click()
        page.locator('#description-dimensions').filter(has_text='40.00').wait_for(timeout=60000)
        page.locator('#description-approve').click(); page.locator('#description-print').click()
        page.locator('#m5-confirm').wait_for(state='visible', timeout=30000)
        check('A code shape on Automatic uses the profile layer with Arachne walls',
              len(slices) == base + 1 and 'layer_height' not in slices[-1] and 'perimeter_generator = arachne' in slices[-1])
        check('The quality choice is shown for a described shape', page.locator('#m5-quality').is_visible())
        page.locator('#m5-quality').select_option('fine')
        resliced(page, base + 2)
        check('Choosing Fine slices again with 0.12 mm layers, organic supports and sends nothing',
              len(slices) == base + 2 and 'layer_height = 0.12' in slices[-1] and 'support_material_style = organic' in slices[-1] and len(jobs) == 1)
        page.locator('#m5-quality').select_option('auto')
        resliced(page, base + 3)
        page.locator('#m5-confirm button[value=cancel]').click()
        page.locator('#description-prompt').fill('apple diameter 6 cm'); page.locator('#description-generate').click()
        page.locator('#description-dimensions').filter(has_text='60.00').wait_for(timeout=60000)
        page.locator('#description-approve').click(); page.locator('#description-print').click()
        page.locator('#m5-confirm').wait_for(state='visible', timeout=30000)
        check('A realistic library shape on Automatic is sliced Fine',
              'layer_height = 0.12' in slices[-1] and 'Fine' in page.locator('#m5-quality option[value=auto]').inner_text())
        page.locator('#m5-confirm button[value=cancel]').click()
        check('Cancel sends nothing more', len(jobs) == 1)
        context.close()

        other = browser.new_context()
        other.route('https://other.example/**', lambda route: route.fulfill(body='<p>x</p>', content_type='text/html'))
        page = other.new_page()
        page.goto('https://other.example/')
        answer = page.evaluate('fetch("http://127.0.0.1:8765/api/m5/printers").then(r=>r.status).catch(()=>"blocked")')
        check('Another website cannot read the helper', answer == 'blocked')
        check('No JS errors', not errors)
    finally:
        server.shutdown()
        server.server_close()
    browser.close()
print(json.dumps({'passed': len(passed), 'real_printer_jobs': 0}))
