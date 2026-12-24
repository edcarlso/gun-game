import * as THREE from 'three';
import type { ColliderSpec } from '../core/types';
import { clamp, rand, smooth } from '../core/math';
import { FUSED } from '../props/smash/fuse';
import type { World } from './world';

/** What a giant takes: three rounds of the cheapest pistol, or a third of a shotgun. */
const STAND = 55, /** Metres a cell. */ CELL = 2, PAD = 6, /** Bigger than this and it is looked at every time instead of sitting in a cell. */ WIDE = 1.6;
/** So many are drawn on their way down or shrivelling at once. The rest just go. */ const FALLS = 5, FRY = 24, LIT = 6;
/** Breaks a frame. A nuke in the store has nine hundred to get through. */ const RUSH = 50;
/** Seconds: on its way over, by the root of its height. How far over it is when the hat arrives, radians. */ const TOPPLE = 0.42, DOWN = 1.12;
/** How long a small one takes to shrivel; what a giant that is alight loses a second, and how much fire that takes. */ const CRISP = 0.65, SMOULDER = 14, KINDLE = 14;

/** Whoever draws one says which vertices are its own. One mushroom, whatever its size: `x`, `z`, `lo`, `hi` and `r` are an upright cylinder round all of it (a giant's: round the stem). */
export interface Shroom {
  parts: { m: THREE.Mesh; from: number; n: number }[]; /** What would not fuse. */ loose: THREE.Object3D[];
  x: number; z: number; lo: number; hi: number; r: number; /** Where it is attached: what it shrivels towards. */ root: number;
  /** Giants only. */ cap?: { x: number; y: number; z: number; r: number; h: number }; /** Colliders of its own. They go when it goes. */ stem?: ColliderSpec;
  colors: readonly number[]; hp: number; /** Up, whole, and can be shot. */ on: boolean; ray: number; heat: number;
  /** Not in any mesh of the scenery and on the move: puts its middle into `at` and says how big it is, 0 for not there. */ follow?: (at: THREE.Vector3) => number; hide?: () => void;
}
export const shroom = (o: Partial<Shroom>): Shroom => ({ parts: [], loose: [], x: 0, z: 0, lo: 0, hi: 0, r: 0, root: 0, colors: [0xe9dcba], hp: STAND, on: false, ray: 0, heat: 0, ...o });
/** What went through it. `damage` 0: the small shot, which giants do not notice. `foe`: nobody gets the credit. */
export interface Prune { damage: number; fire?: boolean; build?: string; foe?: boolean }
interface Due { s: Shroom; t: number; damage: number; x: number; z: number; by: Prune }
interface Fall { o: THREE.Group; t: number; len: number; axis: THREE.Vector3; s: Shroom; burnt: boolean; puff: number }
interface Fry { s: Shroom; t: number; puff: number; was: { pos: Float32Array; col: Float32Array }[]; at: THREE.Vector3[] }

const _p = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), FAR = Infinity;
/** Metres along the ray to an upright cylinder, or Infinity. */
function tube(x: number, z: number, r: number, lo: number, hi: number, o: THREE.Vector3, d: THREE.Vector3, len: number) {
  const ox = o.x - x, oz = o.z - z, a = d.x * d.x + d.z * d.z, c = ox * ox + oz * oz - r * r; let t0 = 0, t1 = len;
  if (a < 1e-9) { if (c > 0) return FAR; } else { const b = ox * d.x + oz * d.z, q = b * b - a * c; if (q < 0) return FAR; const s = Math.sqrt(q); t0 = Math.max(t0, (-b - s) / a); t1 = Math.min(t1, (-b + s) / a); if (t0 > t1) return FAR; }
  if (Math.abs(d.y) < 1e-9) return o.y < lo || o.y > hi ? FAR : t0; const u = (lo - o.y) / d.y, v = (hi - o.y) / d.y; t0 = Math.max(t0, Math.min(u, v)); return t0 > Math.min(t1, Math.max(u, v)) ? FAR : t0;
}
/** The same to a hat: the upper half of an egg, and a bit of brim. */
function dome(k: NonNullable<Shroom['cap']>, o: THREE.Vector3, d: THREE.Vector3, len: number) {
  const ox = (o.x - k.x) / k.r, oy = (o.y - k.y) / k.h, oz = (o.z - k.z) / k.r, dx = d.x / k.r, dy = d.y / k.h, dz = d.z / k.r, a = dx * dx + dy * dy + dz * dz, b = ox * dx + oy * dy + oz * dz, q = b * b - a * (ox * ox + oy * oy + oz * oz - 1); if (q < 0) return FAR;
  const s = Math.sqrt(q); let t0 = Math.max(0, (-b - s) / a), t1 = Math.min(len, (-b + s) / a); if (Math.abs(dy) < 1e-9) { if (oy < -0.2) return FAR; } else { const u = (-0.2 - oy) / dy; if (dy > 0) t0 = Math.max(t0, u); else t1 = Math.min(t1, u); } return t0 > t1 ? FAR : t0;
}
/** A bucket that refills: how many of something a second, and how many at once. */
class Ration { private left: number; constructor(private most: number, private rate: number) { this.left = most; } take(n = 1) { if (this.left < n) return false; this.left -= n; return true; } fill(dt: number) { this.left = Math.min(this.most, this.left + dt * this.rate); } }

