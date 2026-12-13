// The Lantern Below — main loop and state machine. One pier, one day from
// afternoon to midnight: aim and cast, read the bite, fight the fish, sell
// the day to the ledger. Screens: title, play, shop/log, settlement, help.
import { makeAudio } from './audio.js';
import { BAITS, H, ROD_REACH, W, WATER_Y, spotAt } from './config.js';
import {
  castLaunch, castPreview, fishPosition, makeFight, makeWait, modeInfo,
  staminaFrac, stepFight, stepFlight, stepWait, strikeResult,
} from './fishing.js';
import { drawCatchCard, drawHelp, drawHud, drawSettlement, drawShop, drawTension, drawTitle, shopRows } from './hud.js';
import { makeInput } from './input.js';
import { clamp, makeRng } from './random.js';
import { drawScene, makeAmbient, stepAmbient } from './scene.js';
import { pickSpecies, rollCatch, speciesById } from './species.js';
import { setupShot } from './shots.js';
import {
  advanceClock, bait, buyGear, newDay, payForCast, phase, recordCatch, settleDay, weather,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261213) || 20261213;

const game = {
  screen: 'title',
  phase: 'aim', // aim | charging | flying | waiting | fight | card
  rng: makeRng(seed),
  ambient: null,
  day: null,
  t: 0,
  aimAngle: 44,
  power: 0.55,
  powerDir: 1,
  flight: null,
  bobber: { x: 0, y: WATER_Y, visible: false, dip: 0 },
  spot: null,
  wait: null,
  approach: null,
  fight: null,
  card: null,
  summary: null,
  banner: null,
  particles: [],
  rings: [],
  dipT: 0,
  biteShown: false,
  shopCursor: 0,
  shopMessage: '',
  paused: false,
  help: false,
  best: null,
  reelClickT: 0,
  creakT: 0,
  shot: shotName,
};
game.ambient = makeAmbient(makeRng(seed ^ 0x9e37));
const audio = makeAudio();

function loadCarried() {
  if (shotName) return {};
  try {
    const saved = JSON.parse(localStorage.getItem('lantern-below') ?? '{}');
    game.best = saved.best ?? null;
    return saved.carried ?? {};
  } catch { return {}; }
}
function save() {
  if (shotName) return;
  try {
    localStorage.setItem('lantern-below', JSON.stringify({
      best: game.best,
      carried: { coins: game.day.coins, gear: game.day.gear, log: game.day.log, day: game.day.day },
    }));
  } catch { /* private mode: the day still plays */ }
}
game.day = newDay(game.rng, loadCarried());

function say(str) { statusEl.textContent = str; }
function banner(str, opts = {}) {
  game.banner = { str, age: 0, ...opts };
  say(str);
}
function splash(x, y, count, color = 'rgba(230,250,250,0.9)', power = 1) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + game.rng.range(-8, 8), y,
      vx: game.rng.range(-70, 70) * power, vy: game.rng.range(-190, -60) * power,
      r: game.rng.range(1.6, 4.2), life: 0, maxLife: game.rng.range(0.45, 0.95), color, gravity: 520,
    });
  }
}
function bubbles(x, y, count) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + game.rng.range(-46, 46), y: y + game.rng.range(-16, 16),
      vx: game.rng.range(-12, 12), vy: game.rng.range(-58, -26),
      r: game.rng.range(1.6, 4.6), life: 0, maxLife: game.rng.range(0.6, 1.4),
      color: 'rgba(210,245,245,0.75)', gravity: -60,
    });
  }
}
function ring(x, big = false) {
  game.rings.push({ x, r: big ? 16 : 8, alpha: big ? 0.95 : 0.6, width: big ? 3.4 : 2, speed: big ? 130 : 70 });
}

