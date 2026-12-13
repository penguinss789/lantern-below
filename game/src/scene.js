// The scene: a dusk-to-night cross-section. Warm lantern above the water,
// an impossible teal lantern inside the wreck below it, and a value ladder
// that keeps the pier near-black, the water rich, and the hooked fish and
// its line the brightest things in the frame.
import { ANGLER_X, H, PIER_DECK_Y, ROD_TIP, W, WATER_Y } from './config.js';
import { drawFish, hexA } from './fish-art.js';
import { clamp, lerp } from './random.js';
import { SPECIES } from './species.js';

// Palette keyframes across the day; everything lerps between them.
const PALETTES = [
  { at: 16 * 60, skyTop: '#7fb2d9', skyMid: '#bcd9e8', skyLow: '#f7d9a8', hill: '#5f7f8a',
    waterTop: '#3d8fa8', waterMid: '#256b8a', waterDeep: '#123c5c', sand: '#8a7a5c', night: 0 },
  { at: 19 * 60, skyTop: '#4a4a7d', skyMid: '#9a6a9a', skyLow: '#f5a779', hill: '#3d3a5c',
    waterTop: '#287d91', waterMid: '#1a5570', waterDeep: '#0d2f4a', sand: '#6a5f4a', night: 0.45 },
  { at: 21.5 * 60, skyTop: '#0b1530', skyMid: '#1c2c52', skyLow: '#3d4a75', hill: '#141e38',
    waterTop: '#17506b', waterMid: '#124568', waterDeep: '#091a32', sand: '#4a4238', night: 1 },
];
function parseColor(c) {
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return c.match(/\d+/g).map(Number);
}
export function mixColor(a, b, t) {
  const pa = parseColor(a);
  const pb = parseColor(b);
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}
export function paletteAt(minutes) {
  const [a, b] = minutes <= PALETTES[1].at ? [PALETTES[0], PALETTES[1]] : [PALETTES[1], PALETTES[2]];
  const t = clamp((minutes - a.at) / (b.at - a.at), 0, 1);
  const out = { night: lerp(a.night, b.night, t) };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'hill', 'waterTop', 'waterMid', 'waterDeep', 'sand']) {
    out[key] = mixColor(a[key], b[key], t);
  }
  return out;
}

// Ambient life, seeded once: background fish, stars, reeds, bubbles.
export function makeAmbient(rng) {
  const common = SPECIES.filter((s) => s.rarity <= 2 && s.len <= 92);
  const fish = [];
  for (let i = 0; i < 8; i++) {
    fish.push({
      species: rng.pick(common),
      x: rng.range(380, 1220), y: rng.range(WATER_Y + 70, H - 90),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(14, 38),
      scale: rng.range(0.42, 0.8), phase: rng.range(0, 6.28), depth: rng.next(),
    });
  }
  const stars = Array.from({ length: 130 }, () => ({
    x: rng.range(0, W), y: rng.range(0, WATER_Y - 40), r: rng.range(0.6, 1.9), tw: rng.range(0, 6.28),
  }));
  const reeds = Array.from({ length: 34 }, (_, i) => ({
    x: 336 + i * 6.8 + rng.range(-3, 3), h: rng.range(38, 88), lean: rng.range(-7, 7), phase: rng.range(0, 6.28),
  }));
  const bubbles = Array.from({ length: 42 }, () => ({
    x: rng.range(340, 1250), y: rng.range(WATER_Y + 30, H - 30), r: rng.range(1, 3.4), speed: rng.range(9, 26),
  }));
  return { fish, stars, reeds, bubbles };
}
export function stepAmbient(ambient, dt, t, fleeFrom = null) {
  for (const f of ambient.fish) {
    let speed = f.speed;
    if (fleeFrom && Math.abs(f.x - fleeFrom.x) < 190 && Math.abs(f.y - fleeFrom.y) < 130) {
      f.dir = f.x < fleeFrom.x ? -1 : 1; // scatter from the fight
      speed = 130;
    }
    f.x += f.dir * speed * dt;
    f.y += Math.sin(t * 0.9 + f.phase) * 6 * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 345) f.dir = 1;
    f.y = clamp(f.y, WATER_Y + 46, H - 64);
  }
  for (const b of ambient.bubbles) {
    b.y -= b.speed * dt;
    if (b.y < WATER_Y + 12) { b.y = H - 26; }
  }
}

