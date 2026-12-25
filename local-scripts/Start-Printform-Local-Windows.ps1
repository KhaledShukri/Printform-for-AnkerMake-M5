# Printform local server (Windows): slicing with PrusaSlicer and printing on the M5 from this computer. Plain text, read it before running.
# Starts print-local.py with the ankerctl folder next to this one. A job is sent only after you press Print and then Confirm in the page.
param([switch]$Open)
$ErrorActionPreference = 'SilentlyContinue'
# A program installed a moment ago (Python, PrusaSlicer) is not in this window's PATH yet: read the current PATH from Windows.
$env:Path = ([Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User'))
Set-Location -LiteralPath $PSScriptRoot
$port = 8765
$address = 'http://127.0.0.1:' + $port + '/'
function Open-Page { if ($Open -and $env:PRINTFORM_NO_OPEN -ne '1') { Start-Process $address } }
if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
  # Another program may own this port: only a real Printform local server answers /api/m5/prepare with its protocol name.
  $mine = $false
  try { $answer = Invoke-RestMethod -Uri ($address + 'api/m5/prepare') -TimeoutSec 4; if ($answer.protocol -eq 'printform-local-v1') { $mine = $true } } catch { try { if (($_.ErrorDetails.Message | ConvertFrom-Json).protocol -eq 'printform-local-v1') { $mine = $true } } catch { } }
  if ($mine) { Open-Page; exit 0 }
  'Port 8765 is used by another program (or an older Printform local server), so this one cannot start. Close that program or restart the computer, then start this again.' | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'local-error.log'); exit 5
}

$slicer = @(
  (Join-Path $env:ProgramFiles 'Prusa3D\PrusaSlicer\prusa-slicer-console.exe'),
  (Join-Path ${env:ProgramFiles(x86)} 'Prusa3D\PrusaSlicer\prusa-slicer-console.exe'),
  (Join-Path $env:LOCALAPPDATA 'Programs\PrusaSlicer\prusa-slicer-console.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $slicer) { 'PrusaSlicer was not found. Install it (Install everything does that), then start this again.' | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'local-error.log'); exit 2 }

$python = if (Get-Command py -ErrorAction SilentlyContinue) { (Get-Command py).Source } elseif (Get-Command python -ErrorAction SilentlyContinue) { (Get-Command python).Source } else { $null }
if (-not $python) { $python = @(
  (Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312\python.exe'),
  (Join-Path $env:ProgramFiles 'Python312\python.exe'),
  (Join-Path $env:LOCALAPPDATA 'Programs\Python\Launcher\py.exe'),
  (Join-Path $env:windir 'py.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1 }
if (-not $python) { 'Python was not found. Install Python 3.12 (Install everything does that).' | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'local-error.log'); exit 3 }
$lead = @()
if ((Split-Path $python -Leaf) -eq 'py.exe') { $lead = @('-3') }

$profile = Join-Path $PSScriptRoot 'm5-profile.ini'
if (-not (Test-Path -LiteralPath $profile)) { $makeArgs = @($lead) + @((Join-Path $PSScriptRoot 'make_m5_profile.py'), '--out', $profile)
  & $python @makeArgs | Out-Null }
if (-not (Test-Path -LiteralPath $profile)) { 'The M5 profile could not be made from PrusaSlicer.' | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'local-error.log'); exit 4 }

$ankerHome = Join-Path (Split-Path $PSScriptRoot -Parent) 'ankerctl'
$arguments = @($lead) + @('print-local.py', '--ankerctl-home', ('"' + $ankerHome + '"'), '--slicer', ('"' + $slicer + '"'), '--profile', ('"' + $profile + '"'), '--port', "$port")
Start-Process -FilePath $python -ArgumentList $arguments -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'local.log') -RedirectStandardError (Join-Path $PSScriptRoot 'local-error.log')
Open-Page
