import { afterEach, describe, expect, it, vi } from 'vitest';
import { appUrl, homepageUrl } from './appUrl';

describe('appUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('keeps root-relative paths at the site root by default', () => {
    expect(appUrl('/socket.io')).toBe('/socket.io');
    expect(appUrl('api/rooms')).toBe('/api/rooms');
  });

  it('prefixes paths with the deployed base path', () => {
    vi.stubEnv('BASE_URL', '/sixnimmt/');
    expect(appUrl('/socket.io')).toBe('/sixnimmt/socket.io');
    expect(appUrl('/api/rooms')).toBe('/sixnimmt/api/rooms');
    expect(homepageUrl()).toBe('/');
  });

  it('returns the parent of a nested deployed game base', () => {
    vi.stubEnv('BASE_URL', '/boga/sixnimmt/');
    expect(homepageUrl()).toBe('/boga/');
  });
});
