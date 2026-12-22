import * as THREE from 'three';
import type { HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { Blob, type Prim } from '../smash/blob';
import { toss } from '../boom/kit';
import { at, detach, knock, pick, rand, smash, stages, topple } from '../smash/util';
import { addSpare, curio, spare } from './museum-art';

type V = [number, number, number];
const V2 = (p: readonly (readonly number[])[]) => p.map((q) => new THREE.Vector2(q[0], q[1]));
const MARBLE = ['ceramic', '#efe8da'] as const satisfies Surf, VEIN = ['ceramic', '#cfc4b0'] as const satisfies Surf, CHIPS = [0xefe8da, 0xf8f4ea, 0xcfc4b0];

// ── marble menagerie: body and head are separate, because heads come off statues first ──
interface Beast { body: Prim[]; head: Prim[]; b: [V, V]; h: [V, V]; eyes?: [number, number, number, number]; beak?: boolean; say: string }
const BEASTS: Beast[] = [
  { // duck, wings out, on the prow of something
    body: [{ a: [0, 0.78, -0.12], r: [0.3, 0.3, 0.46], k: 0.1 }, { a: [0, 0.9, 0.2], b: [0, 1.28, 0.3], ra: 0.2, rb: 0.115, k: 0.14 }, { a: [0, 0.86, -0.5], b: [0, 1.06, -0.76], ra: 0.17, rb: 0.05, k: 0.12 }, { a: [0.2, 0.9, 0.05], b: [0.72, 1.36, -0.22], ra: 0.13, rb: 0.07, k: 0.1, m: true }, { a: [0.4, 1.02, -0.1], b: [0.8, 1.06, -0.42], ra: 0.09, rb: 0.05, k: 0.12, m: true }, { a: [0.3, 0.86, -0.12], b: [0.62, 0.8, -0.5], ra: 0.09, rb: 0.04, k: 0.12, m: true }, { a: [0.12, 0.6, 0.02], b: [0.12, 0.3, 0.06], ra: 0.09, rb: 0.05, k: 0.06, m: true }, { a: [0.12, 0.3, 0.06], b: [0.14, 0.28, 0.24], ra: 0.05, rb: 0.075, k: 0.03, m: true }],
    head: [{ a: [0, 1.38, 0.33], r: [0.155, 0.15, 0.17], k: 0.05 }, { a: [0, 1.34, 0.46], b: [0, 1.31, 0.63], ra: 0.075, rb: 0.055, k: 0.04 }, { a: [0.03, 1.31, 0.6], b: [0.04, 1.305, 0.68], ra: 0.045, rb: 0.035, k: 0.05, m: true }], b: [[-0.94, 0.16, -0.9], [0.94, 1.5, 0.48]], h: [[-0.24, 1.16, 0.08], [0.24, 1.6, 0.78]], eyes: [0.1, 1.42, 0.44, 0.024], say: 'QUACKED UP' },
  { // cat, loafing, looking at something more interesting
    body: [{ a: [0, 0.6, -0.12], r: [0.36, 0.33, 0.58], k: 0.12 }, { a: [0.16, 0.42, 0.36], b: [0.13, 0.36, 0.56], ra: 0.12, rb: 0.09, k: 0.1, m: true }, { a: [0.2, 0.46, -0.44], r: [0.22, 0.2, 0.26], k: 0.1, m: true }, { a: [0, 0.76, 0.26], b: [0, 0.9, 0.38], ra: 0.23, rb: 0.17, k: 0.12 }, { a: [0.3, 0.36, -0.5], b: [0.46, 0.35, 0.02], ra: 0.075, rb: 0.07, k: 0.06 }, { a: [0.46, 0.35, 0.02], b: [0.34, 0.35, 0.36], ra: 0.07, rb: 0.055, k: 0.06 }],
    head: [{ a: [0, 1.1, 0.46], r: [0.25, 0.21, 0.21], k: 0.05 }, { a: [0.15, 1.24, 0.42], b: [0.19, 1.38, 0.4], ra: 0.085, rb: 0.02, k: 0.04, m: true }, { a: [0.05, 1.04, 0.63], r: [0.075, 0.055, 0.06], k: 0.04, m: true }, { a: [0, 1.09, 0.67], r: [0.03, 0.022, 0.03], k: 0.02 }], b: [[-0.6, 0.2, -0.82], [0.6, 1.1, 0.74]], h: [[-0.34, 0.84, 0.18], [0.34, 1.46, 0.78]], eyes: [0.105, 1.14, 0.645, 0.03], say: 'CATASTROPHE' },
  { // elephant, sitting, trying to be discreet
    body: [{ a: [0, 0.66, -0.12], r: [0.44, 0.46, 0.44], k: 0.12 }, { a: [0, 0.98, 0.02], r: [0.33, 0.34, 0.3], k: 0.14 }, { a: [0.26, 0.44, 0.1], b: [0.32, 0.36, 0.52], ra: 0.17, rb: 0.15, k: 0.08, m: true }, { a: [0.3, 1.04, 0.14], b: [0.3, 0.76, 0.42], ra: 0.13, rb: 0.1, k: 0.08, m: true }],
    head: [{ a: [0, 1.42, 0.16], r: [0.28, 0.27, 0.26], k: 0.07 }, { a: [0.3, 1.42, 0.06], r: [0.23, 0.26, 0.055], k: 0.05, m: true }, { a: [0, 1.32, 0.38], b: [0, 1.12, 0.58], ra: 0.13, rb: 0.09, k: 0.08 }, { a: [0, 1.12, 0.58], b: [0, 1.2, 0.8], ra: 0.09, rb: 0.07, k: 0.06 }, { a: [0, 1.2, 0.8], b: [0, 1.48, 0.86], ra: 0.07, rb: 0.055, k: 0.05 }, { a: [0.13, 1.24, 0.36], b: [0.16, 1.16, 0.6], ra: 0.045, rb: 0.018, k: 0.02, m: true }], b: [[-0.6, 0.16, -0.62], [0.6, 1.36, 0.74]], h: [[-0.6, 1.0, -0.14], [0.6, 1.76, 1.0]], eyes: [0.14, 1.49, 0.37, 0.026], say: 'EVERYONE NOTICED' },
];
const beastBase = (k: ReturnType<typeof curio>) => k.geo(MARBLE, new THREE.LatheGeometry(V2([[0, 0], [0.62, 0], [0.62, 0.07], [0.55, 0.1], [0.53, 0.2], [0.58, 0.25], [0, 0.26]]), 24)).geo(VEIN, new THREE.TorusGeometry(0.555, 0.022, 6, 24).rotateX(Math.PI / 2), { p: [0, 0.105, 0] });
function beast(v: number) {
  const B = BEASTS[v]!, k = curio(); k.geo(MARBLE, new Blob(B.body).mesh(B.b[0], B.b[1], 0.07)); beastBase(k);
  const g = k.build(), hd = new Blob(B.head), h = curio('head').geo(MARBLE, hd.mesh(B.h[0], B.h[1], 0.043)); if (B.eyes) for (const s of [-1, 1]) { const e = hd.hit([s * B.eyes[0], B.eyes[1], 1.4], [0, 0, -1]); h.sphere(VEIN, B.eyes[3], { p: [e.x, e.y, e.z], s: [1, 1, 0.5] }, 8); }
  const o = h.build(); o.name = 'head'; g.add(o); return g;
}
function beastHit(p: Prop, h: HitInfo, w: WorldApi) {
  w.fx.burst(h.point, 'dust', 5, 0.7); if (h.source === 'bullet') w.fx.shatter({ center: h.point.clone(), size: new THREE.Vector3(0.12, 0.12, 0.12), material: 'ceramic', colors: CHIPS, count: 4, from: h.point.clone().addScaledVector(h.dir, 0.2) });
  stages(p, h, [0.55], () => { const o = detach(p, 'head'); if (!o) return; w.debris(o, { vel: knock(h, 2.4, 4), mass: 14 }); w.audio.play('break_concrete', { pos: h.point, gain: 0.8, pitch: 1.3 }); w.bonus(at(p, 0, 1.7, 0.3), 'NOW IT IS CLASSICAL', 75); });
}

// ── large stone head ──
const HEAD: Prim[] = [
  { a: [0, 0.75, -0.08], b: [0, 1.95, -0.14], ra: 0.42, rb: 0.4, k: 0.2 }, { a: [0.2, 0.7, 0.08], b: [0.2, 2.1, 0.0], ra: 0.26, rb: 0.24, k: 0.15, m: true }, { a: [0, 0.2, -0.1], b: [0, 0.6, -0.1], ra: 0.5, rb: 0.4, k: 0.2 },
  { a: [-0.3, 1.86, 0.27], b: [0.3, 1.86, 0.27], ra: 0.13, rb: 0.13, k: 0.07 }, { a: [0, 1.8, 0.34], b: [0, 1.32, 0.52], ra: 0.085, rb: 0.13, k: 0.06 }, { a: [0.1, 1.28, 0.44], r: [0.09, 0.07, 0.09], k: 0.05, m: true }, // brow, nose
  { a: [-0.16, 1.07, 0.35], b: [0.16, 1.07, 0.35], ra: 0.06, rb: 0.06, k: 0.03 }, { a: [-0.14, 0.95, 0.34], b: [0.14, 0.95, 0.34], ra: 0.065, rb: 0.065, k: 0.03 }, { a: [-0.12, 0.72, 0.34], b: [0.12, 0.72, 0.34], ra: 0.14, rb: 0.14, k: 0.1 }, { a: [0.47, 1.9, -0.06], b: [0.45, 1.05, -0.02], ra: 0.05, rb: 0.085, k: 0.05, m: true }, // lips, chin, ears
];
const ROCK = [0x8b847a, 0x6d675f, 0xa39c90];
function stone(v: number) {
  const k = curio(), b = new Blob(HEAD), g = b.mesh([-0.66, 0.02, -0.7], [0.66, 2.5, 0.74], 0.115), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 23 + p.getY(i) * 11) * Math.sin(p.getZ(i) * 19 + p.getY(i) * 17) * 0.012; p.setXYZ(i, p.getX(i) + n, p.getY(i), p.getZ(i) + n); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); k.geo(['matte', v ? '#93806c' : '#8b847a'], f); for (const s of [-1, 1]) k.sphere(['matte', '#4a4540'], 0.13, { p: [s * 0.21, 1.66, 0.3], s: [1.1, 0.62, 0.5] }, 9); k.cyl(['matte', '#6d675f'], 0.62, 0.7, 0.14, { p: [0, 0.07, -0.05] }, 'y', 12);
  if (v === 1) { for (const s of [-1, 1]) k.rbox(['paint', '#101014'], 0.36, 0.22, 0.06, 0.05, { p: [s * 0.22, 1.7, 0.47], r: [0.05, s * 0.18, 0] }); k.box(['paint', '#101014'], 0.2, 0.05, 0.05, { p: [0, 1.76, 0.52] }); for (const s of [-1, 1]) k.box(['paint', '#101014'], 0.04, 0.05, 0.56, { p: [s * 0.42, 1.76, 0.2] }); }
  if (v === 2) { k.cone(['paint', '#f03c8a'], 0.3, 0.72, { p: [0, 2.68, -0.1], r: [-0.08, 0, 0.1] }, 'y', 16); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.3 * (1 - i / 11); k.sphere(['paint', i % 2 ? '#ffd83a' : '#3cc8f0'], 0.035, { p: [Math.sin(a) * r - i * 0.007, 2.36 + i * 0.066, -0.1 + Math.cos(a) * r], s: 1 }, 6); } k.sphere(['paint', '#ffd83a'], 0.075, { p: [-0.035, 3.05, -0.13] }, 8); }
  return k.build();
}

