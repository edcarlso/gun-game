import * as THREE from 'three';
import type { Surf } from '../core/sculpt';
import type { PropId } from '../core/catalog';
import type { Prop } from '../core/types';
import { blob, propBounds, type Frame, type PutOpts, type Stage } from './kit';
import { lerp } from '../core/math';
import type { Thing } from '../props/extra';
import { SURFACES } from '../props/smash/surfaces';

const TAU = Math.PI * 2;
type Item = readonly [PropId, number?];

// ───────── nature ─────────
export function tree(f: Frame, h = 6, lo = '#2f5a2a', hi = '#9cc24a', solid = true) {
  const { rng, r } = { rng: f.st.rng, r: (a: number, b: number) => f.st.r(a, b) }, t = h * 0.42;
  f.art((s) => {
    s.cyl(['wood', '#6b4a32'], h * 0.028, h * 0.05, t * 1.25, { p: [0, t * 0.62, 0] }, 'y', 7);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rng(); s.cyl(['wood', '#6b4a32'], h * 0.012, h * 0.022, h * 0.28, { p: [Math.cos(a) * h * 0.07, t * 1.12, Math.sin(a) * h * 0.07], r: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6] }, 'y', 5); }
  });
  f.geo('matte', blob(rng, h * 0.27, lo, hi, [0, h * 0.78, 0]));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + r(-0.4, 0.4), d = h * r(0.16, 0.24); f.geo('matte', blob(rng, h * r(0.15, 0.22), lo, hi, [Math.cos(a) * d, h * r(0.55, 0.72), Math.sin(a) * d])); }
  if (solid) f.solid(h * 0.08, t, h * 0.08, 0, 0, 0, 'wood');
}
export function pine(f: Frame, h = 7, lo = '#1d3b2c', hi = '#4c7a4a') {
  f.art((s) => s.cyl(['wood', '#4f3a2b'], h * 0.02, h * 0.03, h * 0.3, { p: [0, h * 0.15, 0] }, 'y', 6));
  for (let i = 0; i < 4; i++) {
    const g = new THREE.ConeGeometry(h * (0.2 - i * 0.04), h * 0.32, 8).toNonIndexed(), y = h * (0.3 + i * 0.19), p = g.attributes.position!; g.deleteAttribute('uv');
    const a = new THREE.Color(lo), b = new THREE.Color(hi), col = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) { const t = lerp(0, 0.7, i / 3) + (p.getY(k) > 0 ? 0.3 : 0); col.set([lerp(a.r, b.r, t), lerp(a.g, b.g, t), lerp(a.b, b.b, t)], k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.rotateY(i); g.translate(0, y, 0); f.geo('matte', g);
  }
}
export function bush(f: Frame, r = 0.7, lo = '#35602c', hi = '#93b84a', n = 3) { for (let i = 0; i < n; i++) f.geo('matte', blob(f.st.rng, r * f.st.r(0.6, 1), lo, hi, [(i - (n - 1) / 2) * r * 1.1, r * 0.5, f.st.r(-0.15, 0.15)])); }
export function rock(f: Frame, r = 0.8, lo = '#5e5a55', hi = '#a39c90', squash = 0.6) { f.geo('matte', blob(f.st.rng, r, lo, hi, [0, r * squash * 0.45, 0], squash, 1, 0.3)); f.st.collide('concrete', { k: 'ball', r: r * 0.62, p: f.w(0, r * 0.1, 0) }); }
/** Grass tufts as three-sided spikes, scattered in a rectangle; keep(x,z) culls. */
export function grass(st: Stage, n: number, x0: number, x1: number, z0: number, z1: number, cols: string[], h = 0.22, keep: (x: number, z: number) => boolean = () => true) {
  const c = new THREE.Color(), pos: number[] = [], nor: number[] = [], col: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = st.r(x0, x1), z = st.r(z0, z1); if (!keep(x, z)) continue;
    c.set(st.pick(cols));
    for (let k = 0; k < 4; k++) {
      const a = st.r(0, TAU), hh = h * st.r(0.5, 1.2), lx = Math.cos(a) * hh * 0.5, lz = Math.sin(a) * hh * 0.5, wx = -Math.sin(a) * 0.022, wz = Math.cos(a) * 0.022, bx = x + lx * 0.3, bz = z + lz * 0.3;
      pos.push(bx - wx, 0, bz - wz, bx + wx, 0, bz + wz, x + lx, hh, z + lz, bx + wx, 0, bz + wz, bx - wx, 0, bz - wz, x + lx, hh, z + lz);
      for (let q = 0; q < 6; q++) { nor.push(0, 1, 0); const t = q % 3 === 2 ? 1.25 : 0.62; col.push(c.r * t, c.g * t, c.b * t); }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  st.root.geo('matte', g, false);
}
export function cactus(f: Frame, h = 3, far = false) {
  const g: Surf = ['matte', '#5a8a4a'], g2: Surf = ['matte', '#6f9f55'], r = h * 0.075;
  if (far) { f.art((s) => { s.cyl(g, r * 0.8, r, h, { p: [0, h / 2, 0] }, 'y', 7); for (const [sd, y, l] of [[1, 0.45, 0.3], [-1, 0.32, 0.38]] as const) { s.cyl(g, r * 0.6, r * 0.6, h * 0.2, { p: [sd * h * 0.1, h * y, 0] }, 'x', 5); s.cyl(g, r * 0.55, r * 0.6, h * l, { p: [sd * h * 0.19, h * (y + l / 2 - 0.02), 0] }, 'y', 6); } }, false); return; }
  f.art((s) => {
    s.capsule(g, r, h - r, { p: [0, h / 2, 0] });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.cyl(g2, r * 0.12, r * 0.2, h - r * 1.6, { p: [Math.cos(a) * r * 0.92, h / 2, Math.sin(a) * r * 0.92] }, 'y', 5); }
    for (const [sd, y, l] of [[1, 0.45, 0.3], [-1, 0.32, 0.38]] as const) { s.pipe(g, [[0, h * y, 0], [sd * h * 0.14, h * y, 0], [sd * h * 0.19, h * (y + 0.06), 0], [sd * h * 0.19, h * (y + l), 0]], r * 0.7, 14, 9); s.sphere(g2, r * 0.7, { p: [sd * h * 0.19, h * (y + l), 0] }, 9); }
    s.ico(['matte', '#e8508a'], r * 0.5, 0, { p: [0, h + r * 0.1, 0] });
  });
  f.solidCyl(r, h, 0, 0, 0, 'fruit');
}
/** Banded sandstone butte. */
export function mesa(f: Frame, w: number, h: number, bands = ['#7a3b2c', '#a3523a', '#c26c46', '#b05a3e', '#d98a5a']) {
  const seg = 14, jit = Array.from({ length: seg }, () => f.st.r(0.78, 1.15)), lay = [0, 0.3, 0.42, 0.55, 0.7, 0.86, 1], wid = [1.5, 1.05, 0.88, 0.86, 0.78, 0.8, 0.74];
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), at = (l: number, i: number) => { const a = ((i % seg) / seg) * TAU, r = (w / 2) * wid[l]! * jit[i % seg]!; return [Math.cos(a) * r, h * lay[l]!, Math.sin(a) * r * 0.7] as const; };
  for (let l = 0; l < lay.length - 1; l++) for (let i = 0; i < seg; i++) { const a = at(l, i), b = at(l, i + 1), d = at(l + 1, i), e = at(l + 1, i + 1); pos.push(...a, ...d, ...b, ...b, ...d, ...e); c.set(bands[l % bands.length]!).multiplyScalar(f.st.r(0.9, 1.08)); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
  for (let i = 0; i < seg; i++) { pos.push(0, h * 1.02, 0, ...at(lay.length - 1, i + 1), ...at(lay.length - 1, i)); c.set(bands[bands.length - 1]!); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); f.geo('matte', g, false);
}
/** Soft rolling ridge far away: a jagged strip facing the player. */
export function ridge(st: Stage, radius: number, a0: number, a1: number, hMin: number, hMax: number, color: string, steps = 40, smooth = 0.5) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Color(color); let h = (hMin + hMax) / 2, ph = h;
  for (let i = 0; i < steps; i++) {
    const p = (k: number, y: number) => { const a = lerp(a0, a1, k / steps); return [Math.sin(a) * -radius, y, -Math.cos(a) * radius]; };
    h = lerp(st.r(hMin, hMax), ph, smooth); const A = p(i, -1), B = p(i + 1, -1), C = p(i, ph), D = p(i + 1, h); ph = h;
    pos.push(...A, ...B, ...C, ...B, ...D, ...C); for (let k = 0; k < 6; k++) { nor.push(0, 1, 0); const t = k === 2 || k === 4 || k === 5 ? 1.15 : 0.85; col.push(c.r * t, c.g * t, c.b * t); }
    pos.push(...A, ...C, ...B, ...B, ...C, ...D); for (let k = 0; k < 6; k++) { nor.push(0, 1, 0); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); st.root.geo('matte', g, false);
}

// ───────── built things ─────────
export interface HouseOpts { w?: number; d?: number; h?: number; wall?: string; roof?: string; trim?: string; lit?: boolean; chimney?: boolean }
/** Clapboard suburban house, gable facing +Z. */
export function house(f: Frame, o: HouseOpts = {}) {
  const w = o.w ?? 9, d = o.d ?? 7, h = o.h ?? 4.6, wall = o.wall ?? '#e8dcc0', trim: Surf = ['matte', o.trim ?? '#fff7e6'], roof: Surf = ['matte', o.roof ?? '#7a4238'], pk = w * 0.36, sl = Math.hypot(w / 2, pk), an = Math.atan2(pk, w / 2);
  f.art((s) => {
    s.box(['matte', wall], w, h, d, { p: [0, h / 2, 0] });
    const g = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, pk)]); s.geo(['matte', wall], new THREE.ExtrudeGeometry(g, { depth: d, bevelEnabled: false }), { p: [0, h, -d / 2] });
    for (let y = 0.35; y < h; y += 0.42) s.box(['matte', new THREE.Color(wall).multiplyScalar(0.84).getHex()], w + 0.03, 0.035, d + 0.03, { p: [0, y, 0] });
    for (const sd of [-1, 1]) {
      s.box(roof, sl + 0.6, 0.18, d + 0.9, { p: [sd * (w / 4 + 0.16), h + pk / 2 - 0.02, 0], r: [0, 0, -sd * an] });
      s.box(trim, sl + 0.62, 0.22, 0.12, { p: [sd * (w / 4 + 0.16), h + pk / 2 - 0.06, d / 2 + 0.44], r: [0, 0, -sd * an] });
      s.box(trim, 0.16, h, 0.16, { p: [sd * w / 2, h / 2, d / 2] });
    }
    const win = (x: number, y: number, ww: number, hh: number) => { s.box(trim, ww + 0.24, hh + 0.24, 0.1, { p: [x, y, d / 2 + 0.03] }); s.box(o.lit ? ['glow', '#ffc566'] : ['ceramic', '#53718a'], ww, hh, 0.06, { p: [x, y, d / 2 + 0.07] }); s.box(trim, 0.05, hh, 0.05, { p: [x, y, d / 2 + 0.1] }); s.box(trim, ww, 0.05, 0.05, { p: [x, y, d / 2 + 0.1] }); };
    win(-w * 0.27, h * 0.36, 1.3, 1.3); win(-w * 0.27, h * 0.76, 1.1, 1.1); win(w * 0.27, h * 0.76, 1.1, 1.1); win(0, h + pk * 0.4, 0.8, 0.8);
    s.box(trim, 1.25, 2.3, 0.1, { p: [w * 0.22, 1.15, d / 2 + 0.03] }); s.box(['paint', '#a8322b'], 1, 2.1, 0.1, { p: [w * 0.22, 1.05, d / 2 + 0.06] }); s.sphere(['gold', '#e5b84a'], 0.05, { p: [w * 0.22 + 0.36, 1.05, d / 2 + 0.14] }, 8);
    if (o.chimney !== false) { s.box(['matte', '#8d4a3c'], 0.8, 2.6, 0.8, { p: [w * 0.26, h + pk * 0.75, -d * 0.15] }); s.box(['matte', '#c9b8a2'], 0.95, 0.16, 0.95, { p: [w * 0.26, h + pk * 0.75 + 1.3, -d * 0.15] }); }
  });
  f.solid(w, h, d, 0, 0, 0, 'wood');
}
/** Board fence of length w along x. With `o` it breaks, a bay at a time. */
export function boardFence(f: Frame, w: number, h: number, cols: string[], cap = '#b98a5a', solid = true, o?: Thing, bays = Math.max(1, Math.round(w / 3.4))) {
  const { st } = f, n = Math.round(w / 0.17), m = o ? bays : 1, step = w / Math.max(1, Math.round(w / 2.4));
  const bay = (f: Frame, k: number) => { const a = -w / 2 + (k * w) / m, b = a + w / m; f.art((s) => {
    for (let i = Math.round((n * k) / m); i < Math.round((n * (k + 1)) / m); i++) { const hh = h + st.r(-0.04, 0.05); s.box(['wood', st.pick(cols)], w / n - 0.012, hh, 0.028, { p: [-w / 2 + (i + 0.5) * (w / n), hh / 2, st.r(-0.006, 0.006)], r: [0, 0, st.r(-0.012, 0.012)] }); }
    for (const y of [0.35, h - 0.35]) s.box(['wood', cap], w / m, 0.09, 0.05, { p: [(a + b) / 2, y, 0.04] });
    for (let x = -w / 2; x <= w / 2 + 0.01; x += step) if (x >= a - 0.01 && (x < b - 0.01 || k === m - 1)) s.box(['wood', cap], 0.12, h + 0.12, 0.12, { p: [x, (h + 0.12) / 2, -0.06] });
  }); if (solid) f.block(w / m, h, 0.12, (a + b) / 2, 0, 0, 'wood'); };
  for (let k = 0; k < m; k++) if (o) f.breaks(o, (f) => bay(f, k)); else bay(f, k); if (solid) f.shade(w, 0.12, 0, 0);
}
/** The classic can-shooting plank on two posts. Returns the height of its top. */
export function plankRail(f: Frame, w: number, h = 1.04) {
  // One bay at a time, so that one bay at a time comes down.
  const n = Math.max(2, Math.round(w / 2.2) + 1), bays = n - 1, l = w / bays, cuts = Array.from({ length: Math.ceil(w * 3) }, () => [f.st.r(0.1, 0.4), f.st.r(-w / 2 + 0.2, w / 2 - 0.2), f.st.r(-0.08, 0.08)] as const);
  for (let b = 0; b < bays; b++) f.at((b - (bays - 1) / 2) * l, 0, 0).breaks({ name: 'Shooting Gallery', hp: 150, value: 5, bits: 4 }, (g) => {
    g.art((s) => {
      s.box(['wood', '#c2925c'], l / 2, 0.055, 0.2, { p: [-l / 4, h - 0.0275, 0] }).box(['wood', '#c2925c'], l / 2, 0.055, 0.2, { p: [l / 4, h - 0.0275, 0] }); s.box(['wood', '#a87a48'], l, 0.12, 0.035, { p: [0, h - 0.42, 0.02] });
      for (let i = 0; i < n; i++) if (Math.min(i, bays - 1) === b) s.cyl(['wood', '#8a6340'], 0.065, 0.08, h - 0.05, { p: [lerp(-w / 2 + 0.2, w / 2 - 0.2, i / bays) - (b - (bays - 1) / 2) * l, (h - 0.05) / 2, 0] }, 'y', 7);
      for (const [c, x, z] of cuts) { const q = x + w / 2 - b * l - l / 2; if (Math.abs(q) <= l / 2) s.box(['wood', '#9d6f40'], c, 0.004, 0.006, { p: [q, h + 0.001, z] }); }
    });
    g.solid(l, 0.055, 0.2, 0, h - 0.055, 0, 'wood'); g.solid(l, 0.12, 0.05, 0, h - 0.48, 0.02, 'wood');
  });
  return h;
}
/** Bar on two sawhorse legs with steel plates hanging from it. `plates` are target_steel variants 1-4, spread evenly. */
export function gongFrame(f: Frame, w: number, bar: number, plates: readonly number[], name?: string) {
  const Y: Surf = ['paint', '#ffc21f'], D: Surf = ['gunmetal', '#3a3f48'], up: Prop[] = [], frame = (f: Frame) => { f.art((s) => {
    for (const x of [-w / 2, w / 2]) { for (const q of [-1, 1]) s.cyl(Y, 0.032, 0.038, bar * 1.035, { p: [x, bar / 2, q * bar * 0.13], r: [-q * 0.26, 0, 0] }, 'y', 8); s.box(D, 0.05, 0.05, bar * 0.32, { p: [x, bar * 0.36, 0] }); s.sphere(D, 0.06, { p: [x, bar, 0] }, 8); }
    s.cyl(D, 0.03, 0.03, w + 0.24, { p: [0, bar, 0] }, 'x', 8);
    if (name) { for (const x of [-w * 0.3, w * 0.3]) s.box(D, 0.03, 0.3, 0.03, { p: [x, bar + 0.15, -0.045] }); s.box(Y, w * 0.86, 0.36, 0.04, { p: [0, bar + 0.32, -0.01] }).sign(name, w * 0.83, 0.32, { bg: '#1d1f24', fg: '#ffc21f' }, { p: [0, bar + 0.32, 0.014] }); }
  });
  for (const x of [-w / 2, w / 2]) f.solid(0.08, bar, bar * 0.28, x, 0, 0, 'metal'); f.solid(w, 0.06, 0.06, 0, bar - 0.03, 0, 'metal'); if (name) f.plate(w * 0.83, 0.32, 0, bar + 0.32, 0.014); };
  // It has a job until the last plate is off.
  f.breaks({ name: 'Out of Office', mat: 'metal', hp: 100, value: name ? 1 : 4, until: up }, frame);
  plates.forEach((v, i) => up[i] = f.put('target_steel', (i - (plates.length - 1) / 2) * (w / plates.length), bar - propBounds('target_steel', v).size.y, 0, { v }));
}
/** Six small plates on a rail. Each drops to one good hit; all six quickly pays extra. */
export function plateRack(f: Frame, y = 1.34) {
  const w = 2, D: Surf = ['gunmetal', '#3a3f48'], Y: Surf = ['paint', '#ffc21f'];
  const up: Prop[] = []; f.breaks({ name: 'Out of Office', mat: 'metal', hp: 100, value: 4, until: up }, (f) => {
  f.art((s) => { s.box(Y, w + 0.1, 0.09, 0.09, { p: [0, y - 0.045, 0] }); for (const x of [-w * 0.42, w * 0.42]) { s.box(D, 0.07, y - 0.09, 0.07, { p: [x, (y - 0.09) / 2, 0] }); s.box(D, 0.08, 0.05, 0.7, { p: [x, 0.025, 0] }); } });
  f.solid(w + 0.1, 0.09, 0.09, 0, y - 0.09, 0, 'metal'); for (const x of [-w * 0.42, w * 0.42]) f.solid(0.07, y - 0.09, 0.07, x, 0, 0, 'metal'); });
  for (let i = 0; i < 6; i++) up.push(f.put('target_steel', (i - 2.5) * 0.34, y, 0, { v: 5 }));
}
/** Dueling tree: paddles alternate sides of a post and whip across when hit. */
export function duelingTree(f: Frame, n = 5, y0 = 1.18, gap = 0.27) {
  const h = y0 + n * gap + 0.05, D: Surf = ['gunmetal', '#3a3f48'];
  const up: Prop[] = []; f.breaks({ name: 'Family Tree', mat: 'metal', hp: 100, value: 4, until: up }, (f) => {
  f.art((s) => { s.cyl(D, 0.032, 0.036, h, { p: [0, h / 2, 0] }, 'y', 10); s.sphere(['paint', '#ffc21f'], 0.06, { p: [0, h, 0] }, 10); for (const r of [0, Math.PI / 2]) s.box(D, 0.95, 0.05, 0.07, { p: [0, 0.025, 0], r: [0, r, 0] }); });
  f.solid(0.07, h, 0.07, 0, 0, 0, 'metal'); }); for (let i = 0; i < n; i++) up.push(f.put('target_steel', 0, y0 + i * gap, 0, { v: 6, ry: i % 2 ? Math.PI : 0 }));
}
export function stump(f: Frame, r = 0.32, h = 0.5) { f.breaks({ name: 'Former Tree', hp: 90, value: 3 }, (f) => {
  f.art((s) => { s.cyl(['wood', '#6d4b33'], r, r * 1.15, h, { p: [0, h / 2, 0] }, 'y', 11); s.cyl(['wood', '#d9b07a'], r * 0.93, r * 0.93, 0.012, { p: [0, h, 0] }, 'y', 11); for (const k of [0.65, 0.35]) s.torus(['wood', '#b98a55'], r * k, 0.006, { p: [0, h + 0.004, 0], r: [Math.PI / 2, 0, 0] }, TAU, 12); for (let i = 0; i < 4; i++) { const a = i * 1.7; s.box(['wood', '#6d4b33'], r * 0.9, 0.14, 0.14, { p: [Math.cos(a) * r, 0.05, Math.sin(a) * r], r: [0, -a, -0.35] }); } });
  f.solidCyl(r * 1.03, h + 0.006, 0, 0, 0, 'wood'); });
}
export function hayBale(f: Frame, w = 1.3, h = 0.7, d = 0.7) { f.breaks({ name: 'Last Straw', mat: 'dirt', burns: true, hp: 80, value: 3, sound: 'break_fabric', bursts: [['dust', 20]] }, (f) => {
  f.art((s) => { s.rbox(['matte', '#d9b04c'], w, h, d, 0.06, { p: [0, h / 2, 0] }, 1); for (const x of [-0.25, 0.25]) s.box(['matte', '#a34a2e'], 0.03, h + 0.012, d + 0.012, { p: [x * w, h / 2, 0] }); for (let i = 0; i < 26; i++) s.box(['matte', f.st.pick(['#f0cf74', '#b98c32', '#e2bd5c'])], f.st.r(0.08, 0.26), 0.012, 0.012, { p: [f.st.r(-w / 2, w / 2), f.st.r(0.05, h), d / 2 + 0.004], r: [0, f.st.r(-0.3, 0.3), f.st.r(-0.6, 0.6)] }); });
  f.solid(w, h, d, 0, 0, 0, 'dirt'); });
}
export function powerLine(st: Stage, pts: [number, number][], h = 8) {
  st.root.art((s) => {
    for (const [x, z] of pts) { s.cyl(['wood', '#5a4230'], 0.1, 0.15, h, { p: [x, h / 2, z] }, 'y', 7); s.box(['wood', '#5a4230'], 1.9, 0.12, 0.12, { p: [x, h - 0.6, z] }); for (const k of [-0.8, 0, 0.8]) s.cyl(['ceramic', '#4e8f86'], 0.05, 0.06, 0.16, { p: [x + k, h - 0.46, z] }, 'y', 6); }
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]!, b = pts[i + 1]!; for (const k of [-0.8, 0, 0.8]) s.pipe(['matte', '#1d1a1c'], [[a[0] + k, h - 0.38, a[1]], [(a[0] + b[0]) / 2 + k, h - 1.3, (a[1] + b[1]) / 2], [b[0] + k, h - 0.38, b[1]]], 0.016, 8, 3); }
  }, false);
}
/** Catenary of glowing bulbs from a to b. */
export function stringLights(st: Stage, a: [number, number, number], b: [number, number, number], sag: number, cols: string[], n = 14, r = 0.055) {
  const m: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 1.33, (a[2] + b[2]) / 2], q = (t: number) => [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * t - 4 * sag * t * (1 - t) * (k === 1 ? 1 : 0)) as [number, number, number];
  st.root.art((s) => { s.pipe(['matte', '#17131c'], [a, q(0.25), [m[0], (a[1] + b[1]) / 2 - sag, m[2]], q(0.75), b], 0.012, 12, 3); for (let i = 0; i < n; i++) { const p = q((i + 0.5) / n); s.ico(['glow', new THREE.Color(cols[i % cols.length]!).multiplyScalar(1.5).getHex()], r, 0, { p: [p[0], p[1] - r * 1.4, p[2]] }); s.box(['matte', '#17131c'], r * 0.7, r * 0.8, r * 0.7, { p: [p[0], p[1] - r * 0.3, p[2]] }); } }, false);
}
/** Papel picado: a cord of cut-paper flags. */
export function papel(st: Stage, a: [number, number, number], b: [number, number, number], sag: number, cols: string[], n = 12) {
  const c = new THREE.Color(), pos: number[] = [], nor: number[] = [], col: number[] = [], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, w = (L / n) * 0.44, h = w * 1.5;
  const P = (t: number, o: number, y: number) => [a[0] + dx * t + ux * o, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t) - y, a[2] + dz * t + uz * o];
  const flush = () => { const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]] as const) { g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); v.length = 0; } st.root.geo('matte', g, false); };
  const tri = (A: number[], B: number[], C: number[], k = 1) => { for (const [x, y, z] of [[A, B, C], [A, C, B]]) { pos.push(...x!, ...y!, ...z!); for (let i = 0; i < 3; i++) { nor.push(0, 0.6, 0.8); col.push(c.r * k, c.g * k, c.b * k); } } };
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; c.set(cols[i % cols.length]!);
    // Frame of the sheet with a diamond cut out, then a zig-zag hem.
    const TL = P(t, -w, 0), TR = P(t, w, 0), BL = P(t, -w, h), BR = P(t, w, h), dT = P(t, 0, h * 0.24), dB = P(t, 0, h * 0.76), dL = P(t, -w * 0.5, h * 0.5), dR = P(t, w * 0.5, h * 0.5);
    tri(TL, dL, dT); tri(TL, dT, TR); tri(TR, dT, dR); tri(TR, dR, BR); tri(BR, dR, dB); tri(BR, dB, BL); tri(BL, dB, dL); tri(BL, dL, TL);
    for (let k = 0; k < 4; k++) tri(P(t, -w + (k * w) / 2, h), P(t, -w + ((k + 0.5) * w) / 2, h * 1.18), P(t, -w + ((k + 1) * w) / 2, h), 0.9);
    if (i % 3 === 2 || i === n - 1) flush();
  }
  st.root.art((s) => s.pipe(['matte', '#efe6d0'], [a, P(0.25, 0, 0) as never, P(0.5, 0, 0) as never, P(0.75, 0, 0) as never, b], 0.008, 10, 3), false);
}
export function sandbags(f: Frame, w: number, rows = 3) {
  f.art((s) => { for (let r = 0; r < rows; r++) { const n = Math.round(w / 0.52) - (r % 2); for (let i = 0; i < n; i++) s.geo(['matte', f.st.pick(['#a5946b', '#b3a278', '#97875f', '#ad9a6d'])], new THREE.SphereGeometry(0.3, 8, 5), { p: [(i - (n - 1) / 2) * 0.52, 0.12 + r * 0.21, f.st.r(-0.03, 0.03)], r: [0, f.st.r(-0.15, 0.15), f.st.r(-0.06, 0.06)], s: [1, 0.48, 0.72] }); } });
  f.solid(w, rows * 0.21 + 0.04, 0.42, 0, 0, 0, 'dirt');
}
/** `label`: what is screwed to it. */
export function plinth(f: Frame, w: number, h: number, label?: (f: Frame) => void, surf: Surf = ['ceramic', '#f3ede2'], trim: Surf = ['gold', '#d9ab4a']) {
  f.breaks({ name: 'Moral High Ground', mat: 'ceramic', hp: 90, value: 6 }, (f) => {
  f.art((s) => { s.box(surf, w * 0.82, h, w * 0.82, { p: [0, h / 2, 0] }); s.box(surf, w, h * 0.1, w, { p: [0, h * 0.95, 0] }); s.box(surf, w, h * 0.12, w, { p: [0, h * 0.06, 0] }); s.box(trim, w * 0.85, 0.02, w * 0.85, { p: [0, h * 0.87, 0] }); s.box(trim, w * 0.85, 0.02, w * 0.85, { p: [0, h * 0.14, 0] }); });
  f.solid(w, h, w, 0, 0, 0, 'ceramic'); label?.(f); });
}
export function rug(f: Frame, w: number, d: number, c1: string, c2: string, c3: string) { f.art((s) => { s.box(['matte', c1], w, 0.012, d, { p: [0, 0.006, 0] }); s.box(['matte', c2], w - 0.24, 0.014, d - 0.24, { p: [0, 0.007, 0] }); s.box(['matte', c1], w - 0.4, 0.016, d - 0.4, { p: [0, 0.008, 0] }); for (let z = -d / 2 + 0.9; z < d / 2 - 0.5; z += 1.3) s.box(['matte', c3], w * 0.24, 0.018, w * 0.24, { p: [0, 0.009, z], r: [0, Math.PI / 4, 0] }); }, false); }

// ───────── stocked furniture ─────────
export const SHELF_Y = SURFACES.shelf, SHELF_W = 1.6;
/** A destructible shelf (front +Z) stocked per board, bottom to top. */
export function stockShelf(f: Frame, boards: (readonly Item[] | null)[], o: PutOpts & { pad?: number; max?: number } = {}) {
  f.put('shelf', 0, 0, 0);
  boards.forEach((items, i) => { if (items) f.fill(items, SHELF_W - 0.14, SHELF_Y[i]!, 0, { clear: i === 3 ? 0.8 : 0.44, depth: 0.36, pad: 0.04, ...o }); });
}
/** A destructible table with things on it; [item, x, z, opts]. */
export function stockTable(f: Frame, items: readonly (readonly [PropId, number, number, PutOpts?])[], v = 0) {
  f.put('table', 0, 0, 0, { v }); const y = tableTop(v); for (const [id, x, z, o] of items) f.put(id, x, y, z, o);
}
export const tableTop = (_v = 0) => SURFACES.table;
