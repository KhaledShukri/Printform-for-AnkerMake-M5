// Extra parametric shapes for "Create from description" only (they are hidden from the Design-from-scratch card).
// Pure data: no imports, so catalog.js and design-forms.js can both use it. Geometry lives in extra-shapes.js.
// Coordinates/limits are millimeters; every shape fits the Anker M5 bed (235 x 235 x 250 mm).
const e = (names, aliases, fields, example, primary) => ({ extra: true, names, aliases, fields, example, ...(primary ? { primary } : {}) });

import { thirdCatalog, thirdAxes, thirdDetailOk } from './extra-catalog-third.js';
import { moreCatalog, moreLabels, moreIntegers, moreAxes, moreDetailOk } from './extra-catalog-more.js';

const firstBatch = {
  cube: e(['Cube', 'مكعب'], 'cube|مكعب', { side: [5, 200, 30] },
    ['Cube, side 30 mm', 'مكعب ضلعه ٣٠ مم'], 'side'),
  brick: e(['Rectangular block', 'بلوك مستطيل'], 'brick|cuboid|rectangular block|rectangular prism|طوب[هة]|بلوك|متوازي مستطيلات',
    { width: [5, 220, 60], depth: [5, 220, 40], height: [3, 200, 20] },
    ['Rectangular block 60 × 40 × 20 mm', 'بلوك ٦٠ × ٤٠ × ٢٠ مم']),
  cylinder: e(['Cylinder', 'أسطوانة'], 'cylinder|[أا]سطوان[هة]',
    { diameter: [5, 200, 40], height: [3, 200, 30] }, ['Cylinder, diameter 40 mm, height 30 mm', 'أسطوانة قطر ٤٠ مم وارتفاع ٣٠ مم']),
  tube: e(['Tube / spacer', 'أنبوب / ماسورة'], 'tube|pipe|spacer|[أا]نبوب|ماسور[هة]|مواسير',
    { diameter: [8, 200, 30], height: [5, 200, 40], wall: [1, 10, 2] }, ['Tube, diameter 30 mm, height 40 mm, 2 mm wall', 'أنبوب قطر ٣٠ مم وارتفاع ٤٠ مم وسمك الجدار ٢ مم']),
  washer: e(['Flat washer', 'وردة مسطحة'], 'washer|flat ring|حلق[هة] مسطح[هة]|وردة(?: مسطح[هة])?',
    { diameter: [12, 150, 30], hole: [3, 100, 10], thickness: [1, 20, 3] }, ['Washer, diameter 30 mm, hole 10 mm, thickness 3 mm', 'وردة مسطحة قطر ٣٠ مم وفتحة ١٠ مم وسمك ٣ مم']),
  nut: e(['Hex nut', 'صامولة سداسية'], 'hex nut|nut|صامول[هة]',
    { diameter: [10, 80, 24], height: [3, 60, 10], hole: [3, 60, 10] }, ['Nut, diameter 24 mm, height 10 mm, hole 10 mm', 'صامولة قطر ٢٤ مم وارتفاع ١٠ مم وفتحة ١٠ مم']),
  cone: e(['Cone', 'مخروط'], 'cone|مخروط',
    { diameter: [8, 200, 50], height: [5, 200, 60] }, ['Cone, diameter 50 mm, height 60 mm', 'مخروط قطر ٥٠ مم وارتفاع ٦٠ مم']),
  pyramid: e(['Square pyramid', 'هرم'], 'pyramid|هرم',
    { side: [8, 200, 50], height: [5, 200, 50] }, ['Pyramid, side 50 mm, height 50 mm', 'هرم ضلع القاعدة ٥٠ مم وارتفاعه ٥٠ مم']),
  tetra: e(['Tetrahedron', 'رباعي الأوجه'], 'tetrahedron|رباعي [أا]لوجه|رباعي الأوجه',
    { side: [8, 200, 50] }, ['Tetrahedron, side 50 mm', 'رباعي الأوجه ضلعه ٥٠ مم'], 'side'),
  octa: e(['Octahedron', 'ثماني الأوجه'], 'octahedron|ثماني [أا]لوجه|ثماني الأوجه',
    { side: [8, 160, 40] }, ['Octahedron, side 40 mm', 'ثماني الأوجه ضلعه ٤٠ مم'], 'side'),
  hexprism: e(['Hexagonal prism', 'منشور سداسي'], 'hex(?:agon(?:al)?)? prism|hexagon|منشور سداسي|سداسي',
    { diameter: [8, 200, 40], height: [3, 200, 25] }, ['Hexagonal prism, diameter 40 mm, height 25 mm', 'منشور سداسي قطر ٤٠ مم وارتفاع ٢٥ مم']),
  triprism: e(['Triangular prism', 'منشور مثلثي'], 'triangular prism|triangle prism|منشور مثلث(?:ي)?',
    { width: [8, 200, 40], depth: [5, 200, 60], height: [5, 200, 35] }, ['Triangular prism 40 × 60 × 35 mm', 'منشور مثلثي ٤٠ × ٦٠ × ٣٥ مم']),
  ramp: e(['Ramp / doorstop', 'منحدر / حاجز باب'], 'ramp|doorstop|door stop|منحدر',
    { width: [8, 220, 60], depth: [8, 220, 90], height: [3, 120, 30] }, ['Ramp 60 × 90 × 30 mm', 'منحدر ٦٠ × ٩٠ × ٣٠ مم']),
  stairs: e(['Stairs', 'درج'], 'stairs|staircase|سلالم|سلم|درج',
    { width: [10, 220, 60], depth: [10, 220, 60], height: [6, 200, 40], steps: [2, 12, 5] }, ['Stairs 60 × 60 × 40 mm, steps 5', 'درج ٦٠ × ٦٠ × ٤٠ مم، ٥ درجات']),
  disc: e(['Round disc', 'قرص دائري'], 'disc|disk|round plate|قرص',
    { diameter: [10, 200, 80], thickness: [1, 30, 4] }, ['Disc, diameter 80 mm, thickness 4 mm', 'قرص قطر ٨٠ مم وسمك ٤ مم']),
  bowl: e(['Bowl', 'وعاء / سلطانية'], 'bowl|dish|سلطاني[هة]|زبدي[هة]|طاس[هة]|وعاء',
    { diameter: [40, 200, 120], height: [15, 100, 50], wall: [1.6, 6, 2.4] }, ['Bowl, diameter 120 mm, height 50 mm', 'سلطانية قطر ١٢٠ مم وارتفاع ٥٠ مم']),
  mug: e(['Mug (no handle)', 'كوب بدون يد'], 'mug|coffee cup|drinking cup|tea cup|كوب|فنجان',
    { diameter: [40, 120, 80], height: [40, 200, 95], wall: [1.6, 6, 2.4] }, ['Mug, diameter 80 mm, height 95 mm', 'كوب قطر ٨٠ مم وارتفاع ٩٥ مم']),
  vase: e(['Vase', 'فازة'], 'vase|فاز[هة]|مزهري[هة]',
    { diameter: [30, 180, 90], height: [40, 240, 140], wall: [1.6, 5, 2.4] }, ['Vase, diameter 90 mm, height 140 mm', 'فازة قطر ٩٠ مم وارتفاع ١٤٠ مم']),
  candle: e(['Candle holder', 'شمعدان'], 'candle holder|candlestick|candle|شمعدان|حامل شموع|حامل شمع[هة]',
    { diameter: [30, 120, 60], height: [15, 80, 35], hole: [10, 50, 22] }, ['Candle holder, diameter 60 mm, height 35 mm, hole 22 mm', 'شمعدان قطر ٦٠ مم وارتفاع ٣٥ مم وفتحة ٢٢ مم']),
  pawn: e(['Chess pawn', 'بيدق شطرنج'], 'chess pawn|pawn|بيدق(?: شطرنج)?|جندي شطرنج',
    { height: [25, 200, 60] }, ['Chess pawn, height 60 mm', 'بيدق شطرنج ارتفاعه ٦٠ مم'], 'height'),
  spintop: e(['Spinning top', 'دوامة'], 'spinning top|دوام[هة]',
    { diameter: [20, 100, 45], height: [20, 100, 40] }, ['Spinning top, diameter 45 mm, height 40 mm', 'دوامة قطر ٤٥ مم وارتفاع ٤٠ مم']),
  torus: e(['Donut / torus', 'دونات / طوق'], 'torus|donut|doughnut|دونات|طوق',
    { diameter: [20, 200, 60], thickness: [4, 40, 10] }, ['Donut, diameter 60 mm, thickness 10 mm', 'دونات قطر ٦٠ مم وسمك ١٠ مم']),
  star: e(['Star', 'نجمة'], 'star|نجم[هة]',
    { diameter: [20, 200, 60], thickness: [2, 30, 5] }, ['Star, diameter 60 mm, thickness 5 mm', 'نجمة قطر ٦٠ مم وسمك ٥ مم']),
  heart: e(['Heart', 'قلب'], 'heart|قلب',
    { width: [20, 200, 60], thickness: [2, 30, 5] }, ['Heart, width 60 mm, thickness 5 mm', 'قلب عرض ٦٠ مم وسمك ٥ مم']),
  arrow: e(['Arrow', 'سهم'], 'arrow|سهم',
    { width: [30, 220, 100], depth: [12, 120, 40], thickness: [2, 30, 5] }, ['Arrow, width 100 mm, depth 40 mm, thickness 5 mm', 'سهم عرض ١٠٠ مم وعمق ٤٠ مم وسمك ٥ مم']),
  gear: e(['Gear', 'ترس'], 'gear|cogwheel|cog|ترس',
    { diameter: [20, 150, 60], teeth: [6, 40, 16], thickness: [2, 30, 6], hole: [3, 40, 8] }, ['Gear, diameter 60 mm, teeth 16, thickness 6 mm, hole 8 mm', 'ترس قطر ٦٠ مم، ١٦ سن، سمك ٦ مم وفتحة ٨ مم']),
  bracket: e(['L bracket', 'حامل زاوية'], 'l[- ]bracket|corner bracket|bracket|حامل زاوي[هة]',
    { width: [20, 150, 40], depth: [20, 150, 40], height: [20, 150, 40], thickness: [2, 12, 4] }, ['L bracket 40 × 40 × 40 mm, thickness 4 mm', 'حامل زاوية ٤٠ × ٤٠ × ٤٠ مم وسمك ٤ مم']),
  capsule: e(['Capsule', 'كبسولة'], 'capsule|pill|كبسول[هة]',
    { diameter: [10, 80, 25], height: [20, 200, 60] }, ['Capsule, diameter 25 mm, height 60 mm', 'كبسولة قطر ٢٥ مم وارتفاع ٦٠ مم']),
  dome: e(['Dome / half sphere', 'قبة / نصف كرة'], 'dome|hemisphere|half sphere|half ball|قب[هة]|نصف كر[هة]',
    { diameter: [10, 200, 60] }, ['Dome, diameter 60 mm', 'قبة قطر ٦٠ مم'], 'diameter'),
  ruler: e(['Ruler', 'مسطرة'], 'ruler|مسطر[هة]',
    { width: [50, 220, 150], depth: [12, 40, 25], thickness: [1.5, 5, 2.4] }, ['Ruler, width 150 mm, depth 25 mm, thickness 2.4 mm', 'مسطرة عرض ١٥٠ مم وعمق ٢٥ مم وسمك ٢٫٤ مم']),
};
export const extraCatalog = { ...firstBatch, ...moreCatalog, ...thirdCatalog };
export const extraDetailOk = { hexprism: 'hexagonal|سداسي', nut: 'hexagonal|سداسي', ...moreDetailOk, ...thirdDetailOk };

