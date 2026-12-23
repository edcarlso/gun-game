// The ladder on paper: every place has everything a place needs, and nothing old is worth a cent more or less than it was. Then what a level may ask for since the wall was built (climb, decks, keep, ghost, pose), on a hill of its own.
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { browser, finish, ok, serve } from './lib.mjs';
const watchdog = setTimeout(() => { console.log('FAIL took longer than 110 s'); process.exit(1); }, 110000), js = (x) => JSON.stringify(x), errors = [];
let raw = null; globalThis.localStorage = { getItem: () => raw, setItem: (k, v) => { raw = v; } };
const root = new URL('..', import.meta.url).pathname, vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const [M, C, S, V, T, I, O, L] = await Promise.all(['core/medals', 'core/catalog', 'core/shop', 'core/save', 'audio/songs', 'levels/invasion', 'levels/outbreak', 'levels/index'].map((x) => vite.ssrLoadModule(`/src/${x}.ts`))); await vite.close();

// Typed out from the last version that had twelve: goal, act one, act two, act three, one medal in acts one, two and three.
const WAS = {
  backyard: [0, 1, 1.5, 3.6, 250, 1500, 2500], china_shop: [6000, 0.45, 1.68, 3.72, 500, 1750, 2750], gas_station: [28000, 0.75, 1.86, 3.84, 750, 2000, 3000], pinata_shop: [65000, 1.3, 2.04, 3.96, 1000, 2250, 3250],
  museum: [110000, 0.65, 2.22, 4.08, 1250, 2500, 3500], army_depot: [160000, 0.75, 2.4, 4.2, 1500, 2750, 3750], aquarium: [220000, 0.48, 2.58, 4.32, 1750, 3000, 4000], fireworks_factory: [290000, 0.85, 2.76, 4.44, 2000, 3250, 4250],
  balloon_factory: [380000, 0.6, 2.94, 4.56, 2250, 3500, 4500], everything_store: [490000, 1, 3.12, 4.68, 2500, 3750, 4750], oil_refinery: [680000, 0.55, 3.3, 4.8, 2750, 4000, 5000], downtown: [900000, 0.7, 0.7, 4.92, 3000, null, 5250], mars: [Infinity, 1, 3.48, null, null, 4250, null],
};
const same = (a, b) => b === null || a === b || Math.abs(a - b) < 1e-9, now = (id) => [C.LEVEL_GOAL[id], C.LEVEL_PAY[id], C.INVASION_PAY(id), C.OUTBREAK_PAY(id), ...[1, 2, 3].map((act) => M.medalPay(act, C.RUNG[id]))];
{ const off = Object.entries(WAS).filter(([id, w]) => !now(id).every((x, i) => same(x, w[i]))).map(([id]) => [id, now(id)]); ok('the thirteen old places pay what they always paid', !off.length, js(off)); }
ok('and nobody was lost on the way', js(C.LEVEL_IDS.filter((id) => !C.ADDED.includes(id))) === js(Object.keys(WAS)) && C.ADDED.every((id) => C.LEVEL_IDS.includes(id)), js(C.LEVEL_IDS));
for (const [what, f] of [['goals', (id) => C.LEVEL_GOAL[id]], ['rungs', (id) => C.RUNG[id]]]) { const l = C.ACT_ONE.map(f); ok(`${what} only ever go up`, l.every((x, i) => !i || x > l[i - 1]), js(l)); }
{ // Whatever is missing here is missing silently: another place's tune, an empty street, somebody else's line on the card.
  const own = C.LEVEL_IDS.map((id) => T.SONGS[id]), wrong = C.LEVEL_IDS.flatMap((id) => [[id, 'play'], [id, 'rampage']].filter(([x, m]) => T.pick(m, x)[0] !== x).concat(['', '~'].filter((r) => T.tune(id + r).errors.length).map((r) => [id + r, 'errors']))); ok('every place has a song of its own, in all three acts, and it adds up', own.every(Boolean) && new Set(own).size === C.LEVEL_IDS.length && !wrong.length, js(wrong));
  const damp = readFileSync(`${root}/src/ui/outbreak.ts`, 'utf8'), lost = [...C.ACT_TWO.filter((id) => !(I.INVASIONS[id] ?? L.LEVELS.find((l) => l.id === id)?.invasion)?.waves.length).map((x) => x + 2), ...C.ACT_THREE.filter((id) => !O.OUTBREAKS[id]?.waves.length || !damp.includes(`${id}: '`)).map((x) => x + 3)]; ok('and company in acts two and three', !lost.length, js(lost));
}
ok('three medals wherever there is an act', [C.ACT_ONE, C.ACT_TWO, C.ACT_THREE].every((l, i) => l.length === 15 && l.every((id) => M.medalsFor(i + 1, id, true).length === 3)));

