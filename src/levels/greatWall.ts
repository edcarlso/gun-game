import * as THREE from 'three';
import type { LevelBuilder, LevelDef, Prop, V3, WorldApi } from '../core/types';
import type { PropId } from '../core/catalog';
import type { SignStyle } from '../core/mats';
import { getProp } from '../props';
import { ALL, BRICK, CAP, IRON, rehearseWall, ROPE, RED, TIMBER, TIMBER2, walkway } from '../props/venues/wall-kit';
import { basket } from '../props/venues/wall';
import { along, LINE } from '../props/venues/wall-ride';
import { LANDING } from '../props/venues/wall-war';
import { Stage, type PutOpts } from './kit';
import { beyond, farTop, hills, masonry, teeth } from './wall-stone';

const HALF = Math.PI / 2, PAPER: SignStyle = { bg: '#fff6e0', fg: '#b3261c', border: '#b3261c' }, PLAIN: SignStyle = { bg: '#fff6e0', fg: '#2b2926', border: '#2b2926' }, WARN: SignStyle = { bg: '#ffd23f', fg: '#1b1a1c', border: '#1b1a1c' };
/** On the walkway, whatever its height is there. Fixed things on a slope go in a little so that no edge hangs in the air. */
function on(st: Stage, id: PropId, x: number, z: number, o: PutOpts = {}) { const d = getProp(id), y = walkway(x, z), e = 0.3, slope = Math.abs(walkway(x + e, z) - walkway(x - e, z)) + Math.abs(walkway(x, z + e) - walkway(x, z - e)); return st.root.put(id, x, y - (d.fixed && slope > 0.01 && slope < 1 ? Math.min(0.06, slope * 0.25) : 0), z, o); }
/** A board on two legs. */
function board(st: Stage, text: string, x: number, z: number, ry: number, w: number, h: number, style = PLAIN, up = 1, name = 'Public Information') {
  st.at(x, walkway(x, z), z, ry).breaks({ name, hp: 65, value: 25, bits: 4 }, (f) => f.art((s) => { s.box(TIMBER, w + 0.1, h + 0.1, 0.05, { p: [0, up + h / 2, -0.03] }); for (const k of [-1, 1]) s.box(TIMBER2, 0.08, up + h, 0.08, { p: [k * w * 0.36, (up + h) / 2, -0.08] }); s.sign(text, w, h, style, { p: [0, up + h / 2, 0] }); }).solid(w, up + h, 0.14, 0, 0, -0.05, 'wood'));
}

