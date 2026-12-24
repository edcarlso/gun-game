import * as THREE from 'three';
import type { ColliderSpec, HitInfo, MaterialKind, Prop, PropDef, V3, WorldApi } from '../core/types';
import type { LANDMARK_PROP_IDS } from '../core/catalog';
import type { Sculpt, Surf } from '../core/sculpt';
import { rand } from '../core/math';
import { sc, toss, v3 } from './boom/kit';
import { at, smash, stages, streak } from './smash/util';

const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx?: number): ColliderSpec => ({ k: 'box', half: [w / 2, h / 2, d / 2], p: [x, y, z], rx });
export const blast = (h: HitInfo) => (h.source === 'blast' ? 2.1 : 1);
/** Horizontal shove along the shot. A blast or a fall from above has little, so pick a side. */
export const along = (h: HitInfo) => { const f = v3(h.dir.x, 0, h.dir.z); if (f.lengthSq() < 0.04) f.set(rand(-1, 1), 0, rand(-1, 1)); return f.normalize(); };
/** Debris hook: noise and dust once, when a falling piece meets something. */
export function lands(w: WorldApi, sound: 'thud' | 'clank' | 'hit_wood', gain: number, shake = 0) {
  let y = NaN, v = 0, done = false;
  return (o: THREE.Object3D, dt: number) => {
    if (done || dt <= 0) return; const n = (o.position.y - y) / dt; y = o.position.y; if (!(n < 99)) return;
    if (v < -3.5 && n > v * 0.45) { done = true; w.audio.play(sound, { pos: o.position, gain, pitch: rand(0.65, 0.95) }); w.fx.burst(o.position.clone(), 'dust', Math.round(gain * 14), 1); if (shake) w.shake(shake); } v = n;
  };
}

