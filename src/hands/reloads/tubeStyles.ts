import * as THREE from 'three';
import { Scalar, type PropTrack } from '../timeline';
import { rot, X } from '../xf';
import { along, v3, type Act, type Loc, type P3 } from './act';
import { workBolt } from './bolt';
import type { Style } from './magStyles';
import { work } from './poses';
import { brass, cartridge, clip, empties, nitro, shell, speedloader } from './props';

const IDQ = new THREE.Quaternion();
/** Cylinder geometry in the cylinder node's own frame. */
function cyl(a: Act) {
  const w = a.w, b = w.nodeBox('cylinder'), s = b.getSize(v3()), c = w.on('cylinder', b.getCenter(v3())), r = Math.max(s.x, s.y) / 2, n = Math.min(8, Math.max(5, w.mw.stats.magSize)); return { c, r, len: s.z, n, ring: r * 0.6, cr: Math.min(0.0065, r * 0.24), rear: v3(c.x, c.y, c.z + s.z / 2) };
}
const casings = (a: Act, C: ReturnType<typeof cyl>, t: number, v: P3) => { for (let i = 0; i < C.n; i++) { const p = a.prop(brass(C.cr, C.len * 0.8)), g = (i / C.n) * Math.PI * 2, dt = i * 0.018, x = new X([C.c.x + Math.sin(g) * C.ring, C.c.y + Math.cos(g) * C.ring, C.c.z + 0.004]), out = x.clone(); out.p.z += C.len; const at = { space: a.w.rig.cylinder!, x }; a.put(p, t, at); a.put(p, t + 0.06 + dt, { space: at.space, x: out }, { ease: 'inQuad' }); a.fling(p, t + 0.061 + dt, { space: at.space, x: out }, [v[0] + (Math.random() - 0.5) * 0.9, v[1] + Math.random() * 0.5, v[2] + (Math.random() - 0.5) * 0.6], [Math.random() * 16 - 8, Math.random() * 12, Math.random() * 10]); } for (let k = 0; k < 4; k++) a.sfx(t + 0.45 + k * 0.05, 'casing', { gain: 0.4, pitch: 0.9 + k * 0.08 }); };
const hasCyl = (a: Act) => a.w.has('cylinder') && a.w.has('crane');
/** Palm frame under/left of the swung-out cylinder. */
const cup = (a: Act, C: ReturnType<typeof cyl>, dy = -0.012, dz = 0): Loc => a.at('o', a.w.rig.crane!, a.w.on('crane', a.w.rest.get('cylinder')!.x.p.clone().add(v3(C.c.x, C.c.y + dy, C.c.z + dz))), [0.6, 0.15, -0.8], [0.8, 0.6, 0.2]);

