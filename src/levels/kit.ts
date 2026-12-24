import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ColliderSpec, LevelBuilder, MaterialKind, Prop, V3 } from '../core/types';
import type { PropId } from '../core/catalog';
import { Sculpt, type Surf } from '../core/sculpt';
import { mats, type MatId, type SignStyle } from '../core/mats';
import { lerp, makeRng, type Rng } from '../core/math';
import type { World } from '../game/world';
import { getProp } from '../props';
import { FUSED, fuse, fusible } from '../props/smash/fuse';
import { extra, type Bit, type Thing, type Wreck } from '../props/extra';

interface Bounds { min: THREE.Vector3; max: THREE.Vector3; size: THREE.Vector3 }
const boundsCache = new Map<string, Bounds>();
/** Unscaled bounds of a prop, widened to include its colliders so stacking never starts interpenetrated. */
export function propBounds(id: PropId, v = 0): Bounds {
  const key = `${id}:${v}`; let r = boundsCache.get(key);
  if (!r) {
    const def = getProp(id), b = new THREE.Box3().setFromObject(def.model(v), true), cs = typeof def.colliders === 'function' ? def.colliders(v) : def.colliders;
    for (const c of cs ?? []) {
      const y = c.p?.[1] ?? 0;
      const h = c.k === 'box' ? (c.rx || c.rz ? 0 : c.half[1]) : c.k === 'ball' ? c.r : c.axis === 'x' || c.axis === 'z' ? c.r : c.h / 2;
      b.min.y = Math.min(b.min.y, y - h); b.max.y = Math.max(b.max.y, y + h);
    }
    boundsCache.set(key, (r = { min: b.min, max: b.max, size: b.getSize(new THREE.Vector3()) }));
  }
  return r;
}

export interface PutOpts { ry?: number; v?: number; s?: number; gap?: number; state?: Record<string, any> }
export interface BoxOpts { ry?: number; mat?: MaterialKind | false; shadow?: boolean }
const PROP_GAP = 0.003, STACK_GAP = 0.0004;
const UPSIDE = (c: ColliderSpec) => (c.k === 'box' ? !!(c.rx || c.rz) : c.k === 'cyl' && !!c.axis && c.axis !== 'y'), Y = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();

/**
 * Collects a level's scenery and merges it into a handful of meshes. Scenery is authored in local frames
 * (`at(x,y,z,ry)`), so a market stall or shelf can be placed anywhere at any angle.
 */
