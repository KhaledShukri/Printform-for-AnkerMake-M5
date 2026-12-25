// Builds dist/printform-install-everything-{windows,mac}.zip: one script per system that installs every program
// any Printform option can need, from the programs' official sources (winget / Homebrew / official installer links).
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { writeZip } from './helper-bundle.mjs';

// SHA-256 of the Printform ZIPs the installers download from the site. It is computed at build time, after those ZIPs are built, and written into the installer so
// a truncated or stale download is caught instead of being unpacked and run. Programs from other publishers (eufyMake Studio, ankerctl) cannot be listed here.
const HASHED_ZIPS = ['printform-helper.zip', 'printform-local.zip', 'printform-photo-worker-windows.zip', 'printform-photo-worker-mac.zip'];
async function zipHashes() {
  const hashes = {};
  for (const name of HASHED_ZIPS) {
    try { hashes[name] = createHash('sha256').update(await readFile(new URL('./dist/' + name, import.meta.url))).digest('hex'); } catch { if (process.env.PRINTFORM_ALLOW_UNHASHED !== '1') throw new Error('Cannot build the installer: dist/' + name + ' is missing, so its SHA-256 check cannot be embedded. Build the other ZIPs first (npm run build), or set PRINTFORM_ALLOW_UNHASHED=1 for a test build.'); }
  }
  return hashes;
}

const SITE = 'https://khaledshukri.github.io/Printform-for-AnkerMake-M5';
const ANKER_WINDOWS = 'https://public-make-moat-us.s3.us-east-2.amazonaws.com/eufymake/pc/installers/global/eufyMakeStudio_3d_Installer_Windows.exe';
const ANKER_MAC = 'https://public-make-moat-us.s3.us-east-2.amazonaws.com/eufymake/pc/installers/global/eufyMakeStudio_3d_Installer_Mac.dmg';
// ankerctl (GPL-3.0, github.com/anselor/ankermake-m5-protocol) is downloaded by the user's own computer at install time, pinned to one commit.
const ANKERCTL_SHA = '88131a559fdd43105f16fb7d464e662b678cda19';
const ANKERCTL_URL = 'https://github.com/anselor/ankermake-m5-protocol/archive/' + ANKERCTL_SHA + '.zip';
const crlf = text => text.replace(/\r?\n/g, '\r\n');

const bat = crlf(`@echo off
rem Printform - install everything (Windows). Reads nothing from you except permission prompts.
cd /d "%~dp0"
if not exist "%~dp0Install-Everything-Windows.ps1" (
  echo.
  echo The file Install-Everything-Windows.ps1 is not next to this file.
  echo You started this from inside the ZIP. Close this window, right-click the ZIP, choose Extract All, then run the .bat from the new folder.
  echo.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install-Everything-Windows.ps1"
echo.
pause
`);

