// Scenery that breaks (Frame.breaks): an object is an object. Everywhere the same questions, plus a few about the backyard, where it started with a barbecue.
// `node tests/breaks.mjs [place ...]` runs only those. A place that gets breakable scenery gets a row; its fingerprint is printed when it is wrong, so take it from the version before.
import { browser, finish, ok, serve } from './lib.mjs';
const ROWS = {
  // was: how many props there were, how many of them count, and a hash of what stood where, before any scenery broke. sway: balloons and things on ropes, which move by themselves. moves: something that rides about by itself. late: how many more the place brings in on its first tick, exactly. least: things that break. hero: the one he will try first, how many rounds of 9mm it may take, and how many things must come down with it. wait: seconds until the wreckage is gone too, where things may lie on it for a while or land where it stood; default 3. airy: things that were built in the air to begin with.
  backyard: { was: [129, 129, '43ee0t'], least: 60, hero: { name: 'Well Done', shots: [4, 7], falls: 2 } },
  army_depot: { was: [106, 106, '1y90zzi'], least: 110, hero: { name: 'Sand, Bagged', shots: [8, 14], falls: 3, wait: 14 } },
  aquarium: { was: [290, 290, '1uu9suf'], least: 38, sway: true, hero: { name: 'Other Door', shots: [8, 12], falls: 0, wait: 11 } },
  mayan_ruins: { was: [235, 235, '16cqd3n'], least: 33, airy: 2 /* half a stack of TNT */, hero: { name: 'Next Week', shots: [4, 7], falls: 4, wait: 14 } },
  fireworks_factory: { was: [227, 227, '3i7e8n'], least: 56, sway: true, hero: { name: 'Launch Window', shots: [4, 7], falls: 0, wait: 14 } },
  china_shop: { was: [408, 408, '1rs0w4a'], least: 45, hero: { name: 'Window Shopping', shots: [7, 10], falls: 3, wait: 11 } },
  gas_station: { was: [167, 167, 'uclvi2'], least: 28, hero: { name: 'Out of Change', shots: [6, 9], falls: 3, wait: 11 } },
  pinata_shop: { was: [169, 169, '1cf9bu4'], least: 33, sway: true },
  museum: { was: [322, 322, '1mg3ous'], least: 45, sway: true, hero: { name: 'Free Admission', shots: [7, 10], falls: 4, wait: 11 } },
  balloon_factory: { was: [356, 356, '1iwniva'], least: 30, sway: true, hero: { name: 'Supply Chain', shots: [6, 10], falls: 2, wait: 11 } },
  everything_store: { was: [606, 606, '1yqdm0q'], least: 22, hero: { name: 'Upper Management', shots: [4, 7], falls: 1, wait: 11 } },
  great_wall: { was: [291, 291, '1lomatq'], least: 45, sway: true, late: 5 },
  amusement_park: { was: [190, 189, '2z94ja'], least: 74, hero: { name: 'Support Group' /* against the ticket kiosk */, shots: [3, 6], falls: 0, wait: 11 } },
  oil_refinery: { was: [298, 298, 'wbwl2l'], least: 99, hero: { name: 'End of the Line', shots: [6, 9], falls: 0, wait: 11 } },
  downtown: { was: [772, 366, '1xrnjq2'], least: 67, sway: true },
  mars: { was: [166, 166, 'fn5qvi'], least: 20, moves: 'xeno_shell' },
};
const only = process.argv.slice(2), ids = Object.keys(ROWS).filter((id) => !only.length || only.includes(id)), js = (x) => JSON.stringify(x), errors = [];
const srv = await serve(), b = await browser(), watchdog = setTimeout(() => { console.log('FAIL took longer than 600 s'); process.exit(1); }, 600000);
const p = await (await b.newContext({ viewport: { width: 667, height: 375 } })).newPage(); p.on('pageerror', (e) => errors.push(e.stack || e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
// A page that plays one place after the other and never draws takes gigabytes after a while, whatever is played. So every few places a new one.
let turn = 0; const fresh = async () => { if (turn++ % 3) return; await p.goto(srv.url); await p.waitForFunction('window.__gg', null, { timeout: 60000 }); await p.evaluate(() => {
  const g = __gg; g.engine.renderer.setAnimationLoop(null); Object.assign(g.save.settings, { quality: 'low', unlockAll: true, autoFire: false, festive: false }); g.applySettings(); window.V = g.player.pos.constructor;
  window.run = (s, f) => { for (let k = 0; k < Math.round(s * 60) && g.state === 'playing'; k++) { g.step(1 / 60, false); if (f?.()) return true; } return false; };
  /** The same dice every time. */ window.load = (id, act = 1) => { const R = Math.random; let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fresh = false; g.play(id, 'free', act); Math.random = R; };
  window.all = () => [...g.world.props.values()]; window.extras = () => all().filter((q) => q.def.extra); window.rest = () => all().filter((q) => !q.def.extra && !q.bot && !q.state.block /* tests/buildings.mjs */);
  window.where = (q) => `${q.def.id}:${q.variant}:${q.pos.toArray().map((v) => v.toFixed(3))}`; window.print = () => { let h = 2166136261; for (const c of rest().map(where).join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
  window.look = (at) => { const d = at.clone().sub(g.player.eye).normalize(); g.player.yaw = Math.atan2(-d.x, -d.z) - g.player.recoilYaw.value; g.player.pitch = Math.asin(d.y) - g.player.recoilPitch.value; g.player.trauma = 0; };
  window.stand = (x, z, y = 0) => { const q = g.player, h = q.body.translation().y - q.pos.y; q.body.setTranslation({ x, y: y + h, z }, true); q.vel.set(0, 0, 0); run(0.05); };
  window.pull = () => { g.input.fire = true; run(0.03); g.input.fire = false; run(0.32); }; window.gun = (id) => { g.equip(`stock:${id}`); run(1.8); }; window.fill = () => { g.gunner.refill(); g.gunner.setGuns(g.right, g.left); };
  /** Does anything hold it? */ window.touches = (q) => { const P = g.world.phys; let n = 0; for (let i = 0; i < q.body.numColliders(); i++) { const c = q.body.collider(i); P.contactPairsWith(c, (o) => P.contactPair(c, o, (m) => { n += m.numContacts(); })); } return n > 0; };
  /** What a ray from above or in front finds: is anything solid left where it was? */ window.solid = (at, d = new V(0, -1, 0), max = 3) => g.world.raycast(at, d, max)?.surf;
}); };
for (const id of ids) {
  await fresh();
  const R = ROWS[id], r = await p.evaluate(([id, hero, sway, late, moves]) => {
    const g = __gg, out = {}, put = () => rest().filter((q) => q.def.id !== moves).filter((q) => !sway || (q.def.hang === undefined && q.def.id !== 'balloon')); load(id); const first = put(), set = first.map(where).join(); let w = g.world; out.was = [rest().length, w.total, print()]; const X = extras(), sum = (l) => l.reduce((a, q) => a + q.def.value, 0); out.n = X.length; out.share = (sum(X) + w.bells.reduce((a, b) => a + (b.on ? 0 : Math.max(1, Math.min(8, Math.round(1 + b.sheet.o.w * b.sheet.o.h)))), 0)) / sum(rest().filter((q) => q.counted)); out.bad = X.filter((q) => !(q.def.value > 0) || q.def.counts !== false || (q.def.hp > 40 && q.def.hp <= 60) || !q.def.name).map((q) => q.def.name);
    run(2); out.awake = rest().filter((q) => !q.def.fixed && q.def.hang === undefined && !q.body.isSleeping()).length; out.still = first.every((q) => q.alive) && first.map(where).join() === set && put().length === first.length + late;
    if (hero) {
      const q = X.find((x) => x.def.name === hero.name), at = q.center.clone(), a = Math.atan2(-at.x, 4 - at.z), B = g.gunner.beats, up = rest().filter((o) => Math.hypot(o.center.x - at.x, o.center.z - at.z) < 1.3 && o.pos.y > 0.3).map((o) => [o, o.pos.y, o.center.y]); stand(at.x + Math.sin(a) * 3.4, at.z + Math.cos(a) * 3.4); gun('pistol_9mm'); fill();
      const before = [w.destroyed, g.kills, g.save.ruined?.[g.build.id] ?? 0, g.score, B.beats, B.good, g.combo], far = put().filter((o) => o.center.distanceTo(at) > 3.5).map((o) => [o, o.pos.clone()]); look(at); run(0.05); out.lit = g.hudState.onTarget; let n = 0; while (q.alive && n < 40) { look(at); pull(); n++; }
      out.shots = n; out.after = [w.destroyed, g.kills, g.save.ruined?.[g.build.id] ?? 0, g.score, B.beats, B.good, g.combo].map((v, i) => v - before[i]); out.pieces = w.debrisList.length; const s = solid(at.clone().setY(at.y + q.size.y)); out.gone = s?.kind !== 'prop' || s.prop !== q; run(hero.wait ?? 3); /* by its middle: a vase on its head has its foot in the air. And what was thrown onto something lies on that */ const fell = ([o, y, c]) => !o.alive || o.pos.y < 0.4 || o.center.y < c - 0.2; out.air = up.filter((l) => !fell(l) && !touches(l[0])).length; out.fell = up.filter(fell).length; out.floor = solid(at.clone().setY(1.5))?.kind; out.moved = far.filter(([o, k]) => o.alive && o.pos.distanceTo(k) > 0.005 /* everything is built 3 mm up */).length; out.lost = far.filter(([o]) => !o.alive).length;
    }
    // Everything that breaks, broken: no percentage out of it, no floating, no errors, and he can stand where it was.
    load(id); run(0.2); w = g.world; const counted = rest().filter((q) => q.counted); w.fuse = 0; let k = 0; for (const q of extras()) { if (!q.alive) continue; w.destroy(q, { source: 'bullet', dir: new V(0.6, 0, -0.8), point: q.center.clone() }); if (++k % 4 === 0) run(0.1); } run(11); /* the wreckage too: things lie on it */ for (let i = 0; i < 40 && all().some((q) => q.burning); i++) run(1); /* what burns is not what hangs */ out.left = extras().filter((q) => !q.def.armor).map((q) => q.def.name); out.pct = [w.destroyed, counted.filter((q) => !q.alive).length, w.total]; out.debris = w.debrisList.length;
    const loose = rest().filter((q) => !q.def.fixed && q.def.hang === undefined && q.body.isSleeping()).map((q) => [q, q.pos.y, where(q)]); for (const [q] of loose) q.body.wakeUp(); run(1.2); out.float = loose.filter(([q, y]) => (!q.alive && y > 0.1 /* what stands on the floor did not break by falling: on Mars there are robots about */) || q.pos.y < y - 0.1).map((l) => l[2]); return out;
  }, [id, R.hero, !!R.sway, R.late ?? 0, R.moves]);
  console.log(`     ${id}:`, js(r)); ok(`${id}: what was there is where it was, and counts what it counted`, js(r.was) === js(R.was), js(r.was)); ok(`${id}: enough of it breaks, all of it properly labelled`, r.n >= R.least && !r.bad.length, js([r.n, r.bad])); ok(`${id}: worth a twentieth of the place at most`, r.share <= 0.05, r.share); ok(`${id}: nothing stirs until somebody shoots`, !r.awake && r.still, js([r.awake, r.still]));
  if (R.hero) { const [d, kills, ruined, score, beats, good, combo] = r.after, h = R.hero; ok(`${id}: a sensible number of rounds`, r.shots >= h.shots[0] && r.shots <= h.shots[1], r.shots); ok(`${id}: ruined, paid for and in the combo`, r.lit && kills >= 1 && ruined === kills && score > 0 && combo >= 1, js(r.after)); ok(`${id}: every hit is a hit`, beats === r.shots && good === beats, js(r.after)); ok(`${id}: no percentage for it`, d <= h.falls, js(r.after)); ok(`${id}: gone, collider and all, and in pieces`, r.gone && (r.floor === 'static' || (!!h.wait && r.floor === 'prop')) && r.pieces >= 4, js([r.gone, r.floor, r.pieces])); ok(`${id}: what stood on it is not in the air`, r.air === 0 && r.fell >= h.falls, js([r.air, r.fell])); ok(`${id}: and the rest never noticed`, !r.moved && !r.lost, js([r.moved, r.lost])); }
  ok(`${id}: all of it broken, and the percentage only knows what always counted`, !r.left.length && r.pct[0] === r.pct[1] && r.pct[2] === R.was[1], js([r.left, r.pct])); ok(`${id}: nothing left hanging in the air`, r.float.length <= (R.airy ?? 0), js(r.float));
}
// A metal sign on something that breaks: it plays and takes it all upon itself, and goes when that goes. If it is the first to go, the rest stays and breaks by its own rules, unless the rest was only there to hold it up.
{ const LEAST = { backyard: 1, army_depot: 1, aquarium: 2, mayan_ruins: 2, fireworks_factory: 1, gas_station: 1, museum: 4, balloon_factory: 1, everything_store: 2, amusement_park: 4, oil_refinery: 3 };
  for (const id of ids.filter((id) => LEAST[id])) {
    await fresh();
    const y = await p.evaluate((id) => {
      load(id); run(0.3); const w = __gg.world, out = { on: 0, bad: [], left: [] };
      for (const q of extras()) { const mine = w.faces.filter((f) => { const o = f.at.clone().addScaledVector(f.n, 0.3), h = w.raycast(o, f.n.clone().negate(), 0.7)?.surf, on = h?.kind === 'prop' ? h.prop : undefined; return on === q || w.bellAt(o, f.n.clone().negate()) && Math.abs(f.at.x - q.center.x) < q.size.x / 2 + 0.1 && Math.abs(f.at.z - q.center.z) < q.size.z / 2 + 0.1 && Math.abs(f.at.y - q.center.y) < q.size.y / 2 + 0.1; }); if (!mine.length || !q.def.onHit) continue; out.on++;
        const hp = q.hp, n = w.faces.length; for (const f of mine) { const d = f.n.clone().negate(); for (let i = 0; i < Math.floor(12 / mine.length); i++) w.damage(q, { damage: 20, source: 'bullet', dir: d, normal: f.n, point: f.at.clone().addScaledVector(f.n, 0.02) }); if (!q.alive || q.hp !== hp) out.bad.push([q.def.name, 'hurt']); if (!f.bell.song) out.bad.push([q.def.name, 'silent']); }
        w.damage(q, { damage: 1e4, source: 'blast', dir: new V(0, 0, -1), point: q.center.clone() }); if (q.alive) continue; /* it waits for something */ if (w.faces.some((f) => mine.includes(f)) || w.faces.length > n - mine.length) out.left.push(q.def.name); }
      load(id); run(0.3); { const v = __gg.world, sum = () => extras().reduce((a, q) => a + q.def.value, 0); out.first = { alone: 0, both: 0 }; for (const b of [...v.bells]) { const q = b.on, f = v.faces.find((x) => x.bell === b); if (!q?.alive || !f || b.sheet.o.dull) continue; const hp = q.hp, price = q.def.value, cash = __gg.score; let n = 0; __gg.combo = 0; for (; !b.sheet.gone && n < 40; n++) { const h = b.sheet.hang, M = b.sheet.place(b.sheet.o.at.clone()); v.damage(q, { damage: 17, source: 'bullet', dir: f.n.clone().negate(), normal: f.n, point: new V(h.x, h.y, 0.02).applyMatrix4(M) }); run(0.02); }
        if (n < 20 || n > 30) out.bad.push([q.def.name, n, 'rounds']); if (!q.alive) out.first.both++; else { out.first.alone++; if (q.hp !== hp) out.bad.push([q.def.name, 'hurt by its sign']); if (q.def.value > Math.max(1, price - 1)) out.bad.push([q.def.name, 'paid twice']); const body = q.body.numColliders(); if (!body) out.bad.push([q.def.name, 'nothing left to hit']); v.damage(q, { damage: 1e4, source: 'blast', dir: new V(0, 0, -1), point: q.center.clone() }); } if (v.faces.some((x) => x.bell === b)) out.left.push(q.def.name); } }
      out.bells = [w, __gg.world].every((v) => v.bells.every((b) => v.faces.some((f) => f.bell === b))); return out;
    }, id);
    console.log(`     ${id}, signs:`, js(y)); ok(`${id}: a sign on something plays, does it no harm, and goes with it or before it`, y.first.alone + y.first.both > 0 && y.on >= LEAST[id] && !y.bad.length && !y.left.length && y.bells, js(y));
  } }
if (ids.includes('backyard')) {
  await fresh();
  const y = await p.evaluate(() => {
    const g = __gg, out = {}, of = (n) => extras().filter((q) => q.def.name === n), hit = (q, damage = 1000, o = {}) => g.world.damage(q, { damage, source: 'bullet', dir: new V(0, 0, -1), point: q.center.clone(), ...o }); load('backyard'); run(0.3); let w = g.world;
    // A frame holds until its last plate is off. The one with the sign on it goes on holding.
    const f = of('Out of Office'), rack = f.find((q) => Math.hypot(q.center.x - 1.95, q.center.z + 2) < 0.5), plates = rest().filter((q) => q.def.id === 'target_steel' && q.center.distanceTo(rack.center) < 1.4 && Math.abs(q.pos.z + 2) < 0.5); out.firm = [hit(rack), rack.alive, plates.length]; for (const q of plates) w.destroy(q, { source: 'bullet' }); hit(rack); out.free = !rack.alive;
    // Laundry: shot through the air he walks through, and all of it down with the line.
    const sheet = of('Clean Sheet')[0], s = sheet.center.clone(); stand(s.x - 1.2, s.z); for (let i = 0; i < 90; i++) { g.player.vel.set(3, 0, 0); g.step(1 / 60, false); } out.through = g.player.pos.x > s.x + 0.3; const wash = () => ['Clean Sheet', 'Short Notice', 'Slacker', 'Weather Balloons'].reduce((n, k) => n + of(k).length, 0); out.wash = [wash()]; hit(sheet, 20); out.wash.push(wash()); hit(of('Dry Spell')[0]); run(0.5); out.wash.push(wash());
    // One bay of the fence of bottles is a third of it.
    const bays = of('Shooting Gallery'), on = rest().filter((q) => Math.abs(q.pos.z - 2) < 0.1 && q.pos.y > 1), third = on.filter((q) => Math.abs(q.pos.x - bays[0].center.x) < 1.2); hit(bays[0]); run(2); out.bays = [bays.length, on.length, third.length, third.filter((q) => q.alive && q.pos.y > 0.9).length, on.filter((q) => !third.includes(q) && q.alive && q.pos.y > 1).length];
    // The boards behind it all are no target: no help, no auto-fire, neither hit nor miss, until one goes.
    const B = g.gunner.beats, fence = of('Neighbourly Terms').find((q) => q.center.x < -16 && Math.abs(q.center.z + 1.2) < 1); stand(fence.center.x + 2.5, fence.center.z); gun('pistol_9mm'); fill(); look(fence.center); run(0.05); out.shy = [g.hudState.onTarget]; const n0 = [B.beats, B.good]; look(fence.center); pull(); out.shy.push(B.beats - n0[0], B.good - n0[1]); let n = 1; while (fence.alive && n < 20) { look(fence.center); pull(); n++; } out.shy.push(n, B.beats - n0[0], B.good - n0[1]);
    // It burns, and that is all that burns.
    load('backyard'); run(0.2); w = g.world; const hay = of('Last Straw'); w.ignite(hay[8]); run(9); out.hay = [hay.length, hay.filter((q) => q.alive).length, w.alight.size]; hit(hay[2]); run(1); out.hay.push(hay.filter((q) => q.alive).length);
    // Robots do not get paid for, and do not stop at, garden furniture.
    load('backyard', 2); run(0.3); const T = of('Rained Off')[0], c = g.score; g.world.destroy(T, { source: 'blast', foe: true }); run(1); out.foe = g.score - c; const nav = g.world.mech.nav; nav.update(9, g.player.pos); out.way = nav.reachable(T.center.x, T.center.z);
    // Holiday lights hang on the rail, not on the bottles.
    g.save.settings.festive = true; load('backyard'); g.save.settings.festive = false; run(0.5); const L = () => all().filter((q) => q.def.id === 'xmas_lights').length; out.lights = [L()]; for (const q of of('Shooting Gallery')) g.world.destroy(q, { source: 'bullet' }); run(0.6); out.lights.push(L()); return out;
  });
  console.log('     the yard:', js(y)); ok('a frame waits for its last plate', y.firm[0] === false && y.firm[1] && y.firm[2] === 6 && y.free, js([y.firm, y.free])); ok('laundry can be walked through and shot at, and comes down with the line', y.through && y.wash.join() === '7,6,0', js([y.through, y.wash])); ok('the rail goes one bay at a time, with what stood on it', y.bays[0] === 3 && y.bays[1] === 17 && y.bays[2] >= 4 && y.bays[3] === 0 && y.bays[4] >= y.bays[1] - y.bays[2] - 1, js(y.bays));
  ok('the fence is no target, but it is no miss either', !y.shy[0] && !y.shy[1] && !y.shy[2] && y.shy[3] === 5 && y.shy[4] === 1 && y.shy[5] === 1, js(y.shy)); ok('a bale burns down without the other ten, and holds up what lies on it', y.hay.slice(0, 3).join() === '11,10,0' && y.hay[3] >= 7 && y.hay[3] < 9, js(y.hay)); ok('what a robot breaks pays nobody, and is out of the way', y.foe === 0 && y.way, js([y.foe, y.way])); ok('the lights come down with the rail', y.lights.join() === '2,0', js(y.lights));
}
if (ids.includes('pinata_shop')) {
  await fresh();
  const y = await p.evaluate(() => {
    const g = __gg, out = {}, of = (n) => extras().filter((q) => q.def.name === n), hit = (q, o = {}) => g.world.damage(q, { damage: 1000, source: 'bullet', dir: new V(0, 0, -1), point: q.center.clone(), ...o }), front = (l) => l.filter((q) => Math.abs(q.pos.z - 6) < 0.3); load('pinata_shop', 2); run(0.3);
    // A pole and its beam wait for the last piñata of the row. After that the pole takes the beam, the flags and every wire that is tied to it along, and nothing else.
    const row = rest().filter((q) => /^pinata_(star|burro|cactus)$/.test(q.def.id)), first = front(row), pole = front(of('Festival Season'))[0], wires = () => [of('Paper Trail').length, of('Loose Connection').length, of('High Bar').length, of('Festival Season').length]; out.row = [first.length, row.length]; out.held = [hit(pole), hit(pole, { source: 'blast' }), pole.alive]; out.n = [wires()];
    for (const q of first) hit(q); run(0.4); out.n.push(wires()); hit(pole); run(0.6); out.n.push(wires()); out.others = row.filter((q) => !first.includes(q) && q.alive).length;
    // Flags are not what anybody aims at, and hold nothing up.
    const cord = of('Paper Trail').find((q) => Math.abs(q.center.z + 1.25) < 0.2); hit(cord); run(0.5); out.bar = of('High Bar').length;
    // Something big does not wait, and then the row comes down with it.
    g.world.destroy(of('Festival Season').find((q) => q.pos.z < -8), { source: 'blast' }); run(0.8); out.last = row.filter((q) => q.alive && q.pos.z < -8 && Math.abs(q.pos.x) < 6).length; out.cable = extras().filter((q) => q.def.name === 'Loose Connection' && q.def.material === 'metal').length; out.pod = of('Rental, Unreturned').length; return out;
  });
  console.log('     the plaza:', js(y)); ok('a pole waits for the last piñata of its row', y.held.join() === 'false,false,true' && y.row[0] === 6 && js(y.n[0]) === js(y.n[1]), js(y)); ok('then beam, flags and wires come down with it, and the next row stays', y.n[2].join() === `${y.n[0][0] - 2},${y.n[0][1] - 2},${y.n[0][2] - 1},${y.n[0][3] - 1}` && y.others === y.row[1] - y.row[0], js(y)); ok('flags hold nothing up', y.bar === 2, y.bar); ok('what goes too early takes its row along, and the robots\' own cable', y.last === 0 && y.cable === 0 && y.pod === 1, js([y.last, y.cable, y.pod]));
}
if (ids.includes('great_wall')) {
  await fresh();
  const y = await p.evaluate(() => {
    const g = __gg, out = {}, of = (n) => extras().filter((q) => q.def.name === n), lamps = () => rest().filter((q) => q.def.id === 'wall_lantern').length, hit = (q) => g.world.damage(q, { damage: 1000, source: 'bullet', dir: new V(0, 0, -1), point: q.center.clone() });
    // The iron holds the fire until there is no fire to hold. Aimed at the logs, he hits the logs.
    load('great_wall'); run(0.3); const b = rest().filter((q) => q.def.id === 'wall_beacon' && !q.variant)[0], c = b.center.clone(), iron = of('Basket Case').find((q) => q.center.distanceTo(c) < 1), h = g.world.raycast(c.clone().add(new V(3, 0.2, 0.4)), new V(-3, -0.2, -0.4).normalize(), 5); hit(iron); out.iron = [h?.surf.prop === b, iron.alive]; hit(b); run(0.2); hit(iron); out.iron.push(iron.alive);
    // Lanterns hang on a cord and a cord hangs on two poles.
    load('great_wall'); run(0.3); const at = lamps(); hit(of('Loose Thread')[1]); run(0.4); out.cord = [of('Loose Thread').length, lamps() === at]; hit(of('Pole Position')[1]); run(6); const cords = of('Loose Thread'); out.pole = [cords.length, at - lamps()]; return out;
  });
  console.log('     the wall:', js(y)); ok('the basket is there for the fire, and in nobody\'s way', y.iron.join() === 'true,true,false', js(y.iron)); ok('a cord stays up while something hangs on it, and comes down with either pole', y.cord.join() === '14,true' && y.pole[0] === 12 && y.pole[1] >= 5, js(y));
}
if (ids.includes('amusement_park')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}, of = (n) => extras().filter((q) => q.def.name === n); load('amusement_park'); run(0.3); const w = __gg.world; w.destroy(of('Support Group')[3], { source: 'bullet' }); run(0.6); out.lights = of('Dim Prospects').length;
    // Behind the gallery was a block of nothing. It goes with the fence in front of it.
    const void_ = () => w.raycast(new V(-20, 1.2, -13), new V(0, 0, 1), 6)?.dist; out.nothing = [void_() < 2]; w.destroy(of('Staff Only').find((q) => q.center.z > -12 && q.center.z < 0), { source: 'bullet' }); run(0.2); out.nothing.push(void_() === undefined);
    load('amusement_park', 2); run(0.3); const pod = of('Return to Sender')[0]; __gg.world.destroy(pod, { source: 'bullet' }); out.pod = __gg.world.debrisList.length; return out;
  });
  console.log('     the fair:', js(y)); ok('a pole takes the lights on both sides of it down', y.lights === 5, js(y)); ok('no fence, no wall of nothing behind it', y.nothing.join() === 'true,true', js(y)); ok('what they left by the fence breaks as well', y.pod >= 3, js(y));
}
if (ids.includes('oil_refinery')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}, of = (n) => extras().filter((q) => q.def.name === n), hit = (q) => __gg.world.damage(q, { damage: 1000, source: 'bullet', dir: new V(0, 0, -1), point: q.center.clone() }); load('oil_refinery', 2); run(0.3); const n = of('Short Walk').length, q = of('Short Walk').find((q) => Math.abs(q.center.x + 23.3) < 0.5), c = q.center.clone();
    // The deck goes, one span of it, and what it lay on stays where it is.
    out.leg = [solid(new V(-23.3, 2, c.z), new V(0, 0, 1), 6)?.kind]; hit(q); run(0.1); out.spans = n - of('Short Walk').length; out.leg.push(solid(new V(-23.3, 2, c.z), new V(0, 0, 1), 6)?.kind);
    // Their cable hangs on their pod.
    out.cable = [of('Loose Connection').length]; hit(of('Rental, Unreturned')[0]); run(0.5); out.cable.push(of('Loose Connection').length); return out;
  });
  console.log('     the refinery:', js(y)); ok('a walkway goes one span at a time, and its legs stay', y.spans === 1 && y.leg.join() === 'static,static', js(y)); ok('no pod, no cable', y.cable.join() === '1,0', js(y));
}
if (ids.includes('downtown')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}, of = (n) => extras().filter((q) => q.def.name === n), look = (a, b) => { const d = b.clone().sub(a), h = __gg.world.raycast(a, d.normalize(), 30)?.surf; return h?.kind === 'prop' ? h.prop.def.name : h?.kind; }; load('downtown'); run(0.3);
    // Nothing but concrete at the end of the street: above it he shoots at the sky.
    out.sky = look(new V(0, 1.7, -28), new V(0, 1.7, -40)) ?? 'nothing'; const q = of('Dead End').find((q) => Math.abs(q.center.x) < 0.3 && q.center.z < 0), at = q.center.clone(); __gg.world.destroy(q, { source: 'bullet' }); run(0.2); out.end = [of('Dead End').length, solid(at.clone().setY(1.5))?.kind !== 'prop'];
    // From the street he hits the stairs, not only the landing.
    const e = of('Plan B').find((q) => q.size.y > 4), hits = new Set(); for (let i = 1; i < 9; i++) for (let k = -3; k <= 3; k++) { const t = e.center.clone(); t.y = e.pos.y + (e.size.y * i) / 9; t[e.size.x > e.size.z ? 'x' : 'z'] += k * 0.5; hits.add(`${look(new V(-3, 1.7, -3), t) === 'Plan B' ? 'yes' : 'no'}${i > 5 ? 'high' : 'low'}`); } out.stairs = [...hits].filter((h) => h.startsWith('yes')).length; return out;
  });
  console.log('     downtown:', js(y)); ok('no wall of nothing at the end of the street', y.sky === 'nothing' && y.end[0] === 19 && y.end[1], js(y)); ok('the stairs are as easy to hit as the landing', y.stairs === 2, js(y));
}
if (ids.includes('mars')) {
  await fresh();
  const y = await p.evaluate(() => {
    load('mars', 2); run(0.3); const w = __gg.world, down = (x, z) => { const h = w.raycast(new V(x, 0.6, z), new V(0, -1, 0), 1)?.surf; return h?.kind === 'prop' ? h.prop.def.name : h?.kind; }, l = extras().filter((q) => q.def.name === 'Loose Connection'), out = {};
    // A cable is hit where it lies, not anywhere in the box it would fit in.
    let on = 0, off = 0; for (const q of l) for (let i = -8; i <= 8; i++) for (let k = -8; k <= 8; k++) { const d = down(q.pos.x + (i / 16) * q.size.x, q.pos.z + (k / 16) * q.size.z); if (d === 'Loose Connection') on++; else off++; } out.wire = [l.length, on, off]; return out;
  });
  console.log('     mars:', js(y)); ok('a cable is as wide as it looks', y.wire[0] === 8 && y.wire[1] > 8 && y.wire[2] > y.wire[1] * 5, js(y));
}
if (ids.includes('army_depot')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}, of = (n) => extras().filter((q) => q.def.name === n), hit = (q) => __gg.world.damage(q, { damage: 1000, source: 'bullet', dir: new V(0, 0, -1), point: q.center.clone() }); load('army_depot'); run(0.3); const cans = () => rest().filter((q) => ['can', 'jar', 'bottle_beer'].includes(q.def.id) && q.pos.y > 0.8).length; out.cans = [cans()]; for (const q of of('Sand, Bagged')) hit(q); run(14); /* they may lie on the wreckage until then */ out.cans.push(cans());
    out.flag = [of('Colours, Struck').length]; hit(of('Standard Issue')[0]); run(0.5); out.flag.push(of('Colours, Struck').length); const n = of('Soft Border').length; hit(of('Soft Border')[3]); out.bay = n - of('Soft Border').length;
    load('army_depot', 2); run(0.3); const W = of('Write-Off')[0], at = W.center.clone(); hit(W); run(0.2); out.wreck = [!W.alive, __gg.world.debrisList.length >= 4]; return out;
  });
  console.log('     the depot:', js(y)); ok('no bottle floats where the bags were', y.cans.join() === '10,0', js(y)); ok('no pole, no flag', y.flag.join() === '1,0', js(y)); ok('the wire goes one bay at a time', y.bay === 1, js(y)); ok('they left it there, so it breaks', y.wreck.join() === 'true,true', js(y));
}
if (ids.includes('aquarium')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}; load('aquarium'); run(0.3); const row = extras().filter((q) => q.def.name === 'Standing Room'), top = (q) => q.pos.y + q.size.y, on = (q) => rest().filter((o) => Math.abs(o.pos.y - top(q)) < 0.1 && Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z) < 1.5), l = row.slice(0, 3).map((q) => on(q).map((o) => [o, o.pos.y])); out.n = l.map((r) => r.length); __gg.world.destroy(row[1], { source: 'bullet' }); run(14); /* until the wreckage has gone from under it */ out.up = l.map((r) => r.filter(([o, h]) => o.alive && o.pos.y > h - 0.05).length); return out;
  });
  console.log('     the shop:', js(y)); ok('the middle step takes what stood on it, and the others keep theirs', y.n.every((n) => n >= 3) && y.up[1] === 0 && y.up[0] >= y.n[0] - 1 && y.up[2] === y.n[2], js(y));
}
if (ids.includes('mayan_ruins')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}; load('mayan_ruins'); run(0.3); const w = __gg.world, jade = extras().find((q) => q.def.name === 'Jade, Allegedly'), see = () => { const h = w.raycast(new V(-10.9, 0.45, -7), new V(1, 0, 0), 4); return h?.surf.kind === 'prop' && h.surf.prop === jade; }; out.see = [see()]; w.destroy(rest().find((q) => q.def.id === 'ruin_plug'), { source: 'bullet' }); run(14); out.see.push(see()); return out;
  });
  console.log('     the hill:', js(y)); ok('what is behind the plug is behind the plug', y.see.join() === 'false,true', js(y));
}
if (ids.includes('fireworks_factory')) {
  await fresh();
  const y = await p.evaluate(() => {
    const out = {}, of = (n) => extras().filter((q) => q.def.name === n), gone = (q) => __gg.world.destroy(q, { source: 'bullet', dir: new V(1, 0, 0) }); load('fireworks_factory'); run(0.3);
    gone(of('Contained Incident').find((q) => q.pos.x < -5 && q.pos.y < 1)); run(0.5); out.boxes = of('Contained Incident').length; gone(of('Maypole')[0]); run(0.5); out.lights = of('Loose Connection').length;
    load('fireworks_factory'); run(0.3); const plank = of('Launch Window')[0], up = rest().filter((q) => q.def.id === 'firework_rocket' && q.pos.y > 0.2 && q.pos.y < 0.4 && Math.abs(q.pos.z - plank.pos.z) < 0.5 && Math.abs(q.pos.x - plank.pos.x) < 1.6); out.rockets = [up.length]; gone(plank); run(14); out.rockets.push(up.filter((q) => q.alive && q.pos.y > 0.2).length);
    // Broken furniture sets nothing off by falling on it. The shelves are full of rockets, and that is another matter.
    out.bang = []; for (const n of ['Assembly Line', 'Forklift, Certified', 'Dimmer', 'Noble Gas', 'Contained Incident', 'Maypole']) { load('fireworks_factory'); run(0.2); for (const q of of(n)) if (q.alive) gone(q); run(1.5); out.bang.push(__gg.world.destroyed); } return out;
  });
  console.log('     the factory:', js(y)); ok('the upper container does not stay up there', y.boxes === 3, js(y)); ok('no pole, no lights', y.lights === 0, js(y)); ok('no plank, no launch', y.rockets[0] >= 4 && y.rockets[1] === 0, js(y)); ok('wreckage is not a match', y.bang.every((n) => n <= 12), js(y));
}
// Act three grows on all of this. Nothing of it may hang in the air when what it grew on is gone, and what grew somewhere else stays.
turn = 0; for (const id of ids) { if (id === 'mars') continue; // which never gets that far
  await fresh();
  const y = await p.evaluate((id) => {
    load(id, 3); run(0.3); /* at home they wait for a while */ if (id === 'backyard') { __gg.health.hp = 1e9; run(60, () => __gg.world.shrooms.all.length > 20); run(3); } const w = __gg.world, dirs = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) dirs.push(new V(x, y, z).normalize());
    const held = (s) => { const o = new V(s.x, s.root + (s.root > s.lo ? -0.05 : 0.05), s.z); return dirs.some((d) => { const h = w.raycast(o, d, s.r + 0.4); return h && h.surf.kind !== 'debris'; }); };
    const all = w.shrooms.all.filter((s) => s.on && !s.follow), good = all.filter(held), book = extras(), beside = all.length; for (const q of book) if (q.alive) w.destroy(q, { source: 'bullet', dir: new V(1, 0, 0) }); run(3);
    const air = good.filter((s) => s.on && Math.abs(s.root) > 0.1 /* on the ground is on something */ && !held(s)); return { n: beside, held: good.length, went: all.filter((s) => !s.on).length, air: air.length, where: air.slice(0, 6).map((s) => [s.x, s.root, s.z, s.r].map((v) => +v.toFixed(2)).join()) };
  }, id);
  console.log(`     ${id}, act three:`, js(y)); ok(`${id}: no mushroom hangs where something was`, y.n > 20 && !y.air && y.went < y.n * 0.7, js(y));
}
ok('no errors', !errors.length, errors.slice(0, 3).join('\n')); clearTimeout(watchdog); await b.close(); await srv.stop(); finish();
