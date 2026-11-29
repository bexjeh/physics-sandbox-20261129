# Tumbleworks

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bexjeh/physics-sandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bexjeh/physics-sandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A physics sandbox construction yard: build towers, bridges and little carts from wood, steel, rubber and glass, then break them — with a wrecking ball, a quake, a wind gust, flipped gravity or a bomb. The newest cart answers to the drive keys, so a bridge can be crossed under power instead of by a lucky launch. Eight live challenges (High Rise, Bridge the Gap, Bullseye, Domino Run, Big Air, Demolition, Chain Reaction, Juggler) give the free play a goal, and every one is checked against the simulation itself, never scripted.

The physics runs on a vendored Matter.js 0.20.0 (`game/vendor/matter.min.js`) at a fixed 60 Hz step; all game code, art and sound are original and drawn in code — canvas textures, WebAudio effects, no image or audio files, no network request. An invisible fence (side walls plus a ceiling) keeps every part inside the yard, so nothing is ever flung away and lost.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Drag to place beams, click to drop parts, grab bodies with the mouse — the grabbed body gets a dashed highlight and a tether line to your cursor. Hold **Shift** while drawing a beam to snap it to the 15° grid (it ticks when it locks). `R` rotates, `1–7` pick a part, `G` grab, `E` erase, `A/D` or the arrow keys drive the newest cart (watch for its amber chevron), `C` clears your parts, `B` bomb, `Q` quake, `W` wind, `F` flip gravity, `V` wrecking ball, `Space` pauses the yard.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) first checks the entry is hand-in shaped (game/index.html present, 3–4 screenshots in PNG or JPEG, none over 256 KiB), then copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with the vendored make.fun library, so both grader runs write the same bytes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=feheg61h&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
