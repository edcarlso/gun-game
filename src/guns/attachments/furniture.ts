import { TAU } from '../../core/math';
import type { Sculpt, Surf } from '../../core/sculpt';
import type { PartBuildCtx, PartDef } from '../../core/types';
import { BLACK, BRASS, CHROME, RUBBER, STEEL, clamp, frame, rail } from './kit';

const PI = Math.PI;

export const GRIPS: PartDef[] = [
  {
    id: 'grip_vertical', name: 'Vertical Foregrip', tagline: 'Something to hang on to. You will need it.', kind: 'grip', fits: ['rail'], weight: 0.3, sockets: [], mods: { recoil: 0.78, spread: 0.92 },
    build(c) {
      const s = c.sculpt('grip_vertical'), rub: Surf = c.furniture; clamp(s, c, 0.05);
      s.cyl(rub, 0.0165, 0.0175, 0.085, { p: [0, 0.055, 0] }, 'y', 20); for (let i = 0; i < 6; i++) s.torus(RUBBER, 0.0172, 0.0026, { p: [0, 0.026 + i * 0.0115, 0], r: [PI / 2, 0, 0] }, TAU, 20);
      s.cyl(c.accent, 0.0188, 0.0188, 0.006, { p: [0, 0.099, 0] }, 'y', 20); s.cyl(['paint', '#ff5a1f'], 0.0165, 0.0188, 0.007, { p: [0, 0.1055, 0] }, 'y', 20);
      return { group: s.build(), anchors: { support: frame([0, 0.055, 0], [0, 0, PI]) } };
    },
  },
  {
    id: 'grip_angled', name: 'Angled Foregrip', tagline: 'Exactly as useful, but at an angle.', kind: 'grip', fits: ['rail'], weight: 0.25, sockets: [], mods: { recoil: 0.85, spread: 0.82 },
    build(c) {
      const s = c.sculpt('grip_angled'); clamp(s, c, 0.12, -0.01);
      s.profile(c.furniture, [[-0.085, 0.01], [-0.075, 0.02], [0.0, 0.058], [0.022, 0.062], [0.034, 0.05], [0.042, 0.03], [0.05, 0.01]], 0.03, undefined, 0.006);
      for (let i = 0; i < 6; i++) s.box(['paint', '#ff5a1f'], 0.0312, 0.0026, 0.005, { p: [0, 0.0225 + i * 0.0062, -0.066 + i * 0.0122], r: [-0.47, 0, 0] });
      s.profile(c.dark, [[-0.012, 0.018], [0.022, 0.044], [0.03, 0.018]], 0.0312);
      return { group: s.build(), anchors: { support: frame([0, 0.045, 0], [0.45, 0, PI]) } };
    },
  },
  {
    id: 'bipod', name: 'Bipod', tagline: 'Little legs. Big ambitions.', kind: 'grip', fits: ['rail'], weight: 0.6, sockets: [], mods: { recoil: 0.6, spread: 0.65 },
    build(c) {
      const s = c.sculpt('bipod'); clamp(s, c, 0.05, 0, 0.03); s.rbox(c.body, 0.04, 0.02, 0.03, 0.005, { p: [0, 0.02, 0] }); s.cyl(c.accent, 0.007, 0.007, 0.052, { p: [0, 0.022, 0] }, 'x', 12);
      for (const x of [-1, 1]) {
        const leg = c.sculpt();
        leg.cyl(c.body, 0.0085, 0.0095, 0.1, { p: [0, 0.05, 0] }, 'y', 14); leg.cyl(STEEL, 0.0055, 0.0055, 0.1, { p: [0, 0.14, 0] }, 'y', 12); leg.cyl(c.dark, 0.0112, 0.0112, 0.012, { p: [0, 0.098, 0] }, 'y', 14);
        for (let i = 0; i < 4; i++) leg.torus(c.dark, 0.0056, 0.0012, { p: [0, 0.118 + i * 0.015, 0], r: [PI / 2, 0, 0] }, TAU, 12);
        leg.rbox(RUBBER, 0.022, 0.014, 0.03, 0.005, { p: [0, 0.193, 0] }); leg.torus(STEEL, 0.006, 0.0012, { p: [x * 0.01, 0.03, 0.01], r: [PI / 2, 0, 0] }, TAU, 10);
        const g = leg.build(); g.position.set(x * 0.022, 0.02, 0); g.rotation.set(-0.16, 0, -x * 0.36); s.add(g);
      }
      return { group: s.build() };
    },
  },
];

