import * as THREE from 'three';
import { Sculpt, type Surf } from '../../core/sculpt';
import { signMaterial, signTexture } from '../../core/mats';
import { makeRng } from '../../core/math';
import type { V3 } from '../../core/types';
import { Blob } from '../smash/blob';
import { sc, wrapSign } from '../boom/kit';
import type { Cluster, Spot } from './balloon-fx';

export const hex = (c: string) => parseInt(c.slice(1), 16);
export const BRIGHT = ['#ff2f4f', '#ffc800', '#1f9bff', '#2fce5a', '#ff5fb4', '#9a4cff', '#ff8a1f'];
const STEEL: Surf = ['steel', '#b4bcc6'], DARK: Surf = ['gunmetal', '#33363f'], BRASS: Surf = ['gold', '#dba63c'], CREAM: Surf = ['paint', '#fff3dc'], RED: Surf = ['paint', '#f0364c'], TEAL: Surf = ['paint', '#19b5a5'], YEL: Surf = ['paint', '#ffc526'], PURP: Surf = ['paint', '#8a4fe0'];
const shine = (c: string): Surf => ['ceramic', c], _u = new THREE.Vector3(0, 1, 0);

// ───────── clusters of round balloons ─────────
const SKIN = [[0.13, -1.3], [0.06, -1.15], [0.42, -0.93], [0.79, -0.52], [1, 0.04], [0.9, 0.52], [0.55, 0.88], [0, 1.02]].map((p) => new THREE.Vector2(p[0], p[1]));
/** Drops the sliver triangles at the crown and, for the ones in the nets, the knot nobody can see from the floor. */
function trim(g: THREE.BufferGeometry, knot: boolean) { const a = g.index!.array, k: number[] = [], J = SKIN.length - 1; for (let i = 0; i < a.length; i += 3) { const q = Math.floor(i / 6) % J; if (!(q === J - 1 && i % 6) && !(knot && !q)) k.push(a[i]!, a[i + 1]!, a[i + 2]!); } g.setIndex(k); }
/** One balloon, neck pointing at `to`. */
function bal(s: Sculpt, c: string, x: number, y: number, z: number, r: number, to: V3, seg = 9) {
  const g = new THREE.LatheGeometry(SKIN, seg), d = new THREE.Vector3(x - to[0], y - to[1], z - to[2]).normalize(); trim(g, seg < 9); g.scale(r, r, r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_u, d)); g.translate(x, y, z); const n = g.index!.count; s.geo(shine(c), g); return n;
}
/** Finished models by id and variant. Instanced props have no object of their own, so a loose skin is cloned from here. */
const built = new Map<string, THREE.Object3D>();
export const keep = (key: string, o: THREE.Object3D) => { built.set(key, o); return o; };
export const skin = (key: string) => built.get(key)!.clone(true);
/** Up among the trusses, or too small to notice: a shadow would cost a second draw and nobody would see it. */
const noShadow = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const clusters = new Map<string, Cluster>();
export const clusterOf = (id: string, v: number) => clusters.get(`${id}:${v}`)!;
function cluster(key: string, spots: (Spot & { to: V3; col: string })[], extra: (s: Sculpt) => void, seg = 9) {
  const s = sc(); let verts = 0; for (const o of spots) verts = bal(s, o.col, o.x, o.y, o.z, o.r, o.to, seg); extra(s); const root = s.build(); if (key.startsWith('balloon_bunch')) noShadow(root); clusters.set(key, { root, verts, spots: spots.map(({ x, y, z, r, c }) => ({ x, y, z, r, c })) }); return root;
}
const MIX = [BRIGHT, ['#ff5fb4', '#ffffff', '#ffb0d8', '#ffc83a', '#ff2f7a'], ['#1f9bff', '#ffffff', '#19d0c0', '#7fd0ff', '#5a5cff'], BRIGHT, ['#ffc800', '#ff8a1f', '#ff2f4f', '#ffffff', '#ff5fb4']];
/** 0-2 stand on the floor on strings; 3-4 are caught in a net under the ceiling. No real shadows: the floor has a soft one painted on. */
export function bunch(v: number) {
  const rng = makeRng(31 + v * 7), cols = MIX[v]!, net = v > 2, l: (Spot & { to: V3; col: string })[] = [];
  const add = (x: number, y: number, z: number, r: number, to: V3) => { const col = cols[l.length % cols.length]!; l.push({ x, y, z, r, c: hex(col), to, col }); };
  if (net) {
    for (let i = 0; i < 8; i++) { const a = i * 2.4, d = 0.25 * Math.sqrt(i + 0.3); add(Math.cos(a) * d, 0.3 + (0.7 - d) * 0.05, Math.sin(a) * d, 0.2 + rng() * 0.03, [Math.cos(a) * d * 1.1, -1, Math.sin(a) * d * 1.1]); }
    for (let i = 0; i < 5; i++) { const a = i * 1.5 + 0.4, d = i ? 0.4 : 0; add(Math.cos(a) * d, 0.62, Math.sin(a) * d, 0.21, [Math.cos(a) * d, -1, Math.sin(a) * d]); }
    return cluster(`balloon_bunch:${v}`, l, (s) => {
      const N: Surf = ['matte', '#f4ead0'], R = 1; for (const q of [0, 1]) for (let i = -2; i <= 2; i++) { const o = i * 0.36, h = Math.sqrt(R * R - o * o), pts = [-1, -0.6, 0, 0.6, 1].map((t) => { const e = t * h, y = 0.12 - 0.12 * (1 - (e * e + o * o)); return (q ? [o, y, e] : [e, y, o]) as [number, number, number]; }); s.pipe(N, pts, 0.012, 6, 3); }
      s.geo(N, new THREE.TorusGeometry(R, 0.022, 3, 20).rotateX(Math.PI / 2), { p: [0, 0.12, 0] }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; s.cyl(N, 0.012, 0.012, 1.1, { p: [Math.cos(a) * R, 0.67, Math.sin(a) * R] }, 'y', 3); }
    }, 7);
  }
  const tie: V3 = [0, 0.3, 0]; add(0, 2.32, 0, 0.21, tie); for (let i = 0; i < 4; i++) { const a = i * 1.571 + v; add(Math.cos(a) * 0.3, 2.04 + rng() * 0.08, Math.sin(a) * 0.3, 0.2, tie); } for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; add(Math.cos(a) * 0.36, 1.66 + rng() * 0.12, Math.sin(a) * 0.36, 0.19 + rng() * 0.02, tie); }
  return cluster(`balloon_bunch:${v}`, l, (s) => {
    for (const o of l) { const a: V3 = [o.x * 0.8, o.y - 0.28, o.z * 0.8]; s.pipe(['matte', '#fff6e4'], [a, [o.x * 0.25, 0.9, o.z * 0.25], [0, 0.22, 0]], 0.005, 3, 3); }
    s.box(['gold', cols[1] === '#ffffff' ? '#ff9ac8' : '#ffd23f'], 0.17, 0.17, 0.17, { p: [0, 0.085, 0], r: [0, 0.4, 0] }); s.box(shine(cols[0]!), 0.176, 0.176, 0.05, { p: [0, 0.085, 0], r: [0, 0.4, 0] }); for (const k of [-1, 1]) s.box(shine(cols[0]!), 0.08, 0.05, 0.05, { p: [k * 0.05, 0.195, 0], r: [0, 0, k * 0.5] });
  });
}
export const ARCH_R = 1.72, ARCH_LEG = 1.35;
export function arch(v: number) {
  const cols = [BRIGHT, ['#ff5fb4', '#ffffff', '#ffc83a', '#ff2f7a'], ['#1f9bff', '#ffffff', '#19d0c0', '#5a5cff']][v]!, l: (Spot & { to: V3; col: string })[] = [], total = ARCH_LEG * 2 + Math.PI * ARCH_R, n = 14;
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * total; let x: number, y: number, nx: number, ny: number;
    if (d < ARCH_LEG) { x = -ARCH_R; y = d; nx = 1; ny = 0; } else if (d > total - ARCH_LEG) { x = ARCH_R; y = total - d; nx = 1; ny = 0; } else { const a = Math.PI - (d - ARCH_LEG) / ARCH_R; x = Math.cos(a) * ARCH_R; y = ARCH_LEG + Math.sin(a) * ARCH_R; nx = Math.cos(a); ny = Math.sin(a); }
    y += 0.26; for (let k = 0; k < 3; k++) { const a = k * 2.094 + i * 0.9, col = cols[(i + k) % cols.length]!, o = 0.2; l.push({ x: x + nx * Math.cos(a) * o, y: y + ny * Math.cos(a) * o, z: Math.sin(a) * o, r: 0.25, c: hex(col), col, to: [x, y, 0] }); }
  }
  return cluster(`balloon_arch:${v}`, l, (s) => { for (const x of [-ARCH_R, ARCH_R]) s.cyl(['paint', '#fff3dc'], 0.24, 0.28, 0.07, { p: [x, 0.035, 0] }, 'y', 12); }, 10);
}

