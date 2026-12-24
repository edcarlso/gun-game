import * as THREE from 'three';
import type { ColliderSpec, HitInfo, MaterialKind, Prop, PropDef, SfxName, V3, WorldApi } from '../core/types';
import type { World } from '../game/world';
import { clamp, rand } from '../core/math';
import { allow, v3 } from './boom/kit';
import { along, blast, lands } from './landmarks';
import { smash } from './smash/util';
import { knell } from './steel';

/** One shape of a thing: which mesh of the level it went into and where in there. `mid` and `size` in the thing's own space. */
export interface Bit { mesh: THREE.Mesh | null; start: number; count: number; tag: string; mid: THREE.Vector3; size: THREE.Vector3 }
export interface Wreck { bits: Bit[]; cols: readonly ColliderSpec[]; /** Comes down with it. */ kids: Prop[]; /** Its metal signs. */ plates: readonly ColliderSpec[] }
/** How a piece named with Sculpt.bit() goes: metres a second along the shot and up, turns, kilos, and the noise when it lands. */
export interface Throw { out?: number; up?: number; spin?: number; mass?: number; life?: number; sound?: 'thud' | 'clank' | 'hit_wood'; /** China: it does not fly, it is this many bits. */ shards?: number }
/** Something in the scenery that a person could pick up, push over or smash. Only the name is needed. All of them in one place together: at most 5% of what it pays. */
export interface Thing {
  name: string; /** Default 3. */ value?: number;
  /** Default 70, four rounds of 9mm. Up to 40 robots walk through it, over 60 they go round. Nothing in between. */ hp?: number;
  /** Default wood. Wood, cloth, paper and fir burn, but set fire to nothing. */ mat?: MaterialKind; burns?: boolean; mass?: number;
  /** Most pieces it comes apart into, default 5. Named ones (Sculpt.bit) are always pieces of their own. */ bits?: number; throws?: Record<string, Throw>;
  /** Most kilos a piece weighs. A heavy one breaks what it lands on, so keep them light over anything that goes off. */ piece?: number;
  sound?: SfxName; pitch?: number;
  /** It is behind everything, like a fence. See PropDef. */ shy?: boolean; /** Can be shot and walked through: cloth, leaves. */ soft?: boolean;
  /** What it is there to hold up. Bullets do nothing to it while any of that is left. */ until?: readonly Prop[];
  /** Points in the level that hold it up. When what breaks there goes, this comes down. */ tied?: readonly V3[];
  /** Only for what obviously would, and small. */ explosive?: PropDef['explosive']; bursts?: PropDef['bursts'];
  /** And then? */ also?(p: Prop, h: HitInfo, w: WorldApi): void;
}
const wrecks = new WeakMap<PropDef, Wreck>();
const BURNS: readonly MaterialKind[] = ['wood', 'fabric', 'paper', 'fir'], Y = new THREE.Vector3(0, 1, 0), _v = v3(), _q = new THREE.Quaternion();
const NOISE: Partial<Record<MaterialKind, Throw['sound']>> = { wood: 'hit_wood', metal: 'clank' };

