import * as THREE from 'three';
import type { HitInfo, Prop } from '../core/types';
import type { World } from '../game/world';
import { clamp, lerp, rand } from '../core/math';
import { lands } from './landmarks';
import { FUSED } from './smash/fuse';
import { whiteUv } from './smash/atlas';
import { dim } from './steel';

/**
 * A sign has had enough: it is a sheet with four bolts, and this is what becomes of them. First a corner folds, then a bolt goes and it hangs from the other one, then it comes down.
 * Nothing is prepared for it. A sign stays in whatever mesh it was merged into, and the first time it bends somebody goes and looks which corners in there are its own; from then on only those are
 * moved, so a bent sign costs no draw call and a whole one costs nothing at all. `Sheet` knows nothing about music, money or colliders: that is `knell`, `World.fell` and `sings`.
 */
/** One round of the .22, by which all of this is measured. */ const ROUND = 17;
/** Rounds of the .22 it takes: twenty for a lunch menu, thirty for a shop front. Wood and paper a quarter of that. */
export const toll = (area: number, dull = false) => { const n = clamp(20 + 2.94 * Math.log(area / 0.4), 20, 30); return ROUND * Math.round(dull ? n / 4 : n); };
/** Next to nothing: there are thirty in the shop. */ export const price = (area: number) => clamp(Math.round(1 + area), 1, 8);
/** How far gone it is when it folds, and when the bolt goes. */ export const BENT = 0.34, LOOSE = 0.67;
/** Round the face, and behind it: a frame, a board, a row of bulbs. */ const EDGE = 0.24, DEEP = 0.34, FRONT = 0.24;
/** How far down it swings at most. */ const DROOP = 0.62;
/** Burning: a strip of black every so many metres, how uneven its edge is, as a share of the height, how wide the part that glows, metres, and how dark all the rest gets. */ const STRIP = 0.14, RAGGED = 0.3, HOT = 0.035, SOOT = 0.1;

export interface SheetSpec {
  /** Its middle, x to the right, y up, z towards whoever reads it: in the level, or in the model if it is on a `prop`. */ at: THREE.Matrix4; w: number; h: number; takes: number;
  prop?: Prop; /** What it is made of, if it does not ring. */ dull?: 'wood' | 'paper'; /** Letters with nothing behind them: neon. Breaks like the rest of them, but does not burn. */ bare?: boolean; /** The bolt that holds: the left one is -1. Left out, the one further from where he hit it. */ pin?: 1 | -1; /** Something is in the way right under it: how far it may hang down, radians. */ sag?: number; /** A box rather than a sheet: twists as a whole. */ stiff?: boolean;
}
/** Some corners of one mesh. */ interface Part { m: THREE.Mesh; ids: number[]; /** By threes. */ tris: number[]; at: Float32Array; n: Float32Array; to: THREE.Matrix4; runs: [number, number][]; /** A mesh that fire put there. */ own?: boolean }
/** The black on one side of it: `edge` is how late each strip is. */ interface Char { part: Part; x: number; w: number; lo: number; hi: number; edge: number[] }
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _r = new THREE.Matrix3();

