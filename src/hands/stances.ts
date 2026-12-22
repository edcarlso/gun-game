import * as THREE from 'three';
import type { BuiltGun, StanceId } from '../core/types';
import { clamp, smooth } from '../core/math';
import type { GunInfo, SupportKind } from './gunInfo';
import { rot, X } from './xf';

export const STANCE_NAMES: Record<StanceId, string> = {
  classic: 'BY THE BOOK', gangsta: 'SIDEWAYS', car: 'BABA YAGA', teacup: 'TEACUP', commando: 'HIP FIRE HERO', akimbo: 'DOUBLE TROUBLE', akimbo_x: 'THE X', gangsta_x2: 'WEST SIDE x2',
  c_clamp: 'C-CLAMP', upside_down: 'PINKY TRIGGER', shoulder: 'TUBE ON THE SHOULDER', one_hand_long: 'LOOK MA, ONE HAND', overhead: 'HAIL MARY',
};
export const AKIMBO: ReadonlySet<StanceId> = new Set<StanceId>(['akimbo', 'akimbo_x', 'gangsta_x2']);
const BY_SIZE: Record<BuiltGun['size'], { one: StanceId[]; two: StanceId[] }> = {
  handgun: { one: ['classic', 'gangsta', 'car', 'teacup', 'upside_down', 'overhead'], two: ['akimbo', 'akimbo_x', 'gangsta_x2'] },
  longarm: { one: ['classic', 'c_clamp', 'one_hand_long', 'commando', 'gangsta', 'overhead'], two: ['akimbo', 'akimbo_x', 'gangsta_x2'] },
  heavy: { one: ['commando', 'classic', 'one_hand_long', 'overhead'], two: ['akimbo'] },
  shoulder: { one: ['shoulder', 'commando', 'overhead', 'one_hand_long'], two: ['akimbo'] },
};
export const stancesFor = (g: BuiltGun, akimbo: boolean): StanceId[] => [...BY_SIZE[g.size].one, ...(akimbo ? BY_SIZE[g.size].two : [])];

/** Recoil personality: pitch snap, shove back, roll twist, and whole-body rattle. */
export interface Flavour { pitch: number; back: number; roll: number; rattle: number; wobble: number }
export interface Hold {
  /** Grip position in camera space for the right-hand gun on a landscape screen. */
  p: readonly [number, number, number]; roll: number; pitch?: number; yaw?: number;
  /** Distance at which the barrel line meets the crosshair. */
  converge: number;
  /** Direction the fitter shoves the gun until the crosshair is clear. */
  away: readonly [number, number]; support: SupportKind; flip?: boolean; f: Flavour;
  shoulder?: readonly [number, number, number]; pole?: readonly [number, number, number]; offShoulder?: readonly [number, number, number]; offPole?: readonly [number, number, number];
}
const F = (pitch: number, back: number, roll: number, rattle = 0, wobble = 0): Flavour => ({ pitch, back, roll, rattle, wobble });
type S = BuiltGun['size'];
const pickS = <T>(s: S, h: T, l: T, hv: T, sh: T) => (s === 'handgun' ? h : s === 'longarm' ? l : s === 'heavy' ? hv : sh);

export function holdFor(st: StanceId, s: S): Hold {
  const hand = s === 'handgun';
  switch (st) {
    case 'gangsta': return { p: hand ? [0.15, -0.075, -0.5] : [0.2, -0.1, -0.46], roll: 1.38, pitch: 0.05, converge: 4, away: [0.55, -1], support: 'none', f: F(0.7, 0.8, 1.6, 0, 1), shoulder: [0.3, -0.12, 0.1], pole: [1, -0.15, 0.2] };
    case 'car': return { p: [0.045, -0.105, -0.3], roll: 0.62, yaw: 0.05, converge: 3, away: [0.1, -1], support: 'wrap', f: F(0.55, 1.2, 0.4), shoulder: [0.27, -0.16, 0.05], pole: [1, 0.05, 0.3], offShoulder: [-0.25, -0.2, 0.05], offPole: [-1, -0.1, 0.2] };
    case 'teacup': return { p: [0.06, -0.12, -0.42], roll: 0.03, converge: 6, away: [0.2, -1], support: 'teacup', f: F(1.35, 0.8, 0.3) };
    case 'upside_down': return { p: [0.105, -0.085, -0.43], roll: Math.PI - 0.12, converge: 4, away: [0.3, -1], support: 'none', flip: true, f: F(-1.1, 0.9, 0.8, 0, 0.6), shoulder: [0.27, -0.2, 0.1], pole: [1, -0.4, 0.2] };
    case 'overhead': return { p: pickS(s, [0.05, 0.12, -0.44], [0.1, 0.13, -0.46], [0.12, 0.2, -0.56], [0.14, 0.17, -0.46]), roll: 0.12, converge: 2.6, away: [0.15, 1], support: hand ? 'wrap' : 'raw', f: F(1.4, 0.9, 0.9, 0.4, 0.7), shoulder: [0.36, 0.02, 0.05], pole: [1, 0.55, 0.1], offShoulder: [-0.34, 0.02, 0.05], offPole: [-1, 0.55, 0.1] };
    case 'commando': return { p: pickS(s, [0.19, -0.17, -0.42], [0.2, -0.185, -0.45], [0.23, -0.235, -0.56], [0.24, -0.22, -0.5]), roll: 0.1, converge: 2.2, away: [0.55, -1], support: 'none', f: F(0.5, 1.1, 0.5, 1), shoulder: [0.3, -0.35, 0.16], pole: [0.8, -0.6, 0.5] };
    case 'one_hand_long': return { p: pickS(s, [0.15, -0.14, -0.5], [0.16, -0.165, -0.54], [0.2, -0.24, -0.58], [0.2, -0.2, -0.5]), roll: 0.22, converge: 4, away: [0.35, -1], support: 'none', f: F(1.6, 0.9, 0.9, 0.2, 1), pole: [0.9, -0.7, 0.1] };
    case 'c_clamp': return { p: [0.095, -0.145, -0.33], roll: 0.05, converge: 6, away: [0.3, -1], support: 'c_clamp', f: F(0.45, 0.9, 0.2), offPole: [-1, -0.35, 0.1] };
    case 'shoulder': return { p: [0.17, -0.16, -0.4], roll: 0.04, converge: 6, away: [1, -0.35], support: 'raw', f: F(0.5, 2, 0.5, 0.5) };
    case 'akimbo': return { p: pickS(s, [0.165, -0.12, -0.43], [0.21, -0.185, -0.42], [0.27, -0.29, -0.46], [0.26, -0.22, -0.42]), roll: -0.1, converge: 3, away: [0.6, -1], support: 'none', f: F(1.2, 0.9, 0.5, 0.15), shoulder: [0.27, -0.28, 0.1] };
    case 'akimbo_x': return { p: hand ? [-0.1, -0.075, -0.46] : [-0.13, -0.13, -0.5], roll: 0.5, converge: 3, away: [-0.4, -1], support: 'none', f: F(1, 0.9, -0.8, 0.1), shoulder: [0.2, -0.3, 0.02], pole: [0.7, -1, -0.1] };
    case 'gangsta_x2': return { p: hand ? [0.19, -0.075, -0.46] : [0.24, -0.11, -0.46], roll: 1.42, converge: 3, away: [0.6, -1], support: 'none', f: F(0.7, 0.8, 1.7, 0.1, 0.8), shoulder: [0.33, -0.12, 0.1], pole: [1, -0.15, 0.2] };
    default: return { p: pickS(s, [0.075, -0.115, -0.43], [0.1, -0.15, -0.31], [0.15, -0.25, -0.4], [0.17, -0.18, -0.4]), roll: 0.02, converge: 6, away: [0.3, -1], support: hand ? 'wrap' : 'raw', f: hand ? F(1, 0.8, 0.25) : F(0.6, 1, 0.3) };
  }
}

