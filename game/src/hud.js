// Interface drawn over the lake: the evening's ledger up top, spot and bait
// choices, power and tension meters, and the catch / logbook / shop panels
// that show what the day was worth.
import { VIEW, SPOTS, BAITS, RODS, clockLabel, clamp } from './config.js';
import { SPECIES, RARITY_NAMES, RARITY_COLORS } from './species.js';
import { roundRect, drawFishShape } from './render.js';
import { questProgress, daySummary } from './logbook.js';
import { baitById, rodOf, nextRod } from './shop.js';

const W = VIEW.width, H = VIEW.height;
const INK = '#fff6e3', DIM = '#d9c9a8', GOLD = '#ffd166', PANEL = 'rgba(24,18,40,0.88)';

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(24,18,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.16)') {
  ctx.fillStyle = back; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill();
  }
}

export function drawHud(ctx, g, t) {
  // top ledger bar
  panel(ctx, 16, 14, W - 32, 64, 0.82);
  text(ctx, 'EMBERMERE', 38, 56, 30, GOLD);
  text(ctx, clockLabel(g.dayT), 268, 56, 28);
  text(ctx, g.dayT >= 0.62 ? 'dusk bite!' : 'evening', 268, 74, 14, DIM, 'left', 600);
  bar(ctx, 356, 40, 150, 12, g.dayT, '#f2996b');
  const q = questProgress(g.log);
  const stats = [
    [`Coins  ${g.tackle.coins}`, GOLD],
    [`Caught  ${g.log.catches.length}`, INK],
    [`Day's worth  ${g.log.dayValue} coins`, '#8fd18b'],
  ];
  let sx = 548;
  for (const [label, color] of stats) {
    text(ctx, label, sx, 48, 22, color);
    sx += ctx.measureText(label).width + 34;
  }
  text(ctx, `Quest: ${q.fish}/${q.fishGoal} fish · ${q.value}/${q.valueGoal} coins${q.done ? '  DONE' : ''}`,
    548, 72, 16, q.done ? '#8fd18b' : DIM, 'left', 600);
  if (g.wind !== 0) {
    text(ctx, g.wind > 0 ? 'breeze →' : '← breeze', W - 40, 72, 16, '#a8d8ea', 'right', 600);
  }

  // spot tabs + bait / rod chips (left, above the dock)
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 196, y = 92;
    const active = g.spot.id === spot.id;
    ctx.fillStyle = active ? 'rgba(255,180,90,0.92)' : 'rgba(24,18,40,0.78)';
    roundRect(ctx, x, y, 186, 44, 12); ctx.fill();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, y + 29, 18, active ? '#2c1a10' : INK, 'center');
  });
  const bait = baitById(g.tackle.baitId);
  const stock = g.tackle.baitStock[bait.id];
  panel(ctx, 16, 146, 588, 52, 0.78);
  ctx.fillStyle = bait.color;
  ctx.beginPath(); ctx.ellipse(42, 172, 11, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, `Bait (Q/E): ${bait.name} ×${stock === Infinity ? '∞' : stock}`, 64, 180, 19);
  text(ctx, `Rod: ${rodOf(g.tackle).name}`, 588, 180, 18, DIM, 'right', 600);

  // context prompt, bottom centre
  if (g.prompt) {
    ctx.font = '700 24px system-ui, sans-serif';
    const w = ctx.measureText(g.prompt).width + 52;
    panel(ctx, (W - w) / 2, H - 78, w, 52, 0.85);
    text(ctx, g.prompt, W / 2, H - 43, 24, INK, 'center');
  }
  text(ctx, 'Hold SPACE / mouse: cast & reel · B logbook · S shop · P pause · R restart · M mute',
    W - 24, H - 16, 15, 'rgba(255,246,227,0.75)', 'right', 600);

  if (g.toast && g.toastT > 0) {
    ctx.globalAlpha = clamp(g.toastT, 0, 1);
    ctx.font = '800 30px system-ui, sans-serif';
    const w = ctx.measureText(g.toast).width + 56;
    panel(ctx, (W - w) / 2, 150, w, 56, 0.9);
    text(ctx, g.toast, W / 2, 188, 30, GOLD, 'center', 800);
    ctx.globalAlpha = 1;
  }
}

