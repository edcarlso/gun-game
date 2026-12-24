import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, makeRng, rand, TAU } from '../core/math';
import { mats } from '../core/mats';
import { sculpt, type Sculpt } from '../core/sculpt';
import type { Sprites, Style } from './sprites';

export type SolidId =
  | 'glass' | 'chip' | 'plate' | 'goldPlate' | 'splinter' | 'paper' | 'bill' | 'feather' | 'chunk' | 'gloss' | 'coin' | 'sweet' | 'popcorn' | 'ball' | 'toast' | 'stick'
  | 'brass' | 'shell' | 'board';
interface Phys { cap: number; g: number; drag: number; bounce: number; flat: boolean; flutter: number; life: [number, number]; spin: number; rest: number }
const P = (o: Partial<Phys> = {}): Phys => ({ cap: 110, g: -12, drag: 0.35, bounce: 0.34, flat: false, flutter: 0, life: [2.2, 4.6], spin: 14, rest: 0.4, ...o });

type P2 = readonly [number, number];
/** Thin slab from a 2D outline in XZ, displaced by bend(x,z). Vertex shades: top, underside, edge. */
function slab(pts: readonly P2[], thick: number, bend: (x: number, z: number) => number, shade: [number, number, number], twoSided = true): THREE.BufferGeometry {
  const v: number[] = [], c: number[] = [], n = pts.length, h = thick / 2;
  const tri = (a: number[], b: number[], d: number[], s: number) => { v.push(...a, ...b, ...d); for (let i = 0; i < 9; i++) c.push(s); };
  const P3 = (p: P2, s: number) => [p[0], bend(p[0], p[1]) + s * h, p[1]], O: P2 = [0, 0];
  for (let i = 0; i < n; i++) {
    const a = pts[i]!, b = pts[(i + 1) % n]!;
    tri(P3(O, 1), P3(b, 1), P3(a, 1), shade[0]); if (twoSided) tri(P3(O, -1), P3(a, -1), P3(b, -1), shade[1]);
    if (thick > 0) { tri(P3(a, 1), P3(b, 1), P3(a, -1), shade[2]); tri(P3(b, 1), P3(b, -1), P3(a, -1), shade[2]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const blob = (n: number, seed: number, jag: number): P2[] => { const r = makeRng(seed); return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + (r() - 0.5) * (TAU / n) * 0.7, d = 0.5 * (1 - r() * jag); return [Math.cos(a) * d, Math.sin(a) * d] as const; }); };
const geoOf = (s: Sculpt) => (s.build().children[0] as THREE.Mesh).geometry;
function strip(curve: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, 5, 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position!; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 4) * curve + p.getZ(i) * curve * 0.3);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1.3), 3)); g.computeVertexNormals(); return g;
}
function lump(seed: number, jag: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.attributes.position!, r = makeRng(seed), m = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(2)).join(), s = m.get(k) ?? 1 - r() * jag; m.set(k, s); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.85, p.getZ(i) * s); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); g.computeVertexNormals(); return g;
}
/** A metre of candy cane, a metre thick: striped all round, and the ends are white. */
function stick(): THREE.BufferGeometry {
  const g = mergeGeometries([new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 6, true).rotateZ(Math.PI / 2).toNonIndexed(), ...[-1, 1].map((s) => new THREE.CircleGeometry(0.5, 10).rotateY((s * Math.PI) / 2).translate(s / 2, 0, 0).toNonIndexed())])!, p = g.attributes.position!, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) { let x = 0, y = 0, z = 0; for (let q = i; q < i + 3; q++) { x += p.getX(q) / 3; y += p.getY(q) / 3; z += p.getZ(q) / 3; } const red = Math.abs(x) < 0.499 && ((((x * 1.5 + Math.atan2(z, y) / TAU) % 1) + 1) % 1) < 0.5; for (let q = i; q < i + 3; q++) c.set(red ? [0.63, 0.007, 0.014] : [0.92, 0.89, 0.83], q * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
function billTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 56; const g = c.getContext('2d')!;
  g.fillStyle = '#7fc489'; g.fillRect(0, 0, 128, 56); g.strokeStyle = '#1f6b34'; g.lineWidth = 4; g.strokeRect(5, 5, 118, 46);
  g.fillStyle = '#d8f2cf'; g.beginPath(); g.ellipse(64, 28, 19, 17, 0, 0, 7); g.fill(); g.lineWidth = 2; g.stroke();
  g.fillStyle = '#1f6b34'; g.font = '900 26px Arial'; g.textAlign = 'center'; g.fillText('$', 64, 37); g.font = '900 15px Arial'; g.fillText('100', 26, 34); g.fillText('100', 102, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Tumbling party debris goes near-black on its shaded side; a little self-light keeps the colours loud. */
function bright(m: THREE.MeshStandardMaterial, k: number) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'fx' + k; return m;
}
function defs(): Record<SolidId, [() => THREE.BufferGeometry, THREE.Material, Phys]> {
  const sheet = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide }), 0.35);
  const gloss = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.02 }), 0.25), matte = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), 0.2);
  const bill = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, map: billTexture() }), 0.35);
  const shiny = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.4, side: THREE.DoubleSide }), 0.14), glaze = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.02 }), 0.22);
  const gold = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9 }), 0.4);
  const glass = bright(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), 0.35);
  const flatPaper = P({ g: -7, drag: 2.6, bounce: 0, flat: true, flutter: 5, spin: 11, life: [3, 5.5], rest: 0.01, cap: 240 });
  return {
    glass: [() => slab(blob(3, 5, 0.25), 0.05, () => 0, [0.95, 0.9, 1.9]), glass, P({ cap: 220, bounce: 0.3, flat: true, spin: 16, rest: 0.03 })],
    chip: [() => slab(blob(5, 12, 0.45), 0.1, (x, z) => (x * x + z * z) * -0.9 + 0.12, [1, 0.94, 0.86]), glaze, P({ cap: 200, flat: true, bounce: 0.36, rest: 0.12 })],
    plate: [() => slab([[-0.5, -0.38], [0.05, -0.5], [0.5, -0.3], [0.42, 0.42], [-0.1, 0.5], [-0.46, 0.3]], 0.05, (x, z) => Math.abs(x + z * 0.3) * 0.5 - 0.12, [1, 0.45, 0.8]), shiny, P({ cap: 110, bounce: 0.3, flat: true, rest: 0.12 })],
    goldPlate: [() => slab(blob(6, 8, 0.4), 0.09, (x, z) => Math.abs(x - z * 0.4) * 0.45 - 0.1, [1, 0.8, 1]), gold, P({ cap: 60, flat: true, rest: 0.12 })],
    splinter: [() => slab([[-0.5, -0.12], [-0.36, -0.4], [0.3, -0.5], [0.34, -0.2], [0.5, -0.05], [0.36, 0.15], [0.42, 0.46], [-0.4, 0.5], [-0.33, 0.2]], 1, () => 0, [1, 0.8, 1.2]), mats.wood, P({ cap: 150, bounce: 0.28, flat: true, rest: 0.5 })],
    paper: [() => strip(0.09), sheet, flatPaper],
    bill: [() => strip(0.1), bill, { ...flatPaper, cap: 90, life: [4, 7], drag: 2.8 }],
    feather: [() => slab([[-0.5, 0], [-0.36, -0.05], [0, -0.15], [0.32, -0.13], [0.5, 0], [0.32, 0.13], [0, 0.15], [-0.36, 0.05]], 0, (x, z) => x * x * 0.55 + Math.abs(z) * 0.4, [1, 0.9, 1], false), sheet, { ...flatPaper, cap: 110, g: -2.6, drag: 3.2, flutter: 4.5, spin: 3, life: [5, 9] }],
    chunk: [() => lump(3, 0.45), matte, P({ cap: 170, bounce: 0.22 })],
    gloss: [() => lump(9, 0.42), gloss, P({ cap: 170, bounce: 0.42 })],
    coin: [() => geoOf(sculpt().cyl(['gold', '#ffc83a'], 0.5, 0.5, 0.16, undefined, 'y', 14).cyl(['gold', '#ffe28a'], 0.34, 0.34, 0.19, undefined, 'y', 10)), gold, P({ cap: 130, bounce: 0.5, flat: true, spin: 22, rest: 0.09, life: [3, 5.5] })],
    stick: [stick, glaze, P({ cap: 90, bounce: 0.4, spin: 9, life: [3, 5.5], rest: 0.5 })],
    sweet: [() => geoOf(sculpt().sphere(['paint', '#fff'], 0.3, { s: [1.15, 1, 1] }, 10).cyl(['paint', '#ddd'], 0.27, 0.05, 0.24, { p: [0.42, 0, 0] }, 'x', 8).cyl(['paint', '#ddd'], 0.05, 0.27, 0.24, { p: [-0.42, 0, 0] }, 'x', 8).torus(['paint', '#fff8e8'], 0.302, 0.035, { r: [0, Math.PI / 2, 0] }, TAU, 10)), gloss, P({ cap: 120, bounce: 0.45, life: [3, 5.5], rest: 0.3 })],
    popcorn: [() => geoOf(sculpt().ico(['matte', '#fff6d8'], 0.28, 1, { p: [0.16, 0.05, 0] }).ico(['matte', '#fffdf0'], 0.26, 1, { p: [-0.15, 0.1, 0.1] }).ico(['matte', '#ffeeb8'], 0.24, 1, { p: [0, -0.1, -0.17] }).ico(['matte', '#d9902c'], 0.13, 0, { p: [0.02, -0.22, 0.12] })), matte, P({ cap: 120, g: -9, drag: 0.8, bounce: 0.4, rest: 0.3 })],
    ball: [() => geoOf(sculpt().sphere(['paint', '#fff'], 0.5, undefined, 12)), gloss, P({ cap: 140, g: -13, drag: 0.1, bounce: 0.68, rest: 0.5, life: [3.5, 6] })],
    toast: [() => geoOf(sculpt().profile(['matte', '#9c5a22'], [[-0.42, -0.5], [0.42, -0.5], [0.42, 0.18], [0.5, 0.32], [0.38, 0.5], [-0.38, 0.5], [-0.5, 0.32], [-0.42, 0.18]], 0.18, { r: [0, 0, Math.PI / 2] }).profile(['matte', '#e8b56a'], [[-0.35, -0.43], [0.35, -0.43], [0.35, 0.18], [0.42, 0.3], [0.33, 0.43], [-0.33, 0.43], [-0.42, 0.3], [-0.35, 0.18]], 0.2, { r: [0, 0, Math.PI / 2] })), matte, P({ cap: 30, flat: true, rest: 0.1 })],
    brass: [() => geoOf(sculpt().cyl(['gold', '#e8a63c'], 0.42, 0.45, 0.94, undefined, 'y', 9).cyl(['gold', '#d08a26'], 0.5, 0.5, 0.05, { p: [0, -0.475, 0] }, 'y', 9).cyl(['gold', '#241604'], 0.33, 0.33, 0.01, { p: [0, 0.47, 0] }, 'y', 7)), gold, P({ cap: 70, g: -9.8, drag: 0.05, bounce: 0.42, spin: 34, life: [3.5, 6], rest: 0.5 })],
    shell: [() => geoOf(sculpt().cyl(['polymer', '#e01c1c'], 0.46, 0.46, 0.74, { p: [0, 0.13, 0] }, 'y', 9).cyl(['polymer', '#f0b040'], 0.5, 0.5, 0.26, { p: [0, -0.37, 0] }, 'y', 9).cyl(['polymer', '#3a0606'], 0.36, 0.36, 0.01, { p: [0, 0.5, 0] }, 'y', 7)), mats.polymer, P({ cap: 30, g: -9.8, drag: 0.05, bounce: 0.38, spin: 26, life: [3.5, 6], rest: 0.5 })],
    board: [() => geoOf(sculpt().box(['polymer', '#1f9a4a'], 1, 0.08, 0.7).box(['polymer', '#181818'], 0.34, 0.12, 0.3, { p: [0.14, 0.09, 0.05] }).box(['polymer', '#e8c040'], 0.1, 0.1, 0.5, { p: [-0.36, 0.06, 0] }).cyl(['polymer', '#3a78e0'], 0.08, 0.08, 0.2, { p: [-0.12, 0.12, -0.18] }, 'y', 6)), mats.polymer, P({ cap: 60, flat: true, rest: 0.1 })],
  };
}

