import type { BuiltGun } from '../../core/types';
import type { Act, P3 } from './act';

type S = BuiltGun['size'];
const by = <T>(s: S, h: T, l: T, hv: T = l, sh: T = l) => (s === 'handgun' ? h : s === 'longarm' ? l : s === 'heavy' ? hv : sh);
/** Comfortable "work on it in front of you" poses. */
export const work = (a: Act, dx = 0, dy = 0, dz = 0): P3 => { const p = by(a.size, [0.055, -0.055, -0.36] as P3, [0.115, -0.115, -0.36] as P3, [0.17, -0.2, -0.5] as P3, [0.15, -0.13, -0.42] as P3); return [p[0] + dx, p[1] + dy, p[2] + dz]; };
export const tilt = (a: Act): P3 => by(a.size, [0.42, 0.42, -0.42] as P3, [0.3, 0.36, -0.42] as P3, [0.12, 0.22, -0.2] as P3, [0.12, 0.3, -0.2] as P3);

