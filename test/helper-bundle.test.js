import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { buildHelperZip } from '../helper-bundle.mjs';
import { buildLocalZip } from '../local-bundle.mjs';
import { buildPhotoWorkerZip, buildPhotoWorkerMacZip } from '../photo-worker-bundle.mjs';
import { buildEverythingWindowsZip, buildEverythingMacZip } from '../everything-bundle.mjs';

test('helper zip is standalone and valid', async () => {
  await buildHelperZip('dist/printform-helper.zip');
  const z = readFileSync('dist/printform-helper.zip');
  const n = z.readUInt16LE(z.length - 22 + 10);
  let off = z.readUInt32LE(z.length - 22 + 16);
  const names = {};
  for (let i = 0; i < n; i++) {
    const method = z.readUInt16LE(off + 10), csize = z.readUInt32LE(off + 20), usize = z.readUInt32LE(off + 24);
    const nl = z.readUInt16LE(off + 28), el = z.readUInt16LE(off + 30), cl = z.readUInt16LE(off + 32);
    const attr = z.readUInt32LE(off + 38) >>> 16, lho = z.readUInt32LE(off + 42);
    const name = z.toString('utf8', off + 46, off + 46 + nl);
    const ds = lho + 30 + z.readUInt16LE(lho + 26) + z.readUInt16LE(lho + 28);
    const raw = z.subarray(ds, ds + csize);
    const data = method === 8 ? inflateRawSync(raw) : raw;
    assert.equal(data.length, usize);
    names[name] = { data, attr };
    off += 46 + nl + el + cl;
  }
  for (const f of ['design_ai/core.py', 'design_ai/launch.py', 'design_ai/service.py', 'design_ai/blender_driver.py', 'Start-AI-Helper-Windows.bat', 'Start-AI-Helper-Mac.command', 'README.txt'])
    assert.ok(names[f], f);
  assert.ok((names['Start-AI-Helper-Mac.command'].attr & 0o111) !== 0);
});

test('photo worker zip carries the installer, launcher and pinned source', async () => {
  await buildPhotoWorkerZip('dist/printform-photo-worker-windows.zip');
  const z = readFileSync('dist/printform-photo-worker-windows.zip');
  const n = z.readUInt16LE(z.length - 22 + 10);
  let off = z.readUInt32LE(z.length - 22 + 16);
  const names = {};
  for (let i = 0; i < n; i++) {
    const method = z.readUInt16LE(off + 10), csize = z.readUInt32LE(off + 20), usize = z.readUInt32LE(off + 24);
    const nl = z.readUInt16LE(off + 28), el = z.readUInt16LE(off + 30), cl = z.readUInt16LE(off + 32);
    const lho = z.readUInt32LE(off + 42);
    const name = z.toString('utf8', off + 46, off + 46 + nl);
    const ds = lho + 30 + z.readUInt16LE(lho + 26) + z.readUInt16LE(lho + 28);
    const raw = z.subarray(ds, ds + csize);
    const data = method === 8 ? inflateRawSync(raw) : raw;
    assert.equal(data.length, usize);
    names[name] = data;
    off += 46 + nl + el + cl;
  }
  for (const f of ['Install-Photo-3D-Windows.bat', 'Install-Photo-3D-Windows.ps1', 'Start-Photo-3D-Windows.bat', 'README.txt', 'photo3d/service.py', 'photo3d/requirements-local.txt', 'photo3d/triposr_source.zip', 'Start-Photo-3D-Background.ps1', 'Start-Photo-3D-Background.vbs', 'Stop-Photo-3D-Windows.ps1', 'Uninstall-Photo-3D-Windows.ps1'])
    assert.ok(names[f], f);
  const ps1 = names['Install-Photo-3D-Windows.ps1'].toString('utf8');
  assert.match(ps1, /nvidia-smi/);
  assert.ok(ps1.includes("download.pytorch.org/whl/' + $cuda"));
  assert.match(ps1, /compute_cap/);
  assert.match(ps1, /'cu126'/);
  assert.match(ps1, /cu128/);
  assert.match(ps1, /--prepare/);
  assert.match(ps1, /HKCU:/);
  assert.ok(!/HKLM:/.test(ps1), 'only per-user registry, no administrator rights');
  assert.ok(!/%1/.test(names['Start-Photo-3D-Background.vbs'].toString('utf8')), 'the launcher must ignore web-supplied arguments');
  assert.ok(!/Invoke-Expression|iex |DownloadString/i.test(ps1), 'installer must not run downloaded scripts');
  assert.ok(names['Install-Photo-3D-Windows.bat'].includes(Buffer.from([13, 10])));
  assert.match(names['Stop-Photo-3D-Windows.ps1'].toString('utf8'), /ParentProcessId/, 'the venv launcher child must be stopped through its parent');
});

