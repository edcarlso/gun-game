import * as THREE from 'three';
import type { LevelDef } from '../core/types';
import type { PropId } from '../core/catalog';
import type { Surf } from '../core/sculpt';
import { EXHIBITS, LABELS, SHEET, sheetGeo, stockSpares } from '../props/venues/museum-art';
import { beamMat, fade, Stage, tiles, type Frame } from './kit';
import { plinth, rug, stockShelf } from './scenery';

type Item = readonly [PropId, number?];
/** Hall: a nave |x| < N under the skylight, wings either side out to X under a balcony at B. */
const X = 17, N = 7, ZF = 15, ZB = -27, H = 10.4, B = 4.7, P1 = 3.5, P2 = -10, COLS = [10, 4.5, -1, -6.5, -12, -17.5, -23];
const MARBLE: Surf = ['ceramic', '#ddd2bb'], TRIM: Surf = ['matte', '#e6dcc4'], PLASTER: Surf = ['matte', '#c4b596'], DEEP: Surf = ['matte', '#1f4a44'], GOLD: Surf = ['gold', '#d8a848'], WOOD: Surf = ['wood', '#5b2f22'], glow = (c: string, k = 1.2): Surf => ['glow', new THREE.Color(c).multiplyScalar(k).getHex()];

/** Artwork from the museum sheet, facing local +Z. All of it ends up in one mesh. */
const card = (f: Frame, id: string, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0) => f.st.push(SHEET, sheetGeo(id, new THREE.PlaneGeometry(w, h), { p: f.w(x, y, z), r: [rx, f.ry + ry, 0] }), false);
const label = (f: Frame, k: keyof typeof LABELS, x: number, y: number, z: number, w = 0.62, /** The solid it is on is this much thicker than it looks. */ out = 0) => { f.art((s) => s.box(GOLD, w + 0.05, w * 0.3125 + 0.05, 0.02, { p: [x, y, z - 0.012] }), false); card(f, `lab_${k}`, w, w * 0.3125, x, y, z); f.plate(w, w * 0.3125, x, y, z + out); };
/** A painting on a wall with its label underneath. y is the bottom of the frame. */
function hangPic(f: Frame, v: number, x: number, y: number, small = true) { f.put('painting', x, y, 0.012, { v }); if (small) card(f, `lab${v}`, 0.46, 0.144, x, y - 0.13, 0.03); }

/** Wing wall facing local +Z: skirting, dado, coloured panels, picture rail. */
function wall(f: Frame, w: number, col: string, h = B, dado = true, th = 0.3) {
  const dk = new THREE.Color(col).multiplyScalar(0.82).getHex(), n = Math.max(1, Math.round(w / 2.9));
  f.art((s) => { s.box(['matte', col], w, h, th, { p: [0, h / 2, -th / 2] }).box(WOOD, w, 0.22, 0.06, { p: [0, 0.11, 0.02] }).box(GOLD, w, 0.04, 0.04, { p: [0, h - 0.32, 0.01] }).box(TRIM, w, 0.22, 0.2, { p: [0, h - 0.11, 0.06] }); if (dado) { s.box(['matte', dk], w, 0.72, 0.03, { p: [0, 0.55, 0] }).box(TRIM, w, 0.06, 0.07, { p: [0, 0.94, 0.02] }); for (let i = 0; i <= n; i++) s.box(['matte', dk], 0.12, h - 1.3, 0.02, { p: [-w / 2 + 0.06 + (i / n) * (w - 0.12), 0.97 + (h - 1.3) / 2, 0.004] }); } });
  f.solid(w, h, th, 0, 0, -th / 2);
}
function column(f: Frame) {
  const g = new THREE.CylinderGeometry(0.4, 0.47, B * 2 - 1.1, 14).toNonIndexed(); g.computeVertexNormals();
  f.art((s) => { s.geo(MARBLE, g, { p: [0, B + 0.05, 0] }).box(MARBLE, 1.24, 0.24, 1.24, { p: [0, 0.12, 0] }).cyl(MARBLE, 0.5, 0.58, 0.2, { p: [0, 0.34, 0] }, 'y', 16).cyl(GOLD, 0.49, 0.49, 0.05, { p: [0, 0.47, 0] }, 'y', 16).cyl(GOLD, 0.46, 0.42, 0.1, { p: [0, H - 1.05, 0] }, 'y', 16).cyl(MARBLE, 0.66, 0.42, 0.42, { p: [0, H - 0.8, 0] }, 'y', 12).box(MARBLE, 1.3, 0.2, 1.3, { p: [0, H - 0.5, 0] }); for (const q of [-1, 1]) for (const k of [-1, 1]) s.geo(GOLD, new THREE.TorusGeometry(0.13, 0.038, 4, 8), { p: [q * 0.5, H - 0.72, k * 0.5], r: [0, Math.PI / 4 * q * k, 0] }); });
  f.solidCyl(0.56, H, 0, 0, 0).solid(1.24, 0.24, 1.24, 0, 0, 0);
}

