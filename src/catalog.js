import { crossLimitIssue } from './cross-limits.js';
import { defaults as standDefaults, limits as standLimits, normalizeColor } from './design.js';
import { isFoldedModel, phoneModels, recognizePhone } from './phone-models.js';
import { designForms } from './design-forms.js';
export { phoneModels } from './phone-models.js';

import { extraCatalog, extraLabels, extraIntegers, extraAxes, extraDetailOk } from './extra-catalog.js';

const coreCatalog = {
  stand: { names: ['Phone / tablet stand', 'حامل موبايل أو تابلت'], aliases: '(?:phone|tablet) (?:stand|holder)|(?:open[- ]frame|solid wedge|twin[- ]rail) stand|(?:stand|holder) for|ستاند|حامل (?:موبايل|تليفون|هاتف|تابلت|جهاز لوحي)',
    fields: Object.fromEntries(Object.entries(standLimits).map(([key, range]) => [key, [...range, standDefaults[key]]])),
    example: ['An iPhone 18 Pro Max stand with a 16 mm charging slot', 'ستاند لـ iPhone 18 Pro Max وفتحة شاحن ١٦ مم'] },
  box: { names: ['Box with lid', 'علبة بغطا'], aliases: 'box|علب[هة]|صندوق',
    fields: { width: [36, 220, 120], depth: [30, 220, 80], height: [16, 190, 40], wall: [1.6, 6, 2], lid: [0, 1, 1], hinge: [0, 1, 0], magnets: [0, 1, 0] },
    example: ['Box 120 × 80 × 40 mm, with lid, 2 mm walls', 'علبة ١٢٠ × ٨٠ × ٤٠ مم، بغطا، وسمك الحيطة ٢ مم'] },
  tray: { names: ['Organizer tray', 'صينية تنظيم'], aliases: 'tray|صيني[هة]',
    fields: { width: [36, 220, 140], depth: [35, 220, 85], height: [9, 50, 18], wall: [1.6, 5, 2], compartments: [1, 5, 3] },
    example: ['Tray 140 × 85 × 18 mm, 3 compartments', 'صينية ١٤٠ × ٨٥ × ١٨ مم، ٣ خانات'] },
  cable: { names: ['Cable organizer', 'منظم كابلات'], aliases: 'cable (?:organizer|organiser|holder|clip)|منظم (?:الكابلات|كابلات|الأسلاك|أسلاك)|حامل كابلات',
    fields: { channels: [1, 10, 5], diameter: [3, 12, 6], depth: [12, 66, 24] },
    example: ['Cable organizer, 5 channels, 6 mm cable diameter, depth 24 mm', 'منظم كابلات ٥ فتحات، قطر الكابل ٦ مم، عمق ٢٤ مم'] },
  pen: { names: ['Pen holder', 'حامل أقلام'], aliases: 'pen (?:holder|cup)|pencil (?:holder|cup)|حامل (?:أقلام|اقلام|الأقلام|الاقلام)|مقلم[هة]',
    fields: { diameter: [32, 140, 72], height: [30, 145, 86], wall: [1.6, 5, 2.4] },
    example: ['Pen holder, diameter 72 mm, height 86 mm', 'حامل أقلام قطر ٧٢ مم وارتفاع ٨٦ مم'] },
  hook: { names: ['Wall hook', 'علاقة حائط'], aliases: 'wall hook|coat hook|double hook|علاق[هة]|خطاف',
    fields: { width: [22, 72, 34], height: [38, 125, 62], depth: [17, 65, 32], hole: [3, 7, 4] },
    example: ['Wall hook, 34 mm wide, 62 mm high, 32 mm deep, 4 mm screw holes', 'علاقة حائط عرض ٣٤ مم وارتفاع ٦٢ مم وعمق ٣٢ مم، فتحة مسمار ٤ مم'] },
  pot: { names: ['Plant pot', 'أصيص زرع'], aliases: 'plant pot|flower pot|planter|[أا]صيص|قصري[هة] زرع',
    fields: { diameter: [42, 190, 85], height: [25, 160, 75], wall: [1.6, 6, 2.6], drains: [0, 5, 3] },
    example: ['Plant pot, 85 mm diameter, 75 mm height, 3 drain holes', 'أصيص قطر ٨٥ مم وارتفاع ٧٥ مم و٣ فتحات تصريف'] },
  nameplate: { names: ['Raised-letter nameplate', 'لوحة اسم بحروف بارزة'], aliases: 'name ?plate|name sign|desk sign|لوح[هة] (?:اسم|إسم|مكتب)',
    lettered: true,
    fields: { width: [65, 220, 150], depth: [24, 95, 35], thickness: [2, 8, 3], relief: [1, 5, 2] },
    example: ['Nameplate “Your Name”, width 150 mm, depth 35 mm, thickness 3 mm, raised letters 2 mm', 'لوحة مكتب باسم «اسمك»، عرض ١٥٠ مم وعمق ٣٥ مم وسمك اللوحة ٣ مم والحروف بارزة ٢ مم'] },
  coaster: { names: ['Cup coaster', 'قاعدة كوب'], aliases: 'coaster|قاعد[هة] (?:كوب|مج|كوباية)',
    fields: { diameter: [60, 140, 94], height: [5, 14, 7], wall: [1.8, 6, 3], thickness: [2, 4, 3] },
    example: ['Cup coaster, diameter 94 mm, height 7 mm', 'قاعدة كوب قطر ٩٤ مم وارتفاع ٧ مم'] },
  saucer: { names: ['Plant saucer', 'طبق أصيص'], aliases: '(?:plant |pot )?saucer|طبق (?:تحت )?(?:[أا]صيص|ال[أا]صيص|زرع)',
    fields: { diameter: [45, 200, 108], height: [8, 25, 14], wall: [1.8, 6, 2.6], thickness: [2, 6, 3] },
    example: ['Plant saucer, diameter 108 mm, height 14 mm', 'طبق أصيص قطر ١٠٨ مم وارتفاع ١٤ مم'] },
  keytag: { names: ['Personalized key tag', 'ميدالية مفاتيح باسم'], aliases: 'key ?tag|key ?chain|key ?ring tag|ميدالي[هة] (?:مفاتيح|مفتاح|باسم)|علام[هة] مفاتيح',
    lettered: true,
    fields: { width: [48, 105, 70], depth: [24, 38, 27], thickness: [2.4, 6, 3.2], relief: [1, 3, 1.4], hole: [4, 8, 5] },
    example: ['Key tag “Nour”, width 70 mm, depth 27 mm, thickness 3.2 mm, 5 mm hole', 'ميدالية مفاتيح «نور»، عرض ٧٠ مم وعمق ٢٧ مم وسمك اللوحة ٣٫٢ مم وفتحة الحلقة ٥ مم'] },
  ball: { names: ['Flat-base ball', 'كرة بقاعدة مسطّحة'], aliases: 'flat.base ball|ball|sphere|(?<![\\p{L}])(?:ال)?كر[هة](?![\\p{L}])',
    fields: { diameter: [25, 120, 48] },
    example: ['Flat-base ball, diameter 48 mm', 'كرة بقاعدة مسطّحة قطر ٤٨ مم'] },
};
export const catalog = { ...coreCatalog, ...extraCatalog };