// ───────── modelling balloons ─────────
/** Sausage between two points with pinched ends. */
function link(s: Sculpt, surf: Surf, a: V3, b: V3, r: number, seg = 10) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.SphereGeometry(1, seg, Math.max(6, seg - 2)); const p = g.attributes.position as THREE.BufferAttribute;
  // Fatter shoulders than an ellipsoid, or it reads as a rugby ball.
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = Math.max(0, 1 - y * y), k = f > 0 ? f ** 0.32 / Math.sqrt(f) : 0; p.setXYZ(i, p.getX(i) * k * r, y * (L / 2 + r * 0.45), p.getZ(i) * k * r); } g.computeVertexNormals();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_u, B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); s.geo(surf, g);
}
/** The classic twisted balloon dog, k metres per half metre, facing +Z. */
export function dog(surf: Surf, k = 1, seg = 7) {
  const s = sc(), P = (x: number, y: number, z: number): V3 => [x * k, y * k, z * k], j = (a: V3, b: V3, r: number) => link(s, surf, a, b, r * k, seg);
  j(P(0, 0.285, -0.12), P(0, 0.285, 0.1), 0.082);
  for (const x of [-1, 1]) { j(P(x * 0.055, 0.03, -0.17), P(x * 0.05, 0.25, -0.14), 0.056); j(P(x * 0.055, 0.03, 0.13), P(x * 0.05, 0.25, 0.12), 0.056); j(P(x * 0.03, 0.49, 0.17), P(x * 0.085, 0.63, 0.13), 0.045); }
  j(P(0, 0.31, 0.13), P(0, 0.46, 0.17), 0.05); j(P(0, 0.475, 0.19), P(0, 0.455, 0.36), 0.052); s.sphere(surf, 0.022 * k, { p: P(0, 0.455, 0.41) }, 6); j(P(0, 0.31, -0.17), P(0, 0.5, -0.27), 0.03); s.sphere(surf, 0.042 * k, { p: P(0, 0.535, -0.29) }, seg);
  return s;
}
export const DOGS = ['#ff3f8f', '#1fb0ff', '#ffb800', '#3fd06a'];
export const GIANTS = [[0xffd21f, 0xff8a1f], [0xff7fc0, 0xe8a860], [0xf4f6ff, 0xf0364c], [0xff2f9a, 0xff8fd0]];
function duck() {
  const Y = shine('#ffd21f'), O = shine('#ff8a1f'), s = sc();
  const b = new Blob([{ a: [0, 0.85, -0.05], r: [0.84, 0.74, 1.12] }, { a: [0, 1.15, -0.9], b: [0, 1.65, -1.3], ra: 0.36, rb: 0.1, k: 0.4 }, { a: [0, 1.95, 0.62], r: [0.64, 0.6, 0.64], k: 0.3 }]);
  s.geo(Y, b.mesh([-1, 0, -1.5], [1, 2.7, 1.4], 0.14));
  for (const x of [-1, 1]) { const g = new Blob([{ a: [x * 0.86, 0.98, 0], r: [0.2, 0.36, 0.56] }, { a: [x * 0.9, 1.1, -0.4], b: [x * 1, 1.34, -0.74], ra: 0.22, rb: 0.07, k: 0.25 }]); s.geo(shine('#ffc000'), g.mesh([x > 0 ? 0.6 : -1.3, 0.4, -1], [x > 0 ? 1.3 : -0.6, 1.6, 0.8], 0.1)); s.sphere(shine('#17161f'), 0.115, { p: [x * 0.31, 2.12, 1.1], s: [0.8, 1.15, 0.6] }, 10).sphere(['glow', '#ffffff'], 0.035, { p: [x * 0.31 + 0.03, 2.18, 1.17] }, 6).sphere(shine('#ff9a5a'), 0.1, { p: [x * 0.47, 1.86, 1.05], s: [1, 0.7, 0.4], r: [0, x * 0.5, 0] }, 8); }
  s.sphere(O, 0.3, { p: [0, 1.94, 1.28], s: [1.1, 0.36, 1.05] }, 14).sphere(O, 0.25, { p: [0, 1.8, 1.22], s: [1, 0.3, 0.95] }, 12);
  // Dressed for the parade.
  s.sphere(shine('#e8304c'), 0.2, { p: [0, 1.38, 1.02] }, 8); for (const x of [-1, 1]) s.cone(shine('#e8304c'), 0.27, 0.42, { p: [x * 0.27, 1.38, 1.02], r: [0, 0, x * 1.571], s: [1, 1, 0.55] }, 'y', 10);
  s.cone(shine('#1f9bff'), 0.27, 0.6, { p: [0, 2.78, 0.58], r: [-0.12, 0, 0] }, 'y', 14).sphere(shine('#ffffff'), 0.1, { p: [0, 3.08, 0.54] }, 8).torus(shine('#ffffff'), 0.26, 0.04, { p: [0, 2.51, 0.61], r: [1.45, 0, 0] }, 6.3, 16); return s.build();
}
function doughnut() {
  const s = sc(), rng = makeRng(8), R = 0.88, T = 0.44, g = new THREE.TorusGeometry(R, T * 1.02, 14, 34), p = g.attributes.position as THREE.BufferAttribute;
  s.geo(shine('#e3a050'), new THREE.TorusGeometry(R, T, 14, 34), { p: [0, 1.36, 0] }); s.torus(shine('#f6cf90'), R + T - 0.015, 0.05, { p: [0, 1.36, 0] }, 6.3, 34);
  // Icing: a second skin pushed forward, with a drippy hem.
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), z = p.getZ(i), hem = 0.05 + 0.06 * Math.sin(a * 7) + 0.04 * Math.sin(a * 11 + 1); p.setXYZ(i, x, y, z > hem - 0.1 ? z + 0.055 : z * 0.86 - 0.03); const l = Math.hypot(x, y), k = z > hem - 0.1 ? 1 + (l > R ? 0.035 : -0.035) : l > R ? 0.96 : 1.05; p.setX(i, x * k); p.setY(i, y * k); }
  g.computeVertexNormals(); s.geo(shine('#ff6fb8'), g, { p: [0, 1.36, 0] });
  for (let i = 0; i < 44; i++) { const a = rng() * 6.283, b = 0.35 + rng() * 2.4, r = R - Math.cos(b) * T * 1.06; s.cyl(shine(['#ffffff', '#ffd21f', '#1fc8ff', '#7a4cff', '#4fdc6a'][i % 5]!), 0.026, 0.026, 0.15, { p: [Math.cos(a) * r, 1.36 + Math.sin(a) * r, Math.sin(b) * T * 1.06 + 0.07], r: [1.571 * Math.floor(rng() * 2) * 0.3, 0, rng() * 3.1] }, 'y', 6); }
  return s.build();
}
function rocket() {
  const s = sc(), W = shine('#f7f8ff'), R = shine('#f0364c'), B = shine('#1f7fe8');
  s.lathe(W, [[0, 0.42], [0.36, 0.44], [0.56, 0.7], [0.68, 1.15], [0.68, 1.6], [0.6, 2.02]], undefined, 20).lathe(R, [[0.6, 2.02], [0.48, 2.42], [0.28, 2.76], [0.08, 2.95], [0, 2.97]], undefined, 20).lathe(R, [[0.575, 0.7], [0.6, 0.74], [0.66, 0.92], [0.66, 0.96], [0.6, 0.98]], undefined, 20);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.geo(R, new THREE.SphereGeometry(1, 8, 6), { p: [Math.sin(a) * 0.78, 0.58, Math.cos(a) * 0.78], r: [0.0, a, 0], s: [0.13, 0.52, 0.34] }).geo(R, new THREE.SphereGeometry(1, 8, 6), { p: [Math.sin(a) * 0.95, 0.24, Math.cos(a) * 0.95], r: [0, a, 0], s: [0.1, 0.24, 0.2] }); }
  for (const [y, r] of [[1.62, 0.2], [1.12, 0.15]] as const) { s.torus(B, r, 0.055, { p: [0, y, 0.64] }, 6.3, 18).sphere(['ceramic', '#8fe6ff'], r, { p: [0, y, 0.61], s: [1, 1, 0.35] }, 12); }
  s.lathe(shine('#ffb01f'), [[0.3, 0.45], [0.34, 0.3], [0.2, 0.12], [0, 0]], undefined, 14).lathe(shine('#ff5a1f'), [[0.38, 0.47], [0.4, 0.4], [0.26, 0.34]], undefined, 14); return s.build();
}
export function giant(v: number) { return noShadow(v === 0 ? duck() : v === 1 ? doughnut() : v === 2 ? rocket() : dog(['chrome', '#ff4fb0'], 4.4, 12).build()); }

