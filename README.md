# Lumen Diver

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nninhao174-cloud/lumen-diver/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nninhao174-cloud/lumen-diver/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A neon reef arcade game for make.fun's **Make the best arcade game** bounty
($100, 50 places). Dive, grab the glowing pearls, and don't touch the ink
mines or the eels.

## How to play

- **Move** — WASD / arrow keys, or steer with the mouse
- **Dash** — Space
- **Pause** — P · **Restart** — R · **Start** — Enter
- Collect enough pearls to clear each wave. Every wave adds more mines and
  faster eels. Chain pearls within 3 seconds to raise your combo to ×5.
- Gold pearls near mines are worth double — but they grow next to mines.
- Power-ups: **S** Shield (one free hit), **M** Magnet (pearls fly to you),
  **Z** Slow current (hazards crawl). Dark ink clouds slow you down.
- You have 3 lives. A mine or an eel costs one life — and the game tells you
  which one got you.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
request, no library, no audio, no localStorage. It plays offline in a
desktop browser.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
make.fun library (`vendor/makefun-game.ts`, copied unchanged from the kit).

## Screenshots

`1-play.png` (cover — mid-wave play), `2-title.png`, `3-wave.png`
(wave 3, shield up), `4-over.png` (game over with final score). All are real
renders of the game's own code at 1280×800, taken with headless Chrome.
