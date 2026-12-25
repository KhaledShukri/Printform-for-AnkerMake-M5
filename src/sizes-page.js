// "Default sizes of every shape": a full-screen page opened from the M5 maximum-size card, in both Detailed and Simple mode.
// Every number comes from the same catalog the generators use, so the table cannot drift from the real defaults.
import { catalog } from './catalog.js';
import { fieldName } from './description-diagnostics.js';

const text = {
  en: { title: 'All shapes and their default sizes', intro: 'All numbers are in millimetres (10 mm = 1 cm). A size you do not write takes the value shown here. Press Make this to type the shape’s example into Create from description.', make: 'Make this', back: '← Back', search: 'Search for a shape…', main: 'Main shapes', extra: 'More shapes (description)', all: 'All', shape: 'Shape', other: 'Other details', limit: 'M5 maximum for one piece: 235 × 235 × 250 mm (width × depth × height).', stand: 'A device stand takes its size from the chosen device.', none: 'No shape matches this search.', yes: 'yes', no: 'no', shown: 'shapes shown', testTitle: 'First M5 test day: print these three in order', tests: { calcube: 'Calibration cube (20 mm): measure it; each side should be 20 mm ± 0.2.', toltest: 'Tolerance test: find the loosest pin that still holds; set the Fit setting to its value.', apple: 'Realistic apple: checks fine detail and supports.' } },
  ar: { title: 'كل الأشكال ومقاساتها الافتراضية', intro: 'كل الأرقام بالملليمتر (10 مم = 1 سم). المقاس اللي ما تكتبوش بياخد القيمة المكتوبة هنا. اضغط «اعمله» عشان مثال الشكل يتكتب في «اعمل من وصف».', make: 'اعمله', back: '→ رجوع', search: 'ابحث عن شكل…', main: 'الأشكال الأساسية', extra: 'أشكال تانية (من الوصف)', all: 'الكل', shape: 'الشكل', other: 'تفاصيل تانية', limit: 'أقصى مقاس لقطعة واحدة على M5: ⁦235 × 235 × 250⁩ مم (العرض × العمق × الارتفاع).', stand: 'ستاند الجهاز بياخد مقاسه من الجهاز اللي تختاره.', none: 'مفيش شكل بالاسم ده.', yes: 'نعم', no: 'لا', shown: 'شكل معروض', testTitle: 'أول يوم تجربة على M5: اطبع التلاتة دول بالترتيب', tests: { calcube: 'مكعب المعايرة (20 مم): قيسه، كل ضلع لازم يبقى 20 مم ± 0.2.', toltest: 'اختبار التفاوت: لاقي أوسع مسمار لسه ماسك، وحط قيمته في إعداد التركيب.', apple: 'تفاحة واقعية: بتختبر التفاصيل الدقيقة والدعامات.' } },
};
const columns = ['width', 'depth', 'height', 'diameter'];
const switches = new Set(['lid', 'hinge', 'magnets']);
const plain = value => value.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

export const sizeRows = Object.entries(catalog).map(([kind, item]) => ({ kind, names: item.names, extra: Boolean(item.extra), fields: item.fields }));

