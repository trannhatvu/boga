import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

export const MANIFEST_NAME = 'boga.game.json';
const RESERVED_IDS = new Set(['api', 'assets', 'boga']);
const ID_PATTERN = /^[a-z][a-z0-9-]*$/;
/** Games live in apps/<folder>; the homepage (apps/home) has no manifest and is skipped. */
export const APPS_DIR = 'apps';

/**
 * Validates a parsed `boga.game.json` manifest. `id` becomes the URL prefix and the
 * socket path; the folder name does not matter.
 */
export function validateManifest(manifest, folder) {
  const errors = [];
  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
    return [`${folder}: manifest must be a JSON object`];
  }
  const { id, name, description } = manifest;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) errors.push('id must match /^[a-z][a-z0-9-]*$/');
  else if (RESERVED_IDS.has(id)) errors.push(`id "${id}" is reserved`);
  if (typeof name !== 'string' || name.trim() === '') errors.push('name is required');
  if (typeof description !== 'string') errors.push('description must be a string');
  return errors.map((error) => `${folder}/${MANIFEST_NAME}: ${error}`);
}

/** Reads every game under `<root>/apps`, validates it, and returns games sorted by name. */
export function loadGames(root) {
  const games = [];
  const errors = [];
  for (const entry of readdirSync(path.join(root, APPS_DIR)).sort()) {
    if (entry.startsWith('.')) continue;
    const folder = `${APPS_DIR}/${entry}`;
    const dir = path.join(root, folder);
    if (!statSync(dir).isDirectory()) continue;
    const manifestPath = path.join(dir, MANIFEST_NAME);
    if (!existsSync(manifestPath)) continue;
    let manifest;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      errors.push(`${folder}/${MANIFEST_NAME}: invalid JSON (${error.message})`);
      continue;
    }
    const problems = validateManifest(manifest, folder);
    if (problems.length > 0) {
      errors.push(...problems);
      continue;
    }
    games.push({ ...manifest, dir: folder, path: `/${manifest.id}/` });
  }
  const ids = games.map((game) => game.id);
  for (const id of new Set(ids.filter((id, index) => ids.indexOf(id) !== index))) {
    errors.push(`duplicate game id "${id}"`);
  }
  if (errors.length > 0) throw new Error(`Invalid game manifests:\n${errors.join('\n')}`);
  return games.sort((a, b) => a.name.localeCompare(b.name));
}
