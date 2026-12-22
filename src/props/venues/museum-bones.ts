import * as THREE from 'three';
import type { ColliderSpec, HitInfo, Prop, PropDef, V3, WorldApi } from '../../core/types';
import { Sculpt, type Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { Blob } from '../smash/blob';
import { strut } from '../boom/kit';
import { at, detach, knock, local, repeat, smash } from '../smash/util';

const BONE: Surf = ['wood', '#b8854a'], PALE: Surf = ['wood', '#dcb67c'], DARK: Surf = ['wood', '#7d5328'], TOOTH: Surf = ['ceramic', '#fbf3da'], STEEL: Surf = ['gunmetal', '#3a3f48'];
export const BONES = [0xc79a5e, 0xe2c08a, 0x9a6a38];

/** One vertebra: spool, spine on top, wings at the sides, chevron below. */
function vert(s: Sculpt, y: number, z: number, r: number, len: number, up: number, side: number, tilt = 0, down = 0) {
  s.cyl(BONE, r, r, len * 0.8, { p: [0, y, z], r: [tilt, 0, 0] }, 'z', 7); s.cyl(PALE, r * 1.16, r * 1.16, len * 0.2, { p: [0, y, z], r: [tilt, 0, 0] }, 'z', 7);
  if (up) s.box(PALE, r * 0.42, up, len * 0.52, { p: [0, y + r + up * 0.42, z - up * 0.18], r: [tilt - 0.25, 0, 0] });
  if (side) s.box(BONE, side * 2 + r * 2, r * 0.36, len * 0.42, { p: [0, y + r * 0.3, z], r: [tilt, 0, 0] });
  if (down) s.box(BONE, r * 0.36, down, len * 0.34, { p: [0, y - r - down * 0.4, z - down * 0.2], r: [0.4, 0, 0] });
}
/** Long bone with knuckles at both ends. */
function long(s: Sculpt, a: V3, b: V3, r: number, k0 = 1.7, k1 = 1.6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), g = new THREE.LatheGeometry([[0, -0.5], [r * 1.25, -0.48], [r * 0.95, -0.34], [r * 0.8, 0], [r * 0.95, 0.34], [r * 1.25, 0.48], [0, 0.5]].map((p) => new THREE.Vector2(p[0]!, p[1]! * l)), 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); s.geo(BONE, g);
  for (const [p, k] of [[a, k0], [b, k1]] as const) for (const q of [-1, 1]) s.sphere(PALE, r * k * 0.72, { p: [p[0] + q * r * 0.55, p[1], p[2]] }, 7);
}
type P2 = readonly [number, number];
/** Flat cheek of a skull: side silhouette [forward, up] with holes, bent so the pair meets at the snout. */
function cheek(s: Sculpt, surf: Surf, pts: readonly P2[], holes: readonly (readonly [number, number, number, number])[], half: (z: number) => number, thick = 0.055) {
  const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); for (const [x, y, a, b] of holes) { const h = new THREE.Path(); h.absellipse(x, y, a, b, 0, Math.PI * 2, true, 0); sh.holes.push(h); }
  for (const q of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 5 }), p = g.attributes.position as THREE.BufferAttribute; g.deleteAttribute('normal'); g.deleteAttribute('uv');
    for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i), d = p.getZ(i); p.setXYZ(i, q * (half(z) + d - thick / 2 + Math.sin(y * 4) * 0.015), y, z); }
    if (q > 0) { const a = p.array as Float32Array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]!; a[i + 3 + k] = a[i + 6 + k]!; a[i + 6 + k] = t; } }
    g.computeVertexNormals(); s.geo(surf, g);
  }
}

