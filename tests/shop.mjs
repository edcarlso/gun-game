// Money: buying guns by the copy, bolting on only what you own, pairs, old saves, and places opening on three stars.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), errors = [], dir = process.env.SHOTS;
const watchdog = setTimeout(() => { console.log('FAIL took longer than 100 s'); process.exit(1); }, 100000);
const open = async (save, width = 844, height = 390, touch = true) => {
  const c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.stack || e.message));
  if (save) await p.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gun-game-save-v1', s); } }, JSON.stringify(save));
  await p.goto(srv.url); await p.waitForFunction('window.__gg', null, { timeout: 60000 }); return p;
};
const stock = (id) => ({ id: `stock:${id}`, name: id, tree: { part: id }, finish: 'stock', stance: 'auto' }), old = (o) => ({ v: 1, ladder: 2, career: 0, shots: 0, destroyed: 0, builds: [stock('pistol_9mm')], equipped: 'stock:pistol_9mm', settings: { quality: 'low' }, levels: {}, seen: ['hint:basics', 'hint:swap'], biggestCombo: 0, ...o });
try {
  await Promise.all([(async () => {
    const p = await open(old({})); const see = (q) => p.locator(q).first();
    await see('.guns-b').tap(); await p.waitForSelector('.gn.sale'); ok('a fresh player owns one gun and sees 28 for sale', await p.evaluate(() => document.querySelectorAll('.gn.sale').length === 28 && document.querySelectorAll('.gn[data-id]').length === 29));
    await see('.gn[data-id="stock:uzi"]').tap(); await see('.gd-act .btn:not([hidden])').tap(); ok('no money, no gun', await p.evaluate(() => !__gg.save.owned.uzi && __gg.save.cash === 0));
    await p.evaluate(() => { __gg.save.cash = 16000; __gg.toMenu(); }); await see('.guns-b').tap(); await see('.gn[data-id="stock:uzi"]').tap(); await see('.gd-act .btn:not([hidden])').tap();
    ok('buying a gun costs its price and puts it in your hands', await p.evaluate(() => __gg.save.owned.uzi === 1 && __gg.save.cash === 11000 && __gg.build.id === 'stock:uzi')); if (dir) await p.screenshot({ path: `${dir}/shop-l.png` });
    ok('one gun cannot be held in both hands', await p.evaluate(() => !__gg.stancesForEquipped().some((s) => /akimbo|x2/.test(s.id)) && __gg.pairNeed()?.get('uzi') === 1));
    await p.locator('.gd-act .btn:not([hidden])', { hasText: 'ANOTHER' }).tap(); ok('a second copy costs the same and makes a pair possible', await p.evaluate(() => __gg.save.owned.uzi === 2 && __gg.save.cash === 6000 && __gg.stancesForEquipped().some((s) => /akimbo/.test(s.id)) && !__gg.pairNeed()));

    // Gunsmith: a third Uzi has to be bought, and only the second tap pays.
    const smith = await p.evaluate(() => {
      const g = __gg, s = g.smith, out = {}; g.save.owned.shotgun_pump = 1; g.syncBuilds(); g.openGunsmith('stock:shotgun_pump'); const rails = () => s.sockets().filter((x) => x.def.type === 'rail' && !x.part).map((x) => x.path); const put = () => s.attach(rails().at(-1), 'uzi'), n = () => JSON.stringify(s.cur.tree).split('"uzi"').length - 1;
      s.attach(rails()[0], 'mount_y'); out.asked = [g.save.cash, s.armed]; s.attach(rails()[0], 'mount_y'); out.mount = g.save.cash; put(); put(); out.two = [n(), g.save.cash]; put(); out.third = [n(), g.save.cash]; put(); out.broke = [n(), g.save.cash]; g.save.cash = 9000; put(); put(); out.paid = [n(), g.save.cash, g.save.owned.uzi]; s.step(s.undo, s.redo); out.undone = [n(), g.save.owned.uzi]; put(); out.spare = [n(), g.save.cash];
      s.makeStupid(); s.makeStupid(); s.makeStupid(); s.makeStupid(); const parts = (t) => [t.part, ...Object.values(t.kids ?? {}).flatMap(parts)], c = {}; for (const x of parts(s.cur.tree)) c[x] = (c[x] ?? 0) + 1; out.stupid = Object.entries(c).every(([id, k]) => k <= (g.save.owned[id] ?? 0)); g.closeGunsmith(); return out;
    });
    ok('the first tap only names the price', smith.asked[0] === 6000 && !!smith.asked[1] && smith.mount === 2000, JSON.stringify(smith)); ok('owned guns bolt on for free, up to the number owned', smith.two[0] === 2 && smith.two[1] === 2000 && smith.third[0] === 2, JSON.stringify(smith)); ok('no money, no third Uzi', smith.broke[0] === 2 && smith.broke[1] === 2000, JSON.stringify(smith));
    ok('with money the third one is bought and stays yours after undo', smith.paid.join() === '3,4000,3' && smith.undone.join() === '2,3' && smith.spare.join() === '3,4000', JSON.stringify(smith)); ok('"Make it stupid" only uses what you own', smith.stupid);
    const box = await p.evaluate(() => { const g = __gg; g.save.settings.unlockAll = true; g.applySettings(); const all = g.save.builds.length; g.save.builds.push({ id: 'big', name: 'big', custom: true, finish: 'stock', stance: 'auto', tree: { part: 'gau8', kids: { left: { part: 'minigun' } } } }); g.equip('big'); g.save.settings.unlockAll = false; g.applySettings(); const off = g.save.builds.some((x) => x.id === 'big'), hand = g.build.id; g.save.settings.unlockAll = true; g.applySettings(); return { all, off, hand, back: g.save.builds.some((x) => x.id === 'big') }; });
    ok('"unlock everything" builds are put away, not lost', !box.off && box.hand !== 'big' && box.back, JSON.stringify(box)); await p.context().close();
  })(), (async () => {
    const twins = { id: 'c1', name: 'Twins', custom: true, finish: 'stock', stance: 'auto', tree: { part: 'shotgun_db', kids: { left: { part: 'uzi' }, right: { part: 'uzi' } } } }, pair = { ...stock('revolver_357'), stance: 'akimbo' };
    const p = await open(old({ career: 100000, builds: [stock('pistol_9mm'), pair, twins], equipped: 'c1' })), r = await p.evaluate(() => ({ o: __gg.save.owned, open: __gg.save.opened, cash: __gg.save.cash, hand: __gg.build.id, ladder: __gg.save.ladder, career: __gg.save.career }));
    ok('an old save keeps its guns, its builds and the copies they use', r.hand === 'c1' && r.o.uzi === 2 && r.o.shotgun_db === 1 && r.o.revolver_357 === 2 && r.o.lever_action === 1 && !r.o.smg_mp5 && r.ladder === 3 && r.career === 100000 && r.cash >= 0 && r.open.includes('gas_station'), JSON.stringify(r)); await p.reload(); await p.waitForFunction('window.__gg'); ok('and is only carried over once', await p.evaluate((c) => __gg.save.cash === c && __gg.save.owned.uzi === 2, r.cash)); await p.context().close();

    const q = await open(old({}), 390, 844); await q.evaluate(() => { __gg.play('backyard', 'rampage'); }); await q.waitForFunction(() => !__gg.warming);
    const w = await q.evaluate(() => { const g = __gg; g.engine.renderer.setAnimationLoop(null); const before = g.save.opened.length, V = g.player.pos.constructor; g.combo = 0; for (const x of [...g.world.props.values()]) { g.combo = 0; g.world.destroy(x, { damage: 1e6, source: 'explosion', dir: new V(0, 1, 0), point: x.pos.clone() }); } for (let k = 0; k < 30; k++) g.step(1 / 60, false); return { before, pct: g.pct(), open: g.save.opened, career: g.save.career, cash: g.save.cash }; });
    ok('wrecking everything opens the next place at once', w.before === 1 && w.open.includes('china_shop') && w.pct > 0.99, JSON.stringify(w)); await q.evaluate(() => { if (__gg.state === 'playing') __gg.finish(); }); await q.waitForTimeout(3200); if (dir) await q.screenshot({ path: `${dir}/results-p.png` });
    await q.locator('.rs-acts .btn', { hasText: 'NEXT LEVEL' }).tap(); ok('NEXT LEVEL goes there', await q.evaluate(() => __gg.level.id === 'china_shop')); await q.context().close();
  })()]);
  ok('no page errors', !errors.length, errors.slice(0, 3).join('\n'));
} catch (e) { ok('ran to the end', false, `${e.message}\n${errors.join('\n')}`); }
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
