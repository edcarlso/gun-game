import type * as THREE from 'three';
import type { ColliderSpec, Prop, PropDef, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { arc } from './arc';
import { boom, brag, detach, doom, every, fling, hull, puff, sc, smoulder, strut, ticking, toLocal, toss, v3, world, wrapSign } from './kit';

const dark: Surf = ['gunmetal', '#2b2d31'], black: Surf = ['matte', '#121214'], steel: Surf = ['steel', '#a9afb6'], white: Surf = ['paint', '#f6f5ef'];

// ───────────────────────── water tower ─────────────────────────
const LEGY = 5.6, TR = 1.9, TH = 2.7;
const roof = () => { const s = sc(); s.cone(['paint', '#e3230f'], TR + 0.28, 1.15, { p: [0, 0.57, 0] }, 'y', 24).sphere(['gold', '#d9a441'], 0.16, { p: [0, 1.22, 0] }, 12).torus(['paint', '#b51a0a'], TR + 0.24, 0.05, { p: [0, 0.02, 0], r: [1.571, 0, 0] }, 6.283, 28); return s.build(); };
const tank = () => { // origin at the middle of the tank
  const s = sc('tank'), b: Surf = ['paint', '#2fa7e0'], h = TH / 2;
  s.cyl(b, TR, TR, TH, undefined, 'y', 28).lathe(['paint', '#2389bd'], [[0, -h - 0.55], [0.7, -h - 0.45], [1.4, -h - 0.22], [TR, -h]], undefined, 28);
  for (const y of [-h + 0.08, -0.72, 0.72, h - 0.08]) s.cyl(white, TR + 0.03, TR + 0.03, 0.09, { p: [0, y, 0] }, 'y', 28);
  s.cyl(dark, 0.14, 0.14, 0.7, { p: [0, -h - 0.8, 0] }, 'y', 12); s.add(roof(), { p: [0, h, 0] });
  for (const ry of [0, 2.094, 4.189]) s.add(wrapSign('STAY\nHYDRATED', TR + 0.015, 1.3, 1.65, 0, { bg: '#f6f5ef', fg: '#1b7fb5', border: '#1b7fb5' }, ry));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; s.box(dark, 0.035, 0.6, 0.035, { p: [Math.cos(a) * 2.35, -h + 0.3, Math.sin(a) * 2.35] }); }
  for (const y of [0.32, 0.6]) s.torus(dark, 2.35, 0.022, { p: [0, -h + y, 0], r: [1.571, 0, 0] }, 6.283, 32); s.tube(['paint', '#e3230f'], 2.42, 1.75, 0.07, { p: [0, -h - 0.02, 0] }, 'y', 28);
  return s.build();
};
const leg = (s: Sculpt, i: number) => { const a = i * 1.571 + 0.785, c = Math.cos(a), n = Math.sin(a); strut(s, white, [c * 2.35, 0.1, n * 2.35], [c * 1.6, LEGY, n * 1.6], 0.2); return s.box(['matte', '#9a968c'], 0.6, 0.25, 0.6, { p: [c * 2.35, 0.12, n * 2.35], r: [0, -a, 0] }); };
const legAt = (i: number, k: number) => { const a = i * 1.571 + 0.785, r = 2.35 - k * 0.75; return [Math.cos(a) * r, 0.1 + (LEGY - 0.1) * k, Math.sin(a) * r] as const; };
const tower = () => {
  const s = sc(), r: Surf = ['paint', '#e3230f']; for (let i = 0; i < 4; i++) { leg(s, i); for (const [k0, k1] of [[0.06, 0.5], [0.5, 0.96]] as const) { strut(s, steel, legAt(i, k0), legAt(i + 1, k1), 0.045); strut(s, steel, legAt(i + 1, k0), legAt(i, k1), 0.045); } strut(s, r, legAt(i, 0.5), legAt(i + 1, 0.5), 0.12); strut(s, r, legAt(i, 0.97), legAt(i + 1, 0.97), 0.14); }
  s.cyl(dark, 0.12, 0.12, LEGY - 0.4, { p: [0, LEGY / 2 - 0.3, 0] }, 'y', 12).cyl(dark, 0.3, 0.34, 0.3, { p: [0, 0.15, 0] }, 'y', 14).torus(r, 0.2, 0.03, { p: [0, 0.95, 0.16] });
  const a = 0.785, L = (k: number, o: number) => { const q = legAt(0, k); return [q[0] + Math.cos(a) * 0.14 + Math.sin(a) * o, q[1], q[2] + Math.sin(a) * 0.14 - Math.cos(a) * o] as const; }; for (const o of [-0.19, 0.19]) strut(s, dark, L(0.02, o), L(1, o), 0.035); for (let i = 1; i < 18; i++) strut(s, dark, L(i / 18, -0.19), L(i / 18, 0.19), 0.028);
  return s.add(tank(), { p: [0, LEGY + TH / 2 + 0.1, 0] }).build();
};
function splash(w: WorldApi, at: THREE.Vector3) {
  const c = at.clone().setY(Math.max(0.6, at.y - 0.6)); boom(w, c, 11, 240, 19, 'water'); w.audio.play('splash', { pos: c, gain: 1.4, pitch: 0.6 }); w.audio.play('break_metal', { pos: c, gain: 1, pitch: 0.6 }); w.shake(0.9);
  for (let i = 0; i < 6; i++) { const y = i * 1.047; fling(w, 'tower-stave', () => { const s = sc(); for (let k = 0; k < 3; k++) s.box(['paint', '#2fa7e0'], 0.66, 1.7, 0.05, { p: [Math.sin(k * 0.34 - 0.34) * TR, 0, Math.cos(k * 0.34 - 0.34) * TR], r: [0, k * 0.34 - 0.34, 0] }); return s.box(white, 1.8, 0.09, 0.05, { p: [0, 0.6, TR + 0.02] }).build(); }, c.clone().setY(1.6), v3(Math.sin(y) * 8, rand(6, 10), Math.cos(y) * 8), { yaw: y, spin: 4, life: 8, mass: 60 }); }
  fling(w, 'tower-roof', roof, c.clone().setY(3), v3(rand(-3, 3), 11, rand(-3, 3)), { spin: 3, life: 11, mass: 120 });
  for (let r = 1; r < 5; r++) w.after(r * 0.13, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + r; w.fx.burst(c.clone().add(v3(Math.cos(a) * r * 2, -0.3, Math.sin(a) * r * 2)), 'water', 12, 1.8, v3(Math.cos(a), 0.9, Math.sin(a))); } });
}
const waterTower: PropDef = {
  id: 'water_tower', name: 'Municipal Water Balloon', value: 3000, hp: 520, material: 'metal', mass: 9000, fixed: true, model: tower,
  colliders: [{ k: 'cyl', r: TR + 0.05, h: TH + 0.2, p: [0, LEGY + TH / 2 + 0.1, 0] }, { k: 'cyl', r: 1.0, h: 1, p: [0, LEGY + TH + 0.6, 0] }, { k: 'cyl', r: 2.4, h: 0.12, p: [0, LEGY + 0.08, 0] }, { k: 'cyl', r: 0.15, h: LEGY, p: [0, LEGY / 2, 0] },
    ...[0, 1, 2, 3].map((i): ColliderSpec => { const q = legAt(i, 0.5), a = i * 1.571 + 0.785, t = 0.133; return { k: 'box', half: [0.13, LEGY / 2, 0.13], p: q, rx: -t * Math.sin(a), rz: t * Math.cos(a) }; })],
  explosive: { style: 'water', radius: 11, damage: 240, force: 19 },
  onHit(p, h, w) {
    const l = toLocal(p, h.point), high = l.y > LEGY; if (p.state.doom !== undefined) return true;
    if (h.source === 'bullet' && high && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 9) { w.fx.jet(h.point, h.normal, 'water', 7); w.fx.burst(h.point, 'water', 8, 1, h.normal); w.audio.play('hit_water', { pos: h.point }); }
    if (h.source === 'bullet' && !high) { h.damage *= 1.8; w.audio.play('clank', { pos: h.point, gain: 0.7, pitch: 0.7 }); }
    if (doom(p, h, 1.3)) { const d = v3(h.dir.x, 0, h.dir.z); if (d.lengthSq() < 0.02) d.set(rand(-1, 1), 0, rand(-1, 1)); p.state.fall = d.normalize(); w.audio.play('break_metal', { pos: p.pos, pitch: 0.45, gain: 1.2 }); return true; }
  },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w) || !p.object) return; const k = 1 - p.state.doom / p.state.doomLen, f = p.state.fall as THREE.Vector3, a = k * k * 0.3 + Math.sin(k * 40) * 0.008;
    p.object.quaternion.setFromAxisAngle(_ax.set(f.z, 0, -f.x), a).multiply(p.quat); p.object.position.y = p.pos.y - k * k * 0.5;
    if (every(p, 'c', 0.22, dt)) { w.audio.play('clank', { pos: p.pos, pitch: rand(0.4, 0.7), gain: 1 }); w.shake(0.15); const at = world(p, rand(-2, 2), rand(1, 5), rand(-2, 2)); w.fx.burst(at, 'sparks', 8, 1); w.fx.burst(world(p, rand(-1.6, 1.6), LEGY, rand(-1.6, 1.6)), 'water', 14, 1); }
  },
  onDestroy(p, _h, w) {
    const f = (p.state.fall as THREE.Vector3 | undefined) ?? v3(rand(-1, 1), 0, rand(-1, 1)).normalize(); let done = false, t = 0;
    detach(p, w, 'tank', { vel: f.clone().multiplyScalar(3.4).setY(-1), spinV: v3(f.z * 0.5, 0, -f.x * 0.5), life: 4, mass: 5000, collider: { k: 'cyl', r: TR, h: TH }, onUpdate: (o, dt) => { t += dt; if (!done && (o.position.y < TR + 0.35 || t > 2.2)) { done = true; o.visible = false; const at = o.position.clone(); w.after(0, () => splash(w, at)); /* deferred: see buzz() in aircraft.ts */ } } });
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; toss(p, w, `tower-leg${i}`, () => leg(sc(), i).build(), { vel: v3(Math.cos(a) * 2, 1, Math.sin(a) * 2), spinV: v3(Math.sin(a) * 0.9, rand(-0.6, 0.6), -Math.cos(a) * 0.9), life: 9, mass: 150 }); }
    w.audio.play('break_metal', { pos: p.pos, pitch: 0.5, gain: 1.3 }); w.slowmo(0.6, 0.4); return true;
  },
};
const _ax = v3();

