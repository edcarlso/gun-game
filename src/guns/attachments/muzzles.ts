import * as THREE from 'three';
import { TAU } from '../../core/math';
import type { Surf } from '../../core/sculpt';
import type { PartDef } from '../../core/types';
import { BLACK, BRASS, frame, knurl } from './kit';

const PI = Math.PI;
/** Flat XY polygon of thickness t, centred on Z. */
function plate(pts: [number, number][], t: number) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return g; }

export const MUZZLES: PartDef[] = [
  {
    id: 'suppressor', name: 'Suppressor', tagline: 'Pew, but whispered.', kind: 'muzzle', fits: ['muzzle'], weight: 0.5, sockets: [],
    mods: { suppressed: true, loudness: 0.35, flash: 0.15, recoil: 0.88, damage: 0.96 },
    build(c) {
      const s = c.sculpt('suppressor');
      s.cyl(c.dark, 0.0155, 0.0155, 0.016, { p: [0, 0, -0.008] }, 'z', 20); knurl(s, c.accent, 0.0155, 0.01, [0, 0, -0.009], 16);
      s.tube(c.body, 0.0205, 0.0058, 0.165, { p: [0, 0, -0.098] }, 'z', 26);
      for (let i = 0; i < 7; i++) s.tube(c.dark, 0.0211, 0.0195, 0.004, { p: [0, 0, -0.045 - i * 0.015] }, 'z', 26);
      s.tube(['paint', '#ff5a1f'], 0.0212, 0.0195, 0.005, { p: [0, 0, -0.028] }, 'z', 26); s.tube(c.accent, 0.0195, 0.006, 0.006, { p: [0, 0, -0.183] }, 'z', 26);
      return { group: s.build(), muzzles: [frame([0, 0, -0.188])] };
    },
  },
  {
    id: 'brake', name: 'Muzzle Brake', tagline: 'Sends the recoil to whoever is standing next to you.', kind: 'muzzle', fits: ['muzzle'], weight: 0.5, sockets: [],
    mods: { recoil: 0.55, loudness: 1.35, flash: 1.5, spread: 0.9 },
    build(c) {
      const s = c.sculpt('brake');
      s.tube(c.dark, 0.015, 0.007, 0.02, { p: [0, 0, -0.01] }, 'z', 18); knurl(s, c.accent, 0.015, 0.008, [0, 0, -0.012], 12);
      s.tube(c.body, 0.0135, 0.008, 0.1, { p: [0, 0, -0.06] }, 'z', 18);
      for (const [i, z] of [-0.036, -0.066, -0.096].entries()) {
        const w = 0.062 - i * 0.006;
        s.profile(c.body, [[z - 0.012, -0.017], [z - 0.004, 0.017], [z + 0.009, 0.017], [z + 0.001, -0.017]].map(([a, b]) => [a!, b!] as const), w, undefined, 0.0015);
        for (const x of [-1, 1]) s.box(['matte', '#0b0b0d'], 0.003, 0.018, 0.004, { p: [x * (w / 2 + 0.0002), 0, z - 0.0015], r: [0.23, 0, 0] });
      }
      s.tube(c.accent, 0.017, 0.008, 0.008, { p: [0, 0, -0.114] }, 'z', 18);
      return { group: s.build(), muzzles: [frame([0, 0, -0.12])] };
    },
  },
  {
    id: 'duckbill', name: 'Duckbill Choke', tagline: 'Spreads the pellets sideways, like good gossip.', kind: 'muzzle', fits: ['muzzle'], weight: 0.5, sockets: [],
    mods: { spread: 1.35, damage: 1.2, flash: 1.3, recoil: 0.92 },
    build(c) {
      const s = c.sculpt('duckbill');
      s.tube(c.dark, 0.019, 0.0095, 0.03, { p: [0, 0, -0.012] }, 'z', 20); knurl(s, c.accent, 0.019, 0.016, [0, 0, -0.01], 16); s.tube(c.accent, 0.0205, 0.0095, 0.005, { p: [0, 0, -0.029] }, 'z', 20);
      // Two lips opening sideways while the gap between them stays letterbox thin.
      const lip = (k: number): Surf => (k > 0 ? c.body : c.dark), fan = (k: number) => { const pts: [number, number][] = [[-0.017, 0], [0.017, 0], [0.05, 0.105], [0.046, 0.112], [-0.046, 0.112], [-0.05, 0.105]]; const g = plate(pts, 0.005); g.rotateX(-PI / 2 - k * 0.035); return g; };
      for (const k of [-1, 1]) s.geo(lip(k), fan(k), { p: [0, k * 0.0115, -0.03] });
      for (const x of [-1, 1]) s.box(c.body, 0.005, 0.0165, 0.112, { p: [x * 0.0335, 0, -0.084], r: [0, -x * 0.3, 0] });
      for (const x of [-0.6, -0.2, 0.2, 0.6]) for (const k of [-1, 1]) s.box(c.accent, 0.003, 0.003, 0.07, { p: [x * 0.045, k * 0.0123, -0.092], r: [-k * 0.035, -x * 0.3, 0] });
      s.box(['matte', '#08080a'], 0.03, 0.018, 0.004, { p: [0, 0, -0.05] }); for (const x of [-1, 1]) s.cyl(BRASS, 0.004, 0.004, 0.03, { p: [x * 0.027, 0, -0.05] }, 'y', 8);
      return { group: s.build(), muzzles: [frame([0, 0, -0.145])] };
    },
  },
  {
    id: 'dragon_breath', name: "Dragon's Breath Choke", tagline: 'Magnesium in, bonfire out.', kind: 'muzzle', fits: ['muzzle'], weight: 0.9, sockets: [],
    mods: { incendiary: true, flash: 2.6, loudness: 1.2, damage: 1.1, spread: 1.15 },
    build(c) {
      const s = c.sculpt('dragon_breath'), R = 0.024;
      s.tube(c.dark, 0.019, 0.0085, 0.026, { p: [0, 0, -0.01] }, 'z', 20); knurl(s, c.accent, 0.019, 0.014, [0, 0, -0.009], 16); s.tube(BRASS, 0.0225, 0.0085, 0.006, { p: [0, 0, -0.026] }, 'z', 22);
      // Perforated heat shroud around a glowing burn chamber.
      s.cyl(['glow', '#ff6a1a'], 0.0105, 0.0125, 0.105, { p: [0, 0, -0.086] }, 'z', 14); s.cyl(['glow', '#ffd27a'], 0.0106, 0.0106, 0.004, { p: [0, 0, -0.14] }, 'z', 14);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.box(c.body, 0.0105, 0.004, 0.11, { p: [Math.cos(a) * R, Math.sin(a) * R, -0.084], r: [0, 0, a + PI / 2] }); }
      for (let i = 0; i < 6; i++) s.tube(i % 2 ? c.dark : c.body, R + 0.0024, R - 0.003, 0.0065, { p: [0, 0, -0.034 - i * 0.0205] }, 'z', 24);
      // Heat-blued crown with flame teeth.
      s.tube(['steel', '#5a6fae'], R + 0.0036, 0.017, 0.014, { p: [0, 0, -0.146] }, 'z', 24); s.tube(['steel', '#a4588e'], R + 0.0036, 0.017, 0.006, { p: [0, 0, -0.156] }, 'z', 24); s.tube(['steel', '#d79a4a'], R + 0.0036, 0.017, 0.005, { p: [0, 0, -0.1615] }, 'z', 24);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.cone(['steel', '#d79a4a'], 0.0062, 0.014, { p: [Math.cos(a) * 0.0235, Math.sin(a) * 0.0235, -0.17], r: [-PI / 2, 0, 0] }, 'y', 4); }
      return { group: s.build(), muzzles: [frame([0, 0, -0.17])] };
    },
  },
  {
    id: 'bayonet', name: 'Bayonet', tagline: 'For when the enemy is a watermelon and it is close.', kind: 'muzzle', fits: ['muzzle'], weight: 0.4, sockets: [], mods: { damage: 1.05, recoil: 0.95 },
    build(c) {
      const s = c.sculpt('bayonet'), y = -0.032;
      s.tube(c.dark, 0.015, 0.008, 0.028, { p: [0, 0, -0.012] }, 'z', 18); s.box(c.dark, 0.014, 0.034, 0.02, { p: [0, -0.018, -0.01] });
      s.profile(BRASS, [[-0.024, 0.0], [-0.012, 0.004], [-0.012, -0.066], [-0.024, -0.056]], 0.012, { p: [0, 0, 0.002] }, 0.002);
      s.profile(['wood', '#6b2f16'], [[-0.012, y + 0.011], [0.075, y + 0.013], [0.09, y + 0.004], [0.088, y - 0.014], [0.05, y - 0.011], [-0.012, y - 0.013]], 0.018, undefined, 0.004); for (const z of [0.015, 0.055]) s.cyl(BRASS, 0.004, 0.004, 0.02, { p: [0, y, z] }, 'x', 10);
      s.sphere(BRASS, 0.011, { p: [0, y - 0.004, 0.091] }, 12);
      // blade: flat body plus bevelled edge
      s.profile(['chrome', '#e9eff6'], [[-0.022, y + 0.011], [-0.25, y + 0.011], [-0.3, y + 0.002], [-0.322, y - 0.008], [-0.28, y - 0.015], [-0.022, y - 0.016]], 0.0042, undefined, 0.0014);
      s.box(['gunmetal', '#7c8591'], 0.0052, 0.004, 0.18, { p: [0, y + 0.003, -0.125] });
      for (let i = 0; i < 9; i++) s.cone(['chrome', '#dfe6ee'], 0.0055, 0.011, { p: [0, y + 0.0135, -0.04 - i * 0.011], r: [0.5, 0, 0], s: [0.4, 1, 1] }, 'y', 4);
      s.pipe(['matte', '#e5172f'], [[0, y - 0.01, 0.09], [0.004, y - 0.05, 0.098], [-0.003, y - 0.085, 0.092]], 0.005, 12, 6);
      return { group: s.build(), muzzles: [frame([0, 0, -0.028])] };
    },
  },
];
