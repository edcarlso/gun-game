import * as THREE from 'three';
import type { ColliderSpec, HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import { Blob, type Prim } from './blob';
import { BLUE, CHINA, DEEP } from './china-art';
import { curve, kit, Kit, type Pt } from './kit';
import { at, detach, front, knock, node, pick, rand, repeat, rvel, smash, spill, spun, stages, streak, upright } from './util';

const hex = (s: string) => parseInt(s.slice(1), 16);
const lathe = (p: readonly Pt[], seg: number, a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), seg, a0, a1);
/** Planar art across a revolved dish: uv from x,z instead of angle/arc. */
function dish(prof: readonly Pt[], seg: number, r: number) { const g = lathe(prof, seg), p = g.attributes.position!, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / r / 2, 0.5 - p.getZ(i) / r / 2); return g; }

// ── plates & cups ──
const PLATE_COL = [[0xf7f9fb, hex(BLUE), hex(DEEP)], [0xfff8f2, 0xe8527e, 0xd9a22e], [0xd9281f, 0xfff6e2, 0xf2c230], [0x0fa3a0, 0xff8a1f, 0xfff2d0], [0xfffdf5, 0x6b2fc0, 0xffd21f]];
const PLATE_BASE = ['#e9eef4', '#fff3ea', '#c9241c', '#0d8f8c', '#efeadf'];
function plateGeo(k: Kit, v: number, r: number, t: { p: readonly [number, number, number]; r?: readonly [number, number, number] }, seg = 18) {
  return k.art('gloss', `plate${v}`, dish([[r, r * 0.14], [r * 0.64, r * 0.03], [0, r * 0.03]], seg, r), t).plain('gloss', PLATE_BASE[v]!, lathe([[0, 0], [r * 0.6, 0], [r, r * 0.12], [r, r * 0.14]], seg), t);
}
/** Plates stand on edge in a little wire easel, facing +Z, because a plate lying down is not a target. */
function plate(v: number) {
  const k = kit(), r = 0.125, a = 1.42; plateGeo(k, v, r, { p: [0, r * Math.sin(a) + 0.006, -0.012], r: [a, 0, 0] }, 16);
  for (const x of [-0.05, 0.05]) k.plain('gloss', '#7a5030', new THREE.BoxGeometry(0.008, 0.012, 0.1), { p: [x, 0.006, 0] }).plain('gloss', '#7a5030', new THREE.BoxGeometry(0.008, 0.022, 0.008), { p: [x, 0.017, 0.04] });
  return k.build();
}
const CUP_COL = [[0xf7f9fb, hex(BLUE)], [0xfff8f2, 0xe8527e, 0xd9a22e], [0xff8a1f, 0xfff2d0, 0x0fa3a0], [0x5cc79a, 0xffffff]], CUP_TRIM = [BLUE, '#d9a22e', '#0fa3a0', '#ffffff'], CUP_IN = ['#f7f9fb', '#fff8f2', '#fff2d0', '#e8fff6'];
function teacup(v: number) {
  return kit().plain('gloss', CUP_IN[v]!, lathe([[0, 0], [0.045, 0], [0.078, 0.013], [0.074, 0.013], [0.03, 0.006]], 12)).plain('gloss', CUP_TRIM[v]!, lathe([[0.08, 0.0145], [0.072, 0.0135]], 12))
    .wrap('gloss', `cup${v}`, [[0.021, 0.008], [0.024, 0.014], [0.036, 0.028], [0.043, 0.05], [0.047, 0.074]], undefined, 12)
    .plain('gloss', CUP_IN[v]!, lathe([[0.047, 0.074], [0.043, 0.072], [0.038, 0.058]], 12)).plain('gloss', '#7a3f16', new THREE.CircleGeometry(0.039, 10).rotateX(-Math.PI / 2), { p: [0, 0.06, 0] })
    .plain('gloss', CUP_TRIM[v]!, new THREE.TorusGeometry(0.018, 0.0045, 4, 7, Math.PI * 1.2), { p: [0.043, 0.045, 0], r: [0, 0, -1.8] }).build();
}
function teapot(v: number) {
  const k = kit(), trim = CUP_TRIM[v]!; k.wrap('gloss', `cup${v}`, curve([[0.04, 0.008], [0.082, 0.045], [0.09, 0.085], [0.066, 0.125], [0.04, 0.138]], 7), undefined, 14)
    .plain('gloss', trim, lathe([[0, 0], [0.05, 0], [0.046, 0.01], [0.038, 0.012]], 12)).plain('gloss', trim, lathe([[0.046, 0.134], [0.044, 0.143], [0.026, 0.155], [0, 0.158]], 12)).plain('gloss', CUP_IN[v]!, new THREE.SphereGeometry(0.013, 7, 5), { p: [0, 0.167, 0] })
    .plain('gloss', trim, new THREE.TorusGeometry(0.04, 0.008, 5, 9, Math.PI * 1.1), { p: [-0.078, 0.082, 0], r: [0, 0, 1.42] });
  const spout = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.07, 0.05, 0], [0.115, 0.07, 0], [0.125, 0.11, 0], [0.152, 0.135, 0]].map((p) => new THREE.Vector3(...p as [number, number, number]))), 5, 0.0125, 6);
  return k.plain('gloss', CUP_IN[v]!, spout).build();
}

