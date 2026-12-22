import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { smoulder, strut, toss } from '../boom/kit';
import { at, detach, knock, node, pick, repeat, rvel, smash, spun, streak, stages, upright } from '../smash/util';
import { addSpare, curio, EXHIBITS, PICTURES, spare, type Curio } from './museum-art';
import { BONY } from './museum-bones';
import { STONY } from './museum-stone';

const GOLD: Surf = ['gold', '#f0bc48'], STEEL: Surf = ['steel', '#c8ced8'], BLACK: Surf = ['matte', '#15131a'], RED: Surf = ['matte', '#a81e34'], WOOD: Surf = ['wood', '#6b3d22'];
const V2 = (p: readonly (readonly number[])[]) => p.map((q) => new THREE.Vector2(q[0], q[1])), v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
type Body = Prop & { pos: THREE.Vector3; quat: THREE.Quaternion; body: { setRotation(q: THREE.Quaternion, wake: boolean): void; setTranslation(v: THREE.Vector3, wake: boolean): void }; sync(): void };

// ── paintings ──
const RAIL = 0.11;
function painting(v: number): THREE.Group {
  const P = PICTURES[v]!, k = curio(), w = P.w, h = P.h, g1 = ['#d8a440', '#8a5a24', '#c89438', '#e8e4da', '#26222a'][[0, 1, 2, 2, 4, 3, 0, 0, 1, 0, 2, 1][v]!]!, hi = new THREE.Color(g1).lerp(new THREE.Color('#fff0c0'), 0.45).getHex(), W = w + RAIL * 1.5, H = h + RAIL * 1.5;
  k.dab('#5a4630', box(W - 0.02, H - 0.02, 0.03), { p: [0, H / 2, 0.018] }).pic(`pic${v}`, w, h, { p: [0, H / 2, 0.036] });
  for (const s of [-1, 1]) { k.dab(g1, box(W + 0.05, RAIL, 0.075), { p: [0, H / 2 + s * (H / 2 - RAIL / 2 + 0.02), 0.04] }).dab(hi, box(W - 0.06, 0.03, 0.095), { p: [0, H / 2 + s * (H / 2 - RAIL + 0.03), 0.042] }).dab(g1, box(RAIL, H, 0.075), { p: [s * (W / 2 - RAIL / 2 + 0.02), H / 2, 0.04] }).dab(hi, box(0.03, H - 0.12, 0.095), { p: [s * (W / 2 - RAIL + 0.03), H / 2, 0.042] }); }
  if (v < 4 || v === 7 || v === 10 || v === 6) for (const s of [-1, 1]) for (const q of [-1, 1]) k.dab(hi, new THREE.SphereGeometry(0.085, 6, 4), { p: [s * (W / 2 - 0.02), H / 2 + q * (H / 2 - 0.02), 0.06], s: [1, 1, 0.6] });
  return k.build();
}
function paintHit(p: Prop, h: HitInfo, w: WorldApi) {
  if (h.source !== 'bullet' || h.damage >= p.hp || p.state.tilt) return; const q = p as Body, a = (p.state.tilt = pick([-1, 1]) * rand(0.1, 0.2)), top = v3(0, p.size.y, 0).applyQuaternion(q.quat), r = new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), a);
  q.quat.multiply(r); q.pos.add(top).sub(v3(0, p.size.y, 0).applyQuaternion(q.quat)); q.body.setTranslation(q.pos, false); q.body.setRotation(q.quat, false); q.sync(); w.audio.play('squeak', { pos: h.point, gain: 0.5, pitch: 0.7 }); w.bonus(h.point, 'SLIGHTLY CROOKED', 5);
}
function paintDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const P = PICTURES[p.variant]!, n = streak(w, 'art', 5); w.bonus(p.center, n === 6 ? 'ART CRITIC' : P.gone, n === 6 ? 400 : 20); w.fx.burst(p.center, 'paper', 14, 1);
  if (h.source !== 'fire') { const o = spare(`mus-pic${p.variant}`).clone(); o.position.copy(p.pos); o.quaternion.copy(p.quat); o.scale.setScalar(p.scale); const f = v3(0, 0, 1).applyQuaternion(p.quat); o.position.addScaledVector(f, 0.06); const b = h.source === 'blast' ? 3 : 1; w.debris(o, { vel: f.multiplyScalar(1.3 * b).add(v3(rand(-0.5, 0.5), rand(0.2, 1) * b, rand(-0.5, 0.5))), spin: rvel(1.4 * b, 0.6), mass: 9, life: 7 }); }
  return smash(p, h, w, { colors: [0xd8a440, 0x8a5a24, 0xe8dcc0], count: 9, gain: 0.7, bursts: h.source === 'fire' ? [['embers', 14]] : [] });
}

