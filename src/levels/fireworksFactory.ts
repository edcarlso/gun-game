import * as THREE from 'three';
import type { LevelDef } from '../core/types';
import type { Surf } from '../core/sculpt';
import { beamMat, cracks, deg, fade, panels, speckle, Stage, type Frame } from './kit';
import { ridge, stringLights } from './scenery';

const X = 14, ZF = 15, ZB = -17, H = 8, neon = (c: string, k = 1.6): Surf => ['glow', new THREE.Color(c).multiplyScalar(k).getHex()];
const WALL: Surf = ['matte', '#3d4566'], WALL2: Surf = ['matte', '#343b59'], BEAM: Surf = ['matte', '#d8652a'], DARK: Surf = ['matte', '#1b1d2c'], STEEL: Surf = ['steel', '#9aa2b4'], YEL: Surf = ['paint', '#ffc22e'], BLK: Surf = ['matte', '#22232c'];

function hall(st: Stage) {
  const f = st.root, L = ZF - ZB, zc = (ZF + ZB) / 2;
  const corrugated = (g: Frame, w: number, y0: number, y1: number) => g.art((s) => { const n = Math.round(w / 0.7); for (let i = 0; i < n; i++) s.box(i % 2 ? WALL : WALL2, w / n, y1 - y0, i % 2 ? 0.16 : 0.24, { p: [-w / 2 + (i + 0.5) * (w / n), (y0 + y1) / 2, 0] }); if (!y0) { s.box(['matte', '#5a3340'], w, 1.3, 0.3, { p: [0, 0.65, 0] }); s.box(YEL, w, 0.09, 0.32, { p: [0, 1.32, 0] }); } });
  for (const sd of [-1, 1]) {
    corrugated(st.at(sd * X, 0, zc, sd * -Math.PI / 2), L, 0, H + 0.9); f.solid(0.3, H, L, sd * X, 0, zc, 'metal');
    for (let i = 0; i < 5; i++) f.breaks({ name: 'Noble Gas', mat: 'glass', hp: 14, piece: 2, value: 3, bits: 2, sound: 'zap', bursts: [['sparks', 16]] }, (f) => f.art((s) => { const l = (L - 1) / 5; for (const q of [-0.25, 0.25]) s.box(neon(sd < 0 ? '#ff2f8f' : '#25d8ff'), 0.06, 0.07, l / 2, { p: [sd * (X - 0.2), 5.4, zc + (i - 2 + q) * l] }); }));
    f.art((s) => { for (let z = ZF - 2; z > ZB; z -= 5) { s.box(BEAM, 0.4, H, 0.4, { p: [sd * (X - 0.25), H / 2, z] }); s.box(BLK, 0.42, 0.5, 0.42, { p: [sd * (X - 0.25), 0.25, z] }); } });
  }
  corrugated(st.at(0, 0, ZF, Math.PI), X * 2, 0, H + 0.9); f.solid(X * 2, H, 0.3, 0, 0, ZF, 'metal');
  // Far wall is mostly door.
  for (const sd of [-1, 1]) { corrugated(st.at(sd * 10.75, 0, ZB), 6.5, 0, H + 0.9); f.solid(6.5, H, 0.3, sd * 10.75, 0, ZB, 'metal'); } corrugated(st.at(0, 0, ZB), 15, 5, H + 0.9); f.solid(15, 3, 0.3, 0, 5, ZB, 'metal');
  f.art((s) => { for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) s.box(i % 2 ? YEL : BLK, 0.36, 5 / 8, 0.42, { p: [sd * 7.5, (i + 0.5) * (5 / 8), ZB] }); for (let i = 0; i < 25; i++) s.box(i % 2 ? YEL : BLK, 0.6, 0.36, 0.42, { p: [-7.2 + i * 0.6, 5, ZB] }); });
  f.art((s) => {
    s.box(DARK, X * 2, 0.2, L, { p: [0, H + 0.9, zc] });
    for (let z = ZF - 2; z > ZB; z -= 5) { s.box(BEAM, X * 2, 0.22, 0.22, { p: [0, H - 0.7, z] }); s.box(BEAM, X * 2, 0.2, 0.2, { p: [0, H + 0.6, z] }); for (let i = 0; i < 12; i++) s.box(BEAM, 0.1, 1.75, 0.1, { p: [-X + (i + 0.5) * (X / 6), H - 0.05, z], r: [0, 0, i % 2 ? 0.72 : -0.72] }); }
    s.cyl(STEEL, 0.38, 0.38, L, { p: [-9.5, H - 1.6, zc] }, 'z', 12); s.cyl(STEEL, 0.38, 0.38, L, { p: [10.4, H - 1.9, zc] }, 'z', 12);
  }, false);
  for (let z = ZF - 4.5; z > ZB; z -= 5) for (const x of [-7.5, 0, 7.5]) f.breaks({ name: 'Dimmer', mat: 'metal', hp: 14, piece: 2, value: 3, bits: 2, throws: { bulb: { shards: 14 } } }, (f) => f.art((s) => s.cyl(BLK, 0.03, 0.03, 1.2, { p: [x, H - 0.4, z] }, 'y', 5).cyl(['paint', '#2fa88f'], 0.14, 0.62, 0.42, { p: [x, H - 1.2, z] }, 'y', 14, true).bit('bulb').sphere(['glow', '#fff0c4'], 0.24, { p: [x, H - 1.35, z] }, 8), false));
  // One mesh of warm light pools; cheap, and it gives the hall some depth.
  const mat = beamMat(0xffc27a, 0.009), top = H - 1.5;
  for (let z = ZF - 4.5; z > ZB; z -= 5) for (const x of [-7.5, 0, 7.5]) st.push(mat, fade(new THREE.CylinderGeometry(0.5, 2.4, top, 16, 3, true).translate(x, top / 2, z), (_x, y) => (y / top) ** 1.6 - 0.08), false);
}
/** Heavy racking, facing +Z. Beam tops at 0.1, 1.7, 3.3. Loaded with fireworks. */
function rack(f: Frame, load: ('crate' | 'box' | 'rocket' | 'none')[]) {
  const w = 3.6, d = 1.1, Y = [0.1, 1.7, 3.3];
  f.breaks({ name: 'Top Shelf', mat: 'metal', hp: 170, piece: 2, value: 40, bits: 7, pitch: 0.7 }, (f) => { f.art((s) => { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) s.box(['paint', '#2a62c8'], 0.09, 4.8, 0.09, { p: [x, 2.4, z] }); for (const y of Y) { for (const z of [-d / 2, d / 2]) s.box(BEAM, w, 0.12, 0.05, { p: [0, y - 0.07, z] }); for (let i = 0; i < 6; i++) s.box(['wood', '#b98a58'], 0.5, 0.03, d, { p: [-1.5 + i * 0.6, y - 0.016, 0] }); } });
  for (const y of Y) f.solid(w, 0.08, d, 0, y - 0.08, 0, 'wood'); for (const x of [-w / 2, w / 2]) f.solid(0.09, 4.8, d, x, 0, 0, 'metal');
  f.solid(w, 0.3, 0.7, 0, 0.3, -d / 2 - 0.3, 'metal'); // the slot between rack and wall is 4 cm too narrow for a person, and people got in anyway
  });
  load.forEach((k, i) => { const y = Y[i]!; if (k === 'crate') f.fill([['firework_crate']], w - 0.3, y, 0, { pad: 0.5, max: 2, clear: 1.45, depth: 1.05 }); else if (k === 'box') f.fill([['firework_box', 0], ['firework_box', 1], ['firework_box', 2]], w - 0.3, y, 0, { pad: 0.1, max: 6, clear: 1.45, depth: 1 }); else if (k === 'rocket') f.fill([['firework_rocket', 0], ['firework_rocket', 1]], w - 0.5, y, 0, { pad: 0.2, max: 6, clear: 1.4 }); });
}
function conveyor(st: Stage, x: number, z0: number, z1: number) {
  const L = z0 - z1, f = st.at(x, 0, (z0 + z1) / 2);
  // The belt goes a length at a time. What is under the machine stays with the machine, and that has a sign to hold up.
  const M0 = 1.2, l = (L / 2 - M0) / 3, belt = (f: Frame, a: number, b: number) => f.art((s) => {
    const here = (z: number) => z >= a - 0.001 && (z < b - 0.001 || b > L / 2 - 0.01), m = (a + b) / 2, len = b - a;
    s.box(['rubber', '#26283a'], 1.1, 0.08, len, { p: [0, 0.86, m] }); for (const sd of [-1, 1]) { s.box(YEL, 0.1, 0.2, len, { p: [sd * 0.6, 0.84, m] }); s.box(neon('#ff5a2f', 1.2), 0.02, 0.04, len, { p: [sd * 0.655, 0.84, m] }); }
    for (let z = -L / 2 + 0.5; z < L / 2; z += 0.6) if (here(z)) s.box(['matte', '#3a3d55'], 1.06, 0.006, 0.05, { p: [0, 0.902, z] }); for (let z = -L / 2 + 0.6; z <= L / 2; z += 2.4) for (const sd of [-1, 1]) if (here(z)) { s.box(['paint', '#2a62c8'], 0.09, 0.8, 0.09, { p: [sd * 0.52, 0.4, z] }); }
    for (const e of [-1, 1]) if (here((e * L) / 2)) s.cyl(STEEL, 0.13, 0.13, 1.12, { p: [0, 0.8, (e * L) / 2] }, 'x', 12);
  });
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const p = sd * (M0 + k * l), q = sd * (M0 + (k + 1) * l), a = Math.min(p, q), b = Math.max(p, q); f.breaks({ name: 'Assembly Line', mat: 'metal', hp: 130, piece: 2, value: 18, bits: 6 }, (f) => { belt(f, a, b); f.block(1.3, 0.92, l, 0, 0, (a + b) / 2, 'metal'); }); }
  f.shade(1.3, L, 0, 0); f.breaks({ name: 'Fun Came Out', mat: 'metal', hp: 420, piece: 2, value: 60, bits: 9, mass: 1500, sound: 'gong_tin', pitch: 0.6, bursts: [['sparks', 30], ['dust', 20]] }, (f) => { belt(f, -M0, M0); f.block(1.3, 0.92, M0 * 2, 0, 0, 0, 'metal');
  f.art((s) => {
    // The big stamping machine the belt runs through.
    const M: Surf = ['paint', '#d8344e']; panels(s, M, 2.1, 1.3, 2.4, 0, 1.9, 0); for (const sd of [-1, 1]) for (const k of [-1, 1]) s.box(M, 0.4, 2, 1.2, { p: [sd * 0.92, 1, k * 0.6] }); s.box(YEL, 2.14, 0.14, 2.44, { p: [0, 1.95, 0] }); s.cyl(STEEL, 0.3, 0.36, 1.5, { p: [0.5, 3.8, -0.4] }, 'y', 12); s.cone(['paint', '#ffc22e'], 0.75, 0.9, { p: [-0.4, 3.5, 0.3], r: [Math.PI, 0, 0] }, 'y', 14); for (let i = 0; i < 3; i++) s.cyl(neon(['#3cff8a', '#ffd23f', '#ff3d5a'][i]!), 0.09, 0.09, 0.05, { p: [-0.6 + i * 0.3, 2.9, 1.22] }, 'z', 10);
  });
  f.sign('FUN GOES IN', 1.7, 0.42, 0, 2.42, 1.22, { bg: '#1b1d2c', fg: '#ffd84a' }, true);
  f.solid(2.1, 1.4, 2.4, 0, 1.9, 0, 'metal'); for (const sd of [-1, 1]) f.solid(0.4, 2, 2.4, sd * 0.92, 0, 0, 'metal'); });
}
function forklift(f: Frame, c = '#ffb020') {
  const P: Surf = ['paint', c];
  f.breaks({ name: 'Forklift, Certified', mat: 'metal', hp: 300, piece: 2, value: 60, bits: 8, mass: 1500, sound: 'gong_tin', bursts: [['sparks', 26]] }, (f) => { f.art((s) => {
    s.rbox(P, 1.1, 0.7, 1.5, 0.1, { p: [0, 0.65, -0.35] }); s.rbox(P, 1.12, 0.6, 0.5, 0.14, { p: [0, 1, -0.95] }); s.box(BLK, 0.55, 0.14, 0.5, { p: [0, 1.07, -0.35] }); s.box(BLK, 0.55, 0.6, 0.12, { p: [0, 1.35, -0.64], r: [-0.1, 0, 0] });
    for (const x of [-0.5, 0.5]) { s.box(BLK, 0.06, 1.25, 0.06, { p: [x, 1.6, 0.32], r: [-0.15, 0, 0] }); s.box(BLK, 0.06, 1.1, 0.06, { p: [x, 1.7, -0.95] }); s.cyl(['rubber', '#1b1b20'], 0.3, 0.3, 0.24, { p: [x, 0.3, 0.2] }, 'x', 14); s.cyl(['rubber', '#1b1b20'], 0.24, 0.24, 0.2, { p: [x, 0.24, -0.95] }, 'x', 14); s.cyl(STEEL, 0.13, 0.13, 0.26, { p: [x, 0.3, 0.2] }, 'x', 10); s.box(STEEL, 0.1, 2.5, 0.12, { p: [x * 0.7, 1.3, 0.62] }); s.box(STEEL, 0.13, 0.05, 1.15, { p: [x * 0.6, 0.12, 1.25] }); }
    s.box(BLK, 1.12, 0.06, 1.4, { p: [0, 2.24, -0.3] }); s.box(STEEL, 0.9, 0.5, 0.06, { p: [0, 0.4, 0.7] }); s.torus(BLK, 0.16, 0.02, { p: [0, 1.28, 0.1], r: [1, 0, 0] }, 6.3, 12); s.cyl(neon('#ff8a1f'), 0.07, 0.07, 0.12, { p: [0, 2.33, -0.8] }, 'y', 8);
  });
  f.solid(1.1, 1.3, 1.9, 0, 0, -0.3, 'metal').solid(0.9, 2.4, 0.15, 0, 0, 0.62, 'metal').solid(0.8, 0.05, 1.15, 0, 0.1, 1.25, 'metal'); }); return f;
}
function container(f: Frame, c: string, y = 0) { f.breaks({ name: 'Contained Incident', mat: 'metal', hp: 480, piece: 2, value: 30, bits: 7, mass: 2200, sound: 'gong_tin', pitch: 0.6, bursts: [['dust', 24]] }, (f) => f.art((s) => { panels(s, ['paint', c], 6, 2.5, 2.4, 0, y, 0); for (let i = 0; i < 24; i++) for (const sd of [-1, 1]) s.box(['paint', c], 0.12, 2.2, 0.08, { p: [-2.85 + i * 0.248, y + 1.25, sd * 1.22] }); for (const x of [-3, 3]) for (const z of [-1.2, 1.2]) s.box(DARK, 0.14, 2.56, 0.14, { p: [x, y + 1.27, z] }); }).solid(6, 2.5, 2.5, 0, y, 0, 'metal')); }

