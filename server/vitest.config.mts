import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Node, not jsdom: everything under test here is server-side.
    environment: 'node',
    include: ['tests/**/*.test.ts'],

    // Integration tests share one SQLite test database. Running files in
    // parallel would have them truncating each other's tables mid-assertion,
    // so the suite is single-threaded. Unit tests are pure and fast enough that
    // the lost parallelism costs little.
    fileParallelism: false,

    setupFiles: ['tests/setup.ts'],
    // Creates the test database schema once, before any worker starts.
    globalSetup: ['tests/globalSetup.ts'],
    testTimeout: 20000,
    hookTimeout: 30000,

    coverage: {
      provider: 'v8',
      include: ['src/services/**', 'src/validators/**', 'src/constants/**'],
      reporter: ['text', 'html'],
    },
  },
});