const ps1 = crlf(`# Printform - install every program Printform can use, on Windows. Plain text: read it before running.
# Uses winget (official Microsoft package manager) for Python, Ollama, Blender and PrusaSlicer; downloads the official
# eufyMake Studio installer; downloads the Printform helper and (only with an NVIDIA card) the Photo to 3D worker from ${SITE}.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'   # the progress bar makes Invoke-WebRequest very slow in Windows PowerShell 5.1
$results = @()
@@PF_EXPECTED_HASHES@@
# Everything is written to a log file, and every problem gets its own line with the cause.
$logDir = 'C:\\Printform\\Logs'
try { New-Item -ItemType Directory -Force -Path $logDir | Out-Null } catch { $logDir = $env:TEMP }
$logFile = Join-Path $logDir ('install-everything-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
$problemFile = Join-Path $logDir 'install-problems.txt'
try { Start-Transcript -Path $logFile -Force | Out-Null } catch { }
function Log-Problem($what, $cause) { try { Add-Content -Path $problemFile -Value ('{0}  {1}  CAUSE: {2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $what, $cause) -Encoding UTF8 } catch { } }
function Report($name, $status) {
  $script:results += ('{0,-34} {1}' -f $name, $status); Write-Host ('  -> {0}: {1}' -f $name, $status)
  if ($status -match 'FAILED|missing|did not') { Log-Problem $name $status }
}
trap { Log-Problem 'Unexpected error' ($_.Exception.Message + ' | at line ' + $_.InvocationInfo.ScriptLineNumber + ': ' + $_.InvocationInfo.Line.Trim()); Write-Host ('Unexpected error: ' + $_.Exception.Message) -ForegroundColor Red; continue }

# A dropped internet connection is the usual reason a download fails: try up to 3 times, waiting 15 s then 30 s.
function Get-File($uri, $outFile) {
  for ($try = 1; $try -le 3; $try++) {
    try { Invoke-WebRequest -Uri $uri -OutFile $outFile -UseBasicParsing; return }
    catch {
      if ($try -eq 3) { throw }
      Write-Host ('Download failed (' + $_.Exception.Message + '). Waiting, then trying again (' + $try + ' of 3). Keep this window open.') -ForegroundColor Yellow
      Start-Sleep -Seconds (15 * $try)
    }
  }
}

Write-Host '=== Printform: install everything ===' -ForegroundColor Cyan
$winget = Get-Command winget -ErrorAction SilentlyContinue
if (-not $winget) {
  Write-Host 'winget is missing. Install "App Installer" from the Microsoft Store, then run this again.' -ForegroundColor Red
  Log-Problem 'winget' 'winget (App Installer) is not installed on this computer'
  Start-Process 'ms-windows-store://pdp/?productid=9NBLGGH4NNS1'
  exit 1
}

function Install-Program($label, $id, $extra) {
  Write-Host ('[{0}]' -f $label) -ForegroundColor Cyan
  $found = (& winget list --id $id --exact --source winget --accept-source-agreements 2>$null | Out-String) -match [regex]::Escape($id)
  if ($found) { Report $label 'already installed, left as it is'; return }
  $arguments = @('install', '--id', $id, '--exact', '--source', 'winget', '--silent', '--accept-package-agreements', '--accept-source-agreements') + $extra
  & winget @arguments
  if ($LASTEXITCODE -eq 0) { Report $label 'installed' } else { Report $label ('FAILED (winget code {0}; see the log for the reason); use the official link in the Printform page' -f $LASTEXITCODE) }
}

Install-Program 'Python 3.12' 'Python.Python.3.12' @()
Install-Program 'Ollama (AI design)' 'Ollama.Ollama' @()
Install-Program 'Blender 4.5 (AI design)' 'BlenderFoundation.Blender' @('--version', '4.5.5')
Install-Program 'PrusaSlicer (slicing)' 'Prusa3D.PrusaSlicer' @()

# eufyMake Studio is closed software with its own installer, so it is downloaded and opened for you to confirm.
Write-Host '[eufyMake Studio (printing)]' -ForegroundColor Cyan
$anker = Join-Path ([Environment]::GetFolderPath('UserProfile')) 'Downloads\\eufyMakeStudio_3d_Installer_Windows.exe'
try {
  Get-File '${ANKER_WINDOWS}' $anker
  # A real Windows program starts with the two letters MZ. If the address changed and a web page came back, say so instead of running it.
  $head = [System.IO.File]::ReadAllBytes($anker)[0..1]
  if (-not ($head[0] -eq 77 -and $head[1] -eq 90)) { Remove-Item -LiteralPath $anker -Force -ErrorAction SilentlyContinue; throw 'the downloaded file is not a Windows program (the AnkerMake address may have changed): download eufyMake Studio from the official page instead' }
  if ($env:PRINTFORM_NO_OPEN -eq '1') { Report 'eufyMake Studio' ('installer downloaded to ' + $anker + ' (not opened: test mode)') }
  else { Start-Process -FilePath $anker; Report 'eufyMake Studio' 'installer downloaded and opened: finish it in its own window' }
} catch { Report 'eufyMake Studio' ('FAILED to download: ' + $_.Exception.Message) }

# Printform helper (AI design) and optional Photo to 3D worker.
$root = 'C:\\Printform'
New-Item -ItemType Directory -Force -Path $root | Out-Null
function Get-Zip($name, $folder) {
  $zip = Join-Path $env:TEMP $name
  for ($attempt = 1; $attempt -le 2; $attempt++) {
    Get-File ('${SITE}/' + $name) $zip
    $want = $expectedHash[$name]
    if (-not $want -or ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -eq $want)) { break }
    if ($attempt -eq 2) { Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue; throw ('FAILED: the downloaded file ' + $name + ' is not the one this installer expects (its fingerprint differs). Run the installer again later, or download a fresh copy of Install everything from ${SITE}.') }
    Write-Host ('The file ' + $name + ' did not match its expected fingerprint: downloading it once more.') -ForegroundColor Yellow
  }
  # Unzip into a temporary folder first and stop on any error, so a locked file or a full disk never leaves a mix of old and new files.
  $stage = Join-Path $env:TEMP ('printform-stage-' + [guid]::NewGuid().ToString('N'))
  try {
    Expand-Archive -LiteralPath $zip -DestinationPath $stage -Force -ErrorAction Stop
    $target = Join-Path $root $folder
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    Copy-Item -Path (Join-Path $stage '*') -Destination $target -Recurse -Force -ErrorAction Stop
  }
  finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
  Remove-Item -LiteralPath $zip -Force
}
Write-Host '[Printform helper]' -ForegroundColor Cyan
try {
  Get-Zip 'printform-helper.zip' 'Helper'
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'Helper\\Install-AI-Helper-Autostart-Windows.ps1') -Folder (Join-Path $root 'Helper')
  if ($LASTEXITCODE -ne 0) { throw ('the helper installer stopped with code ' + $LASTEXITCODE + '; read the messages above') }
  # Starting the background process is not the same as the helper working: ask it for its status (JSON with "ready") for up to 2 minutes.
  $helperUp = $false
  for ($i = 0; $i -lt 24 -and -not $helperUp; $i++) {
    Start-Sleep -Seconds 5
    try { $st = (Invoke-WebRequest -Uri 'http://127.0.0.1:7862/status' -UseBasicParsing -TimeoutSec 5).Content | ConvertFrom-Json; $helperUp = ($st.protocol -eq 'printform-design-ai-v1' -and $st.ready -is [bool]) } catch { $helperUp = $false }
  }
  if ($helperUp) {
    if ($st.ready) { Report 'Printform helper' 'unzipped to C:\\Printform\\Helper, running and ready, set to start at every sign-in' }
    else { Report 'Printform helper' ('unzipped to C:\\Printform\\Helper and running, but not ready yet (' + $st.reason + '); the first start downloads a small model, wait a few minutes') }
  }
  else { Report 'Printform helper' 'unzipped to C:\\Printform\\Helper and set to start at every sign-in, but it did not answer within 2 minutes. If the internet dropped, run Start-AI-Helper-Windows.bat in that folder to see the error' }
}
catch { Report 'Printform helper' ('FAILED: ' + $_.Exception.Message) }

Write-Host '[Printform local (slicing with PrusaSlicer)]' -ForegroundColor Cyan
try {
  Get-Zip 'printform-local.zip' 'Local'
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'Local\\Install-Printform-Local-Windows.ps1') -Folder (Join-Path $root 'Local')
  if ($LASTEXITCODE -ne 0) { throw ('the local installer stopped with code ' + $LASTEXITCODE + '; read the messages above') }
  # The listener on port 8765 must really be the Printform local server (it answers /api/m5/prepare with its protocol name), not some other program.
  $up = $false
  for ($i = 0; $i -lt 30 -and -not $up; $i++) {
    Start-Sleep -Seconds 1
    if (Get-NetTCPConnection -State Listen -LocalPort 8765 -ErrorAction SilentlyContinue) {
      # Only Printform answers with protocol "printform-local-v1"; any other program on this port does not count.
      try { $probe = Invoke-WebRequest -Uri 'http://127.0.0.1:8765/api/m5/prepare' -UseBasicParsing -TimeoutSec 5; $json = $probe.Content | ConvertFrom-Json; $up = ($json.protocol -eq 'printform-local-v1') }
      catch { try { $json = $_.ErrorDetails.Message | ConvertFrom-Json; $up = ($json.protocol -eq 'printform-local-v1') } catch { $up = $false } }
    }
  }
  if ($up) { Report 'Printform local (slicing)' 'running at http://127.0.0.1:8765/ (open it from here to print on the M5), Desktop link created, starts at every sign-in' }
  else { Report 'Printform local (slicing)' 'unzipped to C:\\Printform\\Local but did not start: read C:\\Printform\\Local\\local-error.log' }
} catch { Report 'Printform local (slicing)' ('FAILED: ' + $_.Exception.Message) }

Write-Host '[ankerctl (Wi-Fi printing to the AnkerMake M5)]' -ForegroundColor Cyan
try {
  $ak = Join-Path $root 'ankerctl'
  $akPy = Join-Path $ak 'venv\\Scripts\\python.exe'
  $akScript = Join-Path $ak 'src\\ankerctl.py'
  # "Already installed" means the files exist AND ankerctl really starts. A half install (for example the internet dropped while its libraries were downloading) is repaired by running everything again.
  $akWorks = $false
  if ((Test-Path $akPy) -and (Test-Path $akScript)) { & $akPy $akScript --help *> $null; $akWorks = ($LASTEXITCODE -eq 0) }
  if ($akWorks) { Report 'ankerctl (Wi-Fi printing)' 'already installed, left as it is' }
  else {
    # A Python installed a moment ago is not in this window's PATH: look in its usual folders first, never the Store stub.
    $env:Path = ([Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User'))
    $pyExe = $null
    foreach ($c in @((Join-Path $env:LOCALAPPDATA 'Programs\\Python\\Python312\\python.exe'), (Join-Path $env:ProgramFiles 'Python312\\python.exe'))) { if (Test-Path -LiteralPath $c) { $pyExe = $c; break } }
    if (-not $pyExe) { $g = Get-Command python -ErrorAction SilentlyContinue; if ($g -and ($g.Source -notmatch 'WindowsApps')) { $pyExe = $g.Source } }
    if (-not $pyExe) { throw 'FAILED: Python 3.10 or newer was not found, so ankerctl cannot be installed. Install Python 3.12, then run this again.' }
    New-Item -ItemType Directory -Force -Path $ak | Out-Null
    $tmpZip = Join-Path $env:TEMP 'ankerctl-src.zip'
    $tmpDir = Join-Path $ak 'unzip'
    if (Test-Path $tmpDir) { Remove-Item -LiteralPath $tmpDir -Recurse -Force }
    Get-File '${ANKERCTL_URL}' $tmpZip
    Expand-Archive -LiteralPath $tmpZip -DestinationPath $tmpDir -Force
    Remove-Item -LiteralPath $tmpZip -Force
    if (Test-Path (Join-Path $ak 'src')) { Remove-Item -LiteralPath (Join-Path $ak 'src') -Recurse -Force }
    Move-Item -LiteralPath (Get-ChildItem -LiteralPath $tmpDir -Directory | Select-Object -First 1).FullName -Destination (Join-Path $ak 'src')
    Remove-Item -LiteralPath $tmpDir -Recurse -Force
    if (Test-Path (Join-Path $ak 'venv')) { Remove-Item -LiteralPath (Join-Path $ak 'venv') -Recurse -Force }   # a half-made environment from an earlier try
    & $pyExe -m venv (Join-Path $ak 'venv')
    if ($LASTEXITCODE -ne 0) { throw ('FAILED: could not create the ankerctl Python environment (python -m venv code ' + $LASTEXITCODE + ')') }
    for ($try = 1; $try -le 3; $try++) {
      & $akPy -m pip install --disable-pip-version-check -r (Join-Path $ak 'src\\requirements.txt')
      if ($LASTEXITCODE -eq 0) { break }
      if ($try -lt 3) { Write-Host ('pip failed (code ' + $LASTEXITCODE + '). Waiting, then trying again (' + $try + ' of 3). Keep this window open.') -ForegroundColor Yellow; Start-Sleep -Seconds (15 * $try) }
    }
    if ($LASTEXITCODE -ne 0) { throw ('FAILED: pip could not install the ankerctl libraries (code ' + $LASTEXITCODE + '); check the internet connection and the date/time') }
    & $akPy $akScript --help | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'FAILED: ankerctl was installed but does not start' }
    Report 'ankerctl (Wi-Fi printing)' 'installed in C:\\Printform\\ankerctl (own Python environment, pinned version)'
  }
  # A login.json saved by the old AnkerMake Studio is imported if present. Otherwise the user presses Sign in to Anker in Printform.
  Set-Content -LiteralPath (Join-Path $ak 'Import-Anker-Login.bat') -Encoding ASCII -Value @(
    '@echo off',
    'set PYTHONUTF8=1',
    'echo Importing a login saved by the old AnkerMake Studio. If this fails, press Sign in to Anker in the Printform print window.',
    ('"' + $akPy + '" "' + $akScript + '" config import'),
    ('"' + $akPy + '" "' + $akScript + '" config show'),
    'pause')
  $env:PYTHONUTF8 = '1'   # an Arabic printer name must not crash ankerctl
  $login = Get-ChildItem -Path $env:LOCALAPPDATA, $env:APPDATA -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'Anker|eufy' } | ForEach-Object { Get-ChildItem -LiteralPath $_.FullName -Filter 'login.json' -Recurse -Depth 3 -ErrorAction SilentlyContinue } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($login) {
    & $akPy $akScript config import $login.FullName
    if ($LASTEXITCODE -eq 0) { Report 'ankerctl login' 'imported from AnkerMake Studio: Wi-Fi printing can see your printer' }
    else { Report 'ankerctl login' ('FAILED to import ' + $login.FullName + ' (code ' + $LASTEXITCODE + '); press Sign in to Anker in the Printform print window') }
  } else { Report 'ankerctl login' 'not signed in yet: the first time you press Print, press Sign in to Anker in that window' }
} catch { Report 'ankerctl (Wi-Fi printing)' ($_.Exception.Message) }

Write-Host '[Photo to 3D on this computer]' -ForegroundColor Cyan
$nvidia = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($nvidia) {
  try {
    Get-Zip 'printform-photo-worker-windows.zip' 'Photo3D'
    Report 'Photo to 3D worker' 'NVIDIA found: starting its installer (10-30 minutes, 6-8 GB)'
    $env:PRINTFORM_AUTOSTART = 'y'   # no question asked: start at sign-in (it keeps part of the GPU memory busy; undo with Uninstall-Photo-3D-Windows.bat)
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'Photo3D\\Install-Photo-3D-Windows.ps1')
    $photoCode = $LASTEXITCODE
    # Success needs this run's own exit code to be 0: an old ready marker from an earlier install must not hide a failed update.
    if ($photoCode -eq 0 -and (Test-Path (Join-Path $root 'Photo3D\\.photo3d-ready'))) {
      & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'Photo3D\\Start-Photo-3D-Background.ps1')
      $startCode = $LASTEXITCODE
      if ($startCode -eq 0) { Report 'Photo to 3D worker' 'installed, started in the background and set to start at every sign-in' }
      else { Report 'Photo to 3D worker' ('installed, but it did not start (code ' + $startCode + '; port 7861 may be used by another program). Read worker-error.log in C:\\Printform\\Photo3D, then run Start-Photo-3D-Windows.bat') }
    } else { Report 'Photo to 3D worker' ('FAILED: its installer did not finish (code ' + $photoCode + '); read the messages above, then run Install-Photo-3D-Windows.bat in C:\\Printform\\Photo3D again') }
  } catch { Report 'Photo to 3D worker' ('FAILED: ' + $_.Exception.Message) }
} else { Report 'Photo to 3D worker' 'skipped: no NVIDIA card found (Printform uses the free Cloud instead)' }

Write-Host ''
Write-Host '=== Result ===' -ForegroundColor Cyan
$results | ForEach-Object { Write-Host $_ }
Write-Host ('Full log: ' + $logFile)
if (Test-Path $problemFile) { Write-Host ('Problems and their causes: ' + $problemFile) -ForegroundColor Yellow }
try { Stop-Transcript | Out-Null } catch { }
Write-Host ''
Write-Host 'Design from scratch, description, sketch and Import need nothing installed. Open ${SITE} to continue.'
`);

