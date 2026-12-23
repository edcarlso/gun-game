import * as THREE from 'three';
import type { ColliderSpec, LoopHandle, Prop, PropDef, V3, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { clamp, rand } from '../../core/math';
import { allow, sc, strut, v3 } from '../boom/kit';
import { bang } from './refinery-kit';
import { airtime, beat, BLACK, BOARD, bulb, CHROME, CORAL, CREAM, DARK, dust, HAZARD, HOT, hum, ICE, leave, LIVERY, NIGHT, NIL, pep, piece, PLANK, PLANK2, spare, STEEL, TEAL, throwPiece, twinkle, WARM, YEL } from './park-kit';

// ───────────────────────── the track ─────────────────────────
/** Where the loop is: straight down the midway, on purpose. */
export const LOOP = { x: 1.5, y: 2.2, z: -27, r: 3.2, step: 1.4 };
const UP: V3[] = [[-6, 1.4, -23.5], [-16, 1.4, -23.5], [-20.5, 1.4, -23.9], [-22.4, 1.45, -25.3], [-20.5, 1.7, -27], [-18, 2.6, -27], [-9, 10.8, -27], [-6.6, 12, -27], [-4.4, 10.6, -27], [-0.6, 3.2, -27], [LOOP.x, LOOP.y, LOOP.z]];
const RING: V3[] = Array.from({ length: 16 }, (_, i) => { const t = ((i + 1) / 16) * Math.PI * 2; return [LOOP.x + LOOP.r * Math.sin(t), LOOP.y + LOOP.r * (1 - Math.cos(t)), LOOP.z - (LOOP.step * t) / (Math.PI * 2)]; });
const OUT: V3[] = [[5, 2.5, -28.4], [10, 6.6, -28.3], [15, 5.2, -28], [20, 6.6, -27.6], [23.6, 6.2, -25], [24.6, 4.8, -19], [24.6, 6.2, -12], [24.6, 4.6, -5], [24.4, 5.2, 2], [22.4, 5.6, 5.6], [20, 5.2, 5], [18.8, 4.8, 1], [18.8, 5.4, -6], [18.8, 4.6, -13], [18.4, 4.6, -19], [16, 4.4, -22.8], [11, 4, -23.5], [4, 2, -23.5], [-2, 1.5, -23.5]];
const STEP = 0.25;
/** The railway as a table: a point, which way is on and which way is up, every 25 cm. */
class Track {
  readonly p: THREE.Vector3[] = []; readonly t: THREE.Vector3[] = []; readonly u: THREE.Vector3[] = []; readonly len: number; readonly n: number; /** Arc length at control point i. */ readonly mark: number[] = [];
  constructor() {
    const P = [...UP, ...RING, ...OUT], N = P.length, raw: THREE.Vector3[] = [], c = new THREE.Vector3(), first = UP.length - 1, last = first + RING.length;
    for (let i = 0; i < N; i++) for (let j = 0; j < 24; j++) { const t = j / 24, [a, b, d, e] = [P[(i + N - 1) % N]!, P[i]!, P[(i + 1) % N]!, P[(i + 2) % N]!]; raw.push(v3(...([0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (d[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * d[k]! - e[k]!) * t * t + (-a[k]! + 3 * b[k]! - 3 * d[k]! + e[k]!) * t ** 3)) as [number, number, number]))); }
    const at: number[] = [0]; for (let i = 0; i < raw.length; i++) at.push(at[i]! + raw[i]!.distanceTo(raw[(i + 1) % raw.length]!)); this.len = at.at(-1)!; for (let i = 0; i < N; i++) this.mark.push(at[i * 24]!);
    this.n = Math.round(this.len / STEP); let k = 0; for (let i = 0; i < this.n; i++) { const s = (i / this.n) * this.len; while (at[k + 1]! < s) k++; this.p.push(raw[k]!.clone().lerp(raw[(k + 1) % raw.length]!, (s - at[k]!) / (at[k + 1]! - at[k]!))); }
    const q = (i: number) => this.p[(i + this.n) % this.n]!; for (let i = 0; i < this.n; i++) this.t.push(q(i + 1).clone().sub(q(i - 1)).normalize());
    for (let i = 0; i < this.n; i++) { // upright, leaning into the bends, except where it is upside down
      const s = (i / this.n) * this.len, t = this.t[i]!, u = v3(0, 1, 0); if (s > this.mark[first]! && s < this.mark[last]!) u.set(LOOP.x, LOOP.y + LOOP.r, q(i).z).sub(q(i)).normalize(); else { c.copy(this.t[(i + 6) % this.n]!).sub(this.t[(i - 6 + this.n) % this.n]!).setY(0); u.addScaledVector(c, 0.55); } this.u.push(u.addScaledVector(t, -u.dot(t)).normalize());
    }
  }
  /** Position and frame at s: cars look along -z of it. */
  at(s: number, m: THREE.Matrix4) { const f = ((((s / this.len) % 1) + 1) % 1) * this.n, i = Math.floor(f) % this.n, j = (i + 1) % this.n, k = f - Math.floor(f); _p.lerpVectors(this.p[i]!, this.p[j]!, k); _t.lerpVectors(this.t[i]!, this.t[j]!, k).normalize(); _u.lerpVectors(this.u[i]!, this.u[j]!, k).normalize(); _x.crossVectors(_u, _t).normalize(); _u.crossVectors(_t, _x); return m.makeBasis(_x, _u, _t).setPosition(_p); }
  y(s: number) { return this.p[Math.floor((((s % this.len) + this.len) % this.len) / this.len * this.n) % this.n]!.y; }
  dir(s: number) { return this.t[Math.floor((((s % this.len) + this.len) % this.len) / this.len * this.n) % this.n]!; }
}
const _p = v3(), _t = v3(), _u = v3(), _x = v3(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4();
export const TRACK = new Track();
/** Where one piece ends and the next begins, by control point: two for the loop, the rest wherever a man with a spanner would have stopped for lunch. */
const CUTS = [0, 2, 5, 7, 10, 18, 26, 28.5, 31, 33, 35.4, 38, 41, 43].map((c) => { const i = Math.floor(c); return TRACK.mark[i]! + ((TRACK.mark[i + 1] ?? TRACK.len) - TRACK.mark[i]!) * (c - i); });
export const SPANS = CUTS.length;
const ends = (v: number): [number, number] => [CUTS[v]!, CUTS[v + 1] ?? TRACK.len];
/** Which piece of the track is under s. */
export const spanAt = (s: number) => { s = ((s % TRACK.len) + TRACK.len) % TRACK.len; let v = SPANS - 1; while (v > 0 && CUTS[v]! > s) v--; return v; };
/** On the floor, under the middle of it. */
export const spanPos = (v: number): V3 => { const [a, b] = ends(v), box = new THREE.Box3(); for (let s = a; s <= b; s += 1) { TRACK.at(s, _m); box.expandByPoint(_p); } const c = box.getCenter(v3()); return [c.x, 0, c.z]; };
const RAIL: Surf = ['paint', '#ff5a6e'], SPINE: Surf = ['paint', '#fff0d2'], LEG: Surf = ['paint', '#f2e6e0'], TIE: Surf = ['gunmetal', '#5a5468'];
/** Square tube along the track, `x` across and `y` up from the middle of it. */
function tube(s: Sculpt, m: Surf, a: number, b: number, x: number, y: number, w: number, o: V3, step: number) {
  const n = Math.max(1, Math.round((b - a) / step)), v: number[] = [], ring: THREE.Vector3[][] = []; for (let i = 0; i <= n; i++) { TRACK.at(a + ((b - a) * i) / n, _m); ring.push([[-w, -w], [w, -w], [w, w], [-w, w]].map(([p, q]) => v3(x + p! / 2, y + q! / 2, 0).applyMatrix4(_m).sub(_x.set(o[0], o[1], o[2])))); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const A = ring[i]![k]!, B = ring[i]![(k + 1) % 4]!, C = ring[i + 1]![k]!, D = ring[i + 1]![(k + 1) % 4]!; for (const q of [A, B, C, B, D, C]) v.push(q.x, q.y, q.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); s.geo(m, g);
}
/** Feet of the trestle under this stretch: [top, foot] pairs. */
function legs(v: number): [THREE.Vector3, THREE.Vector3][] {
  const [a, b] = ends(v), out: [THREE.Vector3, THREE.Vector3][] = []; if (v === 4 || v === 5) { const k = v === 4 ? 1 : -1, z = LOOP.z - LOOP.step * (v === 4 ? 0.3 : 0.7), x = LOOP.x + k * LOOP.r; for (const q of [-1, 1]) out.push([v3(x + k * 0.1, LOOP.y + LOOP.r, z + q * 0.3), v3(x + k * 1.5, 0, z + q * 1.5)]); out.push([v3(LOOP.x + k * 0.5, LOOP.y + LOOP.r * 2 + 0.1, z), v3(x + k * 0.9, LOOP.y + LOOP.r * 0.9, z)]); return out; }
  const n = Math.max(1, Math.round((b - a) / 4.4)); for (let i = 0; i < n; i++) { const s = a + ((i + 0.5) / n) * (b - a); TRACK.at(s, _m); if (_p.y < 1.9 && v < 2) { out.push([_p.clone(), v3(_p.x, 0, _p.z)]); continue; } const side = v3(_x.x, 0, _x.z).normalize(), w = 0.35 + _p.y * 0.1; for (const q of [-1, 1]) out.push([_p.clone().addScaledVector(side, q * 0.25), v3(_p.x + side.x * q * w, 0, _p.z + side.z * q * w)]); } return out;
}
const spanModel = (v: number) => {
  const s = sc(), o = spanPos(v), [a, b] = ends(v), P = (p: THREE.Vector3): V3 => [p.x - o[0], p.y - o[1], p.z - o[2]], fine = v === 4 || v === 5 ? 0.62 : 1.05;
  for (const x of [-0.42, 0.42]) tube(s, RAIL, a, b, x, 0, 0.1, o, fine); tube(s, SPINE, a, b, 0, -0.34, 0.24, o, fine);
  const n = Math.round((b - a) / 1.15); for (let i = 0; i < n; i++) { TRACK.at(a + ((i + 0.5) / n) * (b - a), _m); const g = new THREE.BoxGeometry(0.86, 0.06, 0.12).translate(0, -0.1, 0).applyMatrix4(_m).translate(-o[0], -o[1], -o[2]); s.geo(TIE, g); }
  legs(v).forEach(([t, f], i, all) => { strut(s, LEG, P(t), P(f), 0.15); s.box(DARK, 0.44, 0.12, 0.44, { p: [f.x - o[0], Math.max(0.06, f.y), f.z - o[2]] }); if (i % 2 && t.y > 3.4 && v !== 4 && v !== 5) for (const k of [0.4, 0.7]) strut(s, LEG, P(t.clone().lerp(f, k)), P(all[i - 1]![0].clone().lerp(all[i - 1]![1], k)), 0.07); });
  const loop = v === 4 || v === 5, A = loop ? sc('litA') : s, B = loop ? sc('litB') : s, m = Math.round((b - a) / (loop ? 0.95 : 1.7)); /* only the loop blinks: that is a draw call a piece */ for (let i = 0; i < m; i++) { TRACK.at(a + ((i + 0.5) / m) * (b - a), _m); for (const x of [-0.56, 0.56]) { const q = v3(x, -0.02, 0).applyMatrix4(_m); bulb(i % 2 ? A : B, loop ? (i % 2 ? WARM : ['glow', '#ff86b4']) : i % 2 ? WARM : ICE, ...P(q), 0.085); } }
  if (v === 2) s.sign('PLEASE STAY SEATED\nWHEREVER THAT IS', 2.6, 0.8, BOARD, { p: [-12.4 - o[0], 5.6, -26 - o[2]] }); if (loop) s.add(A.build()).add(B.build()); return s.build();
};
const spanCols = (v: number): ColliderSpec[] => {
  const o = spanPos(v), [a, b] = ends(v), out: ColliderSpec[] = [], n = v === 4 || v === 5 ? 5 : Math.max(2, Math.round((b - a) / 4)); for (let i = 0; i < n; i++) { const s0 = a + (i / n) * (b - a), s1 = a + ((i + 1) / n) * (b - a), A = v3(), B = v3(); TRACK.at(s0, _m); A.copy(_p); TRACK.at(s1, _m); B.copy(_p); const d = B.clone().sub(A), c = A.add(B).multiplyScalar(0.5), flat = Math.hypot(d.x, d.z); out.push({ k: 'box', half: [0.5, 0.2, d.length() / 2], p: [c.x - o[0], c.y - 0.15, c.z - o[2]], ry: Math.atan2(d.x, d.z), rx: 0 }); if (Math.abs(d.y) > 0.6) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(_n.makeBasis(_x.set(d.z, 0, -d.x).divideScalar(flat || 1), _u.crossVectors(_t.copy(d).normalize(), _x), _t))); Object.assign(out.at(-1)!, { rx: e.x, ry: e.y, rz: e.z }); } }
  for (const [t, f] of legs(v)) if (f.y < 0.1) out.push({ k: 'box', half: [0.13, Math.min(2.6, t.y) / 2, 0.13], p: [f.x + (t.x - f.x) * 0.15 - o[0], Math.min(2.6, t.y) / 2, f.z + (t.z - f.z) * 0.15 - o[2]] }); return out;
};
/** A stretch of rail about as long as a car, and a bundle that was a leg. */
piece('pk-rail', () => { const s = sc(); for (const x of [-0.42, 0.42]) s.box(RAIL, 0.1, 0.1, 4, { p: [x, 0, 0] }); s.box(SPINE, 0.24, 0.24, 3.8, { p: [0, -0.34, 0] }); for (let i = 0; i < 4; i++) s.box(TIE, 0.86, 0.06, 0.12, { p: [0, -0.1, -1.5 + i] }); return s.build(); });
piece('pk-leg', () => { const s = sc(); strut(s, LEG, [-0.3, -1.7, 0], [0, 1.7, 0], 0.15); strut(s, LEG, [0.3, -1.7, 0], [0, 1.7, 0], 0.15); return s.box(LEG, 0.5, 0.07, 0.07, { p: [0, -0.8, 0] }).build(); });

// ───────── state of the railway ─────────
interface Rails { live: (Prop | null)[]; train: Prop | null; zip: number[] }
const rails = new WeakMap<WorldApi, Rails>(); const railsOf = (w: WorldApi) => { let r = rails.get(w); if (!r) rails.set(w, (r = { live: [], train: null, zip: [] })); return r; };
/** Is there a hole in it anywhere? */
export const gappy = (w: WorldApi) => { const r = railsOf(w).live; for (let i = 0; i < SPANS; i++) if (!r[i]) return true; return false; };
/** Everything lying down on the railway at once: a circle seen from above. */
export function flatten(w: WorldApi, x: number, z: number, r: number) {
  const R = railsOf(w); for (let v = 0; v < SPANS; v++) { const p = R.live[v]; if (!p?.alive) continue; const [a, b] = ends(v); let hit = false; for (let s = a; s < b && !hit; s += 1.5) { TRACK.at(s, _m); hit = Math.hypot(_p.x - x, _p.z - z) < r; } if (hit) { p.state.zip = 0; w.after(rand(0.02, 0.35), () => { if (p.alive) w.destroy(p, { source: 'chain' }); }); } }
}
const span: PropDef = {
  id: 'coaster_span', name: 'Structurally Optimistic', value: 450, hp: 260, material: 'metal', mass: 2000, fixed: true, variants: SPANS, model: spanModel, colliders: spanCols,
  onSpawn(p, w) { railsOf(w).live[p.variant] = p; },
  onHit(p, h, w) { if (p.state.zip) return; if (h.source === 'blast' && h.damage < 200) h.damage *= 0.6; if (h.damage < p.hp && h.source === 'bullet') w.audio.play('clank', { pos: h.point, gain: 0.5, pitch: 0.7 }); },
  onUpdate(p, _dt, w) { twinkle(p, w); },
  onDestroy(p, h, w) {
    const R = railsOf(w), v = p.variant, [a, b] = ends(v), n = Math.min(4, Math.round((b - a) / 4.5)); R.live[v] = null; w.audio.play('break_metal', { pos: p.center, gain: 1.1, pitch: rand(0.55, 0.75) }); w.audio.play('wood_creak', { pos: p.center, gain: 0.6, pitch: 0.7 });
    for (let i = 0; i < n; i++) { TRACK.at(a + ((i + 0.5) / n) * (b - a), _m); const at = _p.clone(), yaw = Math.atan2(_t.x, _t.z); w.fx.burst(at, 'sparks', 12, 1.4); if (i % 2 === 0) dust(w, at, 8, 1); if (allow(w, 'pk-rail', 7, 1.4)) throwPiece(w, 'pk-rail', at, spare(w, at, v3(h.dir.x * 2 + rand(-1.5, 1.5), rand(0.5, 3), h.dir.z * 2 + rand(-1.5, 1.5))), { yaw, spin: 1.6, life: 7, mass: 50 }); }
    const foot = legs(v)[0]; if (foot && allow(w, 'pk-leg', 4, 1.4)) throwPiece(w, 'pk-leg', foot[0].clone().lerp(foot[1], 0.5), v3(rand(-1, 1), 1.5, rand(-1, 1)), { spin: 1.4, life: 7, mass: 40 });
    // The neighbours were leaning on it. Healthy ones can take that; three in two seconds is enough of a joke for any phone.
    const left = (p.state.zip as number | undefined) ?? 0; for (const k of [-1, 1]) { const q = R.live[(v + k + SPANS) % SPANS]; if (!q?.alive) continue; w.after(rand(0.32, 0.45), () => { if (!q.alive) return; if (left > 0) { q.state.zip = left - 1; w.destroy(q, { source: 'chain', dir: h.dir }); } else w.damage(q, { damage: 95, source: 'chain', point: q.center.clone() }); }); }
    if (allow(w, 'pk-brag-span', 1, 6)) w.bonus(p.center, 'TRACK RECORD', 100); return true;
  },
};

// ───────────────────────── the train ─────────────────────────
const CARS = 5, GAP = 2.05, STOP = TRACK.mark[1]! * 0.98, /** Top of the hill, and where it is let go. */ CREST = TRACK.mark[7]!, FOOT = TRACK.mark[4]!;
const carModel = (i: number) => {
  const s = sc(`car${i}`), c: Surf = ['paint', LIVERY[[1, 0, 2, 3, 4][i]!]!]; // a shopping trolley with ambitions
  s.box(DARK, 0.9, 0.14, 1.5, { p: [0, 0.18, 0] }).rbox(c, 1.02, 0.5, 1.6, 0.14, { p: [0, 0.5, 0] }, 1).box(BLACK, 0.78, 0.1, 1.2, { p: [0, 0.74, -0.05] }); for (const x of [-0.5, 0.5]) { s.box(CHROME, 0.05, 0.07, 1.62, { p: [x, 0.78, 0] }).box(CREAM, 0.03, 0.12, 1.3, { p: [x * 1.045, 0.5, 0] }); for (const z of [-0.5, 0.5]) s.cyl(BLACK, 0.16, 0.16, 0.12, { p: [x * 0.88, 0.1, z] }, 'x', 8); }
  s.rbox(CREAM, 0.7, 0.5, 0.14, 0.05, { p: [0, 0.98, -0.42], r: [-0.15, 0, 0] }, 1).cyl(CHROME, 0.03, 0.03, 0.86, { p: [0, 1.05, 0.28] }, 'x', 6).box(CORAL, 0.6, 0.05, 0.06, { p: [0, 0.94, 0.26] });
  if (!i) s.lathe(CHROME, [[0.5, 0], [0.46, 0.25], [0.3, 0.52], [0, 0.72]], { p: [0, 0.48, 0.76], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.62] }, 12).sphere(WARM, 0.15, { p: [0, 0.66, 1.24] }, 8); if (i === CARS - 1) { for (const x of [-0.3, 0.3]) s.cyl(STEEL, 0.13, 0.17, 0.3, { p: [x, 0.5, -0.92] }, 'z', 8).cyl(HOT, 0.11, 0.11, 0.02, { p: [x, 0.5, -1.07] }, 'z', 8); s.box(c, 0.05, 0.4, 0.4, { p: [0, 1, -0.74], r: [-0.4, 0, 0] }); }
  return s.build();
};
/** The cars are modelled where they stand at the station; everything after that is measured from there. */
export const TRAIN_AT: V3 = [-11, 0, -23.5];
const HOME = Array.from({ length: CARS }, (_, i) => TRACK.at(STOP - i * GAP, new THREE.Matrix4()).clone().premultiply(new THREE.Matrix4().makeTranslation(-TRAIN_AT[0], 0, -TRAIN_AT[2]))), BACK = HOME.map((m) => m.clone().invert());
const LIFT = 0.12;
const train: PropDef = {
  id: 'coaster_train', name: 'The 5:15', value: 1500, hp: 1e5, material: 'metal', mass: 900, fixed: true, counts: false, colliders: [{ k: 'ball', r: 0.02, p: [0, -3, 0] }],
  model: () => { const g = new THREE.Group(); HOME.forEach((m, i) => { const c = carModel(i); m.decompose(c.position, c.quaternion, c.scale); c.position.y += LIFT; g.add(c); }); return g; },
  parts: HOME.map((m, i) => { const p = v3().setFromMatrixPosition(m); return { name: `car${i}`, hp: 120, mult: NIL, ghost: true, value: 500, label: 'ALIGHT HERE', material: 'metal' as const, colliders: [{ k: 'box' as const, half: [0.8, 0.46, 0.52] as const, p: [p.x, p.y + 0.62, p.z] as const }] }; }),
  onSpawn(p, w) { railsOf(w).train = p; const s = p.state; s.s = CREST - 3.6 * 2.1; s.v = 3.6; s.wait = 0; s.off = [] as boolean[]; s.nodes = HOME.map((_, i) => p.object?.getObjectByName(`car${i}`)); s.loop = hum(p, w, 'ride_clatter', 0, 1); p.object?.traverse((o) => { o.castShadow = false; }); place(p, w, true); },
  onHit(_p, h) { return !h.part && h.source !== 'script'; },
  onPart(p, part, _h, w) { const i = +part.slice(3); fly(p, w, i, 1); if ((p.state.off as boolean[]).filter(Boolean).length === CARS) w.destroy(p, { source: 'chain' }); },
  onUpdate(p, dt, w) {
    const s = p.state, R = railsOf(w), broken = gappy(w), k = pep(w); // a hole in the rails and it cannot wait to be on its way
    if (s.wait > 0) { s.wait -= dt * (broken ? 6 : 1) * k; s.v = 0; if (Math.floor(s.wait * 2) !== Math.floor((s.wait + dt) * 2) && s.wait < 1.6) w.audio.play('bell', { pos: p.center, gain: 0.35, pitch: 1.5 }); if (s.wait <= 0) { s.v = 1; w.audio.play('hiss', { pos: p.center, gain: 0.5 }); } }
    else {
      const at = s.s as number, y = TRACK.y(at - GAP * 2); let v: number; if (at < FOOT + 3) v = Math.min(5.5, s.v + 4 * dt); else if (at < CREST + 1.5) v = 3.6; else { v = Math.sqrt(Math.max(5, 2 * 9.8 * (12.2 - y) * 0.86)); v = Math.min(v, Math.sqrt(2 * 7 * Math.max(0, TRACK.len + STOP - at)) + 0.6); } if (at >= CREST + 1.5) v = s.v + clamp(v - s.v, -14 * dt, 9 * dt);
      if (broken && at < CREST) v *= 2.2; s.v = Math.min(v, at < CREST ? 9 : 99); const go = s.v * dt * (at < CREST || k < 1 ? k : 1 + (k - 1) * 0.5); s.s += go;
      if (at > FOOT + 2 && at < CREST && Math.floor(s.s / 0.62) !== Math.floor(at / 0.62)) w.audio.play('clank', { pos: _p.copy(p.center), gain: 0.3, pitch: 1.5 }); if (at < CREST + 4 && s.s >= CREST + 4) w.audio.play('whoosh', { pos: p.center, gain: 0.9, pitch: 0.6 }); if (at < TRACK.mark[10]! && s.s >= TRACK.mark[10]!) w.audio.play('whoosh', { pos: p.center, gain: 1, pitch: 0.8 });
      if (s.s >= TRACK.len + STOP - 0.05) { s.s -= TRACK.len; s.wait = 2.6; }
    }
    let fell = 0; for (let i = 0; i < CARS; i++) { if (s.off[i]) { fell++; continue; } if (!R.live[spanAt(s.s - i * GAP + 0.6)]) { fly(p, w, i, 0); fell++; if (!s.end) { s.end = true; w.audio.play('bell', { pos: p.center, gain: 0.9, pitch: 0.7 }); w.slowmo(0.4, 0.45); w.bonus(p.center.clone(), 'END OF THE LINE', 1200); leave(w, 'train', 2.5, p.center); } } } if (fell === CARS) { w.destroy(p, { source: 'chain' }); return; }
    place(p, w, beat(p, dt)); (s.loop as LoopHandle).set({ pos: p.center, gain: clamp(s.v / 9) * 0.8, pitch: 0.7 + s.v * 0.05 });
  },
  onDestroy(p, _h, w) { (p.state.loop as LoopHandle).stop(); railsOf(w).train = null; return true; },
};
/** Puts the cars on the rails, and what can be shot of them as well when `zones`. */
function place(p: Prop, w: WorldApi, zones: boolean) {
  const s = p.state; let mid = false; for (let i = 0; i < CARS; i++) { const o = (s.nodes as (THREE.Object3D | undefined)[])[i]; if (!o || s.off[i]) continue; TRACK.at(s.s - i * GAP, _m); if (!mid) { mid = true; p.center.copy(_p); } _m.premultiply(_n.makeTranslation(-p.pos.x, -p.pos.y, -p.pos.z)); _m.decompose(o.position, o.quaternion, o.scale); o.position.addScaledVector(_u, LIFT); if (zones) w.pose(p, `car${i}`, _m.multiply(BACK[i]!)); }
}
/** Transformer and fuel, as amusementPark.ts puts them. */
const YARD = [16.2, 13] as const;
/** One car leaves the rails, the way it was going. Where that ends is a matter of arithmetic, so the bang is there on time. */
function fly(p: Prop, w: WorldApi, i: number, shot: number) {
  const s = p.state, o = (s.nodes as (THREE.Object3D | undefined)[])[i]; if (s.off[i] || !o) return; s.off[i] = true; const at = s.s - i * GAP, d = TRACK.dir(at), v = Math.max(3, s.v), from = o.getWorldPosition(v3()), vel = d.clone().multiplyScalar(v).add(v3(rand(-0.7, 0.7), shot ? 4 : 1.2, rand(-0.7, 0.7))); spare(w, from, vel, 3.4);
  const t = airtime(from.y, vel.y, 0.5); if (!shot) for (let k = 0; k < 14 && Math.hypot(from.x + vel.x * t - YARD[0], from.z + vel.z * t - YARD[1]) < 9; k++) { vel.x *= 0.8; vel.z *= 0.8; } /* falls short of the fuse box: the wheel, the shed and the power yard on one bullet is a clearance sale */
  const land = v3(from.x + vel.x * t, 0.5, from.z + vel.z * t); w.debris(o, { vel, spin: v3(rand(-2, 2) - d.z * 1.5, rand(-1, 1), rand(-2, 2) + d.x * 1.5), mass: 45, life: Math.max(4, t + 2.5), trail: 'smoke', keep: true }); w.fx.burst(from, 'sparks', 20, 1.6); w.audio.play('break_metal', { pos: from, gain: 0.8, pitch: 0.9 });
  w.after(t, () => { bang(w, land, 3.5, 220, 10, i === CARS - 1 ? 'confetti' : 'fuel'); dust(w, land, 14); w.audio.play('break_metal', { pos: land, gain: 1, pitch: 0.7 }); if (i === CARS - 1) w.audio.play('party_horn', { pos: land, gain: 0.8, pitch: 0.7 }); });
}

