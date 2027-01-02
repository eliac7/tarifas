import test from 'node:test';
import assert from 'node:assert/strict';
import { move, pose } from './pose.js';

test('links and saved views use metres and clockwise degrees', () => {
  const view = { x: -7785, z: 3718, h: 86, yaw: 142, pitch: -25 };
  assert.deepEqual(pose(Object.fromEntries(new URLSearchParams(view))), view);
  assert.deepEqual(pose(view), view);
  assert.deepEqual(pose({ x: 0, z: 0, yaw: -90, pitch: -105, h: -2 }), { x: 0, z: 0, yaw: 270, pitch: -90, h: 1.5 });
  for (const x of [undefined, '', null, 'NaN', 'Infinity']) assert.equal(pose({ x, z: 1 }), null);
});

test('movement is normalized, frame independent and relative to heading', () => {
  const at = (codes, yaw, frames) => {
    const p = { x: 0, y: 0, z: 0 };
    for (let n = 0; n < frames; n++) move(p, new Set(codes), yaw, 20 / frames);
    return p;
  };
  assert.deepEqual(at(['KeyW'], 0, 1), { x: 0, y: 0, z: -20 });
  assert.equal(at(['KeyW'], 90, 1).x, 20);
  assert.equal(at(['KeyD'], 0, 1).x, 20);
  for (const frames of [30, 60, 120]) {
    const { x, y, z } = at(['KeyW', 'KeyA', 'Space'], 37, frames);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 20) < 1e-8);
  }
});