const readme = `Printform - install everything (Windows) / ثبّت كل حاجة (ويندوز)

English
0. First right-click the ZIP > Extract All. Do NOT run the .bat from inside the ZIP window (the .ps1 next to it would be missing).
1. Double-click Install-Everything-Windows.bat. Windows may ask permission several times.
2. It installs, only if missing: Python 3.12, Ollama, Blender 4.5, PrusaSlicer (through winget, Microsoft's package manager). It also installs ankerctl (Wi-Fi printing to the AnkerMake M5) into C:\\Printform\\ankerctl with its own Python environment, pinned to one version; the first time you print, press Sign in to Anker in the print window (a sign-in saved by the old AnkerMake Studio is taken by itself). It downloads and opens the official eufyMake Studio installer, unzips the Printform local server (slicing with PrusaSlicer and printing on the M5 after you press Print and Confirm; Desktop link Printform (local)) to C:\\Printform\\Local, unzips the Printform helper to C:\\Printform\\Helper and starts it in the background (it also starts at every sign-in; Remove-AI-Helper-Autostart-Windows.bat turns that off), and, only if an NVIDIA card is found, installs the Photo to 3D worker.
3. At the end it lists what worked and what failed. Anything that failed has an official link in the Printform page.
The script is plain text; read it before running. Nothing is uploaded. Needs internet. Tested only partly (no real NVIDIA or Mac).

بالعربي
٠. الأول كليك يمين على الـZIP واختار Extract All. ماتشغّلش الـbat من جوه نافذة الـZIP (الـps1 اللي جنبه هيبقى ناقص).
١. دبل-كليك على Install-Everything-Windows.bat. ويندوز ممكن يطلب إذن أكتر من مرة.
٢. بيثبّت اللي ناقص بس: بايثون 3.12 وOllama وBlender 4.5 وPrusaSlicer (عن طريق winget). وكمان بيثبّت ankerctl (الطباعة بالواي فاي على M5) في C:\\Printform\\ankerctl ببيئة بايثون خاصة بيه. أول مرة تطبع دوس «سجّل دخول Anker» في نافذة الطباعة (ولو فيه دخول محفوظ من eufyMake Studio القديم بياخده لوحده). وبينزّل ويفتح مثبّت eufyMake Studio الرسمي، وبيفك مساعد Printform في C:\\Printform\\Helper وبيشغّله في الخلفية ومع كل تسجيل دخول (Remove-AI-Helper-Autostart-Windows.bat بيقفل ده)، ولو لقى كارت NVIDIA بيثبّت خدمة صورة إلى 3D.
٣. في الآخر بيعرض إيه اللي نجح وإيه اللي فشل. أي حاجة فشلت ليها رابط رسمي في صفحة Printform.
السكربت ملف نصي اقراه قبل التشغيل. مفيش أي رفع. محتاج إنترنت. اتجرّب جزئيًا (من غير NVIDIA أو ماك حقيقي).
`;