// ───────────────────────── giant boot, gas station roof ─────────────────────────
const L: Surf = ['paint', '#b5562a'], D: Surf = ['paint', '#6e2f1a'], Y: Surf = ['paint', '#ffd23f'], CR: Surf = ['chrome', '#dddddd'], IN: Surf = ['matte', '#3a1a10'], ST: Surf = ['gunmetal', '#3a3f48'], UP = 0.17;
const FOOT = [[1.75, 0.5], [1.75, 0.95], [1.35, 1.25], [0.55, 1.55], [0.3, 1.9]] as const, BACK = [[-0.95, 1.8], [-1.05, 1.1], [-0.95, 0.5]] as const, B: Record<string, (s: Sculpt) => void> = {
  sole: (s) => { s.profile(D, [[1.9, 0.36], [1.88, 0.52], [-1.05, 0.52], [-1.05, 0.36]], 1.12); },
  heel: (s) => { s.profile(D, [[-0.25, 0], [-0.1, 0.4], [-1.05, 0.4], [-0.95, 0]], 1); },
  trim: (s) => { for (const sd of [-1, 1]) for (const k of [0, 0.28]) s.pipe(Y, [[sd * 0.54, 0.75, 1.45 - k], [sd * 0.56, 1.05, 0.9 - k], [sd * 0.56, 1.1, 0.35 - k], [sd * 0.54, 0.8, -0.3 - k]], 0.035, 12, 5); },
  star: (s) => { for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; s.box(Y, 0.04, 0.42, 0.16, { p: [sd * 0.54, 2.6 + Math.cos(a) * 0.22, -0.33 + Math.sin(a) * 0.22], r: [a, 0, 0] }); } },
  spur: (s) => { s.torus(CR, 0.2, 0.05, { p: [0, 0.95, -1.35], r: [0, Math.PI / 2, 0] }, Math.PI * 2, 10); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; s.cone(CR, 0.06, 0.18, { p: [0, 0.95 + Math.cos(a) * 0.3, -1.35 + Math.sin(a) * 0.3], r: [a, 0, 0] }, 'y', 5); } },
  // The same silhouette in three slices, dark inside where they tear.
  toe: (s) => { s.profile(L, [...FOOT, ...BACK], 1.05, {}, 0.14).box(IN, 0.72, 0.05, 0.85, { p: [0, 1.84, -0.32], r: [-0.08, 0, 0] }); B.trim!(s); },
  shin: (s) => { s.profile(L, [[0.31, 1.95], [0.35, 2.92], [-1.02, 2.92], [-0.96, 1.85]], 1.05, {}, 0.12).box(IN, 0.74, 0.05, 1.05, { p: [0, 2.91, -0.33] }).box(IN, 0.74, 0.05, 0.95, { p: [0, 1.9, -0.32], r: [-0.08, 0, 0] }); B.star!(s); },
  cuff: (s) => { s.profile(L, [[0.34, 2.92], [0.38, 3.9], [0.05, 3.55], [-0.35, 3.45], [-0.75, 3.6], [-1.1, 3.95], [-1.02, 2.92]], 1.05, {}, 0.12).box(IN, 0.74, 0.05, 1.05, { p: [0, 2.93, -0.33] }); },
};
/** Shapes above are modelled from the sole up; the sign stands on short steel feet. */
const lifted = (names: string[]) => { const s = sc(); for (const n of names) B[n]!(s); const g = new THREE.Group(), o = s.build(); o.position.y = UP; return g.add(o); };
const bootModel = () => {
  const s = sc(); s.profile(L, [[1.75, 0.5], [1.75, 0.95], [1.35, 1.25], [0.55, 1.55], [0.3, 1.9], [0.38, 3.9], [0.05, 3.55], [-0.35, 3.45], [-0.75, 3.6], [-1.1, 3.95], [-0.95, 1.8], [-1.05, 1.1], [-0.95, 0.5]], 1.05, {}, 0.18);
  for (const n of ['sole', 'heel', 'trim', 'star']) B[n]!(s); const g = new THREE.Group(), body = s.build(), spur = lifted(['spur']); body.position.y = UP; spur.name = 'spur';
  const feet = sc(); for (const x of [-0.35, 0.35]) feet.box(ST, 0.1, UP + 0.36, 0.1, { p: [x, (UP + 0.36) / 2, 1.2] }).box(ST, 0.1, UP, 0.1, { p: [x, UP / 2, -0.6] }); feet.box(ST, 0.9, 0.04, 2.1, { p: [0, 0.02, 0.3] });
  g.add(feet.build(), body, spur); return g;
};
function bootHit(p: Prop, h: HitInfo, w: WorldApi) {
  stages(p, h, [0.62], () => {
    const spur = p.object?.getObjectByName('spur'); if (!spur) return; spur.removeFromParent(); const o = w.playerPos.clone().sub(p.pos).setY(0).normalize();
    toss(p, w, 'boot-spur', () => lifted(['spur']), { vel: o.multiplyScalar(4).setY(6), spin: 11, mass: 12, life: 10, onUpdate: lands(w, 'clank', 0.8) }); w.audio.play('bell', { pos: p.center, gain: 0.8, pitch: 1.3 });
  });
}
function bootDie(p: Prop, h: HitInfo, w: WorldApi) {
  // Everything comes off the front of the roof, toward whoever did it.
  const o = w.playerPos.clone().sub(p.pos).setY(0).normalize(), k = blast(h), go = (out: number, up: number) => o.clone().multiplyScalar(out).add(v3(rand(-1.4, 1.4), up * (k > 1 ? 1.35 : 1), rand(-0.6, 0.6))), roll = (r: number) => v3(o.z * r, rand(-1, 1), -o.x * r);
  const f = p.object?.getObjectByName('spur'), piece = (name: string, out: number, up: number, spin: number, mass: number, sound: 'thud' | 'clank' = 'thud', shake = 0.18) => toss(p, w, `boot-${name}`, () => lifted([name]), { vel: go(out, up), spinV: roll(spin), mass, life: 14, onUpdate: lands(w, sound, sound === 'thud' ? 1.2 : 0.8, shake) });
  piece('cuff', 5, 7.5, 3.4, 60); piece('shin', 3.6, 5, 2.2, 90); piece('toe', 3.4, 3.6, 1.3, 120, 'thud', 0.35); piece('sole', 4.4, 4.2, -2.2, 45); piece('heel', 5.6, 5.5, 6, 40); if (f) piece('spur', 6.4, 8, 11, 12, 'clank', 0);
  smash(p, h, w, { colors: [0xb5562a, 0x6e2f1a, 0xffd23f], count: 34, power: 1.2, pitch: 0.6, gain: 1.3, bursts: [['dust', 34], ['confetti', 30]] });
  w.audio.play('break_wood', { pos: p.center, gain: 1, pitch: 0.55 }); w.shake(0.4); w.slowmo(0.35, 0.4); w.bonus(at(p, 0, 3.4, 0), 'GIVEN THE BOOT', 150); return true;
}

