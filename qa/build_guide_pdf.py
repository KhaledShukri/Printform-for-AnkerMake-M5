"""Build the bilingual PDF from the same guide text and real screenshots as the site."""
import base64
import html
import json
import subprocess
import tempfile
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
out = Path(tempfile.mkdtemp(prefix='printform-ipad-pdf-'))
source = "import fs from 'node:fs'; import vm from 'node:vm'; const s=fs.readFileSync('dist/user-guide.js','utf8').split('export function initUserGuide')[0]; process.stdout.write(JSON.stringify(vm.runInNewContext(s+';({copy,drawings,ipadWalkthrough,postStl})')));"
data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source], cwd=repo))
esc = html.escape
pages = ['<section class="page cover" id="top"><h1>Printform M5 Studio</h1><h2>User Guide / دليل الاستخدام</h2><p>Sign In · Welcome · Design</p><p>How to use / User Guide</p><nav><a href="#english">English</a><a href="#arabic">عربي</a></nav><p>iPad A16: choose directly from the dropdowns</p><p dir="rtl">اختيار iPad A16 مباشرة من القوائم، والوصف اختياري</p><p>2 December 2026</p></section>']
pages[0] = pages[0].replace('<p>2 December 2026</p>', '<p>Welcome: smaller colorful credit badge at the top left.</p><p dir="rtl">شاشة الترحيب: التوقيع الملوّن أصغر وفوق على الشمال.</p><p>2 December 2026</p>')
pages[0] = pages[0].replace('2 December 2026', '3 December 2026')
pages[0] = pages[0].replace('</nav>', '</nav><p><a href="#en-after-stl">After Download STL</a> · <a href="#ar-after-stl">بعد تنزيل STL</a></p>')
pages[0]=pages[0].replace('</nav>','</nav><p><a href="#en-workflows">Start here: choose your workspace</a><br><a href="#ar-workflows">ابدأ هنا: اختار طريقة العمل</a></p>')
for lang in ['en', 'ar']:
    t = data['copy'][lang]
    tutorial = data['ipadWalkthrough'][lang]
    direction = 'rtl' if lang == 'ar' else 'ltr'
    tutorial_pages = (len(tutorial['steps']) + 1) // 2
    for group in range(tutorial_pages):
        anchor = ('english' if lang == 'en' else 'arabic') if group == 0 else lang + '-ipad-' + str(group)
        content = f'<section class="page" id="{anchor}" lang="{lang}" dir="{direction}"><header>Printform · User Guide <a href="#top">English / عربي</a></header><h1>{esc(tutorial["title"])}</h1>'
        if group == 0: content += f'<p>{esc(tutorial["intro"])}</p>'
        for i in range(group * 2, min(group * 2 + 2, len(tutorial['steps']))):
            title, description, filename = tutorial['steps'][i]
            img = base64.b64encode((repo / 'dist' / 'guide-images' / filename).read_bytes()).decode()
            content += f'<article class="photo"><h2>{i+1}. {esc(title)}</h2><img src="data:image/png;base64,{img}"><p>{esc(description)}</p></article>'
        if group == tutorial_pages - 1: content += f'<p class="note">{esc(tutorial["note"])}</p>'
        pages.append(content + '</section>')
    for group in range(3):
        content = f'<section class="page" lang="{lang}" dir="{direction}"><header>Printform · User Guide <a href="#top">English / عربي</a></header><h1>{esc(t["heading"])}</h1>'
        for index in range(group * 2, min(group * 2 + 2, 5)):
            step = t['steps'][index]
            content += f'<article class="overview"><h2>{index+1}. {esc(step[0])}</h2><ul>' + ''.join(f'<li>{esc(line)}</li>' for line in step[2]) + f'</ul><p>{esc(step[3])}</p></article>'
        if group == 2: content += f'<h2>{esc(t["printTitle"])}</h2><p>{esc(t["printNote"])}</p><p>{esc(t["footer"])}</p>'
        pages.append(content + '</section>')
    after = data['postStl'][lang]
    for group in range(3):
        after_anchor = lang + '-after-stl' if group == 0 else lang + '-after-stl-' + str(group)
        content = f'<section class="page" id="{after_anchor}" lang="{lang}" dir="{direction}"><header>Printform · User Guide <a href="#top">English / عربي</a></header><h1>{esc(after["title"])}</h1>'
        if group == 0:
            content += f'<p class="note">{esc(after["warning"])}</p><p>{esc(after["intro"])}</p><p class="detail">{esc(after["artwork"])}</p>'
        for index in range(group * 2, min(group * 2 + 2, 5)):
            title, description, filename = after['steps'][index]
            img = base64.b64encode((repo / 'dist' / 'guide-images' / filename).read_bytes()).decode()
            content += f'<article class="photo"><h2>{index+1}. {esc(title)}</h2><img src="data:image/svg+xml;base64,{img}"><p>{esc(description)}</p></article>'
        if group == 2:
            content += f'<p><a href="{esc(data["postStl"]["source"])}">{esc(after["sourceLabel"])}</a></p>'
        pages.append(content + '</section>')

