import * as THREE from 'three';
import type { ColliderSpec, HitInfo, LevelBuilder, PropDef, WorldApi } from '../core/types';
import type { PropId } from '../core/catalog';
import { BESIDE, type PropImpl, type World } from '../game/world';
import type { Surf } from '../core/sculpt';
import { clamp, makeRng, rand, smooth, TAU } from '../core/math';
import { mats } from '../core/mats';
import { fling, sc, v3 } from './boom/kit';
import { CITY } from './city-art';
import { FUSED, fuseModel } from './smash/fuse';
import { whiteUv } from './smash/atlas';

/**
 * The three corner buildings downtown, coming down. While they stand they are ordinary scenery in the same few draw calls as ever, plus one invisible prop each that
 * keeps the score. The first shot at one sorts out which triangles are whose; the last one cuts them along the floors into lumps and lets go.
 */
type V3 = [number, number, number];
/** How it goes: over to the side that was hit, one floor on top of another, or in on itself. */ type Way = 'side' | 'stack' | 'fold';
interface Plan { id: string; name: string; line: string; value: number; hp: number; X: number; Z: number; h: number; wall: string; trim: string; way: Way }
const M = 17.5, K = 0.15, UP = 4.55, FLOOR = 3.6, HALF = 6.5;
const PLANS: readonly Plan[] = [
  { id: 'corner_brick', name: 'Vacant Building', line: 'VACANT. NOW MORE SO.', value: 5000, hp: 25000, X: -M, Z: -M, h: 23, wall: '#a5573f', trim: '#d9c7a4', way: 'side' },
  { id: 'corner_tower', name: 'Office Tower', line: 'OPEN PLAN OFFICE', value: 6000, hp: 30000, X: M, Z: M, h: 30.2, wall: '#b9ab8c', trim: '#e0d5bb', way: 'stack' },
  { id: 'corner_shops', name: 'Shops, Closed for Good', line: 'EVERYTHING MUST GO', value: 3000, hp: 12500, X: -M, Z: M, h: 8.6, wall: '#7f8f86', trim: '#d8d2c0', way: 'fold' },
];
/** A nuke within BESIDE of a wall has hit the house. From any further it is half a nuke. */
const FAR_NUKE = 0.5, /** Seconds it stands there afterwards, until the fireball is off the ground and there is something to see. */ UNDER = 2.9, /** What a bullet, or anything as small, is worth against a house. */ SMALL = 0.12;
/** How far the rubble runs past the walls, and how close is too close. */ const SPILL = 1.1, REACH = 3.6;

// ───────────────────────── triangles ─────────────────────────
/** The corners of every triangle that belongs to a building, by mesh: where each starts in the vertex buffer. */
interface Skin { mesh: THREE.Mesh; at: number[]; shown: boolean }
const ATTRS = ['position', 'normal', 'color', 'uv', 'surf'] as const, WIDTH = [3, 3, 3, 2, 4] as const, STRIDE = 15;
/** One material's worth of lumps: loose vertices per lump first, then one mesh. */
class Pile {
  readonly bits: number[][]; mesh: THREE.Mesh | null = null; private rest!: Float32Array; ranges: [number, number][] = [];
  constructor(readonly mat: THREE.Material, readonly n: number, readonly like: THREE.BufferGeometry | null) { this.bits = Array.from({ length: n }, () => []); }
  build(shadow: boolean) {
    const count = this.bits.reduce((a, b) => a + b.length, 0) / STRIDE, g = new THREE.BufferGeometry(); if (!count) return null;
    const out = ATTRS.map((k, i) => { const s = this.like?.attributes[k] as THREE.BufferAttribute | undefined, W = WIDTH[i]!; const T = (s?.array.constructor ?? (k === 'surf' ? Uint8Array : Float32Array)) as Float32ArrayConstructor; return new THREE.BufferAttribute(new T(count * W), W, s?.normalized ?? k === 'surf'); });
    let v = 0; for (const b of this.bits) { const from = v; for (let i = 0; i < b.length; v++) for (let a = 0; a < 5; a++) { const arr = out[a]!.array, W = WIDTH[a]!; for (let q = 0; q < W; q++) arr[v * W + q] = b[i++]!; } this.ranges.push([from, v]); }
    this.bits.length = 0; ATTRS.forEach((k, i) => g.setAttribute(k, out[i]!)); out[0]!.setUsage(THREE.DynamicDrawUsage); this.rest = (out[0]!.array as Float32Array).slice();
    const m = (this.mesh = new THREE.Mesh(g, this.mat)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  /** Lump `c` goes from where it was built to where the matrix says. `e` null: gone. */
  move(c: number, e: ArrayLike<number> | null) {
    const p = this.mesh?.geometry.attributes.position; if (!p) return; const [a, b] = this.ranges[c]!, o = p.array as Float32Array, r = this.rest; if (!e) { o.fill(0, a * 3, b * 3); return; }
    for (let i = a * 3; i < b * 3; i += 3) { const x = r[i]!, y = r[i + 1]!, z = r[i + 2]!; o[i] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!; o[i + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!; o[i + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!; }
  }
  flush() { if (this.mesh) this.mesh.geometry.attributes.position!.needsUpdate = true; }
}
const _c = new THREE.Color(), rgb = (hex: string, k = 1): V3 => { _c.set(hex).multiplyScalar(k); return [_c.r, _c.g, _c.b]; };
let plain: number[] | null = null; const tail = () => (plain ??= [...whiteUv(), (mats.matte as THREE.MeshStandardMaterial).roughness * 255, (mats.matte as THREE.MeshStandardMaterial).metalness * 255, 0, 0]);
/** Corners in space, one flat colour, no texture. */
function flat(out: number[], pts: readonly V3[], n: V3, c: V3) { const t = tail(); for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0]!, pts[i]!, pts[i + 1]!]) out.push(...p, ...n, ...c, ...t); }
const SIDES: readonly (readonly [V3, V3, V3])[] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
function block(out: number[], x: number, y: number, z: number, a: number, b: number, c: number, col: V3, q?: THREE.Quaternion) {
  const h = [a, b, c], p = new THREE.Vector3(); for (const [n, u, v] of SIDES) for (const s of [1, -1]) {
    const at = (i: number, j: number): V3 => { p.set((n[0] * s + u[0] * i + v[0] * j) * h[0]!, (n[1] * s + u[1] * i + v[1] * j) * h[1]!, (n[2] * s + u[2] * i + v[2] * j) * h[2]!); if (q) p.applyQuaternion(q); return [p.x + x, p.y + y, p.z + z]; };
    const N = p.set(n[0] * s, n[1] * s, n[2] * s); if (q) N.applyQuaternion(q); const m: V3 = [N.x, N.y, N.z]; flat(out, s > 0 ? [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)] : [at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)], m, col);
  }
}

