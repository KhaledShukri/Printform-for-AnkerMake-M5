import { catalog } from './catalog.js';

const fields = {
 width:['Width','العرض'], depth:['Depth','العمق'], height:['Height','الارتفاع'], length:['Length','الطول'],
 diameter:['Diameter','القطر'], angle:['Tilt angle','زاوية الميل'], slot:['Charging slot','فتحة الشاحن'],
 wall:['Wall thickness','سُمك الجدار'], compartments:['Compartments','عدد الخانات'], channels:['Channels','عدد الفتحات'],
 drains:['Drain holes','عدد فتحات التصريف'], hole:['Hole diameter','قطر الفتحة'], thickness:['Base thickness','سُمك القاعدة'],
 relief:['Raised letters','بروز الحروف'], lid:['Lid','الغطاء'], side:['Side length','طول الضلع'], teeth:['Teeth','عدد الأسنان'], steps:['Steps','عدد الدرجات'], hinge:['Hinge','المفصلة'], magnets:['Magnets','المغناطيس'], petals:['Petals','عدد البتلات'],
};
const counts = new Set(['compartments','channels','drains','lid','teeth','steps']);
export const fieldName = (field,lang) => fields[field]?.[lang==='ar'?1:0] || field;
const unit = (field,lang) => counts.has(field)?'':field==='angle'?'°':lang==='ar'?' مم':' mm';
export function rangeLabel(field,range,lang) {
 const ar=lang==='ar';
 if(field==='slot')return ar?'0 أو من 8 إلى 30 مم':'0 or 8 to 30 mm';
 if(field==='lid')return ar?'0 بدون غطاء، 1 بغطاء':'0 without lid, 1 with lid';
 return (ar?`من ${range[0]} إلى ${range[1]}`:`${range[0]} to ${range[1]}`)+unit(field,lang)+(counts.has(field)?(ar?' (عدد صحيح)':' (whole numbers)'):'');
}
// "This shape needs X, Y and Z; you only wrote X." Used by the Description and Design cards.
export function missingMessage(issue,lang) {
 const ar=lang==='ar';
 const name=key=>key==='thickness'?(ar?'السُمك':'thickness'):ar?fieldName(key,lang):fieldName(key,lang).toLowerCase();
 const list=items=>items.join(ar?'، ':', ');
 const given=issue.given||[],have=new Set(given.map(([key])=>key));
 const wrote=given.length?list(given.map(([key,value])=>`${name(key)} ${value}${ar?' مم':' mm'}`)):(ar?'ولا مقاس منهم باسمه':'none of them by name');
 const missing=list((issue.needed||[]).filter(key=>!have.has(key)).map(name));
 const shape=catalog[issue.kind]?.names[ar?1:0]||'',example=catalog[issue.kind]?.example[ar?1:0];
 return (ar?`الشكل ده (${shape}) محتاج: ${list((issue.needed||[]).map(name))}.\nإنت كاتب: ${wrote}.\nناقص: ${missing}.`
  :`This shape (${shape}) needs: ${list((issue.needed||[]).map(name))}.\nYou wrote: ${wrote}.\nMissing: ${missing}.`)
  +(example?`\n${ar?'مثال':'Example'}: ${example}`:'');
}
export function issueMessage(issue,lang,words) {
 const ar=lang==='ar';
 if(issue.error==='missing')return missingMessage(issue,lang);
 const label=fieldName(issue.field,lang);
 if(issue.error==='negative')return ar?`المقاس ${issue.value} بالسالب. اكتب مقاس موجب بوحدة مم أو سم.`
  :`The measurement ${issue.value} is negative. Enter a positive number in mm or cm.`;
 if(issue.error==='fieldName'){
  const expected=fieldName(issue.expected,lang);
  return ar?`حامل الأقلام: اكتب «${expected}» بدل «${label}». كتبت ${issue.value} مم، والمسموح ${rangeLabel(issue.expected,issue.range,lang)}.`
   :`Pen holder: use “${expected}” instead of “${label}”. You entered ${issue.value} mm; allowed: ${rangeLabel(issue.expected,issue.range,lang)}.`;
 }
 if(issue.error==='range'&&issue.range){
  const limits=rangeLabel(issue.field,issue.range,lang),value=issue.value===undefined?'':`${issue.value}${unit(issue.field,lang)}`;
  const whole=(counts.has(issue.field)||issue.field==='angle')&&value&&!Number.isInteger(issue.value);
  const refused=counts.has(issue.field)||issue.field==='angle'?'':ar?'المقاس ده غير مسموح. ':'This size is not allowed. ';
  return ar?`${refused}${label}: ${value?`كتبت ${value}. `:''}${whole?'اكتب رقم صحيح. ':''}المسموح ${limits}.`
   :`${refused}${label}: ${value?`entered ${value}. `:''}${whole?'Use a whole number. ':''}Allowed: ${limits}.`;
 }
 if(issue.error==='conflict'&&issue.field==='lid')return ar?'مفصلة من غير غطا: المفصلة محتاجة غطا. شيل «بدون غطا» أو شيل المفصلة.':'A hinge needs a lid. Remove “without a lid” or remove the hinge.';
 if(issue.error==='conflict')return ar?`${label}: المقاس ${issue.value}${unit(issue.field,lang)} متعارض أو البرنامج ما قدرش يطبّقه. اكتب قيمة واحدة بعد اسم المقاس.`
  :`${label}: ${issue.value}${unit(issue.field,lang)} conflicts or could not be applied. Use one value after the measurement name.`;
 const examples=issue.error==='measurement'&&catalog[issue.kind]?.example;
 const where=label?`${label}${Number.isFinite(issue.value)?` (${issue.value}${unit(issue.field,lang)})`:''}: `:'';
 return where+(words[issue.error]||words.unsupported)+(issue.detail?` ${issue.detail}`:'')+(examples?` ${ar?'مثال:':'Example:'} ${examples[ar?1:0]}`:'');
}

