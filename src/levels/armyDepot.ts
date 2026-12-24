import * as THREE from 'three';
import type { LevelDef } from '../core/types';
import type { Surf } from '../core/sculpt';
import { cracks, deg, speckle, Stage, type Frame } from './kit';
import type { Thing } from '../props/extra';
import { bush, gongFrame, grass, pine, plateRack, ridge, rock, sandbags } from './scenery';

const OLIVE: Surf = ['matte', '#66704a'], OLIVE2: Surf = ['matte', '#59633f'], CONC: Surf = ['matte', '#a5a69c'], CONC2: Surf = ['matte', '#8e9088'], RUST: Surf = ['matte', '#8a5a3c'], WIRE: Surf = ['steel', '#9aa0a2'], YEL: Surf = ['paint', '#f2b81f'], BLK: Surf = ['matte', '#2a2c2a'];

/** Corrugated half-pipe hangar, mouth toward +Z. */
function hangar(f: Frame, r: number, d: number, num: string) {
  f.art((s) => {
    const n = 18; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI, w = (Math.PI * r) / n + 0.05; s.box(i % 2 ? OLIVE : OLIVE2, w, 0.16, d, { p: [Math.cos(a) * r, Math.sin(a) * r * 0.86, 0], r: [0, 0, a - Math.PI / 2] }); }
    for (let i = 0; i < 26; i++) { const x = -r + ((i + 0.5) / 26) * 2 * r, h = Math.sqrt(Math.max(0, r * r - x * x)) * 0.86; if (Math.abs(x) > r * 0.62) s.box(i % 2 ? CONC : CONC2, (2 * r) / 26, h, 0.2, { p: [x, h / 2, d / 2 - 0.3] }); else s.box(i % 2 ? CONC : CONC2, (2 * r) / 26, h - r * 0.62, 0.2, { p: [x, (h + r * 0.62) / 2, d / 2 - 0.3] }); }
    s.box(BLK, r * 1.24, r * 0.62, 0.1, { p: [0, r * 0.31, d / 2 - 1.4] }); for (let i = 0; i < 9; i++) s.box(i % 2 ? YEL : BLK, r * 0.14, 0.3, 0.1, { p: [(i - 4) * r * 0.14, r * 0.62 + 0.15, d / 2 - 0.15] });
    s.sign(num, r * 0.36, r * 0.24, { paint: true, bg: 'transparent', fg: '#fff6dc' }, { p: [0, r * 0.76 - 0.05, d / 2 - 0.17] });
  });
  f.solid(r * 0.4, r * 0.7, d, -r * 0.8, 0, 0, 'metal').solid(r * 0.4, r * 0.7, d, r * 0.8, 0, 0, 'metal').solid(r * 2, r * 0.8, 0.4, 0, 0, d / 2 - 1.5, 'metal');
}
function watchTower(f: Frame, h = 7) {
  f.breaks({ name: 'Oversight', hp: 420, value: 200, bits: 9, mass: 900, pitch: 0.6, throws: { cabin: { out: 1.8, up: 0.6, spin: 0.9, mass: 300, life: 11, sound: 'thud' } } }, (f) => {
  f.art((s) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(['wood', '#6d5a3e'], 0.18, h, 0.18, { p: [x, h / 2, z], r: [z * 0.05, 0, -x * 0.05] });
    for (let y = 1; y < h - 1; y += 2) for (const z of [-1.1, 1.1]) for (const k of [-1, 1]) s.box(['wood', '#7d6848'], 2.9, 0.1, 0.06, { p: [0, y + 0.8, z], r: [0, 0, k * 0.62] });
    s.bit('cabin').box(['wood', '#7d6848'], 3, 0.14, 3, { p: [0, h, 0] }); for (const [x, z, w, d] of [[0, 1.45, 3, 0.1], [0, -1.45, 3, 0.1], [1.45, 0, 0.1, 3], [-1.45, 0, 0.1, 3]] as const) s.box(OLIVE, w, 1, d, { p: [x, h + 0.55, z] });
    for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) s.box(['wood', '#6d5a3e'], 0.1, 2.4, 0.1, { p: [x, h + 1.2, z] }); s.cyl(OLIVE2, 0.2, 2.5, 0.9, { p: [0, h + 2.8, 0], r: [0, Math.PI / 4, 0] }, 'y', 4);
    s.cyl(BLK, 0.3, 0.22, 0.4, { p: [0, h + 1.3, 1.5] }, 'z', 12); s.cyl(['glow', '#fff3c8'], 0.27, 0.27, 0.02, { p: [0, h + 1.3, 1.71] }, 'z', 12); s.bit(''); for (let y = 0.4; y < h; y += 0.4) s.box(['wood', '#7d6848'], 0.6, 0.05, 0.05, { p: [0, y, 1.35] }); for (const x of [-0.3, 0.3]) s.box(['wood', '#7d6848'], 0.06, h, 0.06, { p: [x, h / 2, 1.35] });
  });
  f.solid(2.3, h, 2.3, 0, 0, 0, 'wood');
  });
}
/** Half a cargo plane that nobody signed out. */
function deadPlane(f: Frame) {
  const A: Surf = ['steel', '#a8adab'], G: Surf = ['matte', '#717a62'];
  f.breaks({ name: 'Frequent Flyer', mat: 'metal', hp: 700, value: 250, bits: 11, mass: 4000, sound: 'gong_tin', pitch: 0.6, bursts: [['sparks', 30], ['dust', 30]] }, (f) => {
  f.art((s) => {
    // In lengths, each with a dark end, so that what comes apart is a hull and not a view of one.
    for (let i = 0; i < 5; i++) { s.cyl(G, 1.9, 1.9, 2.2, { p: [0, 2.1, 4.4 - i * 2.2] }, 'z', 18, true); if (i) s.cyl(BLK, 1.88, 1.88, 0.04, { p: [0, 2.1, 5.5 - i * 2.2 - 0.02] }, 'z', 18); } for (let i = 0; i < 2; i++) s.cyl(G, 1.9 - i * 0.6, 1.3 - i * 0.6, 2.5, { p: [0, 2.1, -6.75 - i * 2.5] }, 'z', 18, true); s.cyl(BLK, 1.86, 1.86, 0.1, { p: [0, 2.1, 5.2] }, 'z', 18); for (let i = 0; i < 7; i++) s.torus(A, 1.92, 0.035, { p: [0, 2.1, 5.4 - i * 1.7] }, 6.3, 22);
    for (let i = 0; i < 9; i++) { const a = i * 0.72; s.box(A, 0.5, st2(i), 0.04, { p: [Math.cos(a) * 1.85, 2.1 + Math.sin(a) * 1.85, 5.5], r: [0, 0, a - 1.57] }); }
    s.profile(G, [[-10.8, 2.5], [-6.6, 3.2], [-9.4, 8], [-11.4, 8]], 0.26); s.box(A, 7.4, 0.2, 1.8, { p: [0, 3, -9.6] }); for (const q of [-4.5, -1.5, 1.5, 4.5]) s.geo(G, new THREE.BoxGeometry(3, 0.34, 2.6).translate(q, 0, 0), { p: [7, 3.2, 0.6], r: [0, 0.1, -0.24] }); s.box(G, 3, 0.34, 2.6, { p: [-3, 3.6, 0.6], r: [0, 0, -0.1] });
    s.cyl(G, 0.55, 0.62, 2.6, { p: [5.6, 2.9, 1.9] }, 'z', 12); for (let i = 0; i < 4; i++) s.box(BLK, 0.24, 1.7, 0.05, { p: [5.6 + Math.cos(i * 1.57 + 0.4) * 0.8, 2.9 + Math.sin(i * 1.57 + 0.4) * 0.8, 3.3], r: [0.2, 0, i * 1.57 + 0.4 - 1.57] });
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) s.cyl(BLK, 0.17, 0.17, 0.06, { p: [sd * 1.88, 2.5, 3.8 - i * 1.5] }, 'x', 10);
    for (const sd of [-1, 1]) { s.cyl(['paint', '#e8ecec'], 0.62, 0.62, 0.05, { p: [sd * 1.9, 2.1, -3.6] }, 'x', 18); s.cyl(['paint', '#c8402f'], 0.4, 0.4, 0.07, { p: [sd * 1.9, 2.1, -3.6] }, 'x', 18); }
  });
  f.solid(3.8, 4, 11, 0, 0, 0, 'metal').solid(2.4, 3, 5, 0, 0.8, -8, 'metal');
  });
}
const st2 = (i: number) => 0.5 + ((i * 37) % 10) / 14;
/** Wire on concrete posts, a bay at a time. */
function fence(st: Stage, x0: number, z0: number, x1: number, z1: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), f = st.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.round(L / 4), l = L / n, coils = Math.floor(L * 1.4);
  for (let k = 0; k < n; k++) f.breaks({ name: 'Soft Border', mat: 'metal', hp: 40, value: 3, bits: 4, shy: true }, (f) => f.art((s) => {
    for (const i of k === n - 1 ? [k, n] : [k]) { const x = -L / 2 + i * l; s.box(CONC2, 0.14, 2.7, 0.14, { p: [x, 1.35, 0] }); s.box(CONC2, 0.1, 0.6, 0.1, { p: [x, 2.9, 0.18], r: [0.6, 0, 0] }); } for (const y of [0.12, 0.6, 1.1, 1.6, 2.1, 2.55]) s.box(WIRE, l, 0.018, 0.018, { p: [-L / 2 + (k + 0.5) * l, y, 0] });
    const pts: [number, number, number][] = []; for (let i = Math.round((coils * k) / n); i <= Math.round((coils * (k + 1)) / n); i++) pts.push([-L / 2 + i / 1.4, 2.95 + Math.sin(i * 2.4) * 0.22, 0.2 + Math.cos(i * 2.4) * 0.22]); s.pipe(WIRE, pts, 0.014, (pts.length - 1) * 3, 3);
  }, false));
}
function hedgehog(f: Frame) { f.breaks({ name: 'Hard Stop', mat: 'metal', hp: 150, value: 20, throws: { b0: { up: 3, sound: 'clank' }, b1: { out: 2.4, sound: 'clank' }, b2: { out: 0.8, up: 2, sound: 'clank' } } }, (f) => f.art((s) => { for (const r of [[0.7, 0, 0.78], [0.7, 2.1, 0.78], [0.7, 4.2, 0.78]] as const) for (const q of [0, 0.1]) s.bit(`b${Math.round(r[1] / 2.1)}`).box(RUST, 0.16 - q, 1.9, 0.03 + q, { p: [0, 0.62, 0], r: [r[0], r[1], r[2]] }); }).solid(0.9, 1, 0.9, 0, 0, 0, 'metal')); }
function jersey(f: Frame, w = 2.2) { f.breaks({ name: 'Roadblock', mat: 'concrete', hp: 200, value: 20, mass: 400, bits: 5 }, (f) => f.art((s) => { for (let i = 0; i < 5; i++) s.profile(CONC, [[0.34, 0], [0.34, 0.16], [0.16, 0.36], [0.1, 0.9], [-0.1, 0.9], [-0.16, 0.36], [-0.34, 0.16], [-0.34, 0]], w / 5, { p: [(i - 2) * (w / 5), 0, 0] }); for (let i = 0; i < 5; i++) s.box(i % 2 ? YEL : BLK, w / 5, 0.12, 0.24, { p: [(i - 2) * (w / 5), 0.8, 0] }); }).solid(w, 0.9, 0.4, 0, 0, 0)); }

