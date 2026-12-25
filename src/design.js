import Module from 'manifold-3d';
import { parseHex } from './model-colors.js';
import { facesOf, finish } from './finish.js';

const cad = await Module();
cad.setup();
export const { Manifold, CrossSection } = cad;
// Segments for a round part (owner request 10 Dec 2026: big round shapes showed flat strips with a fixed 64).
// Enough that the flat chord sits at most 0.01 mm inside the true circle, never fewer than the old count, at most `most`.
export const curve = (radius, least = 64, most = 256) => {
  const r = Math.abs(Number(radius)) || 0;
  const needed = r > 0.01 ? Math.ceil(Math.PI / Math.acos(Math.max(-1, 1 - 0.01 / r))) : least;
  return Math.max(least, Math.min(most, needed));
};

export const defaults = Object.freeze({ width: 82, depth: 91, height: 89, angle: 62, slot: 16, color: 'ocean' });
export const limits = Object.freeze({ width: [56, 230], depth: [66, 120], height: [59, 114], angle: [53, 77], slot: [0, 30] });
export const colors = Object.freeze({ ocean: '#3268f2', graphite: '#353d51', coral: '#f46858', mint: '#62d6ab', ivory: '#e6e2d5' });
export const normalizeColor = value => Object.hasOwn(colors, value) ? value : parseHex(value) ?? defaults.color;
export const colorHex = value => colors[value] ?? parseHex(value) ?? colors[defaults.color];

export function normalize(input) {
  const result = {};
  for (const [name, [min, max]] of Object.entries(limits)) {
    const value = Number(input[name] ?? defaults[name]);
    const rounded = name === 'angle' ? Math.round(value) : Math.round(value * 100) / 100;
    result[name] = Number.isFinite(value) ? Math.max(min, Math.min(max, rounded)) : defaults[name];
  }
  result.slot = result.slot === 0 ? 0 : Math.max(8, result.slot);
  result.color = normalizeColor(input.color);
  return result;
}

const rules = {
  width: ['width|wide|عرض(?:ه|ها)?', 'millimeters?|mm|ملم|مم'],
  depth: ['depth|deep|عمق(?:ه|ها)?', 'millimeters?|mm|ملم|مم'],
  height: ['height|tall|ارتفاع(?:ه|ها)?', 'millimeters?|mm|ملم|مم'],
  angle: ['angle|tilt|زاوي[هة]|ميل', 'degrees?|deg|°|درج[هة]'],
  slot: ['(?:charging |cable )?slot|فتحة(?: الشاحن| الكابل)?', 'millimeters?|mm|ملم|مم'],
};
const colorWords = { ocean: 'blue|أزرق|ازرق', graphite: 'black|graphite|أسود|اسود', coral: 'red|coral|أحمر|احمر',
  mint: 'green|mint|أخضر|اخضر', ivory: 'white|ivory|أبيض|ابيض' };

