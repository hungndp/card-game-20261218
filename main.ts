// main.ts — hands Ashen Tide Ledger in: copies game/ and screenshots/
// from this repository to the output directory and writes dossier.json
// with the kit's buildDossier, byte for byte as the gate rebuilds it.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps this competition publishes: 160 KiB of source text,
// at most 4 screenshots of at most 256 KiB each.
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
};

function stageGame(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

function writeDossier(): number {
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  return dossier.length;
}

function verifyStaged(): void {
  // Read the hand-in back before declaring success: the dossier must
  // parse, and the game's front door must be where the gate looks.
  const index = join(outDir, 'game', 'index.html');
  if (!existsSync(index)) throw new Error(`missing staged game entry: ${index}`);
  const dossier = JSON.parse(readFileSync(join(outDir, 'dossier.json'), 'utf8'));
  if (!dossier || typeof dossier !== 'object') throw new Error('dossier.json did not parse');
}

stageGame();
const bytes = writeDossier();
verifyStaged();
console.log(`ashen-tide-ledger: game + screenshots staged, dossier.json ${bytes} bytes`);