// ───────────────────────── tyres ─────────────────────────
const RUBBER: Surf = ['rubber', '#26252b'], STACK = [2, 3, 5], TH = 0.22, TR = 0.42, wob = (v: number, i: number, k: number) => Math.sin(v * 5.1 + i * 2.7 + k * 1.9) * 0.028;
const ring = (s: Sculpt, x: number, y: number, z: number, r: V3) => s.torus(RUBBER, 0.3, 0.12, { p: [x, y, z], r: r as [number, number, number] }, Math.PI * 2, 14);
const boing = (p: Prop, w: WorldApi, gain: number) => w.audio.play('hit_rubber', { pos: p.center, gain, pitch: rand(0.55, 0.8) });
function scatter(p: Prop, h: HitInfo, w: WorldApi) {
  const n = STACK[p.variant]!, f = along(h), k = h.source === 'blast' ? 1.8 : 1, base = Math.atan2(f.x, f.z);
  for (let i = 0; i < n; i++) {
    // Every other one lands on its tread and rolls; the shove goes in above the axle, so it starts already turning.
    const roll = i % 2 === (n === 2 ? 1 : 0), a = base + (n > 1 ? (i / (n - 1) - 0.5) * 2 : 0) + rand(-0.35, 0.35), d = v3(Math.sin(a), 0, Math.cos(a)), y = i * (TH + 0.004) + (roll ? 0.1 : 0.02);
    const q = w.spawn('tyre', at(p, 0, y, 0).addScaledVector(d, roll ? 0.12 * i : 0), { variant: roll ? 1 : 0, ry: a, asleep: false }), m = q.def.mass;
    w.push(q, d.clone().multiplyScalar(m * k * (roll ? rand(3.4, 5) : rand(1.6, 2.8))), q.center.clone().setY(q.center.y + (roll ? TR * 0.5 : 0.03))); w.push(q, v3(0, m * k * (1.4 + i * 0.55) * rand(0.8, 1.2), 0), q.center);
  }
  smash(p, h, w, { colors: [0x26252b, 0x35343c], count: 5, bursts: [['dust', 12]], size: v3(0.5, 0.3, 0.5), gain: 0.8, pitch: 0.75 }); for (let i = 0; i < 3; i++) w.after(0.12 + i * 0.16, () => boing(p, w, 0.6)); return true;
}

