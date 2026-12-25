// The fit clearance box: saved on this browser, applied to box lids and hinges (see setFitClearance in shapes.js).
import { FIT_DEFAULT, FIT_RANGE, fitClearance, setFitClearance } from './shapes.js';
export const FIT_KEY = 'printform.fit.clearance';
try { setFitClearance(localStorage.getItem(FIT_KEY) ?? FIT_DEFAULT); } catch { /* storage blocked: keep the default */ }

const words = {
  en: { label: 'Fit clearance for lids and hinges (mm)', hint: 'Default 0.35. Print the Tolerance test and use the smallest gap whose pin slides in by hand.' },
  ar: { label: 'خلوص التركيب للغطا والمفصلة (مم)', hint: 'الافتراضي 0.35. اطبع «اختبار الخلوص» واستخدم أصغر فتحة الدبوس بيدخل فيها بإيدك.' },
};

export function fitControl(id, onChange) {
  const label = document.createElement('label');
  label.className = 'fit-setting';
  const name = document.createElement('span');
  const input = document.createElement('input');
  const hint = document.createElement('small');
  input.type = 'number'; input.id = id; input.step = '0.05';
  input.min = String(FIT_RANGE[0]); input.max = String(FIT_RANGE[1]); input.value = String(fitClearance());
  input.dir = 'ltr';
  label.append(name, input, hint);
  input.addEventListener('change', () => {
    const value = setFitClearance(input.value);
    input.value = String(value);
    try { localStorage.setItem(FIT_KEY, String(value)); } catch {}
    window.dispatchEvent(new Event('printform-fit'));
    onChange(value);
  });
  window.addEventListener('printform-fit', () => { input.value = String(fitClearance()); });
  return {
    element: label,
    language(lang) { const copy = words[lang] || words.en; name.textContent = copy.label; hint.textContent = copy.hint; },
  };
}
