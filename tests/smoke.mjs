// npm test. Plays the built game in Chromium: every level gets loaded, shot at, swapped, reloaded, taken to the gunsmith and finished.
// Fails on any page error. Needs "npm run build" first, and Playwright (local or global).
import { browser, finish, ok, serve } from './lib.mjs';
const t0 = Date.now(), srv = await serve(), b = await browser(), errors = [];
const watchdog = setTimeout(() => { console.log('FAIL took longer than 240 s'); process.exit(1); }, 240000);
try {
  const c = await b.newContext({ viewport: { width: 480, height: 270 }, hasTouch: true, isMobile: true }), p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.stack || e.message)); await p.goto(srv.url); await p.waitForFunction('window.__gg', null, { timeout: 30000 });
  ok('no modes to choose on the front page, four ways on', await p.evaluate(() => !document.querySelector('.home .seg') && [...document.querySelectorAll('.home .home-foot .btn')].map((x) => x.textContent.trim()).join() === 'LEVELS,GUNSMITH,SETTINGS,HOW TO PLAY'));
  ok('starts on the menu', await p.evaluate(() => { __gg.engine.renderer.setAnimationLoop(null); return __gg.state === 'menu'; }));
  await p.locator('.play-b').tap(); ok('PLAY goes to the first level with a 9mm', await p.evaluate(() => __gg.state === 'playing' && __gg.level.id === 'backyard' && __gg.build.tree.part === 'pistol_9mm'));
  await p.waitForFunction(() => __gg.audio.running === true, null, { timeout: 5000 }).catch(() => {}); ok('sound is on after one tap', await p.evaluate(() => __gg.audio.running === true));
  await p.evaluate(() => { __gg.save.settings.unlockAll = true; __gg.applySettings(); });
  // Every place in act one, then a few of them again with robots in. Mars only has robots.
  for (const [i, id, act] of [...(await p.evaluate(() => __gg.levels.map((l) => l.id))).map((id, i) => [i, id, 1]), [0, 'china_shop', 2], [3, 'army_depot', 2], [1, 'mayan_ruins', 2], [2, 'great_wall', 2], [0, 'amusement_park', 2]]) {
    const before = errors.length, r = await p.evaluate(([id, i, act]) => {
      const g = __gg, out = {}, run = (n) => { for (let k = 0; k < n && g.state === 'playing'; k++) g.step(1 / 60, false); }, s = g.save.builds;
      g.equip(s[(i * 4) % s.length].id); g.input.touch = true; g.play(id, i % 2 || act === 2 ? 'free' : 'rampage', act); run(10); if (g.fight) { if (g.fight.calm) g.fight.alarm(); g.fight.t = Math.min(g.fight.t, 0.5); run(420); out.robots = g.world.bots.length; } else out.robots = -1; out.finite = true; g.world.scene.traverse((o) => { for (const k in o.geometry?.attributes ?? {}) for (const v of o.geometry.attributes[k].array ?? []) if (!Number.isFinite(v)) { out.finite = false; return; } }); out.playing = g.state === 'playing';
      g.input.fire = g.input.alt = true; for (let k = 0; k < 12; k++) { g.input.lookX = k < 6 ? 0.05 : -0.05; run(6); } g.input.fire = g.input.alt = false; out.shots = g.shots; run(20);
      const was = g.save.equipped; g.input.queue.push('next'); run(2); out.swapped = g.save.equipped !== was; run(40);
      /* a blast can leave the game in slow motion, so wait for the new gun to come up */ for (let k = 0; k < 240 && g.vm.busy; k++) run(1); out.up = !g.vm.busy; g.input.fire = true; run(20); g.input.fire = false; run(5); g.input.queue.push('reload'); let saw = false; for (let k = 0; k < 40; k++) { run(1); saw ||= g.gunner.reloading; } out.reloaded = saw; run(60); g.step(1 / 60, true);
      g.input.queue.push('gunsmith'); g.step(1 / 60, false); out.smith = g.state === 'gunsmith'; for (let k = 0; k < 5; k++) g.step(1 / 60, k === 4); g.closeGunsmith(); out.back = g.state === 'playing'; run(5);
      g.finish(); g.step(1 / 60, false); out.done = g.state === 'results' && !!document.querySelector('.screen.results')?.offsetParent; return out;
    }, [id, i, act]);
    ok(act === 2 ? `${id}, act two` : id, r.robots && r.playing && r.finite && r.shots > 0 && r.swapped && r.reloaded && r.smith && r.back && r.done && errors.length === before, JSON.stringify(r) + errors.slice(before).join('\n'));
  }
  { // The lowest board is ten centimetres up, so its china used to sit there without a scratch while everything above it came down.
    const r = await p.evaluate(() => {
      const g = __gg; g.play('china_shop', 'free'); const run = (n) => { for (let k = 0; k < n; k++) g.step(1 / 60, false); }, V = g.engine.camera.position.constructor; run(20); const w = g.world, all = [...w.props.values()], shelf = all.filter((q) => q.def.id === 'shelf');
      const low = all.filter((q) => !q.def.fixed && q.def.material === 'ceramic' && q.def.hp <= 5 && shelf.some((s) => { const d = q.pos.clone().sub(s.pos).applyQuaternion(s.quat.clone().invert()); return Math.abs(d.x) < 0.8 && Math.abs(d.z) < 0.2 && Math.abs(d.y - 0.1) < 0.1; }));
      const one = shelf[0], near = (q) => q.pos.distanceTo(one.pos) < 0.85, hit = (s) => w.damage(s, { damage: 999, source: 'bullet', dir: new V(0, 0, 1), point: s.center.clone() }); hit(one); run(120); const rest = low.filter((q) => !near(q) && !q.alive).length; for (const s of shelf) if (s.alive) hit(s); run(120); return { had: low.length, rest, left: low.filter((q) => q.alive).length };
    }); ok('a rack takes its bottom row with it, and only its own', r.had > 40 && r.left === 0 && r.rest < 6, JSON.stringify(r)); }
  { const r = await p.evaluate(() => { const g = __gg, s = document.querySelector('.stylish'); g.equip('starter'); g.play('backyard', 'rampage'); for (let k = 0; k < 90; k++) g.step(1 / 60, false); s.hidden = true; g.input.fire = true; g.step(1 / 60, false); g.input.fire = false; for (let k = 0; k < 20; k++) g.step(1 / 60, false); g.input.queue.push('reload'); g.step(1 / 60, false); return { busy: g.gunner.reloading, quiet: s.hidden }; }); ok('reloads without announcing the move', r.busy && r.quiet, JSON.stringify(r)); }
  { // One bullet in a pump used to set off 43 of the 45 things that can go bang there.
    const r = await p.evaluate(() => {
      const g = __gg, V = g.engine.camera.position.constructor, one = (id) => { g.play('gas_station', 'free'); const run = (n) => { for (let k = 0; k < n; k++) g.step(1 / 60, false); }; run(10); const l = [...g.world.props.values()].filter((q) => q.def.explosive), q = l.find((x) => x.def.id === id); g.world.damage(q, { damage: 9999, source: 'bullet', dir: new V(0, 0, -1), point: q.center.clone() }); run(480); return [l.length, l.filter((x) => !x.alive).length]; };
      return [one('gas_pump'), one('barrel_fuel'), one('fuel_truck')]; }); ok('at the gas station a pile goes at once, the place does not', r.every(([all, gone]) => gone >= 5 && gone < all * 0.45), JSON.stringify(r)); }
  { const r = await p.evaluate(() => {
      const g = __gg, out = []; g.save.settings.aimAssist = false; const V = g.engine.camera.position.constructor, run = (n) => { for (let k = 0; k < n; k++) g.step(1 / 60, false); };
      for (const dist of [4, 7]) { let had = 0, gone = 0; for (let n = 0; n < 3; n++) { g.equip('stock:shotgun_pump'); g.play('china_shop', 'free'); run(90); const w = g.world, pl = g.player, s = [...w.props.values()].filter((q) => q.def.id === 'shelf').sort((a, c) => c.pos.z - a.pos.z)[n], h = pl.body.translation().y - pl.pos.y;
        pl.body.setTranslation({ x: s.pos.x, y: pl.pos.y + h, z: s.pos.z + dist }, true); pl.yaw = 0; pl.pitch = Math.atan2(-0.4, dist); run(20); const cam = g.engine.camera, f = cam.getWorldDirection(new V()), cone = g.gunner.cone(g.right.weapons[0].stats.spread, 0) * 0.95;
        const l = [...w.props.values()].filter((q) => { if (q.def.fixed || q.def.hp > 5) return false; const d = q.center.clone().sub(cam.position), far = d.length(); d.divideScalar(far); return far < dist + 0.6 && Math.acos(d.dot(f)) < cone && w.raycast(cam.position, d, far + 0.3)?.surf.prop === q; }); g.input.fire = true; run(1); g.input.fire = false; had += l.length; gone += l.filter((q) => !q.alive).length; } out.push([had, gone]); }
      return out; }); ok('a shotgun breaks the china in its ring', r.every(([had, gone]) => had > 2 && gone >= had * 0.8), JSON.stringify(r)); }
  { // The cyclic rates of the real ones, and what comes out of the barrel at sixty and at thirty frames a second.
    const REAL = { uzi: 600, smg_mp5: 800, tommy_gun: 700, rifle_ar: 780, rifle_ak: 600, lmg_belt: 850, hmg_50: 520, mk19: 350, davy_junior: 120, shotgun_auto: 300, minigun: 3000, gau8: 3900 };
    const r = await p.evaluate((ids) => Object.fromEntries(ids.map((id) => { const g = __gg; return [id, [60, 30].map((fps) => { g.equip('stock:' + id); g.play('backyard', 'free'); const run = (s) => { for (let k = 0; k < s * fps; k++) g.step(1 / fps, false); }; run(2); g.player.pitch = 1.2; g.input.fire = true; run(1.5); const s = g.gunner.slots[0]; s.ammo = 999; run(2); g.input.fire = false; const n = 999 - s.ammo; run(0.1); return n * 30; })]; })), Object.keys(REAL));
    ok('automatics fire at the real rate', Object.entries(REAL).every(([id, x]) => r[id].every((n) => Math.abs(n - x) <= Math.min(Math.max(31, x * 0.02), x * 0.1))), JSON.stringify(r)); console.log('     ' + JSON.stringify(r)); }
  await p.evaluate(() => __gg.toMenu()); await p.waitForTimeout(300); ok('something was destroyed', await p.evaluate(() => __gg.save.destroyed > 0)); ok('no page errors', !errors.length, errors.slice(0, 3).join('\n'));
} catch (e) { ok('ran to the end', false, `${e.message}\n${errors.join('\n')}`); }
clearTimeout(watchdog); await b.close(); await srv.stop(); console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`); finish(); process.exit();