test('macOS photo worker zip has executable installer and launcher', async () => {
  await buildPhotoWorkerMacZip('dist/printform-photo-worker-mac.zip');
  const z = readFileSync('dist/printform-photo-worker-mac.zip');
  const n = z.readUInt16LE(z.length - 22 + 10);
  let off = z.readUInt32LE(z.length - 22 + 16);
  const names = {};
  for (let i = 0; i < n; i++) {
    const nl = z.readUInt16LE(off + 28), el = z.readUInt16LE(off + 30), cl = z.readUInt16LE(off + 32);
    names[z.toString('utf8', off + 46, off + 46 + nl)] = z.readUInt32LE(off + 38) >>> 16;
    off += 46 + nl + el + cl;
  }
  for (const f of ['Install-Photo-3D-Mac.command', 'Start-Photo-3D-Mac.command', 'README.txt', 'photo3d/service.py', 'photo3d/triposr_source.zip'])
    assert.ok(f in names, f);
  assert.ok((names['Install-Photo-3D-Mac.command'] & 0o111) !== 0);
  assert.ok((names['Start-Photo-3D-Mac.command'] & 0o111) !== 0);
});

function readZip(path) {
  const z = readFileSync(path);
  const n = z.readUInt16LE(z.length - 22 + 10);
  let off = z.readUInt32LE(z.length - 22 + 16);
  const out = {};
  for (let i = 0; i < n; i++) {
    const method = z.readUInt16LE(off + 10), csize = z.readUInt32LE(off + 20);
    const nl = z.readUInt16LE(off + 28), el = z.readUInt16LE(off + 30), cl = z.readUInt16LE(off + 32);
    const lho = z.readUInt32LE(off + 42);
    const ds = lho + 30 + z.readUInt16LE(lho + 26) + z.readUInt16LE(lho + 28);
    const raw = z.subarray(ds, ds + csize);
    out[z.toString('utf8', off + 46, off + 46 + nl)] = { data: method === 8 ? inflateRawSync(raw) : raw, mode: z.readUInt32LE(off + 38) >>> 16 };
    off += 46 + nl + el + cl;
  }
  return out;
}

test('install-everything zips cover every program and stay safe', async () => {
  await buildEverythingWindowsZip('dist/printform-install-everything-windows.zip');
  await buildEverythingMacZip('dist/printform-install-everything-mac.zip');
  const win = readZip('dist/printform-install-everything-windows.zip');
  const ps1 = win['Install-Everything-Windows.ps1'].data.toString('utf8');
  for (const id of ['Python.Python.3.12', 'Ollama.Ollama', 'BlenderFoundation.Blender', 'Prusa3D.PrusaSlicer', 'eufyMakeStudio_3d_Installer_Windows.exe', 'printform-helper.zip', 'printform-photo-worker-windows.zip', 'nvidia-smi'])
    assert.ok(ps1.includes(id), id);
  assert.ok(!/HKLM:|Invoke-Expression|iex |DownloadString/i.test(ps1));
  assert.ok(win['Install-Everything-Windows.bat'].data.includes(Buffer.from([13, 10])));
  const mac = readZip('dist/printform-install-everything-mac.zip');
  const sh = mac['Install-Everything-Mac.command'].data.toString('utf8');
  for (const id of ['python@3.12', 'ollama', 'blender', 'prusaslicer', 'eufyMakeStudio_3d_Installer_Mac.dmg', 'printform-photo-worker-mac.zip'])
    assert.ok(sh.includes(id), id);
  assert.ok((mac['Install-Everything-Mac.command'].mode & 0o111) !== 0);
  assert.ok(!sh.includes(String.fromCharCode(13)), 'LF only');
});

test('Windows install-everything starts the helper by itself and can be undone', async () => {
  await buildHelperZip('dist/printform-helper.zip');
  await buildEverythingWindowsZip('dist/printform-install-everything-windows.zip');
  const helper = readZip('dist/printform-helper.zip');
  for (const name of ['Start-AI-Helper-Background.vbs', 'Install-AI-Helper-Autostart-Windows.ps1', 'Remove-AI-Helper-Autostart-Windows.bat'])
    assert.ok(helper[name], name);
  assert.ok(helper['Start-AI-Helper-Windows.bat'].data.toString('utf8').includes('PRINTFORM_NO_PAUSE'));
  const auto = helper['Install-AI-Helper-Autostart-Windows.ps1'].data.toString('utf8');
  assert.ok(auto.includes('Startup') && auto.includes('7862') && !/HKLM:|HKCU:|schtasks|Register-ScheduledTask/i.test(auto), 'only a Startup shortcut');
  const ps1 = readZip('dist/printform-install-everything-windows.zip')['Install-Everything-Windows.ps1'].data.toString('utf8');
  assert.ok(ps1.includes('Install-AI-Helper-Autostart-Windows.ps1'));
});

