import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    name: 'api-e2e',
    environment: 'node',
    globals: true,
    include: ['src/**/*.e2e.test.ts'],
    coverage: {
      provider: 'v8',
    },
  },
  plugins: [
    swc.vite({
      module: { type: 'es6' },
      jsc: {
        parser: {
          syntax: 'typescript',
          decorators: true,
        },
        transform: {
          decoratorMetadata: true,
        },
      },
    }),
  ],
})
