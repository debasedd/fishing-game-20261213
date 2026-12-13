// The logbook: every catch counted, every species remembered, and the
// end-of-evening summary that says what the day was worth.
import { QUEST } from './config.js';
import { SPECIES } from './species.js';

export function createLog() {
  return {
    catches: [],                    // { speciesId, name, kg, value, rarity }
    seen: {},                       // speciesId -> { count, bestKg }
    dayValue: 0,
    best: null,
  };
}

export function recordCatch(log, catchInfo) {
  const entry = {
    speciesId: catchInfo.species.id,
    name: catchInfo.species.name,
    kg: catchInfo.kg,
    value: catchInfo.value,
    rarity: catchInfo.species.rarity,
  };
  log.catches.push(entry);
  log.dayValue += entry.value;
  const seen = log.seen[entry.speciesId] || { count: 0, bestKg: 0 };
  seen.count += 1;
  seen.bestKg = Math.max(seen.bestKg, entry.kg);
  log.seen[entry.speciesId] = seen;
  if (!log.best || entry.value > log.best.value) log.best = entry;
  return entry;
}

export function questProgress(log) {
  return {
    fish: log.catches.length,
    fishGoal: QUEST.fish,
    value: log.dayValue,
    valueGoal: QUEST.value,
    done: log.catches.length >= QUEST.fish && log.dayValue >= QUEST.value,
  };
}

export function daySummary(log, coins) {
  const q = questProgress(log);
  const speciesFound = Object.keys(log.seen).length;
  return {
    fish: log.catches.length,
    dayValue: log.dayValue,
    coins,
    speciesFound,
    speciesTotal: SPECIES.length,
    best: log.best,
    questDone: q.done,
    verdict: q.done
      ? 'The quest is done. The lanterns approve.'
      : log.catches.length === 0
        ? 'An empty creel, but the sunset was free.'
        : 'A fair evening. The big one is still out there.',
  };
}
