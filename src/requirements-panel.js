import { helperBase } from './helper-address.js';
// "Required programs" panel shown above each workspace: which programs it needs, whether they were detected
// (only when the user presses the check button), and a link to the Install page for each one.
import {designEndpoint,designRequest} from './design-ai-client.js';
const needs={ai:['python','ollama','blender','helper'],photo:['python','photo'],import:['prusa','anker'],design:[],description:[],sketch:[]};
const names={
 en:{python:'Python 3.12',ollama:'Ollama',blender:'Blender 4.5',helper:'Printform helper',photo:'Photo to 3D worker',prusa:'PrusaSlicer',anker:'eufyMake Studio'},
 ar:{python:'بايثون 3.12',ollama:'Ollama',blender:'Blender 4.5',helper:'مساعد Printform',photo:'خدمة صورة إلى 3D',prusa:'PrusaSlicer',anker:'eufyMake Studio'},
};
export const requirementsText={
 en:{title:'Required programs',none:'\u2713 Nothing to install. This option works in your browser.',check:'Check installed programs',checking:'Checking\u2026',install:'How to install',
  state:{unknown:'Not checked yet',ok:'\u2713 Installed',missing:'Not detected',manual:'Cannot be detected: check it yourself'},
  hint:{unknown:'Press Check installed programs. Printform can only see a program through its running helper, so it never guesses.',
   allOk:'\u2713 Everything this option needs was found.',
   missing:'Some programs were not detected. They may be installed but not started: start the helper or worker first (see How to install), then check again.',
   modelMissing:'Ollama is installed, but its small model is not downloaded yet. Start the helper once with internet.',
   importLocal:'No print helper answered here. On the computer next to the printer, run Install everything and allow this website to reach it.'}},
 ar:{title:'البرامج المطلوبة',none:'\u2713 مفيش حاجة تتثبّت. الخيار ده بيشتغل في المتصفح.',check:'افحص البرامج المثبّتة',checking:'بيفحص\u2026',install:'طريقة التثبيت',
  state:{unknown:'لسه ماتفحصش',ok:'\u2713 مثبّت',missing:'ماتلقاش',manual:'مينفعش يتكشف: اتأكد بنفسك'},
  hint:{unknown:'دوس افحص البرامج المثبّتة. Printform مابيشوف البرنامج إلا من خلال المساعد الشغّال، فمابيخمّنش.',
   allOk:'\u2713 كل اللي الخيار ده محتاجه اتلقى.',
   missing:'في برامج ماتلقتش. ممكن تكون مثبّتة بس مش شغّالة: شغّل المساعد أو الخدمة الأول (شوف طريقة التثبيت) وافحص تاني.',
   modelMissing:'Ollama مثبّت، بس الموديل الصغير لسه ماتنزّلش. شغّل المساعد مرة واحدة وإنت متصل بالنت.',
   importLocal:'مفيش مساعد طباعة ردّ هنا. على الكمبيوتر اللي جنب الطابعة شغّل «ثبّت كل حاجة» واسمح للموقع يوصل له.'}},
};
async function probes(key,request){
 if(key==='ai'){
  try{
   const data=await designRequest(designEndpoint('local'),'/status',null,request),r=data.reason;
   const blender=r==='blender_missing'?'missing':'ok';
   return {states:{python:'ok',helper:'ok',blender,ollama:r==='blender_missing'?'missing':r==='ollama_missing'?'missing':'ok'},hint:r==='model_missing'?'modelMissing':r==='ready'?'allOk':r==='blender_missing'||r==='ollama_missing'?'missing':'missing'};
  }catch{return {states:{python:'missing',helper:'missing',blender:'missing',ollama:'missing'},hint:'missing'};}
 }
 if(key==='photo'){
  // Prove it is the Printform photo worker (its /config lists the status and generate endpoints), not just any program on port 7861.
  try{
   const response=await request('http://127.0.0.1:7861/config',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(4000)});
   const config=await response.json();
   const names=(config?.dependencies||[]).map(d=>d.api_name);
   return names.includes('status')&&names.includes('generate')?{states:{python:'ok',photo:'ok'},hint:'allOk'}:{states:{python:'ok',photo:'missing'},hint:'missing'};
  }catch{
   // An older worker does not allow this page to read its answer; something that merely answers cannot be identified, so say so.
   try{await request('http://127.0.0.1:7861/',{mode:'no-cors',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(4000)});return {states:{python:'manual',photo:'manual'},hint:'unknown'};}
   catch{return {states:{python:'missing',photo:'missing'},hint:'missing'};}
  }
 }
 if(key==='import'){
  try{const response=await request((helperBase()??'')+'/api/m5/prepare',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});const data=await response.json();if(response.ok&&data.ready)return {states:{prusa:'ok',anker:'manual'},hint:'allOk'};}catch{}
  return {states:{prusa:'missing',anker:'manual'},hint:'importLocal'};
 }
 return {states:{},hint:'allOk'};
}
export function mountRequirements({root,panels,getLanguage,openInstall,request=fetch}){
 const mounted={};
 for(const key of Object.keys(needs)){
  const section=document.createElement('section');section.className='requirements-panel';section.id='requirements-'+key;section.hidden=true;section.dataset.state='unknown';
  panels[key].before(section);mounted[key]={section,states:Object.fromEntries(needs[key].map(id=>[id,id==='anker'?'manual':'unknown'])),hint:'unknown',busy:false};
  section.addEventListener('click',event=>{
   const link=event.target.closest('[data-requirement-install]');if(link){openInstall(link.dataset.requirementInstall);return;}
   if(event.target.closest('[data-requirement-check]'))check(key);
  });
 }
 function render(key){
  const lang=getLanguage(),t=requirementsText[lang],{section,states,hint,busy}=mounted[key],ids=needs[key];
  section.dir=lang==='ar'?'rtl':'ltr';
  if(!ids.length){section.innerHTML=`<h3>${t.title}</h3><p class="requirements-none">${t.none}</p>`;return;}
  section.innerHTML=`<h3>${t.title}</h3><ul>${ids.map(id=>`<li data-state="${states[id]}"><strong>${names[lang][id]}</strong><span class="requirement-state">${t.state[states[id]]}</span><button type="button" class="requirement-install" data-requirement-install="${id}">${t.install}</button></li>`).join('')}</ul>
   <div class="requirements-actions"><button type="button" data-requirement-check ${busy?'disabled':''}>${busy?t.checking:t.check}</button><span role="status" aria-live="polite">${t.hint[hint]}</span></div>`;
 }
 async function check(key){
  mounted[key].busy=true;render(key);
  try{const result=await probes(key,request);mounted[key].states={...mounted[key].states,...result.states};mounted[key].hint=result.hint;}
  finally{mounted[key].busy=false;render(key);}
 }
 return {
  refresh(){for(const key of Object.keys(mounted))render(key);},
  show(active){for(const [key,item] of Object.entries(mounted))item.section.hidden=key!==active;},
  hideAll(){for(const item of Object.values(mounted))item.section.hidden=true;},
 };
}
