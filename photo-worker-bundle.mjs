// Builds dist/printform-photo-worker.zip: one-click Windows installer + launcher for the local NVIDIA Photo to 3D worker.
// Everything the worker needs is installed by the script (Python 3.12, an isolated venv, CUDA PyTorch, packages, official model weights).
import { readFile } from 'node:fs/promises';
import { writeZip } from './helper-bundle.mjs';

const crlf = text => text.replace(/\r?\n/g, '\r\n');

const installBat = crlf(`@echo off
rem Printform Photo to 3D - automatic installer (Windows + NVIDIA GPU).
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install-Photo-3D-Windows.ps1"
echo.
pause
`);

const startBat = crlf(`@echo off
rem Printform Photo to 3D - start the local worker. Keep this window open while you convert photos.
cd /d "%~dp0"
if not exist ".venv\\Scripts\\python.exe" (
  echo Not installed yet. Double-click Install-Photo-3D-Windows.bat first.
  pause
  exit /b 1
)
echo Photo to 3D worker starting on http://127.0.0.1:7861 - leave this window open.
if exist "cpu-test.flag" set "PRINTFORM_ALLOW_CPU=1"
".venv\\Scripts\\python.exe" photo3d\\service.py
pause
`);


const backgroundPs1 = crlf(`# Starts the Photo to 3D worker hidden (used by Printform's Start the worker button and by automatic start).
$ErrorActionPreference = 'SilentlyContinue'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.photo3d-ready'))) { exit 1 }
$listener = Get-NetTCPConnection -LocalPort 7861 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
  # Success only if the listener is THIS folder's worker; any other program on the port is reported, not trusted.
  $process = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $listener.OwningProcess)
  $parent = if ($process) { Get-CimInstance Win32_Process -Filter ('ProcessId=' + $process.ParentProcessId) } else { $null }
  $mine = (Join-Path $PSScriptRoot '.venv') + '\\'
  $isMine = ($process -and $process.ExecutablePath -and $process.ExecutablePath.StartsWith($mine, [StringComparison]::OrdinalIgnoreCase)) -or ($parent -and $parent.ExecutablePath -and $parent.ExecutablePath.StartsWith($mine, [StringComparison]::OrdinalIgnoreCase))
  if ($isMine) { exit 0 }
  'Port 7861 is used by another program, so the worker was not started.' | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'worker-error.log')
  exit 2
}
if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'cpu-test.flag')) { $env:PRINTFORM_ALLOW_CPU = '1' }
$python = Join-Path $PSScriptRoot '.venv\\Scripts\\python.exe'
Start-Process -FilePath $python -ArgumentList 'photo3d\\service.py' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'worker.log') -RedirectStandardError (Join-Path $PSScriptRoot 'worker-error.log')
`);

const backgroundVbs = crlf(`' Runs Start-Photo-3D-Background.ps1 without any window. Ignores every argument it is given.
Set shell = CreateObject("WScript.Shell")
folder = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\\") - 1)
shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -File """ & folder & "\\Start-Photo-3D-Background.ps1""", 0, False
`);

const stopPs1 = crlf(`# Stops the Photo to 3D worker of THIS folder (only a process from this folder's .venv listening on port 7861).
$listener = Get-NetTCPConnection -LocalPort 7861 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $listener) { Write-Host 'The worker is not running.'; exit 0 }
$process = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $listener.OwningProcess)
# The venv python.exe is only a launcher: the listening process is its child, so also accept a parent that runs from THIS folder's .venv.
$parent = if ($process) { Get-CimInstance Win32_Process -Filter ('ProcessId=' + $process.ParentProcessId) } else { $null }
$mine = (Join-Path $PSScriptRoot '.venv') + '\\'
$parentMine = $parent -and $parent.ExecutablePath -and $parent.ExecutablePath.StartsWith($mine, [StringComparison]::OrdinalIgnoreCase)
$selfMine = $process -and $process.ExecutablePath -and $process.ExecutablePath.StartsWith($mine, [StringComparison]::OrdinalIgnoreCase)
if ($parentMine -or $selfMine) {
  if ($parentMine) { Stop-Process -Id $parent.ProcessId -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
  Write-Host 'The worker was stopped.'
} else { Write-Host 'Port 7861 is used by another program, so nothing was stopped.' }
`);

const stopBat = crlf(`@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Stop-Photo-3D-Windows.ps1"
pause
`);

