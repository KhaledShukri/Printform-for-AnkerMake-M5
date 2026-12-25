const copy = {
  ar: {
    eyebrow: 'من الفكرة إلى قطعة بين إيديك', title: 'فكرتك. تصميمك. أول طبعة.',
    intro: 'Printform يحوّل اختياراتك ومقاساتك إلى مجسّم ثلاثي الأبعاد تراجعه وتعدّله، ثم تجهّزه للطباعة على AnkerMake M5.',
    note: 'بعد Sign In، الشعار بينزل على درجات ويقف يمين Welcome، وبعد عشر ثواني يفتح Design. فوق اليمين في الدخول والتصميم، «أونلاين الآن» بيعرض عدد جلسات المتصفحات النشطة. اختار البراند وعائلة الجهاز والموديل تحت Categories. كتابة الوصف اختيارية.',
    badge: 'دليل الاستخدام', location: 'HOW TO USE · مساعدة من داخل التصميم',
    heading: 'خمس خطوات، وأنت جاهز تبدأ', subheading: 'الخطوة الأولى بصور حقيقية من البرنامج على iPad A16. اضغط أي صورة لتكبيرها. باقي الرسومات توضيحية.',
    resume: 'العودة للتصميم', more: 'تفاصيل الخطوة',
    footer: 'افتح How to use فوق صفحة التصميم، ثم اختار User Guide في أي وقت. العودة للتصميم بتحافظ على كل تعديلاتك.',
    printTitle: 'قبل أول طبعة على M5',
    printNote: 'من صمّم من البداية افتح أدوات التخصيص للميداليات ولوحات الأسماء والقواطع. اكتب اسم أو اختار SVG للوجو. للقاطع استخدم SVG أو صورة شكل أسود واحد. اعرض المجسّم واعتمده قبل تنزيل STL أو 3MF. للطباعة المباشرة افتح Printform من المساعد المحلي على ويندوز أو الماك على 127.0.0.1:8765. جهّز ملف M5 وسجّل الطابعة في ankerctl. استخدم prusa-slicer-console.exe لويندوز أو PrusaSlicer.app للماك. الطباعة الفعلية على M5 لسه محتاجة اختبار.',
    steps: [
      ['اختار الموديل من القوائم', 'Apple iPad A16 مباشرة', ['تحت Categories مباشرة هتلاقي Device model. اختار Brand: Apple؛ قائمة الأمثلة الجاهزة اتشالت.', 'من Device family اختار iPad، ثم من Device اختار iPad (A16). المقاسات هتتطبق تلقائيًا.'], 'ابدأ من Brand: Apple أو Samsung، ثم اختار عائلة الجهاز والموديل. Description اختياري ومكانه تحت اختيار الموديل. راجع iPad (A16) في Fitted for: العرض 179.5 mm والارتفاع 248.6 mm والسُمك 7 mm. لو عليه كفر قيسه وعدّل المقاسات؛ استخدم Enter measured dimensions لموديل مش موجود. حامل الآيباد بالطول.'],
      ['خلّي التصميم على مقاسك', 'التعديلات والوصف اختياريين', ['بعد اختيار الموديل تقدر تعدّل Shape والألوان والمقاسات من الخيارات وتكمل للاعتماد من غير كتابة Description.', 'لو محتاج تعديلات إضافية، اكتب بالعربي أو الإنجليزي في Describe your design واضغط Apply description، ثم راجع النتيجة والموديل.'], 'اختيار الموديل يحدد مقاسات الجهاز. الوصف اختياري لتعديلات الحامل اللي البرنامج بيدعمها، ومش مطلوب تكرر اسم الموديل. تغيير اللون على الشاشة لا يغيّر خيط الطابعة تلقائيًا.'],
      ['لفّه وشوفه من كل ناحية', 'راجع الشكل والمقاسات قبل الاعتماد', ['اسحب داخل 3D preview للدوران، واستخدم العجلة أو إصبعين للتكبير.', 'راجع الأبعاد وبطاقة مقاسات الجهاز، وجرّب شكلًا تاني لو محتاج.'], 'اتأكد من الخلوص مع الكفر وفتحة الشحن وسُمك الجدران وحدود سطح الطابعة. المعاينة وحدها لا تثبت الملاءمة أو قوة القطعة؛ جرّب عينة صغيرة.'],
      ['اعتمد ونزّل ملفك', 'اختار صيغة التصدير المناسبة', ['اضغط Approve design بعد المراجعة. أي تعديل لاحق يحتاج اعتمادًا جديدًا.', 'اختار Download STL للمجسّم أو Color 3MF للاحتفاظ بألوان التصميم.'], 'لو التصميم علبة بغطاء، نزّل الجسم والغطاء كل واحد لوحده. لتصميم متعدد الألوان استخدم Filament change plan؛ الـM5 يحتاج تبديل الخيط يدويًا حسب خطة الطبقات.'],
      ['جهّز الطباعة وابدأ', 'راجع الطبقات، وبعدها اطبع', ['افتح الملف في برنامج تقطيع يدعم M5، واضبط الخامة والفوهة والدعامات ثم اضغط Slice.', 'راجع معاينة الطبقات والطابعة المختارة قبل تأكيد الطباعة.'], 'زر Print داخل Printform يحتاج إعداد المساعد المحلي أول مرة. بعد الإعداد، اختار الـM5 واحفظ الاختيار. لو مش متأكد إن المهمة وصلت، افحص الطابعة قبل إعادة الإرسال.']
    ]
  },
  en: {
    eyebrow: 'FROM AN IDEA TO SOMETHING YOU CAN HOLD', title: 'Your idea. Your design. Your first print.',
    intro: 'Printform turns your choices and measurements into a 3D model you can review, adjust and prepare for your AnkerMake M5.',
    note: 'After Sign In, the badge steps down to the right of Welcome. Design opens after ten seconds. Online now at the top right of Sign In and Design shows active browser sessions. Choose Brand, Device family and Device below Categories. A description is optional.',
    badge: 'User Guide', location: 'HOW TO USE · HELP INSIDE THE STUDIO',
    heading: 'Five steps to your first design', subheading: 'Step 1 uses real studio screenshots for iPad A16. Select any screenshot to enlarge it. The other drawings are illustrative.',
    resume: 'Back to design', more: 'Step details',
    footer: 'Open How to use at the top of the studio and choose User Guide whenever you need help. Back to design keeps all your edits.',
    printTitle: 'Before your first M5 print',
    printNote: 'Under Design from scratch, open Customization tools for keychains, nameplates and outline cutters. Type a name or select an SVG logo. For a cutter, use an SVG or a single black silhouette. Preview and approve before downloading STL or 3MF. For direct printing, open Printform at 127.0.0.1:8765 from the local helper on the Windows PC or Mac. Configure an M5 profile and register the printer in ankerctl. Use prusa-slicer-console.exe on Windows or PrusaSlicer.app on Mac. Physical M5 printing still needs hardware testing.',
    steps: [
      ['Choose the model from the dropdowns', 'Apple iPad A16, directly', ['Device model appears directly below Categories. Choose Apple under Brand; the ready-to-edit examples list has been removed.', 'Choose iPad in Device family, then iPad (A16) in Device. The device measurements apply automatically.'], 'Choose Apple or Samsung in Brand, then the device family and model. The optional Description field is directly below model selection. Check iPad (A16) in Fitted for: width 179.5 mm, height 248.6 mm, thickness 7 mm. Measure with the case if used; use Enter measured dimensions for an unlisted model. iPad stands use portrait orientation.'],
      ['Make it yours', 'Adjustments and description are optional', ['After choosing the model, use the Shape, color and measurement controls, then continue to approval without typing a Description.', 'For additional supported changes, optionally write in Arabic or English under Describe your design and select Apply description; review the result and selected model.'], 'The model selection sets the device measurements. A description is optional for supported changes to the stand; you do not need to repeat the model name. Screen colors do not automatically change the printer filament.'],
      ['See every angle', 'Review the shape and dimensions', ['Drag inside 3D preview to rotate; scroll or pinch to zoom.', 'Check dimensions and the device fit card. Try another shape if needed.'], 'Check case clearance, charging access, wall thickness and printer limits. A preview does not prove physical fit or strength. Test a small sample first.'],
      ['Approve and export', 'Choose the right file for the job', ['Select Approve design after reviewing. Further edits require approval again.', 'Use Download STL for geometry or Color 3MF to preserve design colors.'], 'Download a box and its lid separately. For multiple colors, use the Filament change plan and schedule manual filament swaps on the M5.'],
      ['Prepare your print', 'Check the layers, then print', ['Import the file into an M5-compatible slicer, set filament, nozzle and supports, then Slice.', 'Review the sliced layers and selected printer before confirming the print.'], 'Print in Printform needs the local helper configured first. Choose and save your M5 during setup. If delivery is uncertain, check printer state before trying again.']
    ]
  }
};

