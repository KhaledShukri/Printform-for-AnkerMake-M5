import assert from 'node:assert/strict';
import test from 'node:test';
import { shareLink, sharedDescription } from '../src/my-designs.js';

test('a share link carries the description and nothing else', () => {
  const link = shareLink('كرة قطرها 4 سم & white', 'https://khaledshukri.github.io/Printform-for-AnkerMake-M5/?mine=1#x');
  assert.equal(new URL(link).origin + new URL(link).pathname, 'https://khaledshukri.github.io/Printform-for-AnkerMake-M5/');
  assert.equal(new URL(link).hash, '');
  assert.equal(sharedDescription(new URL(link).search), 'كرة قطرها 4 سم & white');
  assert.equal(sharedDescription('?mine=1'), '');
  assert.equal(sharedDescription('?describe=' + 'a'.repeat(900)).length, 500);
});
