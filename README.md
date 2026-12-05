# Starlight Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gengwong633/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gengwong633/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot the survey ship **SS Lantern** across the Veridian Reach. Scan all six
worlds, chart them, and bring the survey home before the clock runs out.

## How to play

- **WASD / arrow keys** — thrust. The ship drifts: thrust is a suggestion,
  momentum is the law.
- **Click a planet** (or press **E** nearby) — lock the scan beam. The beam
  only locks while you fly slow, so brake to scan.
- **Fly close to a scanned planet** — the survey is charted and its resource
  is secured.
- **Fuel depots** — drift into a relay station's ring to refuel. Thrust burns
  fuel; running dry leaves you drifting.
- **Mission clock** — 5:00. Chart all six worlds before it hits zero.
- **R** — fly the mission again.

## The worlds

| World | Resource | Units |
| --- | --- | --- |
| Aurelia | Helium-3 | 48 |
| Thalassa | Water Ice | 36 |
| Emberfall | Titanium Ore | 52 |
| Kestrel's Rest | Xenon Gas | 29 |
| Nadir's Veil | Alien Relic | 1 |
| Solace | Quantum Crystal | 44 |

## Run it

Serve `game/` with any static server, or `node serve.ts` and open
http://localhost:8080. No build step, no network requests — everything the
game loads is a file under `game/`, and every sound is synthesized with
WebAudio at run time.

Screenshots are staged with `?shot=start|play|play2|end&seed=1`: each one
plays the real rules forward under an autopilot, so every frame is a real
game state.
