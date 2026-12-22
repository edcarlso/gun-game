import * as THREE from 'three';
import { mats } from '../core/mats';

/**
 * Hand space (right hand): palm faces -X, fingers extend along -Z, thumb side is +Y.
 * The origin is the centre of whatever is being held; the palm surface sits HOLD metres to the +X side of it.
 * The left hand is the same data mirrored in X.
 */
export const HOLD = 0.016;
export const WRIST = [0.031, -0.002, 0.066] as const;
export const FOREARM = 0.27, UPPERARM = 0.3;

/** Bone indices in the arm skeleton. */
export const B = { hand: 0, fore: 1, upper: 2, finger: (f: number, j: number) => 3 + f * 3 + j, thumb: (j: number) => 15 + j, count: 18 };

export interface FingerDef { base: readonly [number, number, number]; len: readonly [number, number, number]; r: number }
export const FINGERS: readonly FingerDef[] = [
  { base: [0.031, 0.0325, -0.036], len: [0.041, 0.027, 0.023], r: 0.0116 },
  { base: [0.032, 0.0108, -0.041], len: [0.045, 0.03, 0.024], r: 0.012 },
  { base: [0.031, -0.011, -0.038], len: [0.042, 0.028, 0.023], r: 0.0115 },
  { base: [0.029, -0.0315, -0.03], len: [0.033, 0.022, 0.021], r: 0.0102 },
];
export const THUMB = { base: [0.024, 0.026, 0.036] as const, len: [0.046, 0.034, 0.029] as const, r: 0.0135, bind: [-0.3003, 0.6006, -0.741] as const };

export const PALETTE = { glove: '#d97f12', gloveDark: '#8a480a', palm: '#4a2812', guard: '#23262c', trim: '#ff4a1c', skin: '#a5633d', plaidA: '#c22319', plaidB: '#2a1512', plaidC: '#e8d3ad', cuff: '#7e130d' };

