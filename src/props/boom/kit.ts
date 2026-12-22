import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DebrisOpts, ExplosionStyle, HitInfo, Prop, V3, WorldApi } from '../../core/types';
import { mats, signMaterial, signTexture, type SignStyle } from '../../core/mats';
import { rand } from '../../core/math';
import { compact } from './compact';
import { Sculpt, type Surf, type Xf } from '../../core/sculpt';

export const sc = (name = '') => new Sculpt(name);
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ───────────────────────── modelling ─────────────────────────
/** Sculpt.profile with a per-vertex warp, for tapered noses, tumblehome and other shapes a straight extrusion cannot do. */
export function hull(s: Sculpt, surf: Surf, pts: readonly (readonly [number, number])[], width: number, bevel = 0.03, warp?: (v: THREE.Vector3) => void, t?: Xf) {
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), bevel
    ? { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2 }
    : { depth: width, bevelEnabled: false });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2);
  if (warp) { const a = g.attributes.position as THREE.BufferAttribute, v = v3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); warp(v); a.setXYZ(i, v.x, v.y, v.z); } }
  g = toCreasedNormals(g, 0.6);
  return s.geo(surf, g, t);
}
/** Square bar between two points. */
export function strut(s: Sculpt, surf: Surf, a: V3, b: V3, w: number, d = w) {
  const A = v3(...a), B = v3(...b), len = A.distanceTo(B), g = new THREE.BoxGeometry(w, len, d);
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyQuaternion(q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return s.geo(surf, g);
}
/** Label wrapped round a vertical cylinder, centred on +Z. */
export function wrapSign(text: string, r: number, h: number, arc: number, y: number, style: SignStyle = {}, ry = 0) {
  const w = 512, tex = signTexture(text, { w, h: Math.max(32, Math.round((w * h) / (r * arc))), ...style });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14, 1, true, -arc / 2, arc), signMaterial(tex));
  m.position.y = y; m.rotation.y = ry; return m;
}
/** Tyre + rim, axle along X. `out` = +1 when the pretty side faces +X. */
export function wheel(s: Sculpt, x: number, y: number, z: number, r: number, w: number, out: number, rim: Surf = ['chrome', '#d8dde2'], spokes = 5) {
  s.geo(['rubber', '#1b1b1e'], new THREE.LatheGeometry([[r * 0.62, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.33], [r, w * 0.33], [r * 0.93, w / 2], [r * 0.62, w / 2]].map((p) => new THREE.Vector2(p[0], p[1])), 20).rotateZ(-Math.PI / 2), { p: [x, y, z] });
  s.cyl(['rubber', '#2b2b30'], r * 0.63, r * 0.63, w * 0.6, { p: [x, y, z] }, 'x', 16);
  const f = x + out * w * 0.34;
  s.geo(rim, new THREE.TorusGeometry(r * 0.6, r * 0.055, 6, 20).rotateY(Math.PI / 2), { p: [x + out * w * 0.45, y, z] });
  for (let i = 0; i < spokes; i++) s.box(rim, w * 0.16, r * 0.58, r * 0.17, { p: [f, y + Math.cos((i / spokes) * 6.283) * r * 0.31, z + Math.sin((i / spokes) * 6.283) * r * 0.31], r: [(i / spokes) * 6.283, 0, 0] });
  s.cyl(rim, r * 0.16, r * 0.16, w * 0.3, { p: [f + out * w * 0.03, y, z] }, 'x', 10);
}
export const bolts = (s: Sculpt, surf: Surf, pts: V3[], r = 0.02, axis: 'x' | 'y' | 'z' = 'z') => { for (const p of pts) s.cyl(surf, r, r, r * 1.1, { p }, axis, 6); };

// ───────────────────────── wreckage ─────────────────────────
/** One extra shared material: anything that has been on fire. Tints existing vertex colours down to soot. */
const CHAR = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x352d28, roughness: 0.94, metalness: 0.15 });
CHAR.name = 'char'; CHAR.userData.shared = true;
export function char(o: THREE.Object3D) {
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; if (m.material === mats.glass || m.material === mats.glow || !m.geometry.attributes.color) m.visible = false; else m.material = CHAR; });
  return o;
}
const pieces = new Map<string, THREE.Object3D>();
export interface Toss extends Omit<DebrisOpts, 'vel' | 'spin'> {
  /** Offset in prop space when the piece is not already modelled in place. */
  at?: V3; out?: number; up?: number; spin?: number; spinV?: THREE.Vector3; vel?: THREE.Vector3; burnt?: boolean;
}
const scaleOf = (p: Prop) => p.object?.scale.x ?? (p as Prop & { scale?: number }).scale ?? 1;
/** Prop-space point to world space. */
export const world = (p: Prop, x: number, y: number, z: number, out = v3()) => out.set(x, y, z).multiplyScalar(scaleOf(p)).applyQuaternion(p.quat).add(p.pos);
export const toLocal = (p: Prop, w: THREE.Vector3) => w.clone().sub(p.pos).applyQuaternion(p.quat.clone().invert()).divideScalar(scaleOf(p));

