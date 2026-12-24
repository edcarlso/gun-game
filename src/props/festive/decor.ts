/** What hangs on things and what stands about: wreaths, lights, canes, and one sleigh with nobody in it. */
import * as THREE from 'three';
import type { ColliderSpec, PropDef, V3, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { clamp, makeRng, rand } from '../../core/math';
import { fling, strut, world } from '../boom/kit';
import { fuseModel } from '../smash/fuse';
import { kit, type Kit } from '../smash/kit';
import { chance, detach, local, node, smash } from '../smash/util';
import { bow, giftBox } from './gifts';
import { groveOf, matrixOf, nearest, type Grove, type Item } from './grove';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
// ───────────────────────── wreath ─────────────────────────
const WR = 0.33, WH = 0.44;
function wreath(v: number) {
  const g = new THREE.Group(), ring = new THREE.Group(), k = kit(), rng = makeRng(90 + v); ring.name = 'ring'; ring.position.set(0, WH, 0.075); k.geo(['matte', '#0d2a13'], new THREE.TorusGeometry(WR - 0.03, 0.05, 5, 18), { s: [1, 1, 0.7] });
  // Sprigs laid round the ring, all the same way round, as the florist does it.
  const sprig = (a: number, r: number, z: number, L: number, out: number, c: string) => k.geo(['matte', c], new THREE.ConeGeometry(0.021, L, 3, 1, true), { p: [Math.cos(a) * r, Math.sin(a) * r, z], r: [rand1(rng, 0.5), rand1(rng, 0.4), a + out] });
  for (let i = 0; i < 150; i++) { const a = (i / 150) * TAU * 3 + rng() * 0.1, q = i % 3; sprig(a, WR - 0.03 + (q - 1) * 0.05, 0.012 + (q === 1 ? 0.034 : 0.012) * rng() * 1.6, 0.12 + rng() * 0.05, (q - 1) * -0.75 + (rng() - 0.5) * 0.4, ['#1a5a2a', '#246e33', '#134820', '#2f7d3c'][Math.floor(rng() * 4)]!); }
  for (let c = 0; c < 6; c++) { const a = 0.35 + (c / 6) * TAU; for (let i = 0; i < 3; i++) k.geo(['polymer', v === 1 ? '#f0b52e' : '#d01420'], new THREE.OctahedronGeometry(0.023), { p: [Math.cos(a) * (WR - 0.03) + Math.cos(i * 2.1) * 0.024, Math.sin(a) * (WR - 0.03) + Math.sin(i * 2.1) * 0.024, 0.072] }); }
  bow(k, v === 1 ? '#c8141e' : v === 2 ? '#f2b830' : '#c8141e', 0, -WR + 0.02, 0.08, 1.75, false); ring.add(fuseModel(k.build())); g.add(ring); return g;
}
const rand1 = (r: () => number, k: number) => (r() - 0.5) * k;
const WREATH: PropDef = {
  id: 'xmas_wreath', name: 'Wreath', value: 10, hp: 60, material: 'fir', mass: 2, fixed: true, variants: 3, burns: true, counts: false, festive: true, sound: 'break_fir', shatter: false, model: wreath,
  colliders: [{ k: 'cyl', r: WR + 0.07, h: 0.13, p: [0, WH, 0.075], axis: 'z' }],
  onHit(p, h, w) {
    if (h.source === 'script' || h.source === 'fire') return; const o = local(p, h.point), d = h.dir.clone().applyQuaternion(p.quat.clone().invert()), x = o.x, y = o.y - WH, turn = (x * d.y - y * d.x) * 3 + (Math.abs(x) > 0.06 ? -Math.sign(x) : chance(0.5) ? 1 : -1); p.state.v = clamp((p.state.v ?? 0) + turn * clamp(h.damage * 0.35, 5, 14), -34, 34);
    if (p.state.t !== w.time) { p.state.t = w.time; w.fx.burst(h.point, 'needles', 8, 0.9); if (chance(0.6)) w.fx.shatter({ center: h.point.clone(), size: V(0.05, 0.05, 0.05), material: 'fruit', colors: [0xd01420], count: 3, power: 0.6 }); w.audio.play('sleigh_bells', { pos: h.point, gain: 0.25, pitch: 1.2 }); }
  },
  onUpdate(p, dt) { let v = p.state.v as number | undefined; if (!v) return; const r = node(p, 'ring'); if (!r) return; r.rotation.z += v * dt; v *= Math.exp(-1.1 * dt); /* the bow is heavy, and knows where down is */ v -= Math.sin(r.rotation.z) * 9 * dt; if (Math.abs(v) < 0.15 && Math.abs(Math.sin(r.rotation.z)) < 0.03 && Math.cos(r.rotation.z) > 0) { v = 0; r.rotation.z = 0; } p.state.v = v; },
  onDestroy(p, h, w) { const burnt = p.burning, o = detach(p, 'ring'); w.audio.play('break_fir', { pos: p.center, gain: 0.7, pitch: 1.35 }); w.fx.burst(p.center, burnt ? 'embers' : 'needles', 16, 1); if (o) w.debris(o, { vel: V(0, 0.8, 1.2).applyQuaternion(p.quat).add(V(h.dir.x, 0, h.dir.z).multiplyScalar(burnt ? 0 : 0.8)), spin: V(rand(-1, 1), rand(-1, 1), clamp(p.state.v ?? 6, -12, 12)).applyQuaternion(p.quat), mass: 1.5, life: 8, burning: burnt, collider: { k: 'cyl', r: WR + 0.05, h: 0.09, axis: 'z' } }); return true; },
};

// ───────────────────────── sleigh ─────────────────────────
const RED: Surf = ['paint', '#b01019'], GOLD: Surf = ['gold', '#f0b83a'], LOAD: readonly (readonly [number, V3, number])[] = [[3, [-0.2, 0.42, -0.42], 0.1], [0, [0.26, 0.42, -0.4], -0.25], [2, [-0.28, 0.74, -0.44], 0.3], [1, [0.12, 0.74, -0.4], 0.5], [4, [0.05, 0.88, -0.42], 0], [5, [0.33, 0.42, -0.1], 0.6]];
function side(k: Kit, x: number) {
  // Swept up at the back, scrolled at the front. `z` forward.
  const s = new THREE.Shape(); s.moveTo(-0.86, 0.36); s.quadraticCurveTo(-1.0, 0.75, -0.92, 1.12); s.quadraticCurveTo(-0.72, 1.16, -0.66, 0.98); s.quadraticCurveTo(-0.5, 0.72, 0.1, 0.68); s.quadraticCurveTo(0.42, 0.68, 0.6, 0.86); s.quadraticCurveTo(0.76, 1.02, 0.95, 0.94); s.quadraticCurveTo(1.0, 0.72, 0.82, 0.5); s.quadraticCurveTo(0.74, 0.38, 0.55, 0.36); s.closePath();
  k.geo(RED, new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -0.022).rotateY(-Math.PI / 2), { p: [x, 0, 0] }); const o = Math.sign(x) * 0.04;
  const trim = (pts: V3[], r: number, n: number) => k.geo(GOLD, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), Math.round(n * 0.7), r, 4)); trim([[x, 1.12, -0.92], [x, 0.99, -0.67], [x, 0.76, -0.4], [x, 0.69, 0.1], [x, 0.86, 0.6], [x, 0.97, 0.8], [x, 0.94, 0.95]], 0.02, 26);
  // The scroll painted on the flank, in relief because paint is for amateurs.
  const sc: V3[] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * 9.4, r = 0.15 * (1 - t * 0.82); sc.push([x + o, 0.6 + Math.sin(a) * r * 0.7, -0.62 + Math.cos(a) * r]); } trim(sc, 0.009, 40); trim([[x + o, 0.6, -0.46], [x + o, 0.5, -0.2], [x + o, 0.55, 0.15], [x + o, 0.5, 0.45], [x + o, 0.62, 0.66]], 0.009, 18);
  // Runner: under everything, and curling up in front.
  const rx = x * 0.92; trim([[rx, 0.03, -1.0], [rx, 0.022, -0.4], [rx, 0.022, 0.5], [rx, 0.05, 0.86], [rx, 0.2, 1.13], [rx, 0.42, 1.16], [rx, 0.5, 1.02], [rx, 0.42, 0.93]], 0.022, 34); for (const z of [-0.62, 0, 0.5]) { strut(k, GOLD, [rx, 0.03, z - 0.08], [x, 0.37, z], 0.024); strut(k, GOLD, [rx, 0.03, z + 0.08], [x, 0.37, z], 0.024); }
}
function sleigh() {
  const k = kit(), W = 0.44; side(k, W); side(k, -W); k.box(['wood', '#6b4226'], W * 2, 0.05, 1.42, { p: [0, 0.385, -0.12] }).box(RED, W * 2, 0.62, 0.05, { p: [0, 0.76, -0.86], r: [-0.12, 0, 0] }).box(RED, W * 2, 0.36, 0.05, { p: [0, 0.6, 0.74], r: [0.62, 0, 0] }).rbox(['matte', '#5a0f16'], W * 2 - 0.06, 0.13, 0.36, 0.05, { p: [0, 0.56, 0.18] }).rbox(['matte', '#5a0f16'], W * 2 - 0.06, 0.34, 0.09, 0.04, { p: [0, 0.76, -0.02], r: [-0.15, 0, 0] });
  for (const z of [-0.4, 0.4]) strut(k, GOLD, [-W * 0.92, 0.2, z], [W * 0.92, 0.2, z], 0.022); for (let i = 0; i < 7; i++) k.geo(GOLD, new THREE.OctahedronGeometry(0.03), { p: [-0.33 + i * 0.11, 0.8, 0.86 - Math.abs(i - 3) * 0.004] }); k.box(['matte', '#3a2214'], 0.72, 0.035, 0.012, { p: [0, 0.822, 0.85] });
  const g = fuseModel(k.build()), load = kit(); for (const [v, p, ry] of LOAD) giftBox(load, v, p, ry); const L = new THREE.Group(); L.name = 'load'; L.add(fuseModel(load.build())); const all = new THREE.Group(); all.add(g, L); return all;
}
const SCOLS: ColliderSpec[] = [{ k: 'box', half: [0.43, 0.02, 0.95], p: [0, 0.02, 0] }, { k: 'box', half: [0.47, 0.18, 0.86], p: [0, 0.54, -0.03] }, { k: 'box', half: [0.47, 0.16, 0.2], p: [0, 0.94, -0.72] }, { k: 'box', half: [0.4, 0.15, 0.2], p: [0, 0.87, -0.35] }, { k: 'box', half: [0.47, 0.1, 0.12], p: [0, 0.82, 0.78] }];
const SLEIGH: PropDef = {
  id: 'xmas_sleigh', name: 'Sleigh, One Previous Owner', value: 90, hp: 220, material: 'wood', mass: 110, variants: 1, burns: true, counts: false, festive: true, sound: 'break_wood', shatter: false, model: sleigh, colliders: SCOLS,
  onHit(p, h, w) {
    if (h.source === 'script' || h.source === 'fire' || h.source === 'impact') return; const f = V(0, 0, 1).applyQuaternion(p.quat), s = h.dir.dot(f), was = (p.state.go ?? 0) as number; p.state.go = clamp(was + (Math.abs(s) > 0.25 ? s : 0) * clamp(h.damage * 0.035, 0.3, 4.5), -6, 6); if (h.source === 'blast') w.push(p, V(0, 60, 0));
    if (w.time - ((p.state.bell as number) ?? -9) > 0.35) { p.state.bell = w.time; w.audio.play('sleigh_bells', { pos: p.center, gain: 0.7, pitch: rand(0.94, 1.06) }); }
  },
  // Runners are made for this, floors are not. It goes anyway.
  onUpdate(p, dt, w) {
    const go = p.state.go as number | undefined; if (!go) return; const f = V(0, 0, 1).applyQuaternion(p.quat); if (f.y > 0.4 || f.y < -0.4 || V(0, 1, 0).applyQuaternion(p.quat).y < 0.7) { p.state.go = 0; return; } const last = (p.state.at ??= p.pos.clone()) as THREE.Vector3, v = p.pos.clone().sub(last).dot(f) / Math.max(dt, 1e-3); last.copy(p.pos); if (p.state.seen !== true) { p.state.seen = true; return; }
    w.push(p, f.setY(0).multiplyScalar(clamp(go - v, -1.4, 1.4) * p.def.mass)); const n = go * Math.exp(-0.75 * dt); p.state.go = Math.abs(n) < 0.35 ? 0 : n; if (!p.state.go) p.state.seen = p.state.at = undefined;
    if (chance(dt * 9)) { w.fx.burst(p.pos, 'snow', 3, 0.5); } if (w.time - (p.state.bell as number) > 0.9) { p.state.bell = w.time; w.audio.play('sleigh_bells', { pos: p.center, gain: 0.45, pitch: rand(0.94, 1.06) }); }
  },
  onDestroy(p, h, w) {
    smash(p, h, w, { colors: [0xb01019, 0xb01019, 0x6b4226, 0xf0b83a], count: 26, power: 1.2 }); w.audio.play('sleigh_bells', { pos: p.center, gain: 1, pitch: 0.9 });
    // It was carrying them for somebody. Now it is everybody's turn.
    LOAD.forEach(([v, q, ry], i) => { const g = w.spawn('xmas_gift', world(p, q[0], q[1], q[2]), { variant: v, ry: 2 * Math.atan2(p.quat.y, p.quat.w) + ry, asleep: false, state: { thrown: true, doom: 0.28 + i * 0.17 + rand(0.08), foe: h.foe } }); w.push(g, V(q[0] * 5 + rand(-1, 1), rand(3, 5.2), q[2] * 2 + rand(-1.2, 1.2)).multiplyScalar(g.def.mass)); }); for (const m of [1, -1]) fling(w, `xm_side${m}`, () => { const k = kit(); side(k, 0.001 * m); return fuseModel(k.build()); }, world(p, 0.44 * m, 0.02, 0), V(m * 2.2, 2.6, 0).applyQuaternion(p.quat), { yaw: 2 * Math.atan2(p.quat.y, p.quat.w), spinV: V(rand(-1, 1), rand(-1, 1), -m * 2).applyQuaternion(p.quat), mass: 14, life: 9, burning: p.burning });
    if (!h.foe) w.bonus(p.center, 'DELIVERED', 15); return true;
  },
};