export function drawScene(ctx, view) {
  const pal = paletteAt(view.minutes);
  drawSky(ctx, view, pal);
  drawWater(ctx, view, pal);
  drawWreck(ctx, view, pal);
  drawBottom(ctx, view, pal);
  for (const f of view.ambient.fish.filter((a) => a.depth < 0.55)) drawAmbientFish(ctx, view, f, 0.5);
  drawReeds(ctx, view, pal);
  if (view.approach) drawApproach(ctx, view);
  for (const f of view.ambient.fish.filter((a) => a.depth >= 0.55)) drawAmbientFish(ctx, view, f, 0.66);
  if (view.hooked) drawHooked(ctx, view);
  drawPier(ctx, view, pal);
  drawAnglerAndRod(ctx, view, pal);
  drawLineAndBobber(ctx, view);
  drawParticles(ctx, view);
  if (view.weatherId === 'rain') drawRain(ctx, view);
}

function drawSky(ctx, view, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.62, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  if (pal.night > 0.25) {
    for (const s of view.ambient.stars) {
      ctx.globalAlpha = Math.max(0, (pal.night - 0.25)) * (0.55 + 0.45 * Math.sin(view.t * 1.7 + s.tw));
      ctx.fillStyle = '#eaf2ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Sun sinking, then the moon taking its place in the right third.
  const sunT = clamp((view.minutes - 16 * 60) / (3.6 * 60), 0, 1);
  if (sunT < 1) {
    const sx = lerp(880, 1010, sunT);
    const sy = lerp(88, WATER_Y - 6, sunT * sunT);
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(1, 'rgba(255,180,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = '#ffd98c';
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  const moonT = clamp((view.minutes - 19.1 * 60) / (2.4 * 60), 0, 1);
  if (moonT > 0) {
    const mx = lerp(1085, 985, moonT);
    const my = lerp(WATER_Y - 30, 84, moonT);
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 110);
    glow.addColorStop(0, `rgba(213,244,235,${0.5 * moonT})`);
    glow.addColorStop(1, 'rgba(213,244,235,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#eef6ee';
    ctx.beginPath();
    ctx.arc(mx, my, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(170,190,190,0.5)';
    for (const [cx, cy, r] of [[-8, -4, 6], [7, 8, 4.5], [10, -10, 3.5]]) {
      ctx.beginPath();
      ctx.arc(mx + cx, my + cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    view.moonX = mx;
  } else view.moonX = null;
  // Clouds: slow dark bellies.
  ctx.fillStyle = hexA('#2c3550', 0.16 + pal.night * 0.2);
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + view.t * (4 + i)) % (W + 320)) - 160;
    const cy = 42 + i * 30;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 105, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy + 7, 72, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hills, two ridges.
  for (const [base, amp, alpha] of [[WATER_Y, 64, 0.55], [WATER_Y, 38, 0.85]]) {
    ctx.fillStyle = pal.hill;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, base - amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + amp))));
    }
    ctx.lineTo(W, WATER_Y);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawWater(ctx, view, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, pal.waterMid);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Light rays slanting down, stronger while the sun is up.
  const rayAlpha = 0.075 * (1 - pal.night * 0.55);
  ctx.fillStyle = `rgba(255,240,200,${rayAlpha})`;
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 145 + Math.sin(view.t * 0.24 + i * 1.7) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 36, WATER_Y);
    ctx.lineTo(x - 58, H - 70);
    ctx.lineTo(x - 118, H - 70);
    ctx.fill();
  }
  // Surface shimmer and the moon's broken path.
  ctx.strokeStyle = 'rgba(230,248,248,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const x = (i * 97 + Math.sin(view.t * 0.8 + i) * 14) % W;
    const y = WATER_Y + 3 + (i % 4) * 5;
    ctx.globalAlpha = 0.16 + 0.2 * Math.abs(Math.sin(view.t + i * 2.1));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 26 + (i % 3) * 14, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (view.moonX) {
    ctx.fillStyle = 'rgba(213,244,235,0.55)';
    for (let i = 0; i < 26; i++) {
      const y = WATER_Y + 8 + i * 7.5;
      const spread = 12 + i * 2.6;
      const x = view.moonX + Math.sin(view.t * 1.6 + i * 2.4) * spread * 0.55;
      ctx.globalAlpha = 0.34 * (1 - i / 30);
      ctx.fillRect(x - spread / 2, y, spread, 2.2);
    }
    ctx.globalAlpha = 1;
  }
  // Spot tint bands: warm shallows, cold deep, so geography reads at a glance.
  const bands = [['rgba(140,200,130,0.10)', 330, 560], ['rgba(90,160,220,0.05)', 560, 855],
    ['rgba(30,60,140,0.16)', 855, 1075], ['rgba(20,40,80,0.24)', 1075, 1280]];
  for (const [color, x0, x1] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(x0, WATER_Y, x1 - x0, H - WATER_Y);
  }
  for (const b of view.ambient.bubbles) {
    ctx.strokeStyle = 'rgba(220,245,245,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(view.t * 2 + b.y * 0.05) * 3, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBottom(ctx, view, pal) {
  ctx.fillStyle = pal.sand;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 34);
  ctx.quadraticCurveTo(420, H - 58, 700, H - 40);
  ctx.quadraticCurveTo(980, H - 96, 1280, H - 66);
  ctx.lineTo(W, H);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,30,44,0.55)';
  for (const [x, y, rx, ry] of [[470, H - 44, 58, 20], [760, H - 38, 74, 24], [930, H - 66, 52, 30], [380, H - 36, 40, 15]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Weed tufts swaying on the bottom.
  ctx.strokeStyle = 'rgba(70,150,110,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = 360 + i * 36 + Math.sin(i * 7.3) * 9;
    const sway = Math.sin(view.t * 1.1 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 38);
    ctx.quadraticCurveTo(x + sway, H - 74, x + sway * 1.7, H - 96 - (i % 4) * 9);
    ctx.stroke();
  }
}

