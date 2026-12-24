import * as THREE from 'three';
import type { Surf } from '../core/sculpt';
import type { V3 } from '../core/types';
import { lerp, smooth, TAU } from '../core/math';
import { blob, type Frame, type Stage } from './kit';
import { bush, ridge, tree } from './scenery';
import { CREAM, digits, fret, LIME, Masonry, REDS, right, rosette } from '../props/venues/ruins-stone';

/** Everything at the ruins that nobody can break: the hill they built, the court, and the trees that nearly won. */
export const HALF = [10, 8.2, 6.4, 4.6] as const, TIER = 1.5, PZ = -12, FOOT = 0.3, LIP = -7.4, STAIR = Math.atan2(6, FOOT - LIP), SLIP = Math.atan2(6, 8.6);
const RED = '#b4644c', TEAL = '#4a9a8c', S = right(0), LEAF = [['#2f6a34', '#8fc04a'], ['#3f7a35', '#a8cf58'], ['#2c6440', '#86b85a'], ['#4a7f2e', '#bcd860']] as const;
type Side = readonly [ry: number, half: number];
/** One face of a tier: a sloping foot, and over it a framed panel that leans out just enough to throw a shadow. `gap` leaves out the middle, where the stair is. */
function face(m: Masonry, ry: number, h: number, y: number, gap?: readonly [number, number]) {
  const u = right(ry), n: V3 = [Math.sin(ry), 0, Math.cos(ry)], P = (x: number, yy: number, out: number): V3 => [u[0] * x + n[0] * (h + out), y + yy, PZ + u[2] * x + n[2] * (h + out)], spans: [number, number][] = gap ? [[-h, gap[0]], [gap[1], h]] : [[-h, h]];
  for (const [a, b] of spans) {
    const inn = 0.24, ca = a === -h ? inn : 0, cb = b === h ? inn : 0;
    m.wall(P(a, 0, 0), P(b, 0, 0), P(b - cb, 0.62, -inn), P(a + ca, 0.62, -inn), { h: 0.32, w: 0.75, damp: 0.75 - y * 0.12 });
    m.quad(P(a + ca, 0.62, -inn), P(b - cb, 0.62, -inn), P(b, 0.66, 0), P(a, 0.66, 0), '#7a6b4c', 0.72);
    m.wall(P(a, 0.66, 0), P(b, 0.66, 0), P(b, 0.86, 0), P(a, 0.86, 0), { h: 0.2, w: 0.7, damp: 0.12 }).wall(P(a, 1.27, 0), P(b, 1.27, 0), P(b, TIER, 0), P(a, TIER, 0), { h: 0.23, w: 0.85 });
    m.quad(P(a, 0.86, -0.09), P(b, 0.86, -0.09), P(b, 1.27, -0.09), P(a, 1.27, -0.09), RED, m.r(0.9, 1)).quad(P(a, 0.86, 0), P(b, 0.86, 0), P(b, 0.86, -0.09), P(a, 0.86, -0.09), LIME[2]!, 1.05).quad(P(a, 1.27, -0.09), P(b, 1.27, -0.09), P(b, 1.27, 0), P(a, 1.27, 0), '#6d5f43', 0.6);
    const L = b - a, k = Math.max(1, Math.round(L / 1.25)), w = L / k; for (let i = 0; i < k; i++) { if (m.r(0, 1) < 0.08) continue; const o = P(a + i * w, 0.86, -0.09); if (i % 3 === 1) m.relief(o, u, rosette(w / 2, 0.205, 0.17), m.r(0, 1) < 0.5 ? TEAL : LIME[2]!, 0.06, m.r(0.85, 1)); else m.relief(o, u, fret(w * 0.18, 0.04, w * 0.64, 0.33, i % 2 > 0), LIME[2]!, 0.05, m.r(0.86, 1.02)); }
  }
}
/** Paving, in courses, with a little green in the joints. */
function paving(m: Masonry, x0: number, x1: number, z0: number, z1: number, y: number, cols: readonly string[] = LIME, w = 1) { m.wall([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { h: w * 0.85, w, cols, joint: '#8f8f5c', rough: 0.012, gap: 0.035 }); }

/** Four steps for a giant and twenty-four for everybody else. */
export function pyramid(st: Stage) {
  const m = new Masonry(1), f = st.root, cut = [2.9, 2.9, 2.9, 2.9]; m.slim = true;
  HALF.forEach((h, i) => {
    const y = i * TIER, sides: Side[] = [[0, h], [Math.PI / 2, h], [Math.PI, h], [-Math.PI / 2, h]];
    for (const [ry] of sides) {
      const slip = ry === Math.PI / 2 ? ([-2 - 0.1, 2 + 0.1] as const) : undefined; // a right-hand face runs north, so the ramp is in the middle of it
      if (i === 0 && ry === -Math.PI / 2) { face(m, ry, h, y, [4.3, 5.7]); continue; } face(m, ry, h, y, ry === 0 ? [-cut[i]!, cut[i]!] : slip);
    }
    const n = HALF[i + 1]; if (n) { const Y = y + TIER; paving(m, -h, h, PZ + n, PZ + h, Y); paving(m, -h, h, PZ - h, PZ - n, Y); paving(m, -h, -n, PZ - n, PZ + n, Y); paving(m, n, h, PZ - n, PZ + n, Y); } else paving(m, -h, h, PZ - h, PZ + h, 6);
    if (i) f.solid(h * 2, TIER, h * 2, 0, y, PZ);
  });
  // The lowest tier is laid round a recess, x -10..-8.8, z -7.7..-6.3.
  f.solid(18.8, TIER, 20, 0.6, 0, PZ); f.solid(1.2, TIER, 14.3, -9.4, 0, -14.85); f.solid(1.2, TIER, 4.3, -9.4, 0, -4.15); f.solid(1.2, 0.3, 1.4, -9.4, 1.2, -7);
  m.quad([-8.81, 0, -7.7], [-8.81, 0, -6.3], [-8.81, 1.2, -6.3], [-8.81, 1.2, -7.7], '#4a5a50').quad([-10, 0, -7.7], [-8.8, 0, -7.7], [-8.8, 1.2, -7.7], [-10, 1.2, -7.7], '#6d6a4e').quad([-8.8, 0, -6.3], [-10, 0, -6.3], [-10, 1.2, -6.3], [-8.8, 1.2, -6.3], '#6d6a4e').quad([-10, 0.01, -6.3], [-8.8, 0.01, -6.3], [-8.8, 0.01, -7.7], [-10, 0.01, -7.7], '#5a5a44').quad([-10, 1.2, -7.7], [-8.8, 1.2, -7.7], [-8.8, 1.2, -6.3], [-10, 1.2, -6.3], '#4c4a38'); m.wall([-10, 1.2, -7.7], [-10, 1.2, -6.3], [-10, 1.5, -6.3], [-10, 1.5, -7.7], { h: 0.3, w: 1.5, cols: ['#e4d8b6'] });
  // stair
  const run = (FOOT - LIP) / 24, X = 2.5; for (let i = 0; i < 24; i++) { const z = FOOT - i * run, y = i * 0.25 - 0.1, y1 = y + 0.25; m.wall([-X, Math.max(0, y), z], [X, Math.max(0, y), z], [X, y1, z], [-X, y1, z], { h: 0.25, w: 0.8, cols: LIME, rough: 0.015, back: true, damp: i < 5 ? 0.3 : 0.08 }); m.wall([-X, y1, z], [X, y1, z], [X, y1, z - run], [-X, y1, z - run], { h: run, w: 0.8, cols: CREAM, rough: 0.008, joint: '#a2936c' }); }
  const len = Math.hypot(FOOT - LIP, 6), mid = [(FOOT + LIP) / 2, 3] as const; st.collide('concrete', { k: 'box', half: [2.9, 0.6, len / 2], p: [0, mid[1] - 0.6 * Math.cos(STAIR), mid[0] - 0.6 * Math.sin(STAIR)], rx: STAIR }); f.solid(5.8, 0.8, 1.4, 0, 0, -1.5);
  for (const s of [-1, 1]) {
    st.collide('concrete', { k: 'box', half: [0.2, 0.15, len / 2], p: [s * 2.7, mid[1] + 0.15 * Math.cos(STAIR), mid[0] + 0.15 * Math.sin(STAIR)], rx: STAIR }); const x0 = s * 2.7 - 0.2, x1 = x0 + 0.4, up = 0.34;
    m.wall([x0, up, FOOT + 0.05], [x1, up, FOOT + 0.05], [x1, 6 + up, LIP + 0.05], [x0, 6 + up, LIP + 0.05], { h: 1.1, w: 2, cols: ['#e8dcb8', '#dfd2aa'], rough: 0.01 }); for (const x of [x0, x1]) for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + 1) / 9, z0 = lerp(FOOT, LIP, a) + 0.05, z1 = lerp(FOOT, LIP, b) + 0.05, y0 = a * 6, y1 = b * 6, q: V3[] = [[x, Math.max(0, y0 - 0.7), z0], [x, Math.max(0, y1 - 0.7), z1], [x, y1 + up, z1], [x, y0 + up, z0]]; if (x === x0) q.reverse(); m.quad(q[0]!, q[1]!, q[2]!, q[3]!, LIME[i % 5]!, 0.95); }
    m.box(0.62, 0.62, 0.5, s * 2.7, 0, FOOT + 0.32, '#e0d3ac').relief([s * 2.7 - 0.31, 0, FOOT + 0.57], S, rosette(0.31, 0.31, 0.2), RED, 0.05); f.solid(0.62, 0.62, 0.5, s * 2.7, 0, FOOT + 0.32); m.box(0.5, 0.34, 0.5, s * 2.7, 6, LIP - 0.2, '#e8dcb8'); f.solid(0.5, 0.34, 0.5, s * 2.7, 6, LIP - 0.2);
  }
  f.geo('matte', m.build());
  // what lives in the joints
  for (let i = 0; i < 26; i++) { const k = i % 4, h = HALF[k]!, a = st.r(-h * 0.95, h * 0.95), n = HALF[k + 1] ?? 4, side = st.pick([0, 1, 2, 3]), y = (k + 1) * TIER, inn = HALF[k + 1] ? n + 0.15 : h - 0.25, p: V3 = side === 0 ? [a, y, PZ + inn] : side === 1 ? [a, y, PZ - inn] : side === 2 ? [inn, y, PZ + a] : [-inn, y, PZ + a]; if ((side === 0 && Math.abs(a) < 3.6) || (side === 2 && Math.abs(a) < 2.6) || Math.abs(a) > n) continue; const [lo, hi] = st.pick(LEAF); f.geo('matte', blob(st.rng, st.r(0.12, 0.3), lo, hi, p, 0.7, 0, 0.3)); }
  for (const [x, y, z, l] of [[-7, 3, -3.75, 1.3], [7.4, 1.5, -1.95, 1.2], [-9.95, 1.5, -12, 1.2], [-9.95, 1.5, -16, 1], [5.6, 4.5, -5.55, 1.1], [-5.2, 4.5, -5.55, 1.3], [3.7, 6, -7.35, 1.2], [-8.15, 3, -11, 1.4], [-4.55, 6, -9, 1.3]] as const) vine(f.at(x, y, z, Math.abs(x) > 8 || (y === 6 && x < -4) ? -Math.PI / 2 : 0), l);
}
/** Something green coming down a wall, drawn towards +Z. */
export function vine(f: Frame, len: number) { const { st } = f, m = new Masonry(Math.floor(st.r(1, 999))); for (let s = 0; s < 4; s++) { const x = (s - 1.5) * 0.2 + st.r(-0.06, 0.06), l = len * st.r(0.5, 1); for (let y = 0; y < l; y += 0.13) { const w = st.r(0.07, 0.12), q = x + Math.sin(y * 4 + s) * 0.05, z = 0.05 + st.r(0, 0.03); m.quad([q - w, -y - 0.1, z + 0.03], [q, -y - 0.17, z], [q + w, -y - 0.08, z + 0.03], [q, -y + 0.03, z], st.pick(LEAF)[y < 0.3 ? 1 : 0], st.r(0.9, 1.2)); } } f.geo('matte', m.build(), false); }

