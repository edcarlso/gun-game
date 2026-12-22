import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Sculpt, type Color, type Xf } from '../../core/sculpt';
import { art, mapTo, type ArtMat } from './atlas';

export type Pt = readonly [number, number];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Sculpt plus atlas-mapped geometry. Adds at most one mesh per ArtMat. */
export class Kit extends Sculpt {
  private arts = new Map<ArtMat, THREE.BufferGeometry[]>();

  art(mat: ArtMat, tileId: string, g: THREE.BufferGeometry, t?: Xf, tint: Color = '#fff'): this {
    const geo = g.index ? g.toNonIndexed() : g;
    mapTo(geo, tileId);
    if (t) {
      _p.set(...(t.p ?? [0, 0, 0]) as [number, number, number]); _q.setFromEuler(_e.set(...(t.r ?? [0, 0, 0]) as [number, number, number]));
      if (typeof t.s === 'number') _s.setScalar(t.s); else _s.set(...(t.s ?? [1, 1, 1]) as [number, number, number]);
      geo.applyMatrix4(_m.compose(_p, _q, _s));
    }
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.color) {
      const n = geo.attributes.position!.count, col = new Float32Array(n * 3); _c.set(tint as THREE.ColorRepresentation);
      for (let i = 0; i < n; i++) _c.toArray(col, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    let l = this.arts.get(mat); if (!l) this.arts.set(mat, (l = [])); l.push(geo);
    return this;
  }
  /** Flat coloured geometry inside an atlas material: costs no extra draw call next to other art. */
  plain(mat: ArtMat, tint: Color, g: THREE.BufferGeometry, t?: Xf) { return this.art(mat, 'white', g, t, tint); }
  /** Artwork on a flat panel facing +Z. */
  panel(mat: ArtMat, id: string, w: number, h: number, t?: Xf, tint?: Color) { return this.art(mat, id, new THREE.PlaneGeometry(w, h), t, tint); }
  /** Artwork on a disc facing +Z. */
  disc(mat: ArtMat, id: string, r: number, t?: Xf, seg = 20, tint?: Color) { return this.art(mat, id, new THREE.CircleGeometry(r, seg), t, tint); }
  /** Revolved artwork: tile centre faces +Z, v follows the profile's arc length. Profile runs bottom to top. */
  wrap(mat: ArtMat, id: string, prof: readonly Pt[], t?: Xf, seg = 16, tint?: Color) { return this.art(mat, id, wrapGeo(prof, seg), t, tint); }
  /** Box with artwork on every face. */
  crate(mat: ArtMat, id: string, w: number, h: number, d: number, t?: Xf, tint?: Color) { return this.art(mat, id, new THREE.BoxGeometry(w, h, d), t, tint); }

  override build(): THREE.Group {
    const g = super.build();
    for (const [id, list] of this.arts) {
      const m = new THREE.Mesh(list.length === 1 ? list[0]! : mergeGeometries(list)!, art[id]);
      m.name = `art_${id}`; m.castShadow = id !== 'glow' && id !== 'decal'; m.receiveShadow = id !== 'glow'; g.add(m);
    }
    this.arts.clear();
    return g;
  }
}
export const kit = (name?: string) => new Kit(name);

export function wrapGeo(prof: readonly Pt[], seg = 16) {
  const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg, Math.PI);
  const d = [0]; for (let i = 1; i < prof.length; i++) d.push(d[i - 1]! + Math.hypot(prof[i]![0] - prof[i - 1]![0], prof[i]![1] - prof[i - 1]![1]));
  const uv = g.attributes.uv as THREE.BufferAttribute, n = prof.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, d[i % n]! / d[n - 1]!);
  return g;
}
/** Smooth profile through control points (Catmull-Rom), for vases and bulbs. */
export function curve(pts: readonly Pt[], n = 14): Pt[] {
  return new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(n).map((v) => [Math.max(0, v.x), v.y] as const);
}

/**
 * Paper fringe: one skirt of cut strips around a rounded-rectangle cross-section (rx, rz half extents).
 * Colours alternate per strip a touch so it reads as crepe paper.
 */
export function fringe(rx: number, rz: number, y: number, h: number, flare: number, strips: number, color: Color, jag = 0.35): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], base = new THREE.Color(color as THREE.ColorRepresentation), n = 3.2;
  const at = (a: number, k: number, yy: number) => { const c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n); return [c * r * (rx + k), yy, s * r * (rz + k)] as const; };
  for (let i = 0; i < strips; i++) {
    const a0 = (i / strips) * Math.PI * 2, a1 = ((i + 0.9) / strips) * Math.PI * 2, j = ((i * 7919) % 13) / 13, f = flare * (0.6 + j * 0.8), yb = y - h * (1 - jag * (((i * 104729) % 7) / 7));
    const A = at(a0, 0, y), B = at(a1, 0, y), C = at(a1, f, yb), D = at(a0, f, yb), sh = 0.86 + j * 0.22;
    for (const [P, k] of [[A, 0.72], [B, 0.72], [C, 1.1], [A, 0.72], [C, 1.1], [D, 1.1]] as const) { pos.push(...P); col.push(base.r * sh * k, base.g * sh * k, base.b * sh * k); uv.push(0.5, 0.5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  // Wind outward regardless of construction order.
  const p = g.attributes.position!, nn = g.attributes.normal!;
  if (p.getX(0) * nn.getX(0) + p.getZ(0) * nn.getZ(0) < 0) for (const k of ['position', 'color', 'normal'] as const) { const a = g.attributes[k]!.array as Float32Array; for (let i = 0; i < a.length; i += 9) for (let q = 0; q < 3; q++) { const x = a[i + 3 + q]!; a[i + 3 + q] = a[i + 6 + q]!; a[i + 6 + q] = x; } if (k === 'normal') for (let i = 0; i < a.length; i++) a[i] = -a[i]!; }
  return g;
}
