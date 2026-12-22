import * as THREE from 'three';
import type { Surf } from '../../core/sculpt';
import type { PartBuildCtx } from '../../core/types';
import { STEEL, screws, sil } from './kit';

/**
 * Collision-fitting for guns bolted to guns. A Field is a height map in a mount frame (+Y = away from the rail,
 * -Z = forward), so a mounted weapon can be dropped onto whatever is already there and settle without intersecting.
 */
const CELL = 0.02, NX = 72, NZ = 230, OX = NX / 2, OZ = NZ / 2, STEP = 0.019;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _l = new THREE.Matrix4();

/** Surface samples of a geometry, thinned to one per small voxel. Cached because parts share geometry. */
const clouds = new WeakMap<THREE.BufferGeometry, Float32Array>(), VOX = 0.007;
function cloud(g: THREE.BufferGeometry): Float32Array {
  const hit = clouds.get(g); if (hit) return hit;
  const pos = g.attributes.position as THREE.BufferAttribute, idx = g.index, total = idx ? idx.count : pos.count, seen = new Set<number>(), out: number[] = [];
  for (let i = 0; i < total; i += 3) {
    const v = (k: number, t: THREE.Vector3) => t.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k); v(0, _a); v(1, _b); v(2, _c);
    const n = Math.min(60, Math.ceil(Math.sqrt(Math.max(_a.distanceToSquared(_b), _a.distanceToSquared(_c), _b.distanceToSquared(_c))) / STEP));
    for (let s = 0; s <= n; s++) for (let t = 0; t <= n - s; t++) {
      const u = n ? s / n : 0, w = n ? t / n : 0, r = 1 - u - w, x = _a.x * r + _b.x * u + _c.x * w, y = _a.y * r + _b.y * u + _c.y * w, z = _a.z * r + _b.z * u + _c.z * w;
      const key = (Math.floor(x / VOX) + 512) * 1048576 + (Math.floor(y / VOX) + 512) * 1024 + Math.floor(z / VOX) + 512; if (!seen.has(key)) { seen.add(key); out.push(x, y, z); }
    }
  }
  const f = new Float32Array(out); clouds.set(g, f); return f;
}

export class Field {
  h = new Float32Array(NX * NZ);
  /** sign +1 keeps the highest surface, -1 the lowest. */
  constructor(private sign: 1 | -1) { this.h.fill(-Infinity); }
  private put(x: number, y: number, z: number) {
    const i = Math.floor(x / CELL + OX), k = Math.floor(z / CELL + OZ); if (i < 0 || k < 0 || i >= NX || k >= NZ) return;
    const v = y * this.sign, j = i * NZ + k; if (v > this.h[j]!) this.h[j] = v;
  }
  add(o: THREE.Object3D, inv: THREE.Matrix4) {
    o.updateWorldMatrix(true, true);
    o.traverseVisible((n) => {
      const me = n as THREE.Mesh; if (!me.isMesh) return; const pts = cloud(me.geometry), inst = me as THREE.InstancedMesh;
      for (let q = 0, copies = inst.isInstancedMesh ? inst.count : 1; q < copies; q++) {
        _m.multiplyMatrices(inv, me.matrixWorld); if (inst.isInstancedMesh) { inst.getMatrixAt(q, _l); _m.multiply(_l); }
        const e = _m.elements; for (let i = 0; i < pts.length; i += 3) { const x = pts[i]!, y = pts[i + 1]!, z = pts[i + 2]!; this.put(e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!); }
      }
    });
    return this;
  }
  /** Grow by one cell so neighbours never graze. */
  dilate() {
    const o = this.h, n = new Float32Array(o);
    for (let i = 1; i < NX - 1; i++) for (let k = 1; k < NZ - 1; k++) { const j = i * NZ + k; let v = o[j]!; for (const d of [-1, 1, -NZ, NZ]) if (o[j + d]! > v) v = o[j + d]!; n[j] = v; }
    this.h = n; return this;
  }
  /** Surface height near the centre line at z. */
  at(z: number, half = 1) {
    const k = Math.floor(z / CELL + OZ); let v = -Infinity; if (k < 0 || k >= NZ) return NaN;
    for (let i = OX - half - 1; i <= OX + half; i++) v = Math.max(v, this.h[i * NZ + k]!);
    return v === -Infinity ? NaN : v * this.sign;
  }
}
/** Distance to lift `child` (a -1 field) so it clears `host` (a +1 field) when slid `shift` cells along Z. */
export function clearance(host: Field, child: Field, shift: number) {
  let need = -Infinity;
  for (let i = 0; i < NX; i++) for (let k = Math.max(0, -shift); k < NZ && k + shift < NZ; k++) {
    const c = child.h[i * NZ + k]!; if (c === -Infinity) continue; const h = host.h[i * NZ + k + shift]!; if (h !== -Infinity && h + c > need) need = h + c;
  }
  return need;
}
export interface Fit { lift: number; dz: number }
/** Best slide along the rail: prefers tight mounts, dislikes wandering far from the socket. */
export function settle(host: Field, child: Field, lo: number, hi: number, gap: number, bias: number): Fit {
  let best: Fit = { lift: 0.05, dz: 0 }, cost = Infinity;
  const a = Math.round(lo / CELL), b = Math.round(hi / CELL);
  for (let s = a; s <= b; s++) {
    const lift = Math.max(gap, clearance(host, child, s) + gap), k = lift + bias * Math.abs(s * CELL);
    if (k < cost - 1e-6) { cost = k; best = { lift, dz: s * CELL }; }
  }
  return best;
}

