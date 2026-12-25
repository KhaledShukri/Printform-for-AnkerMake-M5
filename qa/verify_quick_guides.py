"""Validate two PDF downloads locally; no uploads, conversion or printing."""
import functools
import http.server
import tempfile
import threading
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='printform-quick-guide-check-'))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8771),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[]
def check(name,value):
    assert value,name
    checks.append(name);print('PASS '+name,flush=True)
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':950})
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto('http://127.0.0.1:8771/',wait_until='networkidle')
    page.locator('#enter-studio').click();page.locator('#studio-workspace').wait_for(state='visible',timeout=45000);page.locator('#mode-detailed').click()
    for width,height in [(390,950),(320,568),(844,390)]:
        page.set_viewport_size({'width':width,'height':height})
        page.locator('#studio-help-menu summary').click()
        check(f'{width}px separate PDF labels visible',page.locator('#download-user-guide').is_visible() and page.locator('#download-user-guide-ar').is_visible())
        page.wait_for_function('document.querySelector(".help-menu-options").getBoundingClientRect().right<=innerWidth')
        check(f'{width}px menu fits',page.locator('.help-menu-options').evaluate('el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.bottom<=innerHeight}'))
        page.keyboard.press('Escape')
    page.set_viewport_size({'width':390,'height':950})
    for selector,lang in [('#download-user-guide','en'),('#download-user-guide-ar','ar')]:
        page.locator('#studio-help-menu summary').click()
        check(f'{lang} link points to separate PDF',page.locator(selector).get_attribute('href')==f'user-guide-{lang}.pdf')
        href=page.locator(selector).get_attribute('href')
        # Suppress the new tab only inside this headless test, preserving the real click handler.
        page.locator(selector).evaluate('el=>el.addEventListener("click",event=>event.preventDefault(),{once:true})')
        page.locator(selector).click()
        check(f'{lang} selection closes the menu',not page.locator('#studio-help-menu').evaluate('el=>el.open'))
        response=page.request.get('http://127.0.0.1:8771/'+href)
        check(f'{lang} link serves actual PDF',response.ok and response.body().startswith(b'%PDF'))
        doc=fitz.open(stream=response.body(),filetype='pdf')
        check(f'{lang} guide has eleven pictured pages',len(doc)==11 and all(len(sheet.get_images())>0 or len(sheet.get_drawings())>=10 for sheet in doc))
        check(f'{lang} three new chapters include pictures and sample dimensions',
              all(doc[i].get_images() and all(word in doc[i].get_text() for word in words)
                  for i,words in [(3,['140','85','18']),(4,['80','50','5']),(5,['Hugging Face','40'])]))
        text='\n'.join(sheet.get_text() for sheet in doc)
        check(f'{lang} example dimensions retained',all(word in text for word in ['179.5','248.6','100']))
        direct=' '.join(doc[2].get_text().split())
        check(f'{lang} direct Print illustrated separately',len(doc[2].get_images())==4 and all(word in direct for word in ['Print','STL','M5']))
        if lang=='en':
            check('Bed fit and confirmation are explained', all(
                part in direct for part in ('supports and brim', 'Confirm print', 'out-of-bounds job is blocked')))
            check('Direct route limits are explicit','does not print directly' in direct and 'does not provide a layer-review' in direct)
    page.locator('#studio-help-menu summary').click()
    page.locator('#return-to-guide').click()
    for lang in ['en','ar']:
        if lang=='ar':page.locator('#guide-language').click()
        page.locator('#workflow-guide-steps > section').last.wait_for()
        check(f'{lang} online guide explains six choices and three new workflows',
              page.locator('#user-guide').get_attribute('lang')==lang
              and page.locator('#workflow-guide-steps > ol > li').count()==6
              and page.locator('#workflow-guide-steps > section').count()==3)
        page.wait_for_function('''[...document.querySelectorAll('#workflow-guide-steps img')].every(img=>img.complete&&img.naturalWidth>0)''')
        check(f'{lang} online illustrations fit a 390px viewport',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('No JavaScript errors',not errors)
    browser.close()
finally:server.shutdown()
print({'passed':len(checks),'output':str(out)})