// ───────────────────────── market stall ─────────────────────────
/** Counter top at y=0.9, front at +Z. The awning and the counter are separate props standing in the same spot. */
const SW = 3.8, TOP = 2.75, FRONT = 2.2, W1 = '#b5793f', W2 = '#a56a35', PLANKS = Math.round(SW / 0.24), STRIPES = Math.round(SW / 0.32), SLOPE = Math.hypot(1.6, TOP - FRONT), TILT = Math.atan2(TOP - FRONT, 1.6);
export const STALLS = [['#ff3d7f', '#fff3e0', 'DULCES'], ['#2fb8a4', '#fff3e0', 'FRUTA'], ['#ffb52e', '#d8342b', 'CERÁMICA'], ['#8a5bff', '#ffe08a', 'JUEGOS'], ['#ff6a3a', '#fff3e0', 'BEBIDAS'], ['#4aa8ff', '#fff3e0', 'RECUERDOS']] as const;
const canvas = (s: Sculpt, v: number, i0: number, i1: number) => { for (let i = i0; i < i1; i++) { const w = SW / STRIPES, x = -SW / 2 + (i + 0.5) * w, c: Surf = ['matte', STALLS[v]![i % 2 ? 1 : 0]]; s.box(c, w + 0.002, 0.03, SLOPE, { p: [x, (TOP + FRONT) / 2 + 0.06, -0.02], r: [TILT, 0, 0] }).box(c, w + 0.002, 0.2, 0.02, { p: [x, FRONT - 0.03, 0.78] }).cyl(c, w / 2, w / 2, 0.02, { p: [x, FRONT - 0.13, 0.78] }, 'z', 10); } return s; };
const post = (s: Sculpt, sx: number, back: boolean) => (back ? s.box(['wood', W1], 0.09, TOP, 0.09, { p: [sx * (SW / 2 - 0.05), TOP / 2, -0.75] }) : s.box(['wood', W1], 0.09, FRONT + 0.05, 0.09, { p: [sx * (SW / 2 - 0.05), (FRONT + 0.05) / 2, 0.55] }));
const nameSign = (s: Sculpt, v: number) => s.box(['wood', W2], SW * 0.72, 0.42, 0.03, { p: [0, TOP + 0.22, 0.08] }).sign(STALLS[v]![2], SW * 0.72, 0.42, { bg: '#7a1f3d', fg: '#ffe9b0', border: '#ffc84a' }, { p: [0, TOP + 0.22, 0.1] });
const awningModel = (v: number) => { const s = canvas(sc(), v, 0, STRIPES); for (const x of [-1, 1]) { post(s, x, true); post(s, x, false); } return nameSign(s, v).build(); };
const front = (s: Sculpt, i0: number, i1: number) => { for (let i = i0; i < i1; i++) s.box(['wood', i % 2 ? W1 : W2], SW / PLANKS - 0.01, 0.82, 0.04, { p: [-SW / 2 + (i + 0.5) * (SW / PLANKS), 0.42, 0.44] }); return s; };
const WOODS = [0xc98d4e, 0xb5793f, 0xa56a35];
function awningDie(p: Prop, h: HitInfo, w: WorldApi) {
  const v = p.variant, f = along(h), k = blast(h), mid = Math.round(STRIPES / 2), side = new THREE.Vector3(1, 0, 0).applyQuaternion(p.quat), fall = (r: number) => v3(f.z * r, rand(-0.4, 0.4), -f.x * r);
  for (const s of [-1, 1]) {
    toss(p, w, `awn-${v}-${s}`, () => canvas(sc(), v, s < 0 ? 0 : mid, s < 0 ? mid : STRIPES).build(), { vel: f.clone().multiplyScalar(1.6 * k).addScaledVector(side, s * 1.3 * k).setY(1.6 * k), spinV: fall(0.9 * k).addScaledVector(side, rand(-0.8, 0.8)), mass: 10, life: 8, onUpdate: lands(w, 'thud', 0.5) });
    for (const back of [true, false]) toss(p, w, `awn-post-${s}-${back}`, () => post(sc(), s, back).build(), { vel: f.clone().multiplyScalar(rand(0.8, 1.6) * k).setY(rand(0.4, 1.4) * k), spinV: fall(rand(0.8, 1.6) * k), mass: 7, life: 8, onUpdate: lands(w, 'hit_wood', 0.7) });
  }
  toss(p, w, `awn-sign-${v}`, () => nameSign(sc(), v).build(), { vel: f.clone().multiplyScalar(1.8 * k).setY(3 * k), spin: 2.6, mass: 8, life: 9, onUpdate: lands(w, 'hit_wood', 0.8) });
  const c = STALLS[v]!.slice(0, 2).map((x) => new THREE.Color(x).getHex());
  smash(p, h, w, { colors: [...c, WOODS[1]!], count: 12, material: 'fabric', center: at(p, 0, 2.45, 0), size: v3(SW, 0.5, 1.6) }); w.audio.play('break_wood', { pos: p.center, gain: 0.7, pitch: 0.9 }); return true;
}
function counterDie(p: Prop, h: HitInfo, w: WorldApi) {
  const f = along(h), k = blast(h), mid = PLANKS >> 1, z = v3(0, 0, 1).applyQuaternion(p.quat), side = new THREE.Vector3(1, 0, 0).applyQuaternion(p.quat);
  for (const s of [-1, 1]) {
    // The boards are thrown clear, so the goods meet the ground and not a soft landing.
    toss(p, w, `ctr-front-${s}`, () => front(sc(), s < 0 ? 0 : mid, s < 0 ? mid : PLANKS).build(), { vel: z.clone().multiplyScalar(2.6 * k).addScaledVector(side, s * k).setY(1.2), spinV: side.clone().multiplyScalar(1.8 * k), mass: 12, life: 8, onUpdate: lands(w, 'hit_wood', 0.7) });
    toss(p, w, `ctr-top-${s}`, () => sc().box(['wood', '#c98d4e'], SW / 2 - 0.05, 0.06, 0.4, { p: [s * SW / 4, 0.55, 0.1 + s * 0.2] }).build(), { vel: z.clone().multiplyScalar(-3.2 * k).addScaledVector(f, 1.2 * k).setY(0.6 * k), spinV: side.clone().multiplyScalar(-2.4 * k), mass: 9, life: 8 });
  }
  if (streak(w, 'stall', 7) === 3) w.bonus(at(p, 0, 1.4, 0), 'MARKET CRASH', 120);
  return smash(p, h, w, { colors: WOODS, count: 20, power: 1.1 });
}

