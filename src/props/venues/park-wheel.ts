import * as THREE from 'three';
import type { ColliderSpec, LoopHandle, PartZone, Prop, PropDef, V3, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { clamp, rand } from '../../core/math';
import { every, lob, sc, strut, v3 } from '../boom/kit';
import { detach } from '../smash/util';
import { bang } from './refinery-kit';
import { actOf, angry, beat, BLACK, BOARD, BRASS, bulb, CORAL, CREAM, DARK, drive, dust, HAZARD, Herd, HOT, hum, ICE, leave, LIVERY, lump, near45, NAVY, NIL, pep, piece, PINK, PLANK, squash, STEEL, sturdy, TAU, TEAL, throwPiece, twinkle, WARM, YEL } from './park-kit';
import { flatten } from './park-coaster';

// ───────────────────────── a gondola ─────────────────────────
const TUBS = 10, TOP = 0.12, LOW = 1.3;
/** Hangs from its own origin: 1.3 m from the pin to the floor of it. */
const tub = (s: Sculpt, c: Surf, y = 0) => {
  s.lathe(c, [[0.36, -LOW], [0.62, -LOW + 0.06], [0.72, -0.86], [0.68, -0.84], [0.58, -LOW + 0.14], [0, -LOW + 0.12]], { p: [0, y, 0] }, 10).cyl(CREAM, 0.74, 0.74, 0.05, { p: [0, y - 0.85, 0] }, 'y', 10, true); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.box(DARK, 0.04, 0.72, 0.04, { p: [Math.cos(a) * 0.62, y - 0.5, Math.sin(a) * 0.62] }); }
  s.cyl(c, 0.05, 0.84, 0.26, { p: [0, y - 0.05, 0] }, 'y', 10).cyl(CREAM, 0.85, 0.85, 0.07, { p: [0, y - 0.2, 0] }, 'y', 10, true).cyl(DARK, 0.06, 0.06, 0.2, { p: [0, y + 0.06, 0] }, 'z', 6).ico(WARM, 0.08, 0, { p: [0, y - 0.3, 0] });
};
const gondola: PropDef = {
  id: 'park_gondola', name: 'Table For Two, Falling', value: 120, hp: 40, material: 'metal', mass: 45, variants: 6, model: (v) => { const s = sc(); tub(s, ['paint', LIVERY[v]!], LOW); return s.build(); }, colliders: [{ k: 'cyl', r: 0.66, h: 1.2, p: [0, 0.62, 0] }],
  onSpawn(p) { p.state.t = 7; }, onUpdate(p, dt, w) { if ((p.state.t -= dt) < 0) w.destroy(p, { source: 'script', damage: 1e9 }); }, bursts: [['sparks', 8]], shatter: { colors: [0xffc42a, 0xff4f63, 0xfff0d2], count: 14, power: 1.4 },
};
/** One comes off, as a real thing that can be shot again before it lands. */
function loose(w: WorldApi, i: number, at: THREE.Vector3, vel: THREE.Vector3) { const q = w.spawn('park_gondola', [at.x, Math.max(0.1, at.y - LOW), at.z], { variant: i % 6, asleep: false }); w.push(q, vel.multiplyScalar(q.def.mass)); w.audio.play('clank', { pos: at, gain: 0.9, pitch: 0.7 }); w.fx.burst(at, 'sparks', 12, 1.2); return q; }

