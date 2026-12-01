export type Game = {
  id: string;
  name: string;
  description: string;
  /** Folder relative to the repository root, e.g. `apps/catan`. */
  dir: string;
  /** URL prefix the game is served under, e.g. `/catan/`. */
  path: string;
};

export const MANIFEST_NAME: string;
export function validateManifest(manifest: unknown, folder: string): string[];
export function loadGames(root: string): Game[];
