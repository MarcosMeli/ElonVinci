import { defineConfig } from 'vite';
import { pages, parts } from './shared/parts.js';

// Relative paths, so the build works under /ElonVinci/ on GitHub Pages and anywhere else
export default defineConfig({
  base: './',
  plugins: [parts()],
  build: { chunkSizeWarningLimit: 900, rollupOptions: { input: pages() } },
});
