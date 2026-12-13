// Deterministic screenshot scenes (?shot=fight|bite|catch|ledger). Each is
// a real state of the game — same simulation objects, same renderer —
// posed at the moment that tells its part of the story, with a fixed clock
// so two renders are byte-identical.
import { WATER_Y, spotAt } from './config.js';
import { makeFight } from './fishing.js';
import { makeRng } from './random.js';
import { speciesById } from './species.js';
import { newDay, settleDay } from './world.js';

function seedDay(game, minutes, weatherSchedule, catches, coins) {
  const rng = makeRng(777);
  game.day = newDay(rng, { coins, gear: { rod: 1, reel: 1, line: 1 }, day: 3 });
  game.day.minutes = minutes;
  game.day.weather = weatherSchedule;
  game.day.catches = catches;
  game.day.earned = catches.reduce((sum, c) => sum + c.coins, 0);
  game.day.spent = 38;
  game.day.casts = catches.length + 2;
  for (const c of catches) {
    const seen = game.day.log[c.speciesId] ?? { count: 0, bestKg: 0 };
    seen.count++;
    seen.bestKg = Math.max(seen.bestKg, c.kg);
    game.day.log[c.speciesId] = seen;
  }
  game.screen = 'play';
  return game.day;
}
const caught = (speciesId, kg, coins, spotId, minutes) =>
  ({ speciesId, kg, coins, trophy: false, spotId, minutes });

export function setupShot(game, name, fx) {
  game.t = 12.4;
  if (name === 'fight') {
    // Cover: moonrise, a trophy Moonfin mid-surge on a taut line, earlier
    // catches already counted in the strip below.
    seedDay(game, 20 * 60 + 42, ['calm', 'breeze', 'moonrise', 'moonrise'], [
      caught('sunperch', 0.72, 9, 'shallows', 990),
      caught('silverdace', 0.94, 12, 'open', 1030),
      caught('ambertrout', 1.86, 41, 'open', 1105),
      caught('mudcarp', 3.4, 22, 'deep', 1150),
      caught('lanternkoi', 2.1, 88, 'shallows', 1205),
      caught('glasseel', 1.2, 39, 'deep', 1230),
    ], 286);
    game.phase = 'fight';
    game.spot = spotAt(800);
    const species = speciesById('moonfin');
    game.fight = makeFight(makeRng(42), species, game.day.gear, 800);
    game.fight.mode = 'surge';
    game.fight.modeT = 0.4;
    game.fight.modeDur = 1.1;
    game.fight.dist = 492;
    game.fight.tension = 79;
    game.fight.stamina = species.stamina * 0.55;
    game.bobber.visible = false;
    fx.bubbles(792, 452, 26);
    fx.splash(800, WATER_Y, 20, 'rgba(230,250,250,0.9)', 1.1);
    fx.banner('SURGE!', { size: 44, x: 688, y: 306, color: '#ff8a75' });
    game.banner.age = 0.5;
  } else if (name === 'bite') {
    // Dusk: the bobber plunges, rings spread, an Amber Trout commits.
    seedDay(game, 18 * 60 + 47, ['calm', 'breeze', 'moonrise', 'calm'], [
      caught('sunperch', 0.66, 8, 'shallows', 990),
      caught('brinepike', 2.7, 44, 'open', 1045),
      caught('silverdace', 1.02, 13, 'open', 1090),
    ], 132);
    game.phase = 'waiting';
    game.spot = spotAt(764);
    game.bobber = { x: 764, y: WATER_Y, visible: true, dip: 21 };
    game.approach = { species: speciesById('ambertrout'), x: 794, y: WATER_Y + 64, scale: 1.85 };
    game.biteShown = true;
    game.wait = { species: speciesById('ambertrout'), t: 4, biteAt: 3.6, window: 0.9 };
    fx.ring(764, true);
    game.rings[game.rings.length - 1].r = 54;
    fx.ring(764);
    game.rings[game.rings.length - 1].r = 30;
    fx.splash(764, WATER_Y, 22);
    fx.banner('STRIKE!', { size: 58, x: 764, y: WATER_Y - 74, color: '#ffd166' });
    game.banner.age = 0.5;
  } else if (name === 'catch') {
    // The fish hangs beside the angler while the card names and counts it.
    seedDay(game, 19 * 60 + 26, ['breeze', 'calm', 'moonrise', 'moonrise'], [
      caught('reedminnow', 0.22, 4, 'shallows', 985),
      caught('sunperch', 0.81, 10, 'shallows', 1022),
      caught('silverdace', 0.9, 11, 'open', 1075),
      caught('ambertrout', 1.64, 37, 'open', 1120),
      caught('embersalmon', 4.62, 124, 'open', 1166),
    ], 238);
    game.phase = 'card';
    game.spot = spotAt(700);
    const species = speciesById('embersalmon');
    game.card = {
      caught: { speciesId: 'embersalmon', kg: 4.62, coins: 124, trophy: true },
      species, isNew: true, total: 5,
    };
    game.bobber.visible = false;
    fx.splash(404, WATER_Y, 30, 'rgba(230,250,250,0.95)', 1.3);
    fx.ring(404, true);
    game.rings[game.rings.length - 1].r = 46;
    fx.banner('Ember Salmon!', { size: 44, y: 132, color: '#ffe9b8' });
    game.banner.age = 0.5;
  } else if (name === 'ledger') {
    // Midnight: the ledger shows what the day was worth.
    seedDay(game, 24 * 60, ['calm', 'breeze', 'rain', 'moonrise'], [
      caught('sunperch', 0.72, 9, 'shallows', 990),
      caught('reedminnow', 0.24, 4, 'shallows', 1018),
      caught('silverdace', 0.94, 12, 'open', 1052),
      caught('brinepike', 2.9, 47, 'shallows', 1096),
      caught('ambertrout', 1.86, 41, 'open', 1138),
      caught('mudcarp', 3.8, 25, 'deep', 1180),
      caught('velvetcat', 5.1, 58, 'deep', 1218),
      caught('lanternkoi', 2.24, 94, 'shallows', 1256),
      caught('moonfin', 2.86, 132, 'deep', 1310),
    ], 512);
    game.day.spent = 96;
    game.summary = settleDay(game.day);
    game.screen = 'settle';
    game.phase = 'aim';
    game.bobber.visible = false;
  }
}
