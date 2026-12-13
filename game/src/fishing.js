// The fishing itself: the cast's flight, the wait and the bite, and the
// fight. Pure simulation stepped by main.js, so the rules test can hook,
// land and lose fish without a browser. The catch needs reading: every
// species telegraphs its mood, and reeling against a surge is how lines snap.
import { LINE_FORGIVE, REEL_SPEED, ROD_TIP, WATER_Y, spotAt } from './config.js';
import { clamp } from './random.js';

// ---- the cast -------------------------------------------------------------
// Angle 18..72 degrees, power 0..1. Reach is capped by the rod tier, so a
// longer rod literally opens the far water.
export function castLaunch(angleDeg, power, reach) {
  const angle = (angleDeg * Math.PI) / 180;
  const speed = 330 + power * 620;
  return {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: Math.cos(angle) * speed, vy: -Math.sin(angle) * speed,
    reach, landed: false, spot: null, t: 0,
  };
}
export function stepFlight(bobber, dt) {
  bobber.t += dt;
  bobber.vy += 760 * dt; // gravity
  bobber.x += bobber.vx * dt;
  bobber.y += bobber.vy * dt;
  if (bobber.x > bobber.reach) { bobber.x = bobber.reach; bobber.vx = 0; }
  if (bobber.y >= WATER_Y && bobber.vy > 0) {
    bobber.y = WATER_Y;
    bobber.landed = true;
    bobber.spot = spotAt(bobber.x);
  }
  return bobber.landed;
}
// Where a cast will land, for the aim preview dots.
export function castPreview(angleDeg, power, reach) {
  const ghost = castLaunch(angleDeg, power, reach);
  const points = [];
  for (let i = 0; i < 420 && !ghost.landed; i++) {
    stepFlight(ghost, 1 / 120);
    if (i % 12 === 0) points.push({ x: ghost.x, y: ghost.y });
  }
  return { points, x: ghost.x, spot: spotAt(ghost.x) };
}

// ---- the wait and the bite -------------------------------------------------
// A fish is chosen when the bobber lands and swims in where the player can
// see it. Nibbles dip the bobber; the real bite plunges it and opens a
// strike window. Striking at a nibble spooks the fish.
export function makeWait(rng, species, bait, weather) {
  const lure = bait.lure * weather.bite;
  const approach = rng.range(1.6, 3.4) / lure;
  const nibbleCount = rng.int(1, 3);
  const nibbles = [];
  let t = approach;
  for (let i = 0; i < nibbleCount; i++) {
    t += rng.range(0.7, 1.7) / lure;
    nibbles.push(t);
  }
  const biteAt = t + rng.range(0.8, 1.8) / lure;
  const window = clamp(1.08 - species.rarity * 0.1, 0.52, 1.08);
  return { species, approach, nibbles, biteAt, window, t: 0, nibbled: 0 };
}
// Returns 'waiting' | 'nibble' | 'bite' | 'gone' as time passes.
export function stepWait(wait, dt) {
  wait.t += dt;
  if (wait.t > wait.biteAt + wait.window) return 'gone';
  if (wait.t >= wait.biteAt) return 'bite';
  if (wait.nibbled < wait.nibbles.length && wait.t >= wait.nibbles[wait.nibbled]) {
    wait.nibbled++;
    return 'nibble';
  }
  return 'waiting';
}
export const strikeResult = (wait) =>
  wait.t >= wait.biteAt && wait.t <= wait.biteAt + wait.window ? 'hooked'
    : wait.t < wait.biteAt ? 'spooked' : 'late';

// ---- the fight --------------------------------------------------------------
// Modes the fish cycles through; pull is how hard it takes line, and the
// label is what the player reads. Rest is the time to reel. Surge, dart,
// dive and jump are the times to ease off — or pay for it in tension.
const MODES = {
  rest: { pull: 0.12, label: 'Resting — reel!', tone: 'good' },
  pull: { pull: 0.75, label: 'Pulling steady…', tone: 'warn' },
  windup: { pull: 0.3, label: 'Winding up — get ready to ease…', tone: 'warn' },
  surge: { pull: 1.5, label: 'SURGE — ease off!', tone: 'bad' },
  dart: { pull: 1.15, label: 'Darting sideways!', tone: 'warn' },
  dive: { pull: 1.05, label: 'Diving deep!', tone: 'warn' },
  jump: { pull: 0.9, label: 'It leaps — give line!', tone: 'bad' },
};
const PATTERNS = {
  steady: ['rest', 'pull', 'rest', 'windup', 'surge'],
  darter: ['dart', 'rest', 'dart', 'pull', 'rest'],
  diver: ['dive', 'rest', 'pull', 'dive', 'rest'],
  jumper: ['pull', 'jump', 'rest', 'jump', 'windup', 'surge', 'rest'],
  brute: ['windup', 'surge', 'pull', 'rest', 'windup', 'surge', 'rest'],
};

