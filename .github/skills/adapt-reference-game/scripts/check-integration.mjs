#!/usr/bin/env node
// Checks that a game in apps/<id> is wired into every Boga surface, including the ones that
// do not discover games from boga.game.json on their own.
// Usage: node check-integration.mjs <id> [--root <repo>] [--verbose]
// Exits 1 when a required surface is missing; warnings are advisory.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const rootFlag = args.indexOf('--root');
const root = path.resolve(
  rootFlag >= 0 ? args[rootFlag + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../..'),
);
const id = args.find((arg, index) => !arg.startsWith('--') && (rootFlag < 0 || index !== rootFlag + 1));
if (!id) {
  console.error('usage: check-integration.mjs <id> [--root <repo>] [--verbose]');
  process.exit(2);
}

const app = `apps/${id}`;
const results = [];
const fail = (message) => results.push(['FAIL', message]);
const warn = (message) => results.push(['WARN', message]);
const check = (ok, message, level = fail) => (ok ? results.push(['ok', message]) : level(message));

const abs = (file) => path.join(root, file);
const exists = (file) => existsSync(abs(file));
const read = (file) => (exists(file) ? readFileSync(abs(file), 'utf8') : '');
const walk = (dir) => {
  if (!exists(dir)) return [];
  return readdirSync(abs(dir)).flatMap((entry) => {
    if (entry === 'node_modules' || entry === 'dist') return [];
    const file = `${dir}/${entry}`;
    return statSync(abs(file)).isDirectory() ? walk(file) : [file];
  });
};
const sources = (dir) => walk(dir).filter((file) => /\.(ts|tsx)$/.test(file));
const keyPattern = (flags) => new RegExp(`^\\s*['"]?${id}['"]?\\s*:`, flags);

// -- manifest and package -----------------------------------------------------------

const { validateManifest } = await import(pathToFileURL(abs('scripts/games.mjs')).href);
let manifest = null;
try {
  manifest = JSON.parse(read(`${app}/boga.game.json`));
} catch {
  fail(`${app}/boga.game.json is missing or not JSON`);
}
if (manifest) {
  const problems = validateManifest(manifest, app);
  check(problems.length === 0, `manifest is valid${problems.length ? `: ${problems.join('; ')}` : ''}`);
  check(manifest.id === id, `manifest id is "${id}"`);
}

const pkg = JSON.parse(read(`${app}/package.json`) || '{}');
check(pkg.name === `@boga/${id}`, `package.json is named @boga/${id}`);
for (const script of ['dev', 'dev:server', 'dev:client', 'build', 'start', 'test']) {
  check(Boolean(pkg.scripts?.[script]), `package.json has a "${script}" script`);
}
check(/tsc --noEmit/.test(pkg.scripts?.build ?? ''), 'build type-checks with tsc --noEmit (tests do not)');
const hasSimulate = Boolean(pkg.scripts?.simulate);
check(hasSimulate, 'package.json has a "simulate" script', warn);
check(read(`${app}/tsconfig.json`).includes('@boga/config/tsconfig.base.json'), 'tsconfig extends @boga/config');
check(read('package-lock.json').includes(`"${app}"`), 'package-lock.json includes the workspace (run npm install)');

// -- ports, server and persistence ---------------------------------------------------

const portsOf = (dir) => {
  const match = read(`${dir}/vite.config.ts`).match(/gameServer\(\s*(\d+)\s*,\s*(\d+)/);
  return match ? { client: Number(match[1]), server: Number(match[2]) } : null;
};
const ports = portsOf(app);
check(Boolean(ports), 'vite.config.ts uses gameServer(clientPort, serverPort, base)');
check(/gameBase\(/.test(read(`${app}/vite.config.ts`)), 'vite.config.ts uses gameBase() for BASE_PATH');
if (ports) {
  for (const other of readdirSync(abs('apps')).filter((entry) => entry !== id)) {
    const theirs = portsOf(`apps/${other}`);
    if (!theirs) continue;
    const clash = [ports.client, ports.server].filter((port) => port === theirs.client || port === theirs.server);
    check(clash.length === 0, `dev ports do not clash with apps/${other}${clash.length ? ` (${clash.join(', ')})` : ''}`);
  }
}

const serverIndex = read(`${app}/server/index.ts`);
check(/export\s*\{[^}]*\bas game\b[^}]*\}/.test(serverIndex), 'server/index.ts exports `game`');
check(/createGameServer\(/.test(serverIndex), 'server/index.ts calls createGameServer');
const dataEnv = `${id.toUpperCase().replace(/-/g, '_')}_DATA`;
check(serverIndex.includes(`'${dataEnv}'`), `server/index.ts uses dataEnv '${dataEnv}'`, warn);
if (ports) check(serverIndex.includes(`defaultPort: ${ports.server}`), 'defaultPort matches the Vite proxy port');
const rooms = read(`${app}/server/rooms.ts`);
check(/createRoomStore\(/.test(rooms), 'server/rooms.ts builds the store with createRoomStore');
check(/isState\s*:/.test(rooms), 'GameDefinition validates saved state (isState)');

// -- shared rules -----------------------------------------------------------------

for (const file of ['types', 'rules', 'redact']) check(exists(`${app}/shared/${file}.ts`), `shared/${file}.ts exists`);
check(/legalMoves/.test(read(`${app}/shared/rules.ts`)), 'shared/rules.ts exposes legalMoves');
for (const file of sources(`${app}/shared`).filter((file) => !file.includes('__tests__'))) {
  const text = read(file);
  check(!/Math\.random\(/.test(text), `${file} has no Math.random (use the @boga/game-core rng)`);
  check(!/from\s+['"](node:|fs['"]|path['"])/.test(text), `${file} imports no Node APIs`);
  check(!/\b(window|document|localStorage|sessionStorage)\./.test(text), `${file} uses no DOM APIs`);
}

const tests = walk(app).filter((file) => /\.test\.tsx?$/.test(file));
check(tests.some((file) => file.includes('/shared/')), 'rule tests exist under shared/');
check(tests.some((file) => /server\/.*multiplayer/.test(file)), 'multiplayer/redaction tests exist under server/');
check(tests.some((file) => /server\/.*persistence/.test(file)), 'saved-room persistence tests exist under server/');

// -- client -------------------------------------------------------------------------

const client = sources(`${app}/src`).map(read).join('\n');
check(client.includes(`createSeatStorage('${id}')`), `client uses createSeatStorage('${id}')`);
check(/useGameConnection/.test(client), 'client uses useGameConnection');
check(/@boga\/game-ui/.test(client), 'client uses @boga/game-ui', warn);
check(/subscribeGlobalPreferences|readGlobalLanguagePreference/.test(client), 'client reads global preferences');
check(/@boga\/game-theme/.test(read(`${app}/src/styles.css`)), 'styles.css imports @boga/game-theme', warn);

// -- repository surfaces that list games by hand ------------------------------------

check((read('apps/home/src/i18n.ts').match(keyPattern('gm')) ?? []).length >= 2, 'homepage gameDescriptions has en and vi entries');
check(read('apps/home/src/i18n.test.ts').includes(`.${id}`), 'homepage i18n test covers the game', warn);
check(keyPattern('m').test(read('apps/home/src/App.tsx')), 'homepage gameIcons has card art', warn);
check(read('scripts/games.test.ts').includes(`'${id}'`), 'scripts/games.test.ts lists the game id');

const justfile = read('justfile');
for (const recipe of ['dev', 'test', 'build', 'start', ...(hasSimulate ? ['simulate'] : [])]) {
  check(new RegExp(`^${recipe}-${id}\\b`, 'm').test(justfile), `justfile has ${recipe}-${id}`);
}

const shots = '.github/skills/boga-screenshots';
const capture = `capture_${id.replace(/-/g, '_')}`;
check(new RegExp(`def ${capture}\\b`).test(read(`${shots}/scripts/capture_screenshots.py`)), `screenshot script defines ${capture}`);
check(read(`${shots}/SKILL.md`).includes(`just screenshots ${id}`), 'boga-screenshots skill documents the game', warn);

const guide = `.github/instructions/${id}.instructions.md`;
check(read(guide).includes(`applyTo: "${app}/**"`), `${guide} applies to ${app}/**`);
check(read('AGENTS.md').includes(`${id}.instructions.md`), 'AGENTS.md lists the per-game guide');
check(read('README.md').includes(`./${app}`), 'root README lists the game');
check(exists(`${app}/README.md`), `${app}/README.md exists`);
const docs = walk(`${app}/docs`);
check(docs.some((file) => /RULES.*\.md$/i.test(file)), 'docs/ has a rules spec');
check(docs.some((file) => /IMPROVEMENT_PLAN\.md$/.test(file)), 'docs/ has an improvement plan', warn);
check(docs.some((file) => /screenshots\/.+\.webp$/.test(file)), 'docs/screenshots/ has captures', warn);
const license = read('LICENSE');
check(license.includes(app) || (manifest && license.includes(manifest.name)), 'LICENSE notices mention the game', warn);

// -- git hygiene --------------------------------------------------------------------

const tracked = (...paths) => {
  try {
    return execFileSync('git', ['-C', root, 'ls-files', '--', ...paths], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
check(!tracked('.reference'), '.reference/ is not tracked');
check(!tracked(`${app}/data`), `${app}/data is not tracked`);
check(!tracked('apps/home/src/games.generated.json'), 'games.generated.json is not tracked');

// -- report -------------------------------------------------------------------------

const verbose = args.includes('--verbose');
for (const [level, message] of results) if (verbose || level !== 'ok') console.log(`${level.padEnd(4)} ${message}`);
const failures = results.filter(([level]) => level === 'FAIL').length;
const warnings = results.filter(([level]) => level === 'WARN').length;
console.log(`${id}: ${results.length - failures - warnings} ok, ${warnings} warnings, ${failures} failures`);
process.exitCode = failures ? 1 : 0;