/** The original. Painted in about 692, wrapped in 1974, and in rather good order. */
export function temple(st: Stage) {
  const m = new Masonry(5), f = st.root, X = 2, Z0 = -14.8, Z1 = -11.5, Y = 6, H = 3.6, sides: readonly (readonly [number, V3, number])[] = [[0, [-X, Y, Z1], 4], [Math.PI / 2, [X, Y, Z1], 3.3], [-Math.PI / 2, [-X, Y, Z0], 3.3], [Math.PI, [X, Y, Z0], 4]];
  for (const [ry, o, W] of sides) {
    const u = right(ry), n: V3 = [Math.sin(ry), 0, Math.cos(ry)], P = (x: number, y: number, z = 0): V3 => [o[0] + u[0] * x + n[0] * z, o[1] + y, o[2] + u[2] * x + n[2] * z], at = (x: number, y: number, z = 0) => P(x, y, z);
    m.wall(P(0, 0), P(W, 0), P(W, H), P(0, H), { cols: REDS, joint: '#7e1f14', h: 0.45, w: 0.7, rough: 0.012 }); const band = (y: number, h: number, c: string, l: number) => m.relief(o, u, [[-l, y, W + l * 2, h]], c, l);
    band(0, 0.3, CREAM[0]!, 0.05); band(0.3, 0.08, TEAL, 0.03); band(2.12, 0.1, '#e8b23c', 0.04); band(2.22, 0.06, CREAM[0]!, 0.05); band(3.12, 0.08, '#e8b23c', 0.04); band(3.2, 0.4, CREAM[0]!, 0.05);
    const k = Math.round(W / 0.8), w = W / k; m.relief(o, u, [[0, 2.28, W, 0.84]], '#8f2417', 0.015); for (let i = 0; i < k; i++) m.relief(at(i * w, 2.36, 0.015), u, fret(w * 0.12, 0, w * 0.76, 0.68, i >= k / 2), CREAM[0]!, 0.045); for (let i = 0; i < k * 2; i++) m.relief(at((i + 0.5) * (w / 2), 3.4, 0.05), u, rosette(0, 0, 0.12), i % 2 ? '#c23a26' : TEAL, 0.02);
    if (!ry) { m.relief(o, u, [[1.36, 0.3, 0.14, 1.72], [2.5, 0.3, 0.14, 1.72], [1.36, 1.9, 1.28, 0.16]], '#e8b23c', 0.05); m.relief(o, u, [[1.5, 0.05, 1, 1.86]], '#2a1410', 0.052); m.relief(o, u, [[1.5, 0.05, 1, 0.1]], '#ffcf6a', 0.056); for (const x of [0.68, 3.32]) { m.relief(o, u, [[x - 0.42, 0.55, 0.84, 1.4]], TEAL, 0.02); m.relief(o, u, [[x - 0.36, 0.61, 0.72, 1.28]], '#8f2417', 0.026); m.relief(at(0, 0, 0.026), u, rosette(x, 1.36, 0.3), '#e8b23c', 0.035); m.relief(at(0, 0, 0.061), u, rosette(x, 1.36, 0.15), CREAM[0]!, 0.02); m.relief(at(0, 0, 0.026), u, digits(x, 0.72, 0.46, x < 2 ? 13 : 19), CREAM[0]!, 0.03); } }
    else for (let i = 0; i < 2; i++) { const x = W * (0.28 + i * 0.44); m.relief(o, u, [[x - 0.46, 0.55, 0.92, 1.4]], TEAL, 0.02); m.relief(o, u, [[x - 0.4, 0.61, 0.8, 1.28]], '#8f2417', 0.026); m.relief(at(0, 0, 0.026), u, rosette(x, 1.25, 0.34), '#e8b23c', 0.035); m.relief(at(0, 0, 0.061), u, rosette(x, 1.25, 0.17), CREAM[0]!, 0.02); }
  }
  m.quad([-X, Y + H, Z1], [X, Y + H, Z1], [X, Y + H, Z0], [-X, Y + H, Z0], CREAM[1]!); // the crest it did have
  m.box(3.5, 0.14, 0.52, 0, Y + H, -13.1, '#e8b23c').box(3.3, 0.7, 0.4, 0, Y + H + 0.14, -13.1, '#c23a26').box(3.5, 0.12, 0.5, 0, Y + H + 0.84, -13.1, CREAM[0]!); for (const s of [1, -1]) m.relief([s * -1.65, Y + H + 0.14, -13.1 + s * 0.2], [s, 0, 0], [0, 1, 2, 3].flatMap((i) => fret(0.06 + i * 0.81, 0.04, 0.72, 0.62, i > 1)), CREAM[0]!, 0.05);
  f.geo('matte', m.build()); f.solid(4, H, 3.3, 0, 6, (Z0 + Z1) / 2); f.solid(3.5, 0.96, 0.52, 0, 9.6, -13.1);
}

