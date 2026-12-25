// "My designs" (owner request 10 Dec 2026): the last descriptions that made a model, kept only in this browser, and a
// link that opens Printform with a description already typed. Nothing is sent anywhere; the link carries the words.
const KEY = 'printform.description.history', MAX = 20, PARAM = 'describe';
const words = {
  en: { title: 'My designs (this browser only)', empty: 'Descriptions that made a model appear here.', use: 'Use', share: 'Copy share link', copied: 'Link copied. Whoever opens it gets this description typed in, ready to Generate.', copyFailed: 'Copy this link:', clear: 'Clear the list', shared: 'A shared description was loaded. Check it, then press Generate.' },
  ar: { title: 'تصميماتي (على المتصفح ده بس)', empty: 'الأوصاف اللي عملت مجسّم بتظهر هنا.', use: 'استخدمه', share: 'انسخ رابط المشاركة', copied: 'اتنسخ الرابط. اللي يفتحه هيلاقي الوصف ده مكتوب وجاهز لـ«ولّد».', copyFailed: 'انسخ الرابط ده:', clear: 'امسح القائمة', shared: 'اتحمّل وصف متشارك. راجعه وبعدين اضغط ولّد.' },
};
const read = () => { try { const list = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(list) ? list.filter(i => typeof i?.text === 'string').slice(0, MAX) : []; } catch { return []; } };
const write = list => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch {} };

export function remember(text, kind) {
  const clean = String(text).trim().slice(0, 500);
  if (!clean) return;
  write([{ text: clean, kind: String(kind || ''), at: new Date().toISOString() }, ...read().filter(i => i.text !== clean)]);
}

export function shareLink(text, base = location.href) {
  const url = new URL(base);
  url.search = ''; url.hash = '';
  url.searchParams.set(PARAM, String(text).trim().slice(0, 500));
  return url.href;
}

export function sharedDescription(search = location.search) {
  const text = new URLSearchParams(search).get(PARAM);
  return text ? text.trim().slice(0, 500) : '';
}

export function myDesigns({ getLanguage, getPrompt, setPrompt }) {
  const box = document.createElement('details');
  box.id = 'description-history';
  box.className = 'my-designs';
  const summary = document.createElement('summary');
  const list = document.createElement('ol');
  const note = document.createElement('p');
  note.className = 'photo-note';
  note.setAttribute('role', 'status');
  const actions = document.createElement('div');
  actions.className = 'my-designs-actions';
  const share = document.createElement('button');
  share.type = 'button'; share.id = 'description-share';
  const clear = document.createElement('button');
  clear.type = 'button'; clear.id = 'description-history-clear';
  actions.append(share, clear);
  box.append(summary, list, actions, note);
  let message = '';
  const t = () => words[getLanguage()] || words.en;
  function draw() {
    const copy = t();
    summary.textContent = copy.title;
    share.textContent = copy.share; clear.textContent = copy.clear;
    share.disabled = !getPrompt().trim();
    const items = read();
    clear.hidden = !items.length;
    list.replaceChildren(...items.map(item => {
      const row = document.createElement('li');
      const use = document.createElement('button');
      use.type = 'button'; use.textContent = copy.use;
      use.addEventListener('click', () => { setPrompt(item.text); message = ''; draw(); });
      const text = document.createElement('span');
      text.dir = 'auto'; text.textContent = item.text;
      const when = document.createElement('small');
      const date = new Date(item.at);
      when.textContent = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(getLanguage() === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      row.append(use, text, when);
      return row;
    }));
    if (!items.length) { const row = document.createElement('li'); row.className = 'my-designs-empty'; row.textContent = copy.empty; list.append(row); }
    note.textContent = message;
  }
  share.addEventListener('click', async () => {
    const link = shareLink(getPrompt());
    try { await navigator.clipboard.writeText(link); message = t().copied; }
    catch { message = `${t().copyFailed} ${link}`; }
    draw();
  });
  clear.addEventListener('click', () => { write([]); message = ''; draw(); });
  return { element: box, refresh: draw, shared() { message = t().shared; box.open = false; draw(); } };
}
