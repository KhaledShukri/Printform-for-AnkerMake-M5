import { Client, handle_file } from '@gradio/client';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { inspectMesh, scaleMesh, serviceEndpoint, MAX_FACES } from './photo-mesh.js';
import { toSTL } from './design.js';
import { fitsM5 } from './import-model.js';
import { thicknessProfile, thinAt, thinText } from './thin-check.js';
import { estimateBlock, measure, roughEstimate } from './estimate.js';
import { photoCrop } from './photo-crop.js';

const PUBLIC_CLOUD_URL = 'https://khaledsiam-printform-photo-3d.hf.space';
const LOCAL_URL = 'http://127.0.0.1:7861';
const STOP_POLL_MS = 1000, STOP_ATTEMPTS = 6, WATCH_MS = 15000;  // after Stop, look for 6 s that nothing answers; then re-check every 15 s
const START_POLL_MS = 4000, START_ATTEMPTS = 30;  // up to about 2 minutes while the worker loads the model
const LOCAL_FLAG = 'printform.photo.localGpu';
// Automatic mode asks the local NVIDIA helper first and falls back to the public Cloud. A public HTTPS page only
// probes the loopback address after this browser connected to the local helper once (browsers may ask permission
// for local-network access, so visitors without a helper are never prompted).
function mayProbeLocal() {
  if (['127.0.0.1', 'localhost'].includes(location.hostname)) return true;
  try { return localStorage.getItem(LOCAL_FLAG) === '1'; } catch { return false; }
}
function rememberLocal() { try { localStorage.setItem(LOCAL_FLAG, '1'); } catch {} }

