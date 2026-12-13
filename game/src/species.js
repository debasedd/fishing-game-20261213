// The twelve fish of Embermere. Each species knows where it lives (depth zone),
// which bait it cannot resist, how hard it fights and what a kilo of it is worth.
import { clamp } from './config.js';

// depth: 0 shallows, 1 mid-water, 2 deep. rarity: 0 common .. 4 legendary.
export const SPECIES = [
  { id: 'minnow',   name: 'Ember Minnow',    rarity: 0, depth: [0],    bait: { crumb: 3 },
    minKg: 0.1, maxKg: 0.4, coinsPerKg: 30,  strength: 0.25, color: '#f2a65a', belly: '#ffe3b3', pattern: 'stripe',
    blurb: 'A spark with fins. Bites anything, forgives everything.' },
  { id: 'dace',     name: 'Copper Dace',     rarity: 0, depth: [0, 1], bait: { crumb: 2, worm: 1 },
    minKg: 0.3, maxKg: 0.9, coinsPerKg: 34,  strength: 0.35, color: '#d97b4f', belly: '#f7cfa5', pattern: 'scale',
    blurb: 'Copper flanks, reed-bed manners.' },
  { id: 'perch',    name: 'Lantern Perch',   rarity: 1, depth: [0, 1], bait: { worm: 3 },
    minKg: 0.5, maxKg: 1.6, coinsPerKg: 44,  strength: 0.5,  color: '#7fb069', belly: '#e9f5c8', pattern: 'bars',
    blurb: 'Striped like lamplight through reeds.' },
  { id: 'roach',    name: 'Silver Roach',    rarity: 1, depth: [1],    bait: { crumb: 1, moth: 2 },
    minKg: 0.6, maxKg: 1.8, coinsPerKg: 46,  strength: 0.55, color: '#b8c6d9', belly: '#f4f8ff', pattern: 'scale',
    blurb: 'A coin that learned to swim.' },
  { id: 'bream',    name: 'Dusk Bream',      rarity: 1, depth: [1, 2], bait: { worm: 2 },
    minKg: 0.9, maxKg: 2.6, coinsPerKg: 48,  strength: 0.6,  color: '#8d7fb8', belly: '#ddd2f5', pattern: 'plain',
    blurb: 'Broad, slow, heavier than it looks.' },
  { id: 'pike',     name: 'Reed Pike',       rarity: 2, depth: [0, 1], bait: { moth: 3 },
    minKg: 1.4, maxKg: 4.2, coinsPerKg: 58,  strength: 0.95, color: '#4f772d', belly: '#d8e8b0', pattern: 'spots',
    blurb: 'An ambush with teeth. Let it run.' },
  { id: 'trout',    name: 'Glass Trout',     rarity: 2, depth: [1],    bait: { moth: 2, worm: 1 },
    minKg: 1.0, maxKg: 3.0, coinsPerKg: 66,  strength: 0.85, color: '#6ec1c9', belly: '#e6fbff', pattern: 'spots',
    blurb: 'Clear as cold water, quick as gossip.' },
  { id: 'catfish',  name: 'Mudbell Catfish', rarity: 2, depth: [2],    bait: { leech: 2, worm: 1 },
    minKg: 2.0, maxKg: 6.5, coinsPerKg: 52,  strength: 1.05, color: '#5c5470', belly: '#b8b0cc', pattern: 'plain',
    blurb: 'Whiskers first, opinions later.' },
  { id: 'koi',      name: 'Paper Koi',       rarity: 3, depth: [1, 2], bait: { moth: 2, leech: 1 },
    minKg: 1.6, maxKg: 4.8, coinsPerKg: 92,  strength: 0.9,  color: '#f6f1e7', belly: '#ffffff', pattern: 'patch',
    blurb: 'White as a letter never sent, marked in ember.' },
  { id: 'eel',      name: 'Chapel Eel',      rarity: 3, depth: [2],    bait: { leech: 3 },
    minKg: 1.2, maxKg: 3.8, coinsPerKg: 98,  strength: 1.15, color: '#2e4057', belly: '#8fb3c9', pattern: 'stripe',
    blurb: 'It rings no bell, but the chapel knows it.' },
  { id: 'sturgeon', name: 'Old Sturgeon',    rarity: 3, depth: [2],    bait: { leech: 2, moth: 1 },
    minKg: 4.0, maxKg: 11.0, coinsPerKg: 78, strength: 1.35, color: '#6b705c', belly: '#cfd4bd', pattern: 'plates',
    blurb: 'Older than the dock. Fights like history.' },
  { id: 'moonfish', name: 'Moonfish',        rarity: 4, depth: [1, 2], bait: { leech: 4 },
    minKg: 2.2, maxKg: 5.5, coinsPerKg: 160, strength: 1.25, color: '#e8e4ff', belly: '#ffffff', pattern: 'glow',
    blurb: 'Only after dusk. It carries its own light home.' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#c8d2dc', '#8fd18b', '#6ec1ff', '#c9a7ff', '#ffd166'];

/** Weighted pick: depth zone gates, bait tempts, spot/rod/dusk tilt the rare end. */
export function pickSpecies(rng, { spot, baitId, depth, dusk, rodTier = 0 }) {
  const weights = SPECIES.map((sp) => {
    if (!sp.depth.includes(depth)) return 0;
    if (sp.id === 'moonfish' && !dusk) return 0;
    let w = [26, 15, 7, 3, 1.1][sp.rarity];
    w *= 1 + (sp.bait[baitId] || 0) * 0.9;
    w *= 1 + (spot.rareBias + rodTier * 0.45) * sp.rarity * 0.35;
    if (dusk && sp.rarity >= 2) w *= 1.7;
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, sp) {
  const t = Math.pow(rng(), 1.6);                    // big ones stay special
  return Math.round((sp.minKg + (sp.maxKg - sp.minKg) * t) * 10) / 10;
}

export function catchValue(sp, kg) {
  const sizeBonus = 1 + clamp((kg - sp.minKg) / Math.max(0.1, sp.maxKg - sp.minKg), 0, 1) * 0.6;
  return Math.max(3, Math.round(sp.coinsPerKg * kg * sizeBonus));
}

export function makeCatch(rng, ctx) {
  const sp = pickSpecies(rng, ctx);
  const kg = rollWeight(rng, sp);
  return { species: sp, kg, value: catchValue(sp, kg) };
}
