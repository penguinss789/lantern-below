// Interface: kept to the edges so the water owns the centre. Top bar for
// the day, a catch strip bottom-left, the tension gauge bottom-right, and
// parchment panels only for the catch card, the shop/log and the ledger.
import { BAITS, GEAR, H, PHASE_LABEL, RARITY, RARITY_COLOR, W, WEATHERS } from './config.js';
import { drawFish, hexA } from './fish-art.js';
import { clamp } from './random.js';
import { SPECIES, speciesById } from './species.js';
import { clockLabel, logCount, phase, weather } from './world.js';

const INK = '#f4ecd8';
const DIM = '#c9bfa8';
export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(13,22,36,${alpha})`;
  ctx.strokeStyle = 'rgba(255,208,119,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}
export function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
const stars = (rarity) => '★'.repeat(rarity) + '☆'.repeat(5 - rarity);

export function drawHud(ctx, day, view) {
  const w = weather(day);
  panel(ctx, 18, 14, 432, 52);
  text(ctx, `Day ${day.day} · ${clockLabel(day.minutes)} ${PHASE_LABEL[phase(day)]}`, 36, 33, 21);
  text(ctx, `${w.name} · forecast ${day.weather.map((id) => WEATHERS[id].name.replace('Moonrise', 'Moon')).join(' → ')}`, 36, 55, 14.5, DIM);
  panel(ctx, W - 374, 14, 356, 52);
  text(ctx, `${day.catches.length} caught`, W - 356, 33, 21, '#ffd98c');
  text(ctx, `${day.coins} coins · log ${logCount(day)}/${SPECIES.length}`, W - 356, 55, 14.5, DIM);
  text(ctx, `earned ${day.earned}`, W - 36, 33, 18, INK, 'right');
  text(ctx, `spent ${day.spent}`, W - 36, 55, 14.5, DIM, 'right');
  drawCatchStrip(ctx, day);
  if (view.prompt) {
    panel(ctx, W / 2 - 202, H - 64, 404, 46, 0.72);
    text(ctx, view.prompt, W / 2, H - 41, 16.5, INK, 'center');
  }
  if (view.banner) drawBanner(ctx, view.banner);
}

function drawCatchStrip(ctx, day) {
  const recent = day.catches.slice(-5);
  panel(ctx, 18, H - 96, 392, 78, 0.78);
  text(ctx, "TODAY'S CATCH", 34, H - 80, 13, '#ffd98c');
  if (!recent.length) {
    text(ctx, 'nothing yet — the water is waiting', 34, H - 48, 16, DIM);
    return;
  }
  recent.forEach((c, i) => {
    const x = 66 + i * 72;
    const species = speciesById(c.speciesId);
    drawFish(ctx, species, x, H - 50, Math.min(0.52, 62 / species.len), 1, i * 1.3, { wag: 0.05 });
    text(ctx, `${c.coins}c`, x, H - 26, 13.5, RARITY_COLOR[species.rarity], 'center');
  });
}

export function drawBanner(ctx, banner) {
  const scale = 1 + 0.12 * Math.max(0, 1 - banner.age * 3);
  ctx.save();
  ctx.translate(banner.x ?? W / 2, banner.y ?? 150);
  ctx.scale(scale, scale);
  ctx.font = `800 ${banner.size ?? 54}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(8,14,24,0.85)';
  ctx.strokeText(banner.str, 0, 0);
  ctx.fillStyle = banner.color ?? '#ffd166';
  ctx.fillText(banner.str, 0, 0);
  ctx.restore();
}