// ── pots ──
const POT = [
  [[0, 0], [0.085, 0], [0.09, 0.02], [0.055, 0.045], [0.12, 0.16], [0.165, 0.3], [0.158, 0.4], [0.1, 0.48], [0.055, 0.53], [0.05, 0.6], [0.085, 0.635], [0.08, 0.65], [0.045, 0.62]],
  [[0, 0], [0.1, 0], [0.105, 0.02], [0.065, 0.045], [0.16, 0.13], [0.2, 0.24], [0.17, 0.33], [0.09, 0.38], [0.08, 0.42], [0.12, 0.45], [0.115, 0.46], [0.07, 0.43]],
  [[0, 0], [0.085, 0], [0.085, 0.03], [0.06, 0.05], [0.1, 0.2], [0.14, 0.38], [0.145, 0.46], [0.08, 0.53], [0.05, 0.58], [0.045, 0.68], [0.09, 0.72], [0.085, 0.735], [0.04, 0.7]],
];
function amphora(v: number) {
  const pr = POT[v]!, k = curio().on(`pot${v}`, new THREE.LatheGeometry(V2(pr), 10, Math.PI)), top = pr.at(-1)![1]!, r = pr[v === 1 ? 5 : 6]![0]!;
  for (const s of [-1, 1]) k.dab('#241610', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(s * 0.05, top - 0.07, 0), v3(s * (r + 0.01), top - 0.05, 0), v3(s * (r + 0.035), top - 0.13, 0), v3(s * r * 0.86, top - (v === 1 ? 0.17 : 0.24), 0)]), 6, 0.014, 4)); return k.build();
}
// ── empty suits ──
const SUIT = [{ m: '#c8ced8', t: '#f0bc48', p: '#c8202c' }, { m: '#4a4f5c', t: '#c8ced8', p: '#2868d8' }];
const KNIGHT: Record<string, (k: Curio, v: number) => void> = {
  helm: (k, v) => { const c = SUIT[v]!, S: Surf = ['steel', c.m]; k.lathe(S, [[0.1, 1.5], [0.125, 1.56], [0.13, 1.7], [0.115, 1.79], [0.06, 1.85], [0, 1.865]], undefined, 11).box(BLACK, 0.21, 0.028, 0.05, { p: [0, 1.7, 0.108] }).box(['gold', c.t], 0.02, 0.2, 0.03, { p: [0, 1.66, 0.126] }).box(['gold', c.t], 0.24, 0.02, 0.03, { p: [0, 1.735, 0.115] }); for (let i = 0; i < 6; i++) k.box(BLACK, 0.012, 0.012, 0.02, { p: [(i % 2 ? 1 : -1) * (0.035 + Math.floor(i / 2) * 0.022), 1.6, 0.118] }); for (let i = 0; i < 6; i++) k.sphere(['matte', c.p], 0.06 - i * 0.004, { p: [0, 1.9 + Math.sin(i * 0.6) * 0.06 - i * 0.012, 0.04 - i * 0.055], s: [0.6, 1.1, 1] }, 5); },
  chest: (k, v) => { const c = SUIT[v]!, S: Surf = ['steel', c.m]; k.lathe(S, [[0.12, 0.92], [0.16, 0.98], [0.15, 1.06], [0.21, 1.28], [0.2, 1.4], [0.1, 1.49], [0, 1.5]], { s: [1.08, 1, 0.8] }, 11).box(S, 0.02, 0.36, 0.03, { p: [0, 1.24, 0.165], r: [-0.12, 0, 0] }).cyl(['gold', c.t], 0.176, 0.176, 0.03, { p: [0, 0.99, 0], s: [1.05, 1, 0.8] }, 'y', 10); for (let i = 0; i < 3; i++) k.cyl(S, 0.165 + i * 0.02, 0.185 + i * 0.02, 0.07, { p: [0, 0.92 - i * 0.055, 0], s: [1.06, 1, 0.82] }, 'y', 10); },
  armL: (k, v) => arm(k, v, -1), armR: (k, v) => arm(k, v, 1),
  legs: (k, v) => { const c = SUIT[v]!, S: Surf = ['steel', c.m]; for (const s of [-1, 1]) k.cyl(S, 0.095, 0.075, 0.36, { p: [s * 0.1, 0.63, 0] }, 'y', 9).sphere(['gold', c.t], 0.075, { p: [s * 0.1, 0.45, 0.02] }, 8).cyl(S, 0.078, 0.055, 0.34, { p: [s * 0.1, 0.25, 0] }, 'y', 9).box(S, 0.1, 0.06, 0.24, { p: [s * 0.1, 0.09, 0.06] }).cone(S, 0.055, 0.1, { p: [s * 0.1, 0.085, 0.22], s: [1, 1, 0.55] }, 'z', 6); },
  pike: (k, v) => { const c = SUIT[v]!; k.cyl(WOOD, 0.018, 0.018, 2.1, { p: [0.36, 1.1, 0.12] }, 'y', 6).cone(STEEL, 0.035, 0.26, { p: [0.36, 2.27, 0.12] }, 'y', 5).profile(STEEL, [[-0.02, 1.86], [0.2, 1.8], [0.24, 1.98], [0.2, 2.13], [-0.02, 2.04]], 0.016, { p: [0.36, 0, 0.13] }).cyl(['gold', c.t], 0.027, 0.027, 0.06, { p: [0.36, 1.78, 0.12] }, 'y', 7); },
};
function arm(k: Curio, v: number, s: number) { const c = SUIT[v]!, S: Surf = ['steel', c.m], up = s > 0 ? 0.18 : 0; k.sphere(S, 0.115, { p: [s * 0.25, 1.4, 0], s: [1, 0.85, 1] }, 8).cyl(['gold', c.t], 0.112, 0.112, 0.024, { p: [s * 0.26, 1.36, 0], r: [0, 0, s * 0.3] }, 'y', 9); strut(k, S, [s * 0.27, 1.34, 0], [s * 0.31, 1.12, 0.02], 0.09); strut(k, S, [s * 0.31, 1.12, 0.02], [s * 0.34, 0.94 + up, 0.12 + up * 0.2], 0.08); k.sphere(S, 0.055, { p: [s * 0.35, 0.92 + up, 0.13], s: [1, 1, 1.2] }, 7); }
const plinthlet = (k: Curio) => k.box(['wood', '#2a1c16'], 0.8, 0.06, 0.62, { p: [0, 0.03, 0.02] });
function suit(v: number) { const k = curio(); plinthlet(k); for (const f of Object.values(KNIGHT)) f(k, v); return k.build(); }
function suitDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const v = p.variant, b = h.source === 'blast' ? 2 : 0.8; let i = 0; for (const n of Object.keys(KNIGHT)) { const d = h.dir; toss(p, w, `mus-suit-${n}-${v}`, () => spare(`mus-suit-${n}-${v}`), { vel: v3(d.x * 2 * b + rand(-0.9, 0.9), rand(0.6, 2) * b + (n === 'helm' ? 2.4 : 0), d.z * 2 * b + rand(-0.9, 0.9)), spin: n === 'helm' ? 9 : 3, mass: 6, life: 6 + i++ * 0.3 }); }
  const c = p.center.clone(); repeat(w, 7, 0.09, (q) => w.audio.play('clank', { pos: c, gain: q ? 0.7 : 1.1, pitch: rand(0.6, 1.7) })); w.fx.burst(c, 'sparks', 8, 0.8);
  const n = streak(w, 'suits', 2); if (n === 5) w.bonus(c, 'KNIGHT SHIFT OVER', 500); else if (n < 5) w.bonus(c, n > 1 ? pick(['DOMINO', 'MAIL DELIVERED', 'BUCKET OF BOLTS']) : 'NOBODY HOME', 25);
  // Suits stand close together and none of them has anyone inside to catch the next one.
  if (h.source !== 'blast') w.after(0.28, () => { let best: Prop | null = null, bd = 1.75; for (const q of w.near(c, 2)) if (q.def.id === 'knight_armor') { const d = q.center.distanceTo(c); if (d < bd) { bd = d; best = q; } } if (best) w.damage(best, { damage: 100, source: 'chain', dir: best.center.clone().sub(c).setY(0).normalize() }); });
  return true;
}

