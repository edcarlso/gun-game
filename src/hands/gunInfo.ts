import * as THREE from 'three';
import type { BuiltGun, HandAnchor, MountedWeapon, ReloadType, RigNode } from '../core/types';
import { FINGERS, HOLD } from './handmesh';
import { Arm } from './arm';
import { POSES, type Pose } from './poses';
import { handQ, rot, X } from './xf';

interface Rest { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; /** Rest frame in weapon group space. */ x: X }
export interface Throw { p: THREE.Vector3; r: THREE.Vector3 }
interface Meta { kick?: Partial<Record<RigNode, readonly number[]>>; rot?: Partial<Record<RigNode, readonly number[]>>; manual?: { node: RigNode; move?: readonly number[]; rot?: readonly number[] }; lock?: RigNode }
const v3 = (a?: readonly number[]) => new THREE.Vector3(a?.[0] ?? 0, a?.[1] ?? 0, a?.[2] ?? 0);
const _box = new THREE.Box3(), _v = new THREE.Vector3(), _ray = new THREE.Raycaster();

/** Bounds of `o`'s visible meshes in the space of `space`. */
export function boundsIn(o: THREE.Object3D, space: THREE.Object3D, out = new THREE.Box3()) {
  out.makeEmpty(); space.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(space.matrixWorld).invert(), m = new THREE.Matrix4();
  const walk = (n: THREE.Object3D) => { if (!n.visible) return; const me = n as THREE.Mesh; if (me.isMesh) { if (!me.geometry.boundingBox) me.geometry.computeBoundingBox(); out.union(_box.copy(me.geometry.boundingBox!).applyMatrix4(m.multiplyMatrices(inv, me.matrixWorld))); } for (const c of n.children) walk(c); };
  walk(o); return out;
}

