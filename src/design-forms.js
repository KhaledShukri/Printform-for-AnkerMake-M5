import { extraCatalog } from './extra-catalog.js';
export const designForms = {
  stand: {
    standard: { names: ['Classic backrest', 'ظهر تقليدي'], words: /\bclassic\b|ظهر تقليدي/u },
    frame: { names: ['Open frame', 'إطار مفتوح'], words: /\bopen[- ]frame\b|[إا]طار مفتوح/u },
    wedge: { names: ['Solid wedge', 'قاعدة مثلثة مصمتة'], words: /\b(?:solid )?wedge\b|قاعد[هة] مثلث[هة]|مثلث مصمت/u },
    rails: { names: ['Twin rails', 'دعامتان'], words: /\btwin[- ]rails?\b|دعامت(?:ان|ين)/u },
  },
  box: {
    standard: { names: ['Straight corners', 'زوايا قائمة'], words: /\bstraight corners\b|زوايا قائم[هة]/u },
    rounded: { names: ['Rounded corners', 'زوايا مدوّرة'], words: /\brounded(?: corners)?\b|زوايا مدو[ّ]?ر[هة]/u },
  },
  tray: {
    standard: { names: ['Straight compartments', 'خانات بزوايا قائمة'], words: /\bstraight compartments\b|خانات بزوايا قائم[هة]/u },
    rounded: { names: ['Rounded compartments', 'خانات مدوّرة'], words: /\brounded(?: compartments)?\b|خانات مدو[ّ]?ر[هة]/u },
  },
  cable: {
    standard: { names: ['Solid block', 'كتلة واحدة'], words: /\bsolid block\b|كتل[هة] واحد[هة]/u },
    comb: { names: ['Separated clips', 'مشابك منفصلة'], words: /\bseparated clips\b|مشابك منفصل[هة]/u },
  },
  pen: {
    standard: { names: ['Straight cup', 'مقلمة مستقيمة'], words: /\bstraight cup\b|مقلم[هة] مستقيم[هة]/u },
    tapered: { names: ['Flared cup', 'مقلمة واسعة من فوق'], words: /\b(?:flared|tapered)\b|واسع[هة] من فوق/u },
  },
  hook: {
    standard: { names: ['Single hook', 'خطاف واحد'], words: /\bsingle hook\b|خطاف واحد/u },
    double: { names: ['Double hook', 'خطاف مزدوج'], words: /\bdouble hook\b|خطاف مزدوج/u },
  },
  coaster: {
    standard: { names: ['Round', 'دائرية'], words: /\bround\b|دائري[هة]/u },
    square: { names: ['Rounded square', 'مربعة بزوايا مدوّرة'], words: /\bsquare\b|مربع[هة]/u },
  },
  pot: {
    standard: { names: ['Flared walls', 'واسع من فوق'], words: /\bflared\b|واسع من فوق/u },
    straight: { names: ['Straight walls', 'جوانب مستقيمة'], words: /\bstraight walls?\b|جوانب مستقيم[هة]/u },
  },
  saucer: {
    standard: { names: ['Round', 'دائري'], words: /\bround\b|دائري/u },
    square: { names: ['Rounded square', 'مربع بزوايا مدوّرة'], words: /\bsquare\b|مربع/u },
  },
  nameplate: {
    standard: { names: ['Rectangular plate', 'لوحة مستطيلة'], words: /\brectangular\b|لوح[هة] مستطيل[هة]/u },
    rounded: { names: ['Rounded plaque', 'لوحة بزوايا مدوّرة'], words: /\brounded\b|زوايا مدو[ّ]?ر[هة]/u },
  },
  keytag: {
    standard: { names: ['Rounded ends', 'أطراف دائرية'], words: /\brounded ends\b|[أا]طراف دائري[هة]/u },
    badge: { names: ['Angled corners', 'زوايا مشطوفة'], words: /\b(?:angled corners|badge shape)\b|زوايا مشطوف[هة]/u },
  },
  ball: {
    standard: { names: ['Smooth', 'ملساء'], words: /\bsmooth\b|ملساء/u },
    faceted: { names: ['Faceted', 'بأوجه هندسية'], words: /\bfaceted\b|[أا]وجه هندسي[هة]/u },
  },
};

// The extra description-only shapes have one form; the words regex never matches, so no description picks a form.
for (const kind of Object.keys(extraCatalog)) designForms[kind] = { standard: { names: ['Standard', 'عادي'], words: /(?!)/u } };
