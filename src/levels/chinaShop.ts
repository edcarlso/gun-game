import * as THREE from 'three';
import type { LevelDef, MaterialKind } from '../core/types';
import type { PropId } from '../core/catalog';
import type { Sculpt, Surf } from '../core/sculpt';
import { beamMat, deg, fade, Stage, tiles, type Frame } from './kit';
import { plinth, rug, stockShelf } from './scenery';

type Item = readonly [PropId, number?];
const X = 9, Z0 = -13, Z1 = 11, H = 4.7, WALL = '#1f5a50', WALL2 = '#2a6f62', GOLD = ['gold', '#d8a848'] as const, CREAM = ['matte', '#f4ead4'] as const;

/** One bay of panelled wall, facing +Z in its own frame. */
function wallRun(f: Frame, w: number, windows: number[], paintings: number[]) {
  f.art((s) => {
    s.box(['matte', WALL], w, H, 0.2, { p: [0, H / 2, -0.1] }); s.box(['wood', '#5b2f22'], w, 1, 0.05, { p: [0, 0.5, 0.02] }); s.box(['wood', '#7a4230'], w, 0.09, 0.09, { p: [0, 1.02, 0.04] }); s.box(['wood', '#3f2018'], w, 0.16, 0.08, { p: [0, 0.08, 0.04] });
    s.box(GOLD, w, 0.035, 0.05, { p: [0, 3.62, 0.03] }); s.box(CREAM, w, 0.16, 0.2, { p: [0, H - 0.08, 0.08] }); s.box(CREAM, w, 0.1, 0.3, { p: [0, H - 0.02, 0.1] });
    const n = Math.round(w / 1.2); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); s.box(['wood', '#6b3828'], w / n - 0.2, 0.66, 0.03, { p: [x, 0.52, 0.045] }); }
    for (let i = 0; i < n * 2; i++) if (i % 2) s.box(['matte', WALL2], w / n / 2, 2.52, 0.01, { p: [-w / 2 + (i + 0.5) * (w / n / 2), 2.33, 0.005] });
    for (const x of windows) {
      s.box(CREAM, 1.7, 2.3, 0.1, { p: [x, 2.35, 0.03] }); s.cyl(CREAM, 0.85, 0.85, 0.1, { p: [x, 3.3, 0.031], s: [1, 0.34, 1] }, 'z', 24);
      s.box(['glow', '#cfe6ff'], 1.45, 2.1, 0.06, { p: [x, 2.33, 0.07] });
    }
  });
  // What goes is the sashes and the glass nobody drew. The daylight stays.
  for (const x of windows) f.breaks({ name: 'Window of Opportunity', mat: 'glass', hp: 14, value: 5, bits: 4 }, (f) => f.art((s) => { for (const k of [-0.36, 0, 0.36]) s.box(CREAM, 0.04, 2.1, 0.05, { p: [x + k, 2.33, 0.1] }); for (const k of [-0.5, 0.2]) s.box(CREAM, 1.45, 0.04, 0.05, { p: [x, 2.33 + k, 0.1] }); }));
  for (const x of windows) f.breaks({ name: 'Curtain Rod', mat: 'metal', hp: 30, value: 4, bits: 1 }, (f) => {
    f.art((s) => { s.cyl(GOLD, 0.03, 0.03, 2.7, { p: [x, 3.52, 0.16] }, 'x', 8); });
    for (const sd of [-1, 1]) f.breaks({ name: 'Final Curtain', mat: 'fabric', hp: 30, value: 6, bits: 3, soft: true }, (f) => f.art((s) => { s.box(['matte', '#b33a48'], 0.36, 2.6, 0.12, { p: [x + sd * 0.98, 2.2, 0.12] }); for (const k of [-0.1, 0.06]) s.box(['matte', '#8f2a3a'], 0.05, 2.6, 0.06, { p: [x + sd * 0.98 + k, 2.2, 0.17] }); s.box(GOLD, 0.4, 0.05, 0.16, { p: [x + sd * 0.98, 1.95, 0.12] }); }));
  });
  paintings.forEach((x, i) => f.breaks({ name: 'Still Life, Briefly', hp: 35, value: 15, bits: 3 }, (f) => f.art((s) => {
      s.box(GOLD, 1.3, 1, 0.06, { p: [x, 2.4, 0.04] });
      s.sign('', 1.12, 0.82, { key: `china-art-${i % 3}`, w: 256, h: 188, draw: (g, W, HH) => {
        const k = i % 3; g.fillStyle = ['#e8d9b0', '#26435a', '#d98a6a'][k]!; g.fillRect(0, 0, W, HH); g.fillStyle = ['#6a7f4a', '#122433', '#8a3f3a'][k]!; g.fillRect(0, HH * 0.68, W, HH * 0.32);
        g.fillStyle = k === 1 ? '#f4efe2' : '#2a1a18'; g.beginPath(); g.ellipse(W * 0.48, HH * 0.5, W * 0.22, HH * 0.18, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(W * 0.72, HH * 0.4, W * 0.08, HH * 0.13, 0.4, 0, 7); g.fill(); for (const q of [0.32, 0.4, 0.56, 0.63]) g.fillRect(W * q, HH * 0.55, W * 0.035, HH * 0.28); g.lineWidth = 5; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(W * 0.74, HH * 0.24, W * 0.06, 0.2, 2.9); g.stroke();
      } }, { p: [x, 2.4, 0.08] });
  })));
  f.solid(w, H, 0.24, 0, 0, -0.1, 'concrete');
}

