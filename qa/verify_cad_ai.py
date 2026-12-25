"""Local headless CAD + mocked AI UI checks. All inference/helper requests intercepted."""
import functools,http.server,threading,tempfile,json,base64,struct
from pathlib import Path
from playwright.sync_api import sync_playwright
repo=Path(__file__).resolve().parents[1];out=Path(tempfile.mkdtemp(prefix='printform-cad-ai-qa-'))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(Quiet,directory=str(repo/'dist')));threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[];calls=[]
def check(name,value):
 assert value,name
 checks.append(name);print('PASS '+name,flush=True)
vertices=[[0,0,0],[40,0,0],[0,40,0],[0,0,40]];triangles=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]
mesh=b'QA synthetic tetrahedron'.ljust(80,b'\0')+struct.pack('<I',4)+b''.join(struct.pack('<12fH',0,0,0,*vertices[a],*vertices[b],*vertices[c],0) for a,b,c in triangles)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']);page=browser.new_page(viewport={'width':1400,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)))
  def helper(route):
   request=route.request
   headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}
   if request.method=='OPTIONS':route.fulfill(status=204,headers=headers);return
   calls.append({'method':request.method,'url':request.url,'body':request.post_data_json if request.method=='POST' else None})
   if request.url.endswith('/status'):data={'protocol':'printform-design-ai-v1','ready':True,'busy':False,'engine':'Blender'}
   else:data={'protocol':'printform-design-ai-v1','engine':'Blender','units':'mm','color':'#ffffff','summary':'Mock fixture only <img src=x onerror=alert(1)>','stl_base64':base64.b64encode(mesh).decode()}
   route.fulfill(status=200,headers=headers,content_type='application/json',body=json.dumps(data))
  page.route('http://127.0.0.1:7862/**',helper)
  printer=[]
  def block(route):printer.append(route.request.url);route.abort()
  page.route('**/api/m5/**',block)
  page.goto('http://localhost:8766/',wait_until='networkidle');page.locator('#enter-studio').click();page.locator('#studio-workspace').wait_for(state='visible',timeout=45000);page.locator('#mode-detailed').click()
  check('Six clearly ordered choices',page.locator('.workflow-card').evaluate_all('els=>els.map(e=>e.id)')==['workflow-design','workflow-description','workflow-sketch','workflow-ai','workflow-photo','workflow-import'])
  page.locator('#approve').click();page.locator('#workflow-sketch').click()
  check('Sketch workspace isolated',page.locator('#sketch-studio').is_visible() and not page.locator('#cad-workflow').is_visible() and not page.locator('#ai-studio').is_visible())
  for key,value in [('width','80.25'),('depth','50.5'),('height','5.25')]:page.locator('#sketch-'+key).fill(value)
  page.locator('#sketch-make').click();page.locator('#sketch-addHole').click();page.locator('#sketch-holes input').nth(2).fill('6');page.locator('#sketch-generate').click()
  check('Measured extrusion with hole creates actual model','80.25 × 50.50 × 5.25' in page.locator('#engineering-dimensions').inner_text() and page.locator('#engineering-result').is_visible())
  check('Sketch exports require approval',page.locator('#engineering-stl').is_disabled())
  page.locator('#engineering-approve').click()
  for button,ext in [('#engineering-stl','.stl'),('#engineering-color','.3mf')]:
   with page.expect_download() as dl:page.locator(button).click()
   target=out/('engineering'+ext);dl.value.save_as(target);check('Actual engineering '+ext+' download',target.stat().st_size>84)
  page.locator('#sketch-width').fill('90.75');check('Dimension edit clears prior approval/model',not page.locator('#engineering-result').is_visible())
  page.locator('#sketch-generate').click();check('Preset dimension edit really changes geometry','90.75 × 50.50 × 5.25' in page.locator('#engineering-dimensions').inner_text())
  page.locator('#sketch-height').fill('0');page.locator('#sketch-generate').click();check('Invalid height blocks export',not page.locator('#engineering-result').is_visible())
  page.locator('#sketch-height').fill('5.25');page.locator('#sketch-generate').click()
  page.locator('#sketch-holes input').nth(0).fill('0');page.locator('#sketch-generate').click();check('Hole crossing outside edge blocks geometry',not page.locator('#engineering-result').is_visible())
  page.locator('#sketch-holes input').nth(0).fill('40');page.locator('#sketch-generate').click();page.locator('#engineering-approve').click()
  with page.expect_download() as dl:page.locator('#sketch-save').click()
  saved=out/'sketch.json';dl.value.save_as(saved);value=json.loads(saved.read_text());check('Editable JSON keeps measured outline/hole',value['height']==5.25 and value['holes'][0][2]==6)
  page.locator('#sketch-file').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"python":"run"}'})
  page.wait_for_function("document.querySelector('#sketch-status').textContent.startsWith('Invalid')")
  check('Invalid sketch file is rejected without execution',page.locator('#sketch-status').inner_text().startswith('Invalid') and not page.locator('#engineering-result').is_visible())
  page.locator('#sketch-file').set_input_files(str(saved));page.locator('#sketch-generate').click();check('Saved sketch reloads to real geometry',page.locator('#engineering-result').is_visible())
  page.locator('#sketch-draw').click();grid=page.locator('#sketch-grid');grid.scroll_into_view_if_needed()
  for x,y in [(10,10),(70,10),(70,50),(10,50)]:
   screen=grid.evaluate('(el,xy)=>{const p=el.createSVGPoint();p.x=xy[0];p.y=235-xy[1];const v=p.matrixTransform(el.getScreenCTM());return {x:v.x,y:v.y}}',[x,y]);page.mouse.click(screen['x'],screen['y'])
  page.locator('#sketch-close').click();page.locator('#sketch-generate').click()
  print('DRAW_DIAGNOSTIC',json.dumps({'status':page.locator('#sketch-status').inner_text(),'dimensions':page.locator('#engineering-dimensions').inner_text(),'points':page.locator('#sketch-points input').evaluate_all('els=>els.map(e=>e.value)')},ensure_ascii=True),flush=True)
  check('Drawing actual grid points extrudes custom outline','60.00 × 40.00' in page.locator('#engineering-dimensions').inner_text())
  page.locator('#engineering-approve').click();page.locator('#workflow-ai').click()
  check('AI initially honest/setup-only without requests',not calls and page.locator('#ai-generate').is_disabled() and 'configured helper' in page.locator('#ai-status').inner_text())
  page.locator('#ai-prompt').fill('Synthetic white sphere diameter 40 mm');check('Typing sends no prompt',not calls)
  page.locator('#ai-check').click();page.wait_for_function('document.querySelector("#ai-status").textContent.startsWith("Connected")')
  check('Status check sends GET only',len(calls)==1 and calls[0]['method']=='GET')
  check('Connected local design engine shows the green badge',page.locator('#ai-badge').is_visible() and page.locator('#ai-badge').inner_text().startswith('\u2714 Connected with the local design engine: done') and page.evaluate("getComputedStyle(document.querySelector('#ai-badge')).borderTopColor")=='rgb(61, 220, 132)')
  check('Consent still required',page.locator('#ai-generate').is_disabled())
  page.locator('#ai-consent').check();page.locator('#ai-mode').select_option('artistic');page.locator('#ai-generate').click();page.locator('#ai-result').wait_for(state='visible',timeout=30000)
  check('Explicit generate sends exactly one prompt',len([c for c in calls if c['method']=='POST'])==1 and calls[-1]['body']=={'prompt':'Synthetic white sphere diameter 40 mm','mode':'artistic'})
  check('AI actual returned mesh preview and measured bounds',page.locator('#ai-canvas canvas').is_visible() and '40.00 × 40.00 × 40.00' in page.locator('#ai-dimensions').inner_text())
  check('Service summary rendered as text, not executable markup',page.locator('#ai-summary img').count()==0 and '<img' in page.locator('#ai-summary').inner_text())
  check('AI exports independently gated',page.locator('#ai-stl').is_disabled())
  page.locator('#ai-approve').click()
  with page.expect_download() as dl:page.locator('#ai-stl').click()
  target=out/'mock-ai.stl';dl.value.save_as(target);check('AI downloads actual generated mesh',target.stat().st_size==len(mesh))
  page.locator('#ai-print').click();check('AI print opens shared setup dialog',page.locator('#m5-setup').is_visible());page.locator('#m5-setup [data-m5=close]').click()
  page.locator('#workflow-sketch').click();check('Sketch model/approval retained across AI workflow',page.locator('#engineering-stl').is_enabled())
  page.locator('#workflow-design').click();check('Original CAD approval unaffected',page.locator('#download').is_enabled())
  page.locator('#workflow-ai').click();check('AI approval retained on navigation',page.locator('#ai-stl').is_enabled())
  page.locator('#ai-prompt').fill('Another model');check('AI prompt edit blocks stale result',not page.locator('#ai-result').is_visible())
  page.locator('#ai-service').select_option('cloud');check('Cloud still needs explicit setup and connection',page.locator('#ai-generate').is_disabled() and page.locator('#ai-settings').is_visible())
  cloud=[]
  def asleep(route):cloud.append(route.request.post_data or '');route.abort()
  page.route('https://*.hf.space/**',asleep)
  page.locator('#ai-check').click();page.locator('#ai-status').filter(has_text='Waking the free Cloud').wait_for(timeout=20000)
  check('A sleeping Cloud shows the waking seconds and keeps checking','s.' in page.locator('#ai-status').inner_text() and page.locator('#ai-check').is_disabled())
  check('Waking never sends the description',cloud and not any('Another model' in body for body in cloud))
  page.locator('#language').click();page.locator('#workflow-sketch').click();check('Both new routes translate to Arabic','رسم هندسي' in page.locator('#sketch-studio h2').inner_text() and 'بالـAI' in page.locator('#workflow-ai strong').inner_text())
  for width in [390,320]:
   page.set_viewport_size({'width':width,'height':950});check('New editor has no overflow at '+str(width),page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  page.locator('#sketch-studio').screenshot(path=str(out/'sketch-ar-mobile.png'),animations='disabled')
  page.set_viewport_size({'width':1400,'height':1000});page.locator('.workflow-cards').screenshot(path=str(out/'six-cards.png'),animations='disabled')
  check('No printer requests',not printer);check('No JavaScript errors',not errors);browser.close()
finally:server.shutdown();server.server_close()
print(json.dumps({'passed':len(checks),'output':str(out)}))
