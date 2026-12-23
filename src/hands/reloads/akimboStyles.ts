import type { RigNode } from '../../core/types';
import { Scalar } from '../timeline';
import { rot, X } from '../xf';
import { v3, type Act, type P3 } from './act';
import { isLocked, Mag, release } from './mag';
import { belt, cartridge, forty, fuelCan, nitro, rocket, shell, speedloader } from './props';

/** Two guns, two hands, no spare hands. */
export interface TwinStyle { name: string; dur: number; ok?: (a: Act) => boolean; run(r: Act, l: Act): void }
const both = (r: Act, l: Act, f: (a: Act, i: number) => void) => { f(r, 0); f(l, 1); };
const far = (a: Act) => (a.size === 'handgun' ? 0 : a.size === 'longarm' ? 0.06 : 0.16);
const magged = (a: Act) => a.w.has('mag') && a.w.type !== 'belt';

export const TWIN_MAG: TwinStyle[] = [
  { name: 'GUN KATA', dur: 1.9, ok: magged, run(r, l) { // arms out, empties fall, fresh mags fire out of the sleeves
    both(r, l, (a) => {
      const g = new Mag(a), z = -0.42 - far(a), wide: P3 = [0.25, -0.02 - far(a) * 0.5, z]; a.gun(0.2, wide, [0.15, -0.85, 0.35], { ease: 'outBack' }); a.sfx(0.05, 'whoosh', { gain: 0.6 }); g.eject(0.22, [0.2, 0.2, 0], [3, 2, 6]); a.gun(0.5, wide, [0.1, -0.75, 0.3]);
      a.gun(0.74, [0.14, -0.06 - far(a) * 0.5, z + 0.04], [1.15, 0.2, 0.1], { ease: 'inOut' }); a.gun(0.96, [0.14, -0.07 - far(a) * 0.5, z + 0.04], [1.2, 0.2, 0.1]);
      const m = g.make(), fore = a.st.arms[a.main].bones[1]!; a.put(m, 0.62, { space: fore, x: new X([-0.045 * a.m, 0, 0.16], rot(-1.4, 0, 0)) }); a.put(m, 0.84, { space: fore, x: new X([-0.055 * a.m, 0.0, -0.02], rot(-1.4, 0, 0)) }, { ease: 'inQuad' }); a.put(m, 0.97, g.seat(), { ease: 'inQuad' }); a.sfx(0.72, 'servo', { gain: 0.5, pitch: 1.5 }); g.home(m, 0.97, 1.5);
      a.gun(1.2, [-0.05, -0.05 - far(a), z], [0.25, 0.5, 0.75], { ease: 'outBack' }); a.sfx(1.02, 'whoosh', { gain: 0.6 }); a.gun(1.38, [-0.05, -0.05 - far(a), z], [0.22, 0.45, 0.7]); release(a, 1.24); a.gunHome(1.72, { ease: 'outBack' }); a.sfx(1.5, 'whoosh', { gain: 0.5, pitch: 1.2 });
    });
  } },
  { name: 'BELT DROP', dur: 1.8, ok: magged, run(r, l) { // slam both guns down onto two magazines waiting at the belt
    both(r, l, (a, i) => {
      const g = new Mag(a), z = -0.38 - far(a), T = 0.78 + i * 0.05, X0 = 0.11 + far(a) * 0.5; a.gun(0.16, [X0, 0.03, z], [0.2, 0.1, -0.1], { ease: 'outBack' }); g.eject(0.14, [0.1, -0.7, 0], [2, 1, 3]);
      a.gun(0.42, [X0, 0.05, z], [0.1, 0.05, 0]); const land: P3 = [X0, -0.09, z]; const seat = new X().mul(a.camX(land, [0, 0, 0]), g.rest), low = seat.clone(); low.p.y -= 0.2; const m = g.make(); a.put(m, 0.32, { space: 'cam', x: low }); a.put(m, 0.55, { space: 'cam', x: seat }, { ease: 'outBack' }); a.sfx(0.52, 'mag_out', { gain: 0.4 });
      a.gun(T - 0.14, [X0, 0.06, z], [0, 0, 0], { ease: 'outQuad' }); a.gun(T, land, [0, 0, 0], { ease: 'inCubic' }); g.home(m, T, 0.6); a.sfx(T, 'slap'); a.bump(T, [0, -0.03, 0]); a.gun(T + 0.2, [X0 * 0.75, 0.0, z], [0.35, 0.1, -0.1], { ease: 'outQuad' });
      // Slides clacked shut against each other.
      a.gun(1.2, [0.09, -0.02, z], [0.3, 0.25, 0.9]); a.gun(1.3, [0.042 + far(a) * 0.4, -0.02, z], [0.3, 0.2, 1.1], { ease: 'inCubic' }); if (isLocked(a)) release(a, 1.29); a.bump(1.31, [0.03, 0, 0], [0, 0, 0.1]); if (!i) a.sfx(1.3, 'clank', { pitch: 1.5, gain: 0.6 }); a.gunHome(1.68, { ease: 'outBack' });
    });
  } },
  { name: 'TOSS & CATCH', dur: 2.5, ok: (a) => magged(a) && a.gi.gun.weapons.length < 4, run(r, l) { // one gun in the air, the other gets fed. Then swap.
    const T = [0.12, 1.12] as const, air = 0.86; both(l, r, (a, i) => {
      // `a` is loaded while the other gun (held by a.off) flies.
      const b = i ? l : r, t = T[i]!, g = new Mag(a), z = -0.4 - far(a), up: P3 = [0.15, 0.0, z - 0.04], piv = v3(0, 0.03, a.gi.com.z * 0.5); const st: P3 = [0.05, -0.06, z];
      b.gun(t, [0.15, -0.09, z], [0.1, 0.1, 0]); b.gun(t + air, up, [0.2, 0.15, 0], { arc: 0.17, turns: 2, piv, ease: 'linear' }); b.sfx(t, 'whoosh').sfx(t + 0.2, 'twirl').sfx(t + 0.5, 'twirl', { pitch: 1.1 }); b.sfx(t + air, 'slap', { gain: 0.6 }); b.bump(t + air, [0, -0.02, 0]); b.gun(t + air + 0.14, [0.15, -0.06, z], [0.15, 0.1, 0], { ease: 'outQuad' });
      b.hand('m', t, { space: 'home', x: new X() }, 'grip'); a.gun(t + 0.18, st, [0.4, 0.3, -0.5], { ease: 'outCubic' }); g.eject(t + 0.06, [-0.5, 0.2, 0]);
      const m = g.make(); a.hand('o', t + 0.14, a.cam('o', [-0.12, -0.36, -0.32], [0.25, 0.75, -0.6], [0.9, 0, 0.2]), g.pose); g.carry(m, t + 0.14); g.insert(t + 0.14, t + 0.36, t + 0.47, m, 1.5); release(a, t + 0.56); a.hand('o', t + 0.66, a.cam('o', [-0.16, -0.1, z], [0.4, 0.5, -0.8], [0.6, 0.6, 0]), 'open', { ease: 'outQuad' }); b.handHome('m', t + air, { ease: 'inQuad' }); a.gun(t + air, [0.15, -0.09, z], [0.15, 0.1, 0]);
    }); both(r, l, (a) => a.gunHome(2.36));
  } },
];

