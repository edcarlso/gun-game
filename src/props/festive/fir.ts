/** Firs: boughs, skeleton, and where the glass hangs. Seeded, so tree and collider and ball agree about it every time. */
import * as THREE from 'three';
import type { ColliderSpec } from '../../core/types';
import { clamp, makeRng, TAU, type Rng } from '../../core/math';

export interface TreeSpec { key: string; /** Tip of the trunk, longest bough, height of the lowest one. */ h: number; r: number; y0: number; tiers: number; /** Boughs in the lowest tier. */ ring: number; balls: number; ball: number; lamps: number; lamp: number; star: number; /** For one ball. */ pay: number; seed: number; pot: 'pot' | 'stand' | 'box' }
export const TREES = {
  s: { key: 's', h: 0.62, r: 0.225, y0: 0.15, tiers: 8, ring: 9, balls: 26, ball: 0.026, lamps: 16, lamp: 0.017, star: 0.052, pay: 0.7, seed: 11, pot: 'pot' },
  m: { key: 'm', h: 2.05, r: 0.76, y0: 0.36, tiers: 15, ring: 12, balls: 78, ball: 0.056, lamps: 54, lamp: 0.034, star: 0.13, pay: 0.65, seed: 23, pot: 'stand' },
  l: { key: 'l', h: 5.2, r: 1.62, y0: 0.95, tiers: 20, ring: 16, balls: 130, ball: 0.115, lamps: 120, lamp: 0.062, star: 0.3, pay: 1.7, seed: 37, pot: 'box' },
} as const satisfies Record<string, TreeSpec>;
/** How far the boughs reach at a height. */
export const reach = (t: TreeSpec, y: number) => t.r * (0.05 + 0.95 * clamp((t.h - y) / (t.h - t.y0)) ** 0.88);

export interface Spot { p: THREE.Vector3; r: number; /** Height 0..1, as the shader has it. */ h: number; /** Outwards. */ a: number }
export interface TreeShape { geo: THREE.BufferGeometry; balls: Spot[]; lamps: Spot[]; star: Spot; cols: ColliderSpec[] }

const _c = new THREE.Color();
/** Triangles with all the attributes the needle shader wants, plus the ones wreckage needs. */
export class Needles {
  private v: number[] = []; private n: number[] = []; private c: number[] = []; private an: number[] = []; private f: number[] = [];
  constructor(private y0: number, private h: number, private rng: Rng) {}
  tier(y: number) { return clamp((y - this.y0) / this.h); }
  vert(p: readonly number[], n: readonly number[], c: readonly number[], k: number, anchor: readonly number[] = p, jit = 0) { this.v.push(p[0]!, p[1]!, p[2]!); this.n.push(n[0]!, n[1]!, n[2]!); this.c.push(c[0]!, c[1]!, c[2]!); this.an.push(anchor[0]!, anchor[1]!, anchor[2]!); this.f.push(clamp(this.tier(anchor[1]!) + jit), k); }
  /** Any ready-made geometry. Kind -1 wood, -2 does not burn. */
  solid(g: THREE.BufferGeometry, hex: number, kind: number, m?: THREE.Matrix4) {
    if (m) g.applyMatrix4(m); const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position!, n = q.attributes.normal!; _c.set(hex); const c = [_c.r, _c.g, _c.b];
    for (let i = 0; i < p.count; i++) this.vert([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], c, kind, kind === 0 ? [0, p.getY(i), 0] /* the dark inside goes with the needles */ : undefined); return this;
  }
  /** One frond along a curved twig: teeth on both sides that overlap, darker where they grow, paler where they grew this year. `at(s)` is the twig, 0 trunk to 1 tip. */
  frond(at: (s: number) => THREE.Vector3, side: THREE.Vector3, up: THREE.Vector3, wide: number, teeth: number, hue: number) {
    const jit = (this.rng() - 0.5) * 0.05, q = 1 / teeth, col = (s: number, e: number) => { const t = (0.28 + 0.62 * s) * (0.72 + 0.5 * e) * hue; return [0.075 * t + 0.03 * e * s, 0.25 * t + 0.05 * e * s, 0.085 * t]; };
    for (let i = 0; i < teeth; i++) {
      const s0 = 0.1 + 0.9 * i * q * 0.94, s1 = Math.min(1, s0 + q * 1.5), s2 = Math.min(1.04, s0 + q * 2.3), a = at(s0), b = at(s1), c = at(Math.min(1, s2)), out = at(1).sub(at(0.6)).normalize(), k = wide * (0.5 + 0.75 * Math.sin(Math.min(1, s0 + 0.3) * 2.6)) * (i === teeth - 1 ? 0.55 : 1), y = [0.72 + this.rng() * 0.5, 0.72 + this.rng() * 0.5];
      for (const g of [1, -1]) {
        const e = c.clone().addScaledVector(side, g * k * y[g > 0 ? 0 : 1]!).addScaledVector(up, -k * 0.34).addScaledVector(out, s2 > 1 ? wide * 0.2 : 0), n = up.clone().multiplyScalar(0.8).addScaledVector(side, g * 0.45).addScaledVector(out, 0.55).normalize(), N = [n.x, n.y, n.z], A = [a.x, a.y, a.z], B = [b.x, b.y, b.z], E = [e.x, e.y, e.z];
        const put = (P: number[], s: number, tip: number, an: number[]) => this.vert(P, N, col(s, tip), clamp(tip * 0.75 + s * 0.3), an, jit); if (g > 0) { put(A, s0, 0, A); put(E, s1, 1, B); put(B, s1, 0.25, B); } else { put(A, s0, 0, A); put(B, s1, 0.25, B); put(E, s1, 1, B); }
      }
    }
  }
  build(white: readonly [number, number]) {
    const g = new THREE.BufferGeometry(), n = this.v.length / 3, set = (k: string, a: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)), uv = new Float32Array(n * 2), surf = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { uv[i * 2] = white[0]; uv[i * 2 + 1] = white[1]; surf[i * 4] = 210; }
    set('position', this.v, 3); set('normal', this.n, 3); set('color', this.c, 3); set('anchor', this.an, 3); set('fir', this.f, 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 4, true)); g.userData.shared = true; return g;
  }
}

