import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Followed } from './followed.js';
import { FLAG } from './others.js';

/** A cab that drives round a circle, as the city tells it ten times a second, and the page of whoever sits in it at sixty pictures. */
function ride({ r = 30, v = 10, secs = 6, late = 50, fps = 60 } = {}) {
  const clock = { now: 1e6, frame: 1e6 }, f = new Followed(clock), car = { x: 0, z: 0, h: 0, v: 0, yaw: 0, steer: 0, accel: 0, lateral: 0, travel: 0, rpm: 0, settle() {} }, seen = [];
  f.licence = 7;
  const at = (t) => { const a = (v * t) / r; return [r * Math.sin(a), r * (1 - Math.cos(a)), a, v]; };
  for (let k = 0; k < secs * fps; k++) {
    clock.now = clock.frame = 1e6 + (k * 1000) / fps;
    if (k % Math.max(1, Math.round(fps / 10)) === 0) f.hear({ now: clock.now, cabs: [[3, 900, 900, 0, 0, 0, 0], [7, ...at((clock.now - late - 1e6) / 1000), FLAG.brake | FLAG.left, late]] });
    f.update(Math.min(0.05, 1 / fps), car), seen.push({ ...car });
  }
  return { f, car, seen, at };
}

test('the cab goes evenly where its driver is, a moment later', () => {
  const { seen } = ride(), last = seen.slice(-120);
  for (const c of last) assert.ok(Math.abs(Math.hypot(c.x, c.z - 30) - 30) < 0.3, 'on the circle');
  for (let i = 1; i < last.length; i++) { const step = Math.hypot(last[i].x - last[i - 1].x, last[i].z - last[i - 1].z); assert.ok(step > 0.1 && step < 0.24, `no jerk: ${step}`); }
});

test('the wheel and the body follow from the bend', () => {
  const { car, f } = ride();
  assert.ok(Math.abs(car.lateral - 100 / 30) < 0.5, `${car.lateral}`), assert.ok(Math.abs(car.steer - Math.atan(2.7 / 30)) < 0.03, `${car.steer}`);
  assert.deepEqual([f.blink, f.brake], [-1, 1]);
});

test('on a slow device a bend is no sharper', () => {
  const { car } = ride({ fps: 5 });
  assert.ok(Math.abs(car.steer - Math.atan(2.7 / 30)) < 0.04, `${car.steer}`), assert.ok(Math.abs(car.lateral - 100 / 30) < 0.8, `${car.lateral}`);
});

test('whoever was put somewhere else is there at once, and nobody is somewhere before the city has said so', () => {
  const clock = { now: 1e6, frame: 1e6 }, f = new Followed(clock), car = { settle() {} }, say = (t, x) => f.hear({ now: t, cabs: [[7, x, 0, 0, 0, 0, 0]] });
  assert.equal(f.update(0.016, car), false);
  assert.equal(say(1e6, 5), false, 'which cab it is has not been said');
  f.licence = 7;
  assert.equal(say(1e6, 5), true), assert.equal(say(1e6 + 100, 6), false), assert.equal(say(1e6 + 200, 500), true);
  assert.equal(f.c.x, 500);
});