const curveMag = (len: number, bend: number, n = 8): [number, number][] => {
  const f: [number, number][] = [], b: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, z = -bend * t * t, y = -len * t; f.push([z - 0.03, y - t * 0.0]); b.unshift([z + 0.03, y - t * bend * 0.35]); }
  return [...f, ...b];
};
export const MAGS: PartDef[] = [
  {
    id: 'mag_extended', name: 'Extended Magazine', tagline: 'Curved like a banana. Tastes like thirty more.', kind: 'mag', fits: ['mag'], weight: 0.5, sockets: [], mods: { mag: 2, reload: 1.1 },
    build(c) {
      const s = c.sculpt('mag_extended'), yel: Surf = c.finish === 'stock' ? ['gunmetal', '#6b5a48'] : c.body;
      s.box(c.dark, 0.0225, 0.03, 0.058, { p: [0, -0.012, 0] });
      const g: [number, number][] = curveMag(0.27, 0.085); s.profile(yel, g, 0.026, { p: [0, -0.012, 0] }, 0.003);
      for (let i = 1; i < 7; i++) { const t = i / 7; s.box(c.dark, 0.0275, 0.004, 0.046, { p: [0, -0.012 - 0.27 * t - 0.012 * t, -0.085 * t * t], r: [t * 0.42, 0, 0] }); }
      s.rbox(BLACK, 0.034, 0.014, 0.075, 0.004, { p: [0, -0.3, -0.088], r: [0.45, 0, 0] });
      for (const x of [-1, 1]) for (let i = 0; i < 6; i++) { const t = (i + 0.7) / 7; s.cyl(BRASS, 0.0042, 0.0042, 0.002, { p: [x * 0.0135, -0.012 - 0.27 * t, 0.012 - 0.085 * t * t] }, 'x', 8); }
      return { group: s.build() };
    },
  },
  {
    id: 'mag_drum', name: 'Drum Magazine', tagline: 'Reload next week.', kind: 'mag', fits: ['mag'], weight: 1.1, sockets: [], mods: { mag: 3.5, reload: 1.35, recoil: 0.92 },
    build(c) { const s = c.sculpt('mag_drum'); s.box(c.dark, 0.0235, 0.06, 0.056, { p: [0, -0.024, 0] }); drum(s, c, 0.082, 0.058, -0.112, -0.012); return { group: s.build() }; },
  },
  {
    id: 'mag_double_drum', name: 'Twin Drum Magazine', tagline: 'Two drums. No cymbals. Plenty of crash.', kind: 'mag', fits: ['mag'], weight: 2, sockets: [], mods: { mag: 7, reload: 1.7, recoil: 0.85 },
    build(c) {
      const s = c.sculpt('mag_double_drum'); s.box(c.dark, 0.0235, 0.05, 0.056, { p: [0, -0.02, 0] });
      s.profile(c.dark, [[-0.17, -0.055], [0.03, -0.045], [0.04, -0.12], [-0.17, -0.15]], 0.036, undefined, 0.004);
      drum(s, c, 0.078, 0.066, -0.118, 0.0); drum(s, c, 0.078, 0.066, -0.142, -0.158);
      s.sign('100 ROUNDS', 0.09, 0.018, { bg: '#ffd21f', fg: '#140c08' }, { p: [0.0195, -0.053, -0.085], r: [0, PI / 2, 0.06] });
      return { group: s.build() };
    },
  },
  {
    id: 'mag_belt_box', name: 'Belt Box', tagline: 'Technically a lunchbox. Lunch is brass.', kind: 'mag', fits: ['mag'], weight: 2.6, sockets: [], mods: { mag: 10, reload: 2, recoil: 0.8 },
    build(c) {
      const s = c.sculpt('mag_belt_box'), od: Surf = c.finish === 'stock' ? ['paint', '#5a6340'] : c.body, x0 = -0.012, y = -0.125, W = 0.105, H = 0.135, L = 0.2;
      s.box(c.dark, 0.0235, 0.05, 0.056, { p: [0, -0.02, 0] }); s.box(c.dark, 0.05, 0.02, 0.09, { p: [0, -0.05, -0.02] });
      // Steel ammo can: pressed panel, rolled lid, latch, carry handle folded forward.
      s.rbox(od, W, H, L, 0.006, { p: [x0, y, -0.03] }); s.rbox(od, W + 0.008, 0.018, L + 0.008, 0.004, { p: [x0, y + H / 2 - 0.004, -0.03] });
      for (const x of [-1, 1]) { s.box(od, 0.004, 0.078, L * 0.74, { p: [x0 + x * (W / 2 + 0.001), y - 0.012, -0.03] }); for (const k of [-1, 1]) s.box(c.dark, 0.0055, 0.082, 0.004, { p: [x0 + x * (W / 2 + 0.001), y - 0.012, -0.03 + k * L * 0.37] }); s.sign('BELTED\n200 RDS', 0.11, 0.05, { bg: 'transparent', fg: '#ffd21f' }, { p: [x0 + x * (W / 2 + 0.0036), y - 0.012, -0.03], r: [0, (x * PI) / 2, 0] }); }
      s.box(c.accent, 0.03, 0.04, 0.005, { p: [x0, y + 0.04, -0.03 + L / 2 + 0.005] }); s.cyl(STEEL, 0.004, 0.004, 0.04, { p: [x0, y + 0.058, -0.03 + L / 2 + 0.008] }, 'x', 8);
      s.pipe(STEEL, [[x0 - 0.03, y + 0.04, -0.03 - L / 2], [x0 - 0.03, y + 0.02, -0.03 - L / 2 - 0.022], [x0 + 0.03, y + 0.02, -0.03 - L / 2 - 0.022], [x0 + 0.03, y + 0.04, -0.03 - L / 2]], 0.004, 18, 6);
      // Belt climbing out of the can over the left side of the gun.
      const n = 9; for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * 1.9, px = x0 - W / 2 - 0.004 + 0.034 - Math.cos(a) * 0.05, py = y + H / 2 + 0.006 + Math.sin(a) * 0.05; s.cyl(BRASS, 0.0062, 0.0062, 0.045, { p: [px, py, -0.012] }, 'z', 9); s.cyl(['gold', '#c8703c'], 0.0008, 0.005, 0.02, { p: [px, py, -0.0445] }, 'z', 8); s.box(c.dark, 0.009, 0.009, 0.01, { p: [px, py, -0.016], r: [0, 0, a] }); }
      return { group: s.build() };
    },
  },
];
function drum(s: Sculpt, c: PartBuildCtx, r: number, w: number, y: number, z: number) {
  s.cyl(c.body, r, r, w * 0.8, { p: [0, y, z] }, 'x', 32); for (const x of [-1, 1]) { s.torus(c.accent, r - 0.003, 0.0045, { p: [x * w * 0.4, y, z], r: [0, PI / 2, 0] }, TAU, 32); s.cyl(['paint', '#e5172f'], r * 0.5, r * 0.5, w * 0.09, { p: [x * w * 0.44, y, z] }, 'x', 26); s.cyl(CHROME, r * 0.2, r * 0.24, w * 0.12, { p: [x * w * 0.49, y, z] }, 'x', 6);
    // visible ring of rounds
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.cyl(BRASS, r * 0.105, r * 0.105, 0.006, { p: [x * w * 0.41, y + Math.cos(a) * r * 0.74, z + Math.sin(a) * r * 0.74] }, 'x', 10); s.cyl(['steel', '#b5703c'], r * 0.05, r * 0.05, 0.008, { p: [x * w * 0.41, y + Math.cos(a) * r * 0.74, z + Math.sin(a) * r * 0.74] }, 'x', 8); } }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.box(c.dark, w * 0.55, 0.005, 0.009, { p: [0, y + Math.cos(a) * r, z + Math.sin(a) * r], r: [a, 0, 0] }); }
}