/** Fire baskets on their brick drums. The drum is the wall's, the wood in the basket is yours. */
function beacons(st: Stage) {
  const B = [[-4.5, 8.4, -24.5], [41, 9, -13], [35, 15.2, -71]] as const;
  st.root.art((s) => { for (const [x, y, z] of B) { s.cyl(['matte', BRICK], 0.92, 1, 0.9, { p: [x, y + 0.45, z] }, 'y', 12).cyl(['matte', CAP], 1.02, 1.02, 0.12, { p: [x, y + 0.94, z] }, 'y', 12); } });
  B.forEach(([x, y, z], i) => { st.root.solidCyl(1, 1, x, y, z); const wood: Prop[] = []; st.root.breaks({ name: 'Basket Case', mat: 'metal', hp: 100, value: 40, until: wood }, (f) => { f.art((s) => basket(s, x, y + 1, z)); f.solidCyl(0.62 /* behind the logs, so that nothing meant for them stops in it */, 1.1, x, y + 1.02, z, 'metal'); }); wood[0] = st.b.spawn('wall_beacon', [x, y + 1.03, z], { variant: 0 /* left out it is a coin toss, and the other one does not break */, state: { n: i + 1 } }); }); st.b.spawn('wall_cover', [35, 15.2, -71], { ry: 0.35 });
  // After the counting: nobody has to hit these to have wrecked the place.
  st.b.after(0, () => { for (let i = 0; i < 5; i++) st.b.spawn('wall_beacon', farTop(i), { variant: 1, scale: 1.6 + i * 0.25, state: { n: i + 4 } }); });
}
/** Lanterns on a cord from pole to pole. One name, one fuse, however many pieces. A pole takes its cords with it, and a cord what hangs on it. */
function lanterns(st: Stage, name: string, poles: readonly (readonly [number, number])[], per: readonly number[]) {
  const top = (x: number, z: number): V3 => { let y = -Infinity; for (const [a, b] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]] as const) y = Math.max(y, walkway(x + a, z + b)); return [x, y + 4.05, z]; }, cords: Prop[] = [], end = (l: readonly (Prop | undefined)[], w: WorldApi) => l.forEach((q) => { if (q?.alive) w.after(0.05, () => { if (q.alive) w.destroy(q, { source: 'chain' }); }); });
  poles.forEach(([x, z], i) => {
    const a = top(x, z); st.root.breaks({ name: 'Pole Position', hp: 40, value: 15, bits: 3, also: (_p, _h, w) => end([cords[i - 1], cords[i]], w) }, (f) => f.art((s) => s.box(TIMBER, 0.13, 5.2, 0.13, { p: [x, a[1] - 2.5, z] }).box(RED, 0.18, 0.22, 0.18, { p: [x, a[1] + 0.12, z] }).box(IRON, 0.3, 0.09, 0.3, { p: [x, a[1] - 2.9, z] }))); const q = poles[i + 1], n = per[i] ?? 0; if (!q || !n) return;
    const b = top(q[0], q[1]), at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.3 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; const lit: Prop[] = []; cords[i] = st.root.breaks({ name: 'Loose Thread', mat: 'fabric', hp: 10, value: 2, shy: true, soft: true, until: lit, also: (_p, _h, w) => end(lit, w) }, (f) => { f.art((s) => s.pipe(ROPE, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.014, 10, 3), false); st.collide('fabric', { k: 'ball', r: 0.03, p: at(0.5) }); });
    for (let k = 0; k < n; k++) { const p = at((k + 0.75) / (n + 0.5)); lit.push(st.b.spawn('wall_lantern', [p[0], p[1] - 0.84, p[2]], { variant: (i + k) % 3 === 1 ? 1 : 0, ry: k, state: { s: name } })); }
  });
}
function stall(st: Stage, v: number, x: number, z: number, ry: number, stock: (f: ReturnType<Stage['at']>, y: number) => void) { const f = st.at(x, walkway(x, z), z, ry); f.put('wall_awning', 0, 0, 0, { v }); f.put('stall_counter', 0, 0, 0.32, { s: 0.85 }); stock(f, 0.768); }

