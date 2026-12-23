import * as THREE from 'three';
import type { HitInfo, Prop, PropDef, V3, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { v3 } from '../boom/kit';

// ───────── where the wall is ─────────
/** One stretch you can stand on: rectangle from above and how high the walkway is there. */
export interface Deck { x: readonly [number, number]; z: readonly [number, number]; y(x: number, z: number): number }
const flat = (h: number) => () => h;
export const DECKS = {
  terrace: { x: [-12, 12], z: [8, 28], y: flat(4) }, runA: { x: [-3.5, 3.5], z: [-12, 8], y: (_x, z) => 4 + (8 - z) * 0.1 }, one: { x: [-8, 8], z: [-28, -12], y: (x, z) => (x < -1 && z < -21 ? 8.4 : x < -5 && z < -15 ? 6 + (-15 - z) * 0.4 : 6) },
  runB: { x: [8, 28], z: [-22, -15], y: (x) => 6 + (x - 8) * 0.15 }, guns: { x: [28, 44], z: [-28, -10], y: flat(9) }, runC: { x: [32, 39], z: [-58, -28], y: (_x, z) => 9 + (-28 - z) / 6 },
  top: { x: [26, 44], z: [-76, -58], y: (x, z) => (x > 30 && x < 40 && z < -67 && z > -75 ? 15.2 : x > 33 && x < 37 && z < -63 && z >= -67 ? 14 + (-63 - z) * 0.3 : 14) },
} satisfies Record<string, Deck>;
export const ALL: readonly Deck[] = Object.values(DECKS);
/** Height of the walkway, -Infinity where there is none. */
export function walkway(x: number, z: number) { let y = -Infinity; for (const d of ALL) if (x >= d.x[0] && x <= d.x[1] && z >= d.z[0] && z <= d.z[1]) y = Math.max(y, d.y(x, z)); return y; }
const bump = (x: number, z: number) => Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 0.5 * Math.sin(x * 0.23 - z * 0.19 + 0.6);
/** The far part goes along here: x, y of the walkway, z. */
export const CREST: readonly V3[] = [[31, 13, -76], [24, 15, -92], [13, 21, -107], [8, 26, -120], [-6, 24, -138], [-19, 27, -152], [-30, 32, -165], [-14, 28, -180], [18, 30, -196], [45, 38, -210], [34, 34, -227], [12, 39, -240], [0, 46, -250], [-18, 42, -264], [-66, 52, -285], [-98, 60, -312], [-140, 74, -345]];
/** Where the five far towers stand on it. */
export const FAR: readonly V3[] = [3, 6, 9, 12, 14].map((i) => CREST[i]!);
/** The hills, near and far. One function, so that what is drawn, what things land on and what the far wall stands on agree. */
export function land(x: number, z: number) {
  const b = bump(x, z); let y = 0.35 + b * 0.35;
  for (const d of ALL) { const cx = Math.min(d.x[1], Math.max(d.x[0], x)), cz = Math.min(d.z[1], Math.max(d.z[0], z)), l = Math.hypot(x - cx, z - cz), h = d.y(cx, cz); y = Math.max(y, h - (h > 7 ? 3.6 : 2.6) - l * (0.52 + 0.06 * b) - (l * l) * 0.006 + b * 0.5); }
  const out = Math.max(-46 - x, x - 78, z - 58, -96 - z, 0); if (out) y += Math.min(1, out / 90) * (15 + 9 * Math.sin(x * 0.021 + 2) * Math.cos(z * 0.017) + 5 * Math.sin(x * 0.05 + z * 0.043)) + Math.min(6, out * 0.06) * b * 0.5;
  const px = Math.max(17.4 - x, x - 25.6, 0), pz = Math.max(-49 - z, z + 27.6, 0), pd = Math.hypot(px, pz); if (pd < 4.5) { const k = pd / 4.5; y = 0.35 + (y - 0.35) * k * k * (3 - 2 * k); }
  if (z < -70) for (let i = 0; i < CREST.length - 1; i++) { const p = CREST[i]!, q = CREST[i + 1]!, dx = q[0] - p[0], dz = q[2] - p[2], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz))), l = Math.hypot(x - p[0] - dx * t, z - p[2] - dz * t); if (l < 130) y = Math.max(y, p[1] + (q[1] - p[1]) * t - 4.5 - l * 0.42 + b * Math.min(2, l * 0.12)); }
  return y;
}
/** What is under a point: the walkway if there is one, otherwise the hill. */
export const below = (x: number, z: number) => { const w = walkway(x, z); return w === -Infinity ? Math.max(0, land(x, z)) : w; };

