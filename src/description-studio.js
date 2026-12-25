import {catalog} from './catalog.js';
import {parseDesignDescription,createDescriptionMesh} from './description-design.js';
import {createDesignLettering} from './shapes.js';
import {loadLibrary} from './shape-library.js';
import {thinParts,thinText} from './thin-check.js';
import {estimateBlock,measure,roughEstimate} from './estimate.js';
import {fitControl} from './fit-setting.js';
import {myDesigns,remember,sharedDescription} from './my-designs.js';
import {toSTL,colorHex} from './design.js';
import {colorTriangles,toColor3MF} from './model-colors.js';
import {inspectMesh} from './photo-mesh.js';
import {fitsM5} from './import-model.js';
import {meshPreview} from './mesh-preview.js';
import {descriptionErrorLog,fieldName,issueMessage,rangeLabel} from './description-diagnostics.js';

const arFields={diameter:'القطر',width:'العرض',depth:'العمق',height:'الارتفاع',angle:'زاوية الميل',slot:'فتحة الشاحن',wall:'سُمك الجدار',compartments:'عدد الخانات',channels:'عدد الفتحات',drains:'عدد فتحات التصريف',hole:'قطر الفتحة',side:'طول الضلع',teeth:'عدد الأسنان',steps:'عدد الدرجات',thickness:'سُمك القاعدة',relief:'بروز الحروف',lid:'الغطاء (0 بدون / 1 بغطاء)',hinge:'مفصلة (0/1)',magnets:'مغناطيس (0/1)',text:'النص',form:'الشكل',color:'اللون'};

