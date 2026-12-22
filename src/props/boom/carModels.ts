import type * as THREE from 'three';
import type { V3 } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { lerp } from '../../core/math';
import { hull, sc, strut, v3, wheel } from './kit';

export type CarPart = 'all' | 'husk' | 'hood' | 'trunk' | 'door' | 'wheel' | 'roof';
type P2 = readonly [number, number];
interface Spec {
  L: number; W: number; sill: number; /** Top of the dark box behind the arches; must stay under the bonnet. */ well: number; r: number; tw: number; zf: number; zr: number;
  /** Upper outline of the lower body, front to rear. */
  top: P2[];
  /** Cabin: base front/rear z+y, roof front/rear z, roof y, roof width factor. */
  cab: { zf: number; yf: number; zr: number; yr: number; tf: number; tr: number; y: number; k: number };
}
const dark: Surf = ['polymer', '#1d1e22'], chrome: Surf = ['chrome', '#dfe4e8'], black: Surf = ['matte', '#121214'];
const arch = (z: number, y: number, R: number): P2[] => [...Array(9)].map((_, i) => { const a = Math.PI - (i / 8) * Math.PI; return [z + Math.cos(a) * R, Math.max(y, y + Math.sin(a) * R)] as const; });

/** Lower body with real wheel arches, tapered in plan toward both ends. */
function shell(s: Sculpt, c: Surf, S: Spec) {
  const R = S.r + 0.07, h = S.L / 2, foot = (z: number): P2[] => arch(z, S.r, R).flatMap((p, i, a) => (i === 0 ? [[p[0], S.sill] as const, p] : i === a.length - 1 ? [p, [p[0], S.sill] as const] : [p]));
  const pts: P2[] = [[-h + 0.12, S.sill], ...foot(S.zr), ...foot(S.zf), [h - 0.12, S.sill], ...S.top];
  hull(s, c, pts, S.W, 0.045, (v) => { const k = Math.abs(v.z) / h; v.x *= 1 - 0.13 * k ** 4 - Math.max(0, v.y - S.r * 2) * 0.12; });
  s.box(black, S.W - S.tw * 2 - 0.12, S.well - S.sill, S.zf - S.zr + S.r * 2, { p: [0, (S.well + S.sill) / 2, (S.zf + S.zr) / 2] });
}
function cabin(s: Sculpt, c: Surf, S: Spec, husk: boolean) {
  const b = S.cab, w0 = S.W * 0.9, w1 = S.W * b.k, warp = (v: THREE.Vector3) => { v.x *= lerp(1, w1 / w0, Math.max(0, (v.y - b.yf) / (b.y - b.yf))); };
  if (!husk) hull(s, ['glass', '#5d93b8'], [[b.zf, b.yf - 0.02], [b.tf, b.y - 0.02], [b.tr, b.y - 0.02], [b.zr, b.yr - 0.02]], w0 - 0.03, 0, warp);
  hull(s, c, [[b.tf + 0.05, b.y - 0.035], [b.tf - 0.1, b.y + 0.025], [b.tr + 0.12, b.y + 0.025], [b.tr - 0.05, b.y - 0.035]], w1 + 0.03, 0.015);
  const mid = (b.tf + b.tr) / 2 - 0.05, x0 = w0 / 2 - 0.035, x1 = w1 / 2 - 0.025;
  for (const k of [1, -1]) {
    strut(s, c, [k * x0, b.yf - 0.03, b.zf - 0.02], [k * x1, b.y, b.tf], 0.055, 0.07);
    strut(s, c, [k * x0, b.yr - 0.03, b.zr + 0.03], [k * x1, b.y, b.tr], 0.06, 0.11);
    strut(s, dark, [k * x0, b.yf - 0.03, mid - 0.05], [k * x1, b.y, mid], 0.05, 0.08);
  }
  const seat: Surf = husk ? black : ['matte', '#3a3432'];
  for (const x of [-0.38, 0.38]) { const z = b.tf - 0.35; s.box(seat, 0.44, 0.5, 0.14, { p: [x, b.yf + 0.05, z - 0.25], r: [-0.2, 0, 0] }).box(seat, 0.26, 0.13, 0.1, { p: [x, b.yf + 0.34, z - 0.31] }); }
  s.torus(dark, 0.17, 0.02, { p: [0.38, b.yf + 0.06, b.tf + 0.08], r: [-0.5, 0, 0] }, 6.283, 16).box(dark, w0 - 0.2, 0.1, 0.25, { p: [0, b.yf, b.zf - 0.25] });
}
/** Seams, handles, mirrors: thin overlays that make a slab read as a car. */
function trim(s: Sculpt, c: Surf, S: Spec, doors: number[]) {
  const y1 = S.cab.yf - 0.05, X = S.W / 2 - 0.012;
  for (const k of [1, -1]) {
    for (const z of doors) s.box(black, 0.02, y1 - S.sill - 0.06, 0.014, { p: [k * X, (y1 + S.sill) / 2 + 0.02, z] });
    for (let i = 0; i < doors.length - 1; i++) s.box(chrome, 0.03, 0.028, 0.15, { p: [k * (X + 0.012), y1 - 0.1, doors[i + 1]! + 0.17] });
    s.rbox(c, 0.17, 0.12, 0.09, 0.03, { p: [k * (S.W / 2 + 0.05), S.cab.yf + 0.09, S.cab.zf - 0.35] }).box(['chrome', '#a9c4d6'], 0.13, 0.085, 0.01, { p: [k * (S.W / 2 + 0.05), S.cab.yf + 0.09, S.cab.zf - 0.4] });
    s.box(dark, 0.04, 0.07, S.zf - S.zr - S.r * 2 - 0.18, { p: [k * (X - 0.004), S.sill + 0.02, (S.zf + S.zr) / 2] });
  }
}
const lampPair = (s: Sculpt, col: string, x: number, y: number, z: number, w: number, h: number, d = 0.06) => { for (const k of [1, -1]) s.rbox(['glow', col], w, h, d, 0.02, { p: [k * x, y, z] }, 1); };
const allWheels = (s: Sculpt, S: Spec, rim: Surf, spokes: number) => { for (const k of [1, -1]) for (const z of [S.zf, S.zr]) wheel(s, k * (S.W / 2 - S.tw / 2 - 0.01), S.r, z, S.r, S.tw, k, rim, spokes); };
export const wheelSpots = (S: Pick<Spec, 'W' | 'zf' | 'zr' | 'r'>): V3[] => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([k, f]) => [k! * S.W / 2, S.r, f! > 0 ? S.zf : S.zr] as V3);
/** Loose bits, modelled in car space so they leave from where they belong. */
function loose(part: CarPart, c: Surf, S: Spec, rim: Surf, spokes: number, doorZ: [number, number]): THREE.Object3D | null {
  const s = sc(), b = S.cab, f = S.top[2]!;
  if (part === 'hood') return s.rbox(c, S.W * 0.86, 0.05, f[0] - b.zf, 0.02, { p: [0, (f[1] + b.yf) / 2 + 0.05, (f[0] + b.zf) / 2], r: [Math.atan2(b.yf - f[1], f[0] - b.zf), 0, 0] }).box(black, S.W * 0.7, 0.02, (f[0] - b.zf) * 0.8, { p: [0, (f[1] + b.yf) / 2 + 0.015, (f[0] + b.zf) / 2] }).build();
  if (part === 'trunk') return s.rbox(c, S.W * 0.84, 0.05, 0.6, 0.02, { p: [0, b.yr + 0.06, -S.L / 2 + 0.36] }).build();
  if (part === 'door') { const [z0, z1] = doorZ, m = (z0 + z1) / 2, l = z0 - z1, x = S.W / 2; return s.rbox(c, 0.07, b.yf - S.sill - 0.08, l, 0.03, { p: [x, (b.yf + S.sill) / 2, m] }).box(dark, 0.03, b.y - b.yf, 0.05, { p: [x - 0.04, (b.y + b.yf) / 2, z1 + 0.05] }).box(dark, 0.03, 0.05, l * 0.7, { p: [x - 0.04, b.y - 0.03, m - 0.1] }).box(chrome, 0.03, 0.03, 0.15, { p: [x + 0.045, b.yf - 0.14, z1 + 0.18] }).build(); }
  if (part === 'wheel') { wheel(s, 0, S.r, 0, S.r, S.tw, 1, rim, spokes); return s.build(); }
  return null;
}
function engineBay(s: Sculpt, y: number, z: number) { s.box(['steel', '#666'], 0.6, 0.22, 0.6, { p: [0, y, z] }).cyl(['steel', '#777'], 0.09, 0.09, 0.7, { p: [0.14, y + 0.13, z] }, 'z', 10).cyl(['steel', '#777'], 0.2, 0.2, 0.06, { p: [-0.1, y + 0.15, z + 0.05] }, 'y', 12); }