export class Sheet {
  worn = 0; /** 0 whole, 1 bent, 2 hanging. */ stage = 0; gone = false; /** Further back is the other side of the same sign. */ back = 0;
  private parts: Part[] | null = null; private a = 0; private v = 0; private down = 0; private b = 0; /** Where he hits it, left or right. */ private side = 0; private corner: readonly [number, number] = [1, 1]; pin: 1 | -1 = -1;
  constructor(readonly w: World, readonly o: SheetSpec) {}
  /** From its own space to the level's. */
  place(out = new THREE.Matrix4()) { const { prop: p, at } = this.o; if (!p) return out.copy(at); if (p.object) { p.object.updateWorldMatrix(true, false); return out.multiplyMatrices(p.object.matrixWorld, at); } return out.compose(p.pos, p.quat, _q.setScalar((p as Prop & { scale: number }).scale)).multiply(at); }
  /** Which way it faces. */ get yaw() { const e = this.o.at.elements; return Math.atan2(e[8]!, e[10]!); }
  get middle() { return new THREE.Vector3(0, 0, -this.back / 2).applyMatrix4(this.place(_m)); }
  /** Is this point, in its own space, on it? As it hangs. */
  holds(x: number, y: number, slack = 0) { const a = this.stage === 2 ? -this.pin * this.a : 0; if (a) [x, y] = this.turn(x, y, a); return Math.abs(x) < this.o.w / 2 + slack && Math.abs(y) < this.o.h / 2 + slack; }
  /** Round the bolt that holds. */ private turn(x: number, y: number, a: number): [number, number] { const px = (this.pin * this.o.w) / 2, py = this.o.h / 2, c = Math.cos(a), s = Math.sin(a); x -= px; y -= py; return [px + c * x - s * y, py + s * x + c * y]; }
  /** Something in the level that was part of it before it hung: puts it where that is now. */
  askew(mid: THREE.Vector3, o: THREE.Object3D) { if (this.stage < 2 || !this.a) return; const m = this.place(new THREE.Matrix4()), inv = m.clone().invert(), l = mid.clone().applyMatrix4(inv), { w, h } = this.o, x = (this.pin * w) / 2; if (Math.abs(l.x) > w / 2 + 0.1 || Math.abs(l.y) > h / 2 + 0.1 || l.z > 0.4 || l.z < -this.back - 0.4) return; const s = o.scale.clone(); m.multiply(_m.makeTranslation(x, h / 2, 0)).multiply(_m.makeRotationZ(this.pin * this.a)).multiply(_m.makeTranslation(-x, -h / 2, 0)).multiply(inv).multiply(_m.compose(o.position, o.quaternion, _q.setScalar(1))).decompose(o.position, o.quaternion, _q); o.scale.copy(s); o.updateMatrixWorld(true); }
  /** Where its middle is, and how far round it has gone: for whoever keeps a collider there. While it swings too: he shoots at what he sees. */ get hang() { const a = this.stage === 2 ? this.pin * this.a : 0, [x, y] = this.turn(0, 0, a); return { x, y, a }; }

  /** The same for one point of it, from its own space into the level. */
  at(x: number, y: number, z: number, out: THREE.Vector3) { const [X, Y] = this.turn(x, y, this.stage === 2 ? this.pin * this.a : 0); return out.set(X, Y, z).applyMatrix4(this.place(_m)); }
  /** Metres from it, as it hung when it was whole. */
  gap(p: THREE.Vector3) { const { x, y, z } = _p.copy(p).applyMatrix4(this.place(_m).invert()); return Math.hypot(Math.max(0, Math.abs(x) - this.o.w / 2), Math.max(0, Math.abs(y) - this.o.h / 2), Math.max(0, z, -this.back - z)); }

