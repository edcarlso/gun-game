import * as THREE from 'three';
import type { PropDef } from '../core/types';
import type { Sculpt, Surf } from '../core/sculpt';
import { sc, strut } from './boom/kit';

/** The greenhouse: an eight-sided frame of radius R that the panes hang on, one prop each, because glass is there to be broken one bit at a time. */
export const R = 4.4, WALL = 2.3, TOP = 1.2, RISE = 1.5;
const C = Math.cos(Math.PI / 8), S = Math.sin(Math.PI / 8), RUN = (R - TOP) * C;
/** Where the middle of a side is, measured from the centre. */
export const SIDE = R * C;
const corner = (i: number, r: number, y: number) => { const a = i * (Math.PI / 4) + Math.PI / 8; return [Math.sin(a) * r, y, Math.cos(a) * r] as const; };
/** Sides 0 (+Z) and 4 are doorways. */
export const DOORS = [0, 4];
export function RIB(s: Sculpt, a: Surf, b: Surf) {
  for (let i = 0; i < 8; i++) {
    s.cyl(a, 0.07, 0.09, WALL, { p: corner(i, R, WALL / 2) }, 'y', 7); strut(s, a, corner(i, R, WALL), corner(i + 1, R, WALL), 0.12); strut(s, a, corner(i, R, WALL), corner(i, TOP, WALL + RISE), 0.1); strut(s, a, corner(i, TOP, WALL + RISE), corner(i + 1, TOP, WALL + RISE), 0.12);
    if (!DOORS.includes((i + 1) % 8)) strut(s, b, corner(i, R, 0.06), corner(i + 1, R, 0.06), 0.16);
  }
  s.cyl(b, TOP * 0.96, TOP * 0.96, 0.06, { p: [0, WALL + RISE, 0] }, 'y', 8).cyl(b, 0.35, 0.45, 0.3, { p: [0, WALL + RISE + 0.16, 0] }, 'y', 8).box(['glow', '#ff9ae0'], 2.6, 0.05, 0.14, { p: [0, WALL + RISE - 0.1, 0] }).box(['glow', '#ff9ae0'], 0.14, 0.05, 2.6, { p: [0, WALL + RISE - 0.1, 0] });
}
const quad = (a: number, b: number, h: number, z: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, 0, a, 0, 0, b, h, z, -a, 0, 0, b, h, z, -b, h, z], 3)); g.computeVertexNormals(); return g; };
const GLASS: Surf = ['glass', '#c4f2e4'], W = R * S - 0.08, W2 = TOP * S;
export const PANE: PropDef = {
  id: 'mars_pane' as never, name: 'Greenhouse Glass', value: 45, hp: 6, material: 'glass', mass: 20, fixed: true, instanced: true, variants: 2, sound: 'break_glass', shatter: { colors: [0xc4f2e4, 0xe8fff8], count: 16 },
  model: (v) => { const s = sc(); s.geo(GLASS, v ? quad(W, W2, RISE, -RUN) : quad(W, W, WALL - 0.2, 0)); if (!v) s.box(['glass', '#ffffff'], W * 2, 0.05, 0.02, { p: [0, 1.05, 0] }); return s.build(); },
  colliders: (v) => (v ? [{ k: 'box', half: [1.05, 0.03, Math.hypot(RISE, RUN) / 2], p: [0, RISE / 2, -RUN / 2], rx: Math.atan2(RISE, RUN) }] : [{ k: 'box', half: [W, (WALL - 0.2) / 2, 0.03], p: [0, (WALL - 0.2) / 2, 0] }]),
};
