import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    open: true,
    port: 3000,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    coverage: {
      include: ['src/scripts/components/{validation,statsCounter,card,modal}.js'],
    },
  },
});
