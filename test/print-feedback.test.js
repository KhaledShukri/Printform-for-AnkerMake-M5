import test from 'node:test';
import assert from 'node:assert/strict';
import { readFeedback, saveFeedback, feedbackTip, RESULTS, FEEDBACK_KEY } from '../src/print-feedback.js';

function memory() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
}

test('print feedback keeps the last 50 answers and refuses unknown results', () => {
  const storage = memory();
  for (let i = 0; i < 55; i++) saveFeedback({ result: i % 2 ? 'good' : 'tight', quality: 'fine', time: i }, storage);
  const list = readFeedback(storage);
  assert.equal(list.length, 50);
  assert.equal(list[0].time, 5);
  assert.throws(() => saveFeedback({ result: 'perfect' }, storage));
  storage.setItem(FEEDBACK_KEY, '{broken');
  assert.deepEqual(readFeedback(storage), []);
});

test('every result has a tip in both languages', () => {
  for (const result of RESULTS) {
    assert.ok(feedbackTip(result, 'en').length > 10);
    assert.ok(feedbackTip(result, 'ar').length > 10);
  }
});
