/**
 * Resolves a root-relative path against the deployed base path, so a game works both at `/`
 * and under a prefix such as `/catan/` behind a reverse proxy.
 */
export function appUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

/** Resolves the homepage above the deployed game base. */
export function homepageUrl(): string {
  const base = import.meta.env.BASE_URL;
  if (!base || base === '/') return '/';

  const segments = base.split('/').filter(Boolean);
  segments.pop();
  return segments.length ? `/${segments.join('/')}/` : '/';
}
