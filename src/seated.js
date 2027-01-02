// The game as a follower sees it from the back seat of a streamer's cab: in a frame on their own page (app/s), at /?seat=x,z,h. Nobody drives here. The page around it has the line to the city and hands on what comes.
// This part runs before anything of the game is there. Like a first ride that is only tried (trying.js) it keeps nothing and reports nothing: whoever looks is no player, and their own game stays as it was.
import { Memory, trying } from './trying.js';

const LEVEL = 'tarifas-graphics'; // how good a picture they have chosen for this device holds here as well, but what becomes of it here is not written down
/** Between the eyes, in the cab's own space: in the back, leaning to the middle, or the seat in front would hide half the street. */
const WIDE = { eye: [-0.95, 1.25, 0.05], yaw: 0, sees: 1 }, TALL = { eye: [-0.9, 1.26, -0.03], yaw: 0.17, sees: 0.8 }; // sees: how much of what the driver sees, as in game/sight.js. yaw: a picture that is taller than wide looks a little to the left, where the driver is, or it would be full of that seat

/** Where the cab is, from the address, or null if this page is an ordinary one. */
export function seat(search = location.search) {
  const at = new URLSearchParams(search).get('seat')?.split(',').map(Number);
  return at?.length === 3 && at.every(Number.isFinite) ? { x: at[0], z: at[1], h: at[2], dial: -1 } : null;
}

export function sit(spot, w = window) {
  let level = null;
  try { level = w.localStorage.getItem(LEVEL); } catch {} // it is switched off
  trying('', w);
  const own = new Memory();
  if (level !== null) own.setItem(LEVEL, level);
  own.setItem('tarifas-last', JSON.stringify(spot)); // the cab stands there from the first picture on
  Object.defineProperty(w, 'localStorage', { configurable: true, value: own });
  w.seated = w.innerWidth < w.innerHeight ? TALL : WIDE;
  const css = w.document.createElement('style');
  // the menu of the game is open behind it, and would push the street up
  css.textContent = '#ui, #still { visibility: hidden !important } #ui * { visibility: hidden !important; pointer-events: none !important } #view { transform: none !important; cursor: grab }';
  w.document.head.append(css);
}

/** The page around us. hear: bytes of the city, or { licence, woman, meter }. Gives back how to say something to it. */
export function outside(hear, w = window) {
  const up = w.parent, from = w.location.origin;
  w.addEventListener('message', ({ source, origin, data }) => source === up && origin === from && data && hear(data));
  return (is) => up !== w && up.postMessage({ seat: is }, from);
}
