import * as THREE from 'three';

/** Tiny signed-distance sculptor for the smooth figurines (porcelain bull, lucky cat, flamingo). Built once per variant, then cached by World. */
type V = readonly [number, number, number];
/** Round cone from a (radius ra) to b (radius rb), or ellipsoid at a with radii r. k = blend softness. `m` mirrors across X. */
export type Prim = { a: V; b?: V; ra?: number; rb?: number; r?: V; k?: number; m?: boolean; c?: number };

function dist(p: Prim, x: number, y: number, z: number) {
  const [ax, ay, az] = p.a;
  if (p.r) { const dx = (x - ax) / p.r[0], dy = (y - ay) / p.r[1], dz = (z - az) / p.r[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz); return (l - 1) * Math.min(p.r[0], p.r[1], p.r[2]) * (l > 1 ? 1 : 1); }
  const b = p.b!, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, px = x - ax, py = y - ay, pz = z - az;
  const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (p.ra! + (p.rb! - p.ra!) * h);
}
export class Blob {
  private list: Prim[];
  constructor(prims: Prim[]) { this.list = prims.flatMap((p) => (p.m ? [p, { ...p, a: [-p.a[0], p.a[1], p.a[2]] as V, b: p.b && ([-p.b[0], p.b[1], p.b[2]] as V) }] : [p])); }
  d(x: number, y: number, z: number) {
    let r = 1e3;
    for (const p of this.list) { const e = dist(p, x, y, z), k = p.k ?? 0.05, h = Math.max(k - Math.abs(r - e), 0) / k; r = Math.min(r, e) - h * h * k * 0.25; }
    return r;
  }
  normal(x: number, y: number, z: number, out: THREE.Vector3) { const e = 0.002; return out.set(this.d(x + e, y, z) - this.d(x - e, y, z), this.d(x, y + e, z) - this.d(x, y - e, z), this.d(x, y, z + e) - this.d(x, y, z - e)).normalize(); }

  /** First surface point along a ray (sphere tracing). */
  hit(from: V, dir: V) { const d = new THREE.Vector3(...dir).normalize(), v = new THREE.Vector3(...from); for (let i = 0; i < 80; i++) { const e = this.d(v.x, v.y, v.z); if (e < 0.0005) break; v.addScaledVector(d, e * 0.8); } return v; }

  /** Surface nets. cell = resolution in metres. */
  mesh(min: V, max: V, cell: number): THREE.BufferGeometry {
    const nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1;
    const f = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[id(i, j, k)] = this.d(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    const vert = new Int32Array(f.length).fill(-1), pos: number[] = [], nor: number[] = [], idx: number[] = [], n = new THREE.Vector3();
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let cx = 0, cy = 0, cz = 0, c = 0;
      for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) {
        if (a & s) continue; const b = a | s, ax = a & 1, ay = (a >> 1) & 1, az = a >> 2, bx = b & 1, by = (b >> 1) & 1, bz = b >> 2;
        const fa = f[id(i + ax, j + ay, k + az)]!, fb = f[id(i + bx, j + by, k + bz)]!; if (fa < 0 === fb < 0) continue;
        const t = fa / (fa - fb); cx += ax + (bx - ax) * t; cy += ay + (by - ay) * t; cz += az + (bz - az) * t; c++;
      }
      if (!c) continue;
      let x = min[0] + (i + cx / c) * cell, y = min[1] + (j + cy / c) * cell, z = min[2] + (k + cz / c) * cell;
      this.normal(x, y, z, n); const d = this.d(x, y, z); x -= n.x * d; y -= n.y * d; z -= n.z * d;
      vert[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(n.x, n.y, n.z);
    }
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = f[id(i, j, k)]! < 0, v = (a: number, b: number, c: number) => vert[id(i - a, j - b, k - c)]!;
      if (s !== f[id(i + 1, j, k)]! < 0) quad(v(0, 1, 1), v(0, 0, 1), v(0, 0, 0), v(0, 1, 0), !s);
      if (s !== f[id(i, j + 1, k)]! < 0) quad(v(1, 0, 1), v(1, 0, 0), v(0, 0, 0), v(0, 0, 1), !s);
      if (s !== f[id(i, j, k + 1)]! < 0) quad(v(1, 1, 0), v(0, 1, 0), v(0, 0, 0), v(1, 0, 0), !s);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2).fill(0.5), 2)); g.setIndex(idx);
    return g;
  }
  /** A w x h patch of artwork shrink-wrapped onto the surface, projected from `from` along `dir`. */
  decal(from: V, dir: V, w: number, h: number, n = 8, roll = 0, lift = 0.002): THREE.BufferGeometry {
    const g = new THREE.PlaneGeometry(w, h, n, n), d = new THREE.Vector3(...dir).normalize(), o = new THREE.Object3D(); o.position.set(...from as [number, number, number]);
    o.lookAt(o.position.clone().sub(d)); o.rotateZ(roll); o.updateMatrix(); g.applyMatrix4(o.matrix);
    const p = g.attributes.position!, nn = g.attributes.normal!, v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); let t = 0; for (let s = 0; s < 40; s++) { const e = this.d(v.x + d.x * t, v.y + d.y * t, v.z + d.z * t); if (e < 0.0005) break; t += e * 0.8; if (t > 0.8) break; }
      if (t > 0.8) t = 0.8; v.addScaledVector(d, t); this.normal(v.x, v.y, v.z, q); v.addScaledVector(q, lift); p.setXYZ(i, v.x, v.y, v.z); nn.setXYZ(i, q.x, q.y, q.z);
    }
    return g;
  }
}
