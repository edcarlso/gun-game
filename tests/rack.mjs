// The gun rack, guns-on-guns in the hand, and a few things that once went wrong. SHOTS=dir also saves pictures.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), errors = [], dir = process.env.SHOTS;
let watchdog; const part = async (name, f) => { if (process.argv[2] && process.argv[2] !== name) return; watchdog = setTimeout(() => { console.log(`FAIL ${name} took longer than 110 s`); process.exit(1); }, 110000); await f(); clearTimeout(watchdog); };
const open = async (width, height, touch = true) => { const c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.stack || e.message)); await p.goto(srv.url, { timeout: 60000 }); await p.waitForFunction('window.__gg', null, { timeout: 60000 }); return p; };
const own = (p, n) => p.evaluate((n) => { const g = __gg; g.save.settings.quality = 'low'; g.save.settings.unlockAll = n > 5; g.save.seen = ['hint:basics', 'hint:swap']; g.save.owned = { pistol_9mm: 1, rifle_22: 1, uzi: 1, shotgun_pump: 1, revolver_357: 1 }; g.applySettings(); g.syncBuilds(); g.save.recent = g.save.builds.map((x) => x.id).filter((x) => x !== 'stock:gau8'); }, n);
// Two halves with nothing in common, each on its own clock: `node tests/rack.mjs hand` or `looks` runs one. Not side by side, they check real time.
const inHand = async () => {
  const p = await open(844, 390); await own(p, 28);
  await p.evaluate(() => { __gg.toMenu(); }); await p.waitForTimeout(6500); await p.evaluate(() => __gg.play('backyard', 'rampage')); await p.waitForFunction(() => !__gg.warming && __gg.timeLeft < 89, null, { timeout: 20000 });
  await p.locator('.tb-swap').tap(); await p.waitForSelector('.rack:not([hidden])'); const t0 = await p.evaluate(() => __gg.timeLeft); await p.waitForFunction(() => [...document.querySelectorAll('.rk-t img')].every((i) => i.src), null, { timeout: 8000 }).catch(() => {});
  const r = await p.evaluate(() => ({ t: __gg.timeLeft, state: __gg.state, n: new Set([...document.querySelectorAll('.rk-t')].map((x) => x.dataset.id)).size, all: __gg.save.builds.length, blank: [...document.querySelectorAll('.rk-t img')].filter((i) => !i.src).length, fresh: document.querySelector('.rk-t .rk-new')?.parentElement.dataset.id }));
  ok('one tap on SWAP shows every gun', r.n === r.all && r.all === 28, JSON.stringify(r)); ok('the clock stands still meanwhile', r.t === t0 && r.state === 'playing', JSON.stringify([t0, r])); ok('every gun has a picture', r.blank === 0, `${r.blank} blank`); ok('a new gun is marked', r.fresh === 'stock:gau8', r.fresh);
  if (dir) await p.screenshot({ path: `${dir}/rack-l.png` });
  await p.locator('.rk-c', { hasText: 'BOOM' }).tap(); if (dir) await p.screenshot({ path: `${dir}/rack-boom.png` }); await p.locator('.rk-t[data-id="stock:bazooka"]').tap(); await p.waitForTimeout(300);
  ok('two taps later it is in your hands', await p.evaluate(() => __gg.build.id === 'stock:bazooka' && document.querySelector('.rack').hidden && __gg.timeLeft > 0)); const t1 = await p.evaluate(() => __gg.timeLeft); await p.waitForTimeout(500); ok('the clock runs again', await p.evaluate((t) => __gg.timeLeft < t, t1));
  const box = await p.locator('.tb-swap').boundingBox(), cdp = await p.context().newCDPSession(p), at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await p.waitForTimeout(520); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250);
  ok('holding SWAP goes back to the last gun', await p.evaluate(() => __gg.build.id !== 'stock:bazooka' && document.querySelector('.rack').hidden));
  await p.locator('.tb-swap').tap(); await p.evaluate(() => __gg.pause()); await p.waitForTimeout(200); await p.evaluate(() => __gg.resume()); await p.waitForTimeout(300); const t2 = await p.evaluate(() => __gg.timeLeft); await p.waitForTimeout(400); ok('pausing with the rack open does not freeze the run', await p.evaluate((t) => document.querySelector('.rack').hidden && __gg.timeLeft < t, t2));

  // Rules, stepped by hand.
  const rules = await p.evaluate(() => {
    const g = __gg, out = {}; g.engine.renderer.setAnimationLoop(null); const run = (n) => { for (let k = 0; k < n && g.state === 'playing'; k++) g.step(1 / 60, false); };
    g.save.builds.push({ id: 'cas', name: 'cas', custom: true, finish: 'stock', stance: 'auto', tree: { part: 'bazooka', kids: { left: { part: 'gau8' } } } }); const slots = Object.keys(g.right.sockets ?? {});
    g.equip('cas'); g.play('backyard', 'free'); run(150); const gau = () => g.gunner.slots.find((s) => s.mw.def.id === 'gau8')?.ammo; out.mounted = gau(); g.input.fire = true; run(360); g.input.fire = false; out.left = gau(); out.slots = slots;
    out.nuke = []; /* a clean miss bursts high up and may break nothing, so count bangs, not damage */ let bangs = 0; const W = Object.getPrototypeOf(g.world), boom = W.explode; W.explode = function (at, o) { if (o.style === 'nuke') bangs++; return boom.call(this, at, o); }; for (const up of [0.15, 0.4, 0.6]) { g.equip('stock:davy_crockett'); g.play('backyard', 'free'); run(150); g.player.pitch = up; bangs = 0; g.input.fire = true; run(3); g.input.fire = false; let k = 0; for (; k < 900 && !bangs; k++) run(1); out.nuke.push([up, k, bangs]); } W.explode = boom;
    g.equip('stock:launcher_underbarrel'); g.play('backyard', 'free'); run(150); const tube = () => g.gunner.slots.find((s) => s.under)?.ammo; out.tube = [tube()]; g.input.alt = true; run(3); g.input.alt = false; out.tube.push(tube()); run(480); out.tube.push(tube());
    g.award(12345); g.step(1 / 60, false); g.play('backyard', 'rampage'); g.step(1 / 60, false); out.score = [...document.querySelectorAll('.score *')].filter((x) => x.children.length > 1 || x.classList.contains('cell')).length; return out;
  });
  ok('an empty bazooka does not silence the Avenger bolted to it', rules.mounted === 390 && rules.left < 300, JSON.stringify(rules)); ok('a nuke fired over the fence still goes off', rules.nuke.every(([, k, bangs]) => k < 900 && bangs === 1), JSON.stringify(rules.nuke)); ok('an empty grenade launcher reloads itself', rules.tube[0] === 1 && rules.tube[1] === 0 && rules.tube[2] === 1, JSON.stringify(rules.tube)); await p.context().close();
}, looks = async () => {
  const q = await open(390, 844); await own(q, 28); await q.waitForTimeout(500); await q.evaluate(() => __gg.play('backyard', 'free')); await q.waitForFunction(() => !__gg.warming); await q.waitForTimeout(500); await q.locator('.tb-swap').tap(); await q.waitForTimeout(3500);
  ok('pictures fill in even when opened cold', await q.evaluate(() => [...document.querySelectorAll('.rk-t img')].slice(0, 9).every((i) => i.src))); if (dir) await q.screenshot({ path: `${dir}/rack-p.png` }); await q.context().close();

  const d = await open(1280, 720, false); await own(d, 4); await d.evaluate(() => __gg.play('backyard', 'free')); await d.waitForFunction(() => !__gg.warming); await d.waitForTimeout(500); await d.keyboard.press('Tab'); await d.waitForTimeout(400); const few = await d.evaluate(() => ({ open: !document.querySelector('.rack').hidden, state: __gg.state, chips: !document.querySelector('.rk-chips').hidden, n: document.querySelectorAll('.rk-t').length })); if (dir) await d.screenshot({ path: `${dir}/rack-d.png` });
  await d.keyboard.press('Tab'); await d.waitForTimeout(300); ok('Tab opens and closes it on a keyboard', few.open && few.state === 'playing' && await d.evaluate(() => document.querySelector('.rack').hidden && __gg.state === 'playing'), JSON.stringify(few));
};
try {
  await part('hand', inHand); await part('looks', looks); ok('no page errors', !errors.length, errors.slice(0, 3).join('\n'));
} catch (e) { ok('ran to the end', false, `${e.message}\n${errors.join('\n')}`); }
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
