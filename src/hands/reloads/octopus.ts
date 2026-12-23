import * as THREE from 'three';
import type { GunInfo } from '../gunInfo';
import type { Timeline } from '../timeline';
import { v3, type Act, type P3 } from './act';
import { ammoFor } from './akimboStyles';
import { work } from './poses';

/** Drop the tail of a track that was already on its way home, so the flurry can start straight away. */
function unhome(tl: Timeline, a: Act, from: number) { for (const tr of [tl.gun[a.main], tl.hand[a.off]]) while (tr.keys.length > 1 && tr.keys[tr.keys.length - 1]!.space === 'home' && tr.keys[tr.keys.length - 1]!.t > from) tr.keys.pop(); }

/**
 * Everything else bolted to the gun gets fed in a blur: ammunition flies in from all sides, a palm smacks it home.
 * Returns the new end time.
 */
export function octopus(a: Act, gi: GunInfo, idx: number[], start: number, each: number): number {
  if (!idx.length) return start; const free = !a.tl.gun[a.main === 'right' ? 'left' : 'right'].keys.length; unhome(a.tl, a, start - each * 2.5); const big = a.size === 'handgun' ? 0.04 : 0, base = work(a, -0.02, 0.0, -0.06 - Math.min(0.2, gi.gun.bounds.max.y * 0.25)); let t = start;
  a.gun(start - each * 0.6, base, [0.22, 0.25, -0.12], { ease: 'outCubic' });
  const root = gi.root; root.updateMatrixWorld(true); const toRoot = root.matrixWorld.clone().invert();
  idx.forEach((i, k) => {
    const w = gi.w[i]!, b = a.with(w), T = start + each * (k + 0.75), c = w.box.getCenter(v3()), r = root.worldToLocal(w.group.localToWorld(c.clone())), rb = new THREE.Box3().copy(w.box).applyMatrix4(w.group.matrixWorld).applyMatrix4(toRoot), am = ammoFor(b), p = b.prop(am.o), side = r.x * a.m;
    // Fresh round homes in from a different corner every time.
    const from: P3 = k % 3 === 0 ? [-0.42, -0.25, -0.35] : k % 3 === 1 ? [0.05, -0.4, -0.3] : [-0.3, 0.36, -0.4]; if (w.has('mag')) { b.show('mag', T - each * 0.7, false); const old = w.cloneCargo(); if (old) { const o = b.prop(old); b.fling(o, T - each * 0.7, { space: w.group, x: w.cargo!.rest }, [(k % 2 ? 1 : -1) * 1.3, 0.9, 0.2], [7, 5, 6]); if (w.type === 'fuel') b.tossed(T - each * 0.7, o); } }
    b.put(p, T - each, { space: 'cam', x: b.camX(from, [0.4, k, 0]) }); b.put(p, T, { space: w.group, x: am.x }, { ease: 'inCubic', turns: 1, axis: [0.4, 1, 0.2] }); b.hide(p, T + 0.01); b.show('mag', T, true); b.loaded(T); b.sfx(T - each * 0.6, 'whoosh', { gain: 0.35, pitch: 1 + k * 0.07 }).sfx(T, w.type === 'rocket' ? 'rocket_in' : w.type === 'shells' || w.type === 'break' ? 'shell_in' : 'mag_in', { pitch: 1 + k * 0.05 }).sfx(T, 'slap', { gain: 0.7, pitch: 0.9 + k * 0.06 });
    a.bump(T, [side < 0 ? 0.03 : -0.01, side < -0.04 ? 0 : -0.025, 0], [0, 0, (side < 0 ? -1 : 1) * 0.06], 26); for (const n of ['break', 'crane', 'cover', 'pump', 'slide', 'charging'] as const) if (w.has(n)) { b.rig(n, T - each * 0.5, 0).rig(n, T - each * 0.2, 1, 'outQuad').rig(n, T + each * 0.1, 0, 'inQuad'); break; }
    if (free) { const left = side < -0.04, f: P3 = left ? [0.3, 0.45, -0.85] : [0.75, -0.1, -0.65], pm: P3 = left ? [1, -0.05, 0.1] : [0.1, -1, 0], z = Math.min(r.z, -0.14), hit = left ? v3(a.m > 0 ? rb.min.x : rb.max.x, r.y, z) : v3(r.x - 0.01 * a.m, rb.max.y, z), off = left ? v3(-0.1 * a.m, 0.0, 0) : v3(-0.05 * a.m, 0.07, 0); a.hand('o', T - each * 0.3, b.at('o', root, hit.clone().add(off), f, pm), 'slap', { ease: 'outQuad' }); a.hand('o', T, b.at('o', root, hit, f, pm), 'slap', { ease: 'inCubic' }); }
    a.gun(T + each * 0.2, [base[0] + (k % 2 ? 0.012 : -0.012), base[1] + big + (k % 3) * 0.006, base[2]], [0.2 + (k % 3) * 0.04, 0.25 + (k % 2 ? 0.12 : -0.1), -0.12 + (k % 2 ? 0.1 : -0.08)]); t = T;
  });
  if (free) a.handHome('o', t + each * 1.3); a.gunHome(t + each * 1.5, { ease: 'outBack' }); return t + each * 1.6;
}
