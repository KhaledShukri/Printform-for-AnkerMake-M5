import { fitControl } from './fit-setting.js';
import { initDirectPrint } from './direct-print.js';
import { initPhotoStudio } from './photo-studio.js';
import { initImportStudio } from './import-studio.js';
import { initWorkflowChoices } from './workflow-choices.js';
import { initModeChoice } from './mode-choice.js';
import { initSizesPage } from './sizes-page.js';
import { initPreviewPage } from './preview-page.js';
import { initContact } from './contact.js';
import { initDescriptionStudio } from './description-studio.js';
import {initSketchStudio} from './sketch-studio.js';
import {initCustomStudio} from './custom-studio.js';
import {initAIDesignStudio} from './ai-design-studio.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { colorHex, colors, defaults, standSeat, toSTL } from './design.js';
import { catalog, estimatePhone, fitStand, normalizeDesign, parseRequest } from './catalog.js';
import { missingMessage } from './description-diagnostics.js';
import { colorStops, colorTriangles, parseHex, toColor3MF } from './model-colors.js';
import { isFoldedModel, modelFamilies, phoneFamilies, deviceBrandForFamily, deviceFamiliesForBrand } from './phone-models.js';
import { createDesign, createDesignLettering } from './shapes.js';
import { createDesignChoices, createFormChoices } from './design-choices.js';

