import assert from 'node:assert/strict';
import test from 'node:test';
import { thicknessProfile, thinAt, thinParts, thinText } from '../src/thin-check.js';
import { inspectMesh } from '../src/photo-mesh.js';

// A closed box with outward faces, from (x,y,z) to (x+w, y+d, z+h).
function box([x, y, z], [w, d, h]) {
  const p = (i, j, k) => [x + i * w, y + j * d, z + k * h];
  const quads = [
    [p(0,0,0), p(0,1,0), p(1,1,0), p(1,0,0)], [p(0,0,1), p(1,0,1), p(1,1,1), p(0,1,1)],
    [p(0,0,0), p(1,0,0), p(1,0,1), p(0,0,1)], [p(0,1,0), p(0,1,1), p(1,1,1), p(1,1,0)],
    [p(0,0,0), p(0,0,1), p(0,1,1), p(0,1,0)], [p(1,0,0), p(1,1,0), p(1,1,1), p(1,0,1)],
  ];
  return quads.flatMap(([a, b, c, e]) => [[a, b, c], [a, c, e]]);
}

test('a thick cube has no thin parts', () => {
  const faces = box([0, 0, 0], [20, 20, 20]);
  assert.ok(inspectMesh(faces).closed);
  const result = thinParts(faces);
  assert.equal(result.found, false);
  assert.ok(result.lines > 1000);
  assert.equal(thinText(result, 'en', 20), '');
});

test('a 0.5 mm plate is found with its real thickness and a size advice', () => {
  const faces = [...box([0, 0, 0], [20, 20, 20]), ...box([30, 0, 0], [20, 20, 0.5])];
  const result = thinParts(faces);
  assert.equal(result.found, true);
  assert.ok(Math.abs(result.typical - 0.5) < 1e-6, String(result.typical));
  assert.equal(result.severe, false);
  const en = thinText(result, 'en', 50);
  assert.match(en, /0\.50 mm/);
  assert.match(en, /about 80 mm/);           // 50 x 0.8 / 0.5
  assert.match(thinText(result, 'ar', 50), /0\.50 مم/);
});

test('a 0.3 mm plate is called too thin, and too large a fix is refused', () => {
  const faces = box([0, 0, 0], [100, 100, 0.3]);
  const result = thinParts(faces);
  assert.ok(result.found && result.severe && result.typical < 0.4);
  assert.match(thinText(result, 'en', 100), /may skip them/);
  assert.match(thinText(result, 'en', 100), /Even the largest M5 size/);   // 100 x 0.8 / 0.3 = 267 > 235
});

test('a thin vertical fin is measured along its thickness', () => {
  const faces = [...box([0, 0, 0], [10, 10, 10]), ...box([20, 0, 0], [0.6, 15, 15])];
  const result = thinParts(faces);
  assert.ok(result.found && Math.abs(result.typical - 0.6) < 1e-6);
});

test('the realistic apple is not flagged for its tapered leaf edges', async () => {
  const { readFileSync } = await import('node:fs');
  const { readLibrary } = await import('../src/shape-library.js');
  const bytes = readFileSync(new URL('../dist/library/apple.bin', import.meta.url));
  const shape = await readLibrary(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const { positions: P, indices: I, extents: E } = shape, k = 60 / Math.max(...E), faces = [];
  for (let i = 0; i < I.length; i += 3) faces.push([0, 1, 2].map(n => [0, 1, 2].map(a => P[I[i + n] * 3 + a] * E[a] * k)));
  assert.equal(thinParts(faces).found, false);
});

test('a size change reuses the measurement: thickness grows with the scale', () => {
  const faces = [...box([0, 0, 0], [20, 20, 20]), ...box([30, 0, 0], [20, 20, 0.5])];
  const profile = thicknessProfile(faces);
  assert.equal(thinAt(profile).found, true);
  assert.equal(thinAt(profile, 50 * 1.7).found, false);          // 0.5 mm x 1.7 = 0.85 mm
  assert.equal(thinAt(profile, 50 * 0.7).severe, true);          // 0.5 mm x 0.7 = 0.35 mm
});
