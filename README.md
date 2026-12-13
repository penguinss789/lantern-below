# lantern-below

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/penguinss789/lantern-below/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/penguinss789/lantern-below/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**The Lantern Below.** One pier, one day from afternoon to midnight, and a
second lantern burning impossibly inside the wreck below. You fish a
side-view cross-section — sky and pier above the waterline, the living
water below it — so the bobber, the fish deciding about your bait, and the
fight are all in one frame. Built for the make.fun competition
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).

## The game

- **Where the bobber lands is the decision.** Reed shallows, open water,
  deep channel and the wreck hold different fish; the far water needs a
  longer rod from the shop, so gear changes the cast itself.
- **Nibbles lie.** The fish that found your bait swims in where you can
  watch it. Nibbles dip the bobber; the real bite plunges it, rings the
  water and shouts STRIKE. Strike early and it spooks; strike late and the
  bait is gone.
- **The catch needs reading, not mashing.** Every species fights in its own
  pattern — steady puller, darter, deep diver, leaper, brute — and surges
  are telegraphed by a wind-up curl. Reel while it rests, ease off through
  the surge, and mind the tension gauge: the line screams before it snaps.
- **Fourteen species, one log.** Sunperch to the Pale Leviathan, each with
  a home spot, a time of day, weather and bait it prefers, and its own
  silhouette. Bait is paid per cast and changes who comes to look; dusk,
  rain and moonrise rotate the water under you.
- **The day is settled.** At midnight the ledger shows what the day was
  worth — caught, earned, spent, best catch, log completeness, grade —
  and coins, gear and log carry into the next day.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). No network, no build step.

| Input | Action |
| --- | --- |
| ← → / mouse | Aim the cast |
| Hold SPACE / press, release | Charge power, cast |
| SPACE / click on the plunge | Strike |
| Hold SPACE / press | Reel — ease off on surges |
| 1–4 | Choose bait |
| B | Pier shop & species log |
| E | End the day early |
| H · P · M | Help · pause · mute |

Touch works the same way: press, hold, release.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## Files

- `game/` — the playable game (plain canvas, no library): `index.html` plus
  `src/` split by job (`config`, `species`, `random`, `world`, `fishing`,
  `fish-art`, `scene`, `hud`, `input`, `audio`, `shots`, `main`).
- `screenshots/` — renders of the game itself: a moonrise surge, the bite
  at dusk, a trophy catch card, and the midnight ledger.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `shots.json` — the four screenshot scenes (`?shot=fight|bite|catch|ledger&seed=1`).

## License

MIT — see `LICENSE`.
