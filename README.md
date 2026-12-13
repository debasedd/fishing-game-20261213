# Embermere — One Evening's Catch

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/debasedd/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/debasedd/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game built for the [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200)
best-fishing-game bounty. No borrowed art, music, names or code: every pixel is
canvas paths and gradients, every sound is synthesized WebAudio.

## The game

You have one evening on Embermere, 17:00 to dark at 20:00. Cast from the
lantern dock, read the bobber, strike on the bite, and reel against the line
tension — ease off when the fish runs or the line snaps.

- **Three spots** — Reed Shallows, Lantern Dock, Sunken Chapel — and a cast
  whose power picks the depth zone: farther is deeper, deeper is rarer.
- **Twelve species**, from Ember Minnow to the dusk-only Moonfish, each with
  its own depth, bait preference, weight range, fight strength and price.
- **Bait and rods**: Glow Worm, Ember Moth and Moon Leech tempt better fish;
  Carbon and Emberglass rods forgive a harder fight. The catch pays for both.
- **A logbook** that counts every catch and shows what the day was worth,
  plus a quest: 5 fish worth 220 coins before dark.
- Evening breeze that bends the cast, nibbles that lie, a dusk bite that
  wakes the rare fish, fireflies, and an end-of-evening summary.

## Controls

Hold SPACE or mouse to charge the cast, release to throw. Press again to
strike on the `!`. Hold to reel, release when it runs. Spots `1/2/3`, bait
`Q/E`, logbook `B`, shop `S`, pause `P`, restart `R`, mute `M`.

## Run it

Static files, no build step, no network: serve `game/` with any static
server, or `node serve.ts` then open http://localhost:8080.
Deterministic screenshot states: `?shot=cover|catch|wait|title&seed=1`.

`node logic-test.mjs` runs the pure-logic tests (cast, species, reel fight,
shop, logbook, clock). `main.ts` hands the entry in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

## Layout

- `game/src/config.js` — spots, baits, rods, clock, quest
- `game/src/species.js` — the twelve fish and how one is chosen
- `game/src/cast.js` — power meter, distance, depth zones, bite timing
- `game/src/reel.js` — the tension fight: runs, danger, snap, escape
- `game/src/shop.js` — bait stock, rod ladder, buying
- `game/src/logbook.js` — catches counted, day valued, quest, summary
- `game/src/render.js` — the sunset lake, angler, fish, line and bobber
- `game/src/hud.js` — ledger bar, meters, catch card, logbook, shop, title
- `game/src/audio.js` — synthesized splashes, bite bell, catch jingle
- `game/src/input.js` — keyboard and mouse as game verbs
- `game/src/main.js` — state machine and deterministic shot staging

MIT licensed.
