// The engine as heard inside the cab: a boring diesel, which hums low and evenly however hard it is driven.
import { whole } from '../files.js';

const FIRES = 1000 / 30; // rpm is in thousands: so often a second one of the four cylinders fires
const HUM = [0, 1, 0.5, 0.2, 0.07]; // the firing and its first few harmonics. More of them, anything between them, or a distortion, and it is a motorbike
/** The speaker of a phone plays next to nothing below 400 Hz, and there the hum above ends: on 2 Jan 2027 a driver wrote that the car of an iPhone makes no sound. More harmonics on top sounded like a UFO, and a rustle at every firing was no better,
    so a phone gets something like a recording in place of the hum (made with ElevenLabs, tools/engine-sound.py; the owner chose it): a modern diesel that idles and one that pulls, of which more comes in as the engine turns faster. */
const FILE = new URL('./engine.mp3', import.meta.url);
export const PIECES = { idle: [0.2, 3.8], pull: [4.2, 7.8] }; // seconds
const TURNS = { idle: 0.82, pull: 1.8 }; // thousand turns at which each is played as it was recorded
const TAKE = 0.35; // how loud
const USUAL = 1.56; // thousand turns
const SLOWLY = 0.3; // seconds: a heavy engine takes its time
const BY_HAND = { climbs: 0.6, slowly: 0.12 }; // whoever changes gears hears by the engine when it is time to

/** How fast it sounds: above the usual the pitch climbs far less than the engine does, or it whines like a turbo. */
export const heard = (rpm, manual) => (rpm < USUAL ? rpm : USUAL * (rpm / USUAL) ** (manual ? BY_HAND.climbs : 0.35));

export class Engine {
  /** phone: it is to be heard from a speaker that small. */
  constructor(A, out, phone = false) {
    const filter = (type, f, q, gain = 0) => { const b = A.createBiquadFilter(); (b.type = type), (b.frequency.value = f), (b.Q.value = q), (b.gain.value = gain); return b; };
    this.o = A.createOscillator();
    this.o.setPeriodicWave(A.createPeriodicWave(new Float32Array(HUM.length), Float32Array.from(HUM)));
    this.o.frequency.value = FIRES; // or it comes down from 440 Hz when somebody starts it
    this.all = A.createGain(); // whichever of the two it is
    this.all.connect(out);
    this.loud = A.createGain();
    this.loud.gain.value = 0;
    this.low = filter('lowpass', 700, 0.5);
    this.o.connect(this.low).connect(filter('highpass', 50, 1)).connect(filter('peaking', 200, 0.6, 6)).connect(this.loud).connect(this.all); // what a laptop or a phone plays begins at about 200 Hz
    this.o.start();
    if (phone) this.tape(A);
  }
  /** Fetched when the shift starts. Until it is there, or if it doesn't come, the hum goes on. */
  async tape(A) {
    try {
      const clip = await A.decodeAudioData(await (await whole(FILE)).arrayBuffer());
      const piece = (name) => {
        const s = A.createBufferSource(), g = A.createGain(), [from, to] = PIECES[name];
        Object.assign(s, { buffer: clip, loop: true, loopStart: from, loopEnd: to });
        g.gain.value = 0;
        s.connect(g).connect(this.takes.loud);
        s.start(0, from);
        return { rate: s.playbackRate, gain: g.gain, turns: TURNS[name] };
      };
      const loud = A.createGain();
      loud.gain.value = 0;
      loud.connect(this.all);
      this.takes = { loud };
      Object.assign(this.takes, { idle: piece('idle'), pull: piece('pull') });
    } catch {
      this.takes = null;
    }
  }
  /** set: how a value gets where it should be, and how slowly. gas: 0 to 1. Of the cab it needs: rpm, in thousands; manual: whether the driver changes gears; dry, stalled: without petrol, or when it has died, it is silent; and of its tune how much of it comes in. */
  update(set, { rpm, manual, dry, stalled, tune: { noise } }, gas) {
    const turns = heard(rpm, manual), slowly = manual ? BY_HAND.slowly : SLOWLY, loud = dry || stalled ? 0 : (0.42 + 0.14 * gas + 0.06 * rpm) * noise, T = this.takes;
    set(this.o.frequency, turns * FIRES, slowly);
    set(this.loud.gain, T ? 0 : loud * 0.07);
    set(this.low.frequency, (650 + rpm * 60 + gas * 150) * noise);
    if (!T) return;
    set(T.loud.gain, loud * TAKE);
    const much = Math.min(1, Math.max(0, (turns - 0.9) / 0.6)) * (Math.PI / 2);
    for (const [p, share] of [[T.idle, Math.cos(much)], [T.pull, Math.sin(much)]]) set(p.gain, share, slowly), set(p.rate, turns / p.turns, slowly);
  }
}