// ── the rex ──
const HIP: V3 = [0, 2.62, 0];
const SKULL: P2[] = [[0, 0.06], [0.02, 0.56], [0.2, 0.74], [0.42, 0.78], [0.62, 0.7], [0.95, 0.62], [1.26, 0.5], [1.42, 0.34], [1.4, 0.14], [1.15, 0.06], [0.8, 0.02], [0.5, 0.05], [0.34, -0.1], [0.12, -0.12]];
const JAW: P2[] = [[0, 0], [0.04, 0.2], [0.3, 0.16], [0.5, 0.06], [1.24, 0.05], [1.3, -0.03], [1.2, -0.16], [0.7, -0.17], [0.3, -0.17], [0.08, -0.1]];
const hw = (z: number) => 0.36 - (z / 1.42) * 0.2 + Math.max(0, 0.05 - Math.abs(z - 0.45) * 0.12);
function rex(): THREE.Object3D {
  const g = new THREE.Group(), part = (name: string, fn: (s: Sculpt) => void, p: V3 = [0, 0, 0], rx = 0) => { const s = new Sculpt(name); fn(s); const o = s.build(); o.position.set(p[0], p[1], p[2]); o.rotation.x = rx; g.add(o); };
  part('pelvis', (s) => {
    for (let i = 0; i < 5; i++) vert(s, 2.66 + i * 0.012, -0.5 + i * 0.23, 0.115, 0.23, 0.3, 0.14);
    for (const q of [-1, 1]) {
      s.profile(BONE, [[-0.72, 2.62], [-0.6, 2.92], [-0.1, 3.06], [0.42, 2.98], [0.62, 2.68], [0.4, 2.62], [0.16, 2.5], [-0.2, 2.5], [-0.42, 2.6]], 0.07, { p: [q * 0.25, 0, 0], r: [0, 0, q * 0.12] }, 0.02);
      s.torus(PALE, 0.15, 0.05, { p: [q * 0.31, 2.52, 0], r: [0, Math.PI / 2, 0] }, Math.PI * 2, 12); strut(s, BONE, [q * 0.24, 2.45, -0.1], [q * 0.08, 1.92, -0.72], 0.1, 0.13); strut(s, BONE, [q * 0.2, 2.45, 0.14], [q * 0.05, 1.78, 0.34], 0.1, 0.14);
    }
    s.rbox(PALE, 0.2, 0.13, 0.62, 0.05, { p: [0, 1.74, 0.42] }); s.cyl(STEEL, 0.045, 0.045, 1.76, { p: [0, 0.88, 0.36] }, 'y', 8); s.cyl(STEEL, 0.2, 0.24, 0.05, { p: [0, 0.025, 0.36] }, 'y', 14);
  });
  // Mid-stride: one foot forward, one pushing off.
  for (const q of [-1, 1]) part(q < 0 ? 'legL' : 'legR', (s) => {
    const f = q > 0 ? 1 : 0, hip: V3 = [q * 0.36, HIP[1] - 0.1, 0], knee: V3 = [q * 0.46, f ? 1.62 : 1.5, f ? 0.86 : 0.5], ank: V3 = [q * 0.46, f ? 0.76 : 0.86, f ? 0.5 : -0.5], toe: V3 = [q * 0.46, 0.16, f ? 0.94 : -0.22];
    long(s, hip, knee, 0.12, 1.5, 1.7); long(s, knee, ank, 0.088, 1.9, 1.5); strut(s, PALE, [q * 0.57, knee[1], knee[2] - 0.05], [q * 0.55, ank[1], ank[2]], 0.05); for (const k of [-1, 0, 1]) strut(s, BONE, [ank[0] + k * 0.05, ank[1], ank[2]], [toe[0] + k * 0.1, toe[1], toe[2]], 0.09);
    for (const k of [-1, 0, 1]) { const dx = k * 0.24, l = k ? 0.44 : 0.56; strut(s, BONE, [toe[0] + k * 0.1, 0.14, toe[2]], [toe[0] + dx * 0.8, 0.09, toe[2] + l * 0.7], 0.11, 0.1); s.sphere(PALE, 0.075, { p: [toe[0] + dx * 0.8, 0.09, toe[2] + l * 0.7] }, 7); s.cyl(DARK, 0, 0.06, 0.2, { p: [toe[0] + dx, 0.06, toe[2] + l * 0.98], r: [0.25, k * 0.35, 0] }, 'z', 6); }
    s.cone(DARK, 0.04, 0.16, { p: [toe[0] - q * 0.1, 0.1, toe[2] - 0.12], r: [-1.9, 0, 0] }, 'y', 6);
  });
  part('ribs', (s) => {
    for (let i = 0; i < 9; i++) vert(s, 2.72 + i * 0.034, 0.66 + i * 0.185, 0.105, 0.185, 0.26 - i * 0.008, 0.1, -0.18);
    for (let i = 0; i < 9; i++) { const z = 0.62 + i * 0.185, y = 2.74 + i * 0.034, k = Math.sin(((i + 1.4) / 10.6) * Math.PI), w = 0.24 + k * 0.32, d = 0.5 + k * 0.72; for (const q of [-1, 1]) s.pipe(i % 2 ? BONE : PALE, [[q * 0.06, y, z], [q * w * 0.78, y - 0.05, z - 0.04], [q * w, y - d * 0.45, z + 0.02], [q * w * 0.72, y - d * 0.88, z + 0.12], [q * 0.13, y - d, z + 0.2]], 0.03, 9, 5); }
    for (let i = 0; i < 6; i++) { const z = 0.95 + i * 0.2, y = 1.98 + Math.abs(i - 2.6) * 0.045; for (const q of [-1, 1]) strut(s, PALE, [0, y - 0.03, z + 0.08], [q * 0.26, y + 0.06, z], 0.035); } for (const q of [-1, 1]) s.profile(BONE, [[1.45, 2.95], [1.6, 3], [2.15, 2.3], [2.26, 2.06], [2.06, 2.02], [1.92, 2.3]], 0.05, { p: [q * 0.47, 0, 0] }, 0.015);
  });
  // The famous ones.
  part('arms', (s) => { for (const q of [-1, 1]) { long(s, [q * 0.42, 2.12, 2.1], [q * 0.44, 1.84, 2.2], 0.04); long(s, [q * 0.44, 1.84, 2.2], [q * 0.38, 1.76, 2.44], 0.03); for (const k of [-1, 1]) { strut(s, PALE, [q * 0.38, 1.76, 2.44], [q * 0.38 + k * 0.05, 1.68, 2.54], 0.03); s.cone(DARK, 0.022, 0.09, { p: [q * 0.38 + k * 0.06, 1.63, 2.57], r: [2.7, 0, 0] }, 'y', 5); } } s.box(BONE, 0.8, 0.09, 0.1, { p: [0, 2.12, 2.1] }); });
  part('neck', (s) => { const c = new THREE.CatmullRomCurve3([[0, 3.02, 2.28], [0, 3.22, 2.62], [0, 3.62, 2.78], [0, 3.98, 2.92]].map((q) => new THREE.Vector3(...(q as [number, number, number])))); for (let i = 0; i < 7; i++) { const p = c.getPoint((i + 0.5) / 7), t = c.getTangent((i + 0.5) / 7); vert(s, p.y, p.z, 0.115 - i * 0.002, 0.19, 0.2, 0.12, -Math.atan2(t.y, t.z)); } });
  part('skull', (s) => {
    cheek(s, BONE, SKULL, [[0.47, 0.52, 0.09, 0.14], [0.88, 0.34, 0.17, 0.13], [0.2, 0.3, 0.1, 0.19], [1.24, 0.35, 0.07, 0.05]], hw);
    for (let i = 1; i < 8; i++) { const a = SKULL[i]!, b = SKULL[i + 1]!, m = (a[0] + b[0]) / 2; if (i > 7) break; strut(s, i % 2 ? PALE : BONE, [0, a[1] - 0.02, a[0]], [0, b[1] - 0.02, b[0]], hw(m) * 2 + 0.02, 0.07); }
    s.box(DARK, 0.5, 0.4, 0.06, { p: [0, 0.34, 0.06] }); s.box(DARK, 0.3, 0.05, 1.0, { p: [0, 0.1, 0.8] }); for (const q of [-1, 1]) { s.box(PALE, 0.1, 0.08, 0.3, { p: [q * 0.36, 0.7, 0.44], r: [0.1, 0, q * 0.3] }); for (let i = 0; i < 10; i++) { const z = 0.5 + i * 0.092, l = 0.13 + Math.sin(i * 1.9) * 0.035 + (i > 2 && i < 7 ? 0.05 : 0); s.cone(TOOTH, 0.032, l, { p: [q * (hw(z) - 0.005), 0.05 - l / 2 + (z > 1.15 ? 0.05 : 0), z], r: [Math.PI, 0, 0] }, 'y', 5); } }
  }, [0, 3.92, 2.92], 0.06);
  part('jaw', (s) => { cheek(s, BONE, JAW, [[0.3, 0.02, 0.09, 0.05]], (z) => hw(z) - 0.05, 0.05); s.box(DARK, 0.26, 0.05, 0.5, { p: [0, -0.12, 1.0] }); for (const q of [-1, 1]) for (let i = 0; i < 8; i++) { const z = 0.56 + i * 0.09, l = 0.1 + (i % 3) * 0.025; s.cone(TOOTH, 0.026, l, { p: [q * (hw(z) - 0.055), 0.05 + l / 2, z] }, 'y', 5); } }, [0, 3.84, 2.94], 0.42);
  part('tail1', (s) => { for (let i = 0; i < 9; i++) vert(s, 2.64 - Math.sin(i * 0.2) * 0.1, -0.76 - i * 0.24, 0.112 - i * 0.004, 0.24, 0.26 - i * 0.015, 0.15 - i * 0.008, 0, 0.26 - i * 0.015); });
  part('tail2', (s) => { for (let i = 0; i < 12; i++) vert(s, 2.55 + i * i * 0.0032, -2.92 - i * 0.19, 0.074 - i * 0.0052, 0.19, 0.11 - i * 0.009, i < 6 ? 0.05 : 0, 0.04 * i, i < 8 ? 0.1 - i * 0.01 : 0); });
  return g;
}
/** Each part: its colliders, what hangs off it, and what we shout. */
const PARTS: Record<string, { c: ColliderSpec; mid: V3; kids?: string[]; hp: number; say?: string }> = {
  pelvis: { c: { k: 'box', half: [0.36, 0.42, 0.55], p: [0, 2.55, -0.05] }, mid: [0, 2.55, 0], hp: 320 },
  legL: { c: { k: 'box', half: [0.2, 1.2, 0.42], p: [-0.48, 1.22, 0.15] }, mid: [-0.48, 1.3, 0.1], hp: 130, say: 'LEG DAY' },
  legR: { c: { k: 'box', half: [0.2, 1.2, 0.42], p: [0.48, 1.22, 0.55] }, mid: [0.48, 1.3, 0.6], hp: 130, say: 'STUMPED' },
  ribs: { c: { k: 'box', half: [0.52, 0.55, 0.82], p: [0, 2.46, 1.36] }, mid: [0, 2.45, 1.4], hp: 170, say: 'SPARE RIBS', kids: ['arms', 'neck', 'skull', 'jaw'] },
  arms: { c: { k: 'box', half: [0.45, 0.28, 0.24], p: [0, 1.86, 2.36] }, mid: [0, 1.86, 2.3], hp: 40, say: 'DISARMED' },
  neck: { c: { k: 'box', half: [0.2, 0.5, 0.3], p: [0, 3.5, 2.66] }, mid: [0, 3.5, 2.7], hp: 110, say: 'NECK DOWN', kids: ['skull', 'jaw'] },
  skull: { c: { k: 'box', half: [0.36, 0.38, 0.7], p: [0, 4.24, 3.62] }, mid: [0, 4.2, 3.6], hp: 130, say: 'HEADS UP' },
  jaw: { c: { k: 'box', half: [0.28, 0.13, 0.6], p: [0, 3.6, 3.5], rx: 0.42 }, mid: [0, 3.6, 3.5], hp: 70, say: 'JAW DROPPING' },
  tail1: { c: { k: 'box', half: [0.18, 0.32, 1.08], p: [0, 2.6, -1.72] }, mid: [0, 2.6, -1.7], hp: 110, say: 'TAIL END', kids: ['tail2'] },
  tail2: { c: { k: 'box', half: [0.09, 0.14, 1.08], p: [0, 2.68, -3.92] }, mid: [0, 2.65, -3.9], hp: 60, say: 'TAIL END' },
};
const NAMES = Object.keys(PARTS), clatter = (w: WorldApi, p: THREE.Vector3, n: number, d = 0.4) => w.after(d, () => repeat(w, n, 0.11, () => { w.audio.play(Math.random() < 0.6 ? 'hit_wood' : 'break_wood', { pos: p, gain: rand(0.5, 1), pitch: rand(0.8, 1.7) }); w.audio.play('clank', { pos: p, gain: 0.3, pitch: rand(1.3, 1.9) }); }));
const off = (p: Prop, i: number) => { (p as unknown as { body?: { collider(i: number): { setEnabled(b: boolean): void } } }).body?.collider(i).setEnabled(false); };
/** Let go of one part and everything it was holding up. */
function drop(p: Prop, name: string, h: HitInfo, w: WorldApi, hard: number): number {
  const o = detach(p, name); if (!o) return 0; off(p, NAMES.indexOf(name)); p.state[name] = -1; let n = 1;
  const v = knock(h, 1.6 * hard, 1.4 * hard), k = 1.6 + hard; w.debris(o, { vel: v, spin: new THREE.Vector3(rand(-k, k), rand(-k, k), rand(-k, k)), mass: name === 'arms' ? 3 : 24, life: 11, collider: shrink(PARTS[name]!.c, o, p) });
  for (const c of PARTS[name]!.kids ?? []) n += drop(p, c, h, w, hard * 0.7); return n;
}
/** The part's own box, moved into the detached object's frame and slimmed so neighbours do not start out overlapping. */
function shrink(c: ColliderSpec, o: THREE.Object3D, p: Prop): ColliderSpec {
  if (c.k !== 'box') return c; const m = new THREE.Vector3(...(c.p as [number, number, number])).multiplyScalar(p.scale).applyQuaternion(p.quat).add(p.pos).sub(o.position).applyQuaternion(o.quaternion.clone().invert()), f = 0.72 * p.scale;
  return { k: 'box', half: [Math.max(0.06, c.half[0] * f), Math.max(0.06, c.half[1] * f), c.half[2] * f], p: [m.x, m.y, m.z] };
}
function rexHit(p: Prop, h: HitInfo, w: WorldApi): boolean | void {
  if (h.source === 'script' || h.source === 'fire') return; const q = local(p, h.point), blast = h.source === 'blast'; let best = '', bd = 1e9;
  if (h.source === 'bullet') w.fx.burst(h.point, 'dust', 4, 0.6);
  for (const n of NAMES) {
    const P = PARTS[n]!; if (p.state[n] < 0) continue; const m = P.mid, half = (P.c as { half: V3 }).half, d = Math.hypot(Math.max(0, Math.abs(q.x - m[0]) - half[0]), Math.max(0, Math.abs(q.y - m[1]) - half[1]), Math.max(0, Math.abs(q.z - m[2]) - half[2]));
    if (blast) p.state[n] = (p.state[n] ?? 0) + h.damage * 0.75 * Math.max(0, 1 - d / 3.4); else if (d < bd) { bd = d; best = n; }
  }
  if (best) p.state[best] = (p.state[best] ?? 0) + h.damage;
  if (p.hp <= h.damage) return; // on its way out: rexDie drops the lot
  let lost = 0; for (const n of NAMES) if (p.state[n] >= PARTS[n]!.hp) {
    if (n === 'pelvis') { w.destroy(p, h); return true; }
    const c = at(p, ...PARTS[n]!.mid), k = drop(p, n, h, w, blast ? 1.8 : 0.8); if (!k) continue; lost += k; w.fx.burst(c, 'dust', 14, 1); w.audio.play('break_wood', { pos: c, gain: 0.9, pitch: 0.8 }); clatter(w, c, 3 + k); if (PARTS[n]!.say) w.bonus(c, PARTS[n]!.say!, 60 + k * 40);
  }
  if (lost && ((p.state.legL < 0 && p.state.legR < 0) || NAMES.filter((n) => p.state[n] < 0).length >= 7)) { w.destroy(p, h); return true; }
}
function rexDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = p.center.clone(), hard = h.source === 'blast' ? 2 : 0.7; for (const n of ['skull', 'jaw', 'neck', 'arms', 'tail2', 'ribs', 'tail1', 'legL', 'legR', 'pelvis']) drop(p, n, h, w, hard);
  smash(p, h, w, { colors: BONES, count: 26, power: 0.8, sound: 'break_wood', pitch: 0.7, gain: 1.2, bursts: [['dust', 30]] }); clatter(w, c, 12, 0.3); w.after(0.7, () => { w.audio.play('thud', { pos: c, gain: 1.2, pitch: 0.7 }); w.fx.burst(c.clone().setY(0.8), 'dust', 40, 1.6); w.shake(0.7); });
  w.shake(0.5); w.slowmo(0.7, 0.3); w.bonus(at(p, 0, 4.4, 1), 'EXTINCT AGAIN', 1500); return true;
}

