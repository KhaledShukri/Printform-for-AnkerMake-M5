"""Beginner guide (English + Arabic): what a person with only the link can do, then one page per workspace card.
Uses the real screenshots already captured in dist/guide-images (run qa/refresh_guides.py first).
Writes dist/beginner-guide-en.pdf and dist/beginner-guide-ar.pdf, and checks every page for overflow."""
import base64, html, json, shutil, tempfile
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
out = Path(tempfile.mkdtemp(prefix='printform-beginner-'))
esc = html.escape
SITE = 'https://khaledshukri.github.io/Printform-for-AnkerMake-M5/'

def img(name, caption, height):
    data = base64.b64encode((repo / 'dist/guide-images' / name).read_bytes()).decode()
    return f'<figure><img style="max-height:{height}px" src="data:image/png;base64,{data}"><figcaption>{esc(caption)}</figcaption></figure>'

# level: ok = nothing to install, dl = one free download, hard = needs technical setup
T = {
 'en': {
  'file': 'beginner-guide-en.pdf', 'dir': 'ltr', 'lang': 'en', 'name': 'English',
  'title': 'Printform · Beginner guide', 'sub': 'What you can do with only the link, and how, step by step',
  'footer': 'Printform M5 Studio · Beginner guide · 4 December 2026', 'open': 'Open Printform',
  'levels': {'ok': '✓ Nothing to install: works in your browser', 'dl': '● Works after one free download', 'hard': '✕ Not for beginners: needs set-up on your computer'},
  'short': {'ok': '✓ Nothing to install', 'dl': '● One download', 'hard': '✕ Needs set-up'}, 'youGet': 'What you get', 'need': 'What you need', 'steps': 'Steps', 'tip': 'Good to know',
  'cover': {
   'h': 'What can you do with only the link?',
   'p': 'Open the link on your phone or computer, press Sign In, wait for the welcome screen, then choose one of six cards. Here is what each card needs.',
   'rows': [('1', 'Design from scratch', 'ok', 'Stands, boxes, nameplates and more.'),
            ('2', 'Create from description', 'ok', 'Type what you want and its size.'),
            ('3', 'Engineering sketch', 'ok', 'Draw an outline, add holes, make it 3D.'),
            ('4', 'AI design', 'hard', 'Needs 4 programs on the same computer.'),
            ('5', 'Convert a photo to 3D', 'ok', 'Uses the free Cloud. Can be slow; daily free limit.'),
            ('6', 'Import a ready-made model', 'ok', 'Open, resize and prepare. Slicing needs PrusaSlicer.')],
   'note': 'Every card ends with a downloaded STL or 3MF file. To print it you need eufyMake Studio (formerly AnkerMake Studio) on the computer connected to your printer (see the last page). If a card needs a program, open the Install everything card on the main page: it has every program, its official link, where it installs and what to do next.'},
  'cards': [
   {'name': 'Design from scratch', 'level': 'ok', 'image': [('workflows-en.png', 'The six colored cards: choose the first one', 190)],
    'need': 'Nothing. A phone or computer browser is enough.',
    'steps': ['Open the link, press Sign In and wait ten seconds for the welcome screen.', 'Press Design from scratch.', 'Choose a category. For a phone or tablet stand choose Phones & tablets, then Brand, then the device family, then the exact model.', 'Look at the 3D preview. Change a size only if you want to, then press Approve design.', 'Press Download STL (or Color 3MF if you want colors).'],
    'get': 'A ready file for your printer software.', 'tip': 'Approve first: the download buttons stay locked until you approve the design.'},
   {'name': 'Create from description', 'level': 'ok', 'image': [('quick-description-en.png', 'Type a supported shape and its sizes, then Generate 3D', 215)],
    'need': 'Nothing. It works in your browser.',
    'steps': ['Press Create from description.', 'Type, for example: Pen holder, diameter 80 mm, height 100 mm. Use mm or cm.', 'Press Generate 3D.', 'If a size is missing or rejected, the message says which one. Add or fix it and press Generate again.', 'Check the preview, press Approve, then Download STL.'],
    'get': 'A model built from your sentence.', 'tip': 'Open Supported shapes & limits to see all 123 shapes and a sample sentence for each.'},
   {'name': 'Engineering sketch', 'level': 'ok', 'image': [('quick-sketch-en.png', 'An 80 × 50 × 5 mm plate with a hole', 200)],
    'need': 'Nothing. It works in your browser.',
    'steps': ['Press Engineering sketch.', 'Choose Rectangle, type width 80, depth 50 and thickness 5 (mm), then press Create outline.', 'Press Add hole. Type X 40, Y 25 and diameter 6, then add it.', 'Press Extrude to 3D.', 'Review, press Approve, then Download STL.'],
    'get': 'A flat part with exact sizes and holes.', 'tip': 'Keep every hole inside the outline and away from the other holes.'},
   {'name': 'AI design', 'level': 'hard', 'image': [('quick-ai-en.png', 'Connection and consent before generating', 200)],
    'need': 'Four programs on the SAME computer: Python, Ollama, Blender and the Printform helper. Ask someone to do this once.',
    'steps': ['One time only: on the main page open Install everything, download the installer for your system and run it. Press Yes when Windows asks permission.', 'Each time: start the helper (double-click Start-AI-Helper-Windows.bat) and keep its window open.', 'Open AI design, choose Local computer and press Check connection.', 'Type, for example: White sphere diameter 40 mm. Confirm the consent box and press Generate.', 'Rotate the result, check the size, press Approve, then Download STL.'],
    'get': 'A simple shape built by Blender. It can misunderstand a request.', 'tip': 'Ollama shows a Create an account window after install: press No thanks. You never need an account.'},
   {'name': 'Convert a photo to 3D', 'level': 'ok', 'image': [('photo-3d-en.png', 'Choose a photo, agree, then Generate', 200)],
    'need': 'Nothing. Automatic mode uses the free Cloud service, or your own computer if it is set up.',
    'steps': ['Press Convert a photo to 3D and leave the method on Automatic.', 'Press Check connection.', 'Choose a clear photo of ONE object on a plain background.', 'Tick the box that agrees to send the photo, then press Generate 3D model and wait. Do not close the page.', 'Type the longest size in mm, check the shape, press Approve, then Download photo STL.'],
    'get': 'A 3D shape of the object in the photo.', 'tip': 'The Cloud has a free daily limit and may be slow. The photo is sent to that service only when you press Generate.'},
   {'name': 'Import a ready-made model', 'level': 'ok', 'image': [('quick-import-en.png', 'Choose a file, set the size and direction', 190)],
    'need': 'Nothing to open, resize and export. Slicing (turning it into printer instructions) needs PrusaSlicer on the printer computer.',
    'steps': ['Press Import a ready-made model.', 'Choose an STL, OBJ or GLB file from your computer.', 'Type the real size in mm and set the direction.', 'Press Approve.', 'Download STL, or continue to Slice if PrusaSlicer is set up.'],
    'get': 'Your own file, resized and checked against the M5 size limit (235 × 235 × 250 mm).', 'tip': 'Slice and direct printing only work in Printform running on the computer connected to the printer.'},
  ],
  'print': {'name': 'After you download: print it', 'level': 'dl', 'image': [('quick-print-en.png', 'Print from eufyMake Studio', 90)],
    'need': 'eufyMake Studio (free) on the computer connected to your printer.',
    'steps': ['On the main page open Install everything and press the eufyMake Studio link for your system. Install it.', 'Open eufyMake Studio and import the STL from your Downloads folder.', 'Choose your AnkerMake M5 printer and check the layers.', 'Press Print.'],
    'get': 'Your part on the printer.', 'tip': 'Printform never prints by itself: you press Print and Confirm, or confirm in eufyMake Studio.'},
 },
 'ar': {
  'file': 'beginner-guide-ar.pdf', 'dir': 'rtl', 'lang': 'ar', 'name': 'العربي',
  'title': 'Printform · الدليل المبسّط', 'sub': 'إيه اللي تقدر تعمله بالرابط بس، وإزاي خطوة خطوة',
  'footer': 'Printform M5 Studio · الدليل المبسّط · 4 ديسمبر 2026', 'open': 'افتح Printform',
  'levels': {'ok': '✓ مفيش حاجة تتثبّت: بيشتغل في المتصفح', 'dl': '● بيشتغل بعد تنزيل واحد مجاني', 'hard': '✕ مش للمبتدئين: محتاج تجهيز على الكمبيوتر'},
  'short': {'ok': '✓ مفيش تثبيت', 'dl': '● تنزيل واحد', 'hard': '✕ محتاج تجهيز'}, 'youGet': 'هتاخد إيه', 'need': 'محتاج إيه', 'steps': 'الخطوات', 'tip': 'كويس تعرف',
  'cover': {
   'h': 'تقدر تعمل إيه بالرابط بس؟',
   'p': 'افتح الرابط على موبايلك أو الكمبيوتر، دوس Sign In، استنى شاشة الترحيب، وبعدها اختار كارت من الستة. دي اللي كل كارت محتاجه.',
   'rows': [('1', 'صمّم من البداية', 'ok', 'ستاندات وعلب ولوحات أسماء وغيرها.'),
            ('2', 'صمّم من الوصف', 'ok', 'اكتب اللي عايزه ومقاسه.'),
            ('3', 'رسم هندسي', 'ok', 'ارسم الحدود وضيف ثقوب وحوّلها 3D.'),
            ('4', 'تصميم بالـAI', 'hard', 'محتاج 4 برامج على نفس الكمبيوتر.'),
            ('5', 'حوّل صورة إلى 3D', 'ok', 'بيستخدم السحابة المجانية. ممكن يبطّأ وفيه حد يومي مجاني.'),
            ('6', 'استورد تصميم جاهز', 'ok', 'افتحه وظبط مقاسه وجهّزه. التقطيع محتاج PrusaSlicer.')],
   'note': 'كل كارت بينتهي بملف STL أو 3MF بتنزّله. وعشان تطبعه محتاج eufyMake Studio (كان اسمه AnkerMake Studio) على الكمبيوتر المتوصل بالطابعة (شوف آخر صفحة). ولو كارت محتاج برنامج، افتح كارت «ثبّت كل حاجة» في الصفحة الرئيسية: فيه كل برنامج ورابطه الرسمي وبيتثبّت فين وتعمل إيه بعده.'},
  'cards': [
   {'name': 'صمّم من البداية', 'level': 'ok', 'image': [('workflows-ar.png', 'الكروت الستة الملونة: اختار الأول', 190)],
    'need': 'مفيش حاجة. متصفح الموبايل أو الكمبيوتر كفاية.',
    'steps': ['افتح الرابط ودوس Sign In واستنى عشر ثواني لشاشة الترحيب.', 'دوس «صمّم من البداية».', 'اختار الفئة. لو عايز ستاند موبايل أو تابلت اختار «موبايلات وتابلت» ثم الماركة ثم عيلة الجهاز ثم الموديل بالظبط.', 'بص على المعاينة 3D. غيّر مقاس لو عايز بس، وبعدين دوس «اعتمد التصميم».', 'دوس «نزّل STL» (أو 3MF بالألوان لو عايز ألوان).'],
    'get': 'ملف جاهز لبرنامج الطابعة.', 'tip': 'اعتمد الأول: أزرار التنزيل مقفولة لحد ما تعتمد التصميم.'},
   {'name': 'صمّم من الوصف', 'level': 'ok', 'image': [('quick-description-ar.png', 'اكتب شكل مدعوم ومقاساته وبعدين ولّد التصميم', 215)],
    'need': 'مفيش حاجة. بيشتغل في المتصفح.',
    'steps': ['دوس «صمّم من الوصف».', 'اكتب مثلًا: حامل أقلام قطر 80 مم وارتفاع 100 مم. استخدم مم أو سم.', 'دوس «ولّد التصميم 3D».', 'لو مقاس ناقص أو مرفوض، الرسالة بتقول أنهي واحد. ضيفه أو عدّله وولّد تاني.', 'راجع المعاينة، دوس «اعتمد»، وبعدها «نزّل STL».'],
    'get': 'مجسّم متبني من جملتك.', 'tip': 'افتح «الأشكال المدعومة وحدودها» عشان تشوف الـ123 شكل ومثال لكل واحد.'},
   {'name': 'رسم هندسي', 'level': 'ok', 'image': [('quick-sketch-ar.png', 'لوحة 80 × 50 × 5 مم وفيها خرم', 200)],
    'need': 'مفيش حاجة. بيشتغل في المتصفح.',
    'steps': ['دوس «رسم هندسي».', 'اختار مستطيل، واكتب عرض 80 وعمق 50 وسُمك 5 (مم)، ودوس «أنشئ حدود الشكل».', 'دوس «أضف ثقبًا». اكتب X = 40 وY = 25 والقطر 6 وضيفه.', 'دوس «حوّل الرسم إلى 3D».', 'راجع، دوس «اعتمد»، وبعدها «نزّل STL».'],
    'get': 'قطعة مسطحة بمقاسات وثقوب بالظبط.', 'tip': 'خلّي كل ثقب جوه الشكل وبعيد عن باقي الثقوب.'},
   {'name': 'تصميم بالـAI', 'level': 'hard', 'image': [('quick-ai-ar.png', 'الاتصال والموافقة قبل التوليد', 200)],
    'need': 'أربع برامج على نفس الكمبيوتر: بايثون وOllama وBlender ومساعد Printform. خلّي حد يجهّزها مرة واحدة.',
    'steps': ['مرة واحدة بس: من الصفحة الرئيسية افتح «ثبّت كل حاجة»، نزّل مثبّت نظامك وشغّله. دوس Yes لما ويندوز يطلب إذن.', 'كل مرة: شغّل المساعد (دبل-كليك على Start-AI-Helper-Windows.bat) وسيب نافذته مفتوحة.', 'افتح «تصميم بالـAI»، اختار الكمبيوتر المحلي ودوس «افحص الاتصال».', 'اكتب مثلًا: كرة بيضاء قطرها 40 مم. علّم على الموافقة ودوس «توليد».', 'لفّ النتيجة وراجع المقاس، دوس «اعتمد»، وبعدها «نزّل STL».'],
    'get': 'شكل بسيط يبنيه Blender. وممكن يفهم الطلب غلط.', 'tip': 'Ollama بيفتح نافذة Create an account بعد التثبيت: دوس No thanks. عمرك ما هتحتاج حساب.'},
   {'name': 'حوّل صورة إلى 3D', 'level': 'ok', 'image': [('photo-3d-ar.png', 'اختار صورة ووافق وبعدين ولّد', 200)],
    'need': 'مفيش حاجة. الوضع التلقائي بيستخدم السحابة المجانية، أو كمبيوترك لو مجهّز.',
    'steps': ['دوس «حوّل صورة إلى 3D» وسيب الطريقة «تلقائي».', 'دوس «افحص الاتصال».', 'اختار صورة واضحة لقطعة واحدة على خلفية بسيطة.', 'علّم على موافقة إرسال الصورة، ودوس «ولّد المجسّم» واستنى. متقفلش الصفحة.', 'اكتب أطول مقاس بالمم، راجع الشكل، دوس «اعتمد»، وبعدها «نزّل STL».'],
    'get': 'مجسّم 3D للقطعة اللي في الصورة.', 'tip': 'السحابة ليها حد يومي مجاني وممكن تبطّأ. الصورة بتتبعت للخدمة دي بس لما تدوس توليد.'},
   {'name': 'استورد تصميم جاهز', 'level': 'ok', 'image': [('quick-import-ar.png', 'اختار الملف وظبط المقاس والاتجاه', 190)],
    'need': 'مفيش حاجة للفتح وتغيير المقاس والتنزيل. التقطيع (تحويله لتعليمات الطابعة) محتاج PrusaSlicer على كمبيوتر الطابعة.',
    'steps': ['دوس «استورد تصميم جاهز».', 'اختار ملف STL أو OBJ أو GLB من جهازك.', 'اكتب المقاس الحقيقي بالمم وظبط الاتجاه.', 'دوس «اعتمد».', 'نزّل STL، أو كمّل لـSlice لو PrusaSlicer مجهّز.'],
    'get': 'ملفك بمقاس متظبط ومفحوص على حد M5 (235 × 235 × 250 مم).', 'tip': 'التقطيع والطباعة المباشرة بيشتغلوا بس في Printform اللي شغّال على الكمبيوتر المتوصل بالطابعة.'},
  ],
  'print': {'name': 'بعد التنزيل: اطبعه', 'level': 'dl', 'image': [('quick-print-ar.png', 'اطبع من eufyMake Studio', 90)],
    'need': 'eufyMake Studio (مجاني) على الكمبيوتر المتوصل بالطابعة.',
    'steps': ['من الصفحة الرئيسية افتح «ثبّت كل حاجة» ودوس رابط eufyMake Studio لنظامك وثبّته.', 'افتح eufyMake Studio واستورد ملف STL من مجلد Downloads.', 'اختار طابعة AnkerMake M5 وراجع الطبقات.', 'دوس Print.'],
    'get': 'قطعتك على الطابعة.', 'tip': 'Printform عمره ما بيطبع لوحده: إنت بتضغط «اطبع» وتأكد، أو بتأكد من eufyMake Studio.'},
 },
}

