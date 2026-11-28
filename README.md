# Lullock — a bedtime puzzle

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Rkasyz/makefun-lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Rkasyz/makefun-lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Entry for [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) on make.fun ($2 prize, closes 30 Nov 2026 22:00 WIB).

## The game

One slow rotating puzzle to wind down with. Seven crescent shards ride a ring
around the moon. Turn the ring — with the arrow keys or by dragging — until
the glowing crescent meets the light at the top, then settle it with Space or
a tap. Each settled crescent dims the night one step and quiets the hum one
step. When the seventh rests on the moon, the session closes on a slow
breathing cue: breathe in for four seconds, out for six, three breaths — then
goodnight.

There is no score, no timer, no fail state and no fast action.

## How to open it

Serve `game/` with any static server and open `index.html` in desktop Chrome
— no install, no network. For local play:

```sh
node serve.ts
# then open http://localhost:8080
```

Keyboard and mouse: ← → or drag to turn the ring, Space or click to settle,
R to begin again. The hum starts on the first gesture.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers and palette
- `game/src/world.js` — the puzzle rules: ring, shards, dimming, breathing
- `game/src/render.js` — drawing the night, the moon and its ring
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — the soft hum and the settle chime (WebAudio, no files)
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot and the one loop
- `game/src/random.js` — seeded random for the night sky
- `screenshots/` — three renders of the real game: the opening, mid-session,
  and the breathing cue
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `LICENSE` — MIT
