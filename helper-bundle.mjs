// Builds dist/printform-helper.zip: the local AI design helper plus start scripts, so another computer needs no project folder.
import { readFile, writeFile } from 'node:fs/promises';
import { crc32, deflateRawSync } from 'node:zlib';

const bat = `@echo off
rem Printform local AI design helper (Windows). Needs Python 3.11+, Ollama and Blender installed.
cd /d "%~dp0"
rem Folders sort by name, so the last match is the newest Blender 4.x that sorts highest.
for /d %%D in ("%ProgramFiles%\\Blender Foundation\\Blender *") do if exist "%%D\\blender.exe" set "PRINTFORM_BLENDER=%%D\\blender.exe"
set "PULL=--pull"
if exist .model-ready set "PULL="
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -m design_ai.launch --model qwen2.5:0.5b %PULL%
) else (
  python -m design_ai.launch --model qwen2.5:0.5b %PULL%
)
if not errorlevel 1 if not exist .model-ready echo ready> .model-ready
if not defined PRINTFORM_NO_PAUSE pause
`.replace(/\n/g, '\r\n');


// Hidden launcher + autostart registration (Windows). Runs the same start script with no window and no pause.
const vbs = `Set shell = CreateObject("WScript.Shell")
folder = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = folder
shell.Environment("Process")("PRINTFORM_NO_PAUSE") = "1"
shell.Run "cmd /c """ & folder & "\\Start-AI-Helper-Windows.bat""", 0, False
`.replace(/\n/g, '\r\n');

const autostart = `# Printform AI helper: start it now (hidden) and every time you sign in to Windows. Plain text, read it before running.
# Only creates one shortcut in YOUR Startup folder and starts the loopback helper (127.0.0.1:7862). Remove it with Remove-AI-Helper-Autostart-Windows.bat.
param([string]$Folder = $PSScriptRoot)
$startup = if ($env:PRINTFORM_STARTUP_DIR) { $env:PRINTFORM_STARTUP_DIR } else { [Environment]::GetFolderPath('Startup') }
$vbs = Join-Path $Folder 'Start-AI-Helper-Background.vbs'
$wscript = Join-Path $env:WINDIR 'System32\\wscript.exe'
New-Item -ItemType Directory -Force -Path $startup | Out-Null
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Printform AI Helper.lnk'))
$link.TargetPath = $wscript
$link.Arguments = '"' + $vbs + '"'
$link.WorkingDirectory = $Folder
$link.Save()
Write-Host ('Autostart shortcut created in ' + $startup)
if ($env:PRINTFORM_NO_START -eq '1') { Write-Host 'Not started (test mode).'; exit 0 }
$running = Get-NetTCPConnection -State Listen -LocalPort 7862 -ErrorAction SilentlyContinue
if ($running) { Write-Host 'The helper is already running.' }
else { Start-Process -FilePath $wscript -ArgumentList ('"' + $vbs + '"'); Write-Host 'The helper is starting in the background (the first start downloads a small model).' }
`.replace(/\n/g, '\r\n');

const removeAutostart = `@echo off
rem Printform AI helper: remove the sign-in autostart and stop the helper if it is running.
del "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\Printform AI Helper.lnk" 2>nul
powershell -NoProfile -Command "Get-NetTCPConnection -State Listen -LocalPort 7862 -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -match '^python|^py') { Stop-Process -Id $p.Id -Force } }"
echo Autostart removed and the helper stopped.
pause
`.replace(/\n/g, '\r\n');

const command = `#!/bin/bash
# Printform local AI design helper (macOS). Needs Python 3.11+, Ollama and Blender installed.
cd "$(dirname "$0")"
export PRINTFORM_BLENDER="\${PRINTFORM_BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
PULL="--pull"
[ -f .model-ready ] && PULL=""
PYBIN=""
for c in python3.13 python3.12 python3.11 python3; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)' 2>/dev/null; then PYBIN="$c"; break; fi
done
if [ -z "$PYBIN" ]; then echo "Python 3.11 or newer was not found. Install it from python.org or with Homebrew, then run this again."; read -n 1 -s -r -p "Press any key to close."; exit 1; fi
"$PYBIN" -m design_ai.launch --model qwen2.5:0.5b $PULL && touch .model-ready
read -n 1 -s -r -p "Press any key to close."
`;