// ── modern art ──
const SHAPES = [['banana-a', '#e8281c'], ['shape-b', '#1c56c8'], ['shape-c', '#ffc81c'], ['shape-d', '#1a1a1e'], ['shape-e', '#28a05c']] as const;
function shape(i: number) {
  const k = curio(), c = ['paint', SHAPES[i]![1]] as const; if (i === 0) k.box(c, 0.8, 0.5, 0.7, { p: [0, 0.25, 0], r: [0, 0.3, 0] }); if (i === 1) k.cyl(c, 0.3, 0.3, 0.42, { p: [0.05, 0.71, 0] }, 'y', 20); if (i === 2) k.sphere(c, 0.32, { p: [-0.04, 1.22, 0.02] }, 16);
  if (i === 3) k.box(c, 0.9, 0.12, 0.34, { p: [0.06, 1.58, 0], r: [0, 0.5, 0.05] }); if (i === 4) { k.cone(c, 0.24, 0.5, { p: [0.02, 1.89, 0] }, 'y', 4); k.torus(['gold', '#f0c04a'], 0.14, 0.035, { p: [0.02, 2.28, 0] }, Math.PI * 2, 16); } return k.build();
}
const peel = (half: number) => { const pts = [[0.1, 0, 0.04], [-0.1, 0.26, 0.02], [-0.2, 0.62, 0], [-0.2, 1.02, 0], [-0.08, 1.42, 0], [0.13, 1.72, 0], [0.2, 1.84, 0]].map((q) => q as V), r = [0.1, 0.19, 0.245, 0.25, 0.2, 0.1, 0.06], pr: Prim[] = []; for (let i = 0; i < 6; i++) if (half === 2 || (half === 0) === i < 3) pr.push({ a: pts[i]!, b: pts[i + 1]!, ra: r[i], rb: r[i + 1], k: 0.06 }); return new Blob(pr).mesh([-0.56, half === 1 ? 0.7 : -0.12, -0.34], [0.36, half === 0 ? 1.3 : 2, 0.36], 0.062); };
function banana(half = 2) { const k = curio(); k.geo(['paint', '#ffd21c'], peel(half), { p: [0.03, 0.14, 0] }); if (half !== 1) k.sphere(['matte', '#4a3414'], 0.085, { p: [0.13, 0.08, 0.04] }, 8); if (half !== 0) k.cyl(['matte', '#7a6a20'], 0.05, 0.07, 0.2, { p: [0.26, 2.06, 0], r: [0, 0, -0.3] }, 'y', 7); return k.build(); }
const plunger = () => curio().geo(['paint', '#d8301c'], new THREE.LatheGeometry(V2([[0.3, 0], [0.42, 0.02], [0.44, 0.1], [0.36, 0.34], [0.2, 0.5], [0.12, 0.62], [0.12, 0.7], [0, 0.72]]), 20)).cyl(['wood', '#c08a48'], 0.06, 0.065, 1.5, { p: [0, 1.4, 0] }, 'y', 10).sphere(['wood', '#c08a48'], 0.085, { p: [0, 2.16, 0] }, 10).torus(['gold', '#f0c04a'], 0.09, 0.02, { p: [0, 0.74, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 12).build();
function modern(v: number) { if (v === 0) return banana(); if (v === 2) return plunger(); const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(shape(i)); return g; }
function modernDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const v = p.variant, c = p.center.clone();
  if (v === 0) { toss(p, w, 'mus-ban0', () => spare('mus-ban0'), { up: 4, out: 2, mass: 12 }); toss(p, w, 'mus-ban1', () => spare('mus-ban1'), { up: 7, out: 4, mass: 12 }); w.bonus(c, pick(['BANANA SPLIT', 'SLIPPERY MARKET']), 150); return smash(p, h, w, { colors: [0xffd21c, 0xfff2b8, 0xe8b818], count: 18, material: 'fruit', bursts: [['juice', 16]] }); }
  if (v === 1) { for (let i = 0; i < 5; i++) toss(p, w, `mus-shape${i}`, () => spare(`mus-shape${i}`), { up: 2 + i * 1.3, out: 2.5, spin: 5, mass: 10 }); w.bonus(c, pick(['HELP ARRIVED', 'NOW UNTITLED (RUBBLE)']), 150); w.audio.play('clank', { pos: c, pitch: 0.8 }); return smash(p, h, w, { colors: [0xe8281c, 0x1c56c8, 0xffc81c, 0x28a05c], count: 10, material: 'plastic' }); }
  toss(p, w, 'mus-plunge', () => spare('mus-plunge'), { up: 11, out: 2, spin: 12, mass: 12 }); w.audio.play('pop', { pos: c, gain: 1.3, pitch: 0.6 }); w.audio.play('squeak', { pos: c, gain: 0.8 }); w.bonus(c, 'PLUNGE TAKEN', 150); w.fx.burst(p.pos.clone(), 'water', 24, 1.6); return true;
}

for (const i of [0, 1]) addSpare(`mus-ban${i}`, () => banana(i)); SHAPES.forEach((_, i) => addSpare(`mus-shape${i}`, () => shape(i))); addSpare('mus-plunge', plunger); addSpare('mus-base', () => beastBase(curio()).build());
export const STONY: PropDef[] = [
  { id: 'marble_statue', name: 'Marble Somebody', value: 450, hp: 95, material: 'ceramic', mass: 400, fixed: true, variants: 3, model: beast, colliders: (v) => [{ k: 'cyl', r: 0.6, h: 0.26, p: [0, 0.13, 0] }, { k: 'box', half: [v === 2 ? 0.44 : 0.36, v === 1 ? 0.35 : 0.5, 0.5], p: [0, v === 1 ? 0.6 : 0.76, -0.05] }, { k: 'box', half: [0.24, 0.24, 0.24], p: [0, [1.36, 1.12, 1.42][v]!, [0.4, 0.46, 0.22][v]!] }, ...(v === 0 ? [{ k: 'box', half: [0.76, 0.26, 0.14], p: [0, 1.05, -0.14] } as const] : [])], onHit: beastHit,
    onDestroy: (p, h, w) => { const o = detach(p, 'head'); if (o) w.debris(o, { vel: knock(h, 2, 5), mass: 14 }); toss(p, w, 'mus-base', () => spare('mus-base'), { up: 1.5, out: 0.5, spin: 2, mass: 60, life: 7 }); w.bonus(p.center, BEASTS[p.variant]!.say, 60); return smash(p, h, w, { colors: CHIPS, count: 32, power: 1.2, pitch: 0.75, sound: 'break_concrete', bursts: [['dust', 26]] }); } },
  { id: 'stone_head', name: 'Large Unimpressed Head', value: 1300, hp: 650, armor: 25, material: 'concrete', mass: 3000, fixed: true, variants: 3, model: stone, colliders: [{ k: 'box', half: [0.52, 1.2, 0.46], p: [0, 1.2, -0.04] }, { k: 'box', half: [0.13, 0.36, 0.12], p: [0, 1.5, 0.5] }],
    onHit: (p, h, w) => {
      w.fx.burst(h.point, 'dust', 5, 0.7); if (h.source === 'bullet' && h.damage < 25) { if ((p.state.n = (p.state.n ?? 0) + 1) % 6 === 2) w.bonus(h.point, pick(['UNIMPRESSED', 'IT HAS SEEN WORSE', 'NOT EVEN A BLINK']), 1); return; }
      stages(p, h, [0.75, 0.5, 0.25], (i) => { w.fx.shatter({ center: h.point.clone(), size: new THREE.Vector3(0.5, 0.5, 0.4), material: 'concrete', colors: ROCK, count: 12, power: 1.2 }); w.audio.play('break_concrete', { pos: h.point, gain: 0.9, pitch: 0.9 - i * 0.1 }); w.bonus(at(p, 0, 2.4, 0.4), ['ONE EYEBROW MOVED', 'MILDLY CONCERNED', 'STONE COLD'][i]!, 40 + i * 30); });
    },
    onDestroy: (p, h, w) => { // always forwards: most of them have a wall behind
      const f = new THREE.Vector3(rand(-0.2, 0.2), 0, 1).applyQuaternion(p.quat).normalize(); topple(p, { ...h, dir: f }, w, 900, 9); w.bonus(at(p, 0, 2.4, 0), 'FACEPLANT', 250); const c = p.pos.clone().addScaledVector(f, 1.7).setY(p.pos.y + 0.5);
      w.after(0.75, () => { w.shake(0.7); w.fx.burst(c, 'dust', 40, 1.6); w.audio.play('break_concrete', { pos: c, gain: 1.3, pitch: 0.55 }); for (const q of w.near(c, 1.2)) w.damage(q, { damage: 160, source: 'impact', point: c }); }); return smash(p, h, w, { colors: ROCK, count: 16, power: 0.8, bursts: [['dust', 24]] }); } },
  { id: 'modern_art', name: 'Important Modern Art', value: 600, hp: 60, material: 'plastic', mass: 60, fixed: true, variants: 3, model: modern, colliders: (v) => [{ k: 'box', half: v === 2 ? [0.4, 0.34, 0.4] : [0.4, 0.62, 0.34], p: [v ? 0 : -0.1, v === 2 ? 0.34 : 0.62, 0] }, { k: 'box', half: v === 2 ? [0.08, 0.75, 0.08] : [0.3, 0.5, 0.24], p: [v ? 0 : 0.0, v === 2 ? 1.44 : 1.7, 0] }], onDestroy: modernDie },
];