/**
 * Act three's scenery, as something that can be shot. Everything it grows is fused into two meshes per place and stays that way: a broken mushroom is its own few vertices moved onto one spot, sent to the
 * card by themselves. No body, no object and no draw call each; bullets find them by a grid of cells after the real raycast has said how far they get, so they stop nothing and nobody aims at them.
 */
export class Shrooms {
  readonly all: Shroom[] = []; private readonly wide: Shroom[] = []; private readonly cells: (Shroom[] | undefined)[]; private readonly x0: number; private readonly z0: number; private readonly nx: number; private readonly nz: number;
  private ray = 0; private due: Due[] = []; private falls: Fall[] = []; private frying: Fry[] = []; private lit: Shroom[] = [];
  /** Goo and chunks; a few specks; noise. */ private readonly juice = new Ration(8, 16); private readonly specks = new Ration(16, 50); private readonly noise = new Ration(3, 13);
  /** `ruined`: one more, and what with if that is not what he is holding. */
  constructor(private w: World, private ruined: (build?: string) => void) { const { min, max } = w.bounds; this.x0 = min[0] - PAD; this.z0 = min[2] - PAD; this.nx = Math.ceil((max[0] - min[0] + PAD * 2) / CELL); this.nz = Math.ceil((max[2] - min[2] + PAD * 2) / CELL); this.cells = new Array(this.nx * this.nz); }

  /** They are up: from now on they can be hit. `x`, `y`, `z`: where the thing they were drawn in stands. */
  plant(list: readonly Shroom[], x = 0, y = 0, z = 0) {
    this.felt = null; for (const s of list) {
      s.on = true; s.x += x; s.z += z; s.lo += y; s.hi += y; s.root += y; if (s.cap) { s.cap.x += x; s.cap.y += y; s.cap.z += z; } this.all.push(s); if (s.stem) this.w.soften(s.stem);
      const i0 = Math.floor((s.x - s.r - this.x0) / CELL), i1 = Math.floor((s.x + s.r - this.x0) / CELL), j0 = Math.floor((s.z - s.r - this.z0) / CELL), j1 = Math.floor((s.z + s.r - this.z0) / CELL);
      if (s.cap || s.follow || s.r > WIDE || i0 < 0 || j0 < 0 || i1 >= this.nx || j1 >= this.nz) { this.wide.push(s); continue; } for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (this.cells[j * this.nx + i] ??= []).push(s);
    }
    /* and what it was meant to grow on may be long gone */ for (const p of this.w.bared) this.shed(p, { damage: 1e6, foe: true });
  }
  /** Somebody else is taking them away: not there any more, as far as bullets and feet are concerned. */
  drop(list: readonly Shroom[]) { for (const s of list) { s.on = false; if (s.stem) this.w.uproot(s.stem); s.stem = undefined; } }

  /** What they grew on is coming down, and takes them along as they are: drawn by somebody else from here on, and in the book already. */
  bury(over: (x: number, z: number) => boolean, by: Prune) { for (const s of this.all) if (s.on && !s.follow && s.hi > 0.4 && over(s.x, s.z)) this.gone(s, by); }

