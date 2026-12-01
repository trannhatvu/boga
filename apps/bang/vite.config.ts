import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { gameBase, gameServer, sharedPublic } from '@boga/config/vite';

const base = gameBase();

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), sharedPublic(base)],
  server: gameServer(5177, 3005, base),
  test: {
    environment: 'node',
    include: ['shared/**/*.test.ts', 'server/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
