// After an update the game says what changed: once, only to people who have played, and only what they missed. SHOTS=dir keeps pictures.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), dir = process.env.SHOTS, watchdog = setTimeout(() => { console.log('FAIL took longer than 100 s'); process.exit(1); }, 100000);
const nine = { id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }, save = { v: 1, ladder: 3, career: 5000, cash: 5000, owned: { pistol_9mm: 1 }, opened: ['backyard'], shots: 9, destroyed: 1, builds: [nine], equipped: nine.id, settings: { quality: 'low' }, levels: {}, seen: [], biggestCombo: 0 };
const errors = [], open = async (seed, viewport = { width: 844, height: 390 }) => {
  const c = await b.newContext({ viewport }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((s) => { if (!sessionStorage.getItem('done')) { sessionStorage.setItem('done', '1'); for (const k in s) localStorage.setItem(k, s[k]); } }, seed);
  await p.goto(srv.url); await up(p); return { c, p };
}, up = (p) => p.waitForFunction(() => window.__gg?.state === 'menu', null, { timeout: 40000 }), see = (p) => p.evaluate(() => ({ open: document.querySelector('.wn').open, v: [...document.querySelectorAll('.wn h3 b')].map((x) => x.textContent), stored: localStorage.getItem('gun-game-version'), now: document.getElementById('ver').textContent }));
const S = { 'gun-game-save-v1': JSON.stringify(save) };
try {
  { const { c, p } = await open({}); const r = await see(p); ok('a first visit is not bothered', !r.open && `v${r.stored}` === r.now, JSON.stringify(r)); await c.close(); }
  { const { c, p } = await open({ ...S, 'gun-game-version': '1.5' }); let r = await see(p); ok('an update shows what was missed, newest first', r.open && r.v[0] === r.now && !r.v.includes('v1.5') && r.v.includes('v1.5.1'), JSON.stringify(r)); if (dir) await p.screenshot({ path: `${dir}/news-land.png` });
    await p.reload(); await up(p); r = await see(p); ok('refreshing before closing it shows it again', r.open && r.stored === '1.5', JSON.stringify(r));
    await p.locator('.wn .primary').click(); r = await see(p); ok('the button closes it and the version is stored', !r.open && `v${r.stored}` === r.now, JSON.stringify(r));
    await p.reload(); await up(p); r = await see(p); ok('the next refresh is quiet', !r.open, JSON.stringify(r));
    await p.evaluate(() => [...document.querySelectorAll('.settings .btn')].find((x) => x.textContent === 'READ').click()); r = await see(p); ok('settings can show it again', r.open && r.v.includes('v1.5'), JSON.stringify(r)); await p.keyboard.press('Escape'); ok('Escape closes it', !(await see(p)).open); await c.close(); }
  { const { c, p } = await open(S, { width: 390, height: 844 }); const r = await see(p), fit = await p.evaluate(() => { const a = document.querySelector('.wn').getBoundingClientRect(), q = document.querySelector('.wn .primary').getBoundingClientRect(); return a.left >= 0 && a.right <= innerWidth && a.top >= 0 && q.bottom <= innerHeight; }); ok('players from before versions were stored get the last big one', r.open && r.v.includes('v1.5') && fit, JSON.stringify([r, fit])); if (dir) await p.screenshot({ path: `${dir}/news-port.png` }); await c.close(); }
  { const { c, p } = await open({ ...S, 'gun-game-version': '99.0' }); const r = await see(p); ok('an older build than last time says nothing', !r.open && `v${r.stored}` === r.now, JSON.stringify(r)); await c.close(); }
  ok('no page errors', !errors.length, errors.join('\n'));
} catch (e) { ok('ran to the end', false, `${e.message}\n${errors.join('\n')}`); }
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
