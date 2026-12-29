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
await p.evaluate(() => { const G = blobGame, m = G.me(); m.m = 90; const w = G.S.blobs.find((x) => !x.fam && x.m >= 60); for (const x of G.S.blobs) x.rest = 99; w.x = m.x + 80; w.y = m.y; w.hp = 100; });
await run(1.5); await shot('love'); await run(4);
ok('staying close to a single blob makes a partner', await p.evaluate(() => blobGame.me().mate > 0));
await p.evaluate(() => { const m = blobGame.me(); m.food = 100; for (const x of blobGame.S.blobs) if (x.id === m.mate) x.evo = {}; }); await p.keyboard.press('KeyE'); await shot('eggs');
const eggs = await p.evaluate(() => blobGame.S.blobs.filter((k) => k.egg > 0).length); ok('a nest has two or three eggs', eggs >= 2 && eggs <= 3, eggs);
const old = await p.evaluate(() => blobGame.S.me); await run(8); await shot('born');
ok('the eggs hatch and you choose a baby', await p.evaluate(() => blobGame.mode === 'pick' && document.querySelectorAll('.kid').length > 1));
ok('kids carry the family look and diet, the partner its mark', await p.evaluate(() => { const S = blobGame.S, same = (a) => ['shape', 'eyes', 'iris', 'mark'].every((k) => a?.[k] === S.look[k]), kids = S.blobs.filter((k) => k.fam && k.par.length); return kids.length > 1 && kids.every((k) => same(k.look) && k.diet === S.diet) && S.blobs.some((x) => !x.fam && same(x.mark)); }));
await p.click('#kids .kid');
ok('you become the baby at once, and generation two', await p.evaluate((id) => blobGame.mode === 'play' && blobGame.me().par.includes(id) && blobGame.S.gen === 2 && blobGame.me().m < 20, old));
ok('your old self and your partner are its two living parents', await p.evaluate(() => blobGame.me().par.every((id) => blobGame.S.blobs.some((x) => x.id === id)))); await run(1); await shot('family');
await p.evaluate(() => { const S = blobGame.S; S.time = 105; const m = blobGame.me(); const h = S.blobs.find((x) => x.herd && x.diet === 'carn' && x.m >= 60 && !x.egg); Object.assign(h, { x: m.x + 200, y: m.y - 60, m: 130, rest: 0, scare: 0, love: 0 }); }); await shot('night');
await p.evaluate(() => { blobGame.me().hp = -1; }); await run(0.1, false); await shot('pick');
ok('death offers your brothers and sisters', await p.evaluate(() => blobGame.mode === 'pick' && document.querySelectorAll('.kid').length > 0));
await p.reload(); await p.waitForFunction(() => window.blobGame?.S); await p.click('#cont'); ok('a reload keeps the choice', await p.evaluate(() => blobGame.mode === 'pick'));
await p.click('#kids .kid'); ok('a sibling is of the same generation', await p.evaluate(() => blobGame.mode === 'play' && blobGame.S.gen === 2));
await p.evaluate(() => { const G = blobGame, sib = G.siblings(G.me()); G.S.blobs = G.S.blobs.filter((x) => !sib.includes(x)); G.me().hp = -1; }); await run(0.1, false); await shot('over');
ok('with nobody left the family ends', await p.evaluate(() => blobGame.mode === 'over')); await p.click('#again'); await p.click('#carn');
ok('a carnivore eats meat and not berries', await p.evaluate(() => { const G = blobGame, m = G.me(), a = { x: m.x, y: m.y, k: 3, v: 2 }, c = { x: m.x, y: m.y, k: 0, v: 1 }; G.S.food.push(a, c); G.step(1 / 30); return !G.S.food.includes(a) && G.S.food.includes(c); })); await shot('carn');
await run(400); ok('six minutes of play stay sound', await p.evaluate(() => blobGame.S.blobs.every((x) => [x.x, x.y, x.m, x.hp].every(Number.isFinite))));

