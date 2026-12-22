import * as THREE from 'three';
import type { Prop, WorldApi } from '../../core/types';
import type { Color, Surf, Xf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { allow, fling, v3 } from '../boom/kit';
import { Kit } from '../smash/kit';
import { compact } from '../boom/compact';
import { FUSED, FUSED_DEAD } from '../smash/fuse';

export const BRASS: Surf = ['gold', '#d9a441'], DARK: Surf = ['gunmetal', '#2b2f3a'], STEEL: Surf = ['steel', '#a9b2bc'], CHROME: Surf = ['chrome', '#dfe6ee'], COPPER: Surf = ['gold', '#c8743a'];
export const TAU = Math.PI * 2;
/** Everything here is trimmed with brass rings, so rings get a leaner cross-section than Sculpt's. */
class Tin extends Kit { override torus(s: Surf, r: number, tube: number, t?: Xf, arc = TAU, seg = 20) { return this.geo(s, new THREE.TorusGeometry(r, tube, 5, seg, arc), t); } }
export const kit = () => new Tin();

// ───────────────────────── tin-plate modelling ─────────────────────────
/** Cross-section of a hull along Z: [z, half width, half height, centre y]. */
export type Ring = readonly [number, number, number, number?];
const _a = v3(), _b = v3(), _c = new THREE.Color();
/** Skin over elliptical rings (z ascending). `col(i, a)` colours each panel; a = 0 is the spine, pi the keel. */
export function loft(rings: readonly Ring[], seg: number, col: (i: number, a: number) => Color): THREE.BufferGeometry {
  const n = rings.length, P: THREE.Vector3[][] = [], N: THREE.Vector3[][] = [], pos: number[] = [], nor: number[] = [], cs: number[] = [];
  for (let i = 0; i < n; i++) { const [z, rx, ry, y = 0] = rings[i]!; P.push(Array.from({ length: seg + 1 }, (_, j) => { const a = (j / seg) * TAU; return v3(Math.sin(a) * rx, y + Math.cos(a) * ry, z); })); }
  for (let i = 0; i < n; i++) { const [, rx, ry] = rings[i]!; N.push(Array.from({ length: seg + 1 }, (_, j) => { const a = (j / seg) * TAU; _a.subVectors(P[Math.min(n - 1, i + 1)]![j]!, P[Math.max(0, i - 1)]![j]!); _b.set(Math.cos(a) * Math.max(rx, 1e-3), -Math.sin(a) * Math.max(ry, 1e-3), 0); const c = v3().crossVectors(_a, _b); return c.lengthSq() < 1e-12 ? c.set(0, 0, i ? 1 : -1) : c.normalize(); })); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    _c.set(col(i, ((j + 0.5) / seg) * TAU) as THREE.ColorRepresentation);
    for (const [q, r] of [[i, j], [i + 1, j], [i, j + 1], [i, j + 1], [i + 1, j], [i + 1, j + 1]] as const) { pos.push(...P[q]![r]!.toArray()); nor.push(...N[q]![r]!.toArray()); cs.push(_c.r, _c.g, _c.b); }
  }
  return geo(pos, nor, cs);
}
function geo(pos: number[], nor: number[], col: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2).fill(0.5), 2)); return g; }
/** Section of the hull at z. */
export function section(rings: readonly Ring[], z: number): Ring {
  let i = 0; while (i < rings.length - 2 && rings[i + 1]![0] < z) i++; const a = rings[i]!, b = rings[i + 1]!, t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), m = (k: 1 | 2 | 3) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t; return [z, m(1), m(2), m(3)];
}
/** Raised joint between two plates, with a rivet row either side. */
export function seam(k: Kit, rings: readonly Ring[], z: number, w: number, o: { n?: number; r?: number; seg?: number; c?: Color; rc?: Color; lift?: number; lean?: boolean } = {}) {
  const a = section(rings, z - w / 2), b = section(rings, z + w / 2), q = o.lift ?? w * 0.35, up = (s: Ring): Ring => [s[0], s[1] + q, s[2] + q, s[3]];
  k.art('foil', 'white', loft(w < 0.02 ? [a, up(section(rings, z)), b] : [a, up(a), up(b), b], o.seg ?? 14, () => o.c ?? '#39404e'));
  const n = o.n ?? 0, r = o.r ?? w * 0.5; for (const [s, side] of [[section(rings, z - w * 1.5), 0], [section(rings, z + w * 1.5), 0.5]] as const) for (let i = 0; i < n; i++) { const t = ((i + side) / n) * TAU; k.plain('foil', o.rc ?? '#f4e6c0', (o.lean ? new THREE.TetrahedronGeometry(r * 1.2) : new THREE.OctahedronGeometry(r)), { p: [Math.sin(t) * s[1], (s[3] ?? 0) + Math.cos(t) * s[2], s[0]] }); }
}
/** Clockwork key standing on (0,y,z), bow in the YZ plane so it reads in profile. s = overall height. */
export function windKey(k: Kit, x: number, y: number, z: number, s: number, seg = 12) { k.cyl(BRASS, s * 0.07, s * 0.09, s * 0.55, { p: [x, y + s * 0.25, z] }, 'y', 7); for (const q of [-1, 1]) k.torus(BRASS, s * 0.2, s * 0.06, { p: [x, y + s * 0.68, z + q * s * 0.235], r: [0, Math.PI / 2, 0] }, TAU, seg); k.box(BRASS, s * 0.1, s * 0.2, s * 0.16, { p: [x, y + s * 0.62, z] }); }
/** Shrouded propeller at z, axis along Z. */
export function prop(k: Kit, z: number, r: number, c: Color, blades = 3, y = 0, seg = 16) {
  k.tube(['paint', c], r, r * 0.88, r * 0.42, { p: [0, y, z] }, 'z', seg).geo(BRASS, new THREE.TorusGeometry(r * 0.96, r * 0.07, seg < 12 ? 3 : 4, seg), { p: [0, y, z - r * 0.21] });
  for (let i = 0; i < blades; i++) { const a = (i / blades) * TAU; k.box(BRASS, r * 0.34, r * 0.82, r * 0.05, { p: [Math.sin(a) * r * 0.46, y + Math.cos(a) * r * 0.46, z], r: [0, 0.6, -a] }); } k.cone(CHROME, r * 0.16, r * 0.4, { p: [0, y, z - r * 0.18], r: [Math.PI, 0, 0] }, 'z', seg < 12 ? 5 : 8);
}
/** Light-bulb eye pointing along +/-X. */
export function bulbEye(k: Kit, x: number, y: number, z: number, r: number, c: Color = '#ffe27a', seg = 9) { const s = Math.sign(x); k.cyl(CHROME, r * 1.35, r * 1.5, r * 0.5, { p: [x, y, z] }, 'x', seg + 1).sphere(['glow', c], r, { p: [x + s * r * 0.35, y, z] }, seg).box(['matte', '#14161c'], r * 0.25, r * 0.55, r * 0.55, { p: [x + s * r * 1.27, y, z] }); }