  /** Moss and threads, which nobody shoots: per mesh, nine numbers a triangle that is not on the floor and no mushroom's, and where it is in there. Once, when the first thing goes that has something to lose. */
  private felt: { m: THREE.Mesh; at: number[]; mid: Float32Array }[] | null = null;
  private moss() {
    if (this.felt) return this.felt; const own = new Map<THREE.Mesh, Uint8Array>(); for (const s of this.all) for (const { m, from, n } of s.parts) { let o = own.get(m); if (!o) own.set(m, (o = new Uint8Array(m.geometry.attributes.position!.count))); o.fill(1, from, from + n); }
    return (this.felt = [...own].filter(([m]) => !m.geometry.index).map(([m, o]) => { m.updateWorldMatrix(true, false); const a = m.geometry.attributes.position!.array, at: number[] = [], mid: number[] = [], { x, y, z } = _p.setFromMatrixPosition(m.matrixWorld); for (let i = 0; i < o.length; i += 3) { if (o[i]) continue; const v = i * 3, h = (a[v + 1]! + a[v + 4]! + a[v + 7]!) / 3 + y; if (h < 0.1) continue; at.push(i); mid.push((a[v]! + a[v + 3]! + a[v + 6]!) / 3 + x, h, (a[v + 2]! + a[v + 5]! + a[v + 8]!) / 3 + z); } return { m, at, mid: new Float32Array(mid) }; }));
  }
  /** Is this corner of that mesh a mushroom's? */
  owns(m: THREE.Mesh) { const l = this.all.flatMap((s) => (s.on ? s.parts.filter((q) => q.m === m) : [])); return (i: number) => l.some((q) => i >= q.from && i < q.from + q.n); }
  /** What stood here is in pieces: whatever grew on it, or hung from it, does not wait for an invitation. What grows on the floor beside it stays. */
  shed(p: { pos: THREE.Vector3; quat: THREE.Quaternion; size: THREE.Vector3; solids: readonly ColliderSpec[] }, by: Prune, dir?: THREE.Vector3, /** Moss and threads too. Not off something that is still there. */ felt = true) {
    const { x: w, y: h, z: d } = p.size, b = new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2)), l = new THREE.Vector3(); /* some are solid well behind what is drawn */ for (const c of p.solids) { const [x, y, z] = c.p ?? [0, 0, 0], [hx, hy, hz] = c.k === 'box' ? c.half : c.k === 'ball' ? [c.r, c.r, c.r] : c.axis === 'x' ? [c.h / 2, c.r, c.r] : c.axis === 'z' ? [c.r, c.r, c.h / 2] : [c.r, c.h / 2, c.r], a = c.k === 'box' ? (c.ry ?? 0) : 0, C = Math.abs(Math.cos(a)), S = Math.abs(Math.sin(a)); b.expandByPoint(l.set(x - hx * C - hz * S, y - hy, z - hx * S - hz * C)).expandByPoint(l.set(x + hx * C + hz * S, y + hy, z + hx * S + hz * C)); }
    const inv = p.quat.clone().invert(), far = b.min.length() + b.max.length() + 1, near = (x: number, z: number) => Math.abs(x - p.pos.x) < far && Math.abs(z - p.pos.z) < far, on = (x: number, y: number, z: number, side: number, lo: number, over: number) => { l.set(x, y, z).sub(p.pos).applyQuaternion(inv); return l.x > b.min.x - side && l.x < b.max.x + side && l.z > b.min.z - side && l.z < b.max.z + side && l.y > lo && l.y < b.max.y + over; }; let k = 0; const now = this.w.time;
    for (const s of this.all) if (s.on && !s.follow && near(s.x, s.z) && on(s.x, s.root, s.z, s.cap ? 0 : Math.min(0.6, s.r * 0.6 + 0.3), s.root > s.lo ? -0.15 : 0.12, 0.15)) this.due.push({ s, t: now + 0.02 + 0.015 * k++, damage: by.damage, x: s.x - (dir?.x ?? 0), z: s.z - (dir?.z ?? 0), by }); if (k) this.due.sort((a, b) => a.t - b.t);
    if (felt) for (const { m, at, mid } of this.moss()) { const q = m.geometry.attributes.position as THREE.BufferAttribute, a = q.array as Float32Array; let any = false; at.forEach((i, n) => { const x = mid[n * 3]!, y = mid[n * 3 + 1]!, z = mid[n * 3 + 2]!; if (!near(x, z) || !on(x, y, z, 0.1, 0.12, 0.3)) return; a.fill(0, i * 3, i * 3 + 9); q.addUpdateRange(i * 3, 9); any = true; mid[n * 3 + 1] = -99; }); if (any) q.needsUpdate = true; }
  }

  // ── what finds them ──
  /** Everything along the way of a bullet, `len` metres of it. True if there was anything. */
  prune(o: THREE.Vector3, d: THREE.Vector3, len: number, by: Prune): boolean {
    let any = false; const n = ++this.ray;
    for (const s of this.wide) {
      if (!s.on) continue; if (s.follow) { const r = s.follow(_c); if (!r) continue; const t = clamp(_p.copy(_c).sub(o).dot(d), 0, len); if (_p.copy(o).addScaledVector(d, t).distanceToSquared(_c) < r * r) { any = true; this.small(s, d, by); } continue; }
      const t = Math.min(tube(s.x, s.z, s.r, s.lo, s.hi, o, d, len), s.cap ? dome(s.cap, o, d, len) : FAR); if (t === FAR || (s.cap && !by.damage)) continue; any = true; if (s.cap) this.ding(s, by.damage, _p.copy(o).addScaledVector(d, t), d, by); else this.small(s, d, by);
    }
    // Cell by cell along the ray, from where it enters the grid.
    const { nx, nz, cells } = this, W = nx * CELL, H = nz * CELL; let ox = o.x - this.x0, oz = o.z - this.z0, t0 = 0, t1 = len; for (const [p, v, m] of [[ox, d.x, W], [oz, d.z, H]] as const) { if (Math.abs(v) < 1e-9) { if (p < 0 || p >= m) return any; continue; } const a = -p / v, b = (m - p) / v; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } if (t0 > t1) return any;
    ox += d.x * t0; oz += d.z * t0; let i = clamp(Math.floor(ox / CELL), 0, nx - 1), j = clamp(Math.floor(oz / CELL), 0, nz - 1); const si = d.x > 0 ? 1 : -1, sj = d.z > 0 ? 1 : -1, di = Math.abs(CELL / d.x), dj = Math.abs(CELL / d.z); let ti = d.x ? t0 + ((i + (si > 0 ? 1 : 0)) * CELL - ox) / d.x : FAR, tj = d.z ? t0 + ((j + (sj > 0 ? 1 : 0)) * CELL - oz) / d.z : FAR;
    for (;;) {
      const c = cells[j * nx + i]; if (c) for (const s of c) if (s.on && s.ray !== n) { s.ray = n; if (tube(s.x, s.z, s.r, s.lo, s.hi, o, d, len) !== FAR) { any = true; this.small(s, d, by); } }
      if (Math.min(ti, tj) > t1) return any; if (ti < tj) { i += si; ti += di; if (i < 0 || i >= nx) return any; } else { j += sj; tj += dj; if (j < 0 || j >= nz) return any; }
    }
  }
  /** Each one within `r` of `p` once, and how far off it is. */
  private around(p: THREE.Vector3, r: number, f: (s: Shroom, d: number) => void) {
    const n = ++this.ray, { nx, nz, x0, z0 } = this, look = (s: Shroom) => { if (!s.on || s.ray === n) return; s.ray = n; let d: number; if (s.follow) { const q = s.follow(_c); d = q ? Math.max(0, _c.distanceTo(p) - q) : FAR; } else { d = Math.hypot(Math.max(0, Math.hypot(p.x - s.x, p.z - s.z) - s.r), Math.max(0, s.lo - p.y, p.y - s.hi)); if (s.cap) { const k = s.cap; d = Math.min(d, Math.hypot(Math.max(0, Math.hypot(p.x - k.x, p.z - k.z) - k.r * 0.85), Math.max(0, k.y - p.y, p.y - k.y - k.h * 0.8))); } } if (d < r) f(s, d); };
    for (const s of this.wide) look(s); const i0 = Math.max(0, Math.floor((p.x - r - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((p.x + r - x0) / CELL)), j0 = Math.max(0, Math.floor((p.z - r - z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((p.z + r - z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = this.cells[j * nx + i]; if (c) for (const s of c) look(s); }
  }
  /** Something went off: the near ones first. True if it reaches any. */
  blast(p: THREE.Vector3, r: number, damage: number, by: Omit<Prune, 'damage'> = {}): boolean {
    const n = this.due.length, now = this.w.time; this.around(p, r, (s, d) => { this.due.push({ s, t: now + 0.02 + d / 55 + rand(0.05), damage: damage * (1 - (d / r) ** 1.6), x: p.x, z: p.z, by: { ...by, damage } }); }); if (this.due.length === n) return false; this.due.sort((a, b) => a.t - b.t); return true;
  }
  /** Fire here, `r` metres of it, for another `dt` seconds. */
  blaze(p: THREE.Vector3, r: number, dt: number) { this.around(p, r, (s, d) => { if (!s.cap) this.fry(s, FIRE); else if (d < r * 0.7) { s.heat += SMOULDER * dt; if (s.heat >= KINDLE) this.light(s); } }); }

  // ── what becomes of them ──
  private small(s: Shroom, d: THREE.Vector3, by: Prune) { if (by.fire) this.fry(s, by); else this.pop(s, d, by); }
  /** A giant takes `n`. */
  private ding(s: Shroom, n: number, at: THREE.Vector3, dir: THREE.Vector3, by: Prune) {
    const { fx, audio } = this.w; s.hp -= n; if (s.hp <= 0) { this.fell(s, dir, by); return; } if (by.fire) { s.heat += n; if (s.heat >= KINDLE) this.light(s); return; }
    if (this.juice.take(0.4)) { fx.burst(at, 'goo', 6, 0.7); fx.burst(at, 'spores', 5, 0.6); } if (this.noise.take(0.5)) audio.play('hit_fungus', { pos: at, gain: 0.55, pitch: rand(0.8, 1) });
  }
  private light(s: Shroom) { if (this.lit.length < LIT && !this.lit.includes(s)) this.lit.push(s); }
  private gone(s: Shroom, by: Prune) { s.on = false; if (s.stem) { this.w.uproot(s.stem); s.stem = undefined; } if (!by.foe) this.ruined(by.build); }
  private vanish(s: Shroom) { for (const { m, from, n } of s.parts) { const a = m.geometry.attributes.position as THREE.BufferAttribute; (a.array as Float32Array).fill(0, from * 3, (from + n) * 3); a.addUpdateRange(from * 3, n * 3); a.needsUpdate = true; } for (const o of s.loose) o.visible = false; s.hide?.(); }
  private middle(s: Shroom, out: THREE.Vector3) { if (s.follow) s.follow(out); else out.set(s.x, s.lo + (s.hi - s.lo) * (s.root > s.lo ? 0.25 : 0.7), s.z); return out; }
  private pop(s: Shroom, dir: THREE.Vector3, by: Prune) {
    const { fx, audio } = this.w, at = this.middle(s, new THREE.Vector3()), r = s.follow ? s.follow(_c) : clamp(s.r, 0.05, 0.7); this.gone(s, by); this.vanish(s);
    if (this.juice.take()) fx.shatter({ center: at, size: _c.set(r * 1.6, r, r * 1.6), material: 'fungus', colors: s.colors as number[], count: 5 + Math.round(r * 9), from: _d.copy(at).addScaledVector(dir, -0.4), power: 0.7 }); else if (this.specks.take()) { fx.burst(at, 'spores', 4, 0.5); fx.burst(at, 'goo', 2, 0.6); }
    if (this.noise.take()) audio.play('fun_pop', { pos: at, gain: clamp(0.35 + r * 0.5, 0.35, 0.7), pitch: clamp(1.45 - r, 0.7, 1.4) * rand(0.86, 1.16) });
  }
  /** Over it goes, away from whoever did that. */
  private fell(s: Shroom, dir: THREE.Vector3, by: Prune, burnt = false) {
    const { w } = this, k = s.cap!, h = k.y + k.h - s.lo; const i = this.lit.indexOf(s); if (i >= 0) { this.lit.splice(i, 1); burnt = true; } this.gone(s, by); w.audio.play('break_fungus', { pos: _p.set(s.x, s.lo + 1, s.z), gain: 0.8, pitch: clamp(1.15 - h * 0.05, 0.45, 1) * rand(0.93, 1.07) }); if (this.juice.take()) { w.fx.burst(_p.set(s.x, s.lo + Math.min(1, h * 0.3), s.z), 'goo', 12, 1); w.fx.burst(_p.set(k.x, k.y, k.z), 'spores', 20, clamp(k.r, 0.8, 3)); }
    if (this.falls.length >= FALLS) { this.vanish(s); this.burst(s, _p.set(k.x, k.y, k.z), burnt); return; }
    const o = new THREE.Group(); o.position.set(s.x, s.lo, s.z); for (const { m, from, n } of s.parts) { const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(m.geometry.attributes)) { const q = a as THREE.BufferAttribute; g.setAttribute(name, new THREE.BufferAttribute(q.array.slice(from * q.itemSize, (from + n) * q.itemSize), q.itemSize, q.normalized)); } if (burnt) { const c = g.attributes.color!.array; for (let q = 0; q < c.length; q++) c[q]! *= 0.22; } const c = new THREE.Mesh(g, FUSED); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; m.getWorldPosition(c.position).sub(o.position); o.add(c); }
    this.vanish(s); for (const c of s.loose) { c.visible = true; o.attach(c); } w.scene.add(o);
    _d.copy(dir).setY(0); if (_d.lengthSq() < 0.01) _d.set(rand(-1, 1), 0, rand(-1, 1) + 1e-3); this.falls.push({ o, t: 0, len: TOPPLE * Math.sqrt(h), axis: new THREE.Vector3().crossVectors(UP, _d.normalize()), s, burnt, puff: 0 });
  }
  /** Where the hat comes down. */
  private burst(s: Shroom, at: THREE.Vector3, burnt: boolean) {
    const { w } = this, k = s.cap!, r = k.r; if (this.juice.take(1.5)) { w.fx.shatter({ center: at, size: new THREE.Vector3(r * 1.7, k.h, r * 1.7), material: 'fungus', colors: burnt ? [0x2a211c, 0x40332a, 0x171210] : (s.colors as number[]), count: clamp(Math.round(18 + r * 10), 20, 48), power: 1.1 }); w.fx.burst(at, 'spores', 40, clamp(r, 1, 4)); w.fx.burst(at, burnt ? 'embers' : 'dust', 16, clamp(r, 1, 3)); }
    if (this.noise.take(0.5)) w.audio.play('fun_pop', { pos: at, gain: 1, pitch: clamp(0.9 - r * 0.12, 0.42, 0.8) * rand(0.93, 1.07) }); w.shake(clamp((r * 0.9) / (4 + at.distanceTo(w.playerPos)), 0, 0.45));
  }
  /** Catches: down to a black stump, and then not even that. */
  private fry(s: Shroom, by: Prune) {
    if (s.follow || this.frying.length >= FRY) { this.pop(s, UP, by); return; } this.gone(s, by); const cut = (m: THREE.Mesh, k: 'position' | 'color', a: number, n: number) => (m.geometry.attributes[k]!.array as Float32Array).slice(a * 3, (a + n) * 3);
    this.frying.push({ s, t: 0, puff: 0, was: s.parts.map((q) => ({ pos: cut(q.m, 'position', q.from, q.n), col: cut(q.m, 'color', q.from, q.n) })), at: s.parts.map((q) => q.m.getWorldPosition(new THREE.Vector3()).negate().add(_p.set(s.x, s.root, s.z))) });
    if (this.noise.take()) this.w.audio.play('fuel_catch', { pos: this.middle(s, _p), gain: 0.3, pitch: rand(1.4, 1.8) });
  }

  // ── every frame ──
  update(dt: number) {
    if (!(dt > 0)) return; this.juice.fill(dt); this.specks.fill(dt); this.noise.fill(dt); const { w } = this;
    if (this.due.length) { let n = 0; while (n < RUSH && n < this.due.length && this.due[n]!.t <= w.time) n++; for (const q of this.due.splice(0, n)) if (q.s.on) { const { s } = q; this.middle(s, _p); _d.set(_p.x - q.x, 0.4, _p.z - q.z).normalize(); if (s.cap) this.ding(s, q.damage, _p.set(s.x, s.lo + 1, s.z), _d, q.by); else this.pop(s, _d, q.by); } }
    for (let i = this.lit.length; i--;) { const s = this.lit[i]!; if (!s.on) { this.lit.splice(i, 1); continue; } s.hp -= SMOULDER * dt; if (Math.random() < dt * 14) w.fx.flame(_p.set(s.x + rand(-s.r, s.r) * 1.3, s.lo + rand(0.1, 0.9) * (s.cap!.y - s.lo), s.z + rand(-s.r, s.r) * 1.3), _d.set(0, 0.9, 0), clamp(s.r * 2.4, 0.25, 0.9)); if (s.hp <= 0) this.fell(s, _d.set(rand(-1, 1), 0, rand(-1, 1)), FIRE); }
    for (let i = this.falls.length; i--;) {
      const f = this.falls[i]!, k = f.s.cap!; f.t += dt; const u = clamp(f.t / f.len); f.o.quaternion.setFromAxisAngle(f.axis, DOWN * u ** 2.6 + Math.sin(f.t * 34) * 0.012 * (1 - u)); _p.set(k.x - f.s.x, k.y - f.s.lo, k.z - f.s.z).applyQuaternion(f.o.quaternion).add(f.o.position);
      if (f.t > f.puff && this.specks.take(0.5)) { f.puff = f.t + 0.09; if (f.burnt) w.fx.flame(_p, _d.set(0, 0.8, 0), clamp(k.r * 0.6, 0.3, 1.2)); else w.fx.burst(_p, 'spores', 4, clamp(k.r, 0.6, 3)); } if (u < 1) continue; this.falls.splice(i, 1); this.clear(f.o); this.burst(f.s, _p.clone(), f.burnt);
    }
    for (let i = this.frying.length; i--;) {
      const f = this.frying[i]!, { s } = f; f.t += dt; const u = clamp(f.t / CRISP); if (f.t > f.puff && this.specks.take(0.4)) { f.puff = f.t + 0.13; w.fx.flame(_p.set(s.x + rand(-0.6, 0.6) * s.r, s.lo + rand(s.hi - s.lo) * (1 - u * 0.7), s.z + rand(-0.6, 0.6) * s.r), _d.set(0, 0.7, 0), clamp(s.r * 0.9, 0.12, 0.34)); }
      if (u >= 1) { this.frying.splice(i, 1); this.vanish(s); if (this.specks.take()) w.fx.burst(this.middle(s, _p), 'embers', 3, 0.5); continue; }
      const q = 1 - 0.72 * smooth(u), y = 1 - 0.8 * smooth(u), c = Math.max(0.06, 1 - u * 1.5); s.parts.forEach(({ m, from, n }, j) => { const { pos, col } = f.was[j]!, a = f.at[j]!, P = m.geometry.attributes.position as THREE.BufferAttribute, C = m.geometry.attributes.color as THREE.BufferAttribute; for (let v = 0; v < n; v++) { const e = v * 3, g = (from + v) * 3; P.array[g] = a.x + (pos[e]! - a.x) * q; P.array[g + 1] = a.y + (pos[e + 1]! - a.y) * y; P.array[g + 2] = a.z + (pos[e + 2]! - a.z) * q; for (let k = 0; k < 3; k++) C.array[g + k] = col[e + k]! * c; } for (const b of [P, C]) { b.addUpdateRange(from * 3, n * 3); b.needsUpdate = true; } });
    }
  }
  private clear(o: THREE.Object3D) { o.removeFromParent(); for (const c of o.children) { const m = c as THREE.Mesh; if (m.isMesh && !m.geometry.userData.shared) m.geometry.dispose(); } }
  dispose() { for (const f of this.falls) this.clear(f.o); this.falls = []; this.due = []; this.frying = []; this.lit = []; }
}
const FIRE: Prune = { damage: 1, fire: true };
