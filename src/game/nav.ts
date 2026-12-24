import * as THREE from 'three';
import type { ColliderSpec, LevelDef, V3 } from '../core/types';
import { rand } from '../core/math';
import type { PropImpl } from './world';

/** Cell size, small robot clearance, wide (boss) clearance, step a robot climbs, head height, highest thing that can be a floor where the level does not say (LevelDef.climb). */
const S = 0.5, NEAR = 0.34, WIDE = 0.95, STEP = 0.55, HEAD = 1.7, TOP = 2.2, FAR = 65535, /** Scenery that breaks is no step: they go round a stump. */ LOW = 0.25;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Vector3(), _h = new THREE.Vector3(), _u = new THREE.Vector3(), _l = new THREE.Vector3(), I = new THREE.Quaternion(), O = new THREE.Vector3();
/** Metres up per metre of x and of z, and how high the floor is at the point that was asked about. */
export interface Slope { x: number; z: number; y: number }
/** Lay something that was drawn for a level floor along a sloping one, round `p`. Every edge stays above the same spot on the map, which is what hurts or does not. */
export function lay(m: THREE.Matrix4, p: THREE.Vector3, s: Slope | null) { if (s) { const e = m.elements; for (let i = 0; i < 12; i += 4) e[i + 1]! += s.x * e[i]! + s.z * e[i + 2]!; e[13]! += s.x * (e[12]! - p.x) + s.z * (e[14]! - p.z); } return m; }
/** How far up or down the floor is that far from the middle. */
export const rise = (s: Slope | null, dx: number, dz: number) => (s ? s.x * dx + s.z * dz : 0);
/** Things robots walk round rather than through. Everything else gets trampled or shoved. */
export const isHeavy = (p: PropImpl) => !p.def.bot && (p.def.fixed ? p.def.hp > 60 || !!p.def.explosive : p.mass > 60 && p.def.hp > 20);

/**
 * The floor as a grid of half-metre cells, made from the level's own colliders in a few milliseconds, no hand-made waypoints needed. A flood from the player's
 * feet gives every robot on the map the way to him at once, so robots are never stuck behind a shelf, and says which places can be reached at all.
 */
export class Nav {
  readonly nx: number; readonly nz: number; private x0: number; private z0: number;
  /** Height of the walkable surface per cell. */ readonly floor: Float32Array;
  /** Bit 1: too close to scenery for anyone. Bit 2: too tight for a boss. Bit 4: no floor at all. */ private solid: Uint8Array; private heavy: Uint8Array;
  private small: Uint16Array; private wide: Uint16Array; private squeeze: Uint16Array; private queue: Int32Array; private marks = new Map<PropImpl, { cells: number[]; x: number; y: number; z: number }>();
  private src = -1; private age = 9; private dirty = true; private wideFor = -1; private squeezeFor = -1; private flood = 0; private sweep = 0;
  /** Which way the last shape rastered leans, null when level; and the cells whose floor does. Only kept where the level has a `climb`. */ private lean: { x: number; z: number } | null = null; private slopes = new Map<number, { x: number; z: number }>();

