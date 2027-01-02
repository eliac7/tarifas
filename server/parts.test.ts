import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { guarded, lately, spent, timed } from './parts';

test('what took the time since it was last asked, without what hardly took any', () => {
  lately();
  const now = performance.now();
  spent('ranks', now - 300), spent('ranks', now - 40), spent('queue', now - 1);
  assert.throws(timed('news', () => { while (performance.now() < now + 25); throw new Error('no'); }), /no/);
  const { ranks, news, ...rest } = lately();
  assert.ok(ranks >= 340 && ranks < 400 && news >= 20 && news < 80, JSON.stringify({ ranks, news }));
  assert.deepEqual([rest, lately()], [{}, {}]);
});

test('a line on its own', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let off = 0, heard = 0;
  const say = guarded((n: number) => { if (n < 0) throw new Error('no'); heard += n; }, () => off++), later = guarded(async (n: number) => { await null; if (n < 0) throw new Error('no'); heard += n; }, () => off++);
  say(1), later(1), await new Promise(setImmediate);
  assert.deepEqual([heard, off], [2, 0]);
  say(-1), assert.equal(off, 1);
  later(-1), await new Promise(setImmediate), assert.equal(off, 2);
  say(1), assert.equal(heard, 3);
});
