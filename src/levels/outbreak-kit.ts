import * as THREE from 'three';
import type { BotId } from '../core/catalog';
import type { Arrival, ColliderSpec, InvasionDef, LevelBuilder, V3, Wave, WaveGroup } from '../core/types';
import type { SignStyle } from '../core/mats';
import type { Sculpt, Surf } from '../core/sculpt';
import type { World } from '../game/world';
import { shroom, type Shroom } from '../game/shrooms';
import { AMBER_GLOW, BARK, FLESH, FLESH2, GILL, GILL_GLOW, MOSS, SPOT, stalk } from '../props/fungus/kit';
import { clamp } from '../core/math';
import { Site } from './invasion-kit';

type Plate = Parameters<LevelBuilder['chime']>[0];
/** Scenery for act three. Everything from one Growth ends up in two meshes (plus one for the motes, and one per later()), so mix freely and count triangles: a giant is about 500 (300 beyond the fence), a cluster 50 a head, a shelf 350, a patch of veins 200.
 * Every mushroom in it can be shot: whatever draws one does it inside `own`, which remembers whose vertices are whose (game/shrooms.ts does the rest). */
export const SKIN = { rust: ['paint', '#d9572c'], ochre: ['paint', '#e0a02e'], violet: ['paint', '#8a4fd0'], rose: ['paint', '#c8447f'], cream: ['matte', '#e3d3a4'], moss: ['matte', '#8f9e3f'], china: ['ceramic', '#f6f1e6'], olive: ['matte', '#7c8a4e'], fiesta: ['paint', '#ff4d8d'], teal: ['paint', '#2fa898'] } satisfies Record<string, Surf>;
export type Skin = keyof typeof SKIN;
/** Caps that are not all one colour, from the brim up. */
const BANDS: Partial<Record<Skin, readonly Surf[]>> = { china: [['ceramic', '#f6f1e6'], ['ceramic', '#2f62b4'], ['ceramic', '#f6f1e6'], ['ceramic', '#f6f1e6'], ['ceramic', '#2f62b4']], fiesta: [['paint', '#8a5bff'], ['paint', '#ff4d8d'], ['paint', '#ffb52e'], ['paint', '#2fd0b0'], ['paint', '#ff6a3a']], olive: [['matte', '#5f6b3c'], ['matte', '#7c8a4e'], ['matte', '#667242'], ['matte', '#8b9858'], ['matte', '#6f7c46']] };
/** A cap, brim at y 0: skin in bands, gills, spots. About 13 * seg triangles. */
function lid(s: Sculpt, r: number, h: number, y: number, skin: Skin, seg: number, spots: number, d: number) {
  const row: [number, number][] = [[r * 0.97, -h * d], [r, 0], [r * 0.93, h * 0.34], [r * 0.7, h * 0.72], [r * 0.36, h * 0.95], [0, h]], b = BANDS[skin], at = { p: [0, y, 0] as V3 }; if (b) for (let i = 0; i < 5; i++) s.lathe(b[i]!, [row[i]!, row[i + 1]!], at, seg); else s.lathe(SKIN[skin], row, at, seg); s.lathe(GILL, [[0, h * 0.1], [r * 0.3, h * 0.12], [r * 0.97, -h * d]], at, seg);
  const spot: Surf = skin === 'china' ? ['ceramic', '#2f62b4'] : SPOT; for (let i = 0; i < spots; i++) { const a = i * 2.4 + 0.3, k = 0.28 + ((i * 0.37) % 0.55), q = Math.sin(k * 1.45) * r * 0.98, sz = r * (0.2 - k * 0.09); s.geo(spot, new THREE.OctahedronGeometry(sz), { p: [Math.sin(a) * q, y + h * Math.cos(k * 1.42) - sz * 0.1, Math.cos(a) * q], r: [i, i, 0], s: [1, 0.45, 1] }); }
}
/** Flat, pointed, on the floor: a thread as two triangles a step instead of a pipe. */
function ribbon(s: Sculpt, m: Surf, pts: readonly V3[], w: number) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))).getPoints(pts.length * 2 + 1), v: number[] = [], e: [number, number, number, number][] = c.map((p, i) => { const a = c[Math.max(0, i - 1)]!, b = c[Math.min(c.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = w * (1 - (i / (c.length - 1)) ** 1.5) + 0.003; return [p.x + ((b.z - a.z) / l) * k, p.z - ((b.x - a.x) / l) * k, p.x - ((b.z - a.z) / l) * k, p.z + ((b.x - a.x) / l) * k]; });
  for (let i = 0; i < e.length - 1; i++) { const [ax, az, bx, bz] = e[i]!, [cx, cz, dx, dz] = e[i + 1]!; v.push(ax, 0, az, cx, 0, cz, bx, 0, bz, cx, 0, cz, dx, 0, dz, bx, 0, bz); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); s.geo(m, g);
}
/** What it leaves behind, by colour: mostly hat. */
const crumbs = (k: Skin): readonly number[] => [...(BANDS[k] ?? [SKIN[k], SKIN[k]]).map((m) => new THREE.Color(m[1] as string).getHex()), 0xe9dcba];
const w0 = (min: V3, max: V3) => (max[0] - min[0]) * (max[2] - min[2]);
const SKINS = Object.keys(SKIN) as Skin[], THREAD: Surf = ['matte', '#e6dcc0'], THREAD_GLOW: Surf = ['glow', new THREE.Color(1.1, 0.72, 0.24) as unknown as string];

export class Growth extends Site {
  /** Cap colours to pick from when a call names none. Keep a boss's own colour out of it. */ skins: readonly Skin[] = SKINS.slice(0, 5);
  private any() { return this.skins[Math.floor(this.r(0, this.skins.length))]!; }
  /** Every mushroom so far, in order. */ readonly crop: (Shroom & { cut: { k: 'low' | 'high'; from: number; to: number }[] })[] = []; /** Drawn in something that is not up yet, or moves: whoever does that plants them. */ nested = false;
  /** Whatever `f` draws is one mushroom, and breaks as one. Its size is measured; `o` for what that cannot know. */
  own(f: () => void, o: Partial<Shroom> = {}) { this.crop.push(Object.assign(shroom(o), { cut: [] })); return this.join(f); }
  /** And this belongs to the last one: goes when it goes. */
  join(f: () => void) {
    const s = this.crop.at(-1)!, { low, high } = this.geos, a = low.length, b = high.length, c = this.rest.children.length; f(); if (low.length > a) s.cut.push({ k: 'low', from: a, to: low.length }); if (high.length > b) s.cut.push({ k: 'high', from: b, to: high.length }); s.loose.push(...this.rest.children.slice(c)); return this;
  }
  /** The giant that stands here. */ grown(x: number, z: number) { return this.crop.find((s) => s.cap && Math.hypot(s.x - x, s.z - z) < 0.1)!; }
  /** Which vertices, and how big: once everything is in one mesh. */
  private measure() {
    const at = { low: [0], high: [0] }; for (const k of ['low', 'high'] as const) for (const g of this.geos[k]) at[k].push(at[k].at(-1)! + g.attributes.position!.count);
    for (const s of this.crop) {
      const b = new THREE.Box3(); b.makeEmpty(); for (const { k, from, to } of s.cut) { const m = this.meshes[k]!, i = at[k][from]!, n = at[k][to]! - i, p = m.geometry.attributes.position!.array; s.parts.push({ m, from: i, n }); if (s.cap) continue; for (let v = i * 3; v < (i + n) * 3; v += 3) { const x = p[v]!, y = p[v + 1]!, z = p[v + 2]!; if (x < b.min.x) b.min.x = x; if (x > b.max.x) b.max.x = x; if (y < b.min.y) b.min.y = y; if (y > b.max.y) b.max.y = y; if (z < b.min.z) b.min.z = z; if (z > b.max.z) b.max.z = z; } }
      if (s.cap) continue; s.x = (b.min.x + b.max.x) / 2; s.z = (b.min.z + b.max.z) / 2; s.lo = b.min.y; s.hi = b.max.y; s.r ||= Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; s.root = s.root === 1 ? s.hi : s.root === 0.5 ? (s.lo + s.hi) / 2 : s.lo; /* 0 the foot, 1 the top */
    }
  }
  /**
   * Taller than you. Stem is solid (radius about h * 0.07), cap is not, and glows underneath. `h` to the top. `y` for standing on something. `solid: false` beyond the fence.
   * Caps are h * 0.42 wide each side: leave 2.3 m of air under one he has to walk below, so h 3.2 or more. */
  giant(x: number, z: number, h: number, o: { skin?: Skin; lean?: number; ry?: number; y?: number; solid?: boolean; ring?: boolean; seg?: number } = {}) {
    const lean = o.lean ?? this.r(-0.06, 0.06), ry = o.ry ?? this.r(0, 6.28), r = h * this.r(0.36, 0.46), th = h * 0.3, y = o.y ?? 0, sr = h * 0.055, far = o.solid === false; let skin: Skin;
    this.own(() => this.art((s) => {
      s.lathe(FLESH, [[sr * 1.7, -0.05], [sr * 1.15, h * 0.12], [sr * 0.9, h * 0.45], [sr * 1.15, h * 0.76]], undefined, far ? 7 : 9); if (o.ring !== false) s.lathe(FLESH2, [[sr, h * 0.56], [sr * 2, h * 0.5], [sr * 1.02, h * 0.54]], undefined, far ? 7 : 9);
      lid(s, r, th, h * 0.72, (skin = o.skin ?? this.any()), o.seg ?? (far ? 12 : 14), far ? 4 : 7, this.r(0.12, 0.34)); const n = far ? 0 : 9; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; s.geo(GILL_GLOW, new THREE.PlaneGeometry(0.03 + h * 0.006, r * 0.55).rotateX(Math.PI / 2), { p: [Math.sin(a) * r * 0.55, h * 0.72 + th * 0.02, Math.cos(a) * r * 0.55], r: [0.1, a, 0] }); }
      if (!far) for (let i = 0; i < 4; i++) { const a = this.r(0, 6.28), l = h * this.r(0.16, 0.3); stalk(s, THREAD, [[Math.sin(a) * sr, 0.12, Math.cos(a) * sr], [Math.sin(a + 0.3) * l * 0.6, 0.03, Math.cos(a + 0.3) * l * 0.6], [Math.sin(a + 0.1) * l, -0.02, Math.cos(a + 0.1) * l]], sr * 0.25, 3, 3); }
    }, { p: [x, y, z], r: [lean, ry, lean * 0.7] }, !far)); const c = new THREE.Vector3(0, h * 0.72, 0).applyEuler(new THREE.Euler(lean, ry, lean * 0.7));
    Object.assign(this.crop.at(-1)!, { x, z, lo: y, hi: y + h * 0.74, r: sr * 1.35, root: y, cap: { x: x + c.x, y: y + c.y, z: z + c.z, r, h: th }, colors: crumbs(skin!) } satisfies Partial<Shroom>);
    if (!far) { const c: ColliderSpec = { k: 'cyl', r: sr * 1.35, h: h * 0.72, p: [x, y + h * 0.36, z] }; this.solid(c); this.crop.at(-1)!.stem = c; } return this;
  }
  /** Giants with company, wherever on the list there is room: [x, z, height, skin]. */
  plant(list: readonly (readonly [number, number, number, Skin?])[]) { for (const [x, z, h, skin] of list) if (this.free(x, z, h * 0.08)) { const y = this.floor(x, z); this.giant(x, z, h, { y, skin }).veins(x, z, 1.2 + h * 0.35, 8, y).cluster(x + 0.5, z + 0.35, 5, 0.5, { y, k: 1.5 }); } return this; }
  /** A family of small ones, knee high at most. No collider: he and they wade through. */
  cluster(x: number, z: number, n = 6, r = 0.5, o: { skin?: Skin; y?: number; k?: number; glow?: boolean } = {}) {
    const id = o.skin ?? this.any(), skin = SKIN[id], colors = crumbs(id); for (let i = 0; i < n; i++) this.own(() => this.art((s) => { const a = this.r(0, 6.28), q = r * Math.sqrt(this.r(0, 1)), h = (o.k ?? 1) * this.r(0.12, 0.42) * (1.25 - q / r / 2), px = Math.sin(a) * q, pz = Math.cos(a) * q, l = this.r(-0.06, 0.06); const lit = i % 3 === 0 && o.glow !== false, at = { p: [px + l, h, pz] as V3 }; s.cyl(FLESH, h * 0.09, h * 0.14, h, { p: [px + l / 2, h / 2, pz], r: [0, 0, -l / h] }, 'y', 4, true); s.lathe(skin, [[h * 0.41, h * 0.03], [h * 0.31, h * 0.24], [0, h * 0.35]], at, 6); /* lit from inside: the brim, not the whole hat */ s.lathe(lit ? AMBER_GLOW : GILL, lit ? [[h * 0.05, h * 0.02], [h * 0.42, -h * 0.05], [h * 0.405, h * 0.09]] : [[h * 0.05, h * 0.02], [h * 0.42, h * 0.03]], at, 6); }, { p: [x, o.y ?? 0, z] }), { colors }); return this;
  }
  /** Brackets up a wall: `ry` is the way the wall faces (0 = +z). Climbs from y up over `h`. */
  shelf(x: number, y: number, z: number, ry: number, n = 5, h = 1.6, o: { skin?: Skin; k?: number } = {}) {
    const id = o.skin ?? this.any(), skin = SKIN[id], colors = crumbs(id); for (let i = 0; i < n; i++) this.own(() => this.art((s) => { const r = (o.k ?? 1) * this.r(0.16, 0.42), px = this.r(-0.5, 0.5), py = (i / n) * h + this.r(0, 0.12), g = new THREE.CylinderGeometry(r, r * 0.72, r * 0.3, 7, 1, true, -Math.PI / 2, Math.PI); s.geo(skin, g, { p: [px, py, 0] }).geo(skin, new THREE.CircleGeometry(r, 7, Math.PI, Math.PI).rotateX(-Math.PI / 2), { p: [px, py + r * 0.15, 0] }); s.geo(i % 2 ? AMBER_GLOW : GILL, new THREE.CircleGeometry(r * 0.68, 7, 0, Math.PI).rotateX(Math.PI / 2), { p: [px, py - r * 0.155, 0] }); s.geo(SPOT, new THREE.CylinderGeometry(r * 1.02, r * 1.02, r * 0.06, 7, 1, true, -Math.PI / 2, Math.PI), { p: [px, py + r * 0.12, 0] }); }, { p: [x, y, z], r: [0, ry, 0] }), { colors, root: 0.5 }); return this;
  }
  /** Mycelium over the floor from a point: `n` threads out to about `r`, every third one lit. Flat enough to walk on. */
  veins(x: number, z: number, r: number, n = 7, y = 0.004) {
    return this.art((s) => { for (let i = 0; i < n; i++) { let a = (i / n) * 6.283 + this.r(-0.3, 0.3), q = 0; const end = r * this.r(0.55, 1.1), pts: V3[] = [[0, 0, 0]]; for (let k = 0; k < 4; k++) { a += this.r(-0.4, 0.4); q += end / 4; pts.push([Math.sin(a) * q, 0, Math.cos(a) * q]); } const lit = i % 3 === 0; ribbon(s, lit ? THREAD_GLOW : THREAD, pts, lit ? 0.026 : 0.012 + this.r(0.016, 0.034) * 1.3); if (n > 4 && i % 2 === 0) { const m = pts[2]!, b = a + this.r(0.6, 1.1); ribbon(s, THREAD, [m, [m[0] + Math.sin(b) * end * 0.2, 0, m[2] + Math.cos(b) * end * 0.2], [m[0] + Math.sin(b + 0.3) * end * 0.38, 0, m[2] + Math.cos(b + 0.3) * end * 0.38]], 0.02); } } }, { p: [x, y + 0.006, z] }, false);
  }
  /** Strands with a light on the end, down from a ceiling (or a branch) at y. */
  hang(x: number, y: number, z: number, n = 5, r = 0.8, len = 1.4) {
    for (let i = 0; i < n; i++) this.own(() => this.art((s) => { const px = this.r(-r, r), pz = this.r(-r, r), l = len * this.r(0.4, 1); s.cyl(THREAD, 0.009, 0.018, l, { p: [px, -l / 2, pz] }, 'y', 3, true); s.lathe(AMBER_GLOW, [[0, -0.015], [0.075, -0.02], [0.065, 0.03], [0, 0.085]], { p: [px, -l, pz] }, 6); s.ico(i % 2 ? MOSS : FLESH2, r * (0.15 + (i % 3) * 0.065), 0, { p: [px, 0, pz], s: [1.2, 0.3, 1.2] }); }, { p: [x, y, z] }, false), { colors: [0xffb52e, 0xe6dcc0, 0x8a9a3e], root: 1, r: 0.13 }); return this;
  }
  /** Something that used to be part of the place and is now a hill with moss on it. No collider under 0.5 m. */
  mound(x: number, z: number, r: number, h = r * 0.35) { this.art((s) => { s.ico(MOSS, r, 1, { p: [0, 0, 0], s: [1, h / r, 1], r: [0, this.r(0, 6), 0] }); for (let i = 0; i < 5; i++) { const a = this.r(0, 6.28), q = r * this.r(0.2, 0.75); s.ico(i % 2 ? BARK : ['matte', '#a3ad55'], r * this.r(0.14, 0.26), 0, { p: [Math.sin(a) * q, h * (1 - (q / r) ** 2), Math.cos(a) * q], s: [1, 0.6, 1] }); } }, { p: [x, 0, z] }); if (h > 0.5) this.solid({ k: 'cyl', r: r * 0.75, h: h * 0.8, p: [x, h * 0.4, z] }); return this; }
  /** Site.post with squatters. */
  notice(text: string, w: number, h: number, x: number, z: number, ry = 0, st: SignStyle = {}) { this.post(text, w, h, x, z, ry, { bg: '#efe2bd', fg: '#5a3a1c', border: '#8d5fa8', ...st }); this.cluster(x + 0.1, z - 0.05, 5, 0.35, { k: 0.8 }); for (const [px, py] of [[-w * 0.42, h * 0.5], [w * 0.3, h * 0.52]] as const) this.own(() => this.art((s) => { s.cyl(FLESH, 0.012, 0.02, 0.1, { p: [px, py + 0.04, 0] }, 'y', 5); s.lathe(AMBER_GLOW, [[0.06, 0], [0.04, 0.045], [0, 0.055]], { p: [px, py + 0.09, 0] }, 7); }, { p: [x, 1.2, z], r: [0, ry, 0] }), { colors: [0xffb52e, 0xe9dcba] }); return this; }
  /** Glowing dust hanging about the whole place. One draw call; fades out within arm's length, so it never gets in his eyes. */
  motes(n = 160, box?: { min: V3; max: V3 }, color = 0xffd27a) {
    const b = box ?? { min: (this.b as Partial<World>).bounds?.min ?? [-12, 0, -12], max: (this.b as Partial<World>).bounds?.max ?? [12, 6, 12] }, top = Math.min(b.max[1], b.min[1] + 6), p = new Float32Array(n * 3), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([this.r(b.min[0], b.max[0]), this.r(b.min[1] + 0.2, top), this.r(b.min[2], b.max[2])], i * 3); k.set([this.r(0, 6.28), this.r(0.5, 1.4)], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2)); const u = { uT: { value: 0 }, uC: { value: new THREE.Color(color) } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec2 k; uniform float uT; varying float vA; void main(){ vec3 q=position+vec3(sin(uT*.23*k.y+k.x),.6*sin(uT*.31*k.y+k.x*2.),cos(uT*.19*k.y+k.x)); vec4 v=modelViewMatrix*vec4(q,1.); float d=-v.z; vA=smoothstep(1.2,3.5,d)*(1.-smoothstep(26.,44.,d))*(.55+.45*sin(uT*1.3*k.y+k.x*3.)); gl_PointSize=clamp(projectionMatrix[1][1]*26.*k.y/d,1.5,9.); gl_Position=projectionMatrix*v; }',
      fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uC*1.4,vA*pow(max(0.,1.-r),1.6)*.8);\n#include <colorspace_fragment>\n}' }), o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; this.b.statics(o, []); this.b.tick((dt) => { u.uT.value += dt; }); return this;
  }
  // ── what is not there yet ──
  private readonly waits: { g: THREE.Group; when: number; delay: number; t: number; size: number; x: number; y: number; z: number; plates: Plate[]; crop: Growth['crop']; /** Its mushrooms can be shot. */ up: boolean }[] = [];
  /**
   * Something that comes up while he is watching: `f` draws round its own 0, 0, and it all grows out of the ground at x, z some `delay` after wake(when). One draw call each, nothing solid in it (he may be standing there).
   * `size` is for the noise: 1 a big one, 0 silent and straight up (for a whole patch of small things drawn round 0, 0 of the level). */
  later(x: number, z: number, f: (s: Growth) => void, o: { when?: number; delay?: number; y?: number; size?: number } = {}) {
    const g = new THREE.Group(), b = this.b, plates: Plate[] = [], s = new Growth(Object.create(b, { statics: { value: (m: THREE.Object3D) => { g.add(m); } }, chime: { value: (c: Plate) => { plates.push(c); } } }) as LevelBuilder, 1 + Math.floor(this.r(1, 1e5))); s.nested = true; s.skins = this.skins; f(s); s.done(); g.position.set(x, o.y ?? 0, z); g.visible = false; b.statics(g, []); this.waits.push({ g, when: o.when ?? 0, delay: o.delay ?? 0, t: NaN, size: o.size ?? 0.5, x, y: o.y ?? 0, z, plates, crop: s.crop, up: false }); return this;
  }
  /** His roots go under with him: nothing of that is there any more, whatever it looks like. */ sink() { for (const q of this.waits) { q.up = true; this.world.shrooms.drop(q.crop.splice(0)); } return this.waits; }
  private get world() { return this.b as unknown as World; }
  /** Up it comes. `now` for a wave that was won before he got here (a checkpoint): no show. */
  wake(when = 0, now = false) { for (const q of this.waits) if (q.when === when && Number.isNaN(q.t)) q.t = now ? 9 : -q.delay; }
  private rise(dt: number) {
    const { b } = this, at = new THREE.Vector3(); for (const q of this.waits) {
      if (Number.isNaN(q.t) || q.t > 90) continue; const was = q.t; q.t += dt; if (q.t < 0) continue; const len = 0.7 + q.size * 0.7;
      if (was < 0 && q.size) { at.set(q.x, q.y + 0.2, q.z); const far = at.distanceTo(b.playerPos); b.fx.burst(at, 'soil', 10 + Math.round(q.size * 26), 0.8 + q.size * 1.6); b.fx.burst(at, 'spores', 10 + Math.round(q.size * 20), 1 + q.size); b.audio.play('fun_out', { pos: at.clone(), gain: 0.35 + q.size * 0.6, pitch: 1.1 - q.size * 0.5 }); b.shake(clamp((q.size * 5) / (5 + far), 0, 0.3)); }
      const k = clamp(q.t / len), e = k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 9) * (1 - k); /* out like a cork, a wobble, then as if it had always been there */ q.g.visible = true; for (const c of q.plates.splice(0)) this.b.chime({ ...c, p: [q.x + c.p![0], q.y + c.p![1], q.z + c.p![2]] }); /* no sooner is it there than it can be shot */ if (k > 0.3 && !q.up) { q.up = true; this.world.shrooms.plant(q.crop, q.x, q.y, q.z); } const wide = q.size ? Math.max(0.01, 1 - (1 - e) * 1.2) : 1; q.g.scale.set(wide, Math.max(0.01, e), wide); if (k >= 1) q.t = 99;
    }
  }
  override done() { super.done(); this.measure(); if (!this.nested) this.world.shrooms.plant(this.crop); if (this.waits.length) this.b.tick((dt) => this.rise(dt)); }
  private hit(c: ColliderSpec, x: number, z: number, r: number) { const [cx, , cz] = c.p ?? [0, 0, 0]; if (c.k === 'box') { const a = c.ry ?? 0, dx = x - cx, dz = z - cz, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(lx) < c.half[0] + r && Math.abs(lz) < c.half[2] + r; } return Math.hypot(x - cx, z - cz) < (c.k === 'cyl' && c.axis && c.axis !== 'y' ? Math.max(c.r, c.h / 2) : c.r) + r; }
  private span(c: ColliderSpec): [number, number] { const y = c.p?.[1] ?? 0, h = c.k === 'box' ? c.half[1] : c.k === 'cyl' ? (c.axis && c.axis !== 'y' ? c.r : c.h / 2) : c.r; return [y - h, y + h]; }
  /** Height of the floor here: kerbs, plinths and rugs up to 0.3 m count as floor. */
  floor(x: number, z: number) { let y = 0; for (const c of (this.b as unknown as World).solids) { const top = this.span(c)[1]; if (top > y && top < 0.3 && this.hit(c, x, z, 0)) y = top; } return y; }
  /** Nothing of the level's own within r of here (up to 2.4 m): safe to grow something solid. */
  free(x: number, z: number, r: number) {
    const w = this.b as unknown as World; for (const c of w.solids) { const [lo, hi] = this.span(c); if (hi >= 0.3 && lo <= 2.4 && this.hit(c, x, z, r)) return false; }
    for (const p of w.props.values()) if (p.center.y - p.size.y / 2 < 2.4 && Math.hypot(p.center.x - x, p.center.z - z) < Math.max(p.size.x, p.size.z) * 0.55 + r) return false; return true;
  }
  /** Shelf fungus up `n` of the level's own walls and columns, wherever there is room in front. */
  climb(n: number, o: { ceil?: number } = {}) {
    const w = this.b as unknown as World, { min, max } = w.bounds, tall = w.solids.filter((c) => { const [lo, hi] = this.span(c); return lo < 0.6 && hi > 2.2 && c.k !== 'ball' && !(c.k === 'cyl' && c.axis && c.axis !== 'y'); }); let got = 0;
    for (let i = 0; i < n * 14 && got < n && tall.length; i++) {
      const c = tall[Math.floor(this.r(0, tall.length))]!, [cx, , cz] = c.p ?? [0, 0, 0]; let x: number, z: number, a: number;
      if (c.k === 'box') { const side = Math.floor(this.r(0, 4)), nx = side === 0 ? 1 : side === 1 ? -1 : 0, nz = side === 2 ? 1 : side === 3 ? -1 : 0, u = this.r(-0.92, 0.92), lx = nx ? nx * c.half[0] : u * c.half[0], lz = nz ? nz * c.half[2] : u * c.half[2], ry = c.ry ?? 0; if ((nx ? c.half[2] : c.half[0]) < 0.3) continue; x = cx + lx * Math.cos(ry) + lz * Math.sin(ry); z = cz - lx * Math.sin(ry) + lz * Math.cos(ry); a = Math.atan2(nx, nz) + ry; }
      else { const r = c.k === 'cyl' ? c.r : 0; a = this.r(0, 6.28); x = cx + Math.sin(a) * r; z = cz + Math.cos(a) * r; }
      const fx = x + Math.sin(a) * 0.35, fz = z + Math.cos(a) * 0.35; if (fx < min[0] || fx > max[0] || fz < min[2] || fz > max[2] || !this.free(fx, fz, 0.05)) continue; got++; const top = Math.min(this.span(c)[1], o.ceil ?? 5) - 0.7;
      this.shelf(x, 0.3, z, a, 7, Math.min(3.2, top), { k: 1.25 }).cluster(fx, fz, 5, 0.35, { y: this.floor(fx, fz), k: 1.4 }); if (got % 2) this.veins(fx, fz, 1.8, 6, this.floor(fx, fz) + 0.004);
    } return this;
  }
  /**
   * A decent amount of everything, anywhere that is free, for a place nobody has dressed by hand yet: giants beyond the fence (`beyond`) or in the corners, clusters and threads along the edges, strands from `ceil`.
   * Same result every time for the same seed. */
  overrun(o: { beyond?: boolean; ceil?: number; giants?: number; clusters?: number; /** Clusters round the feet of what stands about, shelves up the walls, strands from the ceiling. */ about?: number; climb?: number; hang?: number; motes?: number; spawn?: V3 } = {}) {
    const { min, max } = (this.b as unknown as World).bounds, sp = o.spawn ?? [0, 0, max[2] - 3], big = Math.min(2.4, Math.max(1, (w0(min, max)) / 900)), away = (x: number, z: number, d: number) => Math.hypot(x - sp[0], z - sp[2]) > d, w = max[0] - min[0], d = max[2] - min[2];
    if (o.beyond) for (let i = 0, n = 11; i < n; i++) { const a = (i / n) * 6.283 + this.r(-0.2, 0.2), k = this.r(1.12, 1.5); this.giant((min[0] + max[0]) / 2 + Math.sin(a) * w * 0.5 * k * 1.25, (min[2] + max[2]) / 2 + Math.cos(a) * d * 0.5 * k * 1.25, this.r(6, 13), { solid: false }); }
    const edge = (inset: number): [number, number] => { const u = this.r(0, 1), s = Math.floor(this.r(0, 4)); return s === 0 ? [min[0] + inset, min[2] + u * d] : s === 1 ? [max[0] - inset, min[2] + u * d] : [min[0] + u * w, s === 2 ? min[2] + inset : max[2] - inset]; };
    for (let i = 0, got = 0; i < 90 && got < (o.giants ?? 6); i++) { const [x, z] = edge(this.r(1, 1.6 + i * 0.07)); if (!away(x, z, 6) || !this.free(x, z, 1.1)) continue; got++; const y = this.floor(x, z); this.giant(x, z, o.ceil ? Math.min(o.ceil - 0.6, this.r(3, 4.4)) : this.r(3.2, 5), { y }).veins(x, z, this.r(1.6, 2.8), 7, y + 0.004).cluster(x + this.r(-0.8, 0.8), z + this.r(-0.8, 0.8), 6, 0.6, { y, k: 1.6 }); }
    for (let i = 0, got = 0; i < 90 && got < (o.clusters ?? 14); i++) { const [x, z] = edge(this.r(0.3, 3)); if (!this.free(x, z, 0.35)) continue; got++; const y = this.floor(x, z); this.cluster(x, z, 4 + Math.floor(this.r(0, 5)), this.r(0.3, 0.7), { y, k: 1.6 }); if (got % 3 === 0) this.veins(x, z, this.r(1, 2.2), 5, y + 0.004); }
    // And where he can see it from the start: round the feet of whatever stands about.
    const about = [...(this.b as unknown as World).props.values()].filter((p) => p.center.y - p.size.y / 2 < 0.3 && p.size.y > 0.5 && !p.def.bot); for (let i = 0, got = 0; i < 160 && got < (o.about ?? 18 * big) && about.length; i++) { const p = about[Math.floor(this.r(0, about.length))]!; if (i % 2 && away(p.center.x, p.center.z, 15)) continue; /* half of it near the door */ const a = this.r(0, 6.28), k = Math.max(p.size.x, p.size.z) * 0.6 + 0.45, x = p.center.x + Math.sin(a) * k, z = p.center.z + Math.cos(a) * k; if (x < min[0] || x > max[0] || z < min[2] || z > max[2] || !away(x, z, 2.5) || !this.free(x, z, 0.1)) continue; got++; const y = this.floor(x, z); this.cluster(x, z, 5, 0.45, { y, k: this.r(1.4, 2.4) }); if (got % 2) this.veins(x, z, this.r(1.4, 2.8), 7, y + 0.004); } this.climb(o.climb ?? Math.round(11 * big), { ceil: o.ceil });
    if (o.ceil) for (let i = 0; i < (o.hang ?? 6); i++) this.hang(this.r(min[0] + 1.5, max[0] - 1.5), o.ceil - 0.03, this.r(min[2] + 1.5, max[2] - 1.5), 5, 0.8, Math.min(1.8, o.ceil - 2.9)); return this.motes(o.motes);
  }
}