function shell(st: Stage) {
  const f = st.root, zc = (ZF + ZB) / 2, L = ZF - ZB;
  // ── nave ends ──
  for (const [z, r] of [[ZB, 0], [ZF, Math.PI]] as const) { const e = st.at(0, 0, z, r); e.art((s) => { s.box(DEEP, N * 2, H, 0.3, { p: [0, H / 2, -0.15] }).box(MARBLE, N * 2, 1.1, 0.12, { p: [0, 0.55, 0.02] }).box(TRIM, N * 2, 0.36, 0.34, { p: [0, B + 0.2, 0.1] }).box(GOLD, N * 2, 0.05, 0.36, { p: [0, B - 0.02, 0.1] }).box(TRIM, N * 2, 0.4, 0.4, { p: [0, H - 0.2, 0.12] }); s.geo(PLASTER, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-3.8, 0), new THREE.Vector2(3.8, 0), new THREE.Vector2(0, 2)]), { depth: 0.3, bevelEnabled: false }), { p: [0, H - 0.05, -0.1] }); }); e.solid(N * 2, H, 0.3, 0, 0, -0.15); }
  for (const sd of [-1, 1]) {
    for (const z of COLS) column(st.at(sd * N, 0, z));
    // ── balcony: slab, soffit lights, balustrade, and a wall at the back of it. The space wing is open to the roof. ──
    const zb = sd > 0 ? P2 : ZB, len = ZF - zb, mid = (ZF + zb) / 2;
    f.art((s) => {
      s.box(TRIM, X - N + 0.6, 0.4, len, { p: [sd * ((X + N) / 2 - 0.3), B + 0.2, mid] }); s.box(GOLD, 0.05, 0.07, len, { p: [sd * (N - 0.63), B + 0.06, mid] }).box(MARBLE, 0.3, 0.14, len, { p: [sd * (N - 0.42), B + 1.3, mid] }).box(MARBLE, 0.26, 0.1, len, { p: [sd * (N - 0.42), B + 0.45, mid] });
      const n = Math.round(len / 0.42); for (let i = 0; i < n; i++) s.cyl(MARBLE, 0.05, 0.085, 0.76, { p: [sd * (N - 0.42), B + 0.86, zb + (i + 0.5) * (len / n)] }, 'y', 5);
      s.box(PLASTER, 0.3, H - B, len, { p: [sd * 12.15, (H + B) / 2, mid] }); for (let z = zb + 2.2; z < ZF - 1; z += 2.75) { s.box(TRIM, 0.1, 3.1, 1.5, { p: [sd * 11.97, B + 2.6, z] }).cyl(TRIM, 0.75, 0.75, 0.1, { p: [sd * 11.97, B + 4.15, z] }, 'x', 16).box(['matte', '#8f2a38'], 0.06, 2.9, 1.16, { p: [sd * 11.93, B + 2.5, z] }).cyl(['matte', '#8f2a38'], 0.58, 0.58, 0.06, { p: [sd * 11.93, B + 3.95, z] }, 'x', 14).box(MARBLE, 0.46, 0.7, 0.56, { p: [sd * 11.78, B + 1.7, z] }); }
      for (let z = zb + 2.7; z < ZF; z += 5.5) for (const x of [9.6, 14]) s.cyl(glow('#ffe6b4', 1.15), 0.34, 0.34, 0.04, { p: [sd * x, B - 0.01, z] }, 'y', 14).torus(GOLD, 0.38, 0.04, { p: [sd * x, B - 0.02, z], r: [Math.PI / 2, 0, 0] }, 6.3, 16);
    }, false);
    for (let z = zb + 2.2; z < ZF - 1; z += 2.75) f.breaks({ name: 'Upper Class', mat: 'ceramic', hp: 30, value: 12, bits: 4 }, (f) => f.art((s) => s.cyl(MARBLE, 0.36, 0.1, 0.78, { p: [sd * 11.74, B + 2.62, z], s: [0.8, 1, 1] }, 'y', 9).cyl(GOLD, 0.42, 0.42, 0.07, { p: [sd * 11.74, B + 3.03, z], s: [0.8, 1, 1] }, 'y', 9).cyl(MARBLE, 0.1, 0.24, 0.2, { p: [sd * 11.74, B + 2.15, z] }, 'y', 7), false));
    for (const [z, k] of [[zb, 1], [ZF, -1]] as const) f.art((s) => s.box(PLASTER, 5.4, H - B, 0.2, { p: [sd * 9.5, (H + B) / 2, z + k * 0.1] }), false);
    f.solid(X - N + 0.6, 0.4, len, sd * ((X + N) / 2 - 0.3), B, mid);
    // Flat ceiling either side of the glass.
    f.art((s) => { s.box(PLASTER, X - 3.4, 0.2, L, { p: [sd * (X + 3.4) / 2, H + 0.1, zc] }).box(TRIM, 0.5, 0.5, L, { p: [sd * 3.6, H - 0.05, zc] }).box(GOLD, 0.52, 0.05, L, { p: [sd * 3.6, H - 0.28, zc] }).box(TRIM, 0.9, 0.4, L, { p: [sd * N, H - 0.2, zc] }); const a = Math.atan2(1.9, 3.4), l = Math.hypot(1.9, 3.4); s.box(glow('#cfe6fa', 1.02), l, 0.04, L, { p: [sd * 1.7, H + 1, zc], r: [0, 0, -sd * a] }); for (let z = ZB; z <= ZF; z += 1.4) s.box(['matte', '#4a5a58'], l, 0.12, 0.07, { p: [sd * 1.7, H + 0.93, z], r: [0, 0, -sd * a] }); for (const t of [0.33, 0.66]) s.box(['matte', '#4a5a58'], 0.07, 0.12, L, { p: [sd * 3.4 * t, H + 1.9 * (1 - t) - 0.03, zc] }); }, false);
    for (const z of COLS) f.art((s) => s.box(TRIM, 7.6, 0.34, 0.36, { p: [0, H - 0.17, z] }).box(GOLD, 7.6, 0.04, 0.38, { p: [0, H - 0.35, z] }), false);
  }
  f.solid(X * 2, 0.3, L, 0, H + 0.02, zc);
  // ── light through the roof ──
  const mat = beamMat(0xffe2b0, 0.0055); for (const z of [7.2, 1.7, -3.8, -9.3, -14.8]) { const s = new THREE.Shape([new THREE.Vector2(-2.9, H), new THREE.Vector2(2.9, H), new THREE.Vector2(5.8, 0.03), new THREE.Vector2(-0.8, 0.03)]); for (const k of [-0.9, -0.3, 0.3, 0.9]) st.push(mat, fade(new THREE.ShapeGeometry(s).translate(0, 0, z + k), (_x, y) => 0.25 + (y / H) * 0.75), false); }
}