// ───────── foil letters ─────────
type Stroke = { p: readonly (readonly [number, number])[]; loop?: boolean };
const GLYPH: Record<string, Stroke[]> = {
  D: [{ p: [[-0.26, 0.13], [-0.26, 0.97]] }, { p: [[-0.26, 0.97], [0.06, 0.94], [0.27, 0.72], [0.27, 0.38], [0.06, 0.16], [-0.26, 0.13]] }],
  O: [{ p: [[-0.27, 0.55], [-0.2, 0.86], [0, 0.98], [0.2, 0.86], [0.27, 0.55], [0.2, 0.24], [0, 0.12], [-0.2, 0.24]], loop: true }],
  N: [{ p: [[-0.26, 0.13], [-0.26, 0.97]] }, { p: [[-0.26, 0.97], [0.26, 0.13]] }, { p: [[0.26, 0.13], [0.26, 0.97]] }],
  T: [{ p: [[-0.3, 0.97], [0.3, 0.97]] }, { p: [[0, 0.95], [0, 0.13]] }],
  P: [{ p: [[-0.24, 0.13], [-0.24, 0.97]] }, { p: [[-0.24, 0.97], [0.1, 0.95], [0.26, 0.75], [0.1, 0.53], [-0.24, 0.5]] }],
  H: [{ p: [[-0.26, 0.13], [-0.26, 0.97]] }, { p: [[0.26, 0.13], [0.26, 0.97]] }, { p: [[-0.26, 0.55], [0.26, 0.55]] }],
  '!': [{ p: [[0, 0.45], [0, 0.97]] }, { p: [[0, 0.13], [0, 0.15]] }],
};
export const LETTERS = 'DONTPH!', FOIL = ['#ff3f7f', '#ffc21f', '#2fa8ff', '#3fd48a', '#b05cff', '#ff8a2a', '#ff3f3f'];
/** Variant for a character of LETTERS. */
export const letterV = (c: string) => LETTERS.indexOf(c);
export function letter(v: number) {
  const s = sc(), c: Surf = ['chrome', FOIL[v]!], R = 0.13;
  for (const k of GLYPH[LETTERS[v]!]!) {
    const pts = k.p.map(([x, y]) => new THREE.Vector3(x, y, 0)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!k.loop, 'centripetal'), k.p.length > 2 ? 18 : 2, R, 9, !!k.loop); s.geo(c, g, { s: [1, 1, 0.82] });
    if (!k.loop) for (const e of [k.p[0]!, k.p[k.p.length - 1]!]) s.sphere(c, R, { p: [e[0], e[1], 0], s: [1, 1, 0.82] }, 9);
  }
  return noShadow(s.build());
}

