// Damaged saves must still start, and nothing that was fine may be lost. Also the debris pile-up that used to freeze physics.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), nine = { id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }, base = { v: 1, ladder: 2, career: 5000, shots: 1, destroyed: 1, builds: [nine], equipped: nine.id, settings: { quality: 'low' }, levels: {}, seen: [], biggestCombo: 0 };
const watchdog = setTimeout(() => { console.log('FAIL took longer than 300 s'); process.exit(1); }, 300000);
const start = async (save) => { const c = await b.newContext({ viewport: { width: 844, height: 390 } }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto(srv.url); await p.evaluate((s) => { onpagehide = null; const v = JSON.stringify(s); sessionStorage.setItem('seed', v); }, save); await p.addInitScript(() => { const v = sessionStorage.getItem('seed'); if (v) { localStorage.setItem('gun-game-save-v1', v); sessionStorage.removeItem('seed'); } }); await p.reload(); await p.waitForFunction('window.__gg', null, { timeout: 40000 }).catch(() => {}); return { p, c, errors }; };
const cases = {
  'an empty slot in the gun list': [{ ...base, career: 0, builds: [null, nine] }, (g) => g.build.id === 'stock:pistol_9mm'],
  'the 9mm pointing at an unknown part': [{ ...base, builds: [{ ...nine, tree: { part: 'nope' } }] }, (g) => g.build.tree.part === 'pistol_9mm' && g.save.career === 5000],
  'a build made of only a scope': [{ ...base, builds: [nine, { ...nine, id: 'x', custom: true, tree: { part: 'red_dot' } }], equipped: 'x' }, (g) => g.build.id === 'stock:pistol_9mm' && g.save.career === 5000],
  'nulls in levels and settings': [{ ...base, levels: null, seen: null, recent: 5, settings: { sens: null, quality: 'ultra', invertY: true } }, (g) => g.save.settings.sens === 1 && g.save.settings.quality === 'auto' && g.save.settings.invertY === true && g.save.career === 5000 && !!g.save.levels],
  'three stars in the refinery, from before downtown existed': [{ ...base, ladder: 3, opened: ['backyard', 'china_shop', 'oil_refinery'], levels: { oil_refinery: { best: 9000, stars: 3, bestPct: 0.95 } } }, (g) => g.save.opened.includes('downtown') && g.save.opened.includes('china_shop') && g.save.levels.oil_refinery.best === 9000 && g.save.invasion.opened.length === 0],
  'two stars in the refinery: downtown stays shut': [{ ...base, ladder: 3, opened: ['backyard', 'oil_refinery'], levels: { oil_refinery: { best: 9000, stars: 2, bestPct: 0.7 } } }, (g) => !g.save.opened.includes('downtown') && g.save.opened.includes('oil_refinery')],
  'nonsense where act two should be': [{ ...base, ladder: 3, invasion: { opened: ['nope', null], levels: 7 } }, (g) => g.save.career === 5000 && Array.isArray(g.save.invasion.opened) && !g.save.invasion.opened.includes('nope') && !!g.save.invasion.levels],
};
for (const [name, [save, good]] of Object.entries(cases)) { const { p, c, errors } = await start(save); const r = await p.evaluate(`!!window.__gg && (${good})(__gg)`); ok(`starts with ${name}`, r && !errors.length, errors.join('; ')); await c.close(); }
{
  const { p, c, errors } = await start(base);
  const r = await p.evaluate(async () => {
    const g = __gg; g.save.settings.quality = 'low'; g.applySettings(); g.play('china_shop', 'free'); g.engine.renderer.setAnimationLoop(null); const w = g.world, V = g.player.pos.constructor, O = g.right?.object ?? g.build; let n = 0;
    const src = [...w.props.values()].find((x) => /chandelier/.test(x.def.id)), bulls = [...w.props.values()].filter((x) => x.def.hp <= 2).slice(0, 12); if (!src) return { none: [...new Set([...w.props.values()].map((x) => x.def.id))] };
    w.destroy(src, { damage: 1e6, source: 'explosion', dir: new V(0, -1, 0), point: src.pos.clone() }); const chain = w.debrisList.at(-1), up = chain.opts.onUpdate; w.maxDebris = w.debrisList.length;
    chain.opts.onUpdate = (o, dt) => { up?.(o, dt); if (!n++) for (const q of bulls) w.destroy(q, { damage: 1e6, source: 'impact' }); }; w.debrisList.splice(w.debrisList.indexOf(chain), 1); w.debrisList.unshift(chain);
    let bad = ''; try { for (let k = 0; k < 240; k++) g.step(1 / 60, false); } catch (e) { bad = e.message; } return { bad, n, left: w.debrisList.length };
  });
  ok('debris knocked out while debris is moving does not freeze physics', r.bad === '' && r.n > 0 && !errors.length, JSON.stringify([r, errors])); await c.close();
}
{
  const { p, c, errors } = await start(base); await p.evaluate(() => { __gg.save.settings.quality = 'low'; __gg.applySettings(); __gg.play('backyard', 'free'); }); await p.waitForFunction(() => !__gg.warming); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const g = __gg; g.award?.(777); g.save.settings.quality = 'medium'; g.applySettings(); return { warming: g.warming }; }); await p.waitForFunction(() => !__gg.warming, null, { timeout: 40000 }); await p.waitForTimeout(300);
  ok('changing quality mid-run comes back to the same run', r.warming > 0 && await p.evaluate(() => __gg.state === 'playing' && !/TURNING DOWN/.test(document.body.innerText)) && !errors.length, JSON.stringify([r, errors])); await c.close();
}
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
