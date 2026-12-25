import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDesign, parseRequest, requiredSizes } from '../src/catalog.js';
import { parseDesignDescription } from '../src/description-design.js';
import { issueMessage, missingMessage } from '../src/description-diagnostics.js';

const design = (text, kind = 'stand') => parseRequest(text, kind, normalizeDesign(kind), {}, { requireSizes: true });

test('a described shape lists what it needs and what was written', () => {
  const result = parseDesignDescription('box width 100 mm');
  assert.equal(result.error, 'missing');
  assert.deepEqual(result.issues[0].needed, ['width', 'depth', 'height']);
  assert.deepEqual(result.issues[0].given, [['width', 100]]);
  const en = issueMessage(result.issues[0], 'en', {});
  assert.match(en, /needs: width, depth, height\.\nYou wrote: width 100 mm\.\nMissing: depth, height\./);
  assert.match(missingMessage(parseDesignDescription('علبة عرض 10 سم').issues[0], 'ar'), /ناقص: العمق، الارتفاع/);
});

test('flat shapes need a thickness; walls and holes keep defaults', () => {
  assert.deepEqual(requiredSizes('disc'), ['diameter', 'thickness']);
  assert.equal(parseDesignDescription('disc diameter 60 mm').error, 'missing');
  assert.equal(parseDesignDescription('قرص قطر 60 مم وسمك 5 مم').error, undefined);
  assert.equal(parseDesignDescription('box 100 x 80 x 40 mm').error, undefined);
  assert.equal(parseDesignDescription('cube 30 mm').error, undefined);
});

test('the Design card asks only when a shape is named with a size', () => {
  assert.equal(design('box width 100 mm').error, 'missing');
  assert.equal(design('box 100 x 80 mm').error, 'missing');
  assert.equal(design('white box').error, undefined);
  assert.equal(design('height 50 mm', 'box').error, undefined);
  assert.equal(design('phone stand width 92 mm').error, undefined);
});