// ── sedan ──
export const SEDAN: Spec = { L: 4.7, W: 1.84, sill: 0.23, well: 0.74, r: 0.34, tw: 0.22, zf: 1.45, zr: -1.38, top: [[2.35, 0.42], [2.34, 0.66], [2.16, 0.78], [1.02, 0.93], [-1.7, 0.96], [-2.22, 0.93], [-2.35, 0.82], [-2.34, 0.42]], cab: { zf: 1.02, yf: 0.93, zr: -1.78, yr: 0.96, tf: 0.28, tr: -1.05, y: 1.44, k: 0.68 } };
const SEDANS = ['#ffc414', '#18a5a7', '#f0578f', '#e8e4d8'];
export function sedan(v: number, part: CarPart = 'all'): THREE.Object3D {
  const c: Surf = ['paint', SEDANS[v]!], S = SEDAN, l = loose(part, c, S, chrome, 6, [0.86, -0.24]); if (l) return l;
  const s = sc(), husk = part === 'husk'; shell(s, c, S); cabin(s, c, S, husk); trim(s, c, S, [0.86, -0.24, -1.2]);
  if (husk) { engineBay(s, 0.92, 1.6); return s.build(); }
  allWheels(s, S, chrome, 6);
  s.rbox(dark, 1.66, 0.17, 0.16, 0.05, { p: [0, 0.4, 2.33] }).rbox(dark, 1.66, 0.17, 0.16, 0.05, { p: [0, 0.4, -2.33] }).box(chrome, 1.5, 0.025, 0.02, { p: [0, 0.46, 2.415] }).box(chrome, 1.5, 0.025, 0.02, { p: [0, 0.46, -2.415] });
  s.box(black, 0.86, 0.15, 0.05, { p: [0, 0.62, 2.335] }); for (const y of [0.57, 0.62, 0.67]) s.box(chrome, 0.86, 0.016, 0.02, { p: [0, y, 2.362] });
  lampPair(s, '#fff3cf', 0.63, 0.64, 2.29, 0.3, 0.14, 0.12); lampPair(s, '#ff2414', 0.62, 0.76, -2.3, 0.34, 0.12, 0.1); lampPair(s, '#ff9a1a', 0.76, 0.5, 2.27, 0.12, 0.05, 0.1);
  s.cyl(chrome, 0.03, 0.03, 0.14, { p: [0.55, 0.26, -2.38] }, 'z', 10);
  s.sign(['CABBAGE', 'IM LATE', 'NO1 MUM', 'BYE BYE'][v]!, 0.44, 0.13, { bg: '#fff', fg: '#1b2a6b', border: '#1b2a6b' }, { p: [0, 0.6, -2.36], r: [0, Math.PI, 0] });
  if (v === 0) { // taxi: checker stripe and roof box
    s.box(black, 0.5, 0.05, 0.26, { p: [0, 1.48, -0.3] }).rbox(['glow', '#fff0b0'], 0.56, 0.16, 0.2, 0.03, { p: [0, 1.58, -0.3] }, 1); const st = { bg: 'transparent', fg: '#1a1410' };
    s.sign('TAXI', 0.5, 0.15, st, { p: [0, 1.58, -0.195] }).sign('TAXI', 0.5, 0.15, st, { p: [0, 1.58, -0.405], r: [0, Math.PI, 0] });
    for (const k of [1, -1]) for (let i = 0; i < 26; i++) for (const j of [0, 1]) s.box((i + j) % 2 ? black : ['paint', '#fff'], 0.02, 0.06, 0.085, { p: [k * 0.915, 0.65 + j * 0.06, 0.93 - i * 0.085] });
  } else s.pipe(dark, [[0.6, 0.96, -1.9], [0.6, 1.5, -2.05]], 0.006, 3, 4);
  return s.build();
}

