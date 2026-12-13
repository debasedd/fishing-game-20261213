// Embermere — shared tuning: spots, baits, rods, the evening clock and the quest.
// Pure data + tiny helpers, so logic-test.mjs can import this file in Node.

export const VIEW = { width: 1280, height: 800, waterY: 348 };
export const DAY_SECONDS = 210;            // one evening, 17:00 -> 20:00
export const DAY_START_HOUR = 17;
export const QUEST = { fish: 5, value: 220, label: 'Catch 5 fish worth 220 coins before dark' };
export const START_COINS = 40;

export const SPOTS = [
  { id: 'reeds',  name: 'Reed Shallows',   key: '1', depthBias: 0, rareBias: 0.0,
    blurb: 'Warm shallows. Small fish, fast bites.' },
  { id: 'dock',   name: 'Lantern Dock',    key: '2', depthBias: 1, rareBias: 0.6,
    blurb: 'Deep water under the lamps. Steady, heavier fish.' },
  { id: 'chapel', name: 'Sunken Chapel',   key: '3', depthBias: 2, rareBias: 1.4,
    blurb: 'Far, cold and quiet. Rare fish keep the bell company.' },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0,  color: '#e8d8a8', glow: 0,
    blurb: 'Free forever. Minnows approve.' },
  { id: 'worm',  name: 'Glow Worm',   price: 12, color: '#b8ff9e', glow: 1,
    blurb: 'Glows green. Perch and dusk fish notice.' },
  { id: 'moth',   name: 'Ember Moth',  price: 30, color: '#ffb35c', glow: 2,
    blurb: 'Warm wings. Draws the bold, heavy ones.' },
  { id: 'leech',  name: 'Moon Leech',  price: 55, color: '#c9a7ff', glow: 3,
    blurb: 'Pale and patient. For legends after dark.' },
];

export const RODS = [
  { id: 'willow',     name: 'Willow Rod',     price: 0,   tensionCap: 100, reelRate: 1.0,  rareBias: 0,
    blurb: 'Bends like it means it.' },
  { id: 'carbon',     name: 'Carbon Rod',     price: 90,  tensionCap: 125, reelRate: 1.15, rareBias: 0.3,
    blurb: 'Forgives a hard run. +25 line strength.' },
  { id: 'emberglass', name: 'Emberglass Rod', price: 220, tensionCap: 155, reelRate: 1.35, rareBias: 0.9,
    blurb: 'Casts farther, reels faster, hums at dusk.' },
];

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clockLabel(dayT) {
  const mins = DAY_START_HOUR * 60 + Math.min(1, Math.max(0, dayT)) * 180;
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isDusk(dayT) { return dayT >= 0.62; }   // after ~18:52 the rare bite wakes
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
