import * as THREE from 'three';
import type { BurstKind, HitInfo, MaterialKind, Prop, PropDef, SfxName, WorldApi } from '../../core/types';
import type { PropId } from '../../core/catalog';
import { clamp, pick, rand } from '../../core/math';
import { FUSED, FUSED_DEAD } from './fuse';

const _v = new THREE.Vector3();
/** Local prop-space point to world. */
export const at = (p: Prop, x: number, y: number, z: number) => { const s = p.object?.scale.x ?? 1; return new THREE.Vector3(x * s, y * s, z * s).applyQuaternion(p.quat).add(p.pos); };
/** World point to local prop space. */
export const local = (p: Prop, v: THREE.Vector3) => v.clone().sub(p.pos).applyQuaternion(p.quat.clone().invert()).divideScalar(p.object?.scale.x ?? 1);
/** Prop's front (+Z) in world space, times k, plus lift. */
export const front = (p: Prop, k = 1, up = 0) => new THREE.Vector3(0, 0, k).applyQuaternion(p.quat).add(_v.set(0, up, 0));
export const rvel = (h: number, up: number) => new THREE.Vector3(rand(-h, h), rand(up * 0.5, up), rand(-h, h));
/** Velocity for a chunk knocked loose by this hit. */
export const knock = (h: HitInfo, k = 3, up = 3) => new THREE.Vector3(h.dir.x * k + rand(-1, 1), Math.max(0, h.dir.y) * k + rand(up * 0.6, up * 1.2), h.dir.z * k + rand(-1, 1));

export interface BreakOpts { colors?: number[]; count?: number; power?: number; sound?: SfxName; pitch?: number; gain?: number; material?: MaterialKind; bursts?: [BurstKind, number][]; center?: THREE.Vector3; size?: THREE.Vector3 }
/** World's default break, but with per-variant colours. Returns true so onDestroy can `return smash(...)`. */
export function smash(p: Prop, h: HitInfo, w: WorldApi, o: BreakOpts = {}): true {
  const d = p.def, m = o.material ?? d.material, size = o.size ?? p.size, sm = clamp(Math.cbrt(size.x * size.y * size.z), 0.05, 2), c = o.center ?? p.center, blast = h.source === 'blast', sh = d.shatter || undefined;
  w.audio.play(o.sound ?? d.sound ?? (`break_${m}` as SfxName), { pos: c, pitch: (o.pitch ?? clamp(1.25 - sm * 0.35, 0.6, 1.25)) * rand(0.92, 1.08), gain: o.gain ?? clamp(0.5 + sm, 0.5, 1.2) });
  w.fx.shatter({ center: c.clone(), size, quat: p.quat, material: m, colors: o.colors ?? sh?.colors ?? [0xcccccc], count: o.count ?? sh?.count, from: blast ? h.point : h.point.clone().addScaledVector(h.dir, -0.3), power: (o.power ?? sh?.power ?? 1) * (blast ? 2 : 1) });
  for (const [k, n] of o.bursts ?? d.bursts ?? []) w.fx.burst(c, k, n, 1);
  return true;
}

/** Take a named node (or, with no name, the whole visible model minus its rope) off the prop as a free object ready for w.debris. */
export function detach(p: Prop, name?: string): THREE.Object3D | null {
  if (!p.object) return null;
  p.object.updateWorldMatrix(true, true);
  if (name) {
    const n = p.object.getObjectByName(name); if (!n || !n.visible) return null;
    n.matrixWorld.decompose(n.position, n.quaternion, n.scale); n.removeFromParent(); n.name = ''; return n;
  }
  const g = new THREE.Group(); g.position.copy(p.object.position); g.quaternion.copy(p.object.quaternion); g.scale.copy(p.object.scale);
  for (const c of [...p.object.children]) if (c.name !== 'rope') g.add(c);
  return g;
}
export const node = (p: Prop, name: string) => p.object?.getObjectByName(name);
/** Cached node lookup for per-frame use. */
export const spun = (p: Prop, name: string): THREE.Object3D | undefined => (p.state['_' + name] ??= node(p, name));

