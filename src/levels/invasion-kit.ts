import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ColliderSpec, LevelBuilder, Prop, V3 } from '../core/types';
import type { PropId } from '../core/catalog';
import { Sculpt, type Surf } from '../core/sculpt';
import type { SignStyle } from '../core/mats';
import { clamp, damp, makeRng } from '../core/math';
import { getProp } from '../props';
import { FUSED, fuse, fusible } from '../props/smash/fuse';
import { extra, type Bit, type Thing } from '../props/extra';
import { beamMat, fade } from './kit';

/** What they fly, what holds it together, and the colour everything of theirs is lit in. */
const HULL: Surf = ['gunmetal', '#8a97a2'], HULL2: Surf = ['gunmetal', '#6b7680'], DARK: Surf = ['gunmetal', '#2b3138'], BELLY: Surf = ['matte', '#4d5a5e'], PATCH: Surf = ['paint', '#c9422e'], CHROME: Surf = ['chrome', '#b9e8c4'], LIME: Surf = ['glow', '#8dff6a'], AMBER: Surf = ['glow', '#ffc24a'], SOOT: Surf = ['matte', '#15121a'], GREEN = new THREE.Color(0x8dff6a);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

/** A flying saucer one metre in radius, rim at y 0, door underneath. */
function disc(s: Sculpt) {
  s.lathe(BELLY, [[0, -0.17], [0.22, -0.18], [0.4, -0.14], [0.8, -0.05], [1, 0]], undefined, 28).lathe(HULL, [[1, 0], [0.985, 0.035], [0.7, 0.12], [0.42, 0.19], [0.32, 0.22]], undefined, 28).torus(HULL2, 0.99, 0.022, { r: [Math.PI / 2, 0, 0] }, 6.3, 28).torus(DARK, 0.33, 0.025, { p: [0, 0.215, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 20).sphere(CHROME, 0.31, { p: [0, 0.2, 0], s: [1, 0.72, 1] }, 16);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; s.sphere(i % 2 ? AMBER : LIME, 0.042, { p: [Math.cos(a) * 0.86, -0.055, Math.sin(a) * 0.86] }, 7); if (i % 2) s.box(HULL2, 0.5, 0.012, 0.018, { p: [Math.cos(a) * 0.68, 0.135, Math.sin(a) * 0.68], r: [0, -a, -0.24] }); }
  s.torus(LIME, 0.2, 0.018, { p: [0, -0.183, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 20).cyl(SOOT, 0.19, 0.19, 0.01, { p: [0, -0.18, 0] }, 'y', 18).box(PATCH, 0.2, 0.014, 0.15, { p: [0.5, 0.182, 0.3], r: [0.1, 0.5, -0.25] }).cyl(HULL2, 0.008, 0.012, 0.3, { p: [0.12, 0.5, 0] }, 'y', 5).sphere(PATCH, 0.028, { p: [0.12, 0.66, 0] }, 7);
}

/** Cut like a cake, all parts together, or it comes apart into a hull and a pair of legs that cannot get out of each other's way. */
function shells(list: readonly THREE.BufferGeometry[], n = 4): THREE.BufferGeometry[] {
  const box = new THREE.Box3(), c = new THREE.Vector3(); for (const g of list) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute)); box.getCenter(c);
  return list.flatMap((g) => {
    const p = g.attributes.position!, tris: number[][] = Array.from({ length: n }, () => []); for (let i = 0; i < p.count; i += 3) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p.getX(i + k) / 3; z += p.getZ(i + k) / 3; } tris[Math.min(n - 1, Math.floor((Math.atan2(z - c.z, x - c.x) / 6.2832 + 0.5) * n))]!.push(i, i + 1, i + 2); }
    return tris.flatMap((l, q) => { if (!l.length) return []; const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const s = a.itemSize, v = new (a.array.constructor as Float32ArrayConstructor)(l.length * s); l.forEach((from, to) => { for (let j = 0; j < s; j++) v[to * s + j] = a.array[from * s + j]!; }); o.setAttribute(k, new THREE.BufferAttribute(v, s, a.normalized)); } o.userData.bit = `shell${q}`; return [o]; });
  });
}