// Tension: green to 65, amber to 85, vermilion beyond, with the fish's mood
// named above it and its stamina draining below.
export function drawTension(ctx, fight, info, staminaFrac) {
  const x = W - 442;
  const y = H - 96;
  panel(ctx, x - 18, y - 44, 424, 122, 0.8);
  text(ctx, info.label, x, y - 24, 21, info.tone === 'bad' ? '#ff8a75' : info.tone === 'good' ? '#9fe8a8' : '#ffd98c');
  const bw = 388;
  const zones = [[0, 0.65, '#3f9e63'], [0.65, 0.85, '#e0a83c'], [0.85, 1, '#e04a3a']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = hexA(color, 0.75);
    ctx.fillRect(x + from * bw, y, (to - from) * bw, 20);
  }
  const tx = x + clamp(fight.tension / 100, 0, 1) * bw;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tx - 2.5, y - 5, 5, 30);
  text(ctx, 'LINE TENSION', x, y + 36, 12.5, DIM);
  text(ctx, `${Math.max(0, Math.round(fight.dist / 9))} m out`, x + bw, y + 36, 14, INK, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y + 48, bw, 8);
  ctx.fillStyle = '#7fd0e8';
  ctx.fillRect(x, y + 48, bw * staminaFrac, 8);
  text(ctx, 'fish stamina', x + bw, y + 62, 11.5, DIM, 'right');
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(8,14,26,0.42)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'THE LANTERN BELOW', W / 2, 128, 76, '#ffe9b8', 'center', 800);
  text(ctx, 'one pier, one day, and whatever feeds after dark', W / 2, 182, 24, '#d5f4eb', 'center', 500);
  panel(ctx, W / 2 - 330, 232, 660, 252, 0.86);
  const lines = [
    ['Aim', '← → or mouse · hold SPACE / click to charge, release to cast'],
    ['Strike', 'nibbles lie — strike only when the bobber plunges'],
    ['Fight', 'hold to reel while it rests, ease off when it surges'],
    ['Day', 'spots, bait, weather and dusk decide who bites'],
    ['Shop & log', 'B between casts · M mute · P pause'],
  ];
  lines.forEach(([head, body], i) => {
    text(ctx, head, W / 2 - 292, 272 + i * 42, 20, '#ffd98c');
    text(ctx, body, W / 2 - 168, 272 + i * 42, 18.5, INK);
  });
  text(ctx, 'Press ENTER to take up the rod', W / 2, 532, 27, '#ffffff', 'center', 700);
  if (best) text(ctx, `best day so far: ${best.score} pts · grade ${best.grade} · ${best.catches} caught`, W / 2, 576, 18, DIM, 'center');
}

// The catch card: the fish hangs beside the angler in the scene while this
// names, weighs and counts it.
export function drawCatchCard(ctx, card, t) {
  const { caught, species, isNew, total } = card;
  const x = W - 452;
  const y = 92;
  panel(ctx, x, y, 420, 308, 0.92);
  text(ctx, isNew ? 'NEW IN THE LOG!' : 'CAUGHT', x + 28, y + 34, 17, isNew ? '#9fe8a8' : '#ffd98c');
  text(ctx, `#${total} today`, x + 392, y + 34, 17, DIM, 'right');
  drawFish(ctx, species, x + 210, y + 118, Math.min(2.1, 300 / species.len), 1, t, { wagSpeed: 4 });
  text(ctx, species.name, x + 210, y + 196, 34, '#ffffff', 'center', 800);
  text(ctx, `${stars(species.rarity)} ${RARITY[species.rarity]}`, x + 210, y + 228, 19, RARITY_COLOR[species.rarity], 'center');
  text(ctx, `${caught.kg.toFixed(2)} kg${caught.trophy ? ' · TROPHY' : ''} · +${caught.coins} coins`,
    x + 210, y + 258, 21, '#ffd98c', 'center');
  text(ctx, species.note, x + 210, y + 286, 16, DIM, 'center', 500);
}