/** The slipway: how you get a crane-load of cement up a monument, and never quite take it away again. */
export function slipway(st: Stage) {
  const f = st.root, len = Math.hypot(8.6, 6), c = [8.9, 3] as const, W: Surf = ['wood', '#b98a52'], W2: Surf = ['wood', '#8a6340'], P: Surf = ['steel', '#aab1b8'], ST = Math.sin(SLIP), CT = Math.cos(SLIP), on = (t: number, up = 0): [number, number] => [13.2 - t * 8.6 + ST * up, t * 6 + CT * up];
  st.collide('wood', { k: 'box', half: [len / 2, 0.6, 2], p: [c[0] - 0.6 * ST, c[1] - 0.6 * CT, -12], rz: -SLIP }); f.solid(2.2, 0.9, 4, 10.7, 0, -12, 'wood'); st.collide('wood', { k: 'box', half: [len / 2, 0.15, 0.09], p: [c[0] + 0.15 * ST, c[1] + 0.15 * CT, -14.09], rz: -SLIP });
  f.art((s) => {
    const n = 46; for (let i = 0; i < n; i++) { const [x, y] = on((i + 0.5) / n, -0.025); s.box(['wood', st.pick(['#c99a5e', '#b98a52', '#d1a468', '#a97c48'])], len / n - 0.015, 0.05, 4 + st.r(-0.05, 0.05), { p: [x, y + st.r(-0.004, 0.006), -12], r: [0, st.r(-0.006, 0.006), -SLIP] }); }
    for (const z of [-14, -12, -10]) { const [x, y] = on(0.5, -0.16); s.box(W2, len, 0.2, 0.14, { p: [x, y, z], r: [0, 0, -SLIP] }); } { const [x, y] = on(0.5, 0.15); s.box(['paint', '#ffc61e'], len, 0.3, 0.14, { p: [x, y, -14.09], r: [0, 0, -SLIP] }); } for (let i = 0; i < 14; i++) { const [x, y] = on((i + 0.5) / 14, 0.151); s.box(['matte', '#1b1b1d'], 0.24, 0.305, 0.146, { p: [x, y, -14.09], r: [0, 0, -SLIP + 0.5] }); }
    for (const z of [-14.05, -9.95]) { for (let i = 0; i < 6; i++) { const [x, y] = on(0.06 + i * 0.16, -0.1); s.cyl(P, 0.045, 0.045, y, { p: [x, y / 2, z] }, 'y', 7).cyl(['matte', '#8d8a80'], 0.12, 0.12, 0.05, { p: [x, 0.03, z] }, 'y', 8); if (i) { const [px, py] = on(0.06 + (i - 1) * 0.16, -0.1), dx = px - x, h = y - 0.3; void py; s.cyl(['paint', '#e2622a'], 0.03, 0.03, Math.hypot(dx, h), { p: [(x + px) / 2, 0.15 + h / 2, z], r: [0, 0, Math.atan2(dx, h)] }, 'y', 5); } } for (const y of [1.4, 2.9]) { const x1 = 13.2 - (y / 6) * 8.6; s.cyl(P, 0.035, 0.035, x1 - 5.2, { p: [(x1 + 5.2) / 2, y, z] }, 'x', 6); } }
    for (const z of [-13.9, -10.1]) { const g = new THREE.Shape([new THREE.Vector2(13, 0), new THREE.Vector2(4.7, 5.75), new THREE.Vector2(4.7, 0)]); const q = new THREE.ShapeGeometry(g); if (z < -12) q.rotateY(Math.PI).translate(17.7, 0, 0); s.geo(['matte', '#5a4c38'], z < -12 ? new THREE.ShapeGeometry(g).scale(1, 1, 1).translate(0, 0, 0) : q, { p: [0, 0, z], s: z < -12 ? [1, 1, -1] : 1 }); }
    s.box(W, 0.4, 0.1, 4, { p: [4.45, 6.02, -12] });
  });
}