const uninstallPs1 = crlf(`# Removes everything Install-Photo-3D-Windows set up outside this folder. Then you can delete the folder itself.
& (Join-Path $PSScriptRoot 'Stop-Photo-3D-Windows.ps1')
Remove-Item -Path 'HKCU:\\Software\\Classes\\printform-photo' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath (Join-Path ([Environment]::GetFolderPath('Startup')) 'Printform Photo to 3D.lnk') -Force -ErrorAction SilentlyContinue
Write-Host 'Removed: the Start the worker link and the automatic start. Python 3.12 (if it was installed for this) stays; remove it in Windows Settings > Apps if you want. You can now delete this folder.'
`);

const uninstallBat = crlf(`@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Uninstall-Photo-3D-Windows.ps1"
pause
`);


const installPs1 = crlf(`# Printform Photo to 3D - automatic installer. Plain text: open it in Notepad to read every step.
# It installs only inside this folder (a private .venv) plus Python 3.12 if missing. It never uploads anything.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
function Step($n, $text) { Write-Host ''; Write-Host ('[' + $n + '/7] ' + $text) -ForegroundColor Cyan }
function Run($exe, $arguments) {
  # A dropped internet connection is the usual reason a download fails: try up to 3 times, waiting a little longer each time.
  for ($try = 1; $try -le 3; $try++) {
    & $exe @arguments
    if ($LASTEXITCODE -eq 0) { return }
    if ($LASTEXITCODE -eq 3 -and $arguments -contains '--prepare') { throw ('Command failed (exit 3, no compatible graphics card): ' + $exe + ' ' + ($arguments -join ' ')) }  # a missing card does not get better by waiting
    if ($try -lt 3) {
      $wait = 15 * $try
      Write-Host ('This step failed (exit ' + $LASTEXITCODE + '). If the internet dropped, it will try again in ' + $wait + ' seconds (try ' + ($try + 1) + ' of 3). Keep the window open.') -ForegroundColor Yellow
      Start-Sleep -Seconds $wait
    }
  }
  throw ('Command failed (exit ' + $LASTEXITCODE + ') after 3 tries: ' + $exe + ' ' + ($arguments -join ' '))
}
function Find-Python312 {
  $ErrorActionPreference = 'Continue'  # py.exe prints to stderr when 3.12 is absent; that must not abort Windows PowerShell 5.1
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\\Python\\Python312\\python.exe'),
    (Join-Path $env:ProgramFiles 'Python312\\python.exe')
  )
  foreach ($path in $candidates) { if (Test-Path -LiteralPath $path) { return $path } }
  $launcher = Get-Command py -ErrorAction SilentlyContinue
  if ($launcher) {
    $found = & py -3.12 -c "import sys;print(sys.executable)" 2>$null
    if ($LASTEXITCODE -eq 0 -and $found) { return ($found | Select-Object -First 1) }
  }
  return $null
}
try {
  # Developer test only (no NVIDIA card): set PRINTFORM_ALLOW_CPU_TEST=1 to run every step with CPU PyTorch. Very slow, never for normal use.
  $cpuTest = ($env:PRINTFORM_ALLOW_CPU_TEST -eq '1')
  Step 1 'Checking the NVIDIA graphics card (needs 6 GB or more)'
  $smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
  if ($cpuTest) { Write-Host 'CPU TEST MODE: skipping the NVIDIA check.' -ForegroundColor Yellow }
  elseif (-not $smi) { throw 'No NVIDIA graphics card/driver found. This computer cannot run the local worker. Use the Cloud method in Printform instead (it needs no installation).' }
  $cuda = 'cu126'
  if (-not $cpuTest) {
  $line = (& nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits | Select-Object -First 1)
  $parts = $line -split ','
  $memory = [int]($parts[1].Trim())
  Write-Host ('Found: ' + $parts[0].Trim() + ' - ' + $memory + ' MiB')
  if ($memory -lt 6000) { throw 'The graphics card has less than 6 GB memory. Use the Cloud method in Printform instead.' }
  # RTX 50 (Blackwell, compute capability 12.x) needs the CUDA 12.8 build of PyTorch; the 12.6 build has no kernels for it.
  $cap = ''
  try { $cap = ((& nvidia-smi --query-gpu=compute_cap --format=csv,noheader | Select-Object -First 1) | Out-String).Trim() } catch { $cap = '' }
  if (($cap -match '^(\\d+)\\.') -and ([int]$Matches[1] -ge 12)) { $cuda = 'cu128' }
  elseif ($parts[0] -match 'RTX\\s*50|Blackwell') { $cuda = 'cu128' }
  Write-Host ('PyTorch build for this card: ' + $cuda + ' (compute capability ' + $cap + ')')
  }

  Step 2 'Python 3.12 (installed only if missing)'
  $python = Find-Python312
  if (-not $python) {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Windows Package Manager (winget) is missing. Install Python 3.12 from https://www.python.org/downloads/windows/ then run this installer again.' }
    Run 'winget' @('install', '--id', 'Python.Python.3.12', '-e', '--silent', '--accept-package-agreements', '--accept-source-agreements')
    $python = Find-Python312
    if (-not $python) { throw 'Python 3.12 was installed but could not be located. Close this window and run the installer again.' }
  }
  Write-Host ('Using ' + $python)

  Step 3 'Creating the private environment (.venv in this folder)'
  $venvPython = Join-Path $PSScriptRoot '.venv\\Scripts\\python.exe'
  if (-not (Test-Path -LiteralPath $venvPython)) { Run $python @('-m', 'venv', (Join-Path $PSScriptRoot '.venv')) }
  Run $venvPython @('-m', 'pip', 'install', '--upgrade', 'pip')

  Step 4 'Installing PyTorch for NVIDIA (large download, several GB - keep the window open)'
  if ($cpuTest) { Run $venvPython @('-m', 'pip', 'install', 'torch==2.8.0') }
  else {
    # An older environment may hold PyTorch built for another CUDA version (for example after a new graphics card). pip treats torch==2.8.0 as already installed
    # whatever its CUDA build, so ask for a reinstall only when the build differs from the one this card needs.
    $forceTorch = @()
    $haveCuda = ''
    # 'none' = PyTorch is not installed, 'cpu' = a CPU-only build, otherwise the CUDA version it was built for.
    try { $haveCuda = ((& $venvPython -c "import torch;print(torch.version.cuda or 'cpu')" 2>$null) | Out-String).Trim() } catch { $haveCuda = '' }
    if (-not $haveCuda) { $haveCuda = 'none' }
    $wantCuda = if ($cuda -eq 'cu128') { '12.8' } else { '12.6' }
    if (($haveCuda -ne 'none') -and ($haveCuda -ne $wantCuda)) {
      Write-Host ('The installed PyTorch is built for ' + $haveCuda + ' but this card needs CUDA ' + $wantCuda + ': installing the right build (large download).') -ForegroundColor Yellow
      $forceTorch = @('--force-reinstall')
    }
    Run $venvPython (@('-m', 'pip', 'install') + $forceTorch + @('torch==2.8.0', '--index-url', ('https://download.pytorch.org/whl/' + $cuda)))
  }

  Step 5 'Installing the other packages'
  Run $venvPython @('-m', 'pip', 'install', '-r', (Join-Path $PSScriptRoot 'photo3d\\requirements-local.txt'))

  if ($cpuTest) { $env:PRINTFORM_ALLOW_CPU = '1' }
  Step 6 'Downloading the official model files and testing the graphics card (one time)'
  Run $venvPython @((Join-Path $PSScriptRoot 'photo3d\\service.py'), '--prepare')

  Set-Content -LiteralPath (Join-Path $PSScriptRoot '.photo3d-ready') -Value 'ready' -Encoding ASCII
  if ($cpuTest) { Set-Content -LiteralPath (Join-Path $PSScriptRoot 'cpu-test.flag') -Value '1' -Encoding ASCII }

  Step 7 'Letting Printform start the worker for you (this user only, no administrator rights)'
  $vbs = Join-Path $PSScriptRoot 'Start-Photo-3D-Background.vbs'
  $protocol = 'HKCU:\\Software\\Classes\\printform-photo'
  New-Item -Path $protocol -Force | Out-Null
  Set-ItemProperty -Path $protocol -Name '(default)' -Value 'URL:Printform Photo to 3D'
  New-ItemProperty -Path $protocol -Name 'URL Protocol' -Value '' -Force | Out-Null
  New-Item -Path ($protocol + '\\shell\\open\\command') -Value ('wscript.exe //B "' + $vbs + '"') -Force | Out-Null
  Write-Host 'Done: the Start the worker button in Printform can now start it (your browser asks for permission once).'
  $answer = 'N'
  if ($env:PRINTFORM_AUTOSTART) { $answer = $env:PRINTFORM_AUTOSTART }
  else { try { $answer = Read-Host 'Also start it automatically when you sign in to Windows? It then keeps part of the graphics card memory busy all day. (y/N)' } catch { $answer = 'N' } }
  $startupLink = Join-Path ([Environment]::GetFolderPath('Startup')) 'Printform Photo to 3D.lnk'
  if ($answer -match '^(y|yes)$') {
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut($startupLink)
    $link.TargetPath = 'wscript.exe'
    $link.Arguments = '//B "' + $vbs + '"'
    $link.WorkingDirectory = $PSScriptRoot
    $link.Save()
    Write-Host 'Automatic start at sign-in: ON. Undo it with Uninstall-Photo-3D-Windows.bat.'
  } else {
    # Answering No must really switch it off, also when an earlier install had created the start-at-sign-in shortcut.
    if (Test-Path -LiteralPath $startupLink) { Remove-Item -LiteralPath $startupLink -Force -ErrorAction SilentlyContinue }
    Write-Host 'Automatic start at sign-in: OFF.'
  }

  Write-Host ''
  Write-Host 'DONE. Open Printform on THIS computer > Photo to 3D > press Start the worker (or double-click Start-Photo-3D-Windows.bat).' -ForegroundColor Green
  Write-Host 'Then Local GPU > Check connection.' -ForegroundColor Green
  exit 0
}
catch {
  Write-Host ''
  Write-Host ('STOPPED: ' + $_.Exception.Message) -ForegroundColor Red
  exit 1
}
`);

