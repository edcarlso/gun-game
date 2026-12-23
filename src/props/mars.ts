import * as THREE from 'three';
import type { Prop, PropDef, WorldApi } from '../core/types';
import type { MARS_PROP_IDS } from '../core/catalog';
import { signMaterial, signTexture, type SignStyle } from '../core/mats';
import type { Surf } from '../core/sculpt';
import type { World } from '../game/world';
import { makeRng, rand } from '../core/math';
import { bolts, brag, detach, doom, every, fling, puff, sc, strut, thrust, ticking, toLocal, toss, v3, world, wrapSign } from './boom/kit';
import { XENO } from './mars-alien';
import { PANE, R as GR, RIB } from './mars-glass';

/** What the colony left behind. Everybody went home; nobody took the bins out. Loose things weigh a third of what they should, so throw them high. */
type D = PropDef & { id: (typeof MARS_PROP_IDS)[number] };
const WHITE: Surf = ['paint', '#f2efe8'], GREY: Surf = ['matte', '#a7a9a8'], DARK: Surf = ['gunmetal', '#34373d'], STEEL: Surf = ['steel', '#c3c8cd'], FOIL: Surf = ['gold', '#d9a03c'], ORANGE: Surf = ['paint', '#f0641e'], BLUE: Surf = ['paint', '#2a6fc4'], TEAL: Surf = ['paint', '#1f9a96'], RED: Surf = ['paint', '#d8301c'], BLACK: Surf = ['matte', '#17181b'], WARM: Surf = ['glow', '#ffc873'], TYRE: Surf = ['rubber', '#26272b'];
const NASA: SignStyle = { bg: '#f2efe8', fg: '#d8301c' }, HAZ: SignStyle = { bg: '#ffc21a', fg: '#17120f', border: '#17120f' };
/** Low-tech wheel: six of these on a rover, four on a golf cart. */
const roll = (r: number, w: number, c: Surf = STEEL) => () => { const s = sc().cyl(TYRE, r, r, w, undefined, 'x', 14).cyl(c, r * 0.62, r * 0.62, w * 1.06, undefined, 'x', 10); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; s.box(DARK, w * 1.02, r * 0.16, r * 0.2, { p: [0, Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97], r: [a, 0, 0] }); } return s.build(); };

// ───────────────────────── habitat ─────────────────────────
const HABS = [{ c: BLUE, t: 'HAB 1\nSHOES OFF' }, { c: ORANGE, t: 'HAB 2\nKITCHEN (POTATO)' }, { c: TEAL, t: 'HAB 3\nARGUMENTS' }], WIN = [0.96, -0.96, 2.2, -2.2];
const DOME = [[3.02, 1.1], [3, 1.5], [2.86, 2], [2.56, 2.5], [2.08, 2.95], [1.42, 3.3], [0.72, 3.5]] as const;
const door = () => { const s = sc('door'); s.rbox(WHITE, 1.02, 1.72, 0.12, 0.05, { p: [0, 0, 0] }, 1).box(ORANGE, 0.8, 0.12, 0.13, { p: [0, 0.35, 0.01] }).box(ORANGE, 0.8, 0.12, 0.13, { p: [0, -0.55, 0.01] }).torus(DARK, 0.17, 0.035, { p: [0, -0.1, 0.1] }, 6.283, 12).cyl(['glow', '#8ff0ff'], 0.14, 0.14, 0.03, { p: [0, 0.62, 0.06] }, 'z', 12); const g = s.build(); g.name = 'door'; g.position.set(0, 1.02, 4.2); return g; };
const habWall = (c: Surf) => sc().lathe(WHITE, [[3.2, 0], [3.2, 0.12], [3.04, 0.2], [3.02, 1.1]], undefined, 24).lathe(c, [[3.055, 0.42], [3.055, 0.8]], undefined, 24);
const habCap = () => { const s = sc().lathe(WHITE, DOME, undefined, 24).cyl(GREY, 0.7, 0.76, 0.28, { p: [0, 3.58, 0] }, 'y', 14).cyl(DARK, 0.42, 0.42, 0.14, { p: [0, 3.78, 0] }, 'y', 10).cyl(STEEL, 0.02, 0.03, 1.3, { p: [0.45, 4.2, 0.2] }, 'y', 5).ico(['glow', '#ff4a2a'], 0.07, 0, { p: [0.45, 4.88, 0.2] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; for (let k = 0; k < DOME.length - 1; k++) { const p = DOME[k]!, q = DOME[k + 1]!; strut(s, GREY, [Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]], [Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]], 0.1); } } return s; };
const habModel = (v: number) => {
  const { c, t } = HABS[v]!, s = habWall(c); s.add(habCap().build());
  // airlock: a stubby tunnel with a door you are meant to close behind you
  s.box(WHITE, 1.7, 2.25, 1.5, { p: [0, 1.125, 3.4] }).box(c, 1.74, 0.16, 1.52, { p: [0, 2.2, 3.4] }).box(BLACK, 1.16, 1.86, 0.1, { p: [0, 1.02, 4.12] }).box(GREY, 1.7, 0.1, 0.6, { p: [0, 0.05, 4.4] }); for (const x of [-0.71, 0.71]) s.box(ORANGE, 0.1, 1.9, 0.06, { p: [x, 1.02, 4.17] }).cyl(['glow', '#8ff0ff'], 0.05, 0.05, 0.04, { p: [x, 1.7, 4.21] }, 'z', 8);
  s.box(DARK, 1.5, 0.64, 0.06, { p: [0, 2.62, 4.1] }).sign(t, 1.44, 0.58, NASA, { p: [0, 2.62, 4.135] }); for (const x of [-0.5, 0.5]) s.box(DARK, 0.05, 0.4, 0.05, { p: [x, 2.35, 4.08] });
  WIN.forEach((a, i) => { const x = Math.sin(a), z = Math.cos(a); s.cyl(DARK, 0.52, 0.56, 0.22, { p: [x * 3, 1.42, z * 3], r: [Math.PI / 2, 0, -a] }, 'y', 14).cyl(WARM, 0.42, 0.42, 0.05, { p: [x * 3.1, 1.42, z * 3.1], r: [Math.PI / 2, 0, -a] }, 'y', 12); const g = sc().sphere(['glass', '#bfeaff'], 0.46, { s: [1, 1, 0.45] }, 12).build(); g.name = `win${i}`; g.position.set(x * 3.12, 1.42, z * 3.12); g.rotation.y = a; s.add(g); });
  s.pipe(['matte', '#d9d4c8'], [[-1.6, 0.1, -2.6], [-2.2, 0.35, -3.1], [-3, 0.12, -3.3], [-3.9, 0.08, -2.9]], 0.09, 12, 6).box(GREY, 0.9, 1.1, 0.5, { p: [0.4, 0.6, -3.2] }).cyl(DARK, 0.3, 0.3, 0.05, { p: [0.4, 0.75, -3.47] }, 'z', 12); s.add(door()); return s.build();
};
const habitat: D = {
  id: 'habitat_dome', name: 'Home, Technically', value: 3200, hp: 900, material: 'plastic', mass: 4000, fixed: true, variants: 3, model: habModel,
  colliders: [{ k: 'cyl', r: 3.05, h: 2, p: [0, 1, 0] }, { k: 'cyl', r: 2.6, h: 0.8, p: [0, 2.4, 0] }, { k: 'cyl', r: 1.6, h: 0.8, p: [0, 3.2, 0] }, { k: 'box', half: [0.85, 1.12, 0.7], p: [0, 1.12, 3.4] }],
  parts: [{ name: 'door', node: 'door', hp: 90, mult: 0.5, value: 150, label: 'DOOR, SHUT FIRMLY', colliders: [{ k: 'box', half: [0.51, 0.86, 0.08], p: [0, 1.02, 4.2] }] }, ...WIN.map((a, i) => ({ name: `win${i}`, hp: 12, mult: 0.4, value: 60, label: 'FRESH AIR', colliders: [{ k: 'ball' as const, r: 0.48, p: [Math.sin(a) * 3.12, 1.42, Math.cos(a) * 3.12] as const }] }))],
  onPart(p, n, h, w) {
    const o = p.object?.getObjectByName(n), i = WIN[+n.slice(3)], at = i === undefined ? world(p, 0, 1.1, 4.3) : world(p, Math.sin(i) * 3.2, 1.42, Math.cos(i) * 3.2), out = i === undefined ? v3(0, 0.15, 1) : v3(Math.sin(i), 0.15, Math.cos(i)); out.applyQuaternion(p.quat); if (n !== 'door' && o) { o.visible = false; w.fx.shatter({ center: at, size: v3(0.9, 0.9, 0.12), quat: p.quat, material: 'glass', colors: [0xbfeaff], from: h.point }); w.audio.play('break_glass', { pos: at }); }
    w.fx.jet(at, out, 'gas', 1.6); w.audio.play('hiss', { pos: at, gain: 1, pitch: 0.7 }); if (every(p, 'junk', 0.1, 0)) for (let k = 0; k < 2; k++) fling(w, `mars-sock${k}`, () => sc().rbox(['matte', k ? '#e8dcc0' : '#c9452e'], 0.12, 0.05, 0.26, 0.02, { p: [0, 0, 0] }, 1).box(['matte', k ? '#c9452e' : '#e8dcc0'], 0.13, 0.06, 0.06, { p: [0, 0, -0.1] }).build(), at, out.clone().multiplyScalar(rand(4, 8)).setY(rand(1.5, 3.5)), { life: 6, mass: 0.4 });
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), col = HABS[p.variant]!.c; w.explode(c, { style: 'propane', radius: 6.5, damage: 190, force: 12 }); w.fx.burst(c, 'steam', 40, 2.4); w.fx.burst(c, 'paper', 26, 2); w.audio.play('break_plastic', { pos: c, gain: 1.2, pitch: 0.6 }); w.shake(0.5);
    toss(p, w, 'mars-hat', () => habCap().build(), { up: 10, out: 1.2, spin: 1.3, life: 13, mass: 200, trail: 'smoke' }); brag(w, c, 'HAT OFF', 400);
    for (let i = 0; i < 4; i++) toss(p, w, `mars-wall${p.variant}${i}`, () => { const s = sc(), a = i * 1.571 + 0.785; for (let k = -2; k < 3; k++) { const b = a + k * 0.26; s.box(WHITE, 0.8, 1.1, 0.1, { p: [Math.sin(b) * 3, 0.6, Math.cos(b) * 3], r: [0, b, 0] }).box(col, 0.8, 0.36, 0.12, { p: [Math.sin(b) * 3, 0.6, Math.cos(b) * 3], r: [0, b, 0] }); } return s.build(); }, { up: 5, out: 6, spin: 3, life: 9, mass: 120 });
    toss(p, w, 'mars-bed', () => sc().box(STEEL, 0.9, 0.08, 1.9, { p: [0, 0.4, 0] }).rbox(['matte', '#e9e4d6'], 0.86, 0.18, 1.84, 0.06, { p: [0, 0.54, 0] }, 1).box(['matte', '#c9452e'], 0.9, 0.2, 1.1, { p: [0, 0.55, 0.36] }).rbox(['matte', '#fff'], 0.5, 0.12, 0.3, 0.05, { p: [0, 0.68, -0.7] }, 1).build(), { up: 9, out: 3, spin: 5, life: 10, mass: 40 }); if (p.parts.door?.alive) detach(p, w, 'door', { out: 9, up: 4, spin: 8 }); return true;
  },
};

