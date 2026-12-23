import * as THREE from 'three';
import type { PartZone } from '../../core/types';
import { clamp } from '../../core/math';
import { Sculpt } from '../../core/sculpt';
import { CAP, crown, MOSS, mix, part, skin, sprigs, tendril, turn, warp } from './kit';

/** What the landlord is made of. Thirteen metres, four floors, no lift. Feet at y 0 on whatever he took over, roots a metre further down. */
export const TOP = 9, REACH = 12.4, KNEE = 6.4, HEART_Y = 3.7, BUDS = ['bud0', 'bud1', 'bud2'] as const, KNOTS = ['knot0', 'knot1'] as const;
/** Where the stem is at a height, and how thick. He leans, like everything that was here before the regulations. */
const PROFILE = [[3.1, -0.9], [2.75, 0.2], [2.2, 1.4], [2.02, 2.6], [2.1, 3.7], [1.85, 4.8], [1.55, 6], [1.5, 7.2], [1.75, 8.3], [2.3, 9.3]] as const;
const lean = (y: number) => 0.22 * Math.sin(y * 0.55), thick = (y: number) => { const j = PROFILE.findIndex(([, b]) => b >= y), [r1, y1] = PROFILE[Math.max(1, j)]!, [r0, y0] = PROFILE[Math.max(1, j) - 1]!; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); };
/** On the wall at compass angle a and height y, `d` out from it. */
const wall = (a: number, y: number, d = 0) => [Math.sin(a) * (thick(y) + d) + lean(y), y, Math.cos(a) * (thick(y) + d)] as const;
export const BUD_AT = BUDS.map((_, i) => ({ a: [-0.8, 0.12, 0.84][i]!, y: [3.0, 5.95, 4.3][i]! })).map(({ a, y }) => ({ a, p: wall(a, y, 0.02) }));
export const HEART: readonly [number, number, number] = [lean(HEART_Y), HEART_Y, 1.62], CROWN = [0, 2.35, 3.95] as const;

