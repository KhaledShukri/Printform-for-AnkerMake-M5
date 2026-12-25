"""Headless local QA. Synthetic meshes and intercepted helper calls only; never prints."""
import functools
import http.server
import json
import struct
import tempfile
import threading
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='printform-description-qa-'))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8771),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[];calls=[]
def check(name,value):
    assert value,name
    checks.append(name);print('PASS '+name,flush=True)
def enter(page,url):
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='networkidle');page.locator('#enter-studio').click()
    page.locator('#studio-workspace').wait_for(state='visible',timeout=45000);page.locator('#mode-detailed').click()
def generate(page,text):
    page.locator('#description-prompt').fill(text);page.locator('#description-generate').click()
def stl_size(path):
    data=path.read_bytes();count=struct.unpack_from('<I',data,80)[0]
    assert len(data)==84+50*count
    vertices=[struct.unpack_from('<3f',data,84+50*i+12+12*j) for i in range(count) for j in range(3)]
    return [round(max(v[k] for v in vertices)-min(v[k] for v in vertices),3) for k in range(3)]
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':1400,'height':1000})
    def block(route):
        calls.append(route.request.url);route.abort()
    page.route('**/api/**',block)
    enter(page,'http://localhost:8771/')
    check('Six cards ordered design, description, photo, import',page.locator('.workflow-card').evaluate_all('els=>els.map(e=>e.id)')==['workflow-design','workflow-description','workflow-sketch','workflow-ai','workflow-photo','workflow-import'])
    check('CAD remains the default',page.locator('#cad-workflow').is_visible() and not page.locator('#description-studio').is_visible())
    page.locator('#phone-brand').select_option('Apple');page.locator('#phone-family').select_option('iPad');page.locator('#phone-model').select_option(label='iPad (A16)');page.locator('#approve').click()
    page.locator('#workflow-description').click()
    check('Description is isolated and no generation on navigation',page.locator('#description-studio').is_visible() and not page.locator('#cad-workflow').is_visible() and not page.locator('#description-result').is_visible())
    page.locator('.description-supported summary').click()
    check('All 123 catalog shapes have selectable limits',page.locator('#description-limit-shape option').count()==123)
    for option in page.locator('#description-limit-shape option').evaluate_all('els=>els.map(el=>el.value)'):
        page.locator('#description-limit-shape').select_option(option)
        assert page.locator('#description-limit-values dd').count()>0,option
    page.locator('#description-limit-shape').select_option('pen')
    check('Pen holder shows both diameter and height limits',all(value in page.locator('#description-limit-values').inner_text() for value in ['32 to 140','30 to 145']))
    page.locator('#language').click()
    original='حامل اقلام 30.3 سم عرض 33.23 سم طول'
    generate(page,original)
    issue=page.locator('#description-status').inner_text()
    check('Original Arabic error names both fields and actual values',all(value in issue for value in ['العرض','القطر','الطول','الارتفاع','303','332.3']))
    generate(page,'حامل أقلام قطر 30.3 سم وارتفاع 33.23 سم')
    issue=page.locator('#description-status').inner_text()
    check('Arabic range error reports both exact allowed intervals',all(value in issue for value in ['32','140','30','145','303','332.3']))
    page.locator('#description-log-panel summary').click()
    check('Visible log shows the phase and both values',all(value in page.locator('#description-log-list li').first.inner_text() for value in ['قراءة الوصف','303','332.3']))
    saved=page.evaluate('localStorage.getItem("printform-description-errors-v1")')
    check('Persistent log stores metadata without the prompt',len(json.loads(saved))==2 and original not in saved and 'حامل اقلام' not in saved)
    page.locator('#description-log-panel summary').click()
    page.locator('.description-supported summary').click()
    page.locator('#language').click()
    generate(page,'A white ball, diameter 4 cm')
    check('Actual full sphere dimensions and white color', '40.00 × 40.00 × 40.00' in page.locator('#description-dimensions').inner_text() and page.locator('#description-color').input_value()=='#ffffff')
    check('Result has visible 3D preview',page.locator('#description-canvas canvas').is_visible())
    check('Download and print gated by approval',page.locator('#description-stl').is_disabled() and page.locator('#description-print').is_disabled())
    page.locator('#description-approve').click()
    check('Approval enables both exports and print',page.locator('#description-stl').is_enabled() and page.locator('#description-3mf').is_enabled() and page.locator('#description-print').is_enabled())
    with page.expect_download() as dl:page.locator('#description-stl').click()
    sphere=out/'sphere.stl';dl.value.save_as(sphere)
    check('Downloaded STL actually measures 40 mm on all axes',stl_size(sphere)==[40,40,40])
    with page.expect_download() as dl:page.locator('#description-3mf').click()
    color=out/'sphere.3mf';dl.value.save_as(color)
    check('Color 3MF contains pure white material','#FFFFFFFF' in zipfile.ZipFile(color).read('3D/3dmodel.model').decode())
    page.locator('#description-color').fill('#fa3812');page.locator('#description-color').dispatch_event('input')
    check('Color edit invalidates approval',page.locator('#description-stl').is_disabled())
    page.locator('#description-approve').click();page.locator('#description-print').click()
    check('Public-style URL shows shared setup dialog without API calls',page.locator('#m5-setup').is_visible() and 'Printform (local)' in page.locator('#m5-setup-status').inner_text() and not calls)
    page.locator('#m5-setup button[data-m5=close]').click()
    generate(page,'A dragon diameter 40 mm')
    check('Unsupported object hides old result and blocks stale export',not page.locator('#description-result').is_visible() and page.locator('#description-stl').is_disabled() and bool(page.locator('#description-status').inner_text()))
    generate(page,'ball diameter 40 mm with hole 5 mm')
    check('Unsupported detail explicitly rejected',not page.locator('#description-result').is_visible() and 'detail' in page.locator('#description-status').inner_text())
    generate(page,'box 100 × 70 × 30 mm with lid')
    check('Separate body/lid export offered',page.locator('#description-lid').is_visible() and page.locator('#description-lid-3mf').is_visible())
    page.locator('#description-approve').click()
    for selector in ['#description-stl','#description-lid']:
        with page.expect_download() as dl:page.locator(selector).click()
        path=out/(selector[1:]+'.stl');dl.value.save_as(path)
        check(selector+' downloads actual independent mesh',0<max(stl_size(path))<120)
    page.locator('#workflow-design').click()
    check('Original iPad model and CAD approval preserved',page.locator('#phone-model').input_value()=='iPad (A16)' and page.locator('#download').is_enabled())
    page.locator('#workflow-description').click()
    check('Description and approval preserved across navigation',page.locator('#description-prompt').input_value()=='box 100 × 70 × 30 mm with lid' and page.locator('#description-stl').is_enabled())
    page.locator('#language').click()
    check('Description controls translate without resetting result','الوصف' in page.locator('#description-studio h2').inner_text() and page.locator('#description-stl').is_enabled())
    generate(page,'كورة بيضاء قطرها ٤ سم')
    check('Arabic example generates the same exact sphere','40.00 × 40.00 × 40.00' in page.locator('#description-dimensions').inner_text())
    for width in [390,320]:
        page.set_viewport_size({'width':width,'height':950})
        check('No horizontal overflow at '+str(width),page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    page.locator('#description-studio').screenshot(path=str(out/'description-ar-mobile.png'),animations='disabled')
    page.set_viewport_size({'width':1400,'height':1000});page.locator('#language').click()
    page.locator('.workflow-cards').screenshot(path=str(out/'four-cards.png'),animations='disabled')
    page.locator('#description-studio').screenshot(path=str(out/'description-en-desktop.png'),animations='disabled')
    check('No AI/slicer/print API requests during browser generation/download',not calls)
    page.close()
    # A different isolated origin/context: all local-helper calls are intercepted in-memory.
    local=browser.new_page(viewport={'width':1250,'height':1000})
    fake=[]
    fits=True
    def helper(route):
        req=route.request;fake.append((req.method,req.url,req.post_data_buffer))
        if req.method=='GET':
            route.fulfill(json={'printers':[{'id':'fake-m5','name':'Synthetic QA M5'}]})
        elif req.url.endswith('/check-print'):
            if fits:
                route.fulfill(json={'area':{'fits':True,'width':40.6,'depth':40.6,'box':[.4,.4,.2,.2]},'token':'fake'})
            else:
                route.fulfill(status=422,json={'error':'bed','area':{'fits':False,'over':[0,3,0,0]}})
        else:
            assert req.headers['x-printform-confirmation']=='fake'
            route.fulfill(json={'accepted':True})
    local.route('**/api/**',helper)
    enter(local,'http://127.0.0.1:8771/')
    local.locator('#workflow-description').click();generate(local,'white ball diameter 40 mm');local.locator('#description-approve').click();local.locator('#description-print').click()
    local.locator('#m5-printers').wait_for(state='visible')
    check('Local setup finds only mocked printer',local.locator('#m5-printers').input_value()=='fake-m5')
    local.locator('#m5-save').click()
    local.locator('#m5-fit-summary').get_by_text('40.6 × 40.6 mm',exact=False).wait_for()
    check('Fit preview has not sent the mesh to print',not any(r[1].endswith('/api/m5/print') for r in fake))
    local.locator('#m5-confirm button[value=cancel]').click()
    local.locator('#description-print').click()
    local.locator('#m5-confirm button[value=send]').click()
    local.wait_for_function('document.querySelector("#description-print-status").textContent.includes("Job sent")')
    posts=[r for r in fake if r[1].endswith('/api/m5/print')]
    check('One explicit print sends description mesh only to intercepted fake',len(posts)==1 and posts[0][1].endswith('/api/m5/print') and posts[0][2]==sphere.read_bytes())
    local.locator('#workflow-design').click()
    check('Description print success is not attributed to manual CAD',local.locator('#m5-status').inner_text()=='')
    local.locator('#approve').click();local.locator('#m5-print').click()
    local.locator('#m5-confirm button[value=send]').click()
    local.wait_for_function('document.querySelector("#m5-status").textContent.includes("Job sent")')
    posts=[r for r in fake if r[1].endswith('/api/m5/print')]
    check('Retained manual CAD prints its own mesh to fake adapter',len(posts)==2 and posts[1][2]!=sphere.read_bytes())
    fits=False
    local.locator('#m5-print').click()
    local.get_by_text('right: 3 mm',exact=False).wait_for()
    check('Bed rejection names the exceeded side and prevents confirmation',not local.locator('#m5-confirm').is_visible() and sum(r[1].endswith('/api/m5/print') for r in fake)==2)
    local.unroute('**/api/**');local.route('**/api/**',lambda route:route.abort())
    local.locator('#m5-print').click()
    local.get_by_text('stopped answering',exact=False).wait_for()
    check('A stopped print helper is named and nothing is claimed sent',all(x in local.locator('#m5-status').inner_text() for x in ['print-local.py','Nothing was sent']))
    local.unroute('**/api/**');local.route('**/api/**',lambda route:route.fulfill(status=502,json={'error':'slice'}))
    local.locator('#m5-print').click()
    local.get_by_text('PrusaSlicer was not found',exact=False).wait_for()
    check('A slicing failure names PrusaSlicer, the profile and the fix',all(x in local.locator('#m5-status').inner_text() for x in ['PrusaSlicer','--profile','Install everything']))
    local.unroute('**/api/**');local.route('**/api/**',helper)
    local.locator('#workflow-description').click()
    check('Manual CAD success is not attributed to description',local.locator('#description-print-status').inner_text()=='')
    generate(local,'ball diameter 50 mm')
    check('New generated model has no old print-success message',local.locator('#description-print-status').inner_text()=='' and local.locator('#description-print').is_disabled())
    check('No JavaScript errors',not errors)
    browser.close()
finally:server.shutdown()
print(json.dumps({'passed':len(checks),'output':str(out)}))