// ── vases ──
const VASES: { p: Pt[]; t: string; tint?: string; col: number[]; rim: string }[] = [
  { p: [[0.032, 0], [0.05, 0.03], [0.074, 0.1], [0.055, 0.17], [0.026, 0.205], [0.036, 0.24]], t: 'ming', col: [0xf7f9fb, hex(BLUE), hex(DEEP)], rim: BLUE },
  { p: [[0.04, 0], [0.056, 0.05], [0.045, 0.14], [0.03, 0.2], [0.052, 0.27]], t: 'blossom', col: [0xffffff, 0xff7da6, 0x6a4030], rim: '#ff7da6' },
  { p: [[0.05, 0], [0.078, 0.06], [0.082, 0.12], [0.05, 0.17], [0.04, 0.185]], t: 'zig', col: [0xf7efe0, 0xe8432a, 0x0f8f96, 0xf2a51f], rim: '#141a2a' },
  { p: [[0.034, 0], [0.068, 0.045], [0.066, 0.085], [0.022, 0.14], [0.019, 0.25], [0.028, 0.29]], t: 'drip', col: [0xfc4a1a, 0xf7b733, 0x12355b], rim: '#12355b' },
  { p: [[0.03, 0], [0.036, 0.02], [0.07, 0.13], [0.074, 0.18], [0.045, 0.215], [0.05, 0.235]], t: 'crackle', col: [0x2f9e88, 0x8fe0c8, 0x1b6e66], rim: '#d8f7ea' },
];
function vase(v: number) { const s = VASES[v]!, pr = curve(s.p, 9), e = pr[pr.length - 1]!; return kit().wrap('gloss', s.t, pr, undefined, 13).plain('gloss', s.rim, lathe([[e[0], e[1]], [e[0] * 1.08, e[1] + 0.006], [e[0] * 0.8, e[1] + 0.004], [e[0] * 0.55, e[1] - 0.03]], 10)).plain('gloss', '#101218', new THREE.CircleGeometry(e[0] * 0.6, 8).rotateX(-Math.PI / 2), { p: [0, e[1] - 0.028, 0] }).build(); }
function stand(k: Kit, r: number, h: number) { k.plain('gloss', '#4a1f14', lathe([[r * 0.7, h * 0.55], [r * 1.05, h * 0.6], [r * 1.1, h], [0, h]], 16)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; k.plain('gloss', '#3a160e', new THREE.BoxGeometry(r * 0.28, h * 0.7, r * 0.28), { p: [Math.cos(a) * r * 0.8, h * 0.35, Math.sin(a) * r * 0.8], r: [0, -a, 0] }); } }
function ming(v: number) {
  const k = kit(), y = 0.07; stand(k, 0.13, y); const P: Pt[] = v ? [[0.085, 0], [0.1, 0.05], [0.18, 0.2], [0.2, 0.34], [0.15, 0.44], [0.075, 0.48], [0.07, 0.54], [0.1, 0.57]] : [[0.09, 0], [0.11, 0.03], [0.15, 0.18], [0.21, 0.34], [0.18, 0.45], [0.085, 0.49], [0.08, 0.53], [0.095, 0.56]], pr = curve(P, 15), e = pr[15]!, rim = v ? '#c9201a' : DEEP;
  k.wrap('gloss', v ? 'dragon' : 'ming', pr, { p: [0, y, 0] }, 20).plain('gloss', rim, lathe([[e[0], e[1]], [e[0] * 1.06, e[1] + 0.012], [e[0] * 0.82, e[1] + 0.008], [e[0] * 0.65, e[1] - 0.06]], 16), { p: [0, y, 0] }).plain('gloss', '#0c0e14', new THREE.CircleGeometry(e[0] * 0.7, 12).rotateX(-Math.PI / 2), { p: [0, y + e[1] - 0.05, 0] });
  // Lid with a smug little knob.
  return k.wrap('gloss', v ? 'cup2' : 'cup0', curve([[0.11, 0], [0.105, 0.03], [0.06, 0.075], [0.018, 0.09]], 5), { p: [0, y + e[1] + 0.008, 0] }, 16).plain('gloss', v ? '#ffd83a' : BLUE, new THREE.SphereGeometry(0.028, 10, 7), { p: [0, y + e[1] + 0.118, 0] }).build();
}
function giant(v: number) {
  const k = kit(), pr = curve([[0.22, 0.03], [0.25, 0.12], [0.36, 0.5], [0.42, 0.9], [0.34, 1.2], [0.17, 1.36], [0.15, 1.48], [0.27, 1.66]], 28), t = v ? 'dragon' : 'giant';
  k.plain('gloss', v ? '#c9201a' : DEEP, lathe([[0, 0], [0.25, 0], [0.25, 0.03], [0.22, 0.04]], 24)).wrap('gloss', t, pr, undefined, 32).plain('gloss', '#e0b13a', lathe([[0.27, 1.66], [0.285, 1.675], [0.27, 1.69], [0.22, 1.66], [0.13, 1.5]], 28)).plain('gloss', '#0c0e14', new THREE.CircleGeometry(0.145, 14).rotateX(-Math.PI / 2), { p: [0, 1.5, 0] });
  for (const s of [-1, 1]) k.plain('gloss', '#e0b13a', new THREE.TorusGeometry(0.13, 0.026, 7, 14, Math.PI), { p: [s * 0.2, 1.33, 0], r: [0, s > 0 ? 0 : Math.PI, -1.25] });
  const g = k.build(); cracks(g, [[0.4, 0.75, 0.9], [-0.3, 1.05, 0.7], [0.1, 0.4, 0.8]], (x, y) => { const i = pr.findIndex((q) => q[1] >= y), r = pr[Math.max(1, i)]![0]; return [r * Math.sin(x * 1.6), y, r * Math.cos(x * 1.6)]; }); return g;
}
/** Hidden crack patches named crack0.. that onHit reveals. */
function cracks(g: THREE.Group, at3: number[][], f: (x: number, y: number) => number[]) { at3.forEach(([x, y, s], i) => { const p = f(x!, y!), c = kit().art('decal', 'crack', new THREE.PlaneGeometry(0.42 * s!, 0.42 * s!)).build(); c.name = `crack${i}`; c.visible = false; c.position.set(p[0]! * 1.02, p[1]!, p[2]! * 1.02); c.rotation.y = Math.atan2(p[0]!, p[2]!); g.add(c); }); }
const reveal = (p: Prop, i: number) => { const c = node(p, `crack${i}`); if (c) c.visible = true; };

