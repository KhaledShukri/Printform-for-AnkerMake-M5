// "How did it print?": after a job is sent, a small card asks for the result once the print is done.
// The answers stay in this browser only (last 50) and each answer shows one practical tip.
export const FEEDBACK_KEY = 'printform.print.feedback';
export const RESULTS = ['good', 'strings', 'bed', 'tight', 'loose', 'failed'];

const text = {
  en: {
    ask: 'How did it print? Answer when the print is finished.', later: 'Later', thanks: 'Saved in this browser.',
    names: { good: 'Good', strings: 'Thin strings', bed: 'Came off the bed', tight: 'Parts too tight', loose: 'Parts too loose', failed: 'Failed' },
    tips: {
      good: 'Great. Use the same quality next time.',
      strings: 'Dry the filament or lower the nozzle temperature by 5 °C in eufyMake Studio.',
      bed: 'Clean the bed with alcohol, and print with a brim for tall or small-footprint models.',
      tight: 'Raise the fit clearance (Fit setting) by 0.05–0.1 mm and print again. The tolerance test shows the best value.',
      loose: 'Lower the fit clearance (Fit setting) by 0.05 mm and print again.',
      failed: 'Print the calibration cube first. If it fails too, check the bed level and the filament.',
    },
    summary: (good, all) => `Your prints: ${good} good of ${all}.`,
  },
  ar: {
    ask: 'الطباعة طلعت إزاي؟ جاوب لما تخلص.', later: 'بعدين', thanks: 'اتحفظ في المتصفح ده.',
    names: { good: 'كويسة', strings: 'خيوط رفيعة', bed: 'اتشالت من السطح', tight: 'القطع ضيقة', loose: 'القطع واسعة', failed: 'فشلت' },
    tips: {
      good: 'ممتاز. استخدم نفس الجودة المرة الجاية.',
      strings: 'نشّف الفلامنت أو قلّل حرارة الفوهة 5 درجات في eufyMake Studio.',
      bed: 'نضّف السطح بالكحول، واطبع بحافة تثبيت (brim) للأشكال الطويلة أو اللي قاعدتها صغيرة.',
      tight: 'زوّد خلوص التركيب (إعداد التركيب) 0.05 إلى 0.1 مم واطبع تاني. اختبار التفاوت بيوريك أحسن قيمة.',
      loose: 'قلّل خلوص التركيب (إعداد التركيب) 0.05 مم واطبع تاني.',
      failed: 'اطبع مكعب المعايرة الأول. لو فشل هو كمان، راجع ضبط السطح والفلامنت.',
    },
    summary: (good, all) => `طباعاتك: ${good} كويسة من ${all}.`,
  },
};

export function readFeedback(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage.getItem(FEEDBACK_KEY) || '[]');
    return Array.isArray(list) ? list.filter(item => RESULTS.includes(item?.result)) : [];
  } catch { return []; }
}

export function saveFeedback(entry, storage = globalThis.localStorage) {
  if (!RESULTS.includes(entry.result)) throw new Error('unknown result');
  const list = [...readFeedback(storage), { time: entry.time ?? Date.now(), result: entry.result, quality: entry.quality ?? null, kind: entry.kind ?? null }].slice(-50);
  try { storage.setItem(FEEDBACK_KEY, JSON.stringify(list)); } catch {}
  return list;
}

export function feedbackTip(result, lang = 'en') {
  return text[lang === 'ar' ? 'ar' : 'en'].tips[result] || '';
}

export function initPrintFeedback({ getLanguage }) {
  const card = document.createElement('aside');
  card.id = 'print-feedback';
  card.className = 'print-feedback';
  card.hidden = true;
  card.setAttribute('role', 'region');
  const question = document.createElement('p');
  const buttons = document.createElement('div');
  buttons.className = 'print-feedback-buttons';
  for (const result of RESULTS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.result = result;
    buttons.append(button);
  }
  const later = document.createElement('button');
  later.type = 'button';
  later.className = 'print-feedback-later';
  const answer = document.createElement('p');
  answer.className = 'print-feedback-answer';
  answer.setAttribute('role', 'status');
  card.append(question, buttons, answer, later);
  document.body.append(card);
  let job = null;

  function refresh() {
    const lang = getLanguage(), t = text[lang === 'ar' ? 'ar' : 'en'];
    card.dir = lang === 'ar' ? 'rtl' : 'ltr';
    card.setAttribute('aria-label', t.ask);
    question.textContent = t.ask;
    later.textContent = t.later;
    for (const button of buttons.children) button.textContent = t.names[button.dataset.result];
  }
  buttons.addEventListener('click', event => {
    const button = event.target.closest('[data-result]');
    if (!button || !job) return;
    const lang = getLanguage(), t = text[lang === 'ar' ? 'ar' : 'en'];
    const list = saveFeedback({ ...job, result: button.dataset.result });
    job = null;
    buttons.hidden = true;
    answer.textContent = `${t.thanks} ${feedbackTip(button.dataset.result, lang)} ${t.summary(list.filter(item => item.result === 'good').length, list.length)}`;
  });
  later.addEventListener('click', () => { card.hidden = true; job = null; });
  return {
    refresh,
    // Called once a job was accepted by the printer.
    ask(details = {}) {
      job = { quality: details.quality ?? null, kind: details.kind ?? null };
      buttons.hidden = false;
      answer.textContent = '';
      refresh();
      card.hidden = false;
    },
  };
}
