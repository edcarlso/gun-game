// Downtown, three houses shorter: what brings one down and what does not, what is left of it, who gets out of the way, and that the rest of the day goes on. Then where a mushroom cloud stands. ONLY=part runs one part.
import { browser, finish, ok, serve } from './lib.mjs';
const srv = await serve(), b = await browser(), errors = [], js = (x) => JSON.stringify(x), only = process.env.ONLY;
const watchdog = setTimeout(() => { console.log('FAIL took longer than 340 s'); process.exit(1); }, 340000);
const NAMES = ['corner_brick', 'corner_tower', 'corner_shops'];
try {
  const c = await b.newContext({ viewport: { width: 667, height: 375 } }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.stack || e.message)); await p.goto(srv.url); await p.waitForFunction('window.__gg', null, { timeout: 30000 });
  const part = async (name, f, arg) => { if (only && !name.includes(only)) return null; const t = Date.now(), r = await p.evaluate(f, arg); console.log(`     ${name}: ${((Date.now() - t) / 1000).toFixed(1)} s`); return r; };
  await p.evaluate(() => {
    const g = __gg; g.engine.renderer.setAnimationLoop(null); Object.assign(g.save.settings, { quality: 'low', autoFire: false, unlockAll: true, festive: window.xmas ?? undefined }); g.applySettings(); const V = (window.V = g.engine.camera.position.constructor);
    window.run = (s, f, safe = true) => { for (let k = 0; k < s * 60 && g.state === 'playing'; k++) { if (safe && g.health) g.health.hp = 100; g.step(1 / 60, false); if (f?.(k)) return true; } return false; };
    window.go = (act = 1, mode = 'rampage', id = 'downtown') => { g.play(id, mode, act); if (g.warming) { g.warming = 0; const f = g.onWarm; g.onWarm = null; f?.(); } run(0.2); return g.world; };
    window.block = (id) => window.houses.get(g.world, id) ?? null; const held = new WeakMap(); window.houses = { get(w, id) { let m = held.get(w); if (!m) { held.set(w, (m = {})); for (const q of w.props.values()) if (q.state.block) m[q.def.id] = q.state.block; } return m[id]; } };
    window.nuke = (from, to) => { const a = new V(...from), d = new V(...to).sub(a).normalize(); g.proj.add('nuke', a, d.multiplyScalar(36), undefined, 2600, true); };
    window.put = (x, y, z) => { const q = g.player, h = q.body.translation().y - q.pos.y; q.body.setTranslation({ x, y: y + h, z }, true); q.vel.set(0, 0, 0); run(0.05); };
    window.drop = (id) => { const h = block(id); g.world.destroy(h.prop, { source: 'blast', point: new V(h.plan.X - Math.sign(h.plan.X) * 6.5, 7, h.plan.Z), damage: 9000 }); return h; };
    window.wipe = () => { for (const x of [...g.world.bots]) g.world.destroy(x, { damage: 1e5, source: 'bullet' }); };
    /** Anything drawn over that spot, fixed, higher than y: how many triangles. */
    window.left = (X, Z, y, r = 7.4) => { /* a tree with a trunk in the street may lean over it */ let n = 0; const v = new V(), skip = new Set([...g.world.props.values()].map((q) => q.object)); const walk = (o) => { if (!o.visible || skip.has(o) || o === g.fxHost || (o.position.y < 1 && Math.hypot(o.position.x, o.position.z) > 1 && Math.max(Math.abs(o.position.x - X), Math.abs(o.position.z - Z)) > 7.6)) return; const a = o.geometry?.attributes.position; if (o.isMesh && a && !o.isInstancedMesh && !o.isSkinnedMesh && !o.material.isShaderMaterial && !o.material.depthTest === false) { o.updateWorldMatrix(true, false); const ix = o.geometry.index, m = Math.min(ix ? ix.count : a.count, o.geometry.drawRange.count); for (let i = 0; i < m; i += 3) { let x = 0, h = 0, z = 0; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); x += v.x / 3; h += v.y / 3; z += v.z / 3; } if (h > y && h < 45 && Math.abs(x - X) < r && Math.abs(z - Z) < r) n++; } } for (const q of o.children) walk(q); }; walk(g.world.scene); return n; };
  });

  // ───────── what it takes ─────────
  const nukes = await part('nukes', (names) => {
    const g = __gg, out = {}; for (const id of names) for (const how of ['high', 'low', 'beside', 'street']) {
      go(); const h = block(id), { X, Z } = h.plan, sx = Math.sign(X), top = h.plan.h, start = h.prop.hp, me = [X * 0.12, 1.7, Z]; put(me[0], 0.1, Z * 0.9);
      if (how === 'high') nuke([X * 0.1, 3, Z], [X - sx * 6.5, top * 0.85, Z]); else if (how === 'low') nuke([X * 0.1, 1.7, Z], [X - sx * 6.5, 1.5, Z + 1]); else if (how === 'beside') nuke([X * 0.1, 5, Z], [X - sx * 9.4, 0.1, Z]); else nuke([X * 0.1, 5, Z], [sx * -8.5, 0.1, Z]);
      const gone = run(2.5, () => h.phase !== 'up'), others = names.filter((q) => q !== id).every((q) => block(q).phase === 'up'); out[`${id} ${how}`] = [gone, others, +(1 - h.prop.hp / start).toFixed(2)];
    } return out;
  }, NAMES);
  if (nukes) { const e = Object.entries(nukes); ok('one nuke in the wall, high or low, or on the pavement beside it, and it goes', e.filter(([k]) => !k.endsWith('street')).every(([, v]) => v[0]), js(nukes)); ok('and only that one', e.filter(([k]) => !k.endsWith('street')).every(([, v]) => v[1]), js(nukes)); ok('one across the street hurts and does not kill', e.filter(([k]) => k.endsWith('street')).every(([, v]) => !v[0] && v[2] > 0.03 && v[2] < 0.5), js(nukes)); }
  const rockets = await part('rockets', (names) => {
    const g = __gg, out = {}; for (const id of names) { go(); const h = block(id), { X, Z } = h.plan, sx = Math.sign(X); put(X * 0.1, 0.1, Z * 0.9); let n = 0; const stages = []; for (; n < 60 && h.phase === 'up'; n++) { const a = new V(X * 0.1, 3, Z), d = new V(X - sx * 6.5, 6 + (n % 5) * 0.5, Z - 4 + (n * 1.7) % 8).sub(a).normalize(); g.proj.add('rocket', a, d.multiplyScalar(60), { radius: 6.8, damage: 900, force: 14, style: 'he' }, 400, true); run(0.7); if (h.stage !== stages.at(-1)) stages.push(h.stage); } out[id] = [n, stages.join(''), h.slots.length]; }
    go(); const h = block('corner_shops'); for (let i = 0; i < 100; i++) g.world.damage(h.prop, { damage: 45, source: 'bullet', point: new V(-11, 6, 17) }); out.pistol = +(1 - h.prop.hp / h.plan.hp).toFixed(3); for (const o of [{ source: 'blast', foe: true }, { source: 'fire' }, { source: 'impact' }]) g.world.damage(h.prop, { damage: 1e5, ...o }); out.foe = +(1 - h.prop.hp / h.plan.hp).toFixed(3); return out;
  }, NAMES);
  if (rockets) ok('rockets: twenty odd for the brick one, more for the tower, half for the shops, and it shows on the way', rockets.corner_brick[0] >= 19 && rockets.corner_brick[0] <= 26 && rockets.corner_tower[0] > rockets.corner_brick[0] && rockets.corner_tower[0] <= 32 && rockets.corner_shops[0] >= 8 && rockets.corner_shops[0] <= 14 && NAMES.every((k) => rockets[k][1].startsWith('0123') && rockets[k][2] > 4), js(rockets));
  if (rockets) ok('a hundred pistol rounds are noticed, not much more; robots, fire and falling furniture do nothing', rockets.pistol > 0.01 && rockets.pistol < 0.1 && rockets.foe === rockets.pistol, js(rockets));

  const last = await part('last straw', () => {
    const g = __gg, out = {}; go(); let h = block('corner_brick'); h.prop.hp = 2000; put(0, 0.1, -15); let foot = null; const was = g.world.explode; g.world.explode = function (q, o) { if (o.style === 'nuke') foot = g.fx.foot(q.x, q.y, q.z); return was.call(this, q, o); }; nuke([0, 3, -17], [-11, 9, -17]); run(3, () => h.phase !== 'up'); out.foot = foot && [foot.x, foot.z]; let t = 0; run(6, () => { t += 1 / 60; return h.phase === 'falling'; }); out.stood = +t.toFixed(1);
    go(); h = block('corner_brick'); put(0, 0.1, 21); g.fight.phase = 'fight'; g.fight.update = () => {}; const b = g.world.summon('bot_boss_fat', new V(-10.6, 0.15, -17.5)), hp = b.hp; drop('corner_brick'); run(9, () => { if (!h.struck) { b.bot.stun = 9; b.pos.set(-10.6, 0.15, -17.5); } return h.phase === 'down'; }); out.boss = [b.alive, b.hp < hp, Math.abs(b.pos.x + 17.5) > 7.6 || Math.abs(b.pos.z + 17.5) > 7.6]; const at = b.pos.clone(); b.bot.stun = 0; run(5); out.boss.push(b.pos.distanceTo(at) > 3); return out;
  });
  if (last) { ok('a nuke in a house that was nearly down anyway looks like any other', last.foot?.[0] === -17.5 && last.foot[1] === -17.5 && last.stood > 2.5, js(last)); ok('a boss under it is hurt, put outside and walks on', last.boss.every(Boolean), js(last)); }

  const grown = await part('grown over', (names) => {
    const g = __gg, w = go(3), all = w.shrooms.all, out = {}; for (const id of names) {
      const h = block(id), mine = () => all.filter((s) => s.on && !s.follow && s.hi > 0.4 && h.over(s.x, s.z, 1.3)), was = g.save.destroyed, n = mine().length, list = mine(), others = all.filter((s) => s.on).length - n; drop(id); const now = mine().length; run(9, () => h.phase === 'down'); run(1);
      const kill = g.save.destroyed; let any = 0; for (const s of list) { const o = new V(s.x, (s.lo + s.hi) / 2, s.z); o.x += 3; if (w.shrooms.prune(o, new V(-1, 0, 0), 3.2, { damage: 5 }) && list.some((q) => q.ray === w.shrooms.ray)) any++; } out[id] = { n, now, others, ghosts: any, booked: kill - was, stems: list.filter((s) => s.stem).length };
    } return out;
  }, NAMES);
  if (grown) { const l = Object.values(grown); ok('what grows on a building goes down with it, in the book and out of the way of bullets', l.some((x) => x.n > 5) && l.every((x) => !x.now && !x.ghosts && !x.stems && x.booked >= x.n), js(grown)); }

  // ───────── what is left ─────────
  const rubble = await part('rubble', (names) => {
    const g = __gg, w = go(3), out = { total: w.total, counted: names.map((n) => block(n).prop.counted), cash: [] }; g.fight.t = 1e9; const draw = [g.world.solids.length]; for (const id of [names[2], names[0], names[1]]) { drop(id); out.cash.push(g.biggest.name); run(9, () => block(id).phase === 'down'); } run(14); out.down = names.map((n) => block(n).phase); out.same = w.total === out.total; out.draw = draw;
    const down = new V(0, -1, 0), o = new V(); out.houses = names.map((id) => {
      const h = block(id), { X, Z } = h.plan, r = { tris: left(X, Z, 3), props: [...w.props.values()].filter((q) => !q.def.bot && Math.abs(q.center.x - X) < 6.5 && Math.abs(q.center.z - Z) < 6.5 && (q.def.fixed || q.pos.y > 3)).map((q) => q.def.id), air: 0, off: 0, n: 0, top: 0, rim: 0 };
      for (let a = 0; a < 12; a++) for (const y of [2.9, 5, 8, 15, 25]) { const t = (a / 12) * 13 - 6; if (w.raycast(o.set(X + t, y, Z - 9), new V(0, 0, 1), 18, undefined, 1)) r.air++; if (w.raycast(o.set(X - 9, y, Z + t), new V(1, 0, 0), 18, undefined, 1)) r.air++; }
      // the same spot asked twice: how high is it to walk on, and how high does it look
      const mesh = []; h.heap.o.updateMatrixWorld(true); h.heap.o.traverse((m) => m.isMesh && m.name === 'fused' && mesh.push(m)); const P = mesh[0].geometry.attributes.position, tri = []; for (let i = 0; i < P.count; i += 3) tri.push([0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]));
      const seen = (x, z) => { let y = 0.15; for (const [a, b, c] of tri) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u < 0 || v < 0 || u + v > 1) continue; y = Math.max(y, u * a[1] + v * b[1] + (1 - u - v) * c[1]); } return y; };
      for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) { const x = X + i * 0.51, z = Z + j * 0.51, q = w.raycast(o.set(x, 6, z), down, 9, undefined, 1), a = q ? q.point.y : 0, e = seen(x, z); r.n++; if (a - e > 0.05 || e - a > 0.36) r.off++; r.top = Math.max(r.top, a); if (Math.max(Math.abs(i), Math.abs(j)) >= 12) r.rim = Math.max(r.rim, a); } r.top = +r.top.toFixed(2); r.rim = +r.rim.toFixed(2);
      const nav = w.mech.nav; let walk = 0; nav.update(9, w.playerPos); for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (nav.reachable(X + i, Z + j)) walk++; r.walk = walk; return r;
    });
    out.tree = w.scene.children.filter((q) => q.visible && q.children.length && q.position.y > 7 && names.some((n) => Math.hypot(q.position.x - block(n).plan.X, q.position.z - block(n).plan.Z) < 6)).length;
    for (const q of [...w.props.values()]) if (q.counted) w.destroy(q, { source: 'bullet' }); out.pct = w.destroyed / w.total; return out;
  }, NAMES);
  if (rubble) { ok('paid for by name, and not one more thing on the list', rubble.counted.every((x) => !x) && rubble.same && rubble.pct === 1 && new Set(rubble.cash).size === 3, js(rubble)); ok('nothing hangs where they were, drawn or solid', rubble.down.every((x) => x === 'down') && rubble.houses.every((h) => !h.tris && !h.air && !h.props.length) && !rubble.tree, js(rubble)); ok('what is left is as high as it looks, chest high at most round the edge, and can be walked on', rubble.houses.every((h) => h.off / h.n < 0.02 && h.top < 2.9 && h.rim > 0.8 && h.rim < 1.45 && h.walk > 60), js(rubble)); }

  // ───────── who was standing there ─────────
  const people = await part('people', (names) => {
    const g = __gg, out = []; for (const id of names) for (const spot of ['door', 'wall', 'roof']) {
      const w = go(2, 'invasion'); g.fight.phase = 'fight'; g.fight.update = () => {}; const h = block(id), { X, Z } = h.plan, sx = Math.sign(X), sz = Math.sign(Z); let y = 0.2;
      put(...(spot === 'door' ? [X - sx * 6.2, 0.3, Z - 1.6] : spot === 'wall' ? [X - sx * 7.2, 0.2, Z + 3] : [X, h.plan.h + 0.4, Z])); const under = w.summon('bot_claw', new V(X - sx * 7, 0.15, Z - 4)), by = w.summon('bot_claw', new V(X - sx * 9.3, 0.15, Z - 4)), kills = g.kills; g.health.hp = 100; const at = g.player.pos.clone(), r = { id, spot, hp: 100 }; drop(id);
      // it stays where it is told, or it would have walked away
      run(9, () => { for (const [q, d] of [[under, 7], [by, 9.3]]) if (q.alive) { q.bot.stun = 9; q.pos.set(X - sx * d, 0.15, Z - 4); } r.hp = Math.min(r.hp, g.health.hp); return h.struck; }, false); r.crushed = !under.alive; r.kill = g.kills > kills; r.by = by.alive; const e = g.player.pos; r.out = Math.max(Math.abs(e.x - X), Math.abs(e.z - Z)) > 7.2; r.moved = +e.distanceTo(at).toFixed(1); run(3); r.y = +g.player.pos.y.toFixed(2);
      const q = g.player.pos.clone(); let far = 0; for (const yaw of [0, 1.57, 3.14, 4.71]) { put(q.x, q.y + 0.02, q.z); g.player.yaw = yaw; for (let k = 0; k < 40; k++) { g.player.vel.x = -Math.sin(yaw) * 5; g.player.vel.z = -Math.cos(yaw) * 5; run(0.017); } far = Math.max(far, Math.hypot(g.player.pos.x - q.x, g.player.pos.z - q.z)); } r.free = +far.toFixed(1); r.state = g.state; out.push(r);
    } return out;
  }, NAMES);
  if (people) { ok('he is put outside, alive, for a bruise, and can walk off', people.every((r) => r.out && r.hp >= 70 && r.free > 1.5 && r.state === 'playing' && r.y < 1), js(people)); ok('a robot under it is flat and his, one beside it is not', people.every((r) => r.crushed && r.kill && r.by), js(people)); }

  // ───────── and the day goes on ─────────
  for (const act of [1, 3]) {
    const war = await part(`war ${act}`, ([names, act]) => {
      const g = __gg, w = go(act), f = g.fight, out = { waves: 0, stuck: [], inside: 0 }; if (act === 3) g.save.outbreak.met = true; drop(names[0]); run(60, () => f.phase !== 'calm'); let late = 0;
      const zone = (q) => names.some((n) => { const h = block(n); return h.phase === 'down' && !q.def.bot.fly && q.bot.sink < 0.05 && Math.abs(q.pos.x - h.plan.X) < 6 && Math.abs(q.pos.z - h.plan.Z) < 6 && q.pos.y < w.mech.nav.floorAt(q.pos.x, q.pos.z) - 0.4; });
      for (let n = 0; n < 12 && !f.cleared; n++) { run(20, () => f.phase === 'fight' && w.bots.some((x) => !x.def.bot.still)); if (n === 0) { drop(names[1]); run(5); } if (n === 1) { drop(names[2]); run(5); } const t0 = g.time; run(70, () => { for (const q of w.bots) if (zone(q)) out.inside++; if (f.phase === 'fight' && ++late % 20 === 0) wipe(); return f.n > n || f.cleared; }); out.waves++; if (g.time - t0 > 65) out.stuck.push(n); }
      out.cleared = f.cleared; out.all = names.map((n) => block(n).phase); out.planned = f.hudWaves; run(16); out.state = g.state; return out;
    }, [NAMES, act]);
    if (war) ok(`act ${act === 1 ? 'one ends the way it should' : 'three as well'} with all three gone, one of them in the middle of a wave`, war.cleared && war.waves === war.planned && !war.stuck.length && !war.inside && war.all.every((x) => x === 'down') && war.state === 'results', js(war));
  }
  const again = await part('again', (names) => { const g = __gg; go(2, 'invasion'); const n = g.world.solids.length, fl = () => names.map((id) => left(block(id).plan.X, block(id).plan.Z, 5) > 100); const was = fl(); for (const id of names) drop(id); run(8); const gone = names.map((id) => block(id).phase), pods = Array.from({ length: 12 }, () => g.fight.point(3)).filter((a) => a.p[1] > 3).length; g.restart(); run(0.3); return { was, gone, pods, back: names.map((id) => block(id).phase), hp: names.every((id) => block(id).prop.hp === block(id).plan.hp), seen: fl(), n: [n, g.world.solids.length] }; }, NAMES);
  if (again) { ok('nobody comes in over a roof that is gone', !again.pods, js(again)); ok('and tomorrow they are all back', again.back.every((x) => x === 'up') && again.hp && again.was.every(Boolean) && again.seen.every(Boolean) && again.n[0] === again.n[1], js(again)); }

  // ───────── where the cloud stands ─────────
  const cloud = await part('cloud', () => {
    const g = __gg, out = [], find = () => { let u = null; g.world.scene.traverse((o) => { const q = o.material?.uniforms; if (o.visible && q?.uStem && q.uPos.value.y > -500) u = q; }); return u; };
    const at = (id, act, me, from, to) => { go(act, act === 1 ? 'rampage' : 'invasion', id); if (me) put(...me); let up = 0; const was = g.world.explode; g.world.explode = function (q, o) { if (o.style === 'nuke') up ||= q.y; return was.call(this, q, o); }; nuke(from, to); let u; run(4, () => (u = find())); const r = { id, to, y: +u.uPos.value.y.toFixed(2), h0: +u.uCap.value.x.toFixed(1), deep: +u.uAmp.value.w.toFixed(1), ground: g.world.under(u.uPos.value.x, u.uPos.value.y + 2, u.uPos.value.z), eye: +g.player.eye.y.toFixed(1) }; r.up = +up.toFixed(1); run(4); r.h = +u.uCap.value.x.toFixed(1); out.push(r); };
    for (const y of [0.05, 8, 20]) at('downtown', 1, [0, 0.1, 21], [0, 3, 10], [-15, y, y < 1 ? 8 : -31]); at('downtown', 1, [0, 0.1, 21], [0, 3, 10], [-14, 12, -11]);
    at('mars', 2, null, [0, 6, 0], [6, 0, -14]); at('great_wall', 1, null, [0, 22, 0], [0, 0, -8]); at('great_wall', 1, null, [0, 26, 0], [14, 0, -4]); at('mayan_ruins', 1, null, [0, 24, 6], [0, 0, -6]); at('army_depot', 1, null, [0, 9, 0], [0, 0, -12]); return out;
  });
  if (cloud) { const t = cloud.filter((r) => r.id === 'downtown'); ok('the cloud stands on the ground for bursts at 0, 8 and 20 metres, the fireball where it went off', t.every((r) => r.y >= 0 && r.y < 0.3) && t[1].up > 5 && t[2].up > 14 && t.every((r) => Math.abs(r.h0 + r.y - r.up) < 2) && t.every((r) => r.h > 12), js(cloud)); ok('and on whatever there is on uneven ground', cloud.every((r) => r.ground === null ? r.y < r.eye : Math.abs(r.ground - r.y) < 0.3), js(cloud)); }
  ok('no errors', !errors.length, errors.join('; '));
} catch (e) { ok('ran to the end', false, e.stack || e.message); }
clearTimeout(watchdog); await b.close(); await srv.stop(); finish(); process.exit();