const shapes = new Map<string, TreeShape>();
export function treeShape(t: TreeSpec): TreeShape {
  let hit = shapes.get(t.key); if (hit) return hit; const rng = makeRng(t.seed), N = new Needles(t.y0 - t.r * 0.22, t.h - t.y0 + t.r * 0.22, rng), tips: Spot[] = [], up = new THREE.Vector3(0, 1, 0), S = t.h / 2;
  // Trunk and whatever holds it up.
  const tr = t.r * 0.062; N.solid(new THREE.CylinderGeometry(tr * 0.22, tr, t.h - 0.02 * S, 7).translate(0, t.h / 2, 0), 0x4a3020, -1); N.solid(new THREE.ConeGeometry(t.r * 0.42, (t.h - t.y0) * 0.93, 10, 5, true).translate(0, t.y0 + (t.h - t.y0) * 0.475, 0), 0x153a1b, 0);
  if (t.pot === 'pot') N.solid(new THREE.CylinderGeometry(0.075, 0.052, 0.1, 12).translate(0, 0.05, 0), 0xb51f28, -2).solid(new THREE.CylinderGeometry(0.081, 0.081, 0.022, 12).translate(0, 0.095, 0), 0xe3b13a, -2);
  else if (t.pot === 'stand') { N.solid(new THREE.CylinderGeometry(0.17, 0.125, 0.23, 14).translate(0, 0.13, 0), 0xa81b26, -2).solid(new THREE.CylinderGeometry(0.18, 0.18, 0.035, 14).translate(0, 0.235, 0), 0xe3b13a, -2); for (let i = 0; i < 3; i++) N.solid(new THREE.BoxGeometry(0.05, 0.03, 0.3).translate(0, 0.015, 0.13).rotateY((i * TAU) / 3), 0x2b2d30, -2); }
  else { N.solid(new THREE.BoxGeometry(1.1, 0.5, 1.1).translate(0, 0.27, 0), 0x9c1722, -2).solid(new THREE.BoxGeometry(1.18, 0.07, 1.18).translate(0, 0.52, 0), 0x6b4428, -2); for (const r of [0, Math.PI / 2]) N.solid(new THREE.BoxGeometry(0.16, 0.5, 1.112).translate(0, 0.27, 0).rotateY(r), 0xe3b13a, -2); }
  let turn = 0;
  for (let i = 0; i < t.tiers; i++) {
    const u = i / (t.tiers - 1), y = t.y0 + (t.h - t.y0) * (1 - (1 - u * 0.94) ** 1.12) * 0.99, len = reach(t, y), n = Math.max(4, Math.round(t.ring * (0.3 + 0.7 * (len / t.r) ** 0.9))); turn += 0.5 / n + 0.13;
    for (let k = 0; k < n; k++) {
      const a = ((k + turn + (rng() - 0.5) * 0.35) / n) * TAU, l = len * (0.86 + rng() * 0.2), yy = y + (rng() - 0.5) * len * 0.14, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-d.z, 0, d.x), sag = (0.2 + 0.24 * (1 - u) + rng() * 0.07) * l;
      const at = (s: number) => d.clone().multiplyScalar(tr * 0.5 + s * l).setY(yy + s * l * 0.12 - sag * s ** 1.6 + sag * 0.22 * s ** 6), wide = l * (0.27 + 0.1 * rng()) + t.r * 0.045, hue = 0.8 + rng() * 0.45;
      N.frond(at, side, up, wide, u > 0.8 ? 4 : 6, hue);
      if (k % 2 === 0 || u > 0.6) { const b0 = at(0), b1 = at(0.86), m = b1.clone().sub(b0), g = new THREE.CylinderGeometry(tr * 0.05, tr * 0.24, m.length(), 3, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, m.clone().normalize())).translate((b0.x + b1.x) / 2, (b0.y + b1.y) / 2, (b0.z + b1.z) / 2); N.solid(g, 0x3a2618, -1); }
      if (u < 0.95) for (const [s, w] of [[1, 0], [0.86, 0.7], [0.86, -0.7]] as const) { const r = t.ball * (0.72 + rng() * 0.6), p = at(s).addScaledVector(side, w * wide).addScaledVector(d, r * (w ? 0.5 : 0.35)) /* out where they show, not in among the needles */; p.y -= r * 0.8 + (w ? wide * 0.2 : 0); tips.push({ p, r, h: N.tier(p.y + r), a }); }
    }
  }
  N.frond((s) => new THREE.Vector3(0, t.h - t.r * 0.16 + s * t.r * 0.2, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), t.r * 0.05, 3, 1.1);
  // The glass: always the tip that is furthest from all the glass there is. Heights are weighted, or the bottom gets everything.
  const balls: Spot[] = [], far = tips.map(() => Infinity); let at = Math.floor(rng() * tips.length); while (balls.length < t.balls && balls.length < tips.length) { const b = tips[at]!; balls.push(b); far[at] = -1; let best = -1; tips.forEach((q, i) => { if (far[i]! < 0) return; far[i] = Math.min(far[i]!, q.p.distanceTo(b.p)); if (best < 0 || far[i]! > far[best]!) best = i; }); at = best; if (best < 0) break; }
  const lamps: Spot[] = [], turns = { s: 4.5, m: 7, l: 9 }[t.key as 's']; for (let i = 0; i < t.lamps; i++) { const u = ((i + 0.5) / t.lamps) ** 1.25, y = t.h - (t.h - t.y0) * (0.05 + 0.97 * u), a = u ** 0.75 * turns * TAU, r = reach(t, y) * (0.9 + 0.12 * Math.sin(i * 2.4)); lamps.push({ p: new THREE.Vector3(Math.cos(a) * r, y - r * 0.2, Math.sin(a) * r), r: t.lamp, h: N.tier(y - r * 0.2), a }); }
  // Stacked drums, each as wide as the widest thing in it.
  const cols: ColliderSpec[] = [], steps = t.key === 's' ? 4 : 7, low = Math.min(...balls.map((b) => b.p.y - b.r)), bottom = Math.max(0.02, Math.min(low, t.y0 - t.r * 0.1)), top = t.h * 0.985;
  for (let i = 0; i < steps; i++) { const y = bottom + ((top - bottom) * i) / steps, y1 = bottom + ((top - bottom) * (i + 1)) / steps; let r = reach(t, y + t.r * 0.12) * 0.93; for (const b of balls) if (b.p.y + b.r > y && b.p.y - b.r < y1) r = Math.max(r, Math.hypot(b.p.x, b.p.z) + b.r * 0.85); cols.push({ k: 'cyl', r, h: y1 - y, p: [0, (y + y1) / 2, 0] }); }
  if (bottom > 0.05) cols.push(t.pot === 'box' ? { k: 'box', half: [0.56, 0.28, 0.56], p: [0, 0.28, 0] } : { k: 'cyl', r: t.pot === 'pot' ? 0.075 : 0.17, h: bottom, p: [0, bottom / 2, 0] }); cols.push({ k: 'ball', r: t.star * 0.92, p: [0, t.h + t.star * 0.55, 0] });
  hit = { geo: N.build(WHITE()), balls, lamps, star: { p: new THREE.Vector3(0, t.h + t.star * 0.55, 0), r: t.star, h: 1, a: 0 }, cols }; shapes.set(t.key, hit); return hit;
}
let WHITE: () => readonly [number, number] = () => [0, 0];
/** The plain corner of the atlas, for when a tree ends as ordinary wreckage. */
export const useWhite = (f: typeof WHITE) => { WHITE = f; };