/** Vertical colour ramp panel facing +Z, base at y=0; use as a backlit wall of water. */
export function ramp(w: number, h: number, stops: readonly Color[]): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 1, stops.length - 1).toNonIndexed(), p = g.attributes.position!, c = new Float32Array(p.count * 3); g.translate(0, h / 2, 0);
  for (let i = 0; i < p.count; i++) { _c.set(stops[Math.round((1 - p.getY(i) / h) * (stops.length - 1))]! as THREE.ColorRepresentation); _c.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

// ───────────────────────── the cast ─────────────────────────
export const SPECIES = [
  { n: 'clown', body: '#ff6a10', band: '#fff8ea', fin: '#ff8a1f', w: 0.13, h: 0.2, col: [0xff6a10, 0xfff8ea, 0x39404e] },
  { n: 'tang', body: '#1c58ff', band: '#ffd21f', fin: '#ffd21f', w: 0.105, h: 0.22, col: [0x1c58ff, 0xffd21f, 0x39404e] },
  { n: 'angel', body: '#ffd21f', band: '#20242e', fin: '#fff0c0', w: 0.09, h: 0.3, col: [0xffd21f, 0x20242e, 0xfff0c0] },
  { n: 'puffer', body: '#1fc8b0', band: '#e8fff4', fin: '#ff4f8a', w: 0.24, h: 0.26, col: [0x1fc8b0, 0xe8fff4, 0xff4f8a] },
] as const;
/** Wind-up tin fish, 1 m long, nose +Z, centred on its middle. lod 0 = the big tank, 1 = shop shelf, 2 = passenger in a desktop tank. */
export function tinFish(sp: number, lod = 0): THREE.Group {
  const d = SPECIES[sp]!, k = kit(), { w, h } = d, puff = sp === 3, seg = [14, 9, 6][lod]!, P = (pts: readonly (readonly [number, number])[], t: number, x?: Xf) => k.profile(['paint', d.fin], pts, t, x);
  const rings = ([[-0.38, 0.16, 0.16], [-0.3, 0.32, 0.36], [-0.17, 0.68, 0.76], [-0.02, 0.95, 0.98], [0.12, 1, 1], [0.24, 0.86, 0.82], [0.34, 0.6, 0.52], [0.4, 0.36, 0.28], [0.42, 0, 0]] as const).map(([z, a, b]): Ring => [z, a * w, b * h]);
  k.art('foil', 'white', loft(lod > 1 ? rings.filter((_, i) => i % 2 === 0) : rings, seg, (i0, a) => { const i = lod > 1 ? i0 * 2 + (i0 < 3 ? 1 : 0) : i0; return (puff ? (Math.cos(a) < -0.25 ? d.band : d.body) : sp === 1 ? (i < 2 || (i < 4 && Math.abs(Math.cos(a)) < 0.45) ? d.band : i > 5 && Math.cos(a) < 0 ? '#5a8cff' : d.body) : i === 1 || i === 3 || i === 5 ? d.band : d.body); }));
  if (lod < 2) { k.cyl(DARK, 0.03, 0.03, 0.14, { p: [0, 0, -0.42] }, 'z', 5); prop(k, -0.46, 0.12, d.fin, 3, 0, 13 - lod * 4); } else k.geo(BRASS, new THREE.TorusGeometry(0.11, 0.025, 3, 5), { p: [0, 0, -0.44] });
  const e = section(rings, 0.25), top = section(rings, -0.12)[2] * 0.9;
  for (const s of [-1, 1]) {
    P([[-0.4, s * 0.1], [-0.6, s * 0.27], [-0.5, s * 0.28], [-0.33, s * 0.12]], 0.014);
    if (lod < 2) { const x = s * e[1] * 0.93, r = 0.036; k.cyl(CHROME, r * 1.35, r * 1.5, r * 0.5, { p: [x, h * 0.2, 0.25] }, 'x', lod ? 6 : 7, true).geo(['glow', '#fff0a0'], new THREE.SphereGeometry(r, lod ? 6 : 8, lod ? 3 : 6), { p: [x + s * r * 0.35, h * 0.2, 0.25] }).box(['matte', '#14161c'], r * 0.25, r * 0.6, r * 0.6, { p: [x + s * r * 1.27, h * 0.2, 0.25] }); P([[0.1, 0], [-0.13, -0.06], [-0.1, 0.07], [0.08, 0.05]], 0.012, { p: [s * (w * 1.02 + 0.045), -h * 0.28, 0], r: [0, s * -0.75, s * 0.3] }); }
    else k.geo(['glow', '#fff0a0'], new THREE.OctahedronGeometry(0.052), { p: [s * e[1] * 0.95, h * 0.2, 0.25] });
  }
  P([[0.16, h * 0.88], [0.02, h * 1.38], [-0.03, h * 1.3], [-0.02, h * 0.9]], 0.014); if (lod < 2) { P([[0.02, -h * 0.9], [-0.14, -h * 1.35], [-0.16, -h * 0.75]], 0.014); k.box(DARK, w * 0.7, 0.026, 0.1, { p: [0, -h * 0.16, 0.385] }); }
  if (lod) { const q = lod > 1 ? 0.26 : 0.21; k.cyl(BRASS, q * 0.08, q * 0.08, q * 0.55, { p: [0, top + q * 0.25, -0.12] }, 'y', 4); for (const s of [-1, 1]) k.geo(BRASS, new THREE.TorusGeometry(q * 0.2, q * 0.065, 3, lod > 1 ? 4 : 7).rotateY(Math.PI / 2), { p: [0, top + q * 0.68, -0.12 + s * q * 0.235] }); } else windKey(k, 0, top, -0.12, 0.2, 10);
  if (lod < 2) for (const z of lod ? [0.04] : [-0.24, -0.06, 0.18]) seam(k, rings, z, 0.014, { n: lod ? 5 : 7, r: 0.012, seg, lean: lod > 0 });
  if (puff && lod < 2) for (let i = 0; i < 18; i++) { const t = 0.9 - (i / 17) * 1.8, a = i * 2.4, s = section(rings, 0.05 + t * 0.26); k.cone(STEEL, 0.014, 0.07, { p: [Math.sin(a) * s[1] * 1.08, Math.cos(a) * s[2] * 1.08, s[0]], r: [0, 0, -a] }, 'y', 4); }
  return k.build();
}

// ───────────────────────── spare parts ─────────────────────────
const gear = () => { const k = kit().cyl(BRASS, 0.075, 0.075, 0.022, undefined, 'y', 12).cyl(DARK, 0.02, 0.02, 0.03, undefined, 'y', 6); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.box(BRASS, 0.026, 0.022, 0.03, { p: [Math.sin(a) * 0.085, 0, Math.cos(a) * 0.085], r: [0, a, 0] }); } return k.build(); };
const spring = () => kit().pipe(STEEL, Array.from({ length: 25 }, (_, i) => [Math.cos(i * 1.05) * 0.05, i * 0.012, Math.sin(i * 1.05) * 0.05] as const), 0.008, 60, 4).build();
const key = () => { const k = kit(); windKey(k, 0, 0, 0, 0.3); return k.build(); };
const aa = () => kit().cyl(['paint', '#23262e'], 0.036, 0.036, 0.13, { p: [0, 0.065, 0] }, 'y', 10).cyl(COPPER, 0.0365, 0.0365, 0.05, { p: [0, 0.15, 0] }, 'y', 10).cyl(CHROME, 0.014, 0.014, 0.02, { p: [0, 0.185, 0] }, 'y', 7).build();
const PARTS = { gear, spring, key, aa };
/** Clockwork flies everywhere. Every robot bleeds springs. */
export function scrap(w: WorldApi, at: THREE.Vector3, n: number, k = 4, kinds: readonly (keyof typeof PARTS)[] = ['spring', 'gear', 'gear', 'key']) { for (let i = 0; i < n; i++) { const q = kinds[i % kinds.length]!; fling(w, `aq-${q}`, PARTS[q], at.clone().add(v3(rand(-0.15, 0.15), rand(0.1), rand(-0.15, 0.15))), v3(rand(-k, k), rand(3, 4 + k), rand(-k, k)), { spin: 14, life: 5, mass: 0.6 }); } }
/** Unplug an object: lamps and eyes go dark. */
export function dead(o: THREE.Object3D) { o.traverse((c) => { const m = c as THREE.Mesh; if (m.material === FUSED) m.material = FUSED_DEAD; }); return o; }

