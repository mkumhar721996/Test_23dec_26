import { defineConfig } from 'vitest/config';

// esbuild (Vitest's default transform) does not emit decorator metadata, so
// providers are injected with an explicit @Inject(Token) rather than relying
// on constructor parameter types.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    setupFiles: ['./test/setup.ts'],
  },
});