/** Accumulates rigid / smooth weighted triangles into one skinned geometry with material groups. */
class SkinBuilder {
  private sets = [0, 1, 2].map(() => ({ p: [] as number[], n: [] as number[], c: [] as number[], si: [] as number[], sw: [] as number[] }));
  private col = new THREE.Color();
  constructor(private s: 1 | -1) {}
  tri(set: number, p: readonly THREE.Vector3[], n: readonly THREE.Vector3[], color: readonly THREE.ColorRepresentation[], w: readonly (readonly [number, number, number])[]) {
    const o = this.sets[set]!, order = this.s < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) {
      o.p.push(p[i]!.x * this.s, p[i]!.y, p[i]!.z); o.n.push(n[i]!.x * this.s, n[i]!.y, n[i]!.z);
      this.col.set(color[i % color.length]!); o.c.push(this.col.r, this.col.g, this.col.b);
      const [a, b, t] = w[i]!; o.si.push(a, b, 0, 0); o.sw.push(1 - t, t, 0, 0);
    }
  }
  geo(set: number, g: THREE.BufferGeometry, color: THREE.ColorRepresentation, bone: number, m?: THREE.Matrix4) {
    const q = g.index ? g.toNonIndexed() : g; if (m) q.applyMatrix4(m);
    const P = q.attributes.position!, N = q.attributes.normal!, w = [bone, bone, 0] as const;
    for (let i = 0; i < P.count; i += 3) this.tri(set, [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(P, i + k)), [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(N, i + k)), [color], [w, w, w]);
  }
  build() {
    const g = new THREE.BufferGeometry(), cat = (k: 'p' | 'n' | 'c' | 'si' | 'sw') => this.sets.flatMap((s) => s[k]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(cat('p'), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cat('n'), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cat('c'), 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(cat('si'), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(cat('sw'), 4));
    let at = 0; this.sets.forEach((s, i) => { const n = s.p.length / 3; if (n) g.addGroup(at, n, i); at += n; });
    return g;
  }
}

interface Ring { z: number; rx: number; ry: number; ox?: number; color: THREE.ColorRepresentation; w: readonly [number, number, number] }
const V = () => new THREE.Vector3();
/** Loft elliptical rings along `axis` from `o`; bx is the frame's side vector. */
function loft(b: SkinBuilder, set: number, rings: Ring[], o: THREE.Vector3, axis: THREE.Vector3, bx: THREE.Vector3, seg: number, paint?: (ring: number, k: number) => THREE.ColorRepresentation) {
  const by = V().crossVectors(axis, bx).normalize(), pts: THREE.Vector3[][] = [], nrm: THREE.Vector3[][] = [];
  rings.forEach((r, i) => {
    const pr = rings[Math.max(0, i - 1)]!, nx = rings[Math.min(rings.length - 1, i + 1)]!, slope = -((nx.rx + nx.ry) - (pr.rx + pr.ry)) / 2 / Math.max(1e-5, nx.z - pr.z);
    const P: THREE.Vector3[] = [], N: THREE.Vector3[] = [];
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      P.push(V().copy(o).addScaledVector(axis, r.z).addScaledVector(bx, c * r.rx + (r.ox ?? 0)).addScaledVector(by, s * r.ry));
      N.push(V().addScaledVector(bx, c * r.ry).addScaledVector(by, s * r.rx).normalize().addScaledVector(axis, THREE.MathUtils.clamp(slope, -3, 3)).normalize());
    }
    pts.push(P); nrm.push(N);
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) {
    const c = paint?.(i, k) ?? rings[i]!.color, wa = rings[i]!.w, wb = rings[i + 1]!.w, a = pts[i]![k]!, d = pts[i]![k + 1]!, e = pts[i + 1]![k]!, f = pts[i + 1]![k + 1]!, na = nrm[i]![k]!, nd = nrm[i]![k + 1]!, ne = nrm[i + 1]![k]!, nf = nrm[i + 1]![k + 1]!;
    b.tri(set, [a, d, e], [na, nd, ne], [c], [wa, wa, wb]); b.tri(set, [d, f, e], [nd, nf, ne], [c], [wa, wb, wb]);
  }
}

/** Digit: a tapered tube with knuckle creases, skinned smoothly over three bones, plus a seam and grippy fingertip. */
function digit(b: SkinBuilder, base: THREE.Vector3, dir: THREE.Vector3, side: THREE.Vector3, len: readonly number[], r: number, bone0: number, thumb: boolean) {
  const [a, m, c] = len as [number, number, number], total = a + m + c, j1 = a, j2 = a + m, rings: Ring[] = [], blend = 0.007;
  const weight = (z: number): readonly [number, number, number] => {
    if (z < j1 - blend) return [bone0, bone0, 0]; if (z < j1 + blend) return [bone0, bone0 + 1, (z - j1 + blend) / (2 * blend)];
    if (z < j2 - blend) return [bone0 + 1, bone0 + 1, 0]; if (z < j2 + blend) return [bone0 + 1, bone0 + 2, (z - j2 + blend) / (2 * blend)]; return [bone0 + 2, bone0 + 2, 0];
  };
  const put = (z: number, k: number, color: THREE.ColorRepresentation) => rings.push({ z, rx: r * k, ry: r * k * 0.98, color, w: weight(z) });
  const G = PALETTE.glove, D = PALETTE.gloveDark, start = thumb ? a * 0.55 : -0.006;
  put(start, thumb ? 1.12 : 1.02, G); put((start + j1) / 2, 1.04, G); put(j1 - blend, 1.0, G); put(j1 - 0.0025, 1.05, D); put(j1 + 0.0025, 1.05, G); put(j1 + blend, 0.98, G);
  put((j1 + j2) / 2, 1.0, G); put(j2 - blend, 0.95, G); put(j2 - 0.002, 0.98, D); put(j2 + 0.002, 0.98, G); put(j2 + blend, 0.94, G);
  const end = total - r * 0.55; put((j2 + end) / 2 + 0.002, 0.95, G); put(end - 0.002, 0.93, G);
  for (const t of [0.35, 0.62, 0.84, 0.97, 1]) put(end + t * r * 0.92, 0.93 * Math.sqrt(Math.max(0, 1 - t * t)), G);
  const seg = 10;
  loft(b, 0, rings, base, dir, side, seg, (i, k) => {
    // Palm-side half gets the dark grip leather on the outer two segments.
    const palmar = k >= seg * 0.25 && k < seg * 0.7, z = rings[i]!.z; if (palmar && z > j1 + 0.004 && Math.abs(z - j2) > 0.004) return PALETTE.palm; return rings[i]!.color;
  });
}

const sdRound = (x: number, y: number, z: number, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r: number) => {
  const dx = Math.abs(x - cx) - hx + r, dy = Math.abs(y - cy) - hy + r, dz = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - r;
};
const sdCap = (x: number, y: number, z: number, a: readonly number[], b: readonly number[], r0: number, r1: number) => {
  const bx = b[0]! - a[0]!, by = b[1]! - a[1]!, bz = b[2]! - a[2]!, px = x - a[0]!, py = y - a[1]!, pz = z - a[2]!, h = THREE.MathUtils.clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h);
};
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const thumbEnd = THUMB.base.map((v, i) => v + THUMB.bind[i]! * THUMB.len[0]);

