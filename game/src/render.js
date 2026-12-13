// All scene drawing: a sunset lake in cross-section, so the water, the line
// and the fish under it are readable in a single frame. No image files —
// every shape is canvas paths and gradients, drawn fresh each frame.
import { VIEW, clamp, lerp, isDusk } from './config.js';

const W = VIEW.width, H = VIEW.height, WY = VIEW.waterY;
export const ROD_BASE = { x: 252, y: 268 };
export const bobberXForDistance = (d) => 356 + d * 0.78;

function mix(c1, c2, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, g, t) {
  const d = g.dayT;
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, mix('#3b4a8f', '#141b3d', d));
  grad.addColorStop(0.45, mix('#b85c7e', '#3d2b5c', d));
  grad.addColorStop(0.8, mix('#f2996b', '#8a4a63', d));
  grad.addColorStop(1, mix('#ffd29b', '#c97a5e', d));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WY);

  // stars fade in with dusk
  if (d > 0.35) {
    ctx.fillStyle = `rgba(255,244,214,${(d - 0.35) * 1.1})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % W, y = (i * 97) % 190;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // sun sinking toward the water, moon rising opposite
  const sunX = 905, sunY = lerp(128, WY - 6, d);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  glow.addColorStop(0, 'rgba(255,214,140,0.85)');
  glow.addColorStop(0.25, 'rgba(255,160,90,0.35)');
  glow.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7dd';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  if (d > 0.25) {
    ctx.fillStyle = `rgba(240,238,255,${Math.min(0.95, d)})`;
    ctx.beginPath(); ctx.arc(150, lerp(150, 74, d), 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix('#b85c7e', '#1c2347', d);
    ctx.beginPath(); ctx.arc(162, lerp(142, 66, d), 21, 0, Math.PI * 2); ctx.fill();
  }
  // banded clouds
  ctx.fillStyle = 'rgba(70,44,92,0.34)';
  for (const [cx, cy, s] of [[240, 92, 1], [560, 58, 0.8], [1010, 110, 1.15], [760, 150, 0.65]]) {
    const drift = Math.sin(t * 0.05 + cx) * 8;
    for (const [ox, oy, rx] of [[0, 0, 92], [-64, 8, 58], [66, 7, 64], [8, -14, 54]]) {
      ctx.beginPath();
      ctx.ellipse(cx + drift + ox * s, cy + oy * s, rx * s, 19 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,190,140,0.32)';
  for (const [cx, cy, s] of [[240, 104, 1], [1010, 122, 1.15]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 96 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // distant hills + pine silhouettes
  ctx.fillStyle = mix('#4a3566', '#1d1838', d);
  ctx.beginPath();
  ctx.moveTo(0, WY);
  ctx.quadraticCurveTo(210, 232, 430, 306);
  ctx.quadraticCurveTo(640, 252, 880, 312);
  ctx.quadraticCurveTo(1080, 262, W, 318);
  ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#33244d', '#141126', d);
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + (i % 3) * 9;
    const baseY = 322 - Math.sin(i * 1.7) * 16 - (x > 760 ? 8 : 0);
    const hgt = 30 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(x, baseY - hgt); ctx.lineTo(x - 9, baseY); ctx.lineTo(x + 9, baseY);
    ctx.closePath(); ctx.fill();
  }
  // birds heading home
  ctx.strokeStyle = 'rgba(30,20,50,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 14 + i * 90) % (W + 120)) - 60;
    const by = 84 + i * 17 + Math.sin(t * 2 + i) * 4;
    const flap = Math.sin(t * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + flap); ctx.quadraticCurveTo(bx, by - 3, bx, by);
    ctx.quadraticCurveTo(bx, by - 3, bx + 10, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, g, t) {
  const d = g.dayT;
  const grad = ctx.createLinearGradient(0, WY, 0, H);
  grad.addColorStop(0, mix('#2e7d8c', '#1d4a63', d));
  grad.addColorStop(0.35, mix('#1d5f73', '#14384f', d));
  grad.addColorStop(1, mix('#0d3448', '#081e30', d));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY, W, H - WY);

  // sun path glittering on the surface
  const sunX = 905;
  for (let i = 0; i < 46; i++) {
    const y = WY + 8 + i * 7.5;
    const spread = 26 + i * 3.4;
    const wob = Math.sin(t * 2.2 + i * 1.9) * 14;
    ctx.fillStyle = `rgba(255,${190 - i * 2},110,${0.34 - i * 0.006})`;
    const w = spread * (0.55 + 0.45 * Math.sin(i * 3.7 + t * 3));
    roundRect(ctx, sunX + wob - w / 2, y, Math.max(8, w), 3.2, 2); ctx.fill();
  }
  // light rays slanting down
  ctx.fillStyle = 'rgba(255,220,160,0.055)';
  for (const rx of [620, 780, 905, 1030]) {
    ctx.beginPath();
    ctx.moveTo(rx - 26, WY); ctx.lineTo(rx + 26, WY);
    ctx.lineTo(rx + 120, H - 60); ctx.lineTo(rx - 10, H - 60);
    ctx.closePath(); ctx.fill();
  }
  // surface waves
  ctx.strokeStyle = 'rgba(255,235,200,0.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WY + Math.sin(x * 0.045 + t * 2.4) * 2.6;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,230,240,0.28)'; ctx.lineWidth = 1.6;
  for (const off of [16, 34, 58]) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 22) {
      const y = WY + off + Math.sin(x * 0.03 + t * 1.7 + off) * 3;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // depth zone markers on the lake bed
  const zones = [[430, 'SHALLOWS'], [808, 'MID-WATER'], [1058, 'DEEP']];
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const [x, label] of zones) {
    ctx.fillStyle = 'rgba(190,235,245,0.5)';
    ctx.fillText(label, x, H - 18);
  }
  ctx.strokeStyle = 'rgba(190,235,245,0.18)'; ctx.setLineDash([5, 8]); ctx.lineWidth = 1.5;
  for (const x of [727, 890]) {
    ctx.beginPath(); ctx.moveTo(x, WY + 26); ctx.lineTo(x, H - 44); ctx.stroke();
  }
  ctx.setLineDash([]);
  // lake bed, rocks, weed
  ctx.fillStyle = mix('#123c42', '#0a2531', d);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(320, H - 58, 640, H - 40);
  ctx.quadraticCurveTo(980, H - 66, W, H - 34);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(90,120,130,0.75)';
  for (const [x, y, rx, ry] of [[480, 764, 54, 20], [700, 778, 70, 22], [980, 766, 62, 20], [1160, 780, 80, 24], [330, 780, 48, 17]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,170,130,0.65)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = 330 + i * 44 + (i % 3) * 8;
    const sway = Math.sin(t * 1.3 + i * 1.4) * 9;
    ctx.beginPath();
    ctx.moveTo(x, H - 36);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 84, x + sway, H - 118 - (i % 4) * 16);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // the sunken chapel spire, far right
  ctx.fillStyle = 'rgba(16,34,52,0.92)';
  ctx.fillRect(1146, WY - 66, 34, 150);
  ctx.beginPath();
  ctx.moveTo(1138, WY - 66); ctx.lineTo(1163, WY - 128); ctx.lineTo(1188, WY - 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = isDusk(d) ? 'rgba(255,205,120,0.95)' : 'rgba(255,220,160,0.55)';
  roundRect(ctx, 1156, WY - 52, 14, 26, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,52,0.92)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1163, WY - 146); ctx.lineTo(1163, WY - 126);
  ctx.moveTo(1154, WY - 138); ctx.lineTo(1172, WY - 138);
  ctx.stroke();
}

function drawDockAndAngler(ctx, g, t) {
  // posts + planks
  ctx.fillStyle = '#3d2b33';
  for (const x of [36, 150, 268]) ctx.fillRect(x, WY - 2, 16, 150);
  ctx.fillStyle = '#6b4632';
  ctx.fillRect(0, WY - 14, 330, 16);
  ctx.fillStyle = '#7d543c';
  for (let x = 4; x < 326; x += 42) ctx.fillRect(x, WY - 14, 36, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 40; x < 330; x += 42) ctx.fillRect(x, WY - 14, 3, 16);
  // creel basket + tackle box on the dock
  ctx.fillStyle = '#8a6a42';
  roundRect(ctx, 96, WY - 46, 52, 32, 6); ctx.fill();
  ctx.strokeStyle = '#5f4729'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(122, WY - 46, 20, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#37505e';
  roundRect(ctx, 168, WY - 40, 46, 26, 5); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(186, WY - 40, 10, 8);
  // lantern post
  ctx.fillStyle = '#2c2130'; ctx.fillRect(58, WY - 128, 7, 116);
  const flicker = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
  const lg = ctx.createRadialGradient(62, WY - 140, 4, 62, WY - 140, 92);
  lg.addColorStop(0, `rgba(255,205,110,${0.75 * flicker})`);
  lg.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = lg; ctx.fillRect(-40, WY - 240, 210, 210);
  ctx.fillStyle = '#2c2130'; roundRect(ctx, 48, WY - 158, 28, 36, 5); ctx.fill();
  ctx.fillStyle = '#ffdf9e'; roundRect(ctx, 53, WY - 152, 18, 24, 4); ctx.fill();

  // the angler, in silhouette with a warm rim
  const ax = 238, ay = WY - 14;
  const lean = g.phase === 'reel' ? -7 : g.phase === 'charge' ? 5 : 0;
  ctx.fillStyle = '#241a30';
  ctx.beginPath();                                   // coat + legs
  ctx.moveTo(ax - 17, ay); ctx.lineTo(ax - 12, ay - 74 + lean * 0.3);
  ctx.quadraticCurveTo(ax + lean, ay - 104, ax + 15, ay - 76);
  ctx.lineTo(ax + 19, ay); ctx.lineTo(ax + 7, ay); ctx.lineTo(ax + 3, ay - 40);
  ctx.lineTo(ax - 4, ay); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 3 + lean * 0.7, ay - 112, 14, 0, Math.PI * 2); ctx.fill(); // head
  ctx.beginPath(); ctx.ellipse(ax + 5 + lean * 0.7, ay - 122, 24, 6, -0.08, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.fillRect(ax - 8 + lean * 0.7, ay - 138, 27, 15);
  ctx.strokeStyle = 'rgba(255,180,110,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ax + 3 + lean * 0.7, ay - 112, 14, -0.9, 0.9); ctx.stroke();
  // arm to the rod
  ctx.strokeStyle = '#241a30'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 82);
  ctx.quadraticCurveTo(ax + 30, ay - 78, ROD_BASE.x + 14, ROD_BASE.y + 16);
  ctx.stroke(); ctx.lineCap = 'butt';
  // rod, bent by charge or by the fish
  const bend = g.rodBend || 0;
  const tip = rodTip(g);
  ctx.strokeStyle = g.rodTier === 2 ? '#c97a3d' : g.rodTier === 1 ? '#4a4a58' : '#8a6a42';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x, ROD_BASE.y + 26);
  ctx.quadraticCurveTo(ROD_BASE.x + 62, ROD_BASE.y - 52 + bend * 30, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 10, ROD_BASE.y + 20, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2130';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 10, ROD_BASE.y + 20, 3, 0, Math.PI * 2); ctx.fill();
}

export function rodTip(g) {
  const bend = g.rodBend || 0;
  return { x: ROD_BASE.x + 118 - bend * 26, y: ROD_BASE.y - 96 + bend * 58 };
}

export function drawFishShape(ctx, x, y, len, sp, dir = 1, wiggle = 0, alpha = 1) {
  const h = len * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (sp.pattern === 'glow') {
    const gl = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.95);
    gl.addColorStop(0, 'rgba(220,215,255,0.55)');
    gl.addColorStop(1, 'rgba(220,215,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  const tailSwing = Math.sin(wiggle) * h * 0.32;
  ctx.fillStyle = sp.color;
  ctx.beginPath();                                   // tail
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -h * 0.72 + tailSwing);
  ctx.lineTo(-len * 0.62, tailSwing * 0.4);
  ctx.lineTo(-len * 0.72, h * 0.72 + tailSwing);
  ctx.closePath(); ctx.fill();
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, sp.color); body.addColorStop(0.62, sp.color); body.addColorStop(1, sp.belly);
  ctx.fillStyle = body;
  ctx.beginPath();                                   // body
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.12, len * 0.3, h * 0.34);
  ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.48, 0);
  ctx.fill();
  ctx.fillStyle = sp.color;                          // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.85, len * 0.22, -h * 0.34);
  ctx.closePath(); ctx.fill();
  // patterns, clipped to the body outline (rebuilt: clip uses the last path)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.12, len * 0.3, h * 0.34);
  ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.48, 0);
  ctx.clip();
  if (sp.pattern === 'bars' || sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(20,30,40,0.4)';
    const n = sp.pattern === 'bars' ? 4 : 1;
    for (let i = 0; i < n; i++) ctx.fillRect(-len * 0.3 + i * len * 0.18, -h * 0.6, len * 0.07, h * 1.2);
    if (sp.pattern === 'stripe') { ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(-len * 0.5, -2, len, 4); }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(20,40,50,0.45)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + (i % 5) * len * 0.17, -h * 0.28 + Math.floor(i / 5) * h * 0.42, len * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scale') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + c * len * 0.16, -h * 0.3 + r * h * 0.3, len * 0.09, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else if (sp.pattern === 'patch') {
    ctx.fillStyle = '#e86a4a';
    ctx.beginPath(); ctx.ellipse(-len * 0.08, -h * 0.18, len * 0.2, h * 0.34, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(len * 0.28, h * 0.16, len * 0.13, h * 0.26, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (sp.pattern === 'plates') {
    ctx.fillStyle = 'rgba(240,245,220,0.55)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.36 + i * len * 0.14, -h * 0.4);
      ctx.lineTo(-len * 0.3 + i * len * 0.14, -h * 0.62);
      ctx.lineTo(-len * 0.24 + i * len * 0.14, -h * 0.4);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // pectoral fin + eye + mouth
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(len * 0.08, h * 0.16);
  ctx.quadraticCurveTo(-len * 0.06, h * 0.62 + tailSwing * 0.3, len * 0.2, h * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.12, len * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.12, len * 0.024, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,44,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.5, h * 0.08, len * 0.045, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawLineAndBobber(ctx, g, t) {
  const tip = rodTip(g);
  if (g.lineTo) {
    ctx.strokeStyle = 'rgba(255,250,235,0.92)';
    ctx.lineWidth = g.phase === 'reel' ? 2.2 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = g.phase === 'reel' ? 6 : 42;
    ctx.quadraticCurveTo((tip.x + g.lineTo.x) / 2, Math.max(tip.y, g.lineTo.y) + sag, g.lineTo.x, g.lineTo.y);
    ctx.stroke();
  }
  if (g.bobber && g.bobber.visible) {
    const b = g.bobber;
    const dip = g.biteFlash > 0 ? 9 : Math.sin(t * 3.2) * 2.4;
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#2c2130'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip - 8); ctx.lineTo(b.x, b.y + dip - 20); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 22, 4, 0, Math.PI * 2); ctx.fill();
    // leader line down to the glowing bait
    ctx.strokeStyle = 'rgba(255,250,235,0.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip + 8); ctx.lineTo(b.x + Math.sin(t * 1.8) * 5, b.y + 74); ctx.stroke();
    if (g.baitGlow > 0) {
      const gl = ctx.createRadialGradient(b.x, b.y + 78, 2, b.x, b.y + 78, 34);
      gl.addColorStop(0, g.baitColor + 'cc'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl; ctx.fillRect(b.x - 36, b.y + 42, 72, 72);
    }
    ctx.fillStyle = g.baitColor;
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 78, 7, 4.5, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // ripples + splash particles
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(220,245,250,${clamp(r.alpha, 0, 1)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.fillStyle = `rgba(235,250,255,${clamp(p.life, 0, 1)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
}

function drawReedsAndFireflies(ctx, g, t) {
  ctx.strokeStyle = 'rgba(24,48,44,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = 8 + i * 13, sway = Math.sin(t * 1.1 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 130);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 250, x + sway, H - 330 - (i % 4) * 26);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#5a4030';
      roundRect(ctx, x + sway - 5, H - 392 - (i % 4) * 26, 10, 44, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(24,48,44,0.95)';
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = W - 10 - i * 13, sway = Math.sin(t * 1.2 + i * 1.6) * 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 110);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 220, x + sway, H - 300 - (i % 3) * 30);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  if (g.dayT > 0.3) {
    for (let i = 0; i < 26; i++) {
      const x = (i * 211 + Math.sin(t * 0.7 + i * 2.4) * 36 + W) % W;
      const y = 250 + (i * 53) % 260 + Math.sin(t * 1.3 + i) * 14;
      const a = (0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 1.7))) * Math.min(1, (g.dayT - 0.3) * 2.4);
      const gl = ctx.createRadialGradient(x, y, 0, x, y, 13);
      gl.addColorStop(0, `rgba(255,240,160,${a})`);
      gl.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.fillStyle = gl; ctx.fillRect(x - 14, y - 14, 28, 28);
    }
  }
}

export function drawScene(ctx, g, t) {
  drawSky(ctx, g, t);
  drawWater(ctx, g, t);
  // ambient fish drift under the surface
  for (const f of g.ambient) {
    drawFishShape(ctx, f.x, f.y + Math.sin(t * 1.6 + f.phase) * 5, f.len, f.sp, f.dir,
      t * 6 + f.phase, 0.82);
  }
  // the fish that matters: approaching the bait, or on the line
  if (g.heroFish) {
    const hf = g.heroFish;
    ctx.save();
    if (hf.angle) { ctx.translate(hf.x, hf.y); ctx.rotate(hf.angle); ctx.translate(-hf.x, -hf.y); }
    drawFishShape(ctx, hf.x, hf.y, hf.len, hf.sp, hf.dir, t * (hf.thrash || 9), 1);
    ctx.restore();
  }
  drawDockAndAngler(ctx, g, t);
  drawLineAndBobber(ctx, g, t);
  drawReedsAndFireflies(ctx, g, t);
  // gentle vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,8,26,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