/** The over-engineered ironmongery between a rail and the gun riding on it. Drawn in the mount frame. */
export function bracket(c: PartBuildCtx, host: Field, child: Field, fit: Fit, level: number): THREE.Group {
  const s = c.sculpt('bracket'), main: Surf = c.finish === 'stock' ? ['paint', '#ff6a13'] : c.accent, dark = c.dark, gold: Surf = ['gold', '#e0b04a'];
  type Spot = { z: number; g: number; y0: number; y1: number }; const spots: Spot[] = [];
  for (let k = -9; k <= 9; k++) {
    const z = k * CELL + CELL / 2, t = child.at(z - fit.dz, 0), y0 = Math.max(0, host.at(z, 0) || 0); if (Number.isNaN(t)) continue; const y1 = t + fit.lift; if (y1 <= y0 - 0.002) continue;
    spots.push({ z, g: y1 - y0, y0, y1 });
  }
  if (!spots.length) spots.push({ z: 0, g: fit.lift, y0: 0, y1: Math.max(0.03, fit.lift) });
  const score = (p: Spot) => p.g + Math.abs(p.z) * 0.12; spots.sort((a, b) => score(a) - score(b));
  const p1 = spots[0]!, p2 = spots.find((q) => Math.abs(q.z - p1.z) > 0.055 && q.g < p1.g + 0.05);
  const legs = p2 ? [p1, p2] : [p1], zs = legs.map((l) => l.z), zMin = Math.min(...zs), zMax = Math.max(...zs), L = zMax - zMin + 0.044, zc = (zMin + zMax) / 2, y0 = Math.max(...legs.map((l) => l.y0)), yTop = Math.min(...legs.map((l) => l.y1));
  // Jaws gripping the host rail.
  s.rbox(dark, 0.042, 0.013, L, 0.003, { p: [0, y0 + 0.004, zc] });
  for (const k of [-1, 1]) s.rbox(main, 0.008, 0.02, L * 0.86, 0.003, { p: [k * 0.02, y0 + 0.001, zc] });
  screws(s, STEEL, 0.024, 0.0055, zs.map((z) => [z, y0 + 0.001]));
  const H = yTop - y0;
  if (H < 0.075) {
    sil(s, main, [[zMin - 0.02, y0 + 0.008], [zMax + 0.02, y0 + 0.008], [zMax + 0.014, yTop + 0.004, 0.004], [zMin - 0.014, yTop + 0.004, 0.004]], 0.03, { bevel: 0.002 });
    if (H > 0.025) screws(s, gold, 0.015, Math.min(0.009, H * 0.22), zs.map((z) => [z, y0 + H * 0.55]));
  } else {
    // Truss: two fat posts, a cross brace, gussets and an unreasonable number of bolts.
    const ladder = (z: number, top: number) => {
      s.rbox(main, 0.03, top - y0, 0.026, 0.005, { p: [0, (top + y0) / 2, z] });
      s.rbox(dark, 0.034, 0.012, 0.034, 0.003, { p: [0, top - 0.004, z] });
      const n = Math.min(5, Math.max(2, Math.round((top - y0) / 0.05))); for (let i = 0; i < n; i++) screws(s, i % 2 ? gold : STEEL, 0.015, 0.0062, [[z, y0 + 0.025 + ((top - y0 - 0.045) * i) / Math.max(1, n - 1)]]);
      s.cyl(STEEL, 0.004, 0.004, top - y0, { p: [0.021, (top + y0) / 2, z] }, 'y', 8).cyl(STEEL, 0.004, 0.004, top - y0, { p: [-0.021, (top + y0) / 2, z] }, 'y', 8);
    };
    for (const l of legs) ladder(l.z, l.y1);
    if (legs.length > 1) {
      const dz = zMax - zMin, dy = H - 0.03, len = Math.hypot(dz, dy), a = Math.atan2(dy, dz);
      for (const k of [-1, 1]) s.box(dark, 0.006, 0.011, len, { p: [k * 0.009, y0 + H / 2 + 0.004, zc], r: [k * a, 0, 0] });
      s.cyl(gold, 0.009, 0.009, 0.034, { p: [0, y0 + H / 2 + 0.004, zc] }, 'x', 8);
      s.rbox(main, 0.026, 0.012, L, 0.003, { p: [0, yTop - 0.004, zc] });
      if (H > 0.12 && dz > 0.05) for (const k of [-1, 1]) s.sign(level % 2 ? 'TOTALLY\nRATED' : 'LOAD\nBEARING', dz * 0.7, 0.03, { key: 'plate', fg: '#fff', bg: '#17181a', border: '#ffc400' }, { p: [k * 0.0165, y0 + 0.032, zc], r: [0, (k * Math.PI) / 2, 0] });
    }
  }
  return s.build();
}
