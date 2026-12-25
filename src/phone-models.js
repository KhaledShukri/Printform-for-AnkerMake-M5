// Manufacturer body dimensions in mm: width, height, thickness.
// Foldables use their closed dimensions, including the thicker hinge where specified.
export const phoneFamilies = {
  'iPhone Pro / Pro Max': {
    'iPhone 18 Pro Max': [78, 163.4, 8.75],
    'iPhone 18 Pro': [71.9, 150, 8.75],
    'iPhone 17 Pro Max': [78, 163.4, 8.75],
    'iPhone 17 Pro': [71.9, 150, 8.75],
    'iPhone 16 Pro Max': [77.6, 163, 8.25],
    'iPhone 16 Pro': [71.5, 149.6, 8.25],
    'iPhone 15 Pro Max': [76.7, 159.9, 8.25],
    'iPhone 15 Pro': [70.6, 146.6, 8.25],
    'iPhone 14 Pro Max': [77.6, 160.7, 7.85],
    'iPhone 14 Pro': [71.5, 147.5, 7.85],
    'iPhone 13 Pro Max': [78.1, 160.8, 7.65],
    'iPhone 13 Pro': [71.5, 146.7, 7.65],
    'iPhone 12 Pro Max': [78.1, 160.8, 7.4],
    'iPhone 12 Pro': [71.5, 146.7, 7.4],
    'iPhone 11 Pro Max': [77.8, 158, 8.1],
    'iPhone 11 Pro': [71.4, 144, 8.1],
  },
  'iPhone / Plus / mini': {
    'iPhone 17': [71.5, 149.6, 7.95],
    'iPhone 16 Plus': [77.8, 160.9, 7.8],
    'iPhone 16': [71.6, 147.6, 7.8],
    'iPhone 15 Plus': [77.8, 160.9, 7.8],
    'iPhone 15': [71.6, 147.6, 7.8],
    'iPhone 14 Plus': [78.1, 160.8, 7.8],
    'iPhone 14': [71.5, 146.7, 7.8],
    'iPhone 13 mini': [64.2, 131.5, 7.65],
    'iPhone 13': [71.5, 146.7, 7.65],
    'iPhone 12 mini': [64.2, 131.5, 7.4],
    'iPhone 12': [71.5, 146.7, 7.4],
    'iPhone 11': [75.7, 150.9, 8.3],
  },
  'iPhone SE / e': {
    'iPhone 17e': [71.5, 146.7, 7.8],
    'iPhone 16e': [71.5, 146.7, 7.8],
    'iPhone SE (3rd generation)': [67.3, 138.4, 7.3],
    'iPhone SE (2nd generation)': [67.3, 138.4, 7.3],
    'iPhone SE (1st generation)': [58.6, 123.8, 7.6],
  },
  'iPhone Air': { 'iPhone Air': [74.7, 156.2, 5.64] },
  'iPhone Duo': { 'iPhone Duo': [84.1, 117.8, 11.3] },
  'iPhone X / XS / XR': {
    'iPhone XS Max': [77.4, 157.5, 7.7],
    'iPhone XS': [70.9, 143.6, 7.7],
    'iPhone XR': [75.7, 150.9, 8.3],
    'iPhone X': [70.9, 143.6, 7.7],
  },
  'iPhone 3G–8': {
    'iPhone 8 Plus': [78.1, 158.4, 7.5],
    'iPhone 8': [67.3, 138.4, 7.3],
    'iPhone 7 Plus': [77.9, 158.2, 7.3],
    'iPhone 7': [67.1, 138.3, 7.1],
    'iPhone 6s Plus': [77.9, 158.2, 7.3],
    'iPhone 6s': [67.1, 138.3, 7.1],
    'iPhone 6 Plus': [77.8, 158.1, 7.1],
    'iPhone 6': [67, 138.1, 6.9],
    'iPhone 5s': [58.6, 123.8, 7.6],
    'iPhone 5c': [59.2, 124.4, 8.97],
    'iPhone 5': [58.6, 123.8, 7.6],
    'iPhone 4s': [58.6, 115.2, 9.3],
    'iPhone 4': [58.6, 115.2, 9.3],
    'iPhone 3GS': [62.1, 115.5, 12.3],
    'iPhone 3G': [62.1, 115.5, 12.3],
  },
  'Galaxy S': {
    'Galaxy S26 Ultra': [78.1, 163.6, 7.9],
    'Galaxy S26+': [75.8, 158.4, 7.3],
    'Galaxy S26': [71.7, 149.6, 7.2],
    'Galaxy S26 FE': [76.9, 161.6, 7.4],
    'Galaxy S25 Ultra': [77.6, 162.8, 8.2],
    'Galaxy S25+': [75.8, 158.4, 7.3],
    'Galaxy S25': [70.5, 146.9, 7.2],
    'Galaxy S25 Edge': [75.6, 158.2, 5.8],
    'Galaxy S25 FE': [76.6, 161.3, 7.4],
    'Galaxy S24 Ultra': [79, 162.3, 8.6],
    'Galaxy S24+': [75.9, 158.5, 7.7],
    'Galaxy S24': [70.6, 147, 7.6],
    'Galaxy S24 FE': [77.3, 162, 8],
    'Galaxy S23 Ultra': [78.1, 163.4, 8.9],
    'Galaxy S23+': [76.2, 157.8, 7.6],
    'Galaxy S23': [70.9, 146.3, 7.6],
    'Galaxy S23 FE': [76.5, 158, 8.2],
    'Galaxy S22 Ultra': [77.9, 163.3, 8.9],
    'Galaxy S22+': [75.8, 157.4, 7.6],
    'Galaxy S22': [70.6, 146, 7.6],
    'Galaxy S21 Ultra': [75.6, 165.1, 8.9],
    'Galaxy S21+ 5G': [75.6, 161.5, 7.8],
    'Galaxy S21 5G': [71.2, 151.7, 7.9],
    'Galaxy S21 FE 5G': [74.5, 155.7, 7.9],
    'Galaxy S20 Ultra 5G': [76, 166.9, 8.8],
    'Galaxy S20+': [73.7, 161.9, 7.8],
    'Galaxy S20': [69.1, 151.7, 7.9],
    'Galaxy S20 FE': [74.5, 159.8, 8.4],
    'Galaxy S10 5G': [77.1, 162.6, 7.94],
    'Galaxy S10+': [74.1, 157.6, 7.8],
    'Galaxy S10': [70.4, 149.9, 7.8],
    'Galaxy S10e': [69.9, 142.2, 7.9],
  },
  'Galaxy Z Fold / TriFold': {
    'Galaxy Z Fold8 Ultra': [72.8, 158.4, 8.9],
    'Galaxy Z Fold8': [81.9, 123.9, 9.7],
    'Galaxy Z TriFold': [75, 159.2, 12.9],
    'Galaxy Z Fold7': [72.8, 158.4, 8.9],
    'Galaxy Z Fold6': [68.1, 153.5, 12.1],
    'Galaxy Z Fold5': [67.1, 154.9, 13.4],
    'Galaxy Z Fold4': [67.1, 155.1, 15.8],
    'Galaxy Z Fold3 5G': [67.1, 158.2, 16],
    'Galaxy Z Fold2': [68, 159.2, 16.8],
    'Galaxy Fold': [62.8, 160.9, 17.1],
  },
  'Galaxy Z Flip': {
    'Galaxy Z Flip8': [75.4, 85.7, 13.1],
    'Galaxy Z Flip7': [75.2, 85.5, 13.7],
    'Galaxy Z Flip7 FE': [71.9, 85.1, 14.9],
    'Galaxy Z Flip6': [71.9, 85.1, 14.9],
    'Galaxy Z Flip5': [71.9, 85.1, 15.1],
    'Galaxy Z Flip4': [71.9, 84.9, 17.1],
    'Galaxy Z Flip3 5G': [72.2, 86.4, 17.1],
  },
  'Galaxy A': {
    'Galaxy A57 5G': [76.8, 161.5, 6.9],
    'Galaxy A37 5G': [78.2, 162.9, 7.4],
    'Galaxy A27 5G': [78.2, 162.4, 7.8],
    'Galaxy A56 5G': [77.5, 162.2, 7.4],
    'Galaxy A36 5G': [78.2, 162.9, 7.4],
    'Galaxy A26 5G': [77.5, 164, 7.7],
    'Galaxy A17 5G': [77.9, 164.4, 7.5],
    'Galaxy A17': [77.9, 164.4, 7.5],
    'Galaxy A55 5G': [77.4, 161.1, 8.2],
    'Galaxy A35 5G': [78, 161.1, 8.2],
    'Galaxy A25 5G': [76.5, 161, 8.3],
    'Galaxy A16 5G': [77.9, 164.4, 7.9],
    'Galaxy A16': [77.9, 164.4, 7.9],
    'Galaxy A15 5G': [76.8, 160.1, 8.4],
    'Galaxy A15': [76.8, 160.1, 8.4],
  },
  'Galaxy Note': {
    'Galaxy Note20 Ultra': [77.2, 164.8, 8.1],
    'Galaxy Note20': [75.2, 161.6, 8.3],
    'Galaxy Note10+': [77.2, 162.3, 7.9],
    'Galaxy Note10': [71.8, 151, 7.9],
  },
  'Galaxy M': {
    'Galaxy M56 5G': [77.3, 162, 7.2],
    'Galaxy M55 5G': [76.5, 163.9, 7.8],
    'Galaxy M44 5G': [78, 167.7, 9.1],
    'Galaxy M36 5G': [77.9, 164.4, 7.7],
    'Galaxy M35 5G': [78.6, 162.3, 9.1],
    'Galaxy M34 5G': [77.2, 161.7, 8.8],
    'Galaxy M15 5G': [76.8, 160.1, 9.3],
  },
  'Galaxy F': {
    'Galaxy F56 5G': [77.3, 162, 7.2],
    'Galaxy F36 5G': [77.9, 164.4, 7.7],
    'Galaxy F17 5G': [77.9, 164.4, 7.5],
  },
  'Galaxy XCover': {
    'Galaxy XCover7 Pro': [79.9, 168.6, 10.2],
    'Galaxy XCover7': [80.1, 169, 10.2],
  },
  'Galaxy J': {
    'Galaxy J7 Prime': [75, 151.7, 8],
    'Galaxy J5 Prime': [69.5, 142.8, 8.1],
  },
  'Samsung W': { 'Samsung W26': [72.8, 158.4, 8.9] },
  'Galaxy C': { 'Galaxy C55 5G': [76.5, 163.9, 7.8] },
  'Galaxy On': {
    'Galaxy On7 Prime': [75, 151.7, 8],
    'Galaxy On7': [77.5, 151.8, 8.2],
  },
  'Galaxy Quantum': { 'Galaxy Quantum5': [77.4, 161.1, 8.2] },
  // https://www.apple.com/ipad/compare/ and Apple Support legacy tech specs.
  'iPad': {
    'iPad (A16)': [179.5, 248.6, 7],
    'iPad (10th generation)': [179.5, 248.6, 7],
    'iPad (9th generation)': [174.1, 250.6, 7.5],
    'iPad (8th generation)': [174.1, 250.6, 7.5],
    'iPad (7th generation)': [174.1, 250.6, 7.5],
    'iPad (6th generation)': [169.5, 240, 7.5],
    'iPad (5th generation)': [169.5, 240, 7.5],
    'iPad (4th generation)': [185.7, 241.2, 9.4],
    'iPad (3rd generation)': [185.7, 241.2, 9.4],
    'iPad (2nd generation)': [185.7, 241.2, 8.8],
    'iPad (1st generation)': [189.7, 242.8, 13.4],
  },
  'iPad Air': {
    'iPad Air 13-inch (M4)': [214.9, 280.6, 6.1],
    'iPad Air 11-inch (M4)': [178.5, 247.6, 6.1],
    'iPad Air 13-inch (M3)': [214.9, 280.6, 6.1],
    'iPad Air 11-inch (M3)': [178.5, 247.6, 6.1],
    'iPad Air 13-inch (M2)': [214.9, 280.6, 6.1],
    'iPad Air 11-inch (M2)': [178.5, 247.6, 6.1],
    'iPad Air (5th generation)': [178.5, 247.6, 6.1],
    'iPad Air (4th generation)': [178.5, 247.6, 6.1],
    'iPad Air (3rd generation)': [174.1, 250.6, 6.1],
    'iPad Air 2': [169.5, 240, 6.1],
    'iPad Air (1st generation)': [169.5, 240, 7.5],
  },
  'iPad mini': {
    'iPad mini (A20 Pro)': [132.6, 195.3, 5.4],
    'iPad mini (A17 Pro)': [134.8, 195.4, 6.3],
    'iPad mini (6th generation)': [134.8, 195.4, 6.3],
    'iPad mini (5th generation)': [134.8, 203.2, 6.1],
    'iPad mini 4': [134.8, 203.2, 6.1],
    'iPad mini 3': [134.7, 200, 7.5],
    'iPad mini 2': [134.7, 200, 7.5],
    'iPad mini (1st generation)': [134.7, 200, 7.2],
  },
  'iPad Pro': {
    'iPad Pro 13-inch (M5)': [215.5, 281.6, 5.1],
    'iPad Pro 11-inch (M5)': [177.5, 249.7, 5.3],
    'iPad Pro 13-inch (M4)': [215.5, 281.6, 5.1],
    'iPad Pro 12.9-inch (6th generation)': [214.9, 280.6, 6.4],
    'iPad Pro 12.9-inch (5th generation)': [214.9, 280.6, 6.4],
    'iPad Pro 12.9-inch (4th generation)': [214.9, 280.6, 5.9],
    'iPad Pro 12.9-inch (3rd generation)': [214.9, 280.6, 5.9],
    'iPad Pro 12.9-inch (2nd generation)': [220.6, 305.7, 6.9],
    'iPad Pro 12.9-inch (1st generation)': [220.6, 305.7, 6.9],
    'iPad Pro 11-inch (M4)': [177.5, 249.7, 5.3],
    'iPad Pro 11-inch (4th generation)': [178.5, 247.6, 5.9],
    'iPad Pro 11-inch (3rd generation)': [178.5, 247.6, 5.9],
    'iPad Pro 11-inch (2nd generation)': [178.5, 247.6, 5.9],
    'iPad Pro 11-inch (1st generation)': [178.5, 247.6, 5.9],
    'iPad Pro 10.5-inch': [174.1, 250.6, 6.1],
    'iPad Pro 9.7-inch': [169.5, 240, 6.1],
  },
  'Other Galaxy': {},
};