/** Front half of a ball, one of two lids: which 0 is the upper one (or the left), 1 the other. Turn it about its own x (or y) to open. */
function lid(name: string, r: number, which: 0 | 1, upright: boolean, a: string, b: string, stretch = 1) {
  return part(name, 0, 0, 0, (s) => { const g = upright ? new THREE.SphereGeometry(r, 7, 11, which ? Math.PI / 2 : 0, Math.PI / 2 + 0.05, 0, Math.PI) : new THREE.SphereGeometry(r, 14, 5, 0, Math.PI, which ? Math.PI / 2 : 0, Math.PI / 2 + (which ? 0 : 0.03));
    skin(s, 'matte', warp(g, (v) => { const e = upright ? Math.abs(v.x) : Math.abs(v.y), k = 1 + 0.05 * Math.sin((upright ? v.y : v.x) * (9 / r)) + 0.09 * clamp(1 - e / (r * 0.16)); v.multiplyScalar(k); v.y *= stretch; }), (c, x, y, z) => { const e = clamp((upright ? Math.abs(x) : Math.abs(y)) / (r * 0.8)); mix(c, b, a, e * 1.15); c.multiplyScalar(0.86 + 0.14 * Math.sin((upright ? y : x) * (22 / r)) + z * 0); }); });
}
/** The thing you are here for: hot in the middle, orange at the edge, veined, and never one flat yellow. Looks down +Z. */
function lamp(s: Sculpt, r: number, stretch = 1, seg = 20) {
  skin(s, 'glow', warp(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), (v) => { v.multiplyScalar(1 + 0.03 * Math.sin((v.x / r) * 7 + 1) * Math.sin((v.y / r) * 6)); v.y *= stretch; }), (c, x, y, z) => { const X = x / r, Y = y / (r * stretch), d = z > 0 ? Math.min(1, Math.hypot(X, Y)) : 1, q = (1 - d) ** 1.3, vein = Math.abs(Math.sin(Math.atan2(Y, X) * 3.5 + d * 3.4)), k = 0.5 + 0.5 * Math.max(clamp(vein * 1.7), 1 - d * 1.7); c.setRGB((0.95 + q * 1.1) * k, (0.24 + q * 0.95) * k * k, (0.03 + q * q * 0.42) * k * k); });
}
/** Warts. Big enough to have an address. */
function warts(s: Sculpt, r: number, h: number, y: number) {
  const SH = [[1, 0], [0.95, 0.3], [0.78, 0.64], [0.5, 0.88], [0.22, 0.98], [0, 1]] as const; for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + 0.9, t = 0.1 + ((i * 0.7549 + 0.2) % 1) * 0.74, f = t * 5, j = Math.min(4, Math.floor(f)), [ra, ya] = SH[j]!, [rb, yb] = SH[j + 1]!, q = (ra + (rb - ra) * (f - j)) * r, yy = (ya + (yb - ya) * (f - j)) * h, X = Math.sin(a) * q, Z = Math.cos(a) * q; if (Math.hypot(X, yy + y - CROWN[1], Z - CROWN[2]) < 2.1) continue; const n = new THREE.Vector3(Math.sin(a) * (yb - ya) * h, (ra - rb) * r, Math.cos(a) * (yb - ya) * h).normalize(), z = 0.42 + 0.42 * ((i * 0.37) % 1);
    const g = new THREE.SphereGeometry(z, 11, 3, 0, 6.2832, 0, 1.75), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); skin(s, 'polymer', warp(g, (v) => { const b = Math.atan2(v.x, v.z), k = 1 + 0.13 * Math.sin(b * 3 + i) + 0.07 * Math.sin(b * 5 + i * 2); v.x *= k; v.z *= k; v.y = v.y * 0.4 + 0.03 * Math.sin(b * 4 + i); }), (c, x, yv, zv) => { mix(c, '#fff4da', '#cf9a68', Math.hypot(x, zv) / z * 1.1 - 0.35 - yv * 0.2); }, { p: [X + n.x * 0.1, yy + y + n.y * 0.1, Z + n.z * 0.1], r: [e.x, e.y, e.z] });
  }
}
const BARK_LO = '#3f2c3a', BARK_HI = '#a88457', LIDS = ['#b56a9c', '#5c2a52'] as const;