export class Stage {
  private geos = new Map<string, { mat: THREE.Material; shadow: boolean; list: THREE.BufferGeometry[] }>();
  private cols = new Map<MaterialKind, ColliderSpec[]>();
  /** Footprints that get a soft contact shadow painted on the ground: [x, z, halfW, halfD, ry]. */
  private ao: [number, number, number, number, number][] = [];
  /** Props with a bounding radius under this cast no shadow. Raise it in crowded levels to save draw calls. */
  shadowMin = 0.24;
  readonly rng: Rng;
  readonly root: Frame;
  constructor(readonly b: LevelBuilder, seed: number) { this.rng = makeRng(seed); this.root = new Frame(this, 0, 0, 0, 0); }
  at(x: number, y: number, z: number, ry = 0) { return new Frame(this, x, y, z, ry); }
  r(a: number, b: number) { return lerp(a, b, this.rng()); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.rng() * a.length)]!; }

  push(mat: THREE.Material, geo: THREE.BufferGeometry, shadow: boolean) {
    const key = mat.uuid + (shadow ? '+' : ''); let e = this.geos.get(key);
    if (!e) this.geos.set(key, (e = { mat, shadow, list: [] }));
    e.list.push(geo); if (this.now) { const b: Bit = { mesh: null, start: 0, count: 0, tag: geo.userData.bit ?? '', mid: new THREE.Vector3(), size: new THREE.Vector3() }; this.now.geos.push(geo); this.now.bits.push(b); this.where.set(geo, b); }
  }
  /** The thing being drawn, if it is one that breaks: whatever is pushed belongs to it. */ private now: { geos: THREE.BufferGeometry[]; bits: Bit[]; cols: ColliderSpec[]; kids: Prop[]; plates: ColliderSpec[] } | null = null;
  private where = new Map<THREE.BufferGeometry, Bit>();
  /** See Frame.breaks. */
  thing(f: Frame, o: Thing, draw: (f: Frame) => void): Prop {
    const up = this.now, t = (this.now = { geos: [], bits: [], cols: [], kids: [], plates: [] } as NonNullable<Stage['now']>); try { draw(f); } finally { this.now = up; }
    // Its own axes, unless one of its colliders leans: those cannot be turned round a second time.
    const ry = t.cols.some(UPSIDE) ? 0 : f.ry, box = new THREE.Box3(), b = new THREE.Box3(), at = new THREE.Vector3();
    t.geos.forEach((g, i) => { const p = g.attributes.position!; b.makeEmpty(); for (let k = 0; k < p.count; k++) b.expandByPoint(_v.fromBufferAttribute(p as THREE.BufferAttribute, k).applyAxisAngle(Y, -ry)); b.getCenter(t.bits[i]!.mid); b.getSize(t.bits[i]!.size); box.union(b); });
    box.getCenter(at).setY(box.min.y); const size = box.getSize(new THREE.Vector3()), mid = at.clone(); for (const q of t.bits) q.mid.sub(mid); at.applyAxisAngle(Y, ry);
    const cols = t.cols.map((c): ColliderSpec => { const p = _v.set(...((c.p ?? [0, 0, 0]) as [number, number, number])).sub(at).applyAxisAngle(Y, -ry).toArray(); return c.k === 'box' ? { ...c, p, ry: (c.ry ?? 0) - ry } : { ...c, p }; });
    if (!cols.length) cols.push({ k: 'box', half: [size.x / 2, size.y / 2, size.z / 2], p: [0, size.y / 2, 0] });
    const w: Wreck = { bits: t.bits, cols, kids: t.kids, plates: t.plates }, p = this.b.stand(extra(o, w, size, cols), [at.x, at.y, at.z], ry, t.cols, t.plates); up?.kids.push(p); return p;
  }
  /** Same shapes, same order as bake(s.build()), but each by itself. */
  scatter(s: Sculpt, m: THREE.Matrix4, shadow: boolean) {
    const { shapes, extras } = s.loose(); for (const { id, geo } of shapes) this.push(mats[id], geo.applyMatrix4(m), shadow && id !== 'glass' && id !== 'glow'); for (const o of extras) this.bake(o, m, shadow);
  }
  get breaking() { return !!this.now; }
  /** Merged, in this order, into this: where to find each bit of what breaks. */
  private settleIn(list: readonly THREE.BufferGeometry[], flat: boolean) { let n = 0; const l: Bit[] = []; for (const g of list) { const b = this.where.get(g), c = flat && g.index ? g.index.count : g.attributes.position!.count; if (b) { b.start = n; b.count = c; l.push(b); } n += c; } return (m: THREE.Mesh) => { for (const b of l) b.mesh = m; }; }
  bake(o: THREE.Object3D, m: THREE.Matrix4, shadow: boolean) {
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      const me = c as THREE.Mesh; if (!me.isMesh) return;
      const mat = me.material as THREE.Material, plain = mat.userData.shared && Object.values(mats).includes(mat);
      me.geometry.applyMatrix4(_m.multiplyMatrices(m, me.matrixWorld));
      this.push(mat, me.geometry, shadow && !!plain && me.castShadow);
    });
  }
  collide(mat: MaterialKind, c: ColliderSpec) { const l = this.cols.get(mat); if (l) l.push(c); else this.cols.set(mat, [c]); this.now?.cols.push(c); }
  /** See Frame.plate. */ chime(c: Parameters<LevelBuilder['chime']>[0]) { this.b.chime(c); this.now?.plates.push(c); }
  /** Every sign drawn that is not in something that breaks: those that nobody has called metal by the end are not. */ readonly boards: [Parameters<LevelBuilder['chime']>[0], 'wood' | 'paper', bare: boolean][] = [];
  private hang() { const f = (this.b as Partial<World>).faces; for (const [c, of, bare] of this.boards.splice(0)) { const a = c.ry ?? 0; if (!f?.some((q) => q.n.x * Math.sin(a) + q.n.z * Math.cos(a) > 0.9 && Math.hypot(q.at.x - c.p![0], q.at.y - c.p![1], q.at.z - c.p![2]) < 0.12)) this.b.chime({ ...c, p: [c.p![0] - Math.sin(a) * 0.008, c.p![1], c.p![2] - Math.cos(a) * 0.008] }, of, bare); } }
  shade(x: number, z: number, hw: number, hd: number, ry: number) { this.ao.push([x, z, hw, hd, ry]); }

  ground(size: number, color: string, material: MaterialKind, draw?: (g: CanvasRenderingContext2D, px: number, m: number, rng: Rng) => void) {
    this.b.ground(size, ['matte', color], material, (g, px) => {
      const m = px / size; draw?.(g, px, m, this.rng);
      g.save(); g.translate(px / 2, px / 2); g.scale(m, m); g.fillStyle = 'rgba(12,8,14,0.085)';
      for (const [x, z, hw, hd, ry] of this.ao) {
        g.save(); g.translate(x, z); g.rotate(-ry);
        for (let i = 0; i < 6; i++) { const e = 0.42 - i * 0.09, w = Math.max(0.03, hw + e), d = Math.max(0.03, hd + e); g.beginPath(); g.roundRect(-w, -d, w * 2, d * 2, Math.min(w, d, 0.1 + Math.max(0, e))); g.fill(); }
        g.restore();
      }
      g.restore();
    });
  }
  /** Plain land out to the horizon, just under the detailed ground, so the textured square can stay small and sharp. */
  outer(size: number, color: string) { this.root.art((s) => s.geo(['matte', color], new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), { p: [0, -0.12, 0] }), false); }
  /**
   * Rapier finds contact pairs during a step, so on the first one everything free-falls into its support and stacks then pop apart;
   * sleep() called at spawn does not survive that step either. One weightless step registers the contacts, then bodies stay asleep until hit.
   */
  private settle() {
    const w = this.b as Partial<World>; if (!w.phys || !w.props) return;
    const g = w.phys.gravity; w.phys.gravity = { x: 0, y: 0, z: 0 }; w.phys.step(); w.phys.gravity = g;
    for (const p of w.props.values()) if (!p.def.fixed && p.def.hang === undefined) { p.body.setLinvel({ x: 0, y: 0, z: 0 }, false); p.body.setAngvel({ x: 0, y: 0, z: 0 }, false); p.body.sleep(); }
  }
  finish() {
    const vis = new THREE.Group(); vis.name = 'scenery';
    // Every opaque surface class shares one material, so plain scenery is two draws: with and without shadows.
    for (const shadow of [true, false]) {
      const l = [...this.geos].filter(([, e]) => e.shadow === shadow && fusible(e.mat)); if (!l.length) continue; for (const [k] of l) this.geos.delete(k);
      const own = this.settleIn(l.flatMap(([, e]) => e.list), true), m = new THREE.Mesh(fuse(l.flatMap(([, e]) => e.list.map((geo) => ({ mat: e.mat, geo })))), FUSED); own(m); m.castShadow = shadow; m.receiveShadow = true; vis.add(m);
    }
    for (const { mat, shadow, list } of this.geos.values()) {
      const own = this.settleIn(list, false), m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list)! : list[0]!, mat); own(m);
      m.castShadow = shadow; m.receiveShadow = !(mat instanceof THREE.MeshBasicMaterial); if (mat.transparent) m.renderOrder = 2;
      vis.add(m);
    }
    this.where.clear(); this.b.statics(vis, []); this.hang();
    for (const [mat, list] of this.cols) this.b.statics(new THREE.Group(), list, mat);
    this.settle();
    // Every shadow caster is an extra draw call. Teacups are below the shadow map's resolution, and a car's shadow does not need its mirrors.
    const radius = (m: THREE.Mesh) => { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); return m.geometry.boundingSphere!.radius; };
    for (const root of this.b.scene.children) {
      if (root === vis) continue;
      const casters: THREE.Mesh[] = []; root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow) casters.push(m); });
      const big = Math.max(0, ...casters.map(radius)); for (const m of casters) if (radius(m) < Math.max(this.shadowMin, big * 0.55)) m.castShadow = false;
    }
  }
}