styles = '''@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:11pt/1.6 Arial,Tahoma,sans-serif;color:#143047;margin:0}.page{break-after:page}.page:last-child{break-after:auto}header{border-bottom:1px solid #bfd4df;padding-bottom:8px;font-size:10pt;display:flex;justify-content:space-between}h1{font-size:22pt;line-height:1.35;margin:17px 0}h2{font-size:15pt;line-height:1.4;margin:8px 0}p{margin:7px 0}a{color:#146e9e}.photo,.overview{border:1px solid #bfd1dd;border-radius:12px;padding:12px 16px;margin:15px 0;break-inside:avoid}.photo img{display:block;max-width:100%;height:185px;object-fit:contain;object-position:center;margin:10px auto}.photo p{font-size:10.5pt}.note{padding:10px;background:#edf6fb;font-size:10pt}.overview{padding:20px}.cover{text-align:center;padding-top:90px}.cover h1{font-size:34pt}.cover nav{display:flex;gap:25px;justify-content:center;margin:45px 0}.cover nav a{font-size:20pt;border:1px solid #2394ac;padding:15px 30px;border-radius:10px;text-decoration:none}'''
photo_source = (repo/'dist/photo-guide.js').read_text(encoding='utf8').replace('export const photoGuide =', 'const photoGuide =')
photo_data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import vm from 'node:vm';process.stdout.write(JSON.stringify(vm.runInNewContext(" + json.dumps(photo_source+';photoGuide') + ")));"], cwd=repo))
for lang in ['en','ar']:
    t = photo_data[lang]
    image = base64.b64encode((repo/'dist/guide-images'/f'photo-3d-{lang}.png').read_bytes()).decode()
    direction = 'rtl' if lang=='ar' else 'ltr'
    pages.append(f'<section class="page" lang="{lang}" dir="{direction}"><header>Printform · Photo to 3D <a href="#top">English / عربي</a></header><h1>{esc(t["title"])}</h1><p>{esc(t["intro"])}</p><img style="display:block;margin:12px auto;height:250px;max-width:100%;object-fit:contain" src="data:image/png;base64,{image}"><ol>' + ''.join(f'<li>{esc(step)}</li>' for step in t['steps']) + f'</ol><p class="note">{esc(t["note"])}</p></section>')
import_source=(repo/'dist/import-guide.js').read_text(encoding='utf8').replace('export const importGuide=', 'const importGuide=')
import_data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import vm from 'node:vm';process.stdout.write(JSON.stringify(vm.runInNewContext("+json.dumps(import_source+';importGuide')+")));"],cwd=repo))
for lang in ['en','ar']:
    t=import_data[lang]
    image=base64.b64encode((repo/'dist/guide-images'/f'import-{lang}.png').read_bytes()).decode()
    direction='rtl' if lang=='ar' else 'ltr'
    pages.append(f'<section class="page" lang="{lang}" dir="{direction}"><header>Printform · Import &amp; prepare <a href="#top">English / عربي</a></header><h1>{esc(t["title"])}</h1><img style="display:block;margin:12px auto;height:220px;max-width:100%;object-fit:contain" src="data:image/png;base64,{image}"><ol>'+''.join(f'<li>{esc(step)}</li>' for step in t['steps'])+f'</ol><p class="note">{esc(t["note"])}</p></section>')
workflow_source=(repo/'dist/workflow-guide.js').read_text(encoding='utf8').replace('export const workflowGuide=', 'const workflowGuide=')
workflow_data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import vm from 'node:vm';process.stdout.write(JSON.stringify(vm.runInNewContext("+json.dumps(workflow_source+';workflowGuide')+")));"],cwd=repo))
for lang in ['en','ar']:
    t=workflow_data[lang]
    image=base64.b64encode((repo/'dist/guide-images'/f'workflows-{lang}.png').read_bytes()).decode()
    direction='rtl' if lang=='ar' else 'ltr'
    pages.append(f'<section class="page" id="{lang}-workflows" lang="{lang}" dir="{direction}"><header>Printform · Workspaces <a href="#top">English / عربي</a></header><h1>{esc(t["title"])}</h1><p>{esc(t["intro"])}</p><img style="display:block;margin:12px auto;height:200px;max-width:100%;object-fit:contain" src="data:image/png;base64,{image}"><ol>'+''.join(f'<li>{esc(step)}</li>' for step in t['steps'])+f'</ol><p class="note">{esc(t["note"])}</p></section>')
file = out / 'guide.html'
file.write_text('<!doctype html><html><meta charset="utf-8"><style>' + styles + '</style><body>' + ''.join(pages) + '</body></html>', encoding='utf8')
pdf_path = out / 'user-guide.pdf'
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    page = browser.new_page()
    page.goto(file.as_uri(), wait_until='networkidle')
    page.pdf(path=str(pdf_path), format='A4', prefer_css_page_size=True, print_background=True)
    browser.close()
doc = fitz.open(pdf_path)
assert len(doc) == 23, len(doc)
destinations = [link.get('page') for link in doc[0].get_links()]
assert 1 in destinations and 9 in destinations, destinations
assert 6 in destinations and 14 in destinations, destinations
assert 21 in destinations and 22 in destinations,destinations
for i, page in enumerate(doc):
    page.get_pixmap(matrix=fitz.Matrix(0.85, 0.85)).save(out / f'page-{i+1:02}.png')
print(json.dumps({'directory': str(out), 'pdf': str(pdf_path), 'pages': len(doc), 'language_destinations_zero_based': destinations}))
