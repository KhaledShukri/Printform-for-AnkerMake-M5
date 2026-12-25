import {everythingCardMarkup,everythingPageMarkup,refreshEverything} from './everything-card.js';
import {mountRequirements} from './requirements-panel.js';
export const workflowGuide={
 en:{
  title:'Choose a workspace',
  intro:'After Sign In and the ten-second Welcome screen, choose one of six cards.',
  steps:['Design from scratch: pick a category or choose the exact device for a stand.','Create from description: type a supported shape and its measurements.','Engineering sketch: draw an outline, add thickness and make holes.','AI design: ask a configured local AI helper to build a model in Blender.','Convert a photo to 3D: needs a configured Cloud or compatible Local GPU service.','Import a ready-made model: open an STL, OBJ or embedded GLB and set its size and orientation.'],
  note:'Under Install eufyMake Studio, choose Windows or macOS to download the official installer. M5 maximum size for one piece is 235 × 235 × 250 mm. Local Print checks whether the sliced model, supports and brim fit before you confirm.',
  details:[
   {id:'description',title:'Create from description',caption:'Pen holder example: both rejected measurements, allowed limits and the local log',steps:['Open Supported shapes & limits. Select a shape to see the allowed range for each setting and a sample description.','Type “Tray 140 × 85 × 18 mm, 3 compartments” and press Generate 3D. For boxes and trays, use width × depth × height. Use mm or cm.','If a measurement is rejected, read the field and allowed range, then correct the description. The Local error log shows the stage and reason in this browser.','Check the preview and applied measurements. Approve, then download STL or Color 3MF. Editing the description clears the old result.'],note:'Try “Pen holder, diameter 80 mm, height 100 mm”. Use diameter and height for the round holder. The log keeps the latest 50 errors in this browser without storing the full description.'},
   {id:'sketch',title:'Engineering sketch',caption:'An 80 × 50 × 5 mm plate with a through-hole',steps:['Choose Rectangle, set width 80 mm, depth 50 mm and thickness 5 mm, then press Create outline.','Press Add hole. Set X to 40 mm, Y to 25 mm and diameter to 6 mm. Press Extrude to 3D.','Review and approve the solid. Download STL or Color 3MF, or save the editable sketch to change it later.'],note:'You can also start with a circle or L shape, or draw and close your own outline. Keep holes inside the outline and apart from one another.'},
   {id:'ai',title:'AI design',caption:'Local AI setup and consent before generation',steps:['Choose Cloud (free, nothing to install) or This computer (local helper, faster with an NVIDIA card), then press Check connection.','Try “White sphere diameter 40 mm”. Confirm consent, then press Generate.','Rotate the result and check the actual form and size. Approve only when they match, then download STL or Color 3MF.'],note:'AI design builds from nine basic shapes (box, sphere, cylinder, cone, torus, wedge, triangular prism, pyramid, capsule) and can misunderstand a request. Cloud uses the free Hugging Face limit (a daily quota per visitor). The screenshot shows the connection controls.'}
  ]
 },
 ar:{
  title:'اختار طريقة العمل',
  intro:'بعد تسجيل الدخول وشاشة الترحيب لمدة ١٠ ثواني، اختار كارت واحد من الستة.',
  steps:['صمّم من البداية: اختار الفئة أو موديل الجهاز بالضبط لو هتعمل ستاند.','صمّم من الوصف: اكتب اسم شكل مدعوم ومقاساته.','رسم هندسي: ارسم حدود القطعة وحدد السُمك وضيف ثقوب.','تصميم بالـAI: اطلب من المساعد المحلي المجهّز يبني مجسّم في Blender.','حوّل صورة إلى 3D: محتاج خدمة Cloud أو Local GPU متوافقة ومجهّزة.','استورد تصميم جاهز: افتح ملف STL أو OBJ أو GLB مدمج وحدد المقاس والاتجاه.'],
  note:'تحت «ثبّت eufyMake Studio»، اختار ويندوز أو macOS عشان تنزّل ملف التثبيت الرسمي. أقصى مقاس لقطعة واحدة على M5 هو \u2066235\u00a0×\u00a0235\u00a0×\u00a0250\u2069 مم. الطباعة المحلية بتفحص القطعة والدعامات وحافة التثبيت بعد التقطيع وقبل التأكيد.',
  details:[
   {id:'description',title:'صمّم من الوصف',caption:'مثال حامل الأقلام: المقاسين المرفوضين وحدودهم وسجل الأخطاء',steps:['افتح «الأشكال المدعومة وحدودها» واختار الشكل. هتشوف كل مقاس مسموح من كام لكام ومعاه مثال.','اكتب «صينية 140 × 85 × 18 مم، 3 خانات» واضغط «ولّد التصميم 3D». ترتيب مقاسات الصينية والعلبة هو العرض ثم العمق ثم الارتفاع. استخدم مم أو سم.','لو مقاس اترفض، اقرا اسم الخانة والحد المسموح وعدّل الوصف. «سجل الأخطاء المحلي» بيقول الخطأ حصل في أنهي خطوة وسببه إيه.','راجع الشكل والمقاسات، واعتمد المجسّم، وبعدها نزّل STL أو 3MF بالألوان. لو عدّلت الوصف، ولّد النتيجة من جديد.'],note:'جرّب «حامل أقلام قطر 80 مم وارتفاع 100 مم». استخدم القطر والارتفاع للحامل المدور. السجل يحتفظ بآخر 50 خطأ في المتصفح ده من غير ما يسجل الوصف بالكامل.'},
   {id:'sketch',title:'رسم هندسي',caption:'لوحة عرضها 80 مم وعمقها 50 مم وسُمكها 5 مم، وفيها خرم',steps:['اختار مستطيل. اكتب عرض 80 مم وعمق 50 مم وسُمك 5 مم، واضغط «أنشئ حدود الشكل».','اضغط «أضف ثقبًا». خلي X يساوي 40 مم وY يساوي 25 مم والقطر 6 مم. اضغط «حوّل الرسم إلى 3D».','راجع المجسّم واعتمده. نزّل STL أو 3MF بالألوان، أو احفظ الرسم القابل للتعديل عشان ترجع تغيّره بعدين.'],note:'تقدر تبدأ بدائرة أو شكل L أو ترسم حدودك وتقفلها. خلّي الثقوب جوه الشكل وبعيدة عن الحواف وعن بعضها.'},
   {id:'ai',title:'تصميم بالـAI',caption:'إعداد المساعد المحلي والموافقة قبل التوليد',steps:['اختار السحابة (مجانية ومن غير تثبيت) أو الكمبيوتر ده (المساعد المحلي، أسرع مع كرت NVIDIA) واضغط «افحص الاتصال».','جرّب تكتب «كرة بيضاء قطرها 40 مم». وافق على الإرسال للمساعد واضغط توليد.','لفّ النتيجة وراجع الشكل والمقاس. لو مطابقة لطلبك اعتمدها، وبعدها نزّل STL أو 3MF بالألوان.'],note:'الـAI بيركّب من 9 أشكال أساسية (صندوق، كرة، أسطوانة، مخروط، حلقة، ويدج، منشور ثلاثي، هرم، كبسولة) وممكن يفهم الطلب غلط. السحابة بتستخدم الحد المجاني من Hugging Face (حصة يومية لكل زائر). الصورة بتوضح أزرار الاتصال.'}
  ]
 }
};
const labels={
 en:{title:'What would you like to do?',intro:'Choose one option. You can switch anytime without losing your work.',back:'← Back to the options',current:'Your workspace',design:['Design from scratch','Stands, nameplates, boxes and more. Choose a category and adjust your design.','Ready in your browser','Choose → Review → Export'],photo:['Convert a photo to 3D','Turn a clear object photo into a model using Cloud or a compatible computer.','Conversion needs setup','Choose method → Photo → Review'],import:['Import a ready-made model','Open an STL, OBJ or GLB you downloaded. Resize, rotate and prepare it.','Import ready · Slice needs setup','Choose file → Size & rotate → Prepare']},
 ar:{title:'تحب تعمل إيه؟',intro:'اختار طريقة واحدة. تقدر تغيّرها في أي وقت وشغلك يفضل محفوظ.',back:'← رجوع للخيارات',current:'مساحة العمل',design:['صمّم من البداية','ستاندات ولوحات أسماء وعلب وغيرها. اختار الفئة وعدّل تصميمك.','جاهز في المتصفح','اختار ← راجع ← نزّل'],photo:['حوّل صورة إلى 3D','حوّل صورة واضحة لقطعة إلى مجسّم بالسحابي أو بكمبيوتر متوافق.','التحويل محتاج تجهيز','اختار الطريقة ← الصورة ← المراجعة'],import:['استورد تصميم جاهز','افتح STL أو OBJ أو GLB نزّلته. اضبط مقاسه واتجاهه وجهّزه.','الاستيراد جاهز · السلايس محتاج تجهيز','اختار الملف ← المقاس والاتجاه ← التجهيز']}
};
const icons={design:'<path d="m24 5 17 10v20L24 45 7 35V15L24 5Zm0 20v20M7 15l17 10 17-10M16 10l17 10"/>',photo:'<rect x="6" y="9" width="36" height="30" rx="6"/><circle cx="18" cy="19" r="4"/><path d="m8 34 11-10 8 7 6-6 8 9M32 3v10m-5-5h10"/>',import:'<path d="M12 5h17l9 9v29H12V5Zm17 0v10h9M24 20v13m-6-6 6 6 6-6M18 38h12"/>'};
labels.en.description=['Create from description','Describe a supported object, its size and color. Generate, review and approve your own model.','Ready in your browser','Describe → Generate → Approve'];
labels.en.photo[2]='Cloud available · Check connection';
labels.ar.photo[2]='السحابي متاح · افحص الاتصال';
labels.ar.description=['صمّم من الوصف','اوصف قطعة مدعومة ومقاسها ولونها. ولّد المجسّم وراجعه واعتمده.','جاهز في المتصفح','اوصف ← ولّد ← اعتمد'];
icons.description='<path d="m24 20 13 8v14l-13 8-13-8V28l13-8Zm0 16v14M11 28l13 8 13-8M8 3v12M2 9h12M36 4v10m-5-5h10"/>';
labels.en.sketch=['Engineering sketch · 2D → 3D','Draw a measured outline, add holes and extrude it into a real model.','Ready in your browser','Draw → Extrude → Approve'];
labels.ar.sketch=['رسم هندسي · 2D إلى 3D','ارسم حدودًا بالمقاسات وأضف ثقوبًا وحوّل الرسم إلى مجسّم فعلي.','جاهز في المتصفح','ارسم ← حوّل لمجسّم ← اعتمد'];
labels.en.ai=['AI design','Describe a functional or artistic object. A configured design engine builds it.','AI helper needs setup','Connect → Describe → Review'];
labels.ar.ai=['تصميم بالـAI','اوصف قطعة هندسية أو فنية؛ محرك تصميم مجهّز يبنيها.','مساعد الـAI يحتاج تجهيز','وصّل ← اوصف ← راجع'];
icons.sketch='<path d="M8 39V9h32M9 39h31V25H26V11H9m8 35v-6m15 6v-6M3 19h6m-6 12h6"/>';
icons.ai='<rect x="9" y="13" width="30" height="28" rx="8"/><path d="M24 4v9m-5-9h10M16 24h2m12 0h2m-15 9h14M3 23h6m30 0h6"/>';
export const studioInstallers={
 windows:'https://public-make-moat-us.s3.us-east-2.amazonaws.com/eufymake/pc/installers/global/eufyMakeStudio_3d_Installer_Windows.exe',
 mac:'https://public-make-moat-us.s3.us-east-2.amazonaws.com/eufymake/pc/installers/global/eufyMakeStudio_3d_Installer_Mac.dmg',
};
const printerTools={
 en:{install:'Install eufyMake Studio',badge:'Step 1 · needed for printing',windows:'Download Windows · 64-bit',mac:'Download macOS · 11+',purpose:'Formerly AnkerMake Studio. Import STL, slice, preview layers and print.',limits:'M5 · maximum size for one piece',axes:'Width × depth × height',sizes:'Open the default sizes of every shape →',space:'Local Print checks the sliced footprint, including supports and brim, before you confirm.'},
 ar:{install:'ثبّت eufyMake Studio',badge:'الخطوة 1 · لازم للطباعة',windows:'تنزيل ويندوز · 64 بت',mac:'تنزيل للماك · macOS 11+',purpose:'كان اسمه AnkerMake Studio. استورد STL، جهّز الطبقات، راجعها واطبع.',limits:'M5 · أقصى مقاس لقطعة واحدة',axes:'العرض × العمق × الارتفاع',sizes:'افتح المقاسات الافتراضية لكل الأشكال ←',space:'زر الطباعة المحلي بيحسب مساحة القطعة والدعامات وحافة التثبيت بعد التقطيع وقبل التأكيد.'},
};
export function initWorkflowChoices({getLanguage,onSelect=()=>{}}){
 const root=document.getElementById('workflow-choices'),cad=document.getElementById('cad-workflow');
 const panels={design:cad,description:document.getElementById('description-studio'),sketch:document.getElementById('sketch-studio'),ai:document.getElementById('ai-studio'),photo:document.getElementById('photo-studio'),import:document.getElementById('import-studio')};
 let selected='design',requirements=null;
 const cards=Object.keys(panels).map(key=>`<button type="button" class="workflow-card workflow-${key}" id="workflow-${key}" aria-controls="${panels[key].id}" aria-pressed="${key===selected}"><span class="workflow-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none">${icons[key]}</svg></span><span class="workflow-copy"><strong></strong><span class="workflow-description"></span><span class="workflow-badge"></span></span></button>`).join('');
 root.innerHTML=`
  <h2 id="workflow-title"></h2><p id="workflow-intro"></p>
  <div class="workflow-options">
    <div class="setup-cards">
      ${everythingCardMarkup()}
      <section class="setup-card workflow-installer" aria-labelledby="studio-installer-title">
        <span class="workflow-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M24 6v24m-10-9 10 10 10-10M7 33v9h34v-9"/></svg></span>
        <div class="workflow-copy">
          <strong id="studio-installer-title" data-printer-tool="install"></strong>
          <span class="workflow-description" data-printer-tool="purpose"></span>
          <span class="workflow-badge" data-printer-tool="badge"></span>
          <div class="workflow-installer-links">
            <a id="studio-installer-windows" href="${studioInstallers.windows}" download data-printer-tool="windows"></a>
            <a id="studio-installer-mac" href="${studioInstallers.mac}" download data-printer-tool="mac"></a>
          </div>
        </div>
      </section>
    </div>
    <div class="workflow-printer-tools">
      <button type="button" class="workflow-limit-card" id="workflow-sizes" data-open-sizes aria-haspopup="dialog">
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M8 14h32M8 34h32M8 10v8M40 10v8M8 30v8M40 30v8M24 14v20m-4-16 4-4 4 4m-8 12 4 4 4-4"/></svg>
        <strong id="workflow-limit-title" data-printer-tool="limits"></strong>
        <bdi class="workflow-max-size" dir="ltr">235 × 235 × 250 mm</bdi>
        <small data-printer-tool="axes"></small><small data-printer-tool="space"></small>
        <span class="sizes-hint" data-printer-tool="sizes"></span>
      </button>
    </div>
    <div class="workflow-cards">${cards}</div>
  </div>
  <div class="workflow-context"><div><h2 id="workflow-current" tabindex="-1"></h2><p id="workflow-steps"></p></div><button id="workflow-back" type="button"></button></div>
  ${everythingPageMarkup()}`;
 function refresh(){
  const lang=getLanguage(),t=labels[lang];
  root.querySelector('#workflow-title').textContent=t.title;
  root.querySelector('#workflow-intro').textContent=t.intro;
  refreshEverything(root,lang);
  requirements?.refresh();
  for(const element of root.querySelectorAll('[data-printer-tool]'))element.textContent=printerTools[lang][element.dataset.printerTool];
  for(const key of Object.keys(panels)){
   const button=root.querySelector('#workflow-'+key);
   button.querySelector('strong').textContent=t[key][0];
   button.querySelector('.workflow-description').textContent=t[key][1];
   button.querySelector('.workflow-badge').textContent=t[key][2];
   button.setAttribute('aria-pressed',String(key===selected));
  }
  root.querySelector('#workflow-current').textContent=t.current+' · '+t[selected][0];
  root.querySelector('#workflow-steps').textContent=t[selected][3];
  root.querySelector('#workflow-back').textContent=t.back;
 }
 function select(key){selected=key;root.dataset.active=key;requirements?.show(key);for(const [name,panel] of Object.entries(panels)){panel.hidden=name!==key;if(panel.tagName==='DETAILS')panel.open=name===key;}refresh();onSelect();}
 for(const key of Object.keys(panels))root.querySelector('#workflow-'+key).addEventListener('click',()=>{select(key);remember();root.querySelector('#workflow-current').focus({preventScroll:true});root.querySelector('.workflow-context').scrollIntoView({block:'start',behavior:'auto'});});
function pageParts(){return [root.querySelector('.workflow-options'),root.querySelector('.workflow-context')];}
 function remember(extra={}){const state=history.state;if(state?.pf==='ws'&&state.key===selected&&!!state.install===!!extra.install)return;history.pushState({pf:'ws',key:selected,...extra},'');}
 function openInstall(programId,fromHistory){
  if(!fromHistory)remember({install:true});
  for(const part of pageParts())part.hidden=true;
  for(const panel of Object.values(panels))panel.hidden=true;
  requirements?.hideAll();
  const page=root.querySelector('#install-page');page.hidden=false;
  root.scrollIntoView({block:'start',behavior:'auto'});
  const target=programId&&page.querySelector('#install-program-'+programId);
  if(target){target.scrollIntoView({block:'start',behavior:'auto'});target.focus({preventScroll:true});}
  else page.querySelector('#install-page-title').focus({preventScroll:true});
 }
 function closeInstall(){
  if(history.state?.install){history.back();return;}
  finishClose();
 }
 function finishClose(){
  root.querySelector('#install-page').hidden=true;
  for(const part of pageParts())part.hidden=false;
  select(selected);
  root.scrollIntoView({block:'start',behavior:'auto'});
  root.querySelector('#install-everything-open').focus({preventScroll:true});
 }
 root.querySelector('#install-everything-open').onclick=()=>openInstall();
 requirements=mountRequirements({root,panels,getLanguage,openInstall});
 root.querySelector('#install-page').addEventListener('click',event=>{if(event.target.closest('[data-install-back]'))closeInstall();});
 root.querySelector('#install-page').addEventListener('keydown',event=>{if(event.key==='Escape')closeInstall();});
root.querySelector('#workflow-back').onclick=()=>{root.scrollIntoView({block:'start',behavior:'auto'});root.querySelector('#workflow-'+selected).focus({preventScroll:true});};
 history.replaceState({pf:'ws',key:'design'},'');
 window.addEventListener('popstate',event=>{
  const state=event.state;if(!state||state.pf!=='ws')return;
  const open=!root.querySelector('#install-page').hidden;
  if(state.install){if(!open)openInstall(undefined,true);return;}
  if(open)finishClose();
  if(state.key!==selected)select(state.key);
  root.scrollIntoView({block:'start',behavior:'auto'});
 });
 select('design');return refresh;
}