// Somebody new meets all 45 in order, whether he is good or merely rich.
for (const how of ['stars', 'money']) {
  const s = V.freshSave(), seen = []; for (let i = 0; i < 99; i++) { const x = S.nextUp(s); if (!x) break; seen.push(x.id + x.act); const sec = S.sectionOf(s, x.act), done = how === 'stars' || x.act > 1 || x.id === 'downtown'; sec.levels[x.id] = { best: 1, stars: done ? 3 : 1, bestPct: 1, ...(done && { cleared: true }) }; if (how === 'money' && x.act === 1) { s.career = Math.max(s.career, C.LEVEL_GOAL[C.ACT_ONE[C.ACT_ONE.indexOf(x.id) + 1]] ?? 0); } S.openLevels(s, done && x.act === 1 ? x.id : undefined); S.openInvasion(s, x); S.openOutbreak(s, x); }
  const want = [...C.ACT_ONE.map((x) => x + 1), ...C.ACT_TWO.map((x) => x + 2), ...C.ACT_THREE.map((x) => x + 3)]; ok(`from the yard to the end on ${how}, one after the other`, seen.filter((x, i) => seen.indexOf(x) === i).join() === want.join(), seen.join(' '));
}
{ // Any old save at all: opened again, nothing is missing, and opening it twice is opening it once.
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, old = (l) => l.filter((id) => !C.ADDED.includes(id)), bad = [], sec = (l) => { const n = Math.floor(rnd() * 13), o = old(l).filter((_, i) => i < n && rnd() < 0.9); return { opened: o, levels: Object.fromEntries(o.filter(() => rnd() < 0.8).map((id) => { const stars = Math.floor(rnd() * 4); return [id, { best: 5, stars, bestPct: 0.5, ...(stars === 3 && { cleared: true }) }]; })) }; };
  for (let i = 0; i < 2000; i++) {
    const s = { ...V.freshSave(), ladder: 3, cash: i, career: Math.floor(rnd() * 9e5), ...sec(C.ACT_ONE) }; if (rnd() < 0.6) s.invasion = { ...sec(C.ACT_TWO), met: true, seen: true }; if (rnd() < 0.4) s.outbreak = { ...sec(C.ACT_THREE), met: true }; raw = JSON.stringify(s); const a = V.loadSave(), one = JSON.stringify(a); raw = one; const twice = JSON.stringify(V.loadSave()) === one;
    const kept = a.cash === i && a.career === s.career && [1, 2, 3].every((act) => { const o = S.sectionOf(s, act), n = S.sectionOf(a, act), l = [C.ACT_ONE, C.ACT_TWO, C.ACT_THREE][act - 1], last = Math.max(...n.opened.map((id) => l.indexOf(id))); return (o.opened ?? []).every((id) => n.opened.includes(id)) && js(o.levels ?? {}) === js(n.levels) && C.ADDED.every((id) => l.indexOf(id) > last || n.opened.includes(id)); }); if (!kept || !twice) bad.push([kept, twice, s, a]);
  }
  ok('two thousand old saves: nothing lost, no gaps, and once is enough', !bad.length, js(bad[0]));
}

