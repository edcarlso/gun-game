import * as THREE from 'three';
import type { LevelBuilder, LevelDef, SkyDef } from '../core/types';
import type { PropId } from '../core/catalog';
import type { Surf } from '../core/sculpt';
import { back, face, mass, pics, shops, type Goods } from '../props/city-blocks';
import { condemn } from '../props/city-fall';
import { Show } from '../props/city-saucer';
import { x, type CityExtra } from '../props/city-art';
import { SHELF_Y } from './scenery';
import { cracks, propBounds, speckle, Stage, type Frame, type PutOpts } from './kit';

/** Half a road, height of a kerb, where the blocks start and stop, and where the city is somebody else's problem. */
const R = 6, K = 0.15, IN = 11, OUT = 24, EDGE = 31, MID = (IN + OUT) / 2, PI = Math.PI;
const SKY: SkyDef = { top: 0x3a8ad6, horizon: 0xd9d2bd, ground: 0x6d6a66, sun: [0.5, 0.95, 0.45], sunColor: 0xffedcf, sunIntensity: 3.1, ambient: 0xcddcf5, ambientIntensity: 1.35, fog: { color: 0xc3cbd0, near: 55, far: 250 } };
const shows = new WeakMap<LevelBuilder, Show>();

// ───────── what the shops sell ─────────
const line = (...ids: (readonly [PropId, number?])[]): Goods => (f) => void f.fill(ids, 1.8, 0, 0, { depth: 0.8, clear: 2.2, pad: 0.1 });
const GOODS: Goods[] = [
  (f, k) => { if (k < 0) f.put('wedding_cake', 0, 0, 0, { s: 0.8 }); else line(['candy_jar'], ['gumball_machine'], ['candy_jar'], ['candy_jar'])(f, k); },
  line(['toilet'], ['toilet'], ['toilet']),
  (f) => { f.put('shelf', 0, 0, -0.2, { v: 1 }); f.fill([['vase_ming', 0], ['vase_ming', 1], ['teapot', 1], ['teapot', 2]], 1.8, 0, 0.3, { depth: 0.4 }); for (const y of [1, 2]) f.fill([['teapot', y], ['teacup', 1], ['plate', y], ['teacup', 2]], 1.4, SHELF_Y[y]!, -0.2, { clear: 0.4, depth: 0.32, max: 6 }); },
  (f, k) => { for (const X of [-0.5, 0.35]) { f.put('crate_wood', X, 0, 0, { v: 1 }); f.put('tv_old', X, 0.6004, 0, { v: (X > 0 ? 1 : 0) + (k + 1) / 2 }); } },
  line(['server_rack'], ['printer'], ['cardboard_box', 1]),
  line(['arcade', 1], ['arcade', 2]),
  line(['lava_lamp', 0], ['fish_tank', 1], ['lava_lamp', 1], ['balloon_dog', 2], ['lava_lamp', 2]),
  (f, k) => { if (k < 0) line(['jukebox'], ['lucky_cat', 1])(f, k); else line(['slot_machine'], ['tv_old', 2])(f, k); },
  line(['atm'], ['atm']),
  (f) => { for (const X of [-0.55, 0.05, 0.65]) for (let i = 0; i < 5; i++) f.put('pillow', X, i * 0.1405, 0, { v: (i + 1) % 3, gap: 0.0004 }); },
  line(['fruit_crate', 0], ['jar', 1], ['fruit_crate', 1], ['jar', 2], ['bottle_wine', 0], ['jug_glass']),
  (f, k) => { if (k < 0) f.put('piano', 0, 0, -0.04, { s: 0.58 }); else line(['cardboard_box', 0], ['lucky_cat', 0], ['cardboard_box', 2])(f, k); },
];

