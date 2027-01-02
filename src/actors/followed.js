// The cab that somebody else drives, as its passenger has it around them (src/seated.js). The city says ten times a second where it is, as for every cab (others.js); what the driver does inside follows from how it moves.
import { FLAG } from './others.js';
import { BOTH } from '../game/flow.js';
import { delay, easing, heard, settle, turn, where } from './track.js';

const BASE = 2.7; // metres between its axles: how far the front wheels are turned follows from the bend
const SLOW = 1.5; // m/s: below that a bend says nothing about the wheel, which stays as it was
const FAR = 60; // metres at once: it was put there, and did not drive
const MOST = 12; // m/s², as in cab/drive.js
const clamp = (v, most) => Math.max(-most, Math.min(most, v));

export class Followed {
  constructor(clock) {
    Object.assign(this, { clock, licence: 0, c: null, blink: 0, brake: 0 });
  }
  /** What the city has just said about all cabs: [licence, x, z, h, v, flags, age]. True if ours has been put somewhere else. */
  hear({ now, cabs }) {
    const is = this.licence && cabs.find(([licence]) => licence === this.licence);
    if (!is) return false;
    const [, x, z, h, v, flags, age] = is, t = now - age, late = delay(this.clock, t), last = this.c?.track.at(-1);
    if (last && t <= last.t) return false;
    this.brake = flags & FLAG.brake ? 1 : 0;
    this.blink = flags & FLAG.left && flags & FLAG.right ? BOTH : flags & FLAG.left ? -1 : flags & FLAG.right ? 1 : 0;
    const place = { t, x, z, h, v };
    if (!last || Math.hypot(x - last.x, z - last.z) > FAR) return (this.c = { track: [place], lag: late, late, ex: 0, ez: 0, eh: 0, x, z, h, v }), true;
    this.c.late = Math.max(late, this.c.late - 1.5);
    heard(this.c, place, this.clock.frame - this.c.lag);
    return false;
  }
  /** Puts the cab where it is now. False as long as nobody has said where. */
  update(dt, car) {
    const { c } = this;
    if (!c) return false;
    c.lag = easing(c.lag, c.late, dt);
    const was = { h: c.h, v: c.v };
    settle(c, where(c.track, this.clock.frame - c.lag), dt);
    const soft = Math.min(1, dt * 9), yaw = dt ? turn(c.h - was.h) / dt : 0, a = dt ? (c.v - was.v) / dt : 0;
    car.yaw += (yaw - car.yaw) * soft;
    if (Math.abs(c.v) > SLOW) car.steer += (clamp(Math.atan((BASE * car.yaw) / c.v), 0.6) - car.steer) * soft;
    car.accel += (clamp(a, MOST) - car.accel) * Math.min(1, dt * 6);
    car.lateral += (clamp(car.yaw * c.v, MOST) - car.lateral) * soft;
    car.travel += c.v * dt;
    car.rpm += (0.8 + (Math.abs(c.v) % 9) * 0.3 - car.rpm) * Math.min(1, dt * 4);
    Object.assign(car, { x: c.x, z: c.z, h: c.h, v: c.v });
    car.settle(dt);
    return true;
  }
}
