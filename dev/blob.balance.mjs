import { serve, browser } from '../tests/lib.mjs';
// How hard is it? A plain player who eats the nearest berry, steers clear of danger and never dashes.
const { url, stop } = await serve(), b = await browser(), p = await b.newPage();
await p.route('**/fonts.g*/**', (r) => r.abort());
await p.goto(url + 'blob/index.html'); await p.waitForFunction(() => window.blobGame?.S); await p.click('#play'); await p.click('#herb');
for (let i = 0; i < 12; i++) {
  await p.evaluate(([d, land]) => { blobGame.setMode('paused'); document.getElementById('restart').click(); document.getElementById(d).click(); if (land) { blobGame.S.gen = 5; blobGame.goAshore(); document.getElementById('step').click(); } }, [i % 2 ? 'carn' : 'herb', i > 5]);
  console.log(i > 5 ? 'land' : 'pool', i % 2 ? 'carn' : 'herb', await p.evaluate(() => { const G = blobGame, cv = document.getElementById('c'); let up = 0;
    while (G.mode === 'play' && G.S.time < 400) { const m = G.me(), r = 6 + Math.sqrt(m.m) * 3; let foe = null, fd = 170 + r; for (const s of [...G.S.bad, ...G.S.blobs.filter((o) => o.prey === m.id).map((o) => ({ x: o.x, y: o.y, m: 999 }))]) { const d = Math.hypot(s.x - m.x, s.y - m.y); if (d < fd && s.m * 1.2 > m.m) { fd = d; foe = s; } }
      let g = null, gd = 1e9; const single = m.m >= 60 && !m.mate; for (const f of single ? G.S.blobs.filter((x) => !x.fam && !x.mate && x.m >= 60) : G.S.diet === 'carn' ? [...G.S.food.filter((f) => f.k === 3), ...G.S.bugs] : G.S.food.filter((f) => f.k < 3)) { const d = Math.hypot(f.x - m.x, f.y - m.y); if (d < gd) { gd = d; g = f; } }
      let dx = 0, dy = 0; if (foe) { dx = m.x - foe.x + (1600 - m.x) * .1; dy = m.y - foe.y + (1600 - m.y) * .1; } else if (g && !(single && gd < 90)) { dx = g.x - m.x; dy = g.y - m.y; }
      for (const [k, on] of [['KeyD', dx > 5], ['KeyA', dx < -5], ['KeyS', dy > 5], ['KeyW', dy < -5]]) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k }));
      if (!up && m.m >= 60) up = Math.round(G.S.time); if (!G.noNest()) G.nest(); G.step(1 / 30); }
    const d = G.S.dead; return JSON.stringify({ grownAt: up, end: Math.round(G.S.time), cause: d?.cause, size: Math.round((d || G.me()).m), kids: d ? G.S.blobs.filter((k) => k.par.includes(d.id)).length : null }); }));
}
await b.close(); await stop();