  private readonly low: number; private readonly most: number; private readonly top: Float32Array | null;
  constructor(min: V3, max: V3, statics: readonly ColliderSpec[], props: Iterable<PropImpl>, private climb?: LevelDef['climb']) {
    this.x0 = min[0]; this.z0 = min[2]; const nx = (this.nx = Math.max(4, Math.min(260, Math.ceil((max[0] - min[0]) / S)))), nz = (this.nz = Math.max(4, Math.min(260, Math.ceil((max[2] - min[2]) / S)))), n = nx * nz;
    this.floor = new Float32Array(n).fill(min[1]); this.solid = new Uint8Array(n); this.heavy = new Uint8Array(n); this.small = new Uint16Array(n).fill(FAR); this.wide = new Uint16Array(n).fill(FAR); this.squeeze = new Uint16Array(n).fill(FAR); this.queue = new Int32Array(n);
    this.low = min[1]; this.top = typeof climb === 'function' ? Float32Array.from({ length: n }, (_, i) => min[1] + climb(this.x(i), this.z(i))) : null; this.most = min[1] + (typeof climb === 'number' ? climb : TOP); this.survey(statics, [0, nx - 1, 0, nz - 1]);
    for (const p of props) this.add(p);
  }
  /** Floor and walls, for these cells: i0, i1, j0, j1. */
  private survey(statics: readonly ColliderSpec[], box: readonly [number, number, number, number]) {
    const { nx, nz, top, most, climb } = this, all = (f: (i: number) => void) => { for (let j = box[2]; j <= box[3]; j++) for (let i = box[0]; i <= box[1]; i++) f(j * nx + i); }; if (top) all((i) => { if (top[i] === -Infinity) this.solid[i] = 7; });
    for (const c of statics) this.raster(c, O, I, 1, 0, (i, _y0, y1) => { if (y1 <= (top ? top[i]! : most) && y1 > this.floor[i]!) { this.floor[i] = y1; if (climb !== undefined) this.lean ? this.slopes.set(i, this.lean) : this.slopes.delete(i); } }, box);
    for (const c of statics) this.raster(c, O, I, 1, WIDE, (i, y0, y1, d) => { const f = this.floor[i]!; if (y1 > f + STEP && y0 < f + HEAD) this.solid[i]! |= d < NEAR ? 3 : 2; }, box);
    all((i) => { const x = (i % nx) + 0.5, z = Math.floor(i / nx) + 0.5, e = Math.min(x, z, nx - x, nz - z) * S; if (e < WIDE) this.solid[i]! |= e < NEAR ? 3 : 2; });
  }
  /** Something of the scenery is gone after all: look again at where it stood. `statics` is what is left. */
  reopen(c: ColliderSpec, statics: readonly ColliderSpec[]) {
    const [x, , z] = c.p ?? [0, 0, 0], r = (c.k === 'box' ? Math.hypot(c.half[0], c.half[2]) : c.r) + WIDE + S, box = [Math.max(0, Math.floor((x - r - this.x0) / S)), Math.min(this.nx - 1, Math.floor((x + r - this.x0) / S)), Math.max(0, Math.floor((z - r - this.z0) / S)), Math.min(this.nz - 1, Math.floor((z + r - this.z0) / S))] as const;
    for (let j = box[2]; j <= box[3]; j++) for (let i = box[0]; i <= box[1]; i++) { const k = j * this.nx + i; this.floor[k] = this.low; this.solid[k] = 0; this.slopes.delete(k); } this.survey(statics, box); this.dirty = true;
  }
  /** A whole piece of the map is not what it was: everything inside `b` again, and what stands there with it. Well clear of the edges. */
  redo(b: THREE.Box3, statics: readonly ColliderSpec[]) {
    const at = (v: number, o: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / S))), box = [at(b.min.x, this.x0, this.nx), at(b.max.x, this.x0, this.nx), at(b.min.z, this.z0, this.nz), at(b.max.z, this.z0, this.nz)] as const, only = new Set<number>(), near: PropImpl[] = [];
    for (let j = box[2]; j <= box[3]; j++) for (let i = box[0]; i <= box[1]; i++) { const k = j * this.nx + i; only.add(k); this.floor[k] = this.low; this.solid[k] = 0; this.slopes.delete(k); }
    for (const [p, m] of [...this.marks]) if (m.cells.some((i) => only.has(i))) { this.drop(p); near.push(p); } this.survey(statics, box); for (const p of near) this.add(p); this.dirty = true;
  }
  // ── shapes to cells ──
  /** Calls back for every cell whose centre is within `pad` of the shape seen from above, with the shape's height span there and the distance. */
  private raster(c: ColliderSpec, at: THREE.Vector3, turn: THREE.Quaternion, s: number, pad: number, f: (i: number, y0: number, y1: number, d: number) => void, /** Only these cells. */ box: readonly [number, number, number, number] = [0, this.nx - 1, 0, this.nz - 1]) {
    _c.set(...((c.p ?? [0, 0, 0]) as [number, number, number])).multiplyScalar(s).applyQuaternion(turn).add(at); let round = 0, hy = 0; _q.copy(turn);
    if (c.k === 'box') { _h.set(c.half[0] * s, c.half[1] * s, c.half[2] * s); if (c.rx || c.ry || c.rz) _q.multiply(_q2.setFromEuler(_e.set(c.rx ?? 0, c.ry ?? 0, c.rz ?? 0))); }
    else if (c.k === 'ball') { round = c.r * s; hy = round; } else if (!c.axis || c.axis === 'y') { round = c.r * s; hy = (c.h / 2) * s; } else _h.set((c.axis === 'x' ? c.h / 2 : c.r) * s, c.r * s, (c.axis === 'z' ? c.h / 2 : c.r) * s);
    _u.set(0, 1, 0).applyQuaternion(_q); let ex: number, ez: number, tilt = false;
    if (round) { ex = ez = round; }
    else {
      const ax = (k: 'x' | 'z' | 'y') => { let t = 0; for (const [v, h] of [[_l.set(1, 0, 0), _h.x], [_l.clone().set(0, 1, 0), _h.y], [_l.clone().set(0, 0, 1), _h.z]] as const) t += Math.abs(v.applyQuaternion(_q)[k]) * h; return t; };
      ex = ax('x'); ez = ax('z'); hy = ax('y'); if (Math.abs(_u.y) < 0.7) { _q.identity(); _u.set(0, 1, 0); _h.set(ex, hy, ez); } else tilt = Math.abs(_u.y) < 0.999; if (_u.y < 0) _u.negate();
    }
    this.lean = tilt ? { x: -_u.x / _u.y, z: -_u.z / _u.y } : null;
    const i0 = Math.max(box[0], Math.floor((_c.x - ex - pad - this.x0) / S)), i1 = Math.min(box[1], Math.floor((_c.x + ex + pad - this.x0) / S)), j0 = Math.max(box[2], Math.floor((_c.z - ez - pad - this.z0) / S)), j1 = Math.min(box[3], Math.floor((_c.z + ez + pad - this.z0) / S)); if (i1 < i0 || j1 < j0) return;
    _q.invert(); const px = _c.x + _u.x * _h.y, py = _c.y + _u.y * _h.y, pz = _c.z + _u.z * _h.y;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = this.x0 + (i + 0.5) * S, z = this.z0 + (j + 0.5) * S; let y0 = _c.y - hy, y1 = _c.y + hy, d: number;
      if (round) d = Math.hypot(x - _c.x, z - _c.z) - round;
      else {
        if (tilt) { y1 = py - (_u.x * (x - px) + _u.z * (z - pz)) / _u.y; y0 = y1 - (_h.y * 2) / _u.y; } // a ramp: follow its surface
        _l.set(x - _c.x, tilt ? y1 - _c.y : 0, z - _c.z).applyQuaternion(_q); const a = Math.max(0, Math.abs(_l.x) - _h.x), b = Math.max(0, Math.abs(_l.z) - _h.z); d = Math.hypot(a, b);
      }
      if (d <= pad) f(j * this.nx + i, y0, y1, d);
    }
  }
  add(p: PropImpl) {
    if (!isHeavy(p) && !p.def.bot?.still) return; const cells: number[] = [], seen = new Set<number>();
    for (const c of p.solids) this.raster(c, p.pos, p.quat, p.scale, 0.3, (i, y0, y1) => { const f = this.floor[i]!; if (y1 > f + (p.def.extra ? LOW : STEP) && y0 < f + HEAD && !seen.has(i)) { seen.add(i); cells.push(i); if (this.heavy[i]! < 255) this.heavy[i]!++; } });
    this.marks.set(p, { cells, x: p.pos.x, y: p.pos.y, z: p.pos.z }); if (cells.length) this.dirty = true;
  }
  drop(p: PropImpl) { const m = this.marks.get(p); if (!m) return; for (const i of m.cells) if (this.heavy[i]!) this.heavy[i]!--; this.marks.delete(p); this.dirty = true; }

  // ── the way to the player ──
  cell(x: number, z: number) { const i = Math.floor((x - this.x0) / S), j = Math.floor((z - this.z0) / S); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  x(c: number) { return this.x0 + ((c % this.nx) + 0.5) * S; } z(c: number) { return this.z0 + (Math.floor(c / this.nx) + 0.5) * S; }
  ok(c: number, big = false) { return c >= 0 && !(this.solid[c]! & 1) && (big || !this.heavy[c]); }
  floorAt(x: number, z: number) { const c = this.cell(x, z); return c < 0 ? 0 : this.floor[c]!; }
  /** Nobody walks here, whatever it looks like: `climb` said -Infinity. */
  bare(x: number, z: number) { const c = this.cell(x, z); return c >= 0 && !!(this.solid[c]! & 4); }
  /** The ramp under a point, or null where the floor is level, and everywhere in a place without `climb`. */
  slope(x: number, z: number): Slope | null { const c = this.slopes.size ? this.cell(x, z) : -1, s = c < 0 ? undefined : this.slopes.get(c); return s ? { x: s.x, z: s.z, y: this.floor[c]! + s.x * (x - this.x(c)) + s.z * (z - this.z(c)) } : null; }
  /** Call every frame. Refloods when the player has moved to another cell or something heavy went away, a few times a second at most. */
  update(dt: number, player: THREE.Vector3) {
    this.age += dt; if ((this.sweep -= dt) <= 0) { this.sweep = 0.6; for (const [p, m] of this.marks) if (Math.abs(p.pos.x - m.x) + Math.abs(p.pos.y - m.y) + Math.abs(p.pos.z - m.z) > 0.3) { this.drop(p); this.add(p); } }
    const c = this.cell(player.x, player.z); if (c < 0 || this.age < (this.dirty ? 0.4 : 0.25) || (c === this.src && !this.dirty)) return;
    this.src = c; this.age = 0; this.dirty = false; this.flood++; this.fill(this.small, 1, true);
  }
  private fill(out: Uint16Array, mask: number, heavy: boolean) {
    const { nx, nz, queue: q, floor: f, solid, heavy: hv } = this, n = nx * nz; out.fill(FAR); let a = 0, b = 0; const open = (c: number) => !(solid[c]! & mask) && !(heavy && hv[c]);
    // He may be standing on a crate or against a wall: start from the free cells round him.
    const si = this.src % nx, sj = Math.floor(this.src / nx); for (let r = 0; r <= 5 && !b; r++) for (let j = Math.max(0, sj - r); j <= Math.min(nz - 1, sj + r); j++) for (let i = Math.max(0, si - r); i <= Math.min(nx - 1, si + r); i++) { const c = j * nx + i; if (out[c] === FAR && open(c)) { out[c] = r; q[b++] = c; } }
    while (a < b) {
      const c = q[a++]!, d = out[c]! + 1, i = c % nx, h = f[c]!;
      for (let k = 0; k < 4; k++) { const e = k === 0 ? (i > 0 ? c - 1 : -1) : k === 1 ? (i < nx - 1 ? c + 1 : -1) : k === 2 ? c - nx : c + nx; if (e < 0 || e >= n || out[e] !== FAR || !open(e)) continue; const up = h - f[e]!; if (up > STEP || up < -3) continue; out[e] = d; q[b++] = e; }
    }
  }
  private field(big: boolean, c: number) {
    if (!big) return this.small; if (this.wideFor !== this.flood) { this.wideFor = this.flood; this.fill(this.wide, 2, false); } if (c < 0 || this.wide[c] !== FAR) return this.wide;
    if (this.squeezeFor !== this.flood) { this.squeezeFor = this.flood; this.fill(this.squeeze, 1, false); } return this.squeeze;
  }
  /** Walking distance to the player, roughly. */
  path(x: number, z: number, big = false) { const c = this.cell(x, z), d = c < 0 ? FAR : this.field(big, c)[c]!; return d === FAR ? Infinity : d * S * 0.82; }
  /** Straight walk from a to b with nothing in the way. */
  clear(ax: number, az: number, bx: number, bz: number, big = false) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.25); let h = this.floorAt(ax, az); for (let k = 1; k <= n; k++) { const c = this.cell(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n); if (!this.ok(c, big) || (big && this.solid[c]! & 2 && k > 4)) return false; const g = this.floor[c]!; if (g - h > STEP) return false; h = g; } return true;
  }
  /** Next point to head for on the way to the player, or wherever `to` leads. False when there is no way. */
  next(x: number, z: number, big: boolean, out: THREE.Vector3, to?: Uint16Array): boolean {
    let c = this.cell(x, z); if (c < 0) return false; const f = to ?? this.field(big, c), nx = this.nx;
    if (f[c] === FAR) { let best = FAR, at = -1; const ci = c % nx, cj = Math.floor(c / nx); for (let r = 1; r <= 5 && at < 0; r++) for (let j = Math.max(0, cj - r); j <= Math.min(this.nz - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) { const e = j * nx + i; if (f[e]! < best) { best = f[e]!; at = e; } } if (at < 0) return false; out.set(this.x(at), this.floor[at]!, this.z(at)); return true; }
    let keep = -1; for (let k = 0; k < 12; k++) {
      let best = f[c]!, to = -1; const i = c % nx; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if ((!di && !dj) || i + di < 0 || i + di >= nx) continue; const e = c + dj * nx + di; if (e < 0 || e >= f.length || f[e]! >= best) continue; if (di && dj && (f[c + di] === FAR || f[c + dj * nx] === FAR)) continue; best = f[e]!; to = e; }
      if (to < 0) break; c = to; if (k > 0 && !this.clear(x, z, this.x(c), this.z(c), big)) break; keep = c;
    }
    if (keep < 0) return false; out.set(this.x(keep), this.floor[keep]!, this.z(keep)); return true;
  }
  /** Move a point, sliding along whatever is in the way. Mutates p.x / p.z, returns true when it got the whole way. */
  slide(p: THREE.Vector3, dx: number, dz: number, big: boolean): boolean {
    const from = this.cell(p.x, p.z), stuck = !this.ok(from, big), inWall = from < 0 || !!(this.solid[from]! & 1);
    const can = (x: number, z: number) => { const c = this.cell(x, z); if (c < 0) return false; if (c === from) return true; if (stuck) return inWall || !(this.solid[c]! & 1); if (big && this.solid[c]! & 2 && !(this.solid[from]! & 2) && this.wide[from] !== FAR) return false; /* a belly is wider than its feet: hug walls only where there is no other way */ return this.ok(c, big) && this.floor[c]! - p.y < STEP + 0.05; };
    if (can(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; } if (can(p.x + dx, p.z)) p.x += dx; else if (can(p.x, p.z + dz)) p.z += dz; return false;
  }

  // ── places ──
  private roomy(c: number, k: number) { const i = c % this.nx, j = Math.floor(c / this.nx), h = this.floor[c]!; if (i < k || j < k || i >= this.nx - k || j >= this.nz - k) return false; for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) { const e = c + b * this.nx + a; if (!this.ok(e) || Math.abs(this.floor[e]! - h) > 0.3) return false; } return true; }
  /** Open, reachable, spread out, away from the player and not inside anything. Gives way on distance and elbow room before it gives up. */
  arrivals(n: number, minDist: number, props: Iterable<PropImpl>): THREE.Vector3[] {
    const px = this.x(Math.max(0, this.src)), pz = this.z(Math.max(0, this.src)), low: PropImpl[] = []; for (const q of props) if (!q.def.bot && (this.climb === undefined ? q.pos.y : q.pos.y - this.floorAt(q.pos.x, q.pos.z)) < 1.6) low.push(q); const pool: number[] = [], all = this.nx * this.nz;
    for (const [room, far, gap] of [[3, 1, 0.7], [2, 1, 0.5], [2, 0.7, 0.3], [1, 0.5, 0], [0, 0.2, 0]] as const) {
      for (let k = 0; k < 900 && pool.length < 60; k++) { const c = Math.floor(Math.random() * all); if (this.small[c]! === FAR) continue; const x = this.x(c), z = this.z(c); if (Math.hypot(x - px, z - pz) < minDist * far || !this.roomy(c, room) || low.some((q) => Math.abs(q.center.x - x) < q.size.x / 2 + gap && Math.abs(q.center.z - z) < q.size.z / 2 + gap)) continue; pool.push(c); }
      if (pool.length >= n * 2) break;
    }
    const out: THREE.Vector3[] = []; while (out.length < n && pool.length) { let bi = 0, bs = -1; for (let k = 0; k < pool.length; k++) { let s = rand(6) + Math.min(14, Math.hypot(this.x(pool[k]!) - px, this.z(pool[k]!) - pz)); for (const o of out) s = Math.min(s, Math.hypot(this.x(pool[k]!) - o.x, this.z(pool[k]!) - o.z)); if (s > bs) { bs = s; bi = k; } } const c = pool.splice(bi, 1)[0]!; out.push(new THREE.Vector3(this.x(c), this.floor[c]!, this.z(c))); }
    if (!out.length) out.push(new THREE.Vector3(px, this.floorAt(px, pz), pz)); const k = out.length; while (out.length < n) out.push(out[out.length % k]!.clone()); return out;
  }
  /** A second way of getting somewhere: to `post`, and never within `keep` metres of him. Worked off a slice at a time by `Detour.work`. */
  detour() { return new Detour(this, this.nx, this.nz, this.floor, (c) => !(this.solid[c]! & 1) && !this.heavy[c]); }
  reachable(x: number, z: number) { const c = this.cell(x, z); return c >= 0 && this.small[c] !== FAR; }
}