// ── the coffin ──
const COFFIN = [[0, 0], [0.34, 0], [0.36, 0.1], [0.3, 0.3], [0.44, 1.35], [0.42, 1.52], [0.27, 1.66], [0.28, 2.0], [0.2, 2.12], [0, 2.14]] as const;
const outline = (k = 1) => new THREE.Shape([...COFFIN.map(([x, y]) => new THREE.Vector2(x * k, 1.07 + (y - 1.07) * k)), ...[...COFFIN].reverse().map(([x, y]) => new THREE.Vector2(-x * k, 1.07 + (y - 1.07) * k))]);
const slab = (k: number, d: number) => new THREE.ExtrudeGeometry(outline(k), { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelOffset: -0.03, bevelSegments: 1 });
function duckling(k: Curio) { return k.sphere(['polymer', '#ffd21c'], 0.2, { p: [0, 0.17, 0], s: [0.9, 0.78, 1.15] }, 14).sphere(['polymer', '#ffd21c'], 0.135, { p: [0, 0.38, 0.1] }, 12).cyl(['polymer', '#ff7a1c'], 0.02, 0.06, 0.12, { p: [0, 0.36, 0.26], s: [1.3, 0.6, 1] }, 'z', 8).sphere(BLACK, 0.022, { p: [0.065, 0.42, 0.2] }, 6).sphere(BLACK, 0.022, { p: [-0.065, 0.42, 0.2] }, 6).cone(['polymer', '#ffd21c'], 0.09, 0.16, { p: [0, 0.24, -0.23], r: [-0.9, 0, 0] }, 'y', 7); }
function coffin(v: number) {
  const k = curio(); k.geo(GOLD, slab(1, 0.1), { p: [0, 0.12, -0.3] }).box(['matte', '#5a2a3a'], 0.9, 0.12, 0.72, { p: [0, 0.06, 0] });
  const ring = outline(1); ring.holes.push(new THREE.Path(outline(0.86).getPoints())); k.geo(GOLD, new THREE.ExtrudeGeometry(ring, { depth: 0.32, bevelEnabled: false }), { p: [0, 0.12, -0.2] }).geo(['matte', '#7a1830'], new THREE.ShapeGeometry(outline(0.9)), { p: [0, 0.12, -0.165] });
  if (v === 1) k.pic('note', 0.36, 0.45, { p: [0, 1.4, -0.15], r: [0, 0, 0.08] }); const g = k.build();
  if (v === 0) { const d = duckling(curio('duck')).build(); d.position.set(0, 0.32, -0.02); g.add(d); }
  const l = curio('lid').geo(GOLD, slab(1.02, 0.1), { p: [0, 0, -0.05] }).pic('tomb', 0.56, 1.38, { p: [0, 0.86, 0.085] });
  l.sphere(GOLD, 0.25, { p: [0, 1.86, 0.08], s: [1, 1, 0.62] }, 14).sphere(GOLD, 0.1, { p: [0, 1.78, 0.22], s: [1.15, 0.75, 0.7] }, 9).sphere(BLACK, 0.026, { p: [0, 1.81, 0.29], s: [1.2, 0.8, 0.7] }, 6); for (const s of [-1, 1]) { l.cone(GOLD, 0.1, 0.24, { p: [s * 0.16, 2.12, 0.05], r: [0, 0, -s * 0.2], s: [1, 1, 0.5] }, 'y', 7).sphere(['ceramic', '#f4f0e4'], 0.048, { p: [s * 0.1, 1.89, 0.2], s: [1.35, 0.7, 0.6] }, 8).sphere(BLACK, 0.024, { p: [s * 0.1, 1.89, 0.228], s: [0.6, 1.1, 0.5] }, 6).box(['paint', '#1f4f9a'], 0.12, 0.018, 0.02, { p: [s * 0.18, 1.915, 0.19], r: [0, s * 0.5, s * 0.25] }); for (let i = 0; i < 4; i++) l.box(['paint', i % 2 ? '#e8c25a' : '#1f4f9a'], 0.09, 0.075, 0.09, { p: [s * 0.265, 1.68 + i * 0.076, 0.06] }); }
  l.cyl(['paint', '#1f8a7a'], 0.03, 0.03, 0.2, { p: [0, 1.57, 0.16] }, 'y', 7); const lid = l.build(); lid.position.set(0, 0.12, 0.17); g.add(lid); return g;
}
function openUp(p: Prop, h: HitInfo, w: WorldApi) {
  const o = detach(p, 'lid'); if (!o) return; const f = v3(0, 0, 1).applyQuaternion(p.quat); w.debris(o, { vel: f.clone().multiplyScalar(1.8).setY(0.5), spin: v3(f.z * 1.9, 0, -f.x * 1.9), mass: 60, life: 10 }); w.audio.play('squeak', { pos: h.point, gain: 0.8, pitch: 0.4 }); w.fx.burst(at(p, 0, 1.1, 0.3), 'dust', 26, 1);
  w.after(0.8, () => { w.audio.play('thud', { pos: p.pos, pitch: 0.8 }); w.audio.play('bell', { pos: p.pos, gain: 0.5, pitch: 0.5 }); }); const c = at(p, 0, 2, 0.3); w.after(0.35, () => { if (p.variant) w.bonus(c, 'OUT TO LUNCH', 150); else { w.audio.play('quack', { pos: c, gain: 1.2 }); w.bonus(c, 'KING DUCK', 150); } });
}

// ── display cases ──
const THING: ((k: Curio) => void)[] = [
  (k) => { k.dab('#3a3a42', box(0.12, 0.05, 0.34), { p: [0, 0.03, 0] }); for (let i = 0; i < 15; i++) k.dab(i === 0 ? '#e8281c' : '#d8d4c8', box(0.022, 0.014, 0.022), { p: [((i % 3) - 1) * 0.034, 0.06, -0.12 + Math.floor(i / 3) * 0.05] }); },
  (k) => { for (const [y, c, s] of [[0.03, '#d8a45a', 1], [0.065, '#7ab84a', 1.08], [0.085, '#e8c83a', 1.02], [0.105, '#c86a5a', 1.03], [0.14, '#d8a45a', 1]] as const) k.dab(c, new THREE.CylinderGeometry(0.18 * s, 0.18 * s, y === 0.03 || y === 0.14 ? 0.05 : 0.02, 3), { p: [0, y, 0] }); },
  (k) => k.dab('#c8281c', new THREE.LatheGeometry(V2([[0.1, 0], [0.12, 0.02], [0.08, 0.11], [0.02, 0.15], [0, 0.15]]), 12)).dab('#f0bc48', new THREE.CylinderGeometry(0.016, 0.016, 0.28, 7), { p: [0, 0.28, 0] }).dab('#ffe28a', new THREE.TorusGeometry(0.11, 0.01, 5, 16), { p: [0, 0.47, 0], r: [1.2, 0, 0] }),
  (k) => k.dab('#e8e4da', new THREE.CylinderGeometry(0.055, 0.06, 0.2, 9), { p: [0, 0.17, -0.02] }).dab('#c8281c', new THREE.CylinderGeometry(0.062, 0.062, 0.04, 9), { p: [0, 0.25, -0.02] }).dab('#e8e4da', new THREE.SphereGeometry(0.065, 9, 6), { p: [0, 0.07, 0.05], s: [0.9, 0.85, 1.7] }).dab('#2868d8', new THREE.SphereGeometry(0.056, 8, 5), { p: [0, 0.066, 0.12], s: [0.95, 0.9, 1] }),
  (k) => k.dab('#f0bc48', new THREE.SphereGeometry(0.07, 9, 6), { p: [0, 0.4, 0], s: [0.8, 1.25, 0.35] }).dab('#f0bc48', new THREE.CylinderGeometry(0.012, 0.02, 0.3, 7), { p: [0, 0.18, 0] }).dab('#7a1626', new THREE.CylinderGeometry(0.08, 0.1, 0.05, 12), { p: [0, 0.025, 0] }),
];
const thing = (v: number) => { const k = curio(); THING[v]!(k); return k.build(); };
function vitrine(v: number) {
  const k = curio().dab('#3c2418', box(0.8, 0.86, 0.66), { p: [0, 0.45, 0] }).dab('#24140e', box(0.86, 0.1, 0.72), { p: [0, 0.05, 0] }).dab('#d8a440', box(0.84, 0.04, 0.7), { p: [0, 0.89, 0] }).dab('#f4eedc', box(0.76, 0.02, 0.62), { p: [0, 0.915, 0] }).pic(`lab_x${v}`, 0.62, 0.194, { p: [0, 0.66, 0.332] }).dab('#4c3020', box(0.66, 0.34, 0.02), { p: [0, 0.32, 0.33] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.dab('#d8a440', box(0.02, 0.62, 0.02), { p: [x * 0.38, 1.22, z * 0.31] }); for (const s of [-1, 1]) k.dab('#d8a440', box(0.78, 0.02, 0.02), { p: [0, 1.53, s * 0.31] }).dab('#d8a440', box(0.02, 0.02, 0.64), { p: [s * 0.38, 1.53, 0] });
  k.dab('#7a1626', box(0.4, 0.05, 0.4), { p: [0, 0.95, 0] }); const t = thing(v); const g = k.box(['glass', '#d4ecf4'], 0.76, 0.6, 0.62, { p: [0, 1.22, 0] }).build(); t.position.set(0, 0.975, 0); t.scale.setScalar(1.15); t.rotation.y = 0.4; g.add(t); return g;
}
/** Fold the artefact into the case's own mesh so a case is two draws. */
function flat(g: THREE.Group) { g.updateMatrixWorld(true); const by = new Map<THREE.Material, THREE.Mesh[]>(); g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) by.set(m.material as THREE.Material, [...(by.get(m.material as THREE.Material) ?? []), m]); }); const out = new THREE.Group(); for (const [mat, l] of by) { const m = new THREE.Mesh(l.length > 1 ? merge(l.map((q) => q.geometry.clone().applyMatrix4(q.matrixWorld)))! : l[0]!.geometry, mat); m.castShadow = l[0]!.castShadow; m.receiveShadow = true; m.renderOrder = l[0]!.renderOrder; out.add(m); } return out; }