function piece(key: string, build: () => THREE.Object3D, burnt?: boolean) {
  let proto = pieces.get(key);
  if (!proto) { proto = compact(build()); if (burnt) char(proto); proto.userData.mid = new THREE.Box3().setFromObject(proto).getCenter(v3()); pieces.set(key, proto); }
  return proto;
}
/** Throw a cached piece of wreckage outward from the prop. Pieces are modelled once per key; live props stay fully merged. */
export function toss(p: Prop, w: WorldApi, key: string, build: () => THREE.Object3D, o: Toss = {}) {
  const proto = piece(key, build, o.burnt), g = proto.clone(true), at = o.at ?? [0, 0, 0], mid = proto.userData.mid as THREE.Vector3;
  world(p, at[0], at[1], at[2], g.position); g.quaternion.copy(p.quat); g.scale.setScalar(scaleOf(p));
  w.scene.add(g); throwObj(p, w, g, world(p, at[0] + mid.x, at[1] + mid.y, at[2] + mid.z), o);
}
/** Same, from an arbitrary spot in the world. */
export function fling(w: WorldApi, key: string, build: () => THREE.Object3D, at: THREE.Vector3, vel: THREE.Vector3, o: Toss & { yaw?: number } = {}) {
  const g = piece(key, build, o.burnt).clone(true), k = o.spin ?? 7; g.position.copy(at); g.rotation.y = o.yaw ?? 0; w.scene.add(g);
  w.debris(g, { life: o.life ?? 9, mass: o.mass, burning: o.burning, trail: o.trail, onUpdate: o.onUpdate, vel, spin: o.spinV ?? v3(rand(-k, k), rand(-k, k), rand(-k, k)) });
}
/** Detach a live child (turret, rotor) and throw it. */
export function detach(p: Prop, w: WorldApi, name: string, o: Toss = {}) {
  const c = p.object?.getObjectByName(name); if (!c) return;
  if (o.burnt) char(c); throwObj(p, w, c, c.getWorldPosition(v3()), o);
}
function throwObj(p: Prop, w: WorldApi, g: THREE.Object3D, mid: THREE.Vector3, o: Toss) {
  const d = mid.sub(p.center); d.y = 0; const l = d.length();
  if (l < 0.08) d.set(rand(-1, 1), 0, rand(-1, 1)).normalize().multiplyScalar(0.5); else d.divideScalar(l);
  const out = (o.out ?? 4) * rand(0.75, 1.25), k = o.spin ?? 7;
  const vel = o.vel ? o.vel.clone() : v3(d.x * out + rand(-0.6, 0.6), (o.up ?? 5) * rand(0.8, 1.2), d.z * out + rand(-0.6, 0.6));
  w.debris(g, { life: o.life ?? 9, mass: o.mass, collider: o.collider, burning: o.burning, trail: o.trail, onUpdate: o.onUpdate, vel, spin: o.spinV ?? v3(rand(-k, k), rand(-k, k), rand(-k, k)) });
}

// ───────────────────────── staged destruction ─────────────────────────
export const boom = (w: WorldApi, at: THREE.Vector3, radius: number, damage: number, force: number, style: ExplosionStyle = 'fuel') => w.explode(at, { style, radius, damage, force });

