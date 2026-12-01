import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { gameBase, gameServer, sharedPublic } from '@boga/config/vite';

const base = gameBase();

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), sharedPublic(base)],
  server: gameServer(5175, 3003, base),
  build: {
    // The lazy-loaded Three.js core is 683 kB minified and about 176 kB gzipped.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return;
          if (id.includes('/node_modules/three/')) return 'three';
          if (id.includes('/node_modules/@react-three/') || id.includes('/node_modules/three-stdlib/')) {
            return 'react-three';
          }
        },
      },
    },
  },
  test: { environment: 'node', include: ['shared/**/*.test.ts', 'server/**/*.test.ts', 'src/**/*.test.{ts,tsx}'] },
});