const BAGS: Thing = { name: 'Sand, Bagged', mat: 'dirt', hp: 200, value: 20, bits: 8, mass: 300, bursts: [['dust', 26]] };

export const armyDepot: LevelDef = {
  id: 'army_depot', name: 'Surplus Depot 9', blurb: 'Government surplus, sold as seen. You are here to be the last to see it.', space: 'outdoor', accent: '#b9c65a',
  poster: 'linear-gradient(115deg, transparent 60%, #6d7a48 60.4% 62%, transparent 62.4%) 0 0/70% 78% no-repeat, radial-gradient(ellipse 22% 20% at 80% 70%, #59633f 0 98%, transparent), radial-gradient(ellipse 18% 16% at 20% 72%, #66704a 0 98%, transparent), repeating-linear-gradient(135deg, #f2b81f 0 5%, #2a2c2a 5% 10%) 0 100%/100% 9% no-repeat, linear-gradient(#7d8c96 0%, #c6cbc0 58%, #8b8f7a 70%, #6c705c 71%, #55594a 100%)',
  sky: { top: 0x74889a, horizon: 0xdadccc, ground: 0x7a7a62, sun: [-0.5, 0.72, 0.36], sunColor: 0xfff2d8, sunIntensity: 2.6, ambient: 0xdce8f0, ambientIntensity: 1.25, fog: { color: 0xc9ccbe, near: 45, far: 230 } },
  spawn: { p: [0, 0, 28], yaw: 0 }, bounds: { min: [-37, 0, -46], max: [37, 25, 34] },
  build(b) {
    const st = new Stage(b, 55), f = st.root;
    // ── painted apron ──
    f.art((s) => {
      s.box(['matte', '#b3b4a8'], 14, 0.03, 14, { p: [0, 0, -6] }); s.torus(['matte', '#f2b81f'], 5.6, 0.12, { p: [0, 0.018, -6], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.05] }, 6.3, 48); for (const x of [-1.3, 1.3]) s.box(['matte', '#f5f3e4'], 0.6, 0.036, 4.4, { p: [x, 0, -6] }); s.box(['matte', '#f5f3e4'], 2, 0.036, 0.6, { p: [0, 0, -6] });
      for (let i = 0; i < 9; i++) s.box(['matte', '#f2b81f'], 0.18, 0.02, 2.4, { p: [0, 0.004, 22 - i * 4.2 + (i > 3 ? -18 : 0)] });
      for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) s.box(['matte', '#f5f3e4'], 7, 0.02, 0.12, { p: [sd * 17, 0.004, 15 - i * 8] });
    }, false);

    // ── firing line ──
    for (const sd of [-1, 1]) {
      const p = st.at(sd * 5.8, 0, 21.5, sd * -0.22); p.breaks(BAGS, (p) => sandbags(p, 3.6, 4)); p.at(sd * 1.95, 0, 0.95, Math.PI / 2).breaks(BAGS, (p) => sandbags(p, 1.8, 4));
      p.put('ammo_crate', sd * 0.35, 0, 1.05, { ry: sd * 0.2 });
      p.row([['can', 0], ['bottle_beer', 0], ['can', 1], ['jar', 0], ['bottle_beer', 1]], 5, -1.4, 1.4, 0.88, 0, { jit: 0.05 });
    }
    f.stack('barrel_fuel', 3, -10.4, 0, 14.6, { spread: 1.08, levels: 2 }); f.put('barrel_toxic', -8.6, 0, 14.9); f.put('barrel_toxic', -8.5, 0, 14); f.put('jerry_can', -11.9, 0, 15.4); f.put('jerry_can', -12.3, 0, 15.1, { ry: 1 });
    const pal = st.at(10, 0, 14.6, -0.3); pal.put('pallet', 0, 0, 0); pal.put('tnt_crate', -0.12, 0.153, 0, { ry: 0.1 }); pal.put('tnt_crate', -1.1, 0, 0.1, { ry: -0.2 }); pal.put('ammo_crate', 1.5, 0, 0.2); 
    for (const [x, z, v] of [[-3.4, 12, 0], [3.4, 12, 0], [-1.7, 6, 0], [1.7, 6, 0]] as const) f.put(z > 8 ? 'target_popup' : 'target_steel', x, 0, z, { v });

    gongFrame(st.at(-2.7, 0, 16.6, deg(8)), 2.6, 2.3, [1, 4, 2]); plateRack(st.at(2.7, 0, 18, deg(-8)), 1.3);

    // ── the good stuff ──
    const heli = (x: number, z: number, r: number, v: number) => {
      const h = st.at(x, 0, z, r); h.put('helicopter', 0, 0.02, 0, { v });
      // Tail trestle: it is a boneyard, and without one the airframe sits back on its tail.
      h.breaks({ name: 'Moral Support', mat: 'metal', hp: 90, value: 25 }, (h) => h.art((s) => { for (const k of [-1, 1]) for (const q of [-0.25, 0.25]) s.box(YEL, 0.07, 1.72, 0.07, { p: [k * 0.3, 0.84, -4 + q], r: [0, 0, k * 0.2] }); s.box(YEL, 0.5, 0.08, 0.66, { p: [0, 1.655, -4] }); s.box(YEL, 0.8, 0.06, 0.06, { p: [0, 0.7, -3.75] }); }).solid(0.5, 1.69, 0.6, 0, 0, -4, 'metal'));
    };
    heli(0, -6, deg(32), 0);
    for (const [x, z, r, v] of [[-17, 8.5, 48, 0], [-18, -1, 56, 1], [-17.5, -10.5, 44, 0]] as const) f.put('army_tank', x, 0, z, { ry: deg(r), v });
    for (const [x, z, r] of [[17, 8, -40], [18, -1.5, -48], [17, -11, -36]] as const) f.put('missile_rack', x, 0, z, { ry: deg(r) });
    f.put('jeep', -8.5, 0, 3.5, { ry: deg(24) }); f.put('jeep', 9, 0, 2.6, { ry: deg(-30), v: 1 }); f.put('jeep', 11.5, 0, -20, { ry: deg(200) }); f.put('fuel_truck', -9.5, 0, -20.5, { ry: deg(64) }); heli(24.5, -24, deg(-52), 1);
    f.put('water_tower', -29.5, 0, -14); f.put('generator', 27, 0, 4, { ry: -1.2 }); f.put('generator', 27, 0, 6.4, { ry: -1.2 }); f.put('transformer', 29.6, 0, -5.4, { ry: -1.3 });
    for (let i = 0; i < 2; i++) f.put('porta_potty', -29.5, 0, 4 + i * 1.5, { ry: Math.PI / 2 });

    // ── bunker with the dish on top ──
    const k = st.at(0, 0, -30);
    k.art((s) => { s.profile(CONC, [[4, 0], [3, 3.4], [-3, 3.4], [-4, 0]], 13); s.box(CONC2, 13.6, 0.5, 6.8, { p: [0, 3.65, 0] }); s.box(BLK, 8, 0.6, 0.3, { p: [0, 2.35, 3.25] }); s.box(CONC2, 8.6, 0.2, 0.5, { p: [0, 2.75, 3.4] }); s.box(['paint', '#59633f'], 1.8, 2, 0.4, { p: [4.8, 1, 3.55] }); for (let i = 0; i < 9; i++) s.box(i % 2 ? YEL : BLK, 13.6 / 9, 0.3, 0.05, { p: [(i - 4) * (13.6 / 9), 3.65, 3.42] }); });
    k.solid(13.6, 3.9, 6.6, 0, 0, 0).sign('NOTHING TO SEE HERE', 6.4, 0.7, -1.2, 1.35, 3.64, { dull: true, paint: true, bg: 'transparent', fg: '#4a5238' });
    k.put('radar_dish', -2.6, 3.905, 0, { ry: 0.3 }); k.put('missile', 3.4, 3.905, 0, { ry: 1.2 });
    for (const sd of [-1, 1]) st.at(sd * 4.2, 0, -25.4).breaks(BAGS, (f) => sandbags(f, 3.6, 3));

    // ── sea mines, forty miles from the sea ──
    const m = st.at(20.5, 0, 17.5, -0.5); for (const [x, z] of [[-1.15, 0], [0.45, 0.2], [2.05, 0], [-0.35, -1.5], [1.25, -1.5]] as const) m.put('sea_mine', x, 0, z, { ry: x }); m.breaks({ name: 'Kicked', hp: 40, value: 10, bits: 3 }, (m) => m.art((s) => { for (const y of [0.425, 1.275]) s.box(['wood', '#6d5a3e'], 0.1, 0.85, 0.1, { p: [-2.5, y, 0.8] }); }).block(0.1, 1.7, 0.1, -2.5, 0, 0.8, 'wood').sign('DO NOT KICK', 1.3, 0.5, -2.5, 1.5, 0.87, { bg: '#f2b81f', fg: '#2a2c2a', border: '#2a2c2a' }));
    const d2 = st.at(-21, 0, 18.5, 0.5); for (const x of [-1.5, 0, 1.5]) { d2.put('pallet', x, 0, 0); d2.put('ammo_crate', x, 0.153, 0.05, { ry: x * 0.1 }); } d2.put('tnt_crate', 0, 0, 1.4, { ry: 0.3 }); d2.put('tnt_crate', -1, 0, 1.5);
    for (const [x, z, r] of [[25, -13, 0.4], [-25.5, -22, -0.7], [6.5, -21, 1.2]] as const) { const q = st.at(x, 0, z, r); q.grid('barrel_fuel', 3, 1, 0.68, 0.7, 0, 0, 0, { spin: 3 }); q.put('barrel_fuel', 0.35, 0, -0.68); q.put('barrel_toxic', 1.7, 0, 0); q.put('crate_wood', -1.7, 0, 0.1, { ry: 0.3 }); }
    for (const [x, z, r] of [[-4.5, -16, 1.5], [4.6, -15.6, 1.7]] as const) f.put('missile', x, 0, z, { ry: r });
    f.stack('crate_wood', 3, -14.6, 0, -16.5, { spread: 1.05 }); f.stack('crate_wood', 3, 15.4, 0, -16.8, { spread: 1.05, levels: 2 }); f.put('server_rack', 14.8, 0, -28.4, { ry: 0.1 }); f.put('server_rack', 15.7, 0, -28.5); f.put('toilet', -29.2, 0, 1.6, { ry: 1.9 }); f.put('atm', -14.4, 0, -28.8, { ry: 0.2 });

    // ── boneyard, buildings, wire ──
    hangar(st.at(-24, 0, -41, deg(14)), 8, 12, '09'); hangar(st.at(23, 0, -44, deg(-14)), 8, 12, '10'); deadPlane(st.at(-33.5, 0, -30, deg(-28))); deadPlane(st.at(46, 0, 4, deg(-64)));
    f.solid(74, 0.35, 0.3, 0, 0.45, -46.12, 'metal'); // the edge of the map used to slide people into the slanted hangar walls, for good
    watchTower(st.at(-32.5, 0, 24, deg(135))); watchTower(st.at(32.5, 0, 25, deg(-135))); watchTower(st.at(33, 0, -39, deg(-40)), 8);
    for (const [x, z, r] of [[-13, 21, 0.2], [13.5, 21.6, -0.3], [-22.5, 13, 1.4], [22.6, 11, 1.7]] as const) jersey(st.at(x, 0, z, r)); for (const [x, z] of [[-13.5, 25.5], [-16, 23.4], [14.5, 26], [17.4, 24], [-6.8, 9.6], [7, 9.4], [0, -21]] as const) hedgehog(st.at(x, 0, z, x));
    for (const sd of [-1, 1]) fence(st, sd * 37.6, -46.6, sd * 37.6, 34.6); fence(st, -37.6, -46.8, 37.6, -46.8); fence(st, 37.6, 34.8, -37.6, 34.8);
    f.breaks({ name: 'Standard Issue', mat: 'metal', hp: 100, value: 20, bits: 4 }, (f) => f.art((s) => { for (let i = 0; i < 4; i++) s.cyl(['paint', '#e6e2d2'], 0.0925 - i * 0.0075, 0.1 - i * 0.0075, 2.75, { p: [7.5, 1.375 + i * 2.75, -26.4] }, 'y', 8); s.sphere(['gold', '#ffd870'], 0.18, { p: [7.5, 11.1, -26.4] }, 8); }));
    f.breaks({ name: 'Colours, Struck', mat: 'fabric', hp: 18, value: 10, bits: 2, soft: true, tied: [[7.5, 10, -26.4]] }, (f) => f.art((s) => { s.box(['matte', '#f28a1f'], 2.4, 1.3, 0.03, { p: [8.75, 10.1, -26.4], r: [0, 0.12, 0.02] }); s.box(['matte', '#fff6dc'], 0.9, 0.9, 0.04, { p: [8.75, 10.1, -26.4], r: [0, 0.12, 0.8] }); }));
    for (let i = 0; i < 46; i++) { const a = st.r(-2.6, 2.6), r = st.r(62, 96); pine(st.at(Math.sin(a) * r, 0, -Math.cos(a) * r - 6, a), st.r(8, 15), '#26382f', '#5f7a58'); }
    ridge(st, 170, -3.2, 3.2, 12, 34, '#7f8f84', 60, 0.5); ridge(st, 230, -2, 2, 30, 62, '#a3aeaa', 40, 0.5);
    for (const [x, z, r] of [[-35, 12, 1], [35.4, -14, 1.2], [-20, -33, 0.7], [12, 32, 0.6]] as const) rock(st.at(x, 0, z), r, '#6f726a', '#b0b2a6'); for (const [x, z] of [[-35.4, -4], [35.5, 14], [-12, -45], [9, -45.4], [-20, 33.6]] as const) st.at(x, 0, z).breaks({ name: 'Hedge Fund', mat: 'fir', hp: 40, value: 5, bits: 3, shy: true, soft: true, bursts: [['needles', 30]] }, (f) => bush(f, 0.9, '#48573a', '#8b9a5a'));
    grass(st, 420, -37, 37, -46, 34, ['#8b9058', '#6f7a48', '#a3a068'], 0.3, (x, z) => Math.abs(x) > 26 || z < -34 || z > 30 || st.rng() < 0.1);

    st.outer(600, '#8a8c68');
    st.ground(96, '#969a8c', 'concrete', (g, px, mm, rng) => {
      g.fillStyle = '#85876a'; g.fillRect(0, 0, px, px); speckle(g, px, mm, rng, ['#777c58', '#94936e', '#6f7350'], 500, 0.5, 3, 0.35);
      const s = 5 * mm, x0 = px / 2 - 27.5 * mm, z0 = px / 2 - 34 * mm; for (let i = 0; i < 11; i++) for (let j = 0; j < 13; j++) { g.fillStyle = `hsl(${66 + rng() * 14} ${5 + rng() * 5}% ${50 + rng() * 7}%)`; g.fillRect(x0 + i * s + 1, z0 + j * s + 0.7, s - 1.4, s - 1.4); }
      speckle(g, px, mm, rng, ['#4b4a42', '#5a5748', '#c9cabc'], 420, 0.2, 1.6, 0.13); speckle(g, px, mm, rng, ['#2c2b28'], 40, 0.3, 1.1, 0.25); cracks(g, px, rng, 60, 'rgba(50,52,44,0.5)', 16);
      g.strokeStyle = 'rgba(40,38,34,0.16)'; g.lineWidth = 0.4 * mm; for (const [a, c, r] of [[-10, 8, 11], [12, -4, 13], [-2, -22, 9]] as const) for (const q of [0, 1.9]) { g.beginPath(); g.arc(px / 2 + a * mm, px / 2 + c * mm, (r + q) * mm, 0.3, 2.7); g.stroke(); }
    });
    st.finish();
  },
};