export const REVOLVER: Style[] = [
  { name: 'FAN & DUMP', dur: 2.3, ok: hasCyl, run(a) {
    const C = cyl(a), node = a.w.rig.cylinder!; a.gun(0.18, work(a, 0.0, 0.02), [0.25, 0.3, 0.1], { ease: 'outCubic' }); a.hand('o', 0.22, cup(a, C), 'cradle'); a.rig('crane', 0.2, 0).rig('crane', 0.34, 1, 'outBack'); a.sfx(0.22, 'cylinder_open');
    a.gun(0.46, work(a, 0.0, 0.05), [1.25, 0.25, 0.1], { ease: 'outBack' }); a.hand('o', 0.5, cup(a, C, -0.012, -0.02), 'mag'); a.bump(0.52, [0, -0.02, 0], [0.12, 0, 0]); a.sfx(0.52, 'slap', { gain: 0.6 }); casings(a, C, 0.52, [-0.1, -0.2, 0.25]);
    a.below(0.8, 'pinch'); a.gun(0.92, work(a, 0.02, 0.01, -0.07), [-0.3, 0.5, 0.05]); const L = a.prop(speedloader(C.n, C.ring, C.cr)), inh = new X([0, 0.004, -0.02], along([-0.1, 0.2, -1])); a.inHand(L, 0.8, 'o', inh);
    const lp = (z: number) => a.at('o', node, v3(C.rear.x, C.rear.y, C.rear.z + z), [0.4, 0.35, -0.85], [0.92, -0.2, -0.1]), sp = (z: number): Loc => ({ space: node, x: new X([C.rear.x, C.rear.y, C.rear.z + z]) });
    a.hand('o', 1.08, lp(0.12), 'pinch'); a.put(L, 1.08, sp(0.08)); a.hand('o', 1.2, lp(0.045), 'pinch', { ease: 'inQuad' }); a.put(L, 1.2, sp(0.004), { ease: 'inQuad' }); a.sfx(1.19, 'shell_in').sfx(1.22, 'mag_in', { gain: 0.6 }); a.bump(1.2, [0, 0, -0.015]); a.loaded(1.2); a.fling(L, 1.3, sp(0.006), [-1.4, 0.6, 0.4], [3, 9, 4]); a.hand('o', 1.36, lp(0.1), 'open');
    // Spin it, because of course.
    const S0 = a.at('o', a.w.rig.crane!, a.w.on('crane', a.w.rest.get('cylinder')!.x.p.clone().add(v3(C.c.x - C.r * 1.5 * a.m, C.c.y + C.r, C.c.z))), [0.7, 0.35, -0.6], [0.6, -0.8, 0]); a.hand('o', 1.44, S0, 'flat'); const S1 = { space: S0.space, x: S0.x.clone() }; S1.x.p.y -= 0.08; a.hand('o', 1.54, S1, 'flat', { ease: 'inQuad' }); a.rig('cylinder', 1.46, 0).rig('cylinder', 1.95, 3, 'outQuad'); a.sfx(1.47, 'cylinder_spin');
    a.gun(1.62, work(a, 0.02, 0.01), [0.1, 0.35, -0.5]); a.gun(1.84, work(a, -0.02, 0.02), [0.1, 0.25, 0.75], { ease: 'inCubic' }); a.rig('crane', 1.76, 1).rig('crane', 1.86, 0, 'inQuad'); a.sfx(1.74, 'whoosh').sfx(1.85, 'cylinder_close'); a.bump(1.86, [0.012, 0, 0], [0, 0, 0.12]); a.handHome('o', 2.12); a.gunHome(2.2);
  } },
  { name: 'RUSSIAN SPIN', dur: 2.4, ok: hasCyl, run(a) { // rounds tossed in the air, caught in the chambers
    const C = cyl(a), node = a.w.rig.cylinder!; a.gun(0.18, work(a, 0, 0), [0.2, 0.3, -0.9], { ease: 'outCubic' }); a.gun(0.3, work(a, -0.03, 0.03), [0.2, 0.3, 0.3], { ease: 'inCubic' }); a.rig('crane', 0.22, 0).rig('crane', 0.34, 1, 'inQuad'); a.sfx(0.3, 'cylinder_open'); a.gun(0.48, work(a, 0, 0.03), [1.3, 0.2, 0.1], { ease: 'outBack' }); casings(a, C, 0.46, [-0.2, -0.1, 0.2]);
    a.below(0.4, 'claws'); a.gun(0.9, work(a, 0.0, -0.03), [-1.25, 0.3, 0.05]); a.hand('o', 0.72, a.cam('o', [-0.13, -0.17, -0.38], [0.2, 0.3, -0.9], [0.2, 1, 0.1]), 'cradle'); a.hand('o', 0.82, a.cam('o', [-0.12, -0.07, -0.38], [0.2, 0.5, -0.8], [0.2, 1, -0.1]), 'open', { ease: 'outQuad' }); a.sfx(0.8, 'whoosh', { pitch: 1.3 });
    for (let i = 0; i < C.n; i++) { const p = a.prop(cartridge(C.cr, C.len * 1.05)), g = (i / C.n) * Math.PI * 2, hx = new X([-0.005 + (i % 3) * 0.013 - 0.013, 0.01 * (i % 2), -0.02 - i * 0.006]), hand = a.st.arms[a.sideOf('o')].hand; a.put(p, 0.42, { space: hand, x: hx }); a.put(p, 0.8, { space: hand, x: hx }); const t = 1.12 + i * 0.045; a.put(p, t, { space: node, x: new X([C.c.x + Math.sin(g) * C.ring, C.c.y + Math.cos(g) * C.ring, C.rear.z + 0.012]) }, { arc: 0.13 + (i % 3) * 0.02, turns: 2, axis: [1, 0.3, 0], ease: 'linear' }); a.put(p, t + 0.05, { space: node, x: new X([C.c.x + Math.sin(g) * C.ring, C.c.y + Math.cos(g) * C.ring, C.c.z]) }, { ease: 'inQuad' }); a.hide(p, 1.9); a.sfx(t, 'shell_in', { gain: 0.6, pitch: 1 + i * 0.05 }); a.bump(t, [0, -0.004, 0]); }
    a.loaded(1.4); a.hand('o', 1.0, a.cam('o', [-0.2, -0.12, -0.38], [-0.2, 0.6, -0.7], [0.7, 0.7, 0]), 'open'); a.gun(1.52, work(a, 0.0, 0.0), [0.1, 0.35, -0.2]); a.hand('o', 1.56, cup(a, C, C.r * 1.6), 'flat'); a.hand('o', 1.64, cup(a, C, -C.r), 'flat', { ease: 'inQuad' }); a.rig('cylinder', 1.58, 0).rig('cylinder', 2.1, 4, 'outQuad'); a.sfx(1.58, 'cylinder_spin'); a.hand('o', 1.8, a.cam('o', [-0.16, -0.1, -0.38], [-0.1, 0.6, -0.7], [0.7, 0.4, -0.4]), 'thumbs_up');
    a.gun(1.78, work(a, 0.03, 0.02), [0.1, 0.35, -0.6]); a.gun(1.94, work(a, -0.02, 0.03), [0.1, 0.2, 0.7], { ease: 'inCubic' }); a.rig('crane', 1.86, 1).rig('crane', 1.95, 0, 'inQuad'); a.sfx(1.95, 'cylinder_close'); a.bump(1.95, [0.012, 0, 0], [0, 0, 0.12]); a.handHome('o', 2.2); a.gunHome(2.3);
  } },
];