export const fireworksFactory: LevelDef = {
  id: 'fireworks_factory', name: 'Boom & Sons Fireworks', blurb: '11,206 days since the last accident. Go on. Reset the sign.', space: 'indoor', accent: '#ff3f9e',
  poster: 'radial-gradient(circle at 30% 26%, #fff 0 0.6%, #ff5ab0 1% 2%, transparent 13%), radial-gradient(circle at 72% 20%, #fff 0 0.6%, #5fe0ff 1% 2%, transparent 15%), radial-gradient(circle at 52% 38%, #fff 0 0.5%, #ffd24a 1% 2%, transparent 11%), linear-gradient(90deg, transparent 0 60%, #171a30 60% 65%, transparent 65% 70%, #171a30 70% 76%, transparent 76%) 0 60%/100% 60% no-repeat, linear-gradient(90deg, #ff2f8f, #ff2f8f) 50% 70%/88% 1.4% no-repeat, linear-gradient(transparent 62%, #1d2140 62%), linear-gradient(#0a0c26 0%, #2a1f5a 55%, #7a2f6e 80%)',
  sky: { top: 0x060a26, horizon: 0x4a2a6e, ground: 0x3a3350, sun: [0.35, 0.72, -0.5], sunColor: 0x9fb8ff, sunIntensity: 0.8, ambient: 0x8c90e8, ambientIntensity: 0.6, fog: { color: 0x2a1f4a, near: 60, far: 260 } },
  spawn: { p: [0, 0, 12], yaw: 0 }, bounds: { min: [-X + 0.3, 0, -36], max: [X - 0.3, 7, ZF - 0.3] },
  build(b) {
    const st = new Stage(b, 66), f = st.root;
    st.shadowMin = 0.4; hall(st); conveyor(st, -4.4, 8.4, -13);
    f.sign('BOOM & SONS', 9.5, 1.7, 0, 6.4, ZB + 0.24, { dull: true, bg: 'transparent', fg: '#ff4fa8' }, true); f.sign('QUALITY FIREWORKS SINCE THE FIRE', 7.4, 0.42, 0, 5.4, ZB + 0.24, { dull: true, bg: 'transparent', fg: '#6fe6ff' }, true);
    // The conveyor carries a finished product every metre and a bit.
    for (let i = 0; i < 14; i++) { const z = 7.8 - i * 1.5; if (Math.abs(z + 2.3) < 1.7) continue; f.put('firework_box', -4.4, 0.925, z, { v: i % 3, ry: st.r(-0.25, 0.25) }); }

    // ── racking along both walls ──
    ([['crate', 'box', 'rocket'], ['box', 'rocket', 'box'], ['box', 'crate', 'rocket'], ['box', 'rocket', 'box']] as const).forEach((l, i) => { rack(st.at(-12.7, 0, 9.4 - i * 6.4, Math.PI / 2), [...l]); rack(st.at(12.7, 0, 9.4 - i * 6.4, -Math.PI / 2), [l[1], l[2], l[0]]); });
    for (let i = 0; i < 3; i++) { f.put('barrel_fuel', -12.6, 0, 6.5 - i * 6.4); f.put(i === 1 ? 'transformer' : 'barrel_toxic', 12.5, 0, 6.3 - i * 6.4, { ry: -Math.PI / 2, s: i === 1 ? 0.9 : 1 }); }

    // ── centre: pallets of trouble ──
    const load = (x: number, z: number, r: number, k: 0 | 1 | 2) => { const p = st.at(x, 0, z, r); p.put('pallet', 0, 0, 0); if (k === 0) { p.put('firework_crate', 0, 0.153, 0); } else if (k === 1) { p.put('tnt_crate', -0.06, 0.153, 0, { ry: 0.12 }); p.put('tnt_crate', 0.2, 0, 1.05, { ry: -0.2 }); } else p.fill([['firework_box', 0], ['firework_box', 1]], 1.15, 0.153, 0, { max: 2 }); };
    load(2.4, 6.6, 0.2, 0); load(4.6, 5.2, -0.3, 2); load(2, 1.6, 0.1, 1); load(4.8, 0.4, 0.5, 0); load(1.9, -4.4, -0.2, 0); load(4.4, -6, 0.3, 1); load(2.4, -10.4, 0.15, 2); load(5.4, -11.2, -0.2, 0);
    f.put('barrel_fuel', 3.4, 0, 8.4); f.put('barrel_fuel', 0.4, 0, 3.6); f.put('barrel_fuel', 1.05, 0, 3.9); f.put('barrel_fuel', 3.3, 0, -1.8); f.put('barrel_fuel', 3.95, 0, -2.1); f.put('barrel_fuel', 0.5, 0, -8.2); f.put('barrel_toxic', 1.1, 0, -8.6); f.put('fire_extinguisher', -2.9, 0, 6.4); f.put('fire_extinguisher', 7.6, 0, -13.5);
    const bench = (f: Frame) => { f.breaks({ name: 'Workbench, Formerly', hp: 150, piece: 2, value: 25, bits: 7 }, (f) => f.boards(4, ['wood', '#a8763f'], 3.4, 0.08, 0.95, 0, 0.82, 0, { mat: 'wood' }).boards(4, ['paint', '#2a62c8'], 3.2, 0.82, 0.7, 0, 0, 0, { mat: 'metal' })); return f; };
    const wb = bench(st.at(7.4, 0, 2.8, -Math.PI / 2)); wb.fill([['firework_rocket', 0], ['paint_can', 0], ['firework_rocket', 1], ['jar', 0], ['lava_lamp', 0], ['paint_can', 1], ['can', 0]], 3.2, 0.9, 0, { max: 9, clear: 1.3 });
    const wb2 = bench(st.at(7.4, 0, -7.6, -Math.PI / 2)); wb2.fill([['firework_box', 2], ['paint_can', 2], ['firework_rocket', 1], ['jar', 1], ['can', 2]], 3.2, 0.9, 0, { max: 7, clear: 1.3 });
    const fl = forklift(st.at(-1, 0, -1, deg(200))); fl.put('firework_crate', 0, 0.153, 1.36, { s: 0.9 }); const fl2 = forklift(st.at(8.6, 0, -13.4, deg(-60)), '#3fc4b0'); fl2.put('tnt_crate', 0, 0.153, 1.3);
    f.put('generator', -8, 0, 4, { ry: 0.4 }); f.put('server_rack', -9.3, 0, -0.4, { ry: 1.2 }); f.put('printer', 7.5, 0, 6.6, { ry: -1.3 }); f.put('vending_machine', 8.7, 0, 12.8, { ry: deg(200) }); f.put('cardboard_box', -7.4, 0, -4, { ry: 0.3 }); f.put('cardboard_box', -7.9, 0, -4.7); f.put('cardboard_box', -7.45, 0.403, -4, { ry: -0.2, s: 0.8 }); f.stack('crate_wood', 2, -8, 0, -8.4, { spread: 1.05 }); f.stack('paint_can', 4, -8, 0, -11.4, { vs: [0, 1, 2] });
    f.sign('DAYS SINCE LAST ACCIDENT\n11206', 3.6, 1.3, -9.8, 3.4, ZB + 0.22, { bg: '#f3efe0', fg: '#c8283c', border: '#c8283c' }); f.sign('NO SMOKING\nNO JUMPING\nNO GRENADES', 2.6, 1.5, 9.8, 3.4, ZB + 0.22, { bg: '#ffc22e', fg: '#22232c', border: '#22232c' });
    f.art((s) => { for (const x of [-1.6, 6.6]) for (let z = 13; z > ZB; z -= 1.6) s.box(['matte', '#ffc22e'], 0.12, 0.012, 1, { p: [x, 0.005, z] }); }, false);

    // ── the yard: launch racks and one ambitious prototype ──
    for (const x of [-3.6, 3.6]) { const p = st.at(x, 0, -21.5); p.breaks({ name: 'Launch Window', hp: 80, piece: 2, value: 12, bits: 5 }, (p) => p.art((s) => { for (const q of [-1, 0, 1]) s.box(['wood', '#8c5a36'], 1, 0.12, 0.8, { p: [q, 0.2, 0] }); for (const k of [-1.3, 1.3]) s.box(['wood', '#8c5a36'], 0.12, 0.2, 0.9, { p: [k, 0.1, 0] }); }).solid(3, 0.26, 0.8, 0, 0, 0, 'wood')); p.fill([['firework_rocket', 0], ['firework_rocket', 1], ['firework_rocket', 2]], 2.8, 0.26, 0, { max: 6, pad: 0.12 }); }
    const c = st.at(0, 0, -27.5); c.art((s) => { s.cyl(['matte', '#8f8a9a'], 2.4, 2.7, 0.3, { p: [0, 0.15, 0] }, 'y', 20); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; s.box(i % 2 ? YEL : BLK, 0.82, 0.1, 0.06, { p: [Math.sin(a) * 2.42, 0.33, Math.cos(a) * 2.42], r: [0, a, 0] }); } }).solidCyl(2.5, 0.3, 0, 0, 0); c.put('missile_rack', 0, 0.3, 0, { ry: 0.4 });
    for (const [x, z] of [[-6.6, -23.5], [-7.4, -23], [6.8, -23.6], [7.6, -24.1], [6.9, -24.5], [-3.4, -30.5], [3.2, -31]] as const) f.put('barrel_fuel', x, 0, z); f.row([['firework_crate']], 2, -9.2, -7.8, 0, -27, { spin: 0.3 }); f.put('firework_crate', 8.8, 0, -28, { ry: 0.4 }); f.put('propane_big', 9.8, 0, -21.5, { ry: 1.4 }); f.put('tube_guy', -5.2, 0, -19.4, { v: 0, ry: 0.2 }); f.put('tube_guy', 5.6, 0, -19.4, { v: 1, ry: -0.2 });
    container(st.at(-9.4, 0, -33.4, 0.1), '#c8402f'); container(st.at(-8.6, 0, -33.4, -0.05), '#2f8fa8', 2.5); container(st.at(9.4, 0, -34, -0.12), '#e0962a'); container(st.at(1.2, 0, -39, 0), '#6a4fc0'); container(st.at(1.6, 0, -39, 0.06), '#c83f7a', 2.5);
    f.art((s) => {
      for (const sd of [-1, 1]) { s.box(['matte', '#4a4660'], 0.3, 3.2, 20, { p: [sd * 14.2, 1.6, -27] }); } s.box(['matte', '#4a4660'], 28.6, 3.2, 0.3, { p: [0, 1.6, -42.4] });
      for (const [x, z, h, r] of [[-11, -52, 26, 1.6], [-5, -56, 32, 1.8], [17, -50, 22, 1.5]] as const) { s.cyl(['matte', '#5a3f58'], r * 0.7, r, h, { p: [x, h / 2, z] }, 'y', 14); for (const k of [0.86, 0.94]) s.cyl(['matte', '#d8d0dc'], r * 0.76, r * 0.78, h * 0.035, { p: [x, h * k, z] }, 'y', 14); s.sphere(neon('#ff3030'), 0.3, { p: [x, h + 0.3, z] }, 8); }
      s.box(['matte', '#2c2a48'], 22, 11, 8, { p: [8, 5.5, -60] }); for (let i = 0; i < 4; i++) s.profile(['matte', '#35325a'], [[4, 0], [-4, 0], [-4, 3]], 5.4, { p: [0.2 + i * 5.5, 11, -60], r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 9; i++) for (const y of [3.5, 7.5]) if (st.rng() < 0.7) s.box(['glow', '#ffb65a'], 1.4, 1.6, 0.1, { p: [-1.4 + i * 2.35, y, -55.9] });
      s.sphere(['glow', '#fff4d8'], 5, { p: [-42, 62, -150] }, 24);
      for (let i = 0; i < 70; i++) { const a = st.r(-1.3, 1.3), r = st.r(95, 125), h = st.r(5, 17); s.box(['matte', '#1c1a38'], st.r(5, 10), h, 6, { p: [Math.sin(a) * r, h / 2, -Math.cos(a) * r] }); for (let k = 0; k < 3; k++) s.box(['glow', st.pick(['#ffb65a', '#ffd98a', '#7ac8ff'])], 0.7, 0.7, 0.1, { p: [Math.sin(a) * (r - 3.4) + st.r(-2, 2), st.r(2, h), -Math.cos(a) * (r - 3.4)] }); }
    }, false);
    for (const sd of [-1, 1]) f.solid(0.3, 5, 20, sd * 14.2, 0, -27); 
    for (const sd of [-1, 1]) f.breaks({ name: 'Loose Connection', mat: 'glass', hp: 10, piece: 2, value: 5, bits: 4, soft: true, shy: true, tied: [[0, 6.4, -33]] }, () => { stringLights(st, [sd * 13.6, 5.4, -18], [0, 6.4, -33], 1.2, ['#ffd27a', '#ff6ab0', '#6fe6ff'], 18, 0.08); for (let i = 1; i < 9; i++) { const t = i / 9; st.collide('glass', { k: 'ball', r: 0.16, p: [sd * 13.6 * (1 - t), 5.3 + t - 4.8 * t * (1 - t), -18 - 15 * t] }); } });
    f.breaks({ name: 'Maypole', mat: 'metal', hp: 100, piece: 2, value: 10, bits: 3 }, (f) => f.art((s) => { for (let i = 0; i < 3; i++) s.cyl(STEEL, 0.1 - (i + 1) * 0.02 / 3, 0.1 - i * 0.02 / 3, 6.5 / 3, { p: [0, (i + 0.5) * 6.5 / 3, -33] }, 'y', 8); }));
    ridge(st, 180, -1.8, 1.8, 14, 34, '#241f42', 36, 0.5);

    b.lamp([0, 5.6, 7], 0xffc080, 46, 20); b.lamp([-9, 4.6, -5], 0xff4fa0, 40, 17); b.lamp([9, 4.6, -5], 0x3fc8ff, 40, 17); b.lamp([0, 5, -24], 0xff9a5c, 60, 24);
    st.outer(500, '#2c2a40');
    st.ground(72, '#4a4862', 'concrete', (g, px, m, rng) => { const s = 4 * m; for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { g.fillStyle = `hsl(${238 + rng() * 14} ${8 + rng() * 6}% ${30 + rng() * 5}%)`; g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); } speckle(g, px, m, rng, ['#2f2c40', '#8a88a0', '#3a2f3a'], 420, 0.1, 1.2, 0.16); speckle(g, px, m, rng, ['#1c1a26'], 26, 0.2, 0.8, 0.35); speckle(g, px, m, rng, ['#ff5ab0', '#ffd24a', '#5fe0ff'], 500, 0.02, 0.05, 0.6); cracks(g, px, rng, 34, 'rgba(24,22,36,0.5)'); });
    st.finish();
  },
};