test('install-everything starts the worker and the Mac helper by itself', async () => {
  await buildEverythingWindowsZip('dist/printform-install-everything-windows.zip');
  await buildEverythingMacZip('dist/printform-install-everything-mac.zip');
  const ps1 = readZip('dist/printform-install-everything-windows.zip')['Install-Everything-Windows.ps1'].data.toString('utf8');
  assert.ok(ps1.includes("PRINTFORM_AUTOSTART = 'y'") && ps1.includes('Start-Photo-3D-Background.ps1'));
  const sh = readZip('dist/printform-install-everything-mac.zip')['Install-Everything-Mac.command'].data.toString('utf8');
  for (const id of ['com.printform.helper', 'com.printform.photo3d', 'launchctl', 'LaunchAgents', 'Remove-Autostart-Mac.command'])
    assert.ok(sh.includes(id), id);
  assert.ok(!/sudo|\/Library\/LaunchDaemons/.test(sh), 'user-level only');
});

test('local Printform zip uses the ankerctl folder next to it, builds the M5 profile and stores no login', async () => {
  await buildLocalZip('dist/printform-local.zip');
  const zip = readZip('dist/printform-local.zip');
  for (const name of ['print-local.py', 'prepare_local.py', 'print_footprint.py', 'make_m5_profile.py', 'Start-Printform-Local-Windows.ps1',
    'Install-Printform-Local-Windows.ps1', 'Remove-Printform-Local-Windows.bat', 'dist/index.html', 'dist/app.js'])
    assert.ok(zip[name], name);
  assert.ok(!Object.keys(zip).some(name => name.endsWith('.zip')), 'no nested zips');
  const start = zip['Start-Printform-Local-Windows.ps1'].data.toString('utf8');
  assert.ok(start.includes("'--ankerctl-home'") && !start.includes("'--prepare-only'"), 'printing is available once ankerctl is installed');
  assert.ok(!/config (import|login)|login\.json|print-file/.test(start), 'the start script itself never logs in or sends a job');
  assert.ok(start.includes("GetEnvironmentVariable('Path', 'Machine')") && start.includes('Python312'), 'finds Python installed a moment ago');
  const install = zip['Install-Printform-Local-Windows.ps1'].data.toString('utf8');
  assert.ok(!/HKLM:|HKCU:|schtasks|Register-ScheduledTask/i.test(install), 'only shortcuts');
  const ps1 = readZip('dist/printform-install-everything-windows.zip')['Install-Everything-Windows.ps1'].data.toString('utf8');
  assert.ok(ps1.includes('printform-local.zip') && ps1.includes('Install-Printform-Local-Windows.ps1'));
  const sh = readZip('dist/printform-install-everything-mac.zip')['Install-Everything-Mac.command'].data.toString('utf8');
  assert.ok(sh.includes('com.printform.local') && sh.includes('install.sh') && sh.includes('&amp;'));
});

test('install-everything writes a log with the cause of every problem and explains a run from inside the ZIP', async () => {
  await buildEverythingWindowsZip('dist/printform-install-everything-windows.zip');
  const win = readZip('dist/printform-install-everything-windows.zip');
  const ps1 = win['Install-Everything-Windows.ps1'].data.toString('utf8');
  for (const id of ['Start-Transcript', 'install-problems.txt', 'CAUSE:', 'trap {', 'Stop-Transcript'])
    assert.ok(ps1.includes(id), id);
  const bat = win['Install-Everything-Windows.bat'].data.toString('utf8');
  assert.ok(bat.includes('if not exist') && bat.includes('Extract All'), 'bat explains a run from inside the ZIP');
  assert.ok(!/[^\x00-\x7f]/.test(bat), 'the .bat stays ASCII so cmd.exe never garbles it');
});

test('install-everything asks winget for its own source only (a broken Microsoft Store source must not stop it)', async () => {
  await buildEverythingWindowsZip('dist/printform-install-everything-windows.zip');
  const ps1 = readZip('dist/printform-install-everything-windows.zip')['Install-Everything-Windows.ps1'].data.toString('utf8');
  assert.ok(ps1.includes("winget list --id $id --exact --source winget"));
  assert.ok(ps1.includes("'--exact', '--source', 'winget'"));
});

test('install-everything installs ankerctl in its own environment (pinned commit) and imports the eufyMake Studio login', async () => {
  await buildEverythingWindowsZip('dist/printform-install-everything-windows.zip');
  await buildEverythingMacZip('dist/printform-install-everything-mac.zip');
  const ps1 = readZip('dist/printform-install-everything-windows.zip')['Install-Everything-Windows.ps1'].data.toString('utf8');
  const sh = readZip('dist/printform-install-everything-mac.zip')['Install-Everything-Mac.command'].data.toString('utf8');
  const sha = '88131a559fdd43105f16fb7d464e662b678cda19';
  for (const text of [ps1, sh]) {
    assert.ok(text.includes('anselor/ankermake-m5-protocol/archive/' + sha), 'pinned commit, not a moving branch');
    assert.ok(text.includes('requirements.txt') && text.includes('config import') && (text.includes('login.json') || text.includes("-Filter 'login.json'")));
  }
  assert.ok(ps1.includes('Import-Anker-Login.bat') && sh.includes('Import-Anker-Login-Mac.command'));
  assert.ok(!/Read-Host|Get-Credential|ConvertTo-SecureString|-Credential/i.test(ps1.split("[ankerctl")[1].split("[Photo to 3D")[0]), 'no password is typed or stored by the script');
});
