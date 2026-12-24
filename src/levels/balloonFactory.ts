import * as THREE from 'three';
import type { LevelDef } from '../core/types';
import type { PropId } from '../core/catalog';
import { sculpt, type Surf } from '../core/sculpt';
import { ARENA } from '../props/venues/balloon-fx';
import { letterV } from '../props/venues/balloon-models';
import { along, lands } from '../props/landmarks';
import { fuseModel } from '../props/smash/fuse';
import { beamMat, deg, fade, speckle, Stage, tiles, type Frame } from './kit';
import { pine, ridge, stockTable, tree } from './scenery';

const X = 15, ZF = 15, ZB = -21, H = 10, L = ZF - ZB, ZC = (ZF + ZB) / 2, DOOR = 9.6, DW = 5.2, DH = 5;
const glow = (c: string, k = 1.3): Surf => ['glow', new THREE.Color(c).multiplyScalar(k).getHex()];
const CREAM: Surf = ['matte', '#f7dfc0'], PINK: Surf = ['matte', '#f58ab4'], BERRY: Surf = ['paint', '#e0407c'], TEAL: Surf = ['paint', '#17a99b'], YEL: Surf = ['paint', '#ffc526'], RED: Surf = ['paint', '#f0364c'], PURP: Surf = ['paint', '#8a4fe0'], BLUE: Surf = ['paint', '#2f8df0'], DARK: Surf = ['matte', '#33303f'], STEEL: Surf = ['steel', '#b4bcc6'], WOOD: Surf = ['wood', '#d9a566'];