export const modelFamilies = new Map(Object.entries(phoneFamilies)
  .flatMap(([family, models]) => Object.keys(models).map(model => [model, family])));
export const phoneModels = Object.assign({}, ...Object.values(phoneFamilies));

export function deviceBrandForFamily(family) {
  if (/^(iPhone|iPad)/.test(family)) return 'Apple';
  if (/^(Galaxy|Samsung|Other Galaxy)/.test(family)) return 'Samsung';
  return null;
}

export function deviceFamiliesForBrand(brand) {
  return Object.keys(phoneFamilies).filter(family => brand === 'all' || deviceBrandForFamily(family) === brand);
}

export function isFoldedModel(model) {
  return /^(?:iPhone Duo|Samsung W\d|Galaxy (?:Fold|Z (?:Fold|Flip|TriFold)))/.test(model);
}

function normalizeNames(text) {
  return text.toLowerCase()
    .replace(/[آأإا]يفون/g, 'iphone')
    .replace(/[آأإا]ي\s*باد/g, 'ipad')
    .replace(/ميني/g, 'mini')
    .replace(/[آأإا]ير/g, 'air')
    .replace(/سامسونج/g, 'samsung')
    .replace(/(?:جالاكسي|جلاكسي|جالكسي|جالاكزى)/g, 'galaxy')
    .replace(/برو\s*ماكس|\bpro[- ]*max\b/g, 'pro max')
    .replace(/برو/g, 'pro')
    .replace(/بلس/g, 'plus')
    .replace(/(?:الترا|[أا]لترا|ألترا)/g, 'ultra')
    .replace(/فولد/g, 'fold')
    .replace(/فليب/g, 'flip')
    .replace(/\biphone(?=se\b|air\b|duo\b|x[rs]?\b)/g, 'iphone ')
    .replace(/\b(iphone|note|fold|flip|xcover|quantum)\s*-?\s*(?=\d)/g, (_, name) => name === 'iphone' ? 'iphone ' : name)
    .replace(/\b([samfcjw])\s+(?=\d)/g, '$1')
    .replace(/\b(\d)\s+(?=e\b)/g, '$1')
    .replace(/[‑–]/g, '-')
    .replace(/\bipad\s*(?=\d)/g, 'ipad ')
    .replace(/(?:ال)?جيل\s*(?=\d)/g, '')
    .replace(/\s*\+\s*/g, ' plus ')
    .replace(/\s+/g, ' ')
    .trim();
}

