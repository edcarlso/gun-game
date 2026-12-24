import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../core/types';
import type { Surf } from '../core/sculpt';
import { damp, lerp, makeRng, rand, smooth, TAU } from '../core/math';
import { beamMat, blob, fade, type Frame, type Stage } from './kit';

/** Everything on Mars that nobody can break: ground, rocks, sky, and the thing in the sky. */
export const DUST = ['#7d4028', '#9a5434', '#b56e46', '#cf9060'] as const;
const _c = new THREE.Color(), _d = new THREE.Color();
class Tris {
  pos: number[] = []; col: number[] = [];
  tri(a: number[], b: number[], c: number[], k: THREE.Color, m = 1) { this.pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.col.push(k.r * m, k.g * m, k.b * m); }
  quad(a: number[], b: number[], c: number[], d: number[], k: THREE.Color, m = 1) { this.tri(a, b, c, k, m); this.tri(a, c, d, k, m * 0.97); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.computeVertexNormals(); return g; }
}
const shadeAt = (t: number, r: number) => { const k = Math.min(2.999, Math.max(0, t * 3)), i = Math.floor(k); return _c.set(DUST[i]!).lerp(_d.set(DUST[i + 1]!), k - i).multiplyScalar(0.94 + r * 0.12); };
/** Land from the edge of the flat square out to the haze: a berm nobody climbs, then dunes. */
export function dunes(st: Stage, half: number) {
  const N = 72, out = [0, 1.5, 3.6, 7.5, 15, 28, 48, 80, 130], lo = [-0.15, 0.7, 1.5, 0.9, 1.4, 0.2, 2, 1, 5], hi = [-0.15, 1.9, 4, 2.6, 5, 3.4, 9, 8, 22], P: number[][][] = [], t = new Tris();
  out.forEach((o, k) => { const row: number[][] = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, x = Math.sin(a), z = Math.cos(a), s = half / Math.max(Math.abs(x), Math.abs(z)), n = 0.5 + 0.28 * Math.sin(a * 5 + k * 1.7) + 0.22 * Math.sin(a * 11 + k * 0.6), w = s * (1 - Math.min(1, o / 60)) + half * 1.15 * Math.min(1, o / 60); row.push([x * (w + o) + (k ? st.r(-0.4, 0.4) * Math.min(3, o * 0.2) : 0), lerp(lo[k]!, hi[k]!, n) + (k ? st.r(-0.2, 0.2) : 0), z * (w + o)]); } P.push(row); });
  for (let k = 0; k < out.length - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = P[k]![i]!, b = P[k]![j]!, c = P[k + 1]![j]!, d = P[k + 1]![i]!, h = (a[1]! + b[1]! + c[1]! + d[1]!) / 4; t.quad(a, d, c, b, shadeAt(0.25 + h * (k < 4 ? 0.14 : 0.06), st.rng())); }
  st.root.geo('matte', t.build(), false);
}
export function boulder(f: Frame, r: number, h: number) { f.geo('matte', blob(f.st.rng, r, DUST[0], DUST[3], [0, h * 0.4, 0], (h / r) * 0.62, 1, 0.2)); f.solidCyl(r * 0.84, h * 0.86, 0, 0, 0, 'concrete'); }
export const pebbles = (st: Stage, n: number, keep: (x: number, z: number) => boolean) => { for (let i = 0; i < n; i++) { const x = st.r(-29, 29), z = st.r(-29, 29); if (keep(x, z)) st.root.geo('matte', blob(st.rng, st.r(0.08, 0.26), DUST[0], DUST[2], [x, 0.03, z], 0.6, 0, 0.25), false); } };
/** Sculpt.pipe in `n` lengths that look like one. Lying about (`flat`) it is hit along its own way, not anywhere in the box round it. */
export function hose(f: Frame, c: Surf, pts: V3[], r: number, seg: number, radial: number, n: number, flat = false) {
  const way = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...(p as [number, number, number])))), all = new THREE.TubeGeometry(way, seg, r, radial), idx = all.index!;
  for (let k = 0; k < n; k++) { const a = Math.round((k * seg) / n), b = Math.round(((k + 1) * seg) / n), g = all.clone(); g.setIndex([...idx.array.slice(a * radial * 6, b * radial * 6)]); f.art((s) => s.geo(c, g.toNonIndexed()), !flat); }
  if (flat) for (let k = 0; k < seg; k++) { const a = way.getPointAt(k / seg), b = way.getPointAt((k + 1) / seg), d = Math.hypot(b.x - a.x, b.z - a.z), m = a.clone().add(b).multiplyScalar(0.5); f.st.collide('rubber', { k: 'box', half: [r, r, d / 2], p: f.w(m.x, m.y, m.z), ry: f.ry + Math.atan2(b.x - a.x, b.z - a.z) }); }
  return f;
}
/** Natural arch along x. Legs stand `span` apart, clear height `h`: tall enough for a boss. */
export function arch(f: Frame, span: number, h: number, thick = 1.5, solid = true) {
  const { st } = f, N = 14, S = 7, t = new Tris(), P: number[][][] = [];
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI, w = thick * (1 + 0.55 * Math.abs(Math.cos(a)) ** 3) * st.r(0.86, 1.14), cx = -Math.cos(a) * (span / 2 + thick * 0.6), cy = Math.sin(a) ** 0.8 * (h + thick * 0.7), nx = -Math.cos(a), ny = Math.sin(a); P.push(Array.from({ length: S }, (_, k) => { const b = (k / S) * TAU, u = Math.cos(b) * w * st.r(0.84, 1.12), v = Math.sin(b) * w * st.r(0.84, 1.12); return [cx + nx * u, Math.max(-0.2, cy + ny * u - (i === 0 || i === N ? 0.5 : 0)), v]; })); }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const q = (k + 1) % S, a = P[i]![k]!, b = P[i + 1]![k]!, c = P[i + 1]![q]!, d = P[i]![q]!, y = (a[1]! + c[1]!) / 2; t.quad(a, b, c, d, shadeAt((Math.floor(y * 1.3) % 3) * 0.22 + 0.2 + y * 0.03, st.rng())); }
  f.geo('matte', t.build(), solid); if (!solid) return; for (const k of [-1, 1]) f.solidCyl(thick * 1.25, h * 0.55, k * (span / 2 + thick * 0.6), 0, 0);
  for (let i = 3; i < N - 2; i++) { const a = ((i + 0.5) / N) * Math.PI, p = f.w(-Math.cos(a) * (span / 2 + thick * 0.6), Math.sin(a) ** 0.8 * (h + thick * 0.7), 0); st.collide('concrete', { k: 'ball', r: thick * 0.92, p }); }
}
/** Impact crater: a waist-high rim to hide behind, with ways in at the given angles. */
export function crater(f: Frame, r: number, gaps: number[], h = 0.95) {
  const { st } = f, N = 26, R = [-1.9, -0.5, 0.25, 2.1], t = new Tris(), H: number[] = [], P: number[][][] = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, g = Math.min(...gaps.map((x) => Math.abs(Math.atan2(Math.sin(a - x), Math.cos(a - x))))); H.push(h * smooth((g - 0.34) / 0.3) * st.r(0.86, 1.15)); P.push(R.map((o, k) => [Math.sin(a) * (r + o), k === 0 || k === 3 ? -0.03 : Math.max(-0.03, H[i]! * (k === 1 ? 1 : 0.92)), Math.cos(a) * (r + o)])); }
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const j = (i + 1) % N; t.quad(P[i]![k]!, P[i]![k + 1]!, P[j]![k + 1]!, P[j]![k]!, shadeAt(k === 1 ? 0.8 : k ? 0.42 : 0.22, st.rng())); } f.geo('matte', t.build());
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * TAU, y = (H[i]! + H[(i + 1) % N]!) / 2; if (y > 0.35) f.solid((TAU * r) / N + 0.1, y, 1, Math.sin(a) * (r - 0.1), 0, Math.cos(a) * (r - 0.1), 'dirt', a); }
}