// ───────────────────────── rubble ─────────────────────────
interface Heap { o: THREE.Object3D; solids: ColliderSpec[] }
/** What is left: three shallow steps of broken floor, plates lying across the steps, stumps of wall. Whatever a boot could catch on is in both lists. */
function heap(p: Plan, side: readonly [number, number], shut: boolean): Heap {
  const r = makeRng(Math.round(p.X * 7 + p.Z * 13 + p.h)), R = (a: number, b: number) => a + r() * (b - a), s = sc(), solids: ColliderSpec[] = [], tone = (hex: string, k = 0.12): Surf => ['matte', _c.set(hex).multiplyScalar(1 + R(-k, k)).getHex()];
  const put = (c: Surf, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, solid = true) => { const at: V3 = [p.X + x, K + y, p.Z + z]; s.box(c, w, h, d, { p: at, r: [rx, ry, rz] }); if (solid) solids.push({ k: 'box', half: [w / 2, h / 2, d / 2], p: at, rx, ry, rz }); };
  const DUST = '#8f877b', CONC = '#a09a8f', E = HALF + SPILL, any = () => (r() < 0.4 ? tone(p.wall, 0.2) : r() < 0.5 ? tone(CONC) : tone(DUST));
  put(tone(DUST, 0.03), E * 2 - 0.9, 0.5, E * 2 - 0.9, 0, -0.03, 0); // nothing under here but more of it
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const rim = i % 5 === 0 || j % 5 === 0, q = (E * 2 - 0.6) / 6; if (rim && r() < 0.16) continue; const h = rim ? R(0.24, 0.37) : R(0.32, 0.4), w = q * R(0.86, 1.02); put(any(), w, h + 0.3, q * R(0.86, 1.02), (i - 2.5) * q, h / 2 - 0.15, (j - 2.5) * q, R(-0.16, 0.16)); }
  const top = p.way === 'stack' ? 0.4 : p.way === 'side' ? 0.34 : 0.22; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) put(any(), 2.5 * R(0.9, 1.04), 0.6, 2.5 * R(0.9, 1.04), (i - 1.5) * 2.45 + side[0] * 0.4, R(0.38, 0.5), (j - 1.5) * 2.45 + side[1] * 0.4, R(-0.18, 0.18));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) put(any(), 2.9 * R(0.9, 1), 0.6, 2.9 * R(0.9, 1), (i - 0.5) * 2.7 + side[0], 0.42 + top + R(0, 0.1), (j - 0.5) * 2.7 + side[1], R(-0.25, 0.25));
  // the top of the pile, and whole pieces of wall that came to rest against it
  put(tone(CONC), 3.1, 0.6, 2.7, side[0] * 1.3 + 0.2, 0.84 + top, side[1] * 1.3 - 0.1, 0.35); for (let i = 0, n = p.way === 'fold' ? 3 : 5; i < n; i++) { const a = (i / n) * TAU + R(0.1, 0.7), d = R(2.7, 3.6), ry = a + R(-0.4, 0.4), lean = -R(0.5, 0.85), l = R(1.9, 2.6), w = R(2, 3); put(tone(p.wall, 0.08), w, 0.3, l, Math.sin(a) * d, 0.62 + top + l * 0.18, Math.cos(a) * d, ry, -lean); }
  // floors, more or less flat again: from one step down to the next
  for (let i = 0, n = p.way === 'stack' ? 9 : 7; i < n; i++) { const a = (i / n) * TAU + R(-0.2, 0.2), d = i % 2 ? 5 : 3.1, len = R(2.4, 3.4), ry = a + R(-0.25, 0.25); put(r() < 0.6 ? tone(CONC) : tone(p.wall, 0.15), R(1.7, 2.7), 0.2, len, Math.sin(a) * d + side[0] * 0.4, i % 2 ? 0.56 : 0.86 + top * 0.3, Math.cos(a) * d + side[1] * 0.4, ry, R(0.13, 0.2)); }
  // stumps: a corner each, three steps down, and the side it fell to has none
  for (const a of [-1, 1]) for (const b of [-1, 1]) { if (a * side[0] + b * side[1] > 0.9 && p.way !== 'fold') continue; const c = tone(p.wall, 0.06), H = R(0.98, 1.14); put(c, 0.5, H, 0.5, a * 6.25, H / 2, b * 6.25); for (const [i, h, l] of [[0, 0.93, 1.15], [1, 0.7, 0.95], [2, 0.5, 0.7]] as const) { const at = 0.3 + [0.5, 1.5, 2.3][i]!; const hh = h * R(0.9, 1.05); put(c, l, hh, 0.4, a * (6.2 - at), hh / 2, b * 6.28); put(c, 0.4, hh * 0.96, l, a * 6.28, hh * 0.48, b * (6.2 - at)); } put(tone(p.trim, 0.05), 0.6, 0.12, 0.6, a * 6.25, H + 0.05, b * 6.25, R(-0.2, 0.2)); }
  // a few long things, flat on their backs
  for (let i = 0, n = p.way === 'stack' ? 8 : 4; i < n; i++) { const a = R(0, TAU), d = R(2, 5.4); put(p.way === 'stack' ? tone(p.trim, 0.05) : ['gunmetal', '#2b2f33'], 0.26, 0.18, R(2.4, 4), Math.sin(a) * d, d > 4 ? 0.5 : 0.95 + top * 0.5, Math.cos(a) * d, R(0, TAU), R(-0.09, 0.09)); }
  for (let i = 0; i < 200; i++) { const a = R(0, TAU), d = Math.sqrt(r()) * (E + 0.5), x = Math.sin(a) * d, z = Math.cos(a) * d, o = Math.max(Math.abs(x), Math.abs(z)), k = R(0.12, 0.3); put(any(), k * 1.6, k * 0.7, k, x, (o > E - 0.3 ? 0 : o > 5 ? 0.36 : o > 3 ? 0.78 : 0.76 + top) + k * 0.2, z, R(0, 3), R(-0.4, 0.4), R(-0.4, 0.4), false); }
  const o = new THREE.Group(); if (shut) { const x = -Math.sign(p.X) * 6.9, z = -Math.sign(p.Z) * 5; s.box(['wood', '#8f6638'], 0.07, 1.5, 0.07, { p: [p.X + x, K + 0.75, p.Z + z - 0.05], r: [0, 0, 0.06] }).sign('CLOSED', 1.1, 0.4, { bg: '#f4efe2', fg: '#b0202c', border: '#b0202c' }, { p: [p.X + x - Math.sign(p.X) * 0.05, K + 1.35, p.Z + z - Math.sign(p.Z) * 0.05], r: [0, Math.atan2(-p.X, -p.Z), 0.09] }); }
  o.add(fuseModel(s.build())); return { o, solids };
}

