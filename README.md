# Fault Courier

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/QGYB/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/QGYB/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pilot a seismic courier through moving fault lines. Every line has a safe gap, and a valuable charge cell rides close to one edge of that gap.

## How to play

- Click or press Enter to launch. Steer with arrows, WASD, or the pointer inside the chart.
- Passing through an opening earns 60 points. Each charge cell earns 125 points times your current chain, which climbs to ×5. Catch the next cell within 5.5 seconds to keep it going.
- Each fault strike costs a life and drops the chain. Every fifth wave is a major rupture with paired faults.
- Press **R** to restart at any time, **P** to pause, or **M** to mute. At game over you can also click to restart.

## Run locally

From the repository root, serve the static game with Python and open localhost on port 8080 in Chrome.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory game
```

The replay URLs use `?shot=start|play|end&seed=57`, with one scene name per URL. A seeded pilot uses the live simulation to stage the gameplay and game-over frames.

With Node 22.18 or later, build the hand-in locally.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Why this game works

- The score, wave, and remaining lives stay in view during every screen. The final score and last collision share the game-over card.
- A clean crossing earns 60 points. The fastest way to raise your score is to line up with a cell close to the fault, then reach another before the chain meter empties. During a major rupture, the safe route can require passing up a cell to reach the next opening.
- The dashed warnings show the opening and direction before a wall enters. A strike names the fault and marks the impact on the chart, and a brief shield gives you time to move clear.
- Canvas sprites use one visual language for the courier, charge cells, and faults. Sound is synthesized on demand.
- Fault generation, simulation, controls, rendering, sound, and replay each have their own module.