/** Two walls, a slope at the foot of each, and a scoreboard. */
export function court(st: Stage) {
  const m = new Masonry(9), f = st.root; m.slim = true; const z0 = -20, z1 = -4, L = z1 - z0, a = Math.atan2(1.2, 2), len = Math.hypot(2, 1.2);
  for (const s of [-1, 1]) {
    const cx = -19.5, X = (d: number) => cx + s * d, P = (d: number, y: number, z: number): V3 => [X(d), y, z], q = (A: V3, B: V3): [V3, V3] => (s > 0 ? [A, B] : [B, A]); // d: metres from the middle line
    const [a0, b0] = q(P(2.5, 0, z0), P(2.5, 0, z1)), [a1, b1] = q(P(4.5, 1.2, z0), P(4.5, 1.2, z1)), [a2, b2] = q(P(4.5, 3, z0), P(4.5, 3, z1));
    m.wall(a0, b0, b1, a1, { h: 0.58, w: 1.1, cols: CREAM, damp: 0.25, rough: 0.012 }); m.wall(a1, b1, b2, a2, { h: 0.45, w: 0.9, damp: 0.3 });
    const ry = s > 0 ? -Math.PI / 2 : Math.PI / 2, u = right(ry), o: V3 = s > 0 ? P(4.5, 1.2, z0) : P(4.5, 1.2, z1); for (const k of [0.09, 0.3, 0.7, 0.91]) { m.relief([o[0] + u[0] * (L * k - 1.4), o[1] + 0.25, o[2] + u[2] * (L * k - 1.4)], u, [[0, 0, 2.8, 1.1]], RED, 0.02); m.relief([o[0] + u[0] * (L * k - 1.4), o[1] + 0.25, o[2] + u[2] * (L * k - 1.4)], u, [...fret(0.1, 0.12, 0.95, 0.86), ...fret(1.75, 0.12, 0.95, 0.86, true)], CREAM[0]!, 0.06); m.relief([o[0] + u[0] * (L * k - 1.4), o[1] + 0.25, o[2] + u[2] * (L * k - 1.4)], u, rosette(1.4, 0.55, 0.3), k < 0.5 ? TEAL : '#d9a53a', 0.08); }
    m.relief([o[0], o[1] + 1.62, o[2]], u, [[0, 0, L, 0.18]], CREAM[0]!, 0.05); { const x0 = Math.min(X(4.5), X(6.5)); paving(m, x0, x0 + 2, z0, z1, 3); const [c, d] = q(P(6.5, 0, z1), P(6.5, 0, z0)), [e, g] = q(P(6.5, 3, z1), P(6.5, 3, z0)); m.wall(c, d, g, e, { damp: 0.8, w: 1 }); for (const z of [z0, z1]) { const n = z === z1 ? 1 : -1, A = Math.min(X(4.5), X(6.5)), B = A + 2, [p, r] = n > 0 ? [A, B] : [B, A]; m.wall([p, 0, z], [r, 0, z], [r, 3, z], [p, 3, z], { damp: 0.8 }); const t0 = P(2.5, 0, z), t1 = P(4.5, 0, z), t2 = P(4.5, 1.2, z), up = (s > 0) === n > 0; m.quad(up ? t0 : t1, up ? t1 : t0, t2, t2, '#d3c49b', 0.95); } }
    st.collide('concrete', { k: 'box', half: [len / 2, 0.4, L / 2], p: [X(3.5) + s * Math.sin(a) * 0.4, 0.6 - Math.cos(a) * 0.4, (z0 + z1) / 2], rz: s * a }); f.solid(2, 3, L, X(5.5), 0, (z0 + z1) / 2); f.solid(0.7, 0.75, L, X(4.2), 0, (z0 + z1) / 2);
  }
  f.geo('matte', m.build()); f.breaks({ name: 'Final Score', hp: 100, value: 40, bits: 5 }, (f) => { f.art((s) => { s.box(['wood', '#8a6340'], 0.12, 2, 0.12, { p: [-25, 4, -5.2] }).box(['wood', '#8a6340'], 0.12, 2, 0.12, { p: [-25, 4, -7.6] }).box(['wood', '#6b4a32'], 0.1, 1.3, 1.5, { p: [-24.94, 4.5, -7.15] }).box(['wood', '#6b4a32'], 0.1, 1.3, 1.5, { p: [-24.94, 4.5, -5.65] }); }); f.sign('HOME 0   AWAY 0\nEXTRA TIME SINCE 900', 2.8, 1.1, -24.88, 4.5, -6.4, { dull: true, bg: '#1c3a2c', fg: '#f4ead0', border: '#8a6340', w: 512, h: 200 }, false, Math.PI / 2); });
}

