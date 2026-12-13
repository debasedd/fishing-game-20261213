// Casting: hold to charge power, release to throw. Distance picks the depth
// zone the bobber lands in; the spot shifts that zone deeper or shallower.
import { clamp } from './config.js';

export const MIN_CAST = 260;    // px from the rod tip, screen space
export const MAX_CAST = 860;

/** power 0..1 (the meter), wind -1..1 (evening breeze), rodTier 0..2. */
export function castDistance(power, wind = 0, rodTier = 0) {
  const p = clamp(power, 0, 1);
  const eased = p * p * (3 - 2 * p);                       // smoothstep: forgiving middle
  return Math.round(MIN_CAST + eased * (MAX_CAST - MIN_CAST)
    + wind * 46 + rodTier * 34);
}

/** Which depth zone a landing distance fishes, given the chosen spot. */
export function depthForDistance(distance, spot) {
  const zone = distance < 470 ? 0 : distance < 680 ? 1 : 2;
  return clamp(zone + (spot.id === 'chapel' ? 1 : spot.id === 'reeds' ? -0 : 0), 0, 2);
}

export const DEPTH_NAMES = ['Shallows', 'Mid-water', 'Deep'];
export const DEPTH_HINTS = [
  'small, fast fish',
  'the honest middle',
  'heavy and rare',
];

/** The power meter sweeps up and, if held too long, starts to wobble back. */
export function chargePower(heldSeconds) {
  const cycle = heldSeconds % 2.4;
  return cycle < 1.2 ? cycle / 1.2 : 1 - (cycle - 1.2) / 1.2;
}

/** Seconds until a bite: better bait and a matching depth bite sooner. */
export function biteDelay(rng, { baitGlow, depth, spot }) {
  const base = 3.4 - baitGlow * 0.55 - (spot.id === 'reeds' ? 0.7 : 0) + depth * 0.45;
  return Math.max(1.1, base + rng() * 2.6);
}