export function makeFight(rng, species, gear, bobberX) {
  return {
    species, gear,
    dist: clamp(bobberX - 300, 140, 940), // px of line out
    tension: 22,
    stamina: species.stamina,
    staminaMax: species.stamina,
    mode: 'pull', modeT: 0, modeDur: rng.range(0.9, 1.4),
    patternAt: 0, side: rng.chance(0.5) ? -1 : 1,
    strain: 0, t: 0, done: null, // 'caught' | 'snapped' | 'escaped'
    rng,
  };
}
export const modeInfo = (fight) => MODES[fight.mode];
export const staminaFrac = (fight) => clamp(fight.stamina / fight.staminaMax, 0, 1);

function nextMode(fight) {
  const pattern = PATTERNS[fight.species.fight];
  fight.patternAt = (fight.patternAt + 1) % pattern.length;
  fight.mode = pattern[fight.patternAt];
  const tired = 1 - staminaFrac(fight);
  const base = fight.mode === 'rest' ? 1.5 + tired * 1.6
    : fight.mode === 'surge' ? 1.25 - tired * 0.55
    : fight.mode === 'jump' ? 0.85
    : 1.05 - tired * 0.3;
  fight.modeDur = Math.max(0.45, base * fight.rng.range(0.8, 1.25));
  fight.modeT = 0;
  if (fight.mode === 'dart' || fight.mode === 'jump') fight.side *= -1;
  return fight.mode;
}

// Step the fight. `reeling` is the held button. Returns events that fired:
// mode changes, warnings, and the end of the fight.
export function stepFight(fight, dt, reeling) {
  const events = [];
  if (fight.done) return events;
  fight.t += dt;
  fight.modeT += dt;
  if (fight.modeT >= fight.modeDur) events.push(`mode:${nextMode(fight)}`);

  const info = MODES[fight.mode];
  const strength = fight.species.strength * (0.5 + 0.5 * staminaFrac(fight));
  const pull = info.pull * strength;
  const forgive = LINE_FORGIVE[fight.gear.line];

  if (reeling) {
    const gain = REEL_SPEED[fight.gear.reel] * (fight.mode === 'rest' ? 1 : 0.42);
    fight.dist -= gain * dt;
    fight.tension += ((pull * 34 + 7) / forgive) * dt;
    // Working the fish in the sweet zone tires it; so does holding a surge.
    if (fight.tension > 34 && fight.tension < 82) fight.stamina -= 0.055 * dt;
    if (fight.mode === 'rest') fight.stamina -= 0.03 * dt;
  } else {
    fight.tension -= 34 * dt;
    fight.dist += pull * 30 * dt; // it takes line while you ease
    if (fight.mode === 'surge' || fight.mode === 'dive') fight.stamina -= 0.02 * dt;
  }
  fight.tension = clamp(fight.tension, 0, 104);
  fight.stamina = Math.max(0, fight.stamina);

  // The line does not snap the instant the gauge reds: strain builds, the
  // rod screams, and a quick ease still saves the fish.
  if (fight.tension > 92) {
    fight.strain += dt;
    if (fight.strain > 0.1 && fight.strain - dt <= 0.1) events.push('warning');
    if (fight.strain > 0.5) fight.done = 'snapped';
  } else {
    fight.strain = Math.max(0, fight.strain - dt * 2);
  }
  if (!fight.done && fight.dist <= 66) fight.done = 'caught';
  if (!fight.done && fight.dist > 985) fight.done = 'escaped';
  if (fight.done) events.push(fight.done);
  return events;
}

// Where the fish is drawn: line out from the pier, depth by mood.
export function fishPosition(fight, spotDepth) {
  const x = 300 + fight.dist;
  const baseY = WATER_Y + 78 + spotDepth * 195;
  const k = clamp(fight.modeT / fight.modeDur, 0, 1);
  let y = baseY + Math.sin(fight.t * 2.1) * 8;
  if (fight.mode === 'dive') y += Math.sin(k * Math.PI) * 95;
  if (fight.mode === 'jump') y = WATER_Y - Math.sin(k * Math.PI) * 118;
  if (fight.mode === 'dart') y += Math.sin(k * Math.PI * 2) * 26;
  return { x, y, airborne: fight.mode === 'jump' };
}
