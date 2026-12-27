// Total visits of the public page. Only a number is stored by the counter: no address, no name, no id.
// Counted once per browser per day. Local copies of Printform never call it.
const url = 'https://printform-counter.pages.dev/api/visits';
const dayKey = 'printform.visit.day';
const badges = [...document.querySelectorAll('[data-visits]')];
let total = null;

function render() {
  const arabic = document.documentElement.lang === 'ar';
  for (const badge of badges) {
    badge.hidden = total === null;
    if (total === null) continue;
    badge.dir = arabic ? 'rtl' : 'ltr';
    badge.textContent = `${arabic ? 'الزيارات' : 'Visits'}: ${new Intl.NumberFormat(arabic ? 'ar-EG' : 'en').format(total)}`;
  }
}

async function load() {
  const day = new Date().toISOString().slice(0, 10);
  let first = false;
  try { first = localStorage.getItem(dayKey) !== day; } catch {}
  try {
    const response = await fetch(url, { method: first ? 'POST' : 'GET', cache: 'no-store' });
    if (!response.ok) return;
    const result = await response.json();
    if (!Number.isSafeInteger(result.total) || result.total < 1) return;
    total = result.total;
    if (first) localStorage.setItem(dayKey, day);
  } catch { return; }
  render();
}

if (badges.length && location.hostname === 'khaledshukri.github.io') {
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  void load();
}