export function extra(o: Thing, t: Wreck, size: THREE.Vector3, colliders: ColliderSpec[]): PropDef {
  const material = o.mat ?? 'wood', def: PropDef = {
    id: 'extra', extra: true, counts: false, fixed: true, name: o.name, value: o.value ?? 3, hp: o.hp ?? 70, material, mass: o.mass ?? 60, shy: o.shy, soft: o.soft, burns: o.burns ?? (!o.shy && BURNS.includes(material)), explosive: o.explosive, sound: o.sound, tied: o.tied,
    get armor() { return o.until?.some((q) => q.alive) ? 1e9 : undefined; }, drawn: { size: [size.x, size.y, size.z], center: [0, size.y / 2, 0] }, colliders, model: () => new THREE.Object3D(), /* on its sign a bullet is a note and nothing else */ onHit: t.plates.length ? (_p, h, w) => { const b = h.source === 'bullet' ? (w as World).bellAt(h.point, h.dir) : undefined; if (b) knell(b, h, w); return !!b; } : undefined, onDestroy: (p, h, w) => fall(p, h, w, o, t),
  }; wrecks.set(def, t); return def;
}
/** Near enough each other to stay together: starts from the bits furthest apart, big ones first, and everything else goes with the nearest. */
function piles(bits: Bit[], n: number): Bit[][] {
  const out = new Map<string, Bit[]>(), rest: Bit[] = []; for (const b of bits) if (b.tag) { const l = out.get(b.tag); if (l) l.push(b); else out.set(b.tag, [b]); } else rest.push(b);
  const big = (b: Bit) => Math.sqrt(b.size.length()) + 0.05, seeds: Bit[] = []; while (rest.length > seeds.length && seeds.length < n) seeds.push(rest.reduce((a, b) => { const k = (x: Bit) => (seeds.includes(x) ? -1 : big(x) * (seeds.length ? Math.min(...seeds.map((s) => s.mid.distanceTo(x.mid))) : 1)); return k(b) > k(a) ? b : a; }));
  const l = seeds.map((s) => [s]); for (const b of rest) if (!seeds.includes(b)) { let k = 0; seeds.forEach((s, i) => { if (s.mid.distanceToSquared(b.mid) < seeds[k]!.mid.distanceToSquared(b.mid)) k = i; }); l[k]!.push(b); } return [...out.values(), ...l];
}
/** The very shapes that were standing there, cut out of the level: a piece round its own middle, in the thing's space. */
function cut(l: Bit[], ry: number, base: THREE.Vector3, w: WorldApi): { o: THREE.Object3D; mid: THREE.Vector3; size: THREE.Vector3 } {
  const box = new THREE.Box3(), g = new THREE.Group(), meshes = new Map<THREE.Mesh, Bit[]>(); for (const b of l) { box.expandByPoint(_v.copy(b.mid).addScaledVector(b.size, 0.5)); box.expandByPoint(_v.copy(b.mid).addScaledVector(b.size, -0.5)); if (b.mesh) { const m = meshes.get(b.mesh); if (m) m.push(b); else meshes.set(b.mesh, [b]); } }
  const mid = box.getCenter(v3()), size = box.getSize(v3()); _q.setFromAxisAngle(Y, -ry);
  for (const [m, bs] of meshes) {
    const from = m.geometry, geo = new THREE.BufferGeometry(), n = bs.reduce((a, b) => a + b.count, 0);
    for (const [k, a] of Object.entries(from.attributes) as [string, THREE.BufferAttribute][]) {
      const s = a.itemSize, arr = new (a.array.constructor as Float32ArrayConstructor)(n * s); let i = 0; for (const b of bs) { arr.set(a.array.subarray(b.start * s, (b.start + b.count) * s) as Float32Array, i); i += b.count * s; } const c = new THREE.BufferAttribute(arr, s, a.normalized);
      if (k === 'position' || k === 'normal') for (let j = 0; j < n; j++) { _v.fromBufferAttribute(c, j); if (k === 'position') _v.sub(base); _v.applyQuaternion(_q); if (k === 'position') _v.sub(mid); c.setXYZ(j, _v.x, _v.y, _v.z); } geo.setAttribute(k, c);
    }
    if (from.index) { const idx: number[] = []; let off = 0; for (const b of bs) { for (let i = 0; i < from.index.count; i++) { const x = from.index.getX(i); if (x >= b.start && x < b.start + b.count) idx.push(x - b.start + off); } off += b.count; } geo.setIndex(idx); }
    const p = new THREE.Mesh(w.own(geo), m.material); p.castShadow = m.castShadow && size.length() > 0.8; p.receiveShadow = m.receiveShadow; p.renderOrder = m.renderOrder; g.add(p);
  }
  g.position.copy(mid).applyAxisAngle(Y, ry).add(base); g.rotation.y = ry; return { o: g, mid, size };
}
/** Out of the level's mesh: every corner in one point, and only those go to the graphics card again. */
function hide(bits: Bit[]) {
  for (const b of bits) { if (!b.mesh) continue; const a = b.mesh.geometry.attributes.position as THREE.BufferAttribute, x = a.getX(b.start), y = a.getY(b.start), z = a.getZ(b.start); for (let i = b.start; i < b.start + b.count; i++) a.setXYZ(i, x, y, z); a.addUpdateRange(b.start * 3, b.count * 3); a.needsUpdate = true; b.mesh = null; }
}
/** Went with a sign. */
const folded = (b: Bit) => { if (!b.mesh) return true; const a = b.mesh.geometry.attributes.position as THREE.BufferAttribute, x = a.getX(b.start), y = a.getY(b.start), z = a.getZ(b.start); for (let i = b.start + 1; i < b.start + b.count; i++) if (a.getX(i) !== x || a.getY(i) !== y || a.getZ(i) !== z) return false; return true; };
/** The sign is off it. Is it still something, or does he shoot at nothing where the sign was? `inv` into the sign's space, `solid` along a line in there. */
export function hollow(p: Prop, inv: THREE.Matrix4, w: number, h: number, back: number, solid: (from: THREE.Vector3, d: THREE.Vector3, len: number) => boolean): boolean {
  const t = wrecks.get(p.def); if (!t) return false; const left = t.bits.filter((b) => !folded(b)); if (!left.length) return true; const boxes = left.map((b) => { const q = new THREE.Box3(), c = v3(); for (let i = 0; i < 8; i++) q.expandByPoint(c.set(b.mid.x + (i & 1 ? 0.5 : -0.5) * b.size.x, b.mid.y + (i & 2 ? 0.5 : -0.5) * b.size.y, b.mid.z + (i & 4 ? 0.5 : -0.5) * b.size.z).applyQuaternion(p.quat).add(p.pos).applyMatrix4(inv)); return q; });
  let air = 0; for (const x of [-0.4, -0.15, 0.15, 0.4]) for (const y of [-0.35, 0, 0.35]) { const at = v3(x * w, y * h, 0.5); if (solid(at, v3(0, 0, -1), 1.1 + back) && !boxes.some((q) => q.min.x < at.x && q.max.x > at.x && q.min.y < at.y && q.max.y > at.y && q.max.z > -0.7 - back)) air++; } return air > 5;
}
/** What stood on it, and what hung from it, and cannot fall by itself because it was never meant to move. The rest wakes up and falls. */
function bereft(p: Prop, cols: readonly ColliderSpec[], w: WorldApi): Prop[] {
  const out: Prop[] = [], inv = p.quat.clone().invert(), hx = p.size.x / 2 + 0.15, hz = p.size.z / 2 + 0.15;
  if (p.def.soft) return out; // nothing leans on a curtain
  if (!p.def.tied) /* what hangs from something is no hook */ for (const q of (w as World).props.values()) if (q !== p && q.alive && q.def.tied?.some((t) => { const l = _v.set(...(t as [number, number, number])).sub(p.pos).applyQuaternion(inv); return Math.abs(l.x) < hx && Math.abs(l.z) < hz && l.y > -0.15 && l.y < p.size.y + 0.15; })) out.push(q);
  for (const q of (w as World).near(p.center, p.size.length() / 2 + 1)) {
    if (q === p || q.bot || out.includes(q) || !(q.def.fixed || q.def.hang !== undefined)) continue; const l = q.center.clone().sub(p.pos).applyQuaternion(inv), up = q.def.hang !== undefined, y = l.y + (up ? q.size.y / 2 + q.def.hang! : -q.size.y / 2);
    if (up) { if (Math.abs(l.x) < hx && Math.abs(l.z) < hz && y > 0.5 && y < p.size.y + 0.15) out.push(q); continue; } if (y < Math.min(0.15, p.size.y * 0.8) /* a board on the wall is thinner than that */) continue;
    if (cols.some((c) => { const [x, cy, z] = c.p ?? [0, 0, 0], top = cy + (c.k === 'box' ? c.half[1] : c.k === 'ball' ? c.r : c.axis && c.axis !== 'y' ? c.r : c.h / 2); if (Math.abs(top - y) > 0.07) return false; let dx = l.x - x, dz = l.z - z; if (c.k !== 'box') return Math.hypot(dx, dz) < (c.k === 'cyl' && c.axis && c.axis !== 'y' ? c.h / 2 : c.r) + 0.05; const a = c.ry ?? 0; [dx, dz] = [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]; return Math.abs(dx) < c.half[0] + 0.05 && Math.abs(dz) < c.half[2] + 0.05; })) out.push(q);
  } return out;
}
function fall(p: Prop, h: HitInfo, w: WorldApi, o: Thing, t: Wreck): true {
  const f = along(h), k = Math.min(1.9, blast(h)), ry = 2 * Math.atan2(p.quat.y, p.quat.w), bits = t.bits.filter((b) => !folded(b)), all = [...bits].sort((a, b) => b.size.length() - a.size.length()), colors: number[] = [], c = new THREE.Color();
  for (const b of all.slice(0, 3)) { const a = b.mesh?.geometry.attributes.color as THREE.BufferAttribute | undefined; if (a) colors.push(c.fromBufferAttribute(a, b.start).getHex()); }
  // A few at a time in full, the rest of a big bang in halves: phones.
  const n = allow(w, 'extra', 5, 0.7) ? Math.max(2, Math.min(o.bits ?? 5, Math.round((w as World).maxDebris / 5))) : 2, gone = bereft(p, t.cols, w), dust = o.soft ? 8 : 12; let heard = 0;
  for (const q of o.until ?? []) if (q.alive && !gone.includes(q)) gone.push(q); // something big did not wait
  for (const l of piles(bits, n)) {
    const q: Throw = o.throws?.[l[0]!.tag] ?? {}; if (q.shards) { const b = new THREE.Box3(); for (const x of l) { b.expandByPoint(_v.copy(x.mid).addScaledVector(x.size, 0.5)); b.expandByPoint(_v.copy(x.mid).addScaledVector(x.size, -0.5)); } w.fx.shatter({ center: b.getCenter(v3()).applyAxisAngle(Y, ry).add(p.pos), size: b.getSize(v3()).multiplyScalar(0.8), material: p.def.material, colors: colors.slice(0, 1), count: q.shards, power: k }); continue; }
    const { o: g, mid, size } = cut(l, ry, p.pos, w), out = v3(mid.x, 0, mid.z).applyAxisAngle(Y, ry), far = out.length(); if (far > 0.05) out.divideScalar(far); const long = 1 / clamp(size.length(), 0.7, 1.5), up = q.up ?? rand(0.5, 1.8) + mid.y * 0.5, s = q.spin ?? 2.6 * long; w.scene.add(g);
    w.debris(g, { vel: f.clone().multiplyScalar((q.out ?? rand(1, 2.2)) * k).addScaledVector(out, rand(0.4, 1.1) * k).setY(up * k), spin: v3(f.z * s, rand(-0.6, 0.6) * s, -f.x * s).multiplyScalar(rand(0.7, 1.2) * k), mass: q.mass ?? (o.piece === undefined ? undefined : Math.min(o.piece, Math.max(0.3, size.x * size.y * size.z * 300))), life: q.life ?? rand(6.5, 9), onUpdate: q.sound || heard++ < 2 ? lands(w, q.sound ?? NOISE[p.def.material] ?? 'thud', o.soft ? 0.2 : 0.7) : undefined });
  }
  hide(t.bits); for (const c of t.plates) (w as World).unscrew(c); if (o.explosive) w.explode(p.center, h.build ? { ...o.explosive, build: h.build } : o.explosive);
  const next = { damage: 1, source: 'chain', dir: h.dir.clone(), foe: h.foe, gun: h.gun, build: h.build } as const; for (const q of [...t.kids, ...gone]) w.after(rand(0.03, 0.16), () => { if (q.alive) w.destroy(q, next); });
  o.also?.(p, h, w); return smash(p, h, w, { colors: colors.length ? colors : undefined, count: dust, size: p.size.clone().multiplyScalar(0.65), pitch: o.pitch ?? clamp(1.25 - Math.cbrt(p.size.x * p.size.y * p.size.z) * 0.35, 0.6, 1.25), bursts: o.bursts ?? [['dust', dust]] });
}