// ───────── bottled gas ─────────
export const GAS = ['#2f7fe8', '#19b5a5', '#ff7fb8', '#e8281c'];
export function tank(v: number) {
  const c: Surf = ['paint', GAS[v]!], s = sc(), bad = v === 3;
  s.lathe(c, [[0, 0.012], [0.11, 0], [0.128, 0.02], [0.128, 1.02], [0.115, 1.1], [0.07, 1.17], [0.045, 1.2], [0, 1.2]], undefined, 14).lathe(bad ? YEL : CREAM, [[0.13, 0.86], [0.13, 1.0]], undefined, 14);
  s.cyl(BRASS, 0.025, 0.032, 0.09, { p: [0, 1.23, 0] }, 'y', 8).cyl(BRASS, 0.016, 0.016, 0.09, { p: [0, 1.25, 0.045] }, 'z', 6).cyl(bad ? YEL : RED, 0.045, 0.045, 0.02, { p: [0, 1.29, 0] }, 'y', 8);
  s.add(wrapSign(bad ? 'HYDROGEN\nALSO LIGHTER\nTHAN AIR' : 'HELIUM\nCANNOT\nEXPLODE', 0.1305, 0.42, 2.4, 0.58, bad ? { bg: '#ffc526', fg: '#1a1512', border: '#1a1512' } : { bg: '#fff3dc', fg: GAS[v]! })); return s.build();
}