const readme = `Printform local AI design helper / مساعد التصميم بالـAI

English
1. Install Python 3.11+, Ollama and Blender (links are in Printform, the "Install everything" card).
2. Unzip this folder anywhere.
3. Windows: double-click Start-AI-Helper-Windows.bat. macOS: right-click Start-AI-Helper-Mac.command > Open (first time).
   The first start downloads a small local model. Keep the window open while you use AI design.
4. Open https://khaledshukri.github.io/Printform-for-AnkerMake-M5/ on the SAME computer > AI design > Local computer > Check connection.
The helper listens only on 127.0.0.1 (port 7862). Windows: if you used Install everything, it already starts by itself at every sign-in (Remove-AI-Helper-Autostart-Windows.bat turns that off). On a manual setup run Install-AI-Helper-Autostart-Windows.ps1 once to get the same. Not tested on macOS yet.

بالعربي
١. نزّل بايثون 3.11 أو أحدث وOllama وBlender (الروابط في Printform، كارت «ثبّت كل حاجة»).
٢. فك الضغط عن المجلد في أي مكان.
٣. ويندوز: دبل-كليك على Start-AI-Helper-Windows.bat. ماك: كليك يمين على Start-AI-Helper-Mac.command ثم Open أول مرة.
   أول تشغيل بينزّل نموذج صغير. سيب النافذة مفتوحة وإنت بتستخدم التصميم بالـAI.
٤. افتح Printform على نفس الكمبيوتر > تصميم بالـAI > الكمبيوتر المحلي > افحص الاتصال.
المساعد بيسمع على 127.0.0.1 بس (بورت 7862). ويندوز: لو استخدمت «ثبّت كل حاجة» فهو بيشتغل لوحده مع كل تسجيل دخول (Remove-AI-Helper-Autostart-Windows.bat بيقفل ده). لو ثبّتّ بإيدك شغّل Install-AI-Helper-Autostart-Windows.ps1 مرة واحدة. لسه ماجرّبناهوش على الماك.
`;

export async function buildHelperZip(target = 'dist/printform-helper.zip') {
  const files = [];
  for (const name of ['blender_driver.py', 'core.py', 'launch.py', 'service.py'])
    files.push([`design_ai/${name}`, await readFile(`design_ai/${name}`), 0o100644]);
  files.push(['Start-AI-Helper-Windows.bat', Buffer.from(bat), 0o100644]);
  files.push(['Start-AI-Helper-Background.vbs', Buffer.from(vbs), 0o100644]);
  files.push(['Install-AI-Helper-Autostart-Windows.ps1', Buffer.from('﻿' + autostart, 'utf8'), 0o100644]);
  files.push(['Remove-AI-Helper-Autostart-Windows.bat', Buffer.from(removeAutostart), 0o100644]);
  files.push(['Start-AI-Helper-Mac.command', Buffer.from(command), 0o100755]);
  files.push(['README.txt', Buffer.from(readme, 'utf8'), 0o100644]);
  await writeZip(target, files);
}

// Reproducible zip writer shared by every downloadable bundle.
export async function writeZip(target, files) {
  const local = [], central = [];
  let offset = 0;
  const date = 0x5821, time = 0; // fixed 2024-01-01 so the zip is reproducible
  for (const [name, data, mode] of files) {
    const nameBytes = Buffer.from(name), packed = deflateRawSync(data), crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(8, 8);
    head.writeUInt16LE(time, 10); head.writeUInt16LE(date, 12); head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(nameBytes.length, 26);
    local.push(head, nameBytes, packed);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE((3 << 8) | 20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(8, 10); entry.writeUInt16LE(time, 12); entry.writeUInt16LE(date, 14); entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(packed.length, 20); entry.writeUInt32LE(data.length, 24); entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE((mode << 16) >>> 0, 38); entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBytes);
    offset += head.length + nameBytes.length + packed.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(offset, 16);
  await writeFile(target, Buffer.concat([...local, ...central, end]));
}