/** Turns a lethal hit into a countdown (state.doom) so the prop can misbehave before it goes. True = hit swallowed. */
export function doom(p: Prop, h: HitInfo, secs: number): boolean {
  if (p.state.doom !== undefined) return true;
  if (h.source === 'script' || h.damage < p.hp || (p.def.armor && h.damage < p.def.armor)) return false;
  p.state.doom = p.state.doomLen = secs; return true;
}
/** Advance the countdown. Returns false when idle or finished; destroys the prop at zero. */
export function ticking(p: Prop, dt: number, w: WorldApi): boolean {
  if (p.state.doom === undefined) return false;
  // Fire keeps eating hp meanwhile; the countdown decides when it ends, not the fire.
  p.hp = Math.max(p.hp, p.def.hp * 0.3); p.state.doom -= dt; if (p.state.doom > 0) return true;
  w.destroy(p, { source: 'chain' }); return false;
}
/** True at most every `s` seconds per key. */
export function every(p: Prop, key: string, s: number, dt: number): boolean {
  const t = (p.state[key] ?? 0) - dt; if (t > 0) { p.state[key] = t; return false; } p.state[key] = s * rand(0.75, 1.25); return true;
}
/** Rounds cooking off: bangs, sparks and tracers in all directions. A few of them hit something. */
export function popcorn(w: WorldApi, at: THREE.Vector3, n: number, secs: number, hurt = 0) {
  const c = at.clone(), near = hurt ? w.near(c, 9) : [];
  for (let i = 0; i < n; i++) w.after((i / n) * secs + rand(0.05), () => {
    const q = near.length && i % 3 === 0 ? near[Math.floor(rand(near.length))]! : null;
    const to = q?.alive ? q.center.clone() : c.clone().add(v3(rand(-9, 9), rand(0.5, 9), rand(-9, 9)));
    w.fx.tracer(c, to, i % 2 ? 0xffd060 : 0xff6a3a, 0.8); w.fx.burst(c, 'sparks', 5, 1.2);
    w.audio.play('pop', { pos: c, gain: 0.8, pitch: rand(0.7, 1.4) });
    if (i % 3 === 0) w.fx.light(c, 0xffa040, 5, 7, 0.06);
    if (q?.alive) w.damage(q, { damage: hurt, source: 'chain', point: to });
  });
}
export function smoulder(w: WorldApi, at: THREE.Vector3, secs: number, size = 0.8) {
  const c = at.clone(); for (let t = 0.3; t < secs; t += 0.32) w.after(t, () => w.fx.smoke(c, v3(rand(-0.3, 0.3), rand(1.2, 2), rand(-0.3, 0.3)), size * rand(0.8, 1.3), 0x2c2826, 2.2));
}
/** Cosmetic flash-bang, no damage. */
export function puff(w: WorldApi, at: THREE.Vector3, r = 1.4, style: ExplosionStyle = 'small') { w.fx.explosion(at, style, r); w.audio.play('boom_small', { pos: at, gain: 0.7, pitch: rand(0.9, 1.3) }); }

/** Rolling launch allowance per level, so a warehouse full of rockets stays spectacular instead of fatal to the frame rate. */
const quota = new WeakMap<WorldApi, Record<string, { t: number; n: number }>>();
export function allow(w: WorldApi, kind: string, max: number, windowS: number): boolean {
  let q = quota.get(w); if (!q) quota.set(w, (q = {}));
  const e = (q[kind] ??= { t: w.time, n: 0 }); if (w.time - e.t > windowS) { e.t = w.time; e.n = 0; }
  return e.n++ < max;
}
export function lob(w: WorldApi, kind: 'rocket' | 'firework', at: THREE.Vector3, vel: THREE.Vector3) {
  if (!allow(w, kind, kind === 'rocket' ? 14 : 36, 2.2)) { w.fx.burst(at, 'sparks', 8, 1.2); return; }
  w.launch(kind, at, vel, kind === 'rocket' ? { radius: 5, damage: 380, force: 12, style: 'he' } : { radius: 4, damage: 45, force: 6, style: 'firework' });
}
const _e = v3(), _i = v3(), _a = v3();
/**
 * One frame of being an accidental rocket. `ex` is the exhaust direction in prop space; thrust acts slightly
 * off-centre so the thing loops around. Returns the world exhaust direction (shared vector, copy to keep).
 */
export function thrust(p: Prop, dt: number, w: WorldApi, ex: THREE.Vector3, accel: number, lift: number, wobble: number): THREE.Vector3 {
  const last = (p.state.last ??= p.pos.clone()) as THREE.Vector3, speed = last.distanceTo(p.pos) / Math.max(dt, 0.001); last.copy(p.pos);
  _e.copy(ex).applyQuaternion(p.quat);
  const k = speed > 13 ? 0.15 : 1; _i.copy(_e).multiplyScalar(-accel * k); _i.y += p.pos.y > 7 ? -4 : lift;
  // leash: it should come back and be somebody's problem, not leave the level
  const home = (p.state.home ??= p.pos.clone()) as THREE.Vector3, far = Math.hypot(home.x - p.pos.x, home.z - p.pos.z); if (far > 6) { _i.x += ((home.x - p.pos.x) / far) * 26; _i.z += ((home.z - p.pos.z) / far) * 26; }
  _i.multiplyScalar(p.def.mass * Math.min(dt, 0.033));
  _a.set(wobble, p.size.y * 0.15, wobble * 0.6).applyQuaternion(p.quat).add(p.center);
  w.push(p, _i, _a); return _e;
}
/** Labelled bonus, at most one of each kind every few seconds so a chain does not read like a till receipt. */
export function brag(w: WorldApi, at: THREE.Vector3, label: string, value: number) { if (allow(w, label, 1, 4)) w.bonus(at, label, value); }
