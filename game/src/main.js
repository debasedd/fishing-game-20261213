// Embermere — one evening's fishing. State machine: title -> aim -> charge ->
// cast -> wait for the bite -> strike -> reel against the tension -> catch
// card + logbook -> shop -> the evening counted. Deterministic ?shot= states
// stage the same real game for screenshots.
import { VIEW, SPOTS, START_COINS, DAY_SECONDS, makeRng, clamp, lerp, isDusk } from './config.js';
import { SPECIES, makeCatch } from './species.js';
import { castDistance, depthForDistance, chargePower, biteDelay, DEPTH_NAMES } from './cast.js';
import { createReel, stepReel } from './reel.js';
import { createTackle, buyBait, buyRod, spendBait, cycleBait, baitById, rodOf } from './shop.js';
import { createLog, recordCatch, questProgress } from './logbook.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawScene, rodTip, bobberXForDistance } from './render.js';
import {
  drawHud, drawPowerMeter, drawReelMeters, drawBiteMark, drawCatchCard,
  drawLogbook, drawShop, drawTitle, drawSummary, drawPaused,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);
const rng = makeRng(seed * 7919 + 13);
const sound = new SoundBank();

const g = {
  phase: 'title', overlay: null, paused: false,
  dayT: 0.04, spot: SPOTS[1], wind: 0, windT: 14,
  tackle: createTackle(START_COINS), log: createLog(),
  power: 0, chargeT: 0, rodBend: 0, rodTier: 0,
  bobber: null, lineTo: null, heroFish: null, catchInfo: null, reel: null,
  baitColor: '#b8ff9e', baitGlow: 1, depth: 1,
  waitT: 0, biteAt: 0, nibbleAt: 0, biteWindow: 0, biteFlash: 0,
  flyT: 0, flyFrom: null, flyTo: null,
  ambient: [], particles: [], ripples: [],
  prompt: '', toast: '', toastT: 0, newSpecies: false,
  reelClickT: 0, dayOver: false, questToasted: false,
};
window.__embermere = g;

function spawnAmbient() {
  g.ambient = [];
  for (let i = 0; i < 10; i++) {
    const sp = SPECIES[Math.floor(rng() * 8)];
    g.ambient.push({
      sp, x: 380 + rng() * 830, y: VIEW.waterY + 70 + rng() * 330,
      len: 52 + rng() * 74, dir: rng() < 0.5 ? -1 : 1,
      speed: 9 + rng() * 20, phase: rng() * 9,
    });
  }
}
spawnAmbient();

function toast(msg, secs = 2.2) { g.toast = msg; g.toastT = secs; }

function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (rng() - 0.5) * 190 * power, vy: -(60 + rng() * 190) * power,
      size: 1.6 + rng() * 3.2, life: 0.55 + rng() * 0.5,
    });
  }
  g.ripples.push({ x, y: y + 3, r: 12, alpha: 0.85 });
  g.ripples.push({ x, y: y + 5, r: 4, alpha: 0.7 });
}

function setPrompt() {
  g.prompt = {
    title: '', aim: `Hold to cast into ${g.spot.name} — ${g.spot.blurb}`,
    charge: '', flying: '', wait: 'Watch the bobber… nibbles lie, the ! does not.',
    bite: '', reel: '', catch: 'Press SPACE to cast again · B logbook · S shop',
    summary: '',
  }[g.phase] || '';
}

function toAim() {
  g.phase = 'aim'; g.bobber = null; g.lineTo = null; g.heroFish = null;
  g.reel = null; g.rodBend = 0; g.biteFlash = 0;
  if (g.dayOver) { g.phase = 'summary'; }
  setPrompt();
}