// ── sports ──
export const SPORTS: Spec = { L: 4.45, W: 1.98, sill: 0.15, well: 0.52, r: 0.35, tw: 0.29, zf: 1.36, zr: -1.3, top: [[2.22, 0.24], [2.22, 0.42], [2.0, 0.54], [0.8, 0.78], [-0.8, 0.86], [-1.9, 0.9], [-2.2, 0.84], [-2.2, 0.36]], cab: { zf: 0.86, yf: 0.77, zr: -1.75, yr: 0.88, tf: -0.12, tr: -0.78, y: 1.16, k: 0.6 } };
const FAST = ['#ff3b1f', '#ffd400', '#7a2cf0'];
export function sports(v: number, part: CarPart = 'all'): THREE.Object3D {
  const c: Surf = ['paint', FAST[v]!], stripe: Surf = ['paint', v === 1 ? '#17171a' : '#fff'], S = SPORTS, rim: Surf = ['gold', '#d9a02c'], l = loose(part, c, S, rim, 5, [0.68, -0.55]); if (l) return l;
  const s = sc(), husk = part === 'husk'; shell(s, c, S); cabin(s, c, S, husk); trim(s, c, S, [0.68, -0.55]);
  if (husk) { engineBay(s, 0.9, -1.4); return s.build(); }
  allWheels(s, S, rim, 5);
  const slope = Math.atan2(0.24, 1.2);
  for (const x of [-0.2, 0.2]) s.box(stripe, 0.22, 0.012, 1.24, { p: [x, 0.665, 1.4], r: [slope, 0, 0] }).box(stripe, 0.2, 0.012, 0.6, { p: [x, 1.19, -0.45] }).box(stripe, 0.22, 0.012, 0.36, { p: [x, 0.905, -1.98], r: [-0.06, 0, 0] });
  s.rbox(black, 1.5, 0.13, 0.08, 0.03, { p: [0, 0.3, 2.2] }).box(dark, 1.94, 0.025, 0.24, { p: [0, 0.17, 2.18] });
  for (const k of [1, -1]) {
    s.box(['glow', '#e8fbff'], 0.38, 0.05, 0.12, { p: [k * 0.68, 0.51, 2.03], r: [0.35, k * 0.25, 0] }).box(black, 0.05, 0.2, 0.42, { p: [k * 0.985, 0.6, -0.78], r: [0.3, 0, 0] });
    s.box(dark, 0.05, 0.27, 0.16, { p: [k * 0.72, 1.02, -2.0], r: [-0.25, 0, 0] }).rbox(c, 0.04, 0.2, 0.4, 0.01, { p: [k * 0.98, 1.17, -2.1] });
    for (const x of [0.22, 0.38]) s.tube(chrome, 0.055, 0.042, 0.16, { p: [k * x, 0.3, -2.24] }, 'z', 14).cyl(black, 0.042, 0.042, 0.1, { p: [k * x, 0.3, -2.23] }, 'z', 10);
  }
  s.rbox(c, 1.94, 0.04, 0.38, 0.015, { p: [0, 1.17, -2.1], r: [-0.1, 0, 0] }).box(black, 1.6, 0.16, 0.05, { p: [0, 0.42, -2.19] }).box(['glow', '#ff1a10'], 1.62, 0.045, 0.05, { p: [0, 0.7, -2.2] });
  for (let i = 0; i < 4; i++) s.box(black, 0.9, 0.012, 0.09, { p: [0, 0.925 + i * 0.04, -1.6 + i * 0.19], r: [0.35, 0, 0] });
  s.sign('MIDLIFE', 0.44, 0.13, { bg: '#111', fg: '#ffd400' }, { p: [0, 0.52, -2.225], r: [0, Math.PI, 0] });
  return s.build();
}