// ───────────────────────── plank rail ─────────────────────────
const RW = 5.2, RH = 0.95, RX = [-RW / 2 + 0.2, 0, RW / 2 - 0.2];
const railModel = () => {
  const s = sc(); s.box(['wood', '#c2925c'], RW, 0.055, 0.2, { p: [0, RH - 0.0275, 0] }).box(['wood', '#a87a48'], RW, 0.12, 0.035, { p: [0, RH - 0.42, 0.02] });
  for (const x of RX) s.cyl(['wood', '#8a6340'], 0.065, 0.08, RH - 0.05, { p: [x, (RH - 0.05) / 2, 0] }, 'y', 7);
  for (let i = 0; i < 15; i++) s.box(['wood', '#9d6f40'], 0.12 + ((i * 7) % 5) * 0.06, 0.004, 0.006, { p: [-RW / 2 + 0.25 + i * 0.335, RH + 0.0005, (((i * 11) % 9) - 4) * 0.02] }); return s.build();
};
function railDie(p: Prop, h: HitInfo, w: WorldApi) {
  const f = along(h), k = blast(h);
  for (const s of [-1, 1]) toss(p, w, `rail-${s}`, () => sc().box(['wood', '#c2925c'], RW / 2, 0.055, 0.2, { p: [s * RW / 4, RH - 0.03, 0] }).box(['wood', '#a87a48'], RW / 2, 0.12, 0.035, { p: [s * RW / 4, RH - 0.42, 0.02] }).build(), { vel: f.clone().multiplyScalar(2.6 * k).setY(1.4 * k), spinV: v3(f.z * 1.5, s * rand(0.4, 1.2), -f.x * 1.5), mass: 10, life: 8, onUpdate: lands(w, 'hit_wood', 0.7) });
  for (const x of RX) toss(p, w, 'rail-post', () => sc().cyl(['wood', '#8a6340'], 0.065, 0.08, RH - 0.05, { p: [0, (RH - 0.05) / 2, 0] }, 'y', 7).build(), { at: [x, 0, 0], vel: f.clone().multiplyScalar(1.4 * k).setY(1), spin: 2, mass: 5, life: 7 });
  return smash(p, h, w, { colors: [0xc2925c, 0xa87a48, 0x8a6340], count: 14 });
}