function startCast() {
  const baitId = spendBait(g.tackle);
  const bait = baitById(baitId);
  g.baitColor = bait.color; g.baitGlow = bait.glow;
  const distance = castDistance(g.power, g.wind, g.tackle.rodTier);
  g.depth = depthForDistance(distance, g.spot);
  const tip = rodTip(g);
  g.flyFrom = { x: tip.x, y: tip.y };
  g.flyTo = { x: bobberXForDistance(distance), y: VIEW.waterY };
  g.flyT = 0;
  g.bobber = { x: tip.x, y: tip.y, visible: true };
  g.phase = 'flying';
  sound.cast();
  setPrompt();
}

function landBobber() {
  g.phase = 'wait';
  g.bobber = { x: g.flyTo.x, y: VIEW.waterY, visible: true };
  g.lineTo = { x: g.bobber.x, y: g.bobber.y - 10 };
  splash(g.bobber.x, VIEW.waterY, 18, 0.9);
  sound.splash();
  const bait = baitById(g.tackle.baitId);
  g.biteAt = biteDelay(rng, { baitGlow: bait.glow, depth: g.depth, spot: g.spot });
  g.nibbleAt = g.biteAt * (0.35 + rng() * 0.3);
  g.waitT = 0;
  g.catchInfo = makeCatch(rng, {
    spot: g.spot, baitId: g.tackle.baitId, depth: g.depth,
    dusk: isDusk(g.dayT), rodTier: g.tackle.rodTier,
  });
  const sp = g.catchInfo.species;
  g.heroFish = {
    sp, x: g.bobber.x + 260, y: VIEW.waterY + 150 + g.depth * 70,
    len: 74 + g.catchInfo.kg * 26, dir: -1, thrash: 7, angle: 0,
  };
  toast(`${DEPTH_NAMES[g.depth]} — ${g.spot.name}`, 1.6);
  setPrompt();
}

function hookFish() {
  g.phase = 'reel';
  g.biteFlash = 0;
  g.reel = createReel(g.catchInfo, rodOf(g.tackle));
  g.bobber.visible = false;
  splash(g.heroFish.x, VIEW.waterY, 26, 1.25);
  sound.hook(); sound.splash(true);
  setPrompt();
}

function landCatch() {
  const wasNew = !g.log.seen[g.catchInfo.species.id];
  g.newSpecies = wasNew;
  recordCatch(g.log, g.catchInfo);
  g.tackle.coins += g.catchInfo.value;
  g.phase = 'catch';
  g.lineTo = null; g.heroFish = null; g.rodBend = 0.15;
  sound.catchJingle(g.catchInfo.species.rarity);
  if (questProgress(g.log).done && !g.questToasted) {
    g.questToasted = true;
    setTimeout(() => { toast('QUEST DONE — 5 fish, 220 coins!', 3.2); sound.questDone(); }, 650);
  }
  setPrompt();
}

function loseFish(kind) {
  if (kind === 'snapped') { toast('THE LINE SNAPS!', 2.4); sound.snap(); }
  else if (kind === 'escaped') { toast('It slips the hook…', 2.4); sound.escape(); }
  else if (kind === 'stolen') { toast('Too slow — bait stolen!', 2.4); sound.escape(); }
  else { toast('Too eager — you scared it off.', 2.4); sound.escape(); }
  if (g.heroFish) splash(g.heroFish.x, VIEW.waterY, 20, 1.1);
  toAim();
}

function restart() {
  g.dayT = 0.04; g.dayOver = false; g.questToasted = false;
  g.tackle = createTackle(START_COINS);
  g.log = createLog(); g.overlay = null; g.paused = false;
  g.rodTier = 0; g.wind = 0;
  spawnAmbient();
  toAim();
  toast('A new evening on Embermere', 2.2);
}

function buyFromShop(index) {
  const result = index < 3
    ? buyBait(g.tackle, ['worm', 'moth', 'leech'][index])
    : buyRod(g.tackle);
  g.rodTier = g.tackle.rodTier;
  toast(result.reason, 1.8);
  result.ok ? sound.buy() : sound.denied();
}