const macInstall = `#!/bin/bash
# Printform Photo to 3D - automatic installer (macOS, Apple Silicon). Plain text: open it in TextEdit to read every step.
# Installs only inside this folder (a private .venv) plus Python 3.12 through Homebrew if no suitable Python exists. Uploads nothing.
cd "$(dirname "$0")"
fail() { echo; echo "STOPPED: $1"; read -n 1 -s -r -p "Press any key to close."; exit 1; }
step() { echo; echo "[$1/6] $2"; }
step 1 "Checking this Mac (Apple Silicon needed)"
[ "$(uname -s)" = "Darwin" ] || fail "This installer is for macOS."
[ "$(uname -m)" = "arm64" ] || fail "Intel Macs have no usable graphics acceleration for this model. Use the Cloud method in Printform instead (no installation)."
step 2 "Python 3.11 or 3.12 (installed only if missing)"
PY=""
for candidate in python3.12 python3.11; do
  if command -v "$candidate" >/dev/null 2>&1; then PY="$(command -v "$candidate")"; break; fi
done
if [ -z "$PY" ]; then
  command -v brew >/dev/null 2>&1 || { open "https://www.python.org/downloads/macos/"; fail "Install Python 3.12 from python.org (opened in your browser), then run this installer again."; }
  brew install python@3.12 || fail "Homebrew could not install Python 3.12."
  PY="$(brew --prefix python@3.12)/bin/python3.12"
fi
echo "Using $PY"
step 3 "Creating the private environment (.venv in this folder)"
[ -x ".venv/bin/python" ] || "$PY" -m venv .venv || fail "Could not create the environment."
retry() { for i in 1 2 3; do "$@" && return 0; rc=$?; case "$rc $*" in "3 "*--prepare*) return 3;; esac; [ "$i" -lt 3 ] && { echo "This step failed. If the internet dropped, trying again in $((15*i)) seconds (try $((i+1)) of 3). Keep the window open."; sleep $((15*i)); }; done; return 1; }
retry .venv/bin/python -m pip install --upgrade pip || fail "pip update failed."
step 4 "Installing PyTorch (large download - keep the window open)"
retry .venv/bin/python -m pip install torch==2.8.0 || fail "PyTorch install failed."
step 5 "Installing the other packages"
retry .venv/bin/python -m pip install -r photo3d/requirements-local.txt || fail "Package install failed."
step 6 "Downloading the official model files and testing (one time)"
PYTORCH_ENABLE_MPS_FALLBACK=1 retry .venv/bin/python photo3d/service.py --prepare || fail "Model setup or the graphics test failed."
echo ready > .photo3d-ready
echo
echo "DONE. Now right-click Start-Photo-3D-Mac.command > Open and keep that window open."
echo "Then open Printform on THIS Mac > Photo to 3D > Local GPU > Check connection."
read -n 1 -s -r -p "Press any key to close."
exit 0   # when Install everything starts this with no keyboard, read returns an error; the install itself succeeded
`;