// ── three horns ──
function trike(): THREE.Object3D {
  const s = new Sculpt(), b = new Blob([
    { a: [0, 0.52, 0], b: [0, 0.42, 0.5], ra: 0.3, rb: 0.2, k: 0.15 }, { a: [0, 0.42, 0.5], b: [0, 0.2, 0.86], ra: 0.19, rb: 0.07, k: 0.1 }, { a: [0.2, 0.3, 0.05], b: [0.16, 0.16, 0.5], ra: 0.12, rb: 0.07, k: 0.08, m: true }, { a: [0.2, 0.7, 0.1], b: [0.21, 0.82, 0.12], ra: 0.13, rb: 0.1, k: 0.08, m: true }, { a: [0, 0.16, 0.3], b: [0, 0.1, 0.72], ra: 0.09, rb: 0.05, k: 0.05 },
  ]);
  const face = b.mesh([-0.5, 0, -0.4], [0.5, 1.1, 1.0], 0.052); s.geo(BONE, face);
  for (const q of [-1, 1]) { const e = b.hit([q * 1, 0.6, 0.24], [-q, 0, 0]); s.sphere(DARK, 0.085, { p: [e.x, e.y, e.z], s: [0.4, 1, 1] }, 9); const n = b.hit([q * 1, 0.38, 0.6], [-q, 0, 0]); s.sphere(DARK, 0.055, { p: [n.x, n.y, n.z], s: [0.4, 1, 1.3] }, 8); }
  // Frill: a dished fan with scalloped edge.
  const fan = new THREE.Shape(); fan.absellipse(0, 0, 0.86, 0.8, 0, 7, false, 0); s.geo(BONE, new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, 0.95), { p: [0, 1.0, 0.36], r: [-Math.PI / 2 - 0.42, 0, 0], s: [1.04, 0.9, 0.98] }); s.geo(DARK, new THREE.SphereGeometry(0.97, 20, 6, 0, Math.PI * 2, 0, 0.95).scale(-1, 1, 1), { p: [0, 1.0, 0.36], r: [-Math.PI / 2 - 0.42, 0, 0], s: [1.04, 0.9, 0.98] });
  for (let i = 0; i < 13; i++) { const a = ((i - 6) / 13) * 5.0, r = 0.845; s.cone(PALE, 0.07, 0.17, { p: [Math.sin(a) * r, 0.86 + Math.cos(a) * r * 0.86, -0.18 - Math.cos(a) * 0.35], r: [-0.42, 0, -a] }, 'y', 6); }
  s.cone(DARK, 0.1, 0.2, { p: [0, 0.18, 0.9], r: [2.3, 0, 0] }, 'y', 7); s.cone(PALE, 0.085, 0.26, { p: [0, 0.66, 0.62], r: [0.35, 0, 0] }, 'y', 8); s.cyl(STEEL, 0.05, 0.05, 0.4, { p: [0, 0.2, 0] }, 'y', 8); s.box(STEEL, 0.5, 0.04, 0.5, { p: [0, 0.02, 0] });
  const g = new THREE.Group(); g.add(s.build());
  for (const q of [-1, 1]) { const h = new Sculpt(q < 0 ? 'hornL' : 'hornR'), c = new THREE.CatmullRomCurve3([[0, 0, 0], [q * 0.05, 0.3, 0.2], [q * 0.07, 0.52, 0.5], [q * 0.04, 0.64, 0.86]].map((v) => new THREE.Vector3(...(v as [number, number, number])))); for (let i = 0; i < 8; i++) { const a = c.getPoint(i / 8), e = c.getPoint((i + 1) / 8), d = e.clone().sub(a), o = new THREE.CylinderGeometry(0.1 * (1 - (i + 1) / 8.3), 0.1 * (1 - i / 8.3), d.length() * 1.05, 9); o.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); h.geo(i < 6 ? PALE : DARK, o, { p: a.add(e).multiplyScalar(0.5).toArray() }); } const o = h.build(); o.position.set(q * 0.21, 0.86, 0.13); g.add(o); }
  return g;
}

