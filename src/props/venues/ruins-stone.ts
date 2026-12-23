import * as THREE from 'three';
import type { V3 } from '../../core/types';
import { makeRng } from '../../core/math';
import { mats } from '../../core/mats';

/** Masonry: every wall in the ruins, on the hill or on a prop, is laid here, stone by stone. A stone is one quad over a dark joint, so a pyramid costs less than a chandelier. */
export const LIME = ['#dccfa8', '#d3c49b', '#e4d8b6', '#cabb92', '#d8c8a0'], CREAM = ['#f0e4c4', '#e8dab6', '#f4ead0'], CRETE = ['#b4b1a6', '#a9a69b', '#bcb9ae', '#a19e94'], REDS = ['#c23a26', '#b43222', '#cc4630', '#a92c1e'];
export const JOINT = '#8c7c5c', MOSS = '#7d9150';
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), col = new THREE.Color(), moss = new THREE.Color();
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export interface Laid { /** Height of a course. */ h?: number; /** Length of a stone. */ w?: number; cols?: readonly string[]; joint?: string; gap?: number; /** How far stones stand proud of one another. */ rough?: number; /** 0..1, green from the foot up. */ damp?: number; /** Leave this stone out? In shares of the wall, from below left. */ skip?: (u: number, v: number) => boolean; back?: boolean }
export class Masonry {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private rng;
  constructor(seed = 7) { this.rng = makeRng(seed); }
  /** On a wall: a relief gets its top and its underside, which is what the light finds, and no ends. */ slim = false;
  r(a: number, b: number) { return a + (b - a) * this.rng(); }
  /** Four corners, anticlockwise as seen. `tilt` leans the light, not the stone. */
  quad(a: V3, b: V3, c: V3, d: V3, color: THREE.ColorRepresentation, k = 1, tilt = 0) {
    _a.set(...a as [number, number, number]); _n.crossVectors(_b.set(...b as [number, number, number]).sub(_a), _c.set(...d as [number, number, number]).sub(_a)); if (_n.lengthSq() < 1e-10) _n.crossVectors(_b.set(...c as [number, number, number]).sub(_a), _c.set(...d as [number, number, number]).sub(_a)); _n.normalize();
    if (tilt) _n.set(_n.x + this.r(-tilt, tilt), _n.y + this.r(-tilt, tilt), _n.z + this.r(-tilt, tilt)).normalize(); col.set(color).multiplyScalar(k);
    for (const p of [a, b, c, a, c, d]) { this.pos.push(...p); this.nor.push(_n.x, _n.y, _n.z); this.col.push(col.r, col.g, col.b); } return this;
  }
  /** A wall between four corners: below left, below right, above right, above left, as seen from in front. */
  wall(a: V3, b: V3, c: V3, d: V3, o: Laid = {}) {
    const at = (u: number, v: number) => mix(mix(a, b, u), mix(d, c, u), v), W = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), rows = Math.max(1, Math.round(H / (o.h ?? 0.42))), g = o.gap ?? 0.022, cols = o.cols ?? LIME, rough = o.rough ?? 0.03, wide = o.w ?? 0.8;
    const n = new THREE.Vector3().crossVectors(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(), out = (p: V3, k: number): V3 => [p[0] + n.x * k, p[1] + n.y * k, p[2] + n.z * k];
    if (o.back !== false) this.quad(out(a, -0.035), out(b, -0.035), out(c, -0.035), out(d, -0.035), o.joint ?? JOINT);
    for (let j = 0; j < rows; j++) {
      const v0 = j / rows, v1 = (j + 1) / rows, cut = [0]; let u = this.r(0.4, 1.1) * wide; while (u < W - wide * 0.4) { cut.push(u / W); u += this.r(0.75, 1.3) * wide; } cut.push(1);
      for (let i = 0; i + 1 < cut.length; i++) {
        const u0 = cut[i]!, u1 = cut[i + 1]!; if (o.skip?.((u0 + u1) / 2, (v0 + v1) / 2)) continue; const gu = g / 2 / W, gv = g / 2 / H, k = -this.r(0, rough), wet = (o.damp ?? 0) * Math.max(0, 1 - ((v0 + v1) / 2) * 1.3) * this.r(0, 1.5);
        const base = cols[Math.floor(this.rng() * cols.length)]!; col.set(base); if (wet > 0) col.lerp(moss.set(MOSS), Math.min(0.8, wet)); const hex = col.getHex();
        this.quad(out(at(u0 + gu, v0 + gv), k), out(at(u1 - gu, v0 + gv), k), out(at(u1 - gu, v1 - gv), k), out(at(u0 + gu, v1 - gv), k), hex, this.r(0.93, 1.05), 0.07);
      }
    } return this;
  }
  /** Plain box, base centre at x y z, optionally without its underside. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, k = 1, tilt = 0) {
    const X = w / 2, Z = d / 2, p = (sx: number, sy: number, sz: number): V3 => [x + sx * X, y + sy * h, z + sz * Z];
    this.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1), color, k, tilt).quad(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1), color, k * 0.97, tilt).quad(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1), color, k, tilt).quad(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1), color, k, tilt).quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), color, k * 1.03, tilt);
    return this.quad(p(-1, 0, -1), p(1, 0, -1), p(1, 0, 1), p(-1, 0, 1), color, k * 0.7);
  }
  /**
   * Flat ornament on a wall: rectangles in the wall's own metres, from its lower left corner. Raised by `lift`, edges and all when it is thick enough to have any. */
  relief(o: V3, u: V3, list: readonly (readonly [number, number, number, number])[], color: THREE.ColorRepresentation, lift = 0.03, k = 1) {
    const P = (x: number, y: number, z: number): V3 => [o[0] + u[0] * x - u[2] * z, o[1] + y, o[2] + u[2] * x + u[0] * z], L = lift;
    for (const [x0, y0, w, h] of list) { const x1 = x0 + w, y1 = y0 + h; this.quad(P(x0, y0, L), P(x1, y0, L), P(x1, y1, L), P(x0, y1, L), color, k); if (lift > 0.02) this.quad(P(x0, y1, L), P(x1, y1, L), P(x1, y1, 0), P(x0, y1, 0), color, k * 1.08).quad(P(x0, y0, 0), P(x1, y0, 0), P(x1, y0, L), P(x0, y0, L), color, k * 0.62); if (lift > 0.02 && !this.slim) this.quad(P(x1, y0, L), P(x1, y0, 0), P(x1, y1, 0), P(x1, y1, L), color, k * 0.9).quad(P(x0, y0, 0), P(x0, y0, L), P(x0, y1, L), P(x0, y1, 0), color, k * 0.9); } return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); return g; }
  mesh(mat: THREE.Material = mats.matte) { const m = new THREE.Mesh(this.build(), mat); m.castShadow = m.receiveShadow = true; return m; }
}
/** Which way is right along a wall that faces `ry` (0 south, +90 east). */
export const right = (ry: number): V3 => [Math.cos(ry), 0, -Math.sin(ry)];
type R4 = readonly [number, number, number, number];
/** One step fret in a box s wide and h high: stairs up, and a hook at the top. The oldest pattern there is, and it means stairs. */
export const fret = (x: number, y: number, s: number, h: number, flip = false): R4[] => { const t = s / 6, v = h / 5, m = (a: number, b: number, w: number, k: number): R4 => [x + (flip ? s - (a + w) * t : a * t), y + b * v, w * t, k * v]; return [m(0, 0, 5, 1), m(0, 1, 1, 4), m(1, 1, 3, 1), m(2, 2, 1.1, 1), m(0, 4, 4.4, 1), m(3.4, 3, 1, 1)]; };
/** Bar and dot: a bar is five, a dot is one. That is the whole of it. */
export const digits = (x: number, y: number, s: number, n: number): R4[] => { const l: R4[] = []; let q = y; for (let i = 0; i < Math.floor(n / 5); i++) { l.push([x - s / 2, q, s, s * 0.16]); q += s * 0.26; } const d = n % 5; for (let i = 0; i < d; i++) l.push([x + (i - (d - 1) / 2) * s * 0.27 - s * 0.08, q, s * 0.16, s * 0.16]); return l; };
/** Stepped diamond, for the middle of things. */
export const rosette = (x: number, y: number, r: number): R4[] => [[x - r, y - r * 0.3, r * 2, r * 0.6], [x - r * 0.65, y - r * 0.65, r * 1.3, r * 1.3], [x - r * 0.3, y - r, r * 0.6, r * 2]];
