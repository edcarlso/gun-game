// Blob Family (public/blob): one life from hatching to carrying on as a kid, then a family that ends. SHOTS=dir keeps pictures.
import { serve, browser, ok, finish } from './lib.mjs';
const { url, stop } = await serve(), b = await browser(), p = await b.newPage({ viewport: { width: 1200, height: 760 } }), errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const shot = async (n) => { if (process.env.SHOTS) { await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
/** Runs s seconds of the game at once. */
const run = (s, safe = true) => p.evaluate(([s, safe]) => { const G = blobGame; for (let t = 0; t < s && G.mode === 'play'; t += 1 / 30) { if (safe) { G.me().hp = 100; G.me().food = Math.max(G.me().food, 60); } G.step(1 / 30); } }, [s, safe]);

if (!process.env.SHOTS) await p.route('**/fonts.g*/**', (r) => r.abort());
await p.goto(url + 'blob/index.html'); await p.waitForFunction(() => window.blobGame?.S); await shot('title');
await p.click('#play');
ok('you hatch with two living parents', await p.evaluate(() => blobGame.me().par.every((id) => blobGame.S.blobs.some((x) => x.id === id)) && blobGame.me().par.length === 2));
const ate = await p.evaluate(() => { const m = blobGame.me(), was = m.m; for (let i = 0; i < 5; i++) blobGame.S.food.push({ x: m.x, y: m.y, k: 0, v: 1 }); blobGame.step(1 / 30); return m.m > was; });
ok('eating makes you bigger', ate); await shot('child');
const x0 = await p.evaluate(() => blobGame.me().x); await p.keyboard.down('KeyD'); await p.waitForTimeout(700); await p.keyboard.up('KeyD');
ok('D moves you right', await p.evaluate((x) => blobGame.me().x > x + 20, x0));
ok('a child cannot make a nest', await p.evaluate(() => blobGame.noNest() !== ''));
await p.evaluate(() => { const G = blobGame, m = G.me(); m.m = 90; const w = G.S.blobs.find((x) => !x.fam && x.m >= 60); G.S.bad.length = 0; w.x = m.x + 80; w.y = m.y; });
await run(1.5); await shot('love'); await run(4);
ok('staying close to a single blob makes a partner', await p.evaluate(() => blobGame.me().mate > 0));
await p.evaluate(() => { blobGame.me().food = 100; }); await p.keyboard.press('KeyE'); await shot('eggs');
const eggs = await p.evaluate(() => blobGame.S.blobs.filter((k) => k.egg > 0).length); ok('a nest has two or three eggs', eggs >= 2 && eggs <= 3, eggs);
await run(12); ok('the eggs hatch', await p.evaluate(() => blobGame.S.blobs.filter((k) => k.par.includes(blobGame.S.me) && !k.egg).length > 0)); await shot('family');
await p.evaluate(() => { const S = blobGame.S; S.time = 105; const m = blobGame.me(); S.bad.push({ x: m.x + 230, y: m.y - 60, vx: 0, vy: 0, kx: 0, ky: 0, m: 150, hp: 60, tired: 0, chase: 0, bite: 0, hurt: 0, think: 0, tx: 0, ty: 0, face: 3, ph: 1 }); }); await shot('night');
const old = await p.evaluate(() => { const m = blobGame.me(); m.age = m.life + 1; return m.id; }); await run(0.1, false); await shot('pick');
ok('death offers your kids', await p.evaluate(() => blobGame.mode === 'pick' && document.querySelectorAll('.kid').length > 0));
await p.reload(); await p.waitForFunction(() => window.blobGame?.S); await p.click('#cont'); ok('a reload keeps the choice', await p.evaluate(() => blobGame.mode === 'pick'));
await p.click('.kid');
ok('you become a kid of the one who died', await p.evaluate((id) => blobGame.mode === 'play' && blobGame.me().par.includes(id) && blobGame.S.gen === 2, old));
ok('the other parent is still there', await p.evaluate(() => blobGame.me().par.some((id) => blobGame.S.blobs.some((x) => x.id === id))));
await run(0.1); await p.evaluate(() => { blobGame.me().hp = -1; }); await run(0.1, false); await shot('over');
ok('no kids ends the family', await p.evaluate(() => blobGame.mode === 'over')); await p.click('#again');
await run(400); ok('six minutes of play stay sound', await p.evaluate(() => blobGame.S.blobs.every((x) => [x.x, x.y, x.m, x.hp].every(Number.isFinite))));

// How hard is it? A plain player who eats the nearest berry, steers clear of danger and never dashes.
if (process.env.BALANCE) for (let i = 0; i < 6; i++) {
  await p.evaluate(() => { blobGame.setMode('paused'); document.getElementById('restart').click(); });
  console.log(await p.evaluate(() => { const G = blobGame, cv = document.getElementById('c'); let up = 0;
    while (G.mode === 'play' && G.S.time < 400) { const m = G.me(), r = 6 + Math.sqrt(m.m) * 3; let foe = null, fd = 170 + r; for (const s of G.S.bad) { const d = Math.hypot(s.x - m.x, s.y - m.y); if (d < fd && s.m * 1.2 > m.m) { fd = d; foe = s; } }
      let g = null, gd = 1e9; const single = m.m >= 60 && !m.mate; for (const f of single ? G.S.blobs.filter((x) => !x.fam && !x.mate && x.m >= 60) : G.S.food) { const d = Math.hypot(f.x - m.x, f.y - m.y); if (d < gd) { gd = d; g = f; } }
      let dx = 0, dy = 0; if (foe) { dx = m.x - foe.x + (1600 - m.x) * .1; dy = m.y - foe.y + (1600 - m.y) * .1; } else if (g && !(single && gd < 90)) { dx = g.x - m.x; dy = g.y - m.y; }
      for (const [k, on] of [['KeyD', dx > 5], ['KeyA', dx < -5], ['KeyS', dy > 5], ['KeyW', dy < -5]]) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k }));
      if (!up && m.m >= 60) up = Math.round(G.S.time); if (!G.noNest()) G.nest(); G.step(1 / 30); }
    const d = G.S.dead; return JSON.stringify({ grownAt: up, end: Math.round(G.S.time), cause: d?.cause, size: Math.round((d || G.me()).m), kids: d ? G.S.blobs.filter((k) => k.par.includes(d.id)).length : null }); }));
}
ok('no script errors', !errors.length, errors.join('\n'));

const m = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); m.on('pageerror', (e) => errors.push(e.message));
if (!process.env.SHOTS) await m.route('**/fonts.g*/**', (r) => r.abort()); await m.goto(url + 'blob/index.html'); await m.waitForFunction(() => window.blobGame?.S);
if (process.env.SHOTS) { await m.waitForTimeout(900); await m.screenshot({ path: `${process.env.SHOTS}/phone-title.png` }); }
await m.tap('#play'); await m.waitForTimeout(600); if (process.env.SHOTS) await m.screenshot({ path: `${process.env.SHOTS}/phone.png` });
ok('nothing is wider than a phone', await m.evaluate(() => document.documentElement.scrollWidth <= 390) && !errors.length, errors.join('\n'));
await b.close(); await stop(); finish();