const input = makeInput(canvas, (action, pointer) => {
  audio.unlock();
  if (action === 'mute') { banner(audio.toggleMute() ? 'Sound off' : 'Sound on', { size: 34, y: 120 }); return; }
  if (game.help) { if (action === 'help' || action === 'back' || action === 'confirm') game.help = false; return; }
  if (action === 'help') { game.help = true; return; }
  if (action === 'pause' && game.screen === 'play') { game.paused = !game.paused; return; }
  if (game.paused) return;
  if (game.screen === 'title') {
    if (action === 'confirm' || action === 'primary-down') startDay();
    return;
  }
  if (game.screen === 'settle') {
    if (action === 'confirm' || action === 'primary-down') nextDay();
    return;
  }
  if (game.screen === 'shop') { shopAction(action, pointer); return; }
  // play screen
  if (action === 'shop' && game.phase === 'aim') { game.screen = 'shop'; game.shopMessage = ''; return; }
  if (action === 'end-day' && game.phase === 'aim') { finishDay(); return; }
  if (action.startsWith('bait-') && (game.phase === 'aim')) {
    game.day.baitId = BAITS[Number(action.slice(5)) - 1].id;
    banner(`${bait(game.day).name} on the hook`, { size: 30, y: 118 });
    return;
  }
  if (action === 'primary-down') primaryDown();
  if (action === 'primary-up') primaryUp();
  if (action === 'confirm' && game.phase === 'card') dismissCard();
});

function startDay() {
  game.screen = 'play';
  game.phase = 'aim';
  banner(`Day ${game.day.day} — ${weather(game.day).name.toLowerCase()} water`, { size: 36, y: 118 });
}
function nextDay() {
  const carried = { coins: game.day.coins, gear: game.day.gear, log: game.day.log, day: game.day.day + 1 };
  game.day = newDay(game.rng, carried);
  game.summary = null;
  game.card = null;
  game.fight = null;
  game.wait = null;
  game.bobber.visible = false;
  save();
  startDay();
}
function finishDay() {
  game.summary = settleDay(game.day);
  if (!game.best || game.summary.score > game.best.score) {
    game.best = { score: game.summary.score, grade: game.summary.grade, catches: game.summary.catches };
  }
  game.screen = 'settle';
  audio.settle();
  save();
  say(`Day over. Grade ${game.summary.grade}, ${game.summary.catches} caught, net ${game.summary.net} coins.`);
}

function primaryDown() {
  if (game.phase === 'aim') {
    game.phase = 'charging';
    game.power = 0;
    game.powerDir = 1;
  } else if (game.phase === 'waiting') {
    strike();
  } else if (game.phase === 'card') {
    dismissCard();
  }
}
function primaryUp() {
  if (game.phase !== 'charging') return;
  const reach = ROD_REACH[game.day.gear.rod];
  game.flight = castLaunch(game.aimAngle, game.power, reach);
  game.bobber.visible = true;
  game.phase = 'flying';
  audio.cast();
}

function landCast() {
  const spot = game.flight.spot;
  game.spot = spot;
  game.bobber.x = game.flight.x;
  game.bobber.y = WATER_Y;
  game.bobber.dip = 0;
  const chosen = payForCast(game.day);
  splash(game.bobber.x, WATER_Y, 26);
  ring(game.bobber.x, true);
  audio.splash();
  beginWait(chosen);
  banner(`${spot.name} — ${chosen.name}`, { size: 32, y: 118 });
}
function beginWait(chosenBait = bait(game.day)) {
  const species = pickSpecies(game.rng, {
    spotId: game.spot.id, phase: phase(game.day), weather: weather(game.day), bait: chosenBait,
  });
  game.wait = makeWait(game.rng, species, chosenBait, weather(game.day));
  const fromLeft = game.rng.chance(0.5);
  game.approach = {
    species,
    x: game.bobber.x + (fromLeft ? -260 : 260),
    y: WATER_Y + 130 + game.spot.depth * 150,
    scale: clamp(150 / species.len, 0.9, 1.9),
  };
  game.biteShown = false;
  game.phase = 'waiting';
}

function strike() {
  const result = strikeResult(game.wait);
  if (result === 'hooked') {
    const species = game.wait.species;
    game.fight = makeFight(game.rng, species, game.day.gear, game.bobber.x);
    game.approach = null;
    game.wait = null;
    game.bobber.visible = false;
    game.phase = 'fight';
    splash(game.bobber.x, WATER_Y, 34, 'rgba(230,250,250,0.95)', 1.25);
    ring(game.bobber.x, true);
    audio.hook();
    banner('HOOKED!', { size: 46, y: 132, color: '#9fe8a8' });
  } else if (result === 'spooked') {
    banner('Too early — it spooked!', { size: 38, y: 132, color: '#ffb59a' });
    audio.spook();
    splash(game.bobber.x, WATER_Y, 16);
    game.approach = null;
    beginWait(); // same bait, a warier fish; no extra cost
    game.wait.approach *= 1.5;
  }
}