// ───────── machines ─────────
const NOZ: V3 = [0, 1.72, 0.05]; export const NOZZLE = NOZ;
export function inflator(v: number) {
  const body = [RED, TEAL, PURP][v]!, col = ['#ffd000', '#ff4fb0', '#3fd06a'][v]!, s = sc(), g = new THREE.Group();
  s.rbox(body, 1.05, 0.85, 0.8, 0.14, { p: [0, 0.56, 0] }, 2).rbox(CREAM, 1.09, 0.16, 0.84, 0.07, { p: [0, 0.4, 0] }, 1); for (const x of [-0.4, 0.4]) for (const z of [-0.28, 0.28]) s.cyl(DARK, 0.07, 0.09, 0.14, { p: [x, 0.07, z] }, 'y', 8);
  s.cyl(STEEL, 0.17, 0.24, 0.22, { p: [0, 1.07, 0.05] }, 'y', 14).cyl(YEL, 0.1, 0.13, 0.34, { p: [0, 1.33, 0.05] }, 'y', 12).torus(STEEL, 0.115, 0.022, { p: [0, 1.42, 0.05], r: [1.571, 0, 0] }, 6.3, 14).cyl(DARK, 0.05, 0.09, 0.2, { p: [0, 1.59, 0.05] }, 'y', 10);
  s.capsule(STEEL, 0.15, 0.5, { p: [0, 1.0, -0.34] }, 'x').pipe(DARK, [[0.38, 1, -0.34], [0.5, 1.2, -0.2], [0.34, 1.34, 0.02], [0.1, 1.3, 0.05]], 0.032, 14, 6); for (const x of [-0.2, 0.2]) s.torus(BRASS, 0.153, 0.014, { p: [x, 1, -0.34], r: [0, 1.571, 0] }, 6.3, 12);
  s.cyl(CREAM, 0.17, 0.17, 0.05, { p: [-0.24, 0.7, 0.41] }, 'z', 18).torus(BRASS, 0.17, 0.022, { p: [-0.24, 0.7, 0.435] }, 6.3, 18).box(['glow', '#ff3a2a'], 0.018, 0.13, 0.01, { p: [-0.21, 0.74, 0.44], r: [0, 0, -0.6] }); for (let i = 0; i < 5; i++) { const a = -2.1 + i * 1.05; s.box(i > 3 ? RED : DARK, 0.014, 0.035, 0.008, { p: [-0.24 + Math.sin(a) * 0.13, 0.7 + Math.cos(a) * 0.13, 0.438], r: [0, 0, -a] }); }
  for (const [x, c] of [[0.1, '#3cff8a'], [0.25, '#ffd23f'], [0.4, '#ff3d5a']] as const) s.sphere(['glow', c], 0.045, { p: [x, 0.78, 0.41], s: [1, 1, 0.6] }, 8);
  s.sign('MORE IS MORE', 0.5, 0.13, { bg: '#fff3dc', fg: '#33363f' }, { p: [0.24, 0.61, 0.412] }); g.add(s.build());
  const b = sc(); b.lathe(shine(col), SKIN.map((p) => [p.x * 0.24, (p.y + 1.3) * 0.24] as const), undefined, 18).sphere(['glow', '#ffffff'], 0.03, { p: [-0.09, 0.42, 0.17], s: [0.8, 1.5, 0.4], r: [-0.4, -0.4, 0.4] }, 6); const n = b.build(); n.name = 'bal'; n.position.set(...NOZ as [number, number, number]); g.add(n); return g;
}
export const GOO = ['#ff4fa8', '#ffc400', '#27c4ff'];
export function vat(v: number) {
  const c = shine(GOO[v]!), s = sc(), rng = makeRng(v + 3);
  s.lathe(STEEL, [[0, 0.3], [0.7, 0.32], [0.9, 0.45], [0.95, 0.6], [0.95, 1.42], [1.02, 1.44], [1.02, 1.5], [0.9, 1.5], [0.88, 1.36]], undefined, 20).lathe([ 'paint', GOO[v]!], [[0.955, 0.75], [0.965, 0.76], [0.965, 1.12], [0.955, 1.13]], undefined, 20);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.box(DARK, 0.13, 0.5, 0.13, { p: [Math.sin(a) * 0.78, 0.25, Math.cos(a) * 0.78], r: [0, a, 0] }); }
  s.cyl(c, 0.9, 0.9, 0.03, { p: [0, 1.38, 0] }, 'y', 20); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.25 + rng() * 0.45, r = 0.07 + rng() * 0.12; s.sphere(c, r, { p: [Math.cos(a) * d, 1.39, Math.sin(a) * d], s: [1, 0.6, 1] }, 8); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + rng() * 0.3, l = 0.12 + rng() * 0.4; s.cyl(c, 0.05, 0.05, l, { p: [Math.sin(a) * 1.0, 1.49 - l / 2, Math.cos(a) * 1.0] }, 'y', 6).sphere(c, 0.075, { p: [Math.sin(a) * 1.0, 1.47 - l, Math.cos(a) * 1.0] }, 8).sphere(c, 0.09, { p: [Math.sin(a) * 0.96, 1.51, Math.cos(a) * 0.96], s: [1, 0.5, 1] }, 8); }
  s.box(YEL, 2.1, 0.09, 0.2, { p: [0, 1.6, 0] }).cyl(TEAL, 0.16, 0.16, 0.36, { p: [0, 1.83, 0] }, 'y', 12).cyl(STEEL, 0.03, 0.03, 0.4, { p: [0, 1.5, 0] }, 'y', 8).box(DARK, 0.2, 0.1, 0.12, { p: [0.16, 1.85, 0] });
  s.add(wrapSign('LIQUID BALLOON\nNOT A SMOOTHIE', 0.968, 0.34, 1.05, 0.94, { bg: '#fff3dc', fg: '#33363f' })); return s.build();
}
export function press() {
  const s = sc(), g = new THREE.Group(), r = sc(); s.rbox(TEAL, 1.9, 0.8, 1.2, 0.08, { p: [0, 0.4, 0] }, 1).box(DARK, 1.96, 0.1, 1.26, { p: [0, 0.05, 0] }).box(STEEL, 1.6, 0.08, 1.0, { p: [0, 0.84, 0] });
  for (const x of [-0.82, 0.82]) { s.rbox(TEAL, 0.24, 2.0, 0.5, 0.06, { p: [x, 1.7, 0] }, 1).cyl(STEEL, 0.05, 0.05, 1.7, { p: [x * 0.74, 1.6, 0.2] }, 'y', 8); for (let i = 0; i < 6; i++) s.box(i % 2 ? YEL : DARK, 0.25, 0.12, 0.51, { p: [x, 0.95 + i * 0.12, 0] }); }
  s.rbox(RED, 2.05, 0.5, 0.9, 0.12, { p: [0, 2.82, 0] }, 2).cyl(STEEL, 0.2, 0.2, 0.3, { p: [0, 2.5, 0] }, 'y', 14).sphere(['glow', '#ff8a1f'], 0.1, { p: [0.75, 3.1, 0.1] }, 8).cyl(DARK, 0.11, 0.13, 0.08, { p: [0.75, 3.06, 0.1] }, 'y', 10).cyl(YEL, 0.24, 0.24, 0.5, { p: [-0.3, 3.2, -0.1] }, 'y', 14).cyl(STEEL, 0.03, 0.05, 0.3, { p: [0.15, 3.2, -0.1] }, 'y', 8);
  for (const [x, z, c] of [[-0.4, 0.15, '#ff4fb0'], [0.05, -0.12, '#ffd000'], [0.45, 0.2, '#2fce5a']] as const) s.lathe(shine(c), [[0, 0.02], [0.17, 0.015], [0.19, 0.005], [0.17, 0]], { p: [x, 0.88, z] }, 12);
  s.sign('BALLOON PRESS\nFLATTENS THE COMPETITION', 1.7, 0.36, { bg: '#fff3dc', fg: '#c81f38' }, { p: [0, 2.82, 0.456] }); g.add(s.build());
  r.cyl(STEEL, 0.13, 0.13, 0.75, { p: [0, 0.52, 0] }, 'y', 12).rbox(YEL, 1.3, 0.22, 0.9, 0.05, { p: [0, 0.11, 0] }, 1).box(DARK, 1.24, 0.05, 0.86, { p: [0, 0, 0] }); const n = r.build(); n.name = 'ram'; n.position.y = 1.72; g.add(n); return g;
}
export const RAM = { top: 1.72, low: 0.94 };