/** Everything the animator needs to know about one weapon, in that weapon's own group space. */
export class WInfo {
  readonly rig: Partial<Record<RigNode, THREE.Object3D>>; readonly rest = new Map<RigNode, Rest>(); readonly type: ReloadType; readonly group: THREE.Group;
  readonly throws = new Map<RigNode, Throw>(); readonly box: THREE.Box3;
  /** Node a hand works: slide, charging handle or bolt. */
  readonly action?: RigNode; readonly actionHand = new X(); readonly well = new X(); readonly wellAxis = new THREE.Vector3(0, -1, 0);
  readonly cargo: { node?: RigNode; rest: X; box: THREE.Box3; size: THREE.Vector3; c: THREE.Vector3 } | null = null;
  constructor(readonly mw: MountedWeapon, readonly i: number) {
    this.rig = mw.built.rig ?? {}; this.type = mw.stats.reloadType; this.group = mw.group; const meta = (mw.group.userData.gun ?? {}) as Meta; this.box = boundsIn(mw.group, mw.group);
    const inv = new THREE.Matrix4().copy(mw.group.matrixWorld).invert();
    for (const [k, o] of Object.entries(this.rig) as [RigNode, THREE.Object3D][]) this.rest.set(k, { o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), x: new X().from(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)) });
    const back = (n: RigNode, d: number) => { const k = meta.kick?.[n] ?? (meta.manual?.node === n ? meta.manual.move : undefined); const far = k && Math.hypot(...k) > 0.028; this.throws.set(n, { p: far ? v3(k) : new THREE.Vector3(0, 0, d), r: v3(meta.manual?.node === n ? meta.manual.rot : undefined) }); };
    back('slide', 0.045); back('charging', 0.07); back('bolt', 0.075); back('pump', 0.085);
    const swing = (n: RigNode, front: number, rear: number, axis: 'x' | 'z' = 'x') => { const o = this.rig[n]; if (!o) return; const g = meta.manual?.node === n && meta.manual.rot ? v3(meta.manual.rot) : null, c = boundsIn(o, o).getCenter(new THREE.Vector3()), r = new THREE.Vector3(); r[axis] = c.z <= 0 ? front : rear; this.throws.set(n, { p: v3(meta.manual?.node === n ? meta.manual.move : undefined), r: g ?? r }); };
    swing('break', -0.75, 0.75); swing('cover', 1.25, -1.25); swing('lever', 0.95, 0.95); swing('crane', 1.45, 1.45, 'z');
    this.action = (['slide', 'charging', 'bolt'] as const).find((n) => this.rig[n]);
    const anchor = (a: HandAnchor) => { const o = mw.built.anchors?.[a]; if (!o) return null; o.updateWorldMatrix(true, false); mw.group.updateWorldMatrix(true, false); return new X().from(new THREE.Matrix4().copy(mw.group.matrixWorld).invert().multiply(o.matrixWorld)); };
    const w = anchor('magwell'); if (w) this.well.copy(w); else this.well.p.set(0, -0.02, 0); this.wellAxis.applyQuaternion(this.well.q);
    this.hasWell = !!w;
    if (this.action) {
      const o = this.rig[this.action]!, ch = anchor('charge'), b = boundsIn(o, mw.group); if (!ch) b.getCenter(this.actionHand.p).setZ(b.max.z - 0.02); else this.actionHand.copy(ch);
      this.actionBox = b;
    }
    const cn = (['mag', 'round'] as const).find((n) => this.rig[n] && !boundsIn(this.rig[n]!, mw.group).isEmpty());
    if (cn) { const o = this.rig[cn]!, box = boundsIn(o, mw.group), c = box.getCenter(new THREE.Vector3()); this.cargo = { node: cn, rest: new X().from(new THREE.Matrix4().copy(mw.group.matrixWorld).invert().multiply(o.matrixWorld)), box, size: box.getSize(new THREE.Vector3()), c }; }
  }
  readonly actionBox?: THREE.Box3; readonly hasWell: boolean;
  /** A point given in weapon group space, expressed in a rig node's own frame so it rides along when the node moves. */
  on(n: RigNode, p: THREE.Vector3 | readonly number[]) { const r = this.rest.get(n)!, v = p instanceof THREE.Vector3 ? p.clone() : v3(p); return v.sub(r.x.p).applyQuaternion(r.x.q.clone().invert()); }
  nodeBox(n: RigNode) { return boundsIn(this.rig[n]!, this.group); }
  /** Loose copy of the magazine / rocket, origin = node origin, hidden junk stripped. Numbered rounds are all there, unless it is the `old` one. */
  cloneCargo(old = false): THREE.Group | null {
    const n = this.cargo?.node; if (!n) return null; const src = this.rig[n]!, g = new THREE.Group(), c = src.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); c.visible = true;
    const prune = (o: THREE.Object3D) => { for (const k of [...o.children]) if (!k.visible && n === 'mag' && (old || !/^r\d/.test(k.name))) o.remove(k); else { if (n === 'round' || !old) k.visible = true; prune(k); } }; prune(c); g.add(c); return g;
  }
  has(n: RigNode) { return !!this.rig[n]; }
  /** Put a node at `v` (0 rest .. 1 open). `rv` lets rotation lead translation, as on a turn-bolt. */
  setRig(n: RigNode, v: number, rv = v) {
    const r = this.rest.get(n), t = this.throws.get(n); if (!r) return;
    if (n === 'cylinder' || n === 'barrels' || n === 'fan') { r.o.quaternion.copy(r.q).multiply(rot(0, 0, v * Math.PI * 2, _q)); return; }
    if (!t) return;
    r.o.position.copy(r.p).addScaledVector(t.p, v); r.o.quaternion.copy(r.q); if (t.r.x || t.r.y || t.r.z) r.o.quaternion.multiply(rot(t.r.x * rv, t.r.y * rv, t.r.z * rv, _q));
  }
  openness(n: RigNode) { const r = this.rest.get(n), t = this.throws.get(n); if (!r || !t) return 0; const l = t.p.lengthSq(); return l > 1e-8 ? THREE.MathUtils.clamp(_v.subVectors(r.o.position, r.p).dot(t.p) / l, 0, 1) : 0; }
  restore() { for (const r of this.rest.values()) { r.o.position.copy(r.p); r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); if (this.vis.has(r.o)) r.o.visible = true; } this.vis.clear(); }
  private vis = new Set<THREE.Object3D>();
  /** Temporarily hide a node; restore() brings it back. */
  show(n: RigNode, on: boolean) { const o = this.rig[n]; if (o) { o.visible = on; this.vis.add(o); } }
}
const _q = new THREE.Quaternion();

export type SupportKind = 'wrap' | 'teacup' | 'cradle' | 'c_clamp' | 'raw' | 'none';
export interface HandTarget { node: THREE.Object3D | null; x: X; pose: Pose }

