// Rough filament weight, print time and cost from the model alone, before any slicing (owner request 10 Dec 2026).
// Fitted to two real PrusaSlicer slices with the generated M5 profile (3 walls, 10% infill, 0.2 mm layers):
// realistic apple 60 mm (61 min, 32 g with supports) and rocket 100 mm (59 min, 11 g). The slicer gives the exact
// numbers in the print confirmation; this is only a first idea.
const SHELL = 1.2;          // mm of solid walls and top/bottom under the surface
const INFILL = 0.10;        // the profile's 10% infill
const DENSITY = 1.24;       // PLA, g/cm3
const FLOW = 13;            // mm3 of plastic per second on average
const LAYER_SECONDS = 5.5;  // per 0.2 mm layer: travel, small parts, layer change
export const PRICE_KEY = 'printform.filament.price';

// Volume, surface and height measured once; a uniform scale k changes them as k^3, k^2 and k.
export function measure(faces) {
  let volume = 0, area = 0, low = Infinity, high = -Infinity;
  for (const [a, b, c] of faces) {
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    area += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    for (const p of [a, b, c]) { if (p[2] < low) low = p[2]; if (p[2] > high) high = p[2]; }
  }
  return { volume: Math.abs(volume), area, height: high - low };
}

// `height`: the real height when the model was turned after measuring (Import turns it in 90 degree steps).
export function roughEstimate(measured, k = 1, height = measured.height * k) {
  const volume = measured.volume * k ** 3, area = measured.area * k ** 2;
  if (!(volume > 0) || !(height > 0)) return null;
  const shell = Math.min(volume, area * SHELL);
  const plastic = shell + (volume - shell) * INFILL;
  const grams = plastic * DENSITY / 1000;
  const minutes = (plastic / FLOW + Math.ceil(height / 0.2) * LAYER_SECONDS) / 60;
  return { grams, minutes };
}

export function filamentPrice() {
  try { const n = Number(localStorage.getItem(PRICE_KEY)); return n > 0 ? n : null; } catch { return null; }
}

const words = {
  en: { rough: 'Rough estimate (Normal quality, 10% infill)', g: 'g', h: 'h', min: 'min', currency: 'KWD', exact: 'The print confirmation shows the slicer’s exact numbers.' },
  ar: { rough: 'تقدير تقريبي (جودة عادية، حشو 10%)', g: 'جم', h: 'س', min: 'د', currency: 'د.ك', exact: 'تأكيد الطباعة بيوضح أرقام السلايسر بالظبط.' },
};

export function estimateWords(result, language, price = filamentPrice()) {
  if (!result) return '';
  const copy = words[language] || words.en;
  const total = Math.max(1, Math.round(result.minutes));
  const time = total >= 60 ? `${Math.floor(total / 60)} ${copy.h} ${total % 60} ${copy.min}` : `${total} ${copy.min}`;
  const parts = [`≈ ${result.grams < 10 ? result.grams.toFixed(1) : Math.round(result.grams)} ${copy.g}`, `≈ ${time}`];
  if (price > 0) parts.push(`≈ ${(result.grams / 1000 * price).toFixed(3)} ${copy.currency}`);
  return `${copy.rough}: ${parts.join(' · ')}. ${copy.exact}`;
}

const priceWords = { en: 'Filament price per kg (KWD, optional)', ar: 'سعر كيلو الخيط (د.ك، اختياري)' };

// The estimate line plus the price box. Every block on the page follows the same saved price.
export function estimateBlock(id) {
  const element = document.createElement('div');
  element.className = 'rough-estimate';
  element.hidden = true;
  const text = document.createElement('p');
  text.id = id;
  const label = document.createElement('label');
  const name = document.createElement('span');
  const input = document.createElement('input');
  input.type = 'number'; input.min = '0'; input.max = '1000'; input.step = '0.1'; input.inputMode = 'decimal';
  input.id = id + '-price';
  label.append(name, input);
  element.append(text, label);
  let last = null, language = 'en';
  const draw = () => {
    text.textContent = estimateWords(last, language);
    name.textContent = priceWords[language] || priceWords.en;
    const price = filamentPrice();
    if (document.activeElement !== input) input.value = price ? String(price) : '';
    element.hidden = !last;
  };
  input.addEventListener('input', () => {
    const n = Number(input.value);
    try { if (n > 0 && n <= 1000) localStorage.setItem(PRICE_KEY, String(n)); else localStorage.removeItem(PRICE_KEY); } catch {}
    window.dispatchEvent(new Event('printform-price'));
  });
  window.addEventListener('printform-price', draw);
  return { element, update(result, lang) { last = result; language = lang; draw(); } };
}