function palmSdf(x: number, y: number, z: number) {
  // Slightly cupped slab, heel pads, knuckle row, thumb root and wrist.
  let d = sdRound(x, y, z, 0.0305 + y * y * -1.6, 0, -0.002, 0.0142, 0.0415 - Math.max(0, z) * 0.12, 0.043, 0.012);
  d = smin(d, sdCap(x, y, z, THUMB.base, thumbEnd, 0.0165, 0.0148), 0.018);
  d = smin(d, sdCap(x, y, z, [0.026, -0.026, 0.034], [0.027, -0.029, 0.004], 0.0145, 0.012), 0.012);
  for (const f of FINGERS) d = smin(d, Math.hypot(x - f.base[0] - 0.0015, y - f.base[1], z - f.base[2] - 0.002) - f.r * 1.1, 0.008);
  return smin(d, sdCap(x, y, z, [0.031, 0, 0.04], [0.031, -0.001, 0.082], 0.0215, 0.0235), 0.02);
}
/** Naive surface nets over the palm SDF. */
function palm(b: SkinBuilder) {
  const h = 0.0041, lo = [-0.014, -0.056, -0.06], n = [19, 30, 37], at = (i: number, j: number, k: number) => (i * n[1]! + j) * n[2]! + k, val = new Float32Array(n[0]! * n[1]! * n[2]!), ids = new Int32Array(val.length).fill(-1), pos: THREE.Vector3[] = [], nor: THREE.Vector3[] = [], w: (readonly [number, number, number])[] = [], col: THREE.Color[] = [], cp = new THREE.Color(PALETTE.palm), cg = new THREE.Color(PALETTE.glove);
  for (let i = 0; i < n[0]!; i++) for (let j = 0; j < n[1]!; j++) for (let k = 0; k < n[2]!; k++) val[at(i, j, k)] = palmSdf(lo[0]! + i * h, lo[1]! + j * h, lo[2]! + k * h);
  for (let i = 0; i + 1 < n[0]!; i++) for (let j = 0; j + 1 < n[1]!; j++) for (let k = 0; k + 1 < n[2]!; k++) {
    let m = 0, sx = 0, sy = 0, sz = 0;
    const edge = (a: readonly number[], c: readonly number[]) => { const va = val[at(i + a[0]!, j + a[1]!, k + a[2]!)]!, vc = val[at(i + c[0]!, j + c[1]!, k + c[2]!)]!; if ((va < 0) === (vc < 0)) return; const t = va / (va - vc); m++; sx += a[0]! + (c[0]! - a[0]!) * t; sy += a[1]! + (c[1]! - a[1]!) * t; sz += a[2]! + (c[2]! - a[2]!) * t; };
    for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) { edge([0, u, v], [1, u, v]); edge([u, 0, v], [u, 1, v]); edge([u, v, 0], [u, v, 1]); }
    if (!m) continue;
    const p = new THREE.Vector3(lo[0]! + (i + sx / m) * h, lo[1]! + (j + sy / m) * h, lo[2]! + (k + sz / m) * h), e = 0.0012, g = new THREE.Vector3(palmSdf(p.x + e, p.y, p.z) - palmSdf(p.x - e, p.y, p.z), palmSdf(p.x, p.y + e, p.z) - palmSdf(p.x, p.y - e, p.z), palmSdf(p.x, p.y, p.z + e) - palmSdf(p.x, p.y, p.z - e)).normalize();
    ids[at(i, j, k)] = pos.length; pos.push(p); nor.push(g);
    const dt = sdCap(p.x, p.y, p.z, THUMB.base, thumbEnd, 0.015, 0.015), dp = sdRound(p.x, p.y, p.z, 0.031, -0.004, 0, 0.015, 0.04, 0.045, 0.01), t = THREE.MathUtils.smoothstep(dp - dt, 0.0, 0.016);
    w.push([B.hand, B.thumb(0), t]); col.push(new THREE.Color().lerpColors(cg, cp, THREE.MathUtils.smoothstep(-g.x, 0.3, 0.5) * (1 - THREE.MathUtils.smoothstep(p.z, 0.05, 0.058))));
  }
  const quad = (a: number, c: number, d: number, e: number, flip: boolean) => {
    if (a < 0 || c < 0 || d < 0 || e < 0) return; const o = flip ? [a, e, d, c] : [a, c, d, e];
    for (const t of [[0, 1, 2], [0, 2, 3]]) { const v = t.map((x) => o[x]!); b.tri(0, v.map((x) => pos[x]!), v.map((x) => nor[x]!), v.map((x) => col[x]!), v.map((x) => w[x]!)); }
  };
  for (let i = 1; i + 1 < n[0]!; i++) for (let j = 1; j + 1 < n[1]!; j++) for (let k = 1; k + 1 < n[2]!; k++) {
    const v = val[at(i, j, k)]! < 0;
    if (v !== val[at(i + 1, j, k)]! < 0) quad(ids[at(i, j - 1, k - 1)]!, ids[at(i, j, k - 1)]!, ids[at(i, j, k)]!, ids[at(i, j - 1, k)]!, !v);
    if (v !== val[at(i, j + 1, k)]! < 0) quad(ids[at(i - 1, j, k - 1)]!, ids[at(i - 1, j, k)]!, ids[at(i, j, k)]!, ids[at(i, j, k - 1)]!, !v);
    if (v !== val[at(i, j, k + 1)]! < 0) quad(ids[at(i - 1, j - 1, k)]!, ids[at(i, j - 1, k)]!, ids[at(i, j, k)]!, ids[at(i - 1, j, k)]!, !v);
  }
}