const input = new Input(canvas, (cmd) => {
  if (shot) return;
  sound.ensure();
  if (cmd === 'm') { sound.muted = !sound.muted; toast(sound.muted ? 'Muted' : 'Sound on', 1.2); return; }
  if (cmd === 'p' && g.phase !== 'title') { g.paused = !g.paused; return; }
  if (g.paused) return;
  if (cmd === 'r') { restart(); return; }
  if (g.overlay) {
    if (cmd === 'escape' || cmd === 'b' || cmd === 's') { g.overlay = null; return; }
    if (g.overlay === 'shop' && ['1', '2', '3', '4'].includes(cmd)) buyFromShop(Number(cmd) - 1);
    if (cmd === 'hold-start' && g.overlay === 'shop') {
      const row = Math.floor((input.mouse.y - 226) / 92);
      if (input.mouse.x > 318 && input.mouse.x < 962 && row >= 0 && row < 4) buyFromShop(row);
    }
    return;
  }
  if (cmd === 'b' && g.phase !== 'title') { g.overlay = 'logbook'; return; }
  if (cmd === 's' && ['aim', 'catch'].includes(g.phase)) { g.overlay = 'shop'; return; }
  if (['1', '2', '3'].includes(cmd) && g.phase === 'aim') {
    g.spot = SPOTS[Number(cmd) - 1]; setPrompt(); return;
  }
  if ((cmd === 'q' || cmd === 'e') && g.phase === 'aim') {
    cycleBait(g.tackle, cmd === 'q' ? -1 : 1); return;
  }
  if (cmd === 'hold-start') {
    // clicking a spot tab in aim chooses the spot instead of casting
    if (g.phase === 'aim' && input.mouse.y > 92 && input.mouse.y < 136 && input.mouse.x < 604) {
      const i = Math.floor((input.mouse.x - 16) / 196);
      if (SPOTS[i]) { g.spot = SPOTS[i]; setPrompt(); }
      return;
    }
    if (g.phase === 'title') { g.phase = 'aim'; setPrompt(); }
    else if (g.phase === 'aim') { g.phase = 'charge'; g.chargeT = 0; setPrompt(); }
    else if (g.phase === 'bite') hookFish();
    else if (g.phase === 'wait') loseFish('scared');
    else if (g.phase === 'catch') toAim();
    else if (g.phase === 'summary') restart();
  }
  if (cmd === 'hold-end' && g.phase === 'charge') startCast();
});