// Original explanatory diagrams; these are not screenshots or physical-print proofs.
const drawings = [
  '<rect x="18" y="17" width="204" height="112" rx="15"/><path d="M18 43h204"/><circle cx="32" cy="30" r="3"/><circle cx="43" cy="30" r="3"/><rect class="filled" x="33" y="57" width="48" height="55" rx="7"/><rect x="96" y="57" width="48" height="55" rx="7"/><rect x="159" y="57" width="48" height="55" rx="7"/><path d="m46 94 12-24 12 24Zm62 2V74h23v22m38 1 14-25 14 25"/>',
  '<path d="m32 106 59-23 107 23-59 24Zm59-23V28l49 18v84m0-84 49 17v46M91 28l-18 7"/><path class="measure" d="M35 38v51m-5-51h10m-10 51h10M61 134h124m-124-5v10m124-10v10"/><circle class="filled" cx="200" cy="29" r="9"/><circle cx="223" cy="29" r="9"/><circle cx="200" cy="52" r="9"/>',
  '<path class="orbit" d="M37 73c-17 40 164 65 170 14m-6 8 7-9 7 8M204 66c8-37-160-63-170-17m-4-9 4 10 11-3"/><path class="filled" d="m85 51 35-19 35 19v44l-35 20-35-20Z"/><path d="m85 51 35 21 35-21m-35 21v43"/><circle cx="187" cy="31" r="14"/><path d="m197 41 10 10"/>',
  '<path d="M54 21h78l25 26v79H54Z m78-105v26h25"/><path class="measure" d="m74 67 13 13 29-28"/><path d="M74 98h61m-61 12h40"/><rect class="filled" x="143" y="84" width="74" height="39" rx="12"/><path d="M161 105h38m-8-8 8 8-8 8"/>',
  '<path d="M47 121V23h146v98M60 121V37h120v84M46 66h148m-74-29v33m-9 0h18l-9 13-9-13Z"/><path class="filled" d="m87 109 33-14 33 14-33 14-33-14Zm13-5v-9l20-9 20 9v9"/><path d="M37 130h166"/><circle cx="178" cy="29" r="3"/>'
];

