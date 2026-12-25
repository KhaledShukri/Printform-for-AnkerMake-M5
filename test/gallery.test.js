import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import test from 'node:test';
import { catalog } from '../src/catalog.js';

test('every shape has a gallery picture (run py qa/build_gallery.py after adding a shape)', () => {
  for (const kind of Object.keys(catalog)) {
    const file = new URL(`../dist/gallery/${kind}.webp`, import.meta.url);
    assert.ok(existsSync(file), kind);
    assert.ok(statSync(file).size > 300 && statSync(file).size < 30000, kind);
  }
});
