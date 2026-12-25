"""Two independent beginner PDFs, English and Arabic, from real local examples.

Run capture_quick_guides.py first. Outputs stay in Temp until every page is reviewed.
"""
import base64
import html
import json
import re
import subprocess
import tempfile
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='printform-quick-pdfs-'))
esc=html.escape
def image(name,caption='',height=165):
    path=repo/'dist/guide-images'/name
    mime='image/svg+xml' if path.suffix=='.svg' else 'image/png'
    return f'<figure><img style="max-height:{height}px" src="data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"><figcaption>{esc(caption)}</figcaption></figure>'
def diagram(lang):
    a,b,c=('Clear object','Plain background','Example subject only') if lang=='en' else ('قطعة واحدة واضحة','خلفية بسيطة','رسم توضيحي لاختيار الصورة')
    return f'<svg viewBox="0 0 700 210" role="img" aria-label="{a}"><rect x="3" y="3" width="694" height="204" rx="20" fill="#eef8fc" stroke="#bed5e2"/><ellipse cx="170" cy="176" rx="75" ry="10" fill="#c5dbe8"/><path d="M115 67h110l-12 95c-3 21-82 21-85 0z" fill="#55bfd2" stroke="#205a70" stroke-width="3"/><ellipse cx="170" cy="67" rx="55" ry="14" fill="#f5fbfc" stroke="#205a70" stroke-width="3"/><path d="M224 90c58-20 61 71-7 58" fill="none" stroke="#205a70" stroke-width="12"/><text x="470" y="77" text-anchor="middle" font-size="24" font-family="Arial">{a}</text><text x="470" y="116" text-anchor="middle" font-size="21" font-family="Arial">{b}</text><text x="470" y="158" text-anchor="middle" font-size="17" fill="#436276" font-family="Arial">{c}</text></svg>'