/** Pots on three steps against a wall. */
function terraces(f: Frame, w: number, n: number) {
  [0, 1, 2].forEach((r) => { const h = 0.5 + r * 0.5, z = 1.3 - r * 0.5; f.box(['matte', '#e8c890'], w, h, 0.5, 0, 0, z, { mat: 'concrete' }).art((s) => s.box(['matte', '#8a4a1c'], w + 0.04, 0.06, 0.52, { p: [0, h - 0.05, z + 0.012] }), false); for (let i = 0; i < n; i++) f.put('amphora', -w / 2 + (i + 0.5) * (w / n), h, z, { v: (i + r) % 3, ry: f.st.r(-0.25, 0.25) }); });
}

/** Menu card: the star of the show, side on. */
const POSTER = (() => {
  const B = '#f3d9a6', D = '#c0935a', K = '#143a35', rib = [0, 1, 2, 3, 4, 5, 6].map((i) => `M${168 + i * 11} ${89 - i * 2.6}q${11 - i} ${20 + Math.sin((i + 1) / 2.6) * 14} -6 ${34 + Math.sin((i + 1) / 2.6) * 16}`).join(''), tail = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `M${126 - i * 12} ${84 - i * 1.8}v${19 - i * 1.7}`).join('');
  const col = (x: number) => `<path fill='#f1e8d4' d='M${x} 0h34v200h-34z'/><path fill='#c9bb9c' d='M${x + 25} 0h9v200h-9z'/><path fill='#d8a848' d='M${x - 4} 158h42v7h-42z'/>`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 200' preserveAspectRatio='xMidYMid slice'><linearGradient id='w' x2='0' y2='1'><stop stop-color='#3a8a7c'/><stop offset='1' stop-color='#15403a'/></linearGradient><path fill='url(#w)' d='M0 0h360v200H0z'/><path fill='#dff0ff' d='M110 0h140l-22 20h-96z'/><path fill='#fff3cf' opacity='.17' d='M132 20h96l62 150H70z'/><path fill='#e9dfc8' d='M0 168h360v32H0z'/><path fill='#3f5650' d='M0 168h40v14H0zM80 168h40v14H80zM160 168h40v14h-40zM240 168h40v14h-40zM320 168h40v14h-40zM40 182h40v18H40zM120 182h40v18h-40zM200 182h40v18h-40zM280 182h40v18h-40z'/>${col(18)}${col(308)}<path fill='#7c1f2f' d='M96 160h176v16H96z'/><path fill='#e0b04c' d='M96 158h176v4H96z'/>`
    + `<g transform='translate(25 23) scale(.86)'><g fill='none' stroke-linecap='round' stroke-linejoin='round'><g stroke='${D}'><path stroke-width='9' d='M150 98l-22 22 12 20-8 16h16'/><path stroke-width='4' d='${rib}'/></g><g stroke='${B}'><path stroke-width='8' d='M26 76Q90 86 140 90T214 74Q236 66 240 48'/><path stroke-width='5' d='${tail}'/><path stroke-width='11' d='M156 96l24 26-14 20'/><path stroke-width='9' d='M166 142l8 14h16'/><path stroke-width='4' d='M226 88l8 12 8-3M234 100l5 6'/></g></g>`
    + `<path fill='${D}' d='M240 62l10-4 48 14 12-2 1 9-20 6-40-10z'/><path fill='#fff8e6' d='M262 63l3-9 4 10zM274 66l3-9 4 10zM286 69l3-9 4 10z'/><path fill='${B}' d='M226 30q10-16 30-13l16 3q28 2 40 16l3 15-6 5-52-4-10 6-18-6z'/><path fill='#fff8e6' d='M258 52l5 12 4-12zM271 53l5 12 4-12zM284 54l5 12 4-12zM297 55l4 11 4-11z'/><path fill='${K}' d='M262 28a7 7 0 1 0 .1 0zM240 28q8-4 10 4l-4 10q-8-2-6-14zM280 33l14 2-6 7-10-2zM302 38l6 1-1 4-6-1z'/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center/cover no-repeat, linear-gradient(#2c6a60, #163a35)`;
})();