await p.evaluate(() => { blobGame.setMode('paused'); for (const id of ['restart', 'carn']) document.getElementById(id).click(); });
/** Puts a stranger beside you, dashes into it and says what became of it. */
const meet = (o, dash = true) => p.evaluate(([o, dash]) => { const G = blobGame, S = G.S, m = G.me(); for (const x of S.blobs) x.rest = 99; m.hp = 100; m.safe = 0; const b = S.blobs.find((x) => !x.fam && !x.mate && !x.mark); Object.assign(b, { x: m.x + 45, y: m.y, hp: 100, safe: 0, rest: 0, scare: 0, diet: 'herb' }, o); m.dash = dash ? 0.3 : 0; const was = m.m, id = b.id; for (let i = 0; i < 3; i++) G.step(1 / 30); return { gone: !S.blobs.some((x) => x.id === id), grew: m.m > was + 0.5, scare: b.scare > 0, hp: b.hp }; }, [o, dash]);
await p.evaluate(() => { blobGame.me().m = 100; for (const x of blobGame.S.blobs) if (blobGame.me().par.includes(x.id)) x.x = 200; });
let e = await meet({ m: 40 }, false); ok('touching a blob does not eat it', !e.gone);
e = await meet({ m: 40 }); ok('one bite does not kill, not even a small one', !e.gone && e.hp < 80, JSON.stringify(e));
e = await meet({ m: 40, hp: 15 }); ok('a carnivore eats a blob that has no health left', e.gone && e.grew, JSON.stringify(e));
e = await meet({ m: 100 }); ok('one your own size is bitten and runs', !e.gone && e.scare, JSON.stringify(e));
ok('family is never food', await p.evaluate(() => { const G = blobGame, m = G.me(), k = G.S.blobs.find((x) => m.par.includes(x.id)); Object.assign(k, { x: m.x + 45, y: m.y, m: 30, hp: 100 }); m.dash = 0.3; G.step(1 / 30); return G.S.blobs.includes(k) && k.hp === 100; }));
await p.evaluate(() => { blobGame.S.diet = blobGame.me().diet = 'herb'; }); e = await meet({ m: 40 }); ok('a herbivore cannot eat blobs', !e.gone);
const hunted = await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(); m.m = 20; m.hp = 100; for (const x of S.blobs) if (m.par.includes(x.id)) x.y = 200; const h = S.blobs.find((x) => !x.fam && !x.mate && !x.mark); Object.assign(h, { x: m.x + 120, y: m.y, m: 110, diet: 'carn', rest: 0, scare: 0, love: 0, hp: 100 }); m.x = h.x - 120; for (const x of S.blobs) if (x !== h) x.rest = 99; for (let i = 0; i < 90 && m.hp === 100; i++) { m.safe = 0; G.step(1 / 30); } return m.hp < 100; });
ok('a wild carnivore hunts the young', hunted); await shot('hunt');
await p.evaluate(() => { blobGame.setMode('paused'); for (const id of ['restart', 'carn']) document.getElementById(id).click(); });
const kids = await p.evaluate(() => { const G = blobGame, S = G.S, sum = (b) => Object.values(b.evo).reduce((a, n) => a + n, 0), m = G.me(), out = [0, 0, 0]; let right = true; m.evo = { fins: 1 };
  for (let i = 0; i < 400; i++) { const k = G.child(m, { ...m, c: 0.5, evo: { shell: 3 } }, {}); S.blobs.pop(); out[k.diff]++; const same = JSON.stringify([k.look, k.c, k.evo, k.speed, k.pat]) === JSON.stringify([m.look, m.c, m.evo, m.speed, m.pat]); right &&= k.diff ? sum(k) === (k.diff === 1 ? 2 : 4) && !same : same; } return { out, right }; });