STYLE = '''@page{size:A4;margin:13mm}*{box-sizing:border-box}body{margin:0;font:11.5pt/1.55 Arial,Tahoma,sans-serif;color:#16364b}
.page{height:271mm;position:relative;break-after:page;overflow:hidden}.page:last-child{break-after:auto}
.page[dir=rtl]{font-size:12.5pt;line-height:1.7}
.top{display:flex;justify-content:space-between;border-bottom:2px solid #2ca7b5;padding-bottom:6px;font-size:9.5pt;color:#3d6d85}
h1{font-size:25pt;line-height:1.3;margin:12px 0 6px}h2{font-size:14pt;margin:14px 0 4px;color:#0d5a78}
.badge{display:inline-block;padding:7px 14px;border-radius:999px;font-weight:700;font-size:11.5pt}
.ok{background:#dff6e6;color:#14663a;border:2px solid #4fbf7d}.dl{background:#fff1d6;color:#8a5200;border:2px solid #f0b24a}.hard{background:#fde2de;color:#9b2c1f;border:2px solid #ef8a7c}
figure{margin:10px 0;border:1px solid #c5dbe6;border-radius:12px;padding:8px;background:#f7fbfe;text-align:center}figure img{max-width:100%;width:auto;height:auto}figcaption{font-size:10pt;color:#315e77;margin-top:5px}
ol{margin:6px 0;padding-inline-start:0;list-style:none;counter-reset:s}ol li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;margin:9px 0;padding:9px 12px;background:#f2f9fc;border-radius:12px}
ol li::before{content:counter(s);flex:0 0 32px;height:32px;border-radius:50%;background:#1d8ba5;color:#fff;font-weight:700;display:grid;place-items:center;font-size:13pt}
.box{padding:10px 14px;border-radius:10px;margin:8px 0}.need{background:#eef6ff;border-inline-start:5px solid #3b82c4}.get{background:#effaf0;border-inline-start:5px solid #4fbf7d}.tip{background:#fff8e6;border-inline-start:5px solid #f0b24a;font-size:11pt}
table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:6px 10px;border-bottom:1px solid #d3e3ec;vertical-align:middle}td.n{width:34px;font-weight:700;color:#1d8ba5;font-size:15pt}td strong{font-size:13pt}
.footer{position:absolute;bottom:0;inset-inline:0;border-top:1px solid #c2d8e4;padding-top:7px;display:flex;justify-content:space-between;font-size:9pt;color:#4f6e80}a{color:#166e9e}'''