// ───────────────────────── transformer ─────────────────────────
const bushing = (s: Sculpt, x: number, z: number) => { for (let i = 0; i < 6; i++) s.lathe(['ceramic', '#8a3a1e'], [[0.05, 0], [0.12 - i * 0.008, 0.012], [0.1 - i * 0.008, 0.05], [0.05, 0.085]], { p: [x, 1.66 + i * 0.085, z] }, 14); return s.cyl(['gold', '#c47a3a'], 0.03, 0.03, 0.16, { p: [x, 2.23, z] }, 'y', 8).sphere(['gold', '#c47a3a'], 0.05, { p: [x, 2.32, z] }, 8); };
const trafo = () => {
  const s = sc(), g: Surf = ['paint', '#6f8f86'], g2: Surf = ['paint', '#557169'];
  s.box(['matte', '#9a968c'], 2.1, 0.18, 1.7, { p: [0, 0.09, 0] }).rbox(g, 1.3, 1.36, 0.94, 0.04, { p: [0, 0.88, 0] }).box(g2, 1.42, 0.08, 1.06, { p: [0, 1.6, 0] });
  for (const k of [1, -1]) { for (let i = 0; i < 8; i++) s.box(g2, 0.24, 1.02, 0.035, { p: [k * 0.79, 0.84, -0.38 + i * 0.108] }); s.cyl(g, 0.05, 0.05, 0.86, { p: [k * 0.84, 1.36, 0] }, 'z', 8).cyl(g, 0.05, 0.05, 0.86, { p: [k * 0.84, 0.33, 0] }, 'z', 8); }
  for (const x of [-0.42, 0, 0.42]) bushing(s, x, 0.2); s.cyl(g, 0.17, 0.17, 1.15, { p: [0, 1.93, -0.34] }, 'x', 18); for (const x of [-0.4, 0.4]) s.box(g2, 0.08, 0.24, 0.1, { p: [x, 1.72, -0.34] }); s.cyl(white, 0.11, 0.11, 0.04, { p: [0.6, 1.93, -0.34] }, 'x', 14);
  s.pipe(['rubber', '#17171a'], [[0.42, 2.34, 0.2], [0.75, 2.45, 0.2], [1.0, 1.8, 0.25], [1.0, 0.15, 0.3]], 0.03, 20, 7).pipe(['rubber', '#17171a'], [[-0.42, 2.34, 0.2], [-0.75, 2.45, 0.2], [-1.0, 1.8, 0.25], [-1.0, 0.15, 0.3]], 0.03, 20, 7);
  s.rbox(g2, 0.42, 0.6, 0.12, 0.02, { p: [0.34, 0.75, 0.52] }).box(['glow', '#7fe9ff'], 0.05, 0.05, 0.02, { p: [0.45, 0.95, 0.585] }).box(['glow', '#ff2a1a'], 0.05, 0.05, 0.02, { p: [0.36, 0.95, 0.585] });
  const bolt = (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = '#ffd21a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#17120f'; c.lineWidth = w * 0.05; c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); c.fillStyle = '#17120f'; c.beginPath(); for (const [x, y] of [[0.6, 0.1], [0.28, 0.42], [0.47, 0.44], [0.36, 0.72], [0.72, 0.36], [0.53, 0.34]] as const) c.lineTo(w * x, h * y); c.fill(); c.font = `900 ${h * 0.17}px Impact,sans-serif`; c.textAlign = 'center'; c.fillText('LICK ME', w / 2, h * 0.9); };
  return s.sign('', 0.46, 0.56, { draw: bolt, key: 'hv' }, { p: [-0.24, 0.98, 0.476] }).sign('', 0.46, 0.56, { draw: bolt, key: 'hv' }, { p: [0, 0.98, -0.476], r: [0, Math.PI, 0] }).build();
};
const transformer: PropDef = {
  id: 'transformer', name: 'Forbidden Snack Box', value: 650, hp: 130, material: 'electronics', mass: 1500, fixed: true, model: trafo,
  colliders: [{ k: 'box', half: [0.92, 0.72, 0.55], p: [0, 0.88, 0] }, { k: 'box', half: [0.6, 0.35, 0.4], p: [0, 1.95, 0] }, { k: 'box', half: [1.05, 0.09, 0.85], p: [0, 0.09, 0] }],
  explosive: { style: 'electric', radius: 7, damage: 170, force: 12 }, sound: 'break_electronics',
  onHit(p, h, w) { if (p.state.doom !== undefined) return true; p.state.live = 3; w.audio.play('zap', { pos: h.point, gain: 0.9, pitch: rand(0.8, 1.3) }); w.fx.burst(h.point, 'sparks', 14, 1.3, h.normal); if (doom(p, h, h.source === 'blast' ? 0.5 : 1)) return true; },
  onUpdate(p, dt, w) {
    const doomed = p.state.doom !== undefined; p.state.live = (p.state.live ?? 0) - dt;
    if (every(p, 'a', doomed ? 0.05 : p.state.live > 0 ? 0.22 : 2.6, dt)) { const i = Math.floor(rand(3)), top = world(p, (i - 1) * 0.42, 2.32, 0.2), k = doomed ? 2.2 : 0.5; arc(w, top, p.state.live > 0 || doomed ? top.clone().add(v3(rand(-k, k), rand(0, k), rand(-k, k))) : world(p, (((i + 1) % 3) - 1) * 0.42, 2.32, 0.2)); w.fx.light(top, 0x7fd8ff, doomed ? 14 : 5, 8, 0.07); if (p.state.live > 0 || doomed) w.audio.play('zap', { pos: top, gain: 0.5, pitch: rand(0.8, 1.6) }); }
    if (doomed) ticking(p, dt, w);
  },
  onDestroy(p, _h, w) {
    const hub = world(p, 0, 2, 0); let from = hub; const seen = new Set<Prop>();
    // chain lightning: hops to the nearest unzapped thing, seven times at most
    for (let i = 0; i < 7; i++) {
      const next = w.near(from, 7.5).filter((q) => q !== p && !seen.has(q) && q.def.counts !== false && q.center.distanceTo(hub) < 16).sort((a, b) => a.center.distanceToSquared(from) - b.center.distanceToSquared(from))[0]; if (!next) break; seen.add(next); const a = i % 3 === 0 ? hub : from, b = next.center.clone();
      w.after(0.06 + i * 0.09, () => { arc(w, a, b, 0x8fe0ff, 0.07, 0.2); w.fx.light(b, 0x7fd8ff, 12, 9, 0.12); w.audio.play('zap', { pos: b, gain: 0.8, pitch: 1.3 - i * 0.08 }); w.fx.burst(b, 'sparks', 14, 1.4); if (next.alive) { w.push(next, v3(0, Math.min(next.def.mass, 200) * 3, 0)); w.damage(next, { damage: 130, source: 'chain', point: b, incendiary: true }); } }); from = b;
    }
    if (seen.size >= 5) w.after(0.7, () => brag(w, hub, 'GRID FAILURE', 300));
    for (let i = 0; i < 8; i++) w.after(rand(0.6), () => arc(w, hub, hub.clone().add(v3(rand(-4, 4), rand(-1.5, 3.5), rand(-4, 4)))));
    boom(w, p.center, 7, 170, 12, 'electric'); w.audio.play('break_electronics', { pos: p.center, gain: 1.2, pitch: 0.7 });
    toss(p, w, 'trafo', trafo, { vel: v3(rand(-1, 1), 7, rand(-1, 1)), spin: 2.5, burnt: true, burning: true, life: 12, mass: 500 });
    for (const x of [-0.42, 0.42]) toss(p, w, 'bushing', () => bushing(sc(), 0, 0.2).build(), { at: [x, 0, 0], up: 13, out: 4, spin: 12, trail: 'smoke', life: 7, mass: 8 });
    toss(p, w, 'fins', () => { const s = sc(); for (let i = 0; i < 6; i++) s.box(['paint', '#557169'], 0.24, 1.0, 0.035, { p: [0.79, 0.84, -0.3 + i * 0.108] }); return s.build(); }, { up: 6, out: 7, life: 8, mass: 30 }); smoulder(w, p.center, 5, 1.1); return true;
  },
};