const $ = id => document.getElementById(id);
const english = {
  title: '3D Print Assistant', intro: 'Choose an option below to get started.',
  requestLabel: 'Describe your design (optional)', phoneBrand: 'Brand', allBrands: 'All brands', otherBrand: 'Other / measured device',
  designCategories: 'Design categories', starterExamples: 'Ready-to-edit examples', designShape: 'Shape',
  phoneModel: 'Device model', device: 'Device', generic: 'Generic stand', manual: 'Enter measured dimensions',
  phoneFamily: 'Device family', allFamilies: 'All device families', folded: 'folded',
  foldedDims: 'This preset uses folded body dimensions.',
  foldedOnly: 'Foldable models use their closed measurements. Select a model and check its folded size.',
  missingPhoneSize: 'Enter the measured width, height and thickness to generate this stand.',
  phoneCase: 'With case', phoneWidth: 'Device width (mm)', phoneHeight: 'Device height (mm)', phoneThickness: 'Device thickness (mm)',
  fitFor: 'Fitted for', fitThickness: 'Thickness', fitUnit: 'mm', fitCustom: 'Custom device',
  fitBare: 'Without case', fitEstimate: 'With case · estimated', fitEdited: 'Edited measurements',
  barePhone: 'Manufacturer body dimensions. Adjust the fields to match your measured device.',
  caseEstimate: 'Case allowance is estimated. Measure the device with its case and replace these numbers.',
  measuredPhone: 'Using the measurements entered here.', lettering: 'Nameplate text',
  wall: 'Wall thickness', lid: 'Add a separate lid', hinge: 'Hinge (0 = no, 1 = yes)', magnets: 'Corner magnets (0 = no, 1 = yes)', compartments: 'Compartments', channels: 'Cable channels',
  diameter: 'Diameter', sideLength: 'Side length', hole: 'Screw hole diameter', ringHole: 'Ring hole diameter', drains: 'Drain holes',
  thickness: 'Plate thickness', baseThickness: 'Base thickness', relief: 'Letter height',
  tagLettering: 'Name on the tag', ballNote: 'Check the first layers of the ball for overhangs in your slicer.',
  unknownPhone: 'That model is outside the current list. Choose Enter measured dimensions to size the stand for it.',
  nameTooLong: 'Use up to 38 characters. Keep the lettering large enough to print.',
  invalidName: 'Use a short Arabic or English name, or make the plate wider.',
  measurementUnit: 'Enter positive measurements in millimeters or centimeters.',
  whichMeasurement: 'Say which measurement that size is, for example “width 8 cm” or “height 30 mm”.',
  conflict: 'Your description contradicts itself (the same measurement with two values, or a hinge without a lid). Keep one and try again.',
  measurementPrecision: 'Use no more than two decimal places in millimeter measurements.',
  slotRange: 'Use 0 mm to remove the slot or enter 8–30 mm.',
  traySpace: 'Use a wider tray, thinner walls, or fewer compartments.',
  unsupportedDetail: 'That feature is not available for this design. Use the dimensions and options shown below.',
  exportBody: 'Download box STL', exportLid: 'Download lid STL',
  partsSize: 'Box dimensions. The lid downloads separately.', completedPreview: 'Design preview complete',
  apply: 'Apply description', editDesign: 'Edit design', dimensions: 'Dimensions', reset: 'Reset', width: 'Width', depth: 'Base depth',
  height: 'Height', angle: 'Backrest angle', slot: 'Cable slot (0 to remove)', color: 'Product colors',
  baseColor: 'Body color', pickColor: 'Pick color', hexColor: 'HEX', lidColor: 'Lid color', matchBody: 'Match body',
  quickColors: 'Quick body colors', paletteSummary: 'Current body colors',
  addBand: 'Add color band', bandColor: 'Color band', bandHeight: 'Start height (%)', removeBand: 'Remove',
  letterColor: 'Raised letters',
  colorLetters: 'Color raised letters', exactLetters: 'Starts at the raised lettering',
  invalidColor: 'Enter a hex color such as #FF8800.', invalidBand: 'Use a different height between 1% and 99%.',
  exportColor: 'Color 3MF', exportLidColor: 'Lid color 3MF', exportPlan: 'Filament change plan', exportBoxColor: 'Box color 3MF',
  colorExportNote: 'Use the filament change plan to set up manual color swaps on the M5.',
  planTitle: 'Printform filament change plan',
  colorSaved: 'Color 3MF downloaded.', planSaved: 'Filament change plan downloaded.',
  planInstructions: 'Slice each part in eufyMake Studio using its original orientation and the AnkerMake M5 profile. Find each listed height on the layer slider and use + to add a pause before the first layer in the new color. Change the filament manually at the pause. Use the same material type for all colors.',
  planLid: 'Print the lid separately in this color',
  filament: 'Each band starts at a height measured from the print bed.', model: 'Phone stand', resetView: 'Reset view',
  playBuild: 'Play build preview', stopBuild: 'Stop preview',
  printing: 'Simulating the layers', rotating: 'Rotating the finished stand',
  fit: 'Phone in stand',
  cableFit: 'Example phone and cable route', noSlot: 'Cable slot is off',
  clearance: 'Example phone overhangs the backrest',
  orbit: 'Drag to rotate · Scroll or pinch to zoom', noWebGL: 'The 3D preview is unavailable on this device. STL export remains available.',
  approve: 'Approve design', approvedButton: 'Design approved', export: 'Download STL', studio: 'Print in eufyMake Studio',
  studioOne: 'On your Windows computer, import the downloaded STL in eufyMake Studio.',
  studioTwo: 'Select the M5 profile and your filament, then slice and check the preview.',
  studioThree: 'Confirm Print in Studio and choose your paired M5.', official: 'eufyMake Studio guide',
  refs: 'Find reference designs', refIntro: 'Find ideas on the original sites. Printform generates the model from your own settings.',
  footer: 'Printform · Browser-based design workspace', review: 'Review before export', approved: 'Approved · Ready to export',
  ready: 'Design updated. Check the model and dimensions.', unsupported: 'Choose a design from the categories or adjust the available fields.',
  empty: 'Enter a description or adjust the dimensions below.', failed: 'This design could not be generated. Reset the dimensions and try again.',
  depthNote: 'The base was extended to support this angle.', downloadReady: 'STL downloaded. Use the Studio steps below to print.',
  ocean: 'Blue', graphite: 'Graphite', coral: 'Coral', mint: 'Mint', ivory: 'Ivory'
};
const arabic = {
  title: 'مساعد الطباعة ثلاثية الأبعاد', intro: 'اختار طريقة من اللي تحت عشان تبدأ.',
  requestLabel: 'اوصف التصميم اللي عايزه (اختياري)', phoneBrand: 'البراند', allBrands: 'كل البراندات', otherBrand: 'براند آخر / مقاسات يدوية',
  designCategories: 'فئات التصميم', starterExamples: 'أمثلة جاهزة للتعديل', designShape: 'الشكل',
  phoneModel: 'موديل الجهاز', device: 'الجهاز', generic: 'ستاند عام', manual: 'أدخل المقاسات اللي قستها',
  phoneFamily: 'فئة الجهاز', allFamilies: 'كل فئات الأجهزة', folded: 'وهو مقفول',
  foldedDims: 'المقاسات دي للموبايل وهو مقفول.',
  foldedOnly: 'الستاند للموبايل القابل للطي بيستخدم مقاسه وهو مقفول. اختار الموديل وراجع المقاس.',
  missingPhoneSize: 'اكتب العرض والارتفاع والسمك اللي قستهم عشان الستاند يتولّد.',
  phoneCase: 'بالكفر', phoneWidth: 'عرض الجهاز (مم)', phoneHeight: 'ارتفاع الجهاز (مم)', phoneThickness: 'سمك الجهاز (مم)',
  fitFor: 'مقاس الستاند على', fitThickness: 'السمك', fitUnit: 'مم', fitCustom: 'جهاز بمقاسات يدوية',
  fitBare: 'من غير كفر', fitEstimate: 'بالكفر · تقديري', fitEdited: 'مقاسات معدّلة يدويًا',
  barePhone: 'دي مقاسات جسم الجهاز من الشركة. عدّلها لو المقاس الفعلي مختلف.',
  caseEstimate: 'المقاس بالكفر تقديري. قيس الجهاز بالكفر وسجّل المقاسات الفعلية هنا.',
  measuredPhone: 'التصميم بيستخدم المقاسات اللي كتبتها هنا.', lettering: 'الاسم على اللوحة',
  wall: 'سمك الحيطة', lid: 'غطا منفصل', hinge: 'مفصلة (0 = لا، 1 = نعم)', magnets: 'مغناطيس في الأركان (0 = لا، 1 = نعم)', compartments: 'عدد الخانات', channels: 'فتحات الكابل',
  diameter: 'القطر', sideLength: 'طول الضلع', hole: 'قطر فتحة المسمار', ringHole: 'قطر فتحة الحلقة', drains: 'فتحات التصريف',
  thickness: 'سمك اللوحة', baseThickness: 'سمك القاعدة', relief: 'ارتفاع الحروف',
  tagLettering: 'الاسم على الميدالية', ballNote: 'راجع الطبقات الأولى للكرة في برنامج الطباعة وشوف لو محتاجة دعامات.',
  unknownPhone: 'الموديل ده مش في القايمة. اختار إدخال المقاسات يدويًا واضبطه على جهازك.',
  nameTooLong: 'اكتب لحد ٣٨ حرف وخلي مقاس اللوحة يكفي الحروف.',
  invalidName: 'اكتب اسم قصير بالعربي أو الإنجليزي، أو وسّع اللوحة.',
  measurementUnit: 'اكتب مقاسات موجبة بالمليمتر أو السنتيمتر.',
  whichMeasurement: 'قول المقاس ده بتاع إيه، مثلًا «عرض 8 سم» أو «ارتفاع 30 مم».',
  conflict: 'الوصف فيه تعارض (نفس المقاس بقيمتين، أو مفصلة من غير غطا). سيب قيمة واحدة وجرّب تاني.',
  measurementPrecision: 'اكتب المقاس بالمليمتر بحد أقصى رقمين بعد العلامة العشرية.',
  slotRange: 'اكتب ٠ مم عشان تلغي الفتحة، أو اختار مقاس من ٨ لـ٣٠ مم.',
  traySpace: 'وسّع الصينية أو قلّل سمك الحيطان أو عدد الخانات.',
  unsupportedDetail: 'التفصيلة دي مش متاحة للتصميم ده. استخدم المقاسات والاختيارات اللي تحت.',
  exportBody: 'نزّل STL للعلبة', exportLid: 'نزّل STL للغطا',
  partsSize: 'دي مقاسات العلبة. الغطا بيتنزّل لوحده.', completedPreview: 'معاينة التصميم خلصت',
  apply: 'طبّق الوصف', editDesign: 'عدّل التصميم', dimensions: 'المقاسات', reset: 'رجّع المقاسات الأصلية', width: 'العرض', depth: 'عمق القاعدة',
  height: 'الارتفاع', angle: 'زاوية الظهر', slot: 'فتحة الشاحن (٠ لإلغائها)', color: 'ألوان المنتج',
  baseColor: 'لون القطعة الأساسي', pickColor: 'اختار اللون', hexColor: 'HEX', lidColor: 'لون الغطا', matchBody: 'نفس لون القطعة',
  quickColors: 'ألوان سريعة للقطعة', paletteSummary: 'ألوان القطعة الحالية',
  addBand: 'ضيف لون لطبقات', bandColor: 'لون الطبقات', bandHeight: 'يبدأ من ارتفاع (%)', removeBand: 'شيل اللون',
  letterColor: 'الحروف البارزة',
  colorLetters: 'لوّن الحروف البارزة', exactLetters: 'اللون يبدأ من الحروف البارزة',
  invalidColor: 'اكتب كود لون زي #FF8800.', invalidBand: 'اكتب ارتفاع مختلف من ١٪ لـ٩٩٪.',
  exportColor: 'نزّل 3MF بالألوان', exportLidColor: 'نزّل 3MF للغطا', exportPlan: 'خطة تبديل الخيط', exportBoxColor: 'نزّل 3MF للعلبة',
  colorExportNote: 'استخدم خطة تبديل الخيط عشان تضبط تغيير الألوان يدويًا على الـM5.',
  planTitle: 'خطة تبديل ألوان الخيط من Printform',
  colorSaved: 'ملف 3MF بالألوان اتنزّل.', planSaved: 'خطة تبديل الخيط اتنزّلت.',
  planInstructions: 'اعمل Slice لكل قطعة في اتجاهها الأصلي في eufyMake Studio على إعداد AnkerMake M5. طابق الارتفاعات من شريط الطبقات واستخدم + لإضافة وقفة قبل أول طبقة باللون الجديد. بدّل الخيط يدويًا عند الوقفة. استخدم نفس نوع الخامة لكل الألوان.',
  planLid: 'اطبع الغطا لوحده باللون ده',
  filament: 'كل لون بيبدأ عند ارتفاع محسوب من سطح الطباعة.', model: 'ستاند موبايل', resetView: 'رجّع زاوية العرض',
  playBuild: 'شغّل معاينة الطباعة', stopBuild: 'وقّف المعاينة',
  printing: 'محاكاة الطباعة طبقة طبقة', rotating: 'الستاند من كذا زاوية',
  fit: 'الموبايل على الستاند',
  cableFit: 'موبايل كمثال ومسار كابل الشاحن', noSlot: 'فتحة الشاحن مقفولة',
  clearance: 'الموبايل في المثال أعرض من ظهر الستاند',
  orbit: 'اسحب عشان تلفّه · كبّر بإصبعين أو بعجلة الماوس', noWebGL: 'المعاينة ثلاثية الأبعاد مش متاحة على الجهاز ده. تنزيل STL متاح.',
  approve: 'اعتمد التصميم', approvedButton: 'تم اعتماد التصميم', export: 'نزّل STL', studio: 'الطباعة في eufyMake Studio',
  studioOne: 'افتح ملف STL اللي نزلته في eufyMake Studio على الكمبيوتر.',
  studioTwo: 'اختار إعداد M5 والخامة، واضغط Slice وراجع المعاينة.',
  studioThree: 'اضغط Print في Studio واختار طابعة M5 المرتبطة.', official: 'دليل eufyMake Studio',
  refs: 'دور على أفكار للتصميم', refIntro: 'دور على أفكار في المواقع الأصلية. Printform بيولّد المجسّم من المقاسات اللي اخترتها.',
  footer: 'Printform · أداة تصميم في المتصفح', review: 'راجع التصميم قبل التنزيل', approved: 'معتمد · جاهز للتنزيل',
  ready: 'التصميم اتحدّث. راجع الشكل والمقاسات.', unsupported: 'اختار تصميم من الفئات أو عدّل الحقول المتاحة.',
  empty: 'اكتب وصف أو عدّل المقاسات من تحت.', failed: 'التصميم ما اتجهزش. رجّع المقاسات الأصلية وجرب تاني.',
  depthNote: 'عمق القاعدة اتزاد عشان يدعم الزاوية دي.', downloadReady: 'ملف STL اتنزّل. اتبع خطوات Studio اللي تحت عشان تطبع.',
  ocean: 'أزرق', graphite: 'فحمي', coral: 'مرجاني', mint: 'أخضر نعناعي', ivory: 'عاجي'
};

