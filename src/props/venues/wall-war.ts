import * as THREE from 'three';
import type { ColliderSpec, HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import { rand } from '../../core/math';
import { boom, brag, doom, every, fling, lob, sc, strut, ticking, toss, v3, wheel, world } from '../boom/kit';
import { front, smash } from '../smash/util';
import { below, BRONZE, drive, flatDir, GOLD, IRON, lands, PALE, RED, ROPE, TIMBER, TIMBER2, YEL } from './wall-kit';

/** The defences. Decommissioned, all of them, on paper. */
const box = (x: number, y: number, z: number, px = 0, py = y, pz = 0): ColliderSpec => ({ k: 'box', half: [x, y, z], p: [px, py, pz] });
const act = (w: WorldApi) => (w as WorldApi & { act?: number }).act ?? 1;

// ───────── DISPLAY ONLY ─────────
/** Axle, long end, short end; how far round it stands loaded, lets go, and stops. */
const AXLE = 4.2, LONG = 4.2, SHORT = 1.7, SET = -2.47, GO = -0.32, STOP = 0.42, FALL = 12, AIR = 2.2;
/** Where it has been aimed since the fair opened. */
export const LANDING = [2.5, 6, -18] as const;
function trebuchet() {
  const s = sc(); for (const x of [-0.98, 0.98]) { s.box(TIMBER, 0.26, 0.3, 5.2, { p: [x, 0.2, 0] }); strut(s, TIMBER, [x, 0.3, -1.7], [x, AXLE + 0.1, -0.08], 0.22); strut(s, TIMBER, [x, 0.3, 1.7], [x, AXLE + 0.1, 0.08], 0.22); s.box(TIMBER2, 0.2, 0.18, 2.1, { p: [x, 1.9, 0] }).box(IRON, 0.32, 0.42, 0.4, { p: [x, AXLE, 0] }); for (const z of [-1.7, 1.7]) s.box(IRON, 0.31, 0.12, 0.44, { p: [x, 0.42, z] }); }
  for (const z of [-2.4, -1.2, 1.3, 2.4]) s.box(TIMBER2, 2.2, 0.22, 0.26, { p: [0, 0.22, z] }); s.box(TIMBER2, 1.7, 0.16, 0.16, { p: [0, 1.9, -0.95] }).cyl(IRON, 0.09, 0.09, 2.3, { p: [0, AXLE, 0] }, 'x', 8).cyl(IRON, 0.3, 0.3, 1.5, { p: [0, 1, -1.35] }, 'x', 10); for (const x of [-0.78, 0.78]) s.cyl(TIMBER, 0.5, 0.5, 0.08, { p: [x, 1, -1.35] }, 'x', 8);
  s.box(TIMBER, 2.3, 0.62, 0.06, { p: [0, 0.92, 2.0] }).sign('DISPLAY ONLY.\nLOADED FOR REALISM.', 2.2, 0.55, { bg: '#fff6e0', fg: '#1b1a1c', border: '#1b1a1c' }, { p: [0, 0.92, 2.035] }).box(TIMBER, 0.06, 0.62, 2.2, { p: [1.13, 1.0, 0] }).sign('DISPLAY ONLY.\nLOADED FOR REALISM.', 2.1, 0.55, { bg: '#fff6e0', fg: '#1b1a1c', border: '#1b1a1c' }, { p: [1.165, 1.0, 0], r: [0, Math.PI / 2, 0] });
  const g = s.build(), a = sc('arm'); strut(a, TIMBER, [0, -SHORT, 0], [0, 0.6, 0], 0.36); strut(a, PALE, [0, 0.4, 0], [0, LONG, 0], 0.24); for (const y of [-1.2, -0.3, 0.6, 1.6, 2.6, 3.6]) a.box(y > 1 ? ROPE : IRON, 0.3 - (y > 1 ? 0.03 : -0.1), 0.12, 0.3 - (y > 1 ? 0.03 : -0.1), { p: [0, y, 0] }); a.cone(IRON, 0.05, 0.3, { p: [0, LONG + 0.12, 0] }, 'y', 6);
  const b = sc('box').box(IRON, 0.08, 0.7, 0.08, { p: [0, -0.35, 0] }).box(TIMBER2, 1.3, 1.05, 1.15, { p: [0, -1.15, 0] }); for (const y of [-1.55, -0.78]) b.box(IRON, 1.34, 0.09, 1.19, { p: [0, y, 0] }); for (let i = 0; i < 9; i++) b.box(['matte', i % 2 ? '#8d8a80' : '#a39d8f'], 0.36, 0.14, 0.24, { p: [-0.4 + (i % 3) * 0.4, -0.6, -0.34 + Math.floor(i / 3) * 0.34], r: [0, i * 0.5, 0.1] });
  const l = sc('load').box(RED, 0.95, 0.62, 0.7, { p: [0, 0, 0] }); for (const x of [-0.3, 0.3]) l.box(TIMBER, 0.12, 0.66, 0.74, { p: [x, 0, 0] }); for (let i = 0; i < 4; i++) l.cone(YEL, 0.08, 0.22, { p: [-0.33 + i * 0.22, 0.42, 0] }, 'y', 6);
  const n = sc('pin').cyl(RED, 0.3, 0.3, 0.12, { p: [1.32, AXLE - 0.85, 0] }, 'x', 14).cyl(YEL, 0.2, 0.2, 0.14, { p: [1.33, AXLE - 0.85, 0] }, 'x', 14).cyl(['glow', new THREE.Color(2.4, 0.35, 0.15) as unknown as string], 0.09, 0.09, 0.16, { p: [1.34, AXLE - 0.85, 0] }, 'x', 10).box(IRON, 0.12, 0.9, 0.16, { p: [1.16, AXLE - 0.45, 0] });
  g.add(a.build(), b.build(), l.build(), n.build()); pose(g, SET); return g;
}
function pose(o: THREE.Object3D, t: number) {
  const a = o.getObjectByName('arm'), b = o.getObjectByName('box'), l = o.getObjectByName('load'), c = Math.cos(t), s = Math.sin(t); a?.position.set(0, AXLE, 0); if (a) a.rotation.x = t; b?.position.set(0, AXLE - c * SHORT, -s * SHORT); l?.position.set(0, Math.max(0.45, AXLE + c * LONG - 0.35), s * LONG);
}
function pull(p: Prop, w: WorldApi) {
  if (p.state.gone) return; p.state.gone = true; w.audio.play('clank', { pos: p.center, gain: 1.2, pitch: 0.8 }); w.audio.play('wood_creak', { pos: p.center, gain: 1.3, pitch: 0.9 }); if (act(w) > 1) w.warn(v3(...LANDING), 3.4, AIR + 1.2);
  let off = false; drive(w, (_d, t) => {
    const o = p.object; if (!p.alive || !o) return false; const u = Math.min(1, t / 0.7), k = SET + (STOP - SET) * u * u * (1.6 - 0.6 * u); pose(o, k); const b = o.getObjectByName('box');
    if (!off && k >= GO) { off = true; const l = o.getObjectByName('load'); if (l) l.visible = false; send(p, w); }
    if (u < 1) return true; if (t < 2.2) { pose(o, STOP + Math.sin((t - 0.7) * 7) * 0.2 * Math.exp(-(t - 0.7) * 2.2)); if (b) b.rotation.x = Math.sin((t - 0.7) * 5) * 0.3 * Math.exp(-(t - 0.7) * 1.6); return true; } return false;
  });
}
/** One crate of fireworks, second class. */
function send(p: Prop, w: WorldApi) {
  const a = world(p, 0, AXLE + Math.cos(GO) * LONG - 0.35, Math.sin(GO) * LONG), to = v3(LANDING[0], LANDING[1] + 0.05, LANDING[2]), q = w.spawn('firework_crate', a, { asleep: false, state: { post: true } }), k = 1 + 0.05 * AIR * 0.5; w.audio.play('whoosh', { pos: a, gain: 1.4, pitch: 0.55 }); w.shake(0.25);
  w.push(q, v3(((to.x - a.x) / AIR) * k, (to.y - a.y) / AIR + FALL * AIR * 0.5 * k, ((to.z - a.z) / AIR) * k).multiplyScalar(q.def.mass)); let y = a.y, v = 9;
  drive(w, (dt, t) => {
    if (!q.alive) { if (t < AIR - 0.12) { w.bonus(q.pos, 'POSTAGE DUE', 300); w.fx.explosion(q.pos, 'firework', 7); } return false; } if (dt <= 0) return true; const n = (q.pos.y - y) / dt; y = q.pos.y; if (t > 0.1 && Math.floor(t * 20) !== Math.floor((t - dt) * 20)) w.fx.smoke(q.pos.clone(), v3(), 0.5, 0xf6e6d0, 1);
    if (!(t > 0.8 && (v < -4 && n > v * 0.6)) && t < 4) { v = n; return true; } w.audio.play('thud', { pos: q.pos, gain: 1.4, pitch: 0.7 }); w.fx.burst(q.pos, 'dust', 26, 1.6); w.ignite(q); const down = q.pos.distanceTo(to) < 6;
    w.after(0.75, () => { const c = q.pos.clone(); if (q.alive) w.destroy(q, { source: 'chain' }); boom(w, c, 5.5, 160, 12, 'firework'); if (down) w.bonus(c.setY(c.y + 1.2), 'AS ADVERTISED', 500); }); return false;
  });
}
const armPiece = () => { const s = sc(); strut(s, PALE, [0, -SHORT, 0], [0, LONG, 0], 0.26); return s.build(); };
const legs = (x: number) => () => { const s = sc(); s.box(TIMBER, 0.26, 0.3, 3.6, { p: [x, 0.2, 0] }); strut(s, TIMBER, [x, 0.3, -1.7], [x, AXLE, -0.08], 0.22); strut(s, TIMBER, [x, 0.3, 1.7], [x, AXLE, 0.08], 0.22); return s.build(); };
const bricks = () => { const s = sc().box(TIMBER2, 1.3, 1.05, 1.15, { p: [0, 0, 0] }); for (const y of [-0.4, 0.37]) s.box(IRON, 1.34, 0.09, 1.19, { p: [0, y, 0] }); return s.build(); };
function wrecked(p: Prop, h: HitInfo, w: WorldApi) {
  const d = flatDir(h), c = world(p, 0, 2.6, 0), full = !p.state.gone; p.state.gone = true; w.audio.play('wood_creak', { pos: c, gain: 1.4, pitch: 0.7 }); w.audio.play('break_wood', { pos: c, gain: 1.4, pitch: 0.6 }); w.shake(0.35);
  for (const x of [-0.98, 0.98]) toss(p, w, `treb${x}`, legs(x), { vel: v3(d.x * 1.6, 1.4, d.z * 1.6 + Math.sign(x) * 1.5), spinV: v3(rand(-0.6, 0.6), rand(-0.5, 0.5), rand(-1, 1)), life: 9, mass: 200, collider: box(0.15, 1.9, 0.6, x) });
  toss(p, w, 'treb-arm', armPiece, { at: [0, AXLE, 0], vel: v3(d.x * 2 + 2, 5.5, d.z * 2), spinV: v3(0.4, 0.6, 3.4), life: 9, mass: 160 });
  // The brick box does not fall down so much as next door, and next door is the artillery.
  fling(w, 'treb-bricks', bricks, world(p, 0, 5, 0.6), v3(-3.4 + rand(-0.3, 0.3), 4.2, -4.6), { life: 9, mass: 900, spin: 1.6, collider: box(0.62, 0.5, 0.55, 0, 0, 0), onUpdate: lands((at) => { boom(w, at, 3.4, 720, 9, 'small'); w.audio.play('break_concrete', { pos: at, gain: 1.4, pitch: 0.6 }); w.fx.burst(at, 'dust', 34, 2); }) });
  if (full) w.after(0.35, () => boom(w, world(p, 0, 0.7, -2.2), 4.5, 110, 9, 'firework')); return smash(p, h, w, { colors: [0x8a5d38, 0x6f4829, 0xcdb88a], count: 22, power: 1.4 });
}

// ───────── STILL WORKS ─────────
const TILT = 0.06;
function gun() { const s = sc('gun'); s.lathe(BRONZE, [[0, -1.02], [0.12, -1], [0.1, -0.9], [0.24, -0.82], [0.27, -0.7], [0.25, -0.2], [0.29, -0.18], [0.29, -0.08], [0.23, -0.06], [0.2, 0.75], [0.25, 0.78], [0.25, 0.86], [0.2, 0.88], [0.19, 1.12], [0.26, 1.2], [0.26, 1.3], [0.13, 1.3], [0.12, 1]], { r: [Math.PI / 2, 0, 0] }, 14).cyl(['matte', '#141312'], 0.13, 0.13, 0.02, { p: [0, 0, 1.24] }, 'z', 12); for (const x of [-0.32, 0.32]) s.cyl(BRONZE, 0.07, 0.07, 0.2, { p: [x, 0, 0] }, 'x', 8); return s.build(); }
function cannon() {
  const s = sc(); for (const x of [-0.36, 0.36]) s.profile(TIMBER, [[-1, 0.2], [0.85, 0.2], [0.85, 0.75], [0.3, 1.3], [-0.2, 1.3], [-0.45, 0.9], [-1, 0.7]], 0.12, { p: [x, 0, 0] }); for (const z of [-0.8, 0, 0.7]) s.box(TIMBER2, 0.84, 0.14, 0.16, { p: [0, 0.36, z] }); for (const z of [-0.7, 0.6]) for (const x of [-1, 1]) s.cyl(IRON, 0.24, 0.24, 0.12, { p: [x * 0.52, 0.24, z] }, 'x', 12).cyl(GOLD, 0.07, 0.07, 0.15, { p: [x * 0.53, 0.24, z] }, 'x', 8); s.box(TIMBER, 0.66, 0.3, 0.05, { p: [0, 0.62, -1.02] }).sign('DECOMMISSIONED', 0.64, 0.2, { bg: '#fff6e0', fg: '#b3261c' }, { p: [0, 0.62, -1.05], r: [0, Math.PI, 0] });
  const g = s.build(), b = gun(); b.position.set(0, 1.24, 0); b.rotation.x = -TILT; const t = sc('hole').torus(RED, 0.27, 0.05, { p: [0, 1.24, -0.62] }, Math.PI * 2, 12).box(YEL, 0.16, 0.12, 0.2, { p: [0, 1.56, -0.62] }).box(['glow', new THREE.Color(2.4, 0.5, 0.15) as unknown as string], 0.07, 0.08, 0.07, { p: [0, 1.65, -0.62] }); g.add(b, t.build()); return g;
}
/** Somebody has touched the red bit. */
function touch(p: Prop, w: WorldApi) { if (p.state.lit) return; p.state.lit = true; const c = world(p, 0, 1.62, -0.62); w.audio.play('fuse', { pos: c, gain: 0.9 }); for (let i = 0; i < 9; i++) w.after(i * 0.075, () => { if (p.alive) w.fx.burst(c, 'sparks', 5, 0.7, v3(0, 1, 0)); }); w.after(0.7, () => { if (p.alive) shoot(p, w); }); }
const ball = () => sc().sphere(BRONZE, 0.15, undefined, 10).build();
/** `wild`: it was not asked, it was knocked over. The ball goes somewhere, and that is all you can say for it: the four long shots are for whoever finds the red bit, not for the first bang next door. */
function shoot(p: Prop, w: WorldApi, wild = false) {
  if (p.state.shot) return; p.state.shot = true; const m = world(p, 0, 1.3, 1.35), aim = (p.state.aim as THREE.Vector3 | undefined) ?? m.clone().add(front(p, 30, 1)), d = aim.clone().sub(m).normalize(); if (wild) d.applyAxisAngle(v3(0, 1, 0), rand(0.12, 0.3) * (Math.random() < 0.5 ? -1 : 1)).setY(rand(0.55, 0.8)).normalize(); const seen = new Set<Prop>([p]), o = new THREE.Group(); o.add(BALL ??= ball()); o.position.copy(m); w.scene.add(o); let got = 0;
  w.audio.play('boom_big', { pos: m, gain: 1.2, pitch: 0.85 }); w.fx.explosion(m.clone().addScaledVector(d, 0.6), 'small', 1.6); w.fx.light(m, 0xffb060, 14, 14, 0.12); w.shake(0.35); for (let i = 0; i < 7; i++) w.fx.smoke(m.clone().addScaledVector(d, i * 0.35), d.clone().multiplyScalar(3 - i * 0.3), 0.9, 0xe6e0d4, 1.8); w.bonus(m, 'STILL WORKS', 250);
  const g = p.object?.getObjectByName('gun'); drive(w, (_dt, t) => { if (!p.alive || !g) return false; const k = t < 0.1 ? t / 0.1 : Math.max(0, 1 - (t - 0.1) / 1.4); g.position.z = -0.55 * k; return t < 1.6; });
  let far = 0; drive(w, (dt) => {
    const l = 60 * dt, n = Math.max(1, Math.ceil(l / 0.8)); for (let i = 0; i < n; i++) { far += l / n; o.position.addScaledVector(d, l / n); if (far > 45) o.position.y -= (far - 45) * 0.004; for (const q of w.near(o.position, 0.7)) if (!seen.has(q)) { seen.add(q); got++; w.damage(q, { damage: 500, source: 'blast', point: o.position.clone(), dir: d.clone() }); w.fx.burst(o.position, 'sparks', 6, 1); }
      if (far > 95 || o.position.y < below(o.position.x, o.position.z)) { boom(w, o.position, 2.6, 150, 8, 'small'); w.fx.burst(o.position, 'soil', 20, 1.6); if (got > 6) w.bonus(o.position, 'STRAIGHT THROUGH', 200); o.removeFromParent(); return false; } }
    w.fx.smoke(o.position.clone(), v3(), 0.28, 0xcfc8ba, 0.7); return true;
  });
}
let BALL: THREE.Object3D | null = null;

// ───────── nest of bees ─────────
const HEX: [number, number][] = []; for (let r = -3; r <= 3; r++) for (let q = -3; q <= 3; q++) if (Math.abs(r + q) <= 3) HEX.push([(q + r / 2) * 0.185, r * 0.16]);
function cart() {
  const s = sc(); wheel(s, -0.62, 0.46, -0.1, 0.46, 0.1, -1, TIMBER, 6); wheel(s, 0.62, 0.46, -0.1, 0.46, 0.1, 1, TIMBER, 6); s.cyl(IRON, 0.05, 0.05, 1.3, { p: [0, 0.46, -0.1] }, 'x', 6).box(TIMBER, 0.9, 0.1, 1.5, { p: [0, 0.68, -0.05] }); for (const x of [-0.4, 0.4]) { s.box(TIMBER, 0.08, 0.08, 1.2, { p: [x, 0.68, -1.2] }); strut(s, TIMBER2, [x, 0, 0.62], [x, 0.7, 0.55], 0.08); }
  const y = 1.32; for (const z of [-0.5, 0.42]) s.geo(TIMBER2, new THREE.CylinderGeometry(0.72, 0.72, 0.1, 6).rotateX(Math.PI / 2), { p: [0, y, z] }); s.geo(RED, new THREE.CylinderGeometry(0.67, 0.67, 0.86, 6, 1, true).rotateX(Math.PI / 2), { p: [0, y, -0.04] });
  for (const [a, b] of HEX) s.cyl(['matte', '#1a1512'], 0.066, 0.066, 0.02, { p: [a, y + b, 0.475] }, 'z', 6).cone(['paint', '#ff3b22'], 0.05, 0.17, { p: [a, y + b, 0.56] }, 'z', 5); s.box(TIMBER, 0.98, 0.26, 0.04, { p: [0, 2.14, 0.1] }).sign('REPLICA. PROBABLY.', 0.94, 0.22, { bg: '#fff6e0', fg: '#b3261c' }, { p: [0, 2.14, 0.125] }).sign('REPLICA. PROBABLY.', 0.94, 0.22, { bg: '#fff6e0', fg: '#b3261c' }, { p: [0, 2.14, 0.075], r: [0, Math.PI, 0] }); for (const x of [-0.4, 0.4]) s.box(TIMBER, 0.05, 0.25, 0.05, { p: [x, 1.93, 0.1] }); return s.build();
}
function swarm(p: Prop, h: HitInfo, w: WorldApi) {
  const c = world(p, 0, 1.32, 0.7), f = front(p), side = v3(f.z, 0, -f.x); w.audio.play('firework_whistle', { pos: c, gain: 1.1, pitch: 0.8 }); w.fx.explosion(c, 'small', 1.4); for (let i = 0; i < 7; i++) w.fx.smoke(world(p, 0, 1.3, -0.7), f.clone().multiplyScalar(-2 - i * 0.6), 1, 0xe8dcc8, 1.8);
  for (let i = 0; i < 14; i++) w.after(0.04 + i * 0.075, () => { const a = ((i % 7) - 3) * 0.045 + rand(-0.015, 0.015), from = c.clone().addScaledVector(side, ((i % 4) - 1.5) * 0.2), d = f.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).setY((p.state.up ?? 0) + rand(-0.01, 0.03)); lob(w, 'rocket', from, d.multiplyScalar(27)); w.audio.play('whoosh', { pos: from, gain: 0.6, pitch: rand(1.2, 1.8) }); });
  for (let i = 0; i < 18; i++) w.after(0.02 + i * 0.055, () => { const a = rand(-0.17, 0.17), to = c.clone().addScaledVector(f, 26).addScaledVector(side, Math.tan(a) * 26).setY(c.y + 26 * (p.state.up ?? 0) + rand(0, 5)); w.fx.tracer(c, to, i % 2 ? 0xffc850 : 0xff6a3a, 1); if (i % 3 === 0) w.fx.burst(to, 'sparks', 6, 1.2); });
  w.after(0.7, () => brag(w, c, 'LESS OF A NEST NOW', 400)); toss(p, w, 'cart-wheel', () => { const s = sc(); wheel(s, 0, 0, 0, 0.46, 0.1, 1, TIMBER, 6); return s.build(); }, { at: [0.62, 0.46, -0.1], vel: v3(rand(-3, 3), 4, rand(-3, 3)), life: 7, mass: 12, burnt: true }); return smash(p, h, w, { colors: [0x8a5d38, 0xd3301f, 0x2b2420], count: 16, power: 1.3, bursts: [['embers', 20]] });
}