// ───────── surfaces ─────────
export const BRICK = '#8d8a80', CAP = '#c9c2b0', PAVE = '#a59c88', PLASTER = '#e9e4d6';
export const IRON: Surf = ['gunmetal', '#3b3c42'], TIMBER: Surf = ['wood', '#8a5d38'], TIMBER2: Surf = ['wood', '#6f4829'], PALE: Surf = ['wood', '#c79a63'], BRONZE: Surf = ['gold', '#a8763a'], RED: Surf = ['paint', '#d3301f'], GOLD: Surf = ['gold', '#e0aa3e'], ROPE: Surf = ['matte', '#cdb88a'], YEL: Surf = ['paint', '#f4b81f'], TIN: Surf = ['steel', '#a9b0b4'], TARP: Surf = ['paint', '#ff7a1c'], BLK: Surf = ['matte', '#1b1a1c'];

// ───────── moving things about ─────────
/** Runs fn every frame until it says false. */
export function drive(w: WorldApi, fn: (dt: number, t: number) => boolean) { const t0 = w.time; let last = t0; const tick = () => { const dt = Math.min(w.time - last, 0.05); last = w.time; if (fn(dt, w.time - t0)) w.after(0, tick); }; w.after(0, tick); }
export const flatDir = (h: HitInfo) => { const f = v3(h.dir.x, 0, h.dir.z); return f.lengthSq() < 0.04 ? f.set(rand(-1, 1), 0, rand(-1, 1)).normalize() : f.normalize(); };
/** Calls `hit` once, when a falling piece meets something. */
export function lands(hit: (at: THREE.Vector3) => void) {
  let y = NaN, v = 0, done = false; return (o: THREE.Object3D, dt: number) => { if (done || dt <= 0) return; const n = (o.position.y - y) / dt; y = o.position.y; if (!(n < 99)) return; if (v < -2.5 && n > v * 0.45) { done = true; hit(o.position.clone()); } v = n; };
}

// ───────── rehearsal ─────────
/** Blow each thing up once in a world where nothing happens, so that its wreckage is modelled while the level loads and not in the middle of the show. Our own: the refinery's works once per visit to the page, whoever calls it. */
let rehearsed = false;
export function rehearseWall(defs: readonly PropDef[]) {
  if (rehearsed) return; rehearsed = true; let deep = false; const nil: unknown = new Proxy(() => {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : nil), apply: () => nil });
  const own: Record<string, unknown> = { time: 0, scene: new THREE.Group(), near: () => [], bots: [], debris: () => {}, explode: () => {}, after: (_t: number, fn: () => void) => { if (deep) return; deep = true; fn(); deep = false; } };
  for (const def of defs) for (let v = 0; v < (def.variants ?? 1); v++) {
    const w = new Proxy(own, { get: (t, k) => (k in t ? t[k as string] : nil), set: () => true }) as unknown as WorldApi, p = { def, variant: v, uid: 1, pos: v3(), quat: new THREE.Quaternion(), center: v3(0, 1, 0), size: v3(1, 1, 1), scale: 1, hp: 1, alive: false, burning: false, state: { dry: true }, object: null } as unknown as Prop;
    def.onDestroy?.(p, { damage: 1, source: 'script', point: v3(), dir: v3(0, 0, -1), normal: v3(0, 0, 1) } as HitInfo, w);
  }
}