// ───────────────────────── the wheel ─────────────────────────
export const R = 7.2, HUB = 9;
const RIM = R + 0.1;
/** The turning part, round its own middle. */
const wheelParts = () => {
  const s = sc('wheel'), A = sc('litA'), B = sc('litB'), n = 30;
  for (const z of [-0.95, 0.95]) {
    for (const [r, w, c] of [[R, 0.2, CORAL], [R - 1.5, 0.12, CREAM]] as const) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, l = (TAU * r) / n + 0.05; s.box(c === CORAL && i % 6 > 2 ? CREAM : c, l, w, w * 0.8, { p: [Math.cos(a) * r, Math.sin(a) * r, z], r: [0, 0, a + Math.PI / 2] }); }
    for (let i = 0; i < TUBS; i++) { const a = (i / TUBS) * TAU, c = Math.cos(a), q = Math.sin(a), b = a + TAU / TUBS / 2; strut(s, CREAM, [c * 0.6, q * 0.6, z * 0.7], [c * R, q * R, z], 0.1); strut(s, TEAL, [c * (R - 1.5), q * (R - 1.5), z], [Math.cos(b) * R, Math.sin(b) * R, z], 0.06); strut(s, TEAL, [Math.cos(a + TAU / TUBS) * (R - 1.5), Math.sin(a + TAU / TUBS) * (R - 1.5), z], [Math.cos(b) * R, Math.sin(b) * R, z], 0.06); }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; bulb(i % 2 ? A : B, i % 4 < 2 ? WARM : PINK, Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), z + Math.sign(z) * 0.14, 0.11); } for (let i = 0; i < 50; i++) { const a = Math.floor(i / 5) * (TAU / TUBS), r = 1.3 + (i % 5) * 0.95; bulb(i % 2 ? A : B, ICE, Math.cos(a) * r, Math.sin(a) * r, z * (0.7 + 0.3 * (r / R)) + Math.sign(z) * 0.1, 0.075); }
  }
  for (let i = 0; i < TUBS; i++) { const a = (i / TUBS) * TAU; s.cyl(DARK, 0.06, 0.06, 1.9, { p: [Math.cos(a) * R, Math.sin(a) * R, 0] }, 'z', 6); }
  s.cyl(NAVY, 0.7, 0.7, 1.7, {}, 'z', 14); for (const z of [-0.88, 0.88]) for (let i = 0; i < 10; i++) s.box(i % 2 ? YEL : BLACK, 0.34, 0.42, 0.06, { p: [Math.cos((i / 10) * TAU) * 0.5, Math.sin((i / 10) * TAU) * 0.5, z], r: [0, 0, (i / 10) * TAU] }); return s.add(A.build()).add(B.build()).build();
};
const leg = (s: Sculpt, k: number, z: number) => { strut(s, CREAM, [k * 2.6, 0, z * 1.95], [k * 0.12, HUB, z * 1.42], 0.3); s.box(DARK, 0.8, 0.14, 0.8, { p: [k * 2.6, 0.07, z * 1.95] }); };
const wheelModel = () => {
  const s = sc(); for (const z of [-1, 1]) { for (const k of [-1, 1]) leg(s, k, z); s.box(CORAL, 3.4, 0.16, 0.16, { p: [0, 3.2, z * 1.76] }).box(CORAL, 2, 0.14, 0.14, { p: [0, 5.6, z * 1.62] }); s.cyl(STEEL, 0.28, 0.28, 0.5, { p: [0, HUB, z * 1.3] }, 'z', 12); }
  s.box(DARK, 3.6, 0.9, 0.06, { p: [0, 3.86, 1.84] }).sign('THE BIG REFUND', 3.5, 0.8, { bg: '#c2263f', fg: '#fff0d2', border: '#ffc42a' }, { p: [0, 3.86, 1.88] }); // one pin. It is even painted
  const ax = sc('axle'); ax.box(['paint', '#8c1220'], 1.3, 1.75, 0.18, { p: [0, 8.72, 1.66] }).box(HOT, 1.02, 1.42, 0.1, { p: [0, 8.72, 1.76] }).box(['paint', '#8c1220'], 0.7, 1.06, 0.1, { p: [0, 8.72, 1.79] }).cyl(['glow', '#ffcf5a'], 0.27, 0.27, 0.1, { p: [0, 9, 1.86] }, 'z', 8).cyl(BLACK, 0.12, 0.12, 0.12, { p: [0, 9, 1.88] }, 'z', 6).sign('1 OF 1', 0.56, 0.24, { bg: '#ffc42a', fg: '#1a1420' }, { p: [0, 8.44, 1.85] }); s.add(ax.build());
  s.add(wheelParts(), { p: [0, HUB, 0] }); return s.build();
};
piece('pk-leg-w', () => { const s = sc(); strut(s, CREAM, [0, -2.3, 0], [0, 2.3, 0], 0.3); return s.box(CORAL, 0.5, 0.14, 0.14, { p: [0, 0.4, 0] }).build(); });
piece('pk-arc', () => { const s = sc(); for (const z of [-0.95, 0.95]) for (let i = -3; i <= 3; i++) { const a = (i / 30) * TAU, l = (TAU * R) / 30 + 0.05; s.box(i % 2 ? CORAL : CREAM, l, 0.2, 0.16, { p: [Math.sin(a) * R, (Math.cos(a) - 1) * R, z], r: [0, 0, -a] }); } for (const x of [-2, 2]) { s.box(CREAM, 0.1, 3, 0.1, { p: [x, -1.7, 0.95] }).box(CREAM, 0.1, 3, 0.1, { p: [x, -1.7, -0.95] }).box(TEAL, 0.07, 0.07, 1.9, { p: [x, -0.3, 0] }); } return s.build(); });
piece('pk-hub', () => { const s = sc(); s.cyl(NAVY, 0.7, 0.7, 1.7, {}, 'z', 14); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; strut(s, CREAM, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.6], [Math.cos(a) * 2, Math.sin(a) * 2, 0.75], 0.1); } return s.build(); });
const tubAt = (i: number): V3 => { const a = (i / TUBS) * TAU; return [Math.cos(a) * R, HUB + Math.sin(a) * R - 0.7, 0]; };
const LEGS: ColliderSpec[] = [-1, 1].flatMap((k) => [-1, 1].map((z): ColliderSpec => ({ k: 'box', half: [0.19, HUB / 2 + 0.1, 0.19], p: [k * 1.36, HUB / 2, z * 1.68], rz: k * Math.atan(2.48 / HUB) })));
interface Wheel { node: THREE.Object3D; herd: Herd; rot: number; v: number; clack: LoopHandle }
const _m = new THREE.Matrix4(), _v = v3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), ONE = v3(1, 1, 1);
/** Hangs the tubs on the wheel wherever it is by now. `lag` is how far they swing. */
function hangTubs(W: Wheel, lag: number) { W.node.updateMatrix(); for (let i = 0; i < TUBS; i++) { const a = (i / TUBS) * TAU; _v.set(Math.cos(a) * R, Math.sin(a) * R, 0).applyMatrix4(W.node.matrix); W.herd.set(i, _m.compose(_v, _q.setFromEuler(_e.set(0, 0, lag * (1 + 0.3 * Math.sin(i * 2)))), ONE)); } W.herd.done(); }
const pin = (W: Wheel, i: number) => { const a = (i / TUBS) * TAU; return v3(Math.cos(a) * R, Math.sin(a) * R, 0).applyMatrix4(W.node.matrix); };
const NUMB: PartZone[] = Array.from({ length: TUBS }, (_, i) => ({ name: `tub${i}`, hp: 70, mult: NIL, ghost: true, value: 120, label: 'DISMOUNTED', material: 'metal', colliders: [{ k: 'cyl', r: 0.8, h: 1.35, p: tubAt(i) }] }));
const wheel: PropDef = {
  id: 'ferris_wheel', name: 'The Big Refund', value: 5000, hp: 1400, material: 'metal', mass: 9000, fixed: true, model: wheelModel, colliders: [...LEGS, { k: 'cyl', r: 0.72, h: 3.2, p: [0, HUB, 0], axis: 'z' }],
  parts: [{ name: 'axle', hp: 420, mult: 3, value: 400, label: 'WHEEL OF MISFORTUNE', colliders: [{ k: 'box', half: [0.65, 0.88, 0.16], p: [0, 8.72, 1.74] }] }, ...NUMB],
  onSpawn(p, w) { const node = p.object!.getObjectByName('wheel')!, W: Wheel = { node, herd: new Herd(w, p.object!, actOf(w) === 3 ? lump('tub3', () => { const s = sc(); tub(s, ['paint', '#ffffff']); s.lathe(['matte', '#ffffff'], [[0, 0.06], [1.12, -0.12], [1.08, 0.12], [0.7, 0.46], [0, 0.62]], undefined, 9); for (let i = 0; i < 5; i++) s.ico(['matte', '#fff0d2'], 0.13, 0, { p: [Math.cos(i * 1.257) * 0.72, 0.4, Math.sin(i * 1.257) * 0.72], s: [1, 0.5, 1] }); return s.build(); }) : lump('tub', () => { const s = sc(); tub(s, ['paint', '#ffffff']); return s.build(); }), TUBS, LIVERY), rot: 0, v: 0.16, clack: hum(p, w, 'ride_clatter', 0.12, 0.45) }; p.state.W = W; hangTubs(W, 0); },
  onHit(p, h, w) {
    if (h.part?.startsWith('tub')) return p.state.doom !== undefined; const W = p.state.W as Wheel; if (h.source === 'bullet' && h.damage >= 12) { w.fx.burst(h.point, 'sparks', 6, 1, h.normal); W.v = Math.min(1.1, W.v + 0.05); }
    const was = p.state.doom, on = sturdy(p, h.part === 'axle' && h.damage * 3 >= p.hp ? Object.assign(h, { damage: h.damage * 3 }) : h, 2.2); if (on && was === undefined && p.state.doom !== undefined) begin(p, w); return on;
  },
  onPart(p, part, h, w) {
    const W = p.state.W as Wheel; if (part === 'axle') { if (p.state.doom === undefined) { p.state.doom = p.state.doomLen = 2.2; begin(p, w); } return; }
    const i = +part.slice(3); W.herd.drop(i); const r = R * W.v; loose(w, i, pin(W, i).add(p.pos), v3(h.dir.x * 2.5 + rand(-1, 1), 3 + r, h.dir.z * 2.5 + rand(-1, 1)));
  },
  onUpdate(p, dt, w) {
    const W = p.state.W as Wheel, k = angry(p, dt, w); if (!p.alive) return; twinkle(p, w, k >= 0 ? 3 : 1); if (k >= 0) W.v = 0.3 + k * 2.6; else W.v += (0.16 - W.v) * Math.min(1, dt * 0.5);
    W.rot -= W.v * pep(w) * dt; W.node.rotation.z = W.rot; W.node.position.x = k >= 0 ? Math.sin(w.time * 50) * 0.05 * k : 0; hangTubs(W, -W.v * 0.5 + Math.sin(w.time * 1.3) * 0.05); W.clack.set({ gain: 0.12 + clamp(W.v) * 0.6, pitch: 0.45 + W.v * 0.3 });
    const ax = (p.state.ax ??= p.object?.getObjectByName('axle')) as THREE.Object3D | undefined; if (ax) { const b = k < 0 && p.parts.axle!.hp < 400 ? 0.06 : k >= 0 ? 0.12 : 0.025; ax.scale.z = 1 + Math.max(0, Math.sin(w.time * (k >= 0 ? 30 : 5))) * b; }
    if (k >= 0) { if (every(p, 'q', 0.2, dt)) { w.audio.play('squeak', { pos: p.center, gain: 1, pitch: 0.5 + k }); w.fx.burst(v3(p.pos.x + rand(-0.4, 0.4), HUB, p.pos.z + 1.8), 'sparks', 16, 1.6); } if (every(p, 'c', 0.34, dt)) w.audio.play('clank', { pos: p.center, gain: 0.9, pitch: 0.6 + k * 0.5 }); }
    if (near45(p, w) && beat(p, dt)) for (let i = 0; i < TUBS; i++) if (W.herd.up[i]) { const c = pin(W, i), o = tubAt(i); w.pose(p, `tub${i}`, _m.makeTranslation(c.x - o[0], c.y - 0.7 - o[1], c.z - o[2])); }
  },
  onDestroy(p, _h, w) { if (p.object) roll(p, w); return true; },
};
/** The pin has gone. He gets two seconds to find out what that means, and the lane says which way. */
function begin(p: Prop, w: WorldApi) { const y = 0.03; w.audio.play('boom_small', { pos: v3(p.pos.x, HUB, p.pos.z), gain: 0.9, pitch: 1.4 }); w.audio.play('wood_creak', { pos: p.center, gain: 1, pitch: 0.5 }); for (const x of [2, 8, 14]) w.after(x * 0.05, () => w.warn(v3(p.pos.x + x, y, p.pos.z), 1.9, 4 + x * 0.12)); w.shake(0.35); }
/** Where it would like to stop, and where it stops if that has already burnt down. */
export const SHED_X = 6.5, END_X = 13;
/**
 * Nine seconds of a wheel being free: down, a moment to think, off to the east, whatever is there, and over on to the railway. A planned path and not a rigid body: a wheel this size on
 * real physics falls over at the first bench. What is in the way goes just before it arrives, so it never passes through anything that is still standing. It is never solid, least of all to him.
 */
