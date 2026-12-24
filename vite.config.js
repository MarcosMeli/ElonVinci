import { defineConfig } from 'vite';

// Relative paths, so the build works under /ElonVinci/ on GitHub Pages and anywhere else
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { main: 'index.html', starship: 'Starship/index.html' } }, // two separate pages
  },
});