// ───────── small stock ─────────
export function waterCrate() {
  const s = sc(), W: Surf = ['wood', '#d9a566'], W2: Surf = ['wood', '#c08c4e'], rng = makeRng(5); s.box(W2, 0.66, 0.03, 0.46, { p: [0, 0.02, 0] });
  for (const y of [0.09, 0.21]) { for (const z of [-0.23, 0.23]) s.box(W, 0.68, 0.09, 0.025, { p: [0, y, z] }); for (const x of [-0.33, 0.33]) s.box(W, 0.025, 0.09, 0.46, { p: [x, y, 0] }); } for (const x of [-0.31, 0.31]) for (const z of [-0.21, 0.21]) s.box(W2, 0.05, 0.27, 0.05, { p: [x, 0.135, z] });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = ['#27c4ff', '#ff4fb0', '#3fd06a', '#ffb01f', '#8f5cff'][(i * 2 + j) % 5]!, x = -0.225 + i * 0.15, z = -0.14 + j * 0.14, y = 0.2 + rng() * 0.05; s.geo(shine(c), new THREE.SphereGeometry(0.082, 6, 3, 0, 6.2832, 0, 1.8), { p: [x, y, z], s: [1, 0.92, 1] }).cone(shine(c), 0.022, 0.05, { p: [x, y + 0.085, z], r: [rng() - 0.5, 0, rng() - 0.5] }, 'y', 3); }
  s.sign('WATER BALLOONS: KEEP DRY', 0.62, 0.07, { bg: '#fff3dc', fg: '#1f7fe8' }, { p: [0, 0.15, 0.246] }); return noShadow(s.build());
}
export function popperBox(v: number) {
  const c = ['#8a4fe0', '#ff5a3c'][v]!, s = sc(); s.box(['polymer', c], 0.52, 0.42, 0.4, { p: [0, 0.21, 0] }).box(YEL, 0.526, 0.05, 0.406, { p: [0, 0.38, 0] }).box(['matte', '#fff3dc'], 0.08, 0.004, 0.4, { p: [0, 0.421, 0] });
  for (const z of [-1, 1]) for (let i = 0; i < 5; i++) s.cone(['paint', BRIGHT[(i + (z > 0 ? 0 : 3)) % 7]!], 0.05, 0.1, { p: [-0.2 + i * 0.1, 0.06, z * 0.2], r: [0, 0, i % 2 ? 0.3 : -0.3], s: [1, 1, 0.1] }, 'y', 4);
  s.sign('PARTY POPPERS\nPULL EVERYTHING', 0.48, 0.2, { bg: c, fg: '#fff3dc' }, { p: [0, 0.23, 0.203] }); return s.build();
}
export const BALL: V3 = [0, 1.95, 0];
export function staticBall() {
  const s = sc(), G: Surf = ['glow', '#7a5cff']; s.cyl(PURP, 0.62, 0.72, 0.22, { p: [0, 0.11, 0] }, 'y', 24).torus(G, 0.66, 0.025, { p: [0, 0.22, 0], r: [1.571, 0, 0] }, 6.3, 28).cyl(YEL, 0.4, 0.5, 0.18, { p: [0, 0.31, 0] }, 'y', 20).cyl(CREAM, 0.15, 0.22, 1.0, { p: [0, 0.9, 0] }, 'y', 14); for (let i = 0; i < 4; i++) s.torus(i % 2 ? BRASS : G, 0.2 - i * 0.012, 0.028, { p: [0, 0.55 + i * 0.22, 0], r: [1.571, 0, 0] }, 6.3, 16);
  s.sphere(['chrome', '#e4eaf4'], 0.56, { p: BALL }, 26).torus(BRASS, 0.565, 0.018, { p: BALL, r: [1.571, 0, 0] }, 6.3, 28).cyl(BRASS, 0.06, 0.16, 0.1, { p: [0, 2.53, 0] }, 'y', 10).sphere(G, 0.07, { p: [0, 2.62, 0] }, 8);
  for (const z of [1, -1]) s.sign('HAIR TESTER', 0.62, 0.15, { bg: '#ffc526', fg: '#33363f' }, { p: [0, 0.31, z * 0.505], r: [0, z > 0 ? 0 : Math.PI, 0] }); return s.build();
}

