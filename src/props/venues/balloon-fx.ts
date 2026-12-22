import * as THREE from 'three';
import type { HitInfo, Prop, SfxName, WorldApi } from '../../core/types';
import type { PropId } from '../../core/catalog';
import { clamp, lerp, rand, smooth } from '../../core/math';
import { FUSED } from '../smash/fuse';
import { allow } from '../boom/kit';

/** Air space for things that get loose. The level sets it; the default suits an open test floor. */
export const ARENA = { x: 13, y0: 0.5, y1: 8.5, z0: -18, z1: 13 };

// ───────── popping ─────────
/** One balloon of a cluster in prop space, colour as hex. */
export interface Spot { x: number; y: number; z: number; r: number; c: number }
/** A model whose first vertices are its balloons, `verts` each and in order, so popping one is just moving the draw range along. */
export interface Cluster { root: THREE.Object3D; spots: Spot[]; verts: number; spare?: THREE.BufferGeometry[] }

const SOFT = new Set<PropId>(['balloon', 'balloon_bunch', 'balloon_arch', 'balloon_letter', 'balloon_dog']);
export const isSoft = (p: Prop) => SOFT.has(p.def.id);
/** How many more bunches a pop may set off. A shot reaches two along, a blast (which already covers its own ground) none; chain hits carry the rest in `impulse`. */
export const reach = (h: HitInfo) => (h.source === 'chain' ? h.impulse : h.source === 'bullet' ? 2 : 0);
/** Pop every balloonish thing within r, nearest first. */
export function popNear(w: WorldApi, at: THREE.Vector3, r: number, gen: number, max = 12, slow = 0.09): number {
  const l = w.near(at, r).filter(isSoft).sort((a, b) => a.center.distanceToSquared(at) - b.center.distanceToSquared(at)).slice(0, max);
  for (const q of l) w.after(0.03 + q.center.distanceTo(at) * slow + rand(0.05), () => { if (q.alive) w.damage(q, { damage: 60, source: 'chain', impulse: gen, dir: q.center.clone().sub(at).normalize() }); });
  return l.length;
}
const _c = new THREE.Vector3(), _s = new THREE.Vector3();
export function popFx(w: WorldApi, at: THREE.Vector3, r: number, color: number, pitch = rand(0.85, 1.4), gain = 0.8) {
  if (allow(w, 'popsnd', 14, 0.25)) w.audio.play('pop', { pos: at, pitch, gain });
  if (!allow(w, 'popfx', 26, 0.5)) { w.fx.burst(at, 'confetti', 1, 0.6); return; }
  w.fx.shatter({ center: at.clone(), size: _s.setScalar(r * 1.7).clone(), material: 'rubber', colors: [color], count: 4, power: 1.3 }); w.fx.burst(at, 'confetti', 3, 0.7);
}
function shell(b: Cluster) {
  const g = b.spare?.pop(); if (g) return g;
  const src = (b.root.getObjectByName('fused') as THREE.Mesh).geometry, n = new THREE.BufferGeometry();
  for (const k of Object.keys(src.attributes)) n.setAttribute(k, src.attributes[k]!); n.boundingSphere = src.boundingSphere?.clone() ?? null; return n;
}
/** Stand-in for a dying cluster that loses its balloons one at a time, up the scale. `back` runs from the far end. */
export function chainPop(p: Prop, w: WorldApi, b: Cluster, gap: number, back = false, done?: () => void) {
  const g = shell(b), m = new THREE.Mesh(g, FUSED), n = b.spots.length, s = p.scale, pos = p.pos.clone(), q = p.quat.clone(); let live = true;
  g.setDrawRange(0, Infinity); m.position.copy(pos); m.quaternion.copy(q); m.scale.setScalar(s); w.scene.add(m);
  const end = () => { if (!live) return; live = false; m.removeFromParent(); (b.spare ??= []).push(g); }; w.own({ stop: end });
  for (let i = 0; i < n; i++) w.after(i * gap + (i ? rand(gap * 0.6) : 0), () => {
    if (back) g.setDrawRange(0, (n - 1 - i) * b.verts); else g.setDrawRange((i + 1) * b.verts, Infinity);
    const o = b.spots[back ? n - 1 - i : i]!; popFx(w, _c.set(o.x, o.y, o.z).multiplyScalar(s).applyQuaternion(q).add(pos), o.r * s, o.c, 0.75 + (i / n) * 0.75 + rand(0.12));
  });
  w.after(n * gap + 0.12, () => { end(); done?.(); });
}