// ── tube-fed: pump shotguns and lever guns ──
/** Loading gate / port under the receiver, weapon space. */
const gate = (a: Act) => { const w = a.w, b = w.box; return w.hasWell && w.well.p.lengthSq() > 1e-5 ? w.well.p.clone() : v3(0, Math.max(b.min.y + 0.03, 0.03), -0.09); };
const flipped = (a: Act): P3 => [0.18, 0.5, a.w.type === 'lever' ? 0.95 : 2.35];
const ammo = (a: Act) => (a.w.type === 'lever' ? cartridge(0.0068, 0.062) : shell());
const isTube = (a: Act) => !a.w.has('mag');
export const SHELLS: Style[] = [
  { name: 'QUAD LOAD', dur: 2.15, ok: isTube, run(a) { // four at once, twice, like the competition maniacs
    const p = gate(a), F: P3 = [0.35, -0.35, -0.9], PALM: P3 = [0.35, 1, 0.1], at = (dz: number, dy = -0.03) => a.at('o', a.g, v3(p.x - 0.01 * a.m, p.y + dy, p.z + dz), F, PALM); a.gun(0.22, work(a, 0.0, 0.03), flipped(a), { ease: 'outBack' }); a.sfx(0.08, 'whoosh', { gain: 0.5 });
    for (let k = 0; k < 2; k++) { const t = 0.3 + k * 0.62; a.below(t, 'claws'); const four: PropTrack[] = []; for (let i = 0; i < 4; i++) { const s = a.prop(ammo(a)); four.push(s); a.inHand(s, t, 'o', new X([-0.002 + (i % 2) * 0.022, 0.012 - (i > 1 ? 0.024 : 0), -0.035], along([0, -0.25, -1]))); }
      a.hand('o', t + 0.24, at(0.1), 'claws'); a.hand('o', t + 0.33, at(0.02), 'claws', { ease: 'inQuad' }); a.hand('o', t + 0.42, at(-0.03, -0.022), 'claws', { ease: 'inQuad' }); four.forEach((s, i) => { const T = t + 0.33 + (i >> 1) * 0.09; a.hide(s, T); a.sfx(T - 0.02, 'shell_in', { pitch: 1 + i * 0.06 + k * 0.1 }); a.bump(T, [0, -0.006, -0.012], [0.02, 0, 0]); }); a.hand('o', t + 0.5, at(0.06, -0.06), 'open'); }
    a.loaded(1.35); finale(a, 1.5);
  } },
  { name: 'TWO-SHELL FLIP', dur: 2.2, ok: isTube, run(a) { // flicked up spinning, thumbed home
    const p = gate(a), at = (dz: number, dy = -0.035) => a.at('o', a.g, v3(p.x - 0.01 * a.m, p.y + dy, p.z + dz), [0.35, -0.3, -0.9], [0.35, 1, 0.1]); a.gun(0.2, work(a, 0.0, 0.02), flipped(a), { ease: 'outBack' });
    for (let k = 0; k < 3; k++) { const t = 0.2 + k * 0.42; a.below(t, 'tongs', undefined, -0.1); a.hand('o', t + 0.12, a.cam('o', [-0.12, -0.13, -0.36], [0.4, 0.4, -0.8], [0.4, 0.9, 0.1]), 'thumbs_up', { ease: 'outQuad' }); for (let i = 0; i < 2; i++) { const s = a.prop(ammo(a)); a.inHand(s, t, 'o', new X([0, 0.01 - i * 0.024, -0.03])); a.inHand(s, t + 0.12, 'o', new X([0, 0.01 - i * 0.024, -0.03])); a.put(s, t + 0.31 + i * 0.05, { space: a.g, x: new X([p.x, p.y - 0.014, p.z + 0.04], along([0, 0.1, -1])) }, { arc: 0.06 + i * 0.02, turns: 2, ease: 'linear' }); a.put(s, t + 0.35 + i * 0.05, { space: a.g, x: new X([p.x, p.y + 0.008, p.z - 0.03]) }, { ease: 'inQuad' }); a.hide(s, t + 0.355 + i * 0.05); a.sfx(t + 0.33 + i * 0.05, 'shell_in', { pitch: 1 + k * 0.08 + i * 0.05 }); a.bump(t + 0.34 + i * 0.05, [0, -0.006, -0.01]); }
      a.sfx(t + 0.12, 'twirl', { gain: 0.5, pitch: 1.4 }); a.hand('o', t + 0.32, at(0.05), 'point'); a.hand('o', t + 0.4, at(-0.02, -0.02), 'point', { ease: 'inQuad' }); }
    a.loaded(1.46); finale(a, 1.56);
  } },
];
/** Roll upright and work the action with feeling. */
function finale(a: Act, t: number) {
  a.gun(t + 0.14, work(a, 0.01, 0.0), [0.35, 0.25, 0.05], { ease: 'outBack' });
  if (a.w.has('pump')) { a.handHome('o', t + 0.14); a.rig('pump', t + 0.2, 0).rig('pump', t + 0.3, 1, 'outQuad').rig('pump', t + 0.36, 1).rig('pump', t + 0.44, 0, 'inQuad'); a.sfx(t + 0.21, 'pump'); a.bump(t + 0.29, [0, -0.01, 0.02], [0.1, 0, 0]); a.bump(t + 0.43, [0, 0.01, -0.025], [-0.08, 0, 0]); a.gunHome(t + 0.62); return; }
  if (a.w.has('lever')) { a.handHome('o', t + 0.3); spinCock(a, t + 0.12, 0.4); a.gunHome(t + 0.64); return; } a.handHome('o', t + 0.4); a.gunHome(t + 0.6);
}
/** Terminator 2: the whole rifle goes round the lever loop. */
export function spinCock(a: Act, t: number, d: number, turns = 1) {
  const T = (a.tl.twirl[a.main] ??= new Scalar()), v0 = T.keys.length ? T.keys[T.keys.length - 1]!.v : 0; T.add(t, v0).add(t + d, v0 - turns, 'inOut'); a.rig('lever', t, 0).rig('lever', t + d * 0.3, 1, 'outQuad').rig('lever', t + d * 0.72, 1).rig('lever', t + d, 0, 'inQuad'); a.sfx(t, 'whoosh').sfx(t + d * 0.15, 'twirl').sfx(t + d * 0.86, 'lever_cock'); a.bump(t + d, [0, -0.02, -0.01], [-0.1, 0, 0]); a.hand('m', t, { space: 'home', x: new X() }, 'grip'); a.hand('m', t + d * 0.25, { space: 'home', x: new X() }, 'twirl'); a.hand('m', t + d * 0.75, { space: 'home', x: new X() }, 'twirl'); a.handHome('m', t + d);
}
export const LEVER: Style[] = [
  { name: 'HASTA LA VISTA', dur: 2.0, ok: (a) => a.w.has('lever') && isTube(a), run(a) {
    const p = gate(a), side = Math.abs(p.x) > 0.008; a.gun(0.16, work(a, 0, 0.02), [0.15, 0.45, 0.85], { ease: 'outBack' }); const at = (dz: number) => a.at('o', a.g, v3(p.x + (side ? 0.012 * Math.sign(p.x) : 0), p.y - (side ? 0 : 0.03), p.z + dz), [0.4, -0.2, -0.9], [0.6, 0.8, 0]);
    for (let k = 0; k < 3; k++) { const t = 0.12 + k * 0.24; a.below(t, 'tongs', undefined, -0.08); const s = a.prop(ammo(a)); a.inHand(s, t, 'o', new X([-0.006, 0.02, -0.045])); a.hand('o', t + 0.13, at(0.05), 'tongs'); a.hand('o', t + 0.19, at(0), 'tongs', { ease: 'inQuad' }); a.hide(s, t + 0.19); a.sfx(t + 0.17, 'shell_in', { pitch: 1 + k * 0.1 }); a.bump(t + 0.19, [0, 0.004, -0.012]); }
    a.loaded(0.86); a.hand('o', 1.05, a.cam('o', [-0.24, -0.5, -0.3], [0.2, 0.8, -0.5], [0.9, 0, 0.2]), 'fist'); a.gun(1.05, [0.13, -0.1, -0.52], [0.15, 0.15, 0.1]); spinCock(a, 1.08, 0.46, 1); a.handHome('o', 1.8); a.gunHome(1.88, { ease: 'outBack' });
  } },
];