ok('babies are not at all, a little or very different', kids.right && kids.out.every((n) => n > 60), JSON.stringify(kids));
const bitten = (evo, m = 60) => p.evaluate(([evo, size]) => { const G = blobGame, m = G.me(), S = G.S; Object.assign(m, { evo, m: size, hp: 100, safe: 0, dash: 0, tough: 1, x: 1600, y: 300 }); for (const x of S.blobs) if (x !== m) { x.y = 2900; x.rest = 99; } const h = S.blobs.find((x) => x.herd && !x.egg); Object.assign(h, { x: 1625, y: 300, vx: 0, vy: 0, kx: 0, ky: 0, m: 100, hp: 100, tough: 1, evo: {}, diet: 'carn', rest: 0, scare: 0, love: 0, bite: 0, chase: 0 }); G.step(1 / 30); return { lost: 100 - m.hp, stung: 100 - h.hp }; }, [evo, m]);
const bare = await bitten({}), tough = await bitten({ shell: 2, spikes: 2 }), baby = await bitten({}, 12);
ok('a shell softens bites and spikes sting', bare.lost > 0 && tough.lost < bare.lost * 0.8 && bare.stung < 1 && tough.stung >= 10, JSON.stringify([bare, tough]));
ok('the biggest bite leaves even a baby alive', baby.lost > 0 && baby.lost < 61, JSON.stringify(baby));
ok('the same size has the same health, bigger has more', await p.evaluate(() => { const G = blobGame, m = G.me(); return G.maxHp({ m: 20 }) === 100 && G.maxHp({ m: 60 }) === 100 && G.maxHp({ m: 160 }) === 150; }));
ok('no eggs with a parent, even one who is alone', await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(), w = S.blobs.find((x) => x.herd && x.m >= 60 && !x.egg); Object.assign(w, { scare: 0, prey: 0 }); const before = G.single(w), par = m.par; m.par = [w.id, 0]; const a = G.single(w); m.par = par; w.mark = S.look; const b = G.single(w); delete w.mark; return before && !a && !b; }));
ok('strangers have two or three eggs per nest', await p.evaluate(() => { const G = blobGame, S = G.S, h = S.herds.find((x) => S.blobs.filter((b) => b.herd === x.id && b.m >= 60 && !b.egg).length > 1), n = () => S.blobs.filter((b) => b.herd === h.id && b.egg > 0).length; S.blobs = S.blobs.filter((b) => b.herd !== h.id || b.m >= 60 && !b.egg); h.nest = 0; G.me().hp = 100; const was = n(); G.step(1 / 30); return n() - was >= 2 && n() - was <= 3; }));
await p.evaluate(() => { blobGame.setMode('paused'); for (const id of ['restart', 'herb']) document.getElementById(id).click(); }); await run(40);
ok('groups stay together', await p.evaluate(() => { const S = blobGame.S; return S.herds.length >= 2 && S.herds.every((h) => { const l = S.blobs.find((b) => b.id === h.lead), all = S.blobs.filter((b) => b.herd === h.id && !b.egg), d = all.map((b) => Math.hypot(b.x - l.x, b.y - l.y)).sort((a, b) => a - b); return d[Math.floor(d.length / 2)] < 420; }); }));
await p.evaluate(() => { const S = blobGame.S, m = blobGame.me(), h = S.herds.find((x) => x.diet === 'herb') ?? S.herds[0]; for (const b of S.blobs) if (b.herd === h.id) { b.x += m.x + 220 - S.blobs.find((x) => x.id === h.lead).x; b.y = m.y + (b.id % 5) * 60 - 120; } }); await shot('herd');
await p.evaluate(() => { blobGame.setMode('paused'); for (const id of ['restart', 'carn']) document.getElementById(id).click(); });
await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(); m.m = 90; m.hp = 100; m.evo = {}; let i = 0; for (const x of S.blobs) if (!x.fam && !x.mate && i < 5) { Object.assign(x, { x: m.x - 340 + i * 170, y: m.y + (i % 2 ? 150 : -130), m: 90, evo: [{ spikes: 2, fins: 1 }, { shell: 3 }, { glow: 2, jet: 2 }, { fins: 3, camo: 1 }, { spikes: 3, shell: 2 }][i], grew: i === 2 ? 9 : 0 }); i++; } }); await shot('wild');
// The fifth generation goes ashore.
await p.evaluate(() => { const G = blobGame, m = G.me(); m.evo = { fins: 2, jet: 1, spikes: 1 }; G.child(m, m, { x: m.x, y: m.y + 40, m: 30 }, 0); G.child(m, m, { x: m.x, y: m.y + 40, m: 30 }, 2); G.S.gen = 4; }); await run(0.1); await shot('pick4'); await p.click('#kids .kid'); await shot('ashore');
ok('generation five grows legs and leaves the water', await p.evaluate(() => { const G = blobGame, m = G.me(); return G.mode === 'ashore' && G.S.gen === 5 && G.S.land && m.legs && m.evo.legs === 2 && m.evo.wings === 1 && !m.evo.fins && G.S.blobs.every((x) => x.legs); }));
await p.click('#step'); await shot('land');
ok('babies on land get land evolutions', await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(), seen = new Set(); for (let i = 0; i < 300; i++) { const k = G.child({ ...m, evo: {} }, m, {}, 2); S.blobs.pop(); k.news.forEach((n) => seen.add(n)); } return ['legs', 'wings', 'horns', 'fur'].every((k) => seen.has(k)) && !seen.has('fins') && !seen.has('jet'); }));
await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(); m.m = 90; let i = 0; for (const x of S.blobs) if (!x.fam && !x.mate && i < 5) { Object.assign(x, { x: m.x - 340 + i * 170, y: m.y + (i % 2 ? 150 : -130), m: 90, egg: 0, evo: [{ horns: 2, legs: 1 }, { fur: 3 }, { wings: 2, glow: 1 }, { fur: 1, horns: 3, wings: 3 }, { legs: 3, spikes: 2 }][i] }); i++; } }); await shot('land2');
await run(30); ok('life on land goes on', await p.evaluate(() => blobGame.mode === 'play' && blobGame.S.blobs.every((x) => [x.x, x.y, x.m].every(Number.isFinite))));
await p.evaluate(() => blobGame.setMode('paused')); await p.reload(); await p.waitForFunction(() => window.blobGame?.S); await p.click('#cont'); ok('a reload stays on land', await p.evaluate(() => blobGame.S.land && blobGame.mode === 'play'));
// Dashing is for everyone.
ok('others dash when they hunt and when they run', await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(); const [h, v] = S.herds.map((q) => S.blobs.find((b) => b.herd === q.id && !b.egg)); for (const x of S.blobs) { x.rest = 99; if (x !== m) x.y = 3000; } m.x = m.y = 300; Object.assign(h, { x: 1540, y: 1600, m: 100, hp: 100, diet: 'carn', rest: 0, scare: 0, love: 0, cool: 0, chase: 0, bite: 9, speed: 1.2, evo: {} }); Object.assign(v, { x: 1680, y: 1600, m: 30, hp: 100, safe: 0, cool: 0, diet: 'herb', scare: 0, speed: 0.6, evo: {} }); m.hp = 100; let a = false, b = false; for (let i = 0; i < 60; i++) { m.hp = 100; G.step(1 / 30); a ||= h.dash > 0; b ||= v.dash > 0; } return a && b; }));
// Ten generations after coming ashore, a tribe.
await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(); m.hp = 100; S.gen = 14; for (let i = 0; i < 2; i++) G.child(m, m, { x: m.x, y: m.y + 40, m: 30 }, 1); }); await run(0.1); await p.click('#kids .kid'); await shot('tribe');
ok('generation fifteen founds a tribe', await p.evaluate(() => { const S = blobGame.S; return blobGame.mode === 'ashore' && S.gen === 15 && S.tribal && S.herds.every((h) => h.home) && S.blobs.every((b) => b.band !== undefined); }));
await p.click('#step'); await p.evaluate(() => { blobGame.me().m = 80; }); await run(3); await shot('village');
ok('hunters leave you alone by the fire', await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(), h = S.blobs.find((b) => b.herd && b.m >= 60 && !b.egg); Object.assign(m, { x: S.camp.x, y: S.camp.y, safe: 0, hp: 100 }); Object.assign(h, { x: S.camp.x + 230, y: S.camp.y, diet: 'carn', rest: 0, scare: 0, love: 0, m: 120, hp: 100 }); for (let i = 0; i < 20; i++) { G.step(1 / 30); if (h.prey === m.id) return false; } return true; }));
await p.keyboard.down('KeyD'); let spear; ok('a spear hurts but does not kill at once', await p.evaluate(() => { const G = blobGame, S = G.S, m = G.me(); for (const x of S.blobs) if (x !== m) { x.rest = 99; x.y = 3000; } const h = S.blobs.find((b) => b.herd && b.m >= 60 && !b.egg); Object.assign(m, { x: 800, y: 800, aim: 0, hp: 100, face: 0 }); Object.assign(h, { x: 1000, y: 800, vx: 0, vy: 0, diet: 'carn', love: 0, safe: 0, scare: 0, hp: 100, m: 60 }); G.throwSpear(); const flew = S.shots.length === 1; for (let i = 0; i < 20; i++) G.step(1 / 30); return [flew, h.hp, S.shots.length, G.mode, m.x, m.y, h.x, h.y, m.dash]; }).then((q) => { spear = q; return q[0] && q[1] < 95 && q[1] > 30 && !q[2]; }), JSON.stringify(spear)); await p.keyboard.up('KeyD');
await p.evaluate(() => { const G = blobGame, S = G.S; S.store = 99; Object.assign(G.me(), { x: S.camp.x, y: S.camp.y + 60 }); G.throwSpear(); G.step(1 / 30); }); await shot('ready'); await p.keyboard.press('KeyB'); await shot('build');
ok('a full store builds a hut', await p.evaluate(() => { const n = document.querySelectorAll('#builds .kid').length; document.querySelector('[data-build=hut]').click(); return n === 4 && blobGame.S.camp.hut === 1 && blobGame.S.store < 99 && blobGame.mode === 'play'; }));
await p.evaluate(() => { const S = blobGame.S; Object.assign(S.camp, { fire: 2, hut: 3, spear: 2, farm: 3 }); S.time = Math.floor(S.time / 130) * 130 + 105; }); await run(4); await shot('tribenight');
await run(60); await p.evaluate(() => blobGame.setMode('paused')); await p.reload(); await p.waitForFunction(() => window.blobGame?.S); await p.click('#cont'); ok('a reload keeps the village', await p.evaluate(() => blobGame.S.tribal && blobGame.S.camp.hut === 3));
// Saves from before looks and diets must still open.
await p.evaluate(() => { blobGame.setMode('paused'); for (const id of ['restart', 'carn']) document.getElementById(id).click(); blobGame.setMode('paused'); const s = JSON.parse(localStorage.getItem('blob-family')); delete s.look; delete s.diet; delete s.land; delete s.evos; delete s.herds; delete s.tribal; delete s.camp; s.bad = []; for (const b of s.blobs) { delete b.look; delete b.mark; delete b.diet; delete b.evo; } blobGame.setMode('title'); localStorage.setItem('blob-family', JSON.stringify(s)); });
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
