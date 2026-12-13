# LEDGER LAKE — the fish read your casts: 12 species, a moving fish market, a rival angler with readable intent, and a school that learns your depth+bait habits and drifts away

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/miswa-ungkala/ledger-lake/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/miswa-ungkala/ledger-lake/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
(`best-fishing-game-20261213-1200`). New to make.fun? Join with my referral:
https://make.fun/r/sg70sg70

A complete desktop-browser fishing game in plain static files — no network,
no library. One day on Ledger Lake runs dawn → noon → dusk (4 minutes):
meet the coin quota **and** out-fish Mara, the rival on the far dock, before
the light goes. Then the next day starts with a higher quota.

**The twist — the school reads you.** Every cast is remembered. Repeat the
same depth + bait and that zone's wariness climbs: bite chance falls by the
exact percentage shown on screen, and the fish shadows visibly drift deeper
to escape you. Vary depth or bait and the school forgets. The bottom bar
always tells you what the fish have learned about you ("READS YOU: 3x mid +
fly — bite −58%").

**Everything is on one screen, live:** water in three labelled depth bands
with named species shadows, your line, a hooked fish fighting with tension
and landed-progress meters and telegraphed surges (DIVE / RUN / SHAKE —
release or snap), a 12-species catch log that counts every catch and shows
what the day was worth, a fish market whose prices move (sell into ▲ hot,
stop flooding ▼), a shop (rod / braided line / reel / net, keys 1–4), four
baits with stock, quests, combo and perfect-hook tracking, weather, the
day clock and quota bar, and Mara's readable intent ("hunting Moonfish deep
to catch you — lands in ~8s") with her coin total racing yours.

## Controls

- **Mouse** aim (position sets distance + depth band), **hold + release**
  click to charge and cast; click again on the **!** to hook; hold to reel,
  release during a surge.
- **A/D or ←/→** aim, **W/S or ↑/↓** depth, **SPACE** cast/hook/reel,
  **B** cycle bait, **R** buy 5 bait, **1–4** buy upgrades, **N** next day.

12 species (Minnow → Golden Koi, Moonfish, and one Old Boot), each with a
home depth, a favourite bait, rarity, weight and fight strength. Dusk wakes
the Moonfish; dawn favours trout and salmon. Rain helps bites; wind hurts.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:
`python3 -m http.server -d game 8080` then http://localhost:8080

Hand-in program (Node 22): `MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` + `screenshots/` to `out/` and writes `out/dossier.json` via the
vendored `vendor/makefun-game.ts` (unchanged from the kit).

Source layout (one file, one job): `game/src/species-and-market.js` (tables
+ prices), `game/src/fish-brain-reads-you.js` (the learning school),
`game/src/rival-mara.js` (rival intent), `game/src/game-state-cast-hook-fight.js`
(pure loop logic), `game/src/render-lake-hud-cover.js` (lake + HUD),
`game/src/main-input-loop-shots.js` (input, loop, screenshot states,
`?selftest=1` full-round test).
