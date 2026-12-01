// Docker-free deploy for this machine: the boga server (homepage plus every game, one
// process) listens on one port, reachable from other devices on the home network.
//   node scripts/local-deploy.mjs up [--force]   (build, start, health-check)
//   node scripts/local-deploy.mjs down            (stop it)
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll } from './deploy-build.mjs';
import { loadGames } from './games.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stateDir = path.join(root, '.local');
const pidFile = path.join(stateDir, 'pids.json');
const sitePort = Number(process.env.BOGA_LOCAL_PORT ?? 8080);
const command = process.argv[2];

function listenersOn(port) {
  try {
    return execFileSync('lsof', ['-t', `-iTCP:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map(Number);
  } catch {
    return []; // lsof exits non-zero when nothing listens
  }
}

// npm and tsx start child processes that leave the recorded PID's group, so the
// listening socket is the reliable thing to stop.
function stopAll() {
  if (existsSync(pidFile)) {
    for (const [name, pid] of Object.entries(JSON.parse(readFileSync(pidFile, 'utf8')))) {
      try {
        process.kill(-pid, 'SIGTERM');
      } catch {
        // group already gone
      }
      console.log(`Stopped ${name} (pid ${pid})`);
    }
    rmSync(pidFile);
  }
  for (const pid of listenersOn(sitePort)) {
    try {
      process.kill(pid, 'SIGTERM');
      console.log(`Stopped listener on port ${sitePort} (pid ${pid})`);
    } catch {
      // exited while stopping
    }
  }
}

async function waitForHealth(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function up() {
  // Build first: if a build fails, the running site is left alone.
  await buildAll({ force: process.argv.includes('--force') });

  stopAll();
  mkdirSync(stateDir, { recursive: true });
  const log = openSync(path.join(stateDir, 'boga.log'), 'a');
  const child = spawn('npm', ['start', '-w', '@boga/home'], {
    cwd: root,
    env: { ...process.env, PORT: String(sitePort) },
    detached: true,
    stdio: ['ignore', log, log],
  });
  child.unref();
  writeFileSync(pidFile, JSON.stringify({ boga: child.pid }, null, 2));

  const healthy = await waitForHealth(`http://localhost:${sitePort}/api/health`);
  console.log(`boga: ${healthy ? 'healthy' : 'NOT HEALTHY, see .local/boga.log'}`);
  console.log(`Homepage: http://localhost:${sitePort}/`);
  for (const game of loadGames(root)) console.log(`${game.name}: http://localhost:${sitePort}${game.path}`);
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((net) => net && net.family === 'IPv4' && !net.internal)
    .map((net) => net.address);
  for (const address of lan) console.log(`On your network: http://${address}:${sitePort}/`);
  if (!healthy) process.exitCode = 1;
}

if (command === 'up') {
  try {
    await up();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (command === 'down') {
  stopAll();
} else {
  console.error('Usage: node scripts/local-deploy.mjs <up|down> [--force]');
  process.exitCode = 1;
}
