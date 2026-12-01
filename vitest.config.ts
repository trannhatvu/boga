import { defineConfig } from 'vitest/config';

// Tests for the deploy tooling in scripts/. Each app and package has its own test config.
export default defineConfig({
  test: { environment: 'node', include: ['scripts/**/*.test.ts'] },
});
