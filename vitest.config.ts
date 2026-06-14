import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['shared/**/*.test.ts', 'server/**/*.test.ts', 'client/**/*.test.{ts,tsx}'],
    globals: true,
    setupFiles: ['client/src/test/setup.ts']
  },
  resolve: {
    alias: {
      '@soulseer/shared': fileURLToPath(new URL('./shared/src/index.ts', import.meta.url)),
      '@soulseer/shared/': fileURLToPath(new URL('./shared/src/', import.meta.url))
    }
  }
});