const ipadWalkthrough = {
  en: {
    title: 'Step 1, in pictures: choose Apple iPad A16',
    intro: 'Below Categories, choose Brand, Device family and Device in order. Description comes afterwards and is optional. The yellow outline marks the control in the real English interface.',
    zoom: 'Enlarge screenshot',
    steps: [
      ['Choose the brand below Categories', 'Device model is directly below Categories. Open Brand and select Apple. For Samsung devices, choose Samsung instead.', 'ipad-03-edit.png'],
      ['Choose the Apple device family', 'After choosing Apple, open Device family and choose iPad. The family and model lists show devices belonging to the selected brand.', 'ipad-04-family.png'],
      ['Choose the exact model', 'In Device choose iPad (A16), not Air, mini or Pro. Its dimensions apply automatically. Description is immediately below; leave it empty unless you want supported design changes.', 'ipad-05-model.png'],
      ['Check the selected device and sizes', 'Return to the Fitted for card beside the preview. It must show iPad (A16): Width 179.5 mm, Height 248.6 mm, Thickness 7 mm. These are device body measurements, not the outer dimensions of the stand.', 'ipad-06-fit.png']
    ],
    note: 'Using a case? Measure the iPad with its case and adjust the device measurements before approval. The stand holds this iPad in portrait orientation. Back to design returns to your own unchanged design; reading this example does not select a model for you.'
  },
  ar: {
    title: 'الخطوة ١ بالصور: اختيار Apple iPad A16',
    intro: 'تحت Categories اختار Brand ثم Device family ثم Device بالترتيب. Description تحت اختيار الموديل ومش إجباري. الإطار الأصفر بيحدد الاختيار في الواجهة الإنجليزية.',
    zoom: 'تكبير الصورة',
    steps: [
      ['اختار البراند تحت Categories', 'هتلاقي Device model تحت Categories مباشرة. افتح Brand واختار Apple. لأجهزة سامسونج اختار Samsung.', 'ipad-03-edit.png'],
      ['اختار عائلة أجهزة Apple', 'بعد اختيار Apple افتح Device family واختار iPad. قوائم العائلات والموديلات بتعرض أجهزة البراند اللي اخترته.', 'ipad-04-family.png'],
      ['اختار الموديل بالضبط', 'من Device اختار iPad (A16)، مش Air أو mini أو Pro. المقاسات هتتطبق تلقائيًا. Description موجود تحت الموديل؛ سيبه فاضي إلا لو محتاج تعديلات إضافية مدعومة.', 'ipad-05-model.png'],
      ['راجع الاسم والمقاسات', 'ارجع لبطاقة Fitted for جنب المعاينة. لازم يظهر iPad (A16): العرض Width 179.5 mm، الارتفاع Height 248.6 mm، والسُمك Thickness 7 mm. دي مقاسات جسم الآيباد، مش المقاسات الخارجية للحامل.', 'ipad-06-fit.png']
    ],
    note: 'الآيباد عليه كفر؟ قيسه بالكفر وعدّل مقاسات الجهاز قبل الاعتماد. الحامل هنا للآيباد بالطول. Back to design يرجعك لتصميمك من غير تغيير؛ قراءة المثال مش بتختار الموديل تلقائيًا بدلًا منك.'
  }
};

