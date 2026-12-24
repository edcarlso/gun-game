import * as THREE from 'three';
import type { Decals } from './decals';
import type { Nukes } from './nuke';
import type { Nukelets } from './nukelet';
import type { Solids } from './solids';
import type { Sprites, Style } from './sprites';

/** State shared by the effect recipes. */
export interface Ctx {
  sp: Sprites; vs: Sprites; so: Solids; de: Decals; nukes: Nukes; lets: Nukelets;
  q: number;                     // quality count multiplier
  cam: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3;
  light(x: number, y: number, z: number, r: number, g: number, b: number, intensity: number, dist: number, life: number): void;
  /** Scaled particle count: fewer on low quality and when the pool is busy. */
  n(count: number): number;
  /** Floor height debris should land on for something at this position. */
  floor(x: number, y: number, z: number): number;
  /** What is solid under a point: FxApi.ground. */ ground(x: number, y: number, z: number): number | null; /** FxApi.foot. */ foot(x: number, y: number, z: number): { x: number; z: number } | null;
}
const _d = { x: 0, y: 0, z: 0 };
/** Random unit vector in a reused object. */
export function dir(up = 0) { const z = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = Math.sqrt(1 - z * z); _d.x = r * Math.cos(a); _d.y = z; _d.z = r * Math.sin(a); if (up) { _d.y += up; const l = 1 / (Math.hypot(_d.x, _d.y, _d.z) || 1); _d.x *= l; _d.y *= l; _d.z *= l; } return _d; }
/** Puff cloud: count sprites thrown from a point in random directions. */
export function spray(s: Sprites, st: Style, count: number, x: number, y: number, z: number, v0: number, v1: number, l0: number, l1: number, s0: number, s1: number, r: number, g: number, b: number, up = 0, jitter = 0, delay = 0) {
  for (let i = 0; i < count; i++) { const d = dir(up), v = v0 + Math.random() * (v1 - v0), j = jitter * Math.random(); s.emit(st, x + d.x * j, y + d.y * j, z + d.z * j, d.x * v, d.y * v, d.z * v, l0 + Math.random() * (l1 - l0), s0 + Math.random() * (s1 - s0), r, g, b, delay ? Math.random() * delay : 0); }
}
const cache = new Map<number, THREE.Color>();
/** Cached hex -> linear colour. */
export function col(hex: number): THREE.Color { let c = cache.get(hex); if (!c) { if (cache.size > 400) cache.clear(); cache.set(hex, (c = new THREE.Color(hex))); } return c; }
export const pickHex = (a: readonly number[]) => a[Math.floor(Math.random() * a.length)]!;
export const PARTY = [0xff2d55, 0xffcc00, 0x2dd4ff, 0x39e75f, 0xff7a1a, 0xb44dff, 0xff5fc4, 0xffffff] as const;
export const SWEET = [0xff3355, 0x35d0ff, 0xffd028, 0x55e04a, 0xff8a1f, 0xc050ff, 0xff70c8] as const;