// The wreck: three big shapes — broken hull, tilted mast, exposed ribs —
// and inside it the second lantern, teal and impossible.
function drawWreck(ctx, view, pal) {
  const glowPulse = 0.75 + 0.25 * Math.sin(view.t * 1.8);
  const gx = 1124;
  const gy = H - 176;
  const glow = ctx.createRadialGradient(gx, gy, 4, gx, gy, 190);
  glow.addColorStop(0, `rgba(110,240,220,${0.4 * glowPulse * (0.4 + pal.night * 0.6)})`);
  glow.addColorStop(1, 'rgba(110,240,220,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(gx - 200, gy - 200, 400, 400);
  ctx.fillStyle = '#24344c';
  ctx.beginPath(); // hull
  ctx.moveTo(1018, H - 62);
  ctx.quadraticCurveTo(1136, H - 162, 1268, H - 132);
  ctx.lineTo(1276, H - 58);
  ctx.quadraticCurveTo(1150, H - 28, 1032, H - 40);
  ctx.fill();
  ctx.strokeStyle = '#1c2a40';
  ctx.lineWidth = 13;
  ctx.beginPath(); // tilted mast
  ctx.moveTo(1108, H - 132);
  ctx.lineTo(1052, WATER_Y + 118);
  ctx.stroke();
  ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) { // ribs
    ctx.beginPath();
    ctx.arc(1096 + i * 40, H - 100, 50 - i * 4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  // The lantern below.
  ctx.fillStyle = '#0e2a30';
  ctx.fillRect(gx - 15, gy - 23, 30, 44);
  ctx.fillStyle = `rgba(160,255,238,${0.9 * glowPulse})`;
  ctx.beginPath();
  ctx.arc(gx, gy, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,255,238,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(gx - 15, gy - 23, 30, 44);
}

function drawReeds(ctx, view, pal) {
  for (const reed of view.ambient.reeds) {
    const sway = Math.sin(view.t * 1.3 + reed.phase) * 5;
    ctx.strokeStyle = pal.night > 0.6 ? '#1d3a30' : '#2e6b4a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(reed.x, WATER_Y + 44);
    ctx.quadraticCurveTo(reed.x + reed.lean, WATER_Y - reed.h * 0.4,
      reed.x + reed.lean + sway, WATER_Y - reed.h + 26);
    ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.ellipse(reed.x + reed.lean + sway, WATER_Y - reed.h + 22, 2.8, 7.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAmbientFish(ctx, view, f, alpha) {
  drawFish(ctx, f.species, f.x, f.y, Math.min(f.scale, 82 / f.species.len), f.dir, view.t, {
    alpha, phase: f.phase, wagSpeed: 5, silhouette: f.depth < 0.35,
  });
}

// The fish that found the bait, circling the hook where the player can
// watch it decide. The bait glows faintly under the bobber.
function drawApproach(ctx, view) {
  const a = view.approach;
  const baitX = view.bobber.x;
  const baitY = WATER_Y + 52;
  const glow = ctx.createRadialGradient(baitX, baitY, 1, baitX, baitY, 30);
  glow.addColorStop(0, 'rgba(255,220,150,0.75)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(baitX - 32, baitY - 32, 64, 64);
  ctx.fillStyle = '#ffe2a0';
  ctx.beginPath();
  ctx.arc(baitX, baitY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  const dir = a.x < baitX ? 1 : -1;
  drawFish(ctx, a.species, a.x, a.y, a.scale, dir, view.t, { wagSpeed: 7 });
}

// The hooked fish: biggest, brightest animal in the frame, facing away,
// mouth on the line. Wind-up curls it; a surge throws spray and scales.
function drawHooked(ctx, view) {
  const h = view.hooked;
  const tilt = h.mode === 'windup' ? 0.34 : h.mode === 'jump' ? -0.5 + h.modeK * 0.9
    : h.mode === 'dive' ? 0.3 : Math.sin(view.t * 3) * 0.07;
  drawFish(ctx, h.species, h.x, h.y, h.scale, 1, view.t, {
    tilt, wagSpeed: h.mode === 'surge' ? 13 : 8, wag: h.mode === 'surge' ? 0.3 : 0.18,
  });
}

function drawPier(ctx, view, pal) {
  // Posts down into the water.
  ctx.fillStyle = '#241a12';
  for (const x of [36, 128, 220, 292]) ctx.fillRect(x, PIER_DECK_Y, 15, 210);
  ctx.fillStyle = 'rgba(20,14,9,0.26)';
  ctx.fillRect(0, WATER_Y + 120, 312, 130); // pier shadow in the water
  // Deck planks.
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(0, PIER_DECK_Y - 12, 316, 14);
  ctx.fillStyle = '#5d4430';
  for (let x = 4; x < 312; x += 34) ctx.fillRect(x, PIER_DECK_Y - 12, 29, 5);
  // Crate and bucket.
  ctx.fillStyle = '#3d2c1e';
  ctx.fillRect(58, PIER_DECK_Y - 48, 44, 36);
  ctx.strokeStyle = '#2a1e14';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, PIER_DECK_Y - 48, 44, 36);
  ctx.beginPath();
  ctx.moveTo(58, PIER_DECK_Y - 48);
  ctx.lineTo(102, PIER_DECK_Y - 12);
  ctx.stroke();
  ctx.fillStyle = '#6a7683';
  ctx.beginPath();
  ctx.moveTo(196, PIER_DECK_Y - 34);
  ctx.lineTo(228, PIER_DECK_Y - 34);
  ctx.lineTo(223, PIER_DECK_Y - 12);
  ctx.lineTo(201, PIER_DECK_Y - 12);
  ctx.fill();
  // The warm lantern on its post, and its gold on the water.
  const lx = 158;
  const ly = PIER_DECK_Y - 104;
  ctx.fillStyle = '#241a12';
  ctx.fillRect(lx - 4, ly, 8, 104);
  const flicker = 0.86 + 0.14 * Math.sin(view.t * 9) * Math.sin(view.t * 3.7);
  const glow = ctx.createRadialGradient(lx, ly - 12, 3, lx, ly - 12, 150);
  glow.addColorStop(0, `rgba(255,208,119,${0.55 * flicker * (0.35 + pal.night * 0.65)})`);
  glow.addColorStop(1, 'rgba(255,208,119,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 155, ly - 167, 310, 310);
  ctx.fillStyle = '#2a1e14';
  ctx.fillRect(lx - 11, ly - 30, 22, 34);
  ctx.fillStyle = `rgba(255,224,150,${flicker})`;
  ctx.beginPath();
  ctx.arc(lx, ly - 13, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,208,119,0.35)';
  for (let i = 0; i < 12; i++) {
    const y = WATER_Y + 10 + i * 9;
    const spread = 26 + i * 5;
    ctx.globalAlpha = 0.3 * (1 - i / 13) * flicker;
    ctx.fillRect(210 + Math.sin(view.t * 2 + i * 2.2) * 12 - spread / 2, y, spread, 2.4);
  }
  ctx.globalAlpha = 1;
}

// The angler: hat, coat, a lean that answers the tension, arms on the rod.
// The rod bends with the fight; view.rodTip is where the line leaves it.
function drawAnglerAndRod(ctx, view, pal) {
  const lean = view.lean ?? 0; // -1 easing back .. 1 hauling
  const x = ANGLER_X;
  const deck = PIER_DECK_Y - 12;
  const hipY = deck - 62;
  const shoulderX = x + 6 + lean * 10;
  const shoulderY = deck - 112;
  ctx.strokeStyle = '#1c1410';
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 13, deck - 4);
  ctx.moveTo(x + 4, hipY);
  ctx.lineTo(x + 19, deck - 4);
  ctx.stroke();
  // Coat: a warm dark shape against the sky.
  ctx.fillStyle = pal.night > 0.6 ? '#33241c' : '#6b4630';
  ctx.beginPath();
  ctx.moveTo(x - 17, deck - 38);
  ctx.quadraticCurveTo(x - 20, shoulderY + 8, shoulderX - 8, shoulderY - 4);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY + 2, x + 19, deck - 40);
  ctx.quadraticCurveTo(x, deck - 30, x - 17, deck - 38);
  ctx.fill();
  // Scarf, head, hat.
  ctx.fillStyle = '#c8553d';
  ctx.fillRect(shoulderX - 9, shoulderY - 12, 24, 9);
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(shoulderX + 4, shoulderY - 26, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2c1e';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 4, shoulderY - 36, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(shoulderX - 9, shoulderY - 52, 27, 17);
  ctx.fillStyle = '#c8553d';
  ctx.fillRect(shoulderX - 9, shoulderY - 40, 27, 5);
  // Arms to the rod grip.
  const gripX = x + 44 + lean * 8;
  const gripY = deck - 88;
  ctx.strokeStyle = pal.night > 0.6 ? '#33241c' : '#6b4630';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 8);
  ctx.quadraticCurveTo(x + 34, deck - 84, gripX, gripY);
  ctx.stroke();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 6, 0, Math.PI * 2);
  ctx.fill();
  // Rod: quadratic bend grows with tension; the tip is published for the line.
  const bend = view.rodBend ?? 0; // 0 straight .. 1 fully loaded
  const angle = view.rodAngle ?? -0.72;
  const rodLen = 205;
  const tipX = gripX + Math.cos(angle) * rodLen - bend * 66;
  const tipY = gripY + Math.sin(angle) * rodLen + bend * 92;
  const midX = gripX + Math.cos(angle) * rodLen * 0.55;
  const midY = gripY + Math.sin(angle) * rodLen * 0.55 + bend * 26;
  ctx.strokeStyle = '#2a1c12';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 10);
  ctx.quadraticCurveTo(midX, midY - 2, tipX, tipY - 1);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a94a3';
  ctx.beginPath();
  ctx.arc(gripX + 4, gripY + 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a5462';
  ctx.beginPath();
  ctx.arc(gripX + 4, gripY + 13, 3.4, 0, Math.PI * 2);
  ctx.fill();
  view.rodTip = { x: tipX, y: tipY };
  view.grip = { x: gripX, y: gripY };
}

// The line: slack and pale while waiting, a taut amber diagonal with a dark
// edge in the fight, so it survives being shrunk. Then the bobber itself.
function drawLineAndBobber(ctx, view) {
  const tip = view.rodTip ?? ROD_TIP;
  if (view.aimDots) {
    for (const p of view.aimDots) {
      ctx.fillStyle = 'rgba(20,30,44,0.75)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd98c';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (view.aimLanding) {
      ctx.strokeStyle = 'rgba(255,224,150,0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(view.aimLanding.x, WATER_Y + 4, 30, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const target = view.lineTo;
  if (target) {
    const taut = view.lineTaut ?? 0;
    const sag = (1 - taut) * 46;
    const midX = (tip.x + target.x) / 2;
    const midY = (tip.y + target.y) / 2 + sag;
    const shake = view.tension > 88 ? Math.sin(view.t * 46) * 2.2 : 0;
    if (taut > 0.4) {
      ctx.strokeStyle = 'rgba(10,18,30,0.85)';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(midX + shake, midY, target.x, target.y);
      ctx.stroke();
    }
    ctx.strokeStyle = view.tension > 88 ? '#ff624f' : taut > 0.4 ? '#ffd077' : 'rgba(240,246,240,0.85)';
    ctx.lineWidth = taut > 0.4 ? 2.6 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX + shake, midY, target.x, target.y);
    ctx.stroke();
  }
  if (view.bobber && view.bobber.visible) {
    const b = view.bobber;
    const dip = b.dip ?? 0;
    const bobY = b.y + Math.sin(view.t * 2.2) * 2 + dip;
    // Ripple rings, wide and bright on the bite.
    for (const ring of view.rings ?? []) {
      ctx.strokeStyle = `rgba(230,250,250,${ring.alpha})`;
      ctx.lineWidth = ring.width;
      ctx.beginPath();
      ctx.ellipse(b.x, WATER_Y + 4, ring.r, ring.r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (dip < 16) {
      ctx.fillStyle = '#e8e4da';
      ctx.beginPath();
      ctx.arc(b.x, bobY, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#d64541';
      ctx.beginPath();
      ctx.arc(b.x, bobY, 9, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#2a1c12';
      ctx.fillRect(b.x - 1.6, bobY - 17 + dip * 0.4, 3.2, 10);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(b.x, bobY - 18 + dip * 0.4, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawParticles(ctx, view) {
  for (const p of view.particles ?? []) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, view) {
  ctx.strokeStyle = 'rgba(190,220,240,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = (i * 149 + view.t * 260) % (W + 60) - 30;
    const y = (i * 83 + view.t * 620) % H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}
