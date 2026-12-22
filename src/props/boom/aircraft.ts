import type * as THREE from 'three';
import type { PropDef, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { boom, detach, every, hull, popcorn, puff, sc, smoulder, strut, toLocal, toss, v3, world } from './kit';
import { shatterGlass } from './cars';

const dark: Surf = ['gunmetal', '#2b2d31'], black: Surf = ['matte', '#121214'], steel: Surf = ['steel', '#a9afb6'], glass: Surf = ['glass', '#4f93b5'];
const SKIN: [string, string][] = [['#4f7f3c', '#ffc414'], ['#f4f2ea', '#e3230f']];

const nose = (v: THREE.Vector3) => { const f = Math.max(0, v.z - 1.1) / 1.6, r = Math.max(0, -1.2 - v.z) / 1.3; v.x *= (1 - f * f * 0.5) * (1 - r * 0.62) * (1 - Math.max(0, v.y - 1.75) * 0.3) * (1 - Math.max(0, 0.95 - v.y) * 0.5); };
function fuselage(s: Sculpt, v: number, live: boolean) {
  const [a, b] = SKIN[v]!, c: Surf = ['paint', a], t: Surf = ['paint', b];
  hull(s, c, [[-2.5, 1.75], [-1.4, 0.72], [-0.9, 0.55], [2.0, 0.55], [2.55, 0.78], [2.72, 1.08], [2.45, 1.32], [1.35, 1.36], [1.0, 2.2], [0.4, 2.32], [-1.3, 2.32], [-2.5, 2.1]], 1.9, 0.08, nose);
  s.box(black, 1.6, 0.05, 0.9, { p: [0, 1.36, 1.65] });
  if (live) hull(s, glass, [[2.42, 1.3], [1.95, 1.8], [1.35, 2.16], [0.95, 2.2], [1.2, 1.34]], 1.78, 0.03, nose);
  for (const k of [1, -1]) {
    strut(s, c, [k * 0.7, 1.32, 2.3], [k * 0.68, 2.14, 1.25], 0.06); s.box(t, 0.025, 0.13, 2.7, { p: [k * 0.945, 1.02, -0.05] });
    s.box(black, 0.03, 0.88, 1.15, { p: [k * 0.925, 1.55, -0.25] }).box(['glass', '#9fd4e6'], 0.02, 0.5, 0.42, { p: [k * 0.945, 1.72, -0.98] }).box(black, 0.015, 0.56, 0.48, { p: [k * 0.925, 1.72, -0.98] });
    s.box(['matte', '#8a7a4e'], 0.3, 0.09, 0.9, { p: [k * 0.72, 1.18, -0.3] }).box(['matte', '#8a7a4e'], 0.08, 0.5, 0.9, { p: [k * 0.6, 1.45, -0.3] });
  }
  strut(s, c, [0, 1.32, 2.42], [0, 2.18, 1.2], 0.05);
  for (const x of [-0.36, 0.36]) s.rbox(['matte', '#7d4a30'], 0.42, 0.55, 0.12, 0.04, { p: [x, 1.6, 0.98], r: [-0.12, 0, 0] });
  // engine deck and exhaust
  hull(s, c, [[0.55, 2.28], [0.35, 2.62], [-0.9, 2.7], [-1.7, 2.45], [-1.9, 2.2]], 0.95, 0.06); s.cyl(dark, 0.16, 0.2, 0.42, { p: [0, 2.52, -1.72], r: [0.3, 0, 0] }, 'z', 14).cyl(black, 0.13, 0.13, 0.3, { p: [0, 2.49, -1.82], r: [0.3, 0, 0] }, 'z', 12);
  for (const k of [1, -1]) s.box(black, 0.03, 0.2, 0.5, { p: [k * 0.47, 2.45, 0.05] });
  s.cyl(dark, 0.1, 0.16, 0.55, { p: [0, 2.85, -0.25] }, 'y', 12);
}
function tailBoom(s: Sculpt, v: number) {
  const [a, b] = SKIN[v]!, c: Surf = ['paint', a], t: Surf = ['paint', b];
  s.cyl(c, 0.13, 0.36, 3.7, { p: [0, 1.98, -4.1], r: [Math.PI - 0.05, 0, 0] }, 'z', 14); hull(s, c, [[-5.45, 1.85], [-5.95, 1.9], [-6.75, 3.15], [-6.35, 3.2]], 0.13, 0.02); s.box(t, 0.14, 0.22, 0.5, { p: [0, 3.0, -6.48], r: [-0.15, 0, 0] });
  s.box(c, 1.7, 0.05, 0.42, { p: [0, 2.0, -5.0] }).cyl(t, 0.2, 0.225, 0.3, { p: [0, 2.03, -4.6], r: [Math.PI, 0, 0] }, 'z', 14); for (const k of [1, -1]) s.box(t, 0.04, 0.26, 0.46, { p: [k * 0.85, 2.02, -5.0] });
  s.pipe(dark, [[0, 1.85, -5.6], [0, 1.55, -5.9], [0, 1.5, -6.2]], 0.025, 8, 5);
}
const tailRotor = (name = 'tailrotor') => { const s = sc(name); s.cyl(dark, 0.07, 0.07, 0.2, undefined, 'x', 10); for (let i = 0; i < 2; i++) s.box(i ? ['paint', '#ffc414'] : dark, 0.02, 1.5, 0.11, { p: [0.07, 0, 0], r: [i * 1.571, 0, 0] }); return s.build(); };
const rotor = () => {
  const s = sc('rotor'); s.cyl(steel, 0.15, 0.2, 0.18, undefined, 'y', 14).cyl(dark, 0.09, 0.09, 0.3, { p: [0, 0.1, 0] }, 'y', 10);
  for (let i = 0; i < 4; i++) { const a = i * 1.571, c = Math.cos(a), n = Math.sin(a); s.box(dark, 3.9, 0.035, 0.26, { p: [c * 2.2, 0.03, -n * 2.2], r: [0.05, a, 0] }).box(['paint', '#ffc414'], 0.32, 0.04, 0.265, { p: [c * 4.0, 0.03, -n * 4.0], r: [0.05, a, 0] }).box(steel, 0.55, 0.06, 0.12, { p: [c * 0.35, 0.03, -n * 0.35], r: [0, a, 0] }); } return s.build();
};
const model = (v: number) => {
  const s = sc(); fuselage(s, v, true); tailBoom(s, v);
  for (const k of [1, -1]) {
    s.pipe(dark, [[k * 1.05, 0.05, -1.6], [k * 1.05, 0.05, 1.5], [k * 1.05, 0.12, 1.95], [k * 1.05, 0.3, 2.15]], 0.05, 18, 8); for (const z of [-0.95, 1.05]) s.pipe(dark, [[k * 1.05, 0.06, z], [k * 0.85, 0.4, z], [k * 0.5, 0.62, z]], 0.04, 8, 7);
    if (v === 0) { // rocket pods and a shark that has opinions
      s.box(dark, 0.7, 0.07, 0.24, { p: [k * 1.15, 1.0, 0.2] }).cyl(['paint', '#426626'], 0.2, 0.2, 1.15, { p: [k * 1.45, 0.92, 0.25] }, 'z', 16); for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i === 6 ? 0 : 0.12; s.cyl(i % 2 ? ['paint', '#e3230f'] : black, 0.045, 0.045, 0.06, { p: [k * 1.45 + Math.cos(a) * r, 0.92 + Math.sin(a) * r, 0.82] }, 'z', 8); }
      s.sign('', 0.95, 0.5, { bg: 'transparent', key: `shark${k}`, draw: (g, w, h) => shark(g, w, h, k) }, { p: [k * 0.89, 0.98, 1.9], r: [-0.04, k * (Math.PI / 2 - 0.3), 0] });
    } else s.sign('NEWS 9', 1.35, 0.4, { bg: '#e3230f', fg: '#fff' }, { p: [k * 0.35, 2.0, -3.1], r: [0, k * (Math.PI / 2 + 0.06), 0] });
    s.sphere(['glow', k > 0 ? '#37ff5a' : '#ff2a1a'], 0.05, { p: [k * 0.98, 0.72, 0.6] }, 8);
  }
  s.sphere(['glow', '#fff3cf'], 0.13, { p: [0, 0.66, 2.35], s: [1, 0.8, 1] }, 10).pipe(steel, [[0.3, 1.15, 2.6], [0.3, 1.18, 3.1]], 0.015, 2, 5);
  return s.add(rotor(), { p: [0, 3.14, -0.25] }).add(tailRotor(), { p: [0.12, 2.95, -6.42] }).build();
};
function shark(g: CanvasRenderingContext2D, w: number, h: number, k: number) {
  g.save(); if (k > 0) { g.translate(w, 0); g.scale(-1, 1); } // nose is at x=0
  g.fillStyle = '#c4170c'; g.beginPath(); g.moveTo(w * 0.02, h * 0.45); g.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.93, h * 0.12); g.quadraticCurveTo(w * 0.7, h * 0.95, w * 0.05, h * 0.86); g.closePath(); g.fill(); g.lineWidth = 7; g.strokeStyle = '#17120f'; g.stroke(); g.fillStyle = '#fff';
  for (let i = 0; i < 9; i++) { const t = i / 9, x = w * (0.06 + t * 0.78), y = h * (0.47 - t * t * 0.27); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.08, y - h * 0.03 * t * 2); g.lineTo(x + w * 0.045, y + h * 0.2); g.fill(); const y2 = h * (0.86 - t * t * 0.42); g.beginPath(); g.moveTo(x, y2); g.lineTo(x + w * 0.08, y2 - h * 0.05); g.lineTo(x + w * 0.035, y2 - h * 0.17); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w * 0.4, h * 0.2, w * 0.075, h * 0.12, -0.3, 0, 7); g.fill(); g.fillStyle = '#17120f'; g.beginPath(); g.arc(w * 0.38, h * 0.22, h * 0.055, 0, 7); g.fill(); g.lineWidth = 9; g.beginPath(); g.moveTo(w * 0.28, h * 0.14); g.lineTo(w * 0.5, h * 0.03); g.stroke(); g.restore();
}
/** Loose rotor: a very large circular saw with no guard. */
function buzz(w: WorldApi) { let t = 0, live = 3.2; return (o: THREE.Object3D, dt: number) => { live -= dt; if (live < 0 || (t -= dt) > 0) return; t = 0.14; const at = o.position.clone(); w.after(0, () => { for (const q of w.near(at, 2.6)) w.damage(q, { damage: 70, source: 'chain', point: at }); }); /* deferred: a kill here can evict debris the world is still iterating */ if (o.position.y < 2.2) { w.fx.burst(o.position, 'sparks', 8, 1.6); w.audio.play('clank', { pos: o.position, gain: 0.6, pitch: rand(1, 1.6) }); } }; }
const helicopter: PropDef = {
  id: 'helicopter', name: 'Grounded Helicopter', value: 3500, hp: 700, material: 'metal', mass: 2600, burns: true, variants: 2, model,
  colliders: [{ k: 'box', half: [0.92, 0.9, 2.3], p: [0, 1.45, 0.2] }, { k: 'box', half: [0.4, 0.3, 1], p: [0, 2.5, -0.6] }, { k: 'box', half: [0.25, 0.28, 2], p: [0, 2, -4.3] }, { k: 'box', half: [0.1, 0.6, 0.5], p: [0, 2.6, -6.2] }, { k: 'box', half: [1.1, 0.28, 1.8], p: [0, 0.28, 0] }],
  explosive: { style: 'fuel', radius: 10, damage: 500, force: 15 },
  onHit(p, h, w) {
    if (h.damage < 2) return; p.state.rpm ??= 1; if (h.source === 'bullet' && toLocal(p, h.point).z > 0.9 && toLocal(p, h.point).y > 1.2) shatterGlass(p, w, [0, 1.7, 1.6], [1.5, 0.8, 1], h.point);
    if (!p.state.woke) { p.state.woke = true; w.audio.play('servo', { pos: p.center, gain: 1, pitch: 0.6 }); }
  },
  onUpdate(p, dt, w) {
    const r = p.object?.getObjectByName('rotor'), t = p.object?.getObjectByName('tailrotor'); if (!r || !t) return;
    const hurt = 1 - p.hp / p.def.hp, target = p.state.woke ? 4 + hurt * 22 : 0.35; p.state.rpm = (p.state.rpm ?? 0.35) + (target - (p.state.rpm ?? 0.35)) * Math.min(1, dt * 1.2);
    r.rotation.y += p.state.rpm * dt; t.rotation.x += p.state.rpm * 2.3 * dt; r.rotation.z = Math.sin(w.time * 17) * 0.05 * hurt;
    if (hurt > 0.3 && every(p, 's', 0.13, dt)) w.fx.smoke(world(p, 0, 2.6, -1.9), v3(rand(-0.3, 0.3), 1.2, 0).add(v3(0, 0, -1.5).applyQuaternion(p.quat)), 0.7, 0x1f1c1b, 1.8);
    if (hurt > 0.45 && every(p, 'z', 0.3, dt)) { const at = world(p, rand(-0.4, 0.4), 2.5, rand(-1.5, 0.3)); w.fx.burst(at, 'sparks', 6, 1); w.audio.play('zap', { pos: at, gain: 0.4 }); }
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), v = p.variant, side = v3(Math.random() < 0.5 ? 1 : -1, 0, 0).applyQuaternion(p.quat);
    boom(w, world(p, 0, 1.6, 0), 10, 500, 15); w.slowmo(0.7, 0.3); w.audio.play('break_metal', { pos: c, gain: 1.2, pitch: 0.6 }); shatterGlass(p, w, [0, 1.7, 1.6], [1.5, 0.8, 1]);
    detach(p, w, 'rotor', { vel: side.multiplyScalar(5).setY(10), spinV: v3(1.2, 30, -0.8), trail: 'smoke', life: 10, mass: 120, onUpdate: buzz(w) });
    detach(p, w, 'tailrotor', { up: 12, out: 7, spinV: v3(26, 3, 2), trail: 'fire', life: 7, mass: 12 });
    toss(p, w, `heli-tail-${v}`, () => { const s = sc(); tailBoom(s, v); return s.build(); }, { vel: v3(rand(-3, 3), 7, -5).applyQuaternion(p.quat), spinV: v3(rand(-1.5, 1.5), rand(3, 5), 0.5), trail: 'smoke', burning: true, life: 12, mass: 250 });
    toss(p, w, `heli-husk-${v}`, () => { const s = sc(); fuselage(s, v, false); return s.build(); }, { vel: v3(rand(-1, 1), 5, rand(-1, 1)), spinV: v3(rand(-1, 1), 1.6, rand(-1.4, 1.4)), burnt: true, burning: true, life: 14, mass: 1400 });
    toss(p, w, 'heli-skid', () => sc().pipe(dark, [[1.05, 0.05, -1.6], [1.05, 0.05, 1.5], [1.05, 0.3, 2.15]], 0.05, 14, 7).build(), { up: 6, out: 7, life: 8, mass: 30 });
    if (v === 0) popcorn(w, c, 14, 1.6, 20); w.after(0.7, () => puff(w, c, 3, 'fuel')); w.after(1.3, () => puff(w, c, 2, 'fuel')); smoulder(w, c, 7, 1.8); return true;
  },
};