// ───────────────────────── sky ─────────────────────────
const plain = (b: LevelBuilder) => { const m = b.own(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); return m; };
export function moons(b: LevelBuilder, haze: number) {
  const r = makeRng(4), g = [[-150, 190, -300, 17, 1.25], [190, 250, -240, 7, 0.95]].map(([x, y, z, s, sq]) => { const m = blob(r, s!, '#a87a58', '#f2dcc0', [0, 0, 0], 1 / sq!, 2, 0.05); m.rotateZ(0.5); m.translate(x!, y!, z!); return m; }), n = g.reduce((a, q) => a + q.attributes.position!.count, 0), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0; for (const q of g) { pos.set(q.attributes.position!.array, o); col.set(q.attributes.color!.array, o); o += q.attributes.position!.array.length; q.dispose(); }
  _d.set(haze); for (let i = 0; i < n; i++) { _c.setRGB(col[i * 3]!, col[i * 3 + 1]!, col[i * 3 + 2]!).lerp(_d, 0.38); col.set([_c.r, _c.g, _c.b], i * 3); }
  const m = new THREE.Mesh(b.own(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3))), plain(b)); m.renderOrder = -5; b.statics(m, []);
}
export interface Ship { hot: number /* 0 idle .. 1 angry */; leave(): void }
/** The mothership: three hundred feet of it, parked on a slant, with the light on. */
export function mothership(b: LevelBuilder, haze: number, to: THREE.Vector3): Ship {
  const r = makeRng(9), t = new Tris(), N = 48, prof = [[0, -8], [7, -8], [8, -5.4], [15, -5], [16, -6.4], [22, -6], [23, -4.2], [36, -2], [44, 0.4], [46, 1.8], [40, 4.4], [24, 8.6], [22, 11.5], [9, 14.5], [0, 15]], C = ['#8dff6a', '#4a3a70', '#5c4a88', '#3b2f5c', '#6a56a0', '#483a6c', '#382c58', '#55447e', '#41346a', '#2f2550', '#7a66b0', '#6a58a0', '#8a78c0', '#9a88cc'], hz = new THREE.Color(haze), k = new THREE.Color();
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < N; j++) { const P = (q: number, e: number) => { const a = (e / N) * TAU; return [Math.sin(a) * prof[q]![0]!, prof[q]![1]!, Math.cos(a) * prof[q]![0]!]; }; k.set(C[i]!).multiplyScalar(i ? (j % 6 === 0 ? 0.6 : 0.86 + r() * 0.26) : 1.3); if (i) k.multiplyScalar(0.72).lerp(hz, 0.16); t.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), k); }
  const lamp = (x: number, y: number, z: number, s: number, c: string, m: number) => { const g = new THREE.OctahedronGeometry(s, 0).translate(x, y, z).toNonIndexed().attributes.position!, a = [...g.array]; k.set(c); for (let i = 0; i < a.length; i += 9) t.tri(a.slice(i, i + 3), a.slice(i + 3, i + 6), a.slice(i + 6, i + 9), k, m); };
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; lamp(Math.sin(a) * 45, 0.4, Math.cos(a) * 45, 0.85, i % 3 ? '#8dff6a' : '#ffd070', 1.6); if (i % 2) lamp(Math.sin(a) * 30, -3.6, Math.cos(a) * 30, 0.6, '#8dff6a', 1.4); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; lamp(Math.sin(a) * 19, -6.6, Math.cos(a) * 19, 0.9, '#c8a0ff', 1.3); }
  const g = new THREE.Group(), hull = new THREE.Mesh(b.own(t.build()), plain(b)), at = new THREE.Vector3(-4, 47, -74); g.add(hull); g.position.copy(at); g.rotation.set(0.17, 0, -0.07); hull.renderOrder = -4; b.statics(g, []);
  // the light it works by
  const port = new THREE.Vector3(-3, 40, -72), L = port.distanceTo(to), ray = fade(new THREE.CylinderGeometry(3.4, 1.7, L, 20, 6, true), (_x, y) => 0.25 + 0.75 * (0.5 + y / L) ** 1.5), beam = new THREE.Mesh(b.own(ray), b.own(beamMat(0x5dff4a, 0.17))); beam.position.copy(port).add(to).multiplyScalar(0.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), port.clone().sub(to).normalize()); beam.renderOrder = 3; b.statics(beam, []); const glow = beam.material as THREE.MeshBasicMaterial, base = glow.color.clone();
  let gone = -1, hot = 0; const ship: Ship = { hot: 0, leave() { if (gone < 0) gone = 0; } }, p = new THREE.Vector3();
  b.tick((dt, time) => {
    hot = damp(hot, ship.hot, 1, dt); hull.rotation.y += dt * (0.03 + hot * 0.12); glow.color.copy(base).multiplyScalar(0.8 + hot * 0.9 + Math.sin(time * 2.3) * 0.12);
    if (gone < 0) { g.position.y = at.y + Math.sin(time * 0.35) * 0.7; return; } const was = gone; gone += dt; beam.visible = false;
    // Not hanging about: it coughs, tips, and goes home.
    if (gone < 2.4 && Math.floor(gone * 4) !== Math.floor(was * 4)) { p.set(at.x + rand(-26, 26), at.y - 3, at.z + rand(8, 30)); b.fx.explosion(p, 'fuel', 7); b.audio.play('boom_big', { pos: p, gain: 0.8, pitch: rand(0.6, 0.9) }); } const u = Math.max(0, gone - 1.4); g.rotation.z = -0.07 - Math.min(0.5, gone * 0.12); g.rotation.x = 0.17 + u * 0.1; g.position.set(at.x + u * u * 14, at.y + u * u * 11, at.z - u * u * 20); g.visible = gone < 9;
  });
  return ship;
}
export interface Devils { wild: boolean }
/** Dust devils. Two mind their own business outside; the third comes through the camp once things get going, and takes what is loose with it. */
export function devils(b: LevelBuilder): Devils {
  const N = 12, H = 13, R = 18, P: number[] = [], C: number[] = [], ring = (i: number, k: number) => { const y = (i / R) * H, a = (k / N) * TAU + i * 0.32, r = 0.22 + 0.075 * y ** 1.35; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const al = (i: number, k: number) => Math.min(1, i / 2) * (1 - i / R) ** 0.8 * (0.3 + 0.5 * (0.5 + 0.5 * Math.sin((k / N) * TAU * 3 + i * 1.1))); for (let i = 0; i < R; i++) for (let k = 0; k < N; k++) for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const) { P.push(...ring(i + u, k + v)); C.push(0.36, 0.15, 0.07, al(i + u, k + v)); }
  const geo = b.own(new THREE.BufferGeometry()), mat = b.own(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  const all = [[-58, -30, 2.3], [54, -52, 2.8], [44, 34, 1.15]].map(([x, z, s]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x!, 0, z!); m.scale.setScalar(s!); m.renderOrder = 3; b.statics(m, []); return m; }), d: Devils = { wild: false }, me = all[2]!, up = new THREE.Vector3(); let t = 0, tick = 0;
  b.tick((dt, time) => {
    all.forEach((m, i) => { m.rotation.y -= dt * (5 - i); m.rotation.z = Math.sin(time * 0.7 + i) * 0.08; if (i < 2) { m.position.x += Math.sin(time * 0.11 + i * 2) * dt * 1.6; m.position.z += Math.cos(time * 0.09 + i) * dt * 1.6; } });
    if (!d.wild) return; t += dt * 0.115; const a = t * 1.3 + 0.9, r = 17 + 11 * Math.cos(t * 0.9 + 0.4); me.position.x = damp(me.position.x, Math.sin(a) * r, 0.5, dt); me.position.z = damp(me.position.z, Math.cos(a) * r - 1, 0.5, dt);
    if ((tick -= dt) > 0) return; tick = 0.2; b.fx.smoke(me.position, up.set(rand(-1.5, 1.5), 1.5, rand(-1.5, 1.5)), 0.9, 0xb5673e, 1.4);
    for (const q of b.near(me.position, 2)) { if (q.def.fixed || q.bot || q.def.mass > 90) continue; const x = q.pos.x - me.position.x, z = q.pos.z - me.position.z, l = Math.hypot(x, z) || 1; (q as unknown as { mess: number }).mess = b.time + 8; if (q.pos.y < 5) b.push(q, up.set((-z / l) * 0.9 - (x / l) * 0.5, 1.5, (x / l) * 0.9 - (z / l) * 0.5).multiplyScalar(q.def.mass)); }
  });
  return d;
}