function roll(p: Prop, w: WorldApi) {
  const W = p.state.W as Wheel, { herd } = W, node = detach(p, 'wheel')!, z0 = p.pos.z, g = new THREE.Group(), seen = new Set<number>(), rumble = w.own(w.audio.loop('stone_roll', { pos: p.center.clone(), gain: 0, pitch: 0.7 })); W.node = g; W.clack.stop(); herd.im.removeFromParent(); w.scene.add(herd.im, g); node.position.set(0, 0, 0); node.rotation.set(0, 0, 0); node.name = 'wheel'; g.add(node); g.position.set(p.pos.x, HUB, z0); g.rotation.z = W.rot;
  const lA = node.getObjectByName('litA'), lB = node.getObjectByName('litB'); let x = p.pos.x, y = HUB, vy = 0, rot = W.rot, spin = W.v, v = 0, phase = 0, t0 = 0, trail = 0, ding = false, ridden = false, clunk = 0, end = SHED_X; leave(w, 'wheel', 9.5, p.center);
  for (const k of [-1, 1]) for (const q of [-1, 1]) for (const h of [0, 1]) throwPiece(w, 'pk-leg-w', v3(x + k * (2 - h * 1.3), 2.3 + h * 4.4, z0 + q * 1.8), v3(k * (3 + h), 2, q * (4 + h * 2)), { spinV: v3(q * 1.6, 0, -k * 1.6), mass: 60, life: 7 });
  w.audio.play('break_metal', { pos: g.position, gain: 1.3, pitch: 0.5 }); w.audio.play('gong_tin', { pos: g.position, gain: 0.7, pitch: 0.6 });
  /** Any tub that is about to be between the wheel and the floor gets out. */
  const shed_ = (dir: number) => { for (let i = 0; i < TUBS; i++) if (herd.up[i]) { const c = pin(W, i); if (c.y < 1.15) { herd.drop(i); loose(w, i, c.setY(1.5), v3(dir * rand(1, 4), rand(6, 9), rand(2, 5) * (i % 2 ? 1 : -0.7))); } } };
  const under = () => { for (const q of w.near(_v.set(x + 1.2, 0.9, z0), 1.7)) if (q.def.id === 'park_gondola' ? q.state.t < 5 /* it has only just got off */ : Math.abs(q.pos.z - z0) < 2.2 || q.def.bot) squash(w, q, 420, v3(x, 1, z0), seen); if (!ridden && Math.abs(w.playerPos.z - z0) < 1.3 && Math.abs(w.playerPos.x - x) < 0.9) { ridden = true; w.bonus(w.playerPos.clone().setY(1.6).add(v3(2, 0, 0)), 'HANDS INSIDE THE RIDE', 300); } };
  drive(w, (dt, t) => {
    const s = t - t0; if (lA && lB && phase < 5) { const on = Math.floor(w.time * 4) % 2 === 0; lA.visible = on; lB.visible = !on; }
    if (phase === 0) { vy -= 12 * dt; y += vy * dt; rot -= spin * dt; if (y <= RIM) { y = RIM; if (vy < -3) { w.audio.play('boom_big', { pos: g.position, gain: 0.7, pitch: 0.6 }); w.audio.play('thud', { pos: g.position, gain: 1.4, pitch: 0.5 }); dust(w, v3(x, 0.2, z0), 40, 2.5); w.shake(0.85); w.slowmo(0.5, 0.4); shed_(0); vy *= -0.22; } else { phase = 1; t0 = t; } } }
    // It stands there. Nobody can think of anything to say.
    else if (phase === 1) { y = RIM; spin *= Math.exp(-dt * 5); rot -= spin * dt; x += Math.sin(s * 9) * Math.exp(-s * 3) * dt * 0.6; if (s > 0.55 && !ding) { ding = true; w.audio.play('ding', { pos: g.position, gain: 1.2 }); } if (s > 1.05) { v = -0.35 * Math.sin((s - 1.05) * 4.6); x += v * dt; rot -= (v * dt) / R; } if (s > 1.72) { phase = 2; t0 = t; v = 0.1; w.audio.play('wood_creak', { pos: g.position, gain: 1, pitch: 0.6 }); w.bonus(v3(x, 5, z0 + 2), 'FREE RANGE', 400); const hut = w.near(v3(14.8, 1.5, z0), 1.5).some((q) => q.def.id === 'firework_shed'); end = hut ? SHED_X : END_X; } }
    else if (phase === 2) {
      v = Math.min(7, v + 2.4 * dt); x += v * dt; rot -= (v * dt) / R; y = RIM + Math.abs(Math.sin(x * 1.1)) * 0.05 * Math.min(1, v / 3); under(); shed_(1); rumble.set({ pos: g.position, gain: clamp(v / 5) * 1.1, pitch: 0.55 + v * 0.05 }); if ((trail -= dt) < 0) { trail = 0.09; w.fx.burst(_v.set(x - 0.6, 0.15, z0), 'dust', 5, 1); w.fx.smoke(_v.set(x - 1, 0.2, z0), v3(-1, 0.7, rand(-0.6, 0.6)), 0.9, 0x9a8a94, 1.2); w.shake(0.05 + v * 0.012); if ((clunk = (clunk + 1) % 5) === 0) w.audio.play('clank', { pos: g.position, gain: 0.7, pitch: rand(0.45, 0.6) }); }
      if (x >= end) { x = end; phase = 3; t0 = t; rumble.set({ gain: 0.5, pitch: 0.9 }); w.audio.play('gong_tin', { pos: v3(x + R, 2, z0), gain: 1.1, pitch: 0.8 }); w.audio.play('break_wood', { pos: v3(x + R, 2, z0), gain: 1 }); w.shake(0.6); for (const q of w.near(v3(x + R + 0.8, 2, z0), 2)) { if (q.def.id === 'firework_shed') w.damage(q, { damage: 9999, source: 'chain', point: v3(x + R - 0.2, 2.2, z0), dir: v3(1, 0, 0) }); else squash(w, q, 420, v3(x, 1, z0), seen); } }
    } else if (phase === 3) { rot -= (2.4 * Math.exp(-s * 3) + 0.5) * dt; if ((trail -= dt) < 0) { trail = 0.05; w.fx.burst(_v.set(x + R - 0.1, 1.6, z0 + rand(-0.8, 0.8)), 'sparks', 9, 1.7, v3(-0.4, 1, 0)); } g.rotation.x = -0.02 * Math.min(1, s * 4) * (1 + Math.sin(s * 20) * 0.3); if (s > 0.55) { phase = 4; t0 = t; rumble.stop(); w.audio.play('wood_creak', { pos: g.position, gain: 1.2, pitch: 0.4 }); for (const c of [-3, 3]) w.warn(v3(x + c, 0.03, z0 - 3.4), 2, 1.1); } }
    else if (phase === 4) {
      const k = Math.min(1, s / 1.15), a = -(Math.PI / 2 - 0.06) * k ** 2.6; g.rotation.set(a, 0, rot, 'XYZ'); y = 0.95 * k ** 2.6 + RIM * Math.cos(a); g.position.set(x, y, z0 + RIM * Math.sin(a)); hangTubs(W, Math.sin(t * 9) * 0.2);
      if (k >= 1) { phase = 5; crash(w, g, herd, W, x, z0); return false; } return true;
    }
    g.position.set(x, y, z0); g.rotation.z = rot; hangTubs(W, clamp(-v * 0.09 + vy * 0.03, -0.7, 0.7) + Math.sin(t * 7) * 0.08); return true;
  });
}
/** Flat on its back, half of it on the railway. */
function crash(w: WorldApi, g: THREE.Group, herd: Herd, W: Wheel, x: number, z0: number) {
  const cz = z0 - RIM, c = v3(x, 0.8, cz); w.audio.play('boom_huge', { pos: c, gain: 0.9, pitch: 0.8 }); w.audio.play('break_metal', { pos: c, gain: 1.4, pitch: 0.45 }); w.audio.play('gong_tin', { pos: c, gain: 1, pitch: 0.5 }); w.shake(1.1); w.slowmo(0.35, 0.45); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; dust(w, v3(x + Math.cos(a) * R * 0.8, 0.3, cz + Math.sin(a) * R * 0.8), 12, 1.4); }
  flatten(w, x, cz, R - 1); for (const q of w.near(v3(x, 0.8, cz), R)) if (q.def.id !== 'coaster_span' && q.def.id !== 'coaster_train' && q.pos.z < z0 + 0.5 && Math.hypot(q.pos.x - x, q.pos.z - cz) < R + 0.3) squash(w, q, 600, c);
  for (let i = 0; i < TUBS; i++) if (herd.up[i]) { const at = pin(W, i); herd.up[i] = false; if (i % 2) loose(w, i, at.setY(1.7), v3(rand(-4, 4), rand(7, 12), rand(-5, 1))); else w.fx.shatter({ center: at, size: v3(1.2, 0.8, 1.2), material: 'metal', colors: [0xffc42a, 0xff4f63, 0xfff0d2], count: 10, power: 1.4 }); }
  herd.im.removeFromParent(); g.removeFromParent(); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4, d = v3(Math.cos(a), 0, Math.sin(a)); throwPiece(w, 'pk-arc', v3(x + d.x * R * 0.92, 1.1, cz + d.z * R * 0.92), v3(d.x * 2.5, rand(3, 5), d.z * 2.5 - 2.4), { life: 8.5, mass: 60, yaw: Math.atan2(d.x, d.z), spinV: v3(rand(-1, 1), rand(-0.6, 0.6), rand(-1, 1)) }); } throwPiece(w, 'pk-hub', v3(x, 1.3, cz), v3(2, 5, -2), { mass: 60, life: 8 });
}

