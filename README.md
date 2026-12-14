# lanternmere

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/VonzyCelin/lanternmere/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/VonzyCelin/lanternmere/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Lanternmere is a dawn-to-dusk fishing game on a lantern-lit mountain lake. Hold to charge your cast and release in the sweet spot (wind drifts the bobber), tell fake nibbles from the real bite, then fight surging, leaping fish on a tension meter — hold to reel, release before the line snaps, and steer with A/D to follow each surge. Twenty original species (common sprats to two legendaries, plus golden variants) live across four spots — Lantern Dock, Reed Beds, Slate Rocks and The Deep Hole — each with its own depth, strength and nibble habits. Every catch sells for coins AND drops crafting parts (scales, fins, glowpearls) for the workbench: craft a Chum Slick for faster bites, a Scale Lure that draws rarities and silences nibblers, a Glowpearl Charm that quadruples golden odds — or a Lantern Offering that summons Old Lanternmere, a three-stage leviathan boss fight (The Stirring, Lantern Fury, Last Light) with glowing weak-point windows and a 500-coin bounty. Coins fund Mara's tackle shop (four rods, three lines, four baits, lantern/creel/rowboat extras), streaks multiply value, a villager order pays a daily bonus, the livewell tracks today's haul by weight and worth, the logbook journals all 20 species with record weights and golden catches, and a five-day ledger tallies every day. Days run from dawn to dusk with changing weather and wind, an end-of-day tally, and a persistent save. All art is canvas-drawn in code and every sound is synthesized with WebAudio — no assets, no network.

## Play

Open `game/index.html` in a desktop browser — no build step, no network. Or serve it:

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000
```

- Hold CLICK or SPACE to charge the cast, release in the green sweet spot. Mouse aim nudges the landing spot.
- Little bobber dips are fake nibbles. Strike (click / SPACE) only on the red **!** — early in the window is a perfect hook, +25% value.
- Reeling: HOLD to reel, RELEASE when tension nears red, follow surges with A/D or ←/→.
- Keys 1–4 switch spots (two unlock with coins), B opens the shop, C the crafting workbench, L the logbook, H help, M mute, P pause.
- Catches drop scales/fins/glowpearls: craft chum, lures and charms at the workbench [C], or sink a Lantern Offering at the Deep Hole to fight the leviathan boss — reel hard on its weak-point windows.
- `?seed=...` makes a reproducible lake; progress saves to localStorage between days.

## Source layout

- `game/js/species.js` — 20 species, 4 spots, rods/lines/baits/extras, villager orders (all data)
- `game/js/state.js` — seeded RNG, save file, day cycle, weather/wind, economy, records, five-day ledger
- `game/js/scene.js` — painted lake: sky by time of day, mountains, water, dock, angler, fish shapes, particles
- `game/js/fishing.js` — cast, nibbles, bite window, tension reel fight with surges and leaps
- `game/js/panels.js` — HUD, livewell, order card, power/tension meters, bite cue, catch card
- `game/js/crafting.js` — workbench: parts from catches, chum/lure/charm recipes with real effects, Lantern Offering
- `game/js/boss.js` — Old Lanternmere: 3-stage leviathan boss fight, weak-point windows, offering summon, boss HUD
- `game/js/shop.js` — tackle shop, collection logbook, help, title screen, day tally
- `game/js/audio.js` — synthesized WebAudio effects and lake ambience
- `game/js/main.js` — input, frame loop, deterministic `?shot=` screenshot staging
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