let lng = 'en';
let kind = 'stand';
let dimensions = { ...defaults };
let phone = { model: '', withCase: false, size: estimatePhone('', false) };
let phoneFamily = 'all';
let phoneBrand = 'all';
let renderedPhoneBrand;
let renderedPhoneFamily;
let renderedPhoneLanguage;
let approved = false;
let faces = null;
let parts = null;
let designHeight = 0;
let bands = [];
let lidHex = '';
let message = '';
let messageArgs = null;
let preview = null;
let previewPhase = '';
let previewPlaying = false;
const fields = new Map();
const swatches = new Map();

function copy() {
  return lng === 'en' ? english : arabic;
}

function announce(key, args = null) {
  message = key;
  messageArgs = args;
  $('request-status').hidden = !key;
  if (key === 'range') {
    const field = copy()[args.field];
    $('request-status').textContent = lng === 'en' ? `This size is not allowed. ${field}: enter a value from ${args.range[0]} to ${args.range[1]}.`
      : `المقاس ده غير مسموح. ${field} لازم يكون من ${args.range[0]} لـ${args.range[1]}.`;
  } else if (key === 'missing') {
    $('request-status').textContent = missingMessage(args, lng);
  } else if (key === 'unused') {
    askUnused(args);
  } else {
    $('request-status').textContent = key ? copy()[key] : '';
  }
}

// A number the parser could not place: show what the design will be and let the user decide before anything changes.
function askUnused({ result, raw, presetType }) {
  const en = lng === 'en', t = copy(), box = $('request-status');
  const unit = field => field === 'angle' ? '°' : ['compartments', 'channels', 'drains'].includes(field) ? '' : en ? ' mm' : ' مم';
  const sizes = Object.keys(catalog[result.kind].fields).filter(field => !['lid', 'hinge', 'magnets'].includes(field))
    .map(field => `${t[field] ?? field}: ${result.values[field]}${unit(field)}`).join(en ? ', ' : '، ');
  const numbers = result.unused.join(en ? ', ' : '، ');
  box.textContent = en
    ? `I could not tell what ${numbers} mm belongs to, so it will not be used. The design will be: ${sizes}. Continue like this?`
    : `الرقم ${numbers} مم ما عرفتش هو بتاع إيه، فمش هيتطبق. المقاس هيبقى: ${sizes}. تكمل كده؟`;
  const yes = document.createElement('button'), no = document.createElement('button');
  yes.type = no.type = 'button';
  yes.id = 'request-continue';
  no.id = 'request-edit';
  yes.textContent = en ? 'Continue like this' : 'كمّل كده';
  no.textContent = en ? 'No, let me edit' : 'لا، هعدّل';
  yes.onclick = () => applyDescription(raw, presetType, true);
  no.onclick = () => { announce(''); $('request').focus(); };
  box.append(document.createElement('br'), yes, ' ', no);
}

function showPhase(phase, playing = previewPlaying) {
  previewPhase = phase;
  previewPlaying = playing;
  $('play-build').textContent = copy()[playing ? 'stopBuild' : 'playBuild'];
  const size = phone.size;
  $('build-status').textContent = phase === 'fit'
    ? `${copy().fit} · ${size.width} × ${size.height} × ${size.thickness} mm`
    : phase ? copy()[phase] : '';
  const docked = ['fit', 'cableFit', 'noSlot'].includes(phase);
  $('fit-note').textContent = docked && !phone.model && dimensions.width - 12 < size.width ? copy().clearance : '';
}

function buildFields() {
  fields.clear();
  $('dimension-list').replaceChildren();
  for (const [name, [min, max]] of Object.entries(catalog[kind].fields)) {
    const label = document.createElement('label');
    const caption = document.createElement('span');
    const input = document.createElement('input');
    input.id = 'measure-' + name;
    if (name === 'lid') {
      input.type = 'checkbox';
      label.className = 'check-option';
      label.append(input, caption);
    } else {
      const measure = document.createElement('span');
      const unit = document.createElement('span');
      input.type = 'number';
      input.min = min;
      input.max = max;
      const count = ['compartments', 'channels', 'drains', 'hinge', 'magnets'].includes(name);
      input.step = count || name === 'angle' ? '1' : '.01';
      measure.className = 'measure';
      measure.dir = 'ltr';
      unit.className = 'micro';
      unit.textContent = name === 'angle' ? '°' : count ? '' : 'mm';
      measure.append(input, unit);
      label.append(caption, measure);
    }
    $('dimension-list').append(label);
    fields.set(name, { input, caption });
    input.addEventListener('change', () => {
      if (input.value !== '') {
        const value = input.type === 'checkbox' ? Number(input.checked) : input.value;
        dimensions = normalizeDesign(kind, { ...dimensions, [name]: value });
      }
      announce('');
      update();
    });
  }
  // Box lids and hinges use the saved fit clearance (src/fit-setting.js).
  if (kind === 'box') { fitBox.language(lng); $('dimension-list').append(fitBox.element); }
}
const fitBox = fitControl('measure-fit', () => { announce(''); update(); });

