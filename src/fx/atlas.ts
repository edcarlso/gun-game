import * as THREE from 'three';
import { clamp, makeRng, TAU } from '../core/math';

/**
 * One 1024 atlas for every sprite and decal. Top half: 256 px cells (0-7). Bottom half: 128 px cells (8-39).
 * Channels are data, not colour. Puffs (0-2): R density, G/B surface normal, A noise. Others: R alpha, G core/shade, A noise.
 */
export const SPR = {
  puff: 0, flame: 3, flash: 4, plume: 5, ring: 6, splash: 7,
  glow: 8, dot: 9, streak: 10, star: 11, bubble: 12, drop: 13, bolt: 14 /* 14-15 */, splat: 16 /* 16-17 */, foam: 18, chip: 19,
  holeConcrete: 20, holeWood: 21, holeMetal: 22, scorch: 23, crack: 24, plus: 25,
} as const;

const N = 1024;
const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function makeAtlas(): THREE.DataTexture {
  const rng = makeRng(77), px = new Uint8Array(N * N * 4), tab = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) tab[i] = rng();
  const vn = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const h = (a: number, b: number) => tab[((a & 63) + (b & 63) * 64) & 4095]!;
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  const fbm = (x: number, y: number) => vn(x, y) * 0.52 + vn(x * 2.1 + 9, y * 2.1) * 0.27 + vn(x * 4.3, y * 4.3 + 5) * 0.14 + vn(x * 8.7, y * 8.7) * 0.07;
  const out = [0, 0, 0, 0];
  const cell = (id: number, fn: (x: number, y: number, r: number, a: number) => void) => {
    const big = id < 8, c = big ? 256 : 128, k = id - 8, ox = (big ? id & 3 : k & 7) * c, oy = big ? (id >> 2) * 256 : 512 + (k >> 3) * 128;
    for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) {
      const x = ((i + 0.5) / c) * 2 - 1, y = ((j + 0.5) / c) * 2 - 1, r = Math.hypot(x, y);
      out[0] = out[1] = out[2] = 0; out[3] = 0.5; fn(x, y, r, Math.atan2(y, x));
      const e = ss(1, 0.93, Math.max(Math.abs(x), Math.abs(y))), o = ((oy + j) * N + ox + i) * 4;
      px[o] = clamp(out[0]! * e) * 255; px[o + 1] = clamp(out[1]!) * 255; px[o + 2] = clamp(out[2]!) * 255; px[o + 3] = clamp(out[3]!) * 255;
    }
  };
  // Cauliflower puffs: a smooth union of spheres gives a height field, its gradient gives normals for lighting.
  const H = new Float32Array(256 * 256);
  for (let s = 0; s < 3; s++) {
    const b: number[] = [0, 0, 0.55];
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + rng() * 0.5, d = 0.28 + rng() * 0.3; b.push(Math.cos(a) * d, Math.sin(a) * d, 0.2 + rng() * 0.16); }
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const x = ((i + 0.5) / 128) - 1, y = ((j + 0.5) / 128) - 1, n = fbm(x * 3.2 + s * 13 + 20, y * 3.2 + 20) - 0.5;
      const wx = x + n * 0.16, wy = y + (fbm(x * 3 + 40, y * 3 + s * 7 + 40) - 0.5) * 0.16; let h = 0;
      for (let k = 0; k < b.length; k += 3) { const dx = wx - b[k]!, dy = wy - b[k + 1]!, q = b[k + 2]! ** 2 - dx * dx - dy * dy; if (q > 0) h += q * q; }
      H[j * 256 + i] = Math.max(0, Math.pow(h, 0.25) + (h > 0 ? n * 0.34 : 0));
    }
    cell(s, (x, y) => {
      const i = Math.round((x + 1) * 128 - 0.5), j = Math.round((y + 1) * 128 - 0.5), g = (a: number, c: number) => H[clamp(c, 0, 255) * 256 + clamp(a, 0, 255)]!;
      const h = g(i, j), nx = (g(i - 3, j) - g(i + 3, j)) * 6, ny = (g(i, j - 3) - g(i, j + 3)) * 6, l = Math.hypot(nx, ny, 0.55);
      // Blend in the overall ball shape so the whole puff reads as a volume.
      out[0] = ss(0.02, 0.62, h); out[1] = 0.5 + 0.5 * clamp((nx / l) * 0.62 + x * 0.5, -1, 1); out[2] = 0.5 + 0.5 * clamp((ny / l) * 0.62 + y * 0.5, -1, 1);
      out[3] = ss(0.22, 0.75, fbm(x * 3.6 + s * 5 + 3, y * 3.6 + 11));
    });
  }
  cell(SPR.flame, (x, y) => {
    const v = (y + 1) / 2, n = fbm(x * 3 + 5, y * 2.4 + 7) - 0.5, w = 0.52 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(v * 0.96 + 0.02), 0.55)), 0.9), xx = x + n * 0.75 * v;
    const d = 1 - Math.abs(xx) / Math.max(0.001, w); out[0] = ss(0, 0.45, d + n * 0.5) * ss(0, 0.1, v); out[1] = ss(0, 1, d) * (1 - v * 0.55); out[3] = n + 0.5;
  });
  { // muzzle star: irregular tapered spikes
    const sp = Array.from({ length: 11 }, (_, i) => [(i / 11) * TAU + (rng() - 0.5) * 0.35, 0.5 + rng() * 0.48, 0.1 + rng() * 0.09] as const);
    cell(SPR.flash, (x, y, r, a) => {
      let m = 0; for (const [sa, len, w] of sp) { let d = Math.abs(a - sa) % TAU; if (d > Math.PI) d = TAU - d; const lat = r * Math.sin(Math.min(d, 1.57)), k = 1 - r / len; if (k > 0 && d < 1.2) m = Math.max(m, ss(1, 0.15, lat / (w * k + 0.012)) * ss(0, 0.35, k)); }
      const n = fbm(x * 5, y * 5); out[0] = clamp(m * (0.75 + n * 0.5) + ss(0.45, 0.1, r)); out[1] = ss(0.55, 0.05, r) + m * ss(0.7, 0.1, r) * 0.5;
    });
  }
  cell(SPR.plume, (x, y) => { // jet: base at y=-1, flares then tapers with ragged end
    const v = (y + 1) / 2, n = fbm(x * 4, y * 3 + 30) - 0.5, w = 0.1 + 0.42 * Math.pow(v, 0.6) * ss(1.05, 0.45, v), d = 1 - Math.abs(x + n * 0.35 * v) / w;
    out[0] = ss(0, 0.6, d + n * 0.8 * v) * ss(0, 0.05, v) * ss(1, 0.55, v + n * 0.3); out[1] = ss(0.2, 1, d) * ss(0.85, 0, v);
  });
  cell(SPR.ring, (x, y, r) => { const n = fbm(x * 4 + 3, y * 4 + 3) - 0.5; out[0] = ss(0.5, 0.88, r + n * 0.05) * ss(0.97, 0.89, r + n * 0.03); out[1] = ss(0.84, 0.88, r) * ss(0.93, 0.9, r) * 0.3; });
  cell(SPR.splash, (x, y, r, a) => {
    const n = vn(a * 5.1 + 30, 3) * 0.6 + vn(a * 11.3 + 60, 8) * 0.4, m = fbm(x * 7, y * 7), len = 0.35 + n * 0.62;
    out[0] = ss(len, len - 0.16, r) * ss(0.28, 0.55, m + 0.3 * (1 - r)) + 0; out[1] = ss(0.5, 0.75, m) * 0.3; out[3] = m;
  });
  cell(SPR.glow, (_x, _y, r) => { const k = clamp(1 - r); out[0] = k * k * (0.35 + 0.65 * k * k); out[1] = k ** 6; });
  cell(SPR.dot, (_x, _y, r) => { out[0] = ss(0.95, 0.3, r); out[1] = ss(0.34, 0.05, r) * 0.55; });
  cell(SPR.streak, (x, y) => { const v = (y + 1) / 2, w = Math.pow(v, 0.7) * ss(1, 0.9, v), l = Math.abs(x); out[0] = ss(1, 0, l) ** 1.6 * w; out[1] = ss(0.5, 0, l) * v * v; });
  cell(SPR.star, (x, y, r) => { const s = 0.018 / (Math.abs(x) + 0.018) * ss(1, 0, Math.abs(y)) + 0.018 / (Math.abs(y) + 0.018) * ss(1, 0, Math.abs(x)); out[0] = clamp(s * ss(1, 0, r) ** 1.5 + ss(0.4, 0, r) * 0.7); out[1] = ss(0.4, 0, r); });
  cell(SPR.bubble, (x, y, r) => { const rim = ss(0.7, 0.88, r) * ss(0.95, 0.9, r), hi = ss(0.22, 0.05, Math.hypot(x + 0.38, y - 0.42)) + ss(0.12, 0.02, Math.hypot(x - 0.42, y + 0.4)) * 0.6; out[0] = r > 0.95 ? 0 : 0.12 + rim * 0.75 + hi; out[1] = hi + rim * 0.25; });
  cell(SPR.drop, (x, y, r) => { const hi = ss(0.3, 0.05, Math.hypot(x + 0.22, y - 0.25)); out[0] = ss(0.85, 0.7, r); out[1] = hi * 0.7; });
  for (let s = 0; s < 2; s++) {
    const pts: number[] = [0]; for (let i = 1; i < 9; i++) pts.push((rng() - 0.5) * 0.9); pts.push(0);
    const br = 2 + Math.floor(rng() * 4), bd = rng() < 0.5 ? -1 : 1;
    cell(SPR.bolt + s, (x, y) => {
      const t = ((y + 1) / 2) * 9, i = Math.min(8, Math.floor(t)), cx = pts[i]! + (pts[i + 1]! - pts[i]!) * (t - i), bx = pts[br]! + bd * (t - br) * 0.22;
      const d = Math.min(Math.abs(x - cx), t > br && t < br + 3 ? Math.abs(x - bx) * 1.7 : 9);
      out[0] = clamp(ss(0.09, 0.02, d) + ss(0.4, 0, d) * 0.28); out[1] = ss(0.07, 0.0, d);
    });
  }
  for (let s = 0; s < 2; s++) {
    const bl: number[][] = []; for (let i = 0; i < 9; i++) { const a = rng() * TAU, d = 0.5 + rng() * 0.38; bl.push([Math.cos(a) * d, Math.sin(a) * d, 0.04 + rng() * 0.08]); }
    cell(SPR.splat + s, (x, y, r, a) => {
      const len = 0.4 + vn(a * 2.9 + 31 + s * 9, 4) * 0.36 + (vn(a * 7 + 60, 9 + s) > 0.72 ? 0.12 : 0); let m = ss(len, len - 0.05, r);
      for (const b of bl) m = Math.max(m, ss(b[2]!, b[2]! - 0.03, Math.hypot(x - b[0]!, y - b[1]!)));
      out[0] = m; out[1] = ss(len - 0.02, len - 0.14, r) * ss(0.2, 0.5, Math.hypot(x + 0.1, y - 0.12)) * 0.12 + ss(0.16, 0.05, Math.hypot(x + 0.16, y - 0.2)) * 0.5;
    });
  }
  cell(SPR.foam, (x, y) => { let m = 0, h = 0; for (let k = 0; k < 7; k++) { const a = k * 0.9, d = k ? 0.42 : 0, q = Math.hypot(x - Math.cos(a) * d, y - Math.sin(a) * d) / (k ? 0.36 : 0.5); if (q < 1) { m = Math.max(m, ss(1, 0.7, q)); h = Math.max(h, (1 - q) * 0.6 + y * 0.25 + 0.2); } } out[0] = m; out[1] = h; });
  cell(SPR.chip, (x, y) => { out[0] = ss(0.02, -0.04, Math.max(-y - 0.55, x * 0.86 + y * 0.5 - 0.42, -x * 0.95 + y * 0.35 - 0.5)); out[1] = 0.4 + x * 0.4; });
  cell(SPR.holeConcrete, (x, y, r, a) => {
    const e = 0.42 + vn(a * 3.3 + 40, 2) * 0.32, n = fbm(x * 6, y * 6), core = ss(0.26, 0.17, r + n * 0.06);
    const cr = ss(0.03, 0, Math.abs(Math.sin(a * 2.5 + n * 3)) * r) * ss(0.98, 0.4, r) * 0.7; out[0] = Math.max(ss(e, e - 0.12, r), cr); out[1] = clamp((0.62 + n * 0.5) * ss(0.16, 0.5, r) * (y > 0 ? 0.75 : 1.1) - core - cr * ss(e - 0.1, e, r));
  });
  cell(SPR.holeWood, (x, y, r, a) => {
    const n = fbm(x * 9 + 9, y * 2), e = 0.24 + Math.abs(Math.sin(a)) * 0.4 * (0.5 + vn(x * 14 + 40, 3)); out[0] = ss(e, e - 0.1, r); out[1] = clamp(ss(0.15, 0.3, r) * (0.55 + n * 0.8));
  });
  cell(SPR.holeMetal, (x, y, r) => { out[0] = ss(0.5, 0.42, r) * 0.95 + ss(0.85, 0.4, r) * 0.25; out[1] = ss(0.27, 0.34, r) * ss(0.52, 0.42, r) * clamp(0.75 + (x - y) * 0.7); });
  cell(SPR.scorch, (x, y, r, a) => { const e = 0.5 + vn(a * 3 + 33, 7) * 0.25 + vn(a * 9.7 + 70, 4) * 0.22, n = fbm(x * 5 + 50, y * 5); out[0] = ss(e, e * 0.35, r) * (0.45 + n * 0.5); out[1] = 0; });
  cell(SPR.crack, (_x, _y, r, a) => { const k = Math.abs(((a / TAU) * 9 + vn(r * 7, 5) * 0.5 + 40) % 1 - 0.5) * r; out[0] = ss(0.05, 0.01, k) * ss(0.98, 0.3, r) + ss(0.03, 0.01, Math.abs(r - 0.4 - vn(a * 3 + 40, 1) * 0.1)) * 0.6; out[1] = 1; });
  cell(SPR.plus, (x, y) => { out[0] = ss(0.95, 0.75, Math.abs(y)) * ss(1, 0.0, Math.abs(x)); out[1] = ss(0.3, 0.05, Math.abs(x)) * 0.08; });

  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
/** GLSL: sprite index + quad uv -> atlas uv. */
export const ATLAS_UV = `vec2 atlasUv(float id, vec2 q){ q=q*.984+.008;
  if(id<7.5){ return (vec2(mod(id,4.),floor(id/4.))+q)*.25; }
  float k=id-8.; return vec2(0.,.5)+(vec2(mod(k,8.),floor(k/8.))+q)*.125; }`;
