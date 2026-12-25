import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
test('CSP connect-src allows both local helpers (photo 7861, AI design 7862)', () => {
  const csp = readFileSync(new URL('../dist/_headers', import.meta.url), 'utf8').split('\n').find(l => l.includes('Content-Security-Policy'));
  const connect = csp.match(/connect-src ([^;]*)/)[1].split(' ');
  assert(connect.includes('http://127.0.0.1:7861'));
  assert(connect.includes('http://127.0.0.1:7862'));
  assert(connect.includes('http://127.0.0.1:8765'));   // the print helper, used by the public site
});