const quickColors = [
  ...Object.entries(colors).map(([name, hex]) => ({ value: name, hex, names: [english[name], arabic[name]] })),
  ...[
    ['#ffffff', 'White', 'أبيض'], ['#14151a', 'Black', 'أسود'], ['#e93445', 'Red', 'أحمر'],
    ['#f98532', 'Orange', 'برتقالي'], ['#ffd650', 'Yellow', 'أصفر'], ['#a4d94f', 'Lime', 'أخضر ليموني'],
    ['#19a88b', 'Teal', 'أخضر بترولي'], ['#55c7f2', 'Sky blue', 'أزرق سماوي'], ['#925ce3', 'Violet', 'بنفسجي'],
    ['#f570ab', 'Pink', 'وردي'], ['#a36342', 'Brown', 'بني'],
  ].map(([hex, en, ar]) => ({ value: hex, hex, names: [en, ar] })),
];

for (const { value, hex, names } of quickColors) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.style.setProperty('--swatch', hex);
  $('colors').append(button);
  swatches.set(hex, { button, names });
  button.addEventListener('click', () => setBaseColor(value));
}

function currentPalette() {
  const base = colorHex(dimensions.color);
  const letterHeight = catalog[kind].lettered ? dimensions.thickness : null;
  return { base, stops: colorStops(bands, designHeight, letterHeight), lid: lidHex || base };
}

function setBaseColor(color) {
  setPaletteMessage('');
  if (colorHex(dimensions.color) === colorHex(color)) return;
  dimensions = { ...dimensions, color };
  colorsChanged();
}

let recolorFrame = 0;
function colorsChanged() {
  approved = false;
  announce('');
  setPaletteMessage('');
  if (faces && preview && !recolorFrame) {
    recolorFrame = requestAnimationFrame(() => {
      recolorFrame = 0;
      if (faces) preview.recolor(faces, parts?.body.length, currentPalette());
    });
  }
  refreshLabels();
}

const percentFor = band => band.letters && designHeight ? dimensions.thickness / designHeight * 100 : band.percent;
const precise = value => Number(value.toFixed(2));
const accentColors = ['#ffaf38', '#62d6ab', '#9c6bff', '#ff5990', '#28cde9', '#e6e2d5', '#353d51', '#f46858'];
const bandRows = new Map();
const basePaint = { picker: $('base-color'), hex: $('base-color-hex') };
const lidPaint = { picker: $('lid-color'), hex: $('lid-color-hex') };
let paletteMessage = '';

function setPaletteMessage(key = paletteMessage) {
  paletteMessage = key;
  const status = $('palette-status');
  status.textContent = key ? copy()[key] : '';
  status.hidden = !key;
}

function syncPaint({ picker, hex }, value) {
  if (picker.value !== value) picker.value = value;
  const canonical = value.toUpperCase();
  if (hex.value !== canonical) hex.value = canonical;
}

function bindPaint(paint, getColor, setColor) {
  const { picker, hex } = paint;
  const choose = () => {
    setPaletteMessage('');
    setColor(picker.value);
    syncPaint(paint, getColor());
  };
  picker.addEventListener('input', choose);
  picker.addEventListener('change', choose);
  hex.addEventListener('change', () => {
    const entry = hex.value.trim();
    const value = parseHex(entry.startsWith('#') ? entry : '#' + entry);
    if (value) setColor(value);
    syncPaint(paint, getColor());
    setPaletteMessage(value ? '' : 'invalidColor');
  });
  hex.addEventListener('keydown', event => {
    if (event.key === 'Enter') hex.blur();
  });
}

function createBandRow(band) {
  const row = document.createElement('fieldset');
  row.className = 'color-band paint-slot';
  const heading = document.createElement('legend');
  row.append(heading);
  const inputs = document.createElement('div');
  inputs.className = 'paint-inputs band-inputs';
  row.append(inputs);
  function field(type) {
    const label = document.createElement('label');
    label.className = 'color-value';
    const caption = document.createElement('span');
    const input = document.createElement('input');
    input.type = type;
    input.dir = 'ltr';
    label.append(caption, input);
    inputs.append(label);
    return { label, caption, input };
  }
  const color = field('color');
  const code = field('text');
  code.input.maxLength = 7;
  code.input.spellcheck = false;
  code.input.autocomplete = 'off';
  const paint = { picker: color.input, hex: code.input };
  bindPaint(paint, () => band.color, value => {
    if (band.color === value) return;
    band.color = value;
    colorsChanged();
  });
  const height = field('number');
  height.input.min = '1';
  height.input.max = '99';
  height.input.step = '.01';
  height.input.addEventListener('change', () => {
    const percent = Number(height.input.value);
    if (!Number.isFinite(percent) || percent < 1 || percent > 99 ||
      bands.some(other => other !== band && Math.abs(percentFor(other) - percent) < .005)) {
      height.input.value = precise(percentFor(band));
      setPaletteMessage('invalidBand');
      return;
    }
    band.percent = percent;
    colorsChanged();
  });
  const details = document.createElement('div');
  details.className = 'row band-details';
  const zLabel = document.createElement('span');
  zLabel.className = 'micro';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'quiet';
  remove.addEventListener('click', () => {
    bands = bands.filter(other => other !== band);
    colorsChanged();
    $('add-color-band').focus();
  });
  details.append(zLabel, remove);
  row.append(details);
  $('color-bands').append(row);
  return { row, heading, color, code, paint, height, zLabel, remove };
}

function refreshColorControls() {
  const t = copy();
  const { base, stops, lid } = currentPalette();
  syncPaint(basePaint, base);
  syncPaint(lidPaint, lid);
  $('lid-color-field').hidden = !parts?.lid;
  $('lid-match-body').hidden = !lidHex;
  $('colors').setAttribute('aria-label', t.quickColors);
  for (const [hex, { button, names }] of swatches) {
    const name = names[lng === 'en' ? 0 : 1];
    button.title = name;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(base === hex));
  }
  const levels = [{ height: 0, color: base }, ...stops];
  const strip = $('palette-strip');
  strip.style.background = base;
  if (stops.length) {
    const segments = levels.map(({ height, color }, index) =>
      `${color} ${100 * height / designHeight}% ${100 * (levels[index + 1]?.height ?? designHeight) / designHeight}%`);
    strip.style.background = `linear-gradient(to right, ${segments.join(', ')})`;
  }
  strip.setAttribute('aria-label', `${t.paletteSummary}: ${levels.map(({ color }) => color.toUpperCase()).join(', ')}`);
  $('add-color-band').disabled = !faces || bands.length >= accentColors.length;
  $('color-letters').hidden = !catalog[kind].lettered;
  $('color-letters').disabled = !faces || bands.length >= accentColors.length || bands.some(band => band.letters);
  $('download-color').textContent = parts?.lid ? t.exportBoxColor : t.exportColor;
  $('download-color').disabled = !approved || !faces;
  $('download-lid-color').hidden = !parts?.lid;
  $('download-lid-color').disabled = !approved || !parts?.lid;
  $('download-color-plan').hidden = !stops.length && !parts?.lid;
  $('download-color-plan').disabled = !approved || !faces;
  $('color-export-note').hidden = !stops.length && !parts?.lid;
  $('color-caption').hidden = !bands.length;
  for (const [band, { row }] of bandRows) {
    if (bands.includes(band)) continue;
    row.remove();
    bandRows.delete(band);
  }
  for (const [index, band] of bands.entries()) {
    if (!bandRows.has(band)) bandRows.set(band, createBandRow(band));
    const { heading, color, code, paint, height, zLabel, remove } = bandRows.get(band);
    heading.textContent = band.letters ? t.letterColor : `${t.bandColor} ${index + 1}`;
    color.caption.textContent = t.pickColor;
    code.caption.textContent = t.hexColor;
    height.caption.textContent = t.bandHeight;
    height.label.hidden = Boolean(band.letters);
    height.input.value = precise(percentFor(band));
    syncPaint(paint, band.color);
    const z = band.letters ? dimensions.thickness : designHeight * band.percent / 100;
    zLabel.textContent = `${precise(z)} mm${band.letters ? ' · ' + t.exactLetters : ''}`;
    remove.textContent = t.removeBand;
    remove.setAttribute('aria-label', `${t.removeBand} · ${heading.textContent}`);
  }
  setPaletteMessage();
}

