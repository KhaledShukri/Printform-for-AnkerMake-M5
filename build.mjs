import { build } from 'esbuild';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { buildHelperZip } from './helper-bundle.mjs';
import { buildPhotoWorkerZip, buildPhotoWorkerMacZip } from './photo-worker-bundle.mjs';
import { buildLocalZip } from './local-bundle.mjs';
import { buildEverythingWindowsZip, buildEverythingMacZip } from './everything-bundle.mjs';

await build({
  entryPoints: ['src/app.js'],
  outfile: 'dist/app.js',
  bundle: true,
  minify: true,
  format: 'esm',
  legalComments: 'eof',
  target: ['chrome110', 'safari16', 'firefox115'],
  external: ['node:*'],
});
await copyFile(new URL('./node_modules/manifold-3d/manifold.wasm', import.meta.url), new URL('./dist/manifold.wasm', import.meta.url));
// One source for the UI and bilingual PDF instructions, without importing the 3D engine in the guide.
// Cut one exported guide object out of a source file. If a marker is renamed or moved the build stops, instead of silently writing a broken guide file.
function guideSlice(source, name, startMarker, endMarker) {
  const start = source.indexOf(startMarker), end = source.indexOf(endMarker);
  if (start < 0 || end <= start) throw new Error(`Guide extraction failed for ${name}: markers '${startMarker}' and '${endMarker}' must both exist, in this order.`);
  return source.slice(start, end);
}
const photoSource = await readFile('src/photo-studio.js', 'utf8');
await writeFile('dist/photo-guide.js', guideSlice(photoSource, 'photo-guide', 'export const photoGuide', 'const ui ='));
const importSource = await readFile('src/import-studio.js', 'utf8');
await writeFile('dist/import-guide.js', guideSlice(importSource, 'import-guide', 'export const importGuide', 'const words='));
const workflowSource = await readFile('src/workflow-choices.js', 'utf8');
await writeFile('dist/workflow-guide.js', guideSlice(workflowSource, 'workflow-guide', 'export const workflowGuide', 'const labels='));
await buildHelperZip();
await buildLocalZip();
await buildPhotoWorkerZip();
await buildPhotoWorkerMacZip();
await buildEverythingWindowsZip();
await buildEverythingMacZip();