/** Two flamethrowers. Both arms back, both arms forward, and the empties keep going. */
export const TWIN_FUEL: TwinStyle[] = [{ name: 'RETURN YOUR EMPTIES', dur: 2.6, ok: magged, run(r, l) {
  both(r, l, (a, i) => {
    const z = -0.42 - far(a) * 0.6, p: P3 = [0.18 + far(a) * 0.3, -0.1 - far(a) * 0.4, z], rest = a.w.cargo!.rest, at = { space: a.g, x: rest }, T = 0.56, u = 1.3 + i * 0.12, old = a.prop(a.w.cloneCargo()!), nu = a.prop(a.w.cloneCargo()!);
    a.gun(0.3, [p[0], p[1] - 0.03, z + 0.16], [0.75, 0.2, 0.15], { ease: 'outCubic' }); if (!i) a.sfx(0.18, 'tank_off').sfx(0.44, 'whoosh'); a.gun(T, [p[0], p[1] + 0.05, z - 0.1], [-0.35, 0.08, 0], { ease: 'inCubic' }); a.show('mag', T - 0.02, false); a.put(old, T - 0.02, at); a.fling(old, T, at, [0, 1.6, -3], [-8, 1, 2]); a.tossed(T, old); a.bump(T, [0, 0.02, -0.04], [-0.08, 0, 0]);
    a.gun(0.86, p, [0.15, 0.1, 0]); a.gun(u - 0.16, p, [0.55, 0.3, 0.7], { ease: 'outBack' }); const from = new X().mul(a.camX(p, [0.55, 0.3, 0.7]), rest); from.p.y += 0.55; a.put(nu, u - 0.34, { space: 'cam', x: from }); a.put(nu, u, at, { ease: 'inQuad', turns: 1, axis: [0, 0, 1] }); a.hide(nu, u + 0.01); a.show('mag', u, true); a.loaded(u); a.sfx(u - 0.01, 'mag_in', { pitch: 0.7 }).sfx(u + 0.02, 'slap', { gain: 0.7, pitch: 0.8 }); a.bump(u, [0, -0.04, 0], [-0.05, 0, 0.05]);
    a.gun(1.72, p, [0.3, 0.2, 0.2]); if (!i) a.sfx(1.8, 'charge_up', { gain: 0.3, pitch: 1.4 }); a.gunHome(2.3 + i * 0.08, { ease: 'outBack' });
  });
} }];

