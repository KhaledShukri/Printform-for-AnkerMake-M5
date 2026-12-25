import {catalog,digits,normalizeDesign,parseRequest,fitStand,bindMeasures,millimetres} from './catalog.js';
import {designForms} from './design-forms.js';
import {recognizePhone} from './phone-models.js';
import {Manifold,curve,meshFrom} from './design.js';
import {createDesign} from './shapes.js';
import {extraLabels,extraAxes} from './extra-catalog.js';

const fields={width:'width|wide|عرض(?:ه|ها)?',depth:'depth|deep|عمق(?:ه|ها)?',height:'height|high|tall|ارتفاع(?:ه|ها)?',angle:'angle|tilt|زاوي[هة]|ميل',slot:'(?:charging |cable )?slot|فتحة (?:الشاحن|الكابل|شاحن)',wall:'wall(?: thickness|s)?|سمك (?:الحيط[هة]|الجدار|الجوانب)',compartments:'compartments?|خانات|خان[هة]|[أا]قسام',channels:'channels?|slots?|فتحات|مجار[ىي]',diameter:'diameter|side length|قطر(?:ها|ه)?|طول الضلع',hole:'(?:screw )?holes?|فتحة (?:المسمار|مسمار|الحلقة)',drains:'drain(?:age)? holes?|فتحات? تصريف',thickness:'plate thickness|base thickness|thickness|سمك (?:اللوح[هة]|القاعد[هة])',relief:'raised letters|letter height|relief|بروز الحروف|(?:الحروف )?بارز[هة]'};
const colors=[['#ffffff','white|ivory|(?:ال)?[أا]بيض|بيضاء'],['#000000','black|graphite|(?:ال)?[أا]سود|سوداء'],['#ff0000','red|coral|(?:ال)?[أا]حمر|حمراء'],['#00a651','green|mint|(?:ال)?[أا]خضر|خضراء'],['#3268f2','blue|(?:ال)?[أا]زرق|زرقاء'],['#ffff00','yellow|(?:ال)?[أا]صفر|صفراء'],['#ff8800','orange|برتقالي'],['#8833cc','purple|violet|بنفسجي'],['#ff88bb','pink|وردي|بمبي'],['#805030','brown|بني'],['#808080','gray|grey|رمادي'],['#00ffff','cyan|سماوي']];
const number='(\\d+(?:\\.\\d+)?)',unit='(?:mm|millimeters?|ملم|مم|degrees?|deg|درج[هة]|°)?';
const rx=(source,flags='giu')=>new RegExp(source,flags);
const tokenRx=source=>rx('(?<![\\p{L}])(?:'+source+')(?![\\p{L}])');
const aliases=Object.fromEntries(Object.entries(catalog).map(([key,value])=>[key,value.aliases]));
aliases.stand+='|stand';aliases.hook='(?:علاق[هة]|خطاف)(?: حائط)?|'+aliases.hook;aliases.coaster='(?:cup )?coaster|'+aliases.coaster;
fields.diameter='(?:cable )?diameter|side length|قطر(?: الكابل|ها|ه)?|طول الضلع';
Object.assign(fields,extraLabels);
export function parseDesignDescription(raw){
 if(typeof raw!=='string'||!raw.trim())return {error:'empty'};
 if(raw.length>500)return {error:'long'};
 let text=digits(raw.normalize('NFKC')).replace(/[\u064b-\u065f\u0670ـ]/gu,'').toLowerCase().replace(/(?:ال)?كور[هة]/gu,'كرة').replace(/بيضا(?!ء)/gu,'بيضاء').replace(/millimetres?/g,'mm');
 const negative=text.match(/[-−]\s*(\d+(?:\.\d+)?)/u);
 if(negative)return {error:'negative',value:-Number(negative[1])};
 // Centimetres and millimetres in any spelling become millimetres.
 text=millimetres(text);
 const quoted=raw.match(/["“«]([^"”»]+)["”»]/u)?.[1];
 const typeText=text.replace(/["“«][^"”»]+["”»]/gu,'');
 const detected=recognizePhone(typeText);
 if(detected&&!detected.model)return {error:'unknownPhone'};
 // Prefer the longest phrase: "plant saucer" is not a separate plant pot.
 const matches=Object.keys(catalog).flatMap(key=>[...typeText.matchAll(tokenRx(aliases[key]))].map(m=>({key,start:m.index,end:m.index+m[0].length}))).sort((a,b)=>(b.end-b.start)-(a.end-a.start));
 const accepted=[];
 for(const m of matches)if(!accepted.some(a=>m.start<a.end&&m.end>a.start))accepted.push(m);
 const types=[...new Set(accepted.map(m=>m.key))];
 if(types.length>1)return {error:'oneShape'};
 const kind=types[0]||(detected?.model?'stand':null);
 if(!kind)return {error:'shape'};
 if(Object.values(designForms[kind]).filter(option=>option.words.test(typeText)).length>1)return {error:'detail',detail:'Conflicting shapes / أشكال متعارضة'};
 if(!detected?.model&&!/\d\s*(?:mm|مم|ملم)(?!\p{L})/u.test(text))return {error:'measurement',kind};
 const flat=/(?:flat[- ]base|ب?قاعد[هة]\s+مسطح[هة])/u.test(text);
 // A ball is spherical, not an ellipsoid. All requested axes must agree.
 if(kind==='ball'){
   // A ball size is a length: a degree unit anywhere is refused before the units are stripped below.
   if(/\d\s*(?:deg|degrees?|درج[هة]|°)/iu.test(text))return {error:'measurementUnit',kind};
   const values=[];
   text=text.replace(rx(number+'\\s*[x×]\\s*'+number+'\\s*[x×]\\s*'+number+'\\s*'+unit),(_,a,b,c)=>{values.push(+a,+b,+c);return '';});
   for(const label of [fields.width,fields.height,fields.depth,fields.diameter,'size|مقاس(?:ها|ه)?|حجم(?:ها|ه)?'])text=text.replace(rx('(?:'+label+')\\s*[:=]?\\s*'+number+'\\s*'+unit),(_,n)=>{values.push(+n);return '';});
   const measured=number+'\\s*(?:mm|مم|ملم)(?!\\p{L})';
   if(values.length){
     text=text.replace(rx('(?<![\\p{L}])('+aliases.ball+')\\s+'+measured),(_,shape,n)=>{values.push(+n);return shape+' ';});
   }else{
     text=text.replace(rx(measured),(_,n)=>{values.push(+n);return '';});
   }
   if(!values.length)return {error:'measurement'};
   if(values.some(n=>n!==values[0]))return {error:'sphereAxes'};
   text+=' diameter '+values[0]+' mm';
 }
 // Single-measurement shapes accept a bare size: "cube 30 mm" means side 30 mm.
 const primary=catalog[kind].primary;
 if(primary&&kind!=='ball'){
   const named=rx('(?:'+fields[primary]+')\\s*[:=]?\\s*'+number+'\\s*(?:mm|مم|ملم)(?!\\p{L})|'+number+'\\s*(?:mm|مم|ملم)\\s*(?:'+fields[primary]+')');
   if(!named.test(text))text=text.replace(rx(number+'\\s*(?:mm|مم|ملم)(?!\\p{L})','iu'),(_,n)=>' '+({side:'side',diameter:'diameter',height:'height'}[primary])+' '+n+' mm ');
 }
 // Round core shapes: the one number that no measurement name owns is the diameter ("pen holder 60 mm height 100 mm").
 // A pen holder described with width/depth/length keeps its own "wrong name" message below.
 if(['pen','coaster','saucer','pot'].includes(kind)&&!rx(fields.diameter,'iu').test(typeText)&&!(kind==='pen'&&rx(fields.width+'|'+fields.depth+'|\\blength\\b|طول','iu').test(typeText))){
   const others=Object.keys(catalog[kind].fields).filter(key=>fields[key]&&key!=='diameter').map(key=>[key,'(?:'+fields[key]+')']);
   const owned=bindMeasures(text,others,{after:label=>rx(label+'\\s*(?:is|of|to|by|[:=])?\\s*'+number+'\\s*'+unit,'iu'),before:label=>rx(number+'\\s*'+unit+'\\s*'+label,'iu')});
   let masked=text;
   for(const hit of Object.values(owned))if(hit)masked=masked.slice(0,hit.match.index)+'|'.repeat(hit.match[0].length)+masked.slice(hit.match.index+hit.match[0].length);
   const spare=[...masked.matchAll(rx(number+'\\s*(?:mm|مم|ملم)(?!\\p{L})','giu'))];
   if(spare.length===1)text=text.slice(0,spare[0].index)+' diameter '+spare[0][1]+' mm '+text.slice(spare[0].index+spare[0][0].length);
 }
 // A count is not a length: "drainage holes 5 mm" must not become five holes.
 const counted=['compartments','channels','drains','teeth','steps'].filter(key=>catalog[kind].fields[key]&&fields[key]).map(key=>fields[key]);
 const countSize=counted.length&&text.match(rx('(?:'+counted.join('|')+')\\s*[:=]?\\s*\\d+(?:\\.\\d+)?\\s*(?:mm|مم|ملم)(?!\\p{L})','iu'));
 if(countSize)return {error:'detail',kind,detail:countSize[0].trim()};
 const result=parseRequest(text,kind,normalizeDesign(kind),{},{collectRanges:true,forceKind:kind,requireSizes:true});
 if(kind==='pen'){
   const replacements=[['width','diameter',fields.width],['depth','diameter',fields.depth],['length','height','(?:\\blength\\b|طول(?:ه|ها)?)(?![\\p{L}]|\\s+الضلع)']];
   const issues=[];
   // Same pairing rule as the parser: each number belongs to one name, whether it is written before or after it.
   const unitMm='\\s*(?:mm|مم|ملم)(?!\\p{L})';
   const named=bindMeasures(typeText,replacements.map(([field,,label])=>[field,'(?:'+label+')']),{
     after:label=>rx(label+'\\s*(?:is|of|to|by|[:=])?\\s*'+number+unitMm,'iu'),
     before:label=>rx(number+unitMm+'\\s*'+label,'iu'),
   });
   for(const [field,expected] of replacements){
     if(named[field])issues.push({error:'fieldName',field,expected,value:Number(named[field].match[1]),range:catalog[kind].fields[expected]});
   }
   if(issues.length)return {error:'fieldName',kind,issues:[...issues,...(result.issues||[]).filter(item=>item.error!=='missing')]};
 }
 if(result.error)return {...result,kind};
 if(catalog[kind].lettered&&quoted)result.values.text=quoted;
 const colorText=text.replace(/["“«][^"”»]+["”»]/gu,'');
 const requestedColors=[];
 for(const [color,source] of colors)if(tokenRx(source).test(colorText))requestedColors.push(color);
 for(const hex of colorText.match(/#[\da-f]{6}(?![\da-f])|#[\da-f]{3}(?![\da-f])/giu)||[])requestedColors.push(hex.length===4?'#'+[...hex.slice(1)].map(x=>x+x).join(''):hex);
 if(new Set(requestedColors).size>1)return {error:'singleColor'};
 if(requestedColors.length)result.values.color=requestedColors.at(-1);
 let remaining=detected?.model?recognizePhone(text).remainder:text;
 if(catalog[kind].lettered){
   if(!/["“«]|\b(?:named|saying|with text)\b|باسم|الاسم|الإسم/u.test(text))return {error:'name'};
   remaining=remaining.replace(digits(result.values.text).toLowerCase(),'');
 }
 remaining=remaining.replace(tokenRx(aliases[kind]),' ');
 for(const option of Object.values(designForms[kind]))remaining=remaining.replace(rx(option.words.source),' ');
 if(flat)remaining=remaining.replace(/flat[- ]base|ب?قاعد[هة]\s+مسطح[هة]/gu,' ');
 let measurements=0;
 const conflicts=[];
 // First take out the one number each measurement name owns (same pairing rule as the parser), then sweep up repeated names.
 const owned=bindMeasures(remaining,Object.keys(catalog[kind].fields).filter(k=>fields[k]).map(k=>[k,'(?:'+fields[k]+')']),{
   after:label=>rx(label+'\\s*(?:is|of|to|by|[:=])?\\s*'+number+'\\s*'+unit,'iu'),
   before:label=>rx(number+'\\s*'+unit+'\\s*'+label,'iu'),
 });
 for(const [key,o] of Object.entries(owned).sort((a,b)=>b[1].match.index-a[1].match.index)){
   measurements++;
   const n=Number(o.match[1]);
   if(Math.abs(n-result.values[key])>1e-6)conflicts.push({error:'conflict',field:key,value:n});
   remaining=remaining.slice(0,o.match.index)+' '+remaining.slice(o.match.index+o.match[0].length);
 }
 for(const key of Object.keys(catalog[kind].fields)){
   if(!fields[key])continue;
   const label='(?:'+fields[key]+')';
   const consume=(_,n)=>{
     measurements++;
     if(Math.abs(Number(n)-result.values[key])>1e-6)conflicts.push({error:'conflict',field:key,value:Number(n)});
     return ' ';
   };
   remaining=remaining.replace(rx(label+'\\s*(?:is|of|to|by|[:=])?\\s*'+number+'\\s*'+unit),consume);
   remaining=remaining.replace(rx(number+'\\s*'+unit+'\\s*'+label),consume);
 }
 const triples={stand:1,box:1,tray:1,nameplate:1,keytag:1,...Object.fromEntries(Object.keys(extraAxes).map(k=>[k,1]))};
 if(triples[kind])remaining=remaining.replace(rx(number+'\\s*[x×]\\s*'+number+'\\s*[x×]\\s*'+number+'\\s*'+unit),()=>{measurements++;return ' ';});
 if(!measurements&&!detected?.model)return {error:'measurement',kind};
 if(conflicts.length)return {error:'conflict',kind,issues:conflicts};
 for(const [,source]of colors)remaining=remaining.replace(tokenRx(source),' ');
 remaining=remaining.replace(/#[\da-f]{6}(?![\da-f])|#[\da-f]{3}(?![\da-f])/giu,' ');
 if(kind==='box')remaining=remaining.replace(/(?:without|with|no)?\s*(?:a\s+)?(?:hinges?|hinged|magnets?|magnetic)|(?:بدون|ب|مع|من غير)?\s*(?:مفصل(?:ه|ة|ات)|مغناطيس(?:ات|ي|ية)?)/gu,' ');
 if(kind==='box')remaining=remaining.replace(/(?:without|with|no)?\s*(?:a\s+)?lid|(?:بدون|ب|مع|من غير)?\s*غط[اأاء]?/gu,' ');
 if(kind==='stand')remaining=remaining.replace(/(?:with|without|no)?\s*(?:a\s+)?case|(?:بدون|بال|مع|في|من غير)?\s*(?:ب)?(?:كفر|جراب|غلاف)/gu,' ');
 remaining=remaining.replace(tokenRx('i|want|need|please|a|an|the|create|make|me|design|print|object|with|of|and|color|colour|colored|coloured|in|by|is|named|saying|text|size|dimensions|for|3d|انا|عايز|عاوز|اريد|أريد|محتاج|اعمل|اعملي|صمم|تصميم|مجسم|لو|سمحت|من|فضلك|لونه|لونها|لون|باللون|اللون|مقاس|مقاسها|حجم|حجمها|باسم|الاسم|الإسم|يكون|تكون|تعمل|لي|ل[يى]|ل|مع|و|بمقاس|بقياس'),' ');
 remaining=remaining.replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 if(remaining)return {error:'detail',detail:remaining.slice(0,90)};
 if(result.kind==='stand'&&result.phone?.model&&/\b(?:width|wide)\b|عرض/u.test(text)&&fitStand(result.values,result.phone.size).width!==result.values.width)return {error:'fit'};
 if(result.kind==='stand'&&result.phone?.model)result.values={...result.values,...fitStand(result.values,result.phone.size)};
 return {...result,ballBase:flat?'flat':'round'};
}

export function createDescriptionMesh(spec,lettering){
 if(spec.kind!=='ball'||spec.ballBase==='flat')return createDesign(spec.kind,spec.values,{phone:spec.phone?.model?spec.phone.size:null,lettering});
 const sphere=Manifold.sphere(spec.values.diameter/2,spec.values.form==='faceted'?12:curve(spec.values.diameter/2,64,160));
 let positioned;
 try{positioned=sphere.translate([0,0,spec.values.diameter/2]);return meshFrom(positioned);}
 finally{positioned?.delete();sphere.delete();}
}
