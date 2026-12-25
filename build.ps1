# Builds release\Printform-for-AnkerMake-M5-Setup.exe in a clean environment. Stops at the first problem.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
function Invoke-Step($name, $block) { Write-Host "== $name"; & $block; if ($LASTEXITCODE) { throw "$name failed" } }
$python = 'build\venv\Scripts\python.exe'
if (!(Test-Path $python)) { Invoke-Step 'Environment' { py -3.12 -m venv build\venv } }
Invoke-Step 'Packages' { & $python -m pip install --disable-pip-version-check -q -r requirements-build.txt }
Invoke-Step 'Web page' { npm ci --no-audit --no-fund; npm run build }
Invoke-Step 'Tests' { npm test }
New-Item -ItemType Directory -Force build\gen | Out-Null
Copy-Item print-local.py build\gen\print_local.py -Force
$version = [regex]::Match((Get-Content launcher.py -Raw), 'VERSION = "([0-9.]+)"').Groups[1].Value; if (!$version) { throw 'No version in launcher.py' }
Invoke-Step 'Program' { & $python -m PyInstaller --noconfirm --clean --log-level WARN --windowed --name 'Printform for AnkerMake M5' --icon "$PSScriptRoot\icon.ico" --paths "$PSScriptRoot\build\gen" --paths "$PSScriptRoot" --add-data "$PSScriptRoot\dist;dist" --add-data "$PSScriptRoot\icon.ico;." --add-data "$PSScriptRoot\LICENSE;." --distpath build\program --workpath build\work --specpath build launcher.py }
Invoke-Step 'Self test' { $p = Start-Process "build\program\Printform for AnkerMake M5\Printform for AnkerMake M5.exe" -ArgumentList '--self-test' -Wait -PassThru; if ($p.ExitCode) { throw "self test exit $($p.ExitCode)" } }
$iscc = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe", "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (!$iscc) { throw 'Inno Setup 6 is not installed: https://jrsoftware.org/isinfo.php' }
Invoke-Step 'Installer' { & $iscc /Q "/DVersion=$version" installer.iss }
$setup = 'release\Printform-for-AnkerMake-M5-Setup.exe'
$hash = (Get-FileHash $setup).Hash.ToLower()
"$hash  Printform-for-AnkerMake-M5-Setup.exe" | Out-File -Encoding ascii release\SHA256SUMS.txt
Write-Host "Ready: $setup, version $version, SHA256 $hash"
