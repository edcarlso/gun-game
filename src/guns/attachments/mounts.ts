import { TAU } from '../../core/math';
import type { Sculpt, Surf } from '../../core/sculpt';
import type { PartBuildCtx, PartDef, SocketDef } from '../../core/types';
import { STEEL, clamp, rail } from './kit';

const PI = Math.PI, HOT: Surf = ['paint', '#ff5a1f'];
const sock = (id: string, face: 'up' | 'left' | 'right', p: [number, number, number], label: string, len = 0.14): SocketDef => ({ id, type: 'rail', face, p, label, len });
/** Rail pad whose surface normal is +X / -X / +Y at p. */
function pad(s: Sculpt, c: PartBuildCtx, face: 'up' | 'left' | 'right', p: readonly [number, number, number], len: number) {
  const rz = face === 'up' ? 0 : face === 'left' ? PI / 2 : -PI / 2, nx = -Math.sin(rz), ny = Math.cos(rz);
  s.box(c.body, 0.024, 0.01, len + 0.012, { p: [p[0] - nx * 0.012, p[1] - ny * 0.012, p[2]], r: [0, 0, rz] }); rail(s, c, p[1], p[2], len, 0.022, p[0], rz);
}
type P3 = [number, number, number];
const bolt = (s: Sculpt, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' = 'z') => s.cyl(STEEL, 0.006, 0.006, 0.005, { p: [x, y, z] }, axis, 6);

export const MOUNTS: PartDef[] = [
  {
    id: 'mount_riser', name: 'Riser Mount', tagline: 'Every gun deserves to see over the other guns.', kind: 'mount', fits: ['rail'], weight: 0.4, sockets: [sock('top', 'up', [0, 0.07, 0], 'Top Rail')],
    build(c) {
      const s = c.sculpt('mount_riser'); clamp(s, c, 0.13, 0, 0.03);
      s.profile(HOT, [[-0.066, 0.01], [-0.078, 0.058], [0.078, 0.058], [0.066, 0.01]], 0.02, undefined, 0.002);
      for (let i = -1; i <= 1; i++) { s.cyl(c.dark, 0.014, 0.014, 0.0215, { p: [0, 0.034, i * 0.042] }, 'x', 18); s.torus(c.accent, 0.014, 0.0018, { p: [0.0108, 0.034, i * 0.042], r: [0, PI / 2, 0] }, TAU, 18); s.torus(c.accent, 0.014, 0.0018, { p: [-0.0108, 0.034, i * 0.042], r: [0, PI / 2, 0] }, TAU, 18); }
      pad(s, c, 'up', [0, 0.07, 0], 0.15); return { group: s.build() };
    },
  },
  {
    id: 'mount_y', name: 'Dual Angled Rail', tagline: 'Two more guns. Make a wish.', kind: 'mount', fits: ['rail'], weight: 0.8, sockets: [sock('left', 'left', [-0.1, 0.1, 0], 'Left Arm'), sock('right', 'right', [0.1, 0.1, 0], 'Right Arm')],
    build(c) {
      const s = c.sculpt('mount_y'); clamp(s, c, 0.12, 0, 0.034, 0.016);
      s.rbox(c.body, 0.036, 0.034, 0.1, 0.006, { p: [0, 0.03, 0] }); s.cyl(HOT, 0.017, 0.017, 0.112, { p: [0, 0.044, 0] }, 'z', 20); s.cyl(STEEL, 0.009, 0.009, 0.118, { p: [0, 0.044, 0] }, 'z', 6);
      for (const x of [-1, 1]) for (const z of [-0.036, 0.036]) {
        s.pipe(HOT, [[x * 0.008, 0.044, z], [x * 0.04, 0.062, z], [x * 0.066, 0.09, z], [x * 0.084, 0.1, z]], 0.0105, 12, 8); s.torus(c.dark, 0.012, 0.003, { p: [x * 0.045, 0.0665, z], r: [0, PI / 2, x * 0.7] }, TAU, 14);
      }
      for (const x of [-1, 1]) { s.box(c.body, 0.008, 0.012, 0.07, { p: [x * 0.045, 0.068, 0], r: [0, 0, x * 0.7] }); pad(s, c, x < 0 ? 'left' : 'right', [x * 0.1, 0.1, 0], 0.14); }
      return { group: s.build() };
    },
  },
  {
    id: 'mount_t', name: 'Triple Rail Mount', tagline: 'One rail was a compromise. This is not.', kind: 'mount', fits: ['rail'], weight: 1, sockets: [sock('top', 'up', [0, 0.115, 0], 'Top Rail'), sock('left', 'left', [-0.12, 0.075, 0], 'Left Rail'), sock('right', 'right', [0.12, 0.075, 0], 'Right Rail')],
    build(c) {
      const s = c.sculpt('mount_t'), yel: Surf = c.finish === 'stock' ? ['gunmetal', '#59606a'] : c.body; clamp(s, c, 0.13, 0, 0.034, 0.016); s.rbox(yel, 0.032, 0.075, 0.09, 0.005, { p: [0, 0.05, 0] });
      // I-beam crossbar with lightening holes
      s.box(yel, 0.2, 0.007, 0.075, { p: [0, 0.092, 0] }); s.box(yel, 0.2, 0.007, 0.075, { p: [0, 0.058, 0] }); s.box(yel, 0.2, 0.034, 0.01, { p: [0, 0.075, 0] });
      for (let i = 0; i < 3; i++) for (const x of [-1, 1]) s.tube(HOT, 0.0125, 0.008, 0.013, { p: [x * (0.034 + i * 0.027), 0.075, 0] }, 'z', 16);
      for (const x of [-1, 1]) { for (const z of [-0.026, 0.026]) { bolt(s, x * 0.084, 0.0975, z, 'y'); bolt(s, x * 0.05, 0.0975, z, 'y'); s.profile(c.dark, [[z - 0.004, 0.054], [z + 0.004, 0.054], [z + 0.004, 0.02], [z - 0.004, 0.02]], 0.008, { p: [x * 0.018, 0, 0] }); } pad(s, c, x < 0 ? 'left' : 'right', [x * 0.12, 0.075, 0], 0.14); }
      pad(s, c, 'up', [0, 0.115, 0], 0.14); s.box(c.dark, 0.02, 0.014, 0.1, { p: [0, 0.099, 0] }); s.sign('NO LOAD LIMIT', 0.075, 0.016, { bg: '#140c08', fg: '#ffd21f' }, { p: [0, 0.03, 0.0465] });
      return { group: s.build() };
    },
  },
  {
    id: 'mount_hydra', name: 'Five-Way Rail Hub', tagline: 'Five rails. Zero reasons. Bring friends.', kind: 'mount', fits: ['rail'], weight: 2.5,
    sockets: [sock('top', 'up', [0, 0.235, 0], 'Top Rail', 0.18), sock('left', 'left', [-0.2, 0.09, 0], 'Left Rail', 0.18), sock('right', 'right', [0.2, 0.09, 0], 'Right Rail', 0.18), sock('top_left', 'up', [-0.165, 0.2, 0], 'Upper Left Rail', 0.18), sock('top_right', 'up', [0.165, 0.2, 0], 'Upper Right Rail', 0.18)],
    build(c) {
      const s = c.sculpt('mount_hydra'), hub: Surf = c.body, y = 0.09, L = 0.17;
      clamp(s, c, 0.17, 0, 0.044, 0.02); for (const z of [-0.055, 0.055]) { s.box(c.dark, 0.05, 0.014, 0.02, { p: [0, 0.01, z] }); bolt(s, 0.028, 0.008, z, 'x'); bolt(s, -0.028, 0.008, z, 'x'); }
      // Lathe-turned hub drum with a bolted face plate at each end, standing on a fat pedestal.
      s.profile(c.dark, [[-0.07, 0.014], [0.07, 0.014], [0.05, 0.06], [-0.05, 0.06]], 0.036, undefined, 0.003); s.cyl(hub, 0.052, 0.052, L - 0.03, { p: [0, y, 0] }, 'z', 10);
      for (const k of [-1, 1]) { s.cyl(HOT, 0.046, 0.046, 0.008, { p: [0, y, k * (L / 2 - 0.012)] }, 'z', 28); s.cyl(c.dark, 0.026, 0.026, 0.012, { p: [0, y, k * (L / 2 - 0.01)] }, 'z', 24); s.cyl(STEEL, 0.013, 0.013, 0.018, { p: [0, y, k * (L / 2 - 0.009)] }, 'z', 6); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; bolt(s, Math.cos(a) * 0.036, y + Math.sin(a) * 0.036, k * (L / 2 - 0.007)); } }
      // Twin box-section arms, front and rear, to every pad.
      const arm = (a: P3, b: P3, w: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), rz = Math.atan2(dy, dx) - PI / 2; for (const z of [-0.048, 0.048]) { s.box(hub, w, l, 0.026, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], r: [0, 0, rz] }); s.box(HOT, w * 0.42, l * 0.72, 0.0275, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], r: [0, 0, rz] }); } s.cyl(STEEL, 0.006, 0.006, 0.13, { p: [a[0] + dx * 0.55, a[1] + dy * 0.55, 0] }, 'z', 8); };
      arm([0, y + 0.045, 0], [0, 0.216, 0], 0.03); pad(s, c, 'up', [0, 0.235, 0], 0.18); s.box(c.dark, 0.034, 0.012, 0.13, { p: [0, 0.217, 0] });
      for (const x of [-1, 1]) {
        arm([x * 0.045, y, 0], [x * 0.18, y, 0], 0.03); pad(s, c, x < 0 ? 'left' : 'right', [x * 0.2, y, 0], 0.18); s.box(c.dark, 0.012, 0.034, 0.13, { p: [x * 0.182, y, 0] });
        arm([x * 0.034, y + 0.034, 0], [x * 0.15, 0.172, 0], 0.026); s.box(c.dark, 0.034, 0.018, 0.13, { p: [x * 0.16, 0.18, 0] }); pad(s, c, 'up', [x * 0.165, 0.2, 0], 0.18);
        // Diagonal gusset tying the two outer rails together.
        for (const z of [-0.048, 0.048]) s.box(c.dark, 0.012, 0.075, 0.012, { p: [x * 0.165, 0.135, z] });
      }
      return { group: s.build() };
    },
  },
];