export function initSizesPage({ getLanguage }) {
  const dialog = document.createElement('dialog');
  dialog.id = 'sizes-page';
  dialog.setAttribute('aria-labelledby', 'sizes-title');
  dialog.innerHTML = `<div class="sizes-inner">
    <button type="button" id="sizes-back"></button>
    <h2 id="sizes-title" tabindex="-1"></h2><p id="sizes-intro"></p>
    <div class="sizes-tools"><input type="search" id="sizes-search" autocomplete="off">
      <button type="button" data-group="main" aria-pressed="false"></button>
      <button type="button" data-group="extra" aria-pressed="false"></button>
      <button type="button" data-group="all" aria-pressed="true"></button></div>
    <section class="sizes-testday" aria-labelledby="sizes-testTitle"><h3 id="sizes-testTitle"></h3><ol id="sizes-tests"></ol></section>
    <p id="sizes-limit"></p><p id="sizes-count" role="status" aria-live="polite"></p>
    <div class="sizes-scroll"><table><thead><tr></tr></thead><tbody></tbody></table></div>
    <p id="sizes-stand"></p>
  </div>`;
  document.body.append(dialog);
  const $ = id => dialog.querySelector('#sizes-' + id);
  let group = 'all';

  function cell(tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    return element;
  }
  function draw() {
    const lang = getLanguage(), t = text[lang], word = plain($('search').value);
    const rows = sizeRows.filter(row => (group === 'all' || (group === 'extra') === row.extra) && (!word || row.names.some(name => plain(name).includes(word))));
    dialog.querySelector('tbody').replaceChildren(...rows.map(row => {
      const line = document.createElement('tr');
      line.dataset.kind = row.kind;
      // The picture is the model the example sentence makes (qa/build_gallery.py); Make this types that sentence in.
      const name = cell('th', '');
      const picture = document.createElement('img');
      picture.src = `gallery/${row.kind}.webp`; picture.alt = ''; picture.loading = 'lazy'; picture.width = 64; picture.height = 64;
      picture.className = 'sizes-thumb';
      const label = cell('span', row.names[lang === 'ar' ? 1 : 0]);
      const make = cell('button', t.make, 'sizes-make');
      make.type = 'button'; make.dataset.make = row.kind;
      const wrap = document.createElement('div');
      wrap.className = 'sizes-name';
      wrap.append(picture, label, make);
      name.append(wrap);
      line.append(name);
      for (const field of columns) line.append(cell('td', row.fields[field] ? String(row.fields[field][2]) : '—', row.fields[field] ? '' : 'sizes-empty'));
      const rest = Object.entries(row.fields).filter(([field]) => !columns.includes(field))
        .map(([field, range]) => `${fieldName(field, lang)}: ${switches.has(field) ? (range[2] ? t.yes : t.no) : range[2]}`);
      line.append(cell('td', rest.join(lang === 'ar' ? '، ' : ', ') || '—', 'sizes-other'));
      return line;
    }));
    $('count').textContent = rows.length ? `${rows.length} ${t.shown}` : t.none;
  }
  function refresh() {
    const lang = getLanguage(), t = text[lang];
    dialog.dir = lang === 'ar' ? 'rtl' : 'ltr';
    dialog.lang = lang;
    for (const id of ['title', 'intro', 'back', 'limit', 'stand', 'testTitle']) $(id).textContent = t[id];
    $('tests').replaceChildren(...Object.entries(t.tests).map(([kind, words]) => {
      const item = cell('li', '');
      const make = cell('button', t.make, 'sizes-make');
      make.type = 'button'; make.dataset.make = kind;
      item.append(cell('span', words), make);
      return item;
    }));
    $('search').placeholder = t.search;
    $('search').setAttribute('aria-label', t.search);
    for (const button of dialog.querySelectorAll('[data-group]')) {
      const key = button.dataset.group;
      const count = sizeRows.filter(row => key === 'all' || (key === 'extra') === row.extra).length;
      button.textContent = `${t[key]} (${count})`;
      button.setAttribute('aria-pressed', String(key === group));
    }
    const header = [t.shape, ...columns.map(field => fieldName(field, lang)), t.other];
    dialog.querySelector('thead tr').replaceChildren(...header.map(value => cell('th', value)));
    draw();
  }
  // The page is part of the browser history, so the Back button of the browser or the phone closes it.
  function open() {
    refresh();
    history.pushState({ pf: 'sizes' }, '');
    dialog.showModal();
    dialog.scrollTop = 0;
    $('title').focus({ preventScroll: true });
  }
  document.addEventListener('click', event => { if (event.target.closest('[data-open-sizes]')) open(); });
  $('back').onclick = () => dialog.close();
  // Make this: close the page, open Create from description (Simple: its words card) and type the example in.
  // It waits for the page's own history entry to be removed first, so Back still works as before.
  let pending = null, waitingBack = false;
  function makePending() {
    const kind = pending; pending = null;
    if (!kind) return;
    const simple = document.getElementById('studio-workspace')?.dataset.mode === 'simple';
    document.getElementById(simple ? 'simple-words' : 'workflow-description')?.click();
    const prompt = document.getElementById('description-prompt');
    if (!prompt) return;
    prompt.value = catalog[kind].example[getLanguage() === 'ar' ? 1 : 0];
    prompt.dispatchEvent(new Event('input'));
    prompt.focus({ preventScroll: true });
    prompt.scrollIntoView({ block: 'center' });
  }
  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-make]');
    if (!button) return;
    pending = button.dataset.make;
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (history.state?.pf === 'sizes') { waitingBack = Boolean(pending); history.back(); }
    else setTimeout(makePending, 0);
  });
  window.addEventListener('popstate', event => {
    if (dialog.open && event.state?.pf !== 'sizes') dialog.close();
    if (waitingBack) { waitingBack = false; setTimeout(makePending, 0); }
  });
  $('search').addEventListener('input', draw);
  for (const button of dialog.querySelectorAll('[data-group]')) button.onclick = () => { group = button.dataset.group; refresh(); };
  refresh();
  return refresh;
}