// ───────────────────────── things that hold piñatas and signs up ─────────────────────────
const POLE: Surf = ['wood', '#8c5a36'], POLES = [0x8c5a36, 0xa56a35];
/** Whatever hangs from the hook has nothing to hang from any more. It takes the short way down. */
function drop(p: Prop, w: WorldApi, hook: V3, reach: number) {
  const c = at(p, hook[0]!, hook[1]!, hook[2]!); w.after(0.12, () => { for (const q of w.near(c, reach + 2.5)) if (q.def.hang !== undefined && Math.hypot(q.center.x - c.x, q.center.z - c.z) < reach) { w.bonus(q.center, 'STRUCTURAL CANDY FAILURE', 50); w.destroy(q, { source: 'chain' }); } });
}
const frameModel = () => { const s = sc(); for (const x of [-2.9, 2.9]) s.cyl(POLE, 0.12, 0.16, 6.4, { p: [x, 3.2, 0] }, 'y', 8); return s.cyl(POLE, 0.12, 0.12, 6.4, { p: [0, 6.3, 0] }, 'x', 8).build(); };
function frameDie(p: Prop, h: HitInfo, w: WorldApi) {
  const f = along(h), k = blast(h), tip = (r: number) => v3(f.z * r, rand(-0.3, 0.3), -f.x * r);
  for (const s of [-1, 1]) for (const up of [0, 1]) toss(p, w, `frame-post-${up}`, () => sc().cyl(POLE, up ? 0.12 : 0.14, up ? 0.14 : 0.16, 3.1, { p: [0, 0, 0] }, 'y', 8).build(), { at: [s * 2.9, up ? 4.75 : 1.6, 0], vel: f.clone().multiplyScalar(1.5 * k * (1 + up)).setY(1 + up), spinV: tip(0.9 + up * 0.5), mass: 40, life: 10, onUpdate: lands(w, 'thud', 0.8, 0.12) });
  for (const s of [-1, 1]) toss(p, w, 'frame-beam', () => sc().cyl(POLE, 0.12, 0.12, 3.2, { p: [0, 0, 0] }, 'x', 8).build(), { at: [s * 1.6, 6.3, 0], vel: f.clone().multiplyScalar(2 * k).setY(1.5 * k), spinV: v3(0, s * rand(0.5, 1), s * rand(-1.4, -0.6)), mass: 45, life: 10, onUpdate: lands(w, 'thud', 1, 0.2) });
  drop(p, w, [0, 6.2, 0], 2); return smash(p, h, w, { colors: POLES, count: 26, size: v3(5.8, 3, 0.3), pitch: 0.65, gain: 1.2 });
}
const gallowsModel = () => sc().cyl(POLE, 0.06, 0.08, 3.4, { p: [0, 1.7, 0] }, 'y', 7).box(POLE, 1.2, 0.09, 0.09, { p: [-0.5, 3.3, 0] }).build();
const topples = (key: string, model: () => THREE.Object3D, mass: number, colors: number[], extra?: (p: Prop, w: WorldApi) => void) => (p: Prop, h: HitInfo, w: WorldApi) => {
  const f = along(h), k = blast(h); toss(p, w, key, model, { vel: f.clone().multiplyScalar(2 * k).setY(1.2 * k), spinV: v3(f.z * 1.3 * k, rand(-0.6, 0.6), -f.x * 1.3 * k), mass, life: 9, onUpdate: lands(w, 'hit_wood', 0.9) }); extra?.(p, w);
  return smash(p, h, w, { colors, count: 9, center: at(p, 0, 0.4, 0), size: v3(0.25, 0.7, 0.25) });
};
const boardModel = () => sc().box(POLE, 0.1, 2.2, 0.1, { p: [0, 1.1, -0.06] }).box(['wood', '#a8261f'], 2.4, 0.8, 0.02, { p: [0, 1.9, -0.012] }).sign('FUEGOS ARTIFICIALES\n(NO FUMAR)', 2.4, 0.8, { bg: '#d8342b', fg: '#fff3e0', border: '#ffd23f' }, { p: [0, 1.9, 0] }).build();

