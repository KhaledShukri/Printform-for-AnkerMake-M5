import test from 'node:test';
import assert from 'node:assert/strict';
import { quotaInfo } from '../src/photo-studio.js';

test('A ZeroGPU quota error is recognised and its wait time is read', () => {
  assert.deepEqual(quotaInfo(new Error('You have exceeded your GPU quota (60s requested vs. 45s left). Try again in 0:07:01')), { wait: '0:07:01' });
  assert.deepEqual(quotaInfo({ message: 'Too many requests, please slow down' }), { wait: '' });
});
test('Other failures are not reported as a quota problem', () => {
  assert.equal(quotaInfo(new Error('Connection reset')), null);
  assert.equal(quotaInfo(undefined), null);
});

test('An HTTP 429 answer counts as a limit', () => {
  assert.deepEqual(quotaInfo(new Error('HTTP 429')), { wait: '' });
  assert.equal(quotaInfo(new Error('code 14290')), null);
});