function renderIpadWalkthrough(language) {
  const t = ipadWalkthrough[language];
  return `<section class="ipad-walkthrough" aria-labelledby="ipad-walkthrough-title">
    <h4 id="ipad-walkthrough-title">${t.title}</h4><p class="ipad-intro">${t.intro}</p>
    <ol class="ipad-picture-steps">${t.steps.map(([title, description, image], i) => `<li>
      <div class="ipad-action"><span class="ipad-action-number">${language === 'ar' ? ['١','٢','٣','٤','٥','٦'][i] : i + 1}</span><h5>${title}</h5></div>
      <a href="guide-images/${image}" target="_blank" rel="noopener" aria-label="${title}: ${t.zoom}"><img src="guide-images/${image}" alt="${title} — ${description}" loading="lazy" decoding="async"></a>
      <p>${description}</p></li>`).join('')}</ol><p class="ipad-case-note">${t.note}</p></section>`;
}

const postStl = {
  en: {
    title: 'After Download STL: five steps to printing',
    jump: 'What happens after Download STL?',
    intro: 'Your STL is saved in Downloads, or the folder you chose. It contains the model; use eufyMake Studio on your computer to prepare the printer instructions.',
    artwork: 'Original explanatory illustrations, not screenshots from your computer. The layout and button names can vary by Studio version. The highlighted controls show the action to look for.',
    warning: 'Downloading the STL does not start printing. Direct printing from Printform needs the local helper configured and has not been physically tested on your M5.',
    sourceLabel: 'eufyMake Studio official instructions',
    steps: [
      ['Open Studio and import the STL', 'Open eufyMake Studio on your computer. Use + / Import, or drag the downloaded .stl onto the build plate. Find it in Downloads or your chosen save folder.', 'stl-01-import.svg'],
      ['Choose M5 and the loaded filament', 'Select AnkerMake M5 and the material actually loaded in the printer. Check the selected nozzle diameter matches the installed nozzle.', 'stl-02-settings.svg'],
      ['Review orientation, size and supports', 'Check the model size in millimeters and place its base on the bed. Use Rotate / Place on face if needed. Add supports only where the shape needs them.', 'stl-03-orientation.svg'],
      ['Select Slice', 'Select Slice / Slice now, depending on your version. Studio converts the model into layers and printer instructions. Wait for slicing to finish; this step alone does not start a print.', 'stl-04-slice.svg'],
      ['Review layers, then send to your M5', 'Inspect the layer preview. When ready, select Print, choose the correct online M5 and confirm. If sign-in or printer connection is required, complete it in Studio first. Printing begins after the printer reaches its configured temperatures.', 'stl-05-preview-print.svg']
    ]
  },
  ar: {
    title: 'بعد Download STL: خمس خطوات للطباعة',
    jump: 'تعمل إيه بعد Download STL؟',
    intro: 'ملف STL بيتحفظ في Downloads أو المكان اللي اخترته للحفظ. ده ملف المجسّم؛ هتستخدم eufyMake Studio على الكمبيوتر عشان تجهّز تعليمات الطابعة.',
    artwork: 'دي رسومات توضيحية أصلية، مش سكرينات من جهازك. ترتيب الواجهة وأسماء الأزرار ممكن يختلفوا حسب إصدار Studio. الجزء الملوّن بيوضح الاختيار اللي تدور عليه.',
    warning: 'تنزيل STL لوحده مش بيبدأ الطباعة. الطباعة المباشرة من Printform محتاجة إعداد مساعد الطباعة المحلي، ولسه ما اتجرّبتش فعليًا على طابعتك M5.',
    sourceLabel: 'تعليمات eufyMake Studio الرسمية',
    steps: [
      ['افتح Studio ودخّل ملف STL', 'افتح eufyMake Studio على الكمبيوتر. اضغط + / Import أو اسحب ملف .stl اللي نزّلته على مساحة الطباعة. هتلاقيه في Downloads أو مكان الحفظ اللي اخترته.', 'stl-01-import.svg'],
      ['اختار M5 ونوع الخيط الموجود', 'اختار AnkerMake M5 والخامة الموجودة فعلًا في الطابعة. اتأكد إن مقاس الفوهة المختار مطابق للفوهة المركّبة.', 'stl-02-settings.svg'],
      ['راجع الاتجاه والحجم والدعامات', 'راجع مقاس المجسّم بالمليمتر وخلي قاعدته على سرير الطابعة. استخدم Rotate / Place on face لو محتاج تغيّر اتجاهه، وضيف Supports بس لو الشكل محتاجها.', 'stl-03-orientation.svg'],
      ['اضغط Slice', 'اضغط Slice أو Slice now حسب الإصدار. البرنامج بيحوّل المجسّم لطبقات وتعليمات للطابعة. استنى لحد ما يخلص؛ الخطوة دي لوحدها مش بتبدأ الطباعة.', 'stl-04-slice.svg'],
      ['راجع الطبقات وبعدها ابعت للطابعة', 'راجع Layer preview. لما تكون جاهز، اضغط Print واختار الـM5 الصحيحة المتصلة وأكّد. لو محتاج تسجيل دخول أو ربط الطابعة، كمّله من Studio الأول. الطباعة بتبدأ بعد وصول الطابعة لدرجات الحرارة المحددة.', 'stl-05-preview-print.svg']
    ]
  },
  source: 'https://support.ankermake.com/s/article/How-to-Use-the-AnkerMake-Slicer-Software'
};

