import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { gameBase, gameServer } from '@boga/config/vite';

const base = gameBase();

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  server: gameServer(5174, 3002, base),
  test: { environment: 'node', include: ['shared/**/*.test.ts', 'server/**/*.test.ts', 'src/**/*.test.tsx'] },
});