/** Two fields, one to walk by and one being made: a phone gets a few thousand cells a frame, and nobody follows half a map. */
export class Detour {
  /** Cells left to the post, FAR where there is no way round. Null until the first one is ready. */ to: Uint16Array | null = null; busy = false;
  private made: Uint16Array[]; private queue: Int32Array; private a = 0; private b = 0; private mx = 0; private mz = 0; private keep = 0;
  constructor(private nav: Nav, private nx: number, nz: number, private floor: Float32Array, private open: (c: number) => boolean) { const n = nx * nz; this.made = [new Uint16Array(n), new Uint16Array(n)]; this.queue = new Int32Array(n); }
  start(x: number, z: number, me: THREE.Vector3, keep: number) { const c = this.nav.cell(x, z), out = this.made[0]!; if (c < 0) return; out.fill(FAR); out[c] = 0; this.queue[0] = c; this.a = 0; this.b = 1; this.busy = true; this.mx = me.x; this.mz = me.z; this.keep = keep * keep; }
  work(cells: number) {
    const { nx, floor: f, queue: q, nav, mx, mz, keep } = this, out = this.made[0]!, n = out.length; let k = cells;
    while (this.a < this.b && k-- > 0) {
      const c = q[this.a++]!, d = out[c]! + 1, i = c % nx, h = f[c]!;
      for (let s = 0; s < 4; s++) { const e = s === 0 ? (i > 0 ? c - 1 : -1) : s === 1 ? (i < nx - 1 ? c + 1 : -1) : s === 2 ? c - nx : c + nx; if (e < 0 || e >= n || out[e] !== FAR || !this.open(e)) continue; const up = h - f[e]!; if (up > STEP || up < -3) continue; const x = nav.x(e) - mx, z = nav.z(e) - mz; if (x * x + z * z < keep) continue; out[e] = d; q[this.b++] = e; }
    }
    if (this.a >= this.b) { this.busy = false; this.made.reverse(); this.to = out; }
  }
  /** Metres left, roughly. */ left(x: number, z: number) { const c = this.nav.cell(x, z), d = c < 0 || !this.to ? FAR : this.to[c]!; return d === FAR ? Infinity : d * S * 0.82; }
}