function resolveCast() {
  game.fight = null;
  game.wait = null;
  game.approach = null;
  game.bobber.visible = false;
  const over = advanceClock(game.rng, game.day);
  save();
  if (over) finishDay();
  else game.phase = 'aim';
}
function landFish() {
  const species = game.fight.species;
  const caught = rollCatch(game.rng, species);
  const { isNew } = recordCatch(game.day, caught, game.spot.id);
  game.card = { caught, species, isNew, total: game.day.catches.length };
  game.phase = 'card';
  splash(392, WATER_Y, 44, 'rgba(230,250,250,0.95)', 1.5);
  ring(392, true);
  audio.splash(true);
  audio.caught(species.rarity);
  setTimeout(() => audio.coin(), 260);
  banner(`${species.name}!`, { size: 44, y: 132, color: '#ffe9b8' });
  save();
}
function dismissCard() {
  game.card = null;
  resolveCast();
}

function shopAction(action, pointer) {
  const rows = shopRows();
  if (action === 'shop' || action === 'back') { game.screen = 'play'; return; }
  if (action === 'up') game.shopCursor = (game.shopCursor + rows.length - 1) % rows.length;
  else if (action === 'down') game.shopCursor = (game.shopCursor + 1) % rows.length;
  else if (action.startsWith('bait-')) {
    game.shopCursor = Number(action.slice(5)) - 1;
    shopChoose();
  } else if (action === 'confirm') shopChoose();
  else if (action === 'pointer-down' && pointer) {
    const at = rows.findIndex((r) => pointer.x >= r.x && pointer.x <= r.x + r.w
      && pointer.y >= r.y && pointer.y <= r.y + r.h);
    if (at >= 0) { game.shopCursor = at; shopChoose(); }
  }
}
function shopChoose() {
  const row = shopRows()[game.shopCursor];
  if (row.kind === 'bait') {
    game.day.baitId = row.id;
    game.shopMessage = `${bait(game.day).name} on the hook for the next cast.`;
    audio.buy();
  } else {
    const result = buyGear(game.day, row.id);
    if (result.ok) {
      game.shopMessage = `${result.name} bought — feel it on the next cast.`;
      audio.buy();
      save();
    } else {
      game.shopMessage = result.why === 'already the best' ? 'Already the best on the pier.' : 'Not enough coins yet — catch something.';
      audio.denied();
    }
  }
}