// ───────── the big ones ─────────
export function castle() {
  const s = sc(), W = 4.2, D = 3.8, R = shine('#ff3f52'), Y = shine('#ffc81f'), B = shine('#1f9bff'), P = shine('#9a4cff'), row = [R, Y, B, P];
  for (let i = 0; i < 8; i++) s.cyl(i % 2 ? Y : R, 0.27, 0.27, W - 0.1, { p: [0, 0.29, -D / 2 + 0.3 + i * ((D - 0.6) / 7)] }, 'x', 14);
  s.rbox(B, W, 0.34, D, 0.12, { p: [0, 0.18, 0] }, 1);
  for (let i = 0; i < 7; i++) s.capsule(row[i % 2 ? 0 : 1]!, 0.26, 1.5, { p: [-1.5 + i * 0.5, 1.2, -D / 2 + 0.28] }); for (const x of [-1, 1]) for (let i = 0; i < 5; i++) s.capsule(row[i % 2 ? 2 : 1]!, 0.24, 0.85, { p: [x * (W / 2 - 0.26), 0.9, -1.15 + i * 0.52] });
  s.capsule(P, 0.2, W - 1.2, { p: [0, 2.2, -D / 2 + 0.28] }, 'x');
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * (W / 2 - 0.12), Z = z * (D / 2 - 0.12); for (let i = 0; i < 4; i++) s.sphere(i % 2 ? Y : R, 0.5, { p: [X, 0.45 + i * 0.6, Z], s: [1, 0.8, 1] }, 12); s.torus(P, 0.4, 0.14, { p: [X, 2.68, Z], r: [1.571, 0, 0] }, 6.3, 16).lathe(B, [[0.5, 0], [0.44, 0.16], [0.2, 0.72], [0.07, 1.05], [0, 1.08]], { p: [X, 2.72, Z] }, 14).sphere(Y, 0.13, { p: [X, 3.86, Z] }, 10); }
  s.pipe(Y, [[-W / 2 + 0.3, 2.35, D / 2 - 0.12], [-1, 2.95, D / 2 - 0.12], [0, 3.15, D / 2 - 0.12], [1, 2.95, D / 2 - 0.12], [W / 2 - 0.3, 2.35, D / 2 - 0.12]], 0.21, 16, 10); s.rbox(R, 1.9, 0.28, 0.6, 0.13, { p: [0, 0.15, D / 2 + 0.26] }, 1);
  s.sign('SHOES OFF. SAFETY OFF.', 2.5, 0.36, { bg: '#fff3dc', fg: '#e8304c', border: '#ffc81f' }, { p: [0, 2.72, D / 2 + 0.13] }); return s.build();
}
export function hotAir() {
  const s = sc(), n = 14, cols = ['#ff3f52', '#ffc81f', '#fff3dc', '#1fb0ff'], prof = [[0.42, 1.5], [0.7, 1.85], [1.25, 2.5], [1.68, 3.2], [1.78, 3.75], [1.6, 4.35], [1.15, 4.85], [0.55, 5.12], [0, 5.2]].map((p) => new THREE.Vector2(p[0], p[1]));
  for (let i = 0; i < n; i++) s.geo(shine(cols[i % 4]!), new THREE.LatheGeometry(prof, 3, (i / n) * 6.2832, 6.2832 / n + 0.002)); s.torus(shine('#8a4fe0'), 1.77, 0.07, { p: [0, 3.55, 0], r: [1.571, 0, 0] }, 6.3, 30).cyl(shine('#ff3f52'), 0.45, 0.42, 0.16, { p: [0, 1.48, 0] }, 'y', 16, true);
  s.sign('IT IS NOT HOT. IT IS HELIUM.', 1.9, 0.44, { bg: '#fff3dc', fg: '#8a4fe0', border: '#8a4fe0' }, { p: [0, 3.1, 1.67], r: [0.32, 0, 0] });
  basket(s); return s.build();
}
function basket(s: Sculpt) {
  const K: Surf = ['wood', '#b5793f'], L: Surf = ['matte', '#6a4526']; s.box(K, 0.86, 0.6, 0.86, { p: [0, 0.3, 0] }).box(['matte', '#2a1c14'], 0.76, 0.02, 0.76, { p: [0, 0.602, 0] }); for (let i = 0; i < 4; i++) s.box(L, 0.88, 0.02, 0.88, { p: [0, 0.1 + i * 0.13, 0] }); for (const a of [0, 1.571, 3.142, 4.712]) s.box(shine('#ff3f52'), 0.94, 0.09, 0.1, { p: [Math.sin(a) * 0.42, 0.62, Math.cos(a) * 0.42], r: [0, a, 0] });
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) s.cyl(L, 0.012, 0.012, 0.98, { p: [x, 1.08, z] }, 'y', 4); for (const x of [-0.48, 0.48]) s.sphere(['matte', '#d9b070'], 0.13, { p: [x, 0.25, 0.2], s: [0.7, 1.2, 1] }, 7); s.cyl(STEEL, 0.1, 0.13, 0.2, { p: [0, 1.0, 0] }, 'y', 10).box(STEEL, 0.8, 0.03, 0.04, { p: [0, 0.95, 0] });
}
export const basketOnly = () => { const s = sc(); basket(s); return s.build(); };
export function blimp() {
  const s = sc(), prof: [number, number][] = []; for (let i = 0; i <= 14; i++) { const t = i / 14, y = -3 + t * 6; prof.push([1.12 * Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 0.9 - (t > 0.45 ? 0.1 * (t - 0.45) / 0.55 : -0.1 * (0.45 - t) / 0.45)) ** 2.3)), y]); }
  const gore = (i: number, c: string) => s.geo(shine(c), new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), 2, (i / 12) * 6.2832, 0.526).rotateZ(-Math.PI / 2), { p: [0, 1.75, 0] }); for (let i = 0; i < 12; i++) gore(i, i % 2 ? '#ff9a3c' : '#fff3dc');
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.geo(shine('#e8304c'), new THREE.SphereGeometry(1, 10, 8), { p: [-2.5, 1.75 + Math.sin(a) * 0.72, Math.cos(a) * 0.72], r: [-a, 0, 0], s: [0.5, 0.07, 0.52] }); } s.sphere(shine('#e8304c'), 0.3, { p: [2.86, 1.75, 0], s: [0.7, 1, 1] }, 12);
  s.rbox(['paint', '#e8304c'], 1.5, 0.42, 0.62, 0.16, { p: [0.2, 0.42, 0] }, 2).box(['ceramic', '#8fd8f4'], 1.2, 0.16, 0.64, { p: [0.24, 0.47, 0] }).box(DARK, 1.1, 0.2, 0.3, { p: [0.2, 0.68, 0] }); for (const z of [-0.52, 0.52]) s.capsule(STEEL, 0.1, 0.3, { p: [-0.5, 0.5, z] }, 'x').box(YEL, 0.02, 0.5, 0.06, { p: [-0.78, 0.5, z], r: [0.5, 0, 0] }).box(DARK, 0.08, 0.05, 0.4, { p: [-0.5, 0.5, z * 0.7] });
  for (const z of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.72), signMaterial(signTexture('DEFINITELY HELIUM', { w: 512, h: 120, bg: '#e8304c', fg: '#fff3dc', border: '#fff3dc' }))); m.position.set(0.1, 1.72, z * 1.17); if (z < 0) m.rotation.y = Math.PI; s.add(m); }
  return noShadow(s.build());
}
/** Irregular puddle, unit radius. */
export function puddle(v: number) { const g = new THREE.CircleGeometry(1, 30), p = g.attributes.position as THREE.BufferAttribute; for (let i = 1; i < p.count; i++) { const a = ((i - 1) / 30) * 6.2832, r = 0.82 + 0.13 * Math.sin(a * 3 + v) + 0.1 * Math.sin(a * 7 + v * 2); p.setXY(i, Math.cos(a) * r, Math.sin(a) * r); } g.rotateX(-Math.PI / 2); return sc().geo(['paint', GOO[v]!], g).build(); }
