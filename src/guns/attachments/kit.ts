import * as THREE from 'three';
import { TAU } from '../../core/math';
import { Sculpt, type Surf } from '../../core/sculpt';
import type { PartBuildCtx, SocketDef } from '../../core/types';

export const BLACK: Surf = ['polymer', '#17181c'];
export const RUBBER: Surf = ['rubber', '#1b1c20'];
export const BRASS: Surf = ['gold', '#d9a13a'];
export const STEEL: Surf = ['steel', '#a8aeb8'];
export const CHROME: Surf = ['chrome', '#f2f6fb'];

/** Empty frame at p, optionally rotated. */
export function frame(p: readonly [number, number, number], r: readonly [number, number, number] = [0, 0, 0]) {
  const o = new THREE.Object3D(); o.position.set(p[0], p[1], p[2]); o.rotation.set(r[0], r[1], r[2]); return o;
}

/** Picatinny clamp gripping the rail below y=0, with a thumb screw. */
export function clamp(s: Sculpt, c: PartBuildCtx, len: number, z = 0, w = 0.026, h = 0.012) {
  s.box(c.dark, w, h, len, { p: [0, h / 2, z] });
  s.box(c.dark, w + 0.004, 0.006, len * 0.82, { p: [0, -0.002, z] });
  for (const k of len > 0.05 ? [-0.3, 0.3] : [0]) {
    s.cyl(STEEL, 0.0045, 0.0045, 0.005, { p: [w / 2 + 0.004, 0.003, z + k * len] }, 'x', 6);
  }
  return s;
}

/** Slotted rail strip whose top surface is at y. */
export function rail(s: Sculpt, c: PartBuildCtx, y: number, z: number, len: number, w = 0.02, x = 0, rz = 0) {
  const n = Math.max(2, Math.round(len / 0.011)), up = [-Math.sin(rz), Math.cos(rz)] as const;
  const at = (d: number, zz: number): [number, number, number] => [x + up[0] * d, y + up[1] * d, zz];
  s.box(c.dark, w * 0.8, 0.004, len, { p: at(-0.005, z), r: [0, 0, rz] });
  for (let i = 0; i < n; i++) s.box(c.dark, w, 0.003, (len / n) * 0.6, { p: at(-0.0015, z - len / 2 + (len * (i + 0.5)) / n), r: [0, 0, rz] });
  return s;
}

export const topSocket = (y: number, z: number, len: number, label = 'Top Rail'): SocketDef => ({ id: 'top', type: 'rail', face: 'up', p: [0, y, z], label, len });

/** Ring of small notches around the Z axis: knurling, turret grips. */
export function knurl(s: Sculpt, surf: Surf, r: number, len: number, p: readonly [number, number, number], n = 14, axis: 'x' | 'y' | 'z' = 'z') {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r, t = r * 0.16;
    if (axis === 'z') s.box(surf, t, t, len, { p: [p[0] + u, p[1] + v, p[2]], r: [0, 0, a] });
    else if (axis === 'y') s.box(surf, t, len, t, { p: [p[0] + u, p[1], p[2] + v], r: [0, -a, 0] });
    else s.box(surf, len, t, t, { p: [p[0], p[1] + u, p[2] + v], r: [a, 0, 0] });
  }
  return s;
}

/** Flat double-sided-ish glow disc/lens pair facing both ways along Z. */
export function lens(s: Sculpt, surf: Surf, r: number, z: number, y: number, x = 0) {
  return s.cyl(surf, r, r, 0.0015, { p: [x, y, z] }, 'z', 20);
}

/** Detects shots from the "seconds since fired" clock. */
export function shotWatcher() {
  let last = Infinity;
  return (fired: number) => { const shot = fired < last - 1e-4 && fired < 0.2; last = fired; return shot; };
}

/** Helix points along Z. */
export function helix(r: number, len: number, turns: number, per = 10): [number, number, number][] {
  const out: [number, number, number][] = [], n = turns * per;
  for (let i = 0; i <= n; i++) { const a = (i / per) * TAU; out.push([Math.cos(a) * r, Math.sin(a) * r, (i / n) * len]); }
  return out;
}

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), _q = new THREE.Quaternion();
/** World-space verlet pendulum: it swings from gun sway, turning and recoil without being told about any of them. */
export class Pendulum {
  private bob = new THREE.Vector3(); private prev = new THREE.Vector3(); private live = false;
  constructor(public pivot: THREE.Object3D, private len: number, private drag = 1.6) {}
  kick(x: number, y: number, z: number) { this.prev.x -= x * this.len; this.prev.y -= y * this.len; this.prev.z -= z * this.len; }
  update(dt: number) {
    const parent = this.pivot.parent; if (!parent || dt <= 0) return;
    _p.copy(this.pivot.position).applyMatrix4(parent.matrixWorld);
    if (!this.live || this.bob.distanceToSquared(_p) > 9 * this.len * this.len) { this.bob.copy(_p); this.bob.y -= this.len; this.prev.copy(this.bob); this.live = true; }
    const h = Math.min(dt, 0.033), keep = Math.exp(-this.drag * h);
    _d.subVectors(this.bob, this.prev).multiplyScalar(keep); this.prev.copy(this.bob);
    this.bob.add(_d); this.bob.y -= 9.8 * h * h;
    _d.subVectors(this.bob, _p).setLength(this.len); this.bob.addVectors(_p, _d);
    parent.getWorldQuaternion(_q).invert(); _d.normalize().applyQuaternion(_q);
    this.pivot.quaternion.setFromUnitVectors(DOWN, _d);
  }
}

/** Private glow material for parts that animate their colour. Disposed with the gun. */
export function ownGlow(color: THREE.ColorRepresentation, additive = false) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...(additive ? { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } : {}) });
}