// ───────────────────────── porta potty ─────────────────────────
const door = () => { const s = sc('door'); s.rbox(['polymer', '#2f8fe8'], 0.86, 1.86, 0.05, 0.02, { p: [0.43, 0.97, 0] }).box(['polymer', '#2478c8'], 0.6, 0.6, 0.02, { p: [0.43, 0.62, 0.027] }).box(['polymer', '#2478c8'], 0.6, 0.34, 0.02, { p: [0.43, 1.72, 0.027] }).cyl(steel, 0.03, 0.03, 0.05, { p: [0.77, 1.0, 0.04] }, 'z', 10).box(['glow', '#ff3a2a'], 0.12, 0.05, 0.02, { p: [0.72, 1.14, 0.03] }); for (let i = 0; i < 4; i++) s.box(black, 0.5, 0.02, 0.01, { p: [0.43, 1.63 + i * 0.06, 0.04] }); return s.sign('ROYAL\nFLUSH', 0.6, 0.34, { bg: '#fff', fg: '#1b62b0', border: '#1b62b0' }, { p: [0.43, 1.32, 0.029] }).build(); };
const potty = () => {
  const s = sc(), b: Surf = ['polymer', '#2f8fe8'], b2: Surf = ['polymer', '#2478c8'];
  s.box(dark, 1.16, 0.1, 1.16, { p: [0, 0.07, 0] }).rbox(b, 0.06, 2.0, 1.06, 0.02, { p: [-0.52, 1.1, 0] }).rbox(b, 0.06, 2.0, 1.06, 0.02, { p: [0.52, 1.1, 0] }).rbox(b, 1.06, 2.0, 0.06, 0.02, { p: [0, 1.1, -0.52] });
  for (const k of [1, -1]) { for (let i = 0; i < 4; i++) s.box(b2, 0.03, 1.8, 0.1, { p: [k * 0.55, 1.1, -0.36 + i * 0.24] }); s.box(b2, 0.1, 2.0, 0.08, { p: [k * 0.48, 1.1, 0.51] }); for (let i = 0; i < 3; i++) s.box(black, 0.02, 0.025, 0.7, { p: [k * 0.565, 1.86 + i * 0.06, 0] }); } for (let i = 0; i < 4; i++) s.box(b2, 0.1, 1.8, 0.03, { p: [-0.36 + i * 0.24, 1.1, -0.55] }); s.box(b2, 1.0, 0.1, 0.08, { p: [0, 2.05, 0.51] });
  hull(s, white, [[-0.62, 2.1], [0.62, 2.1], [0.6, 2.2], [0.3, 2.34], [-0.3, 2.34], [-0.6, 2.2]], 1.24, 0.03, (v) => { if (v.y > 2.25) v.x *= 0.75; });
  s.cyl(white, 0.05, 0.05, 0.6, { p: [-0.38, 2.45, -0.36] }, 'y', 10).cone(white, 0.09, 0.08, { p: [-0.38, 2.79, -0.36] }, 'y', 10);
  // the throne
  s.box(['polymer', '#dfe6ea'], 0.94, 0.5, 0.42, { p: [0, 0.37, -0.28] }).torus(['ceramic', '#fff'], 0.15, 0.035, { p: [0, 0.64, -0.24], r: [1.571, 0, 0] }).cyl(black, 0.13, 0.13, 0.02, { p: [0, 0.63, -0.24] }, 'y', 14).cyl(['paint', '#fff'], 0.06, 0.06, 0.1, { p: [0.42, 0.85, -0.1] }, 'x', 12);
  return s.add(door(), { p: [-0.43, 0.12, 0.52] }).build();
};
const portaPotty: PropDef = {
  id: 'porta_potty', name: 'Royal Flush', value: 300, hp: 70, material: 'plastic', mass: 80, model: potty, colliders: [{ k: 'box', half: [0.57, 1.14, 0.57], p: [0, 1.16, 0] }],
  explosive: { style: 'water', radius: 4, damage: 50, force: 10 }, shatter: { colors: [0x2f8fe8, 0x2478c8, 0xf6f5ef], count: 26, power: 1.4 }, bursts: [['water', 40], ['paper', 24]], sound: 'splash',
  onHit(p, h, w) {
    if (p.state.doom !== undefined) { if (h.source === 'impact' && p.state.doom < p.state.doomLen - 1) w.destroy(p, { source: 'chain' }); return h.source !== 'bullet'; }
    if (h.source === 'bullet') { w.audio.play('hit_plastic', { pos: h.point }); w.fx.jet(h.point, h.normal, 'water', 1.2); }
    if (doom(p, h, 3.4)) { w.audio.play('splash', { pos: p.pos, gain: 1.3, pitch: 0.7 }); w.audio.play('whoosh', { pos: p.pos, gain: 1.2, pitch: 0.6 }); w.fx.burst(p.pos.clone().setY(p.pos.y + 0.2), 'water', 40, 2); return true; }
  },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return; const t = p.state.doomLen - p.state.doom, d = p.object?.getObjectByName('door'); if (d) d.rotation.y = -Math.min(1, t * 4) * (1.5 + Math.sin(t * 19) * 0.5);
    if (t < 1.15) {
      w.push(p, v3(rand(-1, 1), 24, rand(-1, 1)).multiplyScalar(p.def.mass * dt), world(p, rand(-0.05, 0.05), 1.5, rand(-0.05, 0.05))); const at = world(p, 0, 0, 0), e = v3(0, -1, 0).applyQuaternion(p.quat);
      if (every(p, 'g', 0.03, dt)) { w.fx.burst(at, 'water', 7, 1.9, e); w.fx.smoke(at, e.multiplyScalar(6), 0.7, 0x3fa9ff, 1.1); } if (every(p, 'n', 0.3, dt)) w.audio.play('splash', { pos: at, gain: 0.7, pitch: rand(0.9, 1.4) });
    } else if (every(p, 'n', 0.1, dt)) w.fx.burst(p.pos, 'water', 3, 0.7);
    if (every(p, 'tp', 0.25, dt)) w.fx.burst(p.center, 'paper', 3, 1);
  },
  onDestroy(p, _h, w) { if (p.pos.y > 5) brag(w, p.center, 'ROYAL FLUSH', 250); toss(p, w, 'potty-door', () => { const d = door(); d.rotation.y = 0; return sc().add(d).build(); }, { at: [-0.43, 0.12, 0.52], up: 7, out: 6, life: 8, mass: 8 }); toss(p, w, 'potty-roof', () => { const s = sc(); hull(s, white, [[-0.62, 2.1], [0.62, 2.1], [0.6, 2.2], [0.3, 2.34], [-0.3, 2.34], [-0.6, 2.2]], 1.24, 0.03); return s.build(); }, { up: 10, out: 2, life: 8, mass: 8 }); toss(p, w, 'potty-seat', () => sc().torus(['ceramic', '#fff'], 0.17, 0.035, { p: [0, 0.9, 0], r: [1.571, 0, 0] }).build(), { up: 12, out: 2, spin: 16, life: 8, mass: 2 }); },
};