/** Wind-up fish loose on the floor: real targets that thrash until the spring runs out. */
export function flop(w: WorldApi, from: THREE.Vector3, vel: THREE.Vector3, sp = Math.floor(rand(4)), hops = 7, scale = 1.2): Prop | null {
  if (!allow(w, 'flop', 14, 6)) return null; // they came out with the wave, so it and the landing do not count: see fishHit
  const q = w.spawn('robot_fish', from, { variant: 4 + sp, ry: rand(TAU), scale, asleep: false, state: { loose: w.time + 1 } }); const m = q.def.mass * scale ** 3; w.push(q, vel.clone().multiplyScalar(m)); // a bigger fish weighs its volume
  for (let i = 0; i < hops; i++) w.after(1.1 + i * 0.55 + rand(0.3), () => { if (!q.alive) return; w.push(q, v3(rand(-1.2, 1.2), 2.6 - i * 0.2, rand(-1.2, 1.2)).multiplyScalar(m), q.center.clone().add(v3(rand(-0.12, 0.12), 0, rand(-0.12, 0.12)))); w.fx.burst(q.center, 'sparks', 6, 0.7); if (i % 2) w.audio.play(i % 3 ? 'squeak' : 'zap', { pos: q.center, gain: 0.35, pitch: rand(1.2, 1.7) }); });
  return q;
}