export function drawPowerMeter(ctx, g) {
  const x = W / 2 - 230, y = H - 168, w = 460;
  panel(ctx, x - 18, y - 44, w + 36, 96, 0.88);
  text(ctx, 'CAST POWER', x, y - 14, 18, DIM);
  text(ctx, g.power < 0.42 ? 'Shallows' : g.power < 0.74 ? 'Mid-water' : 'Deep!',
    x + w, y - 14, 20, GOLD, 'right', 800);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fb069'); grad.addColorStop(0.55, '#ffd166'); grad.addColorStop(1, '#e63946');
  bar(ctx, x, y, w, 26, 1, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, Math.max(26, w * g.power), 26, 13); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * g.power - 3, y - 6, 6, 38);
  text(ctx, 'release to cast — farther is deeper, deeper is rarer', W / 2, y + 52, 16, DIM, 'center', 600);
}

export function drawReelMeters(ctx, g, t) {
  const r = g.reel, x = W / 2 - 260, y = H - 176, w = 520;
  panel(ctx, x - 20, y - 52, w + 40, 128, 0.9);
  const running = r.phase === 'run';
  text(ctx, running ? 'IT RUNS — EASE OFF!' : r.phase === 'tired' ? 'IT TIRES — REEL!' : 'REEL — HOLD, BUT WATCH THE LINE',
    W / 2, y - 18, 24, running ? '#ff8fa3' : '#8fd18b', 'center', 800);
  text(ctx, 'LINE TENSION', x, y + 16, 15, DIM);
  const zone = r.tension / r.tensionCap;
  bar(ctx, x, y + 24, w, 22, zone, zone < 0.55 ? '#7fb069' : zone < 0.85 ? '#ffd166' : (Math.sin(t * 16) > 0 ? '#e63946' : '#ff8fa3'));
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w * 0.85, y + 20, 3, 30);
  text(ctx, 'FISH TO HAND', x, y + 68, 15, DIM);
  bar(ctx, x, y + 74, w, 16, r.progress, '#6ec1ff');
  text(ctx, `${g.catchInfo.species.name} · ${g.catchInfo.kg.toFixed(1)} kg`, x + w, y + 68, 17, INK, 'right');
}