// ───────────────────────── radar ─────────────────────────
const dishHead = () => {
  const s = sc('dish'), W: Surf = ['paint', '#f4f2ea'], O: Surf = ['paint', '#ff6a13'];
  s.cyl(dark, 0.3, 0.34, 0.2, { p: [0, 0, 0] }, 'y', 16).box(O, 0.5, 0.75, 0.42, { p: [0, 0.4, -0.05] }); const T = { p: [0, 0.95, 0.35] as const, r: [Math.PI / 2 - 0.42, 0, 0] as const };
  const prof: [number, number][] = [], inner: [number, number][] = []; for (let i = 0; i <= 8; i++) { const r = (i / 8) * 1.6; prof.push([r, 0.2 * r * r - 0.03]); inner.push([1.6 - r, 0.2 * (1.6 - r) ** 2 + 0.02]); }
  s.lathe(W, [...prof, ...inner], T, 28).torus(O, 1.6, 0.045, { p: [0, 0.95 + Math.sin(0.42) * 0.512, 0.35 + Math.cos(0.42) * 0.512], r: [-0.42, 0, 0] }, 6.283, 32);
  const f = (x: number, y: number, z: number) => [x, 0.95 + y * Math.cos(0.42) + z * Math.sin(0.42), 0.35 - y * Math.sin(0.42) + z * Math.cos(0.42)] as const, tip = f(0, 0, 1.3);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; strut(s, dark, f(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.42), tip, 0.035); } s.cyl(O, 0.09, 0.13, 0.22, { p: tip, r: [Math.PI / 2 - 0.42, 0, 0] }, 'y', 12).sphere(['glow', '#ff2a1a'], 0.06, { p: f(0, 0, 1.46) }, 8);
  for (let i = 0; i < 8; i++) { const a = i * 0.785; strut(s, ['paint', '#c9c6bb'], f(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.0), f(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.39), 0.045, 0.06); }
  return s.rbox(dark, 0.5, 0.4, 0.5, 0.04, { p: [0, 0.75, -0.42] }).build();
};
const mast = (live: boolean) => {
  const s = sc(), O: Surf = ['paint', '#ff6a13'], W: Surf = ['paint', '#f4f2ea'];
  if (live) { s.box(['matte', '#9a968c'], 2.4, 0.2, 2.4, { p: [0, 0.1, 0] }).rbox(['paint', '#4f7f3c'], 1.0, 1.1, 0.6, 0.04, { p: [0, 0.75, 0.75] }).box(black, 0.7, 0.4, 0.02, { p: [0, 0.95, 1.06] }); s.sign('BEEP?', 0.6, 0.3, { bg: '#08180e', fg: '#5dff9a' }, { p: [0, 0.95, 1.075] }, true); for (let i = 0; i < 4; i++) s.box(['glow', ['#ff2a1a', '#ffc414', '#5dff9a', '#5db8ff'][i]!], 0.06, 0.04, 0.02, { p: [-0.2 + i * 0.13, 0.62, 1.055] }); }
  const y0 = 0.2, y1 = 3.4, at = (k: number, i: number) => { const r = 0.75 - k * 0.45, a = i * 1.571 + 0.785; return [Math.cos(a) * r, y0 + (y1 - y0) * k, Math.sin(a) * r] as const; };
  for (let l = 0; l < 4; l++) for (let i = 0; i < 4; i++) { const c = l % 2 ? W : O; strut(s, c, at(l / 4, i), at((l + 1) / 4, i), 0.085); strut(s, c, at(l / 4, i), at((l + 1) / 4, i + 1), 0.045); strut(s, c, at((l + 1) / 4, i), at((l + 1) / 4, i + 1), 0.055); }
  return s.cyl(dark, 0.36, 0.36, 0.14, { p: [0, 3.45, 0] }, 'y', 18);
};
const DY = 3.62;
const radar: PropDef = {
  id: 'radar_dish', name: 'Nosy Dish', value: 1200, hp: 260, material: 'metal', mass: 1200, fixed: true, model: () => mast(true).add(dishHead(), { p: [0, DY, 0] }).build(),
  colliders: [{ k: 'box', half: [0.5, 1.7, 0.5], p: [0, 1.75, 0] }, { k: 'cyl', r: 1.45, h: 1.7, p: [0, DY + 1.05, 0] }, { k: 'box', half: [1.2, 0.1, 1.2], p: [0, 0.1, 0] }, { k: 'box', half: [0.5, 0.6, 0.35], p: [0, 0.75, 0.75] }],
  onHit(p, h, w) { p.state.kick = 9; if (h.source === 'bullet') { w.fx.burst(h.point, 'sparks', 8, 1, h.normal); w.audio.play('bell', { pos: h.point, gain: 0.5, pitch: 1.5 }); } },
  onUpdate(p, dt, w) { const d = p.object?.getObjectByName('dish'); if (!d) return; const hurt = 1 - p.hp / p.def.hp; p.state.kick = Math.max(0, (p.state.kick ?? 0) - dt * 6); d.rotation.y += dt * (0.9 + p.state.kick); d.rotation.z = Math.sin(w.time * 9) * 0.12 * hurt; if (hurt > 0.4 && every(p, 'z', 0.3, dt)) w.fx.burst(world(p, 0, DY, 0), 'sparks', 6, 1.1); },
  onDestroy(p, h, w) {
    const f = v3(h.dir.x, 0, h.dir.z); if (f.lengthSq() < 0.02) f.set(rand(-1, 1), 0, rand(-1, 1)); f.normalize(); const top = world(p, 0, DY, 0);
    w.fx.explosion(top, 'electric', 3); w.audio.play('boom_small', { pos: top }); w.audio.play('zap', { pos: top, gain: 1.2 }); w.audio.play('break_metal', { pos: top, pitch: 0.6, gain: 1.1 });
    detach(p, w, 'dish', { vel: f.clone().multiplyScalar(3.5).setY(5), spinV: v3(f.z * 2.4, 6, -f.x * 2.4), trail: 'smoke', life: 13, mass: 200 });
    toss(p, w, 'radar-mast', () => mast(false).build(), { vel: f.clone().multiplyScalar(1.7).setY(0.6), spinV: v3(f.z * 0.9, 0, -f.x * 0.9), life: 13, mass: 300 });
    w.after(0.25, () => boom(w, world(p, 0, 0.8, 0.7), 4, 90, 7, 'electric')); const land = p.pos.clone().addScaledVector(f, 4); w.after(1, () => { w.fx.burst(land, 'dust', 24, 1.8); w.shake(0.3); w.audio.play('bell', { pos: land, gain: 1, pitch: 0.4 }); });
    smoulder(w, p.pos, 4, 0.8); return true;
  },
};
export const AIRCRAFT: PropDef[] = [helicopter, radar];