// ───────────────────────── vehicles ─────────────────────────
const ROW = [-0.78, 0, 0.78], roverTop = () => sc().rbox(WHITE, 1, 0.34, 1.7, 0.06, { p: [0, 0.78, 0] }, 1).box(FOIL, 0.9, 0.18, 1.5, { p: [0, 0.55, 0] });
const mast = () => sc().cyl(STEEL, 0.045, 0.05, 0.75, { p: [0.2, 1.3, 0.6] }, 'y', 8).rbox(WHITE, 0.46, 0.2, 0.18, 0.04, { p: [0.2, 1.74, 0.62] }, 1).cyl(BLACK, 0.07, 0.07, 0.06, { p: [0.09, 1.74, 0.73] }, 'z', 10).cyl(BLACK, 0.07, 0.07, 0.06, { p: [0.31, 1.74, 0.73] }, 'z', 10).cyl(['glow', '#8ff0ff'], 0.03, 0.03, 0.02, { p: [0.09, 1.74, 0.765] }, 'z', 8).cyl(['glow', '#8ff0ff'], 0.03, 0.03, 0.02, { p: [0.31, 1.74, 0.765] }, 'z', 8);
const roverModel = () => {
  const s = roverTop(); s.add(mast().build()); for (const x of [-0.72, 0.72]) { for (const z of ROW) s.add(roll(0.27, 0.24)(), { p: [x, 0.27, z] }); strut(s, DARK, [x * 0.8, 0.62, 0.3], [x * 0.86, 0.3, 0.78], 0.07); strut(s, DARK, [x * 0.8, 0.62, 0.3], [x * 0.86, 0.36, -0.4], 0.07); strut(s, DARK, [x * 0.86, 0.36, -0.4], [x * 0.86, 0.28, -0.78], 0.07); }
  s.box(['ceramic', '#20386e'], 0.96, 0.03, 0.9, { p: [0, 0.97, -0.3] }); for (const x of [-0.24, 0, 0.24]) s.box(STEEL, 0.015, 0.035, 0.9, { p: [x, 0.972, -0.3] }); s.lathe(WHITE, [[0.02, 0], [0.16, 0.04], [0.26, 0.13]], { p: [-0.3, 1.12, 0.55], r: [0.6, 0, 0] }, 12).cyl(STEEL, 0.02, 0.02, 0.2, { p: [-0.3, 1.04, 0.55] }, 'y', 6);
  s.pipe(STEEL, [[0.3, 0.7, 0.85], [0.35, 0.95, 1.15], [0.1, 0.62, 1.35]], 0.035, 8, 6).box(ORANGE, 0.16, 0.12, 0.14, { p: [0.1, 0.56, 1.36] }); for (const k of [1, -1]) s.sign('STILL WAITING\nFOR INSTRUCTIONS', 1.1, 0.26, NASA, { p: [k * 0.505, 0.8, 0], r: [0, (k * Math.PI) / 2, 0] }); return s.build();
};
/** Shot at, it leaves. Not fast, and not for long. */
const flee = (p: Prop, dt: number, w: WorldApi, a: number, top: number) => { if (!(p.state.run > 0)) return; p.state.run -= dt; const f = v3(0, 0, 1).applyQuaternion(p.quat), v = (p as unknown as { body: { linvel(): { x: number; z: number } } }).body.linvel(); if (f.x * v.x + f.z * v.z < top && Math.abs(f.y) < 0.4) w.push(p, f.multiplyScalar(p.def.mass * a * dt), p.center.clone().setY(p.pos.y + 0.3)); if (every(p, 'dust', 0.1, dt)) w.fx.smoke(world(p, 0, 0.15, -0.9), v3(rand(-0.4, 0.4), 0.5, rand(-0.4, 0.4)), 0.5, 0xb06a42, 1); };
const rover: D = {
  id: 'mars_rover', name: 'Rover, Good Boy', value: 1100, hp: 230, material: 'metal', mass: 420, instanced: true, model: roverModel, colliders: [{ k: 'box', half: [0.78, 0.42, 1.04], p: [0, 0.45, 0] }, { k: 'box', half: [0.5, 0.1, 0.85], p: [0, 0.9, 0] }, { k: 'box', half: [0.23, 0.42, 0.12], p: [0.2, 1.42, 0.62] }],
  onHit(p, h, w) { if (p.state.run > 0 || h.damage >= p.hp || h.source === 'impact') return; p.state.run = 1.7; w.audio.play('bot_talk', { pos: p.center, pitch: 1.8, gain: 0.7 }); if (h.source === 'bullet') brag(w, p.center, 'IT IS LEAVING', 40); }, onUpdate: (p, dt, w) => flee(p, dt, w, 9, 3.4),
  onDestroy(p, _h, w) {
    const c = p.center.clone(); w.explode(c, { style: 'electric', radius: 4, damage: 90, force: 9 }); for (const x of [-0.72, 0.72]) for (const z of ROW) toss(p, w, 'mars-rwheel', roll(0.27, 0.24), { at: [x, 0.27, z], up: 6, out: 4, spin: 14, life: 9, mass: 8 });
    toss(p, w, 'mars-mast', () => mast().build(), { up: 9, out: 1, spin: 9, life: 9, mass: 8, trail: 'smoke' }); toss(p, w, 'mars-rtop', () => roverTop().build(), { up: 6, out: 1, spin: 4, burnt: true, burning: true, life: 9, mass: 70 }); w.audio.play('arcade_death', { pos: c, gain: 0.5 }); return true;
  },
};
const cartRoof = () => { const s = sc().rbox(WHITE, 1.2, 0.08, 1.6, 0.04, { p: [0, 1.86, -0.1] }, 1).box(ORANGE, 1.22, 0.05, 0.16, { p: [0, 1.86, 0.62] }); for (const x of [-0.52, 0.52]) { strut(s, STEEL, [x, 0.95, 0.66], [x, 1.84, 0.5], 0.045); strut(s, STEEL, [x, 0.95, -0.82], [x, 1.84, -0.78], 0.045); } return s; };
const bag = () => { const s = sc().cyl(TEAL, 0.17, 0.15, 0.8, { p: [0, 0.4, 0] }, 'y', 12).cyl(WHITE, 0.175, 0.175, 0.08, { p: [0, 0.76, 0] }, 'y', 12); for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.05) * 0.09, z = Math.cos(i * 1.05) * 0.09; s.cyl(STEEL, 0.012, 0.012, 0.5, { p: [x, 0.98, z] }, 'y', 5).box(i % 2 ? STEEL : ['wood', '#8a4a26'], 0.05, 0.06, 0.13, { p: [x, 1.22, z + 0.04] }); } return s; };
const cartModel = () => {
  const s = sc().rbox(WHITE, 1.16, 0.34, 2.1, 0.08, { p: [0, 0.48, 0] }, 1).rbox(WHITE, 1.12, 0.5, 0.42, 0.1, { p: [0, 0.78, 0.82] }, 1).box(ORANGE, 1.18, 0.09, 2.12, { p: [0, 0.4, 0] }).rbox(['matte', '#d9c9a8'], 1.04, 0.16, 0.5, 0.05, { p: [0, 0.76, -0.12] }, 1).rbox(['matte', '#d9c9a8'], 1.04, 0.5, 0.14, 0.05, { p: [0, 1.06, -0.42], r: [-0.12, 0, 0] }, 1).torus(DARK, 0.17, 0.022, { p: [-0.26, 1.12, 0.42], r: [-0.7, 0, 0] }, 6.283, 12).cyl(DARK, 0.02, 0.02, 0.34, { p: [-0.26, 1, 0.55], r: [0.75, 0, 0] }, 'y', 6);
  for (const x of [-0.38, 0.38]) s.cyl(WARM, 0.08, 0.08, 0.04, { p: [x, 0.82, 1.04] }, 'z', 10); for (const x of [-0.52, 0.52]) for (const z of [-0.72, 0.76]) s.add(roll(0.26, 0.2, WHITE)(), { p: [x, 0.26, z] }); s.add(cartRoof().build()); for (const x of [-0.28, 0.28]) s.add(bag().build(), { p: [x, 0.6, -0.86], r: [-0.12, 0, 0] });
  for (const k of [1, -1]) s.sign('MARS GOLF CLUB\nMEMBERS ONLY', 0.96, 0.24, { bg: '#1f7a4a', fg: '#fff' }, { p: [k * 0.585, 0.56, 0], r: [0, (k * Math.PI) / 2, 0] }); return s.build();
};
const golfCart: D = {
  id: 'golf_cart', name: 'Golf Cart, Interplanetary', value: 750, hp: 130, material: 'plastic', mass: 260, model: cartModel, colliders: [{ k: 'box', half: [0.6, 0.42, 1.06], p: [0, 0.44, 0] }, { k: 'box', half: [0.6, 0.05, 0.8], p: [0, 1.86, -0.1] }, { k: 'box', half: [0.52, 0.3, 0.2], p: [0, 1.1, -0.5] }],
  onHit(p, h) { if (!(p.state.run > 0) && h.source === 'bullet' && h.damage < p.hp) p.state.run = 1.1; }, onUpdate: (p, dt, w) => flee(p, dt, w, 10, 5),
  onDestroy(p, _h, w) {
    const c = p.center.clone(); w.explode(c, { style: 'electric', radius: 3.6, damage: 70, force: 9 }); toss(p, w, 'mars-croof', () => cartRoof().build(), { up: 9, out: 1, spin: 4, life: 10, mass: 20 }); for (const x of [-0.52, 0.52]) for (const z of [-0.72, 0.76]) toss(p, w, 'mars-cwheel', roll(0.26, 0.2, WHITE), { at: [x, 0.26, z], up: 6, out: 5, spin: 14, life: 9, mass: 8 });
    for (const x of [-0.28, 0.28]) toss(p, w, 'mars-bag', () => bag().build(), { at: [x, 0.7, -0.86], up: 8, out: 2, spin: 9, life: 9, mass: 10 }); for (let i = 0; i < 7; i++) fling(w, 'mars-ball', () => sc().ico(['ceramic', '#fff'], 0.055, 1).build(), c, v3(rand(-6, 6), rand(5, 11), rand(-6, 6)), { life: 7, mass: 0.2 }); brag(w, c, 'FORE', 120); return true;
  },
};