function terrace(st: Stage) {
  for (const x of [-2, 0, 2]) on(st, 'wall_turnstile', x, 10);
  stall(st, 6, -7.6, 11.3, 0.35, (f, y) => { f.put('vase_small', -1.1, y, 0.4, { v: 1 }); f.put('cardboard_box', 0.9, y, 0.3); f.put('cardboard_box', 0.3, 0, -0.5); });
  stall(st, 4, -9.4, 16.6, HALF, (f, y) => { f.row([['plate', 0], ['plate', 1], ['plate', 2]], 9, -1.35, 1.35, y, 0.12); f.row([['teacup', 0], ['teapot', 1], ['teacup', 2]], 5, -1.3, 1.3, y, 0.48); });
  stall(st, 0, -9.4, 21.6, HALF, (f, y) => { f.row([['vase_small', 0], ['vase_small', 2], ['teapot', 3], ['vase_small', 4]], 8, -1.3, 1.3, y, 0.42); f.put('plush_bin', 0, 0, -0.6, { ry: 0.1 }); });
  stall(st, 1, 9.4, 16.6, -HALF, (f, y) => { f.row([['cardboard_box', 0], ['vase_small', 3]], 5, -1.2, 1.2, y, 0.35); }); on(st, 'wall_chunks', 6.4, 13.6, { ry: -0.9 });
  stall(st, 3, 9.4, 21.6, -HALF, (f, y) => { f.row([['cardboard_box', 1], ['cardboard_box', 0]], 4, -1.1, 1.1, y, 0.35, { spin: 0.4 }); f.put('cardboard_box', -0.8, 0, -0.6); }); on(st, 'crate_wood', 7, 24.4, { ry: -0.5 });
  on(st, 'atm', -4.4, 27, { ry: Math.PI }); on(st, 'vending_machine', -6, 26.95, { ry: Math.PI }); on(st, 'vending_machine', -7.2, 26.95, { ry: Math.PI, v: 1 }); on(st, 'city_bench', 3.4, 26.8, { ry: Math.PI }); on(st, 'city_bench', 5.8, 26.8, { ry: Math.PI }); on(st, 'trash_can', 1.8, 26.9); on(st, 'trash_can', -10.9, 13.9); on(st, 'cafe_table', -5.4, 19.2, { v: 1 }); on(st, 'cafe_table', 5.6, 18.2, { v: 2, ry: 0.5 });
  board(st, 'YOU ARE HERE.\nSO IS EVERYONE ELSE.', 4.7, 9.1, -0.25, 1.7, 0.7); board(st, 'NO REFUNDS BEYOND THIS POINT.\nNO REFUNDS BEFORE IT.', -4.9, 9, 0.3, 2, 0.62, WARN);
  // the name of the place, along the parapet where the hills leave room for it
  st.root.breaks({ name: 'Not Visible From Space', hp: 140, value: 80, bits: 4 }, (f) => f.art((s) => { for (const x of [-1.65, 1.65]) s.box(TIMBER2, 3.3, 1.3, 0.1, { p: [7.9 + x, 5.75, 8.2] }); s.box(RED, 6.8, 0.1, 0.16, { p: [7.9, 6.44, 8.2] }).box(RED, 6.8, 0.1, 0.16, { p: [7.9, 5.12, 8.2] }).sign('THE GREAT WALL', 6.4, 0.78, { bg: '#7c1f17', fg: '#ffd27a' }, { p: [7.9, 5.95, 8.26] }).sign('VISIBLE FROM SPACE*      *IT IS NOT', 6.4, 0.36, { bg: '#fff6e0', fg: '#7c1f17' }, { p: [7.9, 5.36, 8.26] }); }));
  // bottom station
  const [a] = LINE; st.root.art((s) => s.cyl(IRON, 0.16, 0.24, a[1] - 4, { p: [a[0], 4 + (a[1] - 4) / 2, a[2]] }, 'y', 10).box(['paint', '#f4b81f'], 0.7, 0.5, 0.7, { p: [a[0], 4.25, a[2]] }).cyl(['paint', '#f4b81f'], 0.5, 0.5, 0.12, { p: [a[0], a[1], a[2]] }, 'x', 14)); st.root.breaks({ name: 'Mind the Gap', hp: 30, value: 20 }, (f) => f.art((s) => s.box(TIMBER, 1.5, 0.5, 0.05, { p: [a[0], 7, a[2] + 0.22] }).sign('CABLE CAR\nTOP STATION ONLY', 1.44, 0.44, PLAIN, { p: [a[0], 7, a[2] + 0.25] }))); st.root.solid(0.7, 0.5, 0.7, a[0], 4, a[2], 'metal').solidCyl(0.22, a[1] - 4, a[0], 4, a[2], 'metal');
}
/** Behind him: where the money is. */
function shop(st: Stage) {
  const f = st.at(0, 4, 31.2), W = 20; f.art((s) => {
    s.box(['matte', '#e6dcc6'], W, 6, 5, { p: [0, 0.6, 0] }).box(TIMBER, W + 0.2, 0.3, 5.2, { p: [0, 0.9, 0] }).box(TIMBER, W + 0.2, 0.26, 5.2, { p: [0, 3.5, 0] }); for (let i = 0; i < 6; i++) { const x = -8.6 + i * 3.44; s.box(TIMBER2, 0.3, 4, 0.2, { p: [x, 1.6, -2.55] }); if (i < 5) s.box(['matte', '#33424a'], 2.2, 1.7, 0.08, { p: [x + 1.72, 2.2, -2.53] }).box(TIMBER, 2.4, 0.12, 0.14, { p: [x + 1.72, 1.32, -2.56] }).box(TIMBER, 0.08, 1.7, 0.12, { p: [x + 1.72, 2.2, -2.56] }); }
    s.profile(['paint', '#3f6f66'], [[-3.9, 3.65], [3.9, 3.65], [3.5, 3.95], [0.35, 5.7], [-0.35, 5.7], [-3.5, 3.95]], W + 1.6).box(['paint', '#2f544d'], W + 2, 0.26, 0.4, { p: [0, 5.75, 0] }); for (const x of [-1, 1]) for (let i = 0; i < 9; i++) s.box(['paint', '#4d8278'], 0.12, 0.1, 3.7, { p: [x * (0.6 + i * 1.22), 4.86, -1.95], r: [-0.507, 0, 0] });
    s.box(['matte', '#7c1f17'], 8.4, 0.95, 0.12, { p: [0, 4.05, -3.72] }).sign('GIFT SHOP. EST. BEFORE THE WALL.', 8.1, 0.72, { bg: '#7c1f17', fg: '#ffd27a', border: '#ffd27a' }, { p: [0, 4.05, -3.79], r: [0, Math.PI, 0] });
  }); f.solid(W, 9, 5, 0, -3, 0);
}
function runA(st: Stage) {
  lanterns(st, 'a', [[-3.62, 6.2], [3.62, 2.7], [-3.62, -0.8], [3.62, -4.3], [-3.62, -7.8], [3.62, -11.3]], [3, 2, 2, 2, 3]); on(st, 'wall_scope', -2.55, 1.2, { ry: -1.9 }); on(st, 'wall_scope', 2.55, -6.2, { ry: 2 });
  for (const [x, z] of [[1.6, 4.8], [2.6, 4.2], [2.2, 3.2]] as const) on(st, 'traffic_cone', x, z); board(st, 'WET WALL', 2.5, 5, -0.5, 0.9, 0.42, WARN, 0.55); on(st, 'city_bench', -2.7, -4.4, { ry: HALF }); board(st, 'PLEASE DO NOT LEAN ON THE HISTORY.\nIT IS PLASTER.', -2.75, -9.6, 0.9, 1.7, 0.5);
}
function towerOne(st: Stage) {
  stall(st, 2, 4.4, -25.9, 0, (f, y) => { f.row([['teapot', 0], ['vase_small', 1], ['teapot', 2], ['vase_small', 4]], 6, -1.3, 1.3, y, 0.42); }); on(st, 'cafe_table', 0.6, -24.6, { v: 0 }); on(st, 'cafe_table', 6, -21.6, { v: 1 }); on(st, 'cafe_table', -3.4, -18.4, { v: 2 });
  for (const [x, z, v] of [[3.6, -13.4, 0], [4.15, -13.25, 1]] as const) on(st, 'firework_box', x, z, { v }); on(st, 'wall_kites', 6.2, -14.4, { ry: -0.9 }); on(st, 'trash_can', -7, -13);
  // It says so on the ground, and it has never been used.
  const [x, y, z] = LANDING, f = st.at(x, y + 0.012, z); f.art((s) => { s.geo(['paint', '#e2301f'], new THREE.RingGeometry(1.75, 2, 28).rotateX(-HALF)).geo(['paint', '#f6f2e8'], new THREE.RingGeometry(1.15, 1.75, 28).rotateX(-HALF)).geo(['paint', '#e2301f'], new THREE.RingGeometry(0.9, 1.15, 24).rotateX(-HALF)); }, false); f.sign('LANDING AREA', 2.6, 0.5, 0, 0.02, 0, { dull: true, bg: '#f6f2e8', fg: '#b3261c' }); st.root.art((s) => s.sign('LANDING AREA', 2.8, 0.56, { bg: '#f6f2e8', fg: '#b3261c' }, { p: [x, y + 0.03, z + 2.5], r: [-HALF, 0, 0] }), false);
  on(st, 'wall_rockets', -3.1, -26, { ry: Math.atan2(18 + 3.1, -16.8 + 26), state: { up: -0.03 } }); on(st, 'wall_scope', -6.6, -22.4, { ry: -1.87 }); board(st, 'WALL INSURANCE.\nCOVERS ONE SIDE.', -0.6, -14, 0.25, 1.7, 0.62);
}
function runB(st: Stage) {
  lanterns(st, 'b', [[9.4, -14.88], [12.4, -22.12], [15.2, -14.88]], [3, 3]); lanterns(st, 'b', [[20.6, -14.88], [23.6, -22.12], [26.6, -14.88]], [3, 3]);
  on(st, 'firework_crate', 18, -20.6); on(st, 'firework_box', 16.6, -20.9, { v: 1 }); on(st, 'wall_chunks', 13.2, -20.7, { ry: 0.05 }); on(st, 'city_bench', 11, -16.1, { ry: Math.PI }); on(st, 'city_bench', 22.4, -20.9); on(st, 'trash_can', 24.2, -20.9); on(st, 'wall_scope', 20.6, -16.2, { ry: 0.3 });
}
function platform(st: Stage) {
  on(st, 'wall_treb', 36, -19, { ry: -HALF });
  for (const [x, aim] of [[29.7, [9.4, 20.5, -52]], [31.6, [28, 16.8, -61]], [40.1, [35, 17.1, -71]], [42.1, [41.4, 15.6, -70]]] as const) { const v = new THREE.Vector3(...aim); on(st, 'wall_cannon', x, -26, { ry: Math.atan2(aim[0] - x, aim[2] + 26), state: { aim: v } }); }
  on(st, 'wall_rockets', 42.2, -22.4, { ry: Math.atan2(38.4 - 42.2, -50 + 22.4), state: { up: 0.13 } }); on(st, 'firework_crate', 30, -12); for (const [x, v] of [[29.3, 0], [30.1, 3]] as const) on(st, 'firework_box', x, -14 + (v % 2) * 0.35, { v });
  for (const [x, z, r] of [[31.6, -21, HALF], [31.6, -17.6, HALF]] as const) on(st, 'barricade', x, z, { ry: r, s: 0.8 }); on(st, 'crate_wood', 36.6, -11.4); on(st, 'crate_wood', 37.4, -11.5, { v: 1 }); st.root.put('crate_wood', 36.95, 9 + 0.62, -11.45, { v: 2 }); on(st, 'traffic_cone', 40.6, -17); on(st, 'traffic_cone', 40.6, -20.6); on(st, 'wall_scope', 33, -11.2, { ry: 0.2 });
}
function runC(st: Stage) {
  lanterns(st, 'c', [[31.88, -31], [39.12, -36.2], [31.88, -41.4], [39.12, -46.6], [31.88, -51.8], [39.12, -56.6]], [3, 2, 2, 2, 3]); on(st, 'wall_kites', 37.6, -40, { ry: -HALF }); on(st, 'wall_scope', 33.3, -34, { ry: Math.PI * 1.35 }); on(st, 'wall_scope', 33.3, -48, { ry: Math.PI * 1.35 }); on(st, 'city_bench', 37.9, -50, { ry: -HALF }); on(st, 'trash_can', 37.9, -51.6); on(st, 'wall_chunks', 37.6, -33, { ry: -HALF });
  board(st, 'NEARLY THERE.', 33.1, -44, 0.6, 1.1, 0.4, PAPER); board(st, 'THIS SIGN IS LOAD-BEARING.', 33.1, -55, 0.6, 1.3, 0.4, PAPER, 1, 'Load-Bearing Sign');
}
function top(st: Stage) {
  on(st, 'wall_wheel', 28.6, -61, { ry: 0.12 }); on(st, 'wall_kites', 42.3, -61.6, { ry: -0.9 }); on(st, 'firework_crate', 39.6, -59.8, { ry: 0.2 }); on(st, 'firework_box', 29.6, -74, { v: 2 }); on(st, 'firework_box', 27.6, -72, { v: 3 });
  const o = st.at(42, 14, -70, -HALF); o.put('wall_awning', 0, 0, 0, { v: 5 }); o.put('table', 0, 0, 0.35, { s: 1.15 }); o.put('safe', -1.15, 0, -0.45, { ry: 0.1 }); o.put('printer', 0.2, 0.87, 0.35); o.put('cardboard_box', 1.15, 0, -0.4); on(st, 'vase_giant', 41, -73.6); on(st, 'atm', 32.4, -59.4, { ry: 0.3 }); on(st, 'cafe_table', 28.6, -67.6, { v: 1 });
  board(st, 'THE TOP.\nTHE BOTTOM IS THE OTHER WAY.', 30.7, -64.6, 0.5, 1.9, 0.6);
}
function valley(st: Stage) {
  const y = 0.62; st.root.art((s) => { s.box(['matte', '#55585c'], 8.2, 0.7, 21, { p: [21.5, y - 0.35, -38.3] }); for (let i = 0; i < 6; i++) s.box(['paint', '#e8e2d0'], 0.12, 0.02, 4.2, { p: [18.6 + i * 1.3, y + 0.005, -46] }); }, false); st.root.solid(8.2, 0.7, 21, 21.5, y - 0.7, -38.3); const f = st.at(0, y, 0); f.put('city_bus', 20.8, 0, -32, { ry: HALF * 0.9 }); f.put('city_bus', 23.2, 0, -42.3, { ry: 0.12 });
  for (const [x, z] of [[18.4, -36.4], [19.5, -36.2], [18.8, -37.5]] as const) f.put('crate_wood', x, 0, z); f.put('crate_wood', 18.95, 0.63, -36.35, { v: 1 }); for (const [x, z] of [[24.6, -35.6], [24.6, -37], [18.3, -40.4]] as const) f.put('traffic_cone', x, 0, z); f.sign('COACHES.\nCOLLECT YOUR PARTY OR WE WILL.', 2.6, 0.7, 25.2, 1.5, -39.5, WARN, false, -HALF);
  [0.2, 0.437, 0.6, 0.86, 0.95].forEach((t, i) => { const p = along(t); st.b.spawn('wall_cabin', [p.x, p.y, p.z], { variant: i, ry: Math.atan2(18, -71) + HALF, state: { t } }); }); st.b.spawn('wall_balloon', [9.4, 23.4, -52], { ry: 0.45 });
}

