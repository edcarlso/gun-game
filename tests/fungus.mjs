// Act three. Two parts with nothing in common, each on its own clock: `node tests/fungus.mjs rules` (campaign, saves, spoilers, the ways of the fungus) or `places` (all twelve start and can be won). SHOTS=dir also saves pictures.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), errors = [], dir = process.env.SHOTS, js = (x) => JSON.stringify(x);
const part = async (name, f) => { if (process.argv[2] && process.argv[2] !== name) return; const t0 = Date.now(), dog = setTimeout(() => { console.log(`FAIL ${name} took longer than 110 s`); process.exit(1); }, 110000); try { await f(); } catch (e) { ok(`${name} ran to the end`, false, `${e.message}\n${errors.join('\n')}`); } clearTimeout(dog); console.log(`${name}: ${((Date.now() - t0) / 1000).toFixed(0)} s`); };
const nine = { id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }, base = { v: 1, ladder: 3, cash: 900, career: 5000, shots: 1, destroyed: 1, owned: { pistol_9mm: 1 }, builds: [nine], equipped: nine.id, settings: { quality: 'low' }, opened: ['backyard'], levels: {}, seen: [], biggestCombo: 0 };
const page = async (save = base) => {
  const c = await b.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.stack || e.message)); await p.addInitScript((s) => { if (!sessionStorage.getItem('done')) { sessionStorage.setItem('done', '1'); localStorage.setItem('gun-game-save-v1', s); } }, js(save)); await p.goto(srv.url); await p.waitForFunction('window.__gg', null, { timeout: 40000 });
  await p.evaluate(() => {
    const g = __gg; g.engine.renderer.setAnimationLoop(null); g.input.touch = true; window.bad = 0;
    window.run = (s, f) => { for (let k = 0; k < s * 60 && g.state === 'playing'; k++) { g.step(1 / 60, false); if (k % 10 === 0) for (const x of g.world?.bots ?? []) if (!Number.isFinite(x.pos.x + x.pos.y + x.pos.z + x.hp)) window.bad++; if (f?.()) return true; } return false; };
    window.wipe = () => { for (const x of [...g.world.bots]) g.world.destroy(x, { damage: 1e6, source: 'bullet' }); };
    window.win = () => run(500, () => { g.health.hp = 100; if (g.fight.phase === 'fight') wipe(); return g.fight.cleared; });
    window.btns = (s) => [...document.querySelectorAll(`${s} .btn`)].filter((x) => !x.hidden).map((x) => x.querySelector('.btn-l')?.firstChild?.textContent);
  }); const news = p.locator('dialog.wn[open] button').last(); await p.waitForTimeout(300); if (await news.isVisible()) await news.tap(); /* he has played before, so he gets told what is new */ return { p, c };
};
const EARTH = ['backyard', 'china_shop', 'gas_station', 'pinata_shop', 'museum', 'army_depot', 'aquarium', 'fireworks_factory', 'balloon_factory', 'everything_store', 'oil_refinery', 'downtown'];

