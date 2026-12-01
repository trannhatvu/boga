import { describe, expect, it } from 'vitest';
import { loadGames, validateManifest } from './games.mjs';

const catan = { id: 'catan', name: 'Catan Online', description: 'Multiplayer Catan' };

describe('validateManifest', () => {
  it('accepts a valid manifest, whatever the folder is called', () => {
    expect(validateManifest(catan, 'apps/catan')).toEqual([]);
    expect(validateManifest(catan, 'apps/catan-online')).toEqual([]);
  });

  it('rejects reserved or malformed ids', () => {
    expect(validateManifest({ ...catan, id: 'api' }, 'apps/x')[0]).toContain('reserved');
    expect(validateManifest({ ...catan, id: 'Catan' }, 'apps/x')[0]).toContain('id must match');
  });

  it('rejects a missing name or description', () => {
    expect(validateManifest({ id: 'catan' }, 'apps/catan')).toHaveLength(2);
  });
});

describe('loadGames', () => {
  it('finds every game manifest in the repository, sorted by name', () => {
    const games = loadGames(new URL('..', import.meta.url).pathname);
    expect(games.map((game) => game.id)).toEqual(['bang', 'catan', 'love-letter', 'rails', 'sixnimmt']);
    expect(games[0]).toMatchObject({ dir: 'apps/bang', path: '/bang/' });
  });
});
