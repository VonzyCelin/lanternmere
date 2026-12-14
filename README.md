# lanternmere

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/VonzyCelin/lanternmere/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/VonzyCelin/lanternmere/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Lanternmere is a dawn-to-dusk fishing game on a lantern-lit mountain lake. Hold to charge your cast and release in the sweet spot, tell fake nibbles from the real bite, then fight surging, leaping fish on a tension meter — hold to reel, release before the line snaps, and steer with A/D to follow each surge. Thirteen original species (common minnows to the legendary Old Lanternmere, plus golden variants) live across four spots — Lantern Dock, Reed Beds, Slate Rocks and The Deep Hole — each with its own depth, strength and nibble habits. Catches sell for coins that fund Mara's tackle shop (four rods, three lines, four baits, lantern/creel/rowboat extras), streaks multiply value, a villager order pays a daily bonus, and the logbook tracks every species, record weight and golden catch. Days run from dawn to dusk with changing weather, an end-of-day tally, and a persistent save. All art is canvas-drawn in code and every sound is synthesized with WebAudio — no assets, no network.

## Play

Open `game/index.html` in a desktop browser — no build step, no network. Or serve it:

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000
```

- Hold CLICK or SPACE to charge the cast, release in the green sweet spot. Mouse aim nudges the landing spot.
- Little bobber dips are fake nibbles. Strike (click / SPACE) only on the red **!** — early in the window is a perfect hook, +25% value.
- Reeling: HOLD to reel, RELEASE when tension nears red, follow surges with A/D or ←/→.
- Keys 1–4 switch spots (two unlock with coins), B opens the shop, L the logbook, H help, M mute, P pause.
- `?seed=...` makes a reproducible lake; progress saves to localStorage between days.

## Source layout

- `game/js/species.js` — 13 species, 4 spots, rods/lines/baits/extras, villager orders (all data)
- `game/js/state.js` — seeded RNG, save file, day cycle, economy, records, order progress
- `game/js/scene.js` — painted lake: sky by time of day, mountains, water, dock, angler, fish shapes, particles
- `game/js/fishing.js` — cast, nibbles, bite window, tension reel fight with surges and leaps
- `game/js/panels.js` — HUD, haul log, power/tension meters, bite cue, catch card
- `game/js/shop.js` — tackle shop, collection logbook, help, title screen, day tally
- `game/js/audio.js` — synthesized WebAudio effects and lake ambience
- `game/js/main.js` — input, frame loop, deterministic `?shot=` screenshot staging
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
