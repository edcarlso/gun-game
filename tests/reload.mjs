// Everything that can be emptied gets full again: every gun, after every interruption, and the ones with a shot or two within seconds whatever else he is doing. Usage: npm run build && node tests/reload.mjs
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), errors = [], watchdog = setTimeout(() => { console.log('FAIL took longer than 240 s'); process.exit(1); }, 240000), js = JSON.stringify;
const open = async () => {
  const p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  await p.goto(srv.url, { timeout: 60000 }); await p.waitForFunction('window.__gg', null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = __gg; g.engine.renderer.setAnimationLoop(null); g.save.settings.quality = 'low'; g.save.settings.unlockAll = true; g.save.seen = ['hint:basics', 'hint:swap']; g.applySettings();
    Object.assign(window, { g, run: (s) => { for (let k = 0; k < Math.round(s * 60); k++) g.step(1 / 60, false); }, put: (tree, stance = 'auto') => { g.save.builds = g.save.builds.filter((x) => x.id !== 't'); g.save.builds.push({ id: 't', name: 't', custom: true, finish: 'stock', stance, tree }); g.equip('t'); }, start: () => { g.input.fire = false; g.play('backyard', 'free'); run(2.5); g.player.pitch = 1.3; },
      drain: () => { for (const s of g.gunner.slots) { s.ammo = 0; s.gun.setAmmo(s.i, 0); } }, left: () => g.gunner.slots.map((s) => s.ammo), until: (f, max) => { let t = 0; while (!f() && t < max) { run(1 / 60); t += 1 / 60; } return +t.toFixed(2); } });
  }); return p;
};
try {
  await Promise.all([(async () => {
    const p = await open(), r = await p.evaluate(() => { const ids = g.catalog?.weapons ?? g.save.builds.filter((x) => x.id.startsWith('stock:')).map((x) => x.id), out = {};
      g.equip(ids[0]); start(); for (const id of ids) { const full = () => g.gunner.slots.every((s) => s.ammo === s.mw.stats.magSize); const other = id === 'stock:uzi' ? 'stock:pistol_9mm' : 'stock:uzi', o = (out[id] = []); g.equip(id); run(1.4); drain(); g.equip(other); run(0.3); g.equip(id); o.push(left()[0], until(full, 12)); drain(); g.gunner.reload(); run(0.5); g.equip(other); run(0.3); g.equip(id); o.push(until(full, 12)); } return out; });
    const ids = Object.keys(r), bad = Object.entries(r).filter(([, [empty, a, c]]) => empty !== 0 || a > 9 || c > 9); ok(`put away empty, or halfway through a reload, all ${ids.length} come back and fill up`, ids.length >= 29 && !bad.length, js(bad)); ok('the slowest of them takes its time, not forever', Math.max(...Object.values(r).flatMap((x) => x.slice(1))) < 9, js(r));
  })(), (async () => {
    const p = await open(), r = await p.evaluate(() => {
      const N = (part, kids) => ({ part, ...(kids ? { kids } : {}) }), nuke = () => N('davy_crockett'), out = {}, builds = { alone: ['auto', nuke()], pair: ['akimbo', nuke()], under_guns: ['auto', N('davy_crockett', { top: N('gau8'), left: N('bazooka'), right: N('bazooka') })], under_uzi: ['auto', N('davy_crockett', { top: N('uzi') })], on_minigun: ['auto', N('minigun', { top: nuke() })], on_9mm: ['auto', N('pistol_9mm', { top: nuke() })], ten: ['auto', N('davy_junior')], ten_pair: ['akimbo', N('davy_junior')], ten_on_minigun: ['auto', N('minigun', { top: N('davy_junior') })], two_on_ar: ['auto', N('rifle_ar', { left: nuke(), right: nuke() })] };
      const ways = { once: null, taps: [0.05, 0.45], bursts: [0.6, 0.5], long: [2, 0.6], hold: [99, 0] };
      for (const [name, [stance, tree]] of Object.entries(builds)) for (const [way, w] of Object.entries(ways)) {
        put(tree, stance); start(); const nukes = g.gunner.slots.filter((s) => /^davy/.test(s.mw.def.id)), since = nukes.map(() => -1); let worst = 0, back = 0;
        for (const s of nukes) if (s.mw.stats.magSize > 2) { s.ammo = 1; s.gun.setAmmo(s.i, 1); } for (let t = 0; t < 14; t += 1 / 60) { g.input.fire = w ? t % (w[0] + w[1]) < w[0] : t < 0.05; run(1 / 60); nukes.forEach((s, i) => { if (s.ammo <= 0 && since[i] < 0) since[i] = t; if (since[i] >= 0) worst = Math.max(worst, t - since[i]); if (s.ammo > 0 && since[i] >= 0) { since[i] = -1; back++; } }); }
        g.input.fire = false; out[`${name}, ${way}`] = [+worst.toFixed(1), back]; }
      return out; });
    const bad = Object.entries(r).filter(([, [worst, back]]) => worst > 7 || !back); ok('a nuke is back within seconds, whatever it is bolted to and whatever he is doing', !bad.length, js(bad)); console.log('     longest empty, times filled:', js(r));
    const away = await p.evaluate(() => { g.equip('stock:davy_crockett'); start(); drain(); g.equip('stock:uzi'); run(1); g.equip('stock:davy_crockett'); const soon = left()[0]; drain(); g.equip('stock:uzi'); run(6); g.equip('stock:davy_crockett'); const late = left()[0]; g.equip('stock:uzi'); run(1); drain(); g.equip('stock:davy_crockett'); run(6); g.equip('stock:uzi'); return { soon, late, uzi: left()[0] }; }); ok('put away for long enough it is loaded, a magazine is not', away.soon === 0 && away.late === 1 && away.uzi === 0, js(away));
  })()]);
  ok('no errors', !errors.length, errors.slice(0, 3).join('\n'));
} catch (e) { ok('ran to the end', false, `${e.message}\n${errors.slice(0, 3).join('\n')}`); }
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