function build(b: LevelBuilder) {
  const st = new Stage(b, 1974), f = st.root; st.shadowMin = 0.5;
  /** On the pavement, with a soft shadow under it. */
  const put = (id: PropId | CityExtra, X: number, Z: number, o: PutOpts = {}, y = Math.abs(X) > R && Math.abs(Z) > R ? K : 0) => { const p = f.put(id as PropId, X, y, Z, o), s = propBounds(id as PropId, o.v ?? 0).size, thin = s.y > 2.4 && Math.min(s.x, s.z) < 1; if (y > 0) st.shade(X, Z, thin ? 0.16 : s.x * 0.42, thin ? 0.16 : s.z * 0.42, o.ry ?? 0); return p; };

  // ───────── ground ─────────
  const KERB: Surf = ['matte', '#b8b2a6'], WHITE: Surf = ['matte', '#d6d4cb'], AMBER: Surf = ['matte', '#d9a92e'];
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    f.solid(25.5, K, 25.5, a * 18.75, 0, c * 18.75); f.art((s) => s.box(KERB, 0.3, K + 0.012, 25.4, { p: [a * (R + 0.15), K / 2, c * 18.75] }).box(KERB, 25.4, K + 0.012, 0.3, { p: [a * 18.75, K / 2, c * (R + 0.15)] }), false);
    f.art((s) => { for (let i = 0; i < 6; i++) { const q = -4.9 + i * 1.96; if (a > 0) s.box(WHITE, 0.62, 0.02, 2.6, { p: [q, 0.012, c * 8.6] }); if (c > 0) s.box(WHITE, 2.6, 0.02, 0.62, { p: [a * 8.6, 0.012, q] }); } if (a > 0) { s.box(WHITE, 5.4, 0.02, 0.34, { p: [c * 3, 0.012, c * 10.6] }); for (let i = 0; i < 5; i++) for (const q of [-0.14, 0.14]) s.box(AMBER, 0.11, 0.02, 3, { p: [q, 0.012, c * (12.8 + i * 4)] }).box(AMBER, 3, 0.02, 0.11, { p: [c * (12.8 + i * 4), 0.012, q] }); s.box(WHITE, 0.34, 0.02, 5.4, { p: [c * 10.6, 0.012, -c * 3] }); } }, false);
  }
  // the roundabout, and what the city spent the money on
  f.art((s) => s.cyl(KERB, 3.35, 3.4, 0.62, { p: [0, 0.31, 0] }, 'y', 28).cyl(['matte', '#8d867a'], 3.44, 3.44, 0.1, { p: [0, 0.63, 0] }, 'y', 28).cyl(['matte', '#5f8a3c'], 3.12, 3.12, 0.1, { p: [0, 0.66, 0] }, 'y', 24)); f.solidCyl(3.4, 0.7, 0, 0, 0);
  for (let k = 0; k < 8; k++) f.breaks({ name: 'Do Not Pick', mat: 'fabric', burns: false, hp: 10, value: 4, soft: true, pitch: 1.2, bursts: [['soil', 8], ['confetti', 8]] }, (f) => { for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 1.6 + ((i * 7) % 10) * 0.14; if (Math.floor(((a % (2 * PI)) / (2 * PI)) * 8) !== k) continue; f.art((s) => s.ico(['matte', ['#e8568a', '#f0c23a', '#e8e4d8', '#4f8a3a'][i % 4]!], 0.13 + (i % 3) * 0.03, 0, { p: [Math.sin(a) * r, 0.78, Math.cos(a) * r], r: [i, i, 0] }), false); st.collide('fabric', { k: 'ball', r: 0.15, p: [Math.sin(a) * r, 0.78, Math.cos(a) * r] }); } });
  const donut = f.put(x('donut'), 0, 0.7, 0, { ry: 0.25 });

  // ───────── the four corners ─────────
  const fronts: Frame[] = []; type Pair = readonly [number, number]; const goods = ([a, c]: Pair) => [[a, GOODS[a]!], [c, GOODS[c]!]] as const, G = (X: number, Z: number, d: number) => st.at(X + Math.sin(d * PI / 2) * 6.5, K, Z + Math.cos(d * PI / 2) * 6.5, (d * PI) / 2);
  const corner = (X: number, Z: number, h: number, wall: string, trim: string, shop: string, street: Record<number, Pair>, o: Partial<Parameters<typeof face>[1]>) => {
    const roof = mass(st, X, Z, h, wall, '#77736c'); for (let d = 0; d < 4; d++) { const g = G(X, Z, d), s = street[d]; if (s) { shops(g, ...goods(s), shop); fronts.push(g); } else back(g, 10.4, wall, true); face(g, { w: 13, h, wall, trim, real: 4, ...o, escape: o.escape && !!s }); } return roof.at(0, h + 0.05, 0);
  };
  const nw = corner(-MID, -MID, 23, '#a5573f', '#d9c7a4', '#2a4a3c', { 0: [0, 5], 1: [6, 10] }, { escape: true, ac: 0.22 }), se = corner(MID, MID, 30.2, '#b9ab8c', '#e0d5bb', '#2b3550', { 2: [8, 3], 3: [1, 2] }, { fins: true, glass: true, curtains: 0.2 }), sw = corner(-MID, MID, 8.6, '#7f8f86', '#d8d2c0', '#6a2a3c', { 2: [9, 7], 1: [11, 4] }, {});
  nw.put('roof_tank', 1.8, 0, 2, { ry: PI / 4 }); nw.put(x('roof_unit'), -3, 0, 3.6); sw.put('billboard', 1.3, 0, -1.3, { v: 1, ry: 0.75 * PI }); sw.put(x('roof_unit'), -3.6, 0, 3.4); se.put(x('roof_unit'), 2, 0, -4.6);
  for (const [X, Z, d, v] of [[-IN, -IN - 0.4, 1, 0], [IN, IN + 0.4, 3, 1], [-IN - 0.4, IN, 2, 3], [IN + 0.4, IN, 2, 2]] as const) f.put(x('blade_sign'), X, 5.3, Z, { v, ry: v === 0 || v === 1 ? (d === 1 ? 0 : PI) : PI / 2 });
  f.put(x('city_banner'), 0, 6.3, 13.4);

  // ───────── all round the outside ─────────
  const ring = [['#94705a', 15.6, '#d8c8aa'], ['#8e979c', 19.2, '#cfd2cc'], ['#b0855a', 22.8, '#e0d0ac'], ['#6f7f94', 26.4, '#c8ccd0'], ['#a8685a', 19.2, '#dccbb0'], ['#c0b088', 26.4, '#e4dac0'], ['#7a8a78', 22.8, '#d4d4c0'], ['#9a8494', 30, '#d8ccd4']] as const;
  for (let d = 0; d < 4; d++) for (const k of [-1, 1]) {
    const [wall, h, trim] = ring[d * 2 + (k > 0 ? 1 : 0)]!, g = st.at(Math.sin(d * PI / 2) * -EDGE, K, Math.cos(d * PI / 2) * -EDGE, (d * PI) / 2).at(k * 18.5, 0, 0), w = d % 2 ? 25 : 35;
    g.box(['matte', wall], w, h, 10, d % 2 ? 0 : k * 5, 0, -5).art((s) => s.box(['matte', wall], w, 0.7, 0.4, { p: [d % 2 ? 0 : k * 5, h + 0.35, -0.2] })); face(g, { w: 25, h, wall, trim, real: 2, ac: d === 1 ? 0.16 : 0.05, fins: d === 2, curtains: 0.3 }); back(g, 24, wall, false); if (d === 0 || d === 2) g.at(0, h + 0.05, 0).put(x('roof_unit'), k * 6, 0, -4);
    // the side that shows from the street, and a street for it to show from
    const e = g.at(-k * 12.5, 0, -5, -k * PI / 2); pics(e, (s) => { const q = Math.min(4, Math.floor((h - 5) / 3.6)); s.pic('wall', 10, q * 3.6 * (4 / 4), { p: [0, 4.4 + q * 1.8, 0.02] }, false, wall).pic(`bill${d % 3}`, 0.9, 1.2, { p: [2, 1.6, 0.02] }); });
    for (let i = 0; i < 3; i++) { const far = ring[(d * 2 + i * 3 + (k > 0 ? 2 : 5)) % 8]!, H = 14 + ((i * 7 + d * 5 + (k > 0 ? 3 : 0)) % 5) * 4.5, Z = -10 - 7.4 - i * 15; g.art((s) => s.box(['matte', far[0]], 24, H, 14.6, { p: [k * (1 + i * 0.5), H / 2, Z] }), false); pics(g.at(-k * (11 - i * 0.5) , 0, Z, -k * PI / 2), (s) => { for (let q = 0; q < 2; q++) s.pic('wall', 14, 7.2 * 1.1, { p: [0, 4 + q * 7.92 + 0.5, 0.03] }, false, far[0]); }); }
  }
  // the ends of the streets, where the city is closed
  for (let d = 0; d < 4; d++) {
    const g = st.at(Math.sin(d * PI / 2) * -EDGE, 0, Math.cos(d * PI / 2) * -EDGE, (d * PI) / 2); for (let i = 0; i < 5; i++) { const X = -5 + i * 2.5; g.breaks({ name: 'Dead End', mat: 'concrete', hp: 160, value: 12, bits: 5, mass: 400 }, (g) => g.art((s) => { for (const k of [-0.6, 0.6]) s.box(['matte', '#aaa69c'], 1.2, 0.34, 0.62, { p: [X + k, 0.17, 0] }).box(['matte', '#b8b4aa'], 1.2, 0.62, 0.28, { p: [X + k, 0.62, 0] }); s.box(['paint', i % 2 ? '#e8742a' : '#e4e0d4'], 2.41, 0.2, 0.3, { p: [X, 0.72, 0] }); }).block(2.4, 0.34, 0.62, X, 0, 0).block(2.4, 0.6, 0.3, X, 0.34, 0)); } g.shade(12.6, 0.62, 0, 0);
    for (const X of [-3.7, 0, 3.7]) g.put(x('barricade'), X, 0, 1.5, { ry: X * 0.03 }); for (const X of [-1.5, 1.5]) g.put(x('traffic_cone'), X, 0, 1.7); // off centre: 66 cm on both sides is a gap you get into and not out of
    // far end of the street
    g.art((s) => { s.box(['matte', ['#7f8a96', '#9a8878', '#8a94a0', '#86909a'][d]!], 26, 26 + d * 5, 10, { p: [0, 13 + d * 2.5, -76] }); for (let i = 0; i < 6; i++) { const X = (i - 2.5) * 24 + (i % 2) * 5, H = 32 + ((i * 11 + d * 7) % 6) * 7; s.box(['matte', ['#8a96a4', '#98a0a8', '#7e8a9a'][i % 3]!], 15, H, 15, { p: [X, H / 2, -96 - (i % 3) * 9] }); if (i % 3 === 1) s.cyl(['matte', '#8a96a4'], 0.2, 0.6, 14, { p: [X, H + 7, -96] }, 'y', 5); } }, false);
    pics(g, (s) => { for (const X of [-8, 0, 8]) for (let q = 0; q < 2; q++) s.pic('wall', 8, 11, { p: [X, 8 + q * 11, -70.9] }, false, '#a0a8b0'); });
  }

  // ───────── the plaza ─────────
  const plaza = st.at(MID, K, -MID); plaza.art((s) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) s.box(['matte', (i + j) % 2 ? '#a89a82' : '#97897a'], 3.2, 0.02, 3.2, { p: [(i - 1.5) * 3.25, 0.004, (j - 1.5) * 3.25] }); }, false);
  subway(plaza.at(3.8, 0, -3.6, -PI / 4 * 0)); for (const [X, Z, v] of [[12.4, -12.4, 0], [22.6, -12.4, 1], [12.4, -22.4, 1], [17.2, -23.2, 0], [23.2, -16.6, 0]] as const) put('street_tree', X, Z, { v, ry: X * 3 });
  put('newsstand', 15.8, -12.2, { ry: 0 }); for (const [X, Z, v] of [[13.6, -15.8, 1], [16.6, -16.4, 2], [14.2, -19.2, 0], [21.4, -14.8, 0]] as const) put('cafe_table', X, Z, { v, ry: X }); for (const [X, Z, r] of [[19, -12, 0], [11.9, -17.4, -PI / 2], [15, -22.6, 0]] as const) put('city_bench', X, Z, { ry: r }); put('planter', 11.8, -14.7, { ry: PI / 2 }); put('planter', 20.4, -17.4, { ry: 0 });

  // ───────── the street ─────────
  put('taxi', -4.6, 17.4, { ry: 0 }); put('taxi', 4.5, 15.2, { ry: PI }); put('taxi', -4.5, -13.6, { ry: 0.04 }); put('taxi', 15.4, 4.5, { ry: PI / 2 }); put('taxi', 22.4, -4.4, { ry: -PI / 2 }); put('city_bus', -17.4, -3.95, { ry: -PI / 2 }); put('food_truck', 4.3, -17.2, { ry: 0 }); put('taxi', -22.6, 4.5, { ry: PI / 2 });
  put('hotdog_cart', 8.8, 11.2, { ry: -PI / 2 }); put('phone_booth', -9.6, -7.9, { ry: PI / 4 }); put('piano', -9.2, 19.6, { ry: PI / 2 - 0.2 });
  for (const [X, Z, r] of [[-7, -7, 0], [7, -7, -PI / 2], [7, 7, PI], [-7, 7, PI / 2]] as const) put('traffic_light', X, Z, { ry: r });
  for (const s of [-1, 1]) for (const t of [-1, 1]) { put('city_lamp', s * 6.9, t * 15.6, { ry: PI / 2 }); put('city_lamp', s * 16.4, t * 6.9); put('trash_can', s * 9.6, t * 6.9); }
  for (const [X, Z] of [[-6.9, 12.4], [6.9, -10.4], [12.4, 6.9], [-13, -6.9]] as const) put('city_hydrant', X, Z, { ry: X }); for (const [X, Z, r] of [[-7, 9.8, -PI / 2], [10.4, -7.2, 0], [7.1, 21.6, PI / 2], [-21.6, 7.1, PI]] as const) put('mail_dropbox', X, Z, { ry: r });
  for (const Z of [14, 18.6, 22.8]) { put('parking_meter', -6.7, Z, { ry: PI / 2 }); put('parking_meter', 6.7, Z, { ry: -PI / 2 }); } for (const X of [14, 18.6, 23]) { put('parking_meter', X, 6.7, { ry: PI }); put('parking_meter', X, -6.7); put('parking_meter', -X, 6.7, { ry: PI }); }
  for (const [X, Z, v, r] of [[-6.8, 20.6, 0, PI / 2], [6.8, 12.4, 2, 0], [-10.6, -6.8, 1, 0], [20.8, 6.8, 0, PI], [6.8, -14.4, 1, PI / 2], [-6.8, -19.8, 2, 0]] as const) put('street_sign', X, Z, { v, ry: r });
  for (const [X, Z] of [[-7.2, -13.4], [-7.2, -22.6], [7.4, 18.8], [13.6, 7.4], [-19.6, 7.4]] as const) put('street_tree', X, Z, { v: X > 0 ? 1 : 0, ry: Z }); for (const [X, Z, r] of [[-9.9, 22.9, PI / 2], [22.6, 9.9, 0]] as const) put('city_bench', X, Z, { ry: r }); for (const [X, Z] of [[9.65, 22.9], [-22.9, 9.65]] as const) put('planter', X, Z, { ry: Math.abs(X) < 11 ? PI / 2 : 0 });
  for (const [X, Z] of [[-8.8, 15.2], [-15.4, 8.8]] as const) put('cafe_table', X, Z, { v: 1, ry: 0.4 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.39; put('traffic_cone', Math.sin(a) * 4.3, Math.cos(a) * 4.3); }
  // the lanes behind: bins, and somewhere to hide. Close to the wall, or people wedge in between
  for (const [X, Z, r] of [[-24.85, -20, PI / 2], [-15.4, -29.8, 0], [24.85, 14.4, PI / 2], [18.6, 29.7, 0], [-29.7, 15.4, PI / 2], [-14.8, 24.85, 0], [29.8, -13, PI / 2]] as const) put('dumpster', X, Z, { ry: r });
  for (const [X, Z] of [[-29.6, -29.4], [29.4, 29.6], [-29.4, 29.4], [29.4, -29.2]] as const) { put('trash_can', X, Z); f.stack('cardboard_box', 2, X * 0.94, K, Z * 0.985, { vs: [0, 1, 2] }); } for (const [X, Z, v] of [[20.4, -29.7, 0], [29.7, 19.6, 1], [-29.8, -13.4, 0]] as const) put('street_tree', X, Z, { v });
  f.put('billboard', 17, 19.2 + K + 0.05, -33.2, { v: 0 }); f.put('billboard', 34.4, 19.2 + K + 0.05, -14, { v: 2, ry: -PI / 2 });

  // ───────── paint it ─────────
  st.outer(420, '#5b5d62'); const S = 64; st.ground(S, '#54565b', 'concrete', (g, px, m, rng) => {
    speckle(g, px, m, rng, ['#6a6c70', '#43454a', '#5e6064'], 1500, 0.05, 0.5, 0.25); cracks(g, px, rng, 26, 'rgba(24,24,28,0.5)'); g.fillStyle = 'rgba(20,20,24,0.18)'; for (const q of [-3.7, -2.2, 2.2, 3.7]) { g.fillRect(px / 2 + (q - 0.3) * m, 0, 0.6 * m, px); g.fillRect(0, px / 2 + (q - 0.3) * m, px, 0.6 * m); }
    for (const [X, Z] of [[-2.5, 15], [2.6, -9.6], [13, 1.6], [-13, 2]] as const) { g.fillStyle = '#3a3b3f'; g.beginPath(); g.arc(px / 2 + X * m, px / 2 + Z * m, 0.42 * m, 0, 7); g.fill(); g.strokeStyle = '#77787c'; g.lineWidth = 2; g.stroke(); }
    for (const a of [-1, 1]) for (const c of [-1, 1]) { const q = px / 2, X = a > 0 ? q + R * m : 0, Z = c > 0 ? q + R * m : 0, w = q - R * m; g.save(); g.beginPath(); g.rect(X, Z, w, w); g.clip(); g.fillStyle = '#9d978a'; g.fillRect(X, Z, w, w); const s = 1.25 * m; for (let i = 0; i < 22; i++) for (let j = 0; j < 22; j++) { g.fillStyle = `rgba(${rng() < 0.5 ? '40,34,28' : '255,248,232'},${rng() * 0.09})`; g.fillRect(X + i * s, Z + j * s, s, s); } g.strokeStyle = 'rgba(60,54,46,0.38)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 22; i++) { g.moveTo(X + i * s, Z); g.lineTo(X + i * s, Z + w); g.moveTo(X, Z + i * s); g.lineTo(X + w, Z + i * s); } g.stroke(); g.fillStyle = 'rgba(40,36,34,0.3)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(X + rng() * w, Z + rng() * w, rng() * 0.07 * m, 0, 7); g.fill(); } g.fillStyle = 'rgba(30,26,26,0.2)'; const L = OUT * m; g.fillRect(a > 0 ? q + L : 0, Z, q - L, w); g.fillRect(X, c > 0 ? q + L : 0, w, q - L); g.restore(); }
  });
  // the pavement is a second sheet of the same picture, a kerb higher up
  const road = [...b.scene.children].reverse().find((o) => ((o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map && (o as THREE.Mesh).geometry?.type === 'PlaneGeometry') as THREE.Mesh, up = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], nor: number[] = [];
  for (const a of [-1, 1]) for (const c of [-1, 1]) { const x0 = a > 0 ? R : -32, x1 = a > 0 ? 32 : -R, z0 = c > 0 ? R : -32, z1 = c > 0 ? 32 : -R; for (const [X, Z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]] as const) { pos.push(X, K + 0.004, Z); uv.push(X / S + 0.5, 0.5 - Z / S); nor.push(0, 1, 0); } }
  for (const [k, v, n] of [['position', pos, 3], ['uv', uv, 2], ['normal', nor, 3]] as const) up.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); const top = new THREE.Mesh(up, road.material); top.receiveShadow = true; b.statics(top, []);
  if (b.act !== 3) shows.set(b, new Show(b, SKY, donut)); /* they have been and gone */ st.finish(); oneSided(b, fronts); condemn(b);
}