// ───────────────────────── the station ─────────────────────────
const stationModel = () => {
  const s = sc(), A = sc('litA'), B = sc('litB'); s.box(PLANK, 11, 0.16, 1.5, { p: [0, 0.94, 1.3] }).box(PLANK2, 11, 0.86, 0.1, { p: [0, 0.43, 2] }); for (let i = 0; i < 14; i++) s.box(PLANK2, 0.03, 0.02, 1.5, { p: [-5.1 + i * 0.78, 1.03, 1.3] });
  for (const x of [-5.2, -1.8, 1.8, 5.2]) for (const z of [1.9, -1.3]) s.box(CREAM, 0.16, z > 0 ? 3.7 : 4.1, 0.16, { p: [x, z > 0 ? 1.85 : 2.05, z] }); for (let i = 0; i < 12; i++) s.box(i % 2 ? CREAM : CORAL, 0.97, 0.09, 4, { p: [-5.33 + i * 0.97, 3.9, 0.3], r: [0.12, 0, 0] }); for (let i = 0; i < 12; i++) s.cyl(i % 2 ? CREAM : CORAL, 0.48, 0.48, 0.06, { p: [-5.33 + i * 0.97, 3.62, 2.28] }, 'z', 10);
  for (let i = 0; i < 23; i++) bulb(i % 2 ? A : B, WARM, -5.4 + i * 0.49, 3.2, 2.36, 0.07); s.rbox(TEAL, 1.5, 2, 1.2, 0.08, { p: [4.4, 2, 1.2] }, 1).box(['glow', '#ffd98a'], 1.0, 0.7, 0.03, { p: [4.4, 2.3, 1.82] }).cyl(DARK, 0.04, 0.05, 1, { p: [2.9, 1.5, 1.7] }, 'y', 6).sphere(HOT, 0.12, { p: [2.9, 2.04, 1.7] }, 8);
  s.sign('THE DEDUCTIBLE', 6, 0.86, { bg: '#c2263f', fg: '#fff0d2', border: '#ffc42a' }, { p: [-1, 4.6, 1.9] }).box(DARK, 6.1, 0.95, 0.08, { p: [-1, 4.6, 1.84] }); s.sign('WAIT FROM\nTHIS POINT: YES', 1.8, 0.7, HAZARD, { p: [-3.4, 0.46, 2.07] }).sign('YOU MUST BE\nTHIS INSURED', 1.6, 0.7, NIGHT, { p: [0.4, 0.46, 2.07] }); return s.add(A.build()).add(B.build()).build();
};
piece('pk-canopy', () => { const s = sc(); for (let i = 0; i < 6; i++) s.box(i % 2 ? CREAM : CORAL, 0.97, 0.09, 4, { p: [-2.4 + i * 0.97, 0, 0] }); return s.build(); });
const station: PropDef = {
  id: 'coaster_station', name: 'Queue From Here', value: 900, hp: 240, material: 'wood', mass: 1500, fixed: true, burns: true, model: stationModel, colliders: [{ k: 'box', half: [5.5, 0.5, 0.75], p: [0, 0.5, 1.3] }, { k: 'box', half: [5.8, 0.14, 2], p: [0, 3.9, 0.3] }, { k: 'box', half: [0.75, 1, 0.6], p: [4.4, 2, 1.2] }, { k: 'box', half: [3, 0.46, 0.06], p: [-1, 4.6, 1.86] }],
  onUpdate(p, _dt, w) { twinkle(p, w); },
  onDestroy(p, h, w) { const c = p.center.clone(); for (const k of [-1, 1]) throwPiece(w, 'pk-canopy', v3(p.pos.x + k * 2.9, 3.9, p.pos.z + 0.3), v3(h.dir.x * 2 + k * 2, rand(4, 7), h.dir.z * 2 + rand(0, 1)), { spin: 2.5, mass: 30, burning: k > 0 }); w.fx.shatter({ center: c, size: v3(9, 2.6, 2), quat: p.quat, material: 'wood', colors: [0xb57f4c, 0xff4f63, 0xfff0d2], count: 40, power: 1.6 }); w.fx.burst(c, 'paper', 40, 2); w.audio.play('break_wood', { pos: c, gain: 1.2, pitch: 0.7 }); w.bonus(c, 'NO MORE QUEUE', 200); return true; },
};
export const COASTER: PropDef[] = [span, train, station];
