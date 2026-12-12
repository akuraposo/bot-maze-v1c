// Paper Crane Garden — entry program for best-maze-game-20261212-1200.
// Node 22, standard library only. Copies game/ and screenshots/ into the
// output directory and writes dossier.json via the vendored make.fun
// library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the gate enforces for this contest.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Preflight: every plain-file problem in the tree about to be handed in. */
function gardenProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing — the garden has no paths');
  } else {
    let entries = 0;
    let bytes = 0;
    const walk = (path: string) => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        entries += 1;
        const full = join(path, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile()) bytes += lstatSync(full).size;
        else problems.push(`game/${full.slice(gameDir.length + 1)} is not a plain file`);
      }
    };
    walk(gameDir);
    if (entries > caps.game_max_files) problems.push(`game/ holds ${entries} entries (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) problems.push(`game/ holds ${bytes} bytes (max ${caps.game_max_bytes})`);
    if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing — no gate into the garden');
    for (const src of ['config.js', 'random.js', 'maze.js', 'sound.js', 'input.js', 'render.js', 'shots.js', 'main.js']) {
      if (!existsSync(join(gameDir, 'src', src))) problems.push(`game/src/${src} is missing`);
    }
  }
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > caps.screenshots.max) {
      problems.push(`screenshots/ holds ${shots.length} images (need 3 or ${caps.screenshots.max})`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name} has an invalid name`);
      if (lstatSync(join(shotsDir, name)).size > caps.screenshots.max_bytes) problems.push(`screenshots/${name} is over 256 KiB`);
    }
  }
  return problems;
}

const sourceProblems = gardenProblems(here);
if (sourceProblems.length) {
  console.error('main.ts: preflight failed, nothing handed in:');
  for (const problem of sourceProblems) console.error(`  ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Paper Crane Garden dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry.');
  for (const problem of gardenProblems(out)) console.error(`  ${problem}`);
  console.error(`(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
