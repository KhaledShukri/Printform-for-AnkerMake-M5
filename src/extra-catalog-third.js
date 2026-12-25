// Third batch of description-only shapes (data only; geometry in extra-shapes-third.js). Millimeters, M5-sized.
// Examples are built from the field table below so the English and Arabic phrases always match the limits.
const AR = { diameter: 'قطر', height: 'ارتفاع', width: 'عرض', depth: 'عمق', thickness: 'سمك', hole: 'فتحة', wall: 'سمك الجدار', side: 'ضلع' };
const arDigits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');
const make = (nameEn, nameAr, aliases, fields, primary) => {
  const items = Object.entries(fields).map(([k, [, , v]]) => [k, v]);
  const en = nameEn + ', ' + items.map(([k, v]) => `${k} ${v} mm`).join(', ');
  const ar = nameAr + ' ' + items.map(([k, v]) => `${AR[k]} ${arDigits(v)} مم`).join(' و');
  return { extra: true, names: [nameEn, nameAr], aliases, fields, example: [en, ar], ...(primary && Object.keys(fields).length === 1 ? { primary: Object.keys(fields)[0] } : {}) };
};
const r = (lo, hi, v) => [lo, hi, v];

export const thirdCatalog = {
  hexplate: make('Hexagon plate', 'لوح سداسي', 'hexagon plate|hexagonal plate|hexagon tile|honeycomb tile|لوح سداسي|بلاط[هة] سداسي[هة]', { diameter: r(10, 200, 60), thickness: r(1, 40, 5) }),
  squareplate: make('Square plate', 'لوح مربع', 'square plate|square tile|tile|لوح مربع|بلاط[هة]', { side: r(10, 200, 60), thickness: r(1, 40, 4) }),
  roundrect: make('Rounded plate', 'لوح بزوايا دائرية', 'rounded plate|rounded rectangle|rounded rectangular plate|لوح بزوايا دائري[هة]', { width: r(10, 220, 80), depth: r(10, 200, 50), thickness: r(1, 30, 4) }),
  rhombus: make('Rhombus', 'معين', 'rhombus|rhomboid|معين', { width: r(10, 200, 60), depth: r(10, 200, 90), thickness: r(1, 30, 4) }),
  trapezoid: make('Trapezoid', 'شبه منحرف', 'trapezoid|trapezium|شبه منحرف', { width: r(10, 200, 90), depth: r(10, 200, 50), thickness: r(1, 30, 4) }),
  semicircle: make('Semicircle', 'نصف دائرة', 'semicircle|half circle|half disc|half disk|نصف دائر[هة]', { diameter: r(20, 220, 100), thickness: r(1, 40, 4) }),
  shelfbracket: make('Shelf bracket', 'كتيفة رف', 'shelf bracket|support bracket|wall bracket|كتيف[هة] رف|كتيف[هة]', { width: r(8, 150, 20), depth: r(20, 150, 60), height: r(20, 150, 60), thickness: r(2, 12, 4) }),
  peg: make('Peg', 'وتد', 'peg|dowel|wooden pin|وتد|دبوس', { diameter: r(3, 60, 10), height: r(8, 150, 40) }),
  soapdish: make('Soap dish', 'علبة صابون', 'soap dish|soap tray|soap holder|علب[هة] صابون|حامل صابون', { width: r(40, 200, 100), depth: r(30, 150, 70), height: r(8, 60, 20), wall: r(1, 10, 2.5) }),
  toothholder: make('Toothbrush holder', 'حامل فرشاة أسنان', 'toothbrush holder|toothbrush stand|حامل فرش(?:ا)?[هة] [أا]سنان|حامل فرش(?:ا)?[هة]', { diameter: r(30, 120, 70), height: r(40, 200, 100), hole: r(8, 30, 20) }),
  keyrack: make('Key rack', 'شماعة مفاتيح', 'key rack|key holder|key hanger|key board|شماع[هة] مفاتيح|حامل مفاتيح', { width: r(60, 220, 140), height: r(25, 120, 40) }),
  headphone: make('Headphone stand', 'حامل سماعة', 'headphone stand|headphones stand|headset stand|headphone holder|حامل سماع[هة]|حامل سماعات', { diameter: r(60, 200, 100), height: r(100, 240, 200) }),
  napkinring: make('Napkin ring', 'حلقة مناديل', 'napkin ring|serviette ring|napkin holder ring|حلق[هة] مناديل|حلق[هة] فوط', { diameter: r(30, 80, 45), width: r(8, 60, 30), thickness: r(1.5, 8, 3) }),
  bead: make('Bead', 'خرزة', 'bead|خرز[هة]|حب[هة] خرز', { diameter: r(6, 80, 20), hole: r(1, 10, 3) }),
  wheel: make('Wheel', 'عجلة', 'wheel|tyre|tire|عجل[هة]|كفر', { diameter: r(20, 150, 60), width: r(5, 60, 15), hole: r(2, 20, 6) }),
  domino: make('Domino', 'دومينو', 'domino|دومينو', { width: r(20, 100, 50), depth: r(10, 50, 25), thickness: r(3, 20, 8) }),
  pencil: make('Pencil', 'قلم رصاص', 'pencil|قلم رصاص', { diameter: r(6, 40, 10), height: r(40, 240, 150) }),
  bookmark: make('Bookmark', 'فاصل كتاب', 'bookmark|فاصل كتاب|فاصل صفحات', { width: r(15, 80, 30), depth: r(60, 220, 150), thickness: r(.8, 6, 2) }),
  frame: make('Picture frame', 'برواز', 'picture frame|photo frame|frame|برواز|إطار صور[هة]|اطار صور[هة]', { width: r(40, 220, 120), depth: r(40, 200, 90), thickness: r(2, 30, 6), wall: r(3, 40, 10) }),
  dumbbell: make('Dumbbell', 'دمبل', 'dumbbell|barbell|دمبل|دامبل|دمبلز', { diameter: r(20, 100, 50), height: r(40, 220, 120) }),
  hourglass: make('Hourglass', 'ساعة رملية', 'hourglass|sand ?timer|ساع[هة] رملي[هة]', { diameter: r(20, 120, 50), height: r(30, 200, 80) }),
  bell: make('Bell', 'جرس', 'bell|جرس', { diameter: r(20, 150, 60), height: r(20, 150, 60) }),
  apple: make('Apple', 'تفاحة', 'apple|تفاح[هة]', { diameter: r(20, 150, 60) }, true),
  icecream: make('Ice cream', 'آيس كريم', 'ice ?cream cone|ice ?cream|ايس كريم|آيس كريم|مثلجات', { height: r(40, 220, 120) }, true),
  cactus: make('Cactus', 'صبار', 'cactus|صبار', { height: r(30, 220, 100) }, true),
  openbox: make('Open box', 'علبة مفتوحة', 'open box|open top box|open[- ]top container|علب[هة] مفتوح[هة]', { width: r(20, 200, 80), depth: r(20, 200, 60), height: r(10, 150, 40), wall: r(1, 10, 2) }),
  cableclip: make('Wire clip', 'مشبك سلك', 'wire clip|cord clip|cable ring|مشبك سلك|مشبك أسلاك|مشبك اسلاك', { diameter: r(3, 40, 8), width: r(4, 40, 10), wall: r(1, 6, 2) }),
  pedestal: make('Pedestal', 'منصة', 'pedestal|plinth|display base|منص[هة]|قاعدة عرض', { diameter: r(20, 200, 80), height: r(5, 200, 40) }),
  buildbrick: make('Building brick', 'طوبة بناء', 'building brick|toy brick|lego brick|lego|طوب[هة] بناء|ليجو', { width: r(16, 128, 32), depth: r(8, 64, 16), height: r(4, 40, 9.6) }),
  guitarpick: make('Guitar pick', 'ريشة جيتار', 'guitar pick|plectrum|ريش[هة] جيتار', { width: r(15, 100, 30), thickness: r(.5, 6, 1.2) }),
  ibeam: make('I beam', 'عارضة I', 'i[- ]beam|h[- ]beam|عارض[هة] i', { width: r(10, 100, 30), depth: r(20, 220, 100), height: r(10, 100, 30), thickness: r(1.5, 12, 3) }),
  allenkey: make('Hex key', 'مفتاح ألن', 'allen key|hex key|مفتاح [أا]لن', { diameter: r(2, 12, 4), width: r(20, 120, 50), height: r(40, 200, 90) }),
  snowflake: make('Snowflake', 'ندفة ثلج', 'snowflake|ندف[هة] ثلج|ندف[هة]', { diameter: r(30, 220, 90), thickness: r(1, 20, 3) }),
  bottle: make('Bottle', 'زجاجة', 'bottle|زجاج[هة]|قنين[هة]', { diameter: r(20, 100, 50), height: r(40, 220, 120) }),
  bulb: make('Light bulb', 'لمبة', 'light bulb|bulb|lamp bulb|لمب[هة]|مصباح', { diameter: r(20, 120, 60) }, true),
  table: make('Table', 'ترابيزة', 'table|ترابيز[هة]|طاول[هة]', { width: r(30, 220, 100), depth: r(30, 200, 60), height: r(20, 200, 50) }),
  chair: make('Chair', 'كرسي', 'chair|كرسي', { width: r(20, 150, 40), depth: r(20, 150, 40), height: r(30, 220, 80) }),
  bookshelf: make('Bookshelf', 'مكتبة كتب', 'bookshelf|bookcase|مكتب[هة] كتب|رف كتب', { width: r(30, 220, 90), depth: r(15, 150, 30), height: r(30, 240, 120), thickness: r(2, 12, 4) }),
  battery: make('Battery', 'بطارية', 'battery|بطاري[هة]', { diameter: r(8, 60, 14), height: r(20, 150, 50) }),
  // Test prints for the first M5 day (owner request 10 Dec 2026).
  calcube: make('Calibration cube', 'مكعب معايرة', 'calibration cube|xyz cube|test cube|مكعب معاير[هة]|مكعب اختبار', { side: r(10, 50, 20) }, true),
  toltest: make('Tolerance test', 'اختبار الخلوص', 'tolerance test|clearance test|fit test|اختبار (?:ال)?خلوص|اختبار (?:ال)?تركيب', { diameter: r(3, 12, 6) }, true),
  // Desk set with soft edges (owner request 12 Dec 2026).
  desktray: make('Desk tray', 'صينية مكتب', 'desk tray|valet tray|صيني[هة] (?:ال)?مكتب', { width: r(80, 220, 180), depth: r(60, 200, 130), height: r(14, 60, 28), wall: r(2, 8, 3.2) }),
  traycup: make('Tray cup', 'كوب الصينية', 'tray cup|desk cup|كوب (?:ال)?صيني[هة]|كوب (?:ال)?مكتب', { width: r(30, 120, 55), depth: r(30, 120, 55), height: r(20, 120, 45), wall: r(1.6, 6, 2.6) }),
  hexbolt: make('Hex bolt', 'مسمار سداسي', 'hex bolt|hexagon bolt|hex screw|مسمار سداسي|براغي سداسي', { diameter: r(3, 40, 10), height: r(8, 150, 40) }),
};
export const thirdAxes = {
  roundrect: ['width', 'depth', 'thickness'], rhombus: ['width', 'depth', 'thickness'], trapezoid: ['width', 'depth', 'thickness'],
  shelfbracket: ['width', 'depth', 'height'], desktray: ['width', 'depth', 'height'], traycup: ['width', 'depth', 'height'], soapdish: ['width', 'depth', 'height'], domino: ['width', 'depth', 'thickness'],
  bookmark: ['width', 'depth', 'thickness'], frame: ['width', 'depth', 'thickness'], openbox: ['width', 'depth', 'height'],
  buildbrick: ['width', 'depth', 'height'], ibeam: ['width', 'depth', 'height'], table: ['width', 'depth', 'height'],
  chair: ['width', 'depth', 'height'], bookshelf: ['width', 'depth', 'height'],
};
// Words the generic "unsupported detail" check rejects but that are the name of these shapes.
export const thirdDetailOk = { hexplate: 'hexagonal|hexagon|سداسي', hexbolt: 'hexagonal|hexagon|hex|سداسي', allenkey: 'hexagonal|hex' };