function update(dt) {
  game.t += dt;
  if (game.banner) {
    game.banner.age += dt;
    if (game.banner.age > 1.7) game.banner = null;
  }
  for (const p of game.particles) {
    p.life += dt;
    p.vy += (p.gravity ?? 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  game.particles = game.particles.filter((p) => p.life < p.maxLife);
  for (const r of game.rings) { r.r += r.speed * dt; r.alpha -= dt * 0.85; }
  game.rings = game.rings.filter((r) => r.alpha > 0);
  const flee = game.phase === 'fight' && game.fight
    ? fishPosition(game.fight, game.spot?.depth ?? 0.6) : null;
  stepAmbient(game.ambient, dt, game.t, flee);
  if (game.screen !== 'play' || game.paused || game.help) return;

  if (game.phase === 'aim' || game.phase === 'charging') {
    if (input.aimLeft) game.aimAngle = clamp(game.aimAngle + 52 * dt, 16, 74);
    if (input.aimRight) game.aimAngle = clamp(game.aimAngle - 52 * dt, 16, 74);
    if (input.pointer && game.phase === 'aim') {
      const dx = Math.max(60, input.pointer.x - 300);
      const dy = clamp(WATER_Y - input.pointer.y, -40, 240);
      game.aimAngle = clamp(24 + (dy / Math.max(1, dx)) * 46, 16, 74);
    }
    if (game.phase === 'charging') {
      game.power += game.powerDir * dt * 1.05;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
    }
  } else if (game.phase === 'flying') {
    if (stepFlight(game.flight, dt)) landCast();
    game.bobber.x = game.flight.x;
    game.bobber.y = game.flight.y;
  } else if (game.phase === 'waiting') {
    updateWait(dt);
  } else if (game.phase === 'fight') {
    updateFight(dt);
  }
}

function updateWait(dt) {
  const event = stepWait(game.wait, dt);
  const baitX = game.bobber.x;
  const baitY = WATER_Y + 52;
  const a = game.approach;
  if (a) {
    // Swim in, circle the bait, then commit on the bite.
    const circling = game.wait.t > game.wait.approach;
    const targetX = baitX + (circling ? Math.sin(game.t * 0.9) * 74 : 0);
    const targetY = baitY + (circling ? 26 + Math.cos(game.t * 1.3) * 14 : 30);
    const speed = event === 'bite' ? 0 : 150;
    a.x += clamp(targetX - a.x, -speed * dt, speed * dt);
    a.y += clamp(targetY - a.y, -speed * dt, speed * dt);
    if (event === 'bite') { a.x = baitX + 30; a.y = baitY + 12; }
  }
  if (game.dipT > 0) game.dipT -= dt;
  game.bobber.dip = event === 'bite' ? 21 : game.dipT > 0 ? Math.sin((0.32 - game.dipT) / 0.32 * Math.PI) * 7 : 0;
  if (event === 'nibble') {
    game.dipT = 0.32;
    ring(game.bobber.x);
    audio.nibble();
  } else if (event === 'bite' && !game.biteShown) {
    game.biteShown = true;
    ring(game.bobber.x, true);
    ring(game.bobber.x);
    splash(game.bobber.x, WATER_Y, 18);
    audio.bite();
    banner('STRIKE!', { size: 58, x: game.bobber.x, y: WATER_Y - 74, color: '#ffd166' });
  } else if (event === 'gone') {
    banner('Too late — bait stolen', { size: 38, y: 132, color: '#ffb59a' });
    audio.spook();
    game.day.escapes++;
    resolveCast();
  }
}

function updateFight(dt) {
  const fight = game.fight;
  const reeling = input.primary;
  const events = stepFight(fight, dt, reeling);
  const pos = fishPosition(fight, game.spot.depth);
  if (reeling) {
    game.reelClickT -= dt;
    if (game.reelClickT <= 0) { audio.reelClick(); game.reelClickT = 0.09; }
  }
  if (fight.tension > 80) {
    game.creakT -= dt;
    if (game.creakT <= 0) { audio.creak(fight.tension); game.creakT = 0.22; }
  }
  if (fight.mode === 'surge' || fight.mode === 'dart') bubbles(pos.x, pos.y, 1);
  for (const event of events) {
    if (event === 'mode:jump') splash(pos.x, WATER_Y, 22, 'rgba(230,250,250,0.95)', 1.2);
    if (event === 'mode:surge') { bubbles(pos.x, pos.y, 14); audio.splash(); }
    if (event === 'warning') banner('LINE SCREAMING!', { size: 36, y: 128, color: '#ff8a75' });
    if (event === 'caught') landFish();
    if (event === 'snapped') {
      banner('The line snapped!', { size: 42, y: 132, color: '#ff8a75' });
      audio.snap();
      game.day.escapes++;
      resolveCast();
    }
    if (event === 'escaped') {
      banner('It took all the line…', { size: 42, y: 132, color: '#ffb59a' });
      audio.spook();
      game.day.escapes++;
      resolveCast();
    }
  }
}

function buildView() {
  const view = {
    t: game.t,
    minutes: game.day.minutes,
    weatherId: weather(game.day).id,
    ambient: game.ambient,
    particles: game.particles,
    rings: game.rings,
    bobber: game.bobber,
    tension: 0,
    rodBend: 0.06,
    rodAngle: -0.72,
    lean: 0,
    lineTo: null,
    lineTaut: 0,
    aimDots: null,
    aimLanding: null,
    approach: null,
    hooked: null,
    prompt: null,
    banner: game.banner,
  };
  if (game.screen === 'title') {
    view.minutes = 19 * 60 + 24;
    view.weatherId = 'calm';
    view.bobber = { x: 760, y: WATER_Y, visible: true, dip: 0 };
    view.lineTo = { x: 760, y: WATER_Y };
    view.rodBend = 0.18;
    return view;
  }
  if (game.phase === 'aim' || game.phase === 'charging') {
    const preview = castPreview(game.aimAngle, game.phase === 'charging' ? game.power : 0.55, ROD_REACH[game.day.gear.rod]);
    view.aimDots = preview.points;
    view.aimLanding = { x: preview.x };
    view.rodAngle = -0.72 - (game.aimAngle - 44) * 0.006;
    view.rodBend = game.phase === 'charging' ? 0.12 + game.power * 0.3 : 0.08;
    view.prompt = game.phase === 'charging'
      ? `power ${Math.round(game.power * 100)}% — release: ${preview.spot.name}`
      : `hold SPACE to cast · ${bait(game.day).name} · B shop`;
  } else if (game.phase === 'flying') {
    view.lineTo = { x: game.bobber.x, y: game.bobber.y };
    view.rodBend = 0.3;
    view.lean = 0.5;
  } else if (game.phase === 'waiting') {
    view.lineTo = { x: game.bobber.x, y: WATER_Y + 4 };
    view.approach = game.approach;
    view.rodBend = 0.14;
    view.prompt = game.biteShown ? 'STRIKE — SPACE or click!' : 'nibbles lie — wait for the plunge';
  } else if (game.phase === 'fight' && game.fight) {
    const fight = game.fight;
    const pos = fishPosition(fight, game.spot.depth);
    const scale = clamp(215 / fight.species.len, 1.15, 2.6);
    view.hooked = {
      species: fight.species, x: pos.x, y: pos.y, scale,
      mode: fight.mode, modeK: clamp(fight.modeT / fight.modeDur, 0, 1),
    };
    view.lineTo = { x: pos.x + fight.species.len * scale * 0.46, y: pos.y - 4 };
    view.lineTaut = 1;
    view.tension = fight.tension;
    view.rodBend = clamp(0.25 + fight.tension / 115, 0, 1);
    view.rodAngle = -0.62;
    view.lean = input.primary ? 0.75 : -0.35;
    view.prompt = input.primary ? 'reeling…' : 'hold SPACE / press to reel';
  } else if (game.phase === 'card' && game.card) {
    const species = game.card.species;
    const scale = clamp(215 / species.len, 1.15, 2.2);
    const sway = Math.sin(game.t * 1.8) * 9;
    view.hooked = { species, x: 404 + sway, y: 318, scale, mode: 'rest', modeK: 0 };
    view.lineTo = { x: 404 + sway + species.len * scale * 0.46, y: 310 };
    view.lineTaut = 0.85;
    view.rodBend = 0.62;
    view.lean = -0.55;
    view.bobber = { visible: false };
    view.prompt = 'SPACE — back to the water';
  }
  if (game.screen !== 'play') { view.prompt = null; view.banner = null; }
  return view;
}

function render() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1626';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  const view = buildView();
  drawScene(ctx, view);
  if (game.screen === 'title') {
    drawTitle(ctx, game.best);
  } else {
    drawHud(ctx, game.day, view);
    if (game.phase === 'fight' && game.fight && game.screen === 'play') {
      drawTension(ctx, game.fight, modeInfo(game.fight), staminaFrac(game.fight));
    }
    if (game.phase === 'card' && game.card) drawCatchCard(ctx, game.card, game.t);
    if (game.screen === 'shop') drawShop(ctx, game.day, game.shopCursor, game.t, game.shopMessage);
    if (game.screen === 'settle' && game.summary) drawSettlement(ctx, game.day, game.summary, game.t);
  }
  if (game.help) drawHelp(ctx);
  if (game.paused) {
    ctx.fillStyle = 'rgba(8,14,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f4ecd8';
    ctx.font = '700 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — P to resume', W / 2, H / 2);
  }
}

if (shotName) setupShot(game, shotName, { banner, ring, splash, bubbles });
window.__lanternBelow = game;

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.033);
  last = now;
  if (!shotName) update(dt);
  render();
  if (shotName) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
