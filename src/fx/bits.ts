import * as THREE from 'three';
import type { BurstKind, MaterialKind, ShatterOpts } from '../core/types';
import { clamp, rand } from '../core/math';
import { SPR } from './atlas';
import { col, dir, PARTY, pickHex, spray, SWEET, type Ctx } from './ctx';
import type { SolidId } from './solids';
import type { Style } from './sprites';
import { ST } from './styles';

const _n = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion();
/** Random direction in a cone round n; k = 0 straight, 1 hemisphere-ish. */
function cone(n: THREE.Vector3, k: number) { const d = dir(); _v.set(n.x + d.x * k, n.y + d.y * k, n.z + d.z * k).normalize(); return _v; }

// ───────── bullet impacts ─────────
export function impactFx(c: Ctx, p: THREE.Vector3, n: THREE.Vector3, m: MaterialKind, power: number) {
  const s = c.sp, k = Math.sqrt(power), x = p.x + n.x * 0.02, y = p.y + n.y * 0.02, z = p.z + n.z * 0.02; _n.copy(n);
  const jet = (st: Style, count: number, v0: number, v1: number, l0: number, l1: number, s0: number, s1: number, r: number, g: number, b: number, wide = 0.7) => { for (let i = 0, q = c.n(count * k); i < q; i++) { const d = cone(_n, wide), v = rand(v0, v1) * (0.7 + k * 0.3); s.emit(st, x, y, z, d.x * v, d.y * v, d.z * v, rand(l0, l1), rand(s0, s1) * 1.25, r, g, b); } };
  const bits = (id: SolidId, count: number, size: number, hex: number, v = 3, long = 1) => { const h = col(hex), fl = c.floor(x, y, z); for (let i = 0, q = Math.min(6, c.n(count * k)); i < q; i++) { const d = cone(_n, 0.8), u = v * rand(0.4, 1.3), z2 = size * rand(0.6, 1.4), t = rand(0.8, 1.15); c.so.emit(id, x, y, z, d.x * u, d.y * u + 1, d.z * u, z2 * long, z2, z2, h.r * t, h.g * t, h.b * t, fl, rand(1.2, 2.2)); } };
  const hole = (spr: number, size: number, life: number, r: number, g: number, b: number, spin = true) => c.de.add(p.x, p.y, p.z, n.x, n.y, n.z, size * clamp(0.75 + k * 0.35, 0.8, 1.9), life, spr, r, g, b, false, spin);
  switch (m) {
    case 'metal': case 'gold': {
      const au = m === 'gold';
      s.emit(ST.flashStar, x, y, z, 0, 0, 0, 0.05, 0.11 * k, 1, 0.8, 0.45); s.emit(ST.glow, x, y, z, 0, 0, 0, 0.09, 0.22 * k, 1.2, 0.7, 0.25);
      jet(ST.spark, 11, 2.5, 9, 0.18, 0.55, 0.006, 0.012, 1, au ? 0.95 : 1, au ? 0.6 : 1, 0.75); jet(ST.mzSmoke, 1, 0.3, 0.8, 0.35, 0.6, 0.09, 0.14, 0.7, 0.7, 0.72);
      hole(SPR.holeMetal, 0.028, 3, au ? 1.2 : 0.75, au ? 0.8 : 0.77, au ? 0.25 : 0.8); break;
    }
    case 'glass':
      s.emit(ST.glint, x, y, z, 0, 0, 0, 0.12, 0.2 * k, 0.8, 1, 1.1); bits('glass', 4, 0.035, 0xc8f0ff, 3); jet(ST.glintFall, 6, 1, 4.5, 0.25, 0.6, 0.015, 0.035, 0.8, 1, 1.1); jet(ST.chips, 6, 1, 4, 0.3, 0.7, 0.007, 0.014, 0.9, 1, 1.05); break;
    case 'ceramic': jet(ST.dust, 3, 0.5, 1.6, 0.35, 0.7, 0.06, 0.12, 0.9, 0.9, 0.88); jet(ST.chips, 9, 1.5, 5, 0.3, 0.8, 0.007, 0.016, 1, 1, 0.96); bits('chip', 2, 0.03, 0xf4f2ec); break;
    case 'wood':
      jet(ST.dust, 3, 0.5, 1.8, 0.4, 0.8, 0.06, 0.11, 0.6, 0.44, 0.27); jet(ST.chips, 8, 1.5, 5, 0.35, 0.8, 0.008, 0.017, 0.75, 0.48, 0.22); bits('splinter', 4, 0.012, 0xc98f4e, 3.6, 6);
      hole(SPR.holeWood, 0.045, 3.5, 0.75, 0.5, 0.27, false); break;
    case 'concrete':
      jet(ST.dust, 5, 0.6, 2.8, 0.5, 1.1, 0.08, 0.16, 0.66, 0.64, 0.6, 0.45); jet(ST.chips, 9, 1.5, 6, 0.3, 0.9, 0.007, 0.018, 0.5, 0.49, 0.46); bits('chunk', 3, 0.025, 0x9a968c, 3.4);
      if (power > 0.9) jet(ST.spark, 4, 2, 7, 0.12, 0.3, 0.005, 0.009, 1, 1, 1); hole(SPR.holeConcrete, 0.07, 9, 0.5, 0.49, 0.46); break;
    case 'dirt':
      jet(ST.dirt, 6, 1.6, 4.6, 0.4, 0.75, 0.05, 0.1, 0.3, 0.2, 0.12, 0.35); jet(ST.dust, 3, 0.4, 1.4, 0.6, 1.1, 0.1, 0.18, 0.5, 0.39, 0.28, 0.5); jet(ST.chips, 9, 2, 6, 0.4, 0.9, 0.008, 0.02, 0.2, 0.13, 0.07, 0.4); hole(SPR.holeConcrete, 0.075, 8, 0.24, 0.165, 0.1); break;
    case 'paper': case 'fabric': { const h = m === 'paper' ? 0xf6f0e0 : 0xd8c8b0, fl = c.floor(x, y, z), t = col(h); for (let i = 0, q = Math.min(7, c.n(5 * k)); i < q; i++) { const d = cone(_n, 0.9), u = rand(1, 3.5), w = rand(0.018, 0.04); c.so.emit('paper', x, y, z, d.x * u, d.y * u + 0.8, d.z * u, w, w, w * 0.8, t.r, t.g, t.b, fl, rand(1.4, 2.4)); } jet(ST.dust, 2, 0.3, 1, 0.35, 0.6, 0.05, 0.09, 0.85, 0.8, 0.7); break; }
    case 'plastic': jet(ST.chips, 9, 1.5, 5, 0.35, 0.8, 0.008, 0.018, 0.9, 0.9, 0.95); jet(ST.mzSmoke, 1, 0.3, 0.8, 0.3, 0.5, 0.08, 0.12, 0.8, 0.8, 0.8); break;
    case 'rubber': jet(ST.chips, 6, 1, 4, 0.35, 0.8, 0.008, 0.018, 0.04, 0.04, 0.045); jet(ST.dust, 3, 0.4, 1.4, 0.4, 0.8, 0.06, 0.1, 0.12, 0.12, 0.13); break;
    case 'candy': { for (let i = 0, q = c.n(9 * k); i < q; i++) { const d = cone(_n, 0.8), v = rand(1.5, 5), h = col(pickHex(SWEET)); s.emit(ST.chips, x, y, z, d.x * v, d.y * v, d.z * v, rand(0.35, 0.8), rand(0.009, 0.02), h.r, h.g, h.b); } jet(ST.dust, 3, 0.4, 1.4, 0.4, 0.8, 0.07, 0.12, 1, 0.65, 0.85); break; }
    case 'fruit': jet(ST.drop, 14, 1.5, 5.5, 0.4, 0.9, 0.009, 0.024, 1, 0.1, 0.07); s.emit(ST.splash, x, y, z, 0, 0, 0, 0.18, 0.2 * k, 1, 0.16, 0.1); jet(ST.mist, 2, 0.5, 1.5, 0.3, 0.6, 0.08, 0.14, 1, 0.35, 0.28); break;
    case 'electronics': s.emit(ST.glow, x, y, z, 0, 0, 0, 0.14, 0.32 * k, 0.4, 0.9, 1.8); jet(ST.sparkBlue, 9, 2, 7, 0.2, 0.6, 0.006, 0.012, 1, 1, 1); jet(ST.spark, 4, 2, 6, 0.2, 0.5, 0.006, 0.01, 1, 1, 1); bits('board', 1, 0.035, 0xffffff); jet(ST.pixel, 4, 1, 3, 0.3, 0.7, 0.008, 0.014, 0.3, 1.2, 0.5); break;
    case 'cake': jet(ST.crumb, 9, 1, 4, 0.4, 0.9, 0.01, 0.024, 0.7, 0.42, 0.2); jet(ST.foam, 5, 1, 3, 0.4, 0.8, 0.02, 0.045, 1, 0.75, 0.85); break;
    case 'fungus': { // flesh of a mushroom, dust off its gills: no red anywhere
      jet(ST.crumb, 8, 1.2, 4.6, 0.4, 0.9, 0.012, 0.028, 0.93, 0.85, 0.66); jet(ST.drop, 6, 1.5, 4.5, 0.4, 0.8, 0.009, 0.02, 0.62, 0.3, 0.86); jet(ST.dust, 2, 0.4, 1.3, 0.35, 0.65, 0.06, 0.11, 0.85, 0.74, 0.42);
      for (let i = 0, q = c.n(4 * k); i < q; i++) { const d = cone(_n, 0.9), v = rand(0.5, 2); s.emit(ST.mote, x, y, z, d.x * v, d.y * v, d.z * v, rand(0.6, 1.3), rand(0.012, 0.022), 1, 0.85, 0.35); } break; }
    case 'fir': jet(ST.crumb, 7, 1, 4, 0.5, 1.1, 0.009, 0.02, 0.1, 0.27, 0.1); jet(ST.chips, 6, 1.2, 4, 0.4, 0.9, 0.006, 0.013, 0.16, 0.36, 0.13); break;
    case 'water': jet(ST.drop, 13, 2, 5.5, 0.4, 0.9, 0.009, 0.022, 0.6, 0.85, 1.05, 0.4); s.emit(ST.splash, x, y, z, n.x * 0.4, n.y * 0.4, n.z * 0.4, 0.22, 0.2 * k, 0.8, 0.95, 1.05); break;
  }
}