function update(dt, t) {
  if (g.toastT > 0) g.toastT -= dt;
  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 350) f.dir = 1;
  }
  g.particles = g.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  g.ripples = g.ripples.filter((r) => (r.alpha -= dt * 0.55) > 0);
  for (const r of g.ripples) r.r += dt * 64;
  if (g.paused || g.overlay || shot) return;

  if (!['title', 'summary'].includes(g.phase)) {
    g.dayT = clamp(g.dayT + dt / DAY_SECONDS, 0, 1);
    if (g.dayT >= 1 && !g.dayOver) {
      g.dayOver = true;
      toast('Dark. The lanterns take over.', 3);
      if (['aim', 'catch', 'wait'].includes(g.phase)) { g.phase = 'summary'; setPrompt(); }
    }
    g.windT -= dt;
    if (g.windT <= 0) {
      g.windT = 16 + rng() * 14;
      g.wind = rng() < 0.4 ? 0 : rng() < 0.5 ? -1 : 1;
      if (g.wind !== 0) toast(g.wind > 0 ? 'A breeze picks up →' : '← A breeze picks up', 1.8);
    }
  }

  if (g.phase === 'charge') {
    g.chargeT += dt;
    g.power = chargePower(g.chargeT);
    g.rodBend = g.power * 0.72;
  } else if (g.phase === 'flying') {
    g.flyT += dt / 0.78;
    const k = clamp(g.flyT, 0, 1);
    g.bobber.x = lerp(g.flyFrom.x, g.flyTo.x, k);
    g.bobber.y = lerp(g.flyFrom.y, g.flyTo.y, k) - Math.sin(k * Math.PI) * 150;
    g.lineTo = { x: g.bobber.x, y: g.bobber.y };
    g.rodBend = Math.max(0, g.rodBend - dt * 2.4);
    if (g.flyT >= 1) landBobber();
  } else if (g.phase === 'wait' || g.phase === 'bite') {
    g.waitT += dt;
    const baitPos = { x: g.bobber.x, y: VIEW.waterY + 78 };
    const hf = g.heroFish;
    const urgency = g.phase === 'bite' ? 0 : clamp(g.waitT / g.biteAt, 0, 1);
    hf.x = lerp(hf.x, baitPos.x + (1 - urgency) * 120, dt * 1.6);
    hf.y = lerp(hf.y, baitPos.y + 16, dt * 1.6);
    hf.dir = hf.x > baitPos.x ? -1 : 1;
    if (g.phase === 'wait' && g.nibbleAt > 0 && g.waitT >= g.nibbleAt) {
      g.nibbleAt = -1;
      g.ripples.push({ x: g.bobber.x, y: VIEW.waterY + 3, r: 8, alpha: 0.8 });
      sound.nibble();
      toast('…a nibble. Wait for it.', 1.3);
    }
    if (g.phase === 'wait' && g.waitT >= g.biteAt) {
      g.phase = 'bite'; g.biteWindow = 0.95; g.biteFlash = 1;
      splash(g.bobber.x, VIEW.waterY, 14, 0.9);
      sound.bite();
      setPrompt();
    } else if (g.phase === 'bite') {
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) loseFish('stolen');
    }
  } else if (g.phase === 'reel') {
    stepReel(g.reel, { holding: input.holding, dt, rng });
    const r = g.reel;
    g.rodBend = 0.35 + (r.tension / r.tensionCap) * 0.65;
    const hf = g.heroFish;
    const startX = g.flyTo ? g.flyTo.x : 860;
    hf.x = lerp(startX, 392, r.progress) + Math.sin(t * 7) * (r.phase === 'run' ? 16 : 6);
    hf.y = VIEW.waterY + 120 - r.progress * 96 + Math.sin(t * 9) * 9;
    hf.dir = -1; hf.thrash = r.phase === 'run' ? 15 : 9;
    hf.angle = r.progress > 0.82 ? -0.42 : Math.sin(t * 6) * 0.09;
    g.lineTo = { x: hf.x - hf.len * 0.42, y: hf.y - 6 };
    if (input.holding) {
      g.reelClickT -= dt;
      if (g.reelClickT <= 0) { g.reelClickT = 0.11; sound.reelClick(); }
    }
    if (r.phase === 'run' && rng() < dt * 7) splash(hf.x, VIEW.waterY, 5, 0.8);
    if (r.outcome === 'landed') landCatch();
    else if (r.outcome) loseFish(r.outcome);
  } else if (g.phase === 'aim') {
    g.rodBend = Math.max(0, g.rodBend - dt * 2);
  }
}

// ---- deterministic screenshot states: the real game, staged mid-evening ----
function stageRichDay() {
  g.tackle = createTackle(137);
  g.tackle.baitStock = { crumb: Infinity, worm: 6, moth: 4, leech: 2 };
  g.tackle.baitId = 'moth';
  g.tackle.rodTier = 1; g.rodTier = 1;
  g.spot = SPOTS[1]; g.wind = 1;
  const caught = [
    ['perch', 1.2, 58], ['trout', 2.1, 152], ['dace', 0.7, 27], ['bream', 1.9, 96],
  ];
  for (const [id, kg, value] of caught) {
    recordCatch(g.log, { species: SPECIES.find((s) => s.id === id), kg, value });
  }
  g.baitColor = '#ffb35c'; g.baitGlow = 2;
}