/** Fling real props out of something (cans from a vending machine, plates from a cabinet). */
export function spill(w: WorldApi, id: PropId, from: THREE.Vector3, vel: THREE.Vector3, mass: number, variant?: number) {
  const q = w.spawn(id, from, { variant, ry: rand(6.28), asleep: false }); w.push(q, vel.clone().multiplyScalar(mass)); return q;
}
/** Repeat fn n times, `gap` seconds apart. */
export function repeat(w: WorldApi, n: number, gap: number, fn: (i: number) => void) { for (let i = 0; i < n; i++) w.after(i * gap, () => fn(i)); }
/** Geyser: a jet plus an invisible hand that throws anything nearby into the air. */
export function geyser(w: WorldApi, p: THREE.Vector3, seconds: number, radius = 1.1, kick = 5) {
  const o = p.clone(), up = new THREE.Vector3(0, 1, 0); w.fx.jet(o, up, 'water', seconds); w.audio.play('splash', { pos: o, gain: 1 });
  repeat(w, Math.round(seconds / 0.3), 0.3, (i) => {
    if (i % 2 === 0) w.fx.burst(o, 'water', 8, 1.6, up);
    if (i % 3 === 0) w.audio.play('splash', { pos: o, gain: 0.35, pitch: rand(0.8, 1.2) });
    for (const q of w.near(_v.copy(o).setY(o.y + 0.6), radius)) if (!q.def.fixed && q.def.mass < 300) w.push(q, new THREE.Vector3(rand(-0.4, 0.4), 1, rand(-0.4, 0.4)).multiplyScalar(kick * q.def.mass));
  });
}
/** Damage-stage tracker: calls fn(stage) once each time hp falls under one of the fractions. Call from onHit. */
export function stages(p: Prop, h: HitInfo, fracs: readonly number[], fn: (i: number) => void) {
  const hp = p.hp - (p.def.armor && h.damage < p.def.armor ? 0 : h.damage); let s: number = p.state.stage ?? 0;
  while (s < fracs.length && hp < p.def.hp * fracs[s]! && hp > 0) fn(s++);
  p.state.stage = s;
}
/** Counts kills in quick succession; returns the running total. */
const streaks = new WeakMap<WorldApi, Map<string, { t: number; n: number }>>();
export function streak(w: WorldApi, key: string, window: number) {
  let m = streaks.get(w); if (!m) streaks.set(w, (m = new Map())); const s = m.get(key);
  if (s && w.time - s.t < window) { s.t = w.time; return ++s.n; } m.set(key, { t: w.time, n: 1 }); return 1;
}
export const chance = (p: number) => Math.random() < p;
export { pick, rand };
/** The dead machine falls over: lights out, whole body becomes one tumbling chunk. */
export function topple(p: Prop, h: HitInfo, w: WorldApi, mass: number, life = 9) {
  const o = detach(p); if (!o) return; o.traverse((c) => { const m = c as THREE.Mesh; if (m.material === FUSED) m.material = FUSED_DEAD; });
  const blast = h.source === 'blast' ? 2.2 : 1, a = Math.atan2(h.dir.x, h.dir.z), k = 1.7 * blast;
  w.debris(o, { vel: new THREE.Vector3(h.dir.x * k, 1.6 * blast, h.dir.z * k), spin: new THREE.Vector3(Math.cos(a) * 2.1 * blast, rand(-0.8, 0.8), -Math.sin(a) * 2.1 * blast), mass, life, trail: blast > 1 ? 'smoke' : undefined });
  w.after(0.75, () => w.audio.play('thud', { pos: p.pos, gain: 1, pitch: 0.75 }));
}
/**
 * Collider for tall thin things that must stay standing. Lone slim cylinders slowly walk and topple once woken, so use a
 * boxy foot (which also gets half the mass, keeping the centre of gravity low) under a slimmer body.
 */
export const upright = (r: number, h: number, top = r * 0.8) => [{ k: 'box', half: [r, h * 0.14, r], p: [0, h * 0.14, 0] }, { k: 'box', half: [top, h * 0.43, top], p: [0, h * 0.57, 0] }] as const satisfies PropDef['colliders'];