export function drawBiteMark(ctx, g, t) {
  if (!g.bobber) return;
  const bounce = Math.abs(Math.sin(t * 10)) * 12;
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(g.bobber.x + 34, g.bobber.y - 64 - bounce, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(g.bobber.x + 34, g.bobber.y - 64 - bounce, 24, 0, Math.PI * 2); ctx.stroke();
  text(ctx, '!', g.bobber.x + 34, g.bobber.y - 52 - bounce, 36, '#fff', 'center', 900);
  ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(24,18,40,0.9)'; ctx.lineWidth = 5;
  ctx.strokeText('STRIKE!', g.bobber.x + 34, g.bobber.y - 104 - bounce);
  text(ctx, 'STRIKE!', g.bobber.x + 34, g.bobber.y - 104 - bounce, 22, GOLD, 'center', 900);
}

export function drawCatchCard(ctx, g, t) {
  const c = g.catchInfo, sp = c.species;
  const x = 120, y = 168, w = 470, h = 420;
  panel(ctx, x, y, w, h, 0.93);
  text(ctx, g.newSpecies ? 'NEW SPECIES!' : 'CAUGHT!', x + w / 2, y + 52, 34, GOLD, 'center', 900);
  // portrait water
  const grad = ctx.createLinearGradient(0, y + 70, 0, y + 240);
  grad.addColorStop(0, '#2e7d8c'); grad.addColorStop(1, '#0d3448');
  ctx.fillStyle = grad; roundRect(ctx, x + 26, y + 70, w - 52, 168, 14); ctx.fill();
  drawFishShape(ctx, x + w / 2, y + 154, 300, sp, 1, t * 7, 1);
  text(ctx, sp.name, x + w / 2, y + 284, 36, INK, 'center', 900);
  text(ctx, RARITY_NAMES[sp.rarity].toUpperCase(), x + w / 2, y + 314, 19, RARITY_COLORS[sp.rarity], 'center', 800);
  text(ctx, `${c.kg.toFixed(1)} kg`, x + 70, y + 362, 30, INK, 'center', 800);
  text(ctx, 'weight', x + 70, y + 386, 15, DIM, 'center', 600);
  text(ctx, `+${c.value} coins`, x + w - 96, y + 362, 32, GOLD, 'center', 900);
  text(ctx, 'sold at the dock', x + w - 96, y + 386, 15, DIM, 'center', 600);
  text(ctx, sp.blurb, x + w / 2, y + h - 16, 16, DIM, 'center', 600);
}

export function drawLogbook(ctx, g, t, compact = false) {
  const x = compact ? 636 : 240, y = compact ? 168 : 120;
  const w = compact ? 524 : 800, h = compact ? 420 : 540;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, compact ? "LOGBOOK — the day's worth" : 'LOGBOOK — what the day was worth', x + 28, y + 44, compact ? 24 : 26, GOLD, 'left', 900);
  const cols = 4, cw = (w - 56) / cols, ch = compact ? 104 : 118;
  SPECIES.forEach((sp, i) => {
    const cx = x + 28 + (i % cols) * cw, cy = y + 62 + Math.floor(i / cols) * ch;
    const seen = g.log.seen[sp.id];
    ctx.fillStyle = seen ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.3)';
    roundRect(ctx, cx + 4, cy, cw - 8, ch - 10, 12); ctx.fill();
    drawFishShape(ctx, cx + cw / 2, cy + 34, cw * 0.62, seen ? sp : { ...sp, color: '#232038', belly: '#232038', pattern: 'plain' },
      1, t * 4 + i, seen ? 1 : 0.85);
    text(ctx, seen ? sp.name : '???', cx + cw / 2, cy + ch - 32, compact ? 14.5 : 16, seen ? INK : DIM, 'center', 800);
    text(ctx, seen ? `×${seen.count} · best ${seen.bestKg.toFixed(1)} kg` : RARITY_NAMES[sp.rarity],
      cx + cw / 2, cy + ch - 13, 14, seen ? '#8fd18b' : RARITY_COLORS[sp.rarity], 'center', 600);
  });
  const footY = y + h - 18;
  text(ctx, `Caught today: ${g.log.catches.length} fish`, x + 28, footY, 20, INK);
  text(ctx, `Day's worth: ${g.log.dayValue} coins`, x + w - 28, footY, 22, GOLD, 'right', 900);
}

export function drawShop(ctx, g, t) {
  const x = 290, y = 118, w = 700, h = 556;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'TACKLE SHOP', x + 32, y + 52, 34, GOLD, 'left', 900);
  text(ctx, `${g.tackle.coins} coins`, x + w - 32, y + 52, 28, GOLD, 'right', 900);
  text(ctx, 'The day so far paid for this. Spend it before dark.', x + 32, y + 82, 17, DIM, 'left', 600);
  BAITS.slice(1).forEach((bait, i) => {
    const ry = y + 108 + i * 92;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 28, ry, w - 56, 80, 14); ctx.fill();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.ellipse(x + 76, ry + 40, 20, 12, 0.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}  ${bait.name}`, x + 118, ry + 36, 24, INK, 'left', 800);
    text(ctx, bait.blurb, x + 118, ry + 62, 16, DIM, 'left', 600);
    text(ctx, `owned ×${g.tackle.baitStock[bait.id]}`, x + w - 190, ry + 48, 18, DIM, 'right', 600);
    text(ctx, `${bait.price}c`, x + w - 56, ry + 50, 26, g.tackle.coins >= bait.price ? GOLD : '#ff8fa3', 'right', 900);
  });
  const ry = y + 108 + 3 * 92;
  const rod = nextRod(g.tackle);
  ctx.fillStyle = 'rgba(255,209,102,0.1)';
  roundRect(ctx, x + 28, ry, w - 56, 80, 14); ctx.fill();
  text(ctx, rod ? `4  ${rod.name}` : 'Finest rod owned', x + 56, ry + 36, 24, INK, 'left', 800);
  text(ctx, rod ? rod.blurb : rodOf(g.tackle).blurb, x + 56, ry + 62, 16, DIM, 'left', 600);
  if (rod) text(ctx, `${rod.price}c`, x + w - 56, ry + 50, 26, g.tackle.coins >= rod.price ? GOLD : '#ff8fa3', 'right', 900);
  text(ctx, `Caught ${g.log.catches.length} · day's worth ${g.log.dayValue} coins · press 1–4 to buy, S/Esc to close`,
    x + w / 2, y + h - 20, 17, DIM, 'center', 600);
}