const _t = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _o = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion();
/** True when any silhouette sample lands on the crosshair zone. */
function blocks(info: GunInfo, x: X, rx: number, ry: number, up: boolean) {
  const s = info.samples; for (let i = 0; i < s.length; i += 3) {
    _v.set(s[i]!, s[i + 1]!, s[i + 2]!).applyQuaternion(x.q).add(x.p); if (_v.z > -0.06) continue; const px = _v.x / -_v.z / rx, py = _v.y / -_v.z / ry; if (px * px + py * py < 1) return true;
    if (Math.abs(px) < 1.2 && (up ? py < 0.5 : py > -0.5) && Math.abs(py) < 5) return true;
  } return false;
}
/** Resting transform of a gun for a stance: converged on the crosshair, then pushed clear of it. Costs a few thousand multiplies, run once per equip/resize. */
export function restPose(info: GunInfo, h: Hold, left: boolean, aspect: number, out = new X()): X {
  const m = left ? -1 : 1, port = aspect < 1, kx = port ? clamp(0.42 + aspect * 0.25, 0.4, 0.75) : clamp(aspect / 1.6, 0.8, 1.12), base = new X(), push = port ? 0.06 : 0;
  const bulk = Math.max(0, info.gun.bounds.max.x - 0.12) * 0.25; let fit = 0; const far = Math.max(h.converge, -info.gun.bounds.min.z * 2 + 0.6);
  for (let k = 0; k <= 36; k++) {
    fit = k * 0.012; base.p.set((h.p[0] * kx + (h.p[0] < 0 ? -bulk : bulk) + h.away[0] * fit * (port ? 0.35 : 1)) * m, h.p[1] - (port && h.p[1] < 0 ? 0.045 : 0) + (port && h.p[1] > 0 ? 0.05 : 0) + h.away[1] * fit, h.p[2] - push);
    aimAt(base, h, m, far); if (!blocks(info, base, 0.075, 0.055, h.away[1] > 0)) break;
  }
  return out.copy(base);
}
function aimAt(x: X, h: Hold, m: number, far: number) {
  _t.set(0, 0, -far); _m.lookAt(x.p, _t, _up); x.q.setFromRotationMatrix(_m).multiply(rot(h.pitch ?? 0, (h.yaw ?? 0) * m, h.roll * m, _q));
}
/** Transform that puts the optic on the camera axis. Akimbo guns only get pulled inward. */
export function aimPose(info: GunInfo, st: StanceId, rest: X, left: boolean, aspect: number, out = new X()): X {
  if (AKIMBO.has(st)) {
    const m = left ? -1 : 1, w = Math.max(0.05, Math.min(0.16, info.gun.bounds.max.x + 0.035)); out.copy(rest); out.p.x = (st === 'akimbo_x' ? -1 : 1) * m * w * (aspect < 1 ? 0.7 : 1); out.p.y = Math.max(rest.p.y * 0.9, rest.p.y + 0.012); out.p.z -= 0.03;
    _t.set(0, 0, -6); _m.lookAt(out.p, _t, _up); const roll = st === 'gangsta_x2' ? 1.2 : st === 'akimbo_x' ? 0.35 : 0; out.q.setFromRotationMatrix(_m).multiply(rot(0, 0, roll * m, _q)); return out;
  }
  return out.copy(info.eye).invert();
}
export const aimEase = (t: number) => smooth(t);