// ── break action ──
const chambers = (a: Act) => { const w = a.w, b = w.nodeBox('break'), p = w.hasWell && w.well.p.lengthSq() > 1e-5 ? w.well.p.clone() : v3((b.min.x + b.max.x) / 2, b.max.y - 0.025, b.max.z); p.z = Math.min(p.z, b.max.z); const c = w.on('break', p); return { c, dx: Math.min(0.014, (b.max.x - b.min.x) * 0.22), vert: b.max.y - b.min.y > (b.max.x - b.min.x) * 1.9 }; };
const chamber = (C: ReturnType<typeof chambers>, i: number, z: number) => new X([C.c.x + (C.vert ? 0 : (i ? -1 : 1) * C.dx), C.c.y + (C.vert ? (i ? -1 : 1) * C.dx : 0), C.c.z + z], IDQ);
const canBreak = (a: Act) => a.w.has('break'), big = (a: Act) => a.w.mw.def.id === 'elephant_gun';
function openUp(a: Act, t: number, spent: () => THREE.Object3D) {
  const C = chambers(a), node = a.w.rig.break!; a.gun(t, work(a, -0.02, 0.0, -0.1), [0.35, 0.3, -0.12], { ease: 'outCubic' }); a.rig('break', t, 0).rig('break', t + 0.16, 1, 'outBack'); a.sfx(t, 'break_open'); a.gun(t + 0.16, work(a, 0.03, -0.02, -0.14), [0.5, 0.36, -0.1]); a.bump(t + 0.15, [0, -0.02, 0], [0.06, 0, 0]);
  const n = Math.min(2, a.w.mw.stats.magSize); for (let i = 0; i < n; i++) { const s = a.prop(spent()); a.put(s, t + 0.06, { space: node, x: chamber(C, i, -0.02) }); a.put(s, t + 0.17, { space: node, x: chamber(C, i, 0.03) }, { ease: 'inQuad' }); a.fling(s, t + 0.171, { space: node, x: chamber(C, i, 0.03) }, [i ? -0.25 : 0.45, 2.0 + i * 0.25, 1.5], [13 + i * 4, 2, i ? -3 : 3]); } a.sfx(t + 0.17, 'pop', { gain: 0.5, pitch: 0.8 }).sfx(t + 0.6, 'casing', { gain: 0.5, pitch: 0.7 }); return { C, node, n };
}
export const BREAK: Style[] = [
  { name: 'BOOMSTICK', dur: 1.95, ok: (a) => canBreak(a) && !big(a), run(a) {
    const { C, node, n } = openUp(a, 0.2, empties); a.below(0.34, 'claws'); const at = (z: number, y = 0.012) => a.at('o', node, v3(C.c.x - 0.012 * a.m, C.c.y + y - 0.008, C.c.z + z), [0.35, 0.3, -0.88], [0.95, -0.25, 0]);
    a.hand('o', 0.7, at(0.12, 0.02), 'claws'); a.hand('o', 0.86, at(0.055), 'claws', { ease: 'inQuad' }); for (let i = 0; i < n; i++) { const s = a.prop(shell()); a.inHand(s, 0.34, 'o', new X([0, (i ? -1 : 1) * C.dx, -0.05])); a.put(s, 0.72, { space: node, x: chamber(C, i, 0.07) }); a.put(s, 0.86, { space: node, x: chamber(C, i, 0.018) }, { ease: 'inQuad' }); a.put(s, 0.95, { space: node, x: chamber(C, i, -0.036) }); a.hide(s, 1.3); a.sfx(0.86 + i * 0.03, 'shell_in', { pitch: 1 - i * 0.08 }); }
    a.hand('o', 0.95, at(0.03, 0.016), 'flat', { ease: 'inQuad' }); a.bump(0.95, [0, 0, -0.012]); a.loaded(0.95); a.hand('o', 1.12, a.cam('o', [-0.26, -0.3, -0.35], [0.1, 0.5, -0.8], [0.9, 0, 0.2]), 'open'); // one-handed flick shut
    a.gun(1.1, work(a, 0.0, -0.05), [0.85, 0.25, -0.05]); a.gun(1.26, work(a, 0.03, 0.05), [-0.05, 0.12, 0.05], { ease: 'inCubic' }); a.rig('break', 1.13, 1).rig('break', 1.27, 0, 'inCubic'); a.sfx(1.12, 'whoosh').sfx(1.26, 'break_close'); a.bump(1.27, [0, 0.03, 0], [0.14, 0, 0]); a.gun(1.45, work(a, 0.03, 0.02), [0.1, 0.12, 0]); a.handHome('o', 1.72); a.gunHome(1.82);
  } },
  { name: 'HEADS UP', dur: 2.0, ok: (a) => canBreak(a) && !big(a), run(a) { // both shells tossed up and caught in the open breech
    const { C, node, n } = openUp(a, 0.18, empties); a.below(0.3, 'cradle'); a.hand('o', 0.52, a.cam('o', [-0.13, -0.16, -0.37], [0.3, 0.35, -0.9], [0.2, 1, 0.1]), 'cradle'); a.hand('o', 0.6, a.cam('o', [-0.12, -0.05, -0.37], [0.3, 0.5, -0.8], [0.2, 1, 0]), 'open', { ease: 'outQuad' }); a.sfx(0.58, 'whoosh', { pitch: 1.2 }); a.gun(0.75, work(a, -0.02, -0.05, -0.15), [0.4, 0.3, -0.05]);
    for (let i = 0; i < n; i++) { const s = a.prop(shell()), T = 1.02 + i * 0.09; a.inHand(s, 0.3, 'o', new X([-0.004, 0.012 - i * 0.024, -0.02])); a.inHand(s, 0.6, 'o', new X([-0.004, 0.012 - i * 0.024, -0.02])); a.put(s, T, { space: node, x: chamber(C, i, 0.05) }, { arc: 0.17 + i * 0.03, turns: 2 + i, ease: 'linear' }); a.put(s, T + 0.06, { space: node, x: chamber(C, i, -0.036) }, { ease: 'inQuad' }); a.hide(s, 1.5); a.sfx(T + 0.04, 'shell_in', { pitch: 1 + i * 0.12 }); a.bump(T + 0.05, [0, -0.01, -0.006]); }
    a.loaded(1.18); const lo = v3(0, a.gi.trigger.y, -0.25), b = a.w.nodeBox('break'); lo.y = b.min.y + 0.01; const un = a.w.on('break', lo); a.hand('o', 0.95, a.at('o', node, v3(un.x, un.y - 0.09, un.z), [0.7, 0.15, -0.7], [0.2, 1, 0.1]), 'slap'); a.hand('o', 1.24, a.at('o', node, v3(un.x, un.y - 0.09, un.z), [0.7, 0.15, -0.7], [0.2, 1, 0.1]), 'slap'); a.hand('o', 1.32, a.at('o', node, un, [0.7, 0.15, -0.7], [0.2, 1, 0.1]), 'cradle', { ease: 'inQuad' }); a.rig('break', 1.32, 1).rig('break', 1.42, 0, 'inCubic'); a.sfx(1.31, 'slap').sfx(1.42, 'break_close'); a.bump(1.42, [0, 0.03, 0], [0.12, 0, 0]); a.gun(1.42, work(a, 0.02, 0.03), [0.1, 0.15, 0], { ease: 'inQuad' }); a.handHome('o', 1.7); a.gunHome(1.85);
  } },
  { name: 'SAFARI SPECIAL', dur: 2.4, ok: canBreak, run(a) { // two cigars between the fingers, one at a time, with ceremony
    const { C, node, n } = openUp(a, 0.24, () => brass(0.0105, 0.075)); a.below(0.4, 'claws'); const show = a.cam('o', [-0.12, -0.1, -0.46], [0.15, 0.9, -0.4], [0.5, -0.1, -0.85]); a.hand('o', 0.66, show, 'claws', { ease: 'outBack' }); a.hand('o', 0.86, show, 'claws'); a.sfx(0.66, 'ding', { gain: 0.3, pitch: 1.4 });
    const grip = (i: number) => new X([-0.028, i ? -0.023 : 0.0, -0.052], along([0.05, 0.15, -1])), at = (i: number, z: number) => { const c = chamber(C, i, z).p; return a.at('o', node, v3(c.x - 0.045 * a.m, c.y + 0.012, c.z + 0.03), [0.85, 0.05, -0.5], [0.35, -0.85, 0.2]); };
    for (let i = 0; i < n; i++) { const s = a.prop(nitro()), t = 1.06 + i * 0.3; a.inHand(s, 0.4, 'o', grip(i)); a.inHand(s, t - 0.14, 'o', grip(i)); a.put(s, t, { space: node, x: chamber(C, i, 0.075) }); a.put(s, t + 0.1, { space: node, x: chamber(C, i, -0.052) }, { ease: 'inQuad' }); a.hide(s, 2.0); a.hand('o', t, at(i, 0.075), 'tongs'); a.hand('o', t + 0.1, at(i, 0.0), 'point', { ease: 'inQuad' }); a.sfx(t + 0.08, 'shell_in', { pitch: 0.7, gain: 1.2 }); a.bump(t + 0.1, [0, -0.004, -0.014]); }
    a.loaded(1.5); const b = a.w.nodeBox('break'), un = a.w.on('break', v3(0, b.min.y + 0.012, (b.min.z + b.max.z) / 2 + 0.08)); a.hand('o', 1.74, a.at('o', node, un, [0.7, 0.15, -0.7], [0.2, 1, 0.1]), 'cradle'); a.rig('break', 1.74, 1).rig('break', 1.88, 0, 'inCubic'); a.sfx(1.87, 'break_close', { pitch: 0.8 }); a.gun(1.88, work(a, 0.02, 0.03), [0.1, 0.15, 0], { ease: 'inQuad' }); a.bump(1.88, [0, 0.035, 0], [0.12, 0, 0]); a.handHome('o', 2.1); a.gunHome(2.28);
  } },
];

