"""Local model import + fake slicer transport. No external upload/printer jobs."""
import functools
import http.server
import json
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='printform-import-qa-'))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8768),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
passed=[];requests=[];errors=[]
def check(name,value):
    assert value,name
    passed.append(name);print('PASS '+name,flush=True)
obj=b'v 0 0 0\nv 1 0 0\nv 0 2 0\nv 0 0 3\nf 1 3 2\nf 1 2 4\nf 1 4 3\nf 2 3 4\n'
gcode='; estimated printing time (normal mode) = 2m 10s\n; filament used [g] = 1.5\nG90\nM82\nG1 X10 Y10 Z0.2\nG1 X20 E1\nG1 Y20 E2\nG1 Z0.4\nG1 X10 E3\n'
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':1100,'height':1000})
    page.on('pageerror',lambda e:errors.append(str(e)))
    def api(route):
        request=route.request;requests.append((request.method,request.url))
        if request.url.endswith('/prepare'):route.fulfill(json={'ready':True,'model':'M5','material':'PLA','nozzle':.4})
        elif request.url.endswith('/slice'):
            check('Slice sends binary STL only to fake local route',request.post_data_buffer[80:84]==bytes([4,0,0,0]) and request.headers['x-printform-support']=='auto')
            route.fulfill(json={'gcode':gcode,'sent':False})
        elif request.url.endswith('/printers'):route.fulfill(json={'printers':[{'id':'qa','name':'Fake M5'}]})
        elif request.url.endswith('/check-print'):
            check('Print from the preview sends the reviewed settings',request.headers['x-printform-support']=='auto' and request.headers['x-printform-layer']=='0.2' and request.headers['x-printform-infill']=='15')
            route.fulfill(json={'token':'qa','area':{'fits':True,'width':50,'depth':50,'box':[.2,.2,.4,.4],'over':[0,0,0,0]}})
        elif request.url.endswith('/api/m5/print'):
            check('The confirmed job carries the check token',request.headers['x-printform-confirmation']=='qa')
            route.fulfill(json={'accepted':True})
        else:raise AssertionError('Unexpected printer API: '+request.url)
    page.route('**/api/m5/**',api)
    page.goto('http://127.0.0.1:8768/',wait_until='networkidle')
    page.locator('#enter-studio').click();page.locator('#studio-workspace').wait_for(state='visible',timeout=45000);page.locator('#mode-detailed').click()
    page.locator('#workflow-import').click()
    page.locator('#import-file').set_input_files({'name':'synthetic.obj','mimeType':'text/plain','buffer':obj})
    page.locator('#import-result').wait_for(state='visible')
    check('OBJ import is browser-local and needs approval',not requests and page.locator('#import-stl').is_disabled())
    page.locator('#import-size').fill('179.5')
    check('Fractional scaling preserved','179.50' in page.locator('#import-dimensions').inner_text())
    page.locator('#import-size').fill('249')
    page.locator('#import-rotate-X').click()
    check('Rotation outside 235 mm bed blocks approval',page.locator('#import-approve').is_disabled() and 'M5' in page.locator('#import-validation').inner_text())
    for _ in range(3):page.locator('#import-rotate-X').click()
    check('Returning tall model to Z fits M5',page.locator('#import-approve').is_enabled())
    page.locator('#import-size').fill('100');page.locator('#import-approve').click()
    with page.expect_download() as result:page.locator('#import-stl').click()
    check('Prepared STL downloads after approval',result.value.suggested_filename.endswith('.stl'))
    page.locator('#import-check').click()
    page.wait_for_function('document.querySelector("#import-profile").textContent.includes("PLA")')
    check('Profile check does not slice/print',len(requests)==1 and page.locator('#import-slice').is_disabled())
    page.locator('#import-material').check();page.locator('#import-support').select_option('auto')
    page.locator('#import-slice').click();page.locator('#import-layers').wait_for(state='visible')
    check('Actual returned G-code gives two preview layers',page.locator('#import-layer').get_attribute('max')=='1')
    check('Time/material displayed from slicer metadata','2m 10s' in page.locator('#import-estimates').inner_text() and '1.5' in page.locator('#import-estimates').inner_text())
    check('G-code needs layer-review confirmation',page.locator('#import-gcode').is_disabled())
    page.locator('#import-layer').evaluate('el=>{el.value="1";el.dispatchEvent(new Event("input"))}')
    check('Layer slider selects real Z','0.40' in page.locator('#import-layer-label').inner_text())
    page.locator('#import-reviewed').check()
    with page.expect_download() as result:page.locator('#import-gcode').click()
    check('Reviewed G-code downloads without printing',Path(result.value.path()).read_text()==gcode and not any(url.endswith('/print') for _,url in requests))
    check('Download and direct print are both offered',page.locator('#import-stl').is_enabled() and page.locator('#import-print').is_enabled())
    page.locator('#import-print-preview').click();page.locator('#preview-page').wait_for(state='visible')
    check('Preview shows the model size with print and download',page.locator('#preview-page canvas').count()==1 and '100.00' in page.locator('#preview-page-size').inner_text() and page.locator('#preview-page-download').is_visible())
    page.wait_for_timeout(800);page.screenshot(path=str(out/'preview.png'))
    with page.expect_download() as result:page.locator('#preview-page-download').click()
    check('Download from the preview',result.value.suggested_filename=='printform-import-m5.stl')
    page.locator('#preview-page-print').click();page.locator('#m5-save').click();page.locator('#m5-confirm').wait_for(state='visible')
    check('Printing from the preview closes it',not page.locator('#preview-page').is_visible())
    check('Print asks for a confirmation first',not any(url.endswith('/api/m5/print') for _,url in requests))
    page.locator('#m5-confirm button[value=send]').click()
    page.wait_for_function('document.querySelector("#import-print-status").textContent.includes("Job sent")')
    check('Preview prints with no file download (fake printer)',sum(url.endswith('/api/m5/print') for _,url in requests)==1)
    page.locator('#import-infill').fill('20')
    check('Settings invalidate prior toolpaths/review',not page.locator('#import-layers').is_visible() and page.locator('#import-gcode').is_disabled())
    page.locator('#import-rotate-Y').click()
    check('Geometry changes invalidate approval',page.locator('#import-stl').is_disabled() and page.locator('#import-slice').is_disabled())
    check('A rough grams and time estimate is shown','Rough estimate' in page.locator('#import-estimate').inner_text())
    page.locator('#import-size-axis').select_option('2');page.locator('#import-size').fill('50')
    check('The typed size can be the height',page.locator('#import-dimensions').inner_text().rstrip().endswith('50.00'))
    page.locator('#import-size-axis').select_option('longest')
    page.locator('#import-flat').click()
    check('Lay flat turns the model onto its largest flat face and needs a new approval','largest flat face' in page.locator('#import-status').inner_text() and page.locator('#import-stl').is_disabled())
    page.locator('#import-file').set_input_files({'name':'bad.obj','mimeType':'text/plain','buffer':b'not a model'})
    check('Malformed import clears prior model',not page.locator('#import-result').is_visible())
    page.locator('#import-file').set_input_files({'name':'synthetic.obj','mimeType':'text/plain','buffer':obj})
    page.locator('#import-result').wait_for(state='visible')
    page.locator('#import-studio').screenshot(path=str(repo/'dist/guide-images/import-en.png'),timeout=60000)
    page.set_viewport_size({'width':390,'height':950})
    check('Mobile import panel fits',page.locator('#import-studio').evaluate('el=>el.getBoundingClientRect().right<=innerWidth') and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    page.locator('#language').click()
    check('Arabic importer translated','استيراد' in page.locator('#import-heading').inner_text())
    page.set_viewport_size({'width':1100,'height':1000})
    page.locator('#import-studio').screenshot(path=str(repo/'dist/guide-images/import-ar.png'),timeout=60000)
    page.locator('#language').click();page.locator('#studio-help-menu summary').click();page.locator('#return-to-guide').click()
    page.locator('#import-guide-steps li').first.wait_for()
    check('Guide covers five import/preparation steps',page.locator('#import-guide-steps li').count()==5)
    page.wait_for_function('document.querySelector("#import-guide-steps img").complete&&document.querySelector("#import-guide-steps img").naturalWidth>0')
    check('New guide image loads',True)
    check('No JS errors',not errors)
    browser.close()
finally:server.shutdown()
print(json.dumps({'passed':len(passed),'output':str(out),'printer_jobs':0}))
