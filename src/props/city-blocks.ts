import * as THREE from 'three';
import type { Frame, Stage } from '../levels/kit';
import type { Surf } from '../core/sculpt';
import { city, x, type City } from './city-art';

/** Buildings: a floor is 3.6 m, a window every 2.5 m, the shops are under all of it. Low windows are props, the rest are painted. */
export const UP = 4.4, FLOOR = 3.6, BAY = 2.5;
/** Pictures in a frame. All of them in the whole level end up in one draw call. */
export function pics(f: Frame, fn: (s: City) => void) { const s = city(); fn(s); f.st.bake(s.build(), new THREE.Matrix4().makeRotationY(f.ry).setPosition(f.x, f.y, f.z), false); return f; }

/** `cols` x `rows` painted windows, bottom left at (x0, y0). */
function painted(f: Frame, tile: 'wall' | 'glass', cols: number, rows: number, y0: number, tint: string) {
  pics(f, (s) => { for (let i = 0; i < cols; i += 4) for (let j = 0; j < rows; j += 4) { const c = Math.min(4, cols - i), r = Math.min(4, rows - j), g = new THREE.PlaneGeometry(c * BAY, r * FLOOR), uv = g.attributes.uv!; for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * c) / 4, (uv.getY(k) * r) / 4); s.paint(tile, g, { p: [(i + c / 2 - cols / 2) * BAY, y0 + (j + r / 2) * FLOOR, 0.02] }, false, tint); } });
}
export interface Face { w: number; h: number; wall: string; trim: string; /** Floors with windows that break. */ real: number; glass?: boolean; fins?: boolean; escape?: boolean; ac?: number; curtains?: number }
/** Everything above the shops on one side of a building. Frame: middle of the wall at pavement height, facing out. */
export function face(f: Frame, o: Face) {
  const { st } = f, cols = Math.floor((o.w - 0.4) / BAY), rows = Math.floor((o.h - UP - 0.5) / FLOOR), trim: Surf = ['matte', o.trim], real = Math.min(rows, o.real), dark = new THREE.Color(o.wall).multiplyScalar(0.72).getHex();
  f.art((s) => {
    s.box(trim, o.w + 0.5, 0.34, 0.42, { p: [0, o.h - 0.1, 0.12] }).box(trim, o.w + 0.24, 0.2, 0.24, { p: [0, o.h - 0.42, 0.08] }).box(trim, o.w + 0.2, 0.24, 0.3, { p: [0, 4.28, 0.1] }); if (rows > 3) s.box(trim, o.w + 0.1, 0.16, 0.2, { p: [0, UP + real * FLOOR - 0.02, 0.06] });
    if (o.fins) for (let i = 0; i <= cols; i++) s.box(trim, 0.34, o.h - UP, 0.26, { p: [(i - cols / 2) * BAY, UP + (o.h - UP) / 2, 0.1] });
    for (let j = 0; j < real; j++) for (let i = 0; i < cols; i++) { const X = (i + 0.5 - cols / 2) * BAY, y = UP + j * FLOOR + 0.9; s.geo(['matte', st.rng() < 0.2 ? '#6b5236' : '#1d2028'], new THREE.PlaneGeometry(1.4, 1.8), { p: [X, y + 0.9, 0.012] }).box(trim, 1.7, 0.12, 0.2, { p: [X, y - 0.06, 0.1] }); if (!o.fins) s.geo(['matte', dark], new THREE.PlaneGeometry(1.7, 0.26), { p: [X, y + 1.95, 0.012] }); }
  });
  for (let j = 0; j < real; j++) for (let i = 0; i < cols; i++) { const X = (i + 0.5 - cols / 2) * BAY, y = UP + j * FLOOR + 0.9; f.put(x('city_window'), X, y, 0.01, { v: st.rng() < (o.curtains ?? 0.35) ? 1 + Math.floor(st.rng() * 2) : 0 }); if (st.rng() < (o.ac ?? 0)) f.put(x('window_ac'), X + 0.3, y + 0.01, 0.05); }
  if (rows > real) painted(f, o.glass ? 'glass' : 'wall', cols, rows - real, UP + real * FLOOR, o.glass ? '#ffffff' : o.wall);
  if (o.escape) escape(f, Math.min(rows, 5));
}
/** Iron stairs down the front, the way films like them. A landing at a time, with the stairs up from it. */
function escape(f: Frame, n: number) {
  const I: Surf = ['gunmetal', '#2b2f33']; for (let j = 0; j < n; j++) f.breaks({ name: 'Plan B', mat: 'metal', hp: 120, value: 25, bits: 5, mass: 150, bursts: [['sparks', 16], ['dust', 8]] }, (f) => { const d = j % 2 ? 1 : -1; f.art((s) => {
    { const y = UP + j * FLOOR + 0.62; s.box(I, 4.6, 0.07, 1, { p: [0, y, 0.7] }).box(I, 4.6, 0.05, 0.05, { p: [0, y + 0.95, 1.18] }).box(I, 4.6, 0.04, 0.04, { p: [0, y + 0.5, 1.18] }); for (let i = 0; i <= 4; i++) s.box(I, 0.04, 0.95, 0.04, { p: [-2.28 + i * 1.14, y + 0.47, 1.18] }); for (const k of [-2.28, 2.28]) s.box(I, 0.04, 0.05, 1, { p: [k, y + 0.95, 0.7] }); if (j < n - 1) { const len = Math.hypot(3, FLOOR); for (const z of [0.55, 0.95]) s.box(I, 0.06, len, 0.1, { p: [0, y + FLOOR / 2, z], r: [0, 0, -d * Math.atan2(3, FLOOR)] }); for (let q = 1; q < 9; q++) s.box(I, 0.26, 0.04, 0.42, { p: [d * (-1.5 + q / 3), y + (q * FLOOR) / 9, 0.75] }); } }
    if (!j) for (const k of [-0.2, 0.2]) s.box(I, 0.05, 1.7, 0.05, { p: [k + 1.7, UP - 0.25, 0.95] });
  }); const y = UP + j * FLOOR + 0.58; f.solid(4.6, 0.09, 1, 0, y, 0.7, 'metal'); for (const k of [0.5, 0.95]) f.block(4.6, 0.07, 0.07, 0, y + k, 1.18, 'metal'); if (j < n - 1) for (let q = 1; q < 9; q++) f.st.collide('metal', { k: 'ball', r: 0.2, p: f.w(d * (-1.5 + q / 3), y + 0.04 + (q * FLOOR) / 9, 0.75) }); });
}

