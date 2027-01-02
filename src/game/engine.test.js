// The engine: how high it hums, and how loud.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Engine, heard } from './engine.js';

test('it idles at 27 beats a second, climbs little when it is driven, and the finer cab is quieter', () => {
  const node = () => ({ gain: {}, frequency: {}, Q: {}, connect: (to) => to, start() {}, setPeriodicWave() {} });
  const e = new Engine({ createGain: node, createBiquadFilter: node, createOscillator: node, createPeriodicWave: node }, node()), set = (p, v) => (p.value = v);
  const drives = (rpm, gas, more) => e.update(set, { rpm, tune: { noise: 1 }, ...more }, gas);
  drives(0.82, 0);
  assert.equal(Math.round(e.o.frequency.value), 27);
  drives(3.12, 1);
  const loud = e.loud.gain.value;
  assert.ok(heard(3.12) > 1.9 && heard(3.12) < 2.1, 'twice the usual turns, and a quarter higher');
  drives(3.12, 1, { tune: { noise: 0.72 } });
  assert.ok(e.loud.gain.value < loud);
  drives(0, 0, { dry: true });
  assert.equal(e.loud.gain.value, 0, 'without petrol it is silent');
  assert.ok(heard(4.5, true) / heard(2.7, true) > 1.3 && heard(4.5) / heard(2.7) < 1.25, 'whoever changes gears hears that they have');
});

test('a phone gets the recording in place of the hum, and the hum for as long as it is not there', async () => {
  const made = [], node = (kind) => () => { const n = { kind, gain: {}, frequency: {}, Q: {}, playbackRate: {}, connect: (to) => to, start() {}, setPeriodicWave() {} }; return made.push(n), n; };
  const A = { createGain: node('gain'), createBiquadFilter: node('filter'), createOscillator: node('hum'), createBufferSource: node('tape'), createPeriodicWave() {}, decodeAudioData: async () => ({}) };
  const set = (p, v) => (p.value = v), drives = (e, rpm, more) => e.update(set, { rpm, tune: { noise: 1 }, ...more }, 0.5), was = globalThis.fetch;
  try {
    globalThis.fetch = async () => { throw new Error('no line'); };
    const without = new Engine(A, {}, true);
    await new Promise((r) => setTimeout(r, 30));
    drives(without, 0.82);
    assert.ok(without.loud.gain.value > 0 && !without.takes, 'it did not come');
    globalThis.fetch = async () => new Response(new Uint8Array(8));
    new Engine(A, {});
    const e = new Engine(A, {}, true);
    drives(e, 0.82);
    assert.ok(e.loud.gain.value > 0);
    for (let i = 0; i < 50 && !e.takes; i++) await new Promise((r) => setTimeout(r, 10));
    assert.equal(made.filter((n) => n.kind === 'tape').length, 2, 'and a computer has none');
    drives(e, 0.82);
    const { idle, pull, loud } = e.takes;
    assert.ok(e.loud.gain.value === 0 && loud.gain.value > 0 && idle.gain.value === 1 && pull.gain.value === 0 && idle.rate.value === 1);
    drives(e, 2.6);
    assert.ok(idle.gain.value < 0.01 && pull.gain.value === 1 && pull.rate.value > 0.9 && pull.rate.value < 1.2);
    drives(e, 0, { dry: true });
    assert.equal(loud.gain.value, 0, 'without petrol it is silent');
  } finally {
    globalThis.fetch = was;
  }
});
