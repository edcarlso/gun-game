import type { PropDef } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { allow, brag, every, puff, sc, smoulder, toLocal, toss, v3, world, wrapSign } from '../boom/kit';
import { bang, BEACON, BLACK, brace, BULB, burnJet, CONC, counting, DARK, flange, lit, mushroom, PIPE, RED, STEEL, wheelV, whine, YEL } from './refinery-kit';

// ───────────────────────── pipe rack ─────────────────────────
/** [y, z, radius, colour] of each line running along X. */
const LINES: [number, number, number, Surf][] = [[2.66, -0.5, 0.15, STEEL], [2.68, -0.12, 0.17, ['paint', '#e8622a']], [2.63, 0.2, 0.11, YEL], [2.67, 0.52, 0.16, STEEL], [3.4, -0.45, 0.2, STEEL], [3.36, 0.02, 0.15, ['paint', '#1f8f9a']], [3.38, 0.42, 0.18, STEEL]];
const line = (s: Sculpt, i: number, len = 4) => { const [y, z, r, c] = LINES[i]!; s.cyl(c, r, r, len, { p: [0, y, z] }, 'x', 9, true); for (const x of [-len / 2 + 0.05, len / 2 - 0.05]) flange(s, DARK, r, [x, y, z], 'x'); return s; };
const rackModel = (v: number) => {
  const s = sc(), I: Surf = ['paint', '#5d666e']; for (const x of [-1.85, 1.85]) { for (const z of [-0.72, 0.72]) s.box(I, 0.05, 3.9, 0.18, { p: [x, 1.95, z] }).box(I, 0.18, 3.9, 0.04, { p: [x, 1.95, z] }).box(CONC, 0.4, 0.22, 0.4, { p: [x, 0.11, z] }).box(YEL, 0.2, 0.5, 0.2, { p: [x, 0.5, z] }); for (const y of [2.42, 3.12]) s.box(I, 0.16, 0.16, 1.7, { p: [x, y, 0] }); s.box(BULB, 0.14, 0.1, 0.14, { p: [x, 3.95, 0.72] }); }
  for (let i = 0; i < LINES.length; i++) line(s, i); if (v === 1) { s.cyl(PIPE, 0.12, 0.12, 0.8, { p: [0.6, 3.05, 0.42] }, 'y', 8); wheelV(s, 0.6, 2.9, 0.68, 0.2); wheelV(s, -0.7, 2.95, 0.72, 0.15, YEL); }
  if (v === 2) for (const k of [1, -1]) s.sign('MIND YOUR HEAD\nAND EVERYTHING ELSE', 2.5, 0.62, { bg: '#ffc21a', fg: '#17120f', border: '#17120f' }, { p: [0, 2.72, k * 0.78], r: [0, k > 0 ? 0 : Math.PI, 0] });
  return s.build();
};
const rack: PropDef = {
  id: 'pipe_rack', name: 'Plumbing, Probably Fine', value: 420, hp: 420, material: 'metal', mass: 2500, fixed: true, instanced: true, variants: 3, model: rackModel,
  colliders: [...[-1.85, 1.85].flatMap((x) => [-0.72, 0.72].map((z) => ({ k: 'box', half: [0.1, 1.95, 0.1], p: [x, 1.95, z] }) as const)), { k: 'box', half: [2, 0.2, 0.75], p: [0, 2.66, 0] }, { k: 'box', half: [2, 0.24, 0.7], p: [0, 3.36, 0] }],
  onHit(p, h, w) { brace(h); if (h.source === 'bullet' && w.time > (p.state.next ?? 0)) { p.state.next = w.time + 0.35; const l = toLocal(p, h.point); if (l.y > 2.3) burnJet(w, h.point, h.normal, rand(2.6, 4), 0.6); } },
  onDestroy(p, _h, w) {
    const c = world(p, 0, 3, 0); bang(w, c, 4, 90, 9); w.audio.play('break_metal', { pos: c, gain: 1.1, pitch: 0.7 });
    for (const i of [1, 4, 5]) toss(p, w, `rf-line${i}`, () => line(sc(), i, 3.4).build(), { vel: v3(rand(-3, 3), rand(5, 10), rand(-4, 4)), spin: 4, trail: i === 1 ? 'fire' : 'smoke', life: 7, mass: 120 });
    toss(p, w, 'rf-frame', () => { const s = sc(), I: Surf = ['paint', '#5d666e']; for (const z of [-0.72, 0.72]) s.box(I, 0.18, 3.9, 0.16, { p: [1.85, 1.95, z] }); for (const y of [2.42, 3.12]) s.box(I, 0.16, 0.16, 1.7, { p: [1.85, y, 0] }); return s.build(); }, { vel: v3(rand(-1, 1), 2, rand(-1, 1)), spin: 1.2, life: 8, mass: 300 });
    for (const x of [-1.7, 1.7]) burnJet(w, world(p, x, 0.5, 0), v3(rand(-0.6, 0.6), 1, rand(-0.6, 0.6)), rand(2.5, 4), 0.75); return true;
  },
};

