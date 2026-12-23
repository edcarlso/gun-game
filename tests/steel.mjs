// Steel that plays: the tunes note by note, how true they sound, and who gets to hear the end. `node tests/steel.mjs notes` needs no browser.
import { registerHooks } from 'node:module';
import { browser, finish, ok, serve } from './lib.mjs';
registerHooks({ resolve(s, c, next) { return next(c.parentURL?.includes('/src/') && s.startsWith('.') && !/\.\w+$/.test(s) ? s + '.ts' : s, c); } });
const { TUNES, SIXES, FATE, SCALE, STEEL_ROOT, strike, WINDOW } = await import('../src/core/tunes.ts'), { render } = await import('../src/audio/bank.ts');

// Typed a second time and in another way, as steps from the first note, so that a slip has to be made twice. Not in the order of the file.
const SCORE = {
  ode: [0, 0, 1, 3, 3, 1, 0, -2, -4, -4], star: [0, 0, 7, 7, 9, 9, 7], king: [0, 2, 3, 5, 7, 3, 7, 12], galop: [0, 2, 5, 4, 2, 7, 7], elise: [0, -1, 0, -1, 0, -5, -2, -4, -7], fifth: [0, 0, 0, -4, -2, -2, -2, -5],
  yankee: [0, 0, 2, 4, 0, 4, 2], weasel: [0, 0, 2, 2, 4, 7, 4, 0], roach: [0, 0, 0, 5, 9, 0, 0, 0, 5, 9], bells: [0, 0, 0, 0, 3, -4, -2, 0], shave: [0, -5, -5, -3, -5, -1, 0], jacques: [0, 2, 4, 0, 0, 2, 4, 0], mary: [0, -2, -4, -2, 0, 0, 0],
  halls: [0, -2, -3, -5, -7, -5, -3, -7], bride: [0, 5, 5, 5, 0, 7, 4, 5], swan: [0, -7, -5, -4, -2, 0, -4, 0, -4, 0], nacht: [0, -5, 0, -5, 0, -5, 0, 4, 7], forty: [0, -1, -1, 0, -1, -1, 0, -1, -1, 7], ben: [0, 4, 2, -5, 0, 2, 4, 0],
  rag: [0, 1, 2, 10, 2, 10, 2, 10], chops: [0, 0, 0, 0, 0, 0, 4, 4, 4, 5],
}, RACK = { taps: [0, 0, 5, 0, 5, 9], mice: [0, -2, -4, 0, -2, -4], cake: [0, 0, 2, 0, 7, 5] };
const same = (have, want) => { const a = have.map((t) => t.map((x) => x - t[0]).join()).sort(), b = Object.values(want).map((x) => x.join()).sort(); return a.length === b.length && a.every((x, i) => x === b[i]); };
ok('every tune is the tune it was meant to be', same(TUNES, SCORE) && same(SIXES, RACK) && same([FATE], { a: [0, 0, 0, -4] }) && same([SCALE], { a: [0, 2, 4, 5, 7, 9, 11, 12] }), JSON.stringify(TUNES));
ok('no two are alike, none is longer than a magazine or wider than an octave', new Set(TUNES.map(String)).size === TUNES.length && TUNES.length >= 12 && TUNES.every((t) => t.length >= 7 && t.length <= 10 && Math.min(...t, ...(t.under ?? [])) === 0 && Math.max(...t) <= 12));
const chops = TUNES.filter((t) => t.under); ok('one of them takes two fingers', chops.length === 1 && chops[0].map((x, i) => x - chops[0].under[i]).join() === '2,2,2,3,3,3,9,9,9,12', JSON.stringify(chops.map((t) => [t, t.under])));
ok('one miss with the .22 is forgiven, a reload is not', WINDOW > 2 * (60 / 95 + 1 / 30) && WINDOW < 1.5, WINDOW);

