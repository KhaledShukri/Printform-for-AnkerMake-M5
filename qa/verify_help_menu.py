import functools
import http.server
import json
import threading
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='printform-menu-check-'))
out.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
http.server.ThreadingHTTPServer.request_queue_size=128  # Windows default backlog (5) refuses parallel page requests
server=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
passed=[]; errors=[]
def check(name,condition):
    assert condition,name
    passed.append(name)
    print('PASS: '+name,flush=True)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        page=browser.new_page(viewport={'width':1440,'height':1000})
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto('http://127.0.0.1:8766/',wait_until='domcontentloaded')
        started=page.evaluate('performance.now()')
        page.locator('#enter-studio').click()
        check('Original Welcome remains visible',page.locator('#login-transition').is_visible())
        brand=page.locator('.login-brand')
        check('Printform wordmark is in the animated badge',
              brand.inner_text()=='Printform')
        for width,height in [(1440,1000),(320,568),(844,390)]:
            page.set_viewport_size({'width':width,'height':height})
            page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
            check(f'Welcome badge sweeps, steps down and parks to the right at {width}px',brand.evaluate('''el=>{
                const animation=el.getAnimations().find(a=>a.animationName==='login-brand-glide');
                const initial=animation.currentTime;
                const frames=[0,2200,4300,5300,6100,7000,7800,8600,9400,9800].map(time=>{
                    animation.currentTime=time;
                    return el.getBoundingClientRect();
                });
                animation.currentTime=initial;
                const [start,right,left,step1,drop1,step2,drop2,step3,park,hold]=frames;
                const word=document.querySelector('.welcome-word').getBoundingClientRect();
                const near=(a,b)=>Math.abs(a-b)<2;
                const fits=frames.every(b=>b.left>=0 && b.right<=innerWidth+.5 && b.top>=0 && b.bottom<=innerHeight);
                if (!fits) throw Error(JSON.stringify(frames));
                return fits
                    && right.left>start.left+25 && near(start.left,left.left) && near(start.top,right.top)
                    && step1.left>left.left && near(step1.top,left.top)
                    && near(drop1.left,step1.left) && drop1.top>step1.top
                    && step2.left>drop1.left && near(step2.top,drop1.top)
                    && near(drop2.left,step2.left) && drop2.top>step2.top
                    && step3.left>drop2.left && near(step3.top,drop2.top)
                    && park.left>word.right && park.left-word.right<24 && park.top<word.bottom
                    && park.bottom>word.top && near(park.left,hold.left) && near(park.top,hold.top);
            }'''))
        check('Both travel directions have a blue light trail',brand.evaluate('''el=>
            ['::before','::after'].every(p=>getComputedStyle(el,p).backgroundImage.includes('linear-gradient')
                && getComputedStyle(el,p).animationName.startsWith('login-trail-'))'''))
        page.emulate_media(reduced_motion='reduce')
        check('Reduced motion keeps badge visible and stops the trail',brand.is_visible() and brand.evaluate('''el=>
            getComputedStyle(el).animationName==='none' && getComputedStyle(el,'::after').display==='none'
        '''))
        page.emulate_media(reduced_motion='no-preference')
        check('Welcome credit is a colorful rectangular animated badge',page.locator('.login-credit').evaluate('el=>{const s=getComputedStyle(el);return s.borderTopWidth==="2px"&&s.borderRadius==="12px"&&s.animationName.includes("login-credit-glow")&&s.animationName.includes("login-credit-turn")}') and page.locator('.login-credit-text').evaluate('el=>getComputedStyle(el).backgroundImage.includes("linear-gradient")'))
        page.set_viewport_size({'width':390,'height':844})
        check('Welcome credit fits mobile viewport',page.locator('.login-credit').evaluate('el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth}'))
        page.screenshot(path=str(out/'Welcome-Colorful-Credit-Mobile.png'),animations='disabled')
        page.set_viewport_size({'width':1440,'height':1000})
        page.locator('#studio-workspace').wait_for(state='visible',timeout=17000);page.locator('#mode-detailed').click()
        check('The Welcome screen still lasts ten seconds',page.evaluate('performance.now()')-started>=9900)
        check('Welcome goes directly to Design; guide stays hidden',not page.locator('#user-guide').is_visible())
        check('How to use menu initially closed',not page.locator('#studio-help-menu').evaluate('el=>el.open'))
        page.locator('#studio-help-menu summary').click()
        check('Colorful menu opens with guide and PDF',page.locator('#return-to-guide').is_visible() and page.locator('#download-user-guide').is_visible())
        page.screenshot(path=str(out/'Design-Return-to-User-Guide.png'),animations='disabled')
        page.keyboard.press('Escape')
        check('Escape closes menu and restores keyboard focus',not page.locator('#studio-help-menu').evaluate('el=>el.open') and page.locator('#studio-help-menu summary').evaluate('el=>el===document.activeElement'))
        page.locator('#studio-help-menu summary').click()
        page.locator('#studio-welcome').click()
        check('Outside click closes menu',not page.locator('#studio-help-menu').evaluate('el=>el.open'))
        check('Ready-to-edit examples and Use example are removed from the DOM',page.locator('#design-examples,.catalog-examples,.design-example,#example').count()==0)
        check('Phone category does not insert a redundant stand card before model choice',not page.locator('#catalog-options').is_visible())
        check('Model controls come after Categories and before optional description/preview',page.evaluate('(()=>{const b=id=>document.getElementById(id).getBoundingClientRect();return b("design-settings").top>=document.querySelector(".studio-catalog").getBoundingClientRect().bottom&&b("request-form").top>=b("phone-options").bottom&&document.querySelector(".preview-card").getBoundingClientRect().top>=b("request-form").bottom})()'))
        page.locator('a[href="#design-settings"]').click()
        page.locator('#phone-brand').select_option('Apple')
        check('Apple brand filters out Samsung families',page.locator('#phone-family option').filter(has_text='Galaxy').count()==0 and page.locator('#phone-family option[value="iPad"]').count()==1)
        page.locator('#phone-family').select_option(label='iPad')
        page.locator('#phone-model').select_option(label='iPad (A16)')
        check('Direct dropdown model choice works with no description or example',page.locator('#request').input_value()=='' and page.locator('#preview-device-name').inner_text()=='iPad (A16)' and page.locator('#preview-phone-width').inner_text()=='179.5')
        page.locator('#approve').click()
        check('Direct iPad selection can be approved without typing a description',page.locator('#download').is_enabled() and page.locator('#request').input_value()=='')
        page.locator('#phone-brand').select_option('Samsung')
        check('Changing brand clears the old model and invalidates approval',page.locator('#phone-model').input_value()=='' and not page.locator('#download').is_enabled())
        check('Samsung families exclude Apple devices',page.locator('#phone-family option').filter(has_text='iPad').count()==0 and page.locator('#phone-family option[value="Galaxy S"]').count()==1)
        page.locator('#phone-family').select_option('Galaxy S')
        page.locator('#phone-model').select_option(label='Galaxy S25 Ultra')
        check('Samsung exact model applies',page.locator('#preview-device-name').inner_text()=='Galaxy S25 Ultra')
        page.locator('#request').fill('iPad A16 stand')
        page.locator('#request-form button[type=submit]').click()
        check('Optional description updates brand and model consistently',page.locator('#phone-brand').input_value()=='Apple' and page.locator('#phone-family').input_value()=='iPad' and page.locator('#phone-model').input_value()=='iPad (A16)')
        page.locator('#phone-brand').select_option('other')
        page.locator('#phone-model').select_option('custom')
        for field,value in [('width','80'),('height','160'),('thickness','10')]:
            page.locator('#phone-'+field).fill(value)
            page.locator('#phone-'+field).dispatch_event('change')
        page.locator('#approve').click()
        check('Other brands still support measured custom devices',page.locator('#download').is_enabled() and page.locator('#phone-brand').input_value()=='other')
        page.locator('#design-categories button').filter(has_text='Boxes & storage').click()
        page.locator('#phone-options').wait_for(state='hidden',timeout=15000)
        page.locator('#design-choices button:visible').first.wait_for(state='visible',timeout=15000)
        check('Other categories keep design choices and optional description',not page.locator('#phone-options').is_visible() and page.locator('#request-form').is_visible() and page.locator('#design-choices button:visible').count()>0)
        page.locator('#design-categories button').filter(has_text='Phones & tablets').click()
        page.locator('#phone-options').wait_for(state='visible',timeout=15000)
        check('Phones category shows brand and model controls immediately',page.locator('#phone-options').is_visible())
        page.locator('#phone-brand').select_option('all')
        page.locator('#phone-family').select_option('all')
        page.locator('#phone-model').select_option('')
        page.locator('#request').fill('Phone stand width 95 mm, height 90 mm')
        page.locator('#request-form button[type=submit]').click()
        page.wait_for_function('document.getElementById("model-size").textContent.includes("95")')
        page.locator('#approve').click()
        dimensions=page.locator('#model-size').inner_text()
        page.locator('#studio-help-menu summary').click()
        page.locator('#return-to-guide').click()
        check('Menu opens English guide with five illustrations',page.locator('#user-guide').get_attribute('lang')=='en' and page.locator('.guide-drawing').count()==5)
        check('Guide explains family, brand and iPad A16 selection',all(x in page.locator('#user-guide').inner_text() for x in ['iPad (A16)','Device family','Device model']))
        check('Step one uses four direct dropdown screenshot actions',page.locator('.ipad-picture-steps>li').count()==4 and page.locator('.ipad-picture-steps a[target="_blank"]').count()==4)
        check('No visible new-tab caption and description is optional',page.locator('.ipad-zoom').count()==0 and 'optional' in page.locator('#user-guide').inner_text() and 'Ready-to-edit examples' not in page.locator('.ipad-picture-steps').inner_text())
        page.locator('a[href="#after-stl"]').click()
        check('After-STL jump opens five illustrated printing actions',page.locator('#after-stl .stl-picture-steps>li').count()==5 and 'After Download STL' in page.locator('#after-stl-title').inner_text())
        for img in page.locator('.stl-picture-steps img').all():
            img.evaluate('el=>el.loading="eager"')
            page.wait_for_function('(el)=>el.complete&&el.naturalWidth>0',arg=img.element_handle(),timeout=15000)
        check('All five STL workflow illustrations load',page.locator('.stl-picture-steps img').evaluate_all('els=>els.every(el=>el.complete&&el.naturalWidth===760)'))
        check('Illustrations and printing limits are stated honestly',all(x in page.locator('#after-stl').inner_text() for x in ['not screenshots','does not start printing','has not been physically tested']))
        page.locator('#after-stl-title').scroll_into_view_if_needed()
        page.screenshot(path=str(out/'After-STL-English-Desktop.png'),animations='disabled',timeout=60000)
        for img in page.locator('.ipad-picture-steps img').all():
            img.evaluate('el=>el.loading="eager"')
            page.wait_for_function('(el)=>el.complete&&el.naturalWidth>0',arg=img.element_handle(),timeout=15000)
        check('All four tutorial screenshots load',page.locator('.ipad-picture-steps img').evaluate_all('els=>els.every(el=>el.complete&&el.naturalWidth>0)'))
        check('Guide no longer shows a third-step flow',page.locator('.guide-flow').count()==0 and '٣ من ٤' not in page.locator('#user-guide').inner_text())
        page.locator('.ipad-walkthrough').scroll_into_view_if_needed()
        page.screenshot(path=str(out/'User-Guide-English-Desktop.png'),animations='disabled',timeout=60000)
        page.locator('#guide-language').click()
        check('Arabic guide switch works',page.locator('#user-guide').get_attribute('lang')=='ar')
        check('Arabic tutorial explains direct choice and case dimensions',page.locator('.ipad-picture-steps>li').count()==4 and 'قيسه بالكفر' in page.locator('.ipad-case-note').inner_text() and 'اختياري' in page.locator('#user-guide').inner_text())
        check('Arabic after-STL has five steps and the no-auto-print explanation',page.locator('.stl-picture-steps>li').count()==5 and 'مش بيبدأ الطباعة' in page.locator('.stl-important').inner_text() and 'رسومات توضيحية' in page.locator('.stl-art-note').inner_text())
        page.locator('.ipad-walkthrough').scroll_into_view_if_needed()
        page.screenshot(path=str(out/'User-Guide-Arabic-Desktop.png'),animations='disabled',timeout=60000)
        page.locator('#guide-start').click()
        check('Return preserves design, dimensions, approval and workspace language',page.locator('#request').input_value()=='Phone stand width 95 mm, height 90 mm' and page.locator('#model-size').inner_text()==dimensions and page.locator('#download').is_enabled() and page.locator('html').get_attribute('lang')=='en')
        for selector,suffix in [('#download','.stl'),('#download-color','.3mf')]:
            with page.expect_download() as dl: page.locator(selector).click()
            check('Export '+suffix+' still works',dl.value.suggested_filename.endswith(suffix))
        page.set_viewport_size({'width':390,'height':844})
        page.evaluate('window.scrollTo(0,0)')
        check('Mobile design has no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        check('Mobile model fields are before description and preview',page.evaluate('(()=>{const b=id=>document.getElementById(id).getBoundingClientRect();return b("phone-brand").top<b("phone-family").top&&b("phone-family").top<b("phone-model").top&&b("request-form").top>=b("phone-options").bottom&&document.querySelector(".preview-card").getBoundingClientRect().top>=b("request-form").bottom})()'))
        page.locator('#design-settings').scroll_into_view_if_needed()
        page.screenshot(path=str(out/'Model-First-Mobile.png'),animations='disabled',timeout=60000)
        page.locator('#studio-help-menu summary').click()
        page.wait_for_function('(()=>{const b=document.querySelector(".help-menu-options").getBoundingClientRect();return b.x>=0&&b.right<=innerWidth})()')
        box=page.locator('.help-menu-options').bounding_box()
        check('Mobile dropdown fits viewport',box['x']>=0 and box['x']+box['width']<=390)
        page.screenshot(path=str(out/'How-To-Use-Menu-Mobile.png'),animations='disabled')
        page.locator('#return-to-guide').click()
        check('Mobile Arabic guide has no overflow',page.locator('#user-guide').get_attribute('lang')=='ar' and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        page.locator('#after-stl-title').scroll_into_view_if_needed()
        check('Mobile after-STL has no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        page.screenshot(path=str(out/'After-STL-Arabic-Mobile.png'),animations='disabled',timeout=60000)
        page.locator('.ipad-walkthrough').scroll_into_view_if_needed()
        page.screenshot(path=str(out/'User-Guide-Arabic-Mobile.png'),animations='disabled',timeout=60000)
        page.emulate_media(reduced_motion='reduce')
        check('Reduced motion honored',page.locator('.guide-intro').evaluate('el=>getComputedStyle(el).animationName')=='none')
        check('Welcome credit also honors reduced motion',page.locator('.login-credit').evaluate('el=>getComputedStyle(el).animationName==="none"&&getComputedStyle(el,"::after").animationName==="none"') and page.locator('.login-credit-text').evaluate('el=>getComputedStyle(el).animationName==="none"'))
        response=page.request.get('http://127.0.0.1:8766/user-guide.pdf')
        check('PDF link serves an actual PDF',response.ok and response.body().startswith(b'%PDF'))
        page.locator('#guide-start').click()
        page.set_viewport_size({'width':1440,'height':1000})
        page.locator('#phone-family').select_option(label='iPad')
        page.locator('#phone-model').select_option(label='iPad (A16)')
        page.wait_for_function('document.getElementById("preview-device-name").textContent.includes("A16")')
        check('iPad A16 exact model and body dimensions apply',page.locator('#phone-width').input_value()=='179.5' and page.locator('#phone-height').input_value()=='248.6' and page.locator('#phone-thickness').input_value()=='7')
        page.locator('#phone-options').screenshot(path=str(out/'iPad-A16-Model-Selection.png'),animations='disabled')
        page.locator('#language').click()
        check('Arabic brand label and field ordering work',page.locator('[data-t="phoneBrand"]').inner_text()=='البراند' and page.evaluate('document.getElementById("request-form").getBoundingClientRect().top>=document.getElementById("phone-options").getBoundingClientRect().bottom'))
        page.locator('#studio-help-menu summary').click()
        page.wait_for_function('(()=>{const b=document.querySelector(".help-menu-options").getBoundingClientRect();return b.x>=0&&b.right<=innerWidth})()')
        check('Arabic workspace dropdown fits viewport',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        check('No JavaScript errors',not errors)
        browser.close()
    print(json.dumps({'passed':len(passed),'checks':passed,'output':str(out)}))
finally:
    server.shutdown()