function stageShot(name) {
  stageRichDay();
  if (name === 'cover') {
    g.dayT = 0.58; g.phase = 'reel';
    const sp = SPECIES.find((s) => s.id === 'koi');
    g.catchInfo = { species: sp, kg: 3.4, value: 358 };
    g.reel = createReel(g.catchInfo, rodOf(g.tackle));
    g.reel.progress = 0.63; g.reel.tension = 96; g.reel.phase = 'run'; g.reel.runs = 2;
    g.heroFish = { sp, x: 782, y: 296, len: 252, dir: -1, thrash: 13, angle: -0.38 };
    g.lineTo = { x: 664, y: 332 };
    g.bobber = { x: 900, y: VIEW.waterY, visible: false };
    g.rodBend = 1;
    splash(782, VIEW.waterY, 30, 1.4);
    g.ripples.push({ x: 782, y: VIEW.waterY + 4, r: 66, alpha: 0.9 });
    g.ripples.push({ x: 782, y: VIEW.waterY + 6, r: 38, alpha: 0.8 });
  } else if (name === 'catch') {
    g.dayT = 0.78; g.phase = 'catch'; g.newSpecies = true;
    const sp = SPECIES.find((s) => s.id === 'moonfish');
    g.catchInfo = { species: sp, kg: 3.9, value: 712 };
    recordCatch(g.log, g.catchInfo);
    g.tackle.coins = 249;
    g.rodBend = 0.15;
  } else if (name === 'wait') {
    g.dayT = 0.42; g.phase = 'bite'; g.biteFlash = 1;
    g.tackle.baitId = 'worm'; g.baitColor = '#b8ff9e'; g.baitGlow = 1;
    g.bobber = { x: 862, y: VIEW.waterY, visible: true };
    g.lineTo = { x: 862, y: VIEW.waterY - 10 };
    const sp = SPECIES.find((s) => s.id === 'perch');
    g.heroFish = { sp, x: 806, y: VIEW.waterY + 96, len: 168, dir: 1, thrash: 8, angle: 0 };
    g.catchInfo = { species: sp, kg: 1.4, value: 68 };
    g.rodBend = 0.22;
    splash(862, VIEW.waterY, 12, 0.8);
    g.ripples.push({ x: 862, y: VIEW.waterY + 4, r: 44, alpha: 0.9 });
  } else if (name === 'shop') {
    g.dayT = 0.5; g.phase = 'aim'; g.overlay = 'shop';
  } else {
    g.dayT = 0.3; g.phase = 'title';
    const sp = SPECIES.find((s) => s.id === 'trout');
    g.heroFish = { sp, x: 1146, y: 288, len: 150, dir: -1, thrash: 10, angle: -0.3 };
    splash(1146, VIEW.waterY, 18, 1.1);
  }
  setPrompt();
  if (name === 'cover' || name === 'wait') g.prompt = '';
}
if (shot) stageShot(shot);

function frame(nowMs) {
  const t = shot ? 2.4 : nowMs / 1000;
  if (!shot) {
    const dt = Math.min(0.05, frame.last ? (nowMs - frame.last) / 1000 : 0.016);
    frame.last = nowMs;
    update(dt, t);
  }
  drawScene(ctx, g, t);
  if (g.phase === 'title') {
    drawTitle(ctx, g, t);
  } else {
    drawHud(ctx, g, t);
    if (g.phase === 'charge') drawPowerMeter(ctx, g);
    if (g.phase === 'reel') drawReelMeters(ctx, g, t);
    if (g.phase === 'bite') drawBiteMark(ctx, g, t);
    if (g.phase === 'catch') { drawCatchCard(ctx, g, t); drawLogbook(ctx, g, t, true); }
    if (g.phase === 'summary') drawSummary(ctx, g, t);
    if (g.overlay === 'logbook' && g.phase !== 'catch') drawLogbook(ctx, g, t, false);
    if (g.overlay === 'shop') drawShop(ctx, g, t);
    if (g.paused) drawPaused(ctx);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