// ───────────────────────── lander ─────────────────────────
const legs = (s: ReturnType<typeof sc>) => { for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { strut(s, STEEL, [x * 1.1, 1.9, z * 1.1], [x * 2.05, 0.12, z * 2.05], 0.13); strut(s, STEEL, [x * 1.2, 1.15, z * 0.5], [x * 1.75, 0.68, z * 1.75], 0.07); strut(s, STEEL, [x * 0.5, 1.15, z * 1.2], [x * 1.75, 0.68, z * 1.75], 0.07); s.cyl(FOIL, 0.38, 0.46, 0.12, { p: [x * 2.05, 0.06, z * 2.05] }, 'y', 12); } return s; };
const cabin = () => { const s = sc().cyl(WHITE, 0.95, 1.25, 1.25, { p: [0, 2.85, 0] }, 'y', 10).cyl(GREY, 0.55, 0.92, 0.45, { p: [0, 3.7, 0] }, 'y', 10).cyl(ORANGE, 1.24, 1.27, 0.14, { p: [0, 2.3, 0] }, 'y', 10).cyl(DARK, 0.3, 0.3, 0.2, { p: [0, 4, 0] }, 'y', 10); for (const x of [-0.42, 0.42]) s.box(BLACK, 0.5, 0.42, 0.08, { p: [x, 3.05, 1.02], r: [-0.22, x * 0.5, 0] }).box(['glow', '#8ff0ff'], 0.42, 0.05, 0.03, { p: [x, 2.92, 1.09], r: [-0.22, x * 0.5, 0] }); for (const a of [0.785, 2.356, 3.927, 5.498]) { const x = Math.sin(a) * 1.25, z = Math.cos(a) * 1.25; s.box(GREY, 0.3, 0.3, 0.3, { p: [x, 2.95, z], r: [0, a, 0] }).cone(DARK, 0.09, 0.2, { p: [x * 1.16, 2.95, z * 1.16], r: [Math.PI / 2, 0, -a] }, 'y', 7); } return s.lathe(WHITE, [[0.02, 0], [0.24, 0.06], [0.4, 0.2]], { p: [-0.5, 4.05, -0.3], r: [-0.5, 0, 0.4] }, 12).cyl(STEEL, 0.02, 0.02, 0.9, { p: [0.5, 4.2, 0] }, 'y', 5); };
const stage = () => { const s = sc().cyl(FOIL, 1.55, 1.62, 0.95, { p: [0, 1.62, 0], r: [0, 0.3927, 0] }, 'y', 8).cyl(DARK, 1.64, 1.64, 0.08, { p: [0, 1.62, 0], r: [0, 0.3927, 0] }, 'y', 8).cone(DARK, 0.62, 0.85, { p: [0, 0.98, 0] }, 'y', 14); for (let i = 0; i < 4; i++) s.box(i % 2 ? WHITE : ['gold', '#c98a2a'], 0.9, 0.6, 0.08, { p: [Math.sin(i * 1.571) * 1.52, 1.62, Math.cos(i * 1.571) * 1.52], r: [0, i * 1.571, 0] }); return s; };
const landerModel = () => { const s = legs(stage()); s.add(cabin().build()); for (const x of [-0.22, 0.22]) strut(s, STEEL, [x, 2.2, 1.7], [x, 0.15, 2.15], 0.05); for (let i = 0; i < 6; i++) s.box(STEEL, 0.44, 0.04, 0.04, { p: [0, 0.4 + i * 0.32, 2.1 - i * 0.07] }); s.sign('RETURN TRIPS\nSOLD OUT', 1.3, 0.42, NASA, { p: [0, 1.62, -1.67], r: [0, Math.PI, 0] }).sign('MARS EXPRESS', 1.5, 0.3, NASA, { p: [0, 2.62, 1.21], r: [-0.23, 0, 0] }); return s.build(); };
const lander: D = {
  id: 'lander', name: 'The Last Bus Home', value: 5000, hp: 1300, armor: 12, material: 'metal', mass: 4000, fixed: true, model: landerModel,
  colliders: [{ k: 'cyl', r: 1.6, h: 1.1, p: [0, 1.6, 0] }, { k: 'cyl', r: 1.2, h: 1.8, p: [0, 3, 0] }, { k: 'cyl', r: 0.5, h: 1, p: [0, 0.6, 0] }, ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([x, z]) => ({ k: 'cyl' as const, r: 0.34, h: 1.1, p: [x * 1.9, 0.55, z * 1.9] as const }))],
  onHit(p, h, w) { if (p.state.doom !== undefined) return h.source !== 'script'; if (doom(p, h, 3.4)) { w.audio.play('rocket_warn', { pos: p.center, gain: 1 }); w.audio.play('hiss', { pos: p.pos, gain: 1.2, pitch: 0.5 }); w.fx.burst(p.pos, 'dust', 40, 2); return true; } },
  // It was only ever waiting for somebody to light it.
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return; const t = 3.4 - p.state.doom, up = Math.max(0, t - 1.1), n = world(p, 0, 0.7, 0); p.state.y0 ??= p.pos.y; p.pos.y = p.state.y0 + 1.75 * up * up; p.quat.setFromAxisAngle(v3(0, 1, 0), p.state.ry ??= Math.atan2(2 * p.quat.w * p.quat.y, 1 - 2 * p.quat.y * p.quat.y)); if (up > 0.2) p.quat.multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0.6).normalize(), up * 0.09)); (w as unknown as World).place(p as never);
    if (every(p, 'jet', 0.028, dt)) { w.fx.flame(n, v3(rand(-1.5, 1.5), -11, rand(-1.5, 1.5)), 1.1 + up * 0.3); w.fx.smoke(n.clone().setY(Math.max(0.4, n.y - 3)), v3(rand(-5, 5), 0.6, rand(-5, 5)), 1.6, 0xc9845c, 1.8); } if (every(p, 'sh', 0.12, dt)) { w.shake(0.14); w.fx.light(n, 0xff9a3a, 14, 14, 0.18); } if (up > 0 && !p.state.go) { p.state.go = true; w.audio.play('boom_big', { pos: p.pos, pitch: 0.7 }); w.explode(world(p, 0, 0.3, 0), { style: 'fuel', radius: 5, damage: 120, force: 13, by: p }); brag(w, p.center, 'LIFTOFF', 600); }
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); w.explode(c, { style: 'fuel', radius: 10, damage: 420, force: 16 }); for (let i = 1; i < 4; i++) w.after(i * 0.14, () => w.fx.explosion(v3(c.x + rand(-2, 2), c.y + rand(-1, 3), c.z + rand(-2, 2)), 'fuel', 4)); w.slowmo(0.5, 0.35); w.fx.burst(c, 'embers', 40, 2);
    toss(p, w, 'mars-cabin', () => cabin().build(), { up: 9, out: 2, spin: 3, burnt: true, burning: true, trail: 'fire', life: 12, mass: 300 }); toss(p, w, 'mars-stage', () => stage().build(), { up: 3, out: 2, spin: 2, burnt: true, burning: true, trail: 'smoke', life: 12, mass: 400 });
    for (let i = 0; i < 4; i++) toss(p, w, 'mars-leg', () => { const s = sc(); strut(s, STEEL, [0, 1.7, 0], [0, 0.1, 0.9], 0.13); return s.cyl(FOIL, 0.38, 0.46, 0.12, { p: [0, 0.06, 0.95] }, 'y', 10).build(); }, { at: [i & 1 ? 1.4 : -1.4, 0.2, i & 2 ? 1.4 : -1.4], up: 8, out: 8, spin: 8, life: 9, mass: 40, trail: 'smoke' }); return true;
  },
};