export type Goods = (f: Frame, side: -1 | 1) => void;
/** Two shops with real windows, real doors and things in them. Frame as for face(); the wall is 13 m wide and the niche 1.3 m deep. */
export function shops(f: Frame, a: readonly [number, Goods], b: readonly [number, Goods], trim: string) {
  const T: Surf = ['paint', trim]; [a, b].forEach(([v, goods], i) => {
    const g = f.at(i ? 2.6 : -2.6, 0, 0), wall: Surf = ['matte', ['#c9a27a', '#a9bfb4', '#d0b8a8', '#b9b4c8'][v % 4]!];
    g.art((s) => { s.box(wall, 5, 3.2, 0.06, { p: [0, 1.6, -1.26] }).box(['matte', '#7d5b3f'], 1, 0.02, 1.2, { p: [0, 0.01, -0.65] }); }); g.breaks({ name: 'Dimmer', mat: 'glass', hp: 10, value: 5, throws: { tube: { shards: 14 } }, bursts: [['sparks', 10]] }, (g) => g.art((s) => s.bit('tube').box(['glow', '#ffe3ac'], 3.6, 0.04, 0.1, { p: [0, 3.14, -0.7] })));
    for (const k of [-1, 1]) g.box(T, 2, 0.34, 1.24, k * 1.5, 0, -0.62, { mat: 'wood' });
    g.box(T, 5, 0.4, 0.2, 0, 2.78, -0.1, { mat: 'wood' }).box(T, 1.02, 0.56, 0.1, 0, 2.22, -0.1, { mat: 'wood' }); for (const k of [-0.53, 0.53]) g.art((s) => s.box(T, 0.06, 2.8, 0.12, { p: [k, 1.4, -0.1] }));
    pics(g, (s) => s.pic('note', 0.62, 0.7, { p: [0, 1.52, -1.21] })); for (const k of [-1, 1] as const) { g.put('glass_pane', k * 1.5, 0.35, -0.1, { v: 1 }); g.put(x('shop_awning'), k * 1.3, 2.6, 0.02, { v: v % 4 }); goods(g.at(k * 1.5, 0.35, -0.68), k); }
    g.put('glass_door', 0, 0.015, -0.1); g.put(x('shop_sign'), 0, 3.24, 0.01, { v });
  });
  f.box(T, 0.2, 3.2, 1.3, 0, 0, -0.65, { mat: 'wood' });
}
/** There is a wall behind that door, so it can only come one way. */
const OUTWARD = Object.fromEntries([-1, 1].flatMap((q) => [0.55, 1.65].map((y) => [`${q}${y}`, { out: -0.9 - y * 0.5, up: 0.6 + y, spin: -2.6, mass: 14, sound: 'hit_wood' as const }])));
/** The back of a building: shutters, bills, windows you can reach. */
export function back(f: Frame, w: number, wall: string, solid: boolean) {
  const { st } = f; if (solid) f.box(['matte', wall], w, 4.16, 1.3, 0, 0, -0.65);
  f.art((s) => s.box(['matte', new THREE.Color(wall).multiplyScalar(0.62).getHex()], w, 0.5, 0.06, { p: [0, 0.25, 0.03] }), false);
  const n = Math.floor(w / 4.1); for (let i = 0; i < n; i++) { const X = (i + 0.5 - n / 2) * (w / n), k = Math.floor(st.rng() * 3); if (k === 0) pics(f, (s) => s.pic('shutter', 2.8, 2.8, { p: [X, 1.42, 0.03] })); else if (k === 1) { f.art((s) => { for (const q of [-0.85, 0.85]) s.geo(['matte', '#1d2028'], new THREE.PlaneGeometry(1.4, 1.8), { p: [X + q, 1.9, 0.012] }).box(['matte', '#cfc7b6'], 1.6, 0.12, 0.2, { p: [X + q, 0.94, 0.1] }); }); for (const q of [-0.85, 0.85]) f.put(x('city_window'), X + q, 1, 0.01, { v: Math.floor(st.rng() * 3) }); } else { const c: Surf = ['paint', st.pick(['#7a2a22', '#24506a', '#3a5a34'])]; f.breaks({ name: 'Decorative Entrance', hp: 40, value: 12, soft: true, throws: OUTWARD }, (f) => f.art((s) => { for (const q of [-1, 1]) for (const y of [0.55, 1.65]) s.bit(`${q}${y}`).box(c, 0.55, 1.1, 0.08, { p: [X - 0.8 + q * 0.275, y, 0.04] }); s.box(['chrome', '#ccc'], 0.05, 0.2, 0.05, { p: [X - 0.4, 1.1, 0.1] }); })); pics(f, (s) => { for (let q = 0; q < 3; q++) s.pic(`bill${(q + i) % 3}`, 0.62, 0.83, { p: [X + 0.3 + q * 0.68, 1.5 + (q % 2) * 0.12, 0.03], r: [0, 0, (q - 1) * 0.05] }); }); } if (st.rng() < 0.45) f.put(x('shop_awning'), X, 3, 0.04, { v: Math.floor(st.rng() * 4) }); }
}
/** Solid mass of a corner block: thin at street level so the shops fit, full width above. */
export function mass(st: Stage, X: number, Z: number, h: number, wall: string, roof: string) {
  const f = st.at(X, 0.15, Z); f.box(['matte', wall], 10.4, 4.2, 10.4, 0, 0, 0).box(['matte', wall], 13, h - 4.14, 13, 0, 4.14, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(['matte', wall], 1.3, 4.16, 1.3, a * 5.85, 0, b * 5.85);
  f.art((s) => { s.box(['matte', roof], 12.5, 0.06, 12.5, { p: [0, h + 0.02, 0] }); for (const k of [-1, 1]) s.box(['matte', wall], 13, 0.6, 0.3, { p: [0, h + 0.3, k * 6.35] }).box(['matte', wall], 0.3, 0.6, 12.4, { p: [k * 6.35, h + 0.3, 0] }); }); for (const k of [-1, 1]) f.solid(13, 0.6, 0.3, 0, h, k * 6.35).solid(0.3, 0.6, 12.4, k * 6.35, h, 0); return f;
}
