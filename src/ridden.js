// The ride from the back seat: the cab goes where the streamer drives it, past the cabs and cars that they see. seated.js has made the page ready for it, and main.js draws it as ever.
import { Followed } from './actors/followed.js';
import { Chauffeur } from './cab/chauffeur.js';
import { CARS, PLACES, unpack, unpackCabs } from './game/wire.js';
import { outside } from './seated.js';

export class Ridden {
  /** go(spot): has another part of the city loaded, and then puts the cab there. */
  constructor({ clock, licence, traffic, others, car, cabin, flash, go }) {
    Object.assign(this, { clock, licence, traffic, others, car, cabin, flash, go, woman: null, told: false });
    this.cab = new Followed(clock);
    this.driver = new Chauffeur(cabin.scene);
    this.driver.load().catch((e) => console.warn('[seated]', e.message)); // then the wheel turns by itself, and the street is there all the same
    this.say = outside((m) => this.hear(m));
    this.say('hears');
  }
  hear(m) {
    if (!(m instanceof ArrayBuffer)) return this.rides(m);
    const [what] = new Uint8Array(m, 0, 1);
    if (what === CARS) return this.traffic.hear(unpack(m));
    if (what !== PLACES) return;
    const news = unpackCabs(m);
    this.licence.hear(news);
    if (this.cab.hear(news) && Math.hypot(this.cab.c.x - this.car.x, this.cab.c.z - this.car.z) > 150) {
      const { x, z, h } = this.cab.c; // they were brought somewhere else
      void this.go({ x, z, h });
    }
  }
  /** licence: of the cab. woman: who drives it. meter: euros, or null while nobody is in it. */
  rides({ licence, woman = false, meter = null }) {
    if (licence && licence !== this.cab.licence) this.cab.licence = licence, this.cab.c = null, this.others.start(licence);
    if (woman !== this.woman) (this.woman = woman), this.cabin.dress(woman);
    if (meter !== this.meter) (this.meter = meter), this.cabin.drawMeter(meter ?? 0, this.clock.hour < 5 ? 2 : 1, meter !== null); // as in fares.js
  }
  /** Instead of Car.update: nobody here has a wheel. */
  drives(dt) {
    const { car, cab, flash } = this;
    if (!cab.update(dt, car)) return void car.settle(dt);
    if (cab.blink !== flash.side && cab.blink !== this.blinked) flash.set(cab.blink);
    this.blinked = cab.blink;
  }
  /** ready: the picture is there. */
  update(dt, ready) {
    const { car, driver } = this;
    if (this.woman !== null) driver.dress(this.woman);
    driver.update(dt, { accel: car.accel, lateral: car.lateral, seat: car.springs.seat });
    if (!ready || !this.cab.c || this.told) return;
    this.told = true;
    this.say('ready');
  }
}
