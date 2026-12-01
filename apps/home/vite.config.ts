import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { sharedPublic } from '@boga/config/vite';

// The homepage is always served at the site root; games are mounted under
// their own prefixes by the boga server.
export default defineConfig({
  plugins: [react(), sharedPublic('/')],
  server: { port: 5170 },
  test: { environment: 'node', include: ['server/**/*.test.ts', 'src/**/*.test.ts'] },
});