await part('rules', async () => {
  const marsDone = { ...base, invasion: { opened: ['backyard', 'mars'], met: true, seen: true, levels: { mars: { best: 90000, stars: 3, bestPct: 1, cleared: true } } } };
  { // Saves first: they are what cannot be put right afterwards.
    const old = await page(marsDone), r = await old.p.evaluate(() => ({ open: __gg.save.outbreak.opened, mars: __gg.save.invasion.levels.mars, cash: __gg.save.cash, act: __gg.act })); ok('a save that beat mars before there was an act three has it open', r.open.join() === 'backyard' && r.mars.best === 90000 && r.cash === 900, js(r));
    await old.p.evaluate(() => { __gg.toMenu(); [...document.querySelectorAll('.menus section:not([hidden]) .btn')].find((x) => /LEVELS|PLACES/i.test(x.textContent)).click(); }); const tabs = await old.p.locator('.lv-tab').allInnerTexts(); ok('and says so', /ACT THREE/.test(tabs[2]) && !/\?\?\?/.test(tabs[2]), js(tabs)); await old.c.close();
    const mad = await page({ ...marsDone, invasion: { opened: ['backyard'], levels: {} }, outbreak: { opened: ['nope', null, 'mars', 'museum', 'museum'], levels: { museum: { best: 5, stars: 2, bestPct: 0.7 }, mars: null, nope: {} }, check: { level: 'mars', wave: -1 } } }), m = await mad.p.evaluate(() => __gg.save.outbreak); ok('nonsense where act three should be is swept up, the rest stays', m.opened.join() === 'museum' && m.levels.museum.best === 5 && !m.check && Object.keys(m.levels).join() === 'museum', js(m)); await mad.c.close();
  }
  const { p, c } = await page();
  const hush = await p.evaluate(() => { const g = __gg, s = g.save, spill = /fung|spore|mushroom|outbreak|grows on you|weed/i, out = {}, see = (r) => { g.toMenu(); [...document.querySelectorAll('.menus section:not([hidden]) .btn')].find((x) => r.test(x.textContent)).click(); return document.querySelector('.menus').innerText; }; s.invasion = { opened: ['backyard', 'mars'], met: true, seen: true, levels: {} }; g.toMenu(); out.home = document.querySelector('.menus').innerText.match(spill); out.levels = see(/LEVELS|PLACES/i).match(spill); out.tab = document.querySelectorAll('.lv-tab')[2]?.innerText; out.how = see(/HOW/i).match(spill); s.invasion.opened = []; delete s.invasion.seen; s.settings.unlockAll = true; out.all = see(/LEVELS|PLACES/i).match(spill); s.settings.unlockAll = false; return out; });
  ok('no menu says what grows before it does', !hush.home && !hush.levels && !hush.how && !hush.all && /ACT THREE/.test(hush.tab) && /\?\?\?/.test(hush.tab), js(hush));

  const mars = await p.evaluate(() => { const g = __gg; g.save.invasion = { opened: ['backyard', 'mars'], met: true, seen: true, levels: {} }; g.play('mars', 'rampage'); let soon = false; const won = run(500, () => { g.health.hp = 100; soon ||= !g.fight.cleared && g.save.outbreak.opened.length > 0; if (g.fight.phase === 'fight') wipe(); return g.fight.cleared; }); run(20); return { won, soon, state: g.state, open: g.save.outbreak.opened, acts: btns('.rs-acts') }; });
  ok('winning mars opens act three, and the way on leads there', mars.won && !mars.soon && mars.state === 'results' && mars.open.join() === 'backyard' && mars.acts.includes('ACT THREE'), js(mars));
  await p.waitForTimeout(800); if (dir) await p.screenshot({ path: `${dir}/results.png` }); await p.locator('.rs-acts .btn', { hasText: 'ACT THREE' }).tap(); if (dir) await p.screenshot({ path: `${dir}/letter.png` }); ok('by way of a letter', await p.evaluate(() => __gg.state === 'results' && !!document.querySelector('.interlude.fun')?.offsetParent));
  await p.locator('.interlude .primary').tap(); const home = await p.evaluate(() => { const g = __gg, out = { ok: g.state === 'playing' && g.level.id === 'backyard' && g.act === 3 && g.mode === 'invasion' && !!g.save.outbreak.met }; run(3); out.quiet = g.fight.calm && !g.world.bots.length && !g.hudState.fight; out.alarm = run(30, () => !g.fight.calm); out.came = run(20, () => g.world.bots.length > 0); out.all = g.world.bots.every((x) => x.def.id.startsWith('fun_')); return out; });
  ok('home, quiet, and then not', home.ok && home.quiet && home.alarm && home.came && home.all, js(home));

  const ways = await p.evaluate(() => {
    const g = __gg, out = {}, V = g.player.pos.constructor; g.save.settings.unlockAll = true; g.play('backyard', 'free', 3); run(1); const w = g.world, me = () => g.player.pos.clone(), off = (x, z) => me().add(new V(x, 0, z)), shoot = (q, part, damage) => w.damage(q, { damage, source: 'bullet', part, point: q.center.clone(), dir: new V(0, 0, -1) }); for (const q of [...w.near(g.player.eye, 7)]) if (!q.def.bot) w.vanish(q);
    // Out of the ground: under it at first, untouchable and harmless, then all of it and ready.
    const s = w.summon('fun_shambler', off(2, -4)), hp = s.hp; run(0.4); out.under = s.bot.sink > 0.9; shoot(s, undefined, 9999); out.safe = s.alive && s.hp === hp; out.meek = !w.mayAttack(s, 'melee'); out.up = run(4, () => s.bot.sink === 0); out.drawn = Math.abs(s.object.position.y - s.pos.y) < 0.05;
    // The cap is the place to aim for.
    const cap = Object.keys(s.parts).find((k) => s.parts[k].def.weak), a = shoot(s, undefined, 10), body = hp - s.hp, had = s.hp; shoot(s, cap, 10); out.weak = [body, had - s.hp]; wipe();
    // Clouds: inside hurts, outside does not, and it goes away.
    run(1); g.health.hp = 100; w.cloud(off(5, 0), { r: 2, seconds: 3 }); run(1.5); out.out = g.health.hp; w.cloud(me(), { r: 2, seconds: 2 }); run(1.8); out.in = g.health.hp; run(3); const end = g.health.hp; run(1); out.gone = g.health.hp >= end;
    // Lobs can be stepped out of, and shot out of the air.
    const low = (s) => { let m = 100; run(s, () => { m = Math.min(m, g.health.hp); }); return m; }; /* he mends fast between waves */ g.health.hp = 100; w.lob(off(0, -8).setY(3), me(), { time: 1, puddle: false }); out.lob = low(1.4); g.health.hp = 100; w.lob(off(0, -8).setY(3), off(4.5, 0), { time: 1, puddle: false }); out.wide = low(1.4); w.lob(off(0, -8).setY(3), off(0, -7.5), { time: 3, puddle: false }); run(0.5); const bl = w.spores.blobs.find((x) => x.on), e = g.player.eye.clone(), dir = bl.p.clone().sub(e); out.popped = w.shoot(e, dir.clone().normalize(), dir.length() + 1) && !bl.on;
    // Down here, up there.
    const t = w.summon('fun_spitter', off(-3, -5)); run(4); const from = t.pos.clone(), to = off(5, -6); out.dig = w.burrow(t, to); out.moved = run(6, () => t.bot.sink === 0 && t.pos.distanceTo(from) > 3) && Math.hypot(t.pos.x - to.x, t.pos.z - to.z) < 1.5; wipe(); return out;
  });
  ok('it comes out of the ground: safe down there, all there at the end', ways.under && ways.safe && ways.meek && ways.up && ways.drawn, js(ways)); ok('the cap is worth at least twice the body', ways.weak[0] > 0 && ways.weak[1] >= ways.weak[0] * 2, js(ways)); ok('a cloud hurts inside its edge and not outside, and ends', ways.out === 100 && ways.in < 100 && ways.gone, js(ways));
  ok('a lob hits where the ring is and nowhere else', ways.lob < 100 && ways.wide === 100, js(ways)); ok('and can be shot out of the air', ways.popped, js(ways)); ok('sinks here, comes up there', ways.dig && ways.moved, js(ways));

  // One shell is a shell. A belt of them, fired at the belly, is weather.
  const belt = await p.evaluate(() => {
    const g = __gg, out = {}, V = g.player.pos.constructor; g.play('backyard', 'free', 3); run(1); const w = g.world, call = (id, x = 3) => { const q = w.summon(id, g.player.pos.clone().add(new V(x, 0, -5))); run(4, () => q.bot.sink === 0); return q; }, MK = { style: 'he', radius: 5.2, damage: 480, force: 12, gun: true, core: 0.2 }, bang = (q, d, more) => { const h = q.hp; q.bot.kick.set(0, 0, 0); w.explode(q.center.clone().add(new V(d, 0, 0)), { ...MK, ...more }); run(0.12); return [+(h - q.hp).toFixed(1), +Math.hypot(q.bot.kick.x, q.bot.kick.z).toFixed(2)]; };
    let s = call('fun_shambler'); [out.first, out.push] = bang(s, 0.4); s.hp = s.def.hp; [out.second, out.push2] = bang(s, 0.4); s.hp = s.def.hp; run(3.2); out.later = bang(s, 0.4)[0]; s.hp = s.def.hp; out.barrel = bang(s, 0.4, { gun: false, core: undefined })[0]; if (s.alive) w.vanish(s);
    s = call('fun_shambler'); bang(s, 0.4); w.damage(s, { damage: 130, source: 'bullet', part: 'cap', shell: true, point: s.center.clone(), dir: new V(0, 0, -1) }); out.hat = !s.alive; s = call('fun_runner'); out.duck = bang(s, 3)[0]; out.ducked = s.alive; if (s.alive) { bang(s, 0.2); run(3.2); if (s.alive) bang(s, 0.2); } out.hit = !s.alive; wipe(); return out;
  });
  ok('the first shell does its worst, the next finds little left to do it to, and it grows back', belt.first > 50 && belt.second < belt.first * 0.15 && Math.abs(belt.later - belt.first) < 2 && belt.barrel > 100, js(belt)); ok('nor does a belt of them hold anybody off', belt.push > 0.5 && belt.push2 < belt.push * 0.3, js(belt)); ok('in the hat they all count', belt.hat, js(belt)); ok('the quick ones duck, unless it is for them', belt.duck > 0 && belt.ducked && belt.hit, js(belt));

  const big = await p.evaluate(() => {
    const g = __gg, out = {}, s = g.save, beat = (n) => run(400, () => { g.health.hp = 100; if (g.fight.phase === 'fight') wipe(); return g.fight.n >= n; }); s.settings.unlockAll = false; s.levels = {}; s.outbreak = { opened: [...g.save.outbreak.opened, 'downtown'], met: true, seen: true, levels: {} }; g.play('downtown', 'rampage', 3); out.act = g.act; const last = g.fight.hudWaves - 1; run(60, () => { g.health.hp = 100; return g.fight.phase === 'fight'; }); out.kinds = g.world.bots.every((x) => x.def.id.startsWith('fun_')); beat(last); out.check = g.checkpoint('downtown', 'invasion', 3) && !g.checkpoint('mars', 'invasion', 2);
    run(20, () => g.fight.phase === 'fight'); run(6, () => { g.health.hp = 100; const x = g.world.bots.find((q) => q.def.bot.boss); if (x?.alive) g.world.damage(x, { damage: 5, source: 'bullet', point: x.center.clone(), dir: g.player.pos.clone().set(0, 0, -1) }); /* shot at all the way up: that once made his health NaN, and him immortal */ }); const B = g.world.bots.find((x) => x.def.bot.boss); out.sane = Number.isFinite(B?.hp); out.boss = !!B && B.bot.sink === 0; if (B) { const e = g.player.eye, to = B.center.clone().setY(B.pos.y + 5).sub(e), h = g.world.raycast(e.clone(), to.clone().normalize(), to.length()); out.seen = !h || h.surf.prop === B || h.point.distanceTo(e) > to.length() - 5; }
    g.health.hp = 1; g.world.hurt(45, g.player.eye.clone().setX(g.player.pos.x + 1)); run(8); out.title = document.querySelector('.rs-title').textContent; out.acts = btns('.rs-acts'); g.restart(); out.back = g.fight.n === last; out.won = win(); run(14); out.rec = s.outbreak.levels.downtown; out.one = !s.levels.downtown; out.over = !g.checkpoint('downtown', 'invasion', 3); return out;
  });
  ok('downtown again: fungus only, and its own checkpoint before the last wave', big.act === 3 && big.kinds && big.check && big.back && big.acts.includes('BOSS AGAIN'), js(big)); ok('the landlord comes up in plain sight', big.boss && big.seen, js(big)); ok('and being shot at on the way does not make him immortal', big.sane, js(big)); ok('winning it goes in act three\'s book, not in act one\'s', big.won && big.rec.cleared && big.one && big.over, js(big)); ok('nobody gets scrapped by a mushroom', !/SCRAP/.test(big.title), big.title);
  ok('nothing went NaN (rules)', await p.evaluate(() => window.bad === 0)); await c.close();
});