function refreshPhoneFit(t) {
  const card = $('preview-device');
  const { model, size, withCase, measured } = phone;
  card.hidden = kind !== 'stand' || !model || !Object.values(size).every(Number.isFinite);
  if (card.hidden) return;

  $('preview-device-name').textContent = model === 'custom' ? t.fitCustom : model;
  const source = measured ? t.fitEdited : withCase ? t.fitEstimate : t.fitBare;
  $('preview-device-source').textContent = isFoldedModel(model) ? source + ' · ' + t.folded : source;
  for (const axis of ['width', 'height', 'thickness']) {
    $('preview-phone-' + axis).textContent = precise(size[axis]);
  }
}

function refreshLabels() {
  fitBox.language(lng);
  const t = copy();
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  const languageIndex = lng === 'en' ? 0 : 1;
  $('request').placeholder = catalog[kind].example[languageIndex];
  for (const option of $('design-type').options) option.textContent = catalog[option.value].names[languageIndex];
  $('design-type').value = kind;
  refreshDesignChoices(kind, languageIndex);
  refreshFormChoices(kind, dimensions.form, languageIndex);
  $('preview-heading').textContent = catalog[kind].names[languageIndex];
  refreshPhoneOptions();
  $('phone-options').hidden = kind !== 'stand';
  $('phone-measurements').hidden = !phone.model;
  $('phone-case-label').hidden = phone.model === 'custom';
  $('phone-model').value = phone.model;
  $('phone-case').checked = phone.withCase;
  for (const key of ['width', 'height', 'thickness']) $('phone-' + key).value = phone.size[key] ?? '';
  const phoneNote = phone.model === 'custom' && Object.values(phone.size).some(n => n == null)
    ? t.missingPhoneSize : phone.measured ? t.measuredPhone : phone.withCase ? t.caseEstimate : t.barePhone;
  $('phone-note').textContent = isFoldedModel(phone.model) ? t.foldedDims + ' ' + phoneNote : phoneNote;
  refreshPhoneFit(t);
  $('lettering-field').hidden = !catalog[kind].lettered;
  $('lettering-label').textContent = kind === 'keytag' ? t.tagLettering : t.lettering;
  $('lettering').value = dimensions.text ?? '';
  $('ball-note').hidden = kind !== 'ball';
  $('language').textContent = lng === 'en' ? 'عربي' : 'English';
  $('language').setAttribute('aria-label', lng === 'en' ? 'Switch to Arabic' : 'Switch to English');
  $('language').lang = lng === 'en' ? 'ar' : 'en';
  $('status').textContent = approved ? t.approved : t.review;
  $('approve').textContent = approved ? t.approvedButton : t.approve;
  $('approve').disabled = approved || !faces;
  refreshDirectPrint();
  photoStudio.refresh();
  refreshImportStudio();
  refreshWorkflowChoices();
  refreshModeChoice();
  refreshSizesPage();
  refreshPreviewPage();
  descriptionStudio.refresh();
  sketchStudio.refresh();
  customStudio.refresh();
  aiStudio.refresh();
  $('download').disabled = !approved || !faces;
  $('download').textContent = parts?.lid ? t.exportBody : t.export;
  $('download-lid').hidden = !parts?.lid;
  $('download-lid').disabled = !approved || !parts?.lid;
  refreshColorControls();
  $('model-size').title = parts ? t.partsSize : '';
  $('depth-note').textContent = t.depthNote;
  for (const [name, { caption }] of fields) {
    if (name === 'hole' && kind === 'keytag') caption.textContent = t.ringHole;
    else if (name === 'diameter' && dimensions.form === 'square') caption.textContent = t.sideLength;
    else if (name === 'thickness' && !catalog[kind].lettered) caption.textContent = t.baseThickness;
    else caption.textContent = t[name];
  }
  announce(message, messageArgs);
  showPhase(previewPhase);
}

