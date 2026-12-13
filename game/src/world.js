// The day itself: clock, weather, coins, gear, the catch log and the
// settlement. Pure state and rules — no drawing, no DOM — so the rules test
// can play whole days headlessly.
import { BAITS, CAST_MINUTES, DAY_END, DAY_START, GEAR, WEATHERS, phaseAt } from './config.js';
import { SPECIES, speciesById } from './species.js';

export function makeWeatherSchedule(rng) {
  // One weather per two hours from 16:00. Moonrise owns a clear night slot
  // most days; rain is the other gift. The forecast is shown in the shop.
  const slots = [];
  const moonriseSlot = rng.int(2, 3); // 20:00 or 22:00
  for (let i = 0; i < 4; i++) {
    let id;
    if (i === moonriseSlot && rng.chance(0.85)) id = 'moonrise';
    else if (i >= 2 && id === undefined && rng.chance(0.3)) id = 'rain';
    else id = rng.pick(['calm', 'breeze', 'calm', 'breeze', 'rain']);
    slots.push(id);
  }
  return slots;
}
export const weatherAt = (schedule, minutes) => {
  const slot = Math.min(3, Math.max(0, Math.floor((minutes - DAY_START) / 120)));
  return { id: schedule[slot], ...WEATHERS[schedule[slot]], slot };
};

export function newDay(rng, carried = {}) {
  return {
    day: carried.day ?? 1,
    minutes: DAY_START,
    weather: makeWeatherSchedule(rng),
    coins: carried.coins ?? 40,
    gear: carried.gear ?? { rod: 0, reel: 0, line: 0 },
    baitId: 'worm',
    catches: [], // today's fish: {speciesId, kg, coins, trophy, spotId, minutes}
    log: carried.log ?? {}, // speciesId -> {count, bestKg} across all days
    casts: 0,
    escapes: 0,
    spent: 0,
    earned: 0,
    over: false,
  };
}

export const phase = (day) => phaseAt(day.minutes);
export const weather = (day) => weatherAt(day.weather, day.minutes);
export const bait = (day) => BAITS.find((b) => b.id === day.baitId);
export const clockLabel = (minutes) => {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// A cast is paid for when the bobber lands; if the player cannot afford the
// chosen bait the worm goes on instead, so a day never dead-ends.
export function payForCast(day) {
  let chosen = bait(day);
  if (day.coins < chosen.cost) {
    day.baitId = 'worm';
    chosen = bait(day);
  }
  day.coins -= chosen.cost;
  day.spent += chosen.cost;
  day.casts++;
  return chosen;
}

// Every resolved cast — caught, escaped, snapped, stolen — moves the clock.
export function advanceClock(rng, day) {
  day.minutes += Math.round(rng.range(CAST_MINUTES[0], CAST_MINUTES[1]));
  if (day.minutes >= DAY_END) {
    day.minutes = DAY_END;
    day.over = true;
  }
  return day.over;
}

export function recordCatch(day, caught, spotId) {
  const entry = { ...caught, spotId, minutes: day.minutes };
  day.catches.push(entry);
  day.coins += caught.coins;
  day.earned += caught.coins;
  const seen = day.log[caught.speciesId] ?? { count: 0, bestKg: 0 };
  const isNew = seen.count === 0;
  seen.count++;
  seen.bestKg = Math.max(seen.bestKg, caught.kg);
  day.log[caught.speciesId] = seen;
  return { entry, isNew };
}

export function buyGear(day, gearId) {
  const track = GEAR.find((g) => g.id === gearId);
  const tier = day.gear[gearId];
  if (!track || tier >= 2) return { ok: false, why: 'already the best' };
  const price = track.prices[tier];
  if (day.coins < price) return { ok: false, why: 'not enough coins' };
  day.coins -= price;
  day.spent += price;
  day.gear[gearId] = tier + 1;
  return { ok: true, price, tier: tier + 1, name: track.tiers[tier + 1] };
}

export const logCount = (day) => SPECIES.filter((s) => day.log[s.id]?.count > 0).length;
export const bestCatch = (day) =>
  day.catches.reduce((best, c) => (!best || c.coins > best.coins ? c : best), null);

// What the day was worth: coins earned, the log it filled, and a grade that
// rewards variety and rarity over grinding minnows.
export function settleDay(day) {
  const best = bestCatch(day);
  const rarest = day.catches.reduce(
    (r, c) => Math.max(r, speciesById(c.speciesId).rarity), 0);
  const variety = new Set(day.catches.map((c) => c.speciesId)).size;
  const score = day.earned + variety * 18 + rarest * 30 + day.catches.length * 4;
  const grade = score >= 720 ? 'S' : score >= 460 ? 'A' : score >= 290 ? 'B'
    : score >= 160 ? 'C' : 'D';
  return {
    catches: day.catches.length,
    earned: day.earned,
    spent: day.spent,
    net: day.earned - day.spent,
    coins: day.coins,
    best,
    rarest,
    variety,
    logSeen: logCount(day),
    logTotal: SPECIES.length,
    score,
    grade,
  };
}
