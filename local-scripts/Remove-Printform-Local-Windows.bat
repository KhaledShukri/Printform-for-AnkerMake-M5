@echo off
rem Printform local: remove the sign-in start and the Desktop link, and stop the local server.
del "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Printform Local.lnk" 2>nul
del "%USERPROFILE%\Desktop\Printform (local).url" 2>nul
powershell -NoProfile -Command "Remove-Item -LiteralPath (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Printform (local).url') -ErrorAction SilentlyContinue"
powershell -NoProfile -Command "Get-NetTCPConnection -State Listen -LocalPort 8765 -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -match '^python|^py') { Stop-Process -Id $p.Id -Force } }"
echo Removed.
pause
