// Logic tests for Embermere's pure modules: cast, species, reel fight,
// shop, logbook and the evening clock. Run: node logic-test.mjs
import assert from 'node:assert/strict';
import { SPOTS, BAITS, RODS, makeRng, clockLabel, isDusk, QUEST } from './game/src/config.js';
import { SPECIES, pickSpecies, rollWeight, catchValue, makeCatch } from './game/src/species.js';
import { castDistance, depthForDistance, chargePower, biteDelay } from './game/src/cast.js';
import { createReel, stepReel, tensionZone } from './game/src/reel.js';
import { createTackle, buyBait, buyRod, spendBait, cycleBait } from './game/src/shop.js';
import { createLog, recordCatch, questProgress, daySummary } from './game/src/logbook.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log(`ok ${passed} - ${name}`); };

// cast power -> distance -> depth zone
check('cast distance grows with power and rod tier', () => {
  assert.ok(castDistance(0.9) > castDistance(0.5));
  assert.ok(castDistance(0.5) > castDistance(0.1));
  assert.ok(castDistance(0.5, 0, 2) > castDistance(0.5, 0, 0));
  assert.ok(castDistance(0.5, 1) > castDistance(0.5, -1));
  assert.equal(castDistance(2), castDistance(1)); // clamped
});
check('depth zones follow distance and spot', () => {
  assert.equal(depthForDistance(300, SPOTS[0]), 0);
  assert.equal(depthForDistance(560, SPOTS[1]), 1);
  assert.equal(depthForDistance(800, SPOTS[1]), 2);
  assert.equal(depthForDistance(560, SPOTS[2]), 2); // chapel fishes deeper
});
check('power meter sweeps up then wobbles back', () => {
  assert.equal(chargePower(0), 0);
  assert.ok(Math.abs(chargePower(1.2) - 1) < 1e-9);
  assert.ok(chargePower(1.8) < 0.6 && chargePower(1.8) > 0.4);
});
check('better bait bites sooner', () => {
  const rng = makeRng(7);
  const slow = biteDelay(rng, { baitGlow: 0, depth: 2, spot: SPOTS[2] });
  const fast = biteDelay(makeRng(7), { baitGlow: 3, depth: 0, spot: SPOTS[0] });
  assert.ok(fast < slow);
});

// species picking respects depth, bait and dusk
check('species only come from their depth zone', () => {
  const rng = makeRng(42);
  for (let i = 0; i < 400; i++) {
    const sp = pickSpecies(rng, { spot: SPOTS[0], baitId: 'crumb', depth: 0, dusk: false });
    assert.ok(sp.depth.includes(0), sp.id);
    assert.notEqual(sp.id, 'moonfish');
  }
});
check('moonfish only after dusk, and leech tempts it', () => {
  let moon = 0;
  const rng = makeRng(99);
  for (let i = 0; i < 3000; i++) {
    const sp = pickSpecies(rng, { spot: SPOTS[2], baitId: 'leech', depth: 2, dusk: true, rodTier: 2 });
    if (sp.id === 'moonfish') moon++;
  }
  assert.ok(moon > 10, `moonfish seen ${moon}`);
});
check('weight and value scale with the fish', () => {
  const rng = makeRng(3);
  for (const sp of SPECIES) {
    const kg = rollWeight(rng, sp);
    assert.ok(kg >= sp.minKg - 0.05 && kg <= sp.maxKg + 0.05);
    assert.ok(catchValue(sp, sp.maxKg) > catchValue(sp, sp.minKg));
  }
  const c = makeCatch(makeRng(5), { spot: SPOTS[1], baitId: 'worm', depth: 1, dusk: false });
  assert.ok(c.value >= 3 && c.kg > 0);
});