type D = Omit<PropDef, 'id' | 'material'> & { id: (typeof LANDMARK_PROP_IDS)[number]; material: MaterialKind };
/** Scenery that players kept shooting at until it gave in. Ids: LANDMARK_PROP_IDS in core/catalog.ts. */
export const LANDMARKS: D[] = [
  { id: 'boot_sign', name: 'These Boots', value: 1500, hp: 320, material: 'plastic', mass: 400, fixed: true, model: bootModel, colliders: [box(1.02, 0.9, 2.75, 0, 0.93 + UP, 0.38), box(0.98, 2.4, 1.36, 0, 2.55 + UP, -0.35), box(0.9, 0.4, 0.85, 0, 0.2 + UP, -0.58), box(0.12, 0.7, 0.7, 0, 0.95 + UP, -1.35)], onHit: bootHit, onDestroy: bootDie },
  { id: 'tyre_stack', name: 'Retirement Plan', value: 15, hp: 18, material: 'rubber', mass: 40, fixed: true, variants: 3, instanced: true, model: (v) => { const s = sc(); for (let i = 0; i < STACK[v]!; i++) ring(s, wob(v, i, 0), 0.12 + i * TH, wob(v, i, 1), [Math.PI / 2, 0, 0]); return s.build(); }, colliders: (v) => [{ k: 'cyl', r: TR, h: STACK[v]! * TH + 0.02, p: [0, (STACK[v]! * TH + 0.02) / 2, 0] }], onDestroy: scatter },
  { id: 'tyre', name: 'Loose Tyre', value: 4, hp: 15, material: 'rubber', mass: 9, variants: 2, instanced: true, model: (v) => ring(sc(), 0, v ? TR : 0.12, 0, v ? [0, Math.PI / 2, 0] : [Math.PI / 2, 0, 0]).build(), colliders: (v) => [{ k: 'cyl', r: TR, h: 0.22, p: [0, v ? TR : 0.12, 0], axis: v ? 'x' : 'y' }],
    onHit: (p, h, w) => { if (h.source !== 'impact' || h.damage >= 1e9) return; const t = p.state.boing ?? -1; if (w.time - t > 0.15) { p.state.boing = w.time; boing(p, w, Math.min(1, 0.35 + h.damage / 30)); } return true; },
    onDestroy: (p, h, w) => { w.audio.play('pop', { pos: p.center, pitch: 0.6 }); w.audio.play('hiss', { pos: p.center, gain: 0.4, pitch: 1.4 }); return smash(p, h, w, { colors: [0x26252b, 0x35343c], count: 9, bursts: [['dust', 8]] }); } },
  { id: 'stall_awning', name: 'Shady Business', value: 45, hp: 70, material: 'wood', mass: 40, fixed: true, variants: STALLS.length, burns: true, model: awningModel, onDestroy: awningDie,
    colliders: [box(SW, 0.05, SLOPE, 0, (TOP + FRONT) / 2 + 0.06, -0.02, TILT), box(SW, 0.27, 0.03, 0, FRONT - 0.07, 0.78), box(SW * 0.72, 0.42, 0.05, 0, TOP + 0.22, 0.08), ...[-1, 1].flatMap((s) => [box(0.09, TOP, 0.09, s * (SW / 2 - 0.05), TOP / 2, -0.75), box(0.09, FRONT, 0.09, s * (SW / 2 - 0.05), FRONT / 2, 0.55)])] },
  { id: 'stall_counter', name: 'Counter Offer', value: 60, hp: 100, material: 'wood', mass: 60, fixed: true, instanced: true, burns: true, model: () => front(sc(), 0, PLANKS).box(['wood', '#c98d4e'], SW, 0.06, 0.86, { p: [0, 0.87, 0.1] }).build(), colliders: [box(SW, 0.9, 0.86, 0, 0.45, 0.1)], onDestroy: counterDie },
  { id: 'plank_rail', name: 'Thin Blue Plank', value: 40, hp: 75, material: 'wood', mass: 30, fixed: true, burns: true, model: railModel, colliders: [box(RW, 0.055, 0.2, 0, RH - 0.0275, 0), box(RW, 0.12, 0.05, 0, RH - 0.42, 0.02), ...RX.map((x) => box(0.13, RH - 0.06, 0.13, x, (RH - 0.06) / 2, 0))], onDestroy: railDie },
  { id: 'pinata_frame', name: 'Load-Bearing Tradition', value: 250, hp: 400, material: 'wood', mass: 300, fixed: true, model: frameModel, colliders: [...[-2.9, 2.9].map((x) => ({ k: 'cyl', r: 0.15, h: 6.4, p: [x, 3.2, 0] }) as ColliderSpec), { k: 'cyl', r: 0.12, h: 5.6, p: [0, 6.3, 0], axis: 'x' }], onDestroy: frameDie },
  { id: 'pinata_post', name: 'Last Support', value: 25, hp: 35, material: 'wood', mass: 20, fixed: true, model: gallowsModel, colliders: [{ k: 'cyl', r: 0.08, h: 3.4, p: [0, 1.7, 0] }, box(1.2, 0.09, 0.09, -0.5, 3.3, 0)], onDestroy: topples('gallows', gallowsModel, 16, POLES, (p, w) => drop(p, w, [-0.8, 3.2, 0], 1.2)) },
  { id: 'fireworks_sign', name: 'Good Advice', value: 20, hp: 30, material: 'wood', mass: 20, fixed: true, model: boardModel, colliders: [box(0.1, 2.2, 0.1, 0, 1.1, -0.06), box(2.4, 0.8, 0.04, 0, 1.9, -0.012)], onDestroy: topples('fw-sign', boardModel, 16, POLES) },
];