export const greatWall: LevelDef = {
  id: 'great_wall', name: 'The Great Wall', blurb: 'A full-size replica section. The gift shop is original.', space: 'outdoor', accent: '#e8563a',
  poster: 'radial-gradient(ellipse 40% 12% at 20% 100%, #4d6c3c 0 98%, transparent), radial-gradient(ellipse 46% 10% at 76% 100%, #3f6540 0 98%, transparent), radial-gradient(ellipse 4% 9% at 72% 17%, #fff6c0 0 25%, #ffb02e 60%, #ff5a1a 88%, transparent), radial-gradient(circle at 76% 6%, rgba(226,69,47,.75) 0 4%, transparent 9%), radial-gradient(circle at 73% 11%, rgba(226,69,47,.8) 0 3%, transparent 7%), radial-gradient(ellipse 5.5% 9% at 24% 24%, #f6f0e2 0 30%, #d8402c 32% 96%, transparent), linear-gradient(#8a5d38, #6f4829) 23.4% 36.1%/2.4% 3% no-repeat, repeating-linear-gradient(90deg, #e4dcc8 0 14.29%, transparent 14.29% 28.57%) 79.7% 25.3%/26% 5% no-repeat, linear-gradient(#e9e2d0, #cbc2ac) 79.7% 29.5%/26% 3% no-repeat, linear-gradient(#2a2724, #2a2724) 66.0% 42.9%/3% 9% no-repeat, linear-gradient(#2a2724, #2a2724) 72.7% 42.9%/3% 9% no-repeat, linear-gradient(#2a2724, #2a2724) 79.4% 42.9%/3% 9% no-repeat, linear-gradient(#b3aa95, #8d8472) 78.6% 100%/23% 69% no-repeat, repeating-linear-gradient(90deg, #e4dcc8 0 20.00%, transparent 20.00% 40.00%) 54.9% 48.8%/12.6% 3.6% no-repeat, linear-gradient(#b7ae99, #8a8170) 54.9% 100.0%/12.6% 49.6% no-repeat, repeating-linear-gradient(90deg, #e4dcc8 0 20.00%, transparent 20.00% 40.00%) 40.6% 57.1%/12.6% 3.6% no-repeat, linear-gradient(#aca38e, #7f7766) 40.6% 100.0%/12.6% 41.6% no-repeat, repeating-linear-gradient(90deg, #e4dcc8 0 20.00%, transparent 20.00% 40.00%) 26.3% 65.4%/12.6% 3.6% no-repeat, linear-gradient(#b7ae99, #8a8170) 26.3% 100.0%/12.6% 33.6% no-repeat, repeating-linear-gradient(90deg, #e4dcc8 0 20.00%, transparent 20.00% 40.00%) 12.0% 73.7%/12.6% 3.6% no-repeat, linear-gradient(#aca38e, #7f7766) 12.0% 100.0%/12.6% 25.6% no-repeat, repeating-linear-gradient(90deg, #e4dcc8 0 20.00%, transparent 20.00% 40.00%) 0.0% 82.0%/10.6% 3.6% no-repeat, linear-gradient(#b7ae99, #8a8170) 0.0% 100.0%/10.6% 17.6% no-repeat, repeating-linear-gradient(90deg, #d8cfba 0 14.29%, transparent 14.29% 28.57%) 100.0% 62.2%/16.6% 3.6% no-repeat, linear-gradient(#a39a85, #7f7766) 100.0% 100.0%/16.6% 36.6% no-repeat, radial-gradient(ellipse 60% 34% at 80% 100%, #6f8a4a 0 98%, transparent), radial-gradient(ellipse 60% 40% at 18% 100%, #87985a 0 98%, transparent), radial-gradient(ellipse 70% 52% at 60% 100%, #9db09a 0 98%, transparent), linear-gradient(#3f86cc 0%, #a9cfe6 34%, #ffe6bc 62%, #ffe6bc 100%)',
  sky: { top: 0x2f74c4, horizon: 0xf6dcb4, ground: 0x5e6a4a, sun: [-0.55, 0.5, 0.35], sunColor: 0xffe2b0, sunIntensity: 3, ambient: 0xd2e0f4, ambientIntensity: 1.3, fog: { color: 0xd3d9da, near: 90, far: 480 } },
  spawn: { p: [0, 4, 24], yaw: 0 }, bounds: { min: [-14, 0, -78], max: [46, 40, 30] }, climb: (x, z) => walkway(x, z) + 0.6, decks: ALL.map(({ x, z }) => ({ x, z })),
  build(b: LevelBuilder) {
    const st = new Stage(b, 88); st.shadowMin = 0.5; masonry(st); hills(st); beyond(st); beacons(st); terrace(st); shop(st); runA(st); towerOne(st); runB(st); platform(st); runC(st); top(st); valley(st);
    // Teeth, except where a gun looks out or a nest of rockets would only shave itself.
    for (const [x, y, z, ry] of teeth()) { if (z < -27.5 && z > -28 && x > 28.8 && (x < 32.6 || (x > 39 && x < 43))) continue; if (Math.abs(x + 1.25) < 0.1 && z < -23.6) continue; if (z > 27) continue; if (Math.abs(z - 8.25) < 0.1 && x > 4) continue; b.spawn('wall_merlon', [x, y - (Math.abs((y - 1.05) % 1) > 0.01 ? 0.05 : 0), z], { ry }); }
    st.finish(); rehearseWall((['wall_beacon', 'wall_cover', 'wall_chunks', 'wall_scope', 'wall_turnstile', 'wall_awning', 'wall_treb', 'wall_cannon', 'wall_rockets', 'wall_wheel', 'wall_balloon'] as const).map(getProp));
  },
};