const S = 25, V = 3, Q = 6, W = 10, SC = 13, C = 16, AGE = 19, LIFE = 20, FLOOR = 21, STATE = 22 /* 0 empty, 1 fresh, 2 flying, 3 resting */, SEED = 23, TR = 24;
class Pool {
  mesh: THREE.InstancedMesh; d: Float32Array; next = 0; live = 0; limit: number; private r1 = { start: 0, count: 0 }; private r2 = { start: 0, count: 0 };
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, public ph: Phys) {
    this.limit = ph.cap; this.d = new Float32Array(ph.cap * S); this.mesh = new THREE.InstancedMesh(geo, mat, ph.cap);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ph.cap * 3), 3); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = mat.transparent ? 3 : 0;
  }
  /** warm: draw one zero-size instance so the shader compiles during level load, not on the first broken plate. */
  update(dt: number, sprites: Sprites, trail: Style, warm: boolean) {
    if (!this.live) { this.mesh.visible = warm; if (warm) { this.mesh.count = 1; (this.mesh.instanceMatrix.array as Float32Array).fill(0, 0, 16); this.mesh.instanceMatrix.needsUpdate = true; } return; }
    const d = this.d, ph = this.ph, m = this.mesh.instanceMatrix.array as Float32Array, col = this.mesh.instanceColor!.array as Float32Array; let n = 0; this.live = 0;
    const kd = Math.exp(-ph.drag * dt);
    for (let i = 0; i < ph.cap; i++) {
      const o = i * S, state = d[o + STATE]!; if (!state) continue;
      if (state === 1) d[o + STATE] = 2; else {
        const age = (d[o + AGE] = d[o + AGE]! + dt); if (age >= d[o + LIFE]!) { d[o + STATE] = 0; continue; }
        const minS = Math.min(d[o + SC]!, d[o + SC + 1]!, d[o + SC + 2]!), fl = d[o + FLOOR]! + minS * ph.rest + 0.004;
        let wx = d[o + W]!, wy = d[o + W + 1]!, wz = d[o + W + 2]!;
        const qx = d[o + Q]!, qy = d[o + Q + 1]!, qz = d[o + Q + 2]!, qw = d[o + Q + 3]!;
        if (state === 2) {
          let vx = d[o + V]! * kd, vy = d[o + V + 1]! * kd + ph.g * dt, vz = d[o + V + 2]! * kd;
          if (ph.flutter) { const s = d[o + SEED]! * 50, k = ph.flutter * dt; vx += Math.sin(age * 4.4 + s) * k; vz += Math.cos(age * 3.7 + s * 1.3) * k; vy += Math.sin(age * 6 + s) * k * 0.5; const kw = Math.exp(-0.9 * dt); wx *= kw; wy *= kw; wz *= kw; }
          let y = d[o + 1]! + vy * dt;
          if (y < fl && vy < 0) {
            y = fl;
            if (vy * -ph.bounce < 0.55) { d[o + STATE] = 3; vx = vy = vz = 0; }
            else { vy *= -ph.bounce * rand(0.7, 1.1); vx *= 0.62; vz *= 0.62; wx = -wx * 0.6 + vz * 6; wz = wz * 0.6 - vx * 6; wy *= 0.6; }
          }
          d[o] = d[o]! + vx * dt; d[o + 1] = y; d[o + 2] = d[o + 2]! + vz * dt; d[o + V] = vx; d[o + V + 1] = vy; d[o + V + 2] = vz;
          if (d[o + TR]! > 0) { d[o + TR] = d[o + TR]! - dt; if (sprites.load < 0.8 && Math.random() < dt * 34) sprites.emit(trail, d[o]!, y, d[o + 2]!, vx * 0.1, 0.4 + vy * 0.1, vz * 0.1, rand(0.5, 1), rand(0.12, 0.22), 0.4, 0.37, 0.34); }
        } else if (ph.flat) { // tip over onto its flat side
          const ux = 2 * (qx * qy - qw * qz), uy = 1 - 2 * (qx * qx + qz * qz), uz = 2 * (qy * qz + qw * qx), s = uy < 0 ? -14 : 14; wx = -uz * s; wz = ux * s; wy = 0;
        } else { const k = Math.exp(-9 * dt); wx *= k; wy *= k; wz *= k; }
        d[o + W] = wx; d[o + W + 1] = wy; d[o + W + 2] = wz;
        const h = dt * 0.5; let ax = qx + (wx * qw + wy * qz - wz * qy) * h, ay = qy + (wy * qw + wz * qx - wx * qz) * h, az = qz + (wz * qw + wx * qy - wy * qx) * h, aw = qw - (wx * qx + wy * qy + wz * qz) * h;
        const l = 1 / Math.sqrt(ax * ax + ay * ay + az * az + aw * aw); ax *= l; ay *= l; az *= l; aw *= l; d[o + Q] = ax; d[o + Q + 1] = ay; d[o + Q + 2] = az; d[o + Q + 3] = aw;
      }
      const x = d[o + Q]!, y = d[o + Q + 1]!, z = d[o + Q + 2]!, w = d[o + Q + 3]!, k = clamp((d[o + LIFE]! - d[o + AGE]!) * 2.5), sx = d[o + SC]! * k, sy = d[o + SC + 1]! * k, sz = d[o + SC + 2]! * k, b = n * 16;
      m[b] = (1 - 2 * (y * y + z * z)) * sx; m[b + 1] = 2 * (x * y + z * w) * sx; m[b + 2] = 2 * (x * z - y * w) * sx; m[b + 3] = 0;
      m[b + 4] = 2 * (x * y - z * w) * sy; m[b + 5] = (1 - 2 * (x * x + z * z)) * sy; m[b + 6] = 2 * (y * z + x * w) * sy; m[b + 7] = 0;
      m[b + 8] = 2 * (x * z + y * w) * sz; m[b + 9] = 2 * (y * z - x * w) * sz; m[b + 10] = (1 - 2 * (x * x + y * y)) * sz; m[b + 11] = 0;
      m[b + 12] = d[o]!; m[b + 13] = d[o + 1]!; m[b + 14] = d[o + 2]!; m[b + 15] = 1;
      col[n * 3] = d[o + C]!; col[n * 3 + 1] = d[o + C + 1]!; col[n * 3 + 2] = d[o + C + 2]!; n++;
    }
    this.live = n; this.mesh.count = n; this.mesh.visible = n > 0; if (!n) return;
    const im = this.mesh.instanceMatrix, ic = this.mesh.instanceColor!; this.r1.start = this.r2.start = 0; this.r1.count = n * 16; this.r2.count = n * 3;
    im.updateRanges.length = 0; im.updateRanges.push(this.r1); im.needsUpdate = true; ic.updateRanges.length = 0; ic.updateRanges.push(this.r2); ic.needsUpdate = true;
  }
}