export function model() {
  const s = new Sculpt();
  // Roots: over the edge of whatever he is standing on and into the road.
  for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2, q = a + (i % 3 - 1) * 0.24, R = 4.6 + ((i * 7) % 4) * 0.55, at = (b: number, r: number, y: number) => [Math.sin(b) * r, y, Math.cos(b) * r] as const; skin(s, 'matte', tendril([at(a, 1.7, 1.25), at(a, 2.75, 0.42), at(a + (q - a) * 0.5, 3.5, 0.1), at(q, R, -0.62), at(q, R + 0.7, -1.1)], 0.62, 0.16, 7, 7), (c, x, y, z) => { mix(c, BARK_LO, BARK_HI, 0.35 + y * 0.45 + 0.16 * Math.sin(x * 7 + z * 9)); }); }
  s.add(part('stem', 0, 0, 0, (b) => {
    skin(b, 'matte', warp(turn(PROFILE, 30).rotateY(Math.PI), (v) => { const a = Math.atan2(v.x, v.z), k = 1 + 0.045 * Math.sin(a * 5 + v.y * 0.7) + 0.022 * Math.sin(a * 13 - v.y * 1.3) + 0.06 * clamp(1 - v.y / 2) * Math.sin(a * 9); v.x = v.x * k + lean(v.y); v.z *= k; }), (c, x, y, z) => { const a = Math.atan2(x, z); mix(c, '#86603f', '#efe0b8', y / 5.2 + 0.1 * Math.sin(a * 13 - y * 1.3) + 0.06 * Math.sin(a * 29)); if (y > 6.6) c.multiplyScalar(1 - (y - 6.6) * 0.1); });
    // The veil he grew up in, torn. He wears it as a balcony.
    b.add(part('skirt', lean(7), 6.95, 0, (k) => { skin(k, 'matte', warp(turn([[1.45, 0.25], [1.85, 0.12], [2.55, -0.4], [2.75, -0.95], [2.5, -0.5], [1.75, -0.02], [1.45, 0]], 32), (v) => { const a = Math.atan2(v.x, v.z), q = clamp((Math.hypot(v.x, v.z) - 1.6) / 1.1); v.y -= q * (0.22 * Math.sin(a * 7) + 0.26 * Math.abs(Math.sin(a * 4 + 1))); }), (c, x, y, z) => { mix(c, '#fff0cd', '#c07a55', -y * 0.95); if (Math.abs(Math.sin(Math.atan2(x, z) * 16)) < 0.4) c.multiplyScalar(0.8); }); }));
    // The flats. Lit, damp, no pets.
    for (const [a, y, w] of [[-0.35, 4.55, 0.3], [0.5, 6.35, 0.26], [-0.62, 6.0, 0.28], [1.35, 3.2, 0.32], [-1.45, 4.5, 0.3], [1.5, 5.7, 0.26], [-1.5, 2.5, 0.3], [2.4, 3.9, 0.3], [-2.4, 5.2, 0.28], [3.1, 2.8, 0.32], [2.9, 6.2, 0.26]] as const) { const p = wall(a, y, -0.03), t = { p, r: [0, a, 0] as const }; const q = part('', 0, 0, 0, (f) => { f.cyl(['matte', '#5a3b31'], w * 1.28, w * 1.28, 0.14, undefined, 'z', 10).cyl(['glow', '#5f8f3a'], w, w, 0.03, { p: [0, 0, 0.075] }, 'z', 10).box(['matte', '#5a3b31'], 0.05, w * 2, 0.05, { p: [0, 0, 0.09] }).box(['matte', '#5a3b31'], w * 2, 0.05, 0.05, { p: [0, 0, 0.09] }).box(['matte', '#7a5138'], w * 2.7, 0.09, 0.3, { p: [0, -w * 1.25, 0.1] }); }); b.add(q, t); }
    // Front door, step, letter box full of things nobody has answered.
    b.add(part('', 0, 0, 0, (d) => { d.rbox(['matte', '#5a3b31'], 1.32, 2.1, 0.3, 0.1, { p: [0, 0.95, 0] }, 1).rbox(['paint', '#2f5f4c'], 1.04, 1.84, 0.12, 0.06, { p: [0, 0.94, 0.13] }, 1).cyl(['matte', '#5a3b31'], 0.66, 0.66, 0.3, { p: [0, 1.95, 0], r: [Math.PI / 2, 0, 0] }, 'y', 16).cyl(['glow', '#5f8f3a'], 0.4, 0.4, 0.04, { p: [0, 2.02, 0.16] }, 'z', 14).box(['matte', '#5a3b31'], 0.86, 0.06, 0.05, { p: [0, 2.02, 0.18] }).box(['matte', '#5a3b31'], 0.06, 0.8, 0.05, { p: [0, 2.02, 0.18] }).sphere(['gold', '#d9b24a'], 0.07, { p: [0.38, 0.95, 0.23] }, 8).box(['gold', '#d9b24a'], 0.4, 0.09, 0.03, { p: [0, 1.15, 0.2] }).rbox(['matte', '#9a8f80'], 1.9, 0.22, 0.9, 0.05, { p: [0, -0.02, 0.45] }, 1); for (let i = 0; i < 4; i++) d.box(['paint', '#f4efe2'], 0.3, 0.2, 0.012, { p: [-0.2 + i * 0.14, 1.16 + i * 0.015, 0.23 + i * 0.012], r: [0.2 * i - 0.2, 0.1, 0.3 - i * 0.22] }); }), { p: [0.05, 0.28, 2.62], r: [-0.12, 0, 0] });
    b.add(part('sign', 1.52, 1.7, 2.2, (k) => { k.box(['wood', '#6d4a2c'], 1.62, 0.76, 0.08).cyl(['steel', '#aab0b4'], 0.05, 0.05, 0.06, { p: [-0.68, 0.26, 0.05] }, 'z', 6).cyl(['steel', '#aab0b4'], 0.05, 0.05, 0.06, { p: [0.68, 0.26, 0.05] }, 'z', 6).sign('TO LET\nNO LIGHT. SOME DAMP.', 1.5, 0.64, { bg: '#efe6cc', fg: '#8e2b22' }, { p: [0, 0, 0.045] }); }), { p: [1.5, 1.75, 1.98], r: [-0.1, 0.66, -0.12] });
    // Shelves of them up the sides: every one of these is a sublet.
    for (const [a, y, r] of [[1.15, 2.25, 0.85], [1.05, 5.35, 0.7], [-1.1, 3.75, 0.85], [-1.02, 5.2, 0.62], [-1.9, 3.2, 0.95], [2.1, 4.8, 0.85], [-2.7, 4, 0.9], [2.75, 1.9, 0.95]] as const) { const p = wall(a, y, 0.02); skin(b, 'polymer', turn([[0, 0.16], [0.55, 0.15], [0.92, 0.04], [1, -0.05], [0.7, -0.16], [0, -0.3]], 12), (c, x, yy, z) => { const q = Math.hypot(x, z); if (yy < -0.04) c.set('#e8d3a4'); else mix(c, q > 0.86 ? '#fff0c8' : '#8a3f22', q > 0.86 ? '#fff0c8' : '#e08a35', q * 1.1); }, { p, r: [0, a, 0], s: [r, r * 0.8, r] }); }
    sprigs(b, [[...wall(1.12, 2.4, 0.45), 4.2], [...wall(1.2, 2.4, 0.75), 2.8], [...wall(-1.1, 3.9, 0.5), 3.8], [...wall(0.42, 0.7, 0.5), 4.5], [...wall(-0.45, 0.6, 0.6), 5.5], [...wall(-0.6, 0.5, 0.8), 3.4], [...wall(2, 0.7, 0.4), 5]], CAP.boss); for (const [a, y, r] of [[-0.9, 1.1, 0.7], [1.5, 0.8, 0.8], [2.6, 0.9, 0.8]] as const) b.sphere(MOSS, r, { p: wall(a, y, -0.25), s: [1, 0.55, 1] }, 9);
    BUD_AT.forEach(({ a, p }, i) => { const n = BUDS[i]!; b.add(part(n, 0, 0, 0, (q) => { lamp(q, 0.72, 1, 17); q.torus(['matte', '#8a4a78'], 0.78, 0.19, { p: [0, 0, -0.1] }, 6.283, 13); q.add(lid(`${n}a`, 0.87, 0, false, ...LIDS)); q.add(lid(`${n}b`, 0.87, 1, false, ...LIDS)); }), { p, r: [0, a, 0] }); });
    // Behind the shutters: what pays for all this.
    b.add(part('heart', 0, 0, 0, (q) => { lamp(q, 0.95, 1.22, 20); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; skin(q, 'matte', tendril([[Math.sin(a) * 1.25, Math.cos(a) * 1.5, 0.25], [Math.sin(a) * 0.98, Math.cos(a) * 1.18, 0.5], [Math.sin(a) * 0.6, Math.cos(a) * 0.74, 0.8]], 0.13, 0.03, 4, 5), (c) => { c.set('#6a2f4a'); }); } }), { p: HEART });
    for (const k of [0, 1] as const) b.add(lid(`door${k}`, 1.32, k, true, '#d9bd8a', '#8a4a44', 1.26), { p: HEART });
    b.add(part('cracks', 0, 0, 0, (q) => { for (let i = 0; i < 9; i++) { const a0 = (i - 4) * 0.36 + 0.09, up = i % 2 ? 1 : -1, y0 = HEART_Y + up * (1.45 + (i % 3) * 0.12), pts = [0, 1, 2, 3].map((k) => wall(a0 + Math.sin(k * 2.1 + i) * 0.13, clamp(y0 + up * k * 0.62, 0.7, 8), 0.05)); skin(q, 'glow', tendril(pts, 0.085, 0.02, 7, 4), (c, _x, y) => { mix(c, '#ff5a2a', '#7a1f3a', Math.abs(y - HEART_Y) / 3.4); }); } }));
  }));
  s.add(part('cap', 0, TOP, 0, (c) => {
    crown(c, 6, 3.9, 0.1, CAP.boss, { seg: 30, gill: ['matte', '#a873c9'], wave: 0.06, droop: 0.2, rim: '#ffe3ae' }); warts(c, 6, 3.9, 0.1);
    // Lights along the gills. They were on the plans.
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 2.6 + ((i * 0.618) % 1) * 2.7; c.ico(['glow', i % 3 ? '#b77be0' : '#e59ad0'], 0.09 + (i % 4) * 0.025, 0, { p: [Math.sin(a) * r, 0.42 - (r / 6) ** 2 * 0.95, Math.cos(a) * r] }); }
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.35, r = 4.9 + (i % 3) * 0.4, l = 0.9 + (i % 4) * 0.45; skin(c, 'matte', tendril([[Math.sin(a) * r, -0.4, Math.cos(a) * r], [Math.sin(a) * (r + 0.1), -0.7 - l * 0.4, Math.cos(a) * r], [Math.sin(a + 0.03) * r, -0.7 - l, Math.cos(a + 0.03) * r]], 0.09, 0.03, 4, 5), (k) => { k.set('#e9c9a0'); }); }
    c.add(part('crown', 0, 0, 0, (q) => { lamp(q, 1.0, 1, 20); q.torus(['matte', '#a03a26'], 1.08, 0.26, { p: [0, 0, -0.1] }, 6.283, 20); q.add(lid('crowna', 1.2, 0, false, '#c4472a', '#7a2420')); q.add(lid('crownb', 1.2, 1, false, '#c4472a', '#7a2420')); }), { p: CROWN, r: [-0.62, 0, 0] });
  }));
  // Two roots with ideas. Grown pointing up; the thumb-shaped lamp is where the sap goes through.
  KNOTS.forEach((n, i) => { const rough = (c: THREE.Color, x: number, y: number, z: number) => { mix(c, BARK_LO, BARK_HI, 0.3 + y * 0.075 + 0.2 * Math.sin(x * 9 + y * 3.1) * Math.sin(z * 8 - y * 2)); }; s.add(part(`arm${i}`, i ? 2.6 : -2.6, -0.5, 0.6, (q) => {
    skin(q, 'matte', tendril([[0, -1, 0], [0.1, 1.6, 0.1], [-0.14, 4, -0.08], [0, KNEE, 0]], 0.82, 0.55, 7, 8), rough); skin(q, 'matte', warp(new THREE.IcosahedronGeometry(0.74, 1), (v) => { v.multiplyScalar(1 + 0.09 * Math.sin(v.x * 8) * Math.sin(v.y * 7 + 1)); }), rough, { p: [0, KNEE, 0] }); for (let k = 0; k < 4; k++) q.cone(['matte', '#d8c08c'], 0.16, 0.5, { p: [k % 2 ? 0.5 : -0.5, 1.6 + k * 1.1, -0.3], r: [-0.7, 0, k % 2 ? -1 : 1] }, 'y', 6);
    q.add(part(`fore${i}`, 0, KNEE, 0, (f) => { skin(f, 'matte', tendril([[0, -0.2, 0], [0.16, 1.6, 0.05], [-0.1, 3.4, -0.05], [0, 4.6, 0]], 0.55, 0.5, 5, 8), rough); skin(f, 'matte', warp(new THREE.SphereGeometry(1.05, 12, 8), (v) => { v.y = v.y * 1.15 + 5.05; const a = Math.atan2(v.x, v.z); v.x *= 1 + 0.14 * Math.sin(a * 4 + v.y * 3); v.z *= 1 + 0.12 * Math.sin(a * 3 - v.y * 2); }), (c, x, y, z) => { mix(c, '#5d3550', '#c06a86', (y - 4) / 2.2 + 0.15 * Math.sin(x * 6 + z * 7)); }); for (let k = 0; k < 7; k++) { const a = k * 0.9; f.cone(['matte', '#ead7a6'], 0.17, 0.55, { p: [Math.sin(a) * 0.95, 5 + (k % 3) * 0.35, Math.cos(a) * 0.95], r: [Math.cos(a) * 1.35, 0, -Math.sin(a) * 1.35] }, 'y', 6); }
      f.add(part(n, 0, 0, 0, (l) => { lamp(l, 0.62, 1, 13); l.torus(['matte', '#7d3f3a'], 0.62, 0.16, { p: [0, 0, -0.08] }, 6.283, 10); }), { p: [0, 1.15, -0.42], r: [0, Math.PI, 0] }); }));
  })); });
  return s.build();
}