// ── the jewels ──
const GEMS = ['#e8203c', '#2868f0', '#28b86a', '#b048f0'] as const;
function crown(name: string) {
  const k = curio(name); k.tube(GOLD, 0.2, 0.175, 0.09, { p: [0, 0.06, 0] }, 'y', 22).torus(GOLD, 0.2, 0.016, { p: [0, 0.02, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 22).geo(['matte', '#7a1a5a'], new THREE.SphereGeometry(0.17, 14, 7, 0, 6.3, 0, 1.6), { p: [0, 0.1, 0], s: [1, 0.85, 1] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2; k.geo(['ceramic', GEMS[i % 4]!], new THREE.OctahedronGeometry(0.03), { p: [x * 1.02, 0.06, z * 1.02], r: [0, a, 0], s: [1, 1.1, 0.6] }).cone(GOLD, 0.035, 0.12, { p: [x, 0.16, z], s: 1 }, 'y', 5).sphere(['ceramic', '#fdf6e4'], 0.019, { p: [x, 0.225, z] }, 7); }
  for (const r of [0, Math.PI / 2]) k.torus(GOLD, 0.19, 0.014, { p: [0, 0.1, 0], r: [0, r + 0.39, 0] }, Math.PI, 16); return k.sphere(GOLD, 0.035, { p: [0, 0.31, 0] }, 9).box(GOLD, 0.02, 0.09, 0.02, { p: [0, 0.38, 0] }).box(GOLD, 0.065, 0.02, 0.02, { p: [0, 0.39, 0] }).build();
}
function jewels() {
  const k = curio(); k.rbox(['ceramic', '#2a2430'], 1.2, 0.16, 1.2, 0.03, { p: [0, 0.08, 0] }).rbox(['ceramic', '#f0e8d8'], 0.86, 0.8, 0.86, 0.03, { p: [0, 0.54, 0] }).box(GOLD, 0.98, 0.07, 0.98, { p: [0, 0.965, 0] }).box(GOLD, 0.9, 0.03, 0.9, { p: [0, 0.2, 0] }).rbox(['matte', '#8a1430'], 0.52, 0.14, 0.52, 0.06, { p: [0, 1.07, 0] }).pic('lab_crown', 0.7, 0.22, { p: [0, 0.62, 0.434] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(GOLD, 0.035, 0.9, 0.035, { p: [x * 0.44, 1.44, z * 0.44] }).sphere(GOLD, 0.03, { p: [x * 0.24, 1.09, z * 0.24] }, 7); } for (const s of [-1, 1]) k.box(GOLD, 0.92, 0.035, 0.035, { p: [0, 1.9, s * 0.44] }).box(GOLD, 0.035, 0.035, 0.92, { p: [s * 0.44, 1.9, 0] }); k.box(GOLD, 0.94, 0.03, 0.94, { p: [0, 1.93, 0] }).cyl(['gunmetal', '#3a3f48'], 0.12, 0.14, 0.05, { p: [0, 1.97, 0] }, 'y', 12).sphere(['glow', '#c81a1a'], 0.1, { p: [0, 2.02, 0], s: [1, 1.1, 1] }, 10);
  const g = k.build(), c = curio('case').box(['glass', '#cfeaf4'], 0.86, 0.88, 0.86, { p: [0, 1.44, 0] }).build(); c.name = 'case'; g.add(c); const o = crown('crown'); o.position.set(0, 1.14, 0); o.scale.setScalar(1.15); g.add(o); return g;
}
function alarm(p: Prop, w: WorldApi) {
  if (p.state.alarm) return; p.state.alarm = 1; const c = at(p, 0, 2.5, 0); w.bonus(c, 'ALARM RAISED', 100);
  repeat(w, 3, 1.9, () => w.audio.play('car_alarm', { pos: c, gain: 0.75, pitch: 1.15 })); repeat(w, 13, 0.45, (i) => { w.fx.light(c, 0xff1a10, 26, 22, 0.34); if (i % 2 === 0) w.audio.play('airhorn', { pos: c, gain: 0.16, pitch: 1.7 }); });
}

// ── off-world ──
const bumps = (x: number, y: number, z: number, seed: number) => 1 + 0.13 * Math.sin(x * 4 + seed) * Math.cos(y * 5 - seed) + 0.09 * Math.sin(z * 9 + x * 7 + seed) - 0.12 * Math.max(0, Math.sin(x * 6.1 + y * 5.3 + seed * 2)) ** 3;
function lump(r: number, seed: number, detail = 2) { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = bumps(p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r, seed); p.setXYZ(i, p.getX(i) * k * 1.12, p.getY(i) * k * 0.86, p.getZ(i) * k); } g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals(); return g; }
function rock() {
  const k = curio(); k.geo(['gunmetal', '#5e544e'], lump(0.92, 1.7, 3), { p: [0, 0.95, 0] }); for (const s of [-1, 1]) for (const q of [-1, 1]) strut(k, ['gunmetal', '#2c3038'], [s * 0.72, 0, q * 0.6], [s * 0.46, 0.42, q * 0.4], 0.08);
  const g = k.build(), c = curio('core'), glow: Surf = ['glow', new THREE.Color('#5affb8').multiplyScalar(1.5).getHex()];
  // Cracks wander over the real surface, so they sit in the rock and not in the air beside it.
  const on = (a: number, e: number): [number, number, number] => { const x = Math.sin(a) * Math.cos(e), y = Math.sin(e), z = Math.cos(a) * Math.cos(e), q = 0.98 * bumps(x, y, z, 1.7); return [x * q * 1.12, 0.95 + y * q * 0.86, z * q]; };
  for (let i = 0; i < 7; i++) { let a = i * 0.9, e = -0.5 + (i % 3) * 0.45, l = on(a, e); for (let j = 0; j < 8; j++) { a += 0.11 + 0.09 * Math.sin(i * 5 + j * 2.3); e += 0.13 * Math.cos(i * 3 + j * 1.9); const n = on(a, e); strut(c, glow, l, n, 0.075 - j * 0.005); l = n; } } const o = c.build(); o.name = 'core'; o.visible = false; g.add(o); return g;
}
const shard = (i: number) => curio().geo(['gunmetal', '#5e544e'], lump(0.36 + i * 0.05, i * 3, 1), { p: [Math.sin(i * 1.6) * 0.5, 0.9 + (i % 2) * 0.4, Math.cos(i * 1.6) * 0.5] }).geo(['glow', '#5affb8'], lump(0.2, i, 0), { p: [Math.sin(i * 1.6) * 0.3, 0.9 + (i % 2) * 0.4, Math.cos(i * 1.6) * 0.3] }).build();
function capsule() {
  const k = curio(), C: Surf = ['matte', '#d8d2c4'], S: Surf = ['matte', '#4a3c34'], T: Surf = ['gunmetal', '#50545e'];
  k.lathe(S, [[0, 0.34], [0.5, 0.36], [0.95, 0.46], [1.14, 0.6], [1.14, 0.68]], undefined, 24).lathe(['matte', '#7a6250'], [[1.12, 0.68], [0.98, 1.0]], undefined, 24).lathe(['matte', '#a8967e'], [[0.98, 1.0], [0.86, 1.28]], undefined, 24).lathe(C, [[0.86, 1.28], [0.5, 2.1], [0.46, 2.16], [0.44, 2.4], [0.36, 2.48], [0, 2.5]], undefined, 24).torus(T, 1.13, 0.035, { p: [0, 0.7, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 28).torus(T, 0.47, 0.03, { p: [0, 2.14, 0], r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 20);
  const lean = -0.42, turn = (a: number, l = lean) => new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(l, a, 0, 'YXZ'))).toArray().slice(0, 3) as [number, number, number];
  // Scorch streaks run up the skirt from the shield: 1.12 wide at 0.68 to 0.86 at 1.28.
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, l = 0.24 + ((i * 7) % 5) * 0.07, y = 0.7 + l * 0.46, q = 1.128 - (y - 0.68) * 0.433; k.box(S, 0.13, l, 0.03, { p: [Math.sin(a) * q, y, Math.cos(a) * q], r: turn(a, -0.41) }); }
  k.rbox(T, 0.62, 0.66, 0.07, 0.05, { p: [0, 1.36, 0.83], r: [lean, 0, 0] }).rbox(C, 0.52, 0.56, 0.08, 0.05, { p: [0, 1.36, 0.845], r: [lean, 0, 0] }).cyl(T, 0.13, 0.13, 0.05, { p: [0, 1.46, 0.85], r: [lean, 0, 0] }, 'z', 14).cyl(['ceramic', '#1c2c44'], 0.1, 0.1, 0.06, { p: [0, 1.46, 0.855], r: [lean, 0, 0] }, 'z', 14).cyl(['paint', '#e8b81c'], 0.02, 0.02, 0.2, { p: [0.16, 1.2, 0.965] }, 'x', 6); k.pic('pod', 0.68, 0.255, { p: [0, 0.915, 1.065], r: [lean, 0, 0] });
  for (const s of [-1, 1]) { k.cyl(T, 0.11, 0.11, 0.05, { p: [Math.sin(s * 0.95) * 0.74, 1.56, Math.cos(s * 0.95) * 0.74], r: turn(s * 0.95) }, 'z', 12).cyl(['ceramic', '#1c2c44'], 0.085, 0.085, 0.06, { p: [Math.sin(s * 0.95) * 0.745, 1.565, Math.cos(s * 0.95) * 0.745], r: turn(s * 0.95) }, 'z', 12); } for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; strut(k, T, [Math.sin(a) * 1.15, 0, Math.cos(a) * 1.15], [Math.sin(a) * 0.8, 0.46, Math.cos(a) * 0.8], 0.09); } k.cone(['paint', '#e8281c'], 0.16, 0.3, { p: [0, 2.62, 0] }, 'y', 12); return k.build();
}
/** Thirty years in storage and nobody checked whether there was fuel left. */
function liftoff(p: Prop, h: HitInfo, w: WorldApi): true {
  const o = detach(p)!; let t = 0, puffs = 0, last = 1e9, done = false; w.bonus(at(p, 0, 2.6, 0), 'WE HAVE LIFTOFF', 300); w.audio.play('whoosh', { pos: p.center, gain: 1.4, pitch: 0.5 }); w.audio.play('hiss', { pos: p.center, gain: 1 }); w.fx.explosion(p.pos.clone(), 'small', 1.8); w.shake(0.5);
  const e = v3(0, 0, 0), down = v3(0, -4, 0); w.debris(o, { vel: v3(h.dir.x * 0.7 + rand(-0.6, 0.6), 11.5, h.dir.z * 0.7 + rand(-0.6, 0.6)), spin: v3(rand(-0.8, 0.8), 2, rand(-0.8, 0.8)), mass: 300, life: 9, collider: { k: 'cyl', r: 0.85, h: 1.9, p: [0, 1.4, 0] }, onUpdate: (d, dt) => {
    if (done) return; t += dt; e.set(0, 0.3, 0).applyQuaternion(d.quaternion).add(d.position); if (t < 0.8 && t > puffs * 0.05) { puffs++; w.fx.flame(e, down, 0.8); w.fx.smoke(e, down, 1, 0xb8b0a8, 1.2); }
    const falling = d.position.y < last; if (t > 1 && !falling && d.position.y < 5) { done = true; const c = d.position.clone(); w.bonus(c.clone().setY(c.y + 2), 'SPLASHDOWN (DRY)', 300); w.explode(c, { style: 'fuel', radius: 4.2, damage: 230, force: 9 }); smoulder(w, c, 4, 0.8); } last = d.position.y;
  } });
  smash(p, h, w, { colors: [0xd8d2c4, 0x4a3c34, 0x50545e], count: 14, sound: 'break_metal', bursts: [['steam', 30]] }); return true;
}

// ── the ceiling ──
function biplane(): THREE.Object3D {
  const g = new THREE.Group(), R: Surf = ['paint', '#c8281c'], C: Surf = ['paint', '#f2e6c4'], W: Surf = ['wood', '#9a6430'], D: Surf = ['gunmetal', '#2c3038'];
  const b = curio(); b.profile(R, [[1.35, -0.3], [1.42, 0], [1.35, 0.3], [0.5, 0.36], [0.3, 0.24], [-0.15, 0.24], [-0.3, 0.42], [-0.7, 0.34], [-2.5, 0.12], [-2.5, -0.04], [-0.5, -0.36]], 0.52, undefined, 0.09).cyl(D, 0.34, 0.36, 0.3, { p: [0, 0, 1.45] }, 'z', 16).box(['matte', '#3a1c10'], 0.36, 0.06, 0.42, { p: [0, 0.27, 0.06] }).sphere(['glass', '#cfeaf4'], 0.16, { p: [0, 0.4, 0.42], s: [1, 1, 0.3] }, 8);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; b.cyl(STEEL, 0.06, 0.06, 0.2, { p: [Math.sin(a) * 0.32, Math.cos(a) * 0.32, 1.45], r: [0, 0, -a] }, 'y', 7); } for (const s of [-1, 1]) { strut(b, W, [s * 0.18, -0.3, 0.75], [s * 0.52, -0.82, 0.85], 0.05); strut(b, W, [s * 0.18, -0.3, 0.45], [s * 0.52, -0.82, 0.8], 0.05); b.cyl(['rubber', '#1b1b1e'], 0.24, 0.24, 0.1, { p: [s * 0.58, -0.84, 0.82] }, 'x', 14).cyl(C, 0.13, 0.13, 0.11, { p: [s * 0.58, -0.84, 0.82] }, 'x', 10); strut(b, D, [s * 0.5, 0.9, 0.6], [0, 2.1, 0.1], 0.014); strut(b, D, [s * 0.4, 0.9, 0.2], [0, 2.1, 0.1], 0.014); } b.cyl(D, 0.03, 0.03, 1.16, { p: [0, -0.84, 0.82] }, 'x', 6).torus(D, 0.06, 0.015, { p: [0, 2.1, 0.1] }, Math.PI * 2, 10); g.add(b.build());
  const wing = (n: string, y: number, z: number, span: number) => { const k = curio(n); k.rbox(R, span, 0.07, 0.78, 0.03, { p: [0, y, z] }); for (const s of [-1, 1]) { k.box(C, 0.5, 0.074, 0.782, { p: [s * span * 0.36, y, z] }).cyl(R, 0.14, 0.14, 0.076, { p: [s * span * 0.36, y, z] }, 'y', 14); } for (let i = 0; i < 12; i++) k.box(['paint', '#a01e16'], 0.02, 0.078, 0.76, { p: [(i - 5.5) * (span / 12), y, z] }); if (y > 0) for (const s of [-1, 1]) for (const x of [0.3, 1.5]) for (const q of [-0.22, 0.24]) strut(k, W, [s * x, y, z + q], [s * x * (x > 1 ? 1 : 0.8), -0.2, z + q - 0.05], 0.045); g.add(k.build()); };
  wing('wingT', 0.9, 0.46, 4.7); wing('wingB', -0.22, 0.4, 4.3);
  g.add(curio('tail').rbox(R, 1.5, 0.05, 0.46, 0.02, { p: [0, 0.08, -2.45] }).profile(C, [[-2.2, 0.08], [-2.35, 0.62], [-2.62, 0.72], [-2.78, 0.5], [-2.72, 0.05]], 0.05).build());
  const pr = curio('prop').rbox(W, 0.13, 1.7, 0.04, 0.02).sphere(GOLD, 0.1, { p: [0, 0, 0.05] }, 9).build(); pr.position.set(0, 0, 1.68); pr.rotation.z = 0.7; g.add(pr); return g;
}
/** Cut loose something that hangs: falls whole, then `land` runs once on impact with the wreck and where it hit. */
function fall(p: Prop, h: HitInfo, w: WorldApi, mass: number, life: number, land: (o: THREE.Object3D, c: THREE.Vector3) => void, collider?: PropDef['colliders'] & unknown[]) {
  const o = detach(p); if (!o) return; let last = o.position.y, fell = 0, done = false, t = 0; w.audio.play('ricochet', { pos: at(p, 0, 2, 0), gain: 0.8, pitch: 0.6 }); w.audio.play('squeak', { pos: p.center, gain: 0.8, pitch: 0.35 });
  w.debris(o, { vel: v3(h.dir.x * 1.2, -0.5, h.dir.z * 1.2), spin: rvel(0.35, 0.2), mass, life, collider: collider?.[0] as never, onUpdate: (d, dt) => { if (done) return; t += dt; const v = (d.position.y - last) / Math.max(dt, 1e-3); last = d.position.y; fell = Math.min(fell, v); if (t > 0.3 && fell < -2 && v > fell * 0.4) { done = true; land(d, d.position.clone()); } } });
}
const hurt = (w: WorldApi, c: THREE.Vector3, r: number, dmg: number) => { for (const q of w.near(c, r)) w.damage(q, { damage: dmg, source: 'impact', point: c, dir: q.center.clone().sub(c).normalize() }); };
function planeDown(p: Prop, h: HitInfo, w: WorldApi): true {
  w.bonus(p.center, 'CLEARED FOR LANDING', 150); fall(p, h, w, 220, 10, (o, c) => {
    w.bonus(c.clone().setY(c.y + 1.4), 'ROUGH LANDING', 300); w.shake(0.9); w.audio.play('break_wood', { pos: c, gain: 1.3, pitch: 0.6 }); w.audio.play('break_metal', { pos: c, gain: 1, pitch: 0.7 }); w.audio.play('boom_small', { pos: c, gain: 0.6, pitch: 0.7 }); w.fx.burst(c, 'dust', 40, 1.8);
    w.fx.shatter({ center: c, size: v3(3.5, 0.6, 2), material: 'wood', colors: [0xc8281c, 0xf2e6c4, 0x9a6430], count: 26, power: 1.5 }); hurt(w, c, 2.2, 260); smoulder(w, c, 3, 0.6);
    w.after(0, () => { o.updateWorldMatrix(true, true); for (const n of ['wingT', 'wingB', 'tail', 'prop']) { const q = o.getObjectByName(n); if (!q?.parent) continue; q.matrixWorld.decompose(q.position, q.quaternion, q.scale); q.removeFromParent(); w.debris(q, { vel: rvel(n === 'prop' ? 5 : 2.2, n === 'prop' ? 7 : 3.4), spin: rvel(n === 'prop' ? 14 : 2, 2), mass: 14, life: 8 }); } });
  }, [{ k: 'box', half: [0.4, 0.4, 1.9], p: [0, 0, -0.5] }]); return true;
}
const BALL = 1.02;
const planet = () => curio().on('world', new THREE.SphereGeometry(BALL, 26, 16)).build();
function globe() { const k = curio(); k.on('world', new THREE.SphereGeometry(BALL, 26, 16), { r: [0, -0.9, 0.36] }).dab('#d8a440', new THREE.TorusGeometry(BALL + 0.09, 0.035, 6, 30), { r: [0, 0, 0] }).dab('#d8a440', new THREE.CylinderGeometry(0.04, 0.04, 2.36, 7), { r: [0, 0, 0.36] }).dab('#d8a440', new THREE.TorusGeometry(0.1, 0.025, 6, 10), { p: [0, BALL + 0.2, 0] }); return k.build(); }
/** It is a ball. It does what balls do. */
function worldTour(p: Prop, h: HitInfo, w: WorldApi): true {
  w.bonus(p.center, 'DROPPED THE WORLD', 150); w.audio.play('ricochet', { pos: p.center, gain: 0.8, pitch: 0.6 }); w.fx.burst(p.center, 'sparks', 14, 1); const o = spare('mus-world').clone(), f = h.dir.clone().setY(0); o.position.copy(p.center); if (f.lengthSq() < 0.05) f.set(rand(-1, 1), 0, 1); f.normalize();
  let t = 0, next = 0, hits = 0, last = o.position.y, fell = 0, landed = false; const seen = new Set<number>(), prev = o.position.clone();
  w.debris(o, { vel: f.clone().multiplyScalar(5.5).setY(-1), spin: v3(f.z * 5.5, 0, -f.x * 5.5), mass: 420, life: 11, collider: { k: 'ball', r: BALL }, onUpdate: (d, dt) => {
    t += dt; const v = (d.position.y - last) / Math.max(dt, 1e-3); last = d.position.y; fell = Math.min(fell, v); if (!landed && fell < -2 && v > fell * 0.4) { landed = true; w.shake(0.8); w.audio.play('thud', { pos: d.position, gain: 1.4, pitch: 0.6 }); w.audio.play('bell', { pos: d.position, gain: 0.6, pitch: 0.4 }); w.fx.burst(d.position, 'dust', 26, 1.4); }
    if ((next -= dt) > 0) return; next = 0.1; const sp = prev.distanceTo(d.position); prev.copy(d.position); if (sp < 0.09) return;
    for (const q of w.near(d.position, BALL + 0.2)) { if (seen.has(q.uid)) continue; seen.add(q.uid); hits++; w.damage(q, { damage: 140, source: 'impact', point: d.position.clone(), dir: q.center.clone().sub(d.position).normalize() }); if (hits === 8) w.bonus(d.position.clone().setY(2.4), 'WORLD TOUR', 500); }
  } }); return true;
}
const merge = (g: THREE.BufferGeometry[]) => mergeGeometries(g);

const fixed = { fixed: true } as const;
export const MUSEUM: PropDef[] = [
  ...BONY, ...STONY,
  { id: 'painting', name: 'Old Master', value: 180, hp: 30, material: 'wood', mass: 9, ...fixed, instanced: true, burns: true, variants: PICTURES.length, model: painting, onHit: paintHit, onDestroy: paintDie },
  { id: 'amphora', name: 'Very Old Pot', value: 45, hp: 1, material: 'ceramic', mass: 4, instanced: true, variants: 3, model: amphora, colliders: (v) => [...upright([0.1, 0.12, 0.1][v]!, [0.65, 0.46, 0.735][v]!, [0.15, 0.18, 0.13][v]!)], onDestroy: (p, h, w) => { const n = streak(w, 'pots', 1.6); if (n === 8) w.bonus(p.center, 'ANCIENT HISTORY', 250); return smash(p, h, w, { colors: p.variant === 1 ? [0xe0b070, 0x1c120e, 0xc89858] : [0xc8683a, 0x1c120e, 0xa85428], count: 12, bursts: [['dust', 5]] }); } },
  { id: 'knight_armor', name: 'Empty Suit', value: 160, hp: 60, material: 'metal', mass: 40, ...fixed, instanced: true, variants: 2, model: suit, colliders: [{ k: 'box', half: [0.32, 0.93, 0.2], p: [0, 0.93, 0] }], onDestroy: suitDie },
  { id: 'sarcophagus', name: 'Occupied (Supposedly)', value: 1100, hp: 220, material: 'gold', mass: 500, ...fixed, variants: 2, model: coffin, colliders: [{ k: 'box', half: [0.44, 1.14, 0.3], p: [0, 1.14, 0] }], onHit: (p, h, w) => { w.audio.play('ding', { pos: h.point, gain: 0.5, pitch: rand(0.6, 0.9) }); w.fx.burst(h.point, 'sparks', 4, 0.6); stages(p, h, [0.6], () => openUp(p, h, w)); },
    onDestroy: (p, h, w) => { const c = p.center.clone(); if (node(p, 'lid')) openUp(p, h, w); const d = detach(p, 'duck'); if (d) { w.audio.play('squeak', { pos: c, gain: 1.2 }); w.debris(d, { vel: knock(h, 3, 9), spin: rvel(9, 4), mass: 1, life: 9 }); } return smash(p, h, w, { colors: [0xf0bc48, 0x1f4f9a, 0x7a1830], count: 28, power: 1.3, bursts: [['coins', 30], ['dust', 20]] }); } },
  { id: 'display_case', name: 'Important Artefact', value: 170, hp: 22, material: 'glass', mass: 60, ...fixed, instanced: true, variants: EXHIBITS.length, model: (v) => flat(vitrine(v)), colliders: [{ k: 'box', half: [0.42, 0.775, 0.35], p: [0, 0.775, 0] }], onDestroy: (p, h, w) => { w.fx.shatter({ center: at(p, 0, 0.45, 0), size: v3(0.8, 0.85, 0.66), quat: p.quat, material: 'wood', colors: [0x3c2418, 0x4c3020, 0xd8a440], count: 12 }); const v = p.variant; toss(p, w, `mus-thing${v}`, () => spare(`mus-thing${v}`), { at: [0, 1, 0], up: 6, out: 2, mass: 2, life: 7 }); w.audio.play('glass_rain', { pos: p.center, gain: 0.5 }); w.bonus(p.center, ['LOST SIGNAL', 'CRUMBS', 'UNHOLY', 'SOCK IT TO THEM', 'NO SPOON'][v]!, 30); return smash(p, h, w, { center: at(p, 0, 1.2, 0), size: v3(0.8, 0.65, 0.66), colors: [0xd4ecf4, 0xf4fcff], count: 18 }); } },
  { id: 'crown_jewel', name: 'The Crown Jewels', value: 3000, hp: 130, material: 'gold', mass: 200, ...fixed, model: jewels, colliders: [{ k: 'box', half: [0.6, 0.08, 0.6], p: [0, 0.08, 0] }, { k: 'box', half: [0.46, 0.98, 0.46], p: [0, 0.98, 0] }],
    onHit: (p, h, w) => { alarm(p, w); const g = node(p, 'case'); if (g?.visible) { g.visible = false; w.audio.play('break_glass', { pos: p.center, gain: 1.1 }); w.fx.shatter({ center: at(p, 0, 1.44, 0), size: v3(0.86, 0.88, 0.86), material: 'glass', colors: [0xcfeaf4, 0xffffff], count: 26, from: h.point }); } },
    onDestroy: (p, h, w) => { alarm(p, w); const o = detach(p, 'crown'); if (o) w.debris(o, { vel: knock(h, 2, 9), spin: rvel(5, 8), mass: 2, life: 10 }); w.bonus(at(p, 0, 2.2, 0), 'PRICELESS', 2000); w.audio.play('jackpot', { pos: p.center, gain: 1 }); w.slowmo(0.5, 0.35); w.fx.shatter({ center: at(p, 0, 1.3, 0), size: v3(0.6, 0.5, 0.6), material: 'gold', colors: [0xe8203c, 0x2868f0, 0x28b86a, 0xb048f0, 0xf0bc48], count: 30, power: 1.6 }); return smash(p, h, w, { colors: [0xf0e8d8, 0xf0bc48, 0x8a1430], count: 22, bursts: [['coins', 50], ['sparks', 16]] }); } },
  { id: 'meteorite', name: 'A Rock (From Space)', value: 3200, hp: 1700, armor: 60, material: 'metal', mass: 4000, ...fixed, model: rock, colliders: [{ k: 'ball', r: 0.88, p: [0, 0.95, 0] }, { k: 'box', half: [0.66, 0.3, 0.55], p: [0, 0.3, 0] }],
    onHit: (p, h, w) => { if (h.source === 'bullet' && h.damage < 60) { if ((p.state.n = (p.state.n ?? 0) + 1) % 8 === 3) w.bonus(h.point, pick(['IT HIT A PLANET ONCE', 'ROCK WINS']), 1); return; } stages(p, h, [0.8, 0.5, 0.25], (i) => { const c = node(p, 'core'); if (c) c.visible = true; w.fx.light(p.center, 0x5affb8, 14, 9, 0.6); w.fx.explosion(h.point.clone(), 'electric', 1.1 + i * 0.4); w.audio.play('zap', { pos: p.center, gain: 0.9, pitch: 0.7 }); w.bonus(at(p, 0, 2, 0), ['IT IS HUMMING', 'IT IS GLOWING', 'IT IS UPSET'][i]!, 100 + i * 100); }); },
    onDestroy: (p, h, w) => { for (let i = 0; i < 4; i++) toss(p, w, `mus-shard${i}`, () => spare(`mus-shard${i}`), { up: 9, out: 6, mass: 40, trail: 'smoke', life: 8 }); w.bonus(at(p, 0, 2, 0), 'STAR CROSSED', 600); w.explode(p.center.clone(), { style: 'electric', radius: 6, damage: 300, force: 12 }); w.slowmo(0.5, 0.35); return smash(p, h, w, { colors: [0x5e544e, 0x2a2422, 0x5affb8], count: 30, power: 2 }); } },
  { id: 'space_capsule', name: 'Probably Fine 1', value: 2200, hp: 420, armor: 15, material: 'metal', mass: 900, ...fixed, model: capsule, colliders: [{ k: 'cyl', r: 1.08, h: 0.6, p: [0, 0.68, 0] }, { k: 'cyl', r: 0.82, h: 0.7, p: [0, 1.3, 0] }, { k: 'cyl', r: 0.52, h: 0.85, p: [0, 2.05, 0] }, { k: 'cyl', r: 0.7, h: 0.4, p: [0, 0.2, 0] }], onHit: (p, h, w) => stages(p, h, [0.66, 0.33], (i) => { w.fx.jet(h.point, h.normal, 'gas', 2); w.audio.play('hiss', { pos: h.point, gain: 0.9 }); w.bonus(at(p, 0, 2.6, 0), ['WHO LEFT FUEL IN IT', 'T MINUS SOON'][i]!, 50); }), onDestroy: liftoff },
  { id: 'velvet_rope', name: 'Velvet Suggestion', value: 14, hp: 8, material: 'gold', mass: 12, ...fixed, instanced: true, model: () => ropeModel(), colliders: [...[-1, 1].map((s) => ({ k: 'box', half: [0.06, 0.48, 0.06], p: [s * 0.8, 0.48, 0] }) as const), { k: 'box', half: [0.74, 0.09, 0.03], p: [0, 0.74, 0] }], onDestroy: (p, h, w) => { const d = h.dir; for (const s of [-1, 1]) toss(p, w, `mus-post${s}`, () => spare(`mus-post${s}`), { vel: v3(d.x * 2.5 + rand(-1, 1), rand(1.5, 3.5), d.z * 2.5 + rand(-1, 1)), spin: 8, mass: 4, life: 5 }); if (streak(w, 'rope', 4) === 6) w.bonus(p.center, 'QUEUE JUMPER', 150); w.audio.play('clank', { pos: p.center, gain: 0.7, pitch: rand(1.2, 1.7) }); w.fx.burst(p.center, 'paper', 3, 0.5); w.fx.shatter({ center: p.center.clone(), size: v3(1.4, 0.2, 0.1), quat: p.quat, material: 'fabric', colors: [0xa81e34, 0xc8304a], count: 8 }); return true; } },
  { id: 'biplane', name: 'First Flight', value: 2600, hp: 130, material: 'wood', mass: 220, hang: 1.3, model: biplane, colliders: [{ k: 'box', half: [0.3, 0.36, 2.0], p: [0, 0, -0.5] }, { k: 'box', half: [2.3, 0.08, 0.38], p: [0, 0.9, 0.46] }, { k: 'box', half: [2.1, 0.08, 0.38], p: [0, -0.22, 0.4] }], onHit: (p, h, w) => { const pr = spun(p, 'prop'); if (pr) pr.rotation.z += 0.9; stages(p, h, [0.5], () => { smoulder(w, p.center, 2.5, 0.5); w.bonus(h.point, 'MAYDAY', 40); }); }, onDestroy: planeDown },
  { id: 'globe', name: 'The Whole World', value: 1500, hp: 90, material: 'metal', mass: 300, hang: 0.9, model: globe, colliders: [{ k: 'ball', r: BALL }], onDestroy: worldTour },
];
const post = (k: Curio, s: number) => k.cyl(GOLD, 0.022, 0.026, 0.84, { p: [s * 0.8, 0.45, 0] }, 'y', 6).lathe(GOLD, [[0.15, 0], [0.15, 0.015], [0.05, 0.05], [0.02, 0.06]], { p: [s * 0.8, 0, 0] }, 9).sphere(GOLD, 0.05, { p: [s * 0.8, 0.91, 0] }, 5).cyl(GOLD, 0.036, 0.036, 0.03, { p: [s * 0.8, 0.83, 0] }, 'y', 6);
function ropeModel() { const k = curio(); post(k, -1); post(k, 1); k.pipe(RED, [[-0.78, 0.83, 0], [-0.4, 0.69, 0], [0, 0.645, 0], [0.4, 0.69, 0], [0.78, 0.83, 0]], 0.03, 8, 5); return k.build(); }
for (const [n, f] of Object.entries(KNIGHT)) SUIT.forEach((_, v) => addSpare(`mus-suit-${n}-${v}`, () => { const k = curio(); f(k, v); return k.build(); }));
THING.forEach((_, v) => addSpare(`mus-thing${v}`, () => thing(v))); PICTURES.forEach((_, v) => addSpare(`mus-pic${v}`, () => painting(v))); for (let i = 0; i < 4; i++) addSpare(`mus-shard${i}`, () => shard(i));
for (const s of [-1, 1]) addSpare(`mus-post${s}`, () => post(curio(), s).build()); addSpare('mus-world', planet);
