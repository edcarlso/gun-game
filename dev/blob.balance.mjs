import { serve, browser } from '../tests/lib.mjs';
// How hard is it? A plain player who eats the nearest berry, steers clear of danger and never dashes.
const { url, stop } = await serve(), b = await browser(), p = await b.newPage();
await p.route('**/fonts.g*/**', (r) => r.abort());
await p.goto(url + 'blob/index.html'); await p.waitForFunction(() => window.blobGame?.S); await p.click('#play'); await p.click('#herb');
for (const i of (process.argv[2] ?? '0 1 2 3 4 5 6 7').split(' ').map(Number)) { // which families to play, so that several can run at once
  await p.evaluate(([d, tribe, civ]) => { blobGame.setMode('paused'); document.getElementById('restart').click(); document.getElementById(d).click(); if (tribe) { Object.assign(blobGame.S, { gen: 15, land: true }); for (const b of blobGame.S.blobs) b.legs = true; blobGame.goTribal(); document.getElementById('step').click(); } if (civ) { blobGame.S.gen = 25; blobGame.goCivil(); document.getElementById('step').click(); } }, [i % 2 ? 'carn' : 'herb', i > 3, i > 5]);
  console.log(i > 5 ? 'city' : i > 3 ? 'tribe' : 'start', i % 2 ? 'carn' : 'herb', await p.evaluate(() => { const G = blobGame, at = []; let t = 0, deaths = 0, bites = 0, eaten = 0, broke = 0, low = false, fam = [];
    for (; t < 600 && G.mode !== 'over'; t += 1 / 30) {
      if (G.mode === 'pick') { if (G.S.dead) deaths++; document.querySelector('#kids .kid').click(); at[G.S.gen] ??= Math.round(t); }
      if (G.mode === 'ashore') document.getElementById('step').click();
      const m = G.me(), r = 6 + Math.sqrt(m.m) * 3; let foe = null, fd = 170 + r; for (const s of [...G.S.blobs.filter((o) => o.prey === m.id).map((o) => ({ x: o.x, y: o.y, m: 999 }))]) { const d = Math.hypot(s.x - m.x, s.y - m.y); if (d < fd && s.m * 1.2 > m.m) { fd = d; foe = s; } }
      let g = null, gd = 1e9; const single = m.m >= 60 && !m.mate; for (const f of single ? G.S.blobs.filter((x) => G.single(x)) : G.S.diet === 'carn' ? [...G.S.food.filter((f) => f.k === 3), ...G.S.bugs] : G.S.food.filter((f) => f.k < 3)) { const d = Math.hypot(f.x - m.x, f.y - m.y); if (d < gd) { gd = d; g = f; } }
      let dx = 0, dy = 0; if (foe) { dx = m.x - foe.x + (2600 - m.x) * .1; dy = m.y - foe.y + (2600 - m.y) * .1; } else if (g && !(single && gd < 90)) { dx = g.x - m.x; dy = g.y - m.y; }
      for (const [k, on] of [['KeyD', dx > 5], ['KeyA', dx < -5], ['KeyS', dy > 5], ['KeyW', dy < -5]]) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k }));
      if (!G.noNest()) G.nest(); if (G.S.tribal) { if (foe || G.S.civ) G.throwSpear(); if (G.S.civ) { G.S.order = G.S.army.filter((u) => !u.team).length > 5 ? 'attack' : G.S.army.some((u) => u.raid) ? 'guard' : G.S.order; broke += +(G.S.camp.hp < 60 && !low); low = G.S.camp.hp < 60; } G.build(); if (G.mode === 'build') document.querySelector('#builds .kid').click(); } const hp = m.hp; G.step(1 / 30); if (m.hp < hp - 3) bites++; for (const x of fam) if (x.hp <= 0 && x.age < x.life) eaten++; fam = G.S.blobs.filter((x) => !x.herd); }
    return JSON.stringify({ generationsAt: at.slice(2).join(' '), end: Math.round(t), deaths, bites, eaten, built: G.S.camp ? Object.entries(G.S.camp).filter(([k]) => ['fire', 'hut', 'spear', 'farm', 'base', 'factory', 'lab', 'tower', 'shield'].includes(k)).map(([k, v]) => k + Math.round(v)).join(' ') : undefined, cities: G.S.civ ? `level ${G.S.level}, took ${G.S.cities.filter((c) => c.mine).length}, city nearly lost ${broke}` : undefined, last: G.mode === 'over' ? G.S.dead.cause : 'alive', ours: G.S.blobs.filter((x) => !x.herd).length, wild: G.S.blobs.filter((x) => x.herd).length, camps: G.S.camp ? [G.S.camp, ...G.S.kin].map((c) => G.campers(c).length).join(' ') : undefined, herds: G.S.herds.map((h) => h.diet[0]).join('') }); }));
}
await b.close(); await stop();