const macStart = `#!/bin/bash
# Printform Photo to 3D - start the local worker. Keep this window open while you convert photos.
cd "$(dirname "$0")"
[ -x ".venv/bin/python" ] || { echo "Not installed yet. Run Install-Photo-3D-Mac.command first."; read -n 1 -s -r -p "Press any key to close."; exit 1; }
echo "Photo to 3D worker starting on http://127.0.0.1:7861 - leave this window open."
export PYTORCH_ENABLE_MPS_FALLBACK=1
.venv/bin/python photo3d/service.py
read -n 1 -s -r -p "Press any key to close."
`;

const macReadme = `Printform Photo to 3D - local worker for Apple Silicon Macs / تحويل الصورة لـ3D على ماك Apple Silicon

English
1. You need a Mac with an Apple Silicon chip (M1 or newer) and internet for the first install. Intel Macs are not supported: use the Cloud method in Printform.
2. Unzip this folder anywhere.
3. Right-click Install-Photo-3D-Mac.command > Open (first time only). It checks the Mac, finds or installs Python 3.12 (through Homebrew if it is available, otherwise it opens python.org for you), creates a private environment, installs PyTorch and the packages, downloads the official TripoSR model and tests it. About 6-8 GB, 10-30 minutes.
4. Right-click Start-Photo-3D-Mac.command > Open and keep the window open.
5. Open https://khaledshukri.github.io/Printform-for-AnkerMake-M5/ on THIS Mac > Photo to 3D > Local GPU > Check connection.
The worker listens only on 127.0.0.1 (port 7861). Photos never leave your Mac. NOT tested on a real Mac yet; Apple graphics may be slower than NVIDIA. If it fails, use the Cloud method.
Model: TripoSR (Stability AI + Tripo, MIT license; source and license bundled in photo3d/triposr_source.zip).

بالعربي
١. محتاج ماك بمعالج Apple Silicon (M1 أو أحدث) وإنترنت أول مرة. ماكات Intel مش مدعومة: استخدم Cloud في Printform.
٢. فك الضغط عن المجلد في أي مكان.
٣. كليك يمين على Install-Photo-3D-Mac.command ثم Open (أول مرة بس). بيفحص الماك، يلاقي أو يثبّت بايثون 3.12 (عن طريق Homebrew لو موجود، وإلا بيفتحلك python.org)، يعمل بيئة خاصة، يثبّت PyTorch والمكتبات، ينزّل موديل TripoSR الرسمي ويجرّبه. حوالي 6-8 جيجا و10-30 دقيقة.
٤. كليك يمين على Start-Photo-3D-Mac.command ثم Open وسيب النافذة مفتوحة.
٥. افتح Printform على نفس الماك > صورة إلى 3D > Local GPU > فحص الاتصال.
الخدمة بتسمع على 127.0.0.1 بس (بورت 7861). الصور مابتخرجش من الماك. لسه ماجرّبناهاش على ماك حقيقي؛ كارت آبل ممكن يبقى أبطأ من NVIDIA. لو فشل استخدم Cloud.
`;

