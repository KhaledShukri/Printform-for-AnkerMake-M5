// "Install everything": a compact card on the main page that opens its own page (with a Back button).
// The page lists the one-click installers and every program any Printform option can need, with official links,
// where each one is installed and what happens.
const FILES={windows:'printform-install-everything-windows.zip',mac:'printform-install-everything-mac.zip'};
const ANKER={windows:'https://public-make-moat-us.s3.us-east-2.amazonaws.com/eufymake/pc/installers/global/eufyMakeStudio_3d_Installer_Windows.exe',mac:'https://public-make-moat-us.s3.us-east-2.amazonaws.com/eufymake/pc/installers/global/eufyMakeStudio_3d_Installer_Mac.dmg'};
const programs=[
 {id:'anker',links:ANKER},
 {id:'prusa',links:{windows:'https://www.prusa3d.com/page/prusaslicer_424/',mac:'https://www.prusa3d.com/page/prusaslicer_424/'}},
 {id:'python',links:{windows:'https://www.python.org/downloads/windows/',mac:'https://www.python.org/downloads/macos/'}},
 {id:'ollama',links:{windows:'https://ollama.com/download',mac:'https://ollama.com/download'}},
 {id:'blender',links:{windows:'https://www.blender.org/download/',mac:'https://www.blender.org/download/'}},
 {id:'helper',links:{windows:'printform-helper.zip',mac:'printform-helper.zip'}},
 {id:'photo',links:{windows:'printform-photo-worker-windows.zip',mac:'printform-photo-worker-mac.zip'}},
];
export const everythingText={
 en:{
  card:{title:'Install everything',summary:'One installer for every program any option needs, with official links and full details.',badge:'Start here · all options',open:'Open the install page'},
  page:{title:'Install everything',back:'Back to the options',intro:'Everything any Printform option can need is on this page. You never have to look for a program anywhere else.',
   quickTitle:'Quick way: one installer per system',windows:'Install everything · Windows',mac:'Install everything · macOS',
   steps:['Download the ZIP for your system and unzip it anywhere.','Windows: double-click Install-Everything-Windows.bat. macOS: right-click Install-Everything-Mac.command, then Open.','Allow the permission questions Windows or macOS asks (Blender and PrusaSlicer need administrator permission once).','At the end you get a list of what worked and what failed. Anything that failed has its official link below.'],
   what:'It installs only what is missing, from each program\u2019s official source. eufyMake Studio is closed software, so its own installer opens for you to confirm. The Photo to 3D worker is installed only on a computer with an NVIDIA card (Windows) or an Apple Silicon Mac.',
   listTitle:'Every program, one by one',listIntro:'Use the official link to install one program yourself, or let the installer above do it.',
   needsFor:'Needed for',official:'Official download',windowsLabel:'Windows',macLabel:'macOS',where:'Installed in',happens:'What happens',how:'How to install',after:'After that',
   nothing:'Design from scratch, Create from description, Engineering sketch and Import need no installation at all. Photo to 3D works through the free Cloud with nothing installed.',
   note:'The scripts are plain text you can read before running. Nothing is uploaded. Tested on Windows without an NVIDIA card; NVIDIA and macOS are not tested on real hardware yet.'},
  program:{
   anker:{name:'eufyMake Studio',purpose:'Prints on the AnkerMake M5: import the STL, slice, preview layers and print.',needs:['Printing'],how:"Run the installer you downloaded and follow its steps, then open eufyMake Studio (formerly AnkerMake Studio) and add your M5 printer.",after:"In Printform approve and download the STL. Import it in eufyMake Studio, check the layers and press Print.",
    windows:['Downloads\\eufyMakeStudio_3d_Installer_Windows.exe, then the folder its own installer chooses','The installer is downloaded and opened. You confirm it in its window. It cannot be silent.'],
    mac:['~/Downloads/eufyMakeStudio_3d_Installer_Mac.dmg, then Applications','The disk image is downloaded and opened. Drag eufyMake Studio to Applications.']},
   prusa:{name:'PrusaSlicer',purpose:'Slices your model into real G-code inside Printform (Import & prepare). Printform only calls it when you press Slice.',needs:['Import & prepare'],how:"Download it from the official page and run the installer with the default options (macOS: drag it to Applications).",after:"Nothing to start. In Printform choose Import a ready-made model, prepare it, then press Slice. Install everything also sets up Printform local, which uses an AnkerMake M5 profile (0.4 mm nozzle, generic PLA) made from PrusaSlicer's own profile.",
    windows:['C:\\Program Files\\Prusa3D\\PrusaSlicer','Installed with winget. Windows asks for administrator permission once. Install everything then makes the M5 profile for Printform local.'],
    mac:['/Applications/PrusaSlicer.app','Installed with Homebrew. Install everything then makes the M5 profile for Printform local.']},
   python:{name:'Python 3.12',purpose:'Runs the AI design helper and the Photo to 3D worker.',needs:['AI design','Photo to 3D on your computer'],how:"Run the official installer and tick Add python.exe to PATH (macOS: the .pkg installer).",after:"Nothing to do. The helper and the worker use it by themselves.",
    windows:['%LocalAppData%\\Programs\\Python\\Python312','Installed with winget for your user only, with the py launcher. Skipped if Python 3.12 is already there.'],
    mac:['Homebrew: /opt/homebrew/opt/python@3.12','Installed with Homebrew. Skipped if already there.']},
   ollama:{name:'Ollama',purpose:'Understands your description on your own computer, with no cloud.',needs:['AI design'],how:"Windows: run OllamaSetup. macOS: drag Ollama to Applications. Leave it installed.",after:"Nothing to do. The helper starts it when AI design needs it.",
    windows:['%LocalAppData%\\Programs\\Ollama','Installed with winget for your user only. Right after installing, Ollama opens a Create an account window: choose No thanks, I’ll use Ollama locally (Printform never needs an account). The small model qwen2.5:0.5b (about 400 MB) downloads the first time you start the helper, into %LocalAppData%\\PrintformDesignRuntime\\models.'],
    mac:['/Applications/Ollama.app','Installed with Homebrew. The small model downloads the first time you start the helper.']},
   blender:{name:'Blender 4.5',purpose:'Builds the real 3D shape that the AI design describes.',needs:['AI design'],how:"Windows: run the installer. macOS: open the disk image and drag Blender to Applications. Any 4.x version works.",after:"Nothing to do. The helper finds Blender by itself.",
    windows:['C:\\Program Files\\Blender Foundation\\Blender 4.5','Version 4.5.5 is installed with winget (about 400 MB). Windows asks for administrator permission once. The helper finds it by itself.'],
    mac:['/Applications/Blender.app','Installed with Homebrew. The helper finds it by itself.']},
   helper:{name:'Printform helper (ZIP)',purpose:'The small program that connects Printform to Ollama and Blender on your computer.',needs:['AI design'],how:"Download the ZIP and unzip it anywhere. No project folder is needed.",after:"Windows: double-click Start-AI-Helper-Windows.bat. macOS: right-click Start-AI-Helper-Mac.command, then Open. Keep that window open, then in Printform choose AI design, Local computer, Check connection.",
    windows:['C:\\Printform\\Helper','Unzipped, then started in the background and set to start at every sign-in to Windows (Remove-AI-Helper-Autostart-Windows.bat turns that off). To start it by hand, double-click Start-AI-Helper-Windows.bat. It listens on 127.0.0.1 only.'],
    mac:['~/Printform/Helper','Unzipped, then started in the background and set to start at every login (untested on a real Mac). To start it by hand, right-click Start-AI-Helper-Mac.command, then Open.']},
   photo:{name:'Photo to 3D worker (ZIP)',purpose:'Runs the photo-to-3D conversion on your own graphics card instead of the Cloud.',needs:['Photo to 3D on your computer'],how:"Download the ZIP for your system and unzip it. Windows: double-click Install-Photo-3D-Windows.bat. macOS: right-click Install-Photo-3D-Mac.command, then Open.",after:"Windows: in Printform open Photo to 3D and press Start the worker (your browser asks permission once), or double-click Start-Photo-3D-Windows.bat. macOS: right-click Start-Photo-3D-Mac.command, then Open. Then choose Local GPU, Check connection. Stop it with Stop-Photo-3D-Windows.bat.",
    windows:['C:\\Printform\\Photo3D','Only on a PC with an NVIDIA card (6 GB or more). Builds a private environment with PyTorch and downloads the official TripoSR model: 6-8 GB, 10-30 minutes. Adds the Start the worker link for your user and asks whether to start at sign-in. Removable with Uninstall-Photo-3D-Windows.bat.'],
    mac:['~/Printform/Photo3D','Only on an Apple Silicon Mac. Builds a private environment and downloads the official model: 6-8 GB, 10-30 minutes.']},
  },
 },
 ar:{
  card:{title:'ثبّت كل حاجة',summary:'مثبّت واحد لكل برنامج أي خيار محتاجه، بروابط رسمية وتفاصيل كاملة.',badge:'ابدأ من هنا · كل الخيارات',open:'افتح صفحة التثبيت'},
  page:{title:'ثبّت كل حاجة',back:'رجوع للخيارات',intro:'كل حاجة أي خيار في Printform ممكن يحتاجها موجودة في الصفحة دي. مش هتدوّر على أي برنامج في مكان تاني.',
   quickTitle:'الطريقة السريعة: مثبّت واحد لكل نظام',windows:'ثبّت كل حاجة · ويندوز',mac:'ثبّت كل حاجة · ماك',
   steps:['نزّل ملف ZIP بتاع نظامك وفك ضغطه في أي مكان.','ويندوز: دبل-كليك على Install-Everything-Windows.bat. ماك: كليك يمين على Install-Everything-Mac.command ثم Open.','وافق على أسئلة الإذن اللي ويندوز أو الماك بيسألها (Blender وPrusaSlicer بيحتاجوا إذن المسؤول مرة).','في الآخر هتشوف قايمة بإيه اللي نجح وإيه اللي فشل. أي حاجة فشلت ليها رابطها الرسمي تحت.'],
   what:'بيثبّت اللي ناقص بس، من المصدر الرسمي لكل برنامج. eufyMake Studio برنامج مغلق، فمثبّته الرسمي بيتفتح وإنت بتأكد. وخدمة صورة إلى 3D بتتثبّت بس على كمبيوتر فيه كارت NVIDIA (ويندوز) أو ماك Apple Silicon.',
   listTitle:'كل برنامج لوحده',listIntro:'استخدم الرابط الرسمي لو عايز تثبّت برنامج بنفسك، أو سيب المثبّت اللي فوق يعمل ده.',
   needsFor:'محتاجه',official:'التنزيل الرسمي',windowsLabel:'ويندوز',macLabel:'ماك',where:'بيتثبّت في',happens:'اللي بيحصل',how:'طريقة التثبيت',after:'بعد التثبيت',
   nothing:'صمّم من البداية وصمّم من الوصف والرسم الهندسي والاستيراد مش محتاجين أي تثبيت. وصورة إلى 3D بتشتغل بالسحابة المجانية من غير تثبيت.',
   note:'السكربتات ملفات نصية تقدر تقراها قبل التشغيل. مفيش أي رفع. اتجرّب على ويندوز من غير NVIDIA؛ NVIDIA والماك لسه ماتجرّبوش على جهاز حقيقي.'},
  program:{
   anker:{name:'eufyMake Studio',purpose:'بيطبع على AnkerMake M5: استورد STL وقطّع وراجع الطبقات واطبع.',needs:['الطباعة'],how:"شغّل المثبّت اللي نزّلته واتبع خطواته، وبعدين افتح eufyMake Studio (كان اسمه AnkerMake Studio) وضيف طابعة M5.",after:"في Printform اعتمد التصميم ونزّل STL. استورده في eufyMake Studio وراجع الطبقات واضغط Print.",
    windows:['Downloads\\eufyMakeStudio_3d_Installer_Windows.exe ثم المجلد اللي مثبّته الرسمي بيختاره','المثبّت بيتنزّل وبيتفتح وإنت بتأكد في نافذته. مينفعش يتثبّت صامت.'],
    mac:['~/Downloads/eufyMakeStudio_3d_Installer_Mac.dmg ثم Applications','ملف الـdmg بيتنزّل وبيتفتح. اسحب eufyMake Studio على Applications.']},
   prusa:{name:'PrusaSlicer',purpose:'بيقطّع مجسّمك لـG-code حقيقي جوه Printform (استيراد وتجهيز). Printform مابينادي عليه إلا لما تدوس Slice.',needs:['استيراد وتجهيز'],how:"نزّله من الصفحة الرسمية وشغّل المثبّت بالإعدادات الافتراضية (ماك: اسحبه على Applications).",after:"مفيش حاجة تشغّلها. في Printform اختار استورد تصميم جاهز وجهّزه ثم دوس Slice. وInstall everything بيجهّز Printform المحلي ببروفايل AnkerMake M5 (نوزل 0.4 مم وPLA عام) مأخوذ من بروفايل PrusaSlicer نفسه.",
    windows:['C:\\Program Files\\Prusa3D\\PrusaSlicer','بيتثبّت بـwinget. ويندوز بيطلب إذن المسؤول مرة. وبعدها Install everything بيعمل بروفايل M5 لـPrintform المحلي.'],
    mac:['/Applications/PrusaSlicer.app','بيتثبّت بـHomebrew. وبعدها Install everything بيعمل بروفايل M5 لـPrintform المحلي.']},
   python:{name:'بايثون 3.12',purpose:'بيشغّل مساعد التصميم بالـAI وخدمة صورة إلى 3D.',needs:['التصميم بالـAI','صورة إلى 3D على كمبيوترك'],how:"شغّل المثبّت الرسمي وعلّم على Add python.exe to PATH (ماك: مثبّت .pkg).",after:"مفيش حاجة تعملها. المساعد والخدمة بيستخدموه لوحدهم.",
    windows:['%LocalAppData%\\Programs\\Python\\Python312','بيتثبّت بـwinget لمستخدمك بس، ومعاه py launcher. بيتخطّى لو بايثون 3.12 موجود.'],
    mac:['Homebrew: /opt/homebrew/opt/python@3.12','بيتثبّت بـHomebrew. بيتخطّى لو موجود.']},
   ollama:{name:'Ollama',purpose:'بيفهم وصفك على كمبيوترك من غير سحابة.',needs:['التصميم بالـAI'],how:"ويندوز: شغّل OllamaSetup. ماك: اسحب Ollama على Applications. سيبه مثبّت.",after:"مفيش حاجة تعملها. المساعد بيشغّله لما التصميم بالـAI يحتاجه.",
    windows:['%LocalAppData%\\Programs\\Ollama','بيتثبّت بـwinget لمستخدمك بس. بعد التثبيت على طول Ollama بيفتح نافذة Create an account: دوس No thanks, I’ll use Ollama locally (Printform عمره ما بيحتاج حساب). الموديل الصغير qwen2.5:0.5b (حوالي 400 ميجا) بيتنزّل أول ما تشغّل المساعد، في %LocalAppData%\\PrintformDesignRuntime\\models.'],
    mac:['/Applications/Ollama.app','بيتثبّت بـHomebrew. الموديل الصغير بيتنزّل أول ما تشغّل المساعد.']},
   blender:{name:'Blender 4.5',purpose:'بيبني المجسّم الحقيقي اللي التصميم بالـAI بيوصفه.',needs:['التصميم بالـAI'],how:"ويندوز: شغّل المثبّت. ماك: افتح ملف الـdisk image واسحب Blender على Applications. أي إصدار 4.x ينفع.",after:"مفيش حاجة تعملها. المساعد بيلاقي Blender لوحده.",
    windows:['C:\\Program Files\\Blender Foundation\\Blender 4.5','بيتثبّت إصدار 4.5.5 بـwinget (حوالي 400 ميجا). ويندوز بيطلب إذن المسؤول مرة. المساعد بيلاقيه لوحده.'],
    mac:['/Applications/Blender.app','بيتثبّت بـHomebrew. المساعد بيلاقيه لوحده.']},
   helper:{name:'مساعد Printform (ZIP)',purpose:'البرنامج الصغير اللي بيوصّل Printform بـOllama وBlender على كمبيوترك.',needs:['التصميم بالـAI'],how:"نزّل الـZIP وفك ضغطه في أي مكان. مش محتاج مجلد المشروع.",after:"ويندوز: دبل-كليك على Start-AI-Helper-Windows.bat. ماك: كليك يمين على Start-AI-Helper-Mac.command ثم Open. سيب النافذة مفتوحة، وفي Printform اختار تصميم بالـAI ثم الكمبيوتر المحلي ثم افحص الاتصال.",
    windows:['C:\\Printform\\Helper','بيتفك ضغطه وبيشتغل في الخلفية وبيبدأ لوحده مع كل تسجيل دخول للويندوز (Remove-AI-Helper-Autostart-Windows.bat بيقفل ده). لو عايز تشغّله بإيدك دوس دبل-كليك على Start-AI-Helper-Windows.bat. بيسمع على 127.0.0.1 بس.'],
    mac:['~/Printform/Helper','بيتفك ضغطه وبيشتغل في الخلفية وبيبدأ لوحده مع كل تسجيل دخول (لسه ماجرّبناهوش على ماك حقيقي). لو عايز تشغّله بإيدك: كليك يمين على Start-AI-Helper-Mac.command ثم Open.']},
   photo:{name:'خدمة صورة إلى 3D (ZIP)',purpose:'بتشغّل تحويل الصورة لـ3D على كارت الشاشة بتاعك بدل السحابة.',needs:['صورة إلى 3D على كمبيوترك'],how:"نزّل الـZIP بتاع نظامك وفك ضغطه. ويندوز: دبل-كليك على Install-Photo-3D-Windows.bat. ماك: كليك يمين على Install-Photo-3D-Mac.command ثم Open.",after:"ويندوز: في Printform افتح صورة إلى 3D ودوس «شغّل الخدمة» (المتصفح بيسأل مرة)، أو دبل-كليك على Start-Photo-3D-Windows.bat. ماك: كليك يمين على Start-Photo-3D-Mac.command ثم Open. وبعدها اختار Local GPU ثم افحص الاتصال. لإيقافها: Stop-Photo-3D-Windows.bat.",
    windows:['C:\\Printform\\Photo3D','بس على كمبيوتر فيه كارت NVIDIA (6 جيجا أو أكتر). بيعمل بيئة خاصة بـPyTorch وينزّل موديل TripoSR الرسمي: 6-8 جيجا و10-30 دقيقة. بيضيف رابط «شغّل الخدمة» لمستخدمك وبيسألك لو عايزها تبدأ مع تسجيل الدخول. تتشال بـUninstall-Photo-3D-Windows.bat.'],
    mac:['~/Printform/Photo3D','بس على ماك Apple Silicon. بيعمل بيئة خاصة وينزّل الموديل الرسمي: 6-8 جيجا و10-30 دقيقة.']},
  },
 },
};
export function everythingCardMarkup(){
 return `<button type="button" class="setup-card workflow-everything" id="install-everything-open" aria-controls="install-page">
  <span class="workflow-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M24 6v24m-10-9 10 10 10-10M7 33v9h34v-9"/></svg></span>
  <span class="workflow-copy"><strong data-everything-card="title"></strong><span class="workflow-description" data-everything-card="summary"></span><span class="workflow-badge" data-everything-card="badge"></span><span class="everything-open" data-everything-card="open"></span></span>
 </button>`;
}
export function everythingPageMarkup(){return '<section class="install-page" id="install-page" aria-labelledby="install-page-title" hidden></section>';}
const escape=text=>String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function pageHtml(lang){
 const t=everythingText[lang].page,p=everythingText[lang].program;
 const detail=(os,item)=>`<div class="install-os install-os-${os}"><h4>${t[os+'Label']}</h4><dl><dt>${t.where}</dt><dd dir="ltr"><bdi>${escape(item[0])}</bdi></dd><dt>${t.happens}</dt><dd>${escape(item[1])}</dd></dl></div>`;
 const cards=programs.map((program,index)=>{const text=p[program.id];return `<article class="install-program" id="install-program-${program.id}" tabindex="-1" data-program="${program.id}">
   <header><span class="install-number">${index+1}</span><div><h3>${escape(text.name)}</h3><p>${escape(text.purpose)}</p></div></header>
   <p class="install-needs"><span>${t.needsFor}</span>${text.needs.map(name=>`<b>${escape(name)}</b>`).join('')}</p>
   <div class="install-links"><a href="${program.links.windows}" target="_blank" rel="noopener noreferrer" data-os="windows">${t.windowsLabel} · ${t.official}</a><a href="${program.links.mac}" target="_blank" rel="noopener noreferrer" data-os="mac">${t.macLabel} · ${t.official}</a></div>
   <div class="install-details">${detail('windows',text.windows)}${detail('mac',text.mac)}</div>
   <dl class="install-extra"><dt>${t.how}</dt><dd>${escape(text.how)}</dd><dt>${t.after}</dt><dd>${escape(text.after)}</dd></dl>
  </article>`;}).join('');
 return `<div class="install-bar"><button type="button" class="install-back" data-install-back>← ${t.back}</button></div>
  <header class="install-hero"><h2 id="install-page-title" tabindex="-1">${t.title}</h2><p>${t.intro}</p></header>
  <section class="install-quick"><h3>${t.quickTitle}</h3>
   <div class="install-downloads"><a class="helper-bundle" id="everything-download-windows" href="${FILES.windows}" download>${t.windows}</a><a class="helper-bundle" id="everything-download-mac" href="${FILES.mac}" download>${t.mac}</a></div>
   <ol>${t.steps.map(step=>`<li>${escape(step)}</li>`).join('')}</ol><p>${t.what}</p></section>
  <section class="install-list"><h3>${t.listTitle}</h3><p>${t.listIntro}</p><div class="install-grid">${cards}</div></section>
  <p class="install-note">${t.nothing}</p><p class="install-note">${t.note}</p>
  <div class="install-bar"><button type="button" class="install-back" data-install-back>← ${t.back}</button></div>`;
}
export function refreshEverything(root,lang){
 const t=everythingText[lang].card;
 for(const element of root.querySelectorAll('[data-everything-card]'))element.textContent=t[element.dataset.everythingCard];
 const page=root.querySelector('#install-page');
 if(page){page.dir=lang==='ar'?'rtl':'ltr';page.lang=lang;page.innerHTML=pageHtml(lang);}
}
