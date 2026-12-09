import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    include: ['features/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['node_modules/**', '.keystone/**'],
    environment: 'node',
    // The scratch database is remote (about 0.1 s a query); a full sale is a few hundred queries.
    testTimeout: 900_000,
    hookTimeout: 900_000,
    // Database suites share one scratch schema; run files one at a time.
    fileParallelism: false,
  },
})