// ───────────────────────── fields ─────────────────────────
const cell = () => { const s = sc().box(STEEL, 2.4, 1.44, 0.06).box(['ceramic', '#1c3a86'], 2.28, 1.32, 0.03, { p: [0, 0, 0.03] }); for (let i = 1; i < 6; i++) s.box(['steel', '#8fa8d8'], 0.018, 1.32, 0.01, { p: [-1.14 + i * 0.38, 0, 0.048] }); for (let i = 1; i < 4; i++) s.box(['steel', '#8fa8d8'], 2.28, 0.018, 0.01, { p: [0, -0.66 + i * 0.33, 0.048] }); return s; };
const solar: D = {
  id: 'solar_panel', name: 'Free Electricity', value: 170, hp: 24, material: 'glass', mass: 60, fixed: true, instanced: true, sound: 'break_glass', shatter: { colors: [0x1c3a86, 0x3f66c4], count: 16, power: 1.3 },
  model: () => { const s = sc(); s.add(cell().build(), { p: [0, 1.25, 0], r: [-0.6, 0, 0] }); s.cyl(GREY, 0.06, 0.08, 1.2, { p: [0, 0.6, -0.06] }, 'y', 8).cyl(DARK, 0.3, 0.36, 0.1, { p: [0, 0.05, -0.06] }, 'y', 8); strut(s, GREY, [0, 0.7, -0.06], [0, 0.95, 0.34], 0.05); return s.build(); },
  colliders: [{ k: 'box', half: [1.2, 0.72, 0.05], p: [0, 1.25, 0], rx: -0.6 }, { k: 'cyl', r: 0.09, h: 1.2, p: [0, 0.6, -0.06] }],
  onDestroy(p, _h, w) { toss(p, w, 'mars-cell', () => { const s = sc().box(STEEL, 2.4, 0.06, 0.06, { p: [0, 0.72, 0] }).box(STEEL, 0.06, 1.44, 0.06, { p: [-1.17, 0, 0] }).box(STEEL, 2.4, 0.06, 0.06, { p: [0, -0.72, 0] }).box(['ceramic', '#1c3a86'], 0.9, 0.66, 0.03, { p: [-0.7, -0.33, 0] }); return s.build(); }, { at: [0, 1.3, 0], up: 6, out: 2, spin: 6, life: 8, mass: 14 }); w.fx.burst(p.center, 'sparks', 8, 1); },
};
const O2: D = {
  id: 'oxygen_tank', name: 'Breathing Material', value: 150, hp: 36, material: 'metal', mass: 55, instanced: true, shatter: { colors: [0x5fc0e8, 0xf2efe8], count: 8 },
  model: () => sc().lathe(['paint', '#4fb6e6'], [[0, 0.04], [0.2, 0.05], [0.25, 0.1], [0.25, 1.12], [0.2, 1.26], [0.1, 1.33], [0, 1.34]], undefined, 16).lathe(WHITE, [[0.253, 0.86], [0.253, 1]], undefined, 16).cyl(['gold', '#d9a441'], 0.045, 0.05, 0.12, { p: [0, 1.38, 0] }, 'y', 8).torus(RED, 0.08, 0.018, { p: [0, 1.45, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 10).tube(DARK, 0.26, 0.22, 0.08, { p: [0, 0.04, 0] }, 'y', 14).add(wrapSign('AIR\n(YOURS)', 0.254, 0.34, 2, 0.52, { bg: '#f2efe8', fg: '#1a4f9a' })).build(),
  colliders: [{ k: 'cyl', r: 0.255, h: 1.36, p: [0, 0.69, 0] }],
  // One hole and it is a spacecraft.
  onHit(p, h, w) { if (p.state.doom !== undefined) return h.source !== 'script'; if (h.source !== 'bullet' && h.damage < p.hp) return; if (h.source === 'script') return; const ex = h.source === 'bullet' ? toLocal(p, h.point).setY(0).normalize() : v3(rand(-1, 1), 0, rand(-1, 1)).normalize(); ex.y = rand(-0.9, -0.2); p.state.ex = ex.normalize(); p.state.doom = p.state.doomLen = rand(1.8, 2.8); p.state.wob = rand(-0.05, 0.05); w.audio.play('hiss', { pos: p.center, pitch: 1.1, gain: 1 }); return true; },
  onUpdate(p, dt, w) { if (!ticking(p, dt, w)) return; const e = thrust(p, dt, w, p.state.ex, 26, 3, p.state.wob); if (every(p, 'j', 0.035, dt)) w.fx.smoke(p.center, e.clone().multiplyScalar(6), 0.4, 0xe8f6ff, 0.8); },
  onDestroy(p, _h, w) { const c = p.center.clone(); w.explode(c, { style: 'propane', radius: 4.2, damage: 130, force: 11 }); if (c.y > 6) brag(w, c, 'ORBITAL AIR', 250); },
};
const fuel: D = {
  id: 'mars_barrel', name: 'Rocket Fuel, Not a Drink', value: 130, hp: 30, material: 'metal', mass: 60, instanced: true, burns: true, explosive: { style: 'fuel', radius: 5.2, damage: 170, force: 12 }, shatter: { colors: [0xe2451e, 0xf2efe8], count: 9 },
  model: () => { const s = sc().cyl(RED, 0.3, 0.3, 0.9, { p: [0, 0.47, 0] }, 'y', 16).cyl(WHITE, 0.304, 0.304, 0.34, { p: [0, 0.47, 0] }, 'y', 16, true); for (const y of [0.05, 0.27, 0.67, 0.9]) s.torus(RED, 0.3, 0.018, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 14); s.cyl(DARK, 0.05, 0.05, 0.04, { p: [0.14, 0.94, 0] }, 'y', 8); for (const r of [0, Math.PI]) s.add(wrapSign('ROCKET FUEL\nNOT A DRINK', 0.307, 0.3, 2.4, 0.47, NASA, r)); return s.build(); },
  colliders: [{ k: 'cyl', r: 0.31, h: 0.94, p: [0, 0.47, 0] }],
  onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) w.fx.jet(h.point, h.normal, 'gas', 0.7); },
  onDestroy(p, _h, w) { toss(p, w, 'mars-lid', () => sc().cyl(RED, 0.3, 0.3, 0.03, { p: [0, 0.92, 0] }, 'y', 14).build(), { up: 15, out: 1, spin: 15, life: 8, mass: 3, trail: 'fire' }); },
};
const dish = () => { const s = sc().lathe(WHITE, [[0.05, 0], [0.5, 0.07], [0.95, 0.24], [1.3, 0.5], [1.32, 0.5], [0.96, 0.2], [0.5, 0.02], [0.05, -0.06]], undefined, 20).cyl(DARK, 0.07, 0.1, 0.16, { p: [0, 0.86, 0] }, 'y', 8).ico(['glow', '#ff4a2a'], 0.045, 0, { p: [0, 0.97, 0] }); for (let i = 0; i < 3; i++) strut(s, STEEL, [Math.sin(i * 2.09) * 0.9, 0.24, Math.cos(i * 2.09) * 0.9], [0, 0.82, 0], 0.035); return s; };
const antenna: D = {
  id: 'antenna_dish', name: 'Phone Home', value: 700, hp: 130, material: 'metal', mass: 300, fixed: true,
  model: () => { const s = sc().cyl(GREY, 0.16, 0.24, 1.7, { p: [0, 0.95, 0] }, 'y', 10).box(DARK, 0.4, 0.36, 0.4, { p: [0, 1.85, 0] }).cyl(GREY, 0.8, 0.9, 0.14, { p: [0, 0.07, 0] }, 'y', 10).box(WHITE, 0.62, 0.8, 0.3, { p: [0, 0.6, 0.5] }).box(['glow', '#ff4a2a'], 0.06, 0.06, 0.02, { p: [0.22, 0.92, 0.66] }).sign('YOUR CALL IS\nIMPORTANT TO US', 0.56, 0.34, HAZ, { p: [0, 0.62, 0.655] }); for (const x of [-0.6, 0.6]) strut(s, GREY, [x, 0.1, -0.3], [x * 0.2, 1.3, 0], 0.06); const d = sc('dish'); d.add(dish().build(), { r: [0.85, 0, 0], p: [0, 0.22, 0.08] }); const g = d.build(); g.name = 'dish'; g.position.set(0, 2, 0); s.add(g); return s.build(); },
  colliders: [{ k: 'cyl', r: 0.3, h: 2, p: [0, 1, 0] }, { k: 'box', half: [0.32, 0.4, 0.16], p: [0, 0.6, 0.5] }, { k: 'ball', r: 0.95, p: [0, 2.75, 0] }],
  onUpdate(p, dt) { const o = p.state.o ??= p.object!.getObjectByName('dish'); o.rotation.y += dt * 0.35; },
  onDestroy(p, _h, w) { const c = world(p, 0, 2.2, 0); w.explode(c, { style: 'electric', radius: 3, damage: 40, force: 7 }); detach(p, w, 'dish', { vel: v3(rand(-3, 3), 11, rand(-3, 3)), spinV: v3(0.6, 17, 0.4), life: 12, mass: 30 }); toss(p, w, 'mars-apole', () => sc().cyl(GREY, 0.16, 0.24, 1.7, { p: [0, 0.95, 0] }, 'y', 8).box(DARK, 0.4, 0.36, 0.4, { p: [0, 1.85, 0] }).build(), { up: 4, out: 2, spin: 4, life: 8, mass: 60, trail: 'smoke' }); brag(w, c, 'CALL ENDED', 150); return true; },
};