/** Everything of theirs is cut like that, and a cake that has been shot does not stay on the plate. */
export const APART: Pick<Thing, 'throws'> = { throws: { shell0: { up: 4.6, spin: 5, sound: 'clank' }, shell1: { out: -1.8, up: 3, spin: 4 }, shell2: { out: 3, up: 5.4, spin: 7, sound: 'clank' }, shell3: { out: 0.8, up: 3.6, spin: 6 } } };

/** Their notices are on sticks. */
export const STICK: Thing = { name: 'Diplomatic Note', mat: 'metal', hp: 40, value: 3, bits: 3 };

/** Alien dressing on top of somebody else's level: everything that keeps still ends up in two meshes. Call done() last. */
export class Site {
  readonly rng: () => number; protected geos: { low: THREE.BufferGeometry[]; high: THREE.BufferGeometry[] } = { low: [], high: [] }; /** What they ended up in. */ protected meshes: { low?: THREE.Mesh; high?: THREE.Mesh } = {}; protected rest = new THREE.Group(); private cols: ColliderSpec[] = []; private now: { geos: THREE.BufferGeometry[]; rest: THREE.Mesh[]; cols: ColliderSpec[]; plates: ColliderSpec[] } | null = null; private things: { o: Thing; geos: THREE.BufferGeometry[]; rest: THREE.Mesh[]; cols: ColliderSpec[]; plates: ColliderSpec[] }[] = []; private doors: { x: number; z: number; r: number; f: (p: Prop) => void }[] = [];
  constructor(readonly b: LevelBuilder, seed = 9) { this.rng = makeRng(seed); }
  r(a: number, b: number) { return a + (b - a) * this.rng(); }
  /** `low` casts a shadow, `high` (roofs, sky) does not. */
  put(o: THREE.Object3D, at?: { p?: V3; r?: V3; s?: number }, low = true) {
    _m.compose(new THREE.Vector3(...((at?.p ?? [0, 0, 0]) as [number, number, number])), _q.setFromEuler(_e.set(...((at?.r ?? [0, 0, 0]) as [number, number, number]))), new THREE.Vector3().setScalar(at?.s ?? 1)); const to = _m.clone(), list = low ? this.geos.low : this.geos.high, n0 = list.length, own: { mat: THREE.Material; geo: THREE.BufferGeometry }[] = []; o.updateMatrixWorld(true);
    o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; const mat = m.material as THREE.Material, geo = m.geometry.clone().applyMatrix4(to.clone().multiply(m.matrixWorld)); if (mat === FUSED) list.push(geo); else if (fusible(mat)) own.push({ mat, geo }); else { const k = new THREE.Mesh(geo, mat); k.renderOrder = m.renderOrder; this.rest.add(k); this.now?.rest.push(k); } }); if (own.length) list.push(...(this.now ? own.map((g) => fuse([g])) /* a piece each */ : [fuse(own)])); if (this.whole) list.splice(n0, list.length, ...shells(list.slice(n0))); if (this.now) this.now.geos.push(...list.slice(n0)); return this;
  }
  art(f: (s: Sculpt) => void, at?: Parameters<Site['put']>[1], low = true) { const s = new Sculpt(); f(s); return this.put(s.build(), at, low); }
  /** What they left lying about breaks too: Frame.breaks, for a Site. A model is a piece per part, what art() draws one per surface. */
  breaks(o: Thing, draw: (s: this) => void) { const t = (this.now = { geos: [], rest: [], cols: [], plates: [] } as NonNullable<Site['now']>); draw(this); this.now = null; this.things.push({ o, ...t }); return this; }
  /** Colliders go by the boxes of what was drawn, unless there are some. */
  private stand() {
    const starts = new Map<THREE.BufferGeometry, number>(); for (const l of Object.values(this.geos)) { let n = 0; for (const g of l) { starts.set(g, n); n += g.attributes.position!.count; } }
    return this.things.map(({ o, geos, rest, cols, plates }) => {
      const all = new THREE.Box3(), at = new THREE.Vector3(), bits = [...geos, ...rest.map((m) => m.geometry)].map((g): Bit => { const b = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute); all.union(b); return { mesh: null, start: starts.get(g) ?? 0, count: g.attributes.position!.count, tag: g.userData.bit ?? '', mid: b.getCenter(new THREE.Vector3()), size: b.getSize(new THREE.Vector3()) }; }), size = all.getSize(new THREE.Vector3());
      all.getCenter(at).setY(all.min.y); for (const b of bits) b.mid.sub(at); const own = cols.map((c): ColliderSpec => { const [x, y, z] = c.p ?? [0, 0, 0]; return { ...c, p: [x - at.x, y - at.y, z - at.z] }; }); if (!own.length) own.push({ k: 'box', half: [size.x / 2, size.y / 2, size.z / 2], p: [0, size.y / 2, 0] });
      this.b.stand(extra(o, { bits, cols: own, kids: [], plates }, size, own), [at.x, at.y, at.z], 0, cols, plates); return (low: THREE.Mesh | null, high: THREE.Mesh | null) => { geos.forEach((g, i) => (bits[i]!.mesh = this.geos.low.includes(g) ? low : high)); rest.forEach((m, i) => (bits[geos.length + i]!.mesh = m)); };
    });
  }
  sign(text: string, w: number, h: number, p: V3, ry = 0, st: SignStyle = {}, glow = false) { this.plate(w, h, p, ry); return this.art((s) => s.box(DARK, w + 0.08, h + 0.08, 0.05, { p: [0, 0, -0.035] }).sign(text, w, h, { bg: '#16241a', fg: '#a8ff7a', border: '#a8ff7a', ...st }, {}, glow), { p, r: [0, ry, 0] }); }
  /** Theirs are metal too. */ protected plate(w: number, h: number, p: V3, ry: number) { const c = { k: 'box', half: [w / 2, h / 2, 0.02], p, ry } as const; this.b.chime(c); this.now?.plates.push(c); }
  /** A sign on a stick. With `o` the stick breaks. */
  post(text: string, w: number, h: number, x: number, z: number, ry = 0, st: SignStyle = {}, o?: Thing): this { if (o) return this.breaks(o, (s) => s.post(text, w, h, x, z, ry, st).solid({ k: 'cyl', r: 0.07, h: 1.3, p: [x - Math.sin(ry) * 0.07, 0.65, z - Math.cos(ry) * 0.07] })); this.art((s) => s.cyl(DARK, 0.035, 0.045, 1.3, { p: [0, 0.65, -0.07] }, 'y', 6), { p: [x, 0, z], r: [0, ry, 0] }); return this.sign(text, w, h, [x, 1.2, z], ry, st); }
  solid(...c: ColliderSpec[]) { this.cols.push(...c); this.now?.cols.push(...c); return this; }
  cable(pts: readonly V3[], r = 0.06) { return this.art((s) => { s.pipe(DARK, pts, r, pts.length * 5, 5); const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...(p as [number, number, number])))); for (let i = 1; i < pts.length * 2; i++) { const p = c.getPoint(i / (pts.length * 2)); s.sphere(i % 3 ? LIME : AMBER, r * 1.5, { p: [p.x, p.y, p.z] }, 6); } }, undefined, false); }
  /** A cable that lies about: it breaks, hit along its own way, and comes off with what is at its first point. */
  lead(pts: readonly V3[], r = 0.06) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...(p as [number, number, number])))), n = Math.ceil(c.getLength() / 0.45); return this.breaks({ name: 'Loose Connection', mat: 'metal', hp: 20, value: 2, bits: 5, soft: true, shy: true, tied: [pts[0]!] }, (s) => s.cable(pts, r).solid(...Array.from({ length: n }, (_, i): ColliderSpec => ({ k: 'ball', r: 0.14, p: c.getPointAt((i + 0.5) / n).toArray() })))); }
  /** Something of theirs that already exists as a robot part, as scenery. */
  relic(id: PropId, p: V3, r: V3, s = 1) { this.whole = !!this.now; this.put(getProp(id).model(0), { p, r, s }); this.whole = false; return this; }
  private whole = false;

  /** Light shaft from y0 down to y1. Returns a way to make it flare. */
  shaft(x: number, y0: number, z: number, y1: number, r0: number, r1: number, k = 0.16) {
    const h = y0 - y1, mat = beamMat(0x7dff5a, k), g = fade(new THREE.CylinderGeometry(r0, r1, h, 18, 6, true), (_x, y) => 0.25 + 0.75 * (y / h + 0.5)), m = new THREE.Mesh(g, mat), base = mat.color.clone(), in_ = (e: { x: number; z: number }) => clamp((Math.hypot(e.x - x, e.z - z) - r1 * 0.8) / 2.5, 0.12); /* standing in it, it is a green wall over the whole screen */ m.position.set(x, (y0 + y1) / 2, z); m.renderOrder = 3; this.b.statics(m, []); let hot = 0;
    this.b.tick((dt, t) => { hot = damp(hot, 0, 3, dt); mat.color.copy(base).multiplyScalar((0.8 + 0.2 * Math.sin(t * 2.6) + hot * 3) * in_(this.b.playerEye)); }); return () => { hot = 1; };
  }
  /** Hangs in the sky, bobbing. `beam` is how far down its light reaches. */
  saucer(p: V3, r: number, o: { beam?: number; tilt?: V3; spin?: number } = {}) {
    const s = new Sculpt(); disc(s); const parts: { mat: THREE.Material; geo: THREE.BufferGeometry }[] = []; s.build().traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) parts.push({ mat: m.material as THREE.Material, geo: m.geometry }); });
    const m = new THREE.Mesh(fuse(parts), FUSED), spin = new THREE.Group(); m.scale.setScalar(r); spin.add(m); spin.rotation.set(...((o.tilt ?? [0, 0, 0]) as [number, number, number])); spin.position.set(...(p as [number, number, number])); this.b.statics(spin, [{ k: 'cyl', r: r * 0.95, h: r * 0.3, p }], 'metal');
    this.b.tick((dt, t) => { m.rotation.y += dt * (o.spin ?? 0.35); spin.position.y = p[1] + Math.sin(t * 0.7 + p[0]) * 0.35; }); return o.beam === undefined ? () => {} : this.shaft(p[0], p[1] - r * 0.17, p[2], o.beam, r * 0.2, r * 0.42);
  }
  /** Came through the roof and stopped there. Robots drop out of its door: use drop(x, z, ...) as the arrival. `plaster` is what the ceiling was made of. */
  breach(x: number, ceil: number, z: number, r: number, plaster: Surf, o: { tilt?: V3; shaft?: boolean } = {}) {
    const n = 13, hole = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.283, k = r * (i % 2 ? this.r(1.06, 1.2) : this.r(0.86, 0.98)); if (i) hole.lineTo(Math.cos(a) * k, Math.sin(a) * k); else hole.moveTo(k, 0); }
    this.art((s) => {
      s.geo(SOOT, new THREE.ShapeGeometry(hole).rotateX(Math.PI / 2), { p: [0, -0.03, 0] });
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.283, k = r * this.r(0.98, 1.1), l = this.r(0.5, 1.2) * Math.min(1, r / 2.5); s.box(plaster, l, 0.09, this.r(0.4, 0.9), { p: [Math.cos(a) * k, -l * 0.3, Math.sin(a) * k], r: [0, -a, this.r(0.5, 1.1)] }); if (i % 3 === 0) s.pipe(DARK, [[Math.cos(a) * k, 0, Math.sin(a) * k], [Math.cos(a) * k * 1.05, -l * 1.6, Math.sin(a) * k * 1.05], [Math.cos(a + 0.2) * k * 0.95, -l * 2.2, Math.sin(a + 0.2) * k]], 0.03, 8, 4).sphere(AMBER, 0.05, { p: [Math.cos(a + 0.2) * k * 0.95, -l * 2.2, Math.sin(a + 0.2) * k] }, 6); }
    }, { p: [x, ceil, z] }, false).art(disc, { p: [x, ceil + r * 0.06, z], r: o.tilt ?? [0.1, 0.4, 0.12], s: r }, false);
    const flare = o.shaft === false ? () => {} : this.shaft(x, ceil - r * 0.12, z, 0.02, r * 0.2, Math.max(0.9, r * 0.36), 0.13); this.door(x, z, 2.2, (p) => { flare(); this.b.audio.play('whoosh', { pos: p.pos, gain: 0.5, pitch: 0.7 }); }); this.ring(x, z, Math.max(0.9, r * 0.36));
    return this;
  }
  /** Light on the floor where they land. */
  ring(x: number, z: number, r: number, y = 0.012) { return this.art((s) => s.geo(LIME, new THREE.RingGeometry(r - 0.05, r, 28).rotateX(-Math.PI / 2), { p: [x, y, z] }), undefined, false); }
  /** Manhole they climb out of. Arrive at y -1.3 with how 'walk'. */
  drain(x: number, z: number, y = 0) { this.art((s) => { s.cyl(SOOT, 0.7, 0.7, 0.012, { p: [0, 0.012, 0] }, 'y', 20).torus(DARK, 0.74, 0.07, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 20).torus(LIME, 0.62, 0.025, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 20).cyl(HULL2, 0.72, 0.72, 0.07, { p: [1.25, 0.05, 0.5], r: [0.05, 0, 0.08] }, 'y', 20).torus(DARK, 0.4, 0.03, { p: [1.25, 0.1, 0.5], r: [Math.PI / 2, 0, 0] }, 6.3, 14); }, { p: [x, y, z] }); return this.door(x, z, 1.6, (p) => { this.b.fx.burst(p.pos.clone().setY(y + 0.2), 'steam', 10, 1.2); this.b.audio.play('clank', { pos: p.pos, gain: 0.7 }); }); }
  /** Half in the ground, nose first, smoking. */
  wreck(x: number, z: number, r: number, ry = 0, /** Then it breaks, and stops smoking. */ o?: Thing) {
    this.art((s) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, k = r * this.r(0.75, 1.05); s.ico(['matte', this.rng() < 0.5 ? '#5a4a3a' : '#463a30'], this.r(0.3, 0.7), 0, { p: [Math.cos(a) * k, 0.05, Math.sin(a) * k * 0.7], s: [1.3, 0.6, 1] }); } }, { p: [x, 0, z], r: [0, ry, 0] });
    let out = false; const hull = () => { this.whole = !!this.now; this.art(disc, { p: [x, r * 0.24, z], r: [0.52, ry, 0], s: r }); this.whole = false; this.solid({ k: 'cyl', r: r * 0.7, h: r * 0.9, p: [x, r * 0.3, z] }); }; if (o) this.breaks({ ...o, also: () => { out = true; } }, hull); else hull();
    const at = new THREE.Vector3(x, r * 0.5, z), up = new THREE.Vector3(0.3, 1.4, 0); let t = 1; this.b.tick((dt) => { if (!out && (t -= dt) < 0) { t = 0.35; this.b.fx.smoke(at, up, 0.9, 0x4a5a48, 2.6); } }); return this;
  }
  /** Do something when a robot turns up within r of here: a splash, a bang, a door. */
  door(x: number, z: number, r: number, f: (p: Prop) => void) { this.doors.push({ x, z, r, f }); return this; }
  /** Their light in our lamps: nothing new to light, so nothing it costs. */
  lamps(k = 0.6, power = 1, color = GREEN) { for (const o of this.b.scene.children) { const l = o as THREE.PointLight; if (!l.isPointLight) continue; l.color.lerp(color, k); l.intensity *= power; const base = l.intensity, ph = l.position.x + l.position.z; this.b.tick((_dt, t) => { const w = Math.sin(t * 1.7 + ph); l.intensity = base * (0.9 + 0.1 * w - (Math.sin(t * 23 + ph) > 0.7 && Math.sin(t * 0.61 + ph) > 0.93 ? 0.45 : 0)); }); } return this; }
  done() {
    const own = this.stand(); for (const k of ['low', 'high'] as const) { const list = this.geos[k]; if (!list.length) continue; const m = (this.meshes[k] = new THREE.Mesh(list.length > 1 ? mergeGeometries(list)! : list[0]!, FUSED)); m.castShadow = k === 'low'; m.receiveShadow = k === 'low'; this.rest.add(m); } for (const f of own) f(this.meshes.low ?? null, this.meshes.high ?? null); this.b.statics(this.rest, this.cols, 'metal');
    if (this.doors.length) this.b.tick(() => { for (const p of this.b.bots) { const s = p.state; if (s.came || p.bot!.age > 0.3 || p.def.bot!.still) continue; s.came = true; for (const d of this.doors) if (Math.hypot(p.pos.x - d.x, p.pos.z - d.z) < d.r) { d.f(p); break; } } });
  }
}