const STEM_COL = [0.8, 2.2, 3.6, 5, 6.4, 7.8].map((y) => ({ k: 'cyl' as const, r: thick(y) - 0.08, h: 1.5, p: [lean(y), y, 0] as const }));
/** Most of him is just wall. The rest is shut until it is not. */
export const PARTS: PartZone[] = [
  { name: 'stem', node: 'stem', follow: true, hp: Infinity, colliders: STEM_COL }, { name: 'cap', node: 'cap', follow: true, hp: Infinity, colliders: [{ k: 'cyl', r: 5.5, h: 1.2, p: [0, TOP + 0.75, 0] }, { k: 'cyl', r: 4.3, h: 1.1, p: [0, TOP + 1.9, 0] }, { k: 'cyl', r: 2.8, h: 1.1, p: [0, TOP + 3, 0] }] },
  ...BUDS.map((n, i): PartZone => { const { a, p } = BUD_AT[i]!; return { name: n, node: n, follow: true, hp: 900, shut: true, weak: 'EVICTED', value: 700, label: 'NIPPED IN THE BUD', colliders: [{ k: 'ball', r: 0.92, p: [p[0] + Math.sin(a) * 0.1, p[1], p[2] + Math.cos(a) * 0.1] }] }; }),
  { name: 'crown', node: 'crown', follow: true, hp: 1e6, shut: true, weak: 'EVICTED', value: 1500, label: 'RAISED THE ROOF', colliders: [{ k: 'ball', r: 1.28, p: [CROWN[0], TOP + CROWN[1], CROWN[2]] }] },
  { name: 'heart', node: 'heart', follow: true, hp: Infinity, shut: true, weak: 'EVICTED', colliders: [{ k: 'ball', r: 1.12, p: [HEART[0], HEART[1] + 0.3, HEART[2] + 0.05] }, { k: 'ball', r: 1.12, p: [HEART[0], HEART[1] - 0.3, HEART[2] + 0.05] }] },
  ...KNOTS.map((n, i): PartZone => ({ name: n, node: n, follow: true, hp: 420, shut: true, weak: 'EVICTED', value: 600, label: 'ROOT CANAL', colliders: [{ k: 'ball', r: 0.78, p: [i ? 2.6 : -2.6, -0.5 + KNEE + 1.15, 0.6 - 0.42] }] })),
];
