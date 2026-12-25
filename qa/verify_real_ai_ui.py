"""Explicit synthetic local inference test; no cloud, account, image or printer call."""
import functools,http.server,json,struct,tempfile,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
repo=Path(__file__).resolve().parents[1];out=Path(tempfile.mkdtemp(prefix='printform-real-ai-ui-'))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(Quiet,directory=str(repo/'dist')));threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[];jobs=[];blocked=[]
def check(name,value):
 assert value,name
 checks.append(name);print('PASS '+name,flush=True)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']);page=browser.new_page(viewport={'width':1000,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)))
  def guard(route):
   req=route.request;url=urlsplit(req.url)
   if url.hostname!='127.0.0.1' or url.port not in [8766,7862] or '/api/m5/' in url.path:
    blocked.append(req.url);route.abort();return
   if req.method=='POST':
    if url.port!=7862 or url.path!='/generate':blocked.append(req.url);route.abort();return
    jobs.append(req.post_data_json)
   route.continue_()
  page.route('**/*',guard)
  page.goto('http://127.0.0.1:8766/',wait_until='networkidle');page.locator('#enter-studio').click();page.locator('#studio-workspace').wait_for(state='visible',timeout=45000);page.locator('#mode-detailed').click();page.locator('#workflow-ai').click()
  page.locator('#ai-prompt').fill('كرة بيضاء قطرها 40 مم. جسم واحد فقط بدون أي إضافات.');page.locator('#ai-mode').select_option('artistic')
  check('Typing/navigation does not invoke local model',not jobs)
  page.locator('#ai-check').click();page.wait_for_function('document.querySelector("#ai-status").textContent.startsWith("Connected")',timeout=30000)
  check('Actual local engine/model status is ready',page.locator('#ai-generate').is_disabled())
  page.locator('#ai-consent').check()
  with page.expect_response(lambda r:r.url=='http://127.0.0.1:7862/generate',timeout=360000) as generated:page.locator('#ai-generate').click()
  response=generated.value;metadata=response.json();print('REAL_HELPER_REPLY',json.dumps({'status':response.status,'keys':list(metadata),'error':metadata.get('error'),'stage':metadata.get('stage'),'kind':metadata.get('kind'),'color':metadata.get('color')},ensure_ascii=True),flush=True)
  page.wait_for_function('document.querySelector("#ai-status").textContent.startsWith("Model received")||document.querySelector("#ai-status").textContent.startsWith("Generation or")',timeout=360000)
  print('REAL_UI_STATUS',page.locator('#ai-status').inner_text(),flush=True)
  check('Real Arabic prompt produces model in browser',page.locator('#ai-result').is_visible())
  check('Real generated sphere is exactly 40 mm per axis','40.00 × 40.00 × 40.00' in page.locator('#ai-dimensions').inner_text())
  check('Explicit Arabic white color is honored',page.locator('#ai-color-input').input_value()=='#ffffff')
  check('Real AI did not bypass user approval',page.locator('#ai-stl').is_disabled())
  page.locator('#ai-approve').click()
  with page.expect_download() as dl:page.locator('#ai-stl').click()
  path=out/'real-ai-arabic-sphere.stl';dl.value.save_as(path);data=path.read_bytes();count=struct.unpack_from('<I',data,80)[0]
  check('Real UI exports substantial binary STL',len(data)==84+50*count and count>100)
  vertices=[vertex for offset in range(84,len(data),50)
            for vertex in struct.iter_unpack('<3f',data[offset+12:offset+48])]
  center=[(min(axis)+max(axis))/2 for axis in zip(*vertices)]
  check('STL surface vertices lie on the 20 mm radius sphere',
        all(abs(sum((value-mid)**2 for value,mid in zip(vertex,center))**.5-20)<.01 for vertex in vertices))
  check('Exactly one explicit local generation',len(jobs)==1 and jobs[0]['mode']=='artistic')
  page.locator('#ai-studio').screenshot(path=str(out/'real-ai-desktop.png'),animations='disabled')
  page.locator('#language').click();page.locator('#workflow-sketch').click()
  for key,value in [('width','80.25'),('depth','50.5'),('height','5.25')]:page.locator('#sketch-'+key).fill(value)
  page.locator('#sketch-make').click();page.locator('#sketch-generate').click()
  check('Fractional engineering dimensions preserve LTR order in Arabic',page.locator('#engineering-dimensions bdi').inner_text()=='80.25 × 50.50 × 5.25 mm')
  page.set_viewport_size({'width':320,'height':950});page.locator('#sketch-studio').screenshot(path=str(out/'final-sketch-ar-mobile.png'),animations='disabled')
  check('Final Arabic sketch has no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  check('No external requests or printer calls',not blocked);check('No JavaScript errors',not errors);browser.close()
finally:server.shutdown();server.server_close()
print(json.dumps({'passed':len(checks),'output':str(out)}))
