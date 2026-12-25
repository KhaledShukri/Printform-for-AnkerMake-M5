import { helperBase } from './helper-address.js';
import { initPrintFeedback } from './print-feedback.js';
const preferencesKey = 'printform.m5.printer';
const qualityKey = 'printform.m5.quality';
const qualities = ['auto', 'fast', 'normal', 'fine'];
// What the slicer estimated, plus the cost when the user saved a filament price (Preview page, price per kg).
export function estimateText(estimate, copy, pricePerKg = null) {
  if (!estimate || (estimate.time == null && estimate.grams == null)) return '';
  const parts = [];
  if (estimate.time) parts.push(estimate.time);
  if (estimate.grams != null) parts.push(`${estimate.grams} ${copy.gramsUnit}`);
  if (estimate.grams != null && pricePerKg > 0) parts.push(`≈ ${(estimate.grams / 1000 * pricePerKg).toFixed(3)} ${copy.currency}`);
  return `${copy.estimate}: ${parts.join(' · ')}`;
}
const messages = {
  en: {
    print: 'Print on M5 directly · no download', lid: 'Print lid', setup: 'Set up Wi-Fi printing', change: 'Change printer',
    power: 'Turn on the M5 and connect it to Wi-Fi.',
    connect: 'On the Windows PC or Mac next to the printer, run Install everything once, then press Sign in to Anker below. Then print from this website on that computer (allow the browser to reach it) or from the Desktop shortcut “Printform (local)”.',
    siteNoHelper: 'No print helper answered on this computer, so nothing was sent. On the computer next to the M5 (not a phone): run Install everything (run it again if you installed it before, to update it), then allow this website to reach your local network when the browser asks. Or press Download STL and use eufyMake Studio.',
    select: 'Find and select your registered M5. Printform will remember it on this computer.',
    find: 'Find printers', save: 'Save and check fit', saveOnly: 'Save printer', close: 'Close',
    searching: 'Looking for registered M5 printers…', none: 'No M5 is registered yet. Press Sign in to Anker, then Find printers.',
    signin: 'Sign in to Anker', signinOpened: 'A window opened on this computer. Type your Anker email, password and country code (KW) there. When it says Finished import, close it and press Find printers. Printform does not see or keep your password.',
    signinFailed: 'The sign-in window could not be opened. On the computer next to the M5, run Install everything again, then try again.',
    offline: 'The M5 did not answer on the network, so nothing was sent. Check that it is on, on the same Wi-Fi as this computer, that AnkerMake / eufyMake Studio is closed, and that Windows allows Python on the network. Then press Print again.',
    firstlayer: 'The model touches the bed only at a point or an edge, so it cannot be printed this way. Turn it so a flat face is down. Nothing was sent.',
    supports: 'Automatic supports were added: break them off after printing.',
    setupMissing: 'This page on the internet cannot reach your printer. On the computer next to the M5, run Install everything once, then open the Desktop shortcut “Printform (local)” and press Print there: no file to download. Or press Download STL and print it from eufyMake Studio.',
    helperDown: 'The local print helper stopped answering. Start print-local.py again and reopen Printform from it. Nothing was sent to the printer.',
    ankerMissing: 'The print helper is running but could not read your printers: ankerctl is missing or not working, or no M5 is registered in it. Run Install everything (it installs ankerctl), press Sign in to Anker, then try again.',
    prepareOnly: 'This local Printform runs in preview mode: it slices and shows the layers, but sending to the printer is switched off. Nothing was sent. To print, press Download STL and use eufyMake Studio, or start print-local.py with --ankerctl (README, Direct printing).',
    readFailed: 'The helper could not read your printers just now (ankerctl did not answer). Nothing was sent. Turn on the M5 and try again.',
    settings: 'The slicing settings or the printer profile changed since the layers were shown. Press Check local slicer, slice again and review. Nothing was sent.',
    sending: 'Preparing and sending the print job…', accepted: 'Job sent. Check the printer display for print status.',
    approve: 'Approve this design before printing.', printer: 'The saved printer is unavailable: the M5 is off or not on the same Wi-Fi, or it is no longer registered in ankerctl. Turn it on, then open printer setup and choose it again.',
    slice: 'The model could not be sliced: PrusaSlicer was not found or failed, or the M5 profile / filament settings are wrong. Check that PrusaSlicer is installed (Install everything card) and the --slicer and --profile paths the helper was started with.',
    busy: 'A print job is already being prepared.',
    model: 'The model is not a closed solid (open, empty or inconsistent mesh), so it cannot be sliced safely. Fix the model and try again. Nothing was sent.',
    request: 'The helper did not accept this request (wrong size or format). Reload Printform from the helper and try again. Nothing was sent.',
    origin: 'The helper refused this page. Open Printform from the helper address (http://127.0.0.1) and try again. Nothing was sent.',
    checking: 'Slicing and checking the space used by the print…', cancelled: 'Print cancelled.',
    footprint: 'Could not verify the printable area. Check the M5 profile and use linear, millimeter G-code.',
    expired: 'The print check expired or the model changed. Check again before printing.',
    bed: 'The sliced job exceeds the print volume. Nothing was sent.',
    sides: ['left', 'right', 'front', 'back'],
    fit: 'The sliced job fits on the M5, including any supports and brim.',
    travel: 'Warning: a head move without extrusion goes outside the M5 volume. You can still print; watch the printer or check the profile first.',
    area: 'Area used on the bed', send: 'Confirm print', cancel: 'Cancel',
    unknown: 'Could not confirm delivery. Check the printer before trying again.',
    qualityLabel: 'Print quality', estimate: 'Slicer estimate', gramsUnit: 'g of filament', currency: 'KWD',
    qualityNames: { auto: 'Automatic', fast: 'Fast · 0.28 mm layers', normal: 'Normal · profile layers', fine: 'Fine · 0.12 mm layers, tree supports' },
    qualityUsed: { fast: 'Fast', normal: 'Normal', fine: 'Fine' },
    qualityHint: 'Automatic = Fine for realistic shapes, photos and imported models, Normal for the rest. Changing it slices again.',
  },
  ar: {
    print: 'اطبع على M5 على طول · من غير تنزيل', lid: 'اطبع الغطاء', setup: 'إعداد الطباعة عبر الواي فاي', change: 'غيّر الطابعة',
    power: 'شغّل طابعة M5 ووصّلها بالواي فاي.',
    connect: 'على ويندوز أو الماك اللي جنب الطابعة، شغّل «ثبّت كل حاجة» مرة واحدة، وبعدين دوس «سجّل دخول Anker» تحت. بعدها اطبع من الموقع ده على نفس الكمبيوتر (اسمح للمتصفح يوصل له) أو من اختصار «Printform (local)» على سطح المكتب.',
    siteNoHelper: 'مفيش مساعد طباعة ردّ على الكمبيوتر ده، فما اتبعتش حاجة. على الكمبيوتر اللي جنب الـM5 (مش الموبايل): شغّل «ثبّت كل حاجة» (ولو متثبّت من قبل شغّله تاني عشان يتحدّث)، واسمح للموقع يوصل لشبكتك المحلية لما المتصفح يسألك. أو اضغط Download STL واستخدم eufyMake Studio.',
    select: 'ابحث عن طابعة M5 المسجّلة واختارها. Printform هيفتكرها على الكمبيوتر ده.',
    find: 'ابحث عن الطابعات', save: 'احفظ وافحص المساحة', saveOnly: 'احفظ الطابعة', close: 'إغلاق',
    searching: 'جاري البحث عن طابعات M5 المسجّلة…', none: 'لسه مفيش طابعة M5 مسجّلة. دوس «سجّل دخول Anker» وبعدين «ابحث عن الطابعات».',
    signin: 'سجّل دخول Anker', signinOpened: 'اتفتحت نافذة على الكمبيوتر ده. اكتب فيها إيميل Anker والباسورد وكود البلد (KW). لما تقول Finished import اقفلها ودوس «ابحث عن الطابعات». Printform ما بيشوفش الباسورد ولا بيحفظه.',
    signinFailed: 'نافذة الدخول ما اتفتحتش. على الكمبيوتر اللي جنب الـM5 شغّل «ثبّت كل حاجة» تاني وجرّب.',
    offline: 'الـM5 ما ردّتش على الشبكة، فما اتبعتش حاجة. اتأكد إنها شغالة وعلى نفس واي فاي الكمبيوتر، وإن برنامج AnkerMake / eufyMake مقفول، وإن ويندوز سامح لـPython بالشبكة. وبعدين دوس «اطبع» تاني.',
    firstlayer: 'الموديل لامس السطح بنقطة أو حافة بس، فمينفعش يتطبع كده. لفّه بحيث يبقى وش مسطّح لتحت. لم يُرسل أي شيء.',
    supports: 'اتضافت دعامات أوتوماتيك: كسّرها وشيلها بعد الطباعة.',
    setupMissing: 'الصفحة اللي على النت ما تقدرش توصل لطابعتك. على الكمبيوتر اللي جنب الـM5 شغّل «ثبّت كل حاجة» مرة واحدة، وبعدين افتح اختصار «Printform (local)» من سطح المكتب واضغط «اطبع» من هناك: من غير ما تنزّل ملف. أو اضغط Download STL واطبعه من eufyMake Studio.',
    helperDown: 'مساعد الطباعة المحلي وقف عن الرد. شغّل print-local.py تاني وافتح Printform منه. لم يُرسل أي شيء للطابعة.',
    ankerMissing: 'مساعد الطباعة شغّال لكنه ما قدرش يقرأ الطابعات: ankerctl ناقص أو مش شغّال، أو مفيش M5 مسجّلة فيه. شغّل «ثبّت كل حاجة» (بيثبّت ankerctl)، ودوس «سجّل دخول Anker»، وجرّب تاني.',
    prepareOnly: 'نسخة Printform المحلية دي شغالة في وضع المعاينة: بتقطّع وتعرض الطبقات، لكن الإرسال للطابعة مقفول. لم يُرسل أي شيء. للطباعة اضغط Download STL واطبع من eufyMake Studio، أو شغّل print-local.py ومعاه --ankerctl (قسم Direct printing في الـREADME).',
    readFailed: 'المساعد ما قدرش يقرأ الطابعات دلوقتي (ankerctl ما ردّش). لم يُرسل أي شيء. شغّل الـM5 وجرّب تاني.',
    settings: 'إعدادات التقطيع أو ملف الطابعة اتغيّروا بعد ما الطبقات اتعرضت. اضغط «فحص السلايسر المحلي» وقطّع تاني وراجع. لم يُرسل أي شيء.',
    sending: 'جاري تجهيز مهمة الطباعة وإرسالها…', accepted: 'تم إرسال المهمة. تابع حالة الطباعة على شاشة الطابعة.',
    approve: 'اعتمد التصميم قبل الطباعة.', printer: 'الطابعة المحفوظة غير متاحة: الـM5 مطفية أو مش على نفس الواي فاي، أو اتشالت من ankerctl. شغّلها وبعدين افتح إعداد الطابعة واختارها تاني.',
    slice: 'تعذّر تقطيع التصميم: PrusaSlicer مش موجود أو فشل، أو ملف إعدادات M5 والخامة غلط. اتأكد إن PrusaSlicer متثبّت (كارت «ثبّت كل حاجة») ومسارات --slicer و--profile اللي شغّلت بيها المساعد.',
    busy: 'فيه مهمة طباعة قيد التجهيز.',
    model: 'الموديل مش جسم مقفول (شبكة مفتوحة أو فاضية أو متناقضة) فمينفعش يتقطّع بأمان. صلّح الموديل وجرّب تاني. لم يُرسل أي شيء.',
    request: 'المساعد ما قبلش الطلب (حجم أو صيغة غلط). افتح Printform من المساعد تاني وجرّب. لم يُرسل أي شيء.',
    origin: 'المساعد رفض الصفحة دي. افتح Printform من عنوان المساعد (http://127.0.0.1) وجرّب تاني. لم يُرسل أي شيء.',
    checking: 'جاري التقطيع وحساب المساحة على السطح…', cancelled: 'تم إلغاء الطباعة.',
    footprint: 'تعذّر التحقق من المساحة. راجع ملف M5 واستخدم مسارات خطية بالملليمتر.',
    expired: 'الفحص انتهت مدته أو التصميم اتغيّر. افحصه تاني قبل الطباعة.',
    bed: 'مسارات الطباعة خارجة عن حدود الطابعة. لم تُرسل المهمة.',
    sides: ['الشمال', 'اليمين', 'الأمام', 'الخلف'],
    fit: 'المهمة بعد التقطيع جوّه حدود M5، بما فيها الدعامات وحافة التثبيت لو موجودين.',
    travel: 'تنبيه: فيه حركة لرأس الطابعة من غير بثق خارج حدود الـM5. تقدر تطبع، بس تابع الطابعة أو راجع البروفايل الأول.',
    area: 'المساحة المستخدمة على السطح', send: 'أكد الطباعة', cancel: 'إلغاء',
    unknown: 'تعذّر تأكيد الإرسال. راجع شاشة الطابعة قبل المحاولة مرة تانية.',
    qualityLabel: 'جودة الطباعة', estimate: 'تقدير السلايسر', gramsUnit: 'جرام فلامنت', currency: 'د.ك',
    qualityNames: { auto: 'تلقائي', fast: 'سريع · طبقة 0.28 مم', normal: 'عادي · طبقة البروفايل', fine: 'دقيق · طبقة 0.12 مم ودعامات شجرة' },
    qualityUsed: { fast: 'سريع', normal: 'عادي', fine: 'دقيق' },
    qualityHint: 'تلقائي = دقيق للأشكال الواقعية والصور والملفات الجاهزة، وعادي للباقي. لو غيّرته بيتقطّع تاني.',
  },
};