// ───────── shatter ─────────
const SHARD: Record<MaterialKind, { id: SolidId; sh: [number, number, number]; n: number; dust: [number, number, number] | null }> = {
  glass: { id: 'glass', sh: [1.5, 0.35, 1.1], n: 1.5, dust: null }, ceramic: { id: 'chip', sh: [1.2, 0.9, 1.1], n: 1.2, dust: [0.92, 0.91, 0.88] },
  metal: { id: 'plate', sh: [1.35, 0.8, 1], n: 0.8, dust: [0.45, 0.45, 0.47] }, gold: { id: 'goldPlate', sh: [1.2, 0.8, 1], n: 0.8, dust: null },
  wood: { id: 'splinter', sh: [2.6, 0.32, 0.6], n: 1.1, dust: [0.62, 0.47, 0.3] }, concrete: { id: 'chunk', sh: [1.1, 0.9, 1], n: 1.1, dust: [0.68, 0.66, 0.62] },
  dirt: { id: 'chunk', sh: [1.1, 0.8, 1], n: 1, dust: [0.42, 0.3, 0.2] }, paper: { id: 'paper', sh: [1.3, 1.1, 1.1], n: 1.3, dust: null }, fabric: { id: 'paper', sh: [1.6, 1.8, 1.3], n: 1, dust: [0.75, 0.7, 0.65] },
  plastic: { id: 'gloss', sh: [1.3, 0.45, 1], n: 1, dust: null }, candy: { id: 'gloss', sh: [1.1, 0.9, 0.9], n: 1.1, dust: [1, 0.72, 0.88] }, rubber: { id: 'chunk', sh: [1.3, 0.5, 0.9], n: 0.9, dust: [0.13, 0.13, 0.14] },
  fruit: { id: 'gloss', sh: [1.2, 0.7, 1], n: 0.9, dust: null }, cake: { id: 'chunk', sh: [1.1, 0.8, 1], n: 1, dust: null }, electronics: { id: 'plate', sh: [1.2, 0.7, 1], n: 0.7, dust: [0.35, 0.36, 0.4] },
  water: { id: 'glass', sh: [1, 0.3, 1], n: 0.2, dust: null }, fungus: { id: 'chunk', sh: [1.3, 0.8, 1], n: 1.1, dust: [0.86, 0.76, 0.5] }, fir: { id: 'splinter', sh: [2.2, 0.3, 0.5], n: 0.8, dust: null },
};
export function shatterFx(c: Ctx, o: ShatterOpts) {
  const m = SHARD[o.material], sx = o.size.x, sy = o.size.y, sz = o.size.z, big = Math.max(sx, sy, sz), vol = Math.cbrt(Math.max(1e-6, sx * sy * sz)), p = o.center, pw = o.power ?? 1, s = c.sp;
  // Area-ish count: thin plates still get a satisfying handful.
  const want = o.count ?? clamp(6 + Math.sqrt(sx * sy + sy * sz + sx * sz) * 26, 7, 54), n = Math.max(3, Math.min(90, c.n(want * m.n)));
  const len = clamp((vol * 0.6 + big * 0.4) * 1.15 / Math.cbrt(n), 0.018, 0.55), f = o.from; if (o.quat) _q.copy(o.quat); else _q.identity();
  const fl = c.floor(p.x, p.y, p.z), sp0 = (1.4 + 1.3 * Math.sqrt(big)) * (0.6 + pw * 0.55); c.de.erase(p.x, p.y, p.z, big * 0.62 + 0.05);
  // Everything leaves roughly away from the blast, plus an outward puff so pieces separate.
  let bx = 0, by = 0.2, bz = 0; if (f) { bx = p.x - f.x; by = p.y - f.y; bz = p.z - f.z; const l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l; }
  _qi.copy(_q);
  for (let i = 0; i < n; i++) {
    _v.set(rand(-0.5, 0.5) * sx, rand(-0.5, 0.5) * sy, rand(-0.5, 0.5) * sz).applyQuaternion(_qi); const ox = _v.x, oy = _v.y, oz = _v.z, il = 1 / (Math.hypot(ox, oy, oz) + 0.05), d = dir(), v = sp0 * rand(0.45, 1.5);
    const pale = o.material === 'glass' ? 0.2 : 0; const vx = (bx * 0.75 + ox * il * 0.75 + d.x * 0.45) * v, vy = (by * 0.55 + oy * il * 0.5 + d.y * 0.4 + 0.75) * v, vz = (bz * 0.75 + oz * il * 0.75 + d.z * 0.45) * v;
    const h = col(o.colors.length ? o.colors[i % o.colors.length]! : 0xcccccc), t = rand(0.82, 1.12), q = len * (0.45 + 1.1 * Math.random() ** 2), id: SolidId = o.material === 'electronics' && i % 3 === 0 ? 'board' : m.id, w = id === 'board' ? 1 : t;
    c.so.emit(id, p.x + ox, p.y + oy, p.z + oz, vx, vy, vz, q * m.sh[0], q * m.sh[1], q * m.sh[2], id === 'board' ? 1 : h.r * w + (1 - h.r) * pale, id === 'board' ? 1 : h.g * w + (1 - h.g) * pale, id === 'board' ? 1 : h.b * w + (1 - h.b) * pale, fl);
  }
  if (m.dust) spray(s, ST.dust, c.n(2 + big * 5), p.x, p.y, p.z, big * 0.5, 0.6 + big * 1.6, 0.5, 1.1, 0.06 + big * 0.12, 0.1 + big * 0.2, m.dust[0], m.dust[1], m.dust[2], 0.2, big * 0.3);
  switch (o.material) {
    case 'glass': s.emit(ST.glint, p.x, p.y, p.z, 0, 0, 0, 0.12, 0.1 + big * 0.5, 0.8, 1, 1.1); for (let i = 0, k = c.n(5 + big * 14); i < k; i++) { const d = dir(0.4), v = sp0 * rand(0.5, 1.7), h = col(o.colors[i % Math.max(1, o.colors.length)] ?? 0xffffff); s.emit(ST.glintFall, p.x + d.x * sx * 0.4, p.y + d.y * sy * 0.4, p.z + d.z * sz * 0.4, d.x * v, d.y * v, d.z * v, rand(0.35, 0.9), rand(0.02, 0.05), 0.5 + h.r * 0.6, 0.5 + h.g * 0.6, 0.5 + h.b * 0.6); } break;
    case 'metal': case 'gold': spray(s, ST.spark, c.n(6 + big * 10), p.x, p.y, p.z, 2, 5 + sp0 * 1.6, 0.25, 0.7, 0.008, 0.016, 1, 1, 1, 0.3, big * 0.3); break;
    case 'electronics': spray(s, ST.sparkBlue, c.n(14 + big * 12), p.x, p.y, p.z, 2, 6 + sp0, 0.3, 0.9, 0.008, 0.017, 1, 1, 1, 0.4, big * 0.3, 0.2); spray(s, ST.pixel, c.n(12), p.x, p.y, p.z, 1, 5, 0.4, 0.9, 0.012, 0.024, 0.4, 1.2, 0.9, 0.5, big * 0.3); s.emit(ST.glow, p.x, p.y, p.z, 0, 0, 0, 0.18, big, 0.5, 0.9, 1.8); break;
    case 'fruit': { const h = col(o.colors[o.colors.length > 1 ? 1 : 0] ?? 0xff4030); spray(s, ST.drop, c.n(12 + big * 40), p.x, p.y, p.z, 1.5, 3 + sp0 * 1.5, 0.5, 1.2, 0.012, 0.032, h.r, h.g, h.b, 0.4); s.emit(ST.splash, p.x, p.y, p.z, 0, 0, 0, 0.22, big * 0.9 + 0.1, h.r, h.g, h.b); if (p.y - fl < 1.6 && fl === 0) splats(c, p, big * 1.2 + 0.2, 3, h.r, h.g, h.b); break; }
    case 'cake': for (let i = 0, k = c.n(10 + big * 20); i < k; i++) { const d = dir(0.5), v = sp0 * rand(0.5, 1.4), h = col(o.colors[i % o.colors.length] ?? 0xffc0d8); s.emit(i % 2 ? ST.foam : ST.crumb, p.x, p.y, p.z, d.x * v, d.y * v, d.z * v, rand(0.6, 1.3), i % 2 ? rand(0.03, 0.07) : rand(0.012, 0.025), h.r, h.g, h.b); } break;
    case 'water': burstFx(c, p, 'water', 30, 1); break;
    case 'fungus': burstFx(c, p, 'goo', 10 + big * 18, 1); burstFx(c, p, 'spores', 12 + big * 16, 0.8 + big * 0.3); break;
  }
}
function splats(c: Ctx, p: { x: number; z: number }, r: number, n: number, cr: number, cg: number, cb: number, alpha = 0.95) { for (let i = 0; i < n; i++) c.de.add(p.x + rand(-r, r), 0, p.z + rand(-r, r), 0, 1, 0, r * rand(0.18, 0.42), rand(5, 9), SPR.splat + (i & 1), cr * 0.75, cg * 0.75, cb * 0.75, true, true, alpha, rand(0.25, 0.5)); }

