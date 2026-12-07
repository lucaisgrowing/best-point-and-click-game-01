# The Umbrella Mender

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/lucaisgrowing/best-point-and-click-game-01/rank.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/lucaisgrowing/best-point-and-click-game-01/reward.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)

A rainy-lane point-and-click adventure. The Lantern Parade starts at dusk and the
Mayor's grand umbrella is broken — ribs snapped, canopy torn, hinge rusted. You are
Milo, the umbrella mender. Find the parts, mend it at the workbench, and hang it on
the parade pole before the lanterns are lit.

## Play

Serve the game locally and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8903/game/
```

Click hotspots to look, talk and take. Click an item in the inventory strip, then
click where it belongs. Three scenes (rainy street, workshop, rooftop), a cat with
opinions, and one parade to save.

## Build

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json`.

## Screenshots

Four staged shots, all played forward from a fresh world by the autopilot in
`game/src/autopilot.js` — the same clicks a player would make, so every frame is a
real game state:

1. `1-workshop.jpg` — mid-repair at the bench, dialogue open, three items in hand.
2. `2-street.jpg` — the rainy lane, umbrella, thread and gear collected.
3. `3-rooftop.jpg` — umbrella mended, lanterns lit, the pole waiting.
4. `4-parade.jpg` — the parade begins.

Regenerate them with `node serve.ts` running and a headless browser pointed at
`?shot=<name>&seed=1`, as listed in `shots.json` (port 8903).

## Verify

```sh
node --experimental-strip-types game/src/main.js 2>/dev/null # not a check; use the browser
# self-test (determinism + shot expectations, written into the page as JSON):
# open http://localhost:8903/game/?selftest=1&seed=1
```

## Tech

Vanilla JS ES modules and canvas 2D, no libraries, no network, no external art —
every scene is painted procedurally. The world is a pure state machine
(`game/src/world.js`) with a fixed 1/60 s step; rain and ripples are hash functions
of the sim clock, so a fixed seed and a fixed click list always replay the same game.
Sound is WebAudio synth only.

## License

MIT. See [LICENSE](LICENSE).