const macCommand = `#!/bin/bash
# Printform - install every program Printform can use, on macOS. Plain text: read it before running.
# Uses Homebrew (https://brew.sh) for Python, Ollama, Blender and PrusaSlicer; downloads the official eufyMake Studio disk image;
# downloads the Printform helper (and, on Apple Silicon, the Photo to 3D worker) from ${SITE}.
cd "$(dirname "$0")"
RESULTS=""
note() { RESULTS="$RESULTS\\n  $1: $2"; echo "  -> $1: $2"; }
echo "=== Printform: install everything ==="
for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do [ -x "$b" ] && eval "$($b shellenv)"; done
if ! command -v brew >/dev/null 2>&1; then
  echo "Homebrew is missing: installing it with its official installer (it asks for your Mac password, then takes a few minutes)."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" || { echo "The Homebrew install failed. See https://brew.sh"; open "https://brew.sh"; exit 1; }
  for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do [ -x "$b" ] && eval "$($b shellenv)"; done
fi
if ! command -v brew >/dev/null 2>&1; then echo "Homebrew is still not available. See https://brew.sh"; open "https://brew.sh"; exit 1; fi
have_formula() { brew list --formula "$1" >/dev/null 2>&1; }
have_cask() { brew list --cask "$1" >/dev/null 2>&1; }
install_formula() { if have_formula "$2"; then note "$1" "already installed"; elif brew install "$2"; then note "$1" "installed"; else note "$1" "FAILED, use the official link in the Printform page"; fi; }
install_cask() { if have_cask "$2" || [ -d "/Applications/$3" ]; then note "$1" "already installed"; elif brew install --cask "$2"; then note "$1" "installed"; else note "$1" "FAILED, use the official link in the Printform page"; fi; }
install_formula "Python 3.12" python@3.12
install_cask "Ollama (AI design)" ollama "Ollama.app"
install_cask "Blender (AI design)" blender "Blender.app"
install_cask "PrusaSlicer (slicing)" prusaslicer "PrusaSlicer.app"
echo "[eufyMake Studio]"
if curl -fL --retry 3 --retry-delay 15 -o "$HOME/Downloads/eufyMakeStudio_3d_Installer_Mac.dmg" "${ANKER_MAC}"; then open "$HOME/Downloads/eufyMakeStudio_3d_Installer_Mac.dmg"; note "eufyMake Studio" "disk image downloaded and opened: drag it to Applications"; else note "eufyMake Studio" "FAILED to download"; fi
ROOT="$HOME/Printform"
mkdir -p "$ROOT"
# Runs a command up to 3 times when it fails (a dropped internet connection is the usual reason), waiting 15 s then 30 s.
retry() { for i in 1 2 3; do "$@" && return 0; [ "$i" -lt 3 ] && { echo "This step failed. If the internet dropped, trying again in $((15*i)) seconds (try $((i+1)) of 3). Keep this window open."; sleep $((15*i)); }; done; return 1; }
# The first Python that is version 3.11 or newer (the system python3 of an older Mac is 3.9, which the Printform programs cannot use).
pick_python() { for c in python3.12 python3.11 python3; do p="$(command -v $c 2>/dev/null)" || continue; "$p" -c 'import sys;sys.exit(0 if sys.version_info>=(3,11) else 1)' 2>/dev/null && { echo "$p"; return 0; }; done; return 1; }
expected_hash() { case "$1" in
@@PF_MAC_HASH_CASES@@
  *) echo "" ;;
esac; }
# Downloads one Printform ZIP, checks its fingerprint, and unpacks it over the folder. An earlier install in the same folder (its private Python environment, downloaded models) is kept, not deleted.
fetch_zip() {
  want="$(expected_hash "$1")"
  for attempt in 1 2 3; do
    if curl -fL -o "/tmp/$1" "${SITE}/$1"; then
      if [ -z "$want" ] || [ "$(shasum -a 256 "/tmp/$1" | cut -d' ' -f1)" = "$want" ]; then
        mkdir -p "$ROOT/$2" && unzip -q -o "/tmp/$1" -d "$ROOT/$2" && rm -f "/tmp/$1"; return $?
      fi
      echo "The file $1 is not the one this installer expects (its fingerprint differs)."
    fi
    [ "$attempt" -lt 3 ] && { echo "Download problem. Trying again in $((15*attempt)) seconds (try $((attempt+1)) of 3). Keep this window open."; sleep $((15*attempt)); }
  done
  rm -f "/tmp/$1"; return 1
}
AGENTS="$HOME/Library/LaunchAgents"
mkdir -p "$AGENTS" "$ROOT/logs"
# Starts a program at every login through launchd (this user only, no administrator rights) and right now.
add_agent() {
  LABEL="$1"; SCRIPT="$2"
  XML=$(printf '%s' "$SCRIPT" | sed -e 's/&/\\&amp;/g' -e 's/</\\&lt;/g')
  cat > "$AGENTS/$LABEL.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$LABEL</string>
<key>ProgramArguments</key><array><string>/bin/bash</string><string>-c</string><string>$XML</string></array>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
<key>RunAtLoad</key><true/>
<key>StandardOutPath</key><string>$ROOT/logs/$LABEL.log</string>
<key>StandardErrorPath</key><string>$ROOT/logs/$LABEL.log</string>
</dict></plist>
PLIST
  launchctl bootout "gui/$(id -u)/$LABEL" >/dev/null 2>&1
  if ! launchctl bootstrap "gui/$(id -u)" "$AGENTS/$LABEL.plist" >/dev/null 2>&1 && ! launchctl load "$AGENTS/$LABEL.plist" >/dev/null 2>&1; then
    echo "WARNING: macOS did not load the start-at-login entry $LABEL ($AGENTS/$LABEL.plist). The program may not start by itself."
    return 1
  fi
}
cat > "$ROOT/Remove-Autostart-Mac.command" <<REMOVE
#!/bin/bash
# Printform: stop the helper and the Photo to 3D worker and remove their start-at-login entries.
for L in com.printform.helper com.printform.photo3d com.printform.local; do
  launchctl bootout "gui/\\$(id -u)/\\$L" >/dev/null 2>&1
  rm -f "\\$HOME/Library/LaunchAgents/\\$L.plist"
done
echo "Autostart removed."
REMOVE
chmod +x "$ROOT/Remove-Autostart-Mac.command"
echo "[Printform helper]"
PYBIN="$(pick_python)"
if [ -z "$PYBIN" ]; then note "Printform helper" "FAILED: Python 3.11 or newer was not found (the Python 3.12 step above may have failed); install Python 3.12, then run this again"
elif fetch_zip printform-helper.zip Helper; then chmod +x "$ROOT/Helper/"*.command 2>/dev/null; add_agent com.printform.helper "cd '$ROOT/Helper' && export PRINTFORM_BLENDER=/Applications/Blender.app/Contents/MacOS/Blender && P=--pull; [ -f .model-ready ] && P=''; exec '$PYBIN' -m design_ai.launch --model qwen2.5:0.5b \\$P"; up=""; for i in $(seq 1 24); do sleep 5; ST=$(curl -fsS --max-time 5 http://127.0.0.1:7862/status 2>/dev/null); if echo "$ST" | grep -q '"protocol": *"printform-design-ai-v1"' && echo "$ST" | grep -Eq '"ready": *(true|false)'; then up=1; echo "$ST" | grep -Eq '"ready": *true' && touch "$ROOT/Helper/.model-ready"; break; fi; done
  if [ -n "$up" ]; then note "Printform helper" "unzipped to ~/Printform/Helper, answering on port 7862 and set to start at every login (the first start may still be downloading its model; untested on a real Mac)"
  else note "Printform helper" "unzipped to ~/Printform/Helper and set to start at every login, but it did not answer within 2 minutes; if the internet dropped, run Start-AI-Helper-Mac.command there to see the error"; fi
else note "Printform helper" "FAILED"; fi
echo "[Printform local (slicing with PrusaSlicer)]"
if fetch_zip printform-local.zip Local; then
  PYBIN="$(pick_python)"
  if [ -z "$PYBIN" ]; then note "Printform local (slicing)" "unzipped to ~/Printform/Local but Python 3.11 or newer was not found"
  elif [ -f "$ROOT/Local/m5-profile.ini" ] || "$PYBIN" "$ROOT/Local/make_m5_profile.py" --out "$ROOT/Local/m5-profile.ini"; then  # an existing (possibly edited) profile is kept
    add_agent com.printform.local "cd '$ROOT/Local' && exec '$PYBIN' print-local.py --ankerctl-home '$ROOT/ankerctl' --slicer /Applications/PrusaSlicer.app --profile '$ROOT/Local/m5-profile.ini'"
    up=""
    for i in $(seq 1 30); do sleep 1; if curl -s -m 5 http://127.0.0.1:8765/api/m5/prepare | grep -q 'printform-local-v1'; then up=1; break; fi; done
    if [ -n "$up" ]; then note "Printform local (slicing)" "running at http://127.0.0.1:8765/ (open it from here to print on the M5), starts at every login (untested on a real Mac)"
    else note "Printform local (slicing)" "FAILED: it did not answer on http://127.0.0.1:8765/ (another program may use the port); read ~/Printform/logs/com.printform.local.log"; fi
  else note "Printform local (slicing)" "unzipped to ~/Printform/Local but the M5 profile could not be made (is PrusaSlicer installed?)"; fi
else note "Printform local (slicing)" "FAILED"; fi
echo "[ankerctl (Wi-Fi printing to the AnkerMake M5)]"
AK="$ROOT/ankerctl"
# "Already installed" means the files exist AND ankerctl really starts. A half install (for example the internet dropped while its libraries were downloading) is repaired by running everything again.
if [ -x "$AK/venv/bin/python" ] && [ -f "$AK/src/ankerctl.py" ] && "$AK/venv/bin/python" "$AK/src/ankerctl.py" --help >/dev/null 2>&1; then
  note "ankerctl (Wi-Fi printing)" "already installed, left as it is"
else
  PYBIN="$(pick_python)"
  if [ -z "$PYBIN" ]; then note "ankerctl (Wi-Fi printing)" "FAILED: Python 3.11 or newer was not found"
  elif rm -rf "$AK/tmp" && mkdir -p "$AK/tmp" && curl -fL --retry 3 --retry-delay 15 -o "$AK/tmp/src.zip" "${ANKERCTL_URL}" && unzip -q -o "$AK/tmp/src.zip" -d "$AK/tmp" && rm -rf "$AK/src" && mv "$AK/tmp/ankermake-m5-protocol-${ANKERCTL_SHA}" "$AK/src" && rm -rf "$AK/tmp" \
       && rm -rf "$AK/venv" && "$PYBIN" -m venv "$AK/venv" && retry "$AK/venv/bin/python" -m pip install --disable-pip-version-check -q -r "$AK/src/requirements.txt" && "$AK/venv/bin/python" "$AK/src/ankerctl.py" --help >/dev/null 2>&1; then
    note "ankerctl (Wi-Fi printing)" "installed in ~/Printform/ankerctl (own Python environment, pinned version, untested on a real Mac)"
  else note "ankerctl (Wi-Fi printing)" "FAILED: download, Python environment or libraries (see the messages above)"; fi
fi
if [ -f "$AK/src/ankerctl.py" ]; then
  cat > "$AK/Import-Anker-Login-Mac.command" <<IMPORTLOGIN
#!/bin/bash
echo "Importing a login saved by the old AnkerMake Studio. If this fails, press Sign in to Anker in the Printform print window."
"$AK/venv/bin/python" "$AK/src/ankerctl.py" config import
"$AK/venv/bin/python" "$AK/src/ankerctl.py" config show
read -n 1 -s -r -p "Press any key to close."
IMPORTLOGIN
  chmod +x "$AK/Import-Anker-Login-Mac.command"
  LOGIN="$(find "$HOME/Library/Application Support" -maxdepth 4 -name login.json 2>/dev/null | grep -i -E 'anker|eufy' | head -1)"
  if [ -n "$LOGIN" ]; then
    if "$AK/venv/bin/python" "$AK/src/ankerctl.py" config import "$LOGIN"; then note "ankerctl login" "imported from AnkerMake Studio"; else note "ankerctl login" "FAILED to import: press Sign in to Anker in the Printform print window"; fi
  else note "ankerctl login" "not signed in yet: the first time you press Print, press Sign in to Anker in that window"; fi
fi
echo "[Photo to 3D on this Mac]"
if [ "$(uname -m)" = "arm64" ]; then
  if fetch_zip printform-photo-worker-mac.zip Photo3D; then chmod +x "$ROOT/Photo3D/"*.command; note "Photo to 3D worker" "Apple Silicon found: starting its installer (10-30 minutes, 6-8 GB)"; bash "$ROOT/Photo3D/Install-Photo-3D-Mac.command" </dev/null; PHOTOCODE=$?; if [ "$PHOTOCODE" -eq 0 ] && [ -f "$ROOT/Photo3D/.photo3d-ready" ]; then add_agent com.printform.photo3d "cd '$ROOT/Photo3D' && export PYTORCH_ENABLE_MPS_FALLBACK=1 && exec .venv/bin/python photo3d/service.py"; note "Photo to 3D worker" "installed, started in the background and set to start at every login (untested on a real Mac)"; else note "Photo to 3D worker" "FAILED: its installer did not finish (code $PHOTOCODE); read the messages above, then run ~/Printform/Photo3D/Install-Photo-3D-Mac.command again"; fi; else note "Photo to 3D worker" "FAILED"; fi
else note "Photo to 3D worker" "skipped: Intel Mac (Printform uses the free Cloud instead)"; fi
echo ""
echo "=== Result ==="
printf "$RESULTS\\n"
echo ""
echo "Design from scratch, description, sketch and Import need nothing installed. Open ${SITE} to continue."
read -n 1 -s -r -p "Press any key to close."
`;