const aliases = new Map();
for (const model of Object.keys(phoneModels)) {
  const name = normalizeNames(model);
  aliases.set(name, model);
  if (name.startsWith('ipad ')) {
    const unparenthesized = name.replace(/[()]/g, '');
    aliases.set(unparenthesized, model);
    const generation = unparenthesized.replace(/(\d+)(?:st|nd|rd|th) generation$/, '$1');
    aliases.set(generation, model);
  }
  if (name.startsWith('galaxy ')) aliases.set(name.slice(7), model);
  if (name.startsWith('galaxy z ')) aliases.set(name.slice(9), model);
  if (name.startsWith('samsung ')) aliases.set(name.slice(8), model);
}

for (const [alias, model] of [
  ['ipad 11', 'iPad (A16)'],
  ['ipad 11th generation', 'iPad (A16)'],
  ['ipad 11 a16', 'iPad (A16)'],
  ['ipad 11-inch a16', 'iPad (A16)'],
  ['ipad 11 inch a16', 'iPad (A16)'],
  ['iphone se 1', 'iPhone SE (1st generation)'],
  ['iphone se 2', 'iPhone SE (2nd generation)'],
  ['iphone se 3', 'iPhone SE (3rd generation)'],
  ['iphone se 2016', 'iPhone SE (1st generation)'],
  ['iphone se 2020', 'iPhone SE (2nd generation)'],
  ['iphone se 2022', 'iPhone SE (3rd generation)'],
  ['iphone x s', 'iPhone XS'],
  ['iphone x s max', 'iPhone XS Max'],
  ['iphone x r', 'iPhone XR'],
  ['galaxy z fold2 5g', 'Galaxy Z Fold2'],
  ['galaxy note20 ultra 5g', 'Galaxy Note20 Ultra'],
  ['galaxy note20 5g', 'Galaxy Note20'],
  ['galaxy s21 ultra 5g', 'Galaxy S21 Ultra'],
]) {
  aliases.set(alias, model);
  if (alias.startsWith('galaxy ')) aliases.set(alias.slice(7), model);
}

