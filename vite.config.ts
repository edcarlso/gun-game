import { defineConfig } from 'vite';

// Relative base: the same build works on GitHub Pages (/gun-game/), a custom domain, or any static host.
export default defineConfig({
  base: './',
  server: { hmr: !process.env.NO_HMR },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000 },
});