const OPEN: RigNode[] = ['crane', 'break', 'cover', 'pump', 'lever'];
/** A loose piece of whatever this weapon eats. */
export function ammoFor(a: Act) {
  const w = a.w, t = w.type, c = w.cloneCargo(); if (c) return { o: c, x: w.cargo!.rest }; const b = w.box, mid = b.getCenter(v3()), x = new X(mid); x.p.y = Math.min(b.max.y - 0.02, mid.y + 0.02);
  const o = w.mw.def.underslung || t === 'grenade_cyl' ? forty() : t === 'shells' ? shell() : t === 'break' ? (w.mw.def.id === 'elephant_gun' ? nitro() : shell()) : t === 'rocket' ? rocket(0.03, 0.3) : t === 'fuel' ? fuelCan() : t === 'belt' ? belt(8, 0.006, 0.06) : t === 'revolver' ? speedloader(6, 0.011, 0.005) : cartridge(0.007, 0.06); return { o, x };
}
export const TWIN_ANY: TwinStyle[] = [
  { name: 'JUGGLING LICENCE', dur: 2.4, run(r, l) { // guns turn over in mid-air and the ammunition meets them there
    both(r, l, (a, i) => {
      const t = 0.12 + i * 0.42, air = 0.92, z = -0.44 - far(a), hold: P3 = [0.17 + far(a) * 0.4, -0.09 - far(a) * 0.5, z], piv = v3(0, 0.03, a.gi.com.z * 0.6), rounds = a.w.has('mag') || a.w.has('round') ? 1 : Math.min(3, a.w.mw.stats.magSize), A = Array.from({ length: rounds }, () => ammoFor(a));
      a.gun(t, [hold[0], hold[1] - 0.05, z], [-0.1, 0.15, 0]); a.gun(t + air, hold, [0.2, 0.2, 0], { arc: 0.2, turns: 1, piv, ease: 'linear' }); a.sfx(t, 'whoosh').sfx(t + 0.25, 'twirl').sfx(t + 0.55, 'twirl', { pitch: 1.2 }); a.hand('m', t, { space: 'home', x: new X() }, 'grip'); a.hand('m', t + 0.14, a.cam('m', [hold[0], hold[1] - 0.02, z], [-0.4, 0.5, -0.8], [-0.6, 0.8, 0]), 'open'); a.hand('m', t + air - 0.14, a.cam('m', [hold[0], hold[1] + 0.03, z], [-0.4, 0.4, -0.8], [-0.7, 0.7, 0]), 'open'); a.handHome('m', t + air, { ease: 'inQuad' });
      for (const n of OPEN) if (a.w.has(n)) a.rig(n, t + 0.1, 0).rig(n, t + 0.3, 1, 'outQuad').rig(n, t + air - 0.02, 1).rig(n, t + air + 0.06, 0, 'inQuad'); if (a.w.has('mag')) a.show('mag', t + 0.2, false); if (a.w.has('mag')) { const old = a.prop(a.w.cloneCargo()!); a.fling(old, t + 0.2, { space: a.g, x: a.w.cargo!.rest }, [0.6, 0.6, -0.4], [6, 3, 5]); }
      A.forEach((k, j) => { const p = a.prop(k.o), T = t + 0.5 + j * 0.09; a.put(p, T - 0.3, { space: 'cam', x: a.camX([0.05 + j * 0.03, -0.42, z], [0.6, 0, 0]) }); a.put(p, T, { space: a.g, x: k.x }, { ease: 'inQuad', turns: 1 }); a.hide(p, T + 0.02); a.sfx(T, j === 0 ? 'mag_in' : 'shell_in', { pitch: 1 + j * 0.08 }); }); a.show('mag', t + 0.5, true); a.loaded(t + 0.5 + (rounds - 1) * 0.09);
      a.sfx(t + air, 'slap', { gain: 0.8 }).sfx(t + air + 0.05, 'cylinder_close', { gain: 0.6 }); a.bump(t + air, [0, -0.035, 0], [0.08, 0, 0], 18); a.gun(t + air + 0.2, [hold[0], hold[1] + 0.02, z], [0.12, 0.1, 0]); a.gunHome(1.8 + i * 0.35, { ease: 'outBack' });
    });
  } },
  { name: 'AMBIDEXTROUS REGRET', dur: 2.3, run(r, l) { // guns do the splits, ammo rains in from above
    both(r, l, (a, i) => {
      const z = -0.44 - far(a), p: P3 = [0.14 + far(a) * 0.4, -0.1 - far(a) * 0.5, z], T = (a.tl.twirl[a.main] ??= new Scalar()), n = a.w.has('mag') || a.w.has('round') ? 1 : Math.min(4, a.w.mw.stats.magSize), t = 0.1 + i * 0.06; a.gun(t + 0.2, p, [0.9, 0.35, 0.9], { ease: 'outBack' }); a.sfx(t + 0.1, 'whoosh'); for (const k of OPEN) if (a.w.has(k)) a.rig(k, t + 0.16, 0).rig(k, t + 0.3, 1, 'outBack').rig(k, 1.42, 1).rig(k, 1.5, 0, 'inQuad'); if (a.w.has('mag')) { a.show('mag', t + 0.2, false); const old = a.prop(a.w.cloneCargo()!); a.fling(old, t + 0.2, { space: a.g, x: a.w.cargo!.rest }, [0.5, -0.4, 0], [3, 1, 4]); a.sfx(t + 0.2, 'mag_out'); }
      for (let j = 0; j < n; j++) { const k = ammoFor(a), q = a.prop(k.o), u = 0.8 + j * 0.12 + i * 0.06; a.put(q, u - 0.34, { space: 'cam', x: a.camX([p[0] - 0.02, 0.42, z], [0, 0.4, 0]) }); a.put(q, u, { space: a.g, x: k.x }, { ease: 'inQuad', turns: 2 }); a.hide(q, u + 0.03); a.sfx(u, j ? 'shell_in' : 'mag_in', { pitch: 1 + j * 0.07 }); a.bump(u, [0, -0.02, 0], [-0.04, 0, 0]); } a.show('mag', 0.8 + i * 0.06, true); a.loaded(0.8 + (n - 1) * 0.12 + i * 0.06);
      const small = a.size === 'handgun'; a.gun(1.36, p, [0.3, 0.2, 0.2]); a.gun(1.5, [p[0], p[1] - 0.03, z], [-0.15, 0.1, 0], { ease: 'inCubic' }); a.bump(1.5, [0, 0.03, 0], [0.1, 0, 0]); a.sfx(1.48, 'break_close', { gain: 0.7 }); if (small) { T.add(1.55, 0).add(1.95, 1, 'inOut'); a.hand('m', 1.54, { space: 'home', x: new X() }, 'grip'); a.hand('m', 1.6, { space: 'home', x: new X() }, 'twirl'); a.hand('m', 1.9, { space: 'home', x: new X() }, 'twirl'); a.handHome('m', 1.98); a.sfx(1.6, 'twirl'); } a.gunHome(2.18);
    });
  } },
];
