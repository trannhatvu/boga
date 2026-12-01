// Builds the homepage and every game for the boga server, in parallel, skipping any app whose
// inputs have not changed since its last good build.
//   node scripts/deploy-build.mjs [--force]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGames, MANIFEST_NAME } from './games.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stateDir = path.join(root, '.local');

const SKIPPED_DIRS = new Set(['node_modules', 'dist', 'data', 'docs', '.git', '.local']);
const SKIPPED_FILES = /\.(tsbuildinfo|log)$|^games\.generated\.json$/;

function hashTree(hash, dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) hashTree(hash, full);
    } else if (entry.isFile() && !SKIPPED_FILES.test(entry.name)) {
      hash.update(path.relative(root, full)).update(readFileSync(full));
    }
  }
}

/** Everything a build reads: the app, the shared packages, the lockfile and the mount path. */
function inputHash(dir, basePath, { dirs = ['packages', 'public'], files = [] } = {}) {
  const hash = createHash('sha256').update(basePath);
  for (const input of [dir, ...dirs]) hashTree(hash, path.join(root, input));
  for (const file of files) hash.update(file).update(readFileSync(path.join(root, file)));
  hash.update(readFileSync(path.join(root, 'package-lock.json')));
  return hash.digest('hex');
}

function runBuild(name, dir, env) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn('npm', ['run', 'build'], { cwd: path.join(root, dir), env });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('close', (code) => resolve({ ok: code === 0, output, seconds: (Date.now() - started) / 1000 }));
  });
}

/** Resolves when everything is built; rejects if any build failed. Each game is built for `/<id>/`. */
export async function buildAll({ force = false } = {}) {
  mkdirSync(stateDir, { recursive: true });
  const games = loadGames(root);
  const manifests = games.map((game) => `${game.dir}/${MANIFEST_NAME}`);
  const targets = [
    // The homepage lists every game, so a changed manifest or sync script rebuilds it.
    { name: 'home', dir: 'apps/home', basePath: '/', env: process.env, inputs: { dirs: ['scripts'], files: manifests } },
    ...games.map((game) => ({
      name: game.id,
      dir: game.dir,
      basePath: game.path,
      env: { ...process.env, BASE_PATH: game.path },
    })),
  ];

  const jobs = targets.map(async ({ name, dir, basePath, env, inputs }) => {
    const stamp = path.join(stateDir, `${name}.build-hash`);
    const hash = inputHash(dir, basePath, inputs);
    const unchanged =
      !force &&
      existsSync(path.join(root, dir, 'dist', 'index.html')) &&
      existsSync(stamp) &&
      readFileSync(stamp, 'utf8') === hash;
    if (unchanged) {
      console.log(`${name}: unchanged, build skipped`);
      return true;
    }
    const result = await runBuild(name, dir, env);
    if (result.ok) {
      writeFileSync(stamp, hash);
      console.log(`${name}: built in ${result.seconds.toFixed(1)}s`);
    } else {
      rmSync(stamp, { force: true });
      console.error(`${name}: BUILD FAILED\n${result.output}`);
    }
    return result.ok;
  });
  if (!(await Promise.all(jobs)).every(Boolean)) throw new Error('A build failed.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await buildAll({ force: process.argv.includes('--force') });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
