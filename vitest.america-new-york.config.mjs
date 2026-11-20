import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

/** `npm run test:dashboard-ny` sets TZ=America/New_York before Node starts. */
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./ui', import.meta.url)) },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.js'],
    include: ['app/helpers/__tests__/dashboard.america-new-york.spec.js'],
  },
});