// ── pickup ──
export const PICKUP: Spec = { L: 5.4, W: 1.98, sill: 0.36, well: 0.82, r: 0.42, tw: 0.27, zf: 1.75, zr: -1.6, top: [[2.7, 0.55], [2.7, 1.0], [2.55, 1.12], [1.35, 1.19], [-0.6, 1.19], [-0.62, 0.84], [-2.68, 0.84], [-2.7, 0.55]], cab: { zf: 1.32, yf: 1.18, zr: -0.58, yr: 1.18, tf: 0.72, tr: -0.45, y: 1.84, k: 0.76 } };
const TRUCKS: [string, string][] = [['#1f9ad6', '#fff4dc'], ['#e2571b', '#fff4dc']];
export function pickup(v: number, part: CarPart = 'all'): THREE.Object3D {
  const [a, b] = TRUCKS[v]!, c: Surf = ['paint', a], cream: Surf = ['paint', b], S = PICKUP, l = part === 'trunk' ? sc().rbox(c, 1.8, 0.46, 0.07, 0.02, { p: [0, 1.0, -2.66] }).build() : loose(part, c, S, ['ceramic', '#fff4dc'], 8, [1.2, -0.1]); if (l) return l;
  const s = sc(), husk = part === 'husk'; shell(s, c, S); cabin(s, cream, S, husk); trim(s, c, S, [1.2, -0.1]);
  for (const k of [1, -1]) s.rbox(c, 0.09, 0.4, 2.1, 0.03, { p: [k * 0.93, 1.02, -1.64] }).box(dark, 0.12, 0.03, 2.1, { p: [k * 0.93, 1.23, -1.64] });
  s.box(['wood', '#8a5a33'], 1.72, 0.03, 2.04, { p: [0, 0.86, -1.64] }).rbox(c, 1.8, 0.4, 0.07, 0.02, { p: [0, 1.02, -0.62] });
  if (husk) { engineBay(s, 1.18, 2); return s.build(); }
  s.rbox(c, 1.8, 0.42, 0.07, 0.02, { p: [0, 1.02, -2.68] }); allWheels(s, S, ['ceramic', '#fff4dc'], 8);
  for (const k of [1, -1]) s.box(cream, 0.012, 0.13, 3.9, { p: [k * 0.985, 0.9, -0.1] }).box(cream, 0.012, 0.13, 0.4, { p: [k * 0.965, 0.9, 2.3], r: [0, -k * 0.06, 0] });
  s.rbox(chrome, 1.98, 0.17, 0.16, 0.05, { p: [0, 0.52, 2.72] }).rbox(chrome, 1.98, 0.15, 0.16, 0.05, { p: [0, 0.52, -2.72] }).box(black, 1.0, 0.27, 0.05, { p: [0, 0.83, 2.69] });
  for (let i = -5; i <= 5; i++) s.box(chrome, 0.022, 0.25, 0.03, { p: [i * 0.088, 0.83, 2.72] });
  for (const k of [1, -1]) s.cyl(['glow', '#fff3cf'], 0.115, 0.115, 0.08, { p: [k * 0.7, 0.85, 2.68] }, 'z', 16).torus(chrome, 0.12, 0.02, { p: [k * 0.7, 0.85, 2.72] });
  lampPair(s, '#ff2414', 0.92, 1.0, -2.7, 0.1, 0.26, 0.05);
  // cargo that explains the insurance premium
  s.cyl(['rubber', '#1b1b1e'], 0.4, 0.4, 0.24, { p: [0.35, 1.0, -2.0] }, 'y', 18).cyl(cream, 0.22, 0.22, 0.26, { p: [0.35, 1.0, -2.0] }, 'y', 12).rbox(['chrome', '#c9ced3'], 1.6, 0.34, 0.42, 0.02, { p: [0, 1.12, -0.92] }).capsule(['paint', '#e3230f'], 0.13, 0.4, { p: [-0.45, 1.0, -1.9], r: [0, 0.4, 0] }, 'z');
  for (const x of [-0.5, 0, 0.5]) s.cyl(['glow', '#ffcf5a'], 0.09, 0.09, 0.06, { p: [x, 1.95, 0.5] }, 'z', 12).cyl(dark, 0.1, 0.07, 0.06, { p: [x, 1.95, 0.44] }, 'z', 12); s.box(dark, 1.3, 0.04, 0.05, { p: [0, 1.86, 0.45] });
  s.sign('DIRTY WORK', 1.3, 0.3, { bg: 'transparent', fg: b }, { p: [0, 1.03, -2.722], r: [0, Math.PI, 0] });
  return s.build();
}

