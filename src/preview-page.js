// A "Preview" choice beside every Print button: a full-screen view of the approved model, with direct printing and download.
import { meshPreview } from './mesh-preview.js';

const text = {
  en: { open: 'Preview', openLid: 'Preview lid', title: 'Preview before printing', size: 'Size (mm)', print: 'Print on M5 directly · no download', download: 'Download STL', back: '← Back', note: 'Drag to turn the model, scroll or pinch to zoom. Printing still asks you to confirm.', noView: '3D view is not available on this device. You can still print or download.' },
  ar: { open: 'معاينة', openLid: 'معاينة الغطاء', title: 'معاينة قبل الطباعة', size: 'المقاس (مم)', print: 'اطبع على M5 على طول · من غير تنزيل', download: 'تنزيل STL', back: '→ رجوع', note: 'اسحب علشان تلف المجسّم، وقرّب بالعجلة أو بصوابعك. الطباعة لسه هتطلب منك تأكيد.', noView: 'العرض ثلاثي الأبعاد مش متاح على الجهاز ده. تقدر تطبع أو تنزّل عادي.' },
};
// Every Print button in the studio; each one gets a Preview button before it.
export const printButtons = ['m5-print', 'm5-print-lid', 'description-print', 'description-print-lid', 'engineering-print', 'ai-print', 'custom-print', 'photo-print', 'import-print'];

export function facesFromSTL(buffer) {
  const view = new DataView(buffer);
  return Array.from({ length: view.getUint32(80, true) }, (_, i) =>
    [0, 1, 2].map(v => [0, 1, 2].map(axis => view.getFloat32(84 + i * 50 + 12 + v * 12 + axis * 4, true))));
}

export function initPreviewPage({ getLanguage, getModel, getContext, onPrint }) {
  const dialog = document.createElement('dialog');
  dialog.id = 'preview-page';
  dialog.setAttribute('aria-labelledby', 'preview-page-title');
  dialog.innerHTML = `<div class="preview-inner"><button type="button" id="preview-page-back"></button>
    <h2 id="preview-page-title" tabindex="-1"></h2><div id="preview-page-canvas"></div><p id="preview-page-size"></p><p id="preview-page-note"></p>
    <div class="preview-page-actions"><button type="button" class="primary" id="preview-page-print"></button><button type="button" id="preview-page-download"></button></div></div>`;
  document.body.append(dialog);
  const $ = id => dialog.querySelector('#preview-page-' + id);
  let viewer = null, current = null;

  function show(part, source) {
    const model = getModel(part, source);
    if (!model) return;
    const bytes = model(), faces = facesFromSTL(bytes), t = text[getLanguage()];
    current = { part, source, bytes, name: source || getContext() };
    dialog.dir = getLanguage() === 'ar' ? 'rtl' : 'ltr';
    for (const id of ['title', 'back', 'print', 'download', 'note']) $(id).textContent = t[id];
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const face of faces) for (const point of face) for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], point[axis]);
      high[axis] = Math.max(high[axis], point[axis]);
    }
    const size = document.createElement('bdi');
    size.dir = 'ltr';
    size.textContent = high.map((value, axis) => (value - low[axis]).toFixed(2)).join(' × ');
    $('size').replaceChildren(t.size + ': ', size);
    dialog.showModal();
    try {
      viewer ??= meshPreview($('canvas'));
      viewer.model(faces);
    } catch {
      $('note').textContent = t.noView;
    }
    $('title').focus({ preventScroll: true });
  }

  function mirror() {
    for (const id of printButtons) {
      const print = document.getElementById(id), preview = document.getElementById(id + '-preview');
      if (!print || !preview) continue;
      preview.disabled = print.disabled;
      preview.hidden = print.hidden;
    }
  }
  function refresh() {
    const t = text[getLanguage()];
    for (const id of printButtons) {
      const preview = document.getElementById(id + '-preview');
      if (preview) preview.textContent = id.endsWith('-lid') ? t.openLid : t.open;
    }
    mirror();
  }

  for (const id of printButtons) {
    const print = document.getElementById(id);
    if (!print) continue;
    const preview = document.createElement('button');
    preview.type = 'button';
    preview.id = id + '-preview';
    preview.className = 'secondary preview-open';
    preview.onclick = () => show(id.endsWith('-lid') ? 'lid' : 'body', id.startsWith('custom') ? 'custom' : null);
    print.before(preview);
    new MutationObserver(mirror).observe(print, { attributes: true, attributeFilter: ['disabled', 'hidden'] });
  }
  $('back').onclick = () => dialog.close();
  $('print').onclick = () => { dialog.close(); onPrint(current.part, current.source); };
  $('download').onclick = () => {
    const url = URL.createObjectURL(new Blob([current.bytes], { type: 'model/stl' })), link = document.createElement('a');
    link.href = url;
    link.download = `printform-${current.name}${current.part === 'lid' ? '-lid' : ''}-m5.stl`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  refresh();
  return refresh;
}