const storageKey = 'printform-description-errors-v1';
const logLimit = 50;
const stages = new Set(['input','lettering','mesh','validation','preview','export']);
const codes = new Set(['empty','long','shape','oneShape','measurement','sphereAxes','singleColor','name','detail','fit','unknownPhone',
 'range','measurementPrecision','measurementUnit','unsupportedDetail','slotRange','unsupported','lettering','fieldName','conflict',
 'geometry','openMesh','oversize','previewError','exportError','nameTooLong','foldedOnly','negative','missing']);
const sanitized = issue => ({
 error:codes.has(issue.error)?issue.error:'unsupported',
 kind:Object.hasOwn(catalog,issue.kind)?issue.kind:undefined,
 field:Object.hasOwn(fields,issue.field)?issue.field:undefined,
 expected:Object.hasOwn(fields,issue.expected)?issue.expected:undefined,
 value:Number.isFinite(issue.value)?issue.value:undefined,
 needed:Array.isArray(issue.needed)?issue.needed.filter(key=>Object.hasOwn(fields,key)):undefined,
 given:Array.isArray(issue.given)?issue.given.filter(pair=>Array.isArray(pair)&&Object.hasOwn(fields,pair[0])&&Number.isFinite(pair[1])).map(pair=>[pair[0],pair[1]]):undefined,
 range:Array.isArray(issue.range)&&issue.range.length>=2&&issue.range.slice(0,2).every(Number.isFinite)?issue.range.slice(0,2):undefined,
});
export function descriptionErrorLog() {
 let entries=[];
 let persistent=true;
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(Array.isArray(saved))entries=saved.filter(entry=>entry&&stages.has(entry.stage)&&Number.isFinite(entry.time)&&Array.isArray(entry.issues))
   .slice(0,logLimit).map(entry=>({time:entry.time,stage:entry.stage,issues:entry.issues.filter(Boolean).slice(0,10).map(sanitized)}));
 }catch{persistent=false;}
 return {
  get entries(){return entries;},
  get persistent(){return persistent;},
  add(stage,issue){
   entries=[{time:Date.now(),stage,issues:(issue.issues||[issue]).slice(0,10).map(item=>sanitized({kind:issue.kind,...item}))},...entries].slice(0,logLimit);
   try{localStorage.setItem(storageKey,JSON.stringify(entries));persistent=true;}catch{persistent=false;}
  },
 };
}