// the reel fight: reading the fish wins, mashing snaps, idling escapes
function fight(strategy, strength = 0.9, seed = 11) {
  const sp = { ...SPECIES[5], strength };
  const state = createReel({ species: sp, kg: 2 }, RODS[0]);
  const rng = makeRng(seed);
  for (let t = 0; t < 90 && !state.outcome; t += 1 / 60) {
    stepReel(state, { holding: strategy(state), dt: 1 / 60, rng });
  }
  return state;
}
check('easing off on the run lands the fish', () => {
  const s = fight((st) => st.phase !== 'run' && st.tension < 82);
  assert.equal(s.outcome, 'landed');
});
check('holding through every run snaps the line', () => {
  const s = fight(() => true, 1.2);
  assert.equal(s.outcome, 'snapped');
});
check('never reeling lets it escape', () => {
  const s = fight(() => false, 0.6);
  assert.equal(s.outcome, 'escaped');
});
check('tension zones read safe / straining / danger', () => {
  const s = createReel({ species: SPECIES[0], kg: 0.2 }, RODS[0]);
  s.tension = 20; assert.equal(tensionZone(s), 'safe');
  s.tension = 70; assert.equal(tensionZone(s), 'straining');
  s.tension = 95; assert.equal(tensionZone(s), 'danger');
  assert.ok(RODS[2].tensionCap > RODS[0].tensionCap);
});

// shop: coins, stock, rod ladder, bait fallback
check('buying bait spends coins and stocks the pouch', () => {
  const tk = createTackle(100);
  assert.equal(buyBait(tk, 'leech').ok, true);
  assert.equal(tk.coins, 45);
  assert.equal(tk.baitStock.leech, 1);
  assert.equal(buyBait(tk, 'leech').ok, false); // cannot afford a second
  assert.equal(tk.coins, 45);
  assert.equal(buyBait(tk, 'crumb').ok, false); // crumbs are free
});
check('rod ladder upgrades once per purchase', () => {
  const tk = createTackle(400);
  assert.equal(buyRod(tk).ok, true);
  assert.equal(tk.rodTier, 1);
  assert.equal(buyRod(tk).ok, true);
  assert.equal(tk.rodTier, 2);
  assert.equal(buyRod(tk).ok, false);
});
check('spending bait falls back to crumbs when empty', () => {
  const tk = createTackle(0);
  tk.baitId = 'leech'; tk.baitStock.leech = 0;
  assert.equal(spendBait(tk), 'crumb');
  tk.baitId = 'worm';
  const before = tk.baitStock.worm;
  assert.equal(spendBait(tk), 'worm');
  assert.equal(tk.baitStock.worm, before - 1);
  const cycled = cycleBait(tk, 1);
  assert.ok(BAITS.some((b) => b.id === cycled));
  assert.equal(tk.baitId, cycled);
});

// logbook: counting, day worth, quest, summary
check('catches are counted and the day is valued', () => {
  const log = createLog();
  recordCatch(log, { species: SPECIES[2], kg: 1.2, value: 58 });
  recordCatch(log, { species: SPECIES[2], kg: 1.5, value: 74 });
  recordCatch(log, { species: SPECIES[8], kg: 3.4, value: 358 });
  assert.equal(log.catches.length, 3);
  assert.equal(log.dayValue, 490);
  assert.equal(log.seen.perch.count, 2);
  assert.equal(log.seen.perch.bestKg, 1.5);
  assert.equal(log.best.name, 'Paper Koi');
  const s = daySummary(log, 200);
  assert.equal(s.speciesFound, 2);
  assert.equal(s.speciesTotal, SPECIES.length);
});
check('quest needs both fish count and value', () => {
  const log = createLog();
  for (let i = 0; i < QUEST.fish; i++) {
    recordCatch(log, { species: SPECIES[0], kg: 0.2, value: 10 });
  }
  assert.equal(questProgress(log).done, false); // 5 fish but only 50 coins
  recordCatch(log, { species: SPECIES[8], kg: 3, value: 300 });
  assert.equal(questProgress(log).done, true);
});

// the evening clock
check('clock runs 17:00 to 20:00 and dusk falls late', () => {
  assert.equal(clockLabel(0), '17:00');
  assert.equal(clockLabel(0.5), '18:30');
  assert.equal(clockLabel(1), '20:00');
  assert.equal(isDusk(0.3), false);
  assert.equal(isDusk(0.8), true);
});

console.log(`\n${passed} logic checks passed`);
