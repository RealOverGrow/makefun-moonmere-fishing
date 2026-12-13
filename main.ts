// Moonmere Ledger entry program (Node 22): copies game/ and screenshots/ to
// the output directory and writes dossier.json with the vendored make.fun
// library, refusing loudly if any dossier cap is broken.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function preflight(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) problems.push('game/index.html missing');
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')) : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots: ${shots.length} files, need 3 or 4`);
  for (const name of shots) {
    const bytes = statSync(join(here, 'screenshots', name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name}: ${bytes} bytes over 262144 cap`);
  }
  return problems;
}

const problems = preflight();
if (problems.length) {
  console.error('Moonmere Ledger preflight failed:\n' + problems.map((p) => `  ${p}`).join('\n'));
  process.exit(1);
}
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Moonmere Ledger dossier OK: ${Buffer.byteLength(dossier)} bytes, game + screenshots copied to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