def card_page(t, c, index, total):
    pics = ''.join(img(*i) for i in c['image'])
    steps = ''.join(f'<li><span>{esc(s)}</span></li>' for s in c['steps'])
    return (f'<section class="page" dir="{t["dir"]}" lang="{t["lang"]}"><div class="top"><strong>Printform M5 Studio</strong><span>{t["name"]}</span></div>'
            f'<h1>{index}. {esc(c["name"])}</h1><span class="badge {c["level"]}">{esc(t["levels"][c["level"]])}</span>{pics}'
            f'<div class="box need"><strong>{t["need"]}:</strong> {esc(c["need"])}</div>'
            f'<h2>{t["steps"]}</h2><ol>{steps}</ol>'
            f'<div class="box get"><strong>{t["youGet"]}:</strong> {esc(c["get"])}</div><div class="box tip"><strong>{t["tip"]}:</strong> {esc(c["tip"])}</div>'
            f'<div class="footer"><span>{esc(t["footer"])}</span><bdi dir="ltr">{index + 1} / {total}</bdi></div></section>')

def cover(t, total):
    c = t['cover']
    rows = ''.join(f'<tr><td class="n">{n}</td><td><strong>{esc(name)}</strong><br>{esc(d)}</td><td><span class="badge {lvl}">{esc(t["short"][lvl])}</span></td></tr>' for n, name, lvl, d in c['rows'])
    return (f'<section class="page" dir="{t["dir"]}" lang="{t["lang"]}"><div class="top"><strong>Printform M5 Studio</strong><span>{t["name"]}</span></div>'
            f'<h1>{esc(t["title"])}</h1><p>{esc(t["sub"])} · <a href="{SITE}">{esc(t["open"])}</a></p>'
            f'<h2>{esc(c["h"])}</h2><p>{esc(c["p"])}</p>{img("workflows-" + t["lang"] + ".png", "", 118)}<table>{rows}</table>'
            f'<div class="box tip">{esc(c["note"])}</div>'
            f'<div class="footer"><span>{esc(t["footer"])}</span><bdi dir="ltr">1 / {total}</bdi></div></section>')