export class Frame {
  private c: number; private s: number; private mtx: THREE.Matrix4;
  constructor(readonly st: Stage, readonly x: number, readonly y: number, readonly z: number, readonly ry: number) {
    this.c = Math.cos(ry); this.s = Math.sin(ry); this.mtx = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  }
  w(x: number, y: number, z: number): [number, number, number] { return [this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c]; }
  at(x: number, y: number, z: number, ry = 0) { const p = this.w(x, y, z); return new Frame(this.st, p[0], p[1], p[2], this.ry + ry); }
  /** Sculpt visual-only scenery in this frame. */
  art(fn: (s: Sculpt) => void, shadow = true) { const s = new Sculpt(); fn(s); if (!this.st.breaking) for (const m of s.signs) if (!m.userData.paint && Math.abs(m.rotation.x) + Math.abs(m.rotation.z) < 0.01) { const { width, height } = m.geometry.parameters, a = this.ry + m.rotation.y; this.st.boards.push([{ k: 'box', half: [width / 2, height / 2, 0.02], p: this.w(m.position.x, m.position.y, m.position.z), ry: a }, m.userData.dull === 'paper' ? 'paper' : 'wood', !!m.userData.bare]); } if (this.st.breaking) this.st.scatter(s, this.mtx, shadow); else this.st.bake(s.build(), this.mtx, shadow); return this; }
  /**
   * Scenery that breaks. Put whatever draws it inside, art(), geo(), solid() and all, and nothing else changes: same look, same place, same dice, no draw call. When it is shot to bits, what flies is what was drawn.
   * One inside another comes down with it. Things that stand or hang on it are looked after. A metal sign inside goes on playing until it does: that takes hits elsewhere.
   *   f.breaks({ name: 'Rained Off', hp: 80, value: 4 }, (f) => { f.art((s) => ...); f.solid(...); });
   */
  breaks(o: Thing, draw: (f: Frame) => void): Prop { return this.st.thing(this, o, draw); }
  geo(mat: MatId, g: THREE.BufferGeometry, shadow = true) { this.st.push(mats[mat], g.applyMatrix4(this.mtx), shadow); return this; }
  /** Invisible collider box, base at y. */
  solid(w: number, h: number, d: number, x: number, y: number, z: number, mat: MaterialKind = 'concrete', ry = 0) {
    this.st.collide(mat, { k: 'box', half: [w / 2, h / 2, d / 2], p: this.w(x, y + h / 2, z), ry: this.ry + ry });
    if (this.y + y < 0.3 && Math.min(w, d) < 6) { const p = this.w(x, 0, z); this.st.shade(p[0], p[2], w / 2, d / 2, this.ry + ry); }
    return this;
  }
  /** The same without its shadow on the ground: for bays, which share one (`shade`). */
  block(w: number, h: number, d: number, x: number, y: number, z: number, mat: MaterialKind = 'concrete') { this.st.collide(mat, { k: 'box', half: [w / 2, h / 2, d / 2], p: this.w(x, y + h / 2, z), ry: this.ry }); return this; }
  shade(w: number, d: number, x: number, z: number) { const p = this.w(x, 0, z); this.st.shade(p[0], p[2], w / 2, d / 2, this.ry); return this; }
  solidCyl(r: number, h: number, x: number, y: number, z: number, mat: MaterialKind = 'concrete') {
    this.st.collide(mat, { k: 'cyl', r, h, p: this.w(x, y + h / 2, z) });
    if (this.y + y < 0.3) { const p = this.w(x, 0, z); this.st.shade(p[0], p[2], r * 0.8, r * 0.8, 0); }
    return this;
  }
  /** Visible box with base at y. Solid unless mat is false. */
  box(surf: Surf, w: number, h: number, d: number, x: number, y: number, z: number, o: BoxOpts = {}) {
    this.art((s) => s.box(surf, w, h, d, { p: [x, y + h / 2, z], r: [0, o.ry ?? 0, 0] }), o.shadow ?? true);
    if (o.mat !== false) this.solid(w, h, d, x, y, z, o.mat ?? 'concrete', o.ry ?? 0);
    return this;
  }
  /** box(), drawn in `n` lengths along x that nobody can tell from one: something to come apart into. */
  boards(n: number, surf: Surf, w: number, h: number, d: number, x: number, y: number, z: number, o: BoxOpts = {}) {
    for (let i = 0; i < n; i++) this.box(surf, w / n, h, d, x + ((i + 0.5) / n - 0.5) * w, y, z, { ...o, mat: false }); if (o.mat !== false) this.solid(w, h, d, x, y, z, o.mat ?? 'concrete'); return this;
  }
  /** This is sheet metal, it faces local +Z (turned by ry), and it plays when shot. */
  plate(w: number, h: number, x: number, y: number, z: number, ry = 0) { const a = this.ry + ry, p = this.w(x, y, z); this.st.chime({ k: 'box', half: [w / 2, h / 2, 0.02], p: [p[0] - Math.sin(a) * 0.008, p[1], p[2] - Math.cos(a) * 0.008], ry: a }); return this; }
  /** Signs are metal unless they say `dull`: wood, or 'paper' (cloth too). Those break without a tune, and sooner. Say `paint` as well if it is only painted on something. */
  sign(text: string, w: number, h: number, x: number, y: number, z: number, style: SignStyle = {}, glow = false, ry = 0) {
    if (!style.dull) this.plate(w, h, x, y, z, ry);
    return this.art((s) => s.sign(text, w, h, style, { p: [x, y, z], r: [0, ry, 0] }, glow), false);
  }
  /** Spawn a prop resting on local height y (hanging props: y is the ceiling anchor). */
  put(id: PropId, x: number, y: number, z: number, o: PutOpts = {}): Prop {
    const def = getProp(id), v = (o.v ?? 0) % (def.variants ?? 1), s = o.s ?? 1, p = this.w(x, y, z);
    if (def.hang === undefined) {
      const b = propBounds(id, v); p[1] += (def.fixed ? 0 : (o.gap ?? PROP_GAP)) - b.min.y * s;
      if (this.y + y < 0.05 && (def.fixed || def.mass > 80)) this.st.shade(p[0], p[2], b.size.x * s * 0.45, b.size.z * s * 0.45, this.ry + (o.ry ?? 0));
    }
    return this.st.b.spawn(id, p, { ry: this.ry + (o.ry ?? 0), variant: v, scale: s, state: o.state });
  }
  /** Evenly spaced line of props from x0 to x1, cycling [id, variant] pairs. */
  row(items: readonly (readonly [PropId, number?])[], n: number, x0: number, x1: number, y: number, z: number, o: PutOpts & { jit?: number; spin?: number } = {}) {
    const { rng } = this.st, j = o.jit ?? 0, sp = o.spin ?? 0;
    for (let i = 0; i < n; i++) {
      const it = items[i % items.length]!, t = n > 1 ? i / (n - 1) : 0.5;
      this.put(it[0], lerp(x0, x1, t) + (rng() - 0.5) * j, y, z + (rng() - 0.5) * j, { ...o, v: it[1] ?? 0, ry: (o.ry ?? 0) + (rng() - 0.5) * sp });
    }
    return this;
  }
  grid(id: PropId, nx: number, nz: number, dx: number, dz: number, x: number, y: number, z: number, o: PutOpts & { vs?: number[]; spin?: number } = {}) {
    let k = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) this.put(id, x + (i - (nx - 1) / 2) * dx, y, z + (j - (nz - 1) / 2) * dz, { ...o, v: o.vs ? o.vs[k++ % o.vs.length]! : o.v, ry: (o.ry ?? 0) + (this.st.rng() - 0.5) * (o.spin ?? 0) });
    return this;
  }
  /** Flat triangular stack along x: cans at a funfair, crates, barrels. */
  stack(id: PropId, base: number, x: number, y: number, z: number, o: PutOpts & { vs?: number[]; spread?: number; levels?: number } = {}) {
    const v0 = o.vs?.[0] ?? o.v ?? 0, b = propBounds(id, v0), s = o.s ?? 1, turned = Math.abs(Math.sin(o.ry ?? 0)) > 0.7;
    const step = (turned ? b.size.z : b.size.x) * s * (o.spread ?? 1.06), h = b.size.y * s + STACK_GAP; let k = 0;
    for (let l = 0; l < Math.min(base, o.levels ?? 99); l++) for (let i = 0; i < base - l; i++) this.put(id, x + (i - (base - l - 1) / 2) * step, y + l * h, z, { gap: STACK_GAP, ...o, v: o.vs ? o.vs[k++ % o.vs.length]! : o.v });
    return this;
  }
  /** Pyramid silhouette built from straight columns. For slim items (cans), which cannot bridge a gap without creeping apart. */
  ziggurat(id: PropId, n: number, x: number, y: number, z: number, o: PutOpts & { vs?: number[]; max?: number } = {}) {
    const b = propBounds(id, o.vs?.[0] ?? 0), step = Math.max(b.size.x, b.size.z) + 0.004, h = b.size.y + STACK_GAP; let k = 0;
    for (let i = 0; i < n; i++) for (let l = 0; l < Math.min(i + 1, n - i, o.max ?? 99); l++) this.put(id, x + (i - (n - 1) / 2) * step, y + l * h, z, { gap: STACK_GAP, ...o, v: o.vs ? o.vs[k++ % o.vs.length]! : o.v });
    return this;
  }
  /** Straight column of props, each resting on the last. */
  tower(items: readonly (readonly [PropId, number?])[], x: number, y: number, z: number, o: PutOpts & { twist?: number } = {}) {
    let h = y; for (const [id, v] of items) { this.put(id, x, h, z, { gap: STACK_GAP, ...o, v, ry: (o.ry ?? 0) + (this.st.rng() - 0.5) * (o.twist ?? 0) }); h += propBounds(id, v).size.y * (o.s ?? 1) + STACK_GAP; }
    return this;
  }
  /** Fill a straight ledge with as many items as fit, sized from the real models. */
  fill(items: readonly (readonly [PropId, number?])[], width: number, y: number, z: number, o: PutOpts & { max?: number; pad?: number; depth?: number; clear?: number } = {}) {
    const s = o.s ?? 1, pad = o.pad ?? 0.05, turned = Math.abs(Math.sin(o.ry ?? 0)) > 0.7; let x = 0; const out: [PropId, number, number, number][] = [];
    for (let i = 0; i < (o.max ?? 99); i++) {
      const [id, v = 0] = items[i % items.length]!, b = propBounds(id, v % (getProp(id).variants ?? 1));
      const k = Math.min(s, (o.clear ?? 99) / b.size.y, (o.depth ?? 99) / (turned ? b.size.x : b.size.z)), w = (turned ? b.size.z : b.size.x) * k;
      if (x + w > width) break;
      out.push([id, v, x + w / 2, k]); x += w + pad;
    }
    const extra = out.length > 1 ? (width - (x - pad)) / out.length : 0, off = out.length > 1 ? extra / 2 - width / 2 : -(x - pad) / 2;
    out.forEach(([id, v, cx, k], i) => this.put(id, cx + off + extra * i, y, z, { ...o, v, s: k }));
    return this;
  }
}