// ───────────────────────── water ─────────────────────────
/** Run fn(k 0..1, dt) every frame for `secs`. */
export function during(w: WorldApi, secs: number, fn: (k: number, dt: number) => void, done?: () => void) { const t0 = w.time; let last = t0; const step = () => { const k = Math.min(1, (w.time - t0) / secs); fn(k, w.time - last); last = w.time; k < 1 ? w.after(0, step) : done?.(); }; step(); }
/** Reused by every round: World must not free these. */
export const keep = (o: THREE.Object3D) => { o.traverse((c) => { const g = (c as THREE.Mesh).geometry; if (g) g.userData.shared = true; }); return o; };
let surf: THREE.Object3D | null = null, pool: THREE.Object3D | null = null;
/** Breaker 1 m wide, 1 m tall, curling toward +Z. */
const breaker = () => {
  const k = kit(), pts = [[-1.5, 0], [-1, 0.16], [-0.6, 0.45], [-0.32, 0.78], [-0.05, 0.96], [0.22, 0.98], [0.4, 0.84], [0.36, 0.72], [0.2, 0.8], [0.04, 0.68], [0, 0.42], [0.14, 0.16], [0.42, 0]] as const; k.profile(['glass', '#35b4f0'], pts, 1); k.profile(['glass', '#bff0ff'], pts.map(([z, y]) => [z * 0.8 - 0.06, y * 0.8] as const), 0.98);
  for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * 0.98, r = 0.05 + ((i * 7) % 5) * 0.012; k.ico(['matte', i % 3 ? '#ffffff' : '#d4f2ff'], r, 0, { p: [x, 0.93 + ((i * 5) % 4) * 0.02, 0.2 + ((i * 3) % 5) * 0.045], s: [0.5, 1, 1], r: [i, i, 0] }).ico(['matte', '#eefaff'], r * 0.8, 0, { p: [x + 0.01, 0.06, 0.42 + ((i * 3) % 4) * 0.03], s: [0.5, 1, 1] }); }
  return keep(k.build());
};
/** A wall of water rolls `reach` metres from `from` along `dir`, carrying off whatever it meets. */
export function wave(w: WorldApi, from: THREE.Vector3, dir: THREE.Vector3, width: number, h: number, reach: number, hurt = 40) {
  const o = (surf ??= breaker()).clone(true), d = dir.clone().setY(0).normalize(), side = v3(d.z, 0, -d.x), secs = reach / 9, y = Math.atan2(d.x, d.z); o.rotation.y = y; o.position.copy(from).setY(0.02); o.scale.set(width * 0.6, 0.01, h * 0.8); w.scene.add(o);
  during(w, secs, (k) => { const e = 1 - (1 - k) ** 1.5; o.position.copy(from).addScaledVector(d, e * reach).setY(0.02); o.scale.set(width * (0.6 + 0.45 * e), Math.max(0.01, h * Math.min(1, k * 7) * (1 - k ** 3)), h * (0.8 + k * 0.6)); }, () => o.removeFromParent());
  const hit = new Set<Prop>(), n = Math.ceil(reach / 1.3);
  for (let i = 0; i < n; i++) w.after((i / n) ** 1.35 * secs, () => {
    const at = from.clone().addScaledVector(d, ((i + 0.5) / n) * reach).setY(0.5), f = 1 - (i / n) * 0.6;
    for (let j = -1; j <= 1; j++) { const q = at.clone().addScaledVector(side, j * width * 0.36 + rand(-0.4, 0.4)); w.fx.burst(q, 'water', 12, 1.7 * f, v3(d.x, 0.8, d.z)); w.fx.burst(q.setY(0.25), 'foam', 7, 1.2, v3(d.x, 0.5, d.z)); } if (i % 2 === 0) w.audio.play('splash', { pos: at, gain: 0.9 * f, pitch: rand(0.6, 0.9) });
    for (const q of w.near(at, width * 0.52)) { if (hit.has(q) || q.state.loose !== undefined) continue; hit.add(q); if (!q.def.fixed) w.push(q, d.clone().multiplyScalar(6 * f).setY(2.2 * f).multiplyScalar(Math.min(q.def.mass, 260))); w.damage(q, { damage: hurt * f, source: 'blast', point: at, dir: d }); }
  });
}
/** Lasting puddle. Only the big spills leave one. */
export function puddle(w: WorldApi, at: THREE.Vector3, r: number, sx = 1, ry = 0) {
  if (!allow(w, 'puddle', 7, 1e9)) return;
  pool ??= keep(kit().geo(['glass', '#8fe4ff'], new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, q = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7) + 0.05 * Math.sin(a * 11 + 2); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }))).rotateX(-Math.PI / 2)).build());
  const o = pool.clone(true); o.position.copy(at).setY(0.03 + rand(0.008)); o.rotation.y = ry; w.scene.add(o); during(w, 1.6, (k) => { const s = r * (0.15 + 0.85 * (1 - (1 - k) ** 3)); o.scale.set(s * sx, 1, s); });
}
const stumps: (THREE.Object3D | undefined)[] = [];
/** What a burst tank leaves on the floor: wet sand, plumbing and a row of glass teeth. Knee-high at most, nothing to trip on. */
export function stump(w: WorldApi, p: Prop, v: number, beds: readonly (readonly [number, number, number, number])[] /* x, z, width, depth */) {
  const o = (stumps[v] ??= keep(compact((() => {
    const k = kit(), R = (i: number) => { const s = Math.sin((i + 1) * 91.7) * 43758.5; return s - Math.floor(s); };
    for (const [x, z, W, D] of beds) {
      k.box(DARK, W, 0.05, D, { p: [x, 0.025, z] }).box(BRASS, W + 0.06, 0.03, 0.06, { p: [x, 0.055, z + D / 2] }).box(BRASS, W + 0.06, 0.03, 0.06, { p: [x, 0.055, z - D / 2] });
      const n = Math.ceil(W * D * 0.7); for (let i = 0; i < n; i++) { const a = R(i) - 0.5, b = R(i + 50) - 0.5, r = 0.3 + R(i + 9) * 0.35; k.sphere(['matte', i % 3 ? '#e0bd82' : '#c79f66'], r, { p: [x + a * (W - 1), 0.03, z + b * (D - 0.8)], s: [1.5, 0.22, 1] }, 8); if (i % 2) k.cyl(['paint', ['#ff4f8a', '#ff9a1f', '#8f4dff', '#25d0a8'][i % 4]!], 0.05, 0.07, 0.2, { p: [x + b * (W - 0.6), 0.14, z + a * (D - 0.6)], r: [R(i + 3) - 0.5, 0, R(i + 4) - 0.5] }, 'y', 6); }
      for (const s of [-1, 1]) for (let i = 0, m = Math.round(W / 0.24); i < m; i++) { const h = 0.1 + R(i * 3 + s) ** 2 * 0.36; k.geo(['glass', '#bfefff'], new THREE.ConeGeometry(0.13, h, 3), { p: [x - W / 2 + (i + 0.5) * (W / m), 0.06 + h / 2, z + (s * D) / 2], s: [1, 1, 0.12], r: [0, 0, R(i) * 0.5 - 0.25] }); }
    }
    return k.build();
  })()))).clone(true); o.position.copy(p.pos); o.quaternion.copy(p.quat); w.scene.add(o);
}
export type { Kit };
