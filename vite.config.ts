import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Shown in the bottom left corner. Bump it in package.json with every release, so people can say which build they mean. */
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Relative base: the same build works on GitHub Pages (/gun-game/), a custom domain, or any static host.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version.replace(/\.0$/, '')) },
  server: { hmr: !process.env.NO_HMR },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000 },
});