// ── cabinet ──
function cabinet() {
  const k = kit(), W = 1.3, H = 2, D = 0.42, w1 = '#6b2f18', w2 = '#8a4224';
  k.box(['wood', '#4a1f10'], W - 0.06, H - 0.1, 0.02, { p: [0, H / 2, -D / 2 + 0.02] }); for (const x of [-1, 1]) k.box(['wood', w1], 0.045, H - 0.06, D - 0.03, { p: [x * (W / 2 - 0.045), H / 2, 0] });
  k.box(['wood', w2], W - 0.02, 0.05, D - 0.01, { p: [0, H - 0.085, 0] }).box(['wood', w1], W + 0.06, 0.06, D + 0.04, { p: [0, H - 0.03, 0] }).box(['wood', w2], W - 0.02, 0.08, D - 0.02, { p: [0, 0.09, 0] });
  for (const x of [-1, 1]) k.cyl(['wood', w1], 0.035, 0.02, 0.06, { p: [x * (W / 2 - 0.08), 0.03, D / 2 - 0.08] }, 'y', 8).cyl(['wood', w1], 0.035, 0.02, 0.06, { p: [x * (W / 2 - 0.08), 0.03, -D / 2 + 0.08] }, 'y', 8);
  k.box(['wood', w2], W - 0.08, 0.5, D - 0.04, { p: [0, 0.37, 0] }); for (const x of [-0.3, 0.3]) k.box(['wood', w1], 0.52, 0.4, 0.02, { p: [x, 0.37, D / 2 - 0.015] }).box(['wood', w2], 0.42, 0.3, 0.02, { p: [x, 0.37, D / 2 - 0.008] }).sphere(['gold', '#e8b84a'], 0.016, { p: [x * 0.24, 0.37, D / 2 + 0.01] }, 8);
  const ys = [0.63, 1.05, 1.47]; for (const y of ys) k.box(['wood', w2], W - 0.1, 0.022, D - 0.06, { p: [0, y, 0] });
  ys.forEach((y, r) => { for (let i = 0; i < 4; i++) plateGeo(k, (i + r * 2) % 5, 0.135, { p: [-0.45 + i * 0.3, y + 0.15, -0.09], r: [1.4, 0, 0] }, 14); for (let i = 0; i < 4; i++) { const v = (i * 3 + r) % 4; k.wrap('gloss', `cup${v}`, [[0.02, 0.012], [0.036, 0.03], [0.046, 0.075]], { p: [-0.42 + i * 0.28 + (r % 2) * 0.04, y, 0.08], r: [0, 0.6, 0] }, 9); } });
  for (const x of [-0.3, 0.3]) { for (const s of [-1, 1]) k.box(['wood', w1], 0.04, 1.34, 0.026, { p: [x + s * 0.27, 1.27, D / 2 - 0.012] }); for (const y of [0.63, 1.92]) k.box(['wood', w1], 0.58, 0.05, 0.026, { p: [x, y, D / 2 - 0.012] }); k.box(['wood', w1], 0.016, 1.28, 0.016, { p: [x, 1.27, D / 2 - 0.006] }).sphere(['gold', '#e8b84a'], 0.014, { p: [x * 0.2, 1.2, D / 2 + 0.012] }, 8); }
  return k.build();
}