/** Toothed wheel facing +Z, one draw. */
function cog(r: number, n: number, c: Surf) {
  const s = sculpt(); s.tube(c, r, r * 0.72, 0.18, {}, 'z', 24).cyl(c, r * 0.24, r * 0.24, 0.22, {}, 'z', 14).cyl(STEEL, r * 0.1, r * 0.1, 0.27, {}, 'z', 10); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; s.box(c, r * 0.24, r * 0.26, 0.17, { p: [Math.sin(a) * r * 1.08, Math.cos(a) * r * 1.08, 0], r: [0, 0, -a] }); } for (let i = 0; i < 5; i++) { const a = i * 1.2566; s.box(c, r * 0.17, r * 0.6, 0.12, { p: [Math.sin(a) * r * 0.48, Math.cos(a) * r * 0.48, 0], r: [0, 0, -a] }); } return fuseModel(s.build());
}
function hall(st: Stage) {
  const f = st.root;
  /** Candy-striped sheet wall; y0 > 0 leaves an opening below. */
  const wall = (g: Frame, w: number, y0 = 0) => {
    g.art((s) => {
      const n = Math.max(2, Math.round(w / 1.3)); for (let i = 0; i < n; i++) s.box(i % 2 ? PINK : CREAM, w / n, H + 0.6 - y0, i % 2 ? 0.2 : 0.26, { p: [-w / 2 + (i + 0.5) * (w / n), (H + 0.6 + y0) / 2, 0] });
      if (!y0) { s.box(BERRY, w, 1.25, 0.34, { p: [0, 0.62, 0] }); s.box(YEL, w, 0.1, 0.38, { p: [0, 1.27, 0] }); s.box(DARK, w, 0.16, 0.38, { p: [0, 0.08, 0] }); }
    }, false); g.solid(w, H - y0, 0.34, 0, y0, 0, 'metal');
  };
  for (const sd of [-1, 1]) wall(st.at(sd * X, 0, ZC, sd * -Math.PI / 2), L); wall(st.at(0, 0, ZF, Math.PI), X * 2);
  const in0 = DOOR - DW / 2, out = X - DOOR - DW / 2; wall(st.at(0, 0, ZB), in0 * 2); for (const sd of [-1, 1]) { wall(st.at(sd * (X - out / 2), 0, ZB), out); wall(st.at(sd * DOOR, 0, ZB), DW, DH); f.art((s) => { for (const e of [-1, 1]) for (let i = 0; i < 8; i++) s.box(i % 2 ? YEL : DARK, 0.26, DH / 8, 0.5, { p: [sd * DOOR + (e * DW) / 2, (i + 0.5) * (DH / 8), ZB] }); for (let i = 0; i < 8; i++) s.box(i % 2 ? DARK : YEL, DW / 8, 0.26, 0.5, { p: [sd * DOOR - DW / 2 + (i + 0.5) * (DW / 8), DH, ZB] }); s.box(TEAL, DW - 0.3, 0.5, 0.44, { p: [sd * DOOR, DH + 0.42, ZB + 0.12] }); }); }
  f.solid(X * 2 + 0.6, 0.5, L + 0.6, 0, H + 0.6, ZC, 'metal'); // or bottles leave through the roof
  // Columns, trusses and a sawtooth of skylights.
  f.art((s) => {
    s.box(['matte', '#e8c4d4'], X * 2, 0.2, L + 0.4, { p: [0, H + 0.7, ZC] });
    for (let z = ZF - 3; z > ZB; z -= 6) {
      for (const sd of [-1, 1]) { s.box(TEAL, 0.36, H, 0.42, { p: [sd * (X - 0.3), H / 2, z] }); s.box(YEL, 0.42, 0.5, 0.48, { p: [sd * (X - 0.3), 0.25, z] }); s.cyl(TEAL, 0.11, 0.11, 2.4, { p: [sd * (X - 1.1), H - 1.5, z], r: [0, 0, sd * 0.85] }, 'y', 6); }
      s.box(YEL, X * 2, 0.17, 0.2, { p: [0, H - 0.85, z] }); s.box(YEL, X * 2, 0.17, 0.2, { p: [0, H + 0.45, z] }); for (let i = 0; i < 14; i++) s.box(YEL, 0.09, 1.7, 0.09, { p: [-X + (i + 0.5) * (X / 7), H - 0.2, z], r: [0, 0, i % 2 ? 0.8 : -0.8] });
    }
    for (let z = ZF - 6; z > ZB; z -= 6) for (const x of [-9.4, 0, 9.4]) { s.box(glow('#d8f2ff', 1.15), 6.6, 0.06, 3.2, { p: [x, H + 0.58, z] }); for (let i = 0; i <= 4; i++) s.box(CREAM, 0.09, 0.1, 3.3, { p: [x - 3.3 + i * 1.65, H + 0.55, z] }); s.box(CREAM, 6.7, 0.1, 0.1, { p: [x, H + 0.55, z] }); }
    // Pipework in every colour the paint shop had left.
    for (const [x, y, r, c] of [[-13.9, 6.4, 0.24, BLUE], [-13.7, 5.8, 0.15, RED], [13.9, 6.6, 0.24, PURP], [13.8, 6.05, 0.13, YEL]] as const) { s.cyl(c, r, r, L - 0.6, { p: [x, y, ZC] }, 'z', 10); for (let z = ZF - 3; z > ZB; z -= 6) s.cyl(STEEL, r * 1.25, r * 1.25, 0.16, { p: [x, y, z + 1.4] }, 'z', 10); }
  }, false);
  const mat = beamMat(0xfff0d0, 0.018), top = H - 0.4; for (const [x, z] of [[-9.4, 3], [0, -3], [9.4, -9], [0, 9]] as const) { const g = new THREE.BoxGeometry(3.4, top, 2.2, 1, 4, 1), p = g.attributes.position!; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - p.getY(i) * 0.12); g.translate(x, top / 2, z); st.push(mat, fade(g, (_x, y) => (y / top) ** 1.5 * 0.8), false); }
}
/** A belt with the day's output on it, running along z. Goes a length at a time. */
function belt(st: Stage, x: number, z0: number, z1: number) {
  const len = z0 - z1, f = st.at(x, 0, (z0 + z1) / 2), n = Math.round(len / 3.4), l = len / n; for (let k = 0; k < n; k++) f.breaks({ name: 'Supply Chain', mat: 'metal', hp: 130, value: 45, bits: 6 }, (f) => { const a = -len / 2 + k * l, b = a + l, m = (a + b) / 2, here = (z: number) => z >= a - 0.01 && (z < b - 0.01 || k === n - 1); f.art((s) => {
    s.box(['rubber', '#3a3350'], 0.96, 0.08, l, { p: [0, 0.84, m] }); for (const sd of [-1, 1]) { s.box(RED, 0.1, 0.24, l + (k % (n - 1) ? 0 : 0.05), { p: [sd * 0.53, 0.8, m + (k ? (k < n - 1 ? 0 : 0.025) : -0.025)] }); s.box(YEL, 0.02, 0.06, l, { p: [sd * 0.585, 0.82, m] }); }
    for (let z = -len / 2 + 0.4; z < len / 2; z += 0.55) if (here(z)) s.box(['matte', '#574d74'], 0.92, 0.008, 0.06, { p: [0, 0.882, z] }); for (let z = -len / 2 + 0.6; z <= len / 2; z += 2.6) if (here(z)) for (const sd of [-1, 1]) s.box(BLUE, 0.1, 0.76, 0.1, { p: [sd * 0.46, 0.38, z] }); for (const e of [-1, 1]) if (here((e * len) / 2)) s.cyl(STEEL, 0.13, 0.13, 1.0, { p: [0, 0.78, (e * len) / 2] }, 'x', 12);
  }); f.block(1.16, 0.88, l, 0, 0, m, 'metal'); }); f.shade(1.16, len, 0, 0); return 0.885;
}
/** Racking, facing +Z. Beam tops at 0.1, 1.5, 2.9. */
function rack(f: Frame, w: number, load: readonly (readonly (readonly [PropId, number?])[] | null)[]) {
  const d = 0.9, Y = [0.1, 1.5, 2.9]; f.breaks({ name: 'Shelf Esteem', mat: 'metal', hp: 170, value: 80, bits: 7 }, (f) => { f.art((s) => { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) s.box(PURP, 0.09, 3.9, 0.09, { p: [x, 1.95, z] }); for (const y of Y) { for (const z of [-d / 2, d / 2]) s.box(YEL, w, 0.12, 0.05, { p: [0, y - 0.07, z] }); s.box(WOOD, w - 0.1, 0.03, d, { p: [0, y - 0.016, 0] }); } });
  for (const y of Y) f.solid(w, 0.09, d, 0, y - 0.09, 0, 'wood'); for (const x of [-w / 2, w / 2]) f.solid(0.09, 3.9, d + 0.4, x, 0, -0.2, 'metal'); }); load.forEach((l, i) => { if (l) f.fill(l, w - 0.4, Y[i]!, 0, { pad: 0.16, max: 7, clear: 1.25, depth: 0.85 }); });
}
/** Overhead sign on two rods. */
const hung = (st: Stage, t: string, w: number, h: number, x: number, y: number, z: number, bg: string, fg = '#fff3dc', ry = 0) => { const f = st.at(x, 0, z, ry); f.art((s) => { s.box(['paint', bg], w + 0.2, h + 0.2, 0.1, { p: [0, y, -0.06] }); for (const k of [-w * 0.4, w * 0.4]) s.cyl(STEEL, 0.02, 0.02, H - y, { p: [k, (H + y) / 2, -0.06] }, 'y', 4); }, false); f.sign(t, w, h, 0, y, 0, { bg, fg }); st.at(x - Math.sin(ry) * 0.12, 0, z - Math.cos(ry) * 0.12, ry + Math.PI).sign('YOU ARE GOING THE WRONG WAY', w, h, 0, y, 0, { bg, fg }); };
const word = (f: Frame, t: string, step: number, s: number, y = 0) => { const n = t.length; [...t].forEach((c, i) => { if (c !== ' ') f.put('balloon_letter', (i - (n - 1) / 2) * step, y, 0, { v: letterV(c), s }); }); };