// ───────────────────────── small things ─────────────────────────
const XTAL = [['#a763ff', '#e6c8ff'], ['#36c9e8', '#d2fbff'], ['#ff5fa8', '#ffd3e8']] as const;
const crystal: D = {
  id: 'crystal_cluster', name: 'Priceless Mineral', value: 140, hp: 26, material: 'glass', mass: 200, fixed: true, instanced: true, variants: 3, sound: 'break_glass', shatter: { colors: [0xb06cff, 0xe6c8ff], count: 18, power: 1.4 },
  model: (v) => { const s = sc(), r = makeRng(v * 7 + 3), [lo, hi] = XTAL[v]!; for (let i = 0; i < 7; i++) { const a = i * 2.4, d = i ? 0.16 + r() * 0.24 : 0, h = i ? 0.45 + r() * 0.6 : 1.3, w = 0.09 + h * 0.09, t = d * 1.3, x = Math.sin(a), z = Math.cos(a), q = [z * t, 0, -x * t] as const; s.cyl(['ceramic', i % 3 ? lo : hi], w, w * 1.15, h, { p: [x * (d + (h / 2) * t), (h / 2) * 0.96, z * (d + (h / 2) * t)], r: q }, 'y', 6).cone(['glow', hi], w, w * 1.7, { p: [x * (d + (h + w * 0.8) * t), h * 0.96 + w * 0.8, z * (d + (h + w * 0.8) * t)], r: q }, 'y', 6); } return s.ico(['matte', '#7a3a26'], 0.42, 0, { s: [1.2, 0.3, 1.1] }).build(); },
  colliders: [{ k: 'cyl', r: 0.36, h: 1.3, p: [0, 0.65, 0] }], onDestroy(p, _h, w) { w.audio.play('bell', { pos: p.center, gain: 0.5, pitch: rand(1.6, 2.4) }); w.fx.light(p.center, new THREE.Color(XTAL[p.variant]![0]).getHex(), 5, 7, 0.2); },
};
const spud = () => sc().ico(['matte', '#b98a52'], 0.09, 1, { s: [1.25, 0.85, 0.9] }).build();
const potato: D = {
  id: 'potato_planter', name: 'Dinner', value: 70, hp: 20, material: 'wood', mass: 40, instanced: true, shatter: { colors: [0xe8e4da, 0x5a3a26], count: 10 },
  model: () => { const s = sc().box(WHITE, 1.5, 0.42, 0.06, { p: [0, 0.29, 0.31] }).box(WHITE, 1.5, 0.42, 0.06, { p: [0, 0.29, -0.31] }).box(WHITE, 0.06, 0.42, 0.6, { p: [0.72, 0.29, 0] }).box(WHITE, 0.06, 0.42, 0.6, { p: [-0.72, 0.29, 0] }).box(['matte', '#4a2e20'], 1.4, 0.3, 0.58, { p: [0, 0.27, 0] }), r = makeRng(5); for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.24]) s.box(DARK, 0.08, 0.1, 0.08, { p: [x, 0.05, z] }); for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36, h = 0.3 + r() * 0.16; for (let k = 0; k < 4; k++) { const a = k * 1.57 + r(); s.ico(['matte', k % 2 ? '#4f9a3a' : '#79bd4c'], 0.12, 0, { p: [x + Math.sin(a) * 0.1, 0.42 + h * (0.4 + k * 0.16), Math.cos(a) * 0.1], s: [1.2, 0.55, 1] }); } } for (let i = 0; i < 5; i++) s.ico(['matte', '#b98a52'], 0.06, 0, { p: [-0.58 + i * 0.29, 0.44, r() * 0.36 - 0.18] }); return s.sign('POTATO', 0.6, 0.18, { bg: '#1f7a4a', fg: '#fff' }, { p: [0, 0.3, 0.345] }).build(); },
  colliders: [{ k: 'box', half: [0.76, 0.26, 0.35], p: [0, 0.26, 0] }], onDestroy(p, _h, w) { for (let i = 0; i < 3; i++) fling(w, 'mars-spud', spud, p.center, v3(rand(-3, 3), rand(4, 9), rand(-3, 3)), { life: 7, mass: 0.4 }); w.fx.burst(p.center, 'dust', 8, 1); },
};
const cloth = (text: string, w: number, h: number, style: SignStyle) => { const g = new THREE.PlaneGeometry(w, h, 10, 1), a = g.attributes.position!; for (let i = 0; i < a.count; i++) { const x = a.getX(i) + w / 2; a.setXYZ(i, x, a.getY(i) - x * 0.05, Math.sin(x * 5) * 0.07 * Math.min(1, x * 2)); } g.computeVertexNormals(); const back = g.clone().rotateY(Math.PI).scale(-1, 1, 1), mat = signMaterial(signTexture(text, { w: 512, h: Math.round((512 * h) / w), ...style })), o = new THREE.Group(); o.add(new THREE.Mesh(g, mat)); { const p = back.attributes.position!, src = g.attributes.position!, ix = back.index!; for (let i = 0; i < p.count; i++) p.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i) - 0.004); for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } back.computeVertexNormals(); const uv = back.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } o.add(new THREE.Mesh(back, mat)); return o; };
const FLAGS = [{ t: 'MARS\nUNDER NEW\nMANAGEMENT', h: 2.7, s: { bg: '#f0641e', fg: '#fff', border: '#fff' } }, { t: '1', h: 2.1, s: { bg: '#d8301c', fg: '#fff' } }];
const flag: D = {
  id: 'mars_flag', name: 'Territorial Claim', value: 110, hp: 10, material: 'metal', mass: 8, fixed: true, instanced: true, variants: 2, shatter: { colors: [0xf0641e, 0xc3c8cd], count: 6 },
  model: (v) => { const f = FLAGS[v]!, s = sc().cyl(STEEL, 0.025, 0.03, f.h, { p: [0, f.h / 2, 0] }, 'y', 8).ico(FOIL, 0.05, 0, { p: [0, f.h, 0] }).cyl(DARK, 0.12, 0.16, 0.08, { p: [0, 0.04, 0] }, 'y', 8); s.add(cloth(f.t, v ? 0.7 : 1.3, v ? 0.45 : 0.82, f.s), { p: [0.03, f.h - (v ? 0.28 : 0.48), 0] }); return s.build(); },
  colliders: (v) => [{ k: 'cyl', r: 0.06, h: FLAGS[v]!.h, p: [0, FLAGS[v]!.h / 2, 0] }, { k: 'box', half: [v ? 0.35 : 0.65, v ? 0.22 : 0.41, 0.05], p: [v ? 0.38 : 0.68, FLAGS[v]!.h - (v ? 0.28 : 0.48), 0] }],
  onDestroy(p, _h, w) { toss(p, w, `mars-flag${p.variant}`, () => sc().cyl(STEEL, 0.025, 0.03, 1.6, { p: [0, 0.8, 0] }, 'y', 6).box(['matte', p.variant ? '#d8301c' : '#f0641e'], 0.9, 0.5, 0.03, { p: [0.48, 1.3, 0] }).build(), { at: [0, 0.6, 0], up: 10, out: 1, spin: 10, life: 9, mass: 3 }); },
};
const LOOT = ['DUCT TAPE', 'MORE\nDUCT TAPE', 'BOARD GAMES\n(ONE LEFT)'];
const crate: D = {
  id: 'supply_crate', name: 'Essential Supplies', value: 80, hp: 34, material: 'plastic', mass: 30, instanced: true, variants: 3, bursts: [['paper', 8]], shatter: { colors: [0xe6e2d8, 0x8a9299, 0xf0641e], count: 12 },
  model: (v) => { const s = sc().box(['polymer', v === 2 ? '#c8d2d6' : '#e6e2d8'], 0.92, 0.92, 0.92, { p: [0, 0.5, 0] }), c: Surf = v === 2 ? TEAL : v ? BLUE : ORANGE; for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) s.box(c, 0.1, 1, 0.1, { p: [x, 0.5, z] }); for (const y of [0.05, 0.95]) for (const k of [-0.45, 0.45]) s.box(DARK, 0.86, 0.08, 0.06, { p: [0, y, k] }).box(DARK, 0.06, 0.08, 0.86, { p: [k, y, 0] }); for (const k of [0, Math.PI]) s.sign(LOOT[v]!, 0.7, 0.34, { bg: '#f2efe8', fg: '#1d2026' }, { p: [0, 0.52, k ? -0.465 : 0.465], r: [0, k, 0] }); return s.build(); },
  colliders: [{ k: 'box', half: [0.5, 0.5, 0.5], p: [0, 0.5, 0] }], onDestroy(p, _h, w) { if (p.variant < 2) for (let i = 0; i < 2; i++) fling(w, 'mars-tape', () => sc().tube(GREY, 0.09, 0.055, 0.07, undefined, 'z', 14).build(), p.center, v3(rand(-3, 3), rand(4, 8), rand(-3, 3)), { life: 6, mass: 0.3, spin: 12 }); },
};
const seat = () => sc().torus(WHITE, 0.17, 0.035, { p: [0, 0.5, 0.06], r: [Math.PI / 2, 0, 0], s: [1, 1.2, 1] }, 6.283, 16);
const toilet: D = {
  id: 'space_toilet', name: 'Low-Gravity Throne', value: 160, hp: 16, material: 'ceramic', mass: 40, instanced: true, bursts: [['water', 24]], shatter: { colors: [0xffffff, 0xdfe7ea], count: 16 },
  model: () => { const C: Surf = ['ceramic', '#f7f8f6'], s = sc().lathe(C, [[0.15, 0], [0.17, 0.05], [0.12, 0.2], [0.2, 0.42], [0.22, 0.48]], { p: [0, 0, 0.06], s: [1, 1, 1.2] }, 16).rbox(C, 0.44, 0.42, 0.2, 0.04, { p: [0, 0.72, -0.26] }, 1).box(C, 0.26, 0.5, 0.2, { p: [0, 0.25, -0.2] }).rbox(STEEL, 0.48, 0.05, 0.24, 0.02, { p: [0, 0.95, -0.26] }, 1).pipe(ORANGE, [[0.2, 0.7, -0.3], [0.42, 0.75, -0.2], [0.4, 0.3, 0], [0.22, 0.12, 0.1]], 0.04, 14, 7).box(BLACK, 0.5, 0.025, 0.06, { p: [0, 0.55, 0.06] }).box(STEEL, 0.09, 0.035, 0.09, { p: [0, 0.555, 0.06] }).box(DARK, 0.5, 0.04, 0.8, { p: [0, 0.02, -0.02] }); s.add(seat().build()); return s.sign('FASTEN SEATBELT', 0.4, 0.12, HAZ, { p: [0, 0.76, -0.155] }).build(); },
  colliders: [{ k: 'box', half: [0.25, 0.26, 0.36], p: [0, 0.26, -0.02] }, { k: 'box', half: [0.23, 0.24, 0.12], p: [0, 0.74, -0.26] }],
  onDestroy(p, _h, w) { toss(p, w, 'mars-seat', () => seat().build(), { up: 14, out: 1, spin: 14, life: 9, mass: 2 }); w.fx.jet(p.pos.clone().setY(0.2), v3(0, 1, 0), 'water', 2.4); brag(w, p.center, 'HOUSTON', 120); },
};

