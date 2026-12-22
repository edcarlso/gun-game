// Shared by the browser tests: serves the built game and opens Chromium with software GL.
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), root = fileURLToPath(new URL('..', import.meta.url));

/** URL=http://... tests a running server instead of the build; DIST=dir and PORT=n override the defaults. */
export async function serve() {
  if (process.env.URL) return { url: process.env.URL, stop() {} };
  const dist = process.env.DIST ?? 'dist', port = process.env.PORT ?? '4179'; if (!existsSync(`${root}/${dist}/index.html`)) throw new Error(`No ${dist}/index.html. Run "npm run build" first.`);
  const url = `http://localhost:${port}/`, s = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', dist, '--port', port, '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '', gone = false; s.stdout.on('data', (d) => (log += d)); s.stderr.on('data', (d) => (log += d)); const over = new Promise((r) => s.on('exit', () => { gone = true; r(); }));
  // Vite allows one preview per project, so wait until this one is really gone: the next test may start at once.
  const stop = () => { s.kill(); return over; }; process.on('exit', () => s.kill());
  for (let i = 0; i < 100; i++) { if (gone) throw new Error('vite preview stopped:\n' + log); try { if ((await fetch(url)).ok) return { url, stop }; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 100)); }
  await stop(); throw new Error('vite preview did not answer:\n' + log);
}
export function browser(...args) {
  let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
  return pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...args] });
}
let failed = 0;
export const ok = (name, good, detail = '') => { if (!good) failed++; console.log(good ? 'ok  ' : 'FAIL', name, good ? '' : detail); return good; };
export const finish = () => { console.log(failed ? `${failed} FAILED` : 'ALL OK'); process.exitCode = failed ? 1 : 0; };