// ───────────────────────── heat exchanger ─────────────────────────
const cap = (s: Sculpt, x: number, y: number, r: number) => { const k = Math.sign(x); s.cyl(RED, r * 1.02, r * 1.02, 0.34, { p: [x, y, 0] }, 'x', 14).sphere(RED, r, { p: [x + k * 0.17, y, 0], s: [0.35, 1, 1] }, 8).cyl(DARK, r * 1.22, r * 1.22, 0.1, { p: [x - k * 0.2, y, 0] }, 'x', 14); for (let i = 0; i < 6; i++) { const a = i * 1.047; s.box(STEEL, 0.2, 0.07, 0.07, { p: [x - k * 0.2, y + Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12] }); } return s; };
const exchModel = () => {
  const s = sc(); s.box(CONC, 3.4, 0.16, 1.2, { p: [0, 0.08, 0] }); for (const x of [-0.95, 0.95]) s.box(['paint', '#5d666e'], 0.24, 0.6, 0.85, { p: [x, 0.42, 0] });
  s.cyl(STEEL, 0.5, 0.5, 2.7, { p: [0, 1.02, 0] }, 'x', 20); for (const x of [-0.95, 0, 0.95]) s.cyl(PIPE, 0.515, 0.515, 0.09, { p: [x, 1.02, 0] }, 'x', 20, true); cap(s, 1.55, 1.02, 0.5); cap(s, -1.55, 1.02, 0.5);
  s.cyl(STEEL, 0.28, 0.28, 2.3, { p: [0, 1.95, 0] }, 'x', 14); cap(s, 1.25, 1.95, 0.28); cap(s, -1.25, 1.95, 0.28); for (const x of [-0.7, 0.7]) { s.cyl(PIPE, 0.13, 0.13, 0.5, { p: [x, 1.6, 0] }, 'y', 8); flange(s, DARK, 0.13, [x, 1.6, 0], 'y'); } wheelV(s, 0, 1.6, 0.42, 0.16, YEL);
  for (const k of [1, -1]) s.sign('HOT ON THE INSIDE', 1.3, 0.26, { bg: '#ffc21a', fg: '#17120f' }, { p: [0, 1.06, k * 0.515], r: [0, k > 0 ? 0 : Math.PI, 0] }); return s.build();
};
const exchanger: PropDef = {
  id: 'heat_exchanger', name: 'Spaghetti Cannon', value: 650, hp: 340, material: 'metal', mass: 1800, fixed: true, instanced: true, burns: true, model: exchModel,
  colliders: [{ k: 'cyl', r: 0.55, h: 3.5, p: [0, 1.02, 0], axis: 'x' }, { k: 'cyl', r: 0.32, h: 2.8, p: [0, 1.95, 0], axis: 'x' }, { k: 'box', half: [1.7, 0.25, 0.6], p: [0, 0.25, 0] }],
  onHit(p, h, w) { brace(h); if (h.source === 'bullet') w.fx.jet(h.point, h.normal, 'gas', 2); },
  onDestroy(p, _h, w) {
    const c = world(p, 0, 1.1, 0), ax = v3(1, 0, 0).applyQuaternion(p.quat); bang(w, c, 5, 150, 11, 'propane'); w.fx.burst(c, 'steam', 40, 2);
    for (const k of [1, -1]) { toss(p, w, `rf-cap${k}`, () => cap(sc(), k * 1.55, 1.02, 0.5).build(), { vel: v3(ax.x * k * 20, rand(4, 7), ax.z * k * 20), spin: 9, trail: 'smoke', life: 7, mass: 120 }); burnJet(w, world(p, k * 1.3, 1.02, 0), ax.clone().multiplyScalar(k), 1.8, 0.8); }
    for (let i = 0; i < 4; i++) toss(p, w, 'rf-noodle', () => { const s = sc(); for (let q = 0; q < 4; q++) s.pipe(['gold', '#d98a4a'], [[-1.2, 1 + q * 0.06, 0], [-0.4, 1.1 + q * 0.03, 0.1 * q], [0.4, 0.95, -0.08 * q], [1.2, 1.05 + q * 0.05, 0.05]], 0.025, 8, 4); return s.build(); }, { vel: v3(ax.x * rand(-12, 12), rand(7, 12), ax.z * rand(-12, 12)), spin: 10, life: 7, mass: 20 });
    toss(p, w, 'rf-shell', () => sc().cyl(STEEL, 0.5, 0.5, 2.5, { p: [0, 1.02, 0] }, 'x', 16, false).build(), { up: 6, out: 2, spin: 3, burnt: true, burning: true, life: 9, mass: 300 }); if (allow(w, 'al-dente', 1, 5)) w.after(0.4, () => brag(w, c, 'AL DENTE', 300)); return true;
  },
};

