import type * as THREE from 'three';
import type { Prop, PropDef, WorldApi } from '../core/types';
import type { Surf } from '../core/sculpt';
import type { World } from '../game/world';
import { makeRng, rand } from '../core/math';
import { allow, brag, char, detach, every, fling, popcorn, puff, sc, strut, toss, v3, world } from './boom/kit';

/** The robot factory. Dark violet metal, green light, no handrails anywhere. */
const HULL: Surf = ['gunmetal', '#5b4a86'], DEEP: Surf = ['gunmetal', '#2c2346'], RIM: Surf = ['paint', '#7a5fc0'], GREEN: Surf = ['glow', '#8dff6a'], DIM: Surf = ['glow', '#3f9a34'], STEEL: Surf = ['steel', '#b9bfca'], CHROME: Surf = ['chrome', '#dfe6ee'], BOLT: Surf = ['gold', '#d9a441'], WIRES: Surf[] = [['rubber', '#d8301c'], ['rubber', '#ffc21a'], ['rubber', '#2a8fe0']], BLACK: Surf = ['matte', '#121017'];
const id = (s: string) => s as never, SHARD = { colors: [0x5b4a86, 0x2c2346, 0x8dff6a], count: 12 };
const crackle = (w: WorldApi, a: THREE.Vector3, b: THREE.Vector3) => { const m = a.clone(), n = 5; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(v3(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5))); w.fx.beam(m, q, 0x9dff7a, 0.12, 0.22); m.copy(q); } w.audio.play('zap', { pos: b, gain: 0.7, pitch: rand(0.7, 1) }); };