  /** A hit. True: that was the last one, and somebody had better call `fall`. */
  take(h: Pick<HitInfo, 'point' | 'damage' | 'dir'> & Partial<Pick<HitInfo, 'source'>>): boolean {
    if (this.gone) return false; const { w, h: high, takes, dull } = this.o; this.worn += h.damage; const l = _p.copy(h.point).applyMatrix4(this.place(_m).invert()), was = this.stage; this.side += clamp(l.x / (w / 2), -1, 1) * h.damage; const k = this.worn / takes; if (k >= 1 - 1e-6) return true; if (k < BENT) return false;
    if (!was) { const right = this.side >= 0; this.corner = this.back ? (right ? [1, -1] : [-1, 1]) : right ? [1, 1] : [-1, -1]; this.pin = this.o.pin ?? (right ? -1 : 1); this.stage = 1; this.w.over(this); if (!dull) this.w.audio.play('clank', { pos: h.point, gain: 0.5, pitch: 0.8 }); }
    // Away from whoever stands behind it; a sign on a wall has nobody there, and a wall.
    this.b = (this.back && !this.o.prop /* those have their posts there */ ? -1 : 1) * Math.min(w, high) * (dull ? 0.08 : 0.16 + 0.24 * clamp((k - BENT) / (LOOSE - BENT)));
    if (k >= LOOSE && this.stage < 2) this.loosen(); else if (this.stage === 2 && h.source !== 'fire') this.v += clamp(((this.pin * l.x) / w - 0.5) * h.damage * 0.03 / (w + 0.5), -0.9, 0.9); // a round on the far end shakes it
    this.pose(this.a, this.b); if (this.stage === 2) this.w.loose.add(this); return false;
  }
  /** There goes a bolt. */
  private loosen() {
    const { w: wide, h: high, dull } = this.o, { w } = this, m = this.place(_m).clone(), k = m.getMaxScaleOnAxis(), at = _p.set((-this.pin * wide) / 2, high / 2, 0.02).applyMatrix4(m).clone(), foot = new THREE.Vector3(0, -high / 2 - 0.03, 0).applyMatrix4(m), room = foot.y - (w.fx.ground?.(foot.x, foot.y, foot.z) ?? 0);
    this.stage = 2; this.down = Math.max(0.1, Math.min(this.o.sag ?? DROOP, Math.atan2(wide, high) * 0.8, Math.asin(clamp((room * 0.55) / (wide * k), 0, 1)))); this.v = 0;
    w.fx.casing(at, new THREE.Vector3(-this.pin * rand(0.6, 1.6), rand(1.5, 2.6), rand(1.2, 2.4)).transformDirection(m).multiplyScalar(2.6), 'big'); w.fx.burst(at, dull ? 'dust' : 'sparks', 10, 0.9); w.audio.play(dull ? 'wood_creak' : 'clank', { pos: at, gain: 0.7, pitch: dull ? 1.6 : 1.45 }); if (!dull) w.audio.play('gong_tin', { pos: at, gain: 0.35, pitch: 1.5, delay: 0.12 });
    w.slacken(this); if (this.lit()) this.out(at);
  }
  /** Swings until it has got used to it. */
  update(dt: number): boolean {
    if (this.gone || this.stage < 2) return false; dt = Math.min(dt, 1 / 30); const f = clamp(3.4 / Math.sqrt(Math.max(0.12, this.o.w / 2)), 2.2, 7); this.v += (f * f * (this.down - this.a) - 0.9 * this.v) * dt; this.a += this.v * dt; if (this.a < 0) { this.a = 0; this.v *= -0.4; }
    const still = Math.abs(this.v) < 0.012 && Math.abs(this.a - this.down) < 0.006; if (still) { this.a = this.down; this.v = 0; } this.pose(this.a, this.b); return !still;
  }