export const museum: LevelDef = {
  id: 'museum', name: 'Museum of Priceless Things', blurb: 'Please do not touch. Nobody said anything about shooting.', space: 'indoor', accent: '#ffb648',
  poster: POSTER,
  sky: { top: 0xa8d0f0, horizon: 0xfff2dc, ground: 0x9a8a70, sun: [-0.3, 0.88, 0.36], sunColor: 0xfff0d2, sunIntensity: 1.75, ambient: 0xfff4e4, ambientIntensity: 0.95 },
  spawn: { p: [0, 0, 12.6], yaw: 0 }, bounds: { min: [-X + 0.1, 0, ZB + 0.1], max: [X - 0.1, 10, ZF - 0.1] },
  build(b) {
    const st = new Stage(b, 1872), f = st.root; st.shadowMin = 0.55; shell(st); stockSpares();
    // Wing walls and the partitions between wings. [side, z0, z1, colour]
    const bays = [[-1, ZF, P1, '#8a2434'], [-1, P1, P2, '#c88a3c'], [-1, P2, ZB, '#5f7f68'], [1, ZF, P1, '#f05a98'], [1, P1, P2, '#2c4478']] as const;
    for (const [sd, z0, z1, c] of bays) { wall(st.at(sd * X, 0, (z0 + z1) / 2, -sd * Math.PI / 2), z0 - z1, c); if (z0 === ZF) wall(st.at(sd * 12, 0, ZF, Math.PI), 10, c); else wall(st.at(sd * 14.25, 0, z0 - 0.15, Math.PI), 5.5, c, B, true, 0.14); if (z1 !== ZB) wall(st.at(sd * 14.25, 0, z1 + 0.15), 5.5, c, B, true, 0.14); else wall(st.at(sd * 12, 0, ZB), 10, c); }
    for (const sd of [-1, 1]) for (const z of [P1, P2]) f.art((s) => s.box(TRIM, 0.16, B, 0.72, { p: [sd * 11.46, B / 2, z] })).solid(0.16, B, 0.72, sd * 11.46, 0, z);
    // Space: black, starry, no lid.
    const VOID = '#171130'; wall(st.at(X, 0, (P2 + ZB) / 2, -Math.PI / 2), P2 - ZB, VOID, H, false); wall(st.at(12, 0, ZB), 10, VOID, H, false); wall(st.at(14.25, 0, P2 - 0.15, Math.PI), 5.5, VOID, B, false, 0.14); f.art((s) => { s.box(['matte', VOID], 10, H - B, 0.3, { p: [12, (H + B) / 2, P2 - 0.15] }).box(['matte', '#120d26'], 10, 0.1, P2 - ZB, { p: [12, H - 0.06, (P2 + ZB) / 2] }); for (let i = 0; i < 150; i++) { const r = st.r(0.012, 0.045), y = st.r(0.6, H - 0.4), c = glow(st.pick(['#ffffff', '#ffe8a0', '#a8c8ff', '#ffb0d0']), 1.3); st.rng() < 0.6 ? s.ico(c, r, 0, { p: [X - 0.03, y, st.r(ZB + 0.3, P2 - 0.3)] }) : s.ico(c, r, 0, { p: [st.r(7.3, X - 0.3), y, ZB + 0.03] }); } }, false);
    f.breaks({ name: 'Not to Scale', mat: 'plastic', hp: 40, value: 25, bits: 2 }, (f) => f.art((s) => s.torus(['matte', '#e8b870'], 1.5, 0.13, { p: [X - 0.25, 6.6, -15], r: [1.2, 0.5, 0], s: [1, 1, 0.3] }, 6.3, 28).sphere(['matte', '#c87848'], 0.95, { p: [X - 0.25, 6.6, -15], s: [0.3, 1, 1] }, 16), false)); f.breaks({ name: 'No Longer a Planet', mat: 'plastic', hp: 30, value: 25, bits: 1 }, (f) => f.art((s) => s.sphere(['matte', '#8fb0c8'], 0.6, { p: [11, 7.8, ZB + 0.2], s: [1, 1, 0.3] }, 12), false));

    // ── the nave ──
    rug(st.at(0, 0, 7.3), 2.7, 12.8, '#7c1f2f', '#a8324a', '#e0b04c'); rug(st.at(0, 0, -13.5), 2.7, 10.4, '#7c1f2f', '#a8324a', '#e0b04c');
    const rex = st.at(0, 0, -4); rex.art((s) => { for (const [r, h, c] of [[3.35, 0.25, MARBLE], [3.05, 0.5, ['ceramic', '#3c2a24']]] as const) s.cyl(c, r, r, 0.25, { p: [0, h - 0.125, 0] }, 'y', 40).torus(GOLD, r, 0.025, { p: [0, h - 0.03, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 40); s.cyl(['matte', '#c8a874'], 2.86, 2.86, 0.02, { p: [0, 0.5, 0] }, 'y', 40); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.6 + (i % 9) * 0.25; s.ico(['matte', i % 2 ? '#a88858' : '#8f7248'], 0.05 + (i % 3) * 0.04, 0, { p: [Math.sin(a) * r, 0.52, Math.cos(a) * r] }); } }).solidCyl(3.35, 0.25, 0, 0, 0).solidCyl(3.05, 0.26, 0, 0.25, 0);
    rex.put('dino_skeleton', -0.25, 0.51, -0.2, { ry: 0.98 }); { const l = rex.at(0, 0.36, 0, 0.02); l.breaks({ name: 'Fine Print', mat: 'metal', hp: 40, value: 10, bits: 1 }, (l) => { l.art((s) => s.box(GOLD, 1.7, 0.56, 0.05, { p: [0, 0.12, 3.36], r: [-0.3, 0, 0] })); card(l, 'lab_rex', 1.6, 0.5, 0, 0.125, 3.395, 0, -0.3); }); }
    for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * Math.PI * 2; rex.put('velvet_rope', Math.sin(a) * 4.15, 0, Math.cos(a) * 4.15, { ry: a }); }
    for (const sd of [-1, 1]) for (const z of [8.6, 6.75, 4.9]) f.put('velvet_rope', sd * 1.68, 0, z, { ry: Math.PI / 2 });
    f.put('biplane', -1.5, H - 0.34, -1, { ry: 0.55 }); f.put('globe', 3.1, H - 0.34, -6.5, { ry: -0.3 }); f.put('globe', 12.6, H - 0.12, -19.6, { ry: 2.4 });
    const stand = (x: number, z: number, w: number, h: number, id: PropId, v: number, ry: number, lab?: keyof typeof LABELS) => { const g = st.at(x, 0, z, ry); plinth(g, w, h, lab && ((g) => label(g, lab, 0, Math.min(h * 0.55, h - 0.16), w * 0.41 + 0.024, Math.min(0.62, w * 0.6), w * 0.09 - 0.014))); g.put(id, 0, h, 0, { v }); };
    stand(-4.5, 1.4, 1.36, 0.7, 'marble_statue', 0, 0.45, 'duck'); stand(4.5, 1.4, 1.36, 0.7, 'triceratops_skull', 0, -0.45, 'trike'); stand(-4.5, -11.2, 1.36, 0.6, 'marble_statue', 2, 0.35, 'phant');
    for (const sd of [-1, 1]) { stand(sd * 1.95, 1.75, 0.5, 0.85, 'vase_ming', sd > 0 ? 1 : 0, 0); f.put('display_case', sd * 3.15, 0, 5.9, { v: sd > 0 ? 1 : 0, ry: -sd * 0.25 }); }
    for (const [x, z, v] of [[-5.75, 4.5, 0], [5.75, 4.5, 1], [-5.75, -6.5, 1], [5.75, -6.5, 0]] as const) f.put('knight_armor', x, 0, z, { v, ry: x > 0 ? -Math.PI / 2 : Math.PI / 2 });
    f.put('space_capsule', 4.3, 0, -12.6, { ry: -0.5 });
    // tickets
    { const g = st.at(-4.4, 0, 9.3, 0.5); g.breaks({ name: 'Free Admission', hp: 180, value: 30, bits: 6 }, (g) => { g.boards(4, WOOD, 2.6, 0.98, 0.8, 0, 0, 0, { mat: 'wood' }).boards(4, MARBLE, 2.8, 0.07, 0.96, 0, 0.98, 0, { mat: 'ceramic' }).art((s) => { for (let i = 0; i < 4; i++) s.box(['wood', '#7a4230'], 0.52, 0.7, 0.03, { p: [-0.96 + i * 0.64, 0.5, 0.41] }); s.box(GOLD, 2.82, 0.03, 0.98, { p: [0, 0.97, 0] }); }); card(g, 'desk', 1.5, 0.4375, 0, 0.56, 0.43); }); g.row([['lucky_cat', 0], ['teacup', 1], ['vase_small', 1], ['jar', 1]], 4, -0.2, 1.1, 1.05, 0); g.put('printer', -0.85, 1.05, 0); }
    { const g = st.at(4.6, 0, 9.4, -0.5); g.put('table', 0, 0, 0); g.row([['amphora', 1], ['teapot', 1], ['amphora', 0]], 3, -0.45, 0.45, 0.752, 0); }
    // crown jewels, under the only spotlight that works
    const c = st.at(0, 0, -20.6); c.art((s) => { for (const [r, h] of [[2.3, 0.2], [1.9, 0.4]] as const) s.cyl(MARBLE, r, r, 0.2, { p: [0, h - 0.1, 0] }, 'y', 32).torus(GOLD, r, 0.022, { p: [0, h - 0.03, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 32); }).solidCyl(2.3, 0.2, 0, 0, 0).solidCyl(1.9, 0.2, 0, 0.2, 0); c.put('crown_jewel', 0, 0.4, 0); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.66 + (i === 3 ? 0 : 0); if (i !== 3) c.put('velvet_rope', Math.sin(a) * 2.95, 0, Math.cos(a) * 2.95, { ry: a }); }
    const back = st.at(0, 0, ZB); back.art((s) => { for (let i = 0; i < 18; i++) { const a = (i / 17 - 0.5) * 3.5; s.box(GOLD, 0.1 + (i % 2) * 0.08, i % 2 ? 1.5 : 2.1, 0.06, { p: [Math.sin(a) * 2.6, 3.0 + Math.cos(a) * 2.6, 0.1], r: [0, 0, -a] }); } s.torus(GOLD, 1.45, 0.09, { p: [0, 3, 0.1] }, 6.3, 32).cyl(['matte', '#7a1626'], 1.42, 1.42, 0.06, { p: [0, 3, 0.08] }, 'z', 32); s.box(GOLD, 11.3, 1.62, 0.08, { p: [0, 7.6, 0.06] }); }); card(back, 'name', 11.1, 1.42, 0, 7.6, 0.12); back.plate(11.1, 1.42, 0, 7.6, 0.12);
    for (const sd of [-1, 1]) { const g = st.at(sd * 4.6, 0, -23.4, -sd * 0.3); g.box(MARBLE, 1.7, 0.4, 1.7, 0, 0, 0); g.put('stone_head', 0, 0.4, 0, { v: sd > 0 ? 1 : 0 }); label(g, 'head', 0, 0.2, 0.87, 0.6); }

    // ── left: old paintings ──
    { const g = st.at(-X, 0, (ZF + P1) / 2, Math.PI / 2); ([[0, 7], [2, 1], [3, 8], [9, 5], [10, 11]] as const).forEach(([a, c2], i) => { const x = -4.5 + i * 2.25; hangPic(g, a, x, 1.18); hangPic(g, c2, x, 2.98, false); });
      const q = st.at(-14.25, 0, P1 + 0.15); hangPic(q, 6, -0.6, 2.95); hangPic(q, 0, -1.7, 1.12); hangPic(q, 3, 0.5, 1.12); const e = st.at(-12, 0, ZF, Math.PI); hangPic(e, 4, -2.6, 1.3); hangPic(e, 8, 0, 1.3); hangPic(e, 9, 2.6, 1.3);
      stand(-12.2, 9.6, 1.1, 0.5, 'modern_art', 0, Math.PI / 2, 'banana'); for (const z of [6.4, 12.8]) st.at(-13.6, 0, z, Math.PI / 2).breaks({ name: 'Art Appreciation', hp: 80, value: 15 }, (f) => { f.art((s) => { s.rbox(['matte', '#5a1220'], 1.9, 0.16, 0.6, 0.06, { p: [0, 0.44, 0] }); for (const x of [-0.75, 0.75]) s.box(WOOD, 0.1, 0.38, 0.5, { p: [x, 0.19, 0] }); }).solid(1.9, 0.52, 0.6, 0, 0, 0, 'fabric'); }); f.put('display_case', -9.4, 0, 6.6, { v: 3, ry: 0.5 }); }
    // ── left: older pots ──
    { terraces(st.at(-X, 0, (P1 + P2) / 2 + 1, Math.PI / 2), 8.2, 13); const q = st.at(-14.25, 0, P2 + 0.15); for (let i = 0; i < 3; i++) q.put('sarcophagus', -1.9 + i * 1.9, 0, 0.62, { v: i % 2 }); label(q, 'tomb', 0, 2.75, 0.03, 1.3);
      const e = st.at(-11.6, 0, -2.6); for (const [r, h] of [[1.3, 0.35], [0.85, 0.75], [0.38, 1.15]] as const) e.art((s) => s.cyl(['matte', '#e8c890'], r, r, 0.4, { p: [0, h - 0.2, 0] }, 'y', 20).cyl(['matte', '#8a4a1c'], r + 0.01, r + 0.01, 0.05, { p: [0, h - 0.05, 0] }, 'y', 20)).solidCyl(r, h, 0, 0, 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; e.put('amphora', Math.sin(a) * 1.07, 0.35, Math.cos(a) * 1.07, { v: i % 3, ry: a }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.3; e.put('amphora', Math.sin(a) * 0.61, 0.75, Math.cos(a) * 0.61, { v: (i + 1) % 3, ry: a }); } e.put('amphora', 0, 1.15, 0, { v: 2, s: 1.15 });
      label(st.at(-X, 0, -2.25, Math.PI / 2), 'pots', 0, 2.9, 0.03, 1.5); f.put('table', -9.2, 0, -7.6, { ry: Math.PI / 2 }); st.at(-9.2, 0, -7.6, Math.PI / 2).row([['vase_ming', 0], ['vase_small', 0], ['vase_ming', 1]], 3, -0.5, 0.5, 0.752, 0); hangPic(st.at(-14.25, 0, P1 - 0.15, Math.PI), 1, 0, 2.6); }
    // ── left: heavy things ──
    { for (const [z, v] of [[-13.6, 2], [-17.4, 0], [-21.2, 1]] as const) { const g = st.at(-15.2, 0, z, Math.PI / 2 - 0.2); g.box(['ceramic', '#4c5a50'], 1.7, 0.3, 1.7, 0, 0, 0); g.put('stone_head', 0, 0.3, 0, { v }); }
      stand(-10.8, -13.8, 1.36, 0.5, 'marble_statue', 1, 0.9, 'cat'); stand(-10.8, -18.2, 1.1, 0.5, 'modern_art', 1, 0.9, 'shapes'); stand(-11.4, -22.6, 1.1, 0.5, 'modern_art', 2, 0.7, 'plunge'); const e = st.at(-12, 0, ZB); hangPic(e, 7, -3.4, 1.3); hangPic(e, 2, -1.1, 1.3); hangPic(e, 3, 1.2, 1.3); hangPic(e, 11, 3.4, 1.3); f.put('display_case', -8.6, 0, -25.4, { v: 4, ry: 0.3 }); }

    // ── right: gift shop ──
    { const T: Surf = ['paint', '#ffd83a'], g = st.at(12, 0, 9.2); g.art((s) => s.box(['matte', '#ffd0e4'], 8.6, 0.02, 10.8, { p: [0.4, 0, 0] }), false);
      const sh: Item[][] = [[['plate', 0], ['plate', 1], ['plate', 2]], [['teacup', 0], ['teacup', 1], ['teacup', 2]], [['jar', 0], ['jar', 1], ['jar', 2], ['jar', 3]], [['vase_small', 0], ['vase_small', 1], ['vase_small', 2]], [['lava_lamp', 0], ['lava_lamp', 1], ['lava_lamp', 2]]];
      for (let i = 0; i < 4; i++) stockShelf(st.at(X - 0.24, 0, 13 - i * 2.1, -Math.PI / 2), [sh[i % 5]!, sh[(i + 1) % 5]!, sh[(i + 2) % 5]!, sh[(i + 3) % 5]!], { max: 5, pad: 0.06 });
      const q = st.at(14.4, 0, P1 + 0.15); q.put('china_cabinet', -1.6, 0, 0.26); stockShelf(q.at(0.3, 0, 0.26), [sh[4]!, sh[2]!, sh[0]!, sh[1]!], { max: 5, pad: 0.06 });
      const k = st.at(9.3, 0, 12.4, -Math.PI / 2 - 0.0); k.breaks({ name: 'Exit Through Here', hp: 160, value: 25, bits: 5 }, (k) => { k.boards(4, ['paint', '#e83c86'], 2.4, 0.92, 0.7, 0, 0, 0, { mat: 'wood' }).boards(4, T, 2.5, 0.06, 0.8, 0, 0.92, 0, { mat: 'wood' }); }); k.put('lucky_cat', -0.8, 0.98, 0, { v: 1 }); k.row([['vase_small', 3], ['teapot', 0], ['lava_lamp', 1], ['teacup', 3]], 4, -0.3, 0.95, 0.98, 0);
      for (const [x, z, v] of [[11.6, 11.2, 0], [13.6, 7.2, 1]] as const) { const t = st.at(x, 0, z, 0.2); t.put('table', 0, 0, 0, { v: 1 }); t.row(v ? [['jar', 2], ['plate', 3], ['jar', 1], ['plate', 1], ['jar', 0]] : [['teapot', 2], ['teacup', 0], ['vase_small', 4], ['teacup', 2], ['teapot', 3]], 5, -0.55, 0.55, 0.752, 0.16); t.row([['vase_small', 0], ['vase_small', 1], ['vase_small', 2], ['vase_small', 3]], 4, -0.5, 0.5, 0.752, -0.2); }
      f.put('gumball_machine', 9.2, 0, 7.6); f.put('gumball_machine', 9.2, 0, 6.9, { v: 1 }); f.put('atm', 10.6, 0, 14.5, { ry: Math.PI }); f.put('jukebox', 12.6, 0, 14.4, { ry: Math.PI }); for (const [x, z, v] of [[8.9, 5.6, 0], [11.4, 5.4, 1], [8.7, 8.6, 2], [11.2, 13.3, 3]] as const) f.put('balloon', x, 0, z, { v });
      card(st.at(X, 0, 9.2, -Math.PI / 2), 'shop', 5.4, 1.18, 0, 3.4, 0.03); }
    { f.put('vending_machine', 14.4, 0, 14.45, { ry: Math.PI }); const g = st.at(12.2, 0.012, 9, 0.3); g.put('pallet', 0, 0, 0); g.stack('cardboard_box', 2, 0, 0.153, 0, { spread: 1.03 }); st.at(14.6, 0.012, 10.2, -0.4).stack('cardboard_box', 2, 0, 0, 0, { spread: 1.03, v: 1 }); for (let i = 0; i < 6; i++) f.put('garden_gnome', 10.6 + (i % 3) * 0.7, 0.012, 7.4 - Math.floor(i / 3) * 0.7, { ry: -0.5, v: i % 3 }); }
    // ── right: suits ──
    { const g = st.at(X, 0, (P1 + P2) / 2, -Math.PI / 2); rug(st.at(14.3, 0, (P1 + P2) / 2, 0), 2.2, 10.6, '#1c2c50', '#3a5a9a', '#e0b04c'); for (let i = 0; i < 7; i++) g.put('knight_armor', -4.8 + i * 1.6, 0, 0.62, { v: i % 2 }); label(g, 'suits', 0, 2.85, 0.03, 1.5);
      for (const x of [-4, -2, 2, 4]) g.breaks({ name: 'Family Crest, Adopted', mat: 'metal', hp: 40, value: 20, bits: 4, sound: 'gong_tin' }, (g) => g.art((s) => { for (const [k, c, z] of [[1, '#c8ced8', 0.02], [0.88, x % 4 ? '#a8202c' : '#e0b04c', 0.06]] as const) s.geo([k === 1 ? 'steel' : 'paint', c], new THREE.ExtrudeGeometry(new THREE.Shape([[-0.42, 0.48], [0, 0.4], [0.42, 0.48], [0.4, -0.06], [0.24, -0.38], [0, -0.58], [-0.24, -0.38], [-0.4, -0.06]].map((q) => new THREE.Vector2(q[0]! * k, q[1]! * k))), { depth: 0.05, bevelEnabled: false }), { p: [x, 3.35, z] }); s.box(GOLD, 0.62, 0.1, 0.02, { p: [x, 3.42, 0.12] }).box(GOLD, 0.1, 0.78, 0.02, { p: [x, 3.33, 0.12] }); for (const q of [-1, 1]) s.box(['steel', '#c8ced8'], 0.05, 1.7, 0.02, { p: [x, 3.33, 0.01], r: [0, 0, q * 0.75] }).box(GOLD, 0.28, 0.05, 0.05, { p: [x + q * 0.46, 2.88, 0.03], r: [0, 0, q * 0.75] }); }));
      for (const [i, z] of [2, -2.6, -7.2].entries()) f.put('display_case', 10.8, 0, z, { v: (i + 2) % EXHIBITS.length, ry: -0.6 }); f.put('sarcophagus', 13, 0, P2 + 0.62 + 0.15, { v: 1 }); f.put('sarcophagus', 15, 0, P2 + 0.62 + 0.15, { v: 0 }); hangPic(st.at(14.25, 0, P1 - 0.15, Math.PI), 10, 0, 1.3); }
    // ── right: space ──
    { f.art((s) => s.cyl(['matte', '#3a3450'], 2.1, 2.3, 0.2, { p: [13.2, 0.1, -14.4] }, 'y', 26).torus(glow('#8f7aff', 1.3), 2.16, 0.03, { p: [13.2, 0.17, -14.4], r: [Math.PI / 2, 0, 0] }, 6.3, 34)).solidCyl(2.2, 0.2, 13.2, 0, -14.4); f.put('meteorite', 13.2, 0.2, -14.4, { ry: 0.5 }); label(st.at(13.2, 0, -14.4, -0.7), 'meteor', 0, 0.3, 2.3, 0.7);
      f.put('space_capsule', 14.4, 0, -23.6, { ry: -0.6 }); label(st.at(14.4, 0, -23.6, -0.6), 'pod', 0, 0.3, 1.5, 0.7); f.put('server_rack', 16.3, 0, -18.2, { ry: -Math.PI / 2 }); f.put('server_rack', 16.3, 0, -19.3, { ry: -Math.PI / 2 }); f.art((s) => s.box(['matte', '#241c42'], 9.3, 0.02, 16.6, { p: [12.3, 0, -18.5] }).box(glow('#8f7aff', 0.9), 9.4, 0.016, 16.7, { p: [12.3, 0, -18.5] }), false); f.put('radar_dish', 10.2, 0.01, -24, { ry: 0.4 }); f.put('missile', 9.4, 0.01, -15.4, { ry: 0.12 }); f.put('tv_old', 16.3, 0.01, -21, { ry: -1.5, v: 1 }); f.put('display_case', 9.8, 0.01, -19.4, { v: 0, ry: -0.7 }); }

    // ── wing signs, banners, housekeeping ──
    const sign = (id: string, x: number, z: number) => { const g = st.at(x, 0, z); g.art((s) => { s.box(GOLD, 3.1, 0.74, 0.06, { p: [0, 4.02, 0] }); for (const k of [-1.2, 1.2]) s.cyl(GOLD, 0.02, 0.02, 0.4, { p: [k, 4.5, 0] }, 'y', 5); }, false); card(g, id, 3, 0.625, 0, 4.02, 0.035); card(g, id, 3, 0.625, 0, 4.02, -0.035, Math.PI); g.plate(3, 0.625, 0, 4.02, 0.035).plate(3, 0.625, 0, 4.02, -0.035, Math.PI); };
    sign('w_art', -9.6, 9.2); sign('w_pots', -9.6, P1 - 0.6); sign('w_stone', -9.6, P2 - 0.6); sign('w_gift', 9.6, 9.2); sign('w_arms', 9.6, P1 - 0.6); { const g = st.at(9.5, 0, P2 + 0.03); g.art((s) => s.box(GOLD, 3.9, 0.94, 0.06, { p: [0, 5.75, -0.02] }), false); } sign('w_space', 9.6, P2 + 0.7);
    COLS.slice(0, 6).forEach((z, i) => { for (const sd of [-1, 1]) { if (sd > 0 && z < P2) continue; const g = st.at(sd * (N - 0.68), 0, z - 2.75, -sd * Math.PI / 2); g.breaks({ name: 'Coming Down Soon', mat: 'fabric', hp: 25, value: 10, bits: 2, soft: true }, (g) => { g.art((s) => s.cyl(GOLD, 0.03, 0.03, 1.24, { p: [0, B + 0.1, 0.02] }, 'x', 6), false); for (const r of [0, Math.PI]) card(g, `ban${(i + (sd > 0 ? 2 : 0)) % 4}`, 0.92, 2.2, 0, B - 1.02 - 0.0, r ? 0.012 : 0.026, r); }); } });
    { const e = st.at(0, 0, ZF, Math.PI); e.art((s) => { s.box(TRIM, 4, 4.1, 0.16, { p: [0, 2.05, 0.04] }); for (const sd of [-1, 1]) { s.box(WOOD, 1.7, 3.8, 0.1, { p: [sd * 0.87, 1.9, 0.12] }); for (const y of [0.9, 2.1, 3.2]) s.box(['wood', '#7a4230'], 1.3, 0.9, 0.05, { p: [sd * 0.87, y, 0.18] }); s.cyl(GOLD, 0.03, 0.03, 0.7, { p: [sd * 0.16, 1.5, 0.27] }, 'y', 8); } }); for (const [id, w, h, x, y] of [['touch', 1.5, 0.656, -4.4, 2.2], ['days', 1.7, 0.85, 4.4, 2.3]] as const) e.breaks({ name: id === 'days' ? 'Zero Days' : 'Touched', mat: 'paper', hp: 16, value: 10, bits: 1 }, (e) => card(e, id, w, h, x, y, 0.1)); card(e, 'name', 8, 1, 0, 6.6, 0.06); }
    for (const [x, z] of [[-7.95, 10], [7.95, 4.5], [-7.95, -6.5], [7.95, -1], [-7.95, -17.5], [7.95, -12]] as const) f.put('fire_extinguisher', x, 0, z, { ry: x > 0 ? Math.PI / 2 : -Math.PI / 2 });

    b.lamp([-12.6, 3.7, 8.8], 0xffd8a0, 26, 12); b.lamp([12.6, 3.7, 8.8], 0xffc8e0, 26, 12); b.lamp([-12.4, 3.6, -4], 0xffcf90, 26, 13); b.lamp([12.4, 6, -17], 0xa48cff, 60, 16);
    st.ground(58, '#e9dfcb', 'ceramic', (g, px, m, rng) => { tiles(g, px, m, 1, ['#efe6d2', '#4a5c56'], 'rgba(60,50,40,0.4)', rng, 0.09); });
    st.finish();
  },
};