/** Part of something long that comes apart in lengths: its own box, but one shadow on the floor for all of it. */
const part = (f: Frame, w: number, h: number, d: number, x: number, y: number, z: number, mat: MaterialKind) => f.st.collide(mat, { k: 'box', half: [w / 2, h / 2, d / 2], p: f.w(x, y + h / 2, z), ry: f.ry });
const HOUSE = { dull: true, bg: '#6b1524', fg: '#ffe9b0', border: '#e0b04c' } as const;

function lightShafts(st: Stage) {
  const mat = beamMat(0xffe2ae, 0.009);
  for (const z of [5.5, -0.5, -6.5]) { const s = new THREE.Shape([new THREE.Vector2(-X, 3.3), new THREE.Vector2(-X, 1.3), new THREE.Vector2(-X + 2.6, 0.66), new THREE.Vector2(-X + 5.2, 0.02), new THREE.Vector2(-X + 8, 0.02), new THREE.Vector2(-X + 4, 1.66)]); for (const k of [-0.62, -0.2, 0.22, 0.62]) st.push(mat, fade(new THREE.ShapeGeometry(s).translate(0, 0, z + k), (x) => 1 - (x + X) / 7), false); }
}

export const chinaShop: LevelDef = {
  id: 'china_shop', name: 'The China Shop', blurb: 'Four hundred years of craftsmanship. You have ninety seconds.', space: 'indoor', accent: '#5fd0c0',
  poster: 'radial-gradient(ellipse 24% 13% at 50% 6%, #ffe9b0 0 40%, transparent 74%), linear-gradient(#d8a848, #d8a848) 50% 76%/22% 2% no-repeat, radial-gradient(ellipse 7% 15% at 50% 62%, #ffffff 0 60%, #3f78c0 62% 70%, #ffffff 72% 96%, transparent 98%), linear-gradient(#f4ead4, #d8c49c) 50% 100%/18% 25% no-repeat, radial-gradient(circle at 50% 56%, #3f78c0 0 5%, #f7f3ea 6% 24%, #3f78c0 25% 30%, #f7f3ea 31% 38%, transparent 39%) 0 0/14.2% 33.3%, repeating-linear-gradient(0deg, #7a4230 0 3%, transparent 3% 33.3%), linear-gradient(#1f5a50, #123a35)',
  sky: { top: 0x8fc4ea, horizon: 0xfff0d2, ground: 0x9a8468, sun: [-0.52, 0.8, 0.34], sunColor: 0xffe6bd, sunIntensity: 2.3, ambient: 0xfff1dc, ambientIntensity: 1.7 },
  spawn: { p: [0, 0, 9], yaw: 0 }, bounds: { min: [-X + 0.1, 0, Z0 + 0.1], max: [X - 0.1, 5, Z1 - 0.15] },
  build(b) {
    const st = new Stage(b, 22), f = st.root;

    // ── shell ──
    wallRun(st.at(0, 0, Z0), X * 2, [], [-6.6, 6.6]);
    wallRun(st.at(-X, 0, (Z0 + Z1) / 2, Math.PI / 2), Z1 - Z0, [-6.5, -0.5, 5.5], [-9.6, 9.8]); wallRun(st.at(X, 0, (Z0 + Z1) / 2, -Math.PI / 2), Z1 - Z0, [-5.5, 0.5, 6.5], [-9.6, 9.8]);
    f.art((s) => {
      s.box(['matte', '#efe2c6'], X * 2, 0.1, Z1 - Z0, { p: [0, H + 0.05, (Z0 + Z1) / 2] });
      for (let x = -X; x <= X; x += 3) s.box(CREAM, 0.22, 0.2, Z1 - Z0, { p: [x, H - 0.1, (Z0 + Z1) / 2] }); for (let z = Z0; z <= Z1; z += 3) s.box(CREAM, X * 2, 0.17, 0.22, { p: [0, H - 0.085, z] });
      for (let x = -7.5; x < X; x += 3) for (let z = Z0 + 1.5; z < Z1; z += 3) s.cyl(GOLD, 0.16, 0.24, 0.03, { p: [x, H - 0.015, z] }, 'y', 8);
    }, false);
    lightShafts(st);

    // ── shopfront, behind you ──
    f.art((s) => { s.box(['wood', '#5b2f22'], X * 2, 1.9, 0.24, { p: [0, H - 0.95, Z1 + 0.06] }); s.box(['wood', '#5b2f22'], X * 2, 0.32, 0.3, { p: [0, 0.16, Z1 + 0.06] }); for (const x of [-9, -6.95, -4.85, -2.75, -0.7, 0.7, 2.75, 4.85, 6.95, 9]) s.box(['wood', '#7a4230'], 0.1, H, 0.2, { p: [x, H / 2, Z1 + 0.06] }); });
    f.solid(X * 2, 1.9, 0.24, 0, H - 1.9, Z1 + 0.06, 'wood'); f.solid(8.3, 0.32, 0.3, -4.85, 0, Z1 + 0.06, 'wood'); f.solid(8.3, 0.32, 0.3, 4.85, 0, Z1 + 0.06, 'wood');
    for (const x of [-5.9, -3.8, -1.72, 1.72, 3.8, 5.9]) f.put('glass_pane', x, 0.325, Z1 + 0.06, { v: 1 });
    const rule = (g: Frame, text: string, w: number, h: number, y: number, z: number, ry = 0) => g.breaks({ name: 'Store Policy', hp: 35, value: 15, bits: 1 }, (g) => { g.sign(text, w, h, 0, y, z, HOUSE, false, ry); });
    rule(f, "YOU BREAK IT\nYOU BUY IT", 2.6, 0.9, 3.5, Z1 - 0.08, Math.PI);
    f.art((s) => { s.box(['matte', '#b9b2a4'], 44, 0.1, 4, { p: [0, -0.04, Z1 + 2.2] }); s.box(['matte', '#4a4a50'], 44, 0.1, 9, { p: [0, -0.09, Z1 + 8.6] }); for (let i = 0; i < 6; i++) { const x = -17.5 + i * 7, c = ['#c96f4a', '#d9b06a', '#7f9fb0', '#c98a8a', '#a3b07a', '#d8c49c'][i]!; s.box(['matte', c], 6.9, 8 + (i % 3), 1, { p: [x, 4 + (i % 3) / 2, Z1 + 14.5] }); for (const k of [-2, 0, 2]) for (const y of [3.6, 6]) s.box(['ceramic', '#4d6476'], 1, 1.5, 0.1, { p: [x + k, y, Z1 + 13.97] }); s.box(['matte', '#f1e4c8'], 6, 0.5, 0.6, { p: [x, 2.5, Z1 + 13.8] }); } }, false);
    f.sign("BIG AL'S\nBULL RENTAL", 3.2, 1.1, 0, 3.3, Z1 + 13.4, { dull: true, bg: '#26364a', fg: '#ffd76a' }, false, Math.PI);

    // ── centre aisle: tea for one, then the bull ──
    rug(st.at(0, 0, 1.2), 2.7, 14.6, '#7c1f2f', '#a8324a', '#e0b04c');
    const t = st.at(0, 0, 5.1); t.put('table', 0, 0, 0); const ty = 0.752;
    t.put('teapot', 0, ty, 0.02, { v: 1, ry: 0.5 }); t.put('teacup', -0.32, ty, 0.2, { v: 1 }); t.put('teacup', 0.3, ty, 0.22, { v: 0 }); t.put('vase_small', -0.52, ty, -0.12, { v: 1 }); t.put('vase_small', 0.52, ty, -0.12, { v: 0 }); t.put('teacup', -0.2, ty, -0.24, { v: 2 }); t.put('teacup', 0.18, ty, -0.26, { v: 1 });
    const bull = st.at(0, 0, -0.4); bull.art((s) => { for (const [r, h] of [[1.75, 0.16], [1.5, 0.32], [1.25, 0.48]] as const) { s.cyl(['ceramic', '#f3ede2'], r, r, 0.16, { p: [0, h - 0.08, 0] }, 'y', 36); s.torus(GOLD, r, 0.022, { p: [0, h - 0.03, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 36); } });
    bull.solidCyl(1.75, 0.16, 0, 0, 0, 'ceramic').solidCyl(1.5, 0.16, 0, 0.16, 0, 'ceramic').solidCyl(1.25, 0.16, 0, 0.32, 0, 'ceramic'); bull.put('porcelain_bull', 0, 0.48, 0, { ry: deg(50) });
    bull.sign('DO NOT TOUCH\nTHE BULL', 1.1, 0.34, 0, 0.26, 1.52, { bg: '#d8a848', fg: '#3f2018' });
    for (const [x, z, v] of [[-1.35, 2.35, 0], [1.35, 2.35, 1], [-1.35, -3.1, 1], [1.35, -3.1, 0]] as const) { plinth(st.at(x, 0, z), 0.52, 0.85); f.put('vase_ming', x, 0.85, z, { v }); }

    // ── aisles of shelves ──
    const stock: Record<string, readonly Item[]> = {
      plates: [['plate', 0], ['plate', 1], ['plate', 2]], cups: [['teacup', 0], ['teacup', 1], ['teacup', 2]], pots: [['teapot', 0], ['teacup', 1], ['teapot', 1], ['teacup', 0]], vases: [['vase_small', 0], ['vase_small', 1], ['vase_small', 2]], cats: [['lucky_cat', 0], ['vase_small', 1]], mix: [['teapot', 1], ['plate', 0], ['vase_small', 0], ['plate', 1]],
    };
    const plans = [['vases', 'pots', 'plates', 'vases'], ['plates', 'cups', 'mix', 'pots'], ['cups', 'plates', 'vases', 'mix'], ['mix', 'vases', 'cups', 'plates']];
    [4.6, 1.3, -2, -5.3].forEach((z, r) => [-4.7, -3.0, 3.0, 4.7].forEach((x, c) => stockShelf(st.at(x, 0, z), plans[(r + c) % 4]!.map((k) => stock[k]!), { max: 5 })));
    // ── window displays and wall cabinets ──
    for (const sd of [-1, 1]) {
      const d = st.at(sd * 5.6, 0, 9.5); for (const e of [-1, 1]) d.breaks({ name: 'Window Shopping', hp: 180, value: 12, bits: 6 }, (d) => { d.boards(4, ['wood', '#7a4230'], 2.7, 0.4, 1.3, e * 1.35, 0, 0, { mat: false }).boards(4, ['matte', '#a8324a'], 2.65, 0.03, 1.2, e * 1.325, 0.4, 0, { mat: false, shadow: false }); part(d, 2.7, 0.4, 1.3, e * 1.35, 0, 0, 'wood'); part(d, 2.65, 0.03, 1.2, e * 1.325, 0.4, 0, 'fabric'); }); { const p = d.w(0, 0, 0); st.shade(p[0], p[2], 2.7, 0.65, d.ry); }
      d.put('vase_giant', sd * -1.9, 0.43, 0, { v: sd > 0 ? 1 : 0 }); d.put('vase_ming', sd * -0.9, 0.43, 0.1, { v: 1 }); d.put('teapot', sd * -0.3, 0.43, -0.2); d.put('lucky_cat', sd * 0.4, 0.43, 0); d.put('vase_ming', sd * 1.2, 0.43, 0.05); d.put('vase_giant', sd * 2.1, 0.43, 0, { v: sd > 0 ? 0 : 1 });
      for (const z of [2.9, -3.6, -9.6]) { const c = st.at(sd * 8.66, 0, z, sd * -Math.PI / 2); c.put('china_cabinet', 0, 0, 0); c.row([['vase_small', 0], ['teapot', 1], ['vase_small', 1]], 3, -0.4, 0.4, 2.0, 0); }
    }

    // ── the counter ──
    const k = st.at(0, 0, -10.2);
    // Three lengths of it, so that one length at a time closes.
    for (const e of [-1, 0, 1]) k.breaks({ name: 'Counter Argument', hp: 220, value: 20, bits: 7, throws: { '': { out: 2.8, up: 2.4, spin: 5 } } }, (k) => {
      const box = (s: Sculpt, c: Surf, w: number, h: number, d: number, y: number) => { const x = e ? (w / 2 + 1.35) / 2 : 0, l = e ? w / 2 - 1.35 : 2.7; for (const q of [-1, 0, 1]) s.box(c, l / 3, h, d, { p: [e * x + (q * l) / 3, y, 0] }); };
      k.art((s) => {
      box(s, ['wood', '#5b2f22'], 6.4, 0.98, 0.8, 0.49); box(s, ['ceramic', '#f3ede2'], 6.7, 0.07, 1, 1.015); box(s, GOLD, 6.72, 0.02, 1.02, 0.97);
      for (let i = e < 0 ? 0 : e ? 5 : 2; i < (e < 0 ? 2 : e ? 7 : 5); i++) { s.box(['wood', '#7a4230'], 0.78, 0.72, 0.04, { p: [-2.7 + i * 0.9, 0.5, 0.41] }); s.box(['wood', '#8c5038'], 0.58, 0.52, 0.03, { p: [-2.7 + i * 0.9, 0.5, 0.43] }); }
      }); part(k, e ? 2 : 2.7, 1.05, 1, e * 2.35, 0, 0, 'wood');
    }); { const p = k.w(0, 0, 0); st.shade(p[0], p[2], 3.35, 0.5, k.ry); }
    // brass till
    k.breaks({ name: 'Exact Change', mat: 'metal', hp: 40, value: 40, bits: 3, sound: 'bell', bursts: [['coins', 24]] }, (k) => k.art((s) => {
      s.box(GOLD, 0.5, 0.22, 0.42, { p: [2.4, 1.16, -0.05] }); s.box(GOLD, 0.44, 0.34, 0.2, { p: [2.4, 1.42, -0.12] }); s.box(['matte', '#f7f3ea'], 0.3, 0.1, 0.02, { p: [2.4, 1.5, -0.01] }); for (let i = 0; i < 12; i++) s.cyl(['ceramic', '#f7f3ea'], 0.022, 0.022, 0.03, { p: [2.25 + (i % 4) * 0.1, 1.28 - Math.floor(i / 4) * 0.0, 0.06 + Math.floor(i / 4) * 0.045] }, 'y', 8);
    }).solid(0.5, 0.55, 0.42, 2.4, 1.05, -0.05, 'metal'));
    k.row([['lucky_cat', 0], ['lucky_cat', 1]], 7, -2.8, 1.5, 1.05, 0.05); k.put('vase_small', 2.95, 1.05, 0.1, { v: 2 });
    rule(k, 'YOU BREAK IT', 5.6, 0.95, 3.25, -2.66); rule(k, 'YOU BUY IT', 4.4, 0.72, 2.35, -2.66);
    for (const sd of [-1, 1]) { plinth(st.at(sd * 4.6, 0, -10.6), 0.9, 0.7); f.put('vase_giant', sd * 4.6, 0.7, -10.6, { v: sd > 0 ? 1 : 0 }); plinth(st.at(sd * 6.5, 0, -11.4), 0.7, 1.05); f.put('vase_ming', sd * 6.5, 1.05, -11.4, { v: sd > 0 ? 0 : 1 }); }
    for (const [x, z] of [[-1.6, -1.5], [1.6, -1.5]] as const) k.at(x, 0, z).put('china_cabinet', 0, 0, -0.55);

    for (const z of [5.1, -4.4, -8.4]) f.put('chandelier', 0, H - 0.2, z);
    b.lamp([0, 3.4, 4], 0xffd9a0, 14, 12); b.lamp([0, 3.4, -5], 0xffd9a0, 14, 12);
    st.ground(60, '#e9dfcb', 'ceramic', (g, px, m, rng) => { tiles(g, px, m, 0.5, ['#efe6d4', '#8fb0a4'], 'rgba(90,70,50,0.35)', rng, 0.09); });
    st.finish();
  },
};