  // ── which corners are its own ──
  private *meshes(): Iterable<THREE.Mesh> { const { prop } = this.o; if (!prop) { yield* this.w.drawn(); return; } const l: THREE.Mesh[] = []; prop.object?.traverse((c) => { if ((c as THREE.Mesh).isMesh && c.visible) l.push(c as THREE.Mesh); }); yield* l; }
  /** Everything that lies within the sign and its frame, whole shapes only: a wall it hangs on reaches further, and stays. */
  private grab(): Part[] {
    if (this.parts) return this.parts; const { prop } = this.o, out: Part[] = (this.parts = []); if (prop) this.w.single(prop); const at = this.place(new THREE.Matrix4()), inv = at.clone().invert(), hx = this.o.w / 2 + Math.min(EDGE, 0.1 + this.o.w * 0.03), hy = this.o.h / 2 + Math.min(EDGE, 0.1 + this.o.h * 0.08), lo = -this.back - (this.back ? FRONT : DEEP), hi = FRONT, mid = new THREE.Vector3(0, 0, (lo + hi) / 2), far = Math.hypot(hx, hy, (hi - lo) / 2);
    for (const m of this.meshes()) {
      m.updateWorldMatrix(true, false); const g = m.geometry, P = g.attributes.position?.array, to = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld); if (!P) continue; const k = to.getMaxScaleOnAxis(), back = to.clone().invert(); if (!Number.isFinite(back.elements[0]!)) continue; const c = _q.copy(mid).applyMatrix4(back).clone(), r = far / k; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere!.center.distanceTo(c) > g.boundingSphere!.radius + r) continue;
      const I = g.index?.array, n = I ? I.length : P.length / 3, near: number[] = [], whole: boolean[] = [], e = to.elements, spared = this.w.grown(m), id = (i: number) => (I ? I[i]! : i);
      const box = (i: number) => { const x = P[i * 3]!, y = P[i * 3 + 1]!, z = P[i * 3 + 2]!; if (Math.abs(x - c.x) > r || Math.abs(y - c.y) > r || Math.abs(z - c.z) > r) return false; const u = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, v = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, q = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!; return Math.abs(u) < hx && Math.abs(v) < hy && q > lo && q < hi; };
      for (let t = 0; t < n; t += 3) { const a = box(id(t)), b = box(id(t + 1)), d = box(id(t + 2)); if (!(a || b || d) || spared(id(t))) continue; near.push(t); whole.push(a && b && d); } if (!near.length) continue;
      // Shapes: triangles that have a corner in common.
      const up = near.map((_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, seen = new Map<string, number>(); near.forEach((t, i) => { for (let j = 0; j < 3; j++) { const o = id(t + j) * 3, key = `${Math.round(P[o]! * 2000)},${Math.round(P[o + 1]! * 2000)},${Math.round(P[o + 2]! * 2000)}`, s = seen.get(key); if (s === undefined) seen.set(key, i); else up[top(i)] = top(s); } });
      const shapes = new Map<number, { l: number[]; ok: boolean; box: THREE.Box3 }>(); near.forEach((t, i) => { const q = top(i); let s = shapes.get(q); if (!s) shapes.set(q, (s = { l: [], ok: true, box: new THREE.Box3() })); s.l.push(t); s.ok &&= whole[i]!; if (s.ok) for (let j = 0; j < 3; j++) s.box.expandByPoint(_p.fromArray(P, id(t + j) * 3).applyMatrix4(to)); });
      const tris: number[] = []; for (const { l, ok, box: b } of shapes.values()) if (ok && this.mine(b)) for (const t of l) tris.push(id(t), id(t + 1), id(t + 2)); if (!tris.length) continue;
      const ids = [...new Set(tris)].sort((a, b) => a - b), pos = new Float32Array(ids.length * 3), nor = new Float32Array(ids.length * 3), N = g.attributes.normal?.array, runs: [number, number][] = []; _r.getNormalMatrix(to); ids.forEach((v, i) => { _p.fromArray(P, v * 3).applyMatrix4(to).toArray(pos, i * 3); if (N) _n.fromArray(N, v * 3).applyMatrix3(_r).normalize().toArray(nor, i * 3); const q = runs.at(-1); if (q && v - q[1] < 48) q[1] = v + 1; else runs.push([v, v + 1]); });
      if (prop) { m.geometry = this.w.own(g.clone()); m.geometry.userData = {}; } out.push({ m, ids, tris, at: pos, n: nor, to: back, runs });
    }
    return out;
  }
  /** In front, or as big as a frame. Small things behind it are the wall's. */
  private mine(b: THREE.Box3) { const { w, h } = this.o; return b.max.z > -0.12 || (!!this.back && b.min.z < -this.back + 0.02) || b.max.x - b.min.x > w * 0.5 || b.max.y - b.min.y > h * 0.5; }
  private lit() { return this.grab().some(({ m, ids, own }) => { if (own) return false; const x = m.material as THREE.MeshBasicMaterial, s = m.geometry.attributes.surf; return (x.isMeshBasicMaterial && !!x.userData.sign) || (!!s && ids.some((i) => s.getZ(i) > 0.5)); }); }
  /** The lights in it go. A lit face has a mesh of its own as a rule, and then that takes the other material; where it shares one, it goes dark when it comes down. */
  private out(at: THREE.Vector3) {
    const { w } = this; w.fx.burst(at, 'sparks', 26, 1.5); w.fx.light(at, 0x9fd8ff, 9, 8, 0.14); w.audio.play('zap', { pos: at, gain: 0.7 });
    for (const { m, ids, own } of this.grab()) { if (own) continue; const g = m.geometry, s = g.attributes.surf as THREE.BufferAttribute | undefined, c = g.attributes.color as THREE.BufferAttribute | undefined; if (!s) { if (ids.length === g.attributes.position!.count) dim(m); continue; } let any = false; for (const i of ids) if (s.getZ(i) > 0.5) { s.setZ(i, 0); c?.setXYZ(i, c.getX(i) * 0.3, c.getY(i) * 0.3, c.getZ(i) * 0.3); any = true; } if (any) { s.needsUpdate = true; if (c) c.needsUpdate = true; } }
  }