const words={
 en:{title:'Create from description',intro:'Describe one supported object in Arabic or English, with its measurements. Generate a real model here, then review and approve it.',prompt:'What would you like to create?',placeholder:'A white ball, diameter 40 mm\nOr: box 100 × 70 × 30 mm with lid',generate:'Generate 3D',supported:'Supported shapes & limits',limits:'Stands, boxes, organizer trays, cable organizers, pen holders, wall hooks, plant pots, nameplates, coasters, plant saucers, key tags and balls. Use mm or cm and up to two decimal places in mm. Unspecified settings use the values shown below. Unsupported details stop generation; this does not create arbitrary objects.',color:'Model color',approve:'Approve this model',stl:'Download STL',lid:'Download lid STL',mf:'Color 3MF',lidMf:'Lid color 3MF',print:'Print on M5 directly · no download',printLid:'Print lid',waiting:'Write your description to begin.',ready:'Model generated. Review the dimensions, shape and settings before approving.',approved:'Model approved. Choose download or configured local printing.',saved:'File downloaded. Downloading does not start printing.',edited:'Description changed. Generate again before approving or downloading.',size:'Actual model size (mm)',settings:'Applied settings (mm; counts/angle labelled)',body:'Body',lidName:'Lid',notes:'STL contains geometry only; Color 3MF also records the chosen color. Physical color depends on the loaded filament. A full sphere needs supports or a suitable print orientation. Direct printing works on the computer next to the M5, after Install everything has been run there; a phone cannot send to the printer. M5 hardware has not been tested here.',geometry:'Could not produce a closed model within M5 limits (235 × 235 × 250 mm per part). Adjust the description.',empty:'Enter a description.',long:'Keep the description within 500 characters.',shape:'Name one of the supported shapes.',oneShape:'Describe one object at a time.',measurement:'Include a positive measurement with mm or cm, such as diameter 40 mm.',sphereAxes:'A sphere must have equal width, depth and height. Specify one diameter.',singleColor:'Use one color for this workflow, or choose a single color below.',name:'Put the name/text in quotation marks.',detail:'This detail could not be applied. Rephrase or remove it:',fit:'The requested stand width is too small for the selected device.',unknownPhone:'That device model is not in the catalog. Use an available exact model.',range:'A value is outside its supported range:',measurementPrecision:'Use at most two decimal places in millimeters.',measurementUnit:'Use millimeters (mm) or centimeters (cm).',unsupportedDetail:'That detail is not supported. Use one of the supported shapes/settings.',slotRange:'The charging slot must be 0 or at least 8 mm.',unsupported:'The description could not be applied.',lettering:'The requested text could not be built. Shorten it or increase the plate size.',check:'Closed edges checked. Wall thickness, strength and supports still need slicer review.',round:'Full sphere',flat:'Flat-base ball'},
 ar:{title:'صمّم من الوصف',intro:'اكتب وصف قطعة واحدة مدعومة بالعربي أو الإنجليزي مع مقاساتها. ولّد مجسّمًا فعليًا هنا، ثم راجعه واعتمده.',prompt:'عايز تعمل إيه؟',placeholder:'كورة بيضاء قطرها ٤ سم\nأو: علبة ١٠٠ × ٧٠ × ٣٠ مم بغطا',generate:'ولّد التصميم 3D',supported:'الأشكال المدعومة وحدودها',limits:'ستاندات، علب، صواني تنظيم، منظمات كابلات، حامل أقلام، علاقات حائط، أصص، لوحات أسماء، قواعد أكواب، أطباق أصص، ميداليات وكرات. استخدم مم أو سم وبحد أقصى خانتين عشريتين بالملليمتر. الإعدادات التي لم تذكرها تأخذ القيم المعروضة أسفل النتيجة. التفاصيل غير المدعومة توقف التوليد؛ المسار لا يصنع أي شكل عشوائي.',color:'لون المجسّم',approve:'اعتمد المجسّم ده',stl:'تنزيل STL',lid:'تنزيل غطاء STL',mf:'3MF بالألوان',lidMf:'غطاء 3MF بالألوان',print:'اطبع على M5 على طول · من غير تنزيل',printLid:'اطبع الغطاء',waiting:'اكتب الوصف عشان تبدأ.',ready:'المجسّم اتولّد. راجع المقاس والشكل والإعدادات قبل الاعتماد.',approved:'تم اعتماد المجسّم. اختار التنزيل أو الطباعة المحلية المجهّزة.',saved:'تم تنزيل الملف. التنزيل لا يبدأ الطباعة.',edited:'الوصف اتغيّر. ولّد المجسّم من جديد قبل الاعتماد والتنزيل.',size:'مقاس المجسّم الفعلي (مم)',settings:'الإعدادات المطبّقة (مم؛ العدد والزاوية موضّحان)',body:'الجسم',lidName:'الغطاء',notes:'STL يحفظ الشكل فقط، و3MF يحفظ اللون المختار كمان. لون الطباعة الفعلي حسب الخيط المحمل. الكرة الكاملة تحتاج دعامات أو اتجاه طباعة مناسب. الطباعة المباشرة بتشتغل على الكمبيوتر اللي جنب الـM5 بعد تشغيل «ثبّت كل حاجة» عليه؛ الموبايل ما يقدرش يبعت للطابعة. طابعة M5 الفعلية لم تُختبر هنا.',geometry:'تعذّر بناء مجسّم مغلق داخل حدود M5: 235 × 235 × 250 مم لكل قطعة. عدّل الوصف.',empty:'اكتب الوصف أولًا.',long:'خلي الوصف في حدود 500 حرف.',shape:'اكتب اسم شكل من الأشكال المدعومة.',oneShape:'اكتب وصف قطعة واحدة في كل مرة.',measurement:'اكتب مقاسًا موجبًا بوحدة مم أو سم، مثل قطر 40 مم.',sphereAxes:'الكرة لازم عرضها وعمقها وارتفاعها متساويين. حدد قطرًا واحدًا.',singleColor:'استخدم لونًا واحدًا في هذا المسار، أو اختاره من تحت.',name:'اكتب الاسم أو النص بين علامتي تنصيص.',detail:'التفصيلة دي لم تُطبّق. غيّر صياغتها أو احذفها:',fit:'عرض الستاند المطلوب أصغر من الموديل المختار.',unknownPhone:'الموديل ده مش موجود في القائمة. اختار اسم موديل متاح بالضبط.',range:'فيه قيمة خارج الحدود المدعومة:',measurementPrecision:'استخدم خانتين عشريتين بالملليمتر كحد أقصى.',measurementUnit:'استخدم مم أو سم.',unsupportedDetail:'التفصيلة دي غير مدعومة. استخدم شكلًا وإعدادات مدعومة.',slotRange:'فتحة الشاحن تكون صفر أو 8 مم على الأقل.',unsupported:'تعذّر تطبيق الوصف.',lettering:'تعذّر بناء النص. قصّره أو كبّر اللوحة.',check:'تم فحص الحواف المغلقة. سُمك الجدران والقوة والدعامات تحتاج مراجعة في السلايسر.',round:'كرة كاملة',flat:'كرة بقاعدة مسطّحة'}
};
const diagnostics={
 en:{choose:'Choose a shape to see its limits',log:'Local error log',local:'Last 50 errors in this browser. Full descriptions are omitted.',session:'Storage is unavailable. This log lasts until you close or reload the page.',noErrors:'No errors recorded.',input:'Reading the description',lettering:'Building the text',mesh:'Building the model',validation:'Checking the model',preview:'Opening the preview',export:'Exporting the file',openMesh:'The generated model has open edges. Change the description and generate again.',oversize:'The generated part exceeds the M5 build area (235 × 235 × 250 mm). Reduce its dimensions.',previewError:'The 3D preview could not open. Review the downloaded file in a slicer.',exportError:'The model was approved, but the file could not be created. Try exporting again.',integer:'Counts and angles use whole numbers. Device fit can require a wider stand.',example:'Example:',nameTooLong:'Use at most 38 characters inside quotation marks.',foldedOnly:'Choose a supported folded device or change the stand form.'},
 ar:{choose:'اختار شكل عشان تشوف حدوده',log:'سجل الأخطاء المحلي',local:'آخر 50 خطأ في المتصفح ده. نص الوصف الكامل ما بيتسجلش.',session:'الحفظ المحلي غير متاح. السجل موجود لحد ما تقفل الصفحة أو تعمل تحديث.',noErrors:'مفيش أخطاء اتسجلت.',input:'قراءة الوصف',lettering:'بناء الكتابة',mesh:'بناء المجسّم',validation:'فحص المجسّم',preview:'فتح المعاينة',export:'تنزيل الملف',openMesh:'المجسّم اللي اتولّد فيه حواف مفتوحة. عدّل الوصف وولّد من جديد.',oversize:'حجم القطعة أكبر من مساحة M5: عرض 235 مم وعمق 235 مم وارتفاع 250 مم. صغّر المقاسات.',previewError:'المعاينة ثلاثية الأبعاد ما فتحتش. راجع الملف بعد تنزيله في السلايسر.',exportError:'المجسّم معتمد، بس الملف ما اتعملش. جرّب التنزيل تاني.',integer:'الأعداد والزوايا لازم تبقى أرقام صحيحة. عرض الستاند ممكن يحتاج يزيد حسب الجهاز.',example:'مثال:',nameTooLong:'اكتب 38 حرف بحد أقصى بين علامتي التنصيص.',foldedOnly:'اختار جهاز مطوي مدعوم أو غيّر شكل الستاند.'},
};
export function initDescriptionStudio({getLanguage,onPrint,onChange=()=>{}}){
 const root=document.getElementById('description-studio'),$=id=>root.querySelector('#description-'+id),t=()=>words[getLanguage()];
 const log=descriptionErrorLog();
 const d=()=>diagnostics[getLanguage()];
 let spec=null,model=null,thin=null,rough=null,approved=false,viewer=null,status='waiting',issue=null,printBusy=false,printText='',previewMissing=false,limitKind='stand';
 root.innerHTML=`<h2 data-description="title"></h2><p data-description="intro"></p><label class="description-prompt"><span data-description="prompt"></span><textarea id="description-prompt" maxlength="500" rows="4" dir="auto"></textarea></label><button type="button" id="description-generate" class="primary" data-description="generate"></button><details class="description-supported"><summary data-description="supported"></summary><p data-description="limits"></p></details><p id="description-status" role="status" aria-live="polite"></p><div id="description-result" hidden><h3 id="description-name"></h3><div id="description-canvas"></div><output id="description-dimensions" dir="ltr"></output><h3 data-description="settings"></h3><dl id="description-settings"></dl><p data-description="check"></p><label><span data-description="color"></span><input type="color" id="description-color" value="#ffffff"></label><div class="description-actions"><button type="button" id="description-approve" data-description="approve"></button><button type="button" id="description-print" data-description="print" disabled></button><button type="button" id="description-print-lid" data-description="printLid" hidden disabled></button><button type="button" id="description-stl" data-description="stl" disabled></button><button type="button" id="description-lid" data-description="lid" hidden disabled></button><button type="button" id="description-3mf" data-description="mf" disabled></button><button type="button" id="description-lid-3mf" data-description="lidMf" hidden disabled></button></div><p id="description-print-status" role="status"></p><p class="photo-note" data-description="notes"></p></div>`;
 $('status').before(fragment('limits-panel',`<label><span id="description-choose-label"></span><select id="description-limit-shape"></select></label><dl id="description-limit-values"></dl><p id="description-limit-example"></p><p id="description-limit-integer"></p>`));
 root.append(fragment('log-panel','<details><summary id="description-log-title"></summary><p id="description-log-note"></p><ol id="description-log-list"></ol></details>'));
 function fragment(id,html){
  const section=document.createElement('div');
  section.id='description-'+id;
  section.innerHTML=html;
  return section;
 }
 root.querySelector('.description-supported').append($('limits-panel'));
 $('limit-shape').onchange=()=>{limitKind=$('limit-shape').value;renderLimits();};
 function renderLimits(){
  const lang=getLanguage(),index=lang==='ar'?1:0;
  $('choose-label').textContent=d().choose;
  $('limit-shape').replaceChildren(...Object.entries(catalog).map(([kind,{names}])=>new Option(names[index],kind)));
  $('limit-shape').value=limitKind;
  const selected=catalog[limitKind];
  $('limit-values').replaceChildren();
  for(const [field,range] of Object.entries(selected.fields)){
   const label=document.createElement('dt'),value=document.createElement('dd');
   label.textContent=fieldName(field,lang);value.textContent=rangeLabel(field,range,lang);$('limit-values').append(label,value);
  }
  $('limit-example').textContent=`${d().example} ${selected.example[index]}`;
  $('limit-integer').textContent=limitKind==='stand'?d().integer:'';
 }
 function renderLog(){
  const lang=getLanguage(),format=new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short'});
  const items=log.entries.map(entry=>{
   const li=document.createElement('li');
   const kind=entry.issues.find(i=>i.kind)?.kind;
   const shape=kind?catalog[kind].names[lang==='ar'?1:0]+' · ':'';
   li.textContent=`${format.format(entry.time)} · ${d()[entry.stage]} · ${shape}${messages(entry.issues).join(' ')}`;
   return li;
  });
  $('log-title').textContent=`${d().log} (${items.length})`;
  $('log-note').textContent=(log.persistent?d().local:d().session)+(items.length?'':' '+d().noErrors);
  $('log-list').replaceChildren(...items);
 }
 function messages(issues){return issues.map(item=>issueMessage(item,getLanguage(),{...t(),...d()}));}
 function fail(stage,failure){
  issue=failure;
  if(failure.kind)limitKind=failure.kind;
  log.add(stage,failure);
 }
 const estimate=estimateBlock('description-estimate');$('dimensions').after(estimate.element);
 // A new fit clearance rebuilds the shown model with it (only for a box with a lid or hinge, and the tolerance test).
 const history=myDesigns({getLanguage,getPrompt:()=>$('prompt').value,setPrompt:text=>{$('prompt').value=text;$('prompt').dispatchEvent(new Event('input'));$('prompt').focus();}});
 $('generate').after(history.element);
 const fit=fitControl('description-fit',()=>{if(spec&&!printBusy)$('generate').click();});$('settings').after(fit.element);
 function refresh(){
  let note=$('preview-note');if(!note){note=document.createElement('p');note.id='description-preview-note';$('canvas').after(note);}
  note.textContent=previewMissing?(getLanguage()==='ar'?'المعاينة ثلاثية الأبعاد غير متاحة على الجهاز ده. راجع الملف في السلايسر قبل الطباعة؛ تنزيل الشكل متاح.':'3D preview is unavailable on this device. Export is available; review the file in a slicer before printing.'):'';
  root.querySelectorAll('[data-description]').forEach(el=>el.textContent=t()[el.dataset.description]);
  $('prompt').placeholder=t().placeholder;
  $('status').textContent=issue?messages(issue.issues||[issue]).join('\n'):t()[status]+(status==='ready'&&thin&&model?' '+thinText(thin,getLanguage(),thin.longest):'');
  $('status').classList.toggle('description-error',!!issue);
  $('result').hidden=!model;
  if(!model){estimate.update(null,getLanguage());fit.element.hidden=true;}
  for(const id of ['stl','lid','3mf','lid-3mf','print','print-lid'])$(id).disabled=!approved||printBusy;
  for(const id of ['lid','lid-3mf','print-lid'])$(id).hidden=!model?.parts?.lid;
  for(const id of ['prompt','generate','color','approve'])$(id).disabled=printBusy;
  $('print-status').textContent=printText;
  renderLimits();
  renderLog();
  history.refresh();
  if(spec&&model){
   $('name').textContent=spec.kind==='ball'?t()[spec.ballBase==='flat'?'flat':'round']:catalog[spec.kind].names[getLanguage()==='ar'?1:0];
   const meshes=model.parts||{body:model.faces};
   estimate.update(rough,getLanguage());
   fit.language(getLanguage());fit.element.hidden=!((spec.kind==='box'&&(spec.values.lid||spec.values.hinge))||spec.kind==='toltest');
   $('dimensions').textContent=Object.entries(meshes).map(([part,faces])=>`${part==='lid'?t().lidName:t().body}: ${inspectMesh(faces).size.map(n=>n.toFixed(2)).join(' × ')} mm`).join(' | ');
   $('settings').replaceChildren();
   for(const [key,value]of Object.entries(spec.values)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=getLanguage()==='ar'?(arFields[key]||key):key+(['compartments','channels','drains','lid','teeth','steps','hinge','magnets'].includes(key)?' (count)':key==='angle'?' (°)':'');dd.textContent=String(value);dd.dir=/^[#\d]/u.test(String(value))?'ltr':'auto';$('settings').append(dt,dd);}
   if(spec.phone?.model){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent='Device';dd.textContent=spec.phone.model;$('settings').append(dt,dd);}
  }
 }
 function invalidate(){approved=false;printText='';onChange();}
 let generation=0;
 $('prompt').oninput=()=>{++generation;spec=null;model=null;invalidate();status='edited';issue=null;refresh();};
 $('generate').onclick=async()=>{
  const run=++generation;
  spec=null;model=null;invalidate();issue=null;
  let stage='input',kind;
  try{
   const parsed=parseDesignDescription($('prompt').value);
   if(parsed.error){fail(stage,parsed);refresh();return;}
   kind=parsed.kind;limitKind=kind;
   stage='lettering';
   const lettering=catalog[parsed.kind].lettered?createDesignLettering(parsed.kind,parsed.values):null;
   if(catalog[parsed.kind].lettered&&!lettering){fail(stage,{error:'lettering',kind});refresh();return;}
   stage='mesh';
   await loadLibrary(parsed.kind);
   if(run!==generation)return;  // a newer click or an edit replaced this request
   const generated=createDescriptionMesh(parsed,lettering);
   stage='validation';
   const geometryIssues=[];
   for(const [part,faces] of Object.entries(generated.parts||{body:generated.faces})){
    const info=inspectMesh(faces);
    if(!info.closed)geometryIssues.push({error:'openMesh',kind,detail:t()[part==='lid'?'lidName':'body']});
    if(!fitsM5(info.size))geometryIssues.push({error:'oversize',kind,detail:info.size.map(n=>n.toFixed(2)).join(' × ')+' mm'});
   }
   if(geometryIssues.length){fail(stage,{kind,issues:geometryIssues});refresh();return;}
   // Rough grams/time for every part that gets printed (body and lid).
   rough=null;try{const all=Object.values(generated.parts||{body:generated.faces}).map(f=>roughEstimate(measure(f)));rough=all.every(Boolean)?{grams:all.reduce((n,r)=>n+r.grams,0),minutes:all.reduce((n,r)=>n+r.minutes,0)}:null;}catch{rough=null;}
   thin=null;if(generated.library){try{thin={...thinParts(generated.faces),longest:Math.max(...inspectMesh(generated.faces).size)};}catch{thin=null;}}
   spec=parsed;model=generated;$('color').value=colorHex(spec.values.color);spec.values.color=$('color').value;
   try{viewer??=meshPreview($('canvas'));viewer.model(model.faces,spec.values.color);previewMissing=false;}catch{previewMissing=true;log.add('preview',{error:'previewError',kind});}
   status='ready';remember($('prompt').value,parsed.kind);history.refresh();
  }catch{spec=null;model=null;fail(stage,{error:stage==='lettering'?'lettering':stage==='input'?'unsupported':'geometry',kind});}
  refresh();
 };
 $('color').oninput=()=>{if(!spec)return;spec.values.color=$('color').value;invalidate();status='ready';viewer?.color(spec.values.color);refresh();};
 $('approve').onclick=()=>{if(model){approved=true;status='approved';onChange();refresh();}};
 const facesFor=part=>part==='lid'?model?.parts?.lid:model?.parts?.body||model?.faces;
 function save(part,ext){if(!approved||printBusy)return;const faces=facesFor(part);if(!faces)return;const blob=new Blob([ext==='stl'?toSTL(faces):toColor3MF(colorTriangles(faces,spec.values.color))],{type:ext==='stl'?'model/stl':'model/3mf'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`printform-description-${spec.kind}-${part}.${ext}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status='saved';refresh();}
 function exportFile(part,ext){
  issue=null;
  try{save(part,ext);}catch{fail('export',{error:'exportError',kind:spec?.kind});refresh();}
 }
 $('stl').onclick=()=>exportFile('body','stl');$('lid').onclick=()=>exportFile('lid','stl');$('3mf').onclick=()=>exportFile('body','3mf');$('lid-3mf').onclick=()=>exportFile('lid','3mf');
 $('print').onclick=()=>{if(approved&&!printBusy)onPrint('body');};$('print-lid').onclick=()=>{if(approved&&!printBusy)onPrint('lid');};
 refresh();
 const shared=sharedDescription();
 if(shared){
  $('prompt').value=shared;history.shared();
  // Open this card once, right after the visitor picks a mode (Simple: its "Describe it in words" card).
  let opened=false;
  for(const [id,target] of [['mode-detailed','workflow-description'],['mode-simple','simple-words']])document.getElementById(id)?.addEventListener('click',()=>{if(!opened){opened=true;setTimeout(()=>document.getElementById(target)?.click(),0);}});
 }
 return {refresh,hinged:()=>Boolean(spec?.values.hinge),realistic:()=>Boolean(model?.library),getModel:part=>approved&&facesFor(part)?()=>toSTL(facesFor(part)):null,setPrintStatus:({busy,text})=>{printBusy=busy;printText=text;refresh();}};
}
