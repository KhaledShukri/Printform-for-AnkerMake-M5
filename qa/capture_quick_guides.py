"""Capture local beginner examples. No AI/slicer/printer calls or external uploads."""
import functools
import http.server
import json
import os
import subprocess
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parents[1]
out=repo/'dist/guide-images'
scratch=Path(tempfile.mkdtemp(prefix='printform-quick-guide-'))
source="import fs from 'node:fs';import {createDesign} from './src/shapes.js';import {normalizeDesign} from './src/catalog.js';import {toSTL} from './src/design.js';const d=normalizeDesign('tray',{width:100,depth:70,height:20,wall:2,compartments:3});fs.writeFileSync(process.argv[1],new Uint8Array(toSTL(createDesign('tray',d).faces)));"
sample=scratch/'example-tray.stl'
subprocess.run(['node','--input-type=module','-e',source,str(sample)],cwd=repo,check=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8770),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
operations=[];errors=[]
print_only=os.environ.get('PRINTFORM_GUIDE_CAPTURE_ONLY')=='print'
capture_mode=os.environ.get('PRINTFORM_GUIDE_CAPTURE_ONLY')
new_only=capture_mode in ('new','description','photo','photo-print','printer-tools')
captured=[]
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':1200,'height':1000},device_scale_factor=1.5)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda request:operations.append(request.url) if request.method=='POST' or '/api/' in request.url or '.hf.space' in request.url else None)
    page.goto('http://127.0.0.1:8770/',wait_until='networkidle')
    if not print_only and not new_only:
        page.locator('.entry-content').screenshot(path=str(out/'quick-sign-in.png'),animations='disabled');captured.append('quick-sign-in.png')
    page.locator('#enter-studio').click();page.locator('#studio-workspace').wait_for(state='visible',timeout=45000);page.locator('#mode-detailed').click()
    page.add_style_tag(content='[data-quick-highlight]{outline:3px solid #ffd264!important;outline-offset:3px!important}')
    def shot(name,region,highlight=None):
        if print_only and not name.startswith('quick-print-'):return
        page.locator('[data-quick-highlight]').evaluate_all('els=>els.forEach(el=>el.removeAttribute("data-quick-highlight"))')
        if highlight:page.locator(highlight).evaluate('el=>el.setAttribute("data-quick-highlight","")')
        page.locator(region).screenshot(path=str(out/name),animations='disabled',timeout=60000)
        captured.append(name)
    def capture_description():
        page.locator('#workflow-description').click()
        page.locator('.description-supported summary').click()
        page.locator('#description-log-panel summary').click()
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            page.locator('#description-prompt').fill('Pen holder, diameter 303 mm, height 332.3 mm' if lang=='en' else 'حامل أقلام قطر 303 مم وارتفاع 332.3 مم')
            page.locator('#description-generate').click()
            assert all(v in page.locator('#description-status').inner_text() for v in ('303','332.3','140','145'))
            shot(f'quick-description-{lang}.png','#description-studio')
        page.locator('#language').click()
    def capture_new_examples():
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'workflows-{lang}.png','.workflow-options')
        page.locator('#language').click()
        capture_description()
        page.locator('#workflow-sketch').click()
        for key,value in [('width','80'),('depth','50'),('height','5')]:
            page.locator('#sketch-'+key).fill(value)
        page.locator('#sketch-make').click()
        page.locator('#sketch-addHole').click()
        for index,value in enumerate(['40','25','6']):
            page.locator('#sketch-holes input').nth(index).fill(value)
        page.locator('#sketch-generate').click()
        assert '80.00 × 50.00 × 5.00' in page.locator('#engineering-dimensions').inner_text()
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'quick-sketch-{lang}.png','#engineering-result')
        page.locator('#language').click()
        page.locator('#workflow-ai').click()
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            page.locator('#ai-prompt').fill('White sphere diameter 40 mm' if lang=='en' else 'كرة بيضاء قطرها 40 مم')
            assert page.locator('#ai-generate').is_disabled()
            shot(f'quick-ai-{lang}.png','#ai-studio')
        page.locator('#language').click()
    if capture_mode=='printer-tools':
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'workflows-{lang}.png','.workflow-options')
    elif capture_mode=='photo-print':
        page.locator('#workflow-photo').click()
        page.locator('#photo-import').set_input_files(str(sample))
        page.locator('#photo-result').wait_for(state='visible')
        page.locator('#photo-approve').click()
        assert page.locator('#photo-print').is_enabled()
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'photo-3d-{lang}.png','#photo-result','#photo-print')
    elif capture_mode=='photo':
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'workflows-{lang}.png','.workflow-options')
        page.locator('#language').click()
        page.locator('#workflow-photo').click()
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'photo-3d-{lang}.png','#photo-studio')
    elif capture_mode=='description':
        capture_description()
    elif new_only:
        capture_new_examples()
    else:
        if not print_only:capture_new_examples()
        page.locator('#workflow-design').click()
    if not new_only:
        page.locator('#phone-brand').select_option('Apple');page.locator('#phone-family').select_option('iPad');page.locator('#phone-model').select_option(label='iPad (A16)')
        assert [page.locator('#phone-'+key).input_value() for key in ['width','height','thickness']]==['179.5','248.6','7']
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'quick-brand-{lang}.png','#phone-options label:has(#phone-brand)','#phone-brand')
            shot(f'quick-family-{lang}.png','#phone-options label:has(#phone-family)','#phone-family')
            shot(f'quick-model-{lang}.png','#phone-options label:has(#phone-model)','#phone-model')
            shot(f'quick-fit-{lang}.png','#preview-device')
            shot(f'quick-preview-{lang}.png','#viewport')
            shot(f'quick-approve-{lang}.png','#approve >> xpath=..','#approve')
        page.locator('#language').click();page.locator('#approve').click()
        shot('quick-download-en.png','#download >> xpath=..','#download')
        shot('quick-print-en.png','#m5-print >> xpath=..','#m5-print')
        page.locator('#language').click();shot('quick-download-ar.png','#download >> xpath=..','#download');shot('quick-print-ar.png','#m5-print >> xpath=..','#m5-print');page.locator('#language').click()
        page.locator('#workflow-import').click();page.locator('#import-file').set_input_files(str(sample));page.locator('#import-result').wait_for(state='visible')
        page.locator('#import-size').fill('100')
        assert '100.00' in page.locator('#import-dimensions').inner_text()
        for lang in ['en','ar']:
            if lang=='ar':page.locator('#language').click()
            shot(f'quick-import-{lang}.png','#import-canvas')
            shot(f'quick-import-file-{lang}.png','#import-file >> xpath=..','#import-file')
    assert not operations,operations
    assert not errors,errors
    browser.close()
finally:server.shutdown()
print(json.dumps({'screenshots':len(captured),'model':'local synthetic 100 x 70 x 20 mm organizer tray','AI_slicer_printer_requests':0,'directory':str(out)}))