copy={
 'en':{
  'title':'Printform · Easy illustrated guide','subtitle':'Six workspaces with illustrated examples','link':'Open Printform','footer':'Printform M5 Studio · Beginner guide · 3 December 2026',
  'pages':[
   ('1. Open the program and choose a path','Start here — on your phone or computer.',
    [('quick-sign-in.png','Press Sign In',105),('workflows-en.png','Choose one of the six colored cards',195)],
    [],
    'Design and model import are available in the browser. You do not need to share the owner’s ChatGPT account. Choose another option lets you switch without losing your work. At the top, three setup cards help you prepare the computer: Install eufyMake Studio (needed for printing), Install helper programs (Python, Ollama and Blender, needed only for AI design) and Connect Photo to 3D (an automatic installer to run Photo to 3D on your own NVIDIA computer; Cloud needs nothing).'),
   ('2. Example: an iPad A16 stand','Choose Design from scratch, then Phones & tablets.',
    [('quick-brand-en.png','1 · Brand = Apple',85),('quick-family-en.png','2 · Device family = iPad',85),('quick-model-en.png','3 · Device = iPad (A16)',85),('quick-fit-en.png','Check the selected device and its measurements',130)],
    ['Choose Apple in Brand. Choose iPad in Device family. Choose iPad (A16) in Device.','The program applies the device body size: width 179.5 mm, height 248.6 mm and thickness 7 mm.','Using a case? Measure the device with its case and correct the fields; the automatic case allowance is only an estimate.','Description is optional. Do not type the model name again. Use it only for supported changes, then review the result.'],
    'The device measurements are not the outer stand measurements. Pick the exact model, including Pro / Pro Max / Ultra where applicable.'),
   ('3. Review, approve, then choose how to print','Inside Design from scratch — example: iPad A16 stand.',
    [('quick-preview-en.png','Review the real local 3D model',150),('quick-approve-en.png','First: Approve design',55),('quick-print-en.png','Option A · Print directly — requires the local setup',55),('quick-download-en.png','Option B · Download STL and prepare it in Studio',55)],
    ['Review the shape, actual size and clearances. Then press Approve design.','Option A: In local Printform with the M5 helper configured, press Print. For first-time setup, select the printer and choose Save and check fit.','The helper slices and checks the footprint, including supports and brim. Review the size shown, then press Confirm print. An out-of-bounds job is blocked.','Option B: Download STL and follow pages 9–11 in eufyMake Studio. The public/mobile website does not print directly.'],
    'Direct Print does not provide a layer-review step before sending; use Download STL + Studio if you want to inspect layers first. Real M5 direct printing has not been tested here. Download alone never prints; STL contains shape, not color.'),
   ('4. Example: a photo of a cup','Choose Convert a photo to 3D.',
    [('photo-3d-en.png','Approved sample STL imported locally to show the print controls',230)],
    ['Use a clear photo of one object. Leave the method on Automatic (it uses an NVIDIA computer if available, otherwise the Cloud) and press Check connection.','Select the photo, consent and press Generate 3D model. Hidden surfaces are an AI estimate.','Review the shape and size in millimeters, then press Approve shape and size.','On the printer computer, open the configured local Printform and press Print on M5. Select the registered online M5 if prompted.','To review layers first, use Download photo STL and open the file in eufyMake Studio (pages 9–11).'],
    'Cloud quotas apply. Direct Print needs the local helper; no physical print is demonstrated.'),
   ('5. Example: import an organizer tray','Choose Import a ready-made model.',
    [('quick-import-file-en.png','Choose an STL, OBJ or embedded GLB',75),('quick-import-en.png','Local demonstration tray: 100 × 70 × 20 mm',200)],
    ['Choose a design file you downloaded. The file is read locally in the browser.','Set the real longest dimension. For this demonstration tray, enter 100 mm; its other dimensions remain 70 × 20 mm.','Rotate X / Y / Z in 90° steps if needed. The program centers the model and puts its lowest point on the bed.','Review and approve the geometry, then download the prepared STL. Resizing a fitted device holder changes its fit: measure and review again.'],
    'This tray is a locally generated teaching example, not an AI result or a physical print test. Actual Slice inside Printform needs the configured helper, PrusaSlicer and a reviewed M5 profile on the same computer.'),
   ('6. Open the STL in eufyMake Studio','Continue on the computer connected to your printer.',
    [('stl-01-import.svg','1 · Open Studio and import your STL',175),('stl-02-settings.svg','2 · Choose M5 and the loaded filament',175)],
    ['Open eufyMake Studio. Import the STL from Downloads, or drag it onto the build plate.','Choose the AnkerMake M5 printer profile.','Select the actual filament material and nozzle on the printer. Use a reviewed profile suited to your M5.'],
    'These are explanatory drawings, not proof of operating Studio on your computer. Labels may differ by installed Studio version.'),
   ('7. Check orientation, supports and Slice','Turn the shape into printer instructions.',
    [('stl-03-orientation.svg','3 · Check size, orientation and supports',175),('stl-04-slice.svg','4 · Press Slice',175)],
    ['Check that the intended base rests on the bed, the real dimensions are correct and the part fits. M5 model volume: 235 × 235 × 250 mm.','Inspect overhangs and add supports when needed. Brim, skirt and supports also need bed space.','Choose suitable layer height and infill for your reviewed material/profile.','Press Slice. The slicer produces layers and printer instructions; this step alone is not a confirmed print job.'],
    'A closed-mesh check does not certify thin walls, support quality, collisions or strength. Use the full slicer preview and try a small sample before relying on fit.'),
   ('8. Review the layers, then print','Final checks and useful buttons.',
    [('stl-05-preview-print.svg','5 · Review layers and choose the correct online printer',205)],
    ['This Studio route follows Download STL; it is an alternative to the configured direct Print button on page 3.','Move the layer slider. Check supports, first layers and the slicer’s time/material estimates.','Choose the correct online M5 and confirm Print in Studio only after your review.','Administrator note: direct Print setup uses PrusaSlicer, a reviewed M5/loaded-filament profile and a registered printer in ankerctl.','Color 3MF is optional for color assignments; M5 filament changes still need the appropriate manual setup.','Choose another option returns to the six cards. How to use offers English PDF and PDF بالعربي.'],
    'Downloading STL never starts printing. Actual local slicing, direct M5 printing and physical fit have not been validated on this development computer.')
  ]},
 'ar':{
  'title':'Printform · دليل مصوّر بسيط','subtitle':'٦ اختيارات بأمثلة مصوّرة','link':'افتح Printform','footer':'Printform M5 Studio · دليل مبسّط · 3 ديسمبر 2026',
  'pages':[
   ('١. افتح البرنامج واختار الطريقة','ابدأ من هنا على الموبايل أو الكمبيوتر.',
    [('quick-sign-in.png','اضغط Sign In للدخول',105),('workflows-ar.png','اختار كارت واحد من الستة',195)],
    [],
    'التصميم والاستيراد جاهزين في المتصفح، ومش محتاجين مشاركة حساب ChatGPT بتاع صاحب البرنامج. زر اختار طريقة تانية بيبدّل المسار ويحفظ شغلك. فوق في تلات كروت لتجهيز الكمبيوتر: ثبّت eufyMake Studio (لازم للطباعة) وثبّت البرامج المساعدة (بايثون وOllama وBlender، للتصميم بالـAI بس) ووصّل صورة إلى 3D (مثبّت أوتوماتيك عشان تشغّل صورة إلى 3D على كمبيوترك اللي فيه NVIDIA؛ والسحابة مش محتاجة حاجة).'),
   ('٢. مثال: ستاند لآيباد A16','اختار صمّم من البداية، ثم فئة الموبايلات والتابلت.',
    [('quick-brand-ar.png','١ · البراند Apple',85),('quick-family-ar.png','٢ · عائلة الجهاز iPad',85),('quick-model-ar.png','٣ · الموديل iPad (A16)',85),('quick-fit-ar.png','راجع اسم الجهاز ومقاساته',130)],
    ['من Brand اختار Apple، ومن Device family اختار iPad، ومن Device اختار iPad (A16).','البرنامج يطبق مقاسات جسم الجهاز: عرض 179.5 مم، وارتفاع 248.6 مم، وسُمك 7 مم.','لو الجهاز عليه كفر، قيسه بالكفر وعدّل الأرقام؛ إضافة مقاس الكفر التلقائية مجرد تقدير.','خانة Description اختيارية. مش لازم تكتب اسم الموديل مرة تانية. استخدمها للتعديلات المدعومة فقط، وبعدها راجع النتيجة.'],
    'مقاس الجهاز غير المقاس الخارجي للستاند. اختار الموديل بالضبط، بما فيه Pro أو Pro Max أو Ultra لو موجود.'),
   ('٣. راجع واعتمد واختار طريقة الطباعة','داخل صمّم من البداية — مثال ستاند iPad A16.',
    [('quick-preview-ar.png','راجع المجسّم الحقيقي في المعاينة المحلية',150),('quick-approve-ar.png','أولًا: اعتماد التصميم / Approve design',55),('quick-print-ar.png','الاختيار أ · Print مباشر بعد تجهيز المساعد المحلي',55),('quick-download-ar.png','الاختيار ب · تنزيل STL وتجهيزه في Studio',55)],
    ['راجع الشكل والمقاس والفتحات، وبعدها اضغط اعتماد التصميم.','الاختيار أ: افتح Printform من مساعد M5 المحلي واضغط اطبع. أول مرة اختار الطابعة واضغط احفظ وافحص المساحة.','المساعد بيقطّع ويحسب مساحة القطعة والدعامات وحافة التثبيت. راجع المساحة واضغط أكد الطباعة. لو المسارات خارج السطح، المهمة بتتوقف.','الاختيار ب: نزّل STL وكمّل صفحات ٩ إلى ١١ في Studio. الموقع العام والموبايل لا يطبعان مباشرة.'],
    'Print المباشر لا يعرض مراجعة طبقات قبل الإرسال. لو عايز تراجع الطبقات أولًا استخدم STL مع Studio. الطباعة المباشرة على M5 لم تُجرّب فعليًا هنا. التنزيل وحده لا يطبع، وSTL لا يحتفظ بالألوان.'),
   ('٤. مثال: صورة كوب','اختار حوّل صورة إلى 3D.',
    [('photo-3d-ar.png','مثال STL مستورد ومعتمد لعرض أزرار الطباعة',230)],
    ['اختار صورة واضحة لقطعة واحدة. سيب الطريقة تلقائي (بتستخدم كارت NVIDIA لو موجود، وإلا Cloud) وافحص الاتصال.','اختار الصورة ووافق على إرسالها واضغط تحويل الصورة لمجسّم. الأجزاء المخفية تقديرية.','راجع الشكل والمقاس بالملليمتر، وبعدها اضغط اعتماد الشكل والمقاس.','افتح Printform من المساعد المحلي المجهّز على كمبيوتر الطابعة، واضغط اطبع على M5. اختار طابعة M5 المتصلة لو ظهرت القائمة.','لو هتراجع الطبقات أولًا، نزّل STL وافتحه في eufyMake Studio (صفحات ٩–١١).'],
    'السحابي المجاني له حد استخدام. الطباعة المباشرة تحتاج مساعد الطباعة المحلي. المثال ما اتطبعش فعليًا.'),
   ('٥. مثال: استيراد صينية تنظيم','اختار استورد تصميم جاهز.',
    [('quick-import-file-ar.png','اختار ملف STL أو OBJ أو GLB مدمج',75),('quick-import-ar.png','مثال محلي: عرض الصينية 100 مم، وعمقها 70 مم، وارتفاعها 20 مم',200)],
    ['اختار ملف تصميم نزلته. البرنامج يقرأه محليًا داخل المتصفح.','حدد أطول بُعد الحقيقي. في مثال الصينية هنا اكتب 100 مم؛ عمقها 70 مم وارتفاعها 20 مم.','لو محتاج، لف حول X أو Y أو Z بخطوات ٩٠ درجة. البرنامج يوسّط القطعة ويحط أقل نقطة فيها على السطح.','راجع واعتمد الشكل، وبعدها نزّل STL المجهّز. تصغير حامل جهاز جاهز يغيّر ملاءمته؛ لازم تقيس وتراجع من جديد.'],
    'الصينية مثال تعليمي متولد محليًا، مش نتيجة ذكاء اصطناعي ولا تجربة طباعة فعلية. السلايس داخل Printform يحتاج المساعد المجهّز وPrusaSlicer وملف M5 مراجع على نفس الكمبيوتر.'),
   ('٦. افتح STL في eufyMake Studio','كمّل على الكمبيوتر المتصل بالطابعة.',
    [('stl-01-import.svg','١ · افتح Studio واستورد ملف STL',175),('stl-02-settings.svg','٢ · اختار M5 والخيط الموجود فعليًا',175)],
    ['افتح eufyMake Studio، واستورد STL من Downloads أو اسحب الملف على سطح الطباعة.','اختار ملف إعداد طابعة AnkerMake M5.','اختار خامة الخيط والبوز الموجودين فعلًا، واستخدم إعدادات مراجَعة ومناسبة للطابعة.'],
    'الصور دي رسوم توضيحية، وليست إثباتًا لتشغيل Studio على جهازك. أسماء الأزرار قد تختلف حسب إصدار البرنامج.'),
   ('٧. راجع الاتجاه والدعامات واضغط Slice','حوّل المجسّم لطبقات وتعليمات للطابعة.',
    [('stl-03-orientation.svg','٣ · راجع المقاس والاتجاه والدعامات',175),('stl-04-slice.svg','٤ · اضغط Slice لتجهيز الطبقات',175)],
    ['اتأكد إن القاعدة المقصودة على السطح، والمقاس الحقيقي صح، والقطعة داخلة في حدود M5: عرض 235 مم، وعمق 235 مم، وارتفاع 250 مم.','راجع الأجزاء المعلقة وضيف دعامات لو محتاجة. الدعامات وحواف التثبيت كمان بتاخد مساحة على السطح.','اختار سُمك طبقة وحشو مناسبين للخامة وملف الإعداد المراجع.','اضغط Slice. السلايسر يجهّز الطبقات وتعليمات الطابعة؛ الخطوة دي وحدها ليست تأكيدًا لبدء الطباعة.'],
    'فحص المجسّم المغلق لا يضمن سُمك الجدران أو سلامة الدعامات أو قوة القطعة. راجع بسلايسر كامل وجرّب عينة صغيرة قبل الاعتماد على الملاءمة.'),
   ('٨. راجع الطبقات وبعدها اطبع','آخر مراجعة، وأزرار تساعدك ترجع لأي خطوة.',
    [('stl-05-preview-print.svg','٥ · راجع الطبقات واختار طابعة M5 الصحيحة والمتصلة',205)],
    ['مسار Studio هنا بعد تنزيل STL، وهو بديل زر Print المباشر المجهّز في صفحة ٣.','حرّك شريط الطبقات وراجع أول طبقات والدعامات وتقديرات الوقت والخامة من السلايسر.','اختار طابعة M5 الصحيحة والمتصلة، وبعد المراجعة أكد Print داخل Studio.','للمسؤول: تجهيز Print المباشر يستخدم PrusaSlicer وملف M5 مناسب للخيط المحمل وطابعة مسجّلة في ankerctl.','Color 3MF اختيار للألوان؛ تبديل خيط M5 ما زال يحتاج التجهيز اليدوي المناسب.','اختار طريقة تانية يرجعك للكروت. How to use فيه English PDF وPDF بالعربي.'],
    'تنزيل STL لا يبدأ الطباعة أبدًا. السلايس المحلي الفعلي والطباعة المباشرة على M5 والملاءمة الفعلية لم تُختبر على كمبيوتر التطوير.')
  ]}
}