/** Shops can only be seen into from their own side of the street, and a phone would rather not draw the backs of them. Only what is still where it was put. */
function oneSided(b: LevelBuilder, fronts: Frame[]) {
  const v = new THREE.Vector3(), l = fronts.map((f) => { const nx = Math.sin(f.ry), nz = Math.cos(f.ry); return { nx, nz, d: f.x * nx + f.z * nz, on: true, in: b.near(v.set(f.x, 2, f.z), 9).filter((p) => { const X = p.pos.x - f.x, Z = p.pos.z - f.z, z = X * nx + Z * nz; return p.object && z > -1.4 && z < 0.1 && Math.abs(X * nz - Z * nx) < 5.3 && p.pos.y < 4; }).map((p) => ({ p, at: p.pos.clone() })) }; }); let t = 0;
  b.tick((dt) => { if ((t -= dt) > 0) return; t = 0.1; const e = b.playerEye; for (const f of l) { const on = e.x * f.nx + e.z * f.nz > f.d - 0.3; if (on === f.on && on) continue; f.on = on; for (const { p, at } of f.in) if (p.alive && p.object) p.object.visible = on || p.pos.distanceToSquared(at) > 0.04; } });
}

/** A glass-roofed hole in the ground. It goes down, as the sign says. */
function subway(f: Frame) {
  const I: Surf = ['paint', '#1f4a38'], T: Surf = ['ceramic', '#cfd6cc'];
  f.art((s) => { for (let i = 0; i < 7; i++) { const c = new THREE.Color('#8a8a84').multiplyScalar((1 - i / 7) ** 1.7).getHex(); s.box(['matte', c], 2.6, 0.02, 0.44, { p: [0, 0.016, 1.2 - i * 0.42] }).box(['matte', '#d8b84a'], 2.6, 0.022, 0.05, { p: [0, 0.017, 1.38 - i * 0.42] }); } s.box(['matte', '#0a0b0d'], 2.6, 2.5, 0.06, { p: [0, 1.25, -1.62] }).box(['matte', '#1a1c20'], 0.04, 2.4, 2.6, { p: [1.28, 1.2, -0.3] }).box(['matte', '#1a1c20'], 0.04, 2.4, 2.6, { p: [-1.28, 1.2, -0.3] }); for (const k of [-1, 1]) { s.box(T, 0.2, 1.1, 3.2, { p: [k * 1.42, 0.55, 0] }).box(I, 0.26, 0.1, 3.3, { p: [k * 1.42, 1.14, 0] }).cyl(I, 0.05, 0.06, 2.6, { p: [k * 1.42, 1.3, 1.6] }, 'y', 8); } for (let i = 0; i < 5; i++) s.cyl(I, 0.05, 0.05, 3, { p: [0, 2.72, 1.5 - i * 0.78] }, 'x', 6); s.box(['chrome', '#7fa8a0'], 3.2, 0.05, 3.5, { p: [0, 2.8, 0] }).box(I, 3.3, 0.5, 0.12, { p: [0, 2.44, 1.66] }); });
  for (const k of [-1, 1]) f.breaks({ name: 'Green Light', mat: 'glass', hp: 10, value: 10, throws: { bulb: { shards: 16 } }, bursts: [['sparks', 12]] }, (f) => f.art((s) => s.bit('bulb').sphere(['glow', '#8dff9a'], 0.2, { p: [k * 1.42, 2.9, 1.6] }, 10)));
  pics(f, (s) => s.pic('subway', 2.3, 0.44, { p: [0, 2.44, 1.73] }).pic('subway', 2.3, 0.44, { p: [0, 1.7, -1.75], r: [0, PI, 0] })); f.plate(2.3, 0.44, 0, 2.44, 1.73).plate(2.3, 0.44, 0, 1.7, -1.75, PI).box(I, 3.04, 2.7, 0.12, 0, 0, -1.68); for (const k of [-1, 1]) f.solid(0.24, 2.7, 3.3, k * 1.42, 0, 0); f.solid(3.3, 0.6, 3.5, 0, 2.3, 0);
}

