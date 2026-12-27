// Blob Family (public/blob): one life from hatching to carrying on as a kid, then a family that ends. SHOTS=dir keeps pictures.
import { serve, browser, ok, finish } from './lib.mjs';
const { url, stop } = await serve(), b = await browser(), p = await b.newPage({ viewport: { width: 1200, height: 760 } }), errors = [];
p.setDefaultTimeout(5000); p.on('pageerror', (e) => errors.push(e.message));
const shot = async (n) => { if (process.env.SHOTS) { await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
/** Runs s seconds of the game at once. */
const run = (s, safe = true) => p.evaluate(([s, safe]) => { const G = blobGame; for (let t = 0; t < s && G.mode === 'play'; t += 1 / 30) { if (safe) { G.me().hp = 100; G.me().food = Math.max(G.me().food, 60); } G.step(1 / 30); } }, [s, safe]);

if (!process.env.SHOTS) await p.route('**/fonts.g*/**', (r) => r.abort());
await p.goto(url + 'blob/index.html'); await p.waitForFunction(() => window.blobGame?.S); await shot('title');
await p.click('#play'); await shot('choose'); await p.click('#reroll'); await p.click('#herb');
ok('you hatch with two living parents', await p.evaluate(() => blobGame.me().par.every((id) => blobGame.S.blobs.some((x) => x.id === id)) && blobGame.me().par.length === 2));
const ate = await p.evaluate(() => { const m = blobGame.me(), was = m.m; for (let i = 0; i < 5; i++) blobGame.S.food.push({ x: m.x, y: m.y, k: 0, v: 1 }); blobGame.step(1 / 30); return m.m > was; });
ok('a herbivore leaves meat alone', await p.evaluate(() => { const G = blobGame, m = G.me(), f = { x: m.x, y: m.y, k: 3, v: 2 }; G.S.food.push(f); G.step(1 / 30); return G.S.food.includes(f); }));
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
ok('kids carry the family look and diet, the partner its mark', await p.evaluate(() => { const S = blobGame.S, same = (a) => JSON.stringify(a) === JSON.stringify(S.look), kids = S.blobs.filter((k) => k.fam && k.par.length); return kids.length > 1 && kids.every((k) => same(k.look) && k.diet === S.diet) && S.blobs.some((x) => !x.fam && same(x.mark)); }));
ok('death offers your kids', await p.evaluate(() => blobGame.mode === 'pick' && document.querySelectorAll('.kid').length > 0));
await p.reload(); await p.waitForFunction(() => window.blobGame?.S); await p.click('#cont'); ok('a reload keeps the choice', await p.evaluate(() => blobGame.mode === 'pick'));
await p.click('.kid');
ok('you become a kid of the one who died', await p.evaluate((id) => blobGame.mode === 'play' && blobGame.me().par.includes(id) && blobGame.S.gen === 2, old));
ok('the other parent is still there', await p.evaluate(() => blobGame.me().par.some((id) => blobGame.S.blobs.some((x) => x.id === id))));
await run(0.1); await p.evaluate(() => { blobGame.me().hp = -1; }); await run(0.1, false); await shot('over');
ok('no kids ends the family', await p.evaluate(() => blobGame.mode === 'over')); await p.click('#again'); await p.click('#carn');
ok('a carnivore eats meat and not berries', await p.evaluate(() => { const G = blobGame, m = G.me(), a = { x: m.x, y: m.y, k: 3, v: 2 }, c = { x: m.x, y: m.y, k: 0, v: 1 }; G.S.food.push(a, c); G.step(1 / 30); return !G.S.food.includes(a) && G.S.food.includes(c); })); await shot('carn');
await run(400); ok('six minutes of play stay sound', await p.evaluate(() => blobGame.S.blobs.every((x) => [x.x, x.y, x.m, x.hp].every(Number.isFinite))));

// Saves from before looks and diets must still open.
await p.evaluate(() => { blobGame.setMode('paused'); for (const id of ['restart', 'carn']) document.getElementById(id).click(); blobGame.setMode('paused'); const s = JSON.parse(localStorage.getItem('blob-family')); delete s.look; delete s.diet; for (const b of s.blobs) { delete b.look; delete b.mark; delete b.diet; } blobGame.setMode('title'); localStorage.setItem('blob-family', JSON.stringify(s)); });
await p.reload(); await p.waitForFunction(() => window.blobGame?.S); await p.click('#cont'); ok('an old save opens and gets a look', await p.evaluate(() => blobGame.S.diet === 'herb' && blobGame.S.blobs.filter((x) => x.fam).every((x) => x.look)));
ok('no script errors', !errors.length, errors.join('\n'));

if (process.env.SHOTS) {
  await p.evaluate(() => { const box = document.createElement('div'); box.id = 'sheet'; box.style.cssText = 'position:fixed;inset:0;z-index:9;background:#2bb3ad;display:flex;flex-wrap:wrap;gap:4px'; document.body.append(box); blobGame.setMode('paused'); document.getElementById('restart').click(); for (let i = 0; i < 21; i++) { document.getElementById('reroll').click(); box.append(...[...document.getElementById('look').children].slice(0, 2)); } });
  await p.screenshot({ path: `${process.env.SHOTS}/looks.png` });
}
const m = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); m.on('pageerror', (e) => errors.push(e.message));
if (!process.env.SHOTS) await m.route('**/fonts.g*/**', (r) => r.abort()); await m.goto(url + 'blob/index.html'); await m.waitForFunction(() => window.blobGame?.S);
if (process.env.SHOTS) { await m.waitForTimeout(900); await m.screenshot({ path: `${process.env.SHOTS}/phone-title.png` }); }
await m.tap('#play'); if (process.env.SHOTS) { await m.waitForTimeout(400); await m.screenshot({ path: `${process.env.SHOTS}/phone-choose.png` }); }
await m.tap('#carn'); await m.waitForTimeout(600); if (process.env.SHOTS) await m.screenshot({ path: `${process.env.SHOTS}/phone.png` });
ok('nothing is wider than a phone', await m.evaluate(() => document.documentElement.scrollWidth <= 390) && !errors.length, errors.join('\n'));
await b.close(); await stop(); finish();