const macReadme = `Printform - install everything (macOS) / ثبّت كل حاجة (ماك)

English
1. Right-click Install-Everything-Mac.command > Open (first time only).
2. It needs Homebrew (https://brew.sh). It installs, only if missing: Python 3.12, Ollama, Blender, PrusaSlicer. It downloads and opens the official eufyMake Studio disk image, unzips the Printform helper to ~/Printform/Helper and, on Apple Silicon only, installs the Photo to 3D worker.
3. At the end it lists what worked and what failed. Anything that failed has an official link in the Printform page.
Plain text; read it before running. Nothing is uploaded. NOT tested on a real Mac yet.

بالعربي
١. كليك يمين على Install-Everything-Mac.command ثم Open (أول مرة بس).
٢. محتاج Homebrew (https://brew.sh). بيثبّت اللي ناقص بس: بايثون 3.12 وOllama وBlender وPrusaSlicer. وبينزّل ويفتح ملف eufyMake Studio الرسمي، وبيفك مساعد Printform في ~/Printform/Helper، وعلى Apple Silicon بس بيثبّت خدمة صورة إلى 3D.
٣. في الآخر بيعرض إيه اللي نجح وإيه اللي فشل. أي حاجة فشلت ليها رابط رسمي في صفحة Printform.
ملف نصي اقراه قبل التشغيل. مفيش أي رفع. لسه ماجرّبناهوش على ماك حقيقي.
`;

export async function buildEverythingWindowsZip(target = 'dist/printform-install-everything-windows.zip') {
  const hashes = await zipHashes();
  const table = '$expectedHash = @{' + Object.entries(hashes).map(([name, hash]) => ` '${name}' = '${hash}';`).join('') + ' }';
  await writeZip(target, [
    ['Install-Everything-Windows.bat', Buffer.from(bat), 0o100644],
    ['Install-Everything-Windows.ps1', Buffer.from('\ufeff' + ps1.replace('@@PF_EXPECTED_HASHES@@', table), 'utf8'), 0o100644],
    ['README.txt', Buffer.from(readme, 'utf8'), 0o100644],
  ]);
}

export async function buildEverythingMacZip(target = 'dist/printform-install-everything-mac.zip') {
  const hashes = await zipHashes();
  const cases = Object.entries(hashes).map(([name, hash]) => `  ${name}) echo "${hash}" ;;`).join('\n');
  await writeZip(target, [
    ['Install-Everything-Mac.command', Buffer.from(macCommand.replace('@@PF_MAC_HASH_CASES@@', cases)), 0o100755],
    ['README.txt', Buffer.from(macReadme, 'utf8'), 0o100644],
  ]);
}
