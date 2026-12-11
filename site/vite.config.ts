import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      react: fileURLToPath(new URL('./node_modules/react', import.meta.url)),
      'react-dom': fileURLToPath(new URL('./node_modules/react-dom', import.meta.url)),
    },
  },
  server: {
    fs: {
      allow: ['..'],
    },
  },
  test: {
    environment: 'jsdom',
    include: ['site/src/**/*.test.{ts,tsx}'],
    setupFiles: ['./site/src/test-setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['site/src/**/*.{ts,tsx}', 'apps/**/*.{js,mjs,ts,tsx}'],
      exclude: [
        'site/src/main.tsx',
        'site/src/test-setup.ts',
        'site/src/**/*.test.{ts,tsx}',
        'apps/**/.vite/**',
      ],
      reportsDirectory: './site/coverage',
      reporter: ['text', 'html'],
      thresholds: {
        branches: 75,
        functions: 80,
        lines: 80,
        statements: 80,
        'site/src/App.tsx': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'site/src/DocsPage.tsx': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'site/src/pages/trail-weather/HikingWeatherPage.tsx': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'site/src/pages/trail-weather/weatherTripPlanner.ts': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'apps/gear-inventory/src/App.tsx': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'apps/gear-inventory/src/packingSuggestions.ts': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'apps/subscription-comparison/src/App.tsx': {
          branches: 75,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        'apps/starboard/counter.js': {
          branches: 80,
          functions: 100,
          lines: 100,
          statements: 100,
        },
      },
    },
  },
})
