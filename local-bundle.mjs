// Builds dist/printform-local.zip: the local Printform server (slicing with PrusaSlicer, printing on the M5 after a confirmation) plus the site files it serves.
import { readFile, readdir } from 'node:fs/promises';
import { writeZip } from './helper-bundle.mjs';

const crlf = text => text.replace(/\r?\n/g, '\r\n');

async function walk(folder, prefix, out) {
  for (const entry of (await readdir(folder, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isDirectory()) await walk(`${folder}/${entry.name}`, `${prefix}${entry.name}/`, out);
    else if (!entry.name.endsWith('.zip')) out.push([`${prefix}${entry.name}`, await readFile(`${folder}/${entry.name}`), 0o100644]);
  }
}

const readme = `Printform local (slice and print) / برينت فورم المحلي (تقطيع وطباعة)

English
Starts the Printform page on THIS computer at http://127.0.0.1:8765/ so it can slice with PrusaSlicer and print on the M5 without downloading a file.
A job is sent only after you press Print and then Confirm. Printing needs ankerctl in the folder next to this one (Install everything puts it there),
one Anker sign-in (press Sign in to Anker in the print window), and the M5 switched on and on the same Wi-Fi. Not yet tried on a real M5.
m5-profile.ini is built from PrusaSlicer's own AnkerMake M5 presets (0.4 mm nozzle, 0.20 mm NORMAL, Generic PLA). If you load another
filament or nozzle, export your own profile from PrusaSlicer and replace m5-profile.ini. Printform shows the material and nozzle: check them.
Windows: Install-Printform-Local-Windows.ps1 (done by Install everything) starts it hidden and at every sign-in; Remove-Printform-Local-Windows.bat undoes it.

بالعربي
بيشغّل صفحة Printform على الكمبيوتر ده على http://127.0.0.1:8765/ علشان يقطّع بـPrusaSlicer ويطبع على الـM5 من غير ما تنزّل ملف.
مفيش حاجة بتتبعت للطابعة غير لما تضغط «اطبع» وبعدها «أكد الطباعة». الطباعة محتاجة ankerctl في الفولدر اللي جنب ده («ثبّت كل حاجة» بيحطه)،
وتسجيل دخول Anker مرة واحدة (دوس «سجّل دخول Anker» في نافذة الطباعة)، والـM5 شغالة على نفس الواي فاي. لسه ما اتجرّبتش على M5 حقيقية.
m5-profile.ini متعمل من إعدادات PrusaSlicer الرسمية لطابعة AnkerMake M5 (فوهة 0.4 ملم، 0.20 NORMAL، PLA عادي). لو بتستخدم خامة أو فوهة تانية صدّر ملفك من PrusaSlicer وبدّل m5-profile.ini. Printform بيعرض الخامة والفوهة: راجعهم.
ويندوز: Install-Printform-Local-Windows.ps1 (بيتعمل من «ثبّت كل حاجة») بيشغّله مخفي ومع كل دخول؛ Remove-Printform-Local-Windows.bat بيلغي ده.
`;

export async function buildLocalZip(target = 'dist/printform-local.zip') {
  const files = [];
  for (const name of ['print-local.py', 'prepare_local.py', 'print_footprint.py', 'make_m5_profile.py'])
    files.push([name, await readFile(name), 0o100644]);
  for (const name of ['Start-Printform-Local-Windows.ps1', 'Install-Printform-Local-Windows.ps1'])
    files.push([name, Buffer.from(await readFile(`local-scripts/${name}`, 'utf8'), 'utf8'), 0o100644]);
  for (const name of ['Start-Printform-Local-Background.vbs', 'Remove-Printform-Local-Windows.bat'])
    files.push([name, Buffer.from(crlf(await readFile(`local-scripts/${name}`, 'utf8'))), 0o100644]);
  files.push(['README.txt', Buffer.from(readme, 'utf8'), 0o100644]);
  await walk('dist', 'dist/', files);
  await writeZip(target, files);
}