// ── chandelier ──
function chandelier() {
  const k = kit(), gold: ['gold', string] = ['gold', '#ffcf5a'], T = 0.95;
  k.lathe(gold, curve([[0.0, T], [0.05, T - 0.03], [0.02, T - 0.1], [0.05, T - 0.2], [0.025, T - 0.32], [0.09, T - 0.5], [0.05, T - 0.62], [0.12, T - 0.7], [0.03, T - 0.8], [0, T - 0.82]].reverse() as unknown as Pt[], 24), undefined, 14);
  const ring = (n: number, R: number, y: number, s: number, o: number) => { for (let i = 0; i < n; i++) { const a = o + (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), P = (r: number, yy: number) => [c * r, yy, q * r] as const;
    k.pipe(gold, [P(0.05, y), P(R * 0.45, y - 0.13 * s), P(R * 0.85, y - 0.12 * s), P(R, y + 0.02)], 0.011, 8, 5).lathe(gold, [[0, 0], [0.045 * s, 0.01], [0.055 * s, 0.03], [0.02, 0.022]], { p: P(R, y + 0.01) }, 9).cyl(['ceramic', '#fff6e0'], 0.014, 0.014, 0.09, { p: P(R, y + 0.07) }, 'y', 7).geo(['glow', new THREE.Color(2.2, 1.5, 0.7).getHex()], new THREE.OctahedronGeometry(0.02, 1), { p: P(R, y + 0.14), s: [1, 2, 1] });
    for (const [rr, yy, l] of [[R, y - 0.05, 0.05], [R * 0.7, y - 0.19 * s, 0.045]] as const) k.geo(['chrome', '#dff4ff'], new THREE.OctahedronGeometry(l * 0.5), { p: P(rr, yy), s: [0.6, 1.5, 0.6] }); } };
  ring(8, 0.6, 0.42, 1, 0); ring(5, 0.34, 0.68, 0.8, 0.3);
  for (const [R, y, n] of [[0.42, 0.27, 20], [0.24, 0.16, 12]] as const) { k.torus(gold, R, 0.009, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, undefined, 28); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; k.geo(['chrome', i % 3 ? '#dff4ff' : '#ffe2b0'], new THREE.OctahedronGeometry(0.022), { p: [Math.cos(a) * R, y - 0.045, Math.sin(a) * R], s: [0.7, 1.8, 0.7] }); } }
  return k.geo(['chrome', '#dff4ff'], new THREE.OctahedronGeometry(0.06, 1), { p: [0, 0.07, 0], s: [0.8, 1.1, 0.8] }).build();
}
/** Cut the rope: it drops as one piece, then detonates into crystal on landing. */
function dropChandelier(p: Prop, h: HitInfo, w: WorldApi) {
  w.audio.play('glass_rain', { pos: p.center, gain: 0.7 }); w.fx.shatter({ center: p.center.clone(), size: p.size, material: 'glass', colors: [0xdff4ff, 0xffe2b0, 0xffffff], count: 16, from: h.point.clone() }); w.fx.burst(p.center, 'sparks', 10, 1);
  const o = detach(p); if (!o) return; let last = o.position.y, fell = 0, done = false; const size = p.size.clone();
  w.debris(o, { vel: new THREE.Vector3(h.dir.x, -1, h.dir.z), spin: new THREE.Vector3(rand(-0.6, 0.6), 0, rand(-0.6, 0.6)), mass: 60, life: 6, onUpdate: (d) => {
    if (done) return; const v = d.position.y - last; last = d.position.y; fell = Math.min(fell, v); if (!(fell < -0.02 && v > fell * 0.4)) return; done = true; const c = d.position.clone(); c.y += 0.2; for (const q of d.children) q.visible = false;
    w.audio.play('break_glass', { pos: c, gain: 1.2, pitch: 0.7 }); w.audio.play('glass_rain', { pos: c, gain: 1.2 }); w.audio.play('clank', { pos: c, gain: 0.9, pitch: 0.6 }); w.shake(0.5);
    w.fx.shatter({ center: c, size, material: 'glass', colors: [0xdff4ff, 0xffffff, 0xffe2b0], count: 34, power: 1.6 }); w.fx.shatter({ center: c, size, material: 'gold', colors: [0xffcf5a, 0xd99a2a], count: 14, power: 1.2 });
    for (const q of w.near(c, 1.3)) w.damage(q, { damage: 60, source: 'impact', point: c });
  } }); return true;
}