export const WAR: PropDef[] = [
  { id: 'wall_treb', name: 'Trebuchet, Working Model', value: 3600, hp: 420, material: 'wood', mass: 2200, fixed: true, model: trebuchet, colliders: [box(1.15, 0.26, 2.6), ...[-0.98, 0.98].flatMap((x) => [box(0.13, 1.1, 0.95, x, 1.35), box(0.13, 1.2, 0.4, x, 3.3)]), box(0.5, 0.5, 0.5, 0, 5)], parts: [{ name: 'pin', node: 'pin', hp: 40, mult: 0.4, material: 'metal', colliders: [box(0.16, 0.36, 0.36, 1.3, AXLE - 0.85)] }], onPart: (p, _n, _h, w) => pull(p, w), onHit: (p, h, w) => { if (h.source === 'bullet' && every(p, 'creak', 0.5, 0)) w.audio.play('wood_creak', { pos: p.center, gain: 0.5, pitch: 1.2 }); }, onDestroy: wrecked },
  { id: 'wall_cannon', name: 'Cannon, Decommissioned', value: 950, hp: 300, material: 'metal', mass: 700, fixed: true, model: cannon, colliders: [box(0.5, 0.5, 0.95), box(0.28, 0.3, 1.1, 0, 1.22, 0.1)], parts: [{ name: 'hole', node: 'hole', hp: 10, mult: 0.2, colliders: [box(0.16, 0.18, 0.18, 0, 1.6, -0.62)] }], onPart: (p, _n, _h, w) => touch(p, w), onHit: (p, h, w) => { if (h.source === 'fire') touch(p, w); }, onDestroy: (p, h, w) => {
    shoot(p, w, true); toss(p, w, 'gun', () => { const g = gun(); g.name = ''; return g; }, { at: [0, 1.24, 0], vel: v3(h.dir.x * 2 + rand(-1, 1), 5, h.dir.z * 2 + 1), spinV: v3(rand(-3, 3), rand(-2, 2), 0), mass: 260, life: 10, collider: { k: 'cyl', r: 0.24, h: 2.2, p: [0, 0, 0.1], axis: 'z' }, material: 'metal' }); return smash(p, h, w, { colors: [0x8a5d38, 0x6f4829, 0x3b3c42], count: 15, power: 1.3 }); } },
  { id: 'wall_rockets', name: 'Fire Arrow Cart, Replica', value: 1600, hp: 150, material: 'wood', mass: 140, fixed: true, burns: true, model: cart, colliders: [box(0.68, 0.38, 0.75), box(0.66, 0.6, 0.5, 0, 1.36)], onHit: (p, h, w) => { if (p.state.doom === undefined && doom(p, h, 0.8)) { w.audio.play('fuse', { pos: p.center, gain: 1.1 }); return true; } if (p.state.doom !== undefined) return true; }, onUpdate: (p, dt, w) => { if (ticking(p, dt, w) && every(p, 'sp', 0.07, dt)) w.fx.burst(world(p, rand(-0.4, 0.4), 1.3, -0.55), 'sparks', 6, 1); }, onDestroy: swarm },
];