// ───────── jungle ─────────
/** A trunk with a lean and a firework on top. */
export function palm(f: Frame, h: number) {
  const { st } = f, m = new Masonry(Math.floor(st.r(1, 9999))), lx = st.r(-0.16, 0.16) * h, lz = st.r(-0.16, 0.16) * h, P = (t: number): V3 => [lx * t * t, h * t, lz * t * t], N = 6; for (let i = 0; i < N; i++) { const a = P(i / N), b = P((i + 1) / N), r0 = 0.2 - i * 0.014, r1 = 0.17 - i * 0.014; for (let k = 0; k < 6; k++) { const A = (k / 6) * TAU, B = ((k + 1) / 6) * TAU; m.quad([a[0] + Math.sin(A) * r0, a[1], a[2] + Math.cos(A) * r0], [a[0] + Math.sin(B) * r0, a[1], a[2] + Math.cos(B) * r0], [b[0] + Math.sin(B) * r1, b[1], b[2] + Math.cos(B) * r1], [b[0] + Math.sin(A) * r1, b[1], b[2] + Math.cos(A) * r1], i % 2 ? '#8f7650' : '#a58a60', st.r(0.9, 1.08)); } }
  const c = P(1), n = 11; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + st.r(-0.15, 0.15), l = h * st.r(0.3, 0.4), up = i % 2 ? 0.5 : 0.22, col = st.pick(LEAF)[i % 3 ? 1 : 0], dx = Math.sin(a), dz = Math.cos(a); let p: V3 = c, w0 = 0.05; for (let k = 1; k <= 4; k++) { const t = k / 4, r = l * t, q: V3 = [c[0] + dx * r, c[1] + l * (up * t * 1.6 - t * t * (up + 0.55)), c[2] + dz * r], w = l * 0.17 * Math.sin(Math.PI * (0.18 + t * 0.8)), D = 0.35; for (const s of [1, -1]) { const e0: V3 = [p[0] + dz * w0 * s, p[1] - w0 * D, p[2] - dx * w0 * s], e1: V3 = [q[0] + dz * w * s, q[1] - w * D, q[2] - dx * w * s]; if (s > 0) m.quad(p, e0, e1, q, col, 0.9 + t * 0.2).quad(q, e1, e0, p, col, 0.62); else m.quad(p, q, e1, e0, col, 0.98 + t * 0.2).quad(e0, e1, q, p, col, 0.62); } p = q; w0 = w; } } m.box(0.3, 0.3, 0.3, c[0], c[1] - 0.25, c[2], '#6b5236'); f.geo('matte', m.build());
}
/** Broad leaves in a clump, for corners and the feet of things. */
export function leaves(f: Frame, r: number, n = 9) { const { st } = f, m = new Masonry(Math.floor(st.r(1, 9999))); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + st.r(-0.3, 0.3), l = r * st.r(0.75, 1.2), dx = Math.sin(a), dz = Math.cos(a), w = l * 0.24, h = r * st.r(0.5, 1), c = st.pick(LEAF)[i % 2 ? 1 : 0], T: V3 = [dx * l, h * 0.55, dz * l], M: V3 = [dx * l * 0.5, h, dz * l * 0.5], O: V3 = [0, 0.02, 0], L: V3 = [M[0] + dz * w, h - w * 0.5, M[2] - dx * w], R: V3 = [M[0] - dz * w, h - w * 0.5, M[2] + dx * w]; m.quad(O, L, T, M, c, 0.88).quad(O, M, T, R, c, 1.06).quad(M, T, L, O, c, 0.6).quad(R, T, M, O, c, 0.6); } f.geo('matte', m.build()); }
/** A tree in the second row, where nobody counts branches. */
const crown: typeof tree = (f, h = 10, lo, hi) => { const { st } = f; f.art((s) => s.cyl(['wood', '#6b4a32'], h * 0.03, h * 0.05, h * 0.55, { p: [0, h * 0.27, 0] }, 'y', 6, true)); f.geo('matte', blob(st.rng, h * 0.3, lo!, hi!, [0, h * 0.8, 0])); for (let i = 0; i < 3; i++) { const a = i * 2.1 + st.r(-0.4, 0.4), d = h * st.r(0.19, 0.26); f.geo('matte', blob(st.rng, h * st.r(0.2, 0.25), lo!, hi!, [Math.cos(a) * d, h * st.r(0.58, 0.7), Math.sin(a) * d])); } };
/** The land from the edge of the clearing out to the haze: a green bank, and no way through it. */
export function jungle(st: Stage, half: number, thin = false) {
  const N = 54, out = [0, 1.6, 4, 9, 18, 32, 60, 110], lo = [-0.12, 0.7, 1.4, 1.6, 1.2, 2, 4, 6], hi = [-0.12, 1.7, 3, 3.6, 4, 6, 10, 18], P: V3[][] = [], m = new Masonry(77), C = ['#6f8a3c', '#5f8638', '#4f7c36', '#467038', '#3f6a3a', '#4a7a48', '#5a8a58'], c0 = new THREE.Color();
  out.forEach((o, k) => { const row: V3[] = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, x = Math.sin(a), z = Math.cos(a), s = half / Math.max(Math.abs(x), Math.abs(z)), n = 0.5 + 0.3 * Math.sin(a * 6 + k * 1.3) + 0.2 * Math.sin(a * 13 + k), t = smooth(o / 60), w = lerp(s, half * 1.15, t); row.push([x * (w + o) + (k ? st.r(-0.5, 0.5) : 0), lerp(lo[k]!, hi[k]!, n), z * (w + o)]); } P.push(row); });
  for (let k = 0; k + 1 < out.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.quad(P[k]![j]!, P[k]![i]!, P[k + 1]![i]!, P[k + 1]![j]!, c0.set(C[k]!).getHex(), st.r(0.92, 1.1), 0.08); } st.root.geo('matte', m.build(), false);
  // Trees where nobody walks, thickest behind the hill, where they cost least and do most. The sun is in the south-east: what the rest of them shade is more trees, and a phone pays for every leaf of it twice.
  // `thin`: the giants of act three stand in front of it anyway.
  const push = st.push.bind(st), shade = (x: number, z: number) => { st.push = !thin && (x > 0.35 || z > 0.35) ? push : (m, g) => push(m, g, false); };
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + st.r(-0.06, 0.06), x = Math.sin(a), z = Math.cos(a), d = (half + 3 + (i % 3) * 3.4) / Math.max(Math.abs(x), Math.abs(z)) ** 0.75, [l, h] = LEAF[i % 4]!; shade(x, z); if (thin && i % 3 === 1) continue; (i % 3 || thin ? crown : tree)(st.at(x * d, 1.2, z * d, i), st.r(9, 14), l, h, false); }
  for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * TAU + st.r(-0.1, 0.1), x = Math.sin(a), z = Math.cos(a), d = (half + 1.6) / Math.max(Math.abs(x), Math.abs(z)); shade(x, z); palm(st.at(x * d, 0.8, z * d), st.r(6, 9.5)); }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, x = Math.sin(a), z = Math.cos(a), d = (half + st.r(-0.2, 0.9)) / Math.max(Math.abs(x), Math.abs(z)), [l, h] = LEAF[(i + 1) % 4]!; shade(0, 0); if (thin ? i % 4 === 1 : i % 2) bush(st.at(x * d, 0.1, z * d, a), st.r(0.8, 1.3), l, h, 2); else leaves(st.at(x * d, 0, z * d), st.r(1, 1.5), 9); }
  st.push = push; ridge(st, 118, -Math.PI, Math.PI, 14, 26, '#7ba37a', 44, 0.6); ridge(st, 175, -Math.PI, Math.PI, 26, 48, '#a4bf9c', 44, 0.72);
}
