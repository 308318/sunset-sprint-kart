# Sunset Sprint Kart

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/308318/sunset-sprint-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/308318/sunset-sprint-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Entry for the make.fun bounty **[Build the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600)** ($100, top 50 share it). Deadline: **2026-12-24 00:00 CST**.

## The game

An original top-down kart racer in pure HTML/CSS/JS — no libraries, zero network requests. Four karts, three laps around a sunset circuit. Drive with **Arrows / WASD**, hold **Space** to drift (release for a boost), press **X** or click to use an item (Turbo, Rocket, Banana, Shield), **P** to pause, **R** to restart. Three AI rivals (NOVA, PIP, MOSS) drive their own racing lines, use items, and rubber-band so the race stays close. The HUD shows lap (LAP 1/3), position, race time, speed, item slot and live standings; finishing shows a results table with every kart's real time. Sound effects are synthesised in code with WebAudio — no audio files.

## Play it locally

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome and press Space to race.

## Screenshots

Real in-browser renders of the game itself (`screenshots/`, 1280×720):

- `1-start.jpg` — karts on the starting grid just after GO, LAP 1/3 (cover)
- `2-race.jpg` — lap 2, player 1st with boost flame
- `3-item.jpg` — player holding a ROCKET, rocket in flight
- `4-finish.jpg` — 🏆 YOU WIN! with full standings and times

## How it is built

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged). `game/` is plain static files: `index.html` plus ES modules under `game/src/` (config, track, kart physics, items, AI, world, audio, render, input, screenshot scenes).

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