result = {}
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    for lang, t in T.items():
        total = len(t['cards']) + 2
        pages = [cover(t, total)] + [card_page(t, c, i + 1, total) for i, c in enumerate(t['cards'])] + [card_page(t, t['print'], 7, total)]
        file = out / f'beginner-{lang}.html'
        file.write_text(f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><title>{esc(t["title"])}</title><style>{STYLE}</style><body>' + ''.join(pages) + '</body></html>', encoding='utf8')
        page = browser.new_page()
        page.goto(file.as_uri(), wait_until='networkidle')
        overflow = page.locator('.page').evaluate_all('els=>els.map((el,i)=>({page:i+1,over:el.scrollHeight>el.clientHeight+2||(el.querySelector(".footer").getBoundingClientRect().top<[...el.children].filter(c=>!c.classList.contains("footer")).reduce((m,c)=>Math.max(m,c.getBoundingClientRect().bottom),0)-1)})).filter(x=>x.over)')
        assert not overflow, (lang, overflow)
        pdf = out / t['file']
        page.pdf(path=str(pdf), format='A4', prefer_css_page_size=True, print_background=True)
        page.close()
        doc = fitz.open(pdf)
        assert len(doc) == total, (lang, len(doc))
        for i, sheet in enumerate(doc):
            sheet.get_pixmap(matrix=fitz.Matrix(.8, .8)).save(out / f'{lang}-{i + 1:02}.png')
        assert doc[0].get_links(), 'Missing website link'
        shutil.copyfile(pdf, repo / 'dist' / t['file'])
        result[lang] = {'pdf': t['file'], 'pages': len(doc)}
    browser.close()
print(json.dumps({'directory': str(out), 'guides': result}))
