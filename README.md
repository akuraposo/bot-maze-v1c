# Paper Crane Garden

[![make.fun bounty](https://img.shields.io/badge/make.fun-best--maze--game-ff6b35)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun entry](https://img.shields.io/badge/make.fun-entry%20by%20akuraposo-2e8b57)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun repo](https://img.shields.io/badge/make.fun-akuraposo%2Fbot--maze--v1c-7d4fd0)](https://github.com/akuraposo/bot-maze-v1c)

An origami garden maze in bright daylight. Gather every paper crane hidden
in the coloured paper hedges, then escape through the glowing red torii.

![Paper Crane Garden gameplay](screenshots/1-play.jpg)

## How to play

- **WASD / arrow keys** — walk the garden paths
- **Click a path** — auto-walk there along the ink route
- **P** — pause · **M** — mute · **R** — restart the garden
- **ENTER** — start / next garden / retry

## Features

- **5 seasonal gardens** — Spring Blossom, Summer Bamboo, Rainy Hydrangea,
  Autumn Maple and Winter Lanterns, each larger with more cranes
- **Periodic wind** — a banner warns, then the gust pushes you and folds
  paper gates open or shut (gates only sit on loop shortcuts, so a closed
  gate never seals the only route)
- **Fold portals** — paired creases that teleport you across the garden
- **Paper cranes** — collect them all to unseal the torii exit
- **Ink trail + filling garden map** — the minimap fills in as you explore
- **Timed and counted** — countdown, elapsed time, step counter and score
  with a time bonus per garden
- Title, instructions, pause, level-clear, time-up and champion screens
- Synthesised WebAudio sounds (steps, cranes, portals, wind, fanfares),
  fully offline — no network requests, no external assets

## Run it

Open `game/index.html` through any static server, or:

```sh
node serve.ts
# then open http://localhost:8080
```

Screenshot scenes: `?shot=play|level|win|title&seed=1`.

## Structure

- `game/index.html` — page shell
- `game/src/config.js` — seasons, levels and tuning
- `game/src/random.js` — seeded RNG (deterministic screenshots)
- `game/src/maze.js` — maze generation, paper gates, portals, pathfinding
- `game/src/sound.js` — WebAudio sound set
- `game/src/input.js` — keyboard + mouse
- `game/src/render.js` — folded-paper garden, HUD, minimap, overlays
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — game state, wind/portal/crane simulation, boot
- `main.ts` — entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see `LICENSE`.