export class GunInfo {
  readonly w: WInfo[]; readonly root: THREE.Group; readonly samples: Float32Array; readonly eye = new X(); readonly com = new THREE.Vector3(); readonly len: number; readonly underslung: number;
  /** Trigger centre and muzzle in root space. */
  readonly trigger = new THREE.Vector3(0, 0.02, -0.045); readonly muzzle = new THREE.Vector3();
  /** Trigger-finger curl fitted to this gun, per hand side. */
  private readonly grips = new Map<string, HandTarget>(); private readonly supports = new Map<string, HandTarget>();
  constructor(readonly gun: BuiltGun) {
    this.root = gun.root; this.root.updateMatrixWorld(true); this.w = gun.weapons.map((m, i) => new WInfo(m, i)); const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert(), o = gun.optics[0]?.eye;
    if (o) { o.updateWorldMatrix(true, false); this.eye.from(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); } else this.eye.p.set(0, gun.bounds.max.y + 0.01, 0.2);
    gun.bounds.getCenter(this.com); this.len = gun.bounds.max.z - gun.bounds.min.z; this.underslung = gun.weapons.findIndex((m, i) => i > 0 && !!m.def.underslung);
    const tr = this.w[0]!.rig.trigger; if (tr) { const b = boundsIn(tr, this.root); if (!b.isEmpty()) b.getCenter(this.trigger); }
    const mz = gun.weapons[0]!.built.muzzles?.[0]; if (mz) { mz.updateWorldMatrix(true, false); this.muzzle.setFromMatrixPosition(mz.matrixWorld).applyMatrix4(inv); } else this.muzzle.set(0, 0.05, gun.bounds.min.z);
    // Sparse silhouette samples for keeping the crosshair clear.
    const pts: number[] = [], m = new THREE.Matrix4(); let total = 0; this.root.traverseVisible((n) => { const me = n as THREE.Mesh; if (me.isMesh) total += me.geometry.attributes.position!.count; });
    const step = Math.max(3, Math.floor(total / 900) | 1); let c = 0;
    this.root.traverseVisible((n) => { const me = n as THREE.Mesh; if (!me.isMesh) return; m.multiplyMatrices(inv, me.matrixWorld); const p = me.geometry.attributes.position!; for (; c < p.count; c += step) { _v.fromBufferAttribute(p, c).applyMatrix4(m); pts.push(_v.x, _v.y, _v.z); } c -= p.count; });
    this.samples = new Float32Array(pts);
  }
  private _skin: { p: Float32Array; area: number } | null = null;
  /** Points spread evenly over the visible surface, root space, plus the total area. Costs a pass over every triangle, so only contraptions ask for it. */
  get skin() {
    if (this._skin) return this._skin; this.root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert(), m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), tris: number[] = []; let area = 0;
    this.root.traverseVisible((n) => {
      const me = n as THREE.Mesh; if (!me.isMesh || me.name === 'baked') return; m.multiplyMatrices(inv, me.matrixWorld); const p = me.geometry.attributes.position!, ix = me.geometry.index, k = ix ? ix.count : p.count;
      for (let i = 0; i < k; i += 3) { a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m); const s = d.subVectors(b, a).cross(_v.subVectors(c, a)).length() / 2; area += s; tris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, s); }
    });
    const N = 1800, each = area / N, out: number[] = []; let acc = each * 0.5, j = 0;
    for (let i = 0; i < tris.length; i += 10) for (acc += tris[i + 9]!; acc >= each; acc -= each) { let u = (j * 0.7548777) % 1, w = (j++ * 0.5698403) % 1; if (u + w > 1) { u = 1 - u; w = 1 - w; } for (let k = 0; k < 3; k++) out.push(tris[i + k]! + (tris[i + 3 + k]! - tris[i + k]!) * u + (tris[i + 6 + k]! - tris[i + k]!) * w); }
    return (this._skin = { p: new Float32Array(out), area });
  }
  private hit(p: THREE.Vector3, d: THREE.Vector3, far: number) {
    this.root.updateWorldMatrix(true, false); _ray.set(_v.copy(p).applyMatrix4(this.root.matrixWorld), d.clone().transformDirection(this.root.matrixWorld)); _ray.far = far; _ray.near = 0;
    const h = _ray.intersectObject(this.root, true).find((x) => { for (let o: THREE.Object3D | null = x.object; o && o !== this.root; o = o.parent) if (!o.visible) return false; return true; }); return h ? h.distance : far;
  }
  /** Firing hand on the root grip. `flip` = upside-down hold. */
  grip(s: number, flip = false): HandTarget {
    const key = `${s}${flip}`; let g = this.grips.get(key); if (g) return g;
    const node = this.w[0]!.mw.built.anchors?.grip ?? this.root, x = flip ? new X([-0.002 * s, -0.012, 0.006], handQ(s, [s * 0.3, -0.05, -1], [s, 0, 0.3])) : new X([0.003 * s, -0.004, 0.006], handQ(s, [-0.3 * s, -0.06, -1], [-s, 0, 0.3])), pose = new Float32Array(flip ? POSES.pinky : POSES.grip);
    const trig = this.w[0]!.rig.trigger;
    if (trig) {
      node.updateWorldMatrix(true, false); trig.updateWorldMatrix(true, false);
      const inv = new X().world(node).mul(new X().world(node), x).invert(), b = boundsIn(trig, this.root), tp = b.isEmpty() ? new THREE.Vector3().setFromMatrixPosition(trig.matrixWorld) : b.getCenter(new THREE.Vector3()).setZ(b.min.z - 0.007).applyMatrix4(this.root.matrixWorld);
      tp.applyQuaternion(inv.q).add(inv.p); const f = flip ? 3 : 0, base = FINGERS[f]!.base, dy = tp.y - base[1], spread = THREE.MathUtils.clamp(Math.atan2(dy, Math.max(0.02, -(tp.z - base[2]))), -0.45, 0.45), tip = new THREE.Vector3(); let best = 1e9, bm = 0.3, bp = 0.8;
      for (let a = -0.1; a < 1.1; a += 0.06) for (let k = 0.1; k < 1.6; k += 0.08) { Arm.tip(f, a, k, k * 0.55, spread, s, tip); const e = tip.distanceToSquared(tp) + Math.abs(a - 0.35) * 4e-5; if (e < best) { best = e; bm = a; bp = k; } }
      pose.set([bm, bp, bp * 0.55, spread], f * 4);
    }
    this.grips.set(key, (g = { node, x, pose })); return g;
  }
  support(s: number, kind: SupportKind): HandTarget | null {
    if (kind === 'none') return null; const key = `${s}${kind}`; let g = this.supports.get(key); if (g) return g;
    const r = this.root, a = this.w[0]!.mw.built.anchors, an = a?.support, P = POSES;
    // `s` is the support hand's side; -s is where the firing hand's palm sits.
    if (kind === 'wrap') g = { node: a?.grip ?? r, x: new X([0.006 * s, -0.012, -0.012], handQ(s, [-0.42 * s, -0.42, -1], [-s, 0.1, 0.45])), pose: P.wrap };
    else if (kind === 'teacup') { const b = this.w[0]!.cargo?.box ?? this.gun.bounds, bot = Math.min(-0.05, this.w[0]!.cargo ? b.min.y : -0.07); g = { node: r, x: new X([0.004 * s, bot + HOLD - 0.004, 0.012], handQ(s, [-0.75 * s, -0.05, -0.75], [-0.12 * s, 1, 0.05])), pose: P.palm_big }; }
    else {
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), node = an?.parent ?? r; if (an) { an.updateWorldMatrix(true, false); new THREE.Matrix4().copy(r.matrixWorld).invert().multiply(an.matrixWorld).decompose(p, q, new THREE.Vector3()); } else p.set(0, 0.02, Math.max(this.gun.bounds.min.z * 0.55, -0.35));
      const upright = Math.abs(q.x) + Math.abs(q.y) + Math.abs(q.z) > 0.1; let x: X, pose: Pose;
      if (upright && kind !== 'c_clamp') { x = new X(p, q); pose = P.fist; x.q.multiply(handQ(s, [-0.25 * s, 0, -1], [-s, 0, 0.25])); }
      else {
        const d = 0.14, bottom = p.y - d + this.hit(_v.set(p.x, p.y - d, p.z).clone(), new THREE.Vector3(0, 1, 0), d * 1.6), y1 = bottom + 0.022, half = 0.12 - this.hit(new THREE.Vector3(p.x + 0.12 * s, y1, p.z), new THREE.Vector3(-s, 0, 0), 0.12), R = THREE.MathUtils.clamp(half, 0.012, 0.055);
        if (kind === 'c_clamp') { const top = p.y + d - this.hit(new THREE.Vector3(p.x, p.y + d, p.z), new THREE.Vector3(0, -1, 0), d * 1.5), mid = (bottom + Math.min(top, bottom + 0.06)) / 2; x = new X([p.x + s * (R - HOLD), mid - 0.004, p.z - 0.05], handQ(s, [-0.55 * s, -0.5, -0.62], [-s, 0.35, 0.3])); pose = P.c_clamp; }
        else { x = new X([p.x + s * 0.008, bottom + HOLD - 0.002, p.z], handQ(s, [-0.72 * s, 0.16, -0.68], [-0.2 * s, 1, 0.1])); pose = new Float32Array(P.cradle); const open = THREE.MathUtils.clamp((R - 0.022) / 0.03, -0.4, 1); for (let f = 0; f < 4; f++) { pose[f * 4]! -= open * 0.18; pose[f * 4 + 1]! -= open * 0.3; } }
      }
      // Re-express under the anchor's parent so the hand rides pumps and slides.
      node.updateWorldMatrix(true, false); const W = new X().mul(new X().world(r), x); x = new X().mul(new X().world(node).invert(), W); g = { node, x, pose };
    }
    this.supports.set(key, g); return g;
  }
}