await part('places', async () => {
  const { p, c } = await page({ ...base, invasion: { opened: ['backyard', 'mars'], met: true, seen: true, levels: { mars: { best: 1, stars: 3, bestPct: 1, cleared: true } } } });
  for (const [i, id] of EARTH.entries()) {
    const r = await p.evaluate((id) => {
      const g = __gg, out = { open: g.save.outbreak.opened.includes(id) }; g.play(id, 'rampage', 3); const f = g.fight, w = g.world; out.act = g.act === 3 && g.mode === 'invasion'; run(60, () => f.phase === 'fight' && w.bots.length > 0); out.fungus = w.bots.length > 0 && w.bots.every((x) => x.def.id.startsWith('fun_'));
      // Whoever walks has to get somewhere in twelve seconds, or be close enough not to need to.
      const at = new Map(); out.cap = 0; run(12, () => { g.health.hp = 100; out.cap = Math.max(out.cap, w.bots.length); for (const x of w.bots) { const q = at.get(x) ?? { p: x.pos.clone(), far: 0, age: 0 }; at.set(x, q); q.age += 1 / 60; q.far = Math.max(q.far, Math.hypot(x.pos.x - q.p.x, x.pos.z - q.p.z)); } });
      out.stuck = [...at].filter(([x, q]) => x.alive && !x.def.bot.rooted && q.age > 6 && q.far < 0.6 && Math.hypot(x.pos.x - g.player.pos.x, x.pos.z - g.player.pos.z) > 4).map(([x]) => `${x.def.id} ${x.pos.x.toFixed(1)},${x.pos.z.toFixed(1)}`);
      const n = f.hudWaves; win(); out.waves = f.beaten === n && n > 2; run(14); out.state = g.state; out.rec = g.save.outbreak.levels[id]; return out;
    }, id);
    ok(`${id}: open in turn, fungus only, nobody stuck, every wave can be won`, r.open && r.act && r.fungus && !r.stuck.length && r.cap <= 8 && r.waves && r.state === 'results' && r.rec?.cleared && r.rec.stars === 3, js(r)); if (i === EARTH.length - 1) ok('and after downtown there is nothing left to weed', await p.evaluate(() => __gg.save.outbreak.opened.length === 12 && !btns('.rs-acts').includes('NEXT LEVEL')));
  }
  ok('nothing went NaN (places)', await p.evaluate(() => window.bad === 0)); await c.close();
});
ok('no page errors', !errors.length, errors.slice(0, 3).join('\n')); await b.close(); await srv.stop(); finish(); process.exit();