/** The strongest partial below 3 kHz, to a fraction of a cent: slide a windowed sine along and look for the top. */
const hear = (d, rate, near) => {
  const from = Math.round(rate * 0.06), n = Math.min(d.length - from, Math.round(rate * 0.5)), at = (f) => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)) * d[from + i], p = (2 * Math.PI * f * i) / rate; c += w * Math.cos(p); s += w * Math.sin(p); } return Math.hypot(c, s); };
  let best = 0, top = 0; for (let f = 250; f < 3000; f += 2) { const x = at(f); if (x > top) { top = x; best = f; } } for (let step = 1; step > 0.01; step /= 2) for (const f of [best - step, best + step]) { const x = at(f); if (x > top) { top = x; best = f; } } return 1200 * Math.log2(best / near);
};
for (const [id, root] of Object.entries(STEEL_ROOT)) { const t = render(`sfx:${id}`, 0), c = hear(t.data, t.rate, 440 * 2 ** ((root - 69) / 12)); ok(`${id} is in tune: ${c.toFixed(1)} cents off`, Math.abs(c) < 4, c); }
{ // The real thing with nobody listening: two notes at once both sound, and whatever comes next ends both.
  const { Sound } = await import('../src/audio/index.ts'), out = [], mix = { c: { currentTime: 0 }, start: (_, __, v) => { const x = { rate: Math.round(v.rate * 10) / 10, dead: false }; out.push(`+${x.rate}`); return x; }, fade: (v) => { out.push(`-${v.rate}`); }, pump() {} };
  const a = Object.assign(Object.create(Sound.prototype), { mix, paused: false, last: new Map(), recent: [], takes: new Map([['sfx:steel_lo', [{}]], ['sfx:steel_hi', [{}]]]), want() {} }), at = (t, ...n) => { mix.c.currentTime = t; n.forEach((pitch, i) => a.play('steel_lo', { pitch, under: i > 0 })); };
  at(1, 1.1, 0.9); at(1.5, 1.2, 0.8); at(2, 1.3); at(2.5, 1.4); ok('two at once are two, and the next one ends them both', out.join(' ') === '+1.1 +0.9 -1.1 -0.9 +1.2 +0.8 -1.2 -0.8 +1.3 -1.3 +1.4', out.join(' '));
}
if (process.argv[2] === 'notes') finish(); else await play();