styles='''@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;font:11pt/1.6 Arial,Tahoma,sans-serif;color:#16364b}.page{height:267mm;position:relative;break-after:page;padding-bottom:17mm;overflow:visible}.page:last-child{break-after:auto}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2ca7b5;padding-bottom:8px;font-size:9pt;color:#3d6d85}h1{font-size:23pt;line-height:1.35;margin:14px 0 5px}h2{font-size:14pt;margin:0}p{margin:6px 0}.sub{color:#45677a;font-size:11pt}figure{margin:10px 0;border:1px solid #c5dbe6;border-radius:12px;padding:8px;background:#f7fbfe;break-inside:avoid}figure img{display:block;max-width:100%;width:auto;height:auto;margin:auto;object-fit:contain}figcaption{font-size:9.5pt;line-height:1.4;text-align:center;margin-top:6px;color:#315e77}.selectors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.selectors figure{min-width:0}.selectors img{width:100%}.points{margin:12px 0;padding-inline-start:22px}.points li{margin:5px 0}.notice{padding:10px 13px;background:#edf7fa;border-inline-start:4px solid #268ca5;border-radius:8px;font-size:10pt;line-height:1.6}.footer{position:absolute;bottom:0;inset-inline:0;border-top:1px solid #c2d8e4;padding-top:8px;display:flex;justify-content:space-between;font-size:8.5pt;color:#4f6e80}a{color:#166e9e}svg{display:block;margin:8px auto;max-height:125px;width:100%}.page[dir=rtl] .points{padding-right:22px;padding-left:0}.page[dir=rtl]{font-family:Arial,Tahoma,sans-serif}.page[dir=rtl] h1{font-size:22pt}'''
styles += '.page[dir=rtl]{font-size:13pt;line-height:1.8}.page[dir=rtl] .notice{font-size:11.5pt}.page[dir=rtl] figcaption{font-size:10.5pt}'
guide=json.loads(subprocess.check_output(
    ['node','--input-type=module','-e','import {workflowGuide} from "./dist/workflow-guide.js"; console.log(JSON.stringify(workflowGuide));'],
    cwd=repo,encoding='utf-8'))