export const photoGuide = {
  en: {title:'Photo → 3D', intro:'A separate AI workflow. Your existing measured designs remain available below.', steps:['Choose Cloud (mobile or computer) or Local GPU (a compatible computer with the helper running).','Check the connection. Cloud uses the public Printform Hugging Face Space (free quota, nothing to install). Local conversion needs a compatible NVIDIA GPU or an Apple Silicon Mac: use the Install everything card for the installer.','Choose one clear JPG/PNG/WebP of a single object. Confirm where it will be sent, then Generate. No upload happens on selection or connection check.','Rotate the model and set its longest dimension in millimeters. The hidden side is estimated by AI; a photo does not provide accurate measurements.','Approve only after reviewing the shape and size, then download STL. Review walls, supports and layers in eufyMake Studio before printing.'], note:'Free cloud quotas and queues apply. No paid fallback or automatic printing. A closed-edge check cannot detect every self-intersection, thin wall or unsupported part. Failed checks block STL export.'},
  ar: {title:'صورة ← مجسّم 3D', intro:'مسار ذكاء اصطناعي مستقل. التصميمات بالمقاسات متاحة بالأسفل كما هي.', steps:['اختار Cloud للموبايل والكمبيوتر، أو Local GPU لكمبيوتر متوافق ومساعد التحويل شغّال عليه.','افحص الاتصال. السحابي بيستخدم خدمة Printform العامة على Hugging Face (حصة مجانية، ومن غير تثبيت). المحلي يحتاج كارت NVIDIA متوافق أو ماك Apple Silicon: استخدم كارت «ثبّت كل حاجة» للمثبّت.','اختار صورة JPG/PNG/WebP واضحة لقطعة واحدة. وافق على مكان إرسالها ثم اضغط تحويل. اختيار الصورة وفحص الاتصال لا يرفعانها.','لف المجسّم وحدد أطول بُعد بالملليمتر. الذكاء الاصطناعي يتخيل الأجزاء المخفية؛ الصورة لا تعطي مقاسات دقيقة.','راجع الشكل والمقاس ثم اعتمد ونزّل STL. راجع سُمك الجدران والدعامات والطبقات في eufyMake Studio قبل الطباعة.'], note:'السحابي له حصة مجانية وانتظار. لا دفع تلقائي ولا طباعة تلقائية. فحص الحواف المغلقة لا يكشف كل التداخلات أو الجدران الرفيعة أو الأجزاء المعلقة. فشل الفحص يمنع تصدير STL.'}
};
photoGuide.en.intro = 'Choose Convert a photo to 3D from the workspace cards.';
photoGuide.ar.intro = 'اختار حوّل صورة إلى 3D من كروت طرق الشغل.';
photoGuide.en.steps[1] = 'Leave the method on Automatic and press Check connection. A computer running the local AI helper with a compatible NVIDIA GPU or an Apple Silicon Mac (M1 or newer) uses that computer; every other device connects to the public Printform service on Hugging Face without signing in. You can still choose Cloud or Local GPU yourself.';
photoGuide.ar.steps[1] = 'سيب الطريقة على تلقائي واضغط فحص الاتصال. الكمبيوتر اللي عليه مساعد التحويل وكارت NVIDIA متوافق أو ماك Apple Silicon يشتغل على الكارت، وأي جهاز تاني يتصل بخدمة Printform العامة على Hugging Face من غير تسجيل دخول. وتقدر تختار Cloud أو Local GPU بنفسك.';
photoGuide.en.steps[4] = 'After reviewing and approving, download STL or press Print on M5 from the configured local helper. To review layers first, open the STL in eufyMake Studio, slice, review the layers and select the online M5 before printing.';
photoGuide.ar.steps[4] = 'بعد المراجعة والاعتماد، نزّل STL أو اضغط اطبع على M5 من المساعد المحلي المجهّز. لمراجعة الطبقات أولًا، افتح STL في eufyMake Studio، واعمل Slice وراجع الطبقات واختار طابعة M5 المتصلة قبل الطباعة.';
const ui = {
 en:{open:'Photo to 3D · Cloud / Local GPU',mode:'Conversion method',cloud:'Cloud · free (Hugging Face) · phone & computer',local:'Local GPU · NVIDIA or Apple Silicon computer',endpoint:'Custom Space URL (administrator, optional; the public Cloud is the default)',check:'Check connection',image:'Object photo (JPG / PNG / WebP, up to 10 MB)',consent:'I agree to send this photo to the selected service only when I press Generate.',generate:'Generate 3D model',import:'Or import an existing binary STL (up to 10 MB)',size:'Real size (mm)',sizeAxis:'This size is the',axisLongest:'longest side',axisWidth:'width (X)',axisDepth:'depth (Y)',axisHeight:'height (Z)',approve:'Approve shape and size',download:'Download photo STL',ready:'Connected. No image has been uploaded.',setup:'Service setup (administrator). The public Cloud Space is used by default; enter a custom Space URL only to replace it.',offline:'Helper unavailable or GPU not ready. Start the AI helper on this computer. Mobile uses Cloud.',endpointError:'Use your HTTPS *.hf.space address for Cloud, or the fixed local helper address.',inputError:'Select a valid image and explicitly agree to send it.',busy:'Processing / waiting for GPU… Keep this page open. Do not submit again.',failed:'Conversion could not be confirmed. The service may be offline, busy or out of free quota. No paid fallback was used. Check the service before trying again.',meshError:'Unsupported or invalid mesh. Use a non-empty binary STL with at most 200,000 triangles.',sizeError:'Enter a longest dimension between 5 and 250 mm.',review:'Review required. Closed, consistently oriented edges passed; wall thickness and supports are not checked.',badMesh:'Export blocked: open / inconsistent edges or degenerate triangles. Repair the mesh in a mesh editor and import it again.',approved:'Approved for STL export; slicing and print checks are still required.',saved:'STL downloaded. This does not start printing.',waiting:'Not connected. Selecting a photo does not upload it.',triangles:'triangles',dimensions:'Size (mm)',privacy:'Cloud sends the selected photo outside this device. Local GPU keeps processing on this computer; initial model setup needs internet. Automatic mode uses this computer when it has a compatible GPU and otherwise Cloud, and only after you agree and press Generate.',details:'Open setup instructions',color:'Preview color (STL has no color)',localNotice:'A mobile browser cannot reach another computer through 127.0.0.1. For local GPU, open Printform on that computer.'},
 ar:{open:'صورة إلى 3D · سحابي / كارت شاشة',mode:'طريقة التحويل',cloud:'Cloud · مجاني (Hugging Face) · الموبايل والكمبيوتر',local:'Local GPU · كمبيوتر NVIDIA أو Apple Silicon (ماك)',endpoint:'رابط Space مخصص (للمسؤول، اختياري؛ الافتراضي هو السحابة العامة)',check:'فحص الاتصال',image:'صورة القطعة (JPG / PNG / WebP حتى 10 MB)',consent:'أوافق على إرسال الصورة للخدمة المختارة فقط عند الضغط على تحويل.',generate:'تحويل الصورة لمجسّم',import:'أو استورد STL ثنائي جاهز (حتى 10 MB)',size:'المقاس الحقيقي بالملليمتر',sizeAxis:'المقاس ده هو',axisLongest:'أطول ضلع',axisWidth:'العرض (X)',axisDepth:'العمق (Y)',axisHeight:'الارتفاع (Z)',approve:'اعتماد الشكل والمقاس',download:'تنزيل STL للصورة',ready:'تم الاتصال. لم تُرفع أي صورة.',setup:'إعداد الخدمة (للمسؤول). الافتراضي هي سحابة Printform العامة؛ أدخل رابط Space مخصص فقط لو عايز تبدّلها.',offline:'المساعد غير متاح أو كارت الشاشة غير جاهز. شغّل مساعد التحويل على هذا الكمبيوتر. الموبايل يستخدم Cloud.',endpointError:'استخدم رابط HTTPS ينتهي بـ .hf.space للسحابي، أو عنوان المساعد المحلي الثابت.',inputError:'اختار صورة صالحة ووافق صراحة على إرسالها.',busy:'جارٍ المعالجة أو انتظار كارت الشاشة… اترك الصفحة مفتوحة ولا تعيد الإرسال.',failed:'تعذّر تأكيد التحويل. قد تكون الخدمة متوقفة أو مشغولة أو الحصة المجانية انتهت. لم يتم استخدام أي بديل مدفوع. راجع الخدمة قبل المحاولة مجددًا.',meshError:'مجسّم غير صالح أو غير مدعوم. استخدم STL ثنائي غير فارغ بحد أقصى 200 ألف مثلث.',sizeError:'أدخل أطول بُعد بين 5 و250 ملليمتر.',review:'المجسّم محتاج مراجعتك. فحص الحواف المغلقة واتجاهها نجح؛ سُمك الجدران والدعامات لم يتم فحصهما.',badMesh:'التصدير موقوف: توجد حواف مفتوحة أو اتجاهات غير متناسقة أو مثلثات تالفة. أصلح المجسّم في محرر مجسّمات واستورده مجددًا.',approved:'تم اعتماد تصدير STL؛ ما زال محتاج مراجعة الطبقات ومتطلبات الطباعة.',saved:'تم تنزيل STL. التنزيل لا يبدأ الطباعة.',waiting:'لم يتم الاتصال. اختيار الصورة لا يرفعها.',triangles:'مثلث',dimensions:'المقاس (مم)',privacy:'Cloud يرسل الصورة المختارة خارج الجهاز. Local GPU يعالجها على هذا الكمبيوتر؛ تجهيز ملفات النموذج أول مرة يحتاج إنترنت. الوضع التلقائي يستخدم هذا الكمبيوتر إن كان فيه كارت مناسب، وإلا يستخدم Cloud، وذلك فقط بعد موافقتك وضغط Generate.',details:'تعليمات تجهيز الخدمة',color:'لون المعاينة (STL بلا ألوان)',localNotice:'الموبايل لا يصل لكمبيوتر آخر عبر 127.0.0.1. لاستخدام كارت الشاشة المحلي افتح Printform على الكمبيوتر نفسه.'}
};
ui.en.endpoint = 'Custom Hugging Face Space URL (optional)';
ui.ar.endpoint = 'رابط Hugging Face Space مخصص (اختياري)';
ui.en.setup = 'Cloud is unavailable or still starting. Wait and press Check connection again.';
ui.ar.setup = 'الخدمة السحابية مش متاحة أو لسه بتبدأ. استنى واضغط فحص الاتصال مرة تانية.';
ui.en.auto = 'Automatic · NVIDIA or Apple Silicon on this computer if available, otherwise Cloud';
ui.ar.auto = 'تلقائي · كارت NVIDIA أو ماك Apple Silicon على الكمبيوتر ده لو متاح، وإلا Cloud';
ui.en.readyLocal = 'Connected to the local helper on this computer (NVIDIA or Apple Silicon). No image has been uploaded.';
ui.ar.readyLocal = 'تم الاتصال بالمساعد المحلي على الكمبيوتر ده (NVIDIA أو Apple Silicon). لم تُرفع أي صورة.';
ui.en.nvidiaOk = '✔ Connected with NVIDIA: done';
ui.en.appleOk = '✔ Connected with Apple Silicon: done';
ui.ar.appleOk = '✔ تم الاتصال بـApple Silicon: تمام';
ui.ar.nvidiaOk = '✔ تم الاتصال بكارت NVIDIA: تمام';
ui.en.readyCloud = 'Connected to the free Printform Cloud service on Hugging Face. No image has been uploaded.';
ui.en.readyCloudChosen = 'Connected to the free Printform Cloud service on Hugging Face. No image has been uploaded.';
ui.ar.readyCloudChosen = 'تم الاتصال بخدمة Printform السحابية المجانية على Hugging Face. لم تُرفع أي صورة.';
ui.ar.readyCloud = 'تم الاتصال بخدمة Printform السحابية المجانية على Hugging Face. لم تُرفع أي صورة.';
ui.en.startWorker = 'Start the local worker';
ui.ar.startWorker = 'شغّل الخدمة المحلية';
ui.en.stopWorker = 'Stop the local worker';
ui.ar.stopWorker = 'وقّف الخدمة المحلية';
ui.en.stopped = 'The local worker is stopped. It no longer uses your graphics card memory. Press Start the local worker when you need it again.';
ui.ar.stopped = 'الخدمة المحلية اتقفلت. مبقتش بتستخدم ذاكرة كارت الشاشة. اضغط «شغّل الخدمة المحلية» لما تحتاجها تاني.';
ui.en.stopFailed = 'The local worker did not stop. Close it with Stop-Photo-3D-Windows.bat in the worker folder (or close its window), then press Check connection.';
ui.ar.stopFailed = 'الخدمة المحلية ما وقفتش. اقفلها بملف Stop-Photo-3D-Windows.bat اللي في فولدر الخدمة (أو اقفل نافذتها)، وبعدين اضغط فحص الاتصال.';
ui.en.stopOld = 'This local worker was installed before the Stop button existed, so the page cannot stop it. Close it with Stop-Photo-3D-Windows.bat in the worker folder (or close its window). To get a working Stop button, download the Photo to 3D worker again from Install everything and run its installer.';
ui.ar.stopOld = 'الخدمة المحلية دي اتثبّتت قبل ما زرار الإيقاف يتضاف، فالصفحة مش قادرة توقفها. اقفلها بملف Stop-Photo-3D-Windows.bat اللي في فولدر الخدمة (أو اقفل نافذتها). ولو عايز زرار الإيقاف يشتغل، نزّل خدمة Photo to 3D تاني من Install everything وشغّل المثبّت بتاعها.';
ui.en.workerGone = 'The local worker is no longer running (it was stopped or closed). Press Start the local worker to run it again.';
ui.ar.workerGone = 'الخدمة المحلية مبقتش شغّالة (اتقفلت أو اتقفل الكمبيوتر). اضغط «شغّل الخدمة المحلية» عشان تشغّلها تاني.';
ui.en.starting = 'Starting the local worker on this computer (up to 2 minutes). Your browser may ask permission to open Printform Photo: allow it.';
ui.ar.starting = 'بشغّل الخدمة المحلية على الكمبيوتر ده (لحد دقيقتين). المتصفح ممكن يسأل عن إذن فتح Printform Photo: وافق.';
ui.en.startFailed = 'The local worker did not start within 2 minutes. Check: (1) Is the Photo to 3D worker installed? If not, install it from the Install everything card. (2) Did your browser block the "Printform Photo" opener? Allow it and try again. (3) No NVIDIA card or Apple Silicon on this computer? Use Cloud.';
ui.ar.startFailed = 'الخدمة المحلية ماشتغلتش خلال دقيقتين. افحص: (1) هل Photo to 3D worker متثبّت؟ لو لأ ثبّته من كارت «ثبّت كل حاجة». (2) هل المتصفح منع فتح «Printform Photo»؟ اسمح له وجرّب تاني. (3) الكمبيوتر ده مفيهوش كارت NVIDIA ولا Apple Silicon؟ استخدم Cloud.';
ui.en.noGpu = 'No NVIDIA graphics card or Apple Silicon was found on this computer. The local worker is running but reports no compatible GPU (an NVIDIA card with 6 GB or more, or a Mac with an M1 chip or newer). Choose Cloud or Automatic to use the online service instead.';
ui.ar.noGpu = 'مفيش كارت NVIDIA ولا Apple Silicon على الكمبيوتر ده. الخدمة المحلية شغّالة بس بتقول إنه مفيش كارت شاشة متوافق (NVIDIA بذاكرة 6 جيجا أو أكتر، أو ماك بمعالج M1 أو أحدث). اختار Cloud أو تلقائي عشان تستخدم الخدمة السحابية.';
ui.en.noHelper = 'The local Photo worker is not running on this computer, so Printform cannot see your graphics card (an NVIDIA card or Apple Silicon is only visible through the worker). What to do: (1) if it is not installed, open the Install everything card and install the Photo to 3D worker for your computer (Windows with NVIDIA, or Mac with Apple Silicon); (2) press Start the local worker; (3) press Check connection again. No NVIDIA or Apple Silicon here? Use Cloud.';
ui.ar.noHelper = 'خدمة الصورة المحلية مش شغّالة على الكمبيوتر ده، فـPrintform مش قادر يشوف كارت الشاشة (كارت NVIDIA أو Apple Silicon مابيبانوش غير من خلال الخدمة دي). اعمل كده: (1) لو مش متثبّتة افتح كارت «ثبّت كل حاجة» وثبّت Photo to 3D worker المناسب لجهازك (ويندوز بكارت NVIDIA أو ماك Apple Silicon)؛ (2) اضغط «شغّل الخدمة المحلية»؛ (3) اضغط فحص الاتصال تاني. مفيش NVIDIA ولا Apple Silicon؟ استخدم Cloud.';
ui.en.weights = 'The local worker is running but its model files are not ready: the TripoSR weights are not downloaded or did not load. Run the worker installer again from the Install everything card (it downloads them once), then press Start the local worker.';
ui.ar.weights = 'الخدمة المحلية شغّالة لكن ملفات النموذج مش جاهزة: أوزان TripoSR ما اتنزّلتش أو ما اتحمّلتش. شغّل مثبّت الخدمة تاني من كارت «ثبّت كل حاجة» (بينزّلها مرة واحدة)، وبعدين اضغط «شغّل الخدمة المحلية».';
ui.en.protocol = 'The address answered, but it is not a compatible Printform photo service (wrong version or wrong address). Update the worker from the Install everything card, or clear the custom Space URL.';
ui.ar.protocol = 'العنوان رد لكنه مش خدمة صور Printform متوافقة (إصدار غلط أو عنوان غلط). حدّث الخدمة من كارت «ثبّت كل حاجة»، أو امسح رابط Space المخصص.';
ui.en.noInternet = 'This device has no internet connection, so the Cloud service cannot be reached. Connect to the internet and press Check connection. Nothing was uploaded.';
ui.ar.noInternet = 'الجهاز ده مفيهوش إنترنت، فمش قادر يوصل للخدمة السحابية. وصّل بالإنترنت واضغط فحص الاتصال. لم تُرفع أي صورة.';
ui.en.cloudDown = 'The Cloud service did not answer. It may be waking up (wait 1–2 minutes and press Check connection again) or its free quota may be used up for now. Nothing was uploaded.';
ui.ar.cloudDown = 'الخدمة السحابية ماردتش. ممكن تكون بتصحى (استنى دقيقة أو اتنين واضغط فحص الاتصال تاني) أو الحصة المجانية خلصت مؤقتًا. لم تُرفع أي صورة.';
ui.en.cloudNotReady = 'The Cloud service answered but is not ready yet: its model is still loading. Wait a minute and press Check connection again.';
ui.ar.cloudNotReady = 'الخدمة السحابية ردّت لكنها لسه مش جاهزة: النموذج لسه بيتحمّل. استنى دقيقة واضغط فحص الاتصال تاني.';
ui.en.readyCloudNoGpu = 'No NVIDIA card or Apple Silicon was found on this computer, so the free Cloud service on Hugging Face is used. Connected. No image has been uploaded.';
ui.ar.readyCloudNoGpu = 'مفيش كارت NVIDIA ولا Apple Silicon على الكمبيوتر ده، فهنستخدم الخدمة السحابية المجانية على Hugging Face. تم الاتصال. لم تُرفع أي صورة.';
ui.en.readyCloudNoHelper = 'The local Photo worker is not running on this computer, so the free Cloud service on Hugging Face is used. Connected. To use an NVIDIA card or Apple Silicon instead: install the worker from the Install everything card and press Start the local worker. No image has been uploaded.';
ui.ar.readyCloudNoHelper = 'خدمة الصورة المحلية مش شغّالة على الكمبيوتر ده، فهنستخدم الخدمة السحابية المجانية على Hugging Face. تم الاتصال. لو عايز تستخدم كارت NVIDIA أو Apple Silicon: ثبّت الخدمة من كارت «ثبّت كل حاجة» واضغط «شغّل الخدمة المحلية». لم تُرفع أي صورة.';
ui.en.failedLocal = 'The conversion did not finish on the local worker. Check: is the worker still running (it may have stopped, or the computer went to sleep)? Press Check connection and follow the steps shown. If it is running, the photo may not suit it: use a clear photo of one object on a plain background. Nothing is retried automatically.';
ui.ar.failedLocal = 'التحويل ما خلصش على الخدمة المحلية. افحص: هل الخدمة لسه شغّالة (ممكن تكون وقفت أو الكمبيوتر نام)؟ اضغط فحص الاتصال وامشِ على الخطوات اللي هتظهر. لو شغّالة، ممكن الصورة مش مناسبة: استخدم صورة واضحة لقطعة واحدة على خلفية سادة. لا توجد إعادة محاولة تلقائية.';
ui.en.failedCloud = 'The Cloud service could not finish the conversion: it is busy, its free quota is used up, or it went to sleep. Wait a few minutes and press Generate again, or use a computer with an NVIDIA card or Apple Silicon (install the worker from the Install everything card). Nothing is retried automatically and no paid fallback is used.';
ui.ar.failedCloud = 'الخدمة السحابية ما قدرتش تكمّل التحويل: مشغولة، أو الحصة المجانية خلصت، أو نامت. استنى كام دقيقة واضغط Generate تاني، أو استخدم كمبيوتر فيه NVIDIA أو Apple Silicon (ثبّت الخدمة من كارت «ثبّت كل حاجة»). لا توجد إعادة محاولة تلقائية ولا بديل مدفوع.';
ui.en.cloudQuota = 'The free Cloud limit has been reached for now (the free GPU time is used up). Nothing was uploaded or charged and no paid fallback was used.';
ui.ar.cloudQuota = 'حد الخدمة السحابية المجانية خلص دلوقتي (وقت كارت الشاشة المجاني استُهلك). لم تُرفع أي صورة ولم يتم خصم أي مبلغ ولا استُخدم أي بديل مدفوع.';
ui.en.quotaTail = 'Try again in {t}, or use a computer with an NVIDIA card or Apple Silicon (install the worker from the Install everything card).';
ui.ar.quotaTail = 'جرّب تاني بعد {t}، أو استخدم كمبيوتر فيه NVIDIA أو Apple Silicon (ثبّت الخدمة من كارت «ثبّت كل حاجة»).';
export function quotaInfo(e){
 const text=String(e?.message??e??'');
 if(!/quota|exceeded|zerogpu|too many requests|rate.?limit|\b429\b/i.test(text))return null;
 return {wait:(text.match(/(?:again in|after)\s+(\d{1,2}:\d{2}(?::\d{2})?)/i)||[])[1]||''};
}
ui.en.print = 'Print on M5 directly · no download';
ui.ar.print = 'اطبع على M5 على طول · من غير تنزيل';
ui.en.printNote = 'Direct printing requires the configured local helper on the printer computer. To review layers before sending, download STL and use eufyMake Studio.';
ui.ar.printNote = 'الطباعة المباشرة تحتاج المساعد المحلي المجهّز على كمبيوتر الطابعة. لمراجعة الطبقات قبل الإرسال، نزّل STL وافتحه في eufyMake Studio.';
ui.en.printSize = 'Too large for M5 printing (235 × 235 × 250 mm). Reduce the size to print directly.';
ui.ar.printSize = 'المقاس أكبر من حدود M5 (235 × 235 × 250 مم). صغّر المجسّم للطباعة المباشرة.';
ui.en.overlapWarn = 'Warning: the model has separate parts whose boxes overlap, so it may not be one clean solid. Check it in your slicer before printing.';
ui.ar.overlapWarn = 'تنبيه: في المجسّم أجزاء منفصلة متداخلة، فقد لا يكون جسمًا واحدًا سليمًا. افحصه في برنامج التقطيع قبل الطباعة.';
ui.en.overlapUnchecked = 'Note: the model has too many separate parts to check whether they overlap. Check it in your slicer before printing.';
ui.ar.overlapUnchecked = 'ملحوظة: المجسّم فيه أجزاء منفصلة كتير ومقدرناش نتأكد إذا كانت متداخلة. افحصه في برنامج التقطيع قبل الطباعة.';
ui.en.downloadSize = 'Warning: this model is larger than the M5 bed (235 × 235 × 250 mm), so it cannot be printed in one piece as it is. You can still download the STL (for example to resize it in your slicer), but check the size first.';
ui.ar.downloadSize = 'تنبيه: المجسّم أكبر من سطح M5 (235 × 235 × 250 مم) فلا يمكن طباعته قطعة واحدة كما هو. التنزيل ما زال متاحًا (مثلًا لتصغيره في برنامج التقطيع)، لكن راجع المقاس أولًا.';
export function parseBinarySTL(buffer) {
 if(buffer.byteLength<134 || buffer.byteLength>10*1024*1024) throw Error('mesh');
 const count=new DataView(buffer).getUint32(80,true);
 if(!count || count>MAX_FACES || 84+count*50!==buffer.byteLength) throw Error('mesh');
 const geom=new STLLoader().parse(buffer), p=geom.attributes.position, faces=[];
 for(let i=0;i<p.count;i+=3) faces.push([0,1,2].map(j=>[p.getX(i+j),p.getY(i+j),p.getZ(i+j)]));
 geom.dispose(); inspectMesh(faces); return faces;
}
export function initPhotoStudio({getLanguage,onPrint,onChange=()=>{},connect = (url, options) => Client.connect(url, options)}) {
 const root=document.getElementById('photo-studio');
 const $=id=>root.querySelector(`#photo-${id}`);
 let client=null, connected='', nvidia='', raw=null, scaled=null, info=null, thickness=null, measured=null, accepted=false, canStop=false, busy=false, status='waiting', error='', sourceURL=null;
 let renderer=null, scene=null, camera=null, controls=null, mesh=null;
 let printBusy=false, printText='', quotaWait='';
 const t=()=>ui[getLanguage()];
 root.innerHTML=`<summary id="photo-heading"></summary><div class="photo-body"><p id="photo-intro"></p><p id="photo-privacy" class="photo-note"></p><div class="photo-controls"><label><span data-photo="mode"></span><select id="photo-mode"><option value="auto"></option><option value="cloud"></option><option value="local"></option></select></label><label id="photo-endpoint-label"><span data-photo="endpoint"></span><input id="photo-endpoint" type="url" placeholder="https://your-space.hf.space" autocomplete="off"></label><button id="photo-check" type="button" data-photo="check"></button><button id="photo-start" type="button" data-photo="startWorker" hidden></button><button id="photo-stop" type="button" data-photo="stopWorker" hidden></button></div><p id="photo-local-notice" class="photo-note" hidden></p><label><span data-photo="image"></span><input id="photo-image" type="file" accept="image/png,image/jpeg,image/webp"></label><img id="photo-source" alt="" hidden><label class="photo-consent"><input id="photo-consent" type="checkbox"><span data-photo="consent"></span></label><button id="photo-generate" class="primary" type="button" data-photo="generate" disabled></button><p id="photo-status" role="status" aria-live="polite"></p><p id="photo-nvidia" class="photo-nvidia" role="status" hidden></p><label><span data-photo="import"></span><input id="photo-import" type="file" accept=".stl"></label><div id="photo-result" hidden><div id="photo-canvas" aria-label="3D model preview"></div><div class="photo-controls"><label><span data-photo="size"></span><input id="photo-size" type="number" min="5" max="250" step="0.01" value="100"></label><label><span data-photo="sizeAxis"></span><select id="photo-size-axis"><option value="longest" data-photo="axisLongest"></option><option value="0" data-photo="axisWidth"></option><option value="1" data-photo="axisDepth"></option><option value="2" data-photo="axisHeight"></option></select></label><label><span data-photo="color"></span><input id="photo-color" type="color" value="#75d7ff"></label></div><output id="photo-dimensions"></output><p id="photo-validation"></p><button id="photo-approve" type="button" data-photo="approve"></button><button id="photo-download" type="button" data-photo="download" disabled></button><div><button id="photo-print" type="button" data-photo="print" disabled></button></div><p id="photo-print-status" role="status" aria-live="polite"></p><p class="photo-note" data-photo="printNote"></p></div><a href="photo-3d-setup.html" target="_blank" rel="noopener" data-photo="details"></a></div>`;
 const serviceSetup=document.createElement('details');serviceSetup.id='photo-service-setup';
 const setupSummary=document.createElement('summary');
 $('endpoint-label').before(serviceSetup);serviceSetup.append(setupSummary,$('endpoint-label'));
 const crop=photoCrop($('source'),getLanguage);
 const estimate=estimateBlock('photo-estimate');$('validation').after(estimate.element);
 function refresh(){
   for(const el of root.querySelectorAll('[data-photo]')) el.textContent=t()[el.dataset.photo];
   crop.refresh();
   $('heading').textContent=t().open; $('intro').textContent=photoGuide[getLanguage()].intro;
   $('privacy').textContent=t().privacy; $('local-notice').textContent=t().localNotice;
   $('mode').options[0].textContent=t().auto; $('mode').options[1].textContent=t().cloud; $('mode').options[2].textContent=t().local;
   $('status').textContent=(t()[error||status]||t().failed)+(error==='cloudQuota'?' '+t().quotaTail.replace('{t}',quotaWait||(getLanguage()==='ar'?'شوية':'a while')):'');
   $('start').hidden=$('mode').value==='cloud';
   $('stop').hidden=!(client&&connected===LOCAL_URL);
   $('nvidia').hidden=!nvidia; $('nvidia').dataset.card=nvidia?nvidia.kind:''; $('nvidia').textContent=nvidia?t()[nvidia.kind==='mps'?'appleOk':'nvidiaOk']+(nvidia.name?' · '+nvidia.name:''):'';
   $('endpoint-label').hidden=$('mode').value==='local'; $('local-notice').hidden=$('mode').value!=='local';
   serviceSetup.hidden=$('mode').value==='local';setupSummary.textContent=getLanguage()==='ar'?'إعداد الخدمة (للمسؤول)':'Service setup (administrator)';
   $('generate').disabled=busy||printBusy||!client||!$('image').files[0]||!$('consent').checked;
   for(const id of ['mode','endpoint','image','import','consent','check','start','stop','size','size-axis','color']) $(id).disabled=busy||printBusy;
   $('approve').disabled=busy||printBusy||!info?.closed; $('download').disabled=busy||printBusy||!accepted||!info?.closed;
   $('print').disabled=printBusy||!getModel('body');
   $('print-status').textContent=info?.closed&&!fitsM5(info.size)?t().printSize:printText;
   estimate.update(info?.closed&&measured?roughEstimate(measured,Math.max(...info.size)/measured.longest):null,getLanguage());
   if(info){$('dimensions').textContent=`${t().dimensions}: ${info.size.map(x=>x.toFixed(2)).join(' × ')} · ${scaled.length.toLocaleString()} ${t().triangles}`; $('validation').textContent=t()[info.closed?'review':'badMesh']+(info.closed&&!fitsM5(info.size)?' '+t().downloadSize:'')+(info.closed&&info.overlap?' '+t().overlapWarn:'')+(info.closed&&info.overlapChecked===false?' '+t().overlapUnchecked:'')+(info.closed&&thickness?' '+thinText(thinAt(thickness,Math.max(...info.size)),getLanguage(),Math.max(...info.size)):'');}
 }
 function invalidateConnection(){client?.close();client=null;connected='';nvidia='';$('consent').checked=false; status='waiting';error='';refresh();}
 $('mode').onchange=invalidateConnection; $('endpoint').oninput=invalidateConnection;
 function invalidateApproval(){accepted=false;printText='';onChange();}
 function getModel(part){
   return part==='body'&&!busy&&accepted&&info?.closed&&fitsM5(info.size)?()=>toSTL(scaled):null;
 }
 $('image').onchange=()=>{invalidateApproval();raw=null;info=null;$('result').hidden=true; $('consent').checked=false; if(sourceURL) URL.revokeObjectURL(sourceURL); const file=$('image').files[0]; sourceURL=file?URL.createObjectURL(file):null; $('source').hidden=!sourceURL; if(sourceURL)$('source').src=sourceURL; crop.reset();refresh();};
 $('consent').onchange=refresh;
 // Every call to the worker has a time limit, so a service that connects and then never answers cannot leave the card busy for ever.
 function within(promise,ms){
   let clock;promise.catch(()=>{});
   return Promise.race([promise,new Promise((resolve,reject)=>{clock=setTimeout(()=>reject(Error('timeout')),ms);})]).finally(()=>clearTimeout(clock));
 }
 async function reach(url,mode){
   const endpoint=serviceEndpoint(url,mode), down=mode==='local'?'noHelper':(typeof navigator!=='undefined'&&navigator.onLine===false?'noInternet':'cloudDown');
   let candidate;const limit=mode==='local'?15000:90000;  // a sleeping Cloud service needs time to wake up
   const opening=connect(endpoint,{events:['status','data'],record_history:false});
   try{candidate=await within(opening,limit);}catch{opening.then?.(late=>late?.close?.(),()=>{});throw Error(down);}
   try{
     let s;
     try{s=(await within(candidate.predict('/status',[]),limit)).data?.[0];}catch{throw Error(down);}
     if(s?.protocol!=='printform-photo-v1') throw Error('protocol');
     if(!s.ready) throw Error(mode==='local'?(s.reason==='gpu'?'noGpu':'weights'):'cloudNotReady');
     return {candidate,url:endpoint,device:mode==='local'?s.device:'',gpu:mode==='local'?String(s.gpu||''):'',canStop:mode==='local'&&s.stop===true};
   }catch(e){candidate.close?.();throw e;}
 }
 $('check').onclick=async()=>{
   busy=true;error='';status='busy';nvidia='';refresh();
   const choice=$('mode').value;
   try{
     client?.close();client=null;connected='';
     let found=null,engine=choice,localProblem='';
     if(choice==='auto'||choice==='local'){
       if(choice==='local'||mayProbeLocal()){
         try{found=await reach(LOCAL_URL,'local');engine='local';rememberLocal();}
         catch(e){if(choice==='local')throw e;localProblem=e.message;}
       }
     }
     if(!found){engine='cloud';found=await reach($('endpoint').value.trim() || PUBLIC_CLOUD_URL,'cloud');}
     client=found.candidate;connected=found.url;canStop=!!found.canStop;
     nvidia=engine==='local'&&(found.device==='cuda'||found.device==='mps')?{kind:found.device,name:found.gpu||''}:'';
     status=choice==='auto'?(engine==='local'?'readyLocal':localProblem==='noGpu'?'readyCloudNoGpu':localProblem==='noHelper'?'readyCloudNoHelper':'readyCloud'):engine==='cloud'?'readyCloudChosen':'ready';
   }catch(e){client=null;error=e.message==='endpoint'?'endpointError':ui.en[e.message]?e.message:choice==='local'?'noHelper':'cloudDown';}
   finally{busy=false;refresh();}
 };
 $('start').onclick=async()=>{
   busy=true;error='';status='starting';nvidia='';refresh();
   try{
     client?.close();client=null;connected='';
     const opener=document.createElement('a');opener.href='printform-photo://start';opener.hidden=true;document.body.append(opener);opener.click();opener.remove();
     let found=null;
     for(let attempt=0;attempt<START_ATTEMPTS&&!found;attempt++){
       await new Promise(resolve=>setTimeout(resolve,START_POLL_MS));
       try{found=await reach(LOCAL_URL,'local');}catch{}
     }
     if(!found)throw Error('startFailed');
     client=found.candidate;connected=found.url;canStop=!!found.canStop;rememberLocal();
     nvidia=found.device==='cuda'||found.device==='mps'?{kind:found.device,name:found.gpu||''}:'';
     status=$('mode').value==='auto'?'readyLocal':'ready';
   }catch{client=null;error='startFailed';}
   finally{busy=false;refresh();}
 };
 // Is a Printform worker still answering on the local port? Any status answer counts (even ready:false: the process is alive); each try is cut off after 3 s.
 async function workerAnswers(){
   let candidate,late=false,clock;
   try{
     const check=(async()=>{
       const opened=await connect(serviceEndpoint(LOCAL_URL,'local'),{events:['status','data'],record_history:false});
       candidate=opened;
       if(late){opened?.close?.();return false;}  // it arrived after the 3 s limit: close it, send nothing
       const s=(await opened.predict('/status',[])).data?.[0];return s?.protocol==='printform-photo-v1';
     })();
     check.catch(()=>{});
     return await Promise.race([check,new Promise(resolve=>{clock=setTimeout(()=>resolve(false),3000);})]);
   }catch{return false;}
   finally{late=true;clearTimeout(clock);candidate?.close?.();}
 }
 $('stop').onclick=async()=>{
   if(!client||connected!==LOCAL_URL)return;
   if(!canStop){error='stopOld';status='waiting';refresh();return;}  // a worker installed before the Stop button existed has no /stop: say so, do not pretend
   busy=true;error='';status='busy';refresh();
   try{await within(client.predict('/stop',[]),5000);}catch{}  // the worker exits while answering; an error here is normal
   client?.close();client=null;connected='';nvidia='';$('consent').checked=false;
   let alive=false,misses=0;  // two quiet checks in a row are needed, one dropped answer is not proof
   for(let attempt=0;attempt<STOP_ATTEMPTS;attempt++){
     await new Promise(resolve=>setTimeout(resolve,STOP_POLL_MS));
     if(await workerAnswers()){alive=true;misses=0;}else{alive=false;misses++;if(misses>=2)break;}
   }
   if(misses<2)alive=true;
   busy=false;
   if(alive){error='stopFailed';status='waiting';}else{status='stopped';}
   refresh();
 };
 // While the page is connected to the local worker, notice if it was stopped or closed from outside.
 let watching=false;  // one status check at a time
 setInterval(async()=>{
   if(watching||busy||printBusy||!client||connected!==LOCAL_URL||(typeof document!=='undefined'&&document.hidden))return;
   const watched=client;watching=true;
   try{const s=(await within(watched.predict('/status',[]),10000)).data?.[0];if(s?.protocol==='printform-photo-v1')return;}catch{}finally{watching=false;}
   if(busy||client!==watched||connected!==LOCAL_URL)return;  // a newer connection is not judged by an old answer
   client?.close();client=null;connected='';nvidia='';$('consent').checked=false;error='';status='workerGone';refresh();
 },WATCH_MS);
 const sizeAxis=()=>$('size-axis').value==='longest'?'longest':Number($('size-axis').value);
 function display(faces){
   // Thin parts are measured once per model; a new size only rescales the measurement.
   if(faces!==raw){raw=faces;thickness=null;measured=null;}
   accepted=false; scaled=scaleMesh(raw,Number($('size').value),sizeAxis());info=inspectMesh(scaled);$('result').hidden=false;
   if(!thickness&&info.closed){try{thickness=thicknessProfile(scaled);}catch{thickness=null;}}
   if(!measured&&info.closed){measured={...measure(scaled),longest:Math.max(...info.size)};}
   if(!renderer){
     renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('canvas').append(renderer.domElement);
     scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,0.1,2000);camera.up.set(0,0,1);
     scene.add(new THREE.HemisphereLight(0xffffff,0x26334f,3)); const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(100,-100,200);scene.add(light);
     controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;
     const draw=()=>{if(!root.open||root.closest('[hidden]'))return;const w=$('canvas').clientWidth,h=320;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);};
     controls.addEventListener('change',draw);new ResizeObserver(draw).observe($('canvas'));root.addEventListener('toggle',draw);
     renderer.userData={draw};
   }
   if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(scaled.flat(2),3));geometry.computeVertexNormals();
   mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:$('color').value,metalness:.1,roughness:.55,side:THREE.DoubleSide}));scene.add(mesh);
   const n=Math.max(...info.size);camera.position.set(n*1.5,-n*2,n*1.6); controls.target.set(0,0,info.size[2]/2); controls.update();renderer.userData.draw();refresh();
 }
 $('import').onchange=async()=>{
   const file=$('import').files[0];if(!file)return;
   invalidateApproval();busy=true;raw=null;info=null;$('result').hidden=true;error='';refresh();
   try{if(file.size>10*1024*1024)throw Error('mesh');display(parseBinarySTL(await file.arrayBuffer()));status='review';}
   catch{error='meshError';raw=null;info=null;$('result').hidden=true;}
   finally{busy=false;refresh();}
 };
 $('size').oninput=()=>{invalidateApproval();error='';try{if(raw)display(raw);}catch{error='sizeError';info=null;}refresh();};
 $('size-axis').onchange=()=>$('size').oninput();
 $('color').oninput=()=>{if(mesh){mesh.material.color.set($('color').value);renderer.userData.draw();}};
 $('approve').onclick=()=>{if(info?.closed){accepted=true;status='approved';error='';refresh();}};
 $('download').onclick=()=>{if(!accepted||!info?.closed)return;const url=URL.createObjectURL(new Blob([toSTL(scaled)],{type:'model/stl'})),a=document.createElement('a');a.href=url;a.download='printform-photo-m5.stl';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status='saved';refresh();};
 $('print').onclick=()=>{if(!printBusy&&getModel('body'))onPrint('body');};
 $('generate').onclick=async()=>{
   const file=$('image').files[0];
   if(!client||!$('consent').checked||!file||file.size>10*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){error='inputError';refresh();return;}
   invalidateApproval();busy=true;info=null;raw=null;$('result').hidden=true;status='busy';error='';refresh();
   try{
     const upload=await crop.file(file);   // only the cropped part, when a box was drawn
     const result=await within(client.predict('/generate',[handle_file(upload)]),900000),output=result.data?.[0];  // 15 minutes covers the Cloud queue and a slow computer
     const url=new URL(output?.url);
     if(url.origin!==connected) throw Error('mesh');
     const response=await fetch(url,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(120000)});
     if(!response.ok||Number(response.headers.get('content-length'))>10*1024*1024)throw Error('mesh');
     const reader=response.body.getReader(), chunks=[];let total=0;
     while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>10*1024*1024){await reader.cancel();throw Error('mesh');}chunks.push(value);}
     display(parseBinarySTL(await new Blob(chunks).arrayBuffer()));status='review';
   }catch(e){const quota=connected.includes('127.0.0.1')?null:quotaInfo(e);quotaWait=quota?.wait||'';error=typeof navigator!=='undefined'&&navigator.onLine===false?'noInternet':quota?'cloudQuota':connected.includes('127.0.0.1')?'failedLocal':'failedCloud';}finally{busy=false;refresh();}
 };
 refresh();
 return {refresh,getModel,setPrintStatus:({busy,text})=>{printBusy=busy;printText=text;refresh();}};
}
