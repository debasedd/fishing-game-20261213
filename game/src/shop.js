// The tackle shop: sell the day's catch automatically, spend coins on bait
// that tempts better fish and rods that forgive a harder fight.
import { BAITS, RODS } from './config.js';

export function createTackle(coins) {
  return {
    coins,
    baitStock: { crumb: Infinity, worm: 3, moth: 1, leech: 0 },
    baitId: 'worm',
    rodTier: 0,
  };
}

export function baitById(id) { return BAITS.find((b) => b.id === id); }
export function rodOf(tackle) { return RODS[tackle.rodTier]; }
export function nextRod(tackle) { return RODS[tackle.rodTier + 1] || null; }

/** Buy one bait. Returns { ok, reason } and only mutates on success. */
export function buyBait(tackle, baitId) {
  const bait = baitById(baitId);
  if (!bait || bait.price === 0) return { ok: false, reason: 'Bread crumbs are free.' };
  if (tackle.coins < bait.price) return { ok: false, reason: `Need ${bait.price} coins.` };
  tackle.coins -= bait.price;
  tackle.baitStock[baitId] += 1;
  return { ok: true, reason: `${bait.name} added.` };
}

export function buyRod(tackle) {
  const rod = nextRod(tackle);
  if (!rod) return { ok: false, reason: 'Already the finest rod on the lake.' };
  if (tackle.coins < rod.price) return { ok: false, reason: `Need ${rod.price} coins.` };
  tackle.coins -= rod.price;
  tackle.rodTier += 1;
  return { ok: true, reason: `${rod.name} in hand.` };
}

/** Spend one bait on a cast; falls back to crumbs when the pouch is empty. */
export function spendBait(tackle) {
  if (tackle.baitStock[tackle.baitId] > 0) {
    if (tackle.baitStock[tackle.baitId] !== Infinity) tackle.baitStock[tackle.baitId] -= 1;
    return tackle.baitId;
  }
  tackle.baitId = 'crumb';
  return 'crumb';
}

export function cycleBait(tackle, dir = 1) {
  const ids = BAITS.map((b) => b.id);
  let i = ids.indexOf(tackle.baitId);
  for (let n = 0; n < ids.length; n++) {
    i = (i + dir + ids.length) % ids.length;
    if (tackle.baitStock[ids[i]] > 0) { tackle.baitId = ids[i]; return ids[i]; }
  }
  tackle.baitId = 'crumb';
  return 'crumb';
}