  // ── where they go ──
  /** How much of the fold is here: all of it in the corner that goes, none in the others. The crease is the one its two triangles have anyway. */
  private fold(x: number, y: number) { const u = (2 * x) / this.o.w, v = (2 * y) / this.o.h, [cx, cy] = this.corner; return this.o.stiff ? (1 + u * cx) / 2 : cx === cy ? Math.max(0, Math.min(1 + u * cx, 1 + v * cy)) / 2 : Math.max(0, (u - v) * cx) / 2; }
  /** One mesh of it, hanging `a` and folded by `b`. */
  private bend({ m, ids, at, n, to, runs }: Part, a: number, b: number) {
    const t = this.pin * a, c = Math.cos(t), s = Math.sin(t), { w, h } = this.o, e = 0.01;
    const P = m.geometry.attributes.position as THREE.BufferAttribute, N = m.geometry.attributes.normal as THREE.BufferAttribute | undefined, up = this.o.prop && (m.material as THREE.Material).userData.sign ? Math.abs(b) * 0.14 : 0; /* print on a box that folds along a slightly different line */ _r.getNormalMatrix(to);
    if (!a && !b && !up) { ids.forEach((v, i) => { _p.fromArray(at, i * 3).applyMatrix4(to); P.setXYZ(v, _p.x, _p.y, _p.z); }); for (const [from, till] of runs) P.addUpdateRange(from * 3, (till - from) * 3); P.needsUpdate = true; return; } // flat: only fire asks for that
    ids.forEach((v, i) => {
      const x = at[i * 3]!, y = at[i * 3 + 1]!, f = this.fold(x, y), [X, Y] = this.turn(x, y, t); _p.set(X, Y, at[i * 3 + 2]! + f * b + (a ? 0.012 : 0) + up * Math.sign(n[i * 3 + 2]!)).applyMatrix4(to); P.setXYZ(v, _p.x, _p.y, _p.z); if (!N) return;
      const ex = x > 0 ? -e * w : e * w, ey = y > 0 ? -e * h : e * h, nz = n[i * 3 + 2]!, nx = n[i * 3]! - ((this.fold(x + ex, y) - f) / ex) * b * nz, ny = n[i * 3 + 1]! - ((this.fold(x, y + ey) - f) / ey) * b * nz; _n.set(c * nx - s * ny, s * nx + c * ny, nz).applyMatrix3(_r).normalize(); N.setXYZ(v, _n.x, _n.y, _n.z);
    });
    for (const q of N ? [P, N] : [P]) { for (const [from, till] of runs) q.addUpdateRange(from * 3, (till - from) * 3); q.needsUpdate = true; }
  }
  private pose(a: number, b: number) {
    const t = this.pin * a, { w, h } = this.o, old = this.last; for (const q of this.grab()) this.bend(q, a, b);
    // The holes he made go along.
    const m = this.place(new THREE.Matrix4()), inv = m.clone().invert(), k = m.getMaxScaleOnAxis(), to = t - old.t, C = Math.cos(to), S = Math.sin(to), way = (d: THREE.Vector3) => { d.transformDirection(inv); d.set(C * d.x - S * d.y, S * d.x + C * d.y, d.z).transformDirection(m); };
    this.w.fx.carry(_q.setFromMatrixPosition(m).clone(), Math.hypot(w, h) * k, (p, u, v) => { p.applyMatrix4(inv); let [x, y] = this.turn(p.x, p.y, -old.t); const f = this.fold(x, y), z = p.z - f * old.b; if (Math.abs(x) > w / 2 + 0.05 || Math.abs(y) > h / 2 + 0.05 || z > 0.09 || z < -this.back - 0.09) return false; [x, y] = this.turn(x, y, t); p.set(x, y, z + f * b).applyMatrix4(m); way(u); way(v); return true; }); this.last = { t, b };
  }
  private last = { t: 0, b: 0 };