const readme = `Printform Photo to 3D - local NVIDIA worker (Windows) / تحويل الصورة لـ3D على كارت NVIDIA

English
1. You need a Windows PC with an NVIDIA graphics card (6 GB or more) and internet for the first install.
2. Unzip this folder anywhere (a path without spaces is best, for example C:\\Printform-Photo3D).
3. Double-click Install-Photo-3D-Windows.bat. It does everything by itself: checks the card, installs Python 3.12 if missing, creates a private environment, installs PyTorch and the packages, downloads the official TripoSR model and tests it. About 6-8 GB, 10-30 minutes. Windows may ask permission once.
4. Start it: in Printform press Start the worker (your browser asks permission once), or double-click Start-Photo-3D-Windows.bat and keep that window open. When you run this installer by itself it asks whether the worker should also start when you sign in to Windows (Install everything answers yes for you; Uninstall-Photo-3D-Windows.bat turns it off).
5. Open https://khaledshukri.github.io/Printform-for-AnkerMake-M5/ on THIS computer > Photo to 3D > Local GPU > Check connection.
Stop it with Stop-Photo-3D-Windows.bat. Remove the Start button link and automatic start with Uninstall-Photo-3D-Windows.bat, then delete the folder.
The worker listens only on 127.0.0.1 (port 7861). Photos never leave your computer. Not tested on a real NVIDIA machine yet. No NVIDIA card? Use the Cloud method in Printform: it needs no installation. macOS and AMD/Intel cards are not supported for the local worker.
Model: TripoSR (Stability AI + Tripo, MIT license; its source and license are bundled in photo3d/triposr_source.zip).

بالعربي
١. محتاج كمبيوتر ويندوز فيه كارت شاشة NVIDIA (6 جيجا أو أكتر) وإنترنت وقت التثبيت أول مرة.
٢. فك الضغط عن المجلد في أي مكان (الأفضل مسار من غير مسافات، مثلًا C:\\Printform-Photo3D).
٣. دبل-كليك على Install-Photo-3D-Windows.bat. بيعمل كل حاجة لوحده: يفحص الكارت، يثبّت بايثون 3.12 لو ناقص، يعمل بيئة خاصة، يثبّت PyTorch والمكتبات، ينزّل موديل TripoSR الرسمي ويجرّبه. حوالي 6-8 جيجا و10-30 دقيقة. ويندوز ممكن يطلب إذن مرة.
٤. شغّلها: من Printform دوس «شغّل الخدمة» (المتصفح بيسأل مرة)، أو دبل-كليك على Start-Photo-3D-Windows.bat وسيب النافذة مفتوحة. لما بتشغّل المثبّت لوحده بيسألك لو عايزها تشتغل كمان مع تسجيل الدخول للويندوز (ولو شغّلته من Install everything بيجاوب «أيوه» عنك، وUninstall-Photo-3D-Windows.bat بيقفل ده).
٥. افتح Printform على نفس الكمبيوتر > صورة إلى 3D > Local GPU > فحص الاتصال.
لإيقافها: Stop-Photo-3D-Windows.bat. ولإزالة رابط الزرار والتشغيل التلقائي: Uninstall-Photo-3D-Windows.bat ثم امسح المجلد.
الخدمة بتسمع على 127.0.0.1 بس (بورت 7861). الصور مابتخرجش من جهازك. لسه ماجرّبناهاش على جهاز NVIDIA حقيقي. مفيش كارت NVIDIA؟ استخدم طريقة Cloud في Printform: مش محتاجة أي تثبيت. الماك وكروت AMD/Intel مش مدعومة للطريقة المحلية.
`;