for (const [alias, model] of [...aliases]) {
  if (alias.endsWith(' 5g') && !aliases.has(alias.slice(0, -3))) aliases.set(alias.slice(0, -3), model);
}

const escape = token => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const knownPhone = new RegExp('(?<![a-z0-9])(' + [...aliases.keys()].sort((a, b) => b.length - a.length).map(escape).join('|') + ')(?![a-z0-9])', 'u');
const unnamedPhone = /\b(?:ipad|iphone\s*(?:\d|se\b|air\b|duo\b|x[rs]?\b)|(?:samsung\s+|galaxy\s+)?(?:[samfcjw]\d{1,3}|(?:z\s+)?(?:fold|flip)\d*|(?:note|xcover|on|quantum)\d+))\b/u;
const variantAfter = /^\s+(?:pro|max|plus|mini|air|ultra|edge|lite|active|prime|core|fe|5g|4g|lte)\b/u;

export function recognizePhone(text) {
  const normalized = normalizeNames(text);
  const match = normalized.match(knownPhone);
  if (!match) return unnamedPhone.test(normalized) ? { model: null } : null;
  const following = normalized.slice(match.index + match[0].length);
  if (variantAfter.test(following) || (match[1].startsWith('ipad ') && /^[.\d-]/.test(following))) return { model: null };
  return { model: aliases.get(match[1]), remainder: normalized.slice(0, match.index) + ' ' + following };
}