/** Looks like one solid box with its base at y, and is five boards, for whoever wants to see it come apart. */
export function panels(s: Sculpt, c: Surf, w: number, h: number, d: number, x: number, y: number, z: number, t = 0.05) {
  s.box(c, w, t, d, { p: [x, y + h - t / 2, z] }); for (const k of [-1, 1]) s.box(c, w, h - t, t, { p: [x, y + (h - t) / 2, z + (k * (d - t)) / 2] }).box(c, t, h - t, d - t * 2, { p: [x + (k * (w - t)) / 2, y + (h - t) / 2, z] }); return s;
}

/** Low-poly foliage/rock lump: faceted, jittered, lit from above in vertex colour. */
export function blob(rng: Rng, r: number, lo: string | number, hi: string | number, at: V3, squash = 0.85, detail = 1, jag = 0.22): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, detail); g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
  const p = g.attributes.position as THREE.BufferAttribute, seen = new Map<string, number>(), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; let j = seen.get(k); if (j === undefined) seen.set(k, (j = 1 + (rng() - 0.5) * 2 * jag));
    p.setXYZ(i, p.getX(i) * j, p.getY(i) * j * squash, p.getZ(i) * j);
  }
  g.deleteAttribute('normal'); g.computeVertexNormals(); _c.set(lo as THREE.ColorRepresentation); _c2.set(hi as THREE.ColorRepresentation);
  for (let i = 0; i < p.count; i += 3) {
    const t = Math.min(1, Math.max(0, ((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / (3 * r * squash)) * 0.5 + 0.5 + (rng() - 0.5) * 0.18));
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = lerp(_c.r, _c2.r, t); col[(i + k) * 3 + 1] = lerp(_c.g, _c2.g, t); col[(i + k) * 3 + 2] = lerp(_c.b, _c2.b, t); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(at[0], at[1], at[2]);
  return g;
}

/** Scatter soft-edged specks over a ground canvas. Radii in metres. */
export function speckle(g: CanvasRenderingContext2D, px: number, m: number, rng: Rng, colors: string[], n: number, r0: number, r1: number, alpha: number) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) { const r = lerp(r0, r1, rng() ** 2) * m; g.fillStyle = colors[Math.floor(rng() * colors.length)]!; g.beginPath(); g.ellipse(rng() * px, rng() * px, r, r * lerp(0.4, 1, rng()), rng() * 3.14, 0, 6.3); g.fill(); }
  g.globalAlpha = 1;
}
export function cracks(g: CanvasRenderingContext2D, px: number, rng: Rng, n: number, color: string, len = 14) {
  g.strokeStyle = color; g.lineWidth = 1.2;
  for (let i = 0; i < n; i++) { let x = rng() * px, y = rng() * px, a = rng() * 6.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < len; k++) { a += (rng() - 0.5) * 1.3; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); } g.stroke(); }
}
export function tiles(g: CanvasRenderingContext2D, px: number, m: number, size: number, cols: string[], grout: string, rng: Rng, vary = 0.05) {
  const s = size * m, n = Math.ceil(px / s);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cols[(i + j) % cols.length]!; g.fillRect(i * s, j * s, s, s); g.fillStyle = `rgba(${rng() < 0.5 ? '0,0,0' : '255,255,255'},${rng() * vary})`; g.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = grout; g.lineWidth = Math.max(1, 0.012 * m); g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(i * s, 0); g.lineTo(i * s, px); g.moveTo(0, i * s); g.lineTo(px, i * s); } g.stroke();
}

/** Additive light shaft material: vertex colour fades to black, so beams have no hard end. One per level build. */
export const beamMat = (color: number, k: number) => { const m = new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.color.multiplyScalar(k); return m; };
/** Colour a geometry white where f(x,y,z)=1 and black where 0. */
export function fade(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number) {
  const p = g.attributes.position!, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); c.fill(v > 0 ? Math.min(1, v) : 0 /* a hair below the floor ** 1.5 is not a number */, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

export const deg = (d: number) => (d * Math.PI) / 180;
