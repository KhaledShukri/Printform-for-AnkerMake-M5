import {studioInstallers} from './workflow-choices.js';
// Mode gate shown after Sign In and the Welcome screen: Detailed (the six-card workspace, unchanged) or Simple (four easy choices).
const text={
 en:{
  gateTitle:'How would you like to work?',gateIntro:'Pick the style that suits you. You can switch from the Simple screen at any time.',
  detailed:['Detailed','Full control','All six workspaces: design from scratch, description, sketch, AI, photo and import.','Open the full studio'],
  simple:['Simple','One question, four easy choices','Just say what you want to make. We show only the steps you need.','Start simply'],
  last:'Last used',
  homeTitle:'What would you like to do?',homeIntro:'Choose one. Everything else stays one tap away.',
  words:['Describe it in words','Type a sentence and get a 3D model you can approve and download.','Example: box 100 × 70 × 40 mm with magnets'],
  device:['Ready device sizes','Pick a brand and device (iPad, phone, tablet) and the exact size is filled in for you.','Example: Apple → iPad → iPad (A16)'],
  photo:['I have a photo','Turn a clear photo of an object into a 3D model.','Cloud service, or a computer with NVIDIA or Apple Silicon'],
  file:['I have a ready file','Open an STL, OBJ or GLB, then resize and prepare it for printing.','Example: tray.stl'],
  print:{title:'Ready to print?',text:'Everything below runs in your browser, nothing to install. To print what you make, download the STL and slice it in eufyMake Studio (the printer software for the M5, formerly AnkerMake Studio).',windows:'Download for Windows · 64-bit',mac:'Download for macOS · 11+',limit:'M5 maximum size for one piece',axes:'235 × 235 × 250 mm (width × depth × height)',sizes:'Default sizes of every shape →'},
  back:'← Back to the choices',change:'Change mode',more:'Need more control? Open the Detailed mode from “Change mode”.'
 },
 ar:{
  gateTitle:'تحب تشتغل إزاي؟',gateIntro:'اختار الأسلوب اللي يناسبك. تقدر تغيّره في أي وقت من الشاشة المبسّطة.',
  detailed:['مفصّل','تحكّم كامل','كل مساحات العمل الستة: تصميم من الصفر، وصف، رسم، ذكاء اصطناعي، صورة واستيراد.','افتح الاستوديو الكامل'],
  simple:['مبسّط','سؤال واحد وأربع اختيارات','قول عايز تعمل إيه بس، وهنوريك الخطوات اللي محتاجها وبس.','ابدأ ببساطة'],
  last:'آخر استخدام',
  homeTitle:'عايز تعمل إيه؟',homeIntro:'اختار واحد بس. وباقي الإمكانيات على بعد ضغطة.',
  words:['أوصف بالكلام','اكتب جملة وخد مجسّم 3D تراجعه وتعتمده وتنزّله.','مثال: علبة ١٠٠ × ٧٠ × ٤٠ مم بمغناطيس'],
  device:['مقاسات جاهزة للأجهزة','اختار الماركة والجهاز (آيباد، موبايل، تابلت) والمقاس الدقيق يتحط لوحده.','مثال: Apple ← iPad ← iPad (A16)'],
  photo:['عندي صورة','حوّل صورة واضحة لقطعة إلى مجسّم 3D.','خدمة Cloud، أو كمبيوتر فيه NVIDIA أو Apple Silicon'],
  file:['عندي ملف جاهز','افتح ملف STL أو OBJ أو GLB واضبط مقاسه وجهّزه للطباعة.','مثال: tray.stl'],
  print:{title:'جاهز تطبع؟',text:'كل اللي تحت بيشتغل من المتصفح ومفيش حاجة تتثبّت. عشان تطبع اللي صمّمته، نزّل ملف STL وجهّزه في eufyMake Studio (برنامج الطابعة لـ M5، كان اسمه AnkerMake Studio).',windows:'تنزيل ويندوز · 64 بت',mac:'تنزيل للماك · macOS 11+',limit:'أقصى مقاس لقطعة واحدة على M5',axes:'⁧⁦235 × 235 × 250⁩ مم (العرض × العمق × الارتفاع)⁩',sizes:'المقاسات الافتراضية لكل الأشكال ←'},
  back:'→ رجوع للاختيارات',change:'غيّر الوضع',more:'عايز تحكّم أكتر؟ افتح الوضع المفصّل من «غيّر الوضع».'
 }
};
const icons={
 detailed:'<path d="m24 5 17 10v20L24 45 7 35V15L24 5Zm0 20v20M7 15l17 10 17-10M16 10l17 10"/>',
 simple:'<path d="M24 6v8M24 34v8M6 24h8M34 24h8"/><circle cx="24" cy="24" r="8"/><path d="m13 13 4 4m14 14 4 4m0-22-4 4M17 31l-4 4"/>',
 words:'<path d="m24 20 13 8v14l-13 8-13-8V28l13-8Zm0 16v14M11 28l13 8 13-8M8 3v12M2 9h12M36 4v10m-5-5h10"/>',
 device:'<rect x="11" y="4" width="26" height="40" rx="5"/><path d="M21 38h6M17 10h14"/>',
 photo:'<rect x="6" y="9" width="36" height="30" rx="6"/><circle cx="18" cy="19" r="4"/><path d="m8 34 11-10 8 7 6-6 8 9"/>',
 file:'<path d="M12 5h17l9 9v29H12V5Zm17 0v10h9M24 20v13m-6-6 6 6 6-6M18 38h12"/>'
};
const svg=key=>`<span class="mode-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none">${icons[key]}</svg></span>`;
const simpleKeys=['words','device','photo','file'];
export function initModeChoice({getLanguage}){
 const workspace=document.getElementById('studio-workspace'),shell=workspace.querySelector('main.shell');
 const gate=document.createElement('section');gate.id='mode-gate';gate.className='mode-gate';gate.setAttribute('aria-labelledby','mode-gate-title');
 gate.innerHTML=`<div class="mode-orb orb-a" aria-hidden="true"></div><div class="mode-orb orb-b" aria-hidden="true"></div>
  <div class="shell mode-gate-inner"><h2 id="mode-gate-title" tabindex="-1"></h2><p id="mode-gate-intro"></p>
  <div class="mode-cards">
   <button type="button" class="mode-card mode-detailed" id="mode-detailed">${svg('detailed')}<span class="mode-copy"><span class="mode-tag"></span><strong></strong><span class="mode-text"></span><span class="mode-go"></span></span><i class="mode-last" hidden></i></button>
   <button type="button" class="mode-card mode-simple" id="mode-simple">${svg('simple')}<span class="mode-copy"><span class="mode-tag"></span><strong></strong><span class="mode-text"></span><span class="mode-go"></span></span><i class="mode-last" hidden></i></button>
  </div></div>`;
 const home=document.createElement('section');home.id='simple-home';home.className='simple-home';home.hidden=true;home.setAttribute('aria-labelledby','simple-title');
 home.innerHTML=`<h2 id="simple-title" tabindex="-1"></h2><p id="simple-intro"></p>
  <section class="simple-print" id="simple-print" aria-labelledby="simple-print-title"><div><strong id="simple-print-title"></strong><p id="simple-print-text"></p></div>
   <div class="simple-print-side"><a id="simple-anker-windows" href="${studioInstallers.windows}" download></a><a id="simple-anker-mac" href="${studioInstallers.mac}" download></a><button type="button" class="simple-sizes" id="simple-sizes" data-open-sizes aria-haspopup="dialog"><small><b id="simple-print-limit"></b> <bdi dir="ltr" id="simple-print-axes"></bdi></small><span class="sizes-hint" id="simple-sizes-hint"></span></button></div></section>
  <div class="simple-cards">
   ${simpleKeys.map(key=>`<button type="button" class="simple-card simple-${key}" id="simple-${key}" style="--i:${simpleKeys.indexOf(key)}">${svg(key)}<span class="mode-copy"><strong></strong><span class="mode-text"></span><span class="mode-hint"></span></span></button>`).join('')}
  </div>
  <p class="simple-more" id="simple-more"></p>`;
 const bar=document.createElement('div');bar.id='simple-bar';bar.className='shell simple-bar';bar.hidden=true;
 bar.innerHTML='<button type="button" id="simple-back"></button><button type="button" id="simple-change"></button>';
 shell.before(gate);shell.prepend(bar,home);
 const panelIds=['cad-workflow','description-studio','sketch-studio','ai-studio','photo-studio','import-studio'];
 let mode='pending',inPanel=false,touched=false;
 const flow={words:'description',device:'design',photo:'photo',file:'import'};
 let saved='';try{saved=localStorage.getItem('printform-mode')||'';}catch{}
 function refresh(){
  const t=text[getLanguage()];
  gate.querySelector('#mode-gate-title').textContent=t.gateTitle;
  gate.querySelector('#mode-gate-intro').textContent=t.gateIntro;
  for(const key of ['detailed','simple']){
   const card=gate.querySelector('#mode-'+key),c=t[key];
   card.querySelector('.mode-tag').textContent=c[0];card.querySelector('strong').textContent=c[1];
   card.querySelector('.mode-text').textContent=c[2];card.querySelector('.mode-go').textContent=c[3]+' →';
   const last=card.querySelector('.mode-last');last.textContent=t.last;last.hidden=saved!==key;
  }
  home.querySelector('#simple-title').textContent=t.homeTitle;home.querySelector('#simple-intro').textContent=t.homeIntro;
  for(const key of simpleKeys){const card=home.querySelector('#simple-'+key);card.querySelector('strong').textContent=t[key][0];card.querySelector('.mode-text').textContent=t[key][1];card.querySelector('.mode-hint').textContent=t[key][2];}
  home.querySelector('#simple-more').textContent=t.more;
  home.querySelector('#simple-print-title').textContent=t.print.title;home.querySelector('#simple-print-text').textContent=t.print.text;
  home.querySelector('#simple-anker-windows').textContent=t.print.windows;home.querySelector('#simple-anker-mac').textContent=t.print.mac;
  home.querySelector('#simple-print-limit').textContent=t.print.limit+':';home.querySelector('#simple-print-axes').textContent=t.print.axes;home.querySelector('#simple-sizes-hint').textContent=t.print.sizes;
  bar.querySelector('#simple-back').textContent=t.back;bar.querySelector('#simple-change').textContent=t.change;
  bar.querySelector('#simple-back').hidden=!inPanel;
 }
 function apply(){
  workspace.dataset.mode=mode;
  gate.hidden=mode!=='pending';
  shell.hidden=mode==='pending';
  bar.hidden=mode!=='simple';
  home.hidden=!(mode==='simple'&&!inPanel);
  const choices=document.getElementById('workflow-choices'),cover=shell.querySelector('.studio-cover');
  syncChoices();
  if(cover)cover.hidden=mode==='simple';
  refresh();
 }
 // The Install page lives inside #workflow-choices, which Simple mode hides. Keep that container visible while the
 // Install page is open (it hides its own cards and context), otherwise "How to install" opens a blank screen.
 const installPage=()=>document.getElementById('install-page');
 function syncChoices(){const choices=document.getElementById('workflow-choices'),want=mode==='simple'&&installPage()?.hidden!==false;if(choices&&choices.hidden!==want)choices.hidden=want;}
 function closeInstallNow(){
  const page=installPage();if(!page||page.hidden)return;
  page.hidden=true;for(const part of document.querySelectorAll('#workflow-choices .workflow-options,#workflow-choices .workflow-context'))part.hidden=false;
 }
 new MutationObserver(syncChoices).observe(workspace,{attributes:true,attributeFilter:['hidden'],subtree:true});
 function hidePanels(){for(const r of workspace.querySelectorAll('.requirements-panel'))r.hidden=true;for(const id of panelIds){const panel=document.getElementById(id);if(panel)panel.hidden=true;}}
 function choose(next){
  mode=next;saved=next;inPanel=false;try{localStorage.setItem('printform-mode',next);}catch{}
  if(next==='simple'){hidePanels();touched=true;}
  else if(touched){document.getElementById('workflow-design')?.click();touched=false;}  // detailed: the unchanged default workspace
  apply();window.scrollTo(0,0);
  (next==='simple'?home.querySelector('#simple-title'):document.getElementById('studio-welcome')||workspace).focus?.({preventScroll:true});
 }
 gate.querySelector('#mode-detailed').onclick=()=>choose('detailed');
 gate.querySelector('#mode-simple').onclick=()=>choose('simple');
 for(const [key,target] of Object.entries(flow))home.querySelector('#simple-'+key).onclick=()=>{
  inPanel=true;touched=true;document.getElementById('workflow-'+target).click();apply();window.scrollTo(0,0);
 };
 bar.querySelector('#simple-back').onclick=()=>{closeInstallNow();inPanel=false;hidePanels();apply();window.scrollTo(0,0);home.querySelector('#simple-title').focus({preventScroll:true});};
 bar.querySelector('#simple-change').onclick=()=>{closeInstallNow();mode='pending';inPanel=false;hidePanels();apply();window.scrollTo(0,0);gate.querySelector('#mode-gate-title').focus({preventScroll:true});};
 apply();
 return refresh;
}
