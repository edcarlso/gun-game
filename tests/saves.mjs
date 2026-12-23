// Damaged saves must still start, and nothing that was fine may be lost. Also the debris pile-up that used to freeze physics.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), nine = { id: 'stock:pistol_9mm', name: '9mm', tree: { part: 'pistol_9mm' }, finish: 'stock', stance: 'auto' }, base = { v: 1, ladder: 2, career: 5000, shots: 1, destroyed: 1, builds: [nine], equipped: nine.id, settings: { quality: 'low' }, levels: {}, seen: [], biggestCombo: 0 };
const watchdog = setTimeout(() => { console.log('FAIL took longer than 420 s'); process.exit(1); }, 420000);
const start = async (save) => { const c = await b.newContext({ viewport: { width: 844, height: 390 } }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto(srv.url); await p.evaluate((s) => { onpagehide = null; const v = JSON.stringify(s); sessionStorage.setItem('seed', v); }, save); await p.addInitScript(() => { const v = sessionStorage.getItem('seed'); if (v) { localStorage.setItem('gun-game-save-v1', v); sessionStorage.removeItem('seed'); } }); await p.reload(); await p.waitForFunction('window.__gg', null, { timeout: 40000 }).catch(() => {}); return { p, c, errors }; };
const cases = {
  'an empty slot in the gun list': [{ ...base, career: 0, builds: [null, nine] }, (g) => g.build.id === 'stock:pistol_9mm'],
  'the 9mm pointing at an unknown part': [{ ...base, builds: [{ ...nine, tree: { part: 'nope' } }] }, (g) => g.build.tree.part === 'pistol_9mm' && g.save.career === 5000],
  'a build made of only a scope': [{ ...base, builds: [nine, { ...nine, id: 'x', custom: true, tree: { part: 'red_dot' } }], equipped: 'x' }, (g) => g.build.id === 'stock:pistol_9mm' && g.save.career === 5000],
  'nulls in levels and settings': [{ ...base, levels: null, seen: null, recent: 5, settings: { sens: null, quality: 'ultra', invertY: true } }, (g) => g.save.settings.sens === 1 && g.save.settings.quality === 'auto' && g.save.settings.invertY === true && g.save.career === 5000 && !!g.save.levels],
  'three stars in the refinery, from before downtown existed': [{ ...base, ladder: 3, opened: ['backyard', 'china_shop', 'oil_refinery'], levels: { oil_refinery: { best: 9000, stars: 3, bestPct: 0.95 } } }, (g) => g.save.opened.includes('downtown') && g.save.opened.includes('china_shop') && g.save.levels.oil_refinery.best === 9000 && g.save.invasion.opened.length === 0],
  'two stars in the refinery: downtown stays shut': [{ ...base, ladder: 3, opened: ['backyard', 'oil_refinery'], levels: { oil_refinery: { best: 9000, stars: 2, bestPct: 0.7 } } }, (g) => !g.save.opened.includes('downtown') && g.save.opened.includes('oil_refinery')],
  'a save from before there were medals: not a cent, a star or a place different': [{ ...base, ladder: 3, cash: 1234, owned: { pistol_9mm: 2, uzi: 1 }, opened: ['backyard', 'china_shop'], levels: { backyard: { best: 9000, stars: 2, bestPct: 0.7 } }, invasion: { opened: ['backyard'], met: true, seen: true, levels: { backyard: { best: 5, stars: 3, bestPct: 1, cleared: true } } } }, (g) => { const s = g.save; return s.cash === 1234 && s.career === 5000 && s.owned.uzi === 1 && s.owned.pistol_9mm === 2 && s.opened.join() === 'backyard,china_shop' && JSON.stringify(s.levels) === '{"backyard":{"best":9000,"stars":2,"bestPct":0.7}}' && JSON.stringify(s.invasion.levels.backyard) === '{"best":5,"stars":3,"bestPct":1,"cleared":true}'; }],
  'medals nobody ever made, next to real ones': [{ ...base, ladder: 3, levels: { backyard: { best: 9000, stars: 2, bestPct: 0.7, medals: ['aim', 'handsome', 'aim', null, 'gun'] }, china_shop: { best: 1, stars: 1, bestPct: 0.4, medals: 'aim' } }, outbreak: { opened: ['backyard'], levels: { backyard: { best: 5, stars: 3, bestPct: 1, cleared: true, medals: ['soft', 7] } } } }, (g) => { const s = g.save; return s.levels.backyard.medals.join() === 'aim,gun' && !('medals' in s.levels.china_shop) && s.levels.china_shop.best === 1 && s.levels.backyard.stars === 2 && s.outbreak.levels.backyard.medals.join() === 'soft'; }],
  'a checkpoint nobody kept count at': [{ ...base, ladder: 3, invasion: { opened: ['mars'], met: true, seen: true, levels: {}, check: { level: 'mars', wave: 6, score: 777, kills: 9 } } }, (g) => { const c = g.save.invasion.check; return c.wave === 6 && c.score === 777 && c.kills === 9 && !c.tally && g.checkpoint('mars', 'invasion', 2); }],
  'a checkpoint with sums that do not add up, and one with sums that do': [{ ...base, ladder: 3, invasion: { opened: ['mars'], met: true, seen: true, levels: {}, check: { level: 'mars', wave: 6, score: 777, kills: 9, tally: { beats: 3, good: 9, fired: 'uzi' } } }, outbreak: { opened: ['downtown'], levels: {}, check: { level: 'downtown', wave: 5, score: 1, kills: 1, tally: { beats: 30, good: 20, soft: 4, air: 0, hurt: 12.5, combo: 9, fired: ['uzi'], fewest: 1 } } } }, (g) => { const a = g.save.invasion.check, b = g.save.outbreak.check; return a.score === 777 && !a.tally && b.tally.soft === 4 && b.tally.hurt === 12.5 && b.tally.fired.join() === 'uzi'; }],
  'nonsense where act two should be': [{ ...base, ladder: 3, invasion: { opened: ['nope', null], levels: 7 } }, (g) => g.save.career === 5000 && Array.isArray(g.save.invasion.opened) && !g.save.invasion.opened.includes('nope') && !!g.save.invasion.levels],
};
// Three places were put in between. Whoever is past them gets them opened, nobody else does, and PLAY never leads back while there is something ahead.
const ONE = ['backyard', 'china_shop', 'gas_station', 'pinata_shop', 'museum', 'army_depot', 'aquarium', 'fireworks_factory', 'balloon_factory', 'everything_store', 'oil_refinery', 'downtown'], TWO = [...ONE.slice(0, -1), 'mars'], NEW = ['mayan_ruins', 'great_wall', 'amusement_park'];
const won = (l, stars = 3) => Object.fromEntries(l.map((id) => [id, { best: 9, stars, bestPct: 1, ...(stars === 3 && { cleared: true }) }])), two = (opened, levels = {}) => ({ opened, met: true, seen: true, levels }), was = { ...base, ladder: 3, cash: 4321, career: 230000 };
const later = {
  'aquarium open with two stars': [{ opened: ONE.slice(0, 7), levels: won(ONE.slice(0, 7), 2) }, [0, 0, 0], 'aquarium 1'],
  'aquarium done, fireworks open': [{ opened: ONE.slice(0, 8), levels: won(ONE.slice(0, 7)) }, [1, 0, 0], 'mayan_ruins 1'],
  'downtown open and never tried': [{ opened: ONE, levels: won(ONE.slice(0, 11)) }, [3, 0, 0], 'mayan_ruins 1'],
  'downtown done, act two just begun': [{ opened: ONE, levels: won(ONE), invasion: two(['backyard']) }, [3, 0, 0], 'backyard 2'],
  'mars open and not won': [{ opened: ONE, levels: won(ONE), invasion: two(TWO, won(TWO.slice(0, -1))) }, [3, 3, 0], 'mars 2'],
  'mars won': [{ opened: ONE, levels: won(ONE), invasion: two(TWO, won(TWO)) }, [3, 3, 0], 'backyard 3'],
  'everything won': [{ opened: ONE, levels: won(ONE), invasion: two(TWO, won(TWO)), outbreak: two(ONE, won(ONE)) }, [3, 3, 3], 'mayan_ruins 1'],
  'a list with holes in it': [{ opened: ['backyard', 'oil_refinery'], levels: won(['backyard', 'downtown']), invasion: two(['backyard', 'museum']) }, [3, 0, 0], 'china_shop 1'],
};
for (const [name, [part, count, play]] of Object.entries(later)) {
  const save = { ...was, ...part }, { p, c, errors } = await start(save), look = () => p.evaluate(() => { const s = __gg.save; return { cash: s.cash, career: s.career, secs: [s, s.invasion, s.outbreak].map((x) => ({ opened: x.opened, levels: x.levels })) }; }), a = await look();
  const old = [save, save.invasion, save.outbreak].map((x) => x ?? { opened: [], levels: {} }), kept = a.cash === 4321 && a.career === 230000 && old.every((o, i) => o.opened.every((id) => a.secs[i].opened.includes(id)) && Object.entries(o.levels).every(([id, r]) => { const n = a.secs[i].levels[id]; return n.best === r.best && n.stars === r.stars && n.cleared === r.cleared; }) && Object.keys(o.levels).length === Object.keys(a.secs[i].levels).length);
  const came = a.secs.map((x) => NEW.filter((id) => x.opened.includes(id)).length), to = await p.evaluate(() => { document.querySelector('.play-b').click(); /* by way of a letter, the first time */ const l = document.querySelector('.interlude .primary'); if (l?.offsetParent) l.click(); return `${__gg.level?.id} ${__gg.act}`; });
  ok(`new places, ${name}`, kept && came.join() === count.join() && to === play && !errors.length, JSON.stringify({ kept, came, to, secs: a.secs.map((x) => x.opened), errors })); await c.close();
}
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
