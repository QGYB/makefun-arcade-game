import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const limits = {
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
};

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(fileURLToPath(new URL(folder, import.meta.url)), resolve(output, folder), {
    recursive: true,
  });
}
const dossier = buildDossier(output, limits);
writeFileSync(resolve(output, 'dossier.json'), dossier);
