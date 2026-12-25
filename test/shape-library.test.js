import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { catalog, normalizeDesign } from '../src/catalog.js';
import { createDescriptionMesh, parseDesignDescription } from '../src/description-design.js';
import { inspectMesh } from '../src/photo-mesh.js';
import { createDesign } from '../src/shapes.js';
import { LIBRARY_KINDS, fitLibrary, libraryShape, readLibrary, setLibrary } from '../src/shape-library.js';

const folder = new URL('../dist/library/', import.meta.url);
const file = kind => readFileSync(new URL(`${kind}.bin`, folder));
const sized = (faces) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const tri of faces) for (const p of tri) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  return { lo, hi, size: hi.map((h, a) => h - lo[a]) };
};

test('the library list matches the files in dist/library, and every kind is a catalog shape', () => {
  const files = readdirSync(folder).filter(n => n.endsWith('.bin')).map(n => n.slice(0, -4)).sort();
  assert.deepEqual([...LIBRARY_KINDS].sort(), files);
  for (const kind of files) assert.ok(catalog[kind], kind);
});

test('without a loaded file the code shape is used', () => {
  const kind = [...LIBRARY_KINDS][0];
  assert.equal(libraryShape(kind), null);
  assert.equal(createDesign(kind, normalizeDesign(kind)).library, undefined);
});

for (const kind of LIBRARY_KINDS) {
  test(`${kind}: realistic model is closed, stands on the bed and has the asked sizes`, async () => {
    await setLibrary(kind, file(kind));
    const values = normalizeDesign(kind);
    const model = createDesign(kind, values);
    assert.equal(model.library, true);
    assert.ok(model.faces.length > 1000);
    const info = inspectMesh(model.faces);
    assert.ok(info.closed, `${kind} closed`);
    assert.ok(model.volume > 0);
    const { lo, hi, size } = sized(model.faces);
    assert.ok(Math.abs(lo[2]) < 1e-6, 'on the bed');
    assert.ok(Math.abs(lo[1]) < 1e-6, 'starts at y = 0');
    assert.ok(Math.abs(lo[0] + hi[0]) < 1e-4, 'x-centered');
    if (values.height != null) assert.ok(Math.abs(size[2] - values.height) < 0.01);
    if (values.width != null) assert.ok(Math.abs(size[0] - values.width) < 0.01);
    if (values.diameter != null) assert.ok(Math.abs(Math.max(size[0], size[1]) - values.diameter) < 0.01);
    assert.ok(size.every((n, a) => n <= [235, 235, 250][a]));
  });
}

test('the description card builds the realistic apple at the written size', async () => {
  await setLibrary('apple', file('apple'));
  const spec = parseDesignDescription('apple diameter 8 cm');
  const model = createDescriptionMesh(spec);
  assert.equal(model.library, true);
  const { size } = sized(model.faces);
  assert.ok(Math.abs(Math.max(size[0], size[1]) - 80) < 0.01);
});

test('width and depth turn the model a quarter when its long side does not match', async () => {
  const shape = await readLibrary(file('rocket'));
  const wide = fitLibrary(shape, { width: 90, depth: 30, height: 60 });
  const deep = fitLibrary(shape, { width: 30, depth: 90, height: 60 });
  for (const model of [wide, deep]) assert.ok(inspectMesh(model.faces).closed);
  assert.deepEqual(sized(wide.faces).size.map(n => Math.round(n)), [90, 30, 60]);
  assert.deepEqual(sized(deep.faces).size.map(n => Math.round(n)), [30, 90, 60]);
});