function forearm(b: SkinBuilder, watch: boolean) {
  // Bone space: origin at the wrist joint, +Z toward the elbow. Y is the wide (thumb-pinky) axis at the wrist.
  const o = V(), ax = V().set(0, 0, 1), bx = V().set(1, 0, 0), f = [B.fore, B.fore, 0] as const, R = (z: number, rx: number, ry: number, color: string): Ring => ({ z, rx, ry, color, w: f });
  const P = PALETTE;
  // Glove gauntlet with a flared, trimmed cuff.
  loft(b, 0, [R(-0.012, 0.0215, 0.023, P.glove), R(0.006, 0.0235, 0.028, P.glove), R(0.03, 0.0262, 0.0315, P.glove), R(0.05, 0.0295, 0.0355, P.trim), R(0.0565, 0.0302, 0.0362, P.trim), R(0.058, 0.0285, 0.034, P.palm), R(0.057, 0.024, 0.029, P.palm)], o, ax, bx, 18);
  // Velcro strap.
  loft(b, 1, [R(0.013, 0.0245, 0.029, P.guard), R(0.0135, 0.027, 0.0322, P.guard), R(0.0295, 0.0288, 0.0345, P.guard), R(0.03, 0.026, 0.031, P.guard)], o, ax, bx, 18);
  b.geo(1, new THREE.BoxGeometry(0.006, 0.026, 0.014), P.trim, B.fore, new THREE.Matrix4().makeTranslation(0.0275, 0.004, 0.0215));
  loft(b, 0, [R(0.045, 0.0235, 0.028, P.skin), R(0.075, 0.026, 0.0305, P.skin), R(0.11, 0.0305, 0.0345, P.skin), R(0.15, 0.0355, 0.038, P.skin)], o, ax, bx, 18);
  if (watch) {
    loft(b, 1, [R(0.069, 0.026, 0.0305, P.guard), R(0.0695, 0.0288, 0.0335, P.guard), R(0.0885, 0.0302, 0.0348, P.guard), R(0.089, 0.027, 0.032, P.guard)], o, ax, bx, 18);
    const at = (x: number) => new THREE.Matrix4().makeTranslation(x, 0, 0.079).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2));
    b.geo(2, new THREE.CylinderGeometry(0.0165, 0.0185, 0.009, 18), '#f2b632', B.fore, at(0.0335)); b.geo(1, new THREE.CylinderGeometry(0.0138, 0.0138, 0.0012, 18), '#0f1a24', B.fore, at(0.0388));
    for (const [y, z, w, d] of [[0.003, 0, 0.0085, 0.0015], [0, -0.0042, 0.0015, 0.0085]] as const) b.geo(1, new THREE.BoxGeometry(0.0008, w, d), '#ffffff', B.fore, new THREE.Matrix4().makeTranslation(0.0397, y, 0.079 + z));
    b.geo(2, new THREE.CylinderGeometry(0.003, 0.003, 0.006, 8), '#f2b632', B.fore, new THREE.Matrix4().makeTranslation(0.034, 0.02, 0.079));
  }
  // Rolled flannel sleeve: fat roll, then plaid painted per quad.
  const roll: Ring[] = [R(0.128, 0.034, 0.037, P.cuff), R(0.125, 0.04, 0.043, P.cuff), R(0.13, 0.0455, 0.0485, P.cuff), R(0.142, 0.0475, 0.0505, P.cuff), R(0.152, 0.0462, 0.049, P.cuff), R(0.156, 0.043, 0.0455, P.cuff)];
  loft(b, 0, roll, o, ax, bx, 20, (_i, k) => (k % 5 === 0 ? P.plaidC : k % 5 === 2 ? P.plaidB : P.cuff));
  const plaid = (i: number, k: number) => { const a = i % 4 === 1, c = k % 5 === 1, l = i % 4 === 3 || k % 5 === 3; return a && c ? P.plaidB : a || c ? '#6e1712' : l && !(i % 4 === 3 && k % 5 === 3) ? '#d8391f' : l ? P.plaidC : P.plaidA; };
  const sl: Ring[] = []; for (let i = 0; i <= 11; i++) { const z = 0.152 + i * 0.0125; sl.push(R(z, 0.0432 + Math.sin(i * 1.7) * 0.0012 + i * 0.0005, 0.0452 + Math.sin(i * 1.7) * 0.0012 + i * 0.0005, P.plaidA)); }
  loft(b, 0, sl, o, ax, bx, 20, plaid);
  const up: Ring[] = []; for (let i = 0; i <= 13; i++) { const z = -0.03 + i * 0.027; up.push({ z, rx: i === 0 ? 0.02 : 0.05 + i * 0.0012, ry: i === 0 ? 0.02 : 0.05 + i * 0.0012, color: P.plaidA, w: [B.upper, B.upper, 0] }); }
  loft(b, 0, up, o, ax, bx, 16, plaid);
}