// ── the Bull ──
const BULL: Prim[] = [
  { a: [0, 0.98, -0.42], b: [0, 1.04, 0.3], ra: 0.25, rb: 0.31, k: 0.2 }, { a: [0, 1.22, 0.24], r: [0.2, 0.22, 0.3], k: 0.2 }, { a: [0, 1.06, 0.5], b: [0, 0.93, 0.74], ra: 0.23, rb: 0.16, k: 0.14 }, // barrel, hump, neck
  { a: [0, 0.92, 0.76], b: [0, 0.7, 0.95], ra: 0.145, rb: 0.095, k: 0.09 }, { a: [0, 0.665, 0.965], r: [0.11, 0.075, 0.075], k: 0.05 }, { a: [0, 0.98, 0.76], b: [0.13, 1.0, 0.74], ra: 0.09, rb: 0.055, k: 0.06, m: true }, // head, muzzle, brow
  { a: [0.12, 0.93, 0.7], b: [0.27, 0.86, 0.64], ra: 0.045, rb: 0.03, k: 0.05, m: true }, { a: [0, 0.72, 0.42], b: [0, 0.78, 0.66], ra: 0.09, rb: 0.07, k: 0.18 }, // ears, dewlap
  { a: [0.17, 0.9, 0.36], b: [0.18, 0.55, 0.4], ra: 0.14, rb: 0.075, k: 0.12 }, { a: [0.18, 0.55, 0.4], b: [0.18, 0.2, 0.36], ra: 0.075, rb: 0.055, k: 0.05 }, { a: [0.18, 0.18, 0.37], b: [0.18, 0.13, 0.39], ra: 0.07, rb: 0.078, k: 0.03 },
  { a: [-0.17, 0.9, 0.36], b: [-0.18, 0.66, 0.62], ra: 0.14, rb: 0.075, k: 0.12 }, { a: [-0.18, 0.66, 0.62], b: [-0.18, 0.4, 0.46], ra: 0.072, rb: 0.052, k: 0.05 }, { a: [-0.18, 0.38, 0.45], b: [-0.18, 0.32, 0.45], ra: 0.068, rb: 0.074, k: 0.03 }, // pawing foreleg
  { a: [0.17, 0.92, -0.44], b: [0.18, 0.6, -0.42], ra: 0.19, rb: 0.09, k: 0.12, m: true }, { a: [0.18, 0.6, -0.42], b: [0.18, 0.42, -0.58], ra: 0.085, rb: 0.06, k: 0.05, m: true }, { a: [0.18, 0.42, -0.58], b: [0.18, 0.2, -0.52], ra: 0.06, rb: 0.052, k: 0.04, m: true }, { a: [0.18, 0.18, -0.51], b: [0.18, 0.13, -0.49], ra: 0.068, rb: 0.078, k: 0.03, m: true },
];
function bull() {
  const b = new Blob(BULL), k = kit(), white = '#f4f7fb'; k.plain('gloss', white, b.mesh([-0.42, 0.02, -0.8], [0.42, 1.56, 1.14], 0.042));
  for (const s of [-1, 1]) { k.art('decal', 'floral', b.decal([s, 1.02, -0.02], [-s, 0, 0], 0.56, 0.56, 9)).art('decal', 'floral', b.decal([s, 0.92, -0.44], [-s, 0, 0], 0.4, 0.4, 7, 0.7)).art('decal', 'floral', b.decal([s, 1.0, 0.42], [-s, 0, 0], 0.32, 0.32, 7, 0.3));
    const e = b.hit([s * 0.098, 0.9, 1.4], [0, 0, -1]), br = b.hit([s * 0.092, 0.956, 1.4], [0, 0, -1]); k.plain('gloss', '#ffffff', new THREE.SphereGeometry(0.036, 12, 8), { p: [e.x, e.y, e.z - 0.008] }).plain('gloss', '#0b0e18', new THREE.SphereGeometry(0.022, 10, 7), { p: [e.x - s * 0.002, e.y - 0.004, e.z + 0.012] }).plain('gloss', BLUE, new THREE.CapsuleGeometry(0.014, 0.085, 3, 7), { p: [br.x, br.y - 0.01, br.z + 0.008], r: [0.5, 0, Math.PI / 2 + s * 0.5] }).plain('gloss', DEEP, new THREE.SphereGeometry(0.02, 7, 5), { p: [s * 0.045, 0.685, 1.032], s: [1, 1.2, 0.5] }); }
  k.art('decal', 'floral', b.decal([0, 1.2, 1.4], [0, -0.35, -1], 0.2, 0.2, 5));
  for (const [x, y, z] of [[0.18, 0.13, 0.4], [-0.18, 0.31, 0.45], [0.18, 0.13, -0.48], [-0.18, 0.13, -0.48]] as const) k.plain('gloss', DEEP, new THREE.CylinderGeometry(0.076, 0.088, 0.09, 12), { p: [x, y - 0.04, z] });
  k.plain('gloss', '#e0b13a', new THREE.TorusGeometry(0.042, 0.009, 6, 14), { p: [0, 0.63, 1.035], r: [0.3, 0, 0] });
  k.plain('gloss', '#3a160e', lathe([[0, 0], [0.8, 0], [0.8, 0.03], [0.74, 0.045], [0.74, 0.075], [0.78, 0.09], [0, 0.09]], 32), { s: [0.72, 1, 1.12] }).plain('gloss', '#e0b13a', lathe([[0.75, 0.05], [0.752, 0.07]], 32), { s: [0.72, 1, 1.12] }).panel('satin', 'plaque', 0.3, 0.1, { p: [0, 0.055, 0.905], r: [-0.5, 0, 0] });
  const g = k.build();
  // Horns and tail break off separately. Gold tips: he is that sort of bull.
  for (const s of [-1, 1]) { const horn = kit(), pts = [[0, 0, 0], [0.12, 0.03, 0.02], [0.2, 0.11, 0.07], [0.215, 0.25, 0.14]].map((q) => new THREE.Vector3(q[0]! * s, q[1], q[2])), c = new THREE.CatmullRomCurve3(pts); for (let i = 0; i < 7; i++) { const a = c.getPoint(i / 7), e = c.getPoint((i + 1) / 7), d = e.clone().sub(a), o = new THREE.Object3D(); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); const q = new THREE.CylinderGeometry(0.05 * (1 - (i + 1) / 7.3), 0.05 * (1 - i / 7.3), d.length() * 1.06, 10); q.applyQuaternion(o.quaternion); horn.plain('gloss', i < 5 ? '#eef2f7' : '#e0b13a', q, { p: a.add(e).multiplyScalar(0.5).toArray() }); } const o = horn.build(); o.name = s < 0 ? 'hornL' : 'hornR'; o.position.set(s * 0.12, 1.02, 0.74); g.add(o); }
  const tail = kit(), tc = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.1, -0.16], [0.08, -0.05, -0.24], [0.16, -0.18, -0.16], [0.2, -0.02, -0.12]].map((q) => new THREE.Vector3(...q as [number, number, number]))); tail.plain('gloss', white, new THREE.TubeGeometry(tc, 18, 0.028, 7)).plain('gloss', BLUE, new THREE.SphereGeometry(0.065, 10, 8), { p: [0.21, 0.03, -0.11], s: [0.8, 1.5, 0.8], r: [0.2, 0, -0.4] }); const t = tail.build(); t.name = 'tail'; t.position.set(0, 1.08, -0.62); g.add(t);
  ([[[1, 1.05, 0.12], [-1, 0, 0], 0.4], [[-1, 0.98, -0.2], [1, 0, 0], 0.45], [[0.15, 1.1, 1.4], [0, -0.2, -1], 0.24], [[1, 0.86, -0.4], [-1, 0, 0], 0.4], [[-1, 1.1, 0.4], [1, 0, 0], 0.4], [[0.1, 2, 0.05], [0, -1, 0], 0.45]] as const).forEach(([f, d, s], i) => { const c = kit().art('decal', 'crack', b.decal(f, d, s, s, 7, i, 0.004)).build(); c.name = `crack${i}`; c.visible = false; g.add(c); });
  return g;
}
const PORCELAIN = [0xf4f7fb, 0xf4f7fb, hex(BLUE), hex(DEEP), 0xe0b13a];
function bullHit(p: Prop, h: HitInfo, w: WorldApi) {
  w.fx.burst(h.point, 'dust', 4, 0.6); if (h.source === 'bullet' && p.hp > h.damage) w.fx.shatter({ center: h.point.clone(), size: new THREE.Vector3(0.12, 0.12, 0.12), material: 'ceramic', colors: PORCELAIN, count: 4, from: h.point.clone().addScaledVector(h.dir, 0.2) });
  stages(p, h, [0.88, 0.76, 0.62, 0.5, 0.36, 0.2], (i) => {
    reveal(p, i); w.audio.play('hit_ceramic', { pos: h.point, gain: 1, pitch: 0.6 + i * 0.05 }); const part = [undefined, 'hornR', undefined, 'tail', 'hornL'][i]; if (!part) return;
    const o = detach(p, part); if (o) { w.debris(o, { vel: knock(h, 3, 4), mass: 3 }); w.audio.play('break_ceramic', { pos: h.point, gain: 0.8 }); w.bonus(at(p, 0, 1.6, 0.4), part === 'tail' ? 'DOCKED' : part === 'hornR' ? 'DEHORNED' : 'POLLED', 100); }
  });
}
function bullDie(p: Prop, h: HitInfo, w: WorldApi) {
  const c = p.center.clone(); smash(p, h, w, { colors: PORCELAIN, count: 46, power: 1.5, pitch: 0.65, gain: 1.3, bursts: [['dust', 24], ['sparks', 8]] });
  for (const n of ['hornL', 'hornR', 'tail']) { const o = detach(p, n); if (o) w.debris(o, { vel: rvel(3, 7), mass: 3 }); }
  w.audio.play('glass_rain', { pos: c, gain: 1 }); w.after(0.25, () => w.fx.shatter({ center: c, size: new THREE.Vector3(0.7, 0.4, 1.2), material: 'ceramic', colors: PORCELAIN, count: 20, power: 0.8 })); w.shake(0.9); w.slowmo(0.7, 0.25); w.bonus(at(p, 0, 1.7, 0), 'IRONY', 1500); return true;
}

