import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { estimateWords, measure, roughEstimate } from '../src/estimate.js';
import { fitLibrary, readLibrary } from '../src/shape-library.js';

const library = async (kind, values) => {
  const bytes = readFileSync(new URL(`../dist/library/${kind}.bin`, import.meta.url));
  return fitLibrary(await readLibrary(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)), values).faces;
};

test('the rough estimate is close to the real PrusaSlicer results it was fitted to', async () => {
  const apple = roughEstimate(measure(await library('apple', { diameter: 60 })));    // slicer: 32 g, 61 min
  const rocket = roughEstimate(measure(await library('rocket', { height: 100 })));   // slicer: 11 g, 59 min
  assert.ok(apple.grams > 25 && apple.grams < 36, String(apple.grams));
  assert.ok(apple.minutes > 50 && apple.minutes < 72, String(apple.minutes));
  assert.ok(rocket.grams > 8 && rocket.grams < 14, String(rocket.grams));
  assert.ok(rocket.minutes > 48 && rocket.minutes < 70, String(rocket.minutes));
});

test('a scale reuses the measurement', async () => {
  const measured = measure(await library('apple', { diameter: 60 }));
  const half = roughEstimate(measured, 0.5), full = roughEstimate(measured);
  assert.ok(half.grams < full.grams / 4 && half.minutes < full.minutes);
});

test('the words show grams, time and the cost only with a price', () => {
  const result = { grams: 31.6, minutes: 65 };
  assert.equal(estimateWords(result, 'en', null), 'Rough estimate (Normal quality, 10% infill): ≈ 32 g · ≈ 1 h 5 min. The print confirmation shows the slicer’s exact numbers.');
  assert.match(estimateWords(result, 'en', 8), /≈ 0\.253 KWD/);
  assert.match(estimateWords(result, 'ar', 8), /≈ 32 جم · ≈ 1 س 5 د · ≈ 0\.253 د\.ك/);
  assert.equal(estimateWords(null, 'en'), '');
});