// ───────── flying ─────────
/** Runs fn every frame until it returns false. For a handful of short-lived stunts, not for props. */
export function drive(w: WorldApi, fn: (dt: number, t: number) => boolean) {
  const t0 = w.time; let last = t0; const tick = () => { const dt = Math.min(w.time - last, 0.05); last = w.time; if (fn(dt, w.time - t0)) w.after(0, tick); }; w.after(0, tick);
}
const airborne = new WeakMap<WorldApi, number>();
/** Move an object under a pivot at `c`, keeping it where it is. */
export function pivot(w: WorldApi, o: THREE.Object3D, c: THREE.Vector3) { const g = new THREE.Group(); g.position.copy(c); w.scene.add(g); g.updateMatrixWorld(); o.updateMatrixWorld(); g.attach(o); return g; }
/** An empty skin flutters to the floor, lies there and is swept away. */
export function limp(w: WorldApi, g: THREE.Object3D, y = 0.06, stay = 5) {
  const k = g.scale.x, from = g.scale.y, x0 = g.rotation.x, z0 = g.rotation.z; let v = 0, down = false;
  drive(w, (dt, t) => {
    if (!down) { v = Math.min(v + 9 * dt, 3.4); g.position.y -= v * dt; g.position.x += Math.sin(t * 9) * dt * 0.8; g.rotation.y += dt * 2; const f = smooth(t / 0.7); g.rotation.x = x0 * (1 - f); g.rotation.z = z0 * (1 - f); g.scale.y = lerp(from, k * 0.1, f); if (g.position.y < y && f >= 1) { g.position.y = y; down = true; w.audio.play('hit_fabric', { pos: g.position, gain: 0.8, pitch: 0.7 }); } return true; }
    if (t > stay) g.scale.multiplyScalar(1 - dt * 6); if (t < stay + 0.8) return true; g.removeFromParent(); return false;
  });
}
export interface Flight { nose: THREE.Vector3; r: number; secs: number; speed?: number; shrink?: number; voice?: SfxName; small?: boolean; up?: number; pops?: number; onEnd?(g: THREE.Object3D): void }
const _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _t = new THREE.Vector3();
/** Lets go of a balloon: it whistles about the hall, bounces off walls and collapses. Returns false when the sky is full. */
export function letGo(w: WorldApi, o: THREE.Object3D, c: THREE.Vector3, h: HitInfo, f: Flight): boolean {
  const n = airborne.get(w) ?? 0; if (n >= (f.small ? 5 : 4)) return false; airborne.set(w, n + 1);
  const g = pivot(w, o, c), sp = f.speed ?? 10, dir = new THREE.Vector3(h.dir.x + rand(-0.8, 0.8), f.up ?? 0.7, h.dir.z + rand(-0.8, 0.8)).normalize(), curl = new THREE.Vector3(rand(-1, 1), rand(-0.4, 0.4), rand(-1, 1));
  const hiss = w.own(w.audio.loop('gas_leak', { pos: c, gain: f.small ? 0.35 : 0.9, pitch: 0.6 })); let turn = 0, spray = 0, blow = 0, feel = 0, roll = 0;
  w.audio.play('firework_whistle', { pos: c, gain: f.small ? 0.35 : 0.7, pitch: f.small ? 1.5 : 0.7 });
  drive(w, (dt, t) => {
    const k = t / f.secs; if (k >= 1) {
      hiss.stop(); airborne.set(w, (airborne.get(w) ?? 1) - 1); w.audio.play('party_horn', { pos: g.position, gain: f.small ? 0.3 : 0.7, pitch: f.small ? 1.5 : 0.55 });
      if (f.onEnd) f.onEnd(g); else limp(w, g); return false;
    }
    if ((turn -= dt) < 0) { turn = rand(0.25, 0.6); curl.set(rand(-1, 1), rand(-0.7, 0.7), rand(-1, 1)).multiplyScalar(4.6); }
    dir.addScaledVector(curl, dt).normalize(); const p = g.position, v = sp * (0.55 + 0.9 * Math.sin(Math.min(1, k * 1.1) * 2.6)); p.addScaledVector(dir, v * dt);
    let hit = false; const m = Math.min(f.r * 0.8, 1.6);
    if (Math.abs(p.x) > ARENA.x - m) { p.x = clamp(p.x, -ARENA.x + m, ARENA.x - m); dir.x = -Math.sign(p.x) * Math.max(0.3, Math.abs(dir.x)); hit = true; }
    if (p.y < ARENA.y0 + m || p.y > ARENA.y1 - m * 0.6) { p.y = clamp(p.y, ARENA.y0 + m, ARENA.y1 - m * 0.6); dir.y = (p.y > 3 ? -1 : 1) * Math.max(0.25, Math.abs(dir.y)); hit = true; }
    if (p.z < ARENA.z0 + m || p.z > ARENA.z1 - m) { p.z = clamp(p.z, ARENA.z0 + m, ARENA.z1 - m); dir.z = (p.z > (ARENA.z0 + ARENA.z1) / 2 ? -1 : 1) * Math.max(0.3, Math.abs(dir.z)); hit = true; }
    if (hit) { dir.normalize(); w.audio.play('hit_rubber', { pos: p, gain: 0.9, pitch: f.small ? 1.3 : 0.6 }); if (!f.small) w.shake(0.08); }
    roll += dt * (f.small ? 14 : 5); g.quaternion.slerp(_q.setFromUnitVectors(f.nose, dir).multiply(_r.setFromAxisAngle(f.nose, roll)), Math.min(1, dt * 7));
    const s = lerp(1, f.shrink ?? 0.42, k ** 0.8), fl = Math.sin(t * 46) * 0.07 * (0.4 + k); g.scale.set(s * (1 + fl), s * (1 - fl), s * (1 + fl * 0.6)); hiss.set({ pos: p, pitch: 0.6 + k * 1.3 });
    if ((spray -= dt) < 0) { spray = 0.05; w.fx.smoke(_t.copy(p).addScaledVector(dir, -f.r * s), _d.copy(dir).multiplyScalar(-5), f.small ? 0.16 : 0.5, 0xffffff, 0.45); }
    if ((blow -= dt) < 0) { blow = rand(0.09, 0.17); w.audio.play(f.voice && Math.random() < 0.3 ? f.voice : 'squeak', { pos: p, gain: f.small ? 0.3 : 0.75, pitch: (f.small ? 0.9 : 0.36) + k * 0.5 + rand(0.16) }); }
    if (f.pops !== 0 && (feel -= dt) < 0) { feel = 0.14; popNear(w, p, f.r * s + 0.2, f.pops ?? 0, 4, 0); if (!f.small) for (const q of w.near(p, f.r * s * 0.7)) if (!q.def.fixed && q.def.mass < 60 && !isSoft(q)) w.push(q, _d.copy(dir).setY(0.4).multiplyScalar(q.def.mass * 2.6)); }
    return true;
  });
  return true;
}
/** When there is no room to fly: it just goes BANG, once, with feeling. */
export function burstBig(w: WorldApi, c: THREE.Vector3, size: THREE.Vector3, colors: number[]) {
  w.fx.explosion(c, 'confetti', clamp(size.length() * 0.7, 0.8, 4)); w.audio.play('boom_small', { pos: c, pitch: 1.4 }); w.audio.play('pop', { pos: c, pitch: 0.45, gain: 1.3 }); w.fx.shatter({ center: c.clone(), size: size.clone(), material: 'rubber', colors, count: 16, power: 1.6 });
}