const labels = {
  width: 'width|wide|عرض(?:ه|ها)?',
  depth: 'depth|deep|عمق(?:ه|ها)?',
  height: 'height|high|tall|ارتفاع(?:ه|ها)?',
  angle: 'angle|tilt|زاوي[هة]|ميل',
  slot: '(?:charging |cable )?slot|فتحة (?:الشاحن|الكابل|شاحن)',
  wall: 'wall(?: thickness|s)?|سمك (?:الحيط[هة]|الجدار|الجوانب)',
  compartments: 'compartments?|خانات|خان[هة]|[أا]قسام',
  channels: 'channels?|slots?|فتحات|مجار[ىي]',
  diameter: '(?:cable )?diameter|side length|قطر(?: الكابل)?|طول الضلع',
  hole: '(?:screw )?holes?|فتحة (?:المسمار|مسمار|الحلقة)',
  drains: 'drain(?:age)? holes?|فتحات? تصريف',
  thickness: 'plate thickness|base thickness|thickness|سمك (?:اللوح[هة]|القاعد[هة])',
  relief: 'raised letters|letter height|relief|بروز الحروف|(?:الحروف )?بارز[هة]',
};

Object.assign(labels, extraLabels);
const integerFields = new Set(['angle', 'lid', 'hinge', 'magnets', 'compartments', 'channels', 'drains', ...extraIntegers]);
const countFields = new Set([...integerFields].filter(key => !['angle', 'lid', 'hinge', 'magnets'].includes(key)));
const colorsRx = { ocean: /\bblue\b|[أا]زرق/u, graphite: /\b(?:black|graphite)\b|[أا]سود/u,
  coral: /\b(?:red|coral)\b|[أا]حمر/u, mint: /\b(?:green|mint)\b|[أا]خضر/u, ivory: /\b(?:white|ivory)\b|[أا]بيض/u };