// ───────────────────────── one building ─────────────────────────
interface Lump { i: number; j: number; k: number; c: THREE.Vector3; h: number; ax: THREE.Vector3; w: number; out: THREE.Vector3; gone: boolean; p: number }
interface Column { t0: number; s: number; v: number; hold: number; low: number }
const HOLES = 44, HOLE = 480 /* vertices, whole triangles */, _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), _s = new THREE.Vector3();
class Block {
  readonly box: THREE.Box3; prop!: PropImpl; phase: 'up' | 'going' | 'falling' | 'down' = 'up'; private skins: Skin[] | null = null; private wounds: THREE.Mesh | null = null; private slots: { at: THREE.Vector3; r: number; n: THREE.Vector3 }[] = []; private stage = 0; private soaked = 0; private groan = 0; private leak = 0; private t = 0; private wait = 1.1;
  private piles: Pile[] = []; private job: Generator<void> | null = null; private lumps: Lump[] = []; private cols: Column[] = []; private heap: Heap | null = null; private side: [number, number] = [0, 1]; private lvl = 1; private riders: { o: THREE.Object3D; p?: PropImpl; y: number }[] = []; private struck = false; private hurt = false; private floors: number; private rows: number; private lit = 0; private far: number;
  /** Seconds since it let go, and the height of its highest floor. For the tests. */ get fell() { return this.t; }
  constructor(readonly plan: Plan, private w: World, private all: Block[]) {
    const { X, Z, h } = plan; this.box = new THREE.Box3(v3(X - HALF, K, Z - HALF), v3(X + HALF, K + h, Z + HALF)); this.floors = Math.max(2, Math.round((h + K - UP) / FLOOR) + 1); this.rows = 3; this.far = h;
    this.prop = w.spawn(plan.id as PropId, [X, K, Z], { state: { block: this } }) as PropImpl; w.claim(this.prop, this.box);
  }
  /** Is this over, or beside, what used to be a building? */ over(x: number, z: number, r: number) { return Math.abs(x - this.plan.X) < HALF + r && Math.abs(z - this.plan.Z) < HALF + r; }