/** Lit solid bits: shards, casings, coins, candy. One InstancedMesh per shape; invisible (free) when none are alive. */
export class Solids {
  readonly group = new THREE.Group(); private pools = {} as Record<SolidId, Pool>; private list: Pool[] = [];
  constructor(private sprites: Sprites, private trail: Style) {
    for (const [id, [g, m, p]] of Object.entries(defs()) as [SolidId, [() => THREE.BufferGeometry, THREE.Material, Phys]][]) { const pool = new Pool(g(), m, p); pool.mesh.name = 'fx_' + id; this.pools[id] = pool; this.list.push(pool); this.group.add(pool.mesh); }
  }
  emit(id: SolidId, x: number, y: number, z: number, vx: number, vy: number, vz: number, sx: number, sy: number, sz: number, r: number, g: number, b: number, floor = 0, life = 0, trail = 0) {
    const p = this.pools[id], d = p.d, i = p.next % p.limit, o = i * S, ph = p.ph; p.next = i + 1; p.live++;
    d[o] = x; d[o + 1] = Math.max(y, floor + 0.02); d[o + 2] = z; d[o + V] = vx; d[o + 4] = vy; d[o + 5] = vz;
    let qx = Math.random() - 0.5, qy = Math.random() - 0.5, qz = Math.random() - 0.5, qw = Math.random() - 0.5; const l = 1 / (Math.hypot(qx, qy, qz, qw) || 1); d[o + Q] = qx *= l; d[o + 7] = qy *= l; d[o + 8] = qz *= l; d[o + 9] = qw *= l;
    d[o + W] = (Math.random() - 0.5) * 2 * ph.spin; d[o + 11] = (Math.random() - 0.5) * 2 * ph.spin; d[o + 12] = (Math.random() - 0.5) * 2 * ph.spin;
    d[o + SC] = sx; d[o + 14] = sy; d[o + 15] = sz; d[o + C] = r; d[o + 17] = g; d[o + 18] = b; d[o + AGE] = 0; d[o + LIFE] = life || rand(ph.life[0], ph.life[1]); d[o + FLOOR] = floor; d[o + STATE] = 1; d[o + SEED] = Math.random(); d[o + TR] = trail;
  }
  update(dt: number, warm = false) { for (const p of this.list) p.update(dt, this.sprites, this.trail, warm); }
  setScale(k: number) { for (const p of this.list) { p.limit = Math.max(16, Math.round(p.ph.cap * k)); for (let i = p.limit; i < p.ph.cap; i++) p.d[i * S + STATE] = 0; p.next %= p.limit; } }
  clear() { for (const p of this.list) { p.d.fill(0); p.live = 0; p.next = 0; p.mesh.visible = false; } }
}