async function play() {
  const srv = await serve(), b = await browser(), p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.stack || e.message)); const watchdog = setTimeout(() => { console.log('FAIL took longer than 170 s'); process.exit(1); }, 170000);
  try {
    await p.goto(srv.url, { timeout: 60000 }); await p.waitForFunction('window.__gg', null, { timeout: 60000 });
    await p.evaluate(() => {
      const g = __gg, V = g.engine.camera.position.constructor; g.engine.renderer.setAnimationLoop(null); g.save.settings.quality = 'low'; g.save.settings.unlockAll = true; g.save.seen = ['hint:basics', 'hint:swap']; g.applySettings();
      Object.assign(window, { V, log: [], said: [], ROOT: { steel_lo: 78, steel_hi: 89 },
        run: (s) => { for (let k = 0; k < Math.round(s * 60); k++) g.step(1 / 60, false); },
        /** Everything out of the way except what `keep` wants to keep; nothing falls over and nobody walks into the line of fire. */
        start: (keep, level = 'backyard', mode = 'rampage', act = 1) => { g.fresh = false; g.play(level, mode, act); run(0.1); for (const q of [...g.world.props.values()]) if (!keep(q)) g.world.remove(q); g.score = g.combo = 0; log.length = said.length = 0; },
        plate: (v) => [...g.world.props.values()].find((q) => q.def.id === 'target_steel' && q.variant === v),
        hit: (q, damage = 14, o = {}) => { const front = new V(0, 0, 1).applyQuaternion(q.quat); return g.world.damage(q, { damage, source: 'bullet', point: q.center.clone(), normal: front, dir: front.clone().negate(), ...o }); },
        /** The notes since last asked, as steps from the first. */ notes: () => { const n = log.splice(0).filter((x) => x.n in ROOT && !x.under).map((x) => Math.round((ROOT[x.n] + 12 * Math.log2(x.pitch)) * 100) / 100); return n.map((x) => Math.round((x - n[0]) * 100) / 100); } });
      const play = g.audio.play, pop = g.ui.pop; g.audio.play = (n, o = {}) => { log.push({ n, pitch: o.pitch ?? 1, delay: o.delay ?? 0, under: o.under }); play(n, o); }; g.ui.pop = (x, y, s, k) => { said.push(s); pop.call(g.ui, x, y, s, k); };
    });
    const tunes = Object.values(SCORE).map(String), whole = (n) => tunes.includes(String(n)), begins = (n) => tunes.some((t) => t === String(n) || t.startsWith(n + ','));

    const fast = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const q = plate(3), g = __gg, out = { t0: g.timeLeft, all: g.world.destroyed }; let n = 0; for (; q.alive && n < 20; n++) { hit(q); if (n === 4) { out.five = g.world.destroyed; out.five$ = g.score; } run(0.65); } run(1.5); return { ...out, n, t: g.timeLeft, notes: notes(), end: g.world.destroyed, $: g.score, said: said.splice(0) }; });
    ok('hit after hit it plays a whole tune and leaves on the last note', whole(fast.notes) && fast.n === fast.notes.length, JSON.stringify(fast)); ok('it was paid for and counted on the fifth hit, once', fast.five === fast.all + 1 && fast.end === fast.five && fast.$ > fast.five$ && fast.$ - fast.five$ <= 20, JSON.stringify(fast));
    ok('the encore is not on his clock', Math.abs(fast.t0 - fast.t - 5 * 0.65 - 1.5 + (fast.n - 5) * 0.65 * 0.35) < 0.1, JSON.stringify([fast.t0 - fast.t, fast.n])); ok('few words, and none about music', fast.said.length <= 4 && fast.said.every((s) => /^(\$\d+|(DING|DONG|CLANG|PING|GONG SHOW|TAKE A BOW) \+\$\d+)$/.test(s)), JSON.stringify(fast.said));

    const pause = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const q = plate(2); for (let i = 0; i < 6; i++) { hit(q); run(0.65); } const a = notes(); run(1.5); const clunk = log.some((x) => x.n === 'clank'); log.length = 0; let n = 0; for (; q.alive && n < 20; n++) { hit(q); run(0.65); } return { a, clunk, b: notes(), n }; });
    ok('a pause and it starts again from the first note, the same tune', whole(pause.b) && String(pause.b).startsWith(String(pause.a)), JSON.stringify(pause)); ok('with a clunk when he lets it go', pause.clunk);
    const edge = await p.evaluate(([w]) => { const o = []; for (const s of [w - 0.05, w + 0.05]) { start((q) => q.def.id === 'target_steel'); const q = plate(2), song = () => q.state.song; hit(q); hit(q); run(0.2); hit(q); run(s); hit(q); o.push(song().i); } return o; }, [WINDOW]);
    ok(`the window is ${WINDOW} s`, edge[0] === 3 && edge[1] === 1, JSON.stringify(edge));
    const between = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const a = plate(2), c = plate(3), o = []; for (let i = 0; i < 4; i++) { hit(a); run(0.6); hit(c); run(0.6); } return [a.state.song.i, c.state.song.i, a.state.song.tune !== c.state.song.tune]; });
    ok('another plate in between does not matter', String(between) === '4,4,true', JSON.stringify(between));
    const slow = await p.evaluate(() => { const o = []; for (const every of [2, 1.6, 8]) { start((q) => q.def.id === 'target_steel'); const g = __gg, q = plate(1), d = g.world.destroyed; let n = 0; for (; q.alive && n < 60; n++) { hit(q); run(every); } o.push([every, n, g.world.destroyed - d, new Set(notes()).size]); } return o; });
    ok('a slow shooter gets it on the fifth hit, as ever, and only the first note', slow.every(([, n, d, k]) => n === 5 && d === 1 && k === 1), JSON.stringify(slow));
    const never = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const q = plate(1); let n = 0; for (; q.alive && n < 90; n++) { hit(q); run(n % 5 === 4 ? 1.6 : 0.5); } return n; }); ok('nobody gets an immortal plate', never <= 25, never);

    const heavy = await p.evaluate(() => { const o = {}; for (const [k, d, gap] of [['rifle', 34, 0.08], ['revolver', 65, 0.3], ['fifty', 450, 0.6]]) { start((q) => q.def.id === 'target_steel'); const q = plate(2); let n = 0; for (; q.alive && n < 20; n++) { hit(q, d); run(gap); } o[k] = [n, notes()]; } start((q) => q.def.id === 'target_steel'); { const q = plate(2); for (let i = 0; i < 9 && q.alive; i++) hit(q, 19); o.shotgun = [q.alive, notes()]; } { start((q) => q.def.id === 'target_steel'); const q = plate(2), d = __gg.world.destroyed; hit(q); __gg.world.explode(q.center.clone(), { radius: 3, damage: 400, force: 8, style: 'he' }); run(0.3); o.blast = [q.alive, __gg.world.destroyed > d]; } return o; });
    ok('heavy things send it off early, with what they got to', heavy.rifle[0] === 5 && heavy.revolver[0] === 3 && heavy.fifty[0] === 1 && begins(heavy.revolver[1]), JSON.stringify(heavy)); ok('one pull of a shotgun is one note, and it is gone', !heavy.shotgun[0] && heavy.shotgun[1].length === 1, JSON.stringify(heavy.shotgun)); ok('so does a blast', !heavy.blast[0] && heavy.blast[1], JSON.stringify(heavy.blast));
    const uzi = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const q = plate(4); let n = 0; for (; q.alive && n < 60; n++) { hit(q, 15); run(0.05); } return { n, notes: notes() }; }); ok('an Uzi plays the lot in one burst', whole(uzi.notes) && uzi.n <= 32, JSON.stringify(uzi));

    const rack = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const all = [...__gg.world.props.values()].filter((q) => q.variant === 5); for (const i of [3, 0, 5, 1, 4, 2]) { hit(all[i]); run(0.63); } const a = notes(); start((q) => q.def.id === 'target_steel' && q.variant === 5); __gg.world.explode([...__gg.world.props.values()].filter((q) => q.variant === 5)[2].center.clone(), { radius: 3, damage: 900, force: 8, style: 'he' }); const at = []; for (let k = 0; k < 30; k++) { run(1 / 60); for (const x of log.splice(0)) if (x.n in ROOT) at.push(k / 60 + x.delay); } return { n: all.length, a, said: said.join(), gaps: at.sort((x, y) => x - y).map((x, i) => (i ? x - at[i - 1] : 1)) }; });
    ok('the rack plays its six notes in whatever order he likes', rack.n === 6 && Object.values(RACK).map(String).includes(String(rack.a)), JSON.stringify(rack)); ok('all at once and it still plays them one by one', rack.gaps.length === 6 && rack.gaps.every((x) => x > 0.09), JSON.stringify(rack.gaps));
    const tree = await p.evaluate(() => { start((q) => q.def.id === 'target_steel'); const all = [...__gg.world.props.values()].filter((q) => q.variant === 6), d = __gg.world.destroyed; let n = 0; for (; n < 20 && all.every((q) => q.alive); n++) { hit(all[n % all.length]); run(0.5); } return { paddles: all.length, n, notes: notes(), gone: __gg.world.destroyed - d }; });
    ok('the tree has one tune between its paddles', whole(tree.notes) && tree.gone === 1, JSON.stringify(tree));
    const other = await p.evaluate(() => { start((q) => /target_(popup|spinner)/.test(q.def.id)); const find = (id) => [...__gg.world.props.values()].find((q) => q.def.id === id), a = find('target_popup'), o = {}; let n = 0; for (; a.alive && n < 9; n++) { hit(a); run(0.1); for (let k = 0; a.alive && a.state.down && k < 300; k++) run(1 / 60); run(0.4); } o.pop = [n, notes()]; const s = find('target_spinner'), up = { point: s.center.clone().add(new V(0, 0.4, 0)) }; for (n = 0; s.alive && n < 9; n++) { hit(s, 14, up); run(0.4); } o.spin = [n, notes()]; return o; });
    ok('the one that gets up again has it coming', String(other.pop[1]) === '0,0,0,-4' && other.pop[0] === 4, JSON.stringify(other)); ok('the spinner climbs', other.spin[1].length > 2 && other.spin[1].every((x, i, a) => !i || x >= a[i - 1]), JSON.stringify(other));
    const deals = await p.evaluate(() => { let same = 0; const seen = new Set(), low = [999, 0]; for (let r = 0; r < 6; r++) { start((q) => q.def.id === 'target_steel'); const all = [...__gg.world.props.values()].filter((q) => q.variant < 5); for (const q of all) { hit(q); seen.add(q.state.song.tune); } for (const a of all) for (const c of all) if (a !== c && a.pos.distanceTo(c.pos) < 6 && a.state.song.tune === c.state.song.tune) same++; } return { same, seen: seen.size }; });
    ok('neighbours never play the same, and all of them get their turn', deals.same === 0 && deals.seen === TUNES.length, JSON.stringify(deals));

    // With the real gun in real hands: ten rounds, one tune. The plate swings and the crosshair stays where it is.
    const real = await p.evaluate(() => { const out = []; const g = __gg; for (const [gun, v] of [['stock:rifle_22', 2], ['stock:rifle_22', 1], ['stock:rifle_22', 3], ['stock:pistol_9mm', 2], ['stock:pistol_9mm', 4]]) { g.equip(gun); start((q) => q.def.id === 'target_steel' && q.variant < 5); run(1); const q = plate(v), P = g.player, at = q.center.clone().sub(g.engine.camera.position), beats = g.gunner.beats; P.yaw = Math.atan2(-at.x, -at.z); P.pitch = Math.atan2(at.y, Math.hypot(at.x, at.z)); let shots = 0, s0 = g.shots; for (let k = 0; k < 60 * 9 && q.alive; k++) { const u = q.center.clone().sub(g.engine.camera.position); P.yaw = Math.atan2(-u.x, -u.z); P.pitch = Math.atan2(u.y, Math.hypot(u.x, u.z)); g.input.aim = true; g.input.fire = k % 20 < 6; g.step(1 / 60, false); } g.input.fire = false; out.push({ gun, v, alive: q.alive, shots: g.shots - s0, notes: notes(), good: beats.good, beats: beats.beats, combo: g.combo }); } return out; });
    for (const r of real) ok(`${r.gun.slice(6)} on plate ${r.v}: ${r.shots} rounds, a whole tune`, !r.alive && whole(r.notes) && r.shots <= (r.gun.endsWith('22') ? 10 : 17) && r.good === r.beats && r.combo > 0, JSON.stringify(r));

    const miss = await p.evaluate(() => { const g = __gg; g.equip('stock:rifle_22'); start((q) => q.def.id === 'target_steel' && q.variant < 5); run(1); const q = plate(1), P = g.player; const shot = (off = 0) => { const n = g.shots; for (let k = 0; k < 400 && g.shots === n; k++) { const u = q.center.clone().sub(g.engine.camera.position); P.yaw = Math.atan2(-u.x, -u.z) + off; P.pitch = Math.atan2(u.y, Math.hypot(u.x, u.z)); g.input.aim = true; g.input.fire = k % 2 < 1; g.step(1 / 60, false); } g.input.fire = false; return q.state.song?.i; }, o = [shot(), shot(), shot(0.6), shot(), shot()]; g.gunner.reload(); run(0.2); o.push(shot()); return o; });
    ok('one round past it and the tune goes on, a new magazine and it does not', String(miss) === '1,2,2,3,4,1', JSON.stringify(miss));

    ok('no page errors', !errors.length, errors.slice(0, 3).join('\n'));
  } catch (e) { ok('ran to the end', false, `${e.message}\n${errors.join('\n')}`); }
  clearTimeout(watchdog); await b.close(); await srv.stop(); finish();
}