  // ── whose is it ──
  /** Every triangle of the scenery that is this building or grows on it. Once, a few milliseconds, at the first shot. */
  private sort() {
    if (this.skins) return this.skins; const l: Skin[] = (this.skins = []), { X, Z } = this.plan, bb = new THREE.Box3(), mine = this.box.clone().expandByScalar(1.4), seen = new Set<unknown>(); mine.min.y = 0.4; mine.max.y += 9;
    const props = new Set<THREE.Object3D>(); for (const p of this.w.props.values()) if (p.object) props.add(p.object);
    const walk = (o: THREE.Object3D, shown: boolean) => {
      if (props.has(o) || o === this.wounds) return; shown &&= o.visible; const m = o as THREE.Mesh;
      if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !seen.has(m.geometry)) {
        const g = m.geometry, p = g.attributes.position as THREE.BufferAttribute; g.boundingBox ?? g.computeBoundingBox(); m.updateWorldMatrix(true, false); const e = m.matrixWorld;
        if (!(m.material as THREE.ShaderMaterial).isShaderMaterial && e.elements[0] === 1 && e.elements[5] === 1 && !e.elements[12] && !e.elements[13] && !e.elements[14] && mine.intersectsBox(bb.copy(g.boundingBox!))) {
          seen.add(g); const a = p.array, ix = g.index?.array, n = ix ? ix.length : p.count, at: number[] = [];
          for (let i = 0; i < n; i += 3) { const u = (ix ? ix[i]! : i) * 3, v = (ix ? ix[i + 1]! : i + 1) * 3, q = (ix ? ix[i + 2]! : i + 2) * 3, y = Math.max(a[u + 1]!, a[v + 1]!, a[q + 1]!); if (y < 0.3 || Math.abs((a[u]! + a[v]! + a[q]!) / 3 - X) > HALF + 1.3 || Math.abs((a[u + 2]! + a[v + 2]! + a[q + 2]!) / 3 - Z) > HALF + 1.3) continue; at.push(i); }
          if (at.length) l.push({ mesh: m, at, shown });
        }
      }
      for (const c of o.children) walk(c, shown);
    };
    for (const o of this.w.scene.children) walk(o, true); return l;
  }
  /** Triangles nobody needs any more, folded away where they are. */
  private blank(want?: (x: number, y: number, z: number, size: number) => boolean) {
    for (const s of this.sort()) {
      const g = s.mesh.geometry, p = g.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array, ix = g.index?.array; let lo = -1, hi = -1, any = false; const cut = () => { if (lo >= 0) p.addUpdateRange(lo, hi - lo); };
      for (const i of s.at) {
        const c = [0, 1, 2].map((k) => (ix ? ix[i + k]! : i + k) * 3) as V3; if (want) { const [u, v, q] = c; if (!want((a[u]! + a[v]! + a[q]!) / 3, (a[u + 1]! + a[v + 1]! + a[q + 1]!) / 3, (a[u + 2]! + a[v + 2]! + a[q + 2]!) / 3, Math.max(Math.abs(a[u]! - a[v]!), Math.abs(a[u]! - a[q]!), Math.abs(a[u + 1]! - a[v + 1]!), Math.abs(a[u + 1]! - a[q + 1]!), Math.abs(a[u + 2]! - a[v + 2]!), Math.abs(a[u + 2]! - a[q + 2]!)))) continue; }
        if (ix) { for (const u of c) a[u] = a[c[0]]!, a[u + 1] = a[c[0] + 1]!, a[u + 2] = a[c[0] + 2]!; } else a.fill(0, c[0], c[0] + 9);
        const from = Math.min(...c), to = Math.max(...c) + 3; any = true; if (lo >= 0 && from - hi < 3000 && from >= lo) hi = Math.max(hi, to); else { cut(); lo = from; hi = to; }
      }
      cut(); if (any) p.needsUpdate = true;
    }
  }

  // ── being shot at ──
  hit(h: HitInfo): boolean {
    if (this.phase !== 'up') return true; if (h.source === 'script') return false; if (h.foe || h.source === 'fire' || h.source === 'impact' || !(h.damage > 0)) return true;
    const { w, prop, plan } = this, nuke = h.source === 'blast' && !!h.incendiary && h.damage > 2000, blast = h.source === 'blast' || !!h.shell;
    if (nuke && this.box.distanceToPoint(h.point) < BESIDE) { this.face(h.point); this.wait = UNDER; const on = this.stage; this.stage = 3; this.wound(h.point, 2.1); w.destroy(prop, h); for (let i = on; i < 3; i++) w.after(0.18 + (i - on) * 0.5, () => { if (this.phase === 'going') this.worse(i + 1); }); return true; }
    const n = h.damage * (nuke ? FAR_NUKE : !blast ? SMALL : SMALL + (1 - SMALL) * smooth((h.damage - 150) / 450)); prop.hp -= n; this.face(h.point);
    if (h.source === 'blast' && !nuke && n > 250) this.wound(h.point, 0.55 + Math.min(1, n / 900) * 0.6); else if (!blast && (this.soaked += n) > 330) { this.soaked = 0; this.wound(h.point, 0.42); }
    if (prop.hp <= 0) { w.destroy(prop, h); return true; }
    while (this.stage < 3 && prop.hp < plan.hp * (0.75 - this.stage * 0.25)) this.worse(++this.stage); return true;
  }
  /** It goes the way it was hit. */
  private face(p: THREE.Vector3) { const x = p.x - this.plan.X, z = p.z - this.plan.Z; this.side = Math.abs(x) > Math.abs(z) ? [Math.sign(x) || 1, 0] : [0, Math.sign(z) || 1]; if (Math.abs(Math.abs(x) - Math.abs(z)) < 1.6) this.side = [Math.sign(x) * 0.707, Math.sign(z) * 0.707]; this.lvl = clamp(Math.floor((p.y - UP) / FLOOR) + 1, 0, Math.floor((this.floors - 1) / 2)); }
  /** The nearest bit of outside wall, and which way that faces. Null under the first floor, which is all shop windows. */
  private wall(p: THREE.Vector3): { at: THREE.Vector3; n: THREE.Vector3 } | null {
    const { X, Z, h } = this.plan, x = p.x - X, z = p.z - Z, y = p.y - K - h; if (y > 0 && y > Math.max(Math.abs(x), Math.abs(z)) - HALF) return { at: v3(X + clamp(x, -5, 5), K + h + 0.09, Z + clamp(z, -5, 5)), n: v3(0, 1, 0) };
    if (p.y < 3) return null; const ax = Math.abs(x) > Math.abs(z), Y = clamp(p.y, UP + 0.9, K + h - 1.1); return ax ? { at: v3(X + Math.sign(x) * (HALF + 0.045), Y, Z + clamp(z, -5.5, 5.5)), n: v3(Math.sign(x), 0, 0) } : { at: v3(X + clamp(x, -5.5, 5.5), Y, Z + Math.sign(z) * (HALF + 0.045)), n: v3(0, 0, Math.sign(z)) };
  }
  private patch() {
    if (this.wounds) return this.wounds; const g = new THREE.BufferGeometry(), N = (HOLES + 12) * HOLE, u = tail(), uv = new Float32Array(N * 2), sf = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { uv[i * 2] = u[0]!; uv[i * 2 + 1] = u[1]!; sf[i * 4] = u[2]!; }
    for (const [k, a, n, b] of [['position', new Float32Array(N * 3), 3], ['normal', new Float32Array(N * 3), 3], ['color', new Float32Array(N * 3), 3], ['uv', uv, 2], ['surf', sf, 4, true]] as const) g.setAttribute(k, new THREE.BufferAttribute(a, n, !!b)); g.boundingSphere = new THREE.Sphere(this.box.getCenter(v3()), 25); g.boundingBox = this.box.clone(); g.setDrawRange(0, 0);
    this.wounds = new THREE.Mesh(g, FUSED); this.wounds.receiveShadow = true; this.w.statics(this.wounds, []); this.w.own(g); return this.wounds;
  }
  private write(slot: number, d: number[]) {
    const g = this.patch().geometry, at = slot * HOLE; d.length = Math.min(d.length, HOLE * STRIDE); for (const [k, o] of [['position', 0], ['normal', 3], ['color', 6]] as const) { const b = g.attributes[k] as THREE.BufferAttribute, a = b.array as Float32Array; a.fill(0, at * 3, (at + HOLE) * 3); for (let i = 0, q = at * 3; i < d.length; i += STRIDE) for (let j = 0; j < 3; j++) a[q++] = d[i + o + j]!; b.addUpdateRange(at * 3, HOLE * 3); b.needsUpdate = true; }
    g.setDrawRange(0, Math.max(g.drawRange.count, at + HOLE));
  }
  /** A hole with nothing in it, a burnt edge, bricks that have not decided yet. */
  private wound(p: THREE.Vector3, r: number, quiet = false) {
    const f = this.wall(p), { w, plan } = this; if (!f) { this.crumbs(p, 5); return; } const old = this.slots.findIndex((s) => s.n.dot(f.n) > 0.9 && s.at.distanceTo(f.at) < Math.max(0.75, s.r * 0.75)); let i = old;
    if (old >= 0) { const s = this.slots[old]!; if (s.r > 2.1) { this.crumbs(f.at, 5); return; } r = Math.min(2.2, s.r + r * 0.35); f.at.lerp(s.at, 0.6); } else if (this.slots.length < HOLES) i = this.slots.length; else i = Math.floor(rand(HOLES)); this.slots[i] = { at: f.at, r, n: f.n };
    const U = Math.abs(f.n.y) > 0.5 ? v3(1, 0, 0) : v3(f.n.z, 0, -f.n.x), V = v3().crossVectors(f.n, U), d: number[] = [], N: V3 = [f.n.x, f.n.y, f.n.z], at = (a: number, k: number, o = 0): V3 => { const x = Math.cos(a) * k, y = Math.sin(a) * k; return [f.at.x + U.x * x + V.x * y + f.n.x * o, f.at.y + U.y * x + V.y * y + f.n.y * o, f.at.z + U.z * x + V.z * y + f.n.z * o]; };
    const n = 19, ang = Array.from({ length: n }, (_, k) => ((k + rand(-0.35, 0.35)) / n) * TAU), rad = ang.map((_, k) => r * (k % 2 ? rand(0.66, 0.95) : rand(0.85, 1.12))), ring = (k: number, o: number, c: V3, j = 0.05) => { const l = ang.map((a, q) => at(a, rad[q]! * k * rand(1 - j, 1 + j), o)), m = at(0, 0, o); for (let q = 0; q < n; q++) flat(d, [m, l[q]!, l[(q + 1) % n]!], N, c); };
    ring(1.5, 0, rgb(plan.wall, 0.5), 0.2); ring(1.24, 0.006, rgb(plan.wall, 0.24), 0.12); ring(1.02, 0.012, rgb(plan.way === 'side' ? '#8a5442' : '#a39b8e', 0.8)); ring(0.88, 0.018, rgb('#2c2520')); ring(0.74, 0.024, rgb('#0b0908'), 0.08);
    if (r > 0.7) { const a = at(0, 0, 0.05), l = r * 0.62; block(d, a[0], a[1] - r * 0.1, a[2], Math.abs(U.x) * l + 0.03, Math.abs(U.y) * l + 0.07, Math.abs(U.z) * l + 0.03, rgb('#6d675e')); } // the edge of a floor
    for (let k = 0; k < 5; k++) { const a = rand(TAU), q = at(a, r * rand(0.85, 1.12), 0.06), b = rand(0.07, 0.16) * (0.6 + r * 0.5); block(d, q[0], q[1], q[2], b * 1.5, b, b, rgb(k % 2 ? plan.wall : '#8d857a', rand(0.7, 1.05)), _q.setFromEuler(new THREE.Euler(rand(-0.6, 0.6), rand(3), rand(-0.6, 0.6)))); }
    this.write(i, d); const c = f.at, R2 = (r * 1.05) ** 2; this.blank((x, y, z, s) => s < 2.6 && (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 < R2);
    for (const q of w.near(c, r + 0.4)) if (q.def.fixed && !q.def.bot && q !== this.prop && q.def.hp < 60 && q.center.distanceTo(c) < r + 0.7) w.destroy(q, { source: 'chain', point: c.clone(), dir: f.n.clone() });
    if (!quiet) this.crumbs(c.clone().addScaledVector(f.n, 0.3), 4 + Math.round(r * 4));
  }
  /** Bits of it, falling down the front. */
  private crumbs(p: THREE.Vector3, n: number) {
    const { w, plan } = this; w.fx.shatter({ center: p.clone(), size: v3(0.9, 0.9, 0.9), material: 'concrete', colors: [_c.set(plan.wall).getHex(), 0x8d857a, 0x5f5850], count: n + 4, power: 0.8 }); w.fx.smoke(p, v3(rand(-0.4, 0.4), -0.6, rand(-0.4, 0.4)), 1.5, 0x9a9084, 1.8);
    const o = v3(p.x - plan.X, 0, p.z - plan.Z).normalize(); if (n > 6) for (let i = 0; i < 2; i++) this.lob(p, v3(o.x * rand(1, 3.5) + rand(-1, 1), rand(0, 2), o.z * rand(1, 3.5) + rand(-1, 1)), 6);
  }
  private lob(p: THREE.Vector3, v: THREE.Vector3, life: number) { const { plan, w } = this, k = Math.floor(rand(3)); fling(w, `${plan.id}${k}`, () => sc().box(['matte', plan.wall], [0.9, 0.6, 0.42][k]!, [0.35, 0.4, 0.3][k]!, 0.3, { r: [0.1, 0.2, 0] }).box(['matte', '#8d857a'], 0.4, 0.22, 0.4, { p: [0.1, 0.1, 0.1], r: [0.4, 0, 0.3] }).build(), p.clone(), v, { mass: 40, life }); }
  /** Three quarters, half, a quarter: it says so itself. */
  private worse(n: number) {
    const { w, plan } = this, r = () => rand(-5, 5); w.audio.play('groan', { pos: v3(plan.X, 5, plan.Z), gain: 0.7 + n * 0.2, pitch: 1.15 - n * 0.13 }); w.shake(0.12 + n * 0.1); this.groan = 0;
    for (let k = 0; k < 4; k++) { const f = this.wall(k < 2 ? v3(plan.X + (k ? -1 : 1) * 9, rand(UP + 2, plan.h - 1), plan.Z + r()) : v3(plan.X + r(), rand(UP + 2, plan.h - 1), plan.Z + (k > 2 ? -1 : 1) * 9))!; this.crack(HOLES + (n - 1) * 4 + k, f.at, f.n, Math.min(plan.h * 0.5, 3 + n * 2.2)); if (k < n) w.after(0.1 + k * 0.22, () => { if (this.phase === 'up' || this.phase === 'going') this.wound(f.at.clone().add(v3(f.n.z * 2, rand(-1, 1), f.n.x * 2)), rand(0.7, 0.9) + n * 0.15); }); }
  }
  private crack(slot: number, c: THREE.Vector3, n: THREE.Vector3, len: number) {
    const d: number[] = [], N: V3 = [n.x, n.y, n.z], { X, Z, h } = this.plan, u = v3(n.z, 0, -n.x), P = (a: number, y: number): V3 => { const p = c.clone().addScaledVector(u, a); if (n.x) p.z = clamp(p.z, Z - 6.4, Z + 6.4); else p.x = clamp(p.x, X - 6.4, X + 6.4); return [p.x - n.x * 0.012, clamp(y, UP + 0.1, K + h - 0.6), p.z - n.z * 0.012]; };
    for (const way of [1, -1]) { let a = 0, y = c.y, wd = 0.13; for (let i = 0; i < 9; i++) { const b = a + rand(-0.75, 0.75), z = y + (way * len) / 9 * rand(0.7, 1.3), e = i === 8 ? 0.01 : wd * rand(0.6, 0.95), q = [P(a - wd, y), P(a + wd, y), P(b + e, z), P(b - e, z)]; flat(d, way > 0 ? q : q.reverse(), N, rgb('#17120f')); if (i % 3 === 1) { const f = b + rand(-1.3, 1.3), k = [P(a, y), P(a, y + 0.14), P(f, z)]; flat(d, k, N, rgb('#17120f')); flat(d, k.reverse(), N, rgb('#17120f')); } a = b; y = z; wd = e; } } this.write(slot, d);
  }

  // ── cutting it up ──
  private *cut(): Generator<void> {
    const { X, Z, h } = this.plan, n = this.floors, R = this.rows, W = (HALF * 2) / R, idx = (x: number, y: number, z: number) => { const i = clamp(Math.floor((x - X + HALF) / W), 0, R - 1), j = clamp(Math.floor((z - Z + HALF) / W), 0, R - 1), k = y < UP ? 0 : clamp(Math.floor((y - UP) / FLOOR) + 1, 0, n - 1); return (k * R + j) * R + i; };
    for (let k = 0; k < n; k++) for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const y0 = k ? UP + (k - 1) * FLOOR : K, y1 = k === n - 1 ? K + h : UP + k * FLOOR; this.lumps.push({ i, j, k, h: y1 - y0, c: v3(X + (i - (R - 1) / 2) * W, (y0 + y1) / 2, Z + (j - (R - 1) / 2) * W), ax: v3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize(), w: rand(0.3, 1), out: v3(i - (R - 1) / 2, 0, j - (R - 1) / 2), gone: false, p: 0 }); }
    const all = n * R * R, pile = (mat: THREE.Material, like: THREE.BufferGeometry | null) => { let p = this.piles.find((q) => q.mat === mat); if (!p) this.piles.push((p = new Pile(mat, all, like))); return p; };
    // what was inside: floors, and the dark
    const body = pile(FUSED, null), room = rgb('#3a332d'), slab = rgb('#8f887c'), brick = rgb(this.plan.wall, 0.55);
    for (let c = 0; c < all; c++) { const l = this.lumps[c]!, b = body.bits[c]!, sx = l.k ? HALF - 0.1 : 5.1, x0 = Math.max(X - sx, l.c.x - W / 2), x1 = Math.min(X + sx, l.c.x + W / 2), z0 = Math.max(Z - sx, l.c.z - W / 2), z1 = Math.min(Z + sx, l.c.z + W / 2), y = l.c.y + l.h / 2; block(b, (x0 + x1) / 2, y - 0.2, (z0 + z1) / 2, (x1 - x0) / 2, 0.17, (z1 - z0) / 2, slab); block(b, (x0 + x1) / 2, l.c.y - 0.2, (z0 + z1) / 2, (x1 - x0) / 2 - 0.25, l.h / 2 - 0.2, (z1 - z0) / 2 - 0.25, l.w > 0.6 ? room : brick); if (!(c & 7)) yield; }
    // Big ones are cut along the seams, small ones go with whatever they are on.
    const planes: [number, number][] = []; for (let q = 1; q < R; q++) planes.push([0, X - HALF + q * W], [2, Z - HALF + q * W]); for (let q = 0; q < n - 1; q++) planes.push([1, UP + q * FLOOR]);
    const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t); let spent = 0;
    for (const s of this.sort()) {
      const mat = s.mesh.material as THREE.Material; if (!s.shown || (mat !== FUSED && mat !== CITY)) continue; const g = s.mesh.geometry, at = ATTRS.map((k) => g.attributes[k] as THREE.BufferAttribute | undefined); if (at.some((a) => !a)) continue; if (mat === FUSED && !s.mesh.castShadow && s.at.length === 0) continue;
      const to = pile(mat, mat === FUSED ? null : g), ix = g.index?.array, P = at[0]!.array, scale = at.map((a, q) => (q === 2 && a!.normalized && mat === FUSED ? 1 / 255 : 1)), read = (i: number) => { const v = ix ? ix[i]! : i, o: number[] = new Array(STRIDE); let k = 0; for (let q = 0; q < 5; q++) { const a = at[q]!, m = a.itemSize; for (let e = 0; e < WIDTH[q]!; e++) o[k++] = e < m ? (a.array[v * m + e]! as number) * scale[q]! : 0; } return o; };
      for (const i of s.at) {
        const o = (ix ? ix[i]! : i) * 3, e = (ix ? ix[i + 1]! : i + 1) * 3; if (P[o] === P[e] && P[o + 1] === P[e + 1] && P[o + 2] === P[e + 2]) continue; let parts: number[][][] = [[read(i), read(i + 1), read(i + 2)]];
        const big = [0, 1, 2].some((a) => { const [p, q, r] = parts[0]!; return Math.max(p![a]!, q![a]!, r![a]!) - Math.min(p![a]!, q![a]!, r![a]!) > 1.6; });
        if (big) for (const [a, d] of planes) { const next: number[][][] = []; for (const poly of parts) { const lo = Math.min(...poly.map((v) => v[a]!)), hi = Math.max(...poly.map((v) => v[a]!)); if (hi - lo < 0.5 || lo > d - 0.02 || hi < d + 0.02) { next.push(poly); continue; } const A: number[][] = [], B: number[][] = []; poly.forEach((v, k) => { const u = poly[(k + 1) % poly.length]!, x = v[a]! - d, y = u[a]! - d; (x <= 0 ? A : B).push(v); if (x * y < 0) { const m = mix(v, u, x / (x - y)); A.push(m); B.push(m); } }); if (A.length > 2) next.push(A); if (B.length > 2) next.push(B); } parts = next; }
        for (const poly of parts) { let x = 0, y = 0, z = 0; for (const v of poly) { x += v[0]!; y += v[1]!; z += v[2]!; } const q = poly.length, out = to.bits[idx(x / q, y / q, z / q)]!; for (let k = 1; k < q - 1; k++) { for (const v of [poly[0]!, poly[k]!, poly[k + 1]!]) for (let m = 0; m < STRIDE; m++) out.push(v[m]!); } }
        if (++spent % 160 === 0) yield;
      }
    }
    yield; this.heap = heap(this.plan, this.side, !this.all.some((b) => b !== this && b.phase !== 'up')); this.heap.o.visible = false;
  }

  // ── going ──
  /** The bill has been paid already (World.wreck). Glass and stock first, then a second of second thoughts. */
  go(h: HitInfo) {
    if (this.phase !== 'up') return; const { w, plan } = this, c = v3(plan.X, 3, plan.Z); this.phase = 'going'; this.t = 0; this.face(h.point); this.job = this.cut(); w.bury((x, z) => this.over(x, z, 1.3), h.build, h.foe); w.audio.play('groan', { pos: c, gain: 1.3, pitch: 0.75 }); w.shake(0.5);
    const at = h.point.clone(), mine: PropImpl[] = [], b = this.box; for (const p of w.props.values()) if (!p.def.bot && p !== this.prop && (this.over(p.center.x, p.center.z, SPILL - 0.1) || (plan.Z > 0 && (p.def.id as string) === 'city_banner'))) mine.push(p);
    for (const p of mine) { if (p.pos.y > b.max.y - 0.4) { this.riders.push({ o: p.object ?? new THREE.Group(), p, y: p.pos.y }); continue; } const d = p.center.distanceTo(at); w.after(clamp(d / 26 + rand(0.25), 0.03, this.wait + 0.35), () => this.take(p)); }
    // whatever else somebody has stood on the roof
    for (const o of w.scene.children) if (!mine.some((p) => p.object === o) && this.over(o.position.x, o.position.z, -0.5) && o.position.y > plan.h - 1 && o.position.y < plan.h + 2 && o.children.length) this.riders.push({ o, y: o.position.y });
    w.after(this.wait + 1.9, () => w.bonus(v3(plan.X, 6, plan.Z).addScaledVector(v3(this.side[0], 0, this.side[1]), 7), plan.line, 500));
  }
  private take(p: PropImpl) { if (p.alive) this.w.destroy(p, { source: 'chain', point: p.center.clone().add(v3(0, 1, 0)), dir: v3(rand(-0.4, 0.4), -1, rand(-0.4, 0.4)) }); }
  tick(dt: number) {
    if (this.phase === 'up') { if (this.stage) this.ache(dt); return; } if (this.phase === 'down') return; this.t += dt;
    if (this.job) { const t0 = performance.now(), late = this.phase === 'going' && this.t >= this.wait; while (late || performance.now() - t0 < 2.4) if (this.job.next().done) { this.job = null; break; } }
    this.clear(dt); if (this.phase === 'going') { this.lean(dt); if (this.t >= this.wait) this.let(); } else this.fall(dt);
  }
  /** Between shots: dust out of the cracks, a complaint now and then. */
  private ache(dt: number) {
    const { w, plan, stage: n } = this; if ((this.leak -= dt) < 0 && this.slots.length) { this.leak = rand(0.7, 1.6) / n; const s = this.slots[Math.floor(rand(this.slots.length))]!; w.fx.smoke(s.at, v3(s.n.x * 0.5, -0.5, s.n.z * 0.5), 0.6 + n * 0.25, 0x9a9084, 2); if (rand(1) < 0.3) w.fx.burst(s.at, 'dust', 6, 0.6); }
    if ((this.groan += dt) > 9 - n * 2) { this.groan = rand(2); w.audio.play('groan', { pos: v3(plan.X, 5, plan.Z), gain: 0.25 + n * 0.12, pitch: rand(0.9, 1.2) }); }
  }
  private lean(dt: number) {
    const { w, plan } = this, k = this.t / this.wait; if ((this.lit -= dt) > 0) return; this.lit = 0.09; w.shake(0.05 + k * 0.1); const a = rand(TAU), f = this.wall(v3(plan.X + Math.sin(a) * 12, rand(UP + 1, plan.h), plan.Z + Math.cos(a) * 12))!; w.fx.smoke(f.at, v3(f.n.x * 1.4, -0.8, f.n.z * 1.4), rand(1.2, 2.2), 0x9a9084, 2.2); if (rand(1) < 0.5) this.crumbs(f.at.addScaledVector(f.n, 0.3), 5);
  }
  /** Nobody stays under it: he is pushed, for as long as it takes. */
  private clear(dt: number) {
    const { w, plan } = this, me = w.playerPos; if (this.struck || !this.over(me.x, me.z, SPILL + 0.7)) return; const x = me.x - plan.X, z = me.z - plan.Z, k = 34 * dt; if (Math.abs(x) > Math.abs(z)) w.shove(Math.sign(x) * k, 0); else w.shove(0, Math.sign(z || 1) * k);
  }
  private let() {
    const { w, plan } = this, [sx, sz] = this.side; this.phase = 'falling'; this.t = 0; this.blank(); if (this.wounds) {
      const g = this.wounds.geometry, P = (g.attributes.position as THREE.BufferAttribute).array, N = g.attributes.normal!.array, C = g.attributes.color!.array, body = this.piles[0]!, t = tail(); for (let i = 0, n = g.drawRange.count; i < n; i += 3) { if (!P[i * 3 + 1]) continue; const y = P[i * 3 + 1]!, k = y < UP ? 0 : clamp(Math.floor((y - UP) / FLOOR) + 1, 0, this.floors - 1), q = (HALF * 2) / this.rows, a = clamp(Math.floor((P[i * 3]! - plan.X + HALF) / q), 0, this.rows - 1), b = clamp(Math.floor((P[i * 3 + 2]! - plan.Z + HALF) / q), 0, this.rows - 1), out = body.bits[(k * this.rows + b) * this.rows + a]!; for (let v = i; v < i + 3; v++) out.push(P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!, N[v * 3]!, N[v * 3 + 1]!, N[v * 3 + 2]!, C[v * 3]!, C[v * 3 + 1]!, C[v * 3 + 2]!, ...t); } this.wounds.visible = false;
    }
    for (const p of this.piles) { const m = p.build(p.mat === FUSED); if (m) { w.statics(m, []); w.own(m.geometry); } } w.statics(this.heap!.o, []); w.raze(this.prop, UP - 0.5);
    for (let y = 3; y < plan.h + 4; y += 6) w.fx.wipe(v3(plan.X, y, plan.Z), 9.4); w.audio.play('collapse', { pos: v3(plan.X, 4, plan.Z), gain: plan.way === 'fold' ? 0.85 : 1.1, pitch: plan.way === 'fold' ? 1.25 : plan.way === 'side' ? 1.05 : 0.92 }); w.shake(0.6);
    const R = this.rows, spread = plan.way === 'side' ? 0.5 : plan.way === 'stack' ? 0.13 : 0.3; for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const u = i - 1, v = j - 1, k = plan.way === 'fold' ? (u || v ? 0.22 + Math.hypot(u, v) * 0.09 : 0) : (1.4 - (u * sx + v * sz)) * spread; this.cols.push({ t0: Math.max(0, k + rand(0.07)), s: 0, v: 0, hold: plan.way === 'stack' ? 0.3 : 0, low: this.lvl }); }
  }
  /** Everything above the floor that gave way comes down as one; every floor it reaches slows it a little and comes along. The street eats it from below. */
  private fall(dt: number) {
    const { w, plan, lumps, cols, side: [sx, sz] } = this, R = this.rows, n = this.floors, t = this.t, way = plan.way; let up = 0, front = 1e9;
    for (const c of cols) { if (t < c.t0) { front = Math.min(front, 99); continue; } if (c.v === -1) { if ((c.hold -= dt) > 0) continue; c.v = 1; c.hold = -9; } c.v += 11.5 * dt; c.s += c.v * dt; if (c.hold > 0 && c.hold < 1 && c.s > FLOOR * 0.92) { c.v = -1; w.shake(0.7); } }
    const tip = way === 'side' ? Math.min(0.3, 0.02 + 0.075 * t * t) : way === 'stack' ? Math.min(0.07, 0.012 + 0.018 * t * t) : 0; _q2.setFromAxisAngle(_v.set(sz, 0, -sx), tip); const hinge = _p.set(plan.X + sx * HALF * 0.6, UP + (this.lvl - 0.5) * FLOOR, plan.Z + sz * HALF * 0.6).clone();
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
      const c = cols[j * R + i]!; let over = Infinity; // underside of whatever is above
      for (let k = n - 1; k >= 0; k--) {
        const id = (k * R + j) * R + i, l = lumps[id]!, y0 = l.c.y - l.h / 2, own = k > this.lvl ? y0 - c.s : y0, y = Math.min(own, over - l.h * 0.22); over = y; if (l.gone) continue;
        const sq = clamp((k === n - 1 ? l.h : Math.max(0, (lumps[id + R * R]!.p || y0 + l.h) - y)) / l.h, 0.2, 1), low = clamp((2.6 - y) / 4.2) * clamp(Math.max(y0 - y, (1 - sq) * l.h) / 1.8), moved = clamp((y0 - y) / 5); l.p = y;
        if (y + l.h * sq < -0.7) { l.gone = true; for (const p of this.piles) p.move(id, null); continue; } up++; if (y0 - y > 0.05) front = Math.min(front, Math.max(0, y));
        const edge = l.i !== 1 || l.j !== 1 ? 1 : 0, flip = way === 'fold' ? -0.55 : 1, a = moved * l.w * 0.16 + low * low * l.w * 0.5; _q.setFromAxisAngle(l.ax, a); if (edge && low > 0) _q.premultiply(_q2.clone().setFromAxisAngle(_v.set(l.out.z, 0, -l.out.x).normalize(), low * flip * (0.35 + l.w * 0.45)));
        _v.set(l.c.x, y + (l.h * sq) / 2, l.c.z); if (k > this.lvl && tip) { _v.sub(hinge).applyQuaternion(_q2).add(hinge); _q.premultiply(_q2); } _v.addScaledVector(l.out, low * (way === 'fold' ? 0.1 : 0.5 + l.w * 0.8) + moved * 0.12); _s.set(1, sq, 1);
        _m.compose(_v, _q, _s).multiply(_mt.makeTranslation(-l.c.x, -l.c.y, -l.c.z)); for (const p of this.piles) p.move(id, _m.elements);
      }
    }
    for (const p of this.piles) p.flush(); const roof = cols.reduce((a, c) => a + c.s, 0) / cols.length, top = K + plan.h - roof;
    for (const r of this.riders) { const y = r.y - roof; if (r.p) { if (r.p.alive) { if (y < 2.6) this.take(r.p); else { r.p.pos.y = y; w.place(r.p); } } } else if (r.o.visible) { r.o.position.y = Math.max(0.6, y); r.o.rotation.z = -sx * tip * 1.5; r.o.rotation.x = sz * tip * 1.5; if (y < -1) { r.o.visible = false; w.fx.burst(r.o.position.clone().setY(2), 'spores', 40, 3); } } }
    this.dust(dt, front, top); if (!this.struck && front < 1.2) this.strike(); if (this.struck) { const k = clamp((this.t - this.far) / 0.55); this.heap!.o.position.y = -1.7 * (1 - smooth(k)); } if (!up || t > 9) this.done();
  }
  /** Rolling out from under it at the height where it is being eaten, and down the street once that is the ground. */
  private dust(dt: number, front: number, top: number) {
    if ((this.lit -= dt) > 0 || top < -3) return; this.lit = 0.05; const { w, plan } = this, y = clamp(front, 0.6, plan.h), grey = plan.way === 'side' ? 0xa08a7a : 0x9f988b, near = this.over(w.playerPos.x, w.playerPos.z, 5);
    for (let i = 0; i < (near ? 2 : 3); i++) { const a = rand(TAU), sx = Math.sin(a), sz = Math.cos(a), k = Math.min(1 / Math.abs(sx || 1e-3), 1 / Math.abs(sz || 1e-3)) * (HALF + 0.4), v = this.struck ? rand(6, 11) : rand(1.5, 4); w.fx.smoke(_v.set(plan.X + sx * k, this.struck ? rand(0.4, 2) : y + rand(-1, 1.5), plan.Z + sz * k), _p.set(sx * v, this.struck ? rand(0.2, 1) : rand(-3, 0), sz * v), this.struck ? rand(3.6, 6) : rand(2.6, 4.2), grey, this.struck ? rand(3, 4.6) : rand(2.2, 3.4)); }
    if (rand(1) < 0.4) { const f = this.wall(v3(plan.X + rand(-9, 9), y + 1, plan.Z + rand(-9, 9))); if (f) { f.at.y = Math.max(1, y); w.fx.shatter({ center: f.at.addScaledVector(f.n, 0.5), size: v3(2, 1, 2), material: rand(1) < 0.3 ? 'glass' : 'concrete', colors: [_c.set(plan.wall).getHex(), 0x8d857a, 0x5f5850], count: 9, power: 1.6 }); if (rand(1) < 0.45) this.lob(f.at, v3(f.n.x * rand(3, 7) + rand(-2, 2), rand(1, 5), f.n.z * rand(3, 7) + rand(-2, 2)), 5); } }
  }
  /** The first of it reaches the pavement. From here on there is a heap instead of a house. */
  private strike() {
    const { w, plan } = this, c = v3(plan.X, 0.5, plan.Z), me = w.playerPos, big = plan.way === 'fold' ? 0.75 : 1; this.struck = true; this.far = this.t; w.shake(1.3 * big); w.audio.play('boom_huge', { pos: c, gain: 0.7 * big, pitch: 0.55 }); this.heap!.o.visible = true; this.heap!.o.position.y = -1.7;
    w.raze(this.prop, -99); w.statics(new THREE.Group(), this.heap!.solids, 'concrete'); w.after(0.03, () => w.replan(this.box.clone().expandByScalar(2.6)));
    for (const p of [...w.props.values()]) {
      if (p === this.prop || !p.alive) continue; const x = p.center.x - plan.X, z = p.center.z - plan.Z, in1 = this.over(p.center.x, p.center.z, p.def.bot ? 0.9 : SPILL - 0.2); if (p.bot && p.bot.sink > 0.9) continue;
      if (in1) { if (this.riders.some((r) => r.p === p) || (!p.bot && p.pos.y > plan.h)) continue; if (p.bot?.d.boss) { w.damage(p, { damage: 900, source: 'blast', point: c, dir: v3(x, 1, z).normalize() }); if (p.alive) this.out(p.pos, p.bot.d.r + 0.4), w.place(p); } else if (p.bot) w.destroy(p, { source: 'blast', point: c, dir: v3(x, 0.4, z).normalize() }); else this.take(p); }
      else if (!p.def.fixed && this.over(p.center.x, p.center.z, REACH)) w.push(p, v3(x, 6, z).normalize().multiplyScalar(p.bot ? p.mass * 4 : p.mass * 3));
    }
    if (this.over(me.x, me.z, SPILL + 0.45)) { const to = me.clone(); this.out(to, SPILL + 0.55); to.y = Math.max(to.y, K); w.shove(0, 0, to); } if (this.over(me.x, me.z, REACH) && !this.hurt) { this.hurt = true; const x = me.x - plan.X, z = me.z - plan.Z, l = Math.hypot(x, z) || 1; if (!w.hurt(16, c, { knock: 6 })) w.shove((x / l) * 6, (z / l) * 6); }
  }
  /** Straight out over the nearest edge that is not a dead end: the way to the street if it is a close thing. */
  private out(p: THREE.Vector3, r: number) { const { X, Z } = this.plan, x = p.x - X, z = p.z - Z, k = HALF + r, dx = k - Math.abs(x) + (x * X > 0 ? 1.5 : 0), dz = k - Math.abs(z) + (z * Z > 0 ? 1.5 : 0); if (dx < dz) p.x = X + Math.sign(x || -X) * k; else p.z = Z + Math.sign(z || -Z) * k; }
  private done() {
    const { w, plan } = this; this.phase = 'down'; this.heap!.o.position.y = 0; for (const r of this.riders) if (r.p) this.take(r.p); else r.o.visible = false;
    for (const p of this.piles) if (p.mesh) { p.mesh.removeFromParent(); p.mesh.geometry.dispose(); } this.piles = []; this.lumps = []; this.wounds?.removeFromParent(); for (let i = 0; i < 16; i++) w.after(i * 0.16, () => w.fx.smoke(v3(plan.X + rand(-7, 7), 1.2, plan.Z + rand(-7, 7)), v3(rand(-1.5, 1.5), 0.7, rand(-1.5, 1.5)), rand(3, 5), 0xa29a8e, 4));
  }
}
const _mt = new THREE.Matrix4();