// ───────────────────────── lights ─────────────────────────
/** Length, bulbs, how far it hangs through. Centre of the span at the prop's origin, both ends up. Hang it from something. */
const RUNS = [[3, 14, 0.32], [5, 24, 0.5], [1.6, 8, 0.14]] as const, HUES = [0xff3020, 0x30ff50, 0x3a70ff, 0xffc020, 0xff40c0].map((h) => new THREE.Color(h));
const sagAt = (v: number, u: number) => { const [L, , d] = RUNS[v]!; return V((u - 0.5) * L, 0.1 + d * (2 * u - 1) ** 2, 0); };
const bulbs = (v: number) => { const n = RUNS[v]![1]; return Array.from({ length: n }, (_, i) => sagAt(v, (i + 0.5) / n).add(V(0, -0.055, i % 2 ? 0.012 : -0.012))); };
interface Strand extends Item { g: Grove; at: number; pts: THREE.Vector3[]; lit: Uint8Array; left: number; m: THREE.Matrix4 }
function out(S: Strand, i: number, w: WorldApi, loud = true) { if (!S.lit[i]) return; S.lit[i] = 0; S.left--; S.g.lamps.hide(S.at + i); const c = S.pts[i]!.clone().applyMatrix4(S.m); w.fx.burst(c, 'sparks', 5, 0.6); if (!loud) return; w.fx.shatter({ center: c, size: V(0.03, 0.05, 0.03), material: 'ceramic', colors: [HUES[i % HUES.length]!.getHex()], count: 4, power: 0.5 }); w.audio.play('bulb_out', { pos: c, gain: 0.7, pitch: rand(0.9, 1.15) }); }
function string(v: number) { const k = kit(), L = RUNS[v]![0]; k.geo(['rubber', '#10331a'], new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => sagAt(v, i / 10))), Math.round(L * 5), 0.0085, 3)); for (const p of bulbs(v)) k.geo(['rubber', '#10331a'], new THREE.CylinderGeometry(0.011, 0.013, 0.035, 4, 1, true), { p: [p.x, p.y + 0.036, p.z] }).geo(['polymer', '#e8e4da'], new THREE.SphereGeometry(0.018, 5, 3), { p: [p.x, p.y, p.z], s: [1, 1.5, 1] }); return fuseModel(k.build()); }
const LIGHTS: PropDef = {
  id: 'xmas_lights', name: 'String Lights', value: 6, hp: 12, material: 'glass', mass: 1, fixed: true, variants: RUNS.length, instanced: true, burns: true, counts: false, festive: true, sound: 'zap', shatter: false,
  model: string,
  colliders: (v) => { const n = RUNS[v]![0] > 2 ? 8 : 4; return Array.from({ length: n }, (_, i) => { const a = sagAt(v, i / n), b = sagAt(v, (i + 1) / n); return { k: 'box', half: [a.distanceTo(b) / 2, 0.055, 0.035], p: [(a.x + b.x) / 2, (a.y + b.y) / 2 - 0.03, 0], rz: Math.atan2(b.y - a.y, b.x - a.x) } as const; }); },
  onSpawn(p, w) { const g = groveOf(w), pts = bulbs(p.variant), S: Strand = { p, o: null, g, pts, at: g.lamps.take(pts.length), lit: new Uint8Array(pts.length).fill(1), left: pts.length, m: matrixOf(p, new THREE.Matrix4()), frame() {}, clear() { if (S.at >= 0) g.lamps.give(S.at, pts.length); S.at = -1; } }; pts.forEach((q, i) => { g.lamps.spot(S.at + i, q.clone().applyMatrix4(S.m), 0.062 * p.scale); const c = HUES[i % HUES.length]!; g.lamps.tint(S.at + i, c.r, c.g, c.b); }); p.state.strand = S; g.items.add(S); },
  onHit(p, h, w) {
    const S = p.state.strand as Strand; if (h.source !== 'bullet') return; const o = local(p, h.point), d = h.dir.clone().applyQuaternion(p.quat.clone().invert()); let best = -1, bd = 0.075; S.pts.forEach((q, i) => { if (!S.lit[i]) return; const r = q.clone().sub(o), m = r.addScaledVector(d, -r.dot(d)).length(); if (m < bd) { bd = m; best = i; } });
    if (best >= 0) { out(S, best, w); if (!h.foe) S.g.owe(p.center, 1); } if (S.left <= 0) return; return true;
  },
  aim(p, from, f, out) { const S = p.state.strand as Strand | undefined; return !!S && nearest(S.pts.length, (i, o) => { if (!S.lit[i]) return false; o.copy(S.pts[i]!).applyMatrix4(S.m); return true; }, from, f, out); },
  onDestroy(p, h, w) { const S = p.state.strand as Strand; S.lit.forEach((_, i) => out(S, i, w, i % 6 === 0)); w.audio.play('zap', { pos: p.center, gain: 0.6, pitch: 1.3 }); fling(w, `xm_string${p.variant}`, () => string(p.variant), p.pos, V(0, 0.5, 0), { yaw: 2 * Math.atan2(p.quat.y, p.quat.w), spinV: V(rand(-2, 2), rand(-1, 1), rand(-1, 1)), mass: 1, life: 6, onUpdate: (o) => { o.scale.setScalar(p.scale); } }); return true; },
};