export function interpret(request, current) {
  const text = request.toLowerCase().replace(/[٠-٩۰-۹]/g, digit => '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10);
  const updates = {};
  for (const [field, [label, unit]] of Object.entries(rules)) {
    const after = text.match(new RegExp('(?:' + label + ')(?:\\s*(?:is|of|to|by|بمقدار|إلى|الى|[:=]))?\\s*(\\d{1,3})(?!\\d)\\s*(?:' + unit + ')?', 'u'));
    const before = text.match(new RegExp('(\\d{1,3})\\s*(?:' + unit + ')\\s+(?:' + label + ')', 'u'));
    const match = after ?? before;
    if (!match) continue;
    const value = Number(match[1]);
    const relative = after && /(?:widen|increase|add|وسع|وسّع|زود|زوّد|كبّر|كبر)\s*[^،,.]{0,36}$/u.test(text.slice(0, after.index));
    const reduce = after && /(?:narrow|decrease|قلل|قلّل|ضيّق)\s*[^،,.]{0,30}$/u.test(text.slice(0, after.index));
    updates[field] = relative ? current[field] + value : reduce ? current[field] - value : value;
  }
  if (/no (?:cable |charging )?slot|without (?:a )?(?:cable |charging )?slot|(?:بدون|من غير) فتحة/u.test(text)) updates.slot = 0;
  else if (updates.slot === undefined && current.slot === 0 && /slot|فتحة/u.test(text)) updates.slot = defaults.slot;
  for (const [color, labels] of Object.entries(colorWords)) {
    if (new RegExp('(?:\\b(?:' + labels.split('|').filter(x => /^[a-z]+$/.test(x)).join('|') + ')\\b|'
      + labels.split('|').filter(x => !/^[a-z]+$/.test(x)).join('|') + ')', 'u').test(text)) updates.color = color;
  }
  const supported = /phone\s*(?:stand|holder)|(?:stand|holder)\s*(?:for\s+(?:a\s+|my\s+)?)?(?:phone|mobile)|ستاند|حامل\s*(?:ال)?(?:موبايل|تليفون|هاتف)/u.test(text);
  const rejected = /\b(?:figurine|statue|vase|weapon|gun|knife|miniature)\b|مجسم|فازة|مزهرية|سلاح|مسدس/u.test(text);
  return { supported: !rejected && (supported || Object.keys(updates).length > 0), dimensions: normalize({ ...current, ...updates }) };
}

export function roundedFootprint(width, depth, radius) {
  const x = width / 2 - radius;
  const corners = [[x, depth - radius], [-x, depth - radius], [-x, radius], [x, radius]];
  return corners.flatMap(([cx, cy], corner) => Array.from({ length: 7 }, (_, index) => {
    const angle = (corner + index / 6) * Math.PI / 2;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  }));
}

export function standSeat(angle, phone) {
  return phone ? 11 + phone.thickness * Math.sin(angle * Math.PI / 180) : 27;
}

export function geometry(input, phone) {
  const { width, depth, height, angle, slot } = normalize(input);
  const { form } = input;
  const plateHeight = 5;
  const seat = standSeat(angle, phone);
  const rise = height - plateHeight + 0.7;
  const lean = rise / Math.tan(angle * Math.PI / 180);
  const tip = seat + lean;
  const requiredDepth = tip + 7;
  // Give tall tablets a deeper footprint while leaving short-device stands at their usual size.
  const tabletDepth = phone?.height > 205 ? Math.ceil(phone.height * .45) : 0;
  const rear = Math.max(depth, phone ? requiredDepth : Math.ceil(requiredDepth), tabletDepth);
  const temporary = [];
  const keep = shape => (temporary.push(shape), shape);
  const side = (points, breadth, offset) => keep(keep(Manifold.extrude([points], breadth))
    .transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, offset, 0, 0, 1]));
  try {
    const lip = side([[1.2, 4], [9, 4], [9, 15], [5, 15], [1.2, 8]], width - 2, -(width - 2) / 2);
    const support = side([[seat, 4.3], [seat + 6, 4.3], [tip + 6, height], [tip, height]], width - 12, -(width - 12) / 2);
    const rib = [[seat + 4, 4.3], [rear - 4, 4.3], [tip + 3.3, height - 9]];
    const base = keep(Manifold.extrude([roundedFootprint(width, rear, 3)], plateHeight));
    const braces = form === 'wedge' ? [side(rib, width - 12, -(width - 12) / 2)]
      : [side(rib, 5, -(width - 16) / 2), side(rib, 5, (width - 16) / 2 - 5)];
    const solid = keep(Manifold.union([base, lip, support, ...braces]));
    const channelLength = phone ? Math.max(33, seat + 10) : 33;
    const cuts = [];
    if (slot) cuts.push(keep(keep(Manifold.cube([slot, channelLength, 30], true)).translate([0, 10, 10])));
    if (form === 'frame' || form === 'rails') {
      const span = Math.min(width - 32, (phone?.width ?? 60) - 14);
      const bottom = form === 'frame' ? 21 : 12;
      const top = form === 'frame' ? height - 12 : height + 1;
      cuts.push(keep(keep(Manifold.cube([span, rear + 2, top - bottom])).translate([-span / 2, -1, bottom])));
    }
    const final = cuts.length ? keep(Manifold.difference([solid, ...cuts])) : solid;
    return meshFrom(finish(final, 'stand', keep, { Manifold, CrossSection }));
  } finally {
    temporary.reverse().forEach(shape => shape.delete());
  }
}

export function meshFrom(solid) {
  if (solid.status() !== 'NoError' || solid.isEmpty()) throw new Error('Invalid mesh');
  const faces = facesOf(solid);
  const bounds = solid.boundingBox();
  return { faces, size: bounds.max.map((value, axis) => Math.round((value - bounds.min[axis]) * 100) / 100),
    volume: solid.volume() };
}

export function toSTL(faces) {
  const bytes = new ArrayBuffer(84 + faces.length * 50);
  const view = new DataView(bytes);
  view.setUint32(80, faces.length, true);
  let position = 84;
  for (const triangle of faces) {
    const [a, b, c] = triangle;
    const u = b.map((x, i) => x - a[i]);
    const v = c.map((x, i) => x - a[i]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...cross);
    for (const component of cross) {
      view.setFloat32(position, length ? component / length : 0, true);
      position += 4;
    }
    for (const vertex of triangle) {
      for (const coordinate of vertex) {
        view.setFloat32(position, coordinate, true);
        position += 4;
      }
    }
    position += 2;
  }
  return bytes;
}