// ── bolt guns fed from above ──
const port = (a: Act) => { const w = a.w, b = w.has('bolt') ? w.nodeBox('bolt') : w.box, e = w.mw.built.ejector?.position; return v3(0, (e?.y ?? b.getCenter(v3()).y) + 0.012, e?.z ?? b.min.z + 0.02); };
export const BOLT: Style[] = [
  { name: 'STRIPPED DOWN', dur: 1.95, run(a) { // stripper clip thumbed in from above
    const p = port(a), r = 0.0045, c = a.prop(clip(5, r, 0.05)); a.gun(0.18, work(a, -0.02, 0.0), [0.22, 0.28, -0.12], { ease: 'outCubic' }); workBolt(a, 0.2, 0.4, true, false); a.below(0.2, 'tongs'); a.inHand(c, 0.2, 'o', new X([-0.008, 0.0, -0.03])); const at = (y: number) => a.at('o', a.g, v3(p.x - 0.012 * a.m, p.y + y, p.z + 0.03), [0.4, 0.2, -0.88], [0.9, -0.4, 0]);
    a.hand('o', 0.62, at(0.075), 'tongs'); a.put(c, 0.62, { space: a.g, x: new X([p.x, p.y + 0.028, p.z]) }); a.sfx(0.62, 'mag_in', { gain: 0.5, pitch: 1.4 }); a.hand('o', 0.72, at(0.075), 'thumbs_up'); a.hand('o', 0.86, at(0.02), 'thumbs_up', { ease: 'inQuad' }); a.put(c, 0.72, { space: a.g, x: new X([p.x, p.y + 0.028, p.z]) }); a.put(c, 0.86, { space: a.g, x: new X([p.x, p.y - 0.03, p.z]) }, { ease: 'inQuad' }); a.hide(c, 0.87); for (let i = 0; i < 4; i++) a.sfx(0.74 + i * 0.03, 'shell_in', { gain: 0.5, pitch: 1.3 + i * 0.05 }); a.bump(0.86, [0, -0.014, 0]); a.loaded(0.88);
    a.hand('o', 1.0, at(0.09), 'open'); workBolt(a, 1.02, 0.5, false, true); a.handHome('o', 1.34); a.handHome('m', 1.5); a.gunHome(1.75);
  } },
  { name: 'ONE IN THE SKY', dur: 1.9, run(a) { // cartridge flipped off the thumb, snatched out of the air by the breech
    const p = port(a), c = a.prop(cartridge(0.005, 0.055)); a.gun(0.18, work(a, -0.03, -0.03), [0.2, 0.3, 0.12], { ease: 'outCubic' }); workBolt(a, 0.18, 0.4, true, false); a.below(0.16, 'fist'); a.inHand(c, 0.16, 'o', new X([-0.02, 0.05, -0.02])); a.hand('o', 0.46, a.cam('o', [-0.12, -0.1, -0.36], [0.3, 0.1, -0.9], [0.9, 0.2, 0.1]), 'fist'); a.inHand(c, 0.54, 'o', new X([-0.02, 0.05, -0.02])); a.hand('o', 0.6, a.cam('o', [-0.12, -0.06, -0.36], [0.3, 0.2, -0.9], [0.9, 0.2, 0.1]), 'thumbs_up', { ease: 'outQuad' }); a.sfx(0.55, 'ding', { gain: 0.5, pitch: 1.6 }).sfx(0.6, 'twirl', { pitch: 1.5 });
    a.put(c, 1.0, { space: a.g, x: new X([p.x, p.y + 0.012, p.z], rot(0.2)) }, { arc: 0.15, turns: 4, ease: 'linear' }); a.put(c, 1.05, { space: a.g, x: new X([p.x, p.y - 0.012, p.z]) }); a.hide(c, 1.2); a.sfx(1.0, 'shell_in'); a.bump(1.0, [0, -0.012, 0]); a.loaded(1.02); a.gun(1.0, work(a, -0.02, 0), [0.15, 0.25, 0]); workBolt(a, 1.06, 0.46, false, true); a.hand('o', 1.1, a.cam('o', [-0.15, -0.07, -0.36], [0.1, 0.4, -0.9], [0.8, 0.2, -0.4]), 'thumbs_up'); a.handHome('o', 1.45); a.handHome('m', 1.46); a.gunHome(1.7);
  } },
];
