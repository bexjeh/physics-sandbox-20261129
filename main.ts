// Tumbleworks — the entrypoint (Node 22, standard library only). The game is
// this directory's game/ folder, plain static files a desktop browser loads
// offline, and the program hands it in: it copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json with the
// vendored make.fun library. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Before it copies anything it checks the entry is hand-in shaped, so a
// broken entry fails here with a plain message instead of failing the
// dossier build: game/index.html must exist, screenshots/ must hold 3 or 4
// real renders (PNG or JPEG), and no screenshot may be over 256 KiB. The
// runs stay byte-identical: nothing here reads the clock or the environment
// beyond MAKEFUN_OUTPUT_DIR.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

if (!existsSync(join(here, 'game', 'index.html'))) {
  fail('game/index.html is missing — the game cannot open.');
}
const shotDir = join(here, 'screenshots');
if (!existsSync(shotDir)) {
  fail('screenshots/ is missing — the entry needs 3 or 4 real renders.');
}
// PNG or JPEG both count: the gate accepts either, so a JPEG render must
// not slip past this check uncounted.
const shots = readdirSync(shotDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} renders — the entry needs 3 or 4.`);
}
for (const shot of shots) {
  const size = statSync(join(shotDir, shot)).size;
  if (size > 262144) {
    fail(`screenshots/${shot} is ${size} bytes — over the 256 KiB cap.`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