// Extra field words (matched in addition to catalog.js). thickness and hole are widened for the new shapes.
export const extraLabels = {
  ...moreLabels,
  diameter: '(?:cable |inner |internal )?diameter|side length|قطر(?: الكابل| داخلي| الداخلي)?(?:ها|ه)?|طول الضلع',
  side: 'base (?:side|length)|side(?: length)?|edge|طول الضلع|ضلع(?: القاعدة)?(?:ه|ها)?',
  teeth: 'teeth|tooth|[أا]سنان|عدد الأسنان|سن(?![\\p{L}])',
  steps: 'steps?|درجات|عدد الدرجات',
  thickness: 'plate thickness|base thickness|thickness|سمك (?:اللوح[هة]|القاعد[هة])|سمك(?:ه|ها)?',
  hole: '(?:screw )?holes?|فتحة (?:المسمار|مسمار|الحلقة)|فتحة|ثقب',
};
export const extraIntegers = ['teeth', 'steps', ...moreIntegers];
// Shapes that accept "A × B × C mm" as the triple of these fields.
export const extraAxes = {
  ...moreAxes, ...thirdAxes,
  brick: ['width', 'depth', 'height'], triprism: ['width', 'depth', 'height'], ramp: ['width', 'depth', 'height'],
  stairs: ['width', 'depth', 'height'], bracket: ['width', 'depth', 'height'],
};
