import { defineConfig } from 'vite';

// Relative paths, so the build works at the root of a custom domain and under /ElonVinci/
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