export function drawTitle(ctx, g, t) {
  ctx.fillStyle = 'rgba(16,12,34,0.42)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBERMERE', W / 2, 196, 96, GOLD, 'center', 900);
  text(ctx, 'one evening · one rod · whatever the lake gives back', W / 2, 240, 25, INK, 'center', 600);
  const lines = [
    'Hold SPACE or mouse to charge the cast — release to throw.',
    'Farther is deeper. Deeper is rarer. Watch the bobber: strike on the !',
    'Reel by holding — but ease off when the fish runs, or the line snaps.',
    'Sell the catch, buy better bait and rods, fill the logbook.',
    'Quest: 5 fish worth 220 coins before dark at 20:00.',
  ];
  panel(ctx, W / 2 - 430, 282, 860, 238, 0.88);
  lines.forEach((line, i) => text(ctx, line, W / 2, 332 + i * 40, 23, i === 4 ? GOLD : INK, 'center', i === 4 ? 800 : 600));
  const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'press SPACE or click to cast your first line', W / 2, 592, 30, '#fff', 'center', 900);
  ctx.globalAlpha = 1;
  text(ctx, 'spots 1/2/3 · bait Q/E · logbook B · shop S · pause P · mute M', W / 2, 636, 18, DIM, 'center', 600);
}

export function drawSummary(ctx, g, t) {
  const s = daySummary(g.log, g.tackle.coins);
  ctx.fillStyle = 'rgba(10,10,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 360, y = 140, w = 720, h = 500;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'THE EVENING, COUNTED', W / 2, y + 62, 40, GOLD, 'center', 900);
  const rows = [
    ['Fish caught', `${s.fish}`],
    ["Day's worth", `${s.dayValue} coins`],
    ['Coins in pocket', `${s.coins}`],
    ['Species in logbook', `${s.speciesFound} / ${s.speciesTotal}`],
    ['Best catch', s.best ? `${s.best.name} · ${s.best.kg.toFixed(1)} kg · ${s.best.value}c` : '—'],
    ['Quest', s.questDone ? 'DONE — 5 fish, 220 coins' : 'not this evening'],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 64, y + 138 + i * 52, 24, DIM, 'left', 600);
    text(ctx, value, x + w - 64, y + 138 + i * 52, 26, INK, 'right', 800);
  });
  if (s.best) {
    const sp = SPECIES.find((f) => f.id === s.best.speciesId);
    if (sp) drawFishShape(ctx, W / 2, y + h - 92, 210, sp, 1, t * 6, 1);
  }
  text(ctx, s.verdict, W / 2, y + h - 38, 21, GOLD, 'center', 700);
  text(ctx, 'press R for another evening', W / 2, y + h + 44, 24, '#fff', 'center', 800);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,10,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, H / 2 - 10, 64, GOLD, 'center', 900);
  text(ctx, 'press P to return to the lake', W / 2, H / 2 + 38, 24, INK, 'center', 600);
}