export function initDirectPrint({ getLanguage, getModel, getContext = () => 'design', getHeaders = () => ({}), onStatus = () => {} }) {
  const dialog = document.getElementById('m5-setup');
  const button = document.getElementById('m5-print');
  const lidButton = document.getElementById('m5-print-lid');
  const change = document.getElementById('m5-change');
  const find = document.getElementById('m5-find');
  const signin = document.getElementById('m5-signin');
  const save = document.getElementById('m5-save');
  const select = document.getElementById('m5-printers');
  const status = document.getElementById('m5-status');
  const setupStatus = document.getElementById('m5-setup-status');
  const confirm = document.createElement('dialog');
  confirm.id = 'm5-confirm';
  const form = document.createElement('form');
  form.method = 'dialog';
  const summary = document.createElement('p');
  summary.id = 'm5-fit-summary';
  confirm.setAttribute('aria-labelledby', summary.id);
  const bedView = document.createElement('div');
  bedView.className = 'm5-bed-view';
  bedView.setAttribute('aria-hidden', 'true');
  const bedBounds = document.createElement('div');
  bedView.append(bedBounds);
  const cancel = document.createElement('button');
  const send = document.createElement('button');
  cancel.value = 'cancel';
  send.value = 'send';
  send.className = 'primary';
  cancel.autofocus = true;
  const qualityRow = document.createElement('label');
  qualityRow.className = 'm5-quality';
  const qualityName = document.createElement('span');
  const qualitySelect = document.createElement('select');
  qualitySelect.id = 'm5-quality';
  for (const value of qualities) qualitySelect.add(new Option(value, value));
  const qualityHint = document.createElement('small');
  qualityRow.append(qualityName, qualitySelect, qualityHint);
  const estimateLine = document.createElement('p');
  estimateLine.id = 'm5-estimate';
  estimateLine.className = 'm5-estimate';
  form.append(summary, qualityRow, estimateLine, bedView, cancel, send);
  confirm.append(form);
  dialog.after(confirm);
  const feedback = initPrintFeedback({ getLanguage });
  const base = helperBase();
  const local = base !== null;
  const unreachable = base ? 'siteNoHelper' : 'helperDown';
  let printer = '';
  try { printer = localStorage.getItem(preferencesKey) || ''; } catch {}
  let quality = 'auto';
  try { quality = qualities.includes(localStorage.getItem(qualityKey)) ? localStorage.getItem(qualityKey) : 'auto'; } catch {}
  const pricePerKg = () => { try { const n = Number(localStorage.getItem('printform.filament.price')); return n > 0 ? n : null; } catch { return null; } };
  let pendingPart = 'body';
  let pendingSource = null; // a panel that shares a workspace (Customization tools) names itself
  let busy = false;
  let scanning = false;
  let message = '';
  let messageContext = '';
  let setupMessage = '';
  let failedArea = null;

  function refresh() {
    feedback.refresh();
    const copy = messages[getLanguage()];
    for (const element of document.querySelectorAll('[data-m5]')) {
      element.textContent = copy[element.dataset.m5];
    }
    button.disabled = busy || !getModel('body');
    lidButton.hidden = !getModel('lid');
    lidButton.disabled = busy;
    change.hidden = !printer;
    change.disabled = busy;
    find.hidden = !local;
    find.disabled = scanning || busy;
    signin.hidden = !local;
    signin.disabled = scanning || busy;
    save.textContent = pendingPart ? copy.save : copy.saveOnly;
    save.disabled = scanning || busy || !select.value;
    const sides = failedArea?.over.flatMap((extra,i)=>extra>0?[`${copy.sides[i]}: ${extra} mm`]:[]) ?? [];
    const detail = message === 'bed' && sides.length ? ' ' + sides.join(' · ') : '';
    const display = (copy[message] || '') + detail;
    status.textContent = messageContext === getContext() ? display : '';
    setupStatus.textContent = copy[setupMessage] || '';
    onStatus({busy,text:display,context:messageContext});
  }

  async function scan() {
    select.replaceChildren();
    scanning = true;
    setupMessage = 'searching';
    refresh();
    try {
      const response = await fetch(base + '/api/m5/printers');
      if (!response.ok) {
        const answer = await response.json().catch(() => ({}));
        throw new Error(answer.error === 'prepare_only' ? 'prepareOnly' : 'ankerMissing');
      }
      const { printers } = await response.json();
      for (const item of printers) select.add(new Option(item.name, item.id));
      if (printers.some(item => item.id === printer)) select.value = printer;
      setupMessage = printers.length ? '' : 'none';
    } catch (error) {
      setupMessage = error instanceof TypeError ? unreachable : error.message === 'prepareOnly' ? 'prepareOnly' : 'ankerMissing';
    } finally {
      scanning = false;
      select.hidden = !select.options.length;
      save.hidden = select.hidden;
      refresh();
    }
  }

  function setup(part, source = null) {
    pendingPart = part;
    pendingSource = source;
    setupMessage = local ? '' : 'setupMissing';
    dialog.showModal();
    refresh();
    if (local) void scan();
  }

  async function print(part, source = null) {
    if (busy) return;
    messageContext = source || getContext();
    const model = getModel(part, source);
    if (!model) {
      message = 'approve';
      refresh();
      return;
    }
    if (!local || !printer) {
      setup(part, source);
      return;
    }
    busy = true;
    message = 'checking';
    refresh();
    const selected = printer;
    const context = messageContext;
    const hints = { ...getHeaders(context) };
    // A realistic or detailed model gets Fine when the quality is Automatic (owner request 10 Dec 2026).
    const detailed = hints['X-Printform-Detail'] === '1';
    delete hints['X-Printform-Detail'];
    const used = quality === 'auto' ? (detailed ? 'fine' : 'normal') : quality;
    const headers = { 'Content-Type': 'model/stl', 'X-Printform-Printer': selected, 'X-Printform-Quality': used, ...hints };
    let sending = false;
    let again = false;
    try {
      const body = model();
      const check = await fetch(base + '/api/m5/check-print', {method:'POST',headers,body});
      const checked = await check.json();
      if (!check.ok || !checked.token || !checked.area?.fits) {
        failedArea = checked.area;
        message = checked.error === 'prepare_only' ? 'prepareOnly' : checked.error === 'setup' ? 'readFailed' : ['printer','slice','busy','bed','footprint','model','request','origin','settings','firstlayer'].includes(checked.error) ? checked.error : 'footprint';
        return;
      }
      const copy = messages[getLanguage()];
      summary.textContent = `${copy.fit} ${copy.area}: ${checked.area.width} × ${checked.area.depth} mm.${checked.area.travel ? ' ' + copy.travel : ''}${checked.area.supports ? ' ' + copy.supports : ''}`;
      // Import prints with the layer, infill and supports chosen in its own panel, so the quality choice is not shown there.
      qualityRow.hidden = 'X-Printform-Layer' in hints;
      qualityName.textContent = copy.qualityLabel;
      for (const option of qualitySelect.options) option.textContent = option.value === 'auto' ? `${copy.qualityNames.auto} (${copy.qualityUsed[used]})` : copy.qualityNames[option.value];
      qualitySelect.value = quality;
      qualityHint.textContent = copy.qualityHint;
      estimateLine.textContent = estimateText(checked.estimate, copy, pricePerKg());
      estimateLine.hidden = !estimateLine.textContent;
      for (const [index, property] of ['left','top','width','height'].entries()) {
        bedBounds.style[property] = `${checked.area.box[index]*100}%`;
      }
      cancel.textContent = copy.cancel;
      send.textContent = copy.send;
      confirm.returnValue = 'cancel';
      const closed = new Promise(resolve=>confirm.addEventListener('close', resolve, {once:true}));
      confirm.showModal();
      await closed;
      if (confirm.returnValue === 'again') {
        again = true;                       // another quality was chosen: slice and check again with it
        return;
      }
      if (confirm.returnValue !== 'send') {
        message = 'cancelled';
        return;
      }
      const current = (source || context === getContext()) && printer === selected ? getModel(part, source)?.() : null;
      const bytes = new Uint8Array(body);
      const updated = current && new Uint8Array(current);
      if (!updated || bytes.length !== updated.length || !bytes.every((byte,index)=>byte===updated[index])) {
        message = 'expired';
        return;
      }
      message = 'sending';
      refresh();
      sending = true;
      const response = await fetch(base + '/api/m5/print', {
        method:'POST', headers:{...headers,'X-Printform-Confirmation':checked.token}, body,
      });
      const result = await response.json();
      if (!response.ok || !result.accepted) {
        message = result.error === 'prepare_only' ? 'prepareOnly' : result.error === 'setup' ? 'readFailed' : ['printer', 'slice', 'busy', 'expired', 'model', 'request', 'origin', 'offline'].includes(result.error) ? result.error : 'unknown';
      } else {
        message = 'accepted';
        feedback.ask({ quality: used });
      }
    } catch (error) {
      // A network failure means the helper itself stopped; anything else is a bad answer.
      message = sending ? 'unknown' : error instanceof TypeError ? unreachable : 'footprint';
    } finally {
      busy = false;
      refresh();
      if (again) void print(part, source);
    }
  }

  qualitySelect.addEventListener('change', () => {
    quality = qualities.includes(qualitySelect.value) ? qualitySelect.value : 'auto';
    try { localStorage.setItem(qualityKey, quality); } catch {}
    confirm.close('again');
  });
  button.addEventListener('click', () => void print('body'));
  lidButton.addEventListener('click', () => void print('lid'));
  change.addEventListener('click', () => setup(null));
  find.addEventListener('click', () => void scan());
  signin.addEventListener('click', async () => {
    try {
      const response = await fetch(base + '/api/m5/login', { method: 'POST' });
      setupMessage = response.ok ? 'signinOpened' : 'signinFailed';
    } catch {
      setupMessage = unreachable;
    }
    refresh();
  });
  select.addEventListener('change', refresh);
  save.addEventListener('click', () => {
    if (!select.value) return;
    printer = select.value;
    try { localStorage.setItem(preferencesKey, printer); } catch {}
    dialog.close();
    if (pendingPart) void print(pendingPart, pendingSource);
    else {
      message = '';
      refresh();
    }
  });
  refresh.print = (part, source) => print(part, source);
  refresh.clearStatus = () => { if (!busy) message = ''; refresh(); };
  return refresh;
}