// ── lucky cat ──
const CAT: Prim[] = [{ a: [0, 0.11, 0], r: [0.105, 0.12, 0.09], k: 0.05 }, { a: [0, 0.25, 0.012], r: [0.1, 0.082, 0.082], k: 0.03 }, { a: [0.06, 0.305, 0.005], b: [0.08, 0.343, 0], ra: 0.032, rb: 0.017, k: 0.02, m: true }, { a: [0.05, 0.022, 0.07], b: [0.05, 0.024, 0.1], ra: 0.026, rb: 0.022, k: 0.03, m: true }, { a: [0.085, 0.16, 0.04], b: [0.05, 0.105, 0.095], ra: 0.026, rb: 0.022, k: 0.02 }];
function cat(v: number) {
  const base = ['#fbfaf5', '#ffc93a', '#20222a'][v]!, m = v === 1 ? 'foil' : 'gloss', b = new Blob(CAT), k = kit(); k.plain(m, base, b.mesh([-0.13, -0.01, -0.11], [0.13, 0.39, 0.14], 0.0165));
  k.art('decal', v === 2 ? 'catface2' : 'catface', b.decal([0, 0.25, 0.3], [0, 0, -1], 0.16, 0.15, 7)); for (const s of [-1, 1]) k.plain(m, '#ff8a9a', new THREE.ConeGeometry(0.014, 0.034, 5), { p: [s * 0.068, 0.326, 0.02], r: [0.1, 0, -s * 0.35] });
  k.plain('gloss', '#e0202c', new THREE.TorusGeometry(0.074, 0.011, 6, 18), { p: [0, 0.183, 0.008], r: [Math.PI / 2 + 0.1, 0, 0] }).plain('foil', '#ffd23f', new THREE.SphereGeometry(0.019, 9, 7), { p: [0, 0.166, 0.09] });
  k.art('gloss', 'koban', new THREE.CylinderGeometry(0.034, 0.034, 0.01, 14).rotateY(Math.PI / 2).rotateX(Math.PI / 2), { p: [0.018, 0.09, 0.108], s: [0.8, 1.35, 1], r: [-0.12, 0, -0.1] }).plain('gloss', '#c81e28', new THREE.CylinderGeometry(0.12, 0.13, 0.02, 20), { p: [0, 0.006, 0.01] });
  const g = k.build(), arm = kit().plain(m, base, new THREE.CapsuleGeometry(0.024, 0.085, 4, 9), { p: [0, 0.055, 0] }).plain(m, base, new THREE.SphereGeometry(0.032, 10, 8), { p: [0, 0.118, 0.004] }).plain(m, '#ff8a9a', new THREE.SphereGeometry(0.014, 7, 5), { p: [0, 0.12, 0.028], s: [1, 1, 0.5] }).build();
  arm.name = 'arm'; arm.position.set(-0.108, 0.17, 0.015); g.add(arm); return g;
}