  // ── on fire ──
  private char: Char[] | null = null; private tint: { c: THREE.BufferAttribute; q: Part; was: Float32Array; k: Float32Array }[] = [];
  /** Fire has been here. */ get black() { return !!this.char; }
  /** Burnt so far, 0..1: black climbs over the face from below behind an edge that glows, and what it is mounted on gets darker. The black is a mesh of its own, one for both sides and only for as long as it burns: the face is shared with whoever says the same. */
  scorch(u: number) {
    if (this.gone) return; const cs = (this.char ??= this.blacken());
    for (const { part, x, w, lo, hi, edge } of cs) {
      const n = edge.length, { at } = part; edge.forEach((late, i) => { const f = lerp(lo, hi, clamp(u * (1 + RAGGED) - RAGGED * late)), g = f > lo && f < hi ? Math.min(hi, f + HOT) : f, X = x + (i / (n - 1)) * w; [lo, clamp((X * this.o.h) / this.o.w, lo, f) /* the crease, or the face looks out in front of it */, f, f, g].forEach((y, j) => { const o = (i * 5 + j) * 3; at[o] = X; at[o + 1] = y; }); }); this.bend(part, this.stage === 2 ? this.a : 0, this.b);
    }
    for (const { c, q, was, k } of this.tint) { q.ids.forEach((v, i) => { const s = lerp(1, SOOT, clamp(u * 1.5 - k[i]! * 0.5)); c.setXYZ(v, was[i * 3]! * s, was[i * 3 + 1]! * s, was[i * 3 + 2]! * s); }); for (const [from, till] of q.runs) c.addUpdateRange(from * c.itemSize, (till - from) * c.itemSize); c.needsUpdate = true; }
  }
  private blacken(): Char[] {
    const parts = this.grab(), out: Char[] = [], { w } = this, m = this.place(new THREE.Matrix4()), to = m.clone(), faces = parts.filter((q) => (q.m.material as THREE.Material).userData.sign), uv = whiteUv();
    for (const q of parts) { const c = q.m.geometry.attributes.color as THREE.BufferAttribute | undefined; if (!c) continue; const was = new Float32Array(q.ids.length * 3), k = new Float32Array(q.ids.length); q.ids.forEach((v, i) => { was.set([c.getX(v), c.getY(v), c.getZ(v)], i * 3); k[i] = clamp(q.at[i * 3 + 1]! / this.o.h + 0.5); }); this.tint.push({ c, q, was, k }); }
    for (const side of [1, -1]) {
      const b = new THREE.Box3(); for (const q of faces) q.ids.forEach((_, i) => { if (q.n[i * 3 + 2]! * side > 0.5) b.expandByPoint(_p.fromArray(q.at, i * 3)); }); if (b.isEmpty()) continue;
      const wide = b.max.x - b.min.x, n = clamp(Math.round(wide / STRIP), 5, 48) + 1, N = n * 5, at = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), surf = new Uint8Array(N * 4), st = new Float32Array(N * 2), tris: number[] = [], z = (side > 0 ? b.max.z : b.min.z) + side * 0.015, p1 = rand(9), p2 = rand(9);
      for (let i = 0; i < n; i++) { const k = rand(0.6, 1.5); for (let j = 0; j < 5; j++) { const o = i * 5 + j; at[o * 3 + 2] = z; nor[o * 3 + 2] = side; if (j < 3) col.set([0.02 * k, 0.015 * k, 0.012 * k], o * 3); else col.set(j === 3 ? [1, 0.42, 0.06] : [0.5, 0.06, 0], o * 3); surf[o * 4] = 245; surf[o * 4 + 2] = j < 3 ? 0 : 255; st.set(uv, o * 2); } if (i) for (const j of [0, 1, 3]) { const a = i * 5 - 5 + j, c = i * 5 + j; tris.push(...(side > 0 ? [a, c, c + 1, a, c + 1, a + 1] : [a, c + 1, c, a, a + 1, c + 1])); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(st, 2)); g.setIndex(tris); const o = new THREE.Mesh(w.own(g), FUSED); o.receiveShadow = true; o.frustumCulled = false; /* it grows */ w.scene.add(o);
      const part: Part = { m: o, ids: Array.from({ length: N }, (_, i) => i), tris, at, n: nor, to, runs: [[0, N]], own: true }; parts.push(part);
      out.push({ part, x: b.min.x, w: wide, lo: b.min.y, hi: b.max.y, edge: Array.from({ length: n }, (_, i) => { const x = (i / n) * wide; return clamp(0.5 + 0.28 * Math.sin(x * 3.1 + p1) + 0.2 * Math.sin(x * 7.7 + p2) + rand(-0.16, 0.16)); }) });
    }
    return out;
  }
  /** What fire put there goes with it, whoever took it away. */ sweep() { for (const q of this.parts ?? []) if (q.own) q.m.removeFromParent(); this.char = null; this.tint = []; }