function renderPostStl(language) {
  const t = postStl[language];
  return `<section class="post-stl-guide" id="after-stl" aria-labelledby="after-stl-title">
    <h2 id="after-stl-title">${t.title}</h2><p class="stl-intro">${t.intro}</p>
    <p class="stl-important">${t.warning}</p><p class="stl-art-note">${t.artwork}</p>
    <ol class="stl-picture-steps">${t.steps.map(([title, description, image], i) => `<li>
      <div class="ipad-action"><span class="ipad-action-number">${language === 'ar' ? ['١','٢','٣','٤','٥'][i] : i + 1}</span><h3>${title}</h3></div>
      <img src="guide-images/${image}" alt="${title}" width="760" height="340" loading="lazy" decoding="async"><p>${description}</p></li>`).join('')}</ol>
    <p class="stl-source"><a href="${postStl.source}" target="_blank" rel="noopener noreferrer">${t.sourceLabel}</a></p></section>`;
}

export function initUserGuide(workspace) {
  const root = document.getElementById('user-guide');
  let language = 'en';
  const menu = document.getElementById('studio-help-menu');
  const menuOptions = menu.querySelector('.help-menu-options');
  function positionMenu() {
    if (!menu.open) return;
    menuOptions.style.translate = '';
    // The header can be two or three lines on a phone: the menu takes only the room left below its button.
    menuOptions.style.maxHeight = `${Math.max(160, window.innerHeight - menu.getBoundingClientRect().bottom - 22)}px`;
    const bounds = menuOptions.getBoundingClientRect();
    const shift = bounds.left < 12 ? 12 - bounds.left : Math.min(0, window.innerWidth - 12 - bounds.right);
    menuOptions.style.translate = `${shift}px 0`;
  }
  menu.addEventListener('toggle', positionMenu);
  window.addEventListener('resize', positionMenu);
  let workspacePosition = 0;
  let workspaceLanguage = ['en', 'ltr'];

  function render() {
    const t = copy[language];
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.innerHTML = `
      <div class="guide-shell">
        <header class="guide-header">
          <a class="guide-brand" href="./" lang="en" dir="ltr"><span class="guide-brand-icon"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 19 11 6 11-6M5 13l11 6 11-6-11-6L5 13Z"/></svg></span>Printform <span>M5 STUDIO</span></a>
          <button class="guide-language" id="guide-language" type="button" lang="${language === 'ar' ? 'en' : 'ar'}">${language === 'ar' ? 'English' : 'العربية'}</button>
        </header>
        <section class="guide-hero">
          <div class="guide-intro"><p class="guide-kicker">${t.eyebrow}</p><div class="guide-badge">${t.badge} <span lang="en">/ USER GUIDE</span></div>
            <h1 id="guide-title" tabindex="-1">${t.title}</h1><p class="guide-lead">${t.intro}</p><p class="guide-note">${t.note}</p>
            <a class="guide-jump" href="#guide-steps">${t.heading}</a>
          </div>
          <figure class="guide-hero-art"><img src="printform-m5-scene.png" alt="${language === 'ar' ? 'رسم توضيحي لاستوديو طباعة ثلاثية الأبعاد وطابعة M5' : 'Illustrated 3D printing studio and M5 printer'}" width="2172" height="724"><figcaption dir="ltr">IDEA · DESIGN · PRINT</figcaption></figure>
        </section>
        <section class="post-stl-guide" id="workflow-guide-section"><h2>${language === 'ar' ? 'ابدأ باختيار طريقة العمل' : 'Start by choosing your workspace'}</h2><div id="workflow-guide-steps"></div></section>
        <section id="guide-steps" class="guide-steps" aria-labelledby="guide-steps-title"><div class="guide-section-title"><div><p class="guide-kicker">${t.location}</p><h2 id="guide-steps-title">${t.heading}</h2></div><p>${t.subheading}</p></div>
          <ol class="guide-cards">${t.steps.map((step, i) => `<li class="guide-card guide-card-${i + 1}">
            <div class="guide-card-top"><span class="guide-number">${language === 'ar' ? ['١','٢','٣','٤','٥'][i] : i + 1}</span><span class="guide-step-label">${step[1]}</span></div>
            <svg class="guide-drawing" viewBox="0 0 240 150" role="img" aria-label="${step[0]}">${drawings[i]}</svg>
            <h3>${step[0]}</h3><ul>${step[2].map(line => `<li>${line}</li>`).join('')}</ul>
            ${i === 0 ? renderIpadWalkthrough(language) : ''}
            ${i === 3 ? `<p><a class="guide-jump" href="#after-stl">${postStl[language].jump}</a></p>` : ''}
            <details><summary>${t.more}</summary><p>${step[3]}</p></details>
          </li>`).join('')}</ol>
        </section>
        ${renderPostStl(language)}
        <section class="post-stl-guide" id="photo-guide-section"><h2>${language === 'ar' ? 'صورة إلى 3D · سحابي ومحلي' : 'Photo to 3D · Cloud and Local GPU'}</h2><p>${language === 'ar' ? 'السحابة شغّالة من غير تثبيت (حصة مجانية). المحلي يحتاج كارت NVIDIA متوافق، ومثبّته الأوتوماتيك في كارت «وصّل صورة إلى 3D». افتح التعليمات المصورة التالية قبل الاستخدام.' : 'Cloud works with nothing to install (free quota applies). Local GPU needs compatible NVIDIA hardware; its automatic installer is in the Connect Photo to 3D card. Read the illustrated instructions below before use.'}</p><div id="photo-guide-steps"></div></section>
        <aside class="guide-print-note"><span class="guide-print-icon" aria-hidden="true">M5</span><div><h2>${t.printTitle}</h2><p>${t.printNote}</p></div></aside>
        <section class="post-stl-guide" id="import-guide-section"><h2>${language === 'ar' ? 'استيراد وتجهيز الطباعة' : 'Import & prepare print'}</h2><div id="import-guide-steps"></div></section>
        <footer class="guide-footer"><div><strong>${language === 'ar' ? 'جاهز تكمّل تصميمك؟' : 'Ready to continue your design?'}</strong><p>${t.footer}</p></div><button class="guide-start" id="guide-start" type="button">${t.resume}</button></footer>
        <p class="guide-credit" lang="en" dir="ltr">Designed by Khaled Shukri · Printform M5 Studio</p>
      </div>`;
    const photoTarget = document.getElementById('photo-guide-steps');
    const photoLanguage = language;
    const workflowTarget=document.getElementById('workflow-guide-steps');
    import('./workflow-guide.js').then(({workflowGuide})=>{
      if(!workflowTarget.isConnected)return;
      const data=workflowGuide[photoLanguage],intro=document.createElement('p'),image=document.createElement('img'),list=document.createElement('ol'),note=document.createElement('p');
      intro.textContent=data.intro;image.src=`guide-images/workflows-${photoLanguage}.png`;image.alt=data.title;image.style.cssText='max-width:100%;height:auto;border-radius:12px';
      data.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;list.append(li);});note.textContent=data.note;workflowTarget.append(intro,image,list,note);
      for (const example of data.details) {
        const section = document.createElement('section');
        const title = document.createElement('h3');
        const picture = document.createElement('img');
        const steps = document.createElement('ol');
        const limit = document.createElement('p');
        title.textContent = example.title;
        picture.src = `guide-images/quick-${example.id}-${photoLanguage}.png`;
        picture.alt = example.caption;
        picture.style.cssText = 'max-width:100%;height:auto;border-radius:12px';
        for (const instruction of example.steps) {
          const step = document.createElement('li');
          step.textContent = instruction;
          steps.append(step);
        }
        limit.textContent = example.note;
        section.append(title, picture, steps, limit);
        workflowTarget.append(section);
      }
    });
    const importTarget = document.getElementById('import-guide-steps');
    import('./import-guide.js').then(({importGuide})=>{
      if(!importTarget.isConnected)return;
      const data=importGuide[photoLanguage],image=document.createElement('img'),list=document.createElement('ol'),note=document.createElement('p');
      image.src=`guide-images/import-${photoLanguage}.png`;image.alt=data.title;image.style.cssText='max-width:100%;height:auto;border-radius:12px';
      data.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;list.append(li);});note.textContent=data.note;importTarget.append(image,list,note);
    });
    import('./photo-guide.js').then(({photoGuide}) => {
      if (!photoTarget.isConnected) return;
      const p = photoGuide[photoLanguage];
      const image = document.createElement('img');
      image.src = `guide-images/photo-3d-${photoLanguage}.png`;
      image.alt = p.title;
      image.style.cssText = 'max-width:100%;height:auto;border-radius:12px';
      const list = document.createElement('ol');
      for (const step of p.steps) { const li=document.createElement('li');li.textContent=step;list.append(li); }
      const note=document.createElement('p');note.textContent=p.note;
      photoTarget.append(image,list,note);
    });
    document.getElementById('guide-language').addEventListener('click', () => {
      language = language === 'ar' ? 'en' : 'ar';
      document.documentElement.lang = language;
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
      render();
      document.getElementById('guide-language').focus({ preventScroll: true });
    });
    document.getElementById('guide-start').addEventListener('click', () => {
      root.hidden = true;
      [document.documentElement.lang, document.documentElement.dir] = workspaceLanguage;
      workspace.hidden = false;
      workspace.classList.add('studio-arrival');
      window.scrollTo(0, workspacePosition);
      menu.querySelector('summary').focus({ preventScroll: true });
    });
  }

  function open() {
    workspacePosition = window.scrollY;
    menu.open = false;
    workspaceLanguage = [document.documentElement.lang, document.documentElement.dir];
    workspace.hidden = true;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    render();
    root.hidden = false;
    window.scrollTo(0, 0);
    document.getElementById('guide-title').focus({ preventScroll: true });
  }
  document.getElementById('return-to-guide').addEventListener('click', open);
  document.getElementById('download-user-guide').addEventListener('click', () => { menu.open = false; });
  document.getElementById('download-user-guide-ar')?.addEventListener('click', () => { menu.open = false; });
  for (const id of ['download-beginner-guide', 'download-beginner-guide-ar']) document.getElementById(id)?.addEventListener('click', () => { menu.open = false; });
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus({ preventScroll: true });
    }
  });
  return { open };
}