// Shop and log share one panel: bait and gear on the left, the fourteen
// species on the right, undiscovered ones as silhouettes to hunt.
export const SHOP = { x: 150, y: 78, w: 980, h: 564 };
export function shopRows() {
  const rows = [];
  BAITS.forEach((bait, i) => rows.push({ kind: 'bait', id: bait.id, x: SHOP.x + 28, y: SHOP.y + 118 + i * 54, w: 408, h: 48 }));
  GEAR.forEach((gear, i) => rows.push({ kind: 'gear', id: gear.id, x: SHOP.x + 28, y: SHOP.y + 368 + i * 58, w: 408, h: 52 }));
  return rows;
}
export function drawShop(ctx, day, cursor, t, message) {
  panel(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 0.94);
  text(ctx, 'Pier Shop & Log', SHOP.x + 32, SHOP.y + 40, 34, '#ffe9b8', 'left', 800);
  text(ctx, `${day.coins} coins`, SHOP.x + SHOP.w - 32, SHOP.y + 40, 26, '#ffd98c', 'right');
  text(ctx, `forecast: ${day.weather.map((id) => WEATHERS[id].name).join(' → ')} · now ${weather(day).name}`,
    SHOP.x + 32, SHOP.y + 74, 17, DIM);
  text(ctx, 'BAIT — paid per cast', SHOP.x + 32, SHOP.y + 104, 15, '#9fd8d2');
  const rows = shopRows();
  BAITS.forEach((bait, i) => {
    const row = rows[i];
    const selected = day.baitId === bait.id;
    rowBox(ctx, row, cursor === i, selected);
    text(ctx, `${i + 1}. ${bait.name}`, row.x + 16, row.y + 17, 19, selected ? '#ffffff' : INK);
    text(ctx, bait.cost ? `${bait.cost}c / cast` : 'free', row.x + row.w - 14, row.y + 17, 17, '#ffd98c', 'right');
    text(ctx, bait.blurb, row.x + 16, row.y + 37, 14.5, DIM, 'left', 500);
    if (selected) text(ctx, 'ON THE HOOK', row.x + row.w - 14, row.y + 37, 13, '#9fe8a8', 'right');
  });
  text(ctx, 'GEAR — changes the cast itself', SHOP.x + 32, SHOP.y + 354, 15, '#9fd8d2');
  GEAR.forEach((gear, i) => {
    const row = rows[4 + i];
    const tier = day.gear[gear.id];
    rowBox(ctx, row, cursor === 4 + i, false);
    text(ctx, `${gear.tiers[tier]}`, row.x + 16, row.y + 18, 19, INK);
    text(ctx, tier >= 2 ? 'BEST' : `${gear.prices[tier]}c → ${gear.tiers[tier + 1]}`,
      row.x + row.w - 14, row.y + 18, 16.5, tier >= 2 ? '#9fe8a8' : '#ffd98c', 'right');
    text(ctx, gear.blurb, row.x + 16, row.y + 40, 14.5, DIM, 'left', 500);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? '#ffd166' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(row.x + row.w - 92 + p * 20, row.y + 40, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // The log grid.
  const gx = SHOP.x + 472;
  text(ctx, `THE LOG — ${logCount(day)}/${SPECIES.length} species`, gx, SHOP.y + 104, 15, '#9fd8d2');
  SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = gx + col * 242;
    const y = SHOP.y + 124 + row * 60;
    const seen = day.log[species.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(x, y, 232, 54, 9);
    ctx.fill();
    drawFish(ctx, species, x + 52, y + 27, Math.min(0.78, 86 / species.len), 1, t + i, {
      silhouette: !seen, wag: 0.04,
    });
    if (seen) {
      text(ctx, species.name, x + 100, y + 18, 16, INK);
      text(ctx, `×${seen.count} · best ${seen.bestKg.toFixed(2)} kg`, x + 100, y + 38, 13, RARITY_COLOR[species.rarity]);
    } else {
      text(ctx, '???', x + 100, y + 18, 16, DIM);
      text(ctx, `${stars(species.rarity)} ${species.spots.join('/')}`, x + 100, y + 38, 12.5, DIM);
    }
  });
  text(ctx, message || '↑↓ choose · ENTER select / buy · B or ESC back to the pier',
    SHOP.x + SHOP.w / 2, SHOP.y + SHOP.h - 24, 16.5, message ? '#ffd98c' : DIM, 'center');
}
function rowBox(ctx, row, cursor, selected) {
  ctx.fillStyle = selected ? 'rgba(255,209,102,0.16)' : 'rgba(255,255,255,0.05)';
  ctx.strokeStyle = cursor ? '#ffd166' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = cursor ? 2.4 : 1.2;
  ctx.beginPath();
  ctx.roundRect(row.x, row.y, row.w, row.h, 10);
  ctx.fill();
  ctx.stroke();
}

// The day's ledger by lantern light: what was caught, what it was worth,
// and the grade the pier gives you.
export function drawSettlement(ctx, day, summary, t) {
  const x = W / 2 - 430;
  const y = 80;
  panel(ctx, x, y, 860, 560, 0.94);
  text(ctx, `Day ${day.day} — the ledger`, x + 40, y + 44, 36, '#ffe9b8', 'left', 800);
  text(ctx, summary.grade, x + 786, y + 62, 92, '#ffd166', 'center', 800);
  text(ctx, 'grade', x + 786, y + 118, 16, DIM, 'center');
  const rows = [
    ['Fish caught', `${summary.catches}  (${summary.variety} species)`],
    ['Earned at the pier', `${summary.earned} coins`],
    ['Spent on bait & gear', `${summary.spent} coins`],
    ['Net for the day', `${summary.net >= 0 ? '+' : ''}${summary.net} coins`],
    ['Coins in pocket', `${summary.coins}`],
    ['Log completeness', `${summary.logSeen}/${summary.logTotal} species`],
    ['Day score', `${summary.score} pts`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 44, y + 112 + i * 40, 20, DIM);
    text(ctx, value, x + 470, y + 112 + i * 40, 21, INK, 'right');
  });
  if (summary.best) {
    const species = speciesById(summary.best.speciesId);
    text(ctx, 'BEST CATCH', x + 44, y + 408, 15, '#9fd8d2');
    drawFish(ctx, species, x + 215, y + 452, Math.min(1.9, 280 / species.len), 1, t, { wagSpeed: 4 });
    text(ctx, `${species.name} · ${summary.best.kg.toFixed(2)} kg · ${summary.best.coins} coins`,
      x + 44, y + 514, 21, RARITY_COLOR[species.rarity]);
  }
  // Every fish of the day, in a row.
  day.catches.slice(-9).forEach((c, i) => {
    const species = speciesById(c.speciesId);
    drawFish(ctx, species, x + 540 + (i % 3) * 104, y + 300 + Math.floor(i / 3) * 72,
      Math.min(0.8, 88 / species.len), 1, t + i, { wag: 0.05 });
  });
  text(ctx, 'ENTER — fish another day (coins, gear and log carry over)',
    W / 2, y + 536, 19, '#ffffff', 'center', 700);
}

export function drawHelp(ctx) {
  panel(ctx, W / 2 - 360, 150, 720, 420, 0.94);
  text(ctx, 'How to fish The Lantern Below', W / 2, 196, 30, '#ffe9b8', 'center', 800);
  const lines = [
    'Aim with ← → or the mouse. Hold SPACE (or press) to charge, release to cast.',
    'Where the bobber lands is the spot: reed shallows, open water, deep channel,',
    'and the wreck — the far water needs a longer rod from the shop (B).',
    '',
    'Watch the fish under the bobber. Nibbles dip it; the real bite plunges it.',
    'Strike then, not before. Bait, weather, dusk and moonrise change who bites.',
    '',
    'In the fight, hold to reel while the fish rests. Ease off through surges,',
    'dives and leaps — the tension gauge and the bending rod tell you when.',
    'Land fish, fill the log, and see what the day was worth at midnight.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 248 + i * 32, 18.5, INK, 'center', 500));
  text(ctx, 'H or ESC to close', W / 2, 532, 16, DIM, 'center');
}
