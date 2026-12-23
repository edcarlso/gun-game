import * as THREE from 'three';
import type { ColliderSpec, LevelBuilder } from '../core/types';
import type { Surf } from '../core/sculpt';
import { clamp, lerp, makeRng } from '../core/math';
import { ALL, BRICK, CAP, CREST, DECKS, FAR, land, walkway } from '../props/venues/wall-kit';
import { blob, type Stage } from './kit';
import { pine, ridge, rock } from './scenery';

/** The masonry of the Great Wall, the hills it stands on and the part nobody has walked to. None of it can be broken: it is a rental. */
type P3 = [number, number, number];
const TILE = 2.4, _c = new THREE.Color();
/** Two textures, tiled by where a wall is in the world, so that courses run on from one block to the next. */
function sheet(b: LevelBuilder, kind: 'brick' | 'pave') {
  const c = document.createElement('canvas'), n = 512, g = c.getContext('2d')!, r = makeRng(kind === 'brick' ? 5 : 8); c.width = c.height = n; g.fillStyle = kind === 'brick' ? '#cdc8bb' : '#8c8574'; g.fillRect(0, 0, n, n);
  const rows = kind === 'brick' ? 16 : 6, per = kind === 'brick' ? 6 : 6, h = n / rows, w = n / per; for (let j = 0; j < rows; j++) for (let i = -1; i <= per; i++) {
    const k = ((i + per) % per) * 31 + j * 7, q = ((k * 7919) % 97) / 97, u = ((k * 104729) % 89) / 89, l = kind === 'brick' ? 62 + q * 20 : 74 + q * 16, x = i * w + (j % 2 ? w / 2 : 0), m = kind === 'brick' ? 1.6 : 2.2; g.fillStyle = `hsl(${34 + u * 22} ${5 + u * 9}% ${l}%)`; g.fillRect(x + m, j * h + m, w - m * 2, h - m * 2); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + m, j * h + m, w - m * 2, 2); g.fillStyle = 'rgba(40,34,26,.2)'; g.fillRect(x + m, (j + 1) * h - m - 3, w - m * 2, 3);
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '60,52,40' : '240,236,220'},${r() * 0.14})`; const s = 2 + r() * 16; g.fillRect(r() * n, r() * n, s, s * 0.5); }
  const t = b.own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 6; return b.own(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.94, metalness: 0 }));
}
class Mason {
  private v = { brick: { p: [] as number[], n: [] as number[], u: [] as number[], c: [] as number[] }, pave: { p: [] as number[], n: [] as number[], u: [] as number[], c: [] as number[] } };
  /** Anticlockwise seen from outside. `k`: brightness at each corner, for the dark that gathers at the foot of things. */
  quad(kind: 'brick' | 'pave', q: readonly [P3, P3, P3, P3], tint: string, k: readonly [number, number, number, number] = [1, 1, 1, 1]) {
    const o = this.v[kind], [a, b, , d] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; _c.set(tint); const { r, g, b: bl } = _c;
    for (const i of [0, 1, 2, 0, 2, 3]) { const p = q[i]!; o.p.push(...p); o.n.push(nx / l, ny / l, nz / l); if (Math.abs(ny / l) > 0.7) o.u.push(p[0] / TILE, p[2] / TILE); else if (Math.abs(nx) > Math.abs(nz)) o.u.push(p[2] / TILE, p[1] / TILE); else o.u.push(p[0] / TILE, p[1] / TILE); o.c.push(r * k[i]!, g * k[i]!, bl * k[i]!); }
  }
  /** Upright box standing on y0. Sides in two bands, dark at the foot. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: { top?: string | false; side?: string; foot?: number } = {}) {
    const t = o.side ?? BRICK, f = o.foot ?? 0.62, m = Math.min(y1, y0 + (y1 - y0) * 0.5 + 0.4), run = (a: P3, b: P3) => { for (const [lo, hi, k0, k1] of [[y0, m, f, 0.94], [m, y1, 0.94, 1.06]] as const) if (hi - lo > 0.01) this.quad('brick', [[a[0], lo, a[2]], [b[0], lo, b[2]], [b[0], hi, b[2]], [a[0], hi, a[2]]], t, [k0, k0, k1, k1]); };
    run([x0, 0, z1], [x1, 0, z1]); run([x1, 0, z0], [x0, 0, z0]); run([x1, 0, z1], [x1, 0, z0]); run([x0, 0, z0], [x0, 0, z1]); if (o.top !== false) this.quad('pave', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], o.top ?? '#d8cfba');
  }
  /** A run that climbs from a to b along x or z, as steps: art only, the ramp in the middle of them is what he walks on. */
  stairs(ax: 'x' | 'z', a: number, ya: number, b: number, yb: number, c0: number, c1: number, foot: number, rise = 0.2) {
    const n = Math.max(1, Math.round(Math.abs(yb - ya) / rise)), at = (t: number, y: number, c: number): P3 => (ax === 'x' ? [t, y, c] : [c, y, t]), flip = (ax === 'x') === b > a, q = (kind: 'brick' | 'pave', l: [P3, P3, P3, P3], tint: string, k?: [number, number, number, number]) => this.quad(kind, flip ? l : [l[3], l[2], l[1], l[0]], tint, k && (flip ? k : [k[3], k[2], k[1], k[0]]));
    for (let i = 0; i < n; i++) {
      const t0 = lerp(a, b, i / n), t1 = lerp(a, b, (i + 1) / n), y = lerp(ya, yb, (i + 0.5) / n), was = i ? lerp(ya, yb, (i - 0.5) / n) : ya; q('pave', [at(t0, y, c1), at(t1, y, c1), at(t1, y, c0), at(t0, y, c0)], i % 2 ? '#d6cdb8' : '#cdc4ae', [1.06, 0.93, 0.93, 1.06]);
      q('brick', [at(t0, was, c1), at(t0, y, c1), at(t0, y, c0), at(t0, was, c0)], CAP, [0.62, 0.9, 0.9, 0.62]);
      this.quad('brick', flip ? [at(t0, foot, c1), at(t1, foot, c1), at(t1, y, c1), at(t0, y, c1)] : [at(t1, foot, c1), at(t0, foot, c1), at(t0, y, c1), at(t1, y, c1)], BRICK, [0.66, 0.66, 1.02, 1.02]); this.quad('brick', flip ? [at(t1, foot, c0), at(t0, foot, c0), at(t0, y, c0), at(t1, y, c0)] : [at(t0, foot, c0), at(t1, foot, c0), at(t1, y, c0), at(t0, y, c0)], BRICK, [0.66, 0.66, 1.02, 1.02]);
    }
  }
  /** Leaning box, from its four bottom corners up by h. */
  slab(a: P3, b: P3, wide: number, y0: number, y1: number, tint = BRICK) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), px = (-dz / l) * wide * 0.5, pz = (dx / l) * wide * 0.5, c = (p: P3, s: number, y: number): P3 => [p[0] + px * s, p[1] + y, p[2] + pz * s], K: [number, number, number, number] = [0.74, 0.74, 1.05, 1.05];
    this.quad('brick', [c(a, 1, y0), c(b, 1, y0), c(b, 1, y1), c(a, 1, y1)], tint, K); this.quad('brick', [c(b, -1, y0), c(a, -1, y0), c(a, -1, y1), c(b, -1, y1)], tint, K); this.quad('brick', [c(b, 1, y0), c(b, -1, y0), c(b, -1, y1), c(b, 1, y1)], tint, K); this.quad('brick', [c(a, -1, y0), c(a, 1, y0), c(a, 1, y1), c(a, -1, y1)], tint, K); this.quad('brick', [c(a, 1, y1), c(b, 1, y1), c(b, -1, y1), c(a, -1, y1)], CAP);
  }
  done(b: LevelBuilder) { for (const k of ['brick', 'pave'] as const) { const o = this.v[k], g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2], ['color', o.c, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); const m = new THREE.Mesh(g, sheet(b, k)); m.castShadow = k === 'brick'; m.receiveShadow = true; b.statics(m, []); } }
}

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): ColliderSpec => ({ k: 'box', half: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
/** A tilted box whose top runs from (a, ya) to (b, yb) along one axis. */
function ramp(ax: 'x' | 'z', a: number, ya: number, b: number, yb: number, c0: number, c1: number, t = 1): ColliderSpec {
  if (a > b) [a, ya, b, yb] = [b, yb, a, ya]; const th = Math.atan2(yb - ya, b - a), m = (a + b) / 2 + (Math.sin(th) * t) / 2, y = (ya + yb) / 2 - (Math.cos(th) * t) / 2, L = Math.hypot(b - a, yb - ya) / 2, c = (c0 + c1) / 2, w = (c1 - c0) / 2; return ax === 'z' ? { k: 'box', half: [w, t / 2, L], p: [c, y, m], rx: -th } : { k: 'box', half: [L, t / 2, w], p: [m, y, c], rz: th };
}
/** Parapets: solid to 1.05 m, half a metre thick, on every edge there is. Middle line from a to b. */
export interface Rail { a: P3; b: P3 }
const H = 1.05, T = 0.5;
export const RAILS: Rail[] = (() => {
  const l: Rail[] = [], r = (x0: number, z0: number, x1: number, z1: number, y0: number, y1 = y0) => l.push({ a: [x0, y0, z0], b: [x1, y1, z1] });
  r(-12, 27.75, 12, 27.75, 4); r(-11.75, 27.5, -11.75, 8.5, 4); r(11.75, 27.5, 11.75, 8.5, 4); r(-12, 8.25, -3.5, 8.25, 4); r(3.5, 8.25, 12, 8.25, 4); for (const x of [-3.25, 3.25]) r(x, 8, x, -12, 4, 6);
  r(-8, -12.25, -3.5, -12.25, 6); r(3.5, -12.25, 8, -12.25, 6); r(7.75, -12.5, 7.75, -15, 6); r(7.75, -22, 7.75, -27.5, 6); r(-1, -27.75, 8, -27.75, 6); r(-7.75, -12.5, -7.75, -15, 6); r(-7.75, -15, -7.75, -21, 6, 8.4); r(-7.75, -21, -7.75, -27.5, 8.4); r(-8, -27.75, -1, -27.75, 8.4); r(-1.25, -27.5, -1.25, -21.5, 8.4); r(-5, -21.25, -1, -21.25, 8.4); r(-5, -15, -5, -21, 6, 8.4);
  for (const z of [-15.25, -21.75]) r(8, z, 28, z, 6, 9); r(28.25, -10.5, 28.25, -15, 9); r(28.25, -22, 28.25, -27.5, 9); r(43.75, -10.5, 43.75, -27.5, 9); r(28, -10.25, 44, -10.25, 9); r(28, -27.75, 32, -27.75, 9); r(39, -27.75, 44, -27.75, 9); for (const x of [32.25, 38.75]) r(x, -28, x, -58, 9, 14);
  r(26, -58.25, 32, -58.25, 14); r(39, -58.25, 44, -58.25, 14); r(26.25, -58.5, 26.25, -75.5, 14); r(43.75, -58.5, 43.75, -75.5, 14); r(26, -75.75, 44, -75.75, 14); return l;
})();
/** Where the teeth stand: x, y of the ledge, z, turn. `gap` metres apart, closer on the runs than on the towers. */
export function teeth(): [number, number, number, number][] {
  const out: [number, number, number, number][] = []; for (const { a, b } of RAILS) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), run = a[1] !== b[1], gap = run ? 2.45 : 3.3, n = Math.floor((l + 0.4) / gap), side = a[0] === b[0] ? Math.PI / 2 : 0; if (Math.abs(a[0] + 5) < 0.01 && run) continue; if (l < 1.2) continue; for (let i = 0; i < Math.max(1, n); i++) { const t = (i + 0.5) / Math.max(1, n); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + H, lerp(a[2], b[2], t), side]); } } return out;
}

/** Arched window drawn on a wall. */
function arch(s: Parameters<Parameters<Stage['root']['art']>[0]>[0], x: number, y: number, z: number, ry: number, w = 1.1, h = 1.9) {
  const shape = (k: number) => { const q = new THREE.Shape(), r = w / 2 + k; q.moveTo(-r, -k); q.lineTo(r, -k); q.lineTo(r, h - w / 2); q.absarc(0, h - w / 2, r, 0, Math.PI, false); q.lineTo(-r, -k); return new THREE.ShapeGeometry(q, 7); }, n = [Math.sin(ry), Math.cos(ry)] as const, at = (o: number) => ({ p: [x + n[0] * o, y, z + n[1] * o] as P3, r: [0, ry, 0] as P3 }); s.geo(['matte', CAP], shape(0.17), at(0.02)).geo(['matte', '#2a2724'], shape(0), at(0.035)).box(['wood', '#6a3a26'], w, 0.09, 0.05, { p: [x + n[0] * 0.05, y + 0.78, z + n[1] * 0.05], r: [0, ry, 0] }); for (const o of [-0.22, 0.22]) s.box(['wood', '#6a3a26'], 0.06, h * 0.8, 0.05, { p: [x + n[0] * 0.05 + n[1] * o * w, y + h * 0.4, z + n[1] * 0.05 - n[0] * o * w], r: [0, ry, 0] });
}

export function masonry(st: Stage) {
  const { b } = st, m = new Mason(), c = (s: ColliderSpec) => st.collide('concrete', s), D = DECKS;
  // decks: solid all the way down, so nothing walks under anything
  c(box(-12, 12, 0, 4, 8, 28)); c(box(-8, 8, 0, 6, -28, -12)); c(box(-8, -1, 0, 8.4, -28, -21)); c(box(28, 44, 0, 9, -28, -10)); c(box(26, 44, 0, 14, -76, -58)); c(box(30, 40, 0, 15.2, -75, -67));
  c(ramp('z', 8, 4, -12, 6, -3.5, 3.5)); c(ramp('z', -15, 6, -21, 8.4, -8, -5)); c(ramp('x', 8, 6, 28, 9, -22, -15)); c(ramp('z', -28, 9, -58, 14, 32, 39)); c(ramp('z', -63, 14, -67, 15.2, 33, 37));
  for (let i = 0; i < 5; i++) { c(box(-3.5, 3.5, 0, 3 + i * 0.4, 4 - i * 4, 8 - i * 4)); c(box(8 + i * 4, 12 + i * 4, 0, 5 + i * 0.6, -22, -15)); c(box(32, 39, 0, 8 + i, -34 - i * 6, -28 - i * 6)); }
  m.box(-12, 12, -0.5, 4, 8, 28); m.box(-8, 8, -0.5, 6, -28, -12); m.box(-8, -1, 6, 8.4, -28, -21, { foot: 0.72 }); m.box(28, 44, -0.5, 9, -28, -10); m.box(26, 44, -0.5, 14, -76, -58); m.box(30, 40, 14, 15.2, -75, -67, { foot: 0.72 });
  m.stairs('z', 8, 4, -12, 6, -3.5, 3.5, -0.5); m.stairs('z', -15, 6, -21, 8.4, -8, -5, 6); m.stairs('x', 8, 6, 28, 9, -22, -15, -0.5); m.stairs('z', -28, 9, -58, 14, 32, 39, -0.5); m.stairs('z', -63, 14, -67, 15.2, 33, 37, 14, 0.15);
  // parapets, with a pale coping and a string course outside at the height of the walk
  for (const { a, b: e } of RAILS) {
    const alongX = a[2] === e[2], y0 = -0.45, up = a[1] !== e[1], inner = Math.abs(a[0] + 5) < 0.01; m.slab(a, e, T, inner ? -0.9 : y0, H - 0.09); m.slab(a, e, T + 0.14, H - 0.09, H, CAP); if (!inner) m.slab([a[0], a[1], a[2]], e, T + 0.24, -0.62, -0.42, CAP);
    if (up) c(alongX ? ramp('x', a[0], a[1] + H, e[0], e[1] + H, a[2] - T / 2, a[2] + T / 2, 1.5) : ramp('z', a[2], a[1] + H, e[2], e[1] + H, a[0] - T / 2, a[0] + T / 2, 1.5)); else c(alongX ? box(a[0], e[0], a[1] - 0.5, a[1] + H, a[2] - T / 2, a[2] + T / 2) : box(a[0] - T / 2, a[0] + T / 2, a[1] - 0.5, a[1] + H, e[2], a[2]));
  }
  // towers: windows, corner stones, spouts
  st.root.art((s) => {
    for (const x of [-6, -3]) arch(s, x, 6.25, -20.98, 0); for (const z of [-22.8, -25.8]) arch(s, -0.98, 6.25, z, Math.PI / 2, 1, 1.8); for (const x of [-5.4, 5.4]) arch(s, x, 3.2, -11.98, 0, 1, 1.7);
    for (const x of [-5.5, -2.2, 2.2, 5.5]) arch(s, x, 3.1, -28.02, Math.PI); for (const z of [-15, -18.5, -22, -25.5]) arch(s, -8.02, 3.1, z, -Math.PI / 2); for (const x of [28, 42.2]) arch(s, x, 10.6, -57.98, 0, 1.3, 2.3); for (const z of [-61, -64.6, -68.2, -71.8]) for (const [x, r] of [[25.98, -Math.PI / 2], [44.02, Math.PI / 2]] as const) arch(s, x, 10.6, z, r, 1.3, 2.3); for (const z of [-13, -17, -21, -25]) arch(s, 44.02, 5.6, z, Math.PI / 2, 1.2, 2.1); for (const x of [30.4, 33.8, 37.4, 41.4]) arch(s, x, 5.6, -9.98, 0, 1.2, 2.1);
    for (const [x, z, y0, y1] of [[-8, -12, 0, 6.6], [8, -12, 0, 6.6], [-8, -28, 0, 9], [8, -28, 0, 6.6], [28, -10, 0, 9.6], [44, -10, 0, 9.6], [44, -28, 0, 9.6], [28, -28, 0, 9.6], [26, -58, 3, 14.6], [44, -58, 3, 14.6], [26, -76, 3, 14.6], [44, -76, 3, 14.6], [12, 8, 0, 4.6], [-12, 8, 0, 4.6], [12, 28, 0, 4.6], [-12, 28, 0, 4.6]] as const) for (let y = y0 + 0.35, i = 0; y < y1; y += 0.7, i++) s.box(['matte', i % 2 ? '#bdb6a5' : '#cbc4b2'], i % 2 ? 1.1 : 0.7, 0.6, i % 2 ? 0.7 : 1.1, { p: [x + (x < (x < 20 ? 0 : 35) ? 0.22 : -0.22) * (i % 2 ? 1.2 : 0.2), y, z + (i % 2 ? 0 : (z === -12 || z === -10 || z === -58 || z === 28 ? -0.18 : 0.18))] });
    for (const { a, b: e } of RAILS) { if (Math.abs(a[0] + 5) < 0.01 || (a[1] > 8 && a[1] < 8.9 && (a[0] > -2 || a[2] > -22))) continue; const l = Math.hypot(e[0] - a[0], e[2] - a[2]), n = Math.floor(l / 4.5); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(a[0], e[0], t), z = lerp(a[2], e[2], t), y = lerp(a[1], e[1], t), alongX = a[2] === e[2], out = alongX ? (walkway(x, z + 0.6) === -Infinity ? 1 : -1) : walkway(x + 0.6, z) === -Infinity ? 1 : -1; s.box(['matte', CAP], alongX ? 0.2 : 0.7, 0.16, alongX ? 0.7 : 0.2, { p: [x + (alongX ? 0 : out * 0.5), y - 0.12, z + (alongX ? out * 0.5 : 0)] }); } }
    for (const [x0, x1, z0, z1, y] of [[-8, 8, -28, -12, 2.6], [28, 44, -28, -10, 5.1], [26, 44, -76, -58, 10.1]] as const) for (const [w, d, x, z] of [[x1 - x0 + 0.24, 0.12, (x0 + x1) / 2, z0 - 0.06], [x1 - x0 + 0.24, 0.12, (x0 + x1) / 2, z1 + 0.06], [0.12, z1 - z0, x0 - 0.06, (z0 + z1) / 2], [0.12, z1 - z0, x1 + 0.06, (z0 + z1) / 2]] as const) s.box(['matte', CAP], w, 0.2, d, { p: [x, y, z] });
  }); void D; m.done(b);
}

// ───────── hills ─────────
const GREEN = ['#5f7440', '#7d8a4a', '#94934f', '#6a7a45'], rockC = new THREE.Color('#9b9382'), far1 = new THREE.Color('#7f9a86'), gold = new THREE.Color('#b89a4c');
function patch(st: Stage, x0: number, x1: number, z0: number, z1: number, step: number, keep: (x: number, z: number) => boolean) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), pos: number[] = [], nor: number[] = [], col: number[] = [], ys = new Float32Array((nx + 1) * (nz + 1)), at = (i: number, j: number) => ys[j * (nx + 1) + i]!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color(); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) ys[j * (nx + 1) + i] = land(x0 + i * step, z0 + j * step);
  const tri = (l: P3[]) => { a.set(l[1]![0] - l[0]![0], l[1]![1] - l[0]![1], l[1]![2] - l[0]![2]); b.set(l[2]![0] - l[0]![0], l[2]![1] - l[0]![1], l[2]![2] - l[0]![2]); a.cross(b).normalize(); const [x, y, z] = l[0]!, r = Math.sin(x * 12.9 + z * 78.2) * 43758.5, q = r - Math.floor(r); c.set(GREEN[Math.floor(q * 4)]!).lerp(gold, clamp(Math.sin(x * 0.07) * Math.cos(z * 0.06 + 1) * 0.6)).lerp(rockC, clamp((0.8 - a.y) * 3.2)).lerp(far1, clamp((-z - 90) / 260) * 0.5).multiplyScalar(0.9 + q * 0.2 + clamp(y / 60) * 0.1); for (const p of l) { pos.push(...p); nor.push(a.x, a.y, a.z); col.push(c.r, c.g, c.b); } };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, z = z0 + j * step; if (!keep(x + step / 2, z + step / 2)) continue; const p = (di: number, dj: number): P3 => [x + di * step, at(i + di, j + dj), z + dj * step]; if ((i + j) % 2) { tri([p(0, 0), p(0, 1), p(1, 1)]); tri([p(0, 0), p(1, 1), p(1, 0)]); } else { tri([p(0, 0), p(0, 1), p(1, 0)]); tri([p(1, 0), p(0, 1), p(1, 1)]); } }
  const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); st.root.geo('matte', g, false);
}
/** Two cones and no trunk: from the wall nobody can tell. */
function fir(pos: number[], col: number[], nor: number[], x: number, y: number, z: number, h: number, c0: THREE.Color) {
  for (const [r, lo, hi, k] of [[0.26, 0.04, 0.68, 0.72], [0.18, 0.4, 1, 1.1]] as const) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + x, b = ((i + 1) / 5) * 6.283 + x, m = (a + b) / 2; pos.push(x + Math.cos(b) * r * h, y + lo * h, z + Math.sin(b) * r * h, x + Math.cos(a) * r * h, y + lo * h, z + Math.sin(a) * r * h, x, y + hi * h, z); for (let q = 0; q < 3; q++) { nor.push(Math.cos(m) * 0.8, 0.6, Math.sin(m) * 0.8); const t = k * (q === 2 ? 1.25 : 0.75); col.push(c0.r * t, c0.g * t, c0.b * t); } }
}
const LEAF = ['#35583a', '#3f6540', '#4d6c3c', '#5b7440', '#a58a3a', '#c08a34'].map((c) => new THREE.Color(c));
export function hills(st: Stage) {
  const { b } = st, near = (x: number, z: number) => x > -60 && x < 92 && z > -108 && z < 60; patch(st, -60, 92, -108, 60, 4, (x, z) => !ALL.some((d) => x > d.x[0] + 1 && x < d.x[1] - 1 && z > d.z[0] + 1 && z < d.z[1] - 1)); patch(st, -268, 292, -420, 172, 16, (x, z) => !near(x, z)); // 60 to -108 and 92 to -60 are both whole numbers of sixteens from there
  // what falls off lands on it: one leaning tile every four metres, where it might
  for (let x = -22; x < 58; x += 4) for (let z = -86; z < 38; z += 4) { const X = x + 2, Z = z + 2, y = land(X, Z), gx = (land(X + 2, Z) - land(X - 2, Z)) / 4, gz = (land(X, Z + 2) - land(X, Z - 2)) / 4; if (y > 0.05 && y < walkway(X, Z) - 1.5 === false && walkway(X, Z) !== -Infinity) continue; if (walkway(X, Z) !== -Infinity) continue; st.collide('dirt', { k: 'box', half: [2.15, 0.4, 2.15], p: [X, y - 0.42, Z], rx: -Math.atan(gz), rz: Math.atan(gx) }); }
  st.collide('dirt', { k: 'box', half: [300, 1, 300], p: [0, -1.2, 0] });
  // woods
  const pos: number[] = [], col: number[] = [], nor: number[] = [], gap = (x: number, z: number) => Math.min(...ALL.map((d) => Math.hypot(Math.max(d.x[0] - x, 0, x - d.x[1]), Math.max(d.z[0] - z, 0, z - d.z[1])))); let got = 0;
  for (let i = 0; i < 2600 && got < 260; i++) { const far = i % 3 === 0, x = far ? st.r(-190, 210) : st.r(-58, 88), z = far ? st.r(-330, -90) : st.r(-105, 50), l = gap(x, z), y = land(x, z); if (l < 4 || Math.sin(x * 0.09 + 2) * Math.cos(z * 0.08) + st.rng() * 0.9 < 0.15) continue; if (far && CREST.some((c, k) => k && Math.hypot(x - (c[0] + CREST[k - 1]![0]) / 2, z - (c[2] + CREST[k - 1]![2]) / 2) < 15)) continue; const h = far ? st.r(6, 11) : st.r(3.4, 7), roof = Math.min(...ALL.map((d) => d.y(clamp(x, d.x[0], d.x[1]), clamp(z, d.z[0], d.z[1])) + Math.max(0, Math.hypot(Math.max(d.x[0] - x, 0, x - d.x[1]), Math.max(d.z[0] - z, 0, z - d.z[1])) - 12) * 0.2)); if (!far && y + h > Math.max(3.4, Math.min(roof, 13)) + (x > 46 || x < -14 || z > 30 ? 6 : 0)) continue; got++; fir(pos, col, nor, x, y - 0.3, z, h, LEAF[Math.floor(st.rng() ** 1.5 * LEAF.length)]!); }
  const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); st.root.geo('matte', g, false);
  for (const [x, z, h] of [[-15.5, 4, 5.2], [-16.8, 15, 6.6], [16, 24, 6.4], [15.4, 3.6, 4.4], [-12.4, -18, 6], [-14, -25, 7], [48, -20, 8], [49.4, -30, 8.4], [47.6, -47, 9], [22.4, -26.6, 4.2], [-9, 1, 4.6], [9, -6, 3.6], [12.8, -35, 3.8], [46.8, -8, 7.4]] as const) pine(st.at(x, land(x, z) - 0.2, z), h);
  for (const [x, z, r] of [[7.4, 2, 0.9], [-7, -6, 1.2], [14.4, -9, 1.1], [10, -31, 1.4], [25.4, -31, 1], [27.6, -40, 1.5], [19, -46, 0.9], [23, -60, 1.7], [-12, -30, 1.3], [46.6, -36, 1.6], [6, -44, 1.1]] as const) rock(st.at(x, land(x, z), z), r, '#6f6a5e', '#b5ad9a');
  for (let i = 0; i < 26; i++) { const x = st.r(-14, 34), z = st.r(-56, 6); if (gap(x, z) < 1.6 || gap(x, z) > 14) continue; st.root.geo('matte', blob(st.rng, st.r(0.5, 1), '#4c6034', i % 3 ? '#8f9a4c' : '#c79a3e', [x, land(x, z) + 0.2, z], 0.7), false); }
}
/** The rest of it, over the hills and out of the budget. Towers first, then everything between them. */
export function beyond(st: Stage) {
  const W: Surf = ['matte', '#a9a496'], D: Surf = ['matte', '#8b877b'], C: Surf = ['matte', '#d2cbb8'], K: Surf = ['matte', '#3f4244']; st.root.art((s) => {
    for (let i = 0; i < CREST.length - 1; i++) { const p = CREST[i]!, q = CREST[i + 1]!, l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(2, Math.round(l / 9)), ry = Math.atan2(q[0] - p[0], q[2] - p[2]); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = lerp(p[0], q[0], t), z = lerp(p[2], q[2], t), y = lerp(p[1], q[1], t), L = l / n + 0.15; s.box(k % 2 ? W : D, 4.6, 8, L, { p: [x, y - 4, z], r: [0, ry, 0] }).box(C, 4.9, 0.3, L, { p: [x, y, z], r: [0, ry, 0] }); for (const sd of [-1, 1]) for (const o of [-0.25, 0.25]) s.box(W, 0.6, 1.3, L * 0.27, { p: [x + Math.cos(ry) * sd * 2.1 + Math.sin(ry) * o * L, y + 0.7, z - Math.sin(ry) * sd * 2.1 + Math.cos(ry) * o * L], r: [0, ry, 0] }); } }
    FAR.forEach(([x, y, z], i) => { const k = 1.25 + i * 0.16, w = 8 * k, h = 7 * k; s.box(W, w, h + 9, w, { p: [x, y + h / 2 - 4.5, z] }).box(C, w + 0.9, 0.5 * k, w + 0.9, { p: [x, y + h, z] }).box(C, w + 0.5, 0.4 * k, w + 0.5, { p: [x, y + h * 0.42, z] }); for (const sd of [-1, 1]) for (let j = 0; j < 4; j++) { const o = (j - 1.5) * w * 0.29; s.box(W, w * 0.17, 1.1 * k, 0.8, { p: [x + o, y + h + 0.75 * k, z + sd * w * 0.48] }).box(W, 0.8, 1.1 * k, w * 0.17, { p: [x + sd * w * 0.48, y + h + 0.75 * k, z + o] }); } for (let j = 0; j < 3; j++) s.box(K, w * 0.14, h * 0.3, 0.3, { p: [x + (j - 1) * w * 0.28, y + h * 0.68, z + w * 0.5] }); s.cyl(D, 1.3 * k, 1.5 * k, 1.6 * k, { p: [x, y + h + 0.8 * k, z] }, 'y', 8); });
  }, false);
  for (const [r, lo, hi, c] of [[330, 40, 78, '#8fa9a6'], [410, 70, 118, '#a7bcc0'], [500, 90, 165, '#bccbd2']] as const) ridge(st, r, -Math.PI, Math.PI, lo, hi, c, 72, 0.62);
}
/** Top of a far tower, where its fire goes. */
export const farTop = (i: number): P3 => { const [x, y, z] = FAR[i]!, k = 1.25 + i * 0.16; return [x, y + 8.6 * k + 0.3, z]; };
