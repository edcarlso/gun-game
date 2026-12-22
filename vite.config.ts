import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Shown in the bottom left corner. Bump it in package.json with every release, so people can say which build they mean. */
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
if (!readFileSync(new URL('./src/core/changelog.ts', import.meta.url), 'utf8').includes(`v: '${version.replace(/\.0$/, '')}'`)) throw new Error(`No entry for ${version} in src/core/changelog.ts: players are shown what changed after every update.`);

// Relative base: the same build works on GitHub Pages (/gun-game/), a custom domain, or any static host.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version.replace(/\.0$/, '')) },
  server: { hmr: !process.env.NO_HMR },
  build: { target: 'es2022', chunkSizeWarningLimit: 6000 },
});