export function buildArmGeometry(side: 1 | -1): THREE.BufferGeometry {
  const b = new SkinBuilder(side), P = PALETTE; palm(b);
  FINGERS.forEach((f, i) => {
    const base = new THREE.Vector3(...f.base), fwd = new THREE.Vector3(0, 0, -1); digit(b, base, fwd, new THREE.Vector3(1, 0, 0), f.len, f.r, B.finger(i, 0), false);
    // Moulded armour: a cap over the knuckle and a plate on the first segment.
    b.geo(1, new THREE.SphereGeometry(1, 12, 8), P.guard, B.hand, new THREE.Matrix4().compose(new THREE.Vector3(f.base[0] + f.r * 0.72, f.base[1], f.base[2] + 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.25, 0)), new THREE.Vector3(0.0085, f.r * 0.9, 0.0135)));
    b.geo(1, new THREE.SphereGeometry(1, 10, 8), P.guard, B.finger(i, 0), new THREE.Matrix4().compose(new THREE.Vector3(f.base[0] + f.r * 0.78, f.base[1], f.base[2] - f.len[0] * 0.58), new THREE.Quaternion(), new THREE.Vector3(0.0052, f.r * 0.72, f.len[0] * 0.25)));
    b.geo(1, new THREE.SphereGeometry(1, 8, 6), P.trim, B.finger(i, 1), new THREE.Matrix4().compose(new THREE.Vector3(f.base[0] + f.r * 0.76, f.base[1], f.base[2] - f.len[0] - f.len[1] * 0.5), new THREE.Quaternion(), new THREE.Vector3(0.0036, f.r * 0.55, f.len[1] * 0.22)));
  });
  const dir = new THREE.Vector3(...THUMB.bind), base = new THREE.Vector3(...THUMB.base), nail = new THREE.Vector3(1, 0, 0).addScaledVector(dir, -dir.x).normalize();
  digit(b, base, dir, nail, THUMB.len, THUMB.r, B.thumb(0), true);
  // Back-of-hand plate with a hot orange stripe.
  const plate = (w: number, h: number, d: number, x: number, z: number, c: string) => b.geo(1, new THREE.SphereGeometry(1, 14, 10), c, B.hand, new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)));
  plate(0.006, 0.026, 0.02, 0.043, 0.012, P.guard); plate(0.006, 0.0055, 0.021, 0.0452, 0.012, P.trim);
  forearm(b, side < 0);
  return b.build();
}
export const armMaterials = [mats.rubber, mats.polymer, mats.gold];
