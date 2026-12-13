# Tideledger — 12 species, 3 rods, 4 baits, 7 quota days

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Kikuk00/makefun-best-fishing-game-20261213-1200/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Kikuk00/makefun-best-fishing-game-20261213-1200/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A golden-hour pier fishing game. Every fish goes in the ledger, and every
day must pay: you have 120 seconds of light to meet the day's coin quota,
seven days running, or the ledger closes. Somewhere in the deep channel,
Old Gildscale — a golden legendary — is waiting for a glow moth.

## How to play

1. **Aim & cast** — hold SPACE or the mouse to charge cast power, release to
   cast. Where the bobber lands matters: the Shallows, the Reedbed and the
   Deep Channel hold different fish.
2. **Wait for the bite** — shadows circle the bobber, nibbles dip it. Strike
   (click / SPACE) the instant it dunks and the "!" pops. Too early spooks
   the fish; too late and it is gone.
3. **Fight the fish** — hold to reel, release to ease. Fish surge in
   telegraphed bursts: reel through a surge and the line snaps; sit on slack
   and the hook falls out. Read the tension bar, not the button.
4. **Log & shop** — every catch is counted, weighed and priced in the catch
   log. Spend coins on better rods, rarer baits, braided line and a lantern
   that buys 30 more seconds of light.

## Features (all numbers real)

- **12 species** across 5 rarities (Common → Legendary), each with its own
  procedural art, weight range, price, fight strength, favourite bait and
  home depth zone
- **3 rod tiers** (cast distance, reel speed, line tolerance), **4 baits**
  (rare-fish luck from 1x to 4.6x), **7 shop upgrades** in total
- **3 depth zones** chosen by cast power, shown on the power meter
- **120-second days**, 7 days to victory, escalating daily coin quotas
- Tension fight with surge telegraphs, slack escape, line snap, leaping fish
- Catch log (count, best weight, value per species, day worth) + tackle shop
- Synthesized WebAudio: whoosh, splash, bite plip, reel clicks, tension
  creak, rarity fanfares, water-and-birds ambience — no audio files
- Animated golden-hour lake: sinking sun, glitter, hills, pines, pier,
  lantern, reeds, lily pads, underwater shadows and bubbles

## Controls

| Input | Action |
|---|---|
| Hold SPACE / mouse | Charge cast, then reel while fighting |
| Release | Cast |
| Click / SPACE on the bite | Hook the fish |
| Mouse height / ↑ ↓ | Rod angle |
| L | Catch log |
| S | Tackle shop (click or 1–7 to buy) |
| B | Cycle bait |
| P / Esc | Pause |
| M | Mute |
| R | Restart |

## Run it

Static files, no build step, no network. Serve the `game/` folder with any
static server (or `node serve.ts` from the repo root) and open it in a
desktop browser.

Screenshot staging: `?shot=cover|fight|catch|shop&seed=N` renders
deterministic staged states of the real game for the entry screenshots.