export const STOCKS: PartDef[] = [
  {
    id: 'stock_tactical', name: 'Tactical Stock', tagline: 'Eleven adjustments. You will use none.', kind: 'stock', fits: ['stock'], weight: 0.7, sockets: [{ id: 'cheek', type: 'rail', face: 'up', p: [0, 0.044, 0.14], label: 'Cheek Rail', len: 0.07 }], mods: { recoil: 0.72, spread: 0.82 },
    build(c) {
      const s = c.sculpt('stock_tactical');
      s.cyl(c.dark, 0.0155, 0.0155, 0.2, { p: [0, 0, 0.1] }, 'z', 18); s.cyl(c.accent, 0.021, 0.021, 0.008, { p: [0, 0, 0.006] }, 'z', 18); for (let i = 0; i < 5; i++) s.box(c.accent, 0.006, 0.004, 0.006, { p: [0, -0.0165, 0.05 + i * 0.016] });
      s.profile(c.furniture, [[0.09, 0.024], [0.215, 0.026], [0.228, -0.095], [0.2, -0.1], [0.186, -0.055], [0.12, -0.022], [0.092, -0.02]], 0.034, undefined, 0.005);
      s.profile(c.dark, [[0.15, -0.024], [0.2, -0.024], [0.206, -0.064]], 0.0352); s.rbox(c.furniture, 0.04, 0.02, 0.09, 0.007, { p: [0, 0.029, 0.14] }); rail(s, c, 0.044, 0.14, 0.07); s.box(c.dark, 0.014, 0.008, 0.07, { p: [0, 0.036, 0.14] });
      s.rbox(RUBBER, 0.038, 0.132, 0.018, 0.007, { p: [0, -0.036, 0.232], r: [-0.09, 0, 0] }); s.cyl(['paint', '#ff5a1f'], 0.009, 0.009, 0.04, { p: [0, -0.008, 0.112] }, 'x', 14); s.torus(STEEL, 0.009, 0.002, { p: [0.022, -0.03, 0.17], r: [0, PI / 2, 0] }, TAU, 12);
      return { group: s.build() };
    },
  },
  {
    id: 'stock_wood', name: 'Walnut Stock', tagline: 'Smells of varnish and unfinished arguments.', kind: 'stock', fits: ['stock'], weight: 0.9, sockets: [], mods: { recoil: 0.66, spread: 0.88 },
    build(c) {
      const s = c.sculpt('stock_wood'), wood: Surf = c.finish === 'stock' ? ['wood', '#8a4319'] : c.furniture;
      s.rbox(c.dark, 0.032, 0.042, 0.02, 0.005, { p: [0, -0.004, 0.008] });
      s.profile(wood, [[0.01, 0.014], [0.05, 0.008], [0.11, 0.018], [0.29, 0.006], [0.302, -0.05], [0.296, -0.125], [0.22, -0.1], [0.13, -0.058], [0.075, -0.044], [0.04, -0.05], [0.012, -0.03]], 0.04, undefined, 0.012);
      s.profile(BRASS, [[0.294, 0.006], [0.304, 0.008], [0.314, -0.05], [0.307, -0.13], [0.294, -0.124]], 0.041, undefined, 0.002);
      for (const x of [-1, 1]) { s.cyl(BRASS, 0.017, 0.017, 0.003, { p: [x * 0.02, -0.052, 0.225] }, 'x', 22); s.cyl(['paint', '#e5172f'], 0.011, 0.011, 0.004, { p: [x * 0.02, -0.052, 0.225] }, 'x', 18); for (let i = 0; i < 5; i++) s.box(['wood', '#4e220a'], 0.001, 0.0016, 0.034, { p: [x * 0.0202, -0.014 - i * 0.006, 0.075 + i * 0.004], r: [0.2, 0, 0] }); }
      // leather shell sleeve
      s.profile(['matte', '#3a1a0d'], [[0.15, 0.021], [0.2, 0.0185], [0.205, -0.088], [0.158, -0.071]], 0.045, undefined, 0.004); for (let i = 0; i < 4; i++) { s.cyl(['paint', '#d3122a'], 0.0068, 0.0068, 0.04, { p: [0.026, -0.004 - i * 0.017, 0.178], r: [0, 0, 0] }, 'z', 12); s.cyl(BRASS, 0.0072, 0.0072, 0.012, { p: [0.026, -0.004 - i * 0.017, 0.2] }, 'z', 12); }
      return { group: s.build() };
    },
  },
  {
    id: 'stock_folding', name: 'Folding Stock', tagline: 'Folds. You will never fold it.', kind: 'stock', fits: ['stock'], weight: 0.5, sockets: [], mods: { recoil: 0.8, reload: 0.88, spread: 0.92 },
    build(c) {
      const s = c.sculpt('stock_folding'), rod = 0.0055;
      s.rbox(c.dark, 0.034, 0.044, 0.022, 0.005, { p: [0, -0.004, 0.01] }); s.cyl(c.accent, 0.0085, 0.0085, 0.056, { p: [0.02, -0.004, 0.026] }, 'y', 16); for (const y of [-0.026, 0.018]) s.cyl(STEEL, 0.0105, 0.0105, 0.006, { p: [0.02, y, 0.026] }, 'y', 6); s.rbox(c.dark, 0.03, 0.03, 0.026, 0.005, { p: [0.002, -0.004, 0.034] });
      for (const x of [-1, 1]) s.pipe(c.body, [[x * 0.011, 0.006, 0.04], [x * 0.015, 0.008, 0.08], [x * 0.0155, 0.004, 0.2], [x * 0.015, -0.004, 0.235], [x * 0.0145, -0.05, 0.248], [x * 0.0145, -0.098, 0.252]], rod, 34, 8);
      for (const x of [-1, 1]) s.pipe(c.body, [[x * 0.01, -0.014, 0.04], [x * 0.014, -0.022, 0.08], [x * 0.0145, -0.056, 0.17], [x * 0.0145, -0.092, 0.245]], rod * 0.85, 24, 7);
      for (const [y, z] of [[0.0065, 0.12], [-0.038, 0.13]] as const) s.cyl(STEEL, 0.004, 0.004, 0.03, { p: [0, y, z] }, 'x', 8);
      s.rbox(RUBBER, 0.044, 0.132, 0.016, 0.006, { p: [0, -0.044, 0.258], r: [-0.06, 0, 0] }); for (let i = 0; i < 6; i++) s.box(c.dark, 0.045, 0.003, 0.004, { p: [0, 0.004 - i * 0.019, 0.2665 + i * 0.0011] });
      s.rbox(c.furniture, 0.042, 0.014, 0.085, 0.006, { p: [0, 0.012, 0.155] });
      return { group: s.build() };
    },
  },
];