const defs = PLANS.map((p): PropDef => ({
  id: p.id as PropId, name: p.name, value: p.value, hp: p.hp, material: 'concrete', mass: 1e5, fixed: true, counts: false, colliders: [], shatter: false,
  model: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, p.h, HALF * 2).translate(0, p.h / 2, 0), mats.matte), g = new THREE.Group(); m.visible = false; g.add(m); return g; },
  onHit: (q, h) => (q.state.block as Block).hit(h), onDestroy: (q, h) => { (q.state.block as Block).go(h); return true; },
}));
/** Scenery until further notice. */
export const CORNERS: PropDef[] = defs;
const standing = new WeakMap<object, Block[]>();
/** The corner buildings of a level that has just been built. For the tests: which of them are still there. */ export const corners = (w: WorldApi) => standing.get(w) ?? [];
export function condemn(b: LevelBuilder) {
  const w = b as unknown as World, l: Block[] = []; for (const p of PLANS) l.push(new Block(p, w, l)); standing.set(w, l); b.tick((dt) => { for (const q of l) q.tick(dt); });
  w.detour = (p) => { for (const q of l) if (q.phase !== 'up' && q.over(p[0], p[2], p[1] > 3 ? 2.6 : 1.4)) { const [a] = w.arrivals(1, 9); return { p: [a!.x, a!.y, a!.z], ...(p[1] > 3 && { how: 'pod' as const }) }; } return null; };
}
