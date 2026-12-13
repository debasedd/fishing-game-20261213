// The reel-in: hold to gain line, but a running fish punishes a held rod.
// Tension is the whole game — read the fish, ease off on the run, press the calm.
import { clamp } from './config.js';

export function createReel(catchInfo, rod) {
  const strength = catchInfo.species.strength;
  return {
    progress: 0.12,                 // 0 = fish at the bobber, 1 = fish in hand
    tension: 18,
    tensionCap: rod.tensionCap,
    reelRate: rod.reelRate,
    strength,
    phase: 'calm',                  // 'calm' | 'run' | 'tired'
    phaseT: 1.6,                    // seconds left in this phase
    dangerT: 0,                     // time spent in the red
    slackT: 0,                      // time with a limp line
    stamina: 1,                     // drains as you gain; tired fish run less
    outcome: null,                  // 'landed' | 'snapped' | 'escaped'
    runs: 0,
  };
}

function nextPhase(state, rng) {
  if (state.phase === 'run') {
    state.phase = state.stamina < 0.35 ? 'tired' : 'calm';
    state.phaseT = state.phase === 'tired' ? 2.4 : 1.4 + rng() * 1.4;
  } else {
    const runChance = 0.55 + state.strength * 0.25 - (1 - state.stamina) * 0.35;
    if (rng() < runChance) {
      state.phase = 'run';
      state.runs++;
      state.phaseT = 0.9 + state.strength * 0.7 + rng() * 0.5;
    } else {
      state.phase = 'calm';
      state.phaseT = 1.2 + rng() * 1.2;
    }
  }
}

/** Advance the fight. holding = mouse/space held. rng only picks phase lengths. */
export function stepReel(state, { holding, dt, rng }) {
  if (state.outcome) return state;
  state.phaseT -= dt;
  if (state.phaseT <= 0) nextPhase(state, rng);
  const running = state.phase === 'run';

  if (holding) {
    const gain = (running ? 0.012 : 0.085) * state.reelRate / (0.6 + state.strength * 0.55);
    state.progress += gain * dt * 3.2;
    state.tension += (running ? 46 + state.strength * 30 : 13 + state.strength * 9) * dt;
    state.stamina = clamp(state.stamina - dt * 0.045, 0, 1);
    state.slackT = 0;
  } else {
    state.progress -= (running ? 0.05 : 0.012) * dt;
    state.tension -= 34 * dt;
    state.slackT += dt;
  }
  state.progress = clamp(state.progress, 0, 1);
  state.tension = clamp(state.tension, 0, state.tensionCap + 30);

  if (state.tension >= state.tensionCap) state.dangerT += dt;
  else state.dangerT = Math.max(0, state.dangerT - dt * 2);

  if (state.progress >= 1) state.outcome = 'landed';
  else if (state.dangerT > 0.55) state.outcome = 'snapped';
  else if (state.slackT > 4.5 && state.progress <= 0.02) state.outcome = 'escaped';
  return state;
}

export function tensionZone(state) {
  const t = state.tension / state.tensionCap;
  return t < 0.55 ? 'safe' : t < 0.85 ? 'straining' : 'danger';
}