const cyl = (r: number, h: number): ColliderSpec[] => [...upright(r * 0.92, h)];
const combo = (p: Prop, w: WorldApi, key: string, n: number, label: string, v: number) => { if (streak(w, key, 0.8) === n) w.bonus(p.center, label, v); };
export const CHINAWARE: PropDef[] = [
  { id: 'plate', name: 'Collectible Plate', value: 6, hp: 1, material: 'ceramic', mass: 0.5, variants: 5, instanced: true, model: plate, colliders: [{ k: 'box', half: [0.12, 0.125, 0.02], p: [0, 0.129, -0.01] }, { k: 'box', half: [0.055, 0.006, 0.05], p: [0, 0.006, 0] }], onDestroy: (p, h, w) => { combo(p, w, 'plate', 6, 'GREEK WEDDING', 40); return smash(p, h, w, { colors: PLATE_COL[p.variant], count: 8 }); } },
  { id: 'teacup', name: 'Teacup & Saucer', value: 8, hp: 1, material: 'ceramic', mass: 0.3, variants: 4, instanced: true, model: teacup, colliders: cyl(0.06, 0.078), onDestroy: (p, h, w) => { combo(p, w, 'tea', 5, 'TEA PARTY OVER', 50); return smash(p, h, w, { colors: [...CUP_COL[p.variant]!, 0x7a3f16], count: 7 }); } },
  { id: 'teapot', name: 'Short And Stout', value: 25, hp: 1, material: 'ceramic', mass: 0.8, variants: 4, instanced: true, model: teapot, colliders: cyl(0.085, 0.175), onDestroy: (p, h, w) => smash(p, h, w, { colors: CUP_COL[p.variant], count: 11, bursts: [['steam', 6]] }) },
  { id: 'vase_small', name: 'Gift Shop Vase', value: 20, hp: 1, material: 'ceramic', mass: 0.9, variants: 5, instanced: true, model: vase, colliders: (v) => cyl(0.066, VASES[v]!.p.at(-1)![1] + 0.004), onDestroy: (p, h, w) => smash(p, h, w, { colors: VASES[p.variant]!.col, count: 11 }) },
  { id: 'vase_ming', name: 'Priceless Ming', value: 400, hp: 1, material: 'ceramic', mass: 6, variants: 2, model: ming, colliders: [{ k: 'cyl', r: 0.14, h: 0.07, p: [0, 0.035, 0] }, { k: 'cyl', r: 0.185, h: 0.68, p: [0, 0.41, 0] }], instanced: true, onDestroy: (p, h, w) => { w.audio.play('glass_rain', { pos: p.center, gain: 0.6 }); if (p.variant === 0) w.bonus(p.center, pick(['NOW IT HAS A PRICE', 'PROBABLY A REPLICA', 'IT BELONGED IN A MUSEUM']), 50); return smash(p, h, w, { colors: p.variant ? [0xffd83a, 0xc9201a, 0x1f8f86] : [0xf7f9fb, 0xf7f9fb, hex(BLUE), hex(DEEP)], count: 22, bursts: [['dust', 6]] }); } },
  { id: 'vase_giant', name: 'Vase, Extra Large', value: 900, hp: 90, material: 'ceramic', mass: 80, fixed: true, variants: 2, model: giant, colliders: [{ k: 'cyl', r: 0.38, h: 1.3, p: [0, 0.65, 0] }, { k: 'cyl', r: 0.22, h: 0.4, p: [0, 1.48, 0] }], onHit: (p, h, w) => { stages(p, h, [0.95, 0.6, 0.35], (i) => { reveal(p, i); w.audio.play('hit_ceramic', { pos: h.point, pitch: 0.7, gain: 0.9 }); }); }, onDestroy: (p, h, w) => { w.audio.play('glass_rain', { pos: p.center }); w.shake(0.4); return smash(p, h, w, { colors: p.variant ? [0xffd83a, 0xc9201a, 0x1f8f86] : [0xf7f9fb, 0xf7f9fb, hex(BLUE), 0xe0b13a], count: 40, power: 1.3, pitch: 0.7, bursts: [['dust', 16]] }); } },
  { id: 'china_cabinet', name: 'Grandma’s Cabinet', value: 600, hp: 80, material: 'wood', mass: 90, fixed: true, model: cabinet, burns: true, colliders: [{ k: 'box', half: [0.65, 1, 0.21], p: [0, 1, 0] }],
    onHit: (p, h, w) => { w.audio.play('hit_ceramic', { pos: h.point, gain: 0.6, pitch: rand(0.9, 1.3) }); if (h.source === 'bullet') w.fx.shatter({ center: h.point.clone(), size: new THREE.Vector3(0.2, 0.2, 0.05), material: 'ceramic', colors: pick(PLATE_COL), count: 5 }); },
    onDestroy: (p, h, w) => { smash(p, h, w, { colors: [0x6b2f18, 0x8a4224, 0x4a1f10], count: 24, material: 'wood' }); w.audio.play('break_glass', { pos: p.center }); w.audio.play('glass_rain', { pos: p.center }); w.fx.shatter({ center: p.center.clone(), size: p.size, quat: p.quat, material: 'ceramic', colors: [0xf7f9fb, hex(BLUE), 0xe8527e, 0xff8a1f, 0x0fa3a0], count: 26 });
      const q = p.pos.clone(), f = front(p, 1), r = new THREE.Vector3(1, 0, 0).applyQuaternion(p.quat); repeat(w, 9, 0.05, (i) => { const o = q.clone().addScaledVector(r, rand(-0.45, 0.45)).addScaledVector(f, 0.12); o.y += 1.75 - i * 0.12; spill(w, i % 3 === 2 ? 'teacup' : 'plate', o, f.clone().multiplyScalar(rand(1, 3)).setY(rand(0.5, 2)), 0.4); }); w.bonus(p.center, 'HEIRLOOMS', 100); return true; } },
  { id: 'chandelier', name: 'Tasteful Chandelier', value: 1500, hp: 45, material: 'glass', mass: 45, hang: 0.6, model: chandelier, colliders: [{ k: 'cyl', r: 0.55, h: 0.55, p: [0, 0.38, 0] }, { k: 'cyl', r: 0.12, h: 0.3, p: [0, 0.8, 0] }], onHit: (p, h, w) => { w.audio.play('ding', { pos: h.point, gain: 0.5, pitch: rand(1.6, 2.2) }); w.fx.shatter({ center: h.point.clone(), size: new THREE.Vector3(0.2, 0.2, 0.2), material: 'glass', colors: [0xdff4ff], count: 5 }); }, onDestroy: dropChandelier, shatter: { colors: [0xdff4ff, 0xffcf5a] } },
  { id: 'porcelain_bull', name: 'The Bull', value: 5000, hp: 600, material: 'ceramic', mass: 400, fixed: true, model: bull, colliders: [{ k: 'cyl', r: 0.7, h: 0.09, p: [0, 0.045, 0] }, { k: 'box', half: [0.29, 0.32, 0.62], p: [0, 1.03, -0.05] }, { k: 'box', half: [0.18, 0.2, 0.2], p: [0, 0.84, 0.82] }, { k: 'box', half: [0.25, 0.33, 0.12], p: [0, 0.42, 0.4] }, { k: 'box', half: [0.25, 0.33, 0.12], p: [0, 0.42, -0.48] }, { k: 'box', half: [0.32, 0.12, 0.09], p: [0, 1.14, 0.8] }], onHit: bullHit, onDestroy: bullDie },
  { id: 'lucky_cat', name: 'Lucky Cat', value: 60, hp: 1, material: 'ceramic', mass: 2, variants: 3, model: cat, colliders: [{ k: 'box', half: [0.11, 0.18, 0.1], p: [0, 0.18, 0.01] }], onSpawn: (p) => { p.state.t = rand(6); }, onUpdate: (p, dt) => { const a = spun(p, 'arm'); if (a) { p.state.t += dt; a.rotation.x = 0.35 + Math.sin(p.state.t * 3.4) * 0.6; } },
    onDestroy: (p, h, w) => { const a = detach(p, 'arm'); if (a) w.debris(a, { vel: knock(h, 2, 5), mass: 0.2, life: 6 }); w.audio.play('ding', { pos: p.center, pitch: 1.5 }); if (p.variant === 1 || Math.random() < 0.3) w.bonus(p.center, 'LUCK RAN OUT', 88); return smash(p, h, w, { colors: [[0xfbfaf5, 0xe0202c, 0xf2bc2a], [0xffc93a, 0xe0202c, 0xfff0b0], [0x20222a, 0xe0202c, 0xf2bc2a]][p.variant], count: 13, bursts: [['coins', 12]] }); } },
];
export { CHINA };