function initPreview(container) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
  catch { $('preview-unavailable').hidden = false; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.19;
  renderer.localClippingEnabled = true;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 4000);
  camera.up.set(0, 0, 1);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enablePan = false;
  orbit.minDistance = 18;
  orbit.maxDistance = 1900;
  orbit.maxPolarAngle = Math.PI / 2 + .18;
  scene.add(new THREE.HemisphereLight(0xeef5ff, 0x6577a0, 2.25));
  const light = new THREE.DirectionalLight(0xffffff, 3.3);
  light.position.set(-80, -90, 175);
  scene.add(light);
  const rim = new THREE.DirectionalLight(0xbdd1ff, 1.35);
  rim.position.set(85, 100, 110);
  scene.add(rim);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .39, metalness: .09 });
  const slice = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const example = new THREE.Group();
  example.visible = false;
  scene.add(example);
  const phone = new THREE.Group();
  example.add(phone);
  const body = new THREE.Mesh(new THREE.BoxGeometry(76, 12, 155),
    new THREE.MeshStandardMaterial({ color: 0x232b3e, roughness: .58 }));
  const screen = new THREE.Mesh(new THREE.BoxGeometry(70, .6, 146),
    new THREE.MeshStandardMaterial({ color: 0x405a7c, roughness: .27 }));
  screen.position.y = -6.1;
  phone.add(body, screen);
  const cableMaterial = new THREE.MeshStandardMaterial({ color: 0xffce73, roughness: .54 });
  let cable = null;
  let mesh = null;
  let modelSize = [82, 91, 89];
  let settings = defaults;
  let modelKind = 'stand';
  let deviceSize = estimatePhone('', false);
  let animation = 0;
  let playing = false;
  const render = () => renderer.render(scene, camera);
  function paint(next, bodyCount, palette) {
    const primary = bodyCount == null ? next : next.slice(0, bodyCount);
    const triangles = colorTriangles(primary, palette.base, palette.stops);
    if (bodyCount != null) triangles.push(...colorTriangles(next.slice(bodyCount), palette.lid));
    const position = new Float32Array(triangles.length * 9);
    const vertexColors = new Float32Array(position.length);
    const lookup = new Map();
    let pointer = 0;
    for (const { face, color } of triangles) {
      if (!lookup.has(color)) lookup.set(color, new THREE.Color(color).toArray());
      for (const vertex of face) {
        position.set(vertex, pointer);
        vertexColors.set(lookup.get(color), pointer);
        pointer += 3;
      }
    }
    const display = new THREE.BufferGeometry();
    display.setAttribute('position', new THREE.BufferAttribute(position, 3));
    display.setAttribute('color', new THREE.BufferAttribute(vertexColors, 3));
    display.computeVertexNormals();
    if (mesh) {
      mesh.geometry.dispose();
      mesh.geometry = display;
    } else {
      mesh = new THREE.Mesh(display, material);
      scene.add(mesh);
    }
  }
  const pose = (target, offset) => {
    orbit.target.copy(target);
    camera.position.copy(target).add(offset);
    orbit.update();
    render();
  };
  const stop = () => {
    cancelAnimationFrame(animation);
    playing = false;
    material.clippingPlanes = [];
    example.visible = false;
    showPhase('', false);
    render();
  };
  const reset = () => {
    stop();
    const [, depth, height] = modelSize;
    const size = Math.max(...modelSize);
    const offset = modelKind === 'stand' ? new THREE.Vector3(1.55, -2.26, 1.3) : new THREE.Vector3(.78, -1.52, 1.49);
    pose(new THREE.Vector3(0, depth * .49, height * .43), offset.multiplyScalar(size));
  };
  const moveExample = () => {
    const { width, height, thickness } = deviceSize;
    body.geometry.dispose();
    screen.geometry.dispose();
    body.geometry = new THREE.BoxGeometry(width, thickness, height);
    screen.geometry = new THREE.BoxGeometry(width - 6, .6, height - 9);
    screen.position.y = -thickness / 2 - .1;
    const tilt = THREE.MathUtils.degToRad(90 - settings.angle);
    phone.rotation.x = -tilt;
    const seat = standSeat(settings.angle, settings.sizePhone);
    const bottom = new THREE.Vector3(0, seat - thickness / 2 * Math.cos(tilt), 5 + thickness / 2 * Math.sin(tilt));
    phone.position.copy(bottom).add(new THREE.Vector3(0, 0, height / 2).applyEuler(phone.rotation));
    if (cable) {
      example.remove(cable);
      cable.geometry.dispose();
      cable = null;
    }
    if (!settings.slot) return;
    const path = new THREE.CatmullRomCurve3([
      bottom, new THREE.Vector3(0, 16, 2.7), new THREE.Vector3(0, 5, 2.4),
      new THREE.Vector3(0, -8, 2.4), new THREE.Vector3(8, -24, 2.4)
    ]);
    cable = new THREE.Mesh(new THREE.TubeGeometry(path, 24, 1.4, 8), cableMaterial);
    example.add(cable);
  };
  function play() {
    if (!mesh) return;
    if (playing) return reset();
    reset();
    const [, depth, height] = modelSize;
    const target = orbit.target.clone();
    const offset = camera.position.clone().sub(target);
    const around = offset.clone().applyAxisAngle(camera.up, -1.28);
    const fitTarget = new THREE.Vector3(0, depth * .48, deviceSize.height * .465);
    const fitOffset = new THREE.Vector3(116, -260, 125).multiplyScalar(deviceSize.height / 155);
    const cableTarget = new THREE.Vector3(0, 15, 20);
    const cableOffset = new THREE.Vector3(43, -83, 16);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish = (closeUp = false) => {
      playing = false;
      if (modelKind !== 'stand') {
        showPhase('completedPreview', false);
        return;
      }
      example.visible = true;
      showPhase(closeUp ? 'cableFit' : 'fit', false);
      pose(closeUp ? cableTarget : fitTarget, closeUp ? cableOffset : fitOffset);
    };
    if (reduced) return finish();
    playing = true;
    material.clippingPlanes = [slice];
    showPhase('printing', true);
    const start = performance.now();
    function frame(now) {
      const seconds = (now - start) / 1000;
      if (seconds < 3) {
        slice.constant = Math.floor(height * 5 * seconds / 3) / 5;
        render();
      } else if (seconds < 4.5) {
        material.clippingPlanes = [];
        if (previewPhase !== 'rotating') showPhase('rotating');
        const turn = THREE.MathUtils.smoothstep(seconds, 3, 4.5);
        pose(target, offset.clone().applyAxisAngle(camera.up, -1.28 * turn));
      } else if (modelKind !== 'stand') {
        finish();
        return;
      } else if (seconds < 6) {
        example.visible = true;
        const phase = settings.slot ? 'fit' : 'noSlot';
        if (previewPhase !== phase) showPhase(phase);
        const approach = THREE.MathUtils.smoothstep(seconds, 4.5, 5.5);
        pose(target.clone().lerp(fitTarget, approach), around.clone().lerp(fitOffset, approach));
      } else if (settings.slot && seconds < 7.2) {
        if (previewPhase !== 'cableFit') showPhase('cableFit');
        const approach = THREE.MathUtils.smoothstep(seconds, 6, 7.2);
        pose(fitTarget.clone().lerp(cableTarget, approach), fitOffset.clone().lerp(cableOffset, approach));
      } else {
        finish(Boolean(settings.slot));
        return;
      }
      animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }
  orbit.addEventListener('change', render);
  orbit.addEventListener('start', () => { if (playing) stop(); });
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }).observe(container);
  return {
    reset,
    play,
    clear() {
      if (mesh) {
        mesh.geometry.dispose();
        scene.remove(mesh);
        mesh = null;
      }
      stop();
    },
    recolor(next, bodyCount, palette) {
      paint(next, bodyCount, palette);
      render();
    },
    replace(next, size, designSettings, nextKind, nextPhone, bodyCount, palette) {
      paint(next, bodyCount, palette);
      modelSize = size;
      settings = designSettings;
      modelKind = nextKind;
      deviceSize = nextPhone;
      if (modelKind === 'stand') moveExample();
      reset();
    }
  };
}

function update() {
  approved = false;
  parts = null;
  designHeight = 0;
  if (kind === 'stand' && phone.model === 'custom' && Object.values(phone.size).some(n => n == null)) {
    faces = null;
    preview?.clear();
    $('model-size').textContent = '';
    $('depth-note').hidden = true;
    announce('missingPhoneSize');
    refreshLabels();
    return;
  }
  if (message === 'missingPhoneSize') announce('');
  if (kind === 'stand' && phone.model) dimensions = fitStand(dimensions, phone.size);
  for (const [name, { input }] of fields) {
    if (input.type === 'checkbox') input.checked = Boolean(dimensions[name]);
    else input.value = dimensions[name];
  }
  const terms = catalog[kind].names[0] + (kind === 'stand' && phone.model !== 'custom' && phone.model ? ' ' + phone.model : '');
  $('printables').href = 'https://www.printables.com/search/models?q=' + encodeURIComponent(terms);
  $('thingiverse').href = 'https://www.thingiverse.com/search?q=' + encodeURIComponent(terms) + '&type=things';
  try {
    if (kind === 'tray' && (dimensions.width - (dimensions.compartments + 1) * dimensions.wall) / dimensions.compartments < 6) {
      faces = null;
      preview?.clear();
      $('model-size').textContent = '';
      announce('traySpace');
      refreshLabels();
      return;
    }
    const lettering = catalog[kind].lettered ? createDesignLettering(kind, dimensions) : null;
    if (catalog[kind].lettered && !lettering) {
      faces = null;
      preview?.clear();
      $('model-size').textContent = '';
      announce('invalidName');
      refreshLabels();
      return;
    }
    const sizePhone = kind === 'stand' && phone.model ? phone.size : null;
    const design = createDesign(kind, dimensions, { phone: sizePhone, lettering });
    const { size } = design;
    designHeight = size[2];
    faces = design.faces;
    parts = design.parts ?? null;
    if (!faces.length) throw new Error('Empty model');
    $('model-size').textContent = size.join(' × ') + ' mm';
    $('depth-note').hidden = kind !== 'stand' || size[1] === dimensions.depth;
    preview?.replace(faces, design.previewSize ?? size, { ...dimensions, sizePhone }, kind, phone.size, parts?.body.length, currentPalette());
  } catch (error) {
    faces = null;
    parts = null;
    preview?.clear();
    $('model-size').textContent = '';
    announce('failed');
    console.error(error);
  }
  refreshLabels();
}

