// Duskline — a lantern fishing day: the hand-in program (Node 22, standard
// library only). The game is the static site under game/; this program
// copies game/ and screenshots/ into /output and writes dossier.json with
// the vendored make.fun library, so the judge reads exactly the lake the
// screenshots show. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: dossier text, screenshot count and
// size, and the game tree's entry count, total bytes and path length.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  // Screenshots ride in the repository base64-encoded (*.jpg.b64) so the
  // tree stays plain text; decode them back to JPEGs for the hand-in.
  for (const name of readdirSync(join(root, 'screenshots'))) {
    if (name.endsWith('.b64')) {
      const encoded = readFileSync(join(root, 'screenshots', name), 'utf8').trim();
      writeFileSync(join(out, 'screenshots', name.slice(0, -4)), Buffer.from(encoded, 'base64'));
    } else {
      cpSync(join(root, 'screenshots', name), join(out, 'screenshots', name));
    }
  }
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Duskline handed in: dossier.json is ${dossier.length} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