result={}
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True)
 for lang,t in copy.items():
    direction='rtl' if lang=='ar' else 'ltr'
    pages=[]
    original=t['pages']
    title,subtitle,images,_,_=original[0]
    online=(
        'On the website, Online now shows active browser sessions at the top right of Sign In and Design.'
        if lang=='en' else
        'فوق يمين شاشة الدخول والتصميم هتلاقي «أونلاين الآن» بعدد جلسات المتصفحات النشطة.'
    )
    first=(title,guide[lang]['intro'],images,guide[lang]['steps'],guide[lang]['note'])
    added=[(item['title'],'',[(f"quick-{item['id']}-{lang}.png",item['caption'],340)],item['steps'],item['note'])
           for item in guide[lang]['details']]
    chapters=[first,*original[1:3],*added,*original[3:]]
    for i,(title,subtitle,images,steps,notice) in enumerate(chapters):
        if i==1:
            notice=f'{notice} {online}'
        if i==0:
            custom=(
                'Under Design from scratch, open Customization tools for keychains, raised or engraved nameplates, and outline cutters. Use text or a flat SVG logo. For cutters, use an SVG or a single black silhouette. Preview and approve before downloading STL or 3MF.'
                if lang=='en' else
                'من صمّم من البداية افتح أدوات التخصيص للميداليات ولوحات الأسماء البارزة أو المحفورة والقواطع. اكتب اسم أو استخدم لوجو SVG. للقاطع اختار SVG أو صورة شكل أسود واحد. اعرض المجسّم واعتمده قبل تنزيل STL أو 3MF.'
            )
            steps=[*steps,custom]
        title=f"{i+1}. "+re.sub(r'^\d+\.\s*','',title)
        pictures=''
        if i==1:
            pictures='<div class="selectors">'+''.join(image(*item) for item in images[:3])+'</div>'+image(*images[3])
        else:pictures=''.join(image(*item) for item in images)
        if i==6:pictures=diagram(lang)+pictures
        start=f'<p><a href="https://khaledshukri.github.io/Printform-for-AnkerMake-M5/">{esc(t["link"])}</a> · {esc(t["subtitle"])}</p>' if i==0 else ''
        if i==len(chapters)-1:
            setup=(
                'Direct Print setup: use prusa-slicer-console.exe on Windows or PrusaSlicer.app on Mac. '
                'Start print-local.py and open 127.0.0.1:8765 on the computer connected to the M5.'
                if lang=='en' else
                'لتجهيز Print المباشر استخدم prusa-slicer-console.exe على ويندوز أو PrusaSlicer.app على الماك. '
                'شغّل print-local.py وافتح 127.0.0.1:8765 على الكمبيوتر المتصل بطابعة M5.'
            )
            steps=[*steps[:3],setup,*steps[3:]]
        pages.append(f'<section class="page" dir="{direction}" lang="{lang}"><div class="top"><strong>Printform M5 Studio</strong><span>{"العربي" if lang=="ar" else "English"}</span></div><h1>{esc(title)}</h1><p class="sub">{esc(subtitle)}</p>{start}{pictures}<ol class="points">'+''.join(f'<li>{esc(step)}</li>' for step in steps)+f'</ol><p class="notice">{esc(notice)}</p><div class="footer"><span>{esc(t["footer"])}</span><span dir="ltr">{i+1} / {len(chapters)}</span></div></section>')
    file=out/f'guide-{lang}.html'
    file.write_text(f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><title>{esc(t["title"])}</title><style>{styles}</style><body>'+''.join(pages)+'</body></html>',encoding='utf8')
    page=browser.new_page()
    page.goto(file.as_uri(),wait_until='networkidle')
    overflow=page.locator('.page').evaluate_all('els=>els.map((el,i)=>({page:i+1,overflow:el.scrollHeight>el.clientHeight+2})).filter(x=>x.overflow)')
    assert not overflow,(lang,overflow)
    overlap=page.locator('.page').evaluate_all('els=>els.map((el,i)=>({page:i+1,overlap:el.querySelector(".notice").getBoundingClientRect().bottom>el.querySelector(".footer").getBoundingClientRect().top-8})).filter(x=>x.overlap)')
    assert not overlap,(lang,overlap)
    pdf=out/f'user-guide-{lang}.pdf'
    page.pdf(path=str(pdf),format='A4',prefer_css_page_size=True,print_background=True)
    page.close()
    doc=fitz.open(pdf)
    assert len(doc)==len(chapters),(lang,len(doc))
    for i,sheet in enumerate(doc):sheet.get_pixmap(matrix=fitz.Matrix(.85,.85)).save(out/f'{lang}-{i+1:02}.png')
    assert doc[0].get_links(),'Missing website link'
    result[lang]={'pdf':str(pdf),'pages':len(doc)}
 browser.close()
print(json.dumps({'directory':str(out),'guides':result}))