// ───────────────────────── ice machine ─────────────────────────
const ICE: Surf = ['glass', '#c9f1ff'];
const cube = () => sc().rbox(['ceramic', '#d8f5ff'], 0.2, 0.2, 0.2, 0.04).build();
const ice: PropDef = {
  id: 'ice_machine', name: 'Cool Story', value: 260, hp: 80, material: 'metal', mass: 180, sound: 'glass_rain',
  model: () => {
    const s = sc(), b: Surf = ['paint', '#1f8fe0']; s.box(dark, 1.5, 0.1, 0.76, { p: [0, 0.05, 0] }).rbox(white, 1.56, 1.5, 0.8, 0.04, { p: [0, 0.84, 0] }).rbox(b, 1.62, 0.46, 0.88, 0.05, { p: [0, 1.78, 0.02] });
    for (const k of [1, -1]) { s.rbox(white, 0.72, 1.24, 0.06, 0.02, { p: [k * 0.38, 0.88, 0.42] }).box(['chrome', '#dfe4e8'], 0.03, 0.4, 0.05, { p: [k * 0.08, 0.95, 0.475] }).box(black, 0.6, 0.62, 0.01, { p: [k * 0.4, 1.12, 0.452] }).box(ICE, 0.6, 0.62, 0.012, { p: [k * 0.4, 1.12, 0.462] }); for (let i = 0; i < 9; i++) s.rbox(['ceramic', i % 2 ? '#d8f5ff' : '#a8e2fb'], 0.15, 0.15, 0.03, 0.02, { p: [k * 0.4 + ((i % 3) - 1) * 0.18, 0.92 + Math.floor(i / 3) * 0.17, 0.45], r: [0, 0, (i * 7) % 3 - 1] }, 1); s.sign('BRAIN FREEZE', 0.62, 0.14, { bg: '#e3230f', fg: '#fff' }, { p: [k * 0.4, 0.62, 0.453] }); }
    s.sign('ICE', 1.4, 0.42, { bg: '#1f8fe0', fg: '#fff', draw: (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 12; i++) { g.lineTo(((i + 0.5) / 13) * w, h * (i % 2 ? 0.1 : 0.3)); g.lineTo(((i + 1) / 13) * w, h * 0.08); } g.lineTo(w, 0); g.fill(); }, key: 'ice' }, { p: [0, 1.79, 0.466] }, true);
    for (let i = 0; i < 9; i++) s.cone(['ceramic', '#eafaff'], 0.035, 0.12 + (i % 3) * 0.05, { p: [-0.7 + i * 0.175, 1.52 - (i % 3) * 0.025, 0.45], r: [Math.PI, 0, 0] }, 'y', 6); for (let i = 0; i < 5; i++) s.sphere(['matte', '#fbfeff'], 0.2, { p: [-0.6 + i * 0.3, 2.0, 0.05], s: [1.1, 0.28, 1.5] }, 10); return s.build();
  },
  colliders: [{ k: 'box', half: [0.78, 1.0, 0.41], p: [0, 1.0, 0] }], explosive: { style: 'water', radius: 3.6, damage: 45, force: 9 }, shatter: { colors: [0xf6f5ef, 0x1f8fe0], count: 16 }, bursts: [['steam', 24]],
  onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) { w.fx.shatter({ center: h.point.clone().addScaledVector(h.normal, 0.15), size: v3(0.3, 0.3, 0.3), material: 'glass', colors: [0xd8f5ff, 0xa8e2fb], count: 8, power: 0.8 }); w.fx.jet(h.point, h.normal, 'gas', 0.5); } },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); w.fx.shatter({ center: c, size: v3(1.4, 1.4, 0.7), quat: p.quat.clone(), material: 'glass', colors: [0xd8f5ff, 0xa8e2fb, 0xffffff], count: 60, from: c.clone().setY(c.y - 0.6), power: 2 });
    for (let i = 0; i < 8; i++) toss(p, w, 'icecube', cube, { at: [rand(-0.5, 0.5), rand(0.5, 1.6), rand(-0.2, 0.3)], up: 9, out: 6, spin: 12, life: rand(5, 8), mass: 3 });
    toss(p, w, 'ice-top', () => sc().rbox(['paint', '#1f8fe0'], 1.62, 0.46, 0.88, 0.05, { p: [0, 1.78, 0] }).sign('ICE', 1.4, 0.42, { bg: '#1f8fe0', fg: '#fff' }, { p: [0, 1.79, 0.446] }).build(), { up: 9, out: 2, spin: 5, life: 8, mass: 25 }); w.after(0.2, () => puff(w, c, 1, 'water'));
  },
};
export const UTILITY: PropDef[] = [waterTower, transformer, portaPotty, ice];