const srv = await serve(), b = await browser();
try {
  const c = await b.newContext({ viewport: { width: 667, height: 375 } }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.stack || e.message)); await p.goto(srv.url); await p.waitForFunction('window.__gg', null, { timeout: 30000 });
  const table = await p.evaluate(() => __gg.levels.map((l) => [l.id, !!(l.name && l.blurb && l.poster && l.accent && l.spawn && l.bounds)])); ok('every place is built, dressed and in order', js(table) === js(C.LEVEL_IDS.map((id) => [id, true])), js(table));
  await p.evaluate(() => {
    const g = __gg; g.engine.renderer.setAnimationLoop(null); Object.assign(g.save.settings, { quality: 'low', autoFire: false, unlockAll: true }); g.applySettings(); const V = window.V = g.engine.camera.position.constructor; window.O = Object.getPrototypeOf(g.engine.camera.constructor); window.M4 = g.engine.camera.matrix.constructor;
    window.run = (s, f) => { for (let k = 0; k < s * 60; k++) { if (g.health) g.health.hp = 100; g.step(1 / 60, false); if (f?.(k)) return true; } return false; };
    // Lawn, a ramp of two in five up the middle from z 0 to z -10, and a terrace four metres up behind it. Eleven metres wide, and nothing beside it.
    const l = g.levels.find((x) => x.id === 'great_wall'), was = { ...l }, th = Math.atan(0.4), ramp = { k: 'box', half: [5.5, 0.2, Math.hypot(10, 4) / 2], p: [0, 2 - 0.2 * Math.cos(th), -5 - 0.2 * Math.sin(th)], rx: th };
    for (const k of ['climb', 'decks']) delete was[k]; // the real place has both
    window.hill = (more = {}, act = 1) => { for (const k of ['climb', 'decks']) delete l[k]; Object.assign(l, was, { bounds: { min: [-15, 0, -18], max: [15, 20, 14] }, spawn: { p: [0, 0, 11], yaw: 0 }, build(w) { w.statics(new O(), [{ k: 'box', half: [40, 1, 40], p: [0, -1, 0] }, ramp, { k: 'box', half: [5.5, 2, 4], p: [0, 2, -14] }]); } }, more); g.play('great_wall', 'free', act); if (g.fight) { g.fight.update = () => {}; g.fight.phase = 'fight'; } run(0.3); g.world.arrivals(1); return g.world; };
    window.put = (x, y, z) => { const q = g.player, h = q.body.translation().y - q.pos.y; q.body.setTranslation({ x, y: y + h, z }, true); q.vel.set(0, 0, 0); run(0.05); };
  });
  const climb = await p.evaluate(() => {
    const g = __gg, out = {}, nav = () => __gg.world.mech.nav, f = (n) => [n.floorAt(0.2, -5.2), n.floorAt(0.2, -14)].map((x) => +x.toFixed(2)); let w = hill({}, 2); out.low = [...f(nav()), nav().slope(0.2, -5.2)]; w = hill({ climb: 6.6 }, 2); const s = nav().slope(0.2, -5.2); out.high = f(nav()); out.slope = [s.x, s.z, s.y].map((x) => +x.toFixed(3)); out.flat = [nav().slope(0.2, 8), nav().slope(0.2, -14)];
    const q = w.summon('bot_claw', new V(0, 4, -15)), y0 = q.pos.y; out.came = run(14, () => q.pos.z > 3); out.path = [y0, q.pos.y, q.pos.z].map((x) => +x.toFixed(2)); out.up = nav().reachable(0, -14);
    w = hill({ climb: (x) => (Math.abs(x) > 5.5 ? -Infinity : 6.6) }, 2); out.bare = [nav().bare(9, 0), nav().bare(0, 0), nav().reachable(9, 0), nav().reachable(0, 5)]; out.at = w.arrivals(6).map((a) => +Math.abs(a.x).toFixed(1)); return out;
  });
  ok('without `climb` nobody goes higher than they did', climb.low[0] <= 2.2 && climb.low[1] === 0 && climb.low[2] === null, js(climb)); ok('with it the ramp and the terrace are floor, and it knows how steep', climb.high[1] === 4 && Math.abs(climb.high[0] - 2.08) < 0.12 && Math.abs(climb.slope[1] + 0.4) < 0.002 && Math.abs(climb.slope[0]) < 0.002 && Math.abs(climb.slope[2] - 2.08) < 0.02 && climb.flat.every((x) => x === null), js(climb));
  ok('a robot from the terrace comes down it', climb.up && climb.came && climb.path[0] > 3.9 && Math.abs(climb.path[1]) < 0.1, js(climb)); ok('over the edge is nowhere: not to walk, not to arrive', climb.bare.join() === 'true,false,false,true' && climb.at.length === 6 && climb.at.every((x) => x <= 5.5), js(climb));

  const decks = await p.evaluate(() => {
    const g = __gg, out = {}, me = () => [g.player.pos.x, g.player.pos.y, g.player.pos.z].map((x) => +x.toFixed(2)), walk = (yaw, s) => { g.player.yaw = yaw; g.input.moveY = 1; run(s, () => { out.off ||= Math.abs(g.player.pos.x) > 4.001; }); g.input.moveY = 0; run(0.2); }; out.off = false;
    hill({ climb: 6.6, decks: [{ x: [-4, 4], z: [-10, 14] }, { x: [-4, 4], z: [-17, -10] }] }); walk(0, 9); out.top = me(); walk(Math.PI / 2, 3); out.left = me(); walk(Math.PI / 2 + 0.7, 1.5); out.slid = me(); walk(-Math.PI / 2, 4); out.right = me(); put(9, 4.2, -12); run(0.5); out.back = me();
    hill({ climb: 6.6 }); g.player.yaw = Math.PI / 2; g.input.moveY = 1; run(4); g.input.moveY = 0; out.free = me(); return out;
  });
  ok('decks: up the ramp and over the seam, and no further than the end', decks.top[2] < -16 && decks.top[2] >= -17 && Math.abs(decks.top[1] - 4) < 0.1, js(decks)); ok('not off the side, sliding along it, all of him on it', !decks.off && decks.left[0] > -4 && decks.left[0] < -3.4 && decks.right[0] < 4 && decks.right[0] > 3.4 && decks.slid[2] > decks.left[2] + 1, js(decks)); ok('thrown out of it he is put back, and without decks there is only the bounds', decks.back[0] < 4 && decks.free[0] < -13, js(decks));

  const keep = await p.evaluate(() => {
    const w = hill(), out = {}, drop = (keep) => { const o = new O(); o.name = keep ? 'keep' : 'junk'; o.position.set(Math.random() * 8 - 4, 1, 8); w.debris(o, { keep, life: 60 }); return o; }; w.maxDebris = 12; const n = () => w.debrisList.filter((d) => d.keep).length;
    drop(true); for (let k = 0; k < 40; k++) drop(false); out.one = [n(), w.debrisList.length]; for (let k = 0; k < 9; k++) drop(true); out.many = [n(), w.debrisList.length]; for (let k = 0; k < 40; k++) drop(false); out.after = [n(), w.debrisList.length]; w.maxDebris = 3; drop(false); out.few = w.debrisList.length; return out;
  });
  ok('forty tins later the ball is still there, and six is the most that may ask', keep.one.join() === '1,12' && keep.many[0] === 6 && keep.after.join() === '6,12' && keep.few <= 12, js(keep));

  // A mast with four cars that nobody can touch. The first is at the bottom, the last thirty metres off.
  const ghost = await p.evaluate(() => {
    const g = __gg, out = {}, w = hill(), kit = w.spawn('garden_gnome', [0, 0, -20]), def = kit.def, was = { ...def }; w.vanish(kit);
    Object.assign(def, { fixed: true, hp: 5000, explosive: undefined, parts: [[0, 0], [6, 0], [0, 20], [-6, 0]].map(([x, z], i) => ({ name: `car${i}`, hp: 60, mult: 0, ghost: true, value: 50, label: 'CAR', material: 'metal', colliders: [{ k: 'box', half: [1, 1, 1], p: [x, 1.2, z - 6] }] })) });
    try {
      const make = (o) => w.spawn('garden_gnome', [0, 0, 4], o), hp = (q) => q.zones.map((z) => (z.alive ? Math.round(z.hp) : 'off')); let q = make(); run(0.1); const ray = () => { const h = w.raycast(new V(0, 1.2, 10), new V(0, 0, -1), 30); return h?.surf?.part ?? h?.part ?? null; };
      out.ray = ray(); w.shoot?.(new V(0.4, 1.2, 10), new V(0, 0, -1), 30); g.player.yaw = 0; put(0.9, 0, 3); g.input.moveY = 1; run(2); g.input.moveY = 0; out.through = +g.player.pos.z.toFixed(1);
      const box = w.spawn('cardboard_box', [0, 3.5, -2], { asleep: false }); run(2); out.fell = +box.pos.y.toFixed(2); w.vanish(box);
      w.explode(new V(0, 1.2, 0), { radius: 5, damage: 200, force: 0, style: 'small' }); run(0.5); out.blast = hp(q);
      w.pose(q, 'car3', new M4().makeTranslation(0, 5, 0)); run(0.1); const at = (x, y) => !!w.raycast(new V(x, y, 10), new V(0, 0, -1), 30, true)?.prop; out.posed = [q.parts.car3.cols[0].col.translation().y, q.parts.car3.cols[0].col.translation().x].map((x) => +x.toFixed(2)); w.pose(q, 'car3', new M4()); run(0.1); out.home = +q.parts.car3.cols[0].col.translation().y.toFixed(2); w.pose(q, 'car0', new M4());
      w.vanish(q); q = make({ scale: 2 }); const t = () => { const v = q.parts.car1.cols[0].col.translation(); return [v.x, v.y, v.z].map((x) => +x.toFixed(2)); }, a = t(); w.pose(q, 'car1', new M4()); run(0.1); out.scale = [a, t()]; w.pose(q, 'car1', new M4().makeTranslation(1, 0, 0)); run(0.1); out.scaled = t(); w.vanish(q); out.left = w.haunted.size; const u = hill({}, 2); u.summon('bot_claw', new V(0, 0, -8)); q = u.spawn('garden_gnome', [0, 0, 4]); u.damage(q, { damage: 10, part: 'car1', source: 'bullet' }); out.zero = [q.hp, q.parts.car1.hp]; u.vanish(q);
    } finally { for (const k of Object.keys(def)) if (!(k in was)) delete def[k]; Object.assign(def, was); } return out;
  });
  ok('ghosts: he walks through one with no robot for miles, and so does a box', ghost.through < -3 && ghost.fell < 1 /* the ramp under it */, js(ghost)); ok('one rocket is one car', ghost.blast[0] === 'off' && ghost.blast[2] === 60 && ghost.blast[1] > 0, js(ghost)); ok('a part that takes nothing says so to nobody, robots about or not', js(ghost.zero) === '[5000,50]', js(ghost)); ok('posed where it says, and back, at any scale', ghost.posed.join() === '6.2,-6' && ghost.home === 1.2 && js(ghost.scale[0]) === js(ghost.scale[1]) && ghost.scaled[0] === +(ghost.scale[0][0] + 2).toFixed(2) && ghost.left === 0, js(ghost));

  // Everything flat that says "not here" lies on the ground there is. All of it above the ramp, none of it a hand above.
  const tilt = await p.evaluate(() => {
    const g = __gg, out = {}, gap = (mesh, i, r, floor) => { const m = new M4(), v = new V(); mesh.getMatrixAt(i, m); return Array.from({ length: 12 }, (_, k) => { v.set(Math.cos(k / 6 * Math.PI) * r, 0, Math.sin(k / 6 * Math.PI) * r).applyMatrix4(m); return v.y - floor(v.z); }); }, fl = (z) => (z >= 0 ? 0 : z <= -10 ? 4 : -z * 0.4), say = (l) => [Math.min(...l), Math.max(...l)].map((x) => +x.toFixed(3));
    for (const [name, more, z] of [['ramp', { climb: 6.6 }, -5], ['lawn', { climb: 6.6 }, 6], ['old', {}, 6]]) {
      const w = hill(more, 3), at = new V(0, fl(z), z), o = (out[name] = {}); w.warn(at, 2, 2); run(0.5); const h = w._foe; o.ring = say(gap(h.rims, 0, 1, fl)); o.round = (() => { const m = new M4(); h.rims.getMatrixAt(0, m); return [0, 2, 8, 10].map((k) => +m.elements[k].toFixed(3)); })();
      const cl = w.cloud(at.clone(), { r: 2, seconds: 5 }); run(1.2); const x = w.spores.areas.find((q) => q.on); o.area = [x.p.y - fl(z), x.slope?.z ?? 0].map((v) => +v.toFixed(3)); const e = w.fx.puddle(at.clone(), 1.5, false, new V(0, 1, 0.4).normalize()); run(0.2); e.stop?.(); void cl;
    } return out;
  });
  ok('a ring lies on the ramp, all of it, and is still a circle from above', tilt.ramp.ring[0] > 0.03 && tilt.ramp.ring[1] < 0.09 && js(tilt.ramp.round) === js(tilt.lawn.round), js(tilt)); ok('so does what the fungus spills', Math.abs(tilt.ramp.area[0]) < 0.08 && Math.abs(tilt.ramp.area[1] + 0.4) < 0.01, js(tilt)); ok('on the level it is what it was', js(tilt.lawn) === js(tilt.old), js(tilt));
  // Fuel on the ramp: poured by the game itself, burning whoever stands at its upper edge.
  const fuel = await p.evaluate(() => { const g = __gg, w = hill({ climb: 6.6 }, 2); for (let k = 0; k < 12; k++) w.fuel.spill(new V(0, 2.1, -5), 6, true); run(0.6); const q = w.fuel.pools.find((x) => x.on), out = { y: +q.p.y.toFixed(2), slope: +q.slope.z.toFixed(2), r: q.r }; put(0, 2 + 0.4 * q.r * 0.8, -5 - q.r * 0.8); let low = 100; for (let k = 0; k < 90; k++) { g.health.hp = Math.max(g.health.hp, 50); g.step(1 / 60, false); low = Math.min(low, g.health.hp); } out.low = low; return out; });
  ok('fuel lies on the ramp and burns up to its upper edge', Math.abs(fuel.y - 2) < 0.03 && fuel.slope === -0.4 && fuel.low < 100, js(fuel));
  ok('no errors', !errors.length, errors.join('; '));
} catch (e) { ok('the game part ran', false, e.stack); }
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