// ───────────────────────── greenhouse ─────────────────────────
const frame: PropDef = {
  id: 'mars_frame' as never, name: 'Glass House', value: 1400, hp: 420, material: 'metal', mass: 1500, fixed: true, shatter: { colors: [0xf2efe8, 0xa7a9a8], count: 24 }, model: () => { const s = sc(); RIB(s, WHITE, GREY); return s.build(); },
  colliders: [...Array.from({ length: 8 }, (_, i) => { const a = i * 0.7854 + 0.3927; return { k: 'cyl' as const, r: 0.1, h: 2.3, p: [Math.sin(a) * GR, 1.15, Math.cos(a) * GR] as const }; }), { k: 'cyl', r: 1.2, h: 0.2, p: [0, 3.85, 0] }],
  onDestroy(p, _h, w) { const c = p.center.clone(); let n = 0; for (const q of w.near(p.pos, 6)) if (q.def.id === PANE.id) { const k = n++; w.after(0.02 + k * 0.045, () => w.destroy(q, { source: 'chain', point: c })); } if (n > 5) brag(w, c, 'GLASS HOUSE', 500); w.audio.play('glass_rain', { pos: c }); for (let i = 0; i < 5; i++) toss(p, w, 'mars-rib', () => { const s = sc(); strut(s, WHITE, [-1.6, 0, 0], [1.6, 0, 0], 0.13); strut(s, GREY, [1.6, 0, 0], [2.5, 1.2, 0], 0.09); return s.build(); }, { at: [Math.sin(i * 1.26) * 3, 2, Math.cos(i * 1.26) * 3], up: 7, out: 3, spin: 5, life: 9, mass: 40 }); puff(w, c, 3); },
};
/** A deadpan sign on two legs. Shoot it if you disagree. */
export const SIGNS: [string, SignStyle?][] = [['WELCOME TO MARS\nPOPULATION: 0\n(EVERYONE WENT HOME)', NASA], ['HOLE 1\nPAR 400', { bg: '#1f7a4a', fg: '#fff', border: '#fff' }], ['NO SWIMMING', HAZ], ['STAFF ONLY\n(ROBOTS)', { bg: '#1c1430', fg: '#8dff6a', border: '#8dff6a' }], ['LAST ONE OUT\nPLEASE TURN OFF\nTHE SUN', NASA], ['NOW HIRING\nHEADS WANTED', { bg: '#1c1430', fg: '#8dff6a', border: '#8dff6a' }], ['PICNIC AREA\nBRING OWN AIR', { bg: '#7a4a26', fg: '#ffe9c8' }], ['FAMILY PARKING', { bg: '#2a6fc4', fg: '#fff', border: '#fff' }]];
const board: PropDef = {
  id: 'mars_sign' as never, name: 'Official Notice', value: 60, hp: 14, material: 'metal', mass: 30, fixed: true, variants: SIGNS.length, instanced: true, shatter: { colors: [0xf2efe8, 0x34373d], count: 8 },
  model: (v) => { const [t, st] = SIGNS[v]!, w = v ? 1.9 : 3, h = v ? 0.95 : 1.5, y = v ? 1.5 : 1.75, s = sc().box(DARK, w + 0.08, h + 0.08, 0.05, { p: [0, y, -0.03] }); for (const x of [-w * 0.36, w * 0.36]) s.box(GREY, 0.09, y + h * 0.4, 0.09, { p: [x, (y + h * 0.4) / 2, -0.09] }).cyl(GREY, 0.18, 0.22, 0.06, { p: [x, 0.03, -0.09] }, 'y', 8); bolts(s, STEEL, [-1, 1].flatMap((x) => [-1, 1].map((q) => [x * (w / 2 - 0.05), y + q * (h / 2 - 0.05), 0.01] as const)), 0.025); return s.sign(t, w, h, st, { p: [0, y, 0.002] }).build(); },
  colliders: (v) => [{ k: 'box', half: [(v ? 1.9 : 3) / 2, (v ? 0.95 : 1.5) / 2, 0.05], p: [0, v ? 1.5 : 1.75, -0.03] }, ...[-0.36, 0.36].map((x) => ({ k: 'box' as const, half: [0.06, 0.6, 0.06] as const, p: [x * (v ? 1.9 : 3), 0.6, -0.09] as const }))],
  onDestroy(p, _h, w) { toss(p, w, `mars-sign${p.variant}`, () => board.model(p.variant).clone(true), { up: p.state.bow ? 11 : 7, out: 2, spin: p.state.bow ? 11 : 7, life: 8, mass: 14 }); },
};
export const MARS: PropDef[] = [rover, habitat, solar, O2, antenna, lander, crystal, potato, flag, crate, fuel, golfCart, toilet, PANE, frame, board, ...XENO];