// ── words for writing waves with; both halves of act three (outbreak.ts, outbreak-b.ts) use them ──
/** Weights for scale: shambler 1, runner 0.7, puffer 1.2, spitter 1.3, husk 2, mother 5, boss 30. Eight at once on a phone, so a bigger wave is a longer one. */
/** How fast they really come, against the timetable in the levels. One knob for the whole act: under 1 is a crowd. */
const PACE = 0.72;
export const g = (kind: string, count: number, delay = 0, gap = 1.1, at?: number): WaveGroup => ({ bot: `fun_${kind}` as BotId, count, delay: delay * PACE, gap: gap * PACE, at });
export const wave = (title: string, sub: string, ...groups: WaveGroup[]): Wave => ({ title, sub, groups });
/** The later the wave, the less anybody waits for anybody. On a phone the ninth still queues. */
export const sooner = (d: InvasionDef) => { d.waves.forEach((w, i, all) => { if (!w.boss) for (const q of w.groups) q.delay = (q.delay ?? 0) * (0.9 - (0.22 * i) / all.length); }); return d; };
export const at = (x: number, z: number, y = 0): Arrival => ({ p: [x, y, z], how: 'sprout' });
export const grow = (seed: number, o: Parameters<Growth['overrun']>[0], more?: (s: Growth) => void) => (b: LevelBuilder) => { const s = new Growth(b, seed); more?.(s); s.overrun(o); s.done(); };

/** Dressed by hand: only a little of the automatic kind on top. */
export const byHand = (seed: number, spawn: V3, more: (s: Growth) => void, o: Parameters<Growth['overrun']>[0] = {}) => grow(seed, { spawn, giants: 0, clusters: 8, about: 8, climb: 8, hang: 0, ...o }, more);
export const inside = (seed: number, ceil: number, spawn: V3, more?: (s: Growth) => void) => grow(seed, { ceil, spawn }, more), outside = (seed: number, spawn: V3, more?: (s: Growth) => void) => grow(seed, { beyond: true, spawn }, more);