  /** Down it comes, as it is: cut out of where it was drawn. `h` is what did it. */
  fall(h: Pick<HitInfo, 'dir' | 'source'>) {
    if (this.gone) return; const { w, o } = this, parts = this.grab(), at = this.place(new THREE.Matrix4()), lit = this.stage < 2 && this.lit(), size = Math.sqrt(o.w * o.h) * at.getMaxScaleOnAxis(), box = new THREE.Box3(), g = new THREE.Group(), local = new THREE.Matrix4();
    const mid = new THREE.Vector3(); for (const { m, ids, to } of parts) { local.copy(to).invert(); for (const i of ids) box.expandByPoint(_p.fromBufferAttribute(m.geometry.attributes.position as THREE.BufferAttribute, i).applyMatrix4(local)); } if (!box.isEmpty()) box.getCenter(mid);
    for (const { m, ids, tris, to, runs } of parts) {
      const geo = new THREE.BufferGeometry(); local.copy(to).invert(); _r.getNormalMatrix(local); for (const [k, a] of Object.entries(m.geometry.attributes) as [string, THREE.BufferAttribute][]) { const s = a.itemSize, q = new THREE.BufferAttribute(new (a.array.constructor as Float32ArrayConstructor)(tris.length * s), s, a.normalized); tris.forEach((v, i) => { for (let j = 0; j < s; j++) q.array[i * s + j] = a.array[v * s + j]!; }); if (k === 'position') for (let i = 0; i < q.count; i++) q.setXYZ(i, ..._p.fromBufferAttribute(q, i).applyMatrix4(local).sub(mid).toArray()); if (k === 'normal') for (let i = 0; i < q.count; i++) q.setXYZ(i, ..._p.fromBufferAttribute(q, i).applyMatrix3(_r).normalize().toArray()); geo.setAttribute(k, q); }
      const c = new THREE.Mesh(w.own(geo), m.material); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.renderOrder = m.renderOrder; g.add(c);
      const P = m.geometry.attributes.position as THREE.BufferAttribute, x = P.getX(ids[0]!), y = P.getY(ids[0]!), z = P.getZ(ids[0]!); for (const i of ids) P.setXYZ(i, x, y, z); for (const [from, till] of runs) P.addUpdateRange(from * 3, (till - from) * 3); P.needsUpdate = true;
    }
    let foot = Infinity; for (let i = 0; i < 4; i++) { _p.set((i & 1 ? 0.5 : -0.5) * (box.max.x - box.min.x), (i & 2 ? 0.5 : -0.5) * (box.max.y - box.min.y), 0).add(mid).applyMatrix4(at); foot = Math.min(foot, _p.y - (w.fx.ground?.(_p.x, _p.y + 0.3, _p.z) ?? 0)); } const slip = clamp(0.32 * Math.sqrt(Math.max(0, foot)), 0, 0.34); // out of what it hung on, but not into the floor
    const n = new THREE.Vector3(0, 0, 1).transformDirection(at), p = mid.clone().applyMatrix4(at), k = h.source === 'blast' ? 1.8 : 1, one = !this.back && h.dir.dot(n) < 0.3 /* there may be a wall behind it */; this.gone = true;
    if (parts.length) { if (lit || this.stage === 2) { dim(g); for (const c of g.children) w.own((c as THREE.Mesh).geometry); } g.applyMatrix4(local.multiplyMatrices(at, _m.makeTranslation(mid))); w.scene.add(g); const out = one ? n.clone().multiplyScalar(rand(0.7, 1.3) * k) : h.dir.clone().multiplyScalar(1.4 * k); w.debris(g, { vel: out.addScaledVector(h.dir, 0.4).setY(rand(0.1, 0.7) * k), spin: n.clone().multiplyScalar(this.stage === 2 ? -this.pin * rand(0.3, 0.9) : rand(-0.5, 0.5)).add(_q.set(n.z, 0, -n.x).multiplyScalar(rand(0.9, 1.6) * k)), mass: clamp(size * size * 5, 2, 16), life: rand(8, 10), slip, onUpdate: lands(w, o.dull ? 'hit_wood' : 'clank', clamp(0.5 + size * 0.25, 0.6, 1.2), size > 3 ? 0.12 : 0) }); }
    if (lit) { w.fx.burst(p, 'sparks', 34, 1.8); w.fx.light(p, 0x9fd8ff, 10, 9, 0.15); w.audio.play('zap', { pos: p, gain: 0.8 }); }
    // The note first. Then the noise of somebody dropping a tray.
    if (o.dull) { w.audio.play(`break_${o.dull}`, { pos: p, gain: clamp(0.5 + size * 0.2, 0.5, 1) }); w.fx.burst(p, 'dust', 10, 1); } else { w.audio.play('gong_tin', { pos: p, gain: clamp(0.7 + size * 0.15, 0.7, 1.2), pitch: clamp(1.5 - size * 0.16, 0.7, 1.45), delay: 0.1 }); w.audio.play('break_metal', { pos: p, gain: 0.7, pitch: clamp(1.3 - size * 0.12, 0.7, 1.25), delay: 0.14 }); w.fx.burst(p, 'sparks', 26, 1.6); w.fx.burst(p, 'dust', 10, 1.2); }
    this.sweep(); w.fx.wipe(p, Math.hypot(o.w, o.h) * 0.5 * at.getMaxScaleOnAxis());
  }
}
/** In whose space: `ry` is the way it faces. */
export const facing = (x: number, y: number, z: number, ry: number) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