// ── jeep ──
const spare = (s: Sculpt, rim: Surf) => { s.tube(['rubber', '#1b1b1e'], 0.38, 0.22, 0.22, { p: [-0.2, 0.86, -1.8] }, 'z', 20).cyl(rim, 0.23, 0.23, 0.12, { p: [-0.2, 0.86, -1.8] }, 'z', 16).cyl(dark, 0.07, 0.07, 0.15, { p: [-0.2, 0.86, -1.8] }, 'z', 10); };
export const JEEP = { L: 3.6, W: 1.7, r: 0.4, zf: 1.15, zr: -1.15 };
export function jeep(_v: number, part: CarPart = 'all'): THREE.Object3D {
  const c: Surf = ['paint', '#66803a'], d: Surf = ['paint', '#4c612b'], s = sc(), W = 1.5, rim: Surf = ['paint', '#66803a'];
  if (part === 'wheel') { wheel(s, 0, 0.4, 0, 0.4, 0.24, 1, rim, 4); return s.build(); }
  if (part === 'hood') return s.rbox(c, 1.1, 0.06, 1.15, 0.02, { p: [0, 1.06, 1.1] }).build();
  if (part === 'trunk') { spare(s, rim); return s.build(); }
  if (part === 'door') return s.rbox(c, 0.06, 0.4, 0.8, 0.02, { p: [0.75, 0.75, 0] }).build();
  if (part === 'roof') return s.box(c, 1.44, 0.06, 0.06, { p: [0, 1.62, 0.36] }).box(c, 0.06, 0.6, 0.06, { p: [-0.7, 1.32, 0.45] }).box(c, 0.06, 0.6, 0.06, { p: [0.7, 1.32, 0.45] }).build();
  const husk = part === 'husk';
  hull(s, c, [[-1.65, 0.45], [1.7, 0.45], [1.7, 0.95], [1.62, 1.03], [0.5, 1.06], [0.42, 0.98], [0.34, 0.62], [-0.42, 0.62], [-0.5, 0.96], [-1.65, 0.96]], 1.16, 0.03);
  s.box(d, 1.2, 0.14, 3.3, { p: [0, 0.42, 0] });
  for (const k of [1, -1]) { // flat fenders
    s.box(c, 0.3, 0.05, 0.96, { p: [k * 0.72, 0.9, 1.18] }).box(c, 0.3, 0.05, 0.3, { p: [k * 0.72, 0.8, 0.6], r: [-0.75, 0, 0] }).box(c, 0.32, 0.05, 1.15, { p: [k * 0.7, 0.96, -1.08] }).box(c, 0.05, 0.34, 0.3, { p: [k * 0.84, 0.8, -0.55] });
    s.box(d, 0.26, 0.05, 0.85, { p: [k * 0.72, 0.5, 0.08] });
  }
  for (const x of [-0.32, 0.32]) s.rbox(['matte', '#7d7148'], 0.46, 0.12, 0.44, 0.04, { p: [x, 0.76, -0.12] }).rbox(['matte', '#7d7148'], 0.46, 0.5, 0.11, 0.04, { p: [x, 1.02, -0.36], r: [-0.18, 0, 0] });
  if (husk) { engineBay(s, 1.05, 1.05); return s.build(); }
  for (const k of [1, -1]) for (const z of [1.15, -1.15]) wheel(s, k * 0.73, 0.4, z, 0.4, 0.24, k, rim, 4);
  s.box(d, W, 0.12, 0.12, { p: [0, 0.5, 1.8] }).box(d, W, 0.12, 0.1, { p: [0, 0.5, -1.7] }).box(d, 1.1, 0.42, 0.03, { p: [0, 0.76, 1.71] });
  for (let i = -3; i <= 3; i++) s.box(black, 0.055, 0.34, 0.03, { p: [i * 0.092, 0.76, 1.72] });
  for (const k of [1, -1]) s.cyl(['glow', '#fff3cf'], 0.095, 0.095, 0.05, { p: [k * 0.44, 0.8, 1.72] }, 'z', 14).torus(d, 0.1, 0.018, { p: [k * 0.44, 0.8, 1.745] });
  // windscreen
  s.box(c, 1.44, 0.05, 0.05, { p: [0, 1.62, 0.34], r: [-0.16, 0, 0] }).box(c, 1.44, 0.06, 0.05, { p: [0, 1.08, 0.44] }).box(['glass', '#a8cdb8'], 1.34, 0.5, 0.012, { p: [0, 1.35, 0.39], r: [-0.18, 0, 0] });
  for (const x of [-0.7, 0, 0.7]) strut(s, c, [x, 1.06, 0.44], [x, 1.63, 0.34], 0.05);
  s.torus(dark, 0.18, 0.018, { p: [0.32, 1.12, 0.2], r: [-0.6, 0, 0] }, 6.283, 16).pipe(dark, [[0.32, 1.1, 0.2], [0.32, 0.9, 0.45]], 0.02, 3, 6);
  // roll bar, gun mount, spare, jerry can, shovel
  s.pipe(d, [[-0.68, 0.95, -0.7], [-0.66, 1.6, -0.75], [-0.5, 1.72, -0.76], [0.5, 1.72, -0.76], [0.66, 1.6, -0.75], [0.68, 0.95, -0.7]], 0.03, 26, 8);
  spare(s, rim); s.rbox(['paint', '#4c612b'], 0.32, 0.42, 0.14, 0.03, { p: [0.55, 0.78, -1.77] }).box(d, 0.2, 0.03, 0.03, { p: [0.55, 1.02, -1.77] });
  strut(s, ['wood', '#a8743d'], [0.775, 0.74, 0.3], [0.775, 0.74, -0.75], 0.03); s.box(dark, 0.02, 0.16, 0.24, { p: [0.78, 0.74, 0.42] });
  for (const k of [1, -1]) s.sign('\u2605', 0.34, 0.34, { bg: 'transparent', fg: '#f4f1e2' }, { p: [k * 0.587, 0.85, 1.05], r: [0, (k * Math.PI) / 2, 0] });
  s.sign('\u2605', 0.6, 0.6, { bg: 'transparent', fg: '#f4f1e2' }, { p: [0, 1.082, 1.1], r: [-Math.PI / 2 + 0.03, 0, 0] });
  return s.build();
}