function setType(next) {
  kind = next;
  dimensions = normalizeDesign(kind);
  bands = [];
  lidHex = '';
  setPaletteMessage('');
  if (catalog[kind].lettered && lng === 'ar') dimensions.text = kind === 'keytag' ? 'نور' : 'اسمك';
  buildFields();
}

function addOption(parent, value, label) {
  parent.add(new Option(label, value));
}

for (const [value, type] of Object.entries(catalog)) if (!type.extra) addOption($('design-type'), value, type.names[0]);
const refreshDesignChoices = createDesignChoices({
  categories: $('design-categories'),
  designs: $('design-choices'),
}, changeDesignType);
const refreshFormChoices = createFormChoices($('design-forms'), form => {
  if ((dimensions.form ?? 'standard') === form) return;
  dimensions = normalizeDesign(kind, { ...dimensions, form });
  announce('');
  update();
});
addOption($('phone-family'), 'all', copy().allFamilies);
addOption($('phone-brand'), 'all', copy().allBrands);
for (const brand of ['Apple', 'Samsung']) addOption($('phone-brand'), brand, brand);
addOption($('phone-brand'), 'other', copy().otherBrand);

function refreshPhoneOptions() {
  if (phoneFamily === renderedPhoneFamily && phoneBrand === renderedPhoneBrand && lng === renderedPhoneLanguage) return;
  renderedPhoneBrand = phoneBrand;
  renderedPhoneFamily = phoneFamily;
  renderedPhoneLanguage = lng;
  const t = copy();
  $('phone-brand').options[0].textContent = t.allBrands;
  $('phone-brand').options[3].textContent = t.otherBrand;
  $('phone-brand').value = phoneBrand;
  $('phone-family').replaceChildren(new Option(t.allFamilies, 'all'));
  for (const family of deviceFamiliesForBrand(phoneBrand)) addOption($('phone-family'), family, family);
  $('phone-family').value = phoneFamily;
  const select = $('phone-model');
  select.replaceChildren(new Option(t.generic, ''), new Option(t.manual, 'custom'));
  for (const [family, models] of Object.entries(phoneFamilies)) {
    if (phoneBrand !== 'all' && deviceBrandForFamily(family) !== phoneBrand) continue;
    if (phoneFamily !== 'all' && phoneFamily !== family) continue;
    const group = document.createElement('optgroup');
    group.label = family;
    for (const model of Object.keys(models)) {
      group.append(new Option(isFoldedModel(model) ? `${model} (${t.folded})` : model, model));
    }
    if (group.childElementCount) select.append(group);
  }
}

function changeDesignType(next) {
  if (next === kind) return;
  setType(next);
  $('request').value = '';
  announce('');
  update();
}
$('design-type').addEventListener('change', () => changeDesignType($('design-type').value));
function selectPhone(model, blankMeasurements = false) {
  const family = modelFamilies.get(model);
  if (family) {
    phoneFamily = family;
    phoneBrand = deviceBrandForFamily(family);
  }
  const size = blankMeasurements ? { width: null, height: null, thickness: null }
    : model === 'custom' ? { ...phone.size } : estimatePhone(model, false);
  phone = { model, withCase: false, size, measured: model === 'custom' };
  dimensions.width = defaults.width;
  announce('');
  update();
}
$('phone-model').addEventListener('change', () => selectPhone($('phone-model').value));
$('phone-brand').addEventListener('change', () => {
  phoneBrand = $('phone-brand').value;
  phoneFamily = 'all';
  selectPhone('');
});
$('phone-family').addEventListener('change', () => {
  phoneFamily = $('phone-family').value;
  if (phoneFamily !== 'all' && !Object.keys(phoneFamilies[phoneFamily]).length) {
    selectPhone('custom', true);
  } else if (phoneFamily !== 'all' && phone.model && phone.model !== 'custom' && modelFamilies.get(phone.model) !== phoneFamily) {
    selectPhone('');
  } else {
    refreshLabels();
  }
});
$('phone-case').addEventListener('change', () => {
  phone.withCase = $('phone-case').checked;
  phone.size = estimatePhone(phone.model, phone.withCase);
  phone.measured = false;
  dimensions.width = defaults.width;
  announce('');
  update();
});
for (const key of ['width', 'height', 'thickness']) {
  const input = $('phone-' + key);
  input.addEventListener('change', () => {
    if (input.value) {
      phone.size[key] = Math.max(Number(input.min), Math.min(Number(input.max), Number(input.value)));
      phone.measured = true;
      if (key === 'width') dimensions.width = defaults.width;
    } else if (phone.model === 'custom') {
      phone.size[key] = null;
    }
    update();
  });
}
$('lettering').addEventListener('change', () => {
  dimensions.text = $('lettering').value.trim();
  announce('');
  update();
});
bindPaint(basePaint, () => colorHex(dimensions.color), setBaseColor);
bindPaint(lidPaint, () => lidHex || colorHex(dimensions.color), color => {
  if (lidHex === color) return;
  lidHex = color;
  colorsChanged();
});
$('lid-match-body').addEventListener('click', () => {
  lidHex = '';
  colorsChanged();
  lidPaint.picker.focus();
});
$('add-color-band').addEventListener('click', () => {
  const edges = [0, ...bands.map(percentFor).sort((a, b) => a - b), 100];
  let start = edges[0], end = edges[1];
  for (let i = 2; i < edges.length; i++) {
    if (edges[i] - edges[i - 1] > end - start) {
      start = edges[i - 1];
      end = edges[i];
    }
  }
  const band = { percent: precise((start + end) / 2), color: accentColors[bands.length] };
  bands.push(band);
  colorsChanged();
  bandRows.get(band).paint.picker.focus();
});
$('color-letters').addEventListener('click', () => {
  const at = dimensions.thickness / designHeight * 100;
  let band = bands.find(candidate => Math.abs(percentFor(candidate) - at) < .005);
  if (band) band.letters = true;
  else {
    band = { percent: at, letters: true, color: accentColors[bands.length] };
    bands.push(band);
  }
  colorsChanged();
  bandRows.get(band).paint.picker.focus();
});

