// Whoever drives, as a follower on the back seat sees them (src/seated.js): one man and one woman. A passenger's body (passenger.js) without its arms and legs, for the cabin has those of the driver already.
import { COAT, SHIRT } from './fur.js';
import { Passenger } from './passenger.js';
import { C } from './shapes.js';

const AT = [-0.262, 1.222, -0.37]; // between their eyes
/** Where they look: the road, the mirror in the middle, where they meet the follower's eyes, and the window beside them. */
const SIGHTS = { road: [0.02, -0.03], window: [-0.6, -0.05], across: [0.42, -0.02], driver: [0.5, 0.13], lap: [0.15, -0.3] };

/** As in LOOKS of guests.js. The sleeves are the ones that the driver sees on the wheel, so the rest of the cloth has their colour. */
export const DRIVERS = {
  man: {
    look: { top: C(SHIRT), legs: C(0x23262c), hair: C(0x4b433c), skin: C(0xc99370), size: 1, kind: [1.05, 0, 0, 0] },
    who: {
      shape: { woman: -1, oldMan: 0.4, aged: 0.35, heavy: 0.35, fat: 0.3, neckDouble: 0.2, square: 0.4, hump: 0.45, noseLong: 0.3, noseBig: 0.4, noseWide: 0.2, cheekBones: 0.4, cheeks: 0.2, jaw: 0.4, chinWide: 0.3, eyesBig: 0.1, browsUp: 0.1, browsOut: 0.3, mouthWide: 0.3, ears: 0.5, eyeBags: 0.4, eyeFold: 0.3, lips: -0.2 },
      age: 0.5, woman: false, hair: 'under', recede: 0.35, bald: 0, beard: 0.5, wear: 'jumper', scarf: null, under: C(0xd9dde2), eyes: [0.06, 0.03, 0.014], glasses: null, makeup: 0, lipstick: null, brows: 1, seed: 11.3,
      tash: 'short', comb: { thick: 0.014, front: 0.008, wide: 0.0048, n: 270 }, wears: [], smile: 0.1, armless: true,
    },
  },
  woman: {
    look: { top: C(COAT), legs: C(0x23262c), hair: C(0x2f1a10), skin: C(0xd9a582), size: 0.97, kind: [0.9, 1, 0, 0] },
    who: {
      shape: { woman: 1, oldWoman: 0.15, aged: 0.15, thin: 0.1, round: 0.25, lips: 0.4, mouthWide: 0.35, cheekBones: 0.7, cheeks: 0.1, noseLong: 0.15, noseTip: 0.3, hump: 0.1, eyesBig: 0.5, eyesTilt: 0.35, browsUp: 0.5, browsTilt: 0.2, chinWide: -0.1, jaw: -0.05 },
      age: 0.22, woman: true, hair: 'under', recede: 0, bald: 0, beard: 0, wear: 'coat', scarf: null, under: C(0x1b1a20), eyes: [0.075, 0.045, 0.02], glasses: null, makeup: 0.9, lipstick: C(0x9c2f3c), brows: 1, seed: 16.8,
      waves: { n: 210, long: 0.17 }, wears: [], smile: 0.2, wide: 0.15, armless: true,
    },
  },
};

export class Chauffeur extends Passenger {
  constructor(cabin) {
    super(cabin);
    this.mesh.name = 'chauffeur';
    this.mesh.visible = false; // nobody yet
    this.back = { at: AT, sights: SIGHTS };
    this.sits(false);
  }
  /** woman: as in game/driver.js. */
  dress(woman) {
    const { look, who } = DRIVERS[woman ? 'woman' : 'man'];
    return (this.looks ??= {})[woman] ??= { ...look, who }, this.seat(this.looks[woman], true);
  }
}
