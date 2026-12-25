# Printform local server: start it now (hidden) and at every sign-in, and put a shortcut on the Desktop. Plain text, read it before running.
# Creates only: one Startup shortcut and one Desktop .url shortcut for THIS user. Undo with Remove-Printform-Local-Windows.bat.
param([string]$Folder = $PSScriptRoot)
$startup = if ($env:PRINTFORM_STARTUP_DIR) { $env:PRINTFORM_STARTUP_DIR } else { [Environment]::GetFolderPath('Startup') }
$desktop = if ($env:PRINTFORM_DESKTOP_DIR) { $env:PRINTFORM_DESKTOP_DIR } else { [Environment]::GetFolderPath('Desktop') }
$vbs = Join-Path $Folder 'Start-Printform-Local-Background.vbs'
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
New-Item -ItemType Directory -Force -Path $startup | Out-Null
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Printform Local.lnk'))
$link.TargetPath = $wscript
$link.Arguments = '"' + $vbs + '"'
$link.WorkingDirectory = $Folder
$link.Save()
Set-Content -LiteralPath (Join-Path $desktop 'Printform (local).url') -Value "[InternetShortcut]`r`nURL=http://127.0.0.1:8765/" -Encoding ASCII
Write-Host 'Shortcuts created: start at sign-in and a Desktop link "Printform (local)".'
if ($env:PRINTFORM_NO_START -eq '1') { Write-Host 'Not started (test mode).'; exit 0 }
# An older Printform local server that is still running would keep the port and serve the old files: stop it (only print-local.py, nothing else).
foreach ($listener in @(Get-NetTCPConnection -State Listen -LocalPort 8765 -ErrorAction SilentlyContinue)) {
  $old = Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $listener.OwningProcess) -ErrorAction SilentlyContinue
  if ($old -and ($old.CommandLine -like '*print-local.py*--prepare-only*' -or $old.CommandLine -like '*print-local.py*--ankerctl-home*')) { Stop-Process -Id $old.ProcessId -Force -ErrorAction SilentlyContinue; Start-Sleep -Seconds 1 }
}
Start-Process -FilePath $wscript -ArgumentList ('"' + $vbs + '"')
Write-Host 'Printform local is starting in the background: http://127.0.0.1:8765/ (it prints only after you press Print and Confirm).'