export const BONY: PropDef[] = [
  { id: 'dino_skeleton', name: 'T. Rex (Deceased)', value: 4000, hp: 900, material: 'wood', mass: 900, fixed: true, model: rex, colliders: NAMES.map((n) => PARTS[n]!.c), onHit: rexHit, onDestroy: rexDie, shatter: { colors: BONES } },
  { id: 'triceratops_skull', name: 'Three Good Points', value: 900, hp: 170, material: 'wood', mass: 160, fixed: true, model: trike, colliders: [{ k: 'box', half: [0.34, 0.45, 0.6], p: [0, 0.5, 0.28] }, { k: 'box', half: [0.8, 0.72, 0.1], p: [0, 1.0, -0.36], rx: -0.42 }, { k: 'box', half: [0.3, 0.32, 0.4], p: [0, 1.2, 0.5] }],
    onHit: (p, h, w) => { w.fx.burst(h.point, 'dust', 4, 0.6); for (const [i, n] of (['hornL', 'hornR'] as const).entries()) if (p.hp - h.damage < 170 * (0.7 - i * 0.35)) { const o = detach(p, n); if (o) { w.debris(o, { vel: knock(h, 3, 5), mass: 5 }); w.audio.play('break_wood', { pos: h.point, gain: 0.8, pitch: 1.3 }); w.bonus(h.point, i ? 'POINTLESS' : 'BICERATOPS', 50); } } },
    onDestroy: (p, h, w) => { for (const n of ['hornL', 'hornR']) { const o = detach(p, n); if (o) w.debris(o, { vel: knock(h, 2, 5), mass: 5 }); } clatter(w, p.center.clone(), 5, 0.2); return smash(p, h, w, { colors: BONES, count: 26, bursts: [['dust', 22]] }); } },
];