// ───────────────────────── boiler ─────────────────────────
const boilerModel = () => {
  const s = sc(), G: Surf = ['paint', '#2f7d4a'], B: Surf = ['gold', '#d9a441']; s.cyl(DARK, 0.86, 0.92, 0.5, { p: [0, 0.32, 0] }, 'y', 20); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.box(DARK, 0.2, 0.14, 0.2, { p: [Math.sin(a) * 0.72, 0.07, Math.cos(a) * 0.72] }); }
  s.cyl(G, 0.8, 0.8, 1.9, { p: [0, 1.5, 0] }, 'y', 24).sphere(G, 0.8, { p: [0, 2.45, 0], s: [1, 0.6, 1] }, 20); for (const y of [0.62, 1.5, 2.4]) s.cyl(B, 0.82, 0.82, 0.08, { p: [0, y, 0] }, 'y', 24, true); for (let i = 0; i < 16; i++) { const a = i * 0.3927; s.box(B, 0.06, 0.06, 0.06, { p: [Math.sin(a) * 0.82, 0.74, Math.cos(a) * 0.82] }); }
  s.cyl(DARK, 0.17, 0.2, 0.9, { p: [-0.3, 3.15, -0.2] }, 'y', 12).cyl(B, 0.22, 0.22, 0.08, { p: [-0.3, 3.6, -0.2] }, 'y', 12).cyl(B, 0.07, 0.09, 0.4, { p: [0.3, 2.95, 0] }, 'y', 8).cone(B, 0.1, 0.14, { p: [0.3, 3.2, 0] }, 'y', 8);
  s.rbox(DARK, 0.66, 0.5, 0.2, 0.05, { p: [0, 0.86, 0.76] }, 1).box(['glow', '#ff7a1e'], 0.46, 0.09, 0.03, { p: [0, 0.94, 0.87] }).box(['glow', '#ff7a1e'], 0.46, 0.09, 0.03, { p: [0, 0.78, 0.87] });
  s.cyl(B, 0.27, 0.27, 0.12, { p: [0, 1.95, 0.8] }, 'z', 18).cyl(['ceramic', '#fff'], 0.23, 0.23, 0.02, { p: [0, 1.95, 0.87] }, 'z', 18).box(RED, 0.1, 0.13, 0.012, { p: [0.12, 1.86, 0.882], r: [0, 0, 0.8] }).box(BLACK, 0.02, 0.2, 0.012, { p: [0.06, 1.91, 0.886], r: [0, 0, 2.2] });
  s.pipe(PIPE, [[0.75, 2.2, 0], [1.0, 2.2, 0], [1.02, 1.9, 0], [1.02, 0.4, 0]], 0.07, 12, 6); wheelV(s, 0.72, 1.3, 0.52, 0.15); s.add(wrapSign('IT IS MEANT\nTO SHAKE', 0.825, 0.42, 1.3, 1.36, { bg: '#ffe9b8', fg: '#c81d0d', border: '#c81d0d' })); return s.build();
};
const boiler: PropDef = {
  id: 'boiler', name: 'Steam-Powered Space Programme', value: 1400, hp: 460, material: 'metal', mass: 1600, model: boilerModel, colliders: [{ k: 'cyl', r: 0.88, h: 0.6, p: [0, 0.3, 0] }, { k: 'cyl', r: 0.8, h: 2.3, p: [0, 1.75, 0] }],
  onHit(p, h, w) { brace(h); if (h.source === 'bullet' && p.state.doom === undefined) w.fx.jet(h.point, h.normal, 'gas', 3); if (lit(p, h, 3.8)) { if (!p.state.go) { p.state.go = true; w.audio.play('hiss', { pos: p.center, gain: 1.4, pitch: 0.8 }); } return true; } },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 3.8); if (k < 0) { if (p.alive && every(p, 'puff', 0.5, dt)) w.fx.smoke(world(p, -0.3, 3.7, -0.2), v3(0.2, 1.3, 0), 0.32, 0xd8d8d8, 1.4); return; }
    const up = v3(0, 1, 0).applyQuaternion(p.quat), m = p.def.mass, fly = k > 0.42;
    if (!fly) { if (every(p, 'j', 0.09, dt)) { w.push(p, v3(rand(-1, 1), rand(0.3, 1.1), rand(-1, 1)).multiplyScalar(m * 0.7 * k)); w.fx.jet(world(p, 0.3, 3.2, 0), up, 'gas', 0.3); w.shake(0.04 + k * 0.1); } whine(p, w, k * 2.2, dt); return; }
    if (!p.state.up) { p.state.up = true; w.audio.play('boom_big', { pos: p.pos, pitch: 0.8 }); w.audio.play('firework_whistle', { pos: p.pos, gain: 1.4, pitch: 0.5 }); w.fx.burst(p.pos, 'dust', 34, 2); w.shake(0.5); }
    up.x *= 0.45; up.z *= 0.45; if (up.y < 0.4) up.y = 0.4; w.push(p, up.multiplyScalar(m * 24 * Math.min(dt, 0.033)), world(p, p.uid % 2 ? 0.02 : -0.02, 1.9, 0.015)); if (every(p, 'e', 0.03, dt)) { const d = v3(0, -1, 0).applyQuaternion(p.quat).multiplyScalar(9); w.fx.flame(p.pos, d, 0.95); w.fx.smoke(p.pos, d.multiplyScalar(0.5), 0.9, 0xe8e4de, 1.5); }
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), high = c.y > 7; bang(w, c, high ? 9 : 6, 240, 14, 'propane'); if (high) { brag(w, c, 'LOW EARTH ORBIT', 900); mushroom(w, c, 4, 1); }
    toss(p, w, 'rf-boil-top', () => sc().sphere(['paint', '#2f7d4a'], 0.8, { p: [0, 2.45, 0], s: [1, 0.6, 1] }, 16).cyl(DARK, 0.17, 0.2, 0.9, { p: [-0.3, 3.15, -0.2] }, 'y', 10).build(), { up: 12, out: 3, spin: 8, trail: 'fire', life: 9, mass: 150 });
    toss(p, w, 'rf-boil-body', () => sc().cyl(['paint', '#2f7d4a'], 0.8, 0.8, 1.7, { p: [0, 1.4, 0] }, 'y', 18, false).cyl(DARK, 0.86, 0.92, 0.5, { p: [0, 0.32, 0] }, 'y', 16).build(), { up: 4, out: 6, burnt: true, burning: true, trail: 'smoke', life: 10, mass: 500 }); w.fx.burst(c, 'steam', 40, 2); puff(w, c, 2.5, 'fuel'); return true;
  },
};