// ───────────────────────── the line ─────────────────────────
/** Length of one belt section, and how high above the floor the shells hang. */
export const BELT = 3, HOOK = 3.02;
const beltModel = () => {
  const s = sc().box(DEEP, BELT, 0.5, 1.1, { p: [0, 0.29, 0] }).box(BLACK, BELT, 0.05, 1.16, { p: [0, 0.73, 0] }).box(RIM, BELT, 0.16, 0.1, { p: [0, 0.68, 0.62] }).box(RIM, BELT, 0.16, 0.1, { p: [0, 0.68, -0.62] }); for (const z of [0.56, -0.56]) s.box(GREEN, BELT * 0.94, 0.05, 0.03, { p: [0, 0.42, z] });
  for (let i = 0; i < 6; i++) s.box(HULL, 0.09, 0.03, 1.12, { p: [-1.25 + i * 0.5, 0.765, 0] }); for (const x of [-1.2, 1.2]) s.box(HULL, 0.3, 0.7, 1.36, { p: [x, 0.35, 0] });
  // the rail the shells ride on
  for (const z of [0.95, -0.95]) { strut(s, HULL, [0, 0, z], [0, 2.2, z], 0.16); strut(s, HULL, [0, 2.15, z], [0, 3.2, z * 0.2], 0.14); } return s.box(DEEP, BELT, 0.16, 0.22, { p: [0, 3.24, 0] }).box(GREEN, BELT * 0.9, 0.03, 0.05, { p: [0, 3.15, 0] }).build();
};
const belt: PropDef = {
  id: id('xeno_belt'), name: 'Production Line', value: 320, hp: 190, material: 'metal', mass: 900, fixed: true, instanced: true, model: beltModel, shatter: SHARD,
  colliders: [{ k: 'box', half: [BELT / 2, 0.38, 0.68], p: [0, 0.38, 0] }, { k: 'box', half: [BELT / 2, 0.09, 0.12], p: [0, 3.24, 0] }, { k: 'box', half: [0.08, 1.1, 0.08], p: [0, 1.1, 0.95] }, { k: 'box', half: [0.08, 1.1, 0.08], p: [0, 1.1, -0.95] }],
  onDestroy(p, _h, w) { const c = p.center.clone(); w.explode(c, { style: 'electric', radius: 3, damage: 60, force: 9 }); toss(p, w, 'xe-belt', () => sc().box(BLACK, 2.8, 0.05, 1.16, { p: [0, 0.73, 0] }).box(RIM, 2.8, 0.16, 0.1, { p: [0, 0.68, 0.62] }).box(DEEP, 1.6, 0.4, 1, { p: [0, 0.4, 0] }).build(), { up: 6, out: 2, spin: 3, life: 9, mass: 90, trail: 'smoke' }); toss(p, w, 'xe-rail', () => { const s = sc().box(DEEP, BELT, 0.16, 0.22, { p: [0, 3.24, 0] }); for (const z of [0.95, -0.95]) strut(s, HULL, [0, 1.4, z], [0, 2.2, z], 0.16).box(HULL, 0.14, 0.9, 0.14, { p: [0, 2.6, z * 0.6], r: [-z * 0.6, 0, 0] }); return s.build(); }, { up: 8, out: 1, spin: 4, life: 9, mass: 60 }); },
};
/** Robots in progress. Head at the back of the queue. Nobody home in any of them. */
const torso = (s: ReturnType<typeof sc>) => { s.cyl(STEEL, 0.3, 0.2, 0.52, { p: [0, 0.98, 0] }, 'y', 8).cyl(DEEP, 0.32, 0.32, 0.07, { p: [0, 1.2, 0] }, 'y', 8).cyl(DEEP, 0.09, 0.09, 0.24, { p: [0, 0.64, 0] }, 'y', 8).box(DEEP, 0.24, 0.2, 0.06, { p: [0, 1, 0.24] }).cyl(DIM, 0.06, 0.06, 0.03, { p: [0, 1, 0.28] }, 'z', 8); for (const x of [-0.36, 0.36]) s.sphere(CHROME, 0.12, { p: [x, 1.14, 0] }, 9); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; s.box(BOLT, 0.035, 0.035, 0.035, { p: [Math.sin(a) * 0.31, 1.2, Math.cos(a) * 0.31] }); } return s; };
const arm = (s: ReturnType<typeof sc>, x: number) => s.cyl(STEEL, 0.05, 0.05, 0.42, { p: [x * 1.06, 0.9, 0] }, 'y', 7).sphere(CHROME, 0.07, { p: [x * 1.06, 0.68, 0] }, 7).cyl(DEEP, 0.06, 0.05, 0.4, { p: [x * 1.06, 0.47, 0.05], r: [0.2, 0, 0] }, 'y', 7);
const pelvis = (s: ReturnType<typeof sc>) => { s.box(STEEL, 0.36, 0.16, 0.24, { p: [0, 0.5, 0] }); for (const x of [-0.13, 0.13]) s.sphere(CHROME, 0.08, { p: [x, 0.42, 0] }, 7).cyl(STEEL, 0.05, 0.05, 0.34, { p: [x, 0.24, 0] }, 'y', 7).box(DEEP, 0.14, 0.08, 0.26, { p: [x, 0.03, 0.05] }); return s; };
const head = (s: ReturnType<typeof sc>) => s.cyl(DEEP, 0.07, 0.07, 0.12, { p: [0, 1.3, 0] }, 'y', 7).box(STEEL, 0.3, 0.26, 0.28, { p: [0, 1.46, 0] }).box(BLACK, 0.26, 0.1, 0.03, { p: [0, 1.47, 0.14] }).box(DIM, 0.05, 0.05, 0.02, { p: [-0.06, 1.47, 0.16] }).box(DIM, 0.05, 0.05, 0.02, { p: [0.06, 1.47, 0.16] }).cyl(STEEL, 0.012, 0.012, 0.18, { p: [0.1, 1.67, 0] }, 'y', 5).ico(DIM, 0.03, 0, { p: [0.1, 1.77, 0] });
const wires = (s: ReturnType<typeof sc>, y: number, seed: number) => { const r = makeRng(seed); WIRES.forEach((c, i) => { const x = (i - 1) * 0.09; s.pipe(c, [[x, y, 0], [x * 1.8, y - 0.12, 0.06], [x * 2.2 + r() * 0.1 - 0.05, y - 0.28 - r() * 0.12, 0.03]], 0.014, 6, 4); }); return s; };
const shellModel = (v: number) => { const s = torso(sc()); if (v === 0) wires(s, 0.54, 3); else pelvis(s); if (v === 1) { arm(s, 0.36); wires(s, 1.42, 9); } if (v !== 1) { arm(s, 0.36); if (v === 2) arm(s, -0.36); } if (v !== 1) head(s); return s.cyl(CHROME, 0.025, 0.025, 0.6, { p: [0, 1.5, -0.2] }, 'y', 6).box(CHROME, 0.06, 0.06, 0.26, { p: [0, 1.24, -0.16] }).build(); };
export const shell: PropDef = {
  id: id('xeno_shell'), name: 'Some Assembly Required', value: 130, hp: 34, material: 'metal', mass: 50, fixed: true, instanced: true, variants: 3, model: shellModel, shatter: { colors: [0xb9bfca, 0x2c2346, 0xd9a441], count: 9 }, bursts: [['sparks', 10]],
  colliders: [{ k: 'box', half: [0.42, 0.55, 0.24], p: [0, 1.0, 0] }, { k: 'box', half: [0.22, 0.24, 0.18], p: [0, 0.24, 0.02] }],
  onDestroy(p, _h, w) { toss(p, w, 'xe-torso', () => torso(sc()).build(), { up: 7, out: 3, spin: 9, life: 8, mass: 20 }); if (p.variant !== 1) toss(p, w, 'xe-head', () => head(sc()).build(), { up: 11, out: 2, spin: 12, life: 9, mass: 6 }); if (p.variant) toss(p, w, 'xe-legs', () => pelvis(sc()).build(), { up: 3, out: 3, spin: 6, life: 7, mass: 14 }); if (p.variant !== 1 && allow(w, 'noggin', 1, 7)) w.bonus(p.center, 'QUALITY CONTROL', 120); },
};
const pressModel = () => {
  const s = sc().box(HULL, 2.6, 3.4, 0.5, { p: [0, 1.7, 1.15] }).box(HULL, 2.6, 3.4, 0.5, { p: [0, 1.7, -1.15] }).box(HULL, 2.6, 0.9, 2.8, { p: [0, 3.75, 0] }).box(BLACK, 0.2, 3.3, 1.9, { p: [-1.1, 1.65, 0] }).box(DEEP, 2.7, 0.3, 2.9, { p: [0, 3.35, 0] }).box(DEEP, 2.7, 0.35, 2.9, { p: [0, 0.18, 0] });
  for (const z of [1.42, -1.42]) { s.box(GREEN, 1.7, 0.12, 0.05, { p: [0, 2.7, z] }).box(GREEN, 0.12, 1.6, 0.05, { p: [-0.8, 1.7, z] }).box(GREEN, 0.12, 1.6, 0.05, { p: [0.8, 1.7, z] }); for (let i = 0; i < 3; i++) s.box(DEEP, 1.2, 0.14, 0.08, { p: [0, 1.2 + i * 0.42, z] }); }
  for (const x of [-0.7, 0.7]) s.cyl(CHROME, 0.2, 0.2, 1.1, { p: [x, 4.7, 0] }, 'y', 12).cyl(DEEP, 0.34, 0.34, 0.4, { p: [x, 5.3, 0] }, 'y', 12).cyl(GREEN, 0.35, 0.35, 0.06, { p: [x, 5.16, 0] }, 'y', 12); s.sign('IN: SCRAP', 1.5, 0.4, { bg: '#1c1430', fg: '#8dff6a' }, { p: [0, 3.8, 1.41] }); return s.build();
};
const press: PropDef = {
  id: id('xeno_press'), name: 'Robot Printer', value: 2200, hp: 620, material: 'metal', mass: 4000, fixed: true, model: pressModel, shatter: SHARD,
  colliders: [{ k: 'box', half: [1.35, 1.7, 0.3], p: [0, 1.7, 1.15] }, { k: 'box', half: [1.35, 1.7, 0.3], p: [0, 1.7, -1.15] }, { k: 'box', half: [1.35, 0.55, 1.42], p: [0, 3.75, 0] }, { k: 'box', half: [0.12, 1.65, 0.95], p: [-1.1, 1.65, 0] }, { k: 'box', half: [1, 0.6, 0.4], p: [0, 4.9, 0] }],
  onHit(p, h, w) { if (h.source === 'bullet' && every(p, 'z', 0.12, 0.05)) w.fx.burst(h.point, 'sparks', 6, 1, h.normal); },
  onDestroy(p, _h, w) { const c = p.center.clone(); w.explode(c, { style: 'electric', radius: 7, damage: 220, force: 13 }); w.after(0.15, () => w.explode(c, { style: 'he', radius: 5, damage: 150, force: 11 })); popcorn(w, c, 9, 1.2); for (const x of [-0.7, 0.7]) toss(p, w, 'xe-piston', () => sc().cyl(CHROME, 0.2, 0.2, 1.1, undefined, 'y', 12).cyl(DEEP, 0.34, 0.34, 0.4, { p: [0, 0.6, 0] }, 'y', 12).build(), { at: [x, 4.7, 0], up: 13, out: 2, spin: 8, life: 11, mass: 60, trail: 'smoke' }); for (const z of [1.15, -1.15]) toss(p, w, 'xe-slab', () => char(sc().box(HULL, 2.6, 2.6, 0.5).box(DEEP, 1.2, 0.14, 0.62, { p: [0, 0.4, 0] }).build()), { at: [0, 1.7, z], up: 4, out: 7, spin: 2.4, life: 10, mass: 200, burning: true }); brag(w, c, 'PAPER JAM', 500); w.slowmo(0.35, 0.4); return true; },
};
const forgeModel = () => {
  const s = sc(), ring = (y: number, r: number, h: number, c: Surf, r2 = r) => s.cyl(c, r2, r, h, { p: [0, y, 0], r: [0, 0.3927, 0] }, 'y', 8);
  ring(0.35, 2.7, 0.7, DEEP); ring(2, 2.35, 2.7, HULL, 2.05); ring(3.45, 2.3, 0.3, DEEP); ring(4.4, 1.85, 1.7, HULL, 1.45); ring(5.35, 1.7, 0.26, DEEP); ring(6, 1.1, 1.1, HULL, 0.8); for (const [y, r] of [[1, 2.36], [3.25, 2.12], [5.16, 1.5]] as const) s.torus(GREEN, r, 0.07, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 16);
  for (const k of [1, -1]) { s.box(DEEP, 0.9, 3.2, 2.3, { p: [k * 2.05, 1.7, 0] }).box(k > 0 ? GREEN : BLACK, 0.06, 2.5, 1.5, { p: [k * 2.52, 1.55, 0] }); for (const z of [-0.92, 0.92]) s.box(RIM, 0.2, 3, 0.24, { p: [k * 2.5, 1.6, z] }); s.box(RIM, 0.2, 0.3, 2.1, { p: [k * 2.5, 3.1, 0] }); }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785, x = Math.sin(a), z = Math.cos(a); s.pipe(RIM, [[x * 2.6, 0.2, z * 2.6], [x * 3, 2, z * 3], [x * 2.5, 4, z * 2.5], [x * 1.5, 4.7, z * 1.5]], 0.2, 12, 7); s.cone(HULL, 0.26, 1.6, { p: [x * 1.5, 6.3, z * 1.5], r: [z * 0.2, 0, -x * 0.2] }, 'y', 6).ico(GREEN, 0.13, 0, { p: [x * 1.66, 7.15, z * 1.66] }); }
  s.cyl(GREEN, 0.5, 0.7, 0.3, { p: [0, 6.65, 0] }, 'y', 10); for (const r of [0, Math.PI]) s.sign('OUT: ROBOTS', 1.9, 0.5, { bg: '#1c1430', fg: '#8dff6a' }, { p: [Math.sin(r) * 2.26, 2.75, Math.cos(r) * 2.26], r: [0, r, 0] }); return s.build();
};
const forge: PropDef = {
  id: id('xeno_forge'), name: 'The Factory', value: 6000, hp: 1700, armor: 10, material: 'metal', mass: 9000, fixed: true, model: forgeModel, shatter: SHARD, colliders: [{ k: 'cyl', r: 2.35, h: 3.6, p: [0, 1.8, 0] }, { k: 'cyl', r: 1.75, h: 1.9, p: [0, 4.5, 0] }, { k: 'cyl', r: 1, h: 1.3, p: [0, 6.1, 0] }, { k: 'box', half: [2.5, 1.6, 1.15], p: [0, 1.6, 0] }],
  onUpdate(p, dt, w) { if (every(p, 'puff', 0.55, dt)) w.fx.smoke(world(p, 0, 7, 0), v3(0.5, 1.6, 0.2), 0.8, 0x6fae5a, 2.4); if (p.hp < p.def.hp * 0.5 && every(p, 'arc', 0.5, dt)) { const a = world(p, rand(-2, 2), rand(1, 5), 2.2), b = world(p, rand(-2, 2), rand(1, 5), 2.2); crackle(w, a, b); } },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); w.slowmo(0.8, 0.3); w.shake(1.5); w.explode(c.clone().setY(1.6), { style: 'toxic', radius: 9, damage: 300, force: 15 }); for (let i = 0; i < 5; i++) w.after(0.1 + i * 0.16, () => w.explode(c.clone().add(v3(rand(-2.4, 2.4), i * 1.1 - 1, rand(-2.4, 2.4))), { style: i % 2 ? 'electric' : 'he', radius: 4.5, damage: 120, force: 10 }));
    toss(p, w, 'xe-top', () => sc().cyl(HULL, 1.45, 1.85, 1.7, { p: [0, 4.4, 0] }, 'y', 8).cyl(DEEP, 1.7, 1.7, 0.26, { p: [0, 5.35, 0] }, 'y', 8).cyl(HULL, 0.8, 1.1, 1.1, { p: [0, 6, 0] }, 'y', 8).build(), { up: 14, out: 1, spin: 1.6, life: 13, mass: 600, trail: 'fire' }); for (let i = 0; i < 4; i++) toss(p, w, 'xe-side', () => char(sc().box(HULL, 1.7, 2.6, 0.4).box(RIM, 0.2, 2.6, 0.5, { p: [0.7, 0, 0] }).build()), { at: [Math.sin(i * 1.571) * 2, 1.8, Math.cos(i * 1.571) * 2], up: 6, out: 9, spin: 3, life: 11, mass: 200, burning: i < 2, trail: 'smoke' });
    brag(w, c, 'PRODUCTION HALTED', 1500); return true;
  },
};
const upper = () => { const s = sc('up'); s.cyl(RIM, 0.13, 0.17, 1.5, { p: [0, 0.75, 0] }, 'y', 8).sphere(CHROME, 0.2, undefined, 10); const f = sc('fore'); f.sphere(CHROME, 0.17, undefined, 9).cyl(HULL, 0.08, 0.12, 1.15, { p: [0, 0.58, 0] }, 'y', 8).box(DEEP, 0.26, 0.2, 0.22, { p: [0, 1.18, 0] }).cone(STEEL, 0.06, 0.34, { p: [0, 1.42, 0] }, 'y', 8).ico(GREEN, 0.05, 0, { p: [0, 1.6, 0] }); const g = f.build(); g.name = 'fore'; g.position.set(0, 1.5, 0); g.rotation.x = 1.5; s.add(g); const u = s.build(); u.name = 'up'; u.position.set(0, 1.05, 0); u.rotation.x = 0.25; return u; };
const welder: PropDef = {
  id: id('xeno_arm'), name: 'Employee of the Month', value: 420, hp: 95, material: 'metal', mass: 300, fixed: true, model: () => sc().cyl(DEEP, 0.42, 0.52, 0.3, { p: [0, 0.15, 0] }, 'y', 10).cyl(HULL, 0.26, 0.34, 0.75, { p: [0, 0.62, 0] }, 'y', 10).torus(GREEN, 0.36, 0.035, { p: [0, 0.33, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 12).add(upper()).build(), shatter: SHARD,
  colliders: [{ k: 'cyl', r: 0.42, h: 1.1, p: [0, 0.55, 0] }, { k: 'box', half: [0.2, 0.75, 0.2], p: [0, 1.75, 0.18], rx: 0.25 }, { k: 'box', half: [0.16, 0.16, 0.65], p: [0, 2.4, 0.95] }],
  onUpdate(p, dt, w) { const s = p.state, u = (s.u ??= p.object!.getObjectByName('up')) as THREE.Object3D, f = (s.f ??= p.object!.getObjectByName('fore')) as THREE.Object3D, t = (s.t = (s.t ?? p.uid * 1.7) + dt), k = Math.sin(t * 1.3); u.rotation.set(0.2 + k * 0.12, Math.sin(t * 0.7) * 0.5, 0); f.rotation.x = 1.55 + Math.sin(t * 2.1) * 0.3; if (f.rotation.x > 1.74 && every(p, 'w', 0.3, dt) && p.pos.distanceToSquared(w.playerPos) < 900) { const at = f.localToWorld(v3(0, 1.6, 0)); w.fx.burst(at, 'sparks', 4, 0.7); } },
  onDestroy(p, _h, w) { w.explode(p.center.clone(), { style: 'electric', radius: 2.6, damage: 50, force: 8 }); detach(p, w, 'up', { up: 8, out: 2, spin: 8, life: 9, mass: 40, trail: 'smoke' }); brag(w, p.center, 'ARM RACE OVER', 150); },
};

// ───────────────────────── plant ─────────────────────────
const vat: PropDef = {
  id: id('xeno_vat'), name: 'Robot Gravy', value: 650, hp: 90, material: 'glass', mass: 900, fixed: true, instanced: true, sound: 'break_glass', explosive: { style: 'toxic', radius: 5, damage: 120, force: 10 }, shatter: { colors: [0xbfffd0, 0x8dff6a, 0x5b4a86], count: 22, power: 1.4 }, bursts: [['soda', 20]],
  model: () => { const s = sc().cyl(DEEP, 0.95, 1.1, 0.5, { p: [0, 0.25, 0] }, 'y', 12).cyl(HULL, 1.02, 0.95, 0.4, { p: [0, 2.95, 0] }, 'y', 12).cyl(DEEP, 0.4, 0.8, 0.4, { p: [0, 3.3, 0] }, 'y', 12).cyl(['glow', '#4fc93c'], 0.7, 0.7, 1.7, { p: [0, 1.37, 0] }, 'y', 14).cyl(['glow', '#b4ff8a'], 0.7, 0.7, 0.05, { p: [0, 2.24, 0] }, 'y', 14).cyl(['glass', '#bfffd0'], 0.86, 0.86, 2.3, { p: [0, 1.62, 0] }, 'y', 16, true).torus(GREEN, 1.02, 0.05, { p: [0, 0.52, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 14); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.box(RIM, 0.14, 2.4, 0.14, { p: [Math.sin(a) * 0.95, 1.62, Math.cos(a) * 0.95], r: [0, a, 0] }); } for (const [x, y, z] of [[0.3, 1, 0.66], [-0.4, 1.7, 0.6], [0.1, 2.05, 0.71]] as const) s.ico(['glow', '#d9ffb8'], 0.07, 0, { p: [x, y, z] }); return s.pipe(RIM, [[0, 3.4, 0], [0, 3.9, -0.3], [0, 3.9, -1.2], [0, 0.2, -1.5]], 0.12, 14, 7).build(); },
  colliders: [{ k: 'cyl', r: 1, h: 3.4, p: [0, 1.7, 0] }], onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) w.fx.burst(h.point, 'soda', 8, 1, h.normal); },
  onDestroy(p, _h, w) { const c = p.center.clone(); for (let i = 0; i < 6; i++) w.after(0.1 + i * 0.14, () => w.fx.smoke(c.clone().add(v3(rand(-1.6, 1.6), rand(-0.8, 0.8), rand(-1.6, 1.6))), v3(rand(-0.4, 0.4), 1.2, rand(-0.4, 0.4)), 1.6, 0x8ee02a, 2.6)); toss(p, w, 'xe-vlid', () => sc().cyl(HULL, 1.02, 0.95, 0.4, { p: [0, 2.95, 0] }, 'y', 12).cyl(DEEP, 0.4, 0.8, 0.4, { p: [0, 3.3, 0] }, 'y', 12).build(), { up: 13, out: 1.5, spin: 6, life: 10, mass: 60, trail: 'smoke' }); },
};
const pylon: PropDef = {
  id: id('xeno_pylon'), name: 'Tall Glowing Thing', value: 900, hp: 210, material: 'metal', mass: 1200, fixed: true, instanced: true, shatter: { ...SHARD, count: 16 },
  model: () => { const s = sc().cyl(DEEP, 0.8, 1, 0.4, { p: [0, 0.2, 0] }, 'y', 6).cyl(HULL, 0.28, 0.62, 4.6, { p: [0, 2.7, 0] }, 'y', 6).cyl(DEEP, 0.44, 0.3, 0.3, { p: [0, 5.1, 0] }, 'y', 6).ico(GREEN, 0.36, 1, { p: [0, 5.75, 0] }); for (const [y, r] of [[1.4, 0.66], [2.7, 0.56], [4, 0.46]] as const) s.torus(GREEN, r, 0.045, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 12); for (let i = 0; i < 3; i++) { const a = i * 2.094; strut(s, RIM, [Math.sin(a) * 0.5, 4.9, Math.cos(a) * 0.5], [Math.sin(a) * 0.62, 5.8, Math.cos(a) * 0.62], 0.1); strut(s, RIM, [Math.sin(a) * 0.62, 5.8, Math.cos(a) * 0.62], [Math.sin(a) * 0.16, 6.3, Math.cos(a) * 0.16], 0.08); } return s.build(); },
  colliders: [{ k: 'cyl', r: 0.58, h: 2.4, p: [0, 1.2, 0] }, { k: 'cyl', r: 0.42, h: 2.6, p: [0, 3.7, 0] }, { k: 'ball', r: 0.55, p: [0, 5.7, 0] }],
  onDestroy(p, _h, w) {
    const c = world(p, 0, 5.7, 0); w.explode(p.center.clone(), { style: 'electric', radius: 5, damage: 110, force: 11 }); w.fx.light(c, 0x8dff6a, 16, 20, 0.35);
    // what it was holding goes looking for somewhere else to be
    [...(w as unknown as World).props.values()].filter((q) => q.alive && q !== p && !q.bot && (q.def.id as string).startsWith('xeno') && q.center.distanceTo(c) < 13).sort((a, b) => a.center.distanceTo(c) - b.center.distanceTo(c)).slice(0, 4).forEach((q: Prop, i) => w.after(0.12 + i * 0.12, () => { if (!q.alive) return; crackle(w, c, q.center); w.damage(q, { damage: 70, source: 'chain', point: q.center.clone() }); }));
    for (let i = 0; i < 3; i++) toss(p, w, `xe-pyl${i}`, () => sc().cyl(HULL, 0.5 - i * 0.1, 0.6 - i * 0.1, 1.5, undefined, 'y', 6).torus(GREEN, 0.55 - i * 0.1, 0.045, { r: [Math.PI / 2, 0, 0] }, 6.283, 10).build(), { at: [0, 1.1 + i * 1.6, 0], up: 5 + i * 3, out: 3, spin: 4, life: 10, mass: 90, trail: 'smoke' }); fling(w, 'xe-orb', () => sc().ico(GREEN, 0.34, 1).build(), c, v3(rand(-3, 3), 12, rand(-3, 3)), { life: 10, mass: 10, spin: 2 }); puff(w, c, 1.5, 'electric');
  },
};
/** Spare parts, sorted by nobody. */
const bin: PropDef = {
  id: id('xeno_bin'), name: 'Box of Elbows', value: 160, hp: 40, material: 'metal', mass: 80, instanced: true, shatter: { colors: [0xb9bfca, 0x5b4a86, 0xdfe6ee], count: 14 }, bursts: [['sparks', 8]],
  model: () => { const s = sc().box(HULL, 1.5, 0.1, 1.1, { p: [0, 0.1, 0] }).box(DEEP, 1.4, 0.36, 1, { p: [0, 0.35, 0] }), r = makeRng(11); for (const z of [0.52, -0.52]) s.box(HULL, 1.5, 0.66, 0.07, { p: [0, 0.4, z] }).box(GREEN, 0.9, 0.05, 0.02, { p: [0, 0.5, z * 1.08] }); for (const x of [0.72, -0.72]) s.box(HULL, 0.07, 0.66, 1.1, { p: [x, 0.4, 0] }); for (let i = 0; i < 13; i++) { const x = r() * 1.1 - 0.55, z = r() * 0.74 - 0.37; i % 3 === 0 ? s.sphere(CHROME, 0.13, { p: [x, 0.66, z] }, 7) : s.cyl(i % 2 ? STEEL : DEEP, 0.05, 0.06, 0.5, { p: [x, 0.66 + r() * 0.12, z], r: [r() * 3, 0, r() * 3] }, 'y', 6); } return s.build(); },
  colliders: [{ k: 'box', half: [0.76, 0.37, 0.56], p: [0, 0.37, 0] }],
  onDestroy(p, _h, w) { for (let i = 0; i < 4; i++) fling(w, `xe-limb${i % 2}`, () => (i % 2 ? sc().sphere(CHROME, 0.13, undefined, 8).build() : sc().cyl(STEEL, 0.05, 0.06, 0.5, undefined, 'y', 6).sphere(CHROME, 0.08, { p: [0, 0.28, 0] }, 7).build()), p.center, v3(rand(-4, 4), rand(5, 10), rand(-4, 4)), { life: 7, mass: 2, spin: 10 }); },
};
export const XENO: PropDef[] = [belt, shell, press, forge, welder, vat, pylon, bin];
