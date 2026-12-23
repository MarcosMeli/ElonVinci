import { defineConfig } from 'vite';

// GitHub Pages serves the site from /ElonVinci/
export default defineConfig({
  base: '/ElonVinci/',
  build: { chunkSizeWarningLimit: 900 },
});
