// Usage: node tests/shot.mjs <url> <out.png> [--w 1280 --h 720] [--mobile] [--wait ms] [--eval "js run in page (may be async)"] [--after ms]
// Prints page errors and the eval result. Playwright is preinstalled globally here.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const [url, out, ...rest] = process.argv.slice(2), opt = (n, d) => { const i = rest.indexOf('--' + n); return i < 0 ? d : rest[i + 1]; };
const mobile = rest.includes('--mobile'), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: +opt('w', mobile ? 844 : 1280), height: +opt('h', mobile ? 390 : 720) }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 });
const seen = new Set(), log = (t) => { const k = t.slice(0, 120); if (!seen.has(k) && seen.size < 15) { seen.add(k); console.log(t.slice(0, 900)); } };
const p = await ctx.newPage(); p.on('pageerror', (e) => log('PAGEERROR ' + (e.stack || e.message))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) log(m.type().toUpperCase() + ' ' + m.text()); });
await p.goto(url); await p.waitForTimeout(+opt('wait', 3000));
if (opt('eval')) console.log('EVAL', JSON.stringify(await p.evaluate(`(async()=>{${opt('eval')}})()`)));
await p.waitForTimeout(+opt('after', 800)); if (out) await p.screenshot({ path: out }); await b.close();