export const balloonFactory: LevelDef = {
  id: 'balloon_factory', name: 'Blowhard Balloon Co.', blurb: 'Under pressure since 1954. Please do not point at the merchandise.', space: 'indoor', accent: '#ff6fb8',
  poster: 'radial-gradient(ellipse 8.5% 27% at 27% 36%, #ffd0e4 0 8%, #ff4f8f 30% 92%, transparent 95%), radial-gradient(ellipse 8.5% 27% at 44% 29%, #fff4c0 0 8%, #ffc526 30% 92%, transparent 95%), radial-gradient(ellipse 8.5% 27% at 61% 37%, #d4f0ff 0 8%, #2f9dff 30% 92%, transparent 95%), radial-gradient(ellipse 8.5% 27% at 78% 28%, #e4d4ff 0 8%, #8a4fe0 30% 92%, transparent 95%), linear-gradient(100deg, transparent 49.1%, #a8356c 49.4% 50.2%, transparent 50.5%) 40% 100%/40% 58% no-repeat, linear-gradient(82deg, transparent 49.1%, #a8356c 49.4% 50.2%, transparent 50.5%) 62% 100%/40% 56% no-repeat, linear-gradient(#17a99b, #0f7f76) 50% 100%/44% 20% no-repeat, linear-gradient(#ffc526, #ffc526) 50% 81%/48% 3% no-repeat, repeating-linear-gradient(90deg, #ffb3cf 0 7%, #fff2dc 7% 14%)',
  sky: { top: 0x3f9bea, horizon: 0xd8f1ff, ground: 0xe8b8c4, sun: [0.32, 0.86, 0.42], sunColor: 0xfff1d6, sunIntensity: 1.15, ambient: 0xfff4fa, ambientIntensity: 0.72 },
  spawn: { p: [0, 0, 12.4], yaw: 0 }, bounds: { min: [-X + 0.25, 0, ZB + 0.3], max: [X - 0.25, 9, ZF - 0.25] },
  build(b) {
    const st = new Stage(b, 54), f = st.root; st.shadowMin = 0.5; Object.assign(ARENA, { x: X - 0.6, y0: 0.2, y1: H - 1.2, z0: ZB + 0.8, z1: ZF - 0.6 }); hall(st);

    // ── centre: the most irresponsible place for a static generator ──
    const dais = st.at(0, 0, -0.6); dais.art((s) => { s.cyl(CREAM, 1.5, 1.6, 0.16, { p: [0, 0.08, 0] }, 'y', 28).torus(['paint', '#ff6fb8'], 1.52, 0.05, { p: [0, 0.15, 0], r: [1.571, 0, 0] }, 6.3, 30); }).solidCyl(1.5, 0.16, 0, 0, 0); dais.put('static_ball', 0, 0.16, 0);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.7854; dais.put('balloon_bunch', Math.sin(a) * 2.55, 0, Math.cos(a) * 2.55, { v: i % 3, ry: i }); }
    f.put('balloon_arch', 0, 0, 6.6, { v: 0, s: 1.4 }); f.breaks({ name: 'Point Taken', mat: 'metal', hp: 40, value: 20, bits: 3 }, (f) => { f.sign('NO SHARP OBJECTS\nNO SHARP REMARKS', 1.5, 0.42, 0, 0.55, 1.05, { bg: '#ffc526', fg: '#33303f', border: '#33303f' }); st.at(0, 0, 0.97, Math.PI).sign('YOU BROUGHT\nSOMETHING SHARP', 1.5, 0.42, 0, 0.55, 0, { bg: '#ffc526', fg: '#33303f', border: '#33303f' }); f.art((s) => s.box(DARK, 1.6, 0.52, 0.06, { p: [0, 0.55, 1.01] }).box(DARK, 0.08, 0.32, 0.06, { p: [-0.6, 0.16, 1] }).box(DARK, 0.08, 0.32, 0.06, { p: [0.6, 0.16, 1] })); f.solid(1.6, 0.8, 0.08, 0, 0, 1.01, 'metal'); });

    // ── the request, on a gantry nobody can miss ──
    const gz = -10.2, gy = 3.6; f.art((s) => { s.box(TEAL, 13, 0.24, 0.9, { p: [0, gy - 0.12, gz] }); s.box(YEL, 13.1, 0.1, 0.94, { p: [0, gy - 0.2, gz] }); for (const x of [-6.3, 6.3]) { s.box(TEAL, 0.36, gy, 0.36, { p: [x, gy / 2, gz] }); for (let i = 0; i < 5; i++) s.box(i % 2 ? YEL : DARK, 0.4, 0.2, 0.4, { p: [x, 0.1 + i * 0.2, gz] }); s.box(TEAL, 1.6, 0.14, 0.2, { p: [x - Math.sign(x) * 0.6, gy - 0.7, gz], r: [0, 0, -Math.sign(x) * 0.8] }); } });
    f.solid(13, 0.24, 0.9, 0, gy - 0.24, gz, 'metal'); for (const x of [-6.3, 6.3]) f.solid(0.4, gy, 0.4, x, 0, gz, 'metal'); word(st.at(0, gy, gz), 'DO NOT POP', 1.17, 1.45);

    // ── back: recreation ──
    st.at(0, 0, -16.4).put('bouncy_castle', 0, 0, 0); for (const [x, z] of [[-1, 0.5], [0, -0.3], [1, 0.4]] as const) f.put('garden_gnome', x, 0.565, -16.4 + z, { v: x + 1, ry: x * -0.3 }); f.put('balloon_dog', -0.5, 0.565, -15.4, { v: 1 }); f.put('balloon_dog', 0.6, 0.565, -15.6, { v: 2, ry: 0.5 });
    f.art((s) => { s.box(YEL, 11.6, 2.5, 0.16, { p: [0, 7.65, ZB + 0.24] }); for (let i = 0; i < 24; i++) for (const y of [6.44, 8.86]) s.sphere(glow('#fff0b0', 1.4), 0.075, { p: [-5.64 + i * 0.49, y, ZB + 0.34] }, 6); }, false); f.sign('BLOWHARD BALLOON CO.', 11, 1.45, 0, 8, ZB + 0.335, { bg: '#c81f60', fg: '#fff3dc' }); f.sign('IF IT IS NOT ROUND, IT IS NOT FINISHED', 11, 0.66, 0, 6.93, ZB + 0.335, { bg: '#17a99b', fg: '#fff3dc' });
    for (const [x, v] of [[-3.7, 1], [3.7, 2], [-4.6, 0], [4.6, 0]] as const) f.put('balloon_bunch', x, 0, Math.abs(x) > 4 ? -14.6 : -13.2, { v });

    // ── left: the line. Goo in, balloons out ──
    ([[7.6, 0], [2.6, 1], [-2.4, 2], [-7.4, 0]] as const).forEach(([z, v]) => { f.put('latex_vat', -13.1, 0, z, { v, ry: Math.PI / 2 }); f.breaks({ name: 'Goo, Interrupted', mat: 'metal', hp: 40, value: 8, bits: 3, piece: 2 }, (f) => f.solid(0.3, 0.3, 0.3, -13.2, 2.25, z + 0.55, 'metal').solid(0.3, 1.3, 0.5, -13.25, 2.5, z + 0.75, 'metal').solid(0.4, 2, 0.6, -13.4, 3.8, z + 1.3, 'metal').art((s) => s.pipe(['paint', ['#ff4fa8', '#ffc400', '#27c4ff'][v]!], [[-13.8, 5.8, z + 1.6], [-13.4, 5.2, z + 1.5], [-13.3, 3.4, z + 0.9], [-13.2, 2.4, z + 0.55]], 0.09, 14, 8).cyl(STEEL, 0.13, 0.17, 0.2, { p: [-13.2, 2.35, z + 0.55] }, 'y', 10), false)); });
    const bx = -7.9, by = belt(st, bx, 9.4, -7.6); ([['balloon_dog', 0], ['party_popper_box', 0], ['balloon_dog', 1], ['water_balloon_crate', 0], ['balloon_dog', 2], ['party_popper_box', 1], ['balloon_dog', 3], ['water_balloon_crate', 0]] as const).forEach(([id, v], i, a) => { for (const k of [0, 1]) f.put(id, bx, by, 8.8 - (i + k * a.length) * 1.03, { v, ry: id === 'balloon_dog' ? 1.571 : st.r(-0.2, 0.2) + 1.571 }); });
    for (const [i, z] of [6.6, 2.2, -2.2, -6.2].entries()) f.put('inflator', -9.15, 0, z, { v: i % 3, ry: Math.PI / 2 }); f.put('balloon_press', -8.2, 0, -9.3, { ry: 0.3 }); f.put('balloon_press', -12.8, 0, -12, { ry: Math.PI / 2 }); for (const z of [4.9, 5.35, 0.3]) f.put('paint_can', -12.9, 0, z, { v: Math.abs(Math.round(z)) % 3 }); f.put('server_rack', -13.9, 0, -4.9, { ry: Math.PI / 2 });
    hung(st, 'STEP 1: MAKE ROUND', 3.4, 0.5, -8.2, 5.5, 4.6, '#e0407c'); hung(st, 'STEP 2: REGRET NOTHING', 3.4, 0.5, -8.2, 4.9, -4.4, '#8a4fe0');

    // ── right: gas. One of these shelves is lying ──
    const gas = (z: number, n: number, v: (i: number) => number, sign: string, bg: string, fg: string) => { const g = st.at(13.9, 0, z, -Math.PI / 2), w = n * 0.42 + 0.3; g.breaks({ name: 'Loosely Secured', mat: 'metal', hp: 90, value: 60 }, (g) => { g.art((s) => { s.box(STEEL, w, 0.06, 0.06, { p: [0, 0.95, 0.72] }).box(STEEL, w, 0.06, 0.06, { p: [0, 0.5, 0.72] }); for (const x of [-w / 2, w / 2]) s.box(['paint', bg], 0.12, 1.05, 1.66, { p: [x, 0.52, -0.13] }); }); for (const x of [-w / 2, w / 2]) g.solid(0.2, 1.05, 1.66, x, 0, -0.13, 'metal'); for (const y of [0.47, 0.92]) g.solid(w, 0.06, 0.1, 0, y, 0.72, 'metal'); }); g.art((s) => s.box(['paint', bg], w + 0.2, 1.0, 0.1, { p: [0, 2.55, -0.62] })); // sides reach the wall, or the player slips in behind; bullets pass between the rails
      for (let i = 0; i < n; i++) for (const r of [0, 1]) g.put('helium_tank', (i - (n - 1) / 2) * 0.42, 0, -0.2 + r * 0.5, { v: v(i + r) }); g.sign(sign, w, 0.88, 0, 2.55, -0.56, { bg, fg }); };
    gas(7.4, 7, (i) => i % 3, 'HELIUM\nCANNOT EXPLODE. WE CHECKED.', '#2f8df0', '#fff3dc'); gas(2.9, 4, () => 3, 'HYDROGEN\nWE ALSO CHECKED THIS', '#ffc526', '#c81f28'); f.put('fire_extinguisher', 13.7, 0, 5.2); f.put('fire_extinguisher', 13.7, 0, 1.2);
    for (const [i, z] of [-3.6, -8.2, -12.8].entries()) rack(st.at(14.0, 0, z, -Math.PI / 2), 3.8, [[[['party_popper_box', 0], ['party_popper_box', 1]], [['water_balloon_crate']], [['balloon_dog', i], ['balloon_dog', (i + 1) % 4]]] as const, [[['water_balloon_crate']], [['party_popper_box', 1], ['cardboard_box']], [['party_popper_box', 0]]] as const, [[['party_popper_box', 0], ['water_balloon_crate']], [['balloon_dog', 0], ['balloon_dog', 3]], [['party_popper_box', 1]]] as const][i]!);
    const load = (x: number, z: number, r: number, id: PropId, n: number, vs?: number[]) => { const p = st.at(x, 0, z, r); p.put('pallet', 0, 0, 0); p.stack(id, n, 0, 0.153, 0, { vs, spread: 1.03 }); };
    load(7.4, 7.2, 0.25, 'party_popper_box', 2, [0, 1]); load(9.3, 5.4, -0.2, 'party_popper_box', 2, [1, 0]); load(7, -4.6, 0.15, 'party_popper_box', 2, [1, 0, 1]); load(9.6, -9.6, -0.3, 'water_balloon_crate', 1); load(9.8, -5.4, 0.3, 'cardboard_box', 2); f.stack('water_balloon_crate', 3, 7.2, 0, 1.3, { ry: 0, spread: 1.04, levels: 1 }); f.put('water_balloon_crate', 6.8, 0.31, 1.3); f.put('water_balloon_crate', 7.6, 0.31, 1.3);
    stockTable(st.at(9.6, 0, 1.2, -0.5), [['balloon_dog', -0.42, 0, { v: 0, ry: 0.4 }], ['balloon_dog', 0, 0.05, { v: 2 }], ['balloon_dog', 0.42, 0, { v: 1, ry: -0.4 }]]); f.put('inflator', 6.6, 0, -8.1, { v: 1, ry: -0.5 }); f.put('static_ball', 10.4, 0, -14.6); for (const [x, z, v] of [[8.6, -13.4, 0], [11.8, -13, 1], [9, -16.6, 2], [11.6, -16.4, 0]] as const) f.put('balloon_bunch', x, 0, z, { v });
    hung(st, 'SHIPPING: IT IS MOSTLY AIR', 3.8, 0.5, 9.2, 5.2, -2.2, '#17a99b');

    // ── overhead ──
    ([[-4.9, -3.4, 0, 0.5], [4.7, -4.4, 1, -0.3], [-10.6, -1.6, 2, 0], [10.6, 1.8, 3, -0.7], [-5, 6.4, 1, 0.6], [5.8, 7.4, 0, -2.5]] as const).forEach(([x, z, v, ry]) => f.put('balloon_giant', x, H - 0.75, z, { v, ry })); f.put('blimp', 7.4, H - 0.75, -12.6, { ry: -0.35 }); f.put('hot_air_balloon', -6.6, H - 0.75, -15.6, { ry: 0.4, s: 0.9 });
    ([[-1.6, 3.2, 3], [2.2, -7.2, 4], [-7.8, -7.4, 3], [9.6, -5.6, 3], [-11.4, 4.6, 4], [11.6, 7.2, 4], [0.4, 9.6, 4], [-10.6, 10.6, 3], [12.2, -17.6, 3], [-12, -16.6, 4], [0, -13.6, 3], [9.4, 11.6, 3]] as const).forEach(([x, z, v]) => f.put('balloon_bunch', x, H - 2.6, z, { v, s: 1.35, ry: x }));

    // ── a spare bottle by every inflator, and stock wherever there was a gap ──
    for (const [i, z] of [6.6, 2.2, -2.2, -6.2].entries()) { f.put('helium_tank', -10.1, 0, z + 0.62, { v: i % 3 }); f.put('helium_tank', -10.1, 0, z + 0.95, { v: i === 1 ? 3 : (i + 1) % 3 }); f.put('party_popper_box', -10.6, 0, z - 0.75, { v: i % 2, ry: st.r(-0.4, 0.4) }); }
    load(-10.4, -17.6, 0.2, 'cardboard_box', 2); load(-13.5, -17.4, 1.4, 'party_popper_box', 2, [0, 1, 0]); f.stack('party_popper_box', 3, 5.2, 0, -18.6, { vs: [0, 1], spread: 1.04 }); f.stack('party_popper_box', 3, -5.2, 0, -18.6, { vs: [1, 0], spread: 1.04 });
    for (const [x, z] of [[12.2, 5.1], [12.3, 1], [6.7, -10.6], [-6.7, -11.4], [5.4, -6.6], [-13.4, 9.7], [-3.6, 13.6], [3.6, 13.6]] as const) f.put('balloon', x, 0, z, { v: Math.round(Math.abs(x + z)) % 6, s: 1.1 }); // singles only: the player wedges in the notch between two

    for (const x of [-3.4, 3.4]) f.stack('crate_wood', 3, x, 0, -19.3, { spread: 1.04 }); load(5.2, -12.6, 0.3, 'cardboard_box', 2); load(-5.4, -7.9, -0.2, 'cardboard_box', 2); f.stack('cardboard_box', 4, 6.4, 0, 14.1, { spread: 1.03, levels: 3 }); f.stack('crate_wood', 3, -6.2, 0, 13.9, { spread: 1.04 });
    // Plain timber, which takes a bullet and does not pass it on: the firebreaks between one chain and the next.
    for (const [x, z, ry] of [[8.7, -1.3, 0.2], [8.5, -11.6, -0.3], [11.2, -3.2, 1.571], [11.2, -10.6, 1.571], [-13.4, -20, 0], [13.6, -20, 0], [-13.9, 5.1, 1.571], [-13.9, 0.1, 1.571], [-10.6, -8.6, 1.571]] as const) st.at(x, 0, z, ry).stack('crate_wood', x < -13.5 ? 2 : 3, 0, 0, 0, { vs: [0, 1, 2], spread: 1.04 });

    // ── along the lanes ──
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 8.6 - i * 3.9; f.put('balloon_bunch', sd * (i % 2 ? 5.6 : 5.2), 0, z - 1.4, { v: (i + (sd > 0 ? 1 : 0)) % 3 }); for (const k of [-0.55, 0.55]) f.put('balloon', sd * (5.5 + k * 0.4), 0, z + k + 0.4, { v: (i * 2 + (k > 0 ? 1 : 0) + (sd > 0 ? 3 : 0)) % 6, s: 0.95 + i * 0.03 }); }
    f.put('balloon_arch', -10.9, 0, -14.8, { v: 2, ry: 0.35 }); f.put('balloon_arch', 9.8, 0, 9.6, { v: 1, ry: -0.5 });

    // ── break room and quality control, either side of the door you came in by ──
    f.put('vending_machine', -13.9, 0, 12.6, { ry: Math.PI / 2 }); f.put('vending_machine', -13.9, 0, 11.3, { ry: Math.PI / 2, v: 1 }); f.put('gumball_machine', -12.6, 0, 14, { ry: Math.PI }); f.put('popcorn_machine', -11.2, 0, 13.9, { ry: Math.PI }); stockTable(st.at(-9, 0, 12.6, 0.3), [['jug_glass', -0.4, 0.1], ['can', -0.15, -0.1, { v: 0 }], ['can', 0.05, 0.12, { v: 1 }], ['balloon_dog', 0.4, 0, { v: 3 }]]); f.sign('TODAY IS SOMEBODY ELSE\'S BIRTHDAY', 4.4, 0.7, -9.4, 3.2, ZF - 0.24, { bg: '#8a4fe0', fg: '#fff3dc', border: '#ffc526' }, false, Math.PI);
    stockTable(st.at(11.6, 0, 12.9, deg(180)), [['printer', -0.3, 0], ['lucky_cat', 0.42, 0.1, { v: 1 }]]); f.put('balloon_bunch', 13.6, 0, 13.6, { v: 1 }); f.put('safe', 9.4, 0, 14, { ry: Math.PI }); f.sign('QUALITY CONTROL\nBANG = PASS', 3.8, 1.0, 10.6, 3.2, ZF - 0.24, { bg: '#17a99b', fg: '#fff3dc', border: '#ffc526' }, false, Math.PI);
    f.breaks({ name: 'Shelf Life', mat: 'metal', hp: 70, value: 40 }, (f) => { f.art((s) => { for (let i = 0; i < 4; i++) s.box(YEL, 1.75, 0.14, 0.7, { p: [-2.625 + i * 1.75, 3.93, ZF - 0.45] }); }, false); f.solid(7, 0.14, 0.7, 0, 3.86, ZF - 0.45, 'metal'); }); word(st.at(0, 4, ZF - 0.45, Math.PI), 'OH NO!', 1.05, 1.3); f.art((s) => { s.box(TEAL, 3.4, 3, 0.1, { p: [0, 1.5, ZF - 0.2] }); for (const x of [-0.78, 0.78]) s.box(['paint', '#fff3dc'], 1.44, 2.8, 0.1, { p: [x, 1.4, ZF - 0.24] }); for (const x of [-0.2, 0.2]) s.box(STEEL, 0.06, 0.6, 0.06, { p: [x, 1.2, ZF - 0.32] }); }); f.sign('NO EXIT\nBALLOONS HAVE FEELINGS (WE ASSUME)', 2.6, 0.5, 0, 2.2, ZF - 0.3, { bg: '#fff3dc', fg: '#e0407c' }, false, Math.PI);

    // ── the loading doors ──
    for (const x of [-7.6, -11.6]) f.put('tube_guy', x, 0, -19.4, { v: x < -10 ? 0 : 1 });
    f.breaks({ name: 'Boom Gate', mat: 'metal', hp: 70, value: 35 }, (f) => { f.art((s) => { for (const x of [-DOOR - 2.4, -DOOR + 2.4]) s.cyl(YEL, 0.08, 0.1, 1.05, { p: [x, 0.52, ZB - 0.5] }, 'y', 8); for (let i = 0; i < 10; i++) s.box(i % 2 ? RED : CREAM, 0.5, 0.13, 0.07, { p: [-DOOR - 2.25 + i * 0.5, 0.95, ZB - 0.5] }); }); f.solid(DW, 1.05, 0.2, -DOOR, 0, ZB - 0.5, 'metal'); });
    // The van, reversed in as far as physics allows. It has a sign to hold up; the doors and the load are fair game.
    const vx = DOOR, vz = ZB - 0.55; f.art((s) => { s.box(['paint', '#fff3dc'], 3.6, 3.5, 7, { p: [vx, 2.55, vz - 3.5] }); s.box(DARK, 3.3, 3.1, 0.06, { p: [vx, 2.5, vz + 0.02] }); s.box(BERRY, 3.7, 0.3, 7.1, { p: [vx, 0.75, vz - 3.5] }); for (const sd of [-1, 1]) { s.cyl(['rubber', '#1f1d26'], 0.48, 0.48, 0.34, { p: [vx + sd * 1.5, 0.48, vz - 1.6] }, 'x', 16); s.box(glow('#ff3040', 1.1), 0.24, 0.14, 0.05, { p: [vx + sd * 1.45, 0.75, vz + 0.06] }); }
    });
    for (const sd of [-1, 1]) st.at(vx + sd * 1.86, 0, vz + 0.3, sd * 0.35).breaks({ name: 'Rear Exit', mat: 'metal', hp: 40, value: 40 }, (f) => f.box(['paint', '#fff3dc'], 0.08, 3.2, 1.6, 0, 0.9, 0, { mat: 'metal' }));
    for (let i = 0; i < 12; i++) f.breaks({ name: 'Mostly Air', mat: 'paper', hp: 14, value: 8, bursts: [['paper', 8]] }, (f) => f.art((s) => s.box(['matte', ['#8a4fe0', '#ff6fb8', '#17a99b', '#ffc526'][i % 4]!], 0.95, 0.66, 0.1, { p: [vx - 1.05 + (i % 3) * 1.05, 1.35 + Math.floor(i / 3) * 0.7, vz + 0.03] })));
    f.sign('CAUTION: LIGHT LOAD', 3.2, 0.3, DOOR, 0.75, ZB - 0.47, { bg: '#ffc526', fg: '#33303f' }); f.solid(DW, DH, 0.2, DOOR, 0, ZB - 0.6, 'metal');
    f.put('car_sedan', -10.4, 0, -28.4, { ry: 1.9, v: 1 }); f.put('mailbox', -7.6, 0, -24.4); f.put('flamingo', -11.8, 0, -24.6, { ry: 0.6 }); f.put('flamingo', -12.6, 0, -25.2, { ry: -0.4 }); f.put('hot_air_balloon', -13.6, 15.5, -36, { ry: 1 });
    for (const [x, z, h] of [[-19, -37, 7], [-7, -41, 6], [-2.5, -36, 5.5], [-25, -31, 6.5], [-30, -42, 8], [-14, -46, 7]] as const) tree(st.at(x, 0, z), h, '#3f7f3a', '#a8d860', false); for (const [x, z] of [[-22, -47], [-10, -50], [-34, -36]] as const) pine(st.at(x, 0, z), 9); ridge(st, 85, -0.6, 1.5, 5, 13, '#8fc47a', 30, 0.6);
    f.art((s) => { for (let i = 0; i < 24; i++) s.box(CREAM, 0.12, 1.1, 0.08, { p: [-31 + i * 1.3, 0.55, -34] }); s.box(CREAM, 31, 0.1, 0.06, { p: [-16, 0.8, -34] }); for (const [x, y, z, r] of [[-26, 24, -75, 5], [-20, 25, -76, 4], [-31, 23, -76, 3.6], [-8, 31, -80, 5], [-3, 30, -80, 3.8]] as const) s.sphere(glow('#ffffff', 1), r, { p: [x, y, z], s: [1.4, 0.6, 0.8] }, 10);
      // The ones that got away.
      for (let i = 0; i < 16; i++) s.sphere(['ceramic', ['#ff2f4f', '#ffc800', '#1f9bff', '#ff5fb4', '#9a4cff'][i % 5]!], 0.3, { p: [-11 - st.r(0, 9), 6 + i * 0.7, -33 - st.r(0, 14)], s: [1, 1.2, 1] }, 7); }, false);

    // ── cogs, because a factory has cogs ──
    for (const [r, n, c, x, y, k] of [[1.15, 14, YEL, -4.4, 3.4, 0.5], [0.72, 9, RED, -2.62, 3.05, -0.78], [1.15, 14, PURP, 4.4, 3.4, -0.5], [0.72, 9, TEAL, 2.62, 3.05, 0.78]] as const) { const m = cog(r, n, c); m.position.set(x, y, ZB + 0.36); b.statics(m, []); b.tick((dt) => { m.rotation.z += dt * k; });
      // The level only draws its axle. When that goes, so does the wheel, still turning.
      f.breaks({ name: 'Second Gear', mat: 'metal', hp: 90, value: 60, bursts: [['sparks', 20]], also: (_p, h, w) => { const o = m.clone(); m.visible = false; w.debris(o, { vel: along(h).multiplyScalar(1.2).add(new THREE.Vector3(0, 1.6, 2.6)), spin: new THREE.Vector3(1.2, 0, k * 6), mass: 60, life: 10, onUpdate: lands(w, 'clank', 1, 0.15) }); } }, (f) => { f.art((s) => s.cyl(STEEL, r * 0.09, r * 0.09, 0.2, { p: [x, y, ZB + 0.22] }, 'z', 8), false); st.collide('metal', { k: 'cyl', r: r * 1.12, h: 0.2, axis: 'z', p: [x, y, ZB + 0.36] }); }); }

    b.lamp([0, 6.5, 2], 0xffe2c0, 26, 18); b.lamp([-10.4, 5, 0.2], 0xff9ad0, 34, 17); b.lamp([10.4, 5, -6.4], 0x9ad8ff, 34, 17); b.lamp([0, 6, -15], 0xffd0a0, 34, 18);
    st.outer(260, '#8fc46a');
    st.ground(72, '#8fc46a', 'concrete', (g, px, m, rng) => {
      speckle(g, px, m, rng, ['#7ab35a', '#a8d878', '#9ccc6a'], 700, 0.2, 1.4, 0.35); const o = px / 2, R = (x: number, z: number, w: number, d: number, c: string) => { g.fillStyle = c; g.fillRect(o + x * m, o + z * m, w * m, d * m); };
      R(-17, ZB - 9.6, 34, 9.6, '#8b8794'); for (let i = 0; i < 6; i++) R(-16 + i * 5.2, ZB - 7, 0.14, 5, '#fff3dc'); g.save(); g.beginPath(); g.rect(o - X * m, o + ZB * m, X * 2 * m, L * m); g.clip(); tiles(g, px, m, 1.5, ['#ecd3dc', '#93cfc6'], 'rgba(120,90,120,0.28)', rng, 0.05); speckle(g, px, m, rng, ['#ff8abf', '#ffd45a', '#7ac8ff'], 260, 0.03, 0.16, 0.5);
      for (const x of [-6.4, 6.2]) { R(x - 0.09, ZB, 0.18, L, '#ffc526'); } g.restore();
    });
    st.finish();
  },
};