// ───────── bursts ─────────
const PAINT = [0xff1744, 0x00b8ff, 0xffd400, 0x2ee65c, 0xc43cff, 0xff6d00, 0xff3da5] as const;
export function burstFx(c: Ctx, p: { x: number; y: number; z: number }, kind: BurstKind, count: number, power: number, to?: THREE.Vector3) {
  const s = c.sp, so = c.so, { x, y, z } = p, k = c.n(Math.min(count, 160)), fl = c.floor(x, y, z), W = Math.sqrt(Math.max(0.05, power)); if (to) _n.copy(to).normalize();
  let vx = 0, vy = 0, vz = 0; const go = (v0: number, v1: number, up: number, wide = 0.5) => { const v = rand(v0, v1) * W; if (to) { cone(_n, wide); vx = _v.x * v; vy = _v.y * v; vz = _v.z * v; } else { const d = dir(up); vx = d.x * v; vy = d.y * v; vz = d.z * v; } };
  const sprite = (st: Style, l0: number, l1: number, s0: number, s1: number, r: number, g: number, b: number) => s.emit(st, x, y, z, vx, vy, vz, rand(l0, l1), rand(s0, s1), r, g, b);
  const solid = (id: SolidId, a: number, b: number, d: number, r: number, g: number, bl: number) => so.emit(id, x, y, z, vx, vy, vz, a, b, d, r, g, bl, fl);
  switch (kind) {
    case 'sparks': for (let i = 0; i < k; i++) { go(2, 9, 0.4); sprite(ST.spark, 0.3, 0.9, 0.012, 0.024, 1, 1, 1); } if (count > 6) s.emit(ST.glow, x, y, z, 0, 0, 0, 0.15, 0.5 * W, 1.4, 0.8, 0.3); break;
    case 'embers': for (let i = 0; i < k; i++) { go(0.6, 3.4, 0.9); sprite(ST.ember, 1, 2.6, 0.014, 0.034, 1, 1, 1); } break;
    case 'confetti': for (let i = 0; i < k; i++) { go(2, 8.5, 0.7); const h = col(pickHex(PARTY)), w = rand(0.07, 0.12), st = i % 8 === 0; solid('paper', st ? 0.26 : w, st ? 0.22 : 0.1, st ? 0.026 : w * rand(0.5, 1), h.r, h.g, h.b); } if (count > 12) s.emit(ST.glint, x, y, z, 0, 0, 0, 0.12, 0.5 * W, 1, 0.8, 1); break;
    case 'paper': for (let i = 0; i < k; i++) { go(1.5, 5.5, 0.7); const t = rand(0.85, 1), w = rand(0.1, 0.22); solid('paper', w, 0.14, w * 0.75, t, t * 0.98, t * 0.92); } break;
    case 'cash': for (let i = 0; i < k; i++) { go(2, 6.5, 0.9); solid('bill', 0.23, 0.2, 0.1, 1, 1, 1); } break;
    case 'cane': for (let i = 0; i < k; i++) { go(0.6, 2.4, 1.1); solid('stick', rand(0.09, 0.17), 0.09, 0.09, 1, 1, 1); go(0.8, 3, 1.2); sprite(ST.chips, 0.35, 0.8, 0.008, 0.016, 1, 0.86, 0.84); } break;
    case 'candy': for (let i = 0; i < k; i++) { go(2, 6, 0.9); const h = col(pickHex(SWEET)), q = rand(0.12, 0.18); solid('sweet', q, q, q, h.r, h.g, h.b); } break;
    case 'gumballs': for (let i = 0; i < k; i++) { go(1.6, 5, 0.7); const h = col(pickHex(SWEET)), q = rand(0.06, 0.09); solid('ball', q, q, q, h.r, h.g, h.b); } break;
    case 'feathers': for (let i = 0; i < k; i++) { go(1.5, 5.5, 0.5); const q = rand(0.16, 0.3), t = rand(0.86, 1); solid('feather', q, q, q, t, t, t); } if (count > 5) spray(s, ST.dust, c.n(5), x, y, z, 0.4, 1.6, 0.6, 1.1, 0.12, 0.22, 1, 0.99, 0.96, 0.2); break;
    case 'coins': for (let i = 0; i < k; i++) { go(2, 6, 1); const q = rand(0.06, 0.08); solid('coin', q, q, q, 1, 1, 1); } spray(s, ST.glintFall, c.n(count * 0.3), x, y, z, 2 * W, 5 * W, 0.4, 0.9, 0.04, 0.08, 1.3, 1, 0.4, 0.9); break;
    case 'popcorn': for (let i = 0; i < k; i++) { go(1.8, 6, 1.1); const q = rand(0.075, 0.115); solid('popcorn', q, q, q, 1, 1, 1); } break;
    case 'toast': for (let i = 0; i < k; i++) { go(1, 4, 0.6); if (i % 9 === 4) solid('toast', 0.11, 0.11, 0.11, 1, 1, 1); else { const b = i % 3 ? 1 : 0.45; sprite(ST.crumb, 0.5, 1.1, 0.012, 0.03, 0.62 * b, 0.34 * b, 0.12 * b); } } break;
    case 'cake': for (let i = 0; i < k; i++) { go(1.2, 4.5, 0.7); if (i % 3 === 0) { const q = rand(0.07, 0.15), h = col(i % 2 ? 0xe8b06a : 0x6a3a1c); solid('chunk', q, q, q, h.r, h.g, h.b); } else if (i % 3 === 1) sprite(ST.foam, 0.7, 1.4, 0.045, 0.1, 1, i % 2 ? 0.95 : 0.55, i % 2 ? 0.92 : 0.72); else sprite(ST.crumb, 0.5, 1, 0.014, 0.032, 0.7, 0.4, 0.18); } break;
    case 'bubbles': for (let i = 0; i < k; i++) { go(0.4, 2.6, 0.5); const t = i % 3; s.emit(ST.bubble, x + rand(-0.15, 0.15), y, z + rand(-0.15, 0.15), vx, vy, vz, rand(1.2, 3.4), rand(0.025, 0.085), t === 0 ? 1.1 : 0.85, t === 1 ? 1.15 : 0.95, 1.25, rand(0.35)); } break;
    case 'water': case 'soda': {
      const fizz = kind === 'soda', r = fizz ? 0.36 : 0.6, g = fizz ? 0.13 : 0.86, b = fizz ? 0.04 : 1.06; for (let i = 0; i < k * 1.5; i++) { go(1.5, 5.5, 0.9, 0.3); if (fizz && i % 3 === 0) sprite(ST.foam, 0.4, 0.9, 0.02, 0.045, 1, 0.9, 0.78); else sprite(ST.drop, 0.5, 1.2, 0.015, 0.04, r, g, b); }
      if (count > 5) { spray(s, ST.mist, c.n(4 + count * 0.12), x, y, z, 0.4 * W, 2.2 * W, 0.4, 0.9, 0.16, 0.3, fizz ? 0.85 : 0.85, fizz ? 0.7 : 0.96, fizz ? 0.55 : 1.06, 0.4); if (y < 1.8 && fl === 0) splats(c, p, 0.45 * W, 2, fizz ? 0.09 : 0.05, fizz ? 0.035 : 0.065, fizz ? 0.012 : 0.08, 0.45); } break;
    }
    case 'juice': { for (let i = 0; i < k * 1.5; i++) { go(1.4, 5.2, 0.6); const o = i % 4 === 0; sprite(ST.drop, 0.5, 1.2, 0.017, 0.046, 1, o ? 0.36 : 0.07, o ? 0.03 : 0.05); } s.emit(ST.splash, x, y, z, 0, 0, 0, 0.2, 0.35 * W, 0.8, 0.05, 0.03); if (count > 5 && y < 2 && fl === 0) splats(c, p, 0.5 * W, 3, 0.9, 0.07, 0.04); break; }
    case 'paint': { const h = col(pickHex(PAINT)); s.emit(ST.splash, x, y, z, 0, 0, 0, 0.24, 0.7 * W, h.r, h.g, h.b); for (let i = 0; i < k; i++) { go(1.6, 6.5, 0.7); sprite(ST.drop, 0.6, 1.3, 0.022, 0.062, h.r, h.g, h.b); } if (y < 2.4 && fl === 0) { splats(c, p, 1.0 * W, 6, h.r, h.g, h.b); c.de.add(x, 0, z, 0, 1, 0, 0.75 * W, 10, SPR.splat, h.r * 0.75, h.g * 0.75, h.b * 0.75, true, true, 0.95, 0.22); } break; }
    case 'foam': for (let i = 0; i < k; i++) { go(1, 4.4, 0.6, 0.35); sprite(ST.foam, 1, 2.4, 0.04, 0.1, 1.02, 1.02, 1.05); } break;
    // Specks, never a cloud: whatever stands behind this has to stay in plain sight.
    case 'spores': for (let i = 0; i < k; i++) { go(0.4, 2.4, 0.9); const v = i % 3; s.emit(ST.mote, x + rand(-0.15, 0.15) * W, y + rand(-0.1, 0.1), z + rand(-0.15, 0.15) * W, vx, vy, vz, rand(1.1, 2.6), rand(0.014, 0.032), v === 1 ? 0.75 : 1, v === 1 ? 1 : v ? 0.62 : 0.86, v === 1 ? 0.4 : v ? 0.95 : 0.32); } break;
    case 'goo': for (let i = 0; i < k; i++) { go(1.4, 5, 0.7); const o = i % 5 < 2; if (i % 4 === 3) solid('chunk', rand(0.04, 0.09), rand(0.03, 0.06), rand(0.04, 0.08), 0.92, 0.82, 0.62); else sprite(ST.drop, 0.5, 1.1, 0.016, 0.04, o ? 0.58 : 0.86, o ? 0.27 : 0.62, o ? 0.82 : 0.2); } if (count > 7 && y < 2 && fl === 0) splats(c, p, 0.55 * W, 3, 0.5, 0.3, 0.6, 0.7); break;
    case 'soil': for (let i = 0; i < k; i++) { go(1.5, 5.5, 1.5, 0.45); const t = rand(0.75, 1.15); if (i % 3) sprite(ST.chips, 0.5, 1.1, 0.014, 0.038, 0.3 * t, 0.21 * t, 0.13 * t); else solid('chunk', rand(0.05, 0.13), rand(0.04, 0.1), rand(0.05, 0.12), 0.36 * t, 0.26 * t, 0.17 * t); } break;
    // Powder that hangs, lumps that do not, and a glint where the sun finds a flake.
    case 'snow': for (let i = 0; i < k; i++) { go(0.8, 4, 0.6); if (i % 3 === 0) { const q = rand(0.04, 0.12); solid('chunk', q, q * 0.8, q, 1.15, 1.2, 1.3); } else if (i % 3 === 1) s.emit(ST.powder, x, y, z, vx * 0.7, vy * 0.6, vz * 0.7, rand(0.7, 1.4), rand(0.12, 0.26) * W, 1.02, 1.05, 1.1); else sprite(ST.flake, 0.7, 1.6, 0.012, 0.024, 1.2, 1.25, 1.35); } break;
    case 'needles': for (let i = 0; i < k; i++) { go(0.8, 3.6, 0.6); const t = rand(0.7, 1.3); sprite(i % 2 ? ST.crumb : ST.chips, 0.7, 1.5, 0.008, 0.02, 0.1 * t, 0.27 * t, 0.09 * t); } break;
    case 'dust': for (let i = 0; i < k; i++) { go(0.6, 3, 0.4); const t = rand(0.85, 1.1); s.emit(ST.dust, x + rand(-0.1, 0.1), y, z + rand(-0.1, 0.1), vx, vy, vz, rand(0.7, 1.5), rand(0.17, 0.38) * W, 0.66 * t, 0.6 * t, 0.52 * t); } break;
    case 'steam': for (let i = 0; i < k; i++) { go(0.5, 2.4, 1.3, 0.35); s.emit(ST.steam, x, y, z, vx, vy, vz, rand(0.9, 1.9), rand(0.18, 0.36) * W, 1, 1, 1.02, rand(0.25)); } break;
  }
}