async function sharedFiles() {
  const files = [];
  for (const name of ['service.py', 'requirements-local.txt', 'triposr_source.zip'])
    files.push([`photo3d/${name}`, await readFile(`photo3d/${name}`), 0o100644]);
  return files;
}

export async function buildPhotoWorkerMacZip(target = 'dist/printform-photo-worker-mac.zip') {
  const files = [
    ['Install-Photo-3D-Mac.command', Buffer.from(macInstall), 0o100755],
    ['Start-Photo-3D-Mac.command', Buffer.from(macStart), 0o100755],
    ['README.txt', Buffer.from(macReadme, 'utf8'), 0o100644],
    ...await sharedFiles(),
  ];
  await writeZip(target, files);
}

export async function buildPhotoWorkerZip(target = 'dist/printform-photo-worker-windows.zip') {
  const files = [
    ['Install-Photo-3D-Windows.bat', Buffer.from(installBat), 0o100644],
    ['Install-Photo-3D-Windows.ps1', Buffer.from('\ufeff' + installPs1, 'utf8'), 0o100644],
    ['Start-Photo-3D-Windows.bat', Buffer.from(startBat), 0o100644],
    ['Start-Photo-3D-Background.ps1', Buffer.from(backgroundPs1), 0o100644],
    ['Start-Photo-3D-Background.vbs', Buffer.from(backgroundVbs), 0o100644],
    ['Stop-Photo-3D-Windows.ps1', Buffer.from(stopPs1), 0o100644],
    ['Stop-Photo-3D-Windows.bat', Buffer.from(stopBat), 0o100644],
    ['Uninstall-Photo-3D-Windows.ps1', Buffer.from(uninstallPs1), 0o100644],
    ['Uninstall-Photo-3D-Windows.bat', Buffer.from(uninstallBat), 0o100644],
    ['README.txt', Buffer.from(readme, 'utf8'), 0o100644],
  ];
  files.push(...await sharedFiles());
  await writeZip(target, files);
}
