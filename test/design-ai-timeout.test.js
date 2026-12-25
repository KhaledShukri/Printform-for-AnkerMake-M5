import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { designRequest } from '../src/design-ai-client.js';

test('a connection that arrives after the timeout is closed and never sends the prompt', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    let release, predicted = 0, closed = 0;
    const connect = () => new Promise(resolve => { release = () => resolve({ predict: async () => { predicted++; return { data: [{}] }; }, close: () => { closed++; } }); });
    const pending = designRequest('https://example.hf.space', '/design', { prompt: 'a ball', mode: 'x' }, fetch, connect);
    const outcome = assert.rejects(pending, /timeout/);
    mock.timers.tick(360001);
    await outcome;
    release();                       // the slow connection finally arrives
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(predicted, 0);
    assert.equal(closed, 1);
  } finally { mock.timers.reset(); }
});