// ───────────────────────── the shed ─────────────────────────
const RED: Surf = ['paint', '#c2263f'], RED2: Surf = ['paint', '#a31c34'];
const roofModel = () => { const s = sc('roof'); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) s.box(i % 2 ? STEEL : ['steel', '#99a0ae'], 0.54, 0.07, 2.4, { p: [-2.16 + i * 0.54, 2.98, k * 1.06], r: [k * 0.36, 0, 0] }); return s.box(DARK, 4.9, 0.12, 0.3, { p: [0, 3.4, 0] }).build(); };
const shedModel = () => {
  const s = sc(), slat = (x: number, z: number, w: number, d: number, y: number, h: number, c: Surf) => s.box(c, w, h, d, { p: [x, y, z] });
  for (const z of [-1.95, 1.95]) { for (let i = 0; i < 8; i++) { const mid = i > 2 && i < 5 && z > 0; if (!mid) slat(-1.925 + i * 0.55, z, 0.5, 0.07, 1.25, 2.5, i % 2 ? RED : RED2); } slat(0, z, 4.4, 0.12, 2.52, 0.14, CREAM); } for (const x of [-2.17, 2.17]) { for (let i = 0; i < 5; i++) slat(x, 0, 0.07, 3.9, 0.24 + i * 0.52, 0.34, i % 2 ? RED : RED2); for (const z of [-1.9, 0, 1.9]) slat(x, z, 0.12, 0.12, 1.25, 2.5, CREAM); s.geo(RED, new THREE.ExtrudeGeometry(new THREE.Shape([[-1.95, 0], [1.95, 0], [0, 0.76]].map((q) => new THREE.Vector2(q[0], q[1]))), { depth: 0.07, bevelEnabled: false }).rotateY(Math.PI / 2), { p: [x - 0.035, 2.5, 0] }); }
  s.box(BLACK, 4.3, 0.04, 3.8, { p: [0, 0.02, 0] }).add(roofModel());
  for (const [x, z, y, r] of [[-2.22, 0, 3.95, -Math.PI / 2], [-0.4, 2.02, 3.95, 0]] as const) s.add(new THREE.Group().add(sc().box(DARK, 3.7, 1.12, 0.08, { p: [0, 0, -0.05] }).sign('FIREWORKS\nNOT YET', 3.6, 1.02, { bg: '#ffc42a', fg: '#c2263f', border: '#c2263f' }, {}, true).build()), { p: [x, y, z], r: [0, r, 0] });
  for (const x of [-1.6, 1.6]) s.box(DARK, 0.1, 1.2, 0.1, { p: [x - 0.4, 3.3, 1.96] }); s.sign('FIRE EXIT', 1, 0.3, { bg: '#1f8a4a', fg: '#fff' }, { p: [0, 2.3, 2.02] }, true).sign('NO SMOKING\nNO OPINIONS', 1.1, 0.6, BOARD, { p: [-1.5, 1.4, 2.0] }); const b = sc('bulb'); b.sphere(HOT, 0.16, { p: [1.5, 2.75, 2.1] }, 8); return s.cyl(DARK, 0.03, 0.03, 0.3, { p: [1.5, 2.62, 2.02], r: [1.2, 0, 0] }, 'y', 5).add(b.build()).build();
};
piece('pk-slat', () => sc().box(RED, 0.5, 2.4, 0.07).box(CREAM, 0.5, 0.12, 0.1, { p: [0, 1, 0] }).build());
const shed: PropDef = {
  id: 'firework_shed', name: 'Fire Exit', value: 2500, hp: 340, material: 'metal', mass: 2000, fixed: true, model: shedModel, colliders: [{ k: 'box', half: [2.2, 1.25, 0.06], p: [0, 1.25, -1.95] }, ...[-1.4, 1.4].map((x): ColliderSpec => ({ k: 'box', half: [0.8, 1.25, 0.06], p: [x, 1.25, 1.95] })), ...[-2.17, 2.17].map((x): ColliderSpec => ({ k: 'box', half: [0.06, 1.25, 1.95], p: [x, 1.25, 0] })), { k: 'box', half: [2.4, 0.35, 2], p: [0, 2.95, 0] }, { k: 'box', half: [0.05, 0.5, 1.8], p: [-2.2, 3.95, 0] }],
  onHit(p, h, w) { const was = p.state.doom; if (h.source !== 'script' && h.damage < 60) h.damage *= 0.55; const on = sturdy(p, h, 1.7); if (was === undefined && p.state.doom !== undefined) { w.audio.play('fuse', { pos: p.center, gain: 1.4 }); w.warn(v3(p.pos.x, 0.03, p.pos.z), 5, 1.7); } return on; },
  onUpdate(p, dt, w) {
    const k = angry(p, dt, w), b = (p.state.b ??= p.object?.getObjectByName('bulb')) as THREE.Object3D | undefined; if (!p.alive) return; if (b) b.scale.setScalar(1), (b.visible = Math.sin(w.time * (k >= 0 ? 26 : 4)) > -0.4);
    if (k >= 0) { if (every(p, 's', 0.05, dt)) { const a = 1 - k; w.fx.burst(v3(p.pos.x - 2.2 + k * 2, 0.4 + k * 2.2, p.pos.z + rand(-1, 1) * a), 'sparks', 9, 1.6, v3(0, 1, 0)); } if (every(p, 'w', 0.3, dt)) w.audio.play('firework_whistle', { pos: p.center, gain: 0.4 + k * 0.4, pitch: 0.7 + k }); }
  },
  onDestroy(p, h, w) { // not yet. Now
    const c = v3(p.pos.x, 1.6, p.pos.z), roof = detach(p, 'roof'); leave(w, 'shed', 3, p.center); bang(w, c, 6.5, 260, 12, 'firework'); w.after(0.12, () => bang(w, v3(c.x, 3.5, c.z), 6, 90, 10)); w.shake(0.9); w.slowmo(0.4, 0.4); if (roof) w.debris(roof, { vel: v3(rand(-1.5, 1.5), 19, rand(-3.5, -1.5)), spin: v3(rand(1, 2), rand(1, 2), 0.7), mass: 60, life: 7, trail: 'fire', burning: true, keep: true });
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; throwPiece(w, 'pk-slat', v3(c.x + Math.cos(a) * 1.8, 1.4, c.z + Math.sin(a) * 1.8), v3(Math.cos(a) * 8 + h.dir.x * 2, rand(5, 9), Math.sin(a) * 8), { burning: i % 3 === 0, life: 6, mass: 12, yaw: -a }); }
    const N = 26; for (let i = 0; i < N; i++) w.after((i / N) * 5 + rand(0.12), () => { const late = i > N * 0.68, a = rand(TAU); lob(w, 'firework', v3(c.x + rand(-1.2, 1.2), late ? 0.9 : 1.4, c.z + rand(-1, 1)), late ? v3(Math.cos(a) * rand(9, 15), rand(2, 5), Math.sin(a) * rand(9, 15)) : v3(rand(-5, 5), rand(15, 22), rand(-6, 3))); w.fx.burst(c, 'sparks', 14, 2, v3(0, 1, 0)); if (i % 3 === 0) { w.audio.play('firework_crackle', { pos: c, gain: 0.8, pitch: rand(0.8, 1.2) }); w.fx.light(c, [0xffb060, 0xff70b0, 0x80d0ff][(i / 3) % 3]!, 18, 22, 0.3); } });
    for (let i = 0; i < 24; i++) w.after(0.1 + i * 0.13, () => w.fx.flame(v3(c.x + rand(-1, 1), 0.6, c.z + rand(-1, 1)), v3(rand(-0.6, 0.6), rand(5, 8), rand(-0.6, 0.6)), 1.2 - i * 0.03)); w.after(0.5, () => w.bonus(v3(c.x, 4, c.z), 'NOT YET', 1500)); w.audio.play('party_horn', { pos: c, gain: 0.7, delay: 1.2, pitch: 0.8 }); return true;
  },
};
export const WHEEL: PropDef[] = [wheel, gondola, shed];
/** For the sign by the platform and anybody who wants a lever. */
export function platform(s: Sculpt) { s.box(PLANK, 7, 0.18, 4.6, { p: [0, 0.09, 0] }); }
export function lever(s: Sculpt) { s.box(DARK, 0.12, 0.9, 0.12, { p: [2.9, 0.6, 2] }).cyl(BRASS, 0.03, 0.03, 0.6, { p: [2.9, 1.2, 2], r: [0, 0, 0.4] }, 'y', 6).sphere(CORAL, 0.08, { p: [2.78, 1.48, 2] }, 8); }
export function fare(s: Sculpt) { s.box(DARK, 1.46, 0.96, 0.05, { p: [-2.4, 1.4, 2.16] }).box(DARK, 0.08, 1.4, 0.08, { p: [-2.4, 0.7, 2.1] }).sign('UP: $4\nDOWN: $9', 1.4, 0.9, HAZARD, { p: [-2.4, 1.4, 2.2] }); }