function applyDescription(raw, presetType, confirmed = false) {
  if (!raw) return announce('empty');
  const result = presetType
    ? parseRequest(raw, presetType, normalizeDesign(presetType), presetType === 'stand' ? phone : {})
    : parseRequest(raw, kind, dimensions, phone, { requireSizes: true });
  if (result.error) return announce(result.error, result);
  if (result.unused && !confirmed) return announce('unused', { result, raw, presetType });
  if (presetType) $('request').value = raw;
  if (presetType || result.kind !== kind) setType(result.kind);
  dimensions = result.values;
  if (result.phone) {
    phone = result.phone;
    const family = modelFamilies.get(phone.model);
    if (family) phoneBrand = deviceBrandForFamily(family);
    if (phoneFamily !== 'all' && family && phoneFamily !== family) phoneFamily = family;
  }
  announce('ready');
  update();
}
$('request').addEventListener('input', () => { if (message === 'unused') announce(''); });  // an old question never applies to new words
$('request-form').addEventListener('submit', event => {
  event.preventDefault();
  applyDescription($('request').value.trim());
});
$('reset').addEventListener('click', () => {
  const form = dimensions.form;
  setType(kind);
  if (form) dimensions = normalizeDesign(kind, { ...dimensions, form });
  if (kind === 'stand') {
    phone = { model: '', withCase: false, size: estimatePhone('', false) };
    phoneFamily = 'all';
    phoneBrand = 'all';
  }
  $('request').value = '';
  announce('');
  update();
});
$('language').addEventListener('click', () => {
  lng = lng === 'en' ? 'ar' : 'en';
  refreshLabels();
});
$('home-view').addEventListener('click', () => preview?.reset());
$('play-build').addEventListener('click', () => {
  if (faces) preview?.play();
});
$('approve').addEventListener('click', () => {
  if (!faces) return;
  approved = true;
  refreshLabels();
});
function downloadFile(data, label, extension, type, messageKey) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `printform-${label}-m5.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('studio-instructions').open = true;
  $('status').textContent = copy()[messageKey];
}

function download(selected, label) {
  if (!approved || !selected) return;
  downloadFile(toSTL(selected), label, 'stl', 'model/stl', 'downloadReady');
}
const fileLabel = (label = kind === 'stand' ? 'phone-stand' : kind) => dimensions.form ? label + '-' + dimensions.form : label;
let descriptionStudio = null;
let sketchStudio = null, aiStudio = null, photoStudio = null;
// Shared modal must remain visible when CAD is hidden by workspace navigation.
document.getElementById('studio-workspace').append(document.getElementById('m5-setup'));
let refreshImportStudio;
let customStudio;
const currentWorkspace = () => document.getElementById('workflow-choices').dataset.active || 'design';
// The approved model of the open workspace (or of a panel that names itself), for printing and for the preview page.
const approvedModel = (part, source) => {
  if (source === 'custom') return customStudio?.getModel(part);
  const selected = currentWorkspace();
  if (selected === 'description') return descriptionStudio?.getModel(part);
  if (selected === 'sketch') return sketchStudio?.getModel(part);
  if (selected === 'ai') return aiStudio?.getModel(part);
  if (selected === 'photo') return photoStudio?.getModel(part);
  if (selected === 'import') return refreshImportStudio?.getModel(part);
  if (selected !== 'design') return null;
  const mesh = part === 'lid' ? parts?.lid : parts?.body ?? faces;
  return approved && mesh ? () => toSTL(mesh) : null;
};
const refreshDirectPrint = initDirectPrint({
  getLanguage: () => lng,
  getHeaders: context => {
    // Detailed models (a photo or a realistic library shape) print Fine when the quality is Automatic.
    // Import keeps the layer, infill and supports chosen in its own panel.
    if (context === 'import') return refreshImportStudio?.printHeaders();
    if (context === 'photo') return { 'X-Printform-Detail': '1' };
    // A support under a print-in-place hinge would glue it shut.
    const hinged = (context === 'design' && kind === 'box' && dimensions.hinge) || (context === 'description' && descriptionStudio?.hinged());
    const detailed = context === 'description' && descriptionStudio?.realistic();
    return { ...(hinged ? { 'X-Printform-No-Support': '1' } : {}), ...(detailed ? { 'X-Printform-Detail': '1' } : {}) };
  },
  getContext: currentWorkspace,
  getModel: approvedModel,
  onStatus: status => {descriptionStudio?.setPrintStatus({...status,text:status.context==='description'?status.text:''});sketchStudio?.setPrintStatus({...status,text:status.context==='sketch'?status.text:''});aiStudio?.setPrintStatus({...status,text:status.context==='ai'?status.text:''});photoStudio?.setPrintStatus({...status,text:status.context==='photo'?status.text:''});refreshImportStudio?.setPrintStatus({...status,text:status.context==='import'?status.text:''});customStudio?.setPrintStatus({...status,text:status.context==='custom'?status.text:''});},
});
descriptionStudio = initDescriptionStudio({getLanguage:()=>lng,onPrint:part=>refreshDirectPrint.print(part),onChange:()=>refreshDirectPrint.clearStatus()});
sketchStudio=initSketchStudio({getLanguage:()=>lng,onPrint:part=>refreshDirectPrint.print(part),onChange:()=>refreshDirectPrint.clearStatus()});
aiStudio=initAIDesignStudio({getLanguage:()=>lng,onPrint:part=>refreshDirectPrint.print(part),onChange:()=>refreshDirectPrint.clearStatus()});
photoStudio=initPhotoStudio({getLanguage:()=>lng,onPrint:part=>refreshDirectPrint.print(part),onChange:()=>refreshDirectPrint.clearStatus()});
customStudio=initCustomStudio($('custom-studio'),()=>lng,{onPrint:part=>refreshDirectPrint.print(part,'custom'),onChange:()=>refreshDirectPrint.clearStatus()});
refreshImportStudio = initImportStudio({ getLanguage: () => lng, onPrint: part => refreshDirectPrint.print(part), onChange: () => refreshDirectPrint.clearStatus() });
const refreshModeChoice = initModeChoice({ getLanguage: () => lng });
const refreshSizesPage = initSizesPage({ getLanguage: () => lng });
initContact({ getLanguage: () => lng });
const refreshWorkflowChoices = initWorkflowChoices({ getLanguage: () => lng, onSelect:()=>refreshDirectPrint() });
const refreshPreviewPage = initPreviewPage({ getLanguage: () => lng, getModel: approvedModel, getContext: currentWorkspace, onPrint: (part, source) => refreshDirectPrint.print(part, source) });
$('download').addEventListener('click', () => download(parts?.body ?? faces, fileLabel()));
$('download-lid').addEventListener('click', () => download(parts?.lid, fileLabel('box-lid')));
$('download-color').addEventListener('click', () => {
  if (!approved || !faces) return;
  const { base, stops } = currentPalette();
  const file = toColor3MF(colorTriangles(parts?.body ?? faces, base, stops));
  downloadFile(file, fileLabel(), '3mf', 'model/3mf', 'colorSaved');
});
$('download-lid-color').addEventListener('click', () => {
  if (!approved || !parts?.lid) return;
  const file = toColor3MF(colorTriangles(parts.lid, currentPalette().lid));
  downloadFile(file, fileLabel('box-lid'), '3mf', 'model/3mf', 'colorSaved');
});
$('download-color-plan').addEventListener('click', () => {
  if (!approved || !faces) return;
  const t = copy();
  const { base, stops, lid } = currentPalette();
  const lines = [t.planTitle, catalog[kind].names[lng === 'en' ? 0 : 1], '',
    t.planInstructions, '', `0 mm: ${base.toUpperCase()}`,
    ...stops.map(stop => `${precise(stop.height)} mm: ${stop.color.toUpperCase()}`)];
  if (parts?.lid) lines.push('', `${t.planLid} — ${lid.toUpperCase()}`);
  downloadFile(lines.join('\r\n') + '\r\n', fileLabel() + '-colors', 'txt', 'text/plain;charset=utf-8', 'planSaved');
});

buildFields();
preview = initPreview($('viewport'));
$('play-build').hidden = !preview;
update();