// ───────────────────────── valve station ─────────────────────────
const vwheel = (s: Sculpt, x: number) => { wheelV(s, x, 1.42, 0.42, 0.33, x ? RED : YEL); return s; };
const valveModel = () => {
  const s = sc(); s.box(CONC, 2.6, 0.16, 1.1, { p: [0, 0.08, 0] }).cyl(PIPE, 0.19, 0.19, 2.5, { p: [0, 0.55, -0.12] }, 'x', 12); for (const x of [-1.24, 1.24]) flange(s, DARK, 0.19, [x, 0.55, -0.12], 'x');
  [-0.8, 0, 0.8].forEach((x, i) => { const c: Surf = i === 1 ? RED : i ? ['paint', '#1f8f9a'] : ['paint', '#e8622a']; s.cyl(c, 0.14, 0.14, 1.9, { p: [x, 1.4, -0.12] }, 'y', 10).sphere(c, 0.26, { p: [x, 1.42, -0.1] }, 8).cyl(c, 0.1, 0.12, 0.36, { p: [x, 1.42, 0.14] }, 'z', 8); flange(s, DARK, 0.14, [x, 0.85, -0.12], 'y'); flange(s, DARK, 0.14, [x, 2, -0.12], 'y'); vwheel(s, x); s.cyl(['gold', '#d9a441'], 0.14, 0.14, 0.08, { p: [x, 2.2, 0.06] }, 'z', 12).cyl(['ceramic', '#fff'], 0.115, 0.115, 0.02, { p: [x, 2.2, 0.105] }, 'z', 12).box(RED, 0.015, 0.1, 0.01, { p: [x + 0.03, 2.22, 0.12], r: [0, 0, -0.9] }); });
  s.cyl(PIPE, 0.16, 0.16, 2, { p: [0, 2.36, -0.12] }, 'x', 10).box(BEACON, 0.12, 0.12, 0.12, { p: [0, 2.6, -0.12] });
  return s.sign('LEFTY BOOMY\nRIGHTY BOOMY', 1.5, 0.42, { bg: '#ffc21a', fg: '#17120f', border: '#17120f' }, { p: [0, 0.6, 0.47], r: [-0.2, 0, 0] }).box(DARK, 1.54, 0.46, 0.03, { p: [0, 0.6, 0.445], r: [-0.2, 0, 0] }).build();
};
const valve: PropDef = {
  id: 'valve_station', name: 'Lefty Boomy', value: 420, hp: 220, material: 'metal', mass: 900, fixed: true, instanced: true, burns: true, model: valveModel,
  colliders: [{ k: 'box', half: [1.25, 0.38, 0.5], p: [0, 0.38, 0] }, { k: 'box', half: [1.05, 0.9, 0.24], p: [0, 1.65, -0.02] }],
  onHit(p, h, w) { brace(h); if (h.source === 'bullet' && h.damage < p.hp) { burnJet(w, h.point, h.normal, 1.8, 0.45); w.audio.play('clank', { pos: h.point, pitch: 1.2 }); } },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); bang(w, c, 4, 100, 9); for (const x of [-0.8, 0, 0.8]) { toss(p, w, `rf-wheel${x}`, () => vwheel(sc(), x).build(), { vel: v3(x * 5 + rand(-1, 1), rand(9, 13), rand(4, 9)).applyQuaternion(p.quat), spin: 22, trail: 'smoke', life: 7, mass: 15 }); burnJet(w, world(p, x, 0.9, 0), v3(x * 0.5, 1, rand(-0.3, 0.3)), rand(2.4, 3.8), 0.7); }
    toss(p, w, 'rf-valve', valveModel, { up: 5, out: 3, spin: 3, burnt: true, burning: true, life: 8, mass: 200 }); if (allow(w, 'rf-smoulder', 5, 5)) smoulder(w, c, 4, 1); return true;
  },
};
export const PLANT: PropDef[] = [rack, exchanger, boiler, valve];
