import * as THREE from 'three';
import type { PartDef } from '../../core/types';
import { TAU } from '../../core/math';
import type { Surf } from '../../core/sculpt';
import { BLACK, RUBBER, STEEL, clamp, frame, knurl, lens, rail, topSocket } from './kit';

const RED: Surf = ['glow', '#ff3018'];

export const OPTICS: PartDef[] = [
  {
    id: 'red_dot', name: 'Red Dot Sight', tagline: 'Put the dot on the thing. The thing goes away.', kind: 'optic', fits: ['rail'], weight: 0.3,
    sockets: [topSocket(0.073, -0.004, 0.036)], mods: { spread: 0.85 },
    build(c) {
      const y = 0.043, s = c.sculpt('red_dot');
      clamp(s, c, 0.05);
      s.box(c.body, 0.02, 0.018, 0.036, { p: [0, 0.018, 0] });
      s.tube(c.body, 0.0215, 0.0175, 0.05, { p: [0, y, 0] }, 'z', 24);
      s.tube(['paint', '#e5172f'], 0.0228, 0.0175, 0.004, { p: [0, y, -0.025] }, 'z', 24);
      s.tube(c.accent, 0.0226, 0.0175, 0.003, { p: [0, y, 0.0245] }, 'z', 24);
      s.cyl(c.dark, 0.009, 0.009, 0.01, { p: [0.0245, y, 0.004] }, 'x', 14); knurl(s, c.accent, 0.009, 0.007, [0.026, y, 0.004], 10, 'x');
      s.cyl(c.dark, 0.0065, 0.0065, 0.006, { p: [0, y + 0.0225, 0.014] }, 'y', 12);
      s.box(c.dark, 0.014, 0.006, 0.036, { p: [0, 0.0655, -0.004] }); rail(s, c, 0.073, -0.004, 0.036);
      lens(s, ['glass', '#7d6a72'], 0.0175, -0.018, y);
      s.sphere(RED, 0.0013, { p: [0, y, -0.0165] }, 8);
      return { group: s.build(), optic: { eye: frame([0, y, 0.145]), zoom: 1.4 } };
    },
  },
  {
    id: 'holo', name: 'Holographic Sight', tagline: 'A tiny window with opinions about where to shoot.', kind: 'optic', fits: ['rail'], weight: 0.4,
    sockets: [topSocket(0.074, 0.008, 0.04)], mods: { spread: 0.8, recoil: 0.95 },
    build(c) {
      const y = 0.0445, tan: Surf = c.finish === 'stock' ? ['polymer', '#b8925a'] : c.body, s = c.sculpt('holo');
      clamp(s, c, 0.09, 0, 0.03);
      s.profile(tan, [[-0.046, 0.01], [-0.046, 0.022], [-0.03, 0.026], [0.046, 0.026], [0.05, 0.018], [0.05, 0.01]], 0.036, undefined, 0.002);
      // hood: two slanted cheeks and a roof
      for (const x of [-1, 1]) s.profile(tan, [[-0.04, 0.02], [-0.03, 0.064], [0.03, 0.064], [0.022, 0.02]], 0.0045, { p: [x * 0.0215, 0, 0] });
      s.box(tan, 0.0475, 0.0055, 0.062, { p: [0, 0.0655, 0] });
      for (const z of [-0.018, -0.004, 0.01]) for (const x of [-1, 1]) s.box(c.dark, 0.002, 0.018, 0.006, { p: [x * 0.0242, 0.043, z], r: [0.22, 0, 0] });
      rail(s, c, 0.074, 0.008, 0.04); s.box(c.dark, 0.012, 0.004, 0.04, { p: [0, 0.0695, 0.008] });
      s.box(['paint', '#ff5a1f'], 0.012, 0.004, 0.002, { p: [-0.009, 0.0205, 0.0505] }); s.box(['glow', '#58ff7a'], 0.004, 0.003, 0.002, { p: [0.01, 0.0205, 0.0505] });
      s.box(['glass', '#8a8068'], 0.039, 0.039, 0.0012, { p: [0, 0.0445, -0.028], r: [0.2, 0, 0] });
      const z = -0.022; s.torus(RED, 0.0066, 0.00042, { p: [0, y, z] }, TAU, 32); s.sphere(RED, 0.0008, { p: [0, y, z] }, 6);
      for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; s.box(RED, 0.0024, 0.0008, 0.0006, { p: [Math.cos(a) * 0.0082, y + Math.sin(a) * 0.0082, z], r: [0, 0, a] }); }
      return { group: s.build(), optic: { eye: frame([0, y, 0.15]), zoom: 1.5 } };
    },
  },
  {
    id: 'acog', name: 'ACOG 4x', tagline: 'Glows without batteries. Nobody asks how.', kind: 'optic', fits: ['rail'], weight: 0.6,
    sockets: [topSocket(0.083, 0.012, 0.05)], mods: { spread: 0.7 },
    build(c) {
      const y = 0.046, s = c.sculpt('acog');
      clamp(s, c, 0.075, 0.005, 0.03);
      s.profile(c.dark, [[-0.024, 0.01], [-0.016, 0.03], [0.03, 0.03], [0.034, 0.01]], 0.016);
      s.tube(c.body, 0.027, 0.0225, 0.045, { p: [0, y, -0.052] }, 'z', 24); s.tube(c.accent, 0.0282, 0.0225, 0.005, { p: [0, y, -0.073] }, 'z', 24);
      s.geo(c.body, taper(0.0268, 0.021, 0.022), { p: [0, y, -0.019] });
      s.tube(c.body, 0.021, 0.018, 0.055, { p: [0, y, 0.0195] }, 'z', 22); s.tube(RUBBER, 0.0235, 0.018, 0.012, { p: [0, y, 0.05] }, 'z', 22);
      s.box(c.body, 0.03, 0.011, 0.044, { p: [0, y + 0.0235, 0.014] });
      for (const x of [-1, 1]) s.cyl(c.dark, 0.0085, 0.0085, 0.006, { p: [x * 0.022, y + 0.004, 0.012] }, 'x', 12);
      // signature fibre-optic light pipe
      s.box(['glow', '#ff2a3c'], 0.0052, 0.004, 0.044, { p: [0, y + 0.0275, -0.05] }); s.box(c.dark, 0.011, 0.0055, 0.05, { p: [0, y + 0.0255, -0.05] });
      s.box(c.dark, 0.014, 0.008, 0.05, { p: [0, 0.0755, 0.012] }); rail(s, c, 0.083, 0.012, 0.05);
      lens(s, ['glass', '#8a8068'], 0.0225, -0.068, y);
      const z = -0.03; for (const k of [-1, 1]) s.box(RED, 0.0052, 0.0011, 0.0006, { p: [k * 0.0016, y - 0.0012, z], r: [0, 0, -k * 0.9] });
      s.box(['glow', '#ff3018'], 0.0005, 0.008, 0.0005, { p: [0, y - 0.0085, z] });
      return { group: s.build(), optic: { eye: frame([0, y, 0.155]), zoom: 3 } };
    },
  },
  {
    id: 'scope_sniper', name: '6x Sniper Scope', tagline: 'For introducing yourself from another postcode.', kind: 'optic', fits: ['rail'], weight: 0.9,
    sockets: [topSocket(0.083, 0.054, 0.05)], mods: { spread: 0.45 },
    build(c) {
      const y = 0.05, s = c.sculpt('scope_sniper');
      for (const z of [-0.05, 0.06]) {
        s.box(c.dark, 0.03, 0.014, 0.022, { p: [0, 0.007, z] }); s.box(c.dark, 0.014, 0.03, 0.018, { p: [0, 0.022, z] });
        s.tube(['paint', '#ff5a1f'], 0.0215, 0.0155, 0.018, { p: [0, y, z] }, 'z', 20); for (const x of [-1, 1]) s.cyl(STEEL, 0.003, 0.003, 0.007, { p: [x * 0.0215, y, z] }, 'y', 6);
      }
      s.cyl(c.body, 0.016, 0.016, 0.2, { p: [0, y, 0.01] }, 'z', 22);
      s.cyl(c.body, 0.016, 0.029, 0.05, { p: [0, y, -0.115] }, 'z', 24); s.tube(c.body, 0.029, 0.025, 0.06, { p: [0, y, -0.168] }, 'z', 26); s.tube(c.accent, 0.0305, 0.025, 0.006, { p: [0, y, -0.196] }, 'z', 26);
      s.cyl(c.body, 0.0235, 0.016, 0.03, { p: [0, y, 0.122] }, 'z', 22); s.tube(c.body, 0.0235, 0.02, 0.042, { p: [0, y, 0.156] }, 'z', 24); s.tube(RUBBER, 0.026, 0.02, 0.016, { p: [0, y, 0.181] }, 'z', 24);
      knurl(s, c.dark, 0.0238, 0.016, [0, y, 0.15], 18);
      s.rbox(c.body, 0.036, 0.036, 0.034, 0.008, { p: [0, y, 0.006] });
      s.cyl(c.body, 0.0125, 0.0135, 0.022, { p: [0, y + 0.027, 0.006] }, 'y', 16); knurl(s, c.dark, 0.013, 0.012, [0, y + 0.03, 0.006], 14, 'y'); s.cyl(c.accent, 0.011, 0.011, 0.002, { p: [0, y + 0.039, 0.006] });
      s.cyl(c.body, 0.0125, 0.0135, 0.02, { p: [0.027, y, 0.006] }, 'x', 16); knurl(s, c.dark, 0.013, 0.011, [0.03, y, 0.006], 14, 'x'); s.cyl(c.accent, 0.011, 0.011, 0.002, { p: [0.038, y, 0.006] }, 'x');
      s.box(c.dark, 0.012, 0.014, 0.046, { p: [0, 0.073, 0.054] }); rail(s, c, 0.083, 0.054, 0.05);
      lens(s, ['ceramic', '#3a1160'], 0.0252, -0.184, y); lens(s, ['glass', '#b06cff'], 0.0252, -0.189, y); lens(s, ['ceramic', '#16305e'], 0.0202, 0.17, y); lens(s, ['glass', '#7fb8ff'], 0.0202, 0.174, y);
      return { group: s.build(), optic: { eye: frame([0, y, 0.25]), zoom: 6, overlay: 'scope' } };
    },
  },
  {
    id: 'scope_huge', name: '10x Long-Range Scope', tagline: 'Can read a beer label from orbit.', kind: 'optic', fits: ['rail'], weight: 2.4,
    sockets: [topSocket(0.17, 0.02, 0.09)], mods: { spread: 0.3 },
    build(c) {
      const y = 0.09, white: Surf = c.finish === 'stock' ? ['polymer', '#b39a72'] : c.body, s = c.sculpt('scope_huge');
      clamp(s, c, 0.16, 0.02, 0.034, 0.014);
      s.profile(c.dark, [[-0.05, 0.012], [-0.028, 0.045], [0.068, 0.045], [0.09, 0.012]], 0.022);
      s.tube(c.dark, 0.0565, 0.044, 0.04, { p: [0, y, 0.02] }, 'z', 28);
      s.cyl(white, 0.046, 0.046, 0.2, { p: [0, y, 0.02] }, 'z', 28);
      s.cyl(white, 0.046, 0.078, 0.07, { p: [0, y, -0.115] }, 'z', 30); s.tube(white, 0.078, 0.07, 0.14, { p: [0, y, -0.22] }, 'z', 32);
      s.tube(['paint', '#ff5a1f'], 0.0792, 0.07, 0.005, { p: [0, y, -0.176] }, 'z', 32); s.tube(BLACK, 0.082, 0.07, 0.03, { p: [0, y, -0.296] }, 'z', 32);
      for (const z of [-0.036, 0.075]) { s.cyl(RUBBER, 0.049, 0.049, 0.035, { p: [0, y, z] }, 'z', 28); knurl(s, RUBBER, 0.05, 0.03, [0, y, z], 26); }
      s.cyl(BLACK, 0.036, 0.046, 0.04, { p: [0, y, 0.14] }, 'z', 26); s.tube(RUBBER, 0.044, 0.034, 0.05, { p: [0, y, 0.182] }, 'z', 26);
      s.cyl(c.accent, 0.02, 0.022, 0.03, { p: [0.058, y, 0.02] }, 'x', 18); knurl(s, c.dark, 0.021, 0.018, [0.064, y, 0.02], 16, 'x');
      s.box(c.dark, 0.018, 0.034, 0.1, { p: [0, y + 0.06, 0.02] }); rail(s, c, 0.17, 0.02, 0.1, 0.022);
      lens(s, ['ceramic', '#0b3b52'], 0.0705, -0.262, y); lens(s, ['glass', '#4fe0ff'], 0.0705, -0.275, y); s.sphere(['glass', '#c06cff'], 0.05, { p: [0, y, -0.262], s: [1, 1, 0.22] }, 20);
      lens(s, ['ceramic', '#16305e'], 0.034, 0.19, y);
      s.sign('5-25x78  MIL', 0.1, 0.013, { bg: 'transparent', fg: '#fff3d6' }, { p: [0.0785, y, -0.24], r: [0, Math.PI / 2, 0] }); s.sign('5-25x78  MIL', 0.1, 0.013, { bg: 'transparent', fg: '#fff3d6' }, { p: [-0.0785, y, -0.24], r: [0, -Math.PI / 2, 0] });
      return { group: s.build(), optic: { eye: frame([0, y, 0.27]), zoom: 10, overlay: 'scope' } };
    },
  },
  {
    id: 'scope_thermal', name: 'Thermal Sight', tagline: 'Finds anything warm. You shot it, so it is warm.', kind: 'optic', fits: ['rail'], weight: 1.7,
    sockets: [topSocket(0.132, 0.03, 0.09)], mods: { spread: 0.5 },
    build(c) {
      const y = 0.062, tan: Surf = c.finish === 'stock' ? ['polymer', '#8d8a72'] : c.body, s = c.sculpt('scope_thermal');
      clamp(s, c, 0.13, 0.01, 0.036, 0.016); for (const z of [-0.03, 0.05]) { s.cyl(STEEL, 0.0085, 0.0085, 0.008, { p: [-0.024, 0.006, z] }, 'x', 6); s.box(c.dark, 0.006, 0.01, 0.034, { p: [-0.03, 0.006, z + 0.012] }); }
      // Slab-sided housing, stepped shoulders, big offset germanium objective.
      s.rbox(tan, 0.078, 0.082, 0.15, 0.012, { p: [0, y, 0.01] }); s.rbox(tan, 0.056, 0.024, 0.13, 0.008, { p: [0, y + 0.047, 0.018] });
      s.cyl(tan, 0.036, 0.046, 0.022, { p: [0, y, -0.075] }, 'z', 26); s.tube(tan, 0.046, 0.039, 0.05, { p: [0, y, -0.11] }, 'z', 28); s.tube(BLACK, 0.0485, 0.039, 0.012, { p: [0, y, -0.136] }, 'z', 28); knurl(s, BLACK, 0.0465, 0.018, [0, y, -0.106], 24);
      lens(s, ['chrome', '#7a2f9c'], 0.0392, -0.119, y); s.sphere(['chrome', '#c8472c'], 0.0375, { p: [0, y, -0.119], s: [1, 1, 0.2] }, 20);
      // Eyecup, battery tube, button pad, focus wheel, status lamp.
      s.cyl(tan, 0.026, 0.03, 0.03, { p: [0, y, 0.098] }, 'z', 22); s.tube(RUBBER, 0.033, 0.021, 0.03, { p: [0, y, 0.124] }, 'z', 24); s.torus(RUBBER, 0.031, 0.004, { p: [0, y, 0.139] }, TAU, 24); lens(s, ['glow', '#7a2a08'], 0.0205, 0.118, y);
      s.cyl(tan, 0.0165, 0.0165, 0.098, { p: [0.046, y - 0.016, 0.018] }, 'z', 20); for (const z of [-0.034, 0.07]) s.cyl(BLACK, 0.0178, 0.0178, 0.012, { p: [0.046, y - 0.016, z] }, 'z', 20); knurl(s, BLACK, 0.0178, 0.012, [0.046, y - 0.016, 0.07], 14);
      s.rbox(BLACK, 0.006, 0.05, 0.07, 0.003, { p: [-0.0395, y + 0.004, 0.02] }); for (let i = 0; i < 3; i++) s.cyl(['rubber', i ? '#4a4d52' : '#d24a1c'], 0.0068, 0.0068, 0.004, { p: [-0.0435, y + 0.014, -0.002 + i * 0.021] }, 'x', 14);
      s.sphere(['glow', '#5dff7a'], 0.0022, { p: [-0.043, y - 0.012, 0.04] }, 8); s.sign('THERMAL', 0.044, 0.01, { bg: 'transparent', fg: '#e8e4d0' }, { p: [-0.0428, y - 0.013, 0.012], r: [0, -Math.PI / 2, 0] });
      for (let i = 0; i < 6; i++) s.box(c.dark, 0.05, 0.005, 0.005, { p: [0, y + 0.058, -0.04 + i * 0.008] });
      s.box(c.dark, 0.014, 0.01, 0.09, { p: [0, 0.123, 0.03] }); rail(s, c, 0.132, 0.03, 0.09);
      return { group: s.build(), optic: { eye: frame([0, y, 0.21]), zoom: 5, overlay: 'scope' } };
    },
  },
];

/** Hollow cone section along Z: r1 at the front, r2 at the rear. */
function taper(front: number, rear: number, len: number) {
  const g = new THREE.CylinderGeometry(rear, front, len, 24, 1, true).toNonIndexed(); g.rotateX(Math.PI / 2); return g;
}