const at = (X: number, y: number, Z: number, how: 'pod' | 'walk' = 'walk') => ({ p: [X, y, Z] as const, how });
/** Ways in, by number. */
const HATCH = 0, SUBWAY = 1, ROOF_SW = 2, ROOF_NW = 3, ROOF_SE = 4, NORTH = 5, SOUTH = 6, WEST = 7, EAST = 8;
export const downtown: LevelDef = {
  id: 'downtown', name: 'Downtown', blurb: 'Taxis. Hot dogs. Parking fines. The whole city is out for donuts.', space: 'outdoor', accent: '#ffc21a',
  poster: 'repeating-conic-gradient(#16171c 0 25%, #ffc21a 0 50%) 0 100%/22px 22px repeat-x, linear-gradient(#ffc21a, #ffc21a) 0 100%/100% 30px no-repeat, radial-gradient(circle at 74% 34%, transparent 0 9px, #ff7fb4 10px 24px, #d9964a 25px 28px, transparent 29px), linear-gradient(90deg, #a5573f 0 17%, transparent 17% 21%, #6f7f94 21% 36%, transparent 36% 62%, #b9ab8c 62% 88%, transparent 88% 90%, #7a4a5c 90%) 0 100%/100% 62% no-repeat, linear-gradient(90deg, transparent 0 8%, #8fa3b8 8% 26%, transparent 26% 36%, #9db0c2 36% 50%, transparent 50% 54%, #8fa3b8 54% 66%, transparent 66%) 0 100%/100% 78% no-repeat, linear-gradient(#3a8ad6, #bcd8e8 70%, #e8dcc0)',
  sky: SKY, spawn: { p: [0, 0, 21], yaw: 0 }, bounds: { min: [-30.6, 0, -30.6], max: [30.6, 40, 30.6] }, build,
  invasion: {
    calm: 23, cry: ['LOOK UP', 'Those are not here for the donuts either.'], alarm: (b) => shows.get(b)?.alarm() ?? 4, onWin: (b) => shows.get(b)?.won(),
    arrivals: [at(0, 1.3, 5.9), at(MID + 3.8, K, -MID - 3.2), at(-9.6, 8.8, 14.5), at(-9.6, 23.3, -14.5), at(14.5, 14, 9.7), at(0, 0, -25.5, 'pod'), at(0, 0, 26, 'pod'), at(-27, 0, 0.6, 'pod'), at(27, 0, 0.4, 'pod')],
    waves: [
      { title: 'TOURISTS', sub: 'They did not come for the donuts.', groups: [{ bot: 'bot_claw', count: 4, at: HATCH, gap: 3.2 }] },
      { title: 'MIND THE GAP', sub: 'Somebody is on the wrong line.', groups: [{ bot: 'bot_laser', count: 2, at: SUBWAY, gap: 3.2 }, { bot: 'bot_claw', count: 3, delay: 7 }] },
      { title: 'LOW FLYING', sub: 'Watch your hat.', groups: [{ bot: 'bot_saw', count: 2, at: ROOF_SW, gap: 3.2 }, { bot: 'bot_saw', count: 2, at: ROOF_NW, delay: 5, gap: 3.2 }, { bot: 'bot_claw', count: 3, at: HATCH, delay: 11, gap: 3.1 }] },
      { title: 'ROLLING STOCK', sub: 'Do not let them park.', groups: [{ bot: 'bot_roller', count: 3, at: NORTH, gap: 1 }, { bot: 'bot_roller', count: 2, at: WEST, delay: 7, gap: 3.1 }, { bot: 'bot_laser', count: 2, at: SUBWAY, delay: 10, gap: 3.1 }] },
      { title: 'DOOR TO DOOR', sub: 'Go round the back.', groups: [{ bot: 'bot_shield', count: 1, at: EAST }, { bot: 'bot_claw', count: 4, delay: 6, at: HATCH, gap: 3.1 }, { bot: 'bot_shield', count: 1, at: SOUTH, delay: 14 }, { bot: 'bot_laser', count: 2, delay: 18, at: ROOF_SE, gap: 3.1 }] },
      { title: 'BIG KEVIN', sub: 'Double parked.', boss: true, groups: [{ bot: 'bot_boss_fat', count: 1, at: NORTH }, { bot: 'bot_claw', count: 4, delay: 14, gap: 6 }, { bot: 'bot_saw', count: 2, delay: 24, at: ROOF_NW, gap: 5 }] },
    ],
  },
};
