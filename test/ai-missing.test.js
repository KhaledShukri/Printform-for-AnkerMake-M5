import test from 'node:test';
import assert from 'node:assert/strict';
import { missingDetail } from '../src/ai-design-studio.js';

test('AI helper status lists every missing part and how many are left', () => {
  const text = missingDetail({ ready: false, reason: 'blender_missing', missing: ['blender_missing', 'ollama_missing'] }, 'en');
  assert.match(text, /1\) Blender 4\.5/);
  assert.match(text, /2\) Ollama/);
  assert.match(text, /2 item\(s\) left to install/);
  assert.match(text, /Install everything/);
  assert.match(missingDetail({ missing: ['model_missing'] }, 'ar'), /فاضل 1 تنزّلهم/);
});

test('An older helper that reports only a reason says it is the first missing item', () => {
  assert.match(missingDetail({ ready: false, reason: 'ollama_missing' }, 'en'), /only the first missing item/);
});

test('A helper that cannot be reached gets install-and-start steps', () => {
  const text = missingDetail(null, 'en');
  assert.match(text, /not running on this computer/);
  assert.match(text, /Python 3\.12, Ollama and Blender 4\.5/);
});
