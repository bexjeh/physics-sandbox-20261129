# Tumbleworks

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bexjeh/physics-sandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bexjeh/physics-sandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A physics sandbox construction yard: build towers, bridges and little carts from wood, steel, rubber and glass, then break them — with a wrecking ball, a quake, a wind gust, flipped gravity or a bomb. Six live challenges (High Rise, Bridge the Gap, Bullseye, Domino Run, Big Air, Demolition) give the free play a goal, and every one is checked against the simulation itself, never scripted.

The physics runs on a vendored Matter.js 0.20.0 (`game/vendor/matter.min.js`) at a fixed 60 Hz step; all game code, art and sound are original and drawn in code — canvas textures, WebAudio effects, no image or audio files, no network request.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Drag to place beams, click to drop parts, grab bodies with the mouse. `R` rotates, `1–7` pick a part, `G` grab, `E` erase, `B` bomb, `Q` quake, `W` wind, `F` flip gravity, `V` wrecking ball.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with the vendored make.fun library, so both grader runs write the same bytes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=feheg61h&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