// ───────────────────────── canes ─────────────────────────
/** As tall as he is. Shaft, bend, and half as thick as his arm. */ const CH = 1.48, CB = 0.25, CR = 0.046;
const caneLine = () => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 8; i++) pts.push(V(0, (i / 8) * CH, 0)); for (let i = 1; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI * 1.08; pts.push(V(CB + Math.cos(a) * CB, CH + Math.sin(a) * CB, 0)); } return new THREE.CatmullRomCurve3(pts); };
/** Where it comes apart. */ let bites: THREE.Vector3[] | null = null;
const CANE: PropDef = {
  id: 'xmas_cane', name: 'Candy Cane', value: 3, hp: 4, material: 'candy', mass: 3, fixed: true, variants: 1, instanced: true, counts: false, festive: true, sound: 'break_candy', shatter: false,
  model() { const g = new THREE.TubeGeometry(caneLine(), 44, CR, 8).toNonIndexed(), k = kit(), P = g.attributes.position!, N = g.attributes.normal!, U = g.attributes.uv!, parts: [number[], number[]][] = [[[], []], [[], []]];
    for (let i = 0; i < P.count; i += 3) { const u = (U.getX(i) + U.getX(i + 1) + U.getX(i + 2)) / 3, v = (U.getY(i) + U.getY(i + 1) + U.getY(i + 2)) / 3, b = parts[Math.floor(u * 22 + v) % 2]!; for (let q = i; q < i + 3; q++) { b[0].push(P.getX(q), P.getY(q), P.getZ(q)); b[1].push(N.getX(q), N.getY(q), N.getZ(q)); } }
    parts.forEach(([p, n], i) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); k.geo(['ceramic', i ? '#d01420' : '#f6f3ec'], q); }); return fuseModel(k.build()); },
  colliders: [{ k: 'cyl', r: 0.065, h: CH, p: [0, CH / 2, 0] }, { k: 'box', half: [0.3, 0.14, 0.055], p: [0.25, CH + 0.14, 0] }],
  /** It snaps into lengths of itself, each where it was, and none of them any thicker than it was. */
  onDestroy(p, h, w) { bites ??= caneLine().getSpacedPoints(13); for (const b of bites) w.fx.burst(world(p, b.x, b.y, b.z), 'cane', 1, h.source === 'blast' ? 5 : 1.2, V(h.dir.x, h.dir.y + 0.5, h.dir.z)); },
};
export const DECOR_DEFS: PropDef[] = [WREATH, SLEIGH, LIGHTS, CANE];