const number = '(\\d+(?:\\.\\d+)?)';
const unit = '(?:mm|millimeters?|ملم|مم|deg|degrees?|درج[هة]|°)';

export function digits(text) {
  return text.replace(/[٠-٩۰-۹]/gu, digit => '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10).replaceAll('٫', '.').replaceAll('٬', '').replace(/(^|[^\d.])\.(?=\d)/gu, '$10.');  // ".5 cm" means 0.5 cm, not 5
}

// Centimetres and millimetres in every common spelling. Everything becomes millimetres ("3 سنتي" is 30 mm); quoted names are left alone.
const CM = '(?:cms?|centimet(?:er|re)s?|س[اـ]?نتي(?:م(?:تر(?:ات)?)?)?(?: متر)?|سنتى(?: متر)?|سنتميتر|سم)';
const MM = '(?:mm|millimet(?:er|re)s?|مل{1,2}[يى](?: ?متر(?:ات)?)?|ملليمتر|ملم|مم)';
const NUM = '(\\d+(?:\\.\\d+)?)';
const SEP = '\\s*[x×*]\\s*';
function tenTimes(value) {
  const [whole, fraction = ''] = value.split('.'), tail = fraction.slice(1).replace(/0+$/u, '');
  return String(Number(whole + (fraction[0] || '0'))) + (tail ? '.' + tail : '');
}
export function millimetres(text) {
  const units = '(?:' + CM + '|' + MM + ')';
  return text.split(/(["“«][^"”»]*["”»])/u).map((part, index) => index % 2 ? part : part
    .replace(new RegExp('(?<![\\d,.])(\\d+),(\\d)(?=\\s*' + units + '(?!\\p{L}))', 'giu'), '$1.$2')  // "8,5 cm"; a list such as "100,70,30" is left alone
    .replace(new RegExp('(\\d(?:\\s*' + units + ')?)\\s+(?:by|في|فى)\\s+(?=\\d)', 'giu'), '$1 × ')  // "8 by 6 by 3", "8 في 6 في 3"
    .replace(new RegExp(NUM + SEP + NUM + SEP + NUM + '\\s*' + CM + '(?!\\p{L})', 'giu'), (_, a, b, c) => [a, b, c].map(tenTimes).join(' × ') + ' mm')
    .replace(new RegExp(NUM + '\\s*' + CM + '(?!\\p{L})', 'giu'), (_, n) => tenTimes(n) + ' mm')
    .replace(new RegExp(NUM + '\\s*' + MM + '(?!\\p{L})', 'giu'), '$1 mm')
    .replace(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*\*\s*(?=\d)/gu, '$1 × ')
    .replace(/(\d+(?:\.\d+)?)\s*mm\s*(?=[x×]\s*\d)/gu, '$1 ')).join('');
}

function matchType(text) {
  for (const kind of ['nameplate', 'keytag', 'coaster', 'saucer', 'cable', 'pen', 'hook', 'pot', 'tray', 'box', 'stand', 'ball']) {
    const match = text.match(new RegExp('(?:^|[^\\p{L}])(?:[وفبلك]?(?:ال)?)(' + catalog[kind].aliases + ')(?=$|[^a-z])', 'u'));
    if (match) return [kind, match[1]];
  }
  return [];
}

// The sizes a shape cannot be made without: the outer ones, and the thickness of a flat shape. Walls, holes and
// counts keep their defaults; a device stand takes its sizes from the device.
export function requiredSizes(kind) {
  if (kind === 'stand') return [];
  const names = Object.keys(catalog[kind].fields);
  return names.filter(key => ['width', 'depth', 'height', 'diameter', 'side'].includes(key) || (key === 'thickness' && !names.includes('height')));
}

export function normalizeDesign(kind, input = {}) {
  const values = {};
  for (const [key, [min, max, initial]] of Object.entries(catalog[kind].fields)) {
    const value = input[key] === '' || input[key] == null ? initial : Number(input[key]);
    const bounded = Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : initial;
    values[key] = integerFields.has(key) ? Math.round(bounded) : Math.round(bounded * 100) / 100;
  }
  if (kind === 'stand' && values.slot > 0) values.slot = Math.max(8, values.slot);
  if (input.form !== 'standard' && Object.hasOwn(designForms[kind], input.form)) values.form = input.form;
  values.color = normalizeColor(input.color);
  if (catalog[kind].lettered) values.text = (input.text ?? (kind === 'keytag' ? 'Nour' : 'Your Name')).trim().replace(/\s+/gu, ' ').slice(0, 38);
  return values;
}

export function estimatePhone(model, withCase) {
  const [width, height, thickness] = phoneModels[model] ?? [76, 155, 12];
  return phoneModels[model] && withCase
    ? { width: width + 3, height: height + 3, thickness: thickness + 3 }
    : { width, height, thickness };
}

export function fitStand(values, phone) {
  const fittedWidth = Math.round((phone.width + 14) * 100) / 100;
  return { ...values, width: Math.min(standLimits.width[1], Math.max(values.width, fittedWidth)) };
}

function nameText(raw) {
  const quoted = raw.match(/["“«]([^"”»]+)["”»]/u);
  if (quoted) return quoted[1].trim();
  const unquoted = raw.match(/(?:\b(?:named|saying|with text|for)\b|باسم|الإسم|الاسم)\s*([^،,;\n]+?)(?=\s+(?:width|height|raised|عرض|ارتفاع|حروف)|\s*[،,;\n]|$)/iu);
  return unquoted?.[1].trim();
}

// Pairs measurement names with numbers. A number written between two names ("40 mm wide 50 mm deep") is claimed by only one of them:
// names that have a single possible number are settled first, and the others follow until nothing is left to decide.
export function bindMeasures(text, entries, { after, before }) {
  const found = {};
  for (const [key, label] of entries) {
    const a = text.match(after(label, key)), b = text.match(before(label, key));
    found[key] = {
      after: a && { match: a, pos: a.index + a[0].lastIndexOf(a[1]), style: 'after' },
      before: b && { match: b, pos: b.index + b[0].indexOf(b[1]), style: 'before' },
    };
  }
  const claimed = new Map(), chosen = {};
  for (let changed = true; changed;) {
    changed = false;
    for (const [key] of entries) {
      if (key in chosen) continue;
      const options = ['after', 'before'].map(style => found[key][style]).filter(o => o && (!claimed.has(o.pos) || claimed.get(o.pos) === key));
      if (options.length > 1) continue;
      chosen[key] = options[0] ?? null;
      if (options[0]) claimed.set(options[0].pos, key);
      changed = true;
    }
  }
  for (const [key] of entries) {
    if (key in chosen) continue;
    const o = found[key].after ?? found[key].before;
    chosen[key] = o;
    claimed.set(o.pos, key);
  }
  return Object.fromEntries(Object.entries(chosen).filter(([, o]) => o));
}

export function parseRequest(raw, activeKind, current, currentPhone = {}, {collectRanges = false, forceKind = null, requireSizes = false} = {}) {
  const original = raw.trim();
  let text = digits(original).toLowerCase();
  // The description workflow decides the shape itself (forceKind), including the extra description-only shapes.
  const forcedAlias = forceKind && text.match(new RegExp('(?:^|[^\\p{L}])(?:[وفبلك]?(?:ال)?)('+ catalog[forceKind].aliases + ')(?=$|[^a-z])', 'u'));
  const [type, matchedType] = forceKind ? [forceKind, forcedAlias?.[1]] : matchType(text);
  const detectedPhone = !type || type === 'stand' ? recognizePhone(text) : null;
  const kind = type || (detectedPhone ? 'stand' : activeKind);
  const base = kind === activeKind ? current : normalizeDesign(kind);
  const updates = {};
  const blockText = kind === 'vase' ? text.replace(/\bvase\b|فاز[هة]|مزهري[هة]/gu, ' ') : text;
  if (/\b(?:weapon|gun|knife|figurine|statue|vase|miniature|sword|dragon|animals?|human|person|people|man|woman|boy|girl|baby|face|portrait|bust|dog|cat|horse|lion|tiger|elephant|bird|fish|dolphin|rabbit|bear|monkey|snake|dinosaur|skull|doll|robot|soldier)\b|سلاح|مسدس|سكين|فاز[هة]|تمثال|تنين|(?<![\p{L}])(?:ال)?(?:حيوان|إنسان|انسان|شخص|رجل|امرأة|ولد|بنت|طفل|وجه|بورتريه|كلب|قط[ةه]?|حصان|أسد|اسد|نمر|فيل|عصفور|سمكة|قرد|ثعبان|ديناصور|جمجم[ةه]|عروس[ةه]|جندي)(?![\p{L}])/u.test(blockText) && !catalog[kind].lettered) return { error: 'unsupported' };
  if (detectedPhone && !detectedPhone.model) return { error: 'unknownPhone' };
  if (isFoldedModel(detectedPhone?.model ?? currentPhone.model) && /\b(?:unfolded|opened)\b|مفتوح/u.test(text)) {
    return { error: 'foldedOnly' };
  }
  if (catalog[kind].lettered) {
    const name = nameText(original);
    if (name) {
      if (name.length > 38) return { error: 'nameTooLong' };
      updates.text = name;
      text = text.replace(digits(name).toLowerCase(), '');
    }
  }
  if (detectedPhone) text = detectedPhone.remainder;
  const form = Object.entries(designForms[kind]).find(([, option]) => option.words.test(text));
  if (form) updates.form = form[0];
  if (matchedType) text = text.replace(matchedType, '');
  text = millimetres(text);
  if (/\b\d+(?:\.\d+)?\s*(?:inches?|ft|meters?|metres?)\b|\d\s*(?:متر|بوص[هة])|(?:^|[\s×x])[-−]\s*\d/u.test(text)) {
    return { error: 'measurementUnit' };
  }
  // Box hinges and magnets are supported; every other shape still rejects those words.
  const hingeWords = /\b(?:hinge[ds]?|magnet(?:ic|s)?)\b|مفصل(?:ه|ة|ات)|مغناطيس(?:ات|ي|ية)?/gu;
  const detailText = kind === 'box' ? text.replace(hingeWords, ' ') : text;
  const unsupportedDetail = detailText.match(/\b(?:hinge[ds]?|magnet(?:ic|s)?|handles?|logo|engraved|hexagonal|octagonal|oval|foldable|adjustable|snap.fit|milliliters?|inches?)\b|مفصل[هة]|مغناطيس|مقبض|لوجو|شعار|قابل للطي|سداسي|بيضاوي|غائر|بوص[هة]/u);
  const hexOk = Boolean(extraDetailOk[kind]) && new RegExp('^(?:' + extraDetailOk[kind] + ')$', 'u').test(unsupportedDetail?.[0] ?? '');
  if (unsupportedDetail && !hexOk) {
    return collectRanges ? { error: 'unsupportedDetail', detail: unsupportedDetail[0] } : { error: 'unsupportedDetail' };
  }

  const axes = ({ stand: ['width', 'depth', 'height'], box: ['width', 'depth', 'height'],
    tray: ['width', 'depth', 'height'], nameplate: ['width', 'depth', 'thickness'],
    keytag: ['width', 'depth', 'thickness'], ...extraAxes })[kind];
  const fromTriple = new Set();
  const tripleRx = new RegExp(number + '\\s*[x×]\\s*' + number + '\\s*[x×]\\s*' + number, 'iu');
  const triple = text.match(tripleRx);
  if (axes && triple) {
    const excessive = triple.slice(1, 4).findIndex(value => /\.\d{3,}$/.test(value));
    if (excessive >= 0) return collectRanges
      ? { error: 'measurementPrecision', field: axes[excessive], value: Number(triple[excessive + 1]) }
      : { error: 'measurementPrecision' };
    // A size written with a degree unit ("40 x 50 x 60 degrees") is not a length: refuse it instead of reading it as millimeters.
    if (/^\s*(?:deg|degrees?|درج[هة]|°)/iu.test(text.slice(triple.index + triple[0].length))) return { error: 'measurementUnit' };
    axes.forEach((axis, i) => { updates[axis] = Number(triple[i + 1]); fromTriple.add(axis); });
    text = text.replace(triple[0], '');
    // Any further size triple must match the first one exactly; a different one is a conflict (never keep one silently).
    for (let again = text.match(tripleRx); again; again = text.match(tripleRx)) {
      const other = axes.findIndex((axis, i) => Number(again[i + 1]) !== updates[axis]);
      if (other >= 0) return { error: 'conflict', field: axes[other], value: Number(again[other + 1]), issues: [{ error: 'conflict', field: axes[other], value: Number(again[other + 1]) }] };
      if (/^\s*(?:deg|degrees?|درج[هة]|°)/iu.test(text.slice(again.index + again[0].length))) return { error: 'measurementUnit' };
      text = text.replace(again[0], '');
    }
  }
  // Each number belongs to exactly one measurement name, whether it is written after it ("width 40") or before it ("40 mm wide").
  const bareWall = !forceKind && !catalog[kind].fields.thickness ? '|(?<!(?:base|plate) )thickness|سمك(?!\\s*\\p{L})' : '';  // "سمك 2 مم" on a box is its wall
  const entries = Object.keys(catalog[kind].fields).filter(k => labels[k]).map(k => [k, '(?:' + labels[k] + (k === 'wall' ? bareWall : '') + ')']);
  const patterns = {
    after: (label, key) => new RegExp(label + '\\s*(?:is|of|to|by|بمقدار|إلى|الى|[:=])?\\s*' + number + '(?![\\d.])' + (countFields.has(key) ? '(?!\\s*mm)' : ''), 'iu'),  // "drainage holes 5 mm" is a size, not 5 holes
    before: (label, key) => new RegExp(number + '\\s*' + (integerFields.has(key) ? '' : unit + '\\s*') + label, 'iu'),
  };
  const bound = bindMeasures(text, entries, patterns);
  // A name written twice with two different values is a conflict, never "use the first one".
  let rest = text;
  for (let found = Object.values(bound).filter(Boolean); found.length;) {
    for (const { match } of found) rest = rest.slice(0, match.index) + '|'.repeat(match[0].length) + rest.slice(match.index + match[0].length);
    const more = Object.entries(bindMeasures(rest, entries, patterns)).filter(([, hit]) => hit);
    for (const [key, hit] of more) {
      const value = Number(hit.match[1]);
      if (bound[key] && value !== Number(bound[key].match[1])) return { error: 'conflict', field: key, value, issues: [{ error: 'conflict', field: key, value }] };
    }
    found = more.map(([, hit]) => hit);
  }
  for (const key of Object.keys(catalog[kind].fields)) {
    if (!labels[key]) continue;
    const match = bound[key]?.match;
    const usesAfter = bound[key]?.style === 'after';
    if (!match) continue;
    // A length written with a degree unit ("width 40 degrees") is not a length: refuse it instead of reading it as millimeters. Only the tilt angle and stair steps may use that word.
    if (key !== 'angle' && key !== 'steps' && (/\d\s*(?:deg|degrees?|درج[هة]|°)/iu.test(match[0]) || /^\s*(?:deg|degrees?|درج[هة]|°)/iu.test(text.slice(match.index + match[0].length)))) return { error: 'measurementUnit' };
    if (/\.\d{3,}$/.test(match[1])) return collectRanges
      ? { error: 'measurementPrecision', field: key, value: Number(match[1]) }
      : { error: 'measurementPrecision' };
    const value = Number(match[1]);
    const prefix = text.slice(0, match.index);
    const targetWord = /(?:^|\s)(?:to|إلى|الى)\s/u.test(match[0]);  // "increase width to 120" names the target, it does not add 120
    const relative = usesAfter && !targetWord && /(?:increase|widen|add|وسّ?ع|زوّ?د|كبّ?ر)\s*[^،,.]{0,26}$/u.test(prefix);
    const reduce = usesAfter && !targetWord && /(?:decrease|narrow|reduce|قلّ?ل|ضيّ?ق)\s*[^،,.]{0,26}$/u.test(prefix);
    if ((relative || reduce) && fromTriple.has(key)) return { error: 'conflict', field: key, value, issues: [{ error: 'conflict', field: key, value }] };  // a size triple and a relative change of the same measurement disagree
    if (!relative && !reduce && fromTriple.has(key) && updates[key] !== value) return { error: 'conflict', field: key, value, issues: [{ error: 'conflict', field: key, value }] };
    updates[key] = relative ? base[key] + value : reduce ? base[key] - value : value;
  }
  // A size written without a measurement name: a round shape takes a single one as its diameter. Anything else is
  // reported back in `unused`, so the page can warn and ask before it continues; it is never dropped silently.
  let unused;
  if (!forceKind) {
    const loose = [];
    const chain = kind === 'ball'
      ? /((?:\d+(?:\.\d+)?\s*[x×]\s*)+\d+(?:\.\d+)?(?:\s*mm)?|\d+(?:\.\d+)?\s*mm)(?![\p{L}])/gu
      : /((?:\d+(?:\.\d+)?\s*[x×]\s*)*\d+(?:\.\d+)?\s*mm)(?![\p{L}])/gu;
    for (const match of rest.matchAll(chain)) loose.push(...match[1].replace(/mm/gu, '').split(/[x×]/u).map(item => item.trim()));
    if (loose.length) {
      const sizes = [...new Set(loose.map(Number))];
      const round = ['ball', 'pen', 'coaster', 'saucer', 'pot'].includes(kind);
      if (round && sizes.length === 1 && (updates.diameter == null || updates.diameter === sizes[0])) {
        if (/\.\d{3,}$/.test(loose[0])) return { error: 'measurementPrecision' };
        updates.diameter = sizes[0];
      } else if (kind === 'ball') {
        return { error: 'conflict', field: 'diameter', value: sizes[0], issues: [{ error: 'conflict', field: 'diameter', value: sizes[0] }] };
      } else unused = loose;
    }
  }

  if (kind === 'box') {
    if (/(?:no|without(?: a)?) lid|(?:بدون|من غير) غط/u.test(text)) updates.lid = 0;
    else if (/\blid\b|بغط|مع غط/u.test(text)) updates.lid = 1;
    const hinged = /(?:^|[^a-z])hinge[ds]?(?![a-z])|مفصل(?:ه|ة|ات)/u.test(text) && !/(?:no|without)(?: an?)? hinge|(?:بدون|من غير) مفصل/u.test(text);
    const magnetic = /(?:^|[^a-z])magnet(?:ic|s)?(?![a-z])|مغناطيس/u.test(text) && !/(?:no|without)(?: an?)? magnet|(?:بدون|من غير) مغناطيس/u.test(text);
    // An explicit "without a hinge / magnets" also removes it from an existing design.
    if (/(?:no|without)(?: an?)? hinge|(?:بدون|من غير) مفصل/u.test(text)) updates.hinge = 0;
    if (/(?:no|without)(?: an?)? magnet|(?:بدون|من غير) مغناطيس/u.test(text)) updates.magnets = 0;
    if (hinged && updates.lid === 0) return { error: 'conflict', field: 'lid', value: 0, issues: [{ error: 'conflict', field: 'lid', value: 0 }] };  // a hinge needs a lid
    if (hinged) { updates.hinge = 1; updates.lid = 1; }
    if (magnetic) { updates.magnets = 1; if (updates.lid !== 0) updates.lid = 1; }
  }
  if (kind === 'stand') {
    if (/(?:no|without(?: a)?) (?:cable |charging )?slot|(?:بدون|من غير) فتحة/u.test(text)) updates.slot = 0;
    else if (updates.slot == null && /charging slot|cable slot|فتحة (?:الشاحن|شاحن)/u.test(text)) updates.slot = base.slot || 16;
  }
  if (kind === 'pot' && /(?:no|without) (?:drainage|drain holes)|(?:بدون|من غير) (?:فتحات تصريف|تصريف)/u.test(text)) updates.drains = 0;
  for (const [color, rx] of Object.entries(colorsRx)) if (rx.test(text)) updates.color = color;
  const hex = text.match(/#[\da-f]{6}(?![\da-f])|#[\da-f]{3}(?![\da-f])/iu);
  if (hex) updates.color = hex[0];

  const caseOff = /without (?:a )?case|no case|(?:من غير|بدون) (?:ال)?(?:كفر|جراب|غلاف)/u.test(text);
  const caseOn = /with (?:a )?case|بال(?:كفر|جراب|غلاف)|بجراب|بكفر|بغلاف|(?:مع|في) (?:ال)?(?:كفر|جراب|غلاف)/u.test(text);
  const phone = kind === 'stand' ? { ...currentPhone } : null;
  if (detectedPhone) {
    phone.model = detectedPhone.model;
    phone.withCase = caseOn && !caseOff;
    phone.size = estimatePhone(phone.model, phone.withCase);
    phone.measured = false;
    if (currentPhone.model !== phone.model && updates.width == null) updates.width = standDefaults.width;
  } else if (phone?.model && (caseOff || caseOn)) {
    phone.withCase = caseOn && !caseOff;
    phone.size = estimatePhone(phone.model, phone.withCase);
    phone.measured = false;
  }
  if (!type && !detectedPhone && !Object.keys(updates).length && !(phone?.model && (caseOff || caseOn))) return { error: unused ? 'whichMeasurement' : 'unsupported' };
  const invalid = [];
  for (const [key, value] of Object.entries(updates)) {
    const range = catalog[kind].fields[key];
    if (range && (value < range[0] || value > range[1] || (integerFields.has(key) && !Number.isInteger(value)))) {
      const issue = { error: 'range', field: key, range };
      if (!collectRanges) return issue;
      invalid.push({ ...issue, value });
    }
  }
  if (invalid.length) return { ...invalid[0], issues: invalid };
  // A new shape needs all of its sizes. On the Design card this applies only when the words name the shape and
  // give a size: "make the height 50 mm" still edits the current design, and "white box" still uses the defaults.
  const needed = requiredSizes(kind);
  const given = needed.filter(key => updates[key] != null);
  if (requireSizes && given.length < needed.length && (forceKind || (type && (given.length || unused)))) {
    const issue = { error: 'missing', kind, needed, given: given.map(key => [key, updates[key]]) };
    return { ...issue, issues: [issue] };
  }
  if (updates.slot > 0 && updates.slot < 8) return collectRanges
    ? { error: 'range', field: 'slot', value: updates.slot, range: catalog[kind].fields.slot }
    : { error: 'slotRange' };
  let values = normalizeDesign(kind, { ...base, ...updates });
  // A default (not typed by the user) that no longer fits the new size is lowered; a typed one is refused below.
  for (let fix = crossLimitIssue(kind, values); fix && !(fix.field in updates) && fix.max >= catalog[kind].fields[fix.field][0]; fix = crossLimitIssue(kind, values)) values = { ...values, [fix.field]: fix.max };
  // A hole, wall or thickness that does not fit the other measurements is refused, never shrunk silently.
  const tooBig = crossLimitIssue(kind, values);
  if (tooBig) {
    const issue = { error: 'range', field: tooBig.field, value: tooBig.value, range: [catalog[kind].fields[tooBig.field][0], tooBig.max] };
    return { ...issue, issues: [issue] };
  }
  return unused ? { kind, values, phone, unused } : { kind, values, phone };
}
