import { v3, type Act, type P3 } from './act';
import { isLocked, Mag, rackAction, release } from './mag';
import { tilt, work } from './poses';
import { tape } from './props';
import { workBolt } from './bolt';
import { Scalar } from '../timeline';
import { X } from '../xf';

export interface Style { name: string; /** Natural length in seconds. */ dur: number; ok?: (a: Act) => boolean; run(a: Act): void }
const inGrip = (a: Act) => Math.abs(a.w.well.p.z) < 0.055 && a.w.well.p.y < 0.01;
const small = (a: Act) => a.size === 'handgun' || a.gi.gun.weight < 3;

/** Pistols, and anything whose magazine lives in the grip. */
export const PISTOL: Style[] = [
  { name: 'THE PROFESSIONAL', dur: 1.35, run(a) {
    const g = new Mag(a); a.gun(0.16, work(a), tilt(a), { ease: 'outCubic' }); g.eject(0.1); a.below(0.2); g.carry(g.insert(0.2, 0.5, 0.64), 0.2); g.slap(0.72, 0.8);
    if (isLocked(a)) { release(a, 0.92); a.handHome('o', 1.15); } else { rackAction(a, 0.94, 1.02, 1.05); a.handHome('o', 1.3); } a.gun(0.88, work(a, 0, 0.01), [0.3, 0.3, -0.3]); a.gunHome(1.28);
  } },
  { name: 'BAD DAY', dur: 1.5, run(a) { // flat on its side, one contemptuous flick
    const g = new Mag(a), side: P3 = [0.12, 0.3, -1.42]; a.gun(0.17, work(a, 0.0, 0.0), side, { ease: 'outBack' }); a.gun(0.26, work(a, -0.05, 0.01), [0.12, 0.45, -1.3]); a.gun(0.33, work(a, 0.05, 0.03), [0.1, 0.0, -1.55], { ease: 'inQuad' }); a.sfx(0.27, 'whoosh', { pitch: 1.5 });
    g.eject(0.27, [-2.2, 0.9, -0.5], [2, 14, 3]); a.hand('o', 0.2, a.cam('o', [-0.2, -0.3, -0.34], [0.2, 0.7, -0.7], [0.9, 0, 0.2]), 'open'); a.below(0.36); a.gun(0.52, work(a, 0.03, 0.0), side); g.carry(g.insert(0.38, 0.66, 0.8), 0.38); g.slap(0.9, 0.98, 1.5); a.gun(0.98, work(a, 0.03, 0.0), side); isLocked(a) ? release(a, 1.06) : rackAction(a, 1.12, 1.18, 1.21);
    a.gun(1.1, work(a, 0.03, 0.03), [0.2, 0.3, -1.2]); a.handHome('o', 1.42); a.gunHome(1.46, { ease: 'inOut' });
  } },
  { name: 'AIR DROP', dur: 1.75, ok: small, run: airDrop },
  { name: 'HOLSTER SPIN', dur: 1.85, ok: (a) => a.size === 'handgun', run(a) {
    const g = new Mag(a), T = (a.tl.twirl[a.main] ??= new Scalar()); a.gun(0.18, work(a, 0.05, -0.01), [0.15, 0.25, -0.1]); a.hand('m', 0.16, { space: 'home', x: new X() }, 'twirl'); T.add(0, 0).add(0.16, 0).add(0.62, 2, 'inOut'); for (const t of [0.2, 0.36, 0.5]) a.sfx(t, 'twirl', { pitch: 1 + t * 0.4 }); g.eject(0.46, [-0.9, 1.1, -0.4], [9, 2, 2]); a.handHome('m', 0.68);
    a.below(0.4); a.gun(0.7, work(a), tilt(a)); g.carry(g.insert(0.45, 0.78, 0.92, undefined, 1.6), 0.45); g.slap(1.0, 1.08); isLocked(a) ? release(a, 1.16) : rackAction(a, 1.18, 1.25, 1.28);
    a.hand('m', 1.28, { space: 'home', x: new X() }, 'grip'); a.hand('m', 1.34, { space: 'home', x: new X() }, 'twirl'); T.add(1.34, 2).add(1.6, 3, 'outQuad'); a.sfx(1.36, 'twirl', { pitch: 1.3 }); a.handHome('m', 1.66); a.gun(1.3, work(a, 0.03, 0.01), [0.1, 0.1, 0]); a.handHome('o', 1.72); a.gunHome(1.8);
  } },
  { name: 'BELT BUCKLE RACK', dur: 1.7, ok: (a) => a.size === 'handgun' && a.w.action === 'slide', run(a) { // one-handed rack against the belt, off hand busy admiring itself
    const g = new Mag(a); a.gun(0.15, work(a, 0, 0.02), tilt(a), { ease: 'outCubic' }); g.eject(0.12); a.below(0.18); g.carry(g.insert(0.2, 0.46, 0.6), 0.2); g.slap(0.68, 0.75);
    a.hand('o', 1.0, a.cam('o', [-0.15, -0.06, -0.38], [-0.2, 0.7, -0.7], [0.5, -0.3, -0.8]), 'thumbs_up', { ease: 'outBack' }); a.gun(0.98, [0.1, -0.215, -0.34], [-0.55, 0.15, 0.1]); a.rig('slide', 0.98, a.w.openness('slide')); a.gun(1.1, [0.1, -0.25, -0.3], [-0.65, 0.15, 0.1], { ease: 'inCubic' }); a.rig('slide', 1.1, 1, 'inCubic'); a.sfx(1.02, 'slide_back'); a.sfx(1.17, 'slide_release'); a.rig('slide', 1.17, 1); a.rig('slide', 1.21, 0);
    a.bump(1.19, [0, 0.03, -0.02], [0.12, 0, 0]); a.gun(1.2, [0.1, -0.21, -0.32], [-0.4, 0.15, 0.1], { ease: 'outQuad' }); a.handHome('o', 1.6); a.gunHome(1.62, { ease: 'outBack' });
  } },
];

/** Toss the gun, it turns over in mid-air, the empty falls out, and it lands on the full one. */
function airDrop(a: Act) {
  const g = new Mag(a), long = a.size !== 'handgun', T = 0.62, z = long ? -0.5 : -0.38, piv = long ? v3(0, 0.03, a.gi.com.z * 0.6) : v3(0, 0.03, -0.03), up: P3 = [long ? 0.1 : 0.05, long ? 0.0 : 0.02, z];
  a.gun(0.2, work(a, 0, -0.07), [-0.1, 0.25, -0.15]); a.gun(0.3, work(a, 0, -0.03), [0.2, 0.25, -0.15], { ease: 'inQuad' }); a.gun(0.3 + T, up, [0.35, 0.3, -0.25], { arc: long ? 0.1 : 0.17, turns: 1, piv, ease: 'linear' }); a.sfx(0.29, 'whoosh').sfx(0.45, 'twirl');
  a.hand('m', 0.3, { space: 'home', x: new X() }, 'grip'); a.hand('m', 0.44, a.cam('m', [0.13, -0.17, -0.4], [-0.5, 0.35, -0.7], [-0.5, 0.8, 0]), 'open'); a.hand('m', 0.78, a.cam('m', [0.11, -0.1, z + 0.02], [-0.3, 0.3, -0.9], [-0.9, 0.4, 0]), 'open'); a.handHome('m', 0.3 + T, { ease: 'inQuad' });
  g.eject(0.56, [-0.7, 0.9, -0.5], [5, 2, 8]); a.below(0.35); const m = g.make(); g.carry(m, 0.35);
  // The fresh magazine waits, upright, for the gun to come down on it.
  a.hand('o', 0.72, a.cam('o', [up[0] - 0.05, up[1] - 0.17 - (long ? 0.03 : 0), z + 0.03], [0.5, 0.15, -0.8], [0.4, 0.9, 0.1]), g.pose); a.hand('o', 0.3 + T, g.grip(g.d), g.pose); a.hand('o', 1.04, g.grip(), g.pose, { ease: 'inQuad' }); g.home(m, 1.04, 1.7); a.sfx(1.04, 'slap'); a.gun(1.04, [up[0], up[1] - 0.05, z], [0.3, 0.3, -0.25], { ease: 'inQuad' });
  isLocked(a) ? release(a, 1.14) : long ? boltSlap(a, 1.2, 1.28) : rackAction(a, 1.22, 1.3, 1.33); a.gun(1.35, work(a), [0.2, 0.2, -0.15]); a.handHome('o', 1.62); a.gunHome(1.68);
}

const external = (a: Act) => !inGrip(a);
export const RIFLE: Style[] = [
  { name: 'HEAT RELOAD', dur: 1.6, run(a) { // rip, fling, slam, slap, back on target
    const g = new Mag(a); a.gun(0.14, work(a, -0.01, 0.01), tilt(a), { ease: 'outCubic' }); const old = g.pull(0.16, 0.26); a.gun(0.28, work(a, 0.01, 0.0), [0.36, 0.3, -0.5]); g.toss(old, 0.33, [-2.6, 0.5, -0.8], [3, 12, 4]); a.hand('o', 0.33, a.cam('o', [-0.12, -0.16, -0.4], [0.3, 0.2, -0.9], [0.9, 0, 0.3]), 'mag', { ease: 'inQuad' }); a.hand('o', 0.4, a.cam('o', [-0.24, -0.2, -0.36], [-0.4, 0.2, -0.8], [0.7, 0, 0.5]), 'open');
    a.below(0.56); g.carry(g.insert(0.56, 0.82, 0.95, undefined, 1.4), 0.56); boltSlap(a, 1.07, 1.15); a.gun(1.0, work(a), tilt(a)); a.gun(1.16, work(a, 0.01), [0.2, 0.22, -0.25]); a.handHome('o', 1.42); a.gunHome(1.48, { ease: 'outCubic' });
  } },
  { name: 'JUNGLE STYLE', dur: 1.75, ok: (a) => external(a) && !new Mag(a).drum, run(a) { // two mags taped nose to tail: pull, flip, slam
    const g = new Mag(a), c = a.w.cargo; a.gun(0.16, work(a, 0, 0.02), tilt(a), { ease: 'outCubic' }); const pair = g.make(), twin = a.w.cloneCargo(); if (twin && c) { const mid = c.c.clone().sub(c.rest.p); twin.rotation.z = Math.PI; twin.position.set(0, 0, 0); const o = mid.clone().applyAxisAngle(v3(0, 0, 1), Math.PI); twin.position.copy(mid.sub(o)); twin.position.x += c.size.x * 1.05 * -a.m; twin.position.y -= c.size.y * 0.28; const t = tape(c.size.x * 2.25, c.size.y * 0.22, c.size.z * 0.95 > 0.05 ? 0.042 : c.size.z * 1.12); t.position.copy(c.c).sub(c.rest.p); t.position.x -= c.size.x * 0.52 * a.m; t.position.y -= c.size.y * 0.16; pair.o.add(twin, t); }
    a.hand('o', 0.18, g.grip(), g.pose); a.show('mag', 0.18, false); a.put(pair, 0.02, g.seat()); g.carry(pair, 0.18); a.show('mag', 0.02, false); a.sfx(0.2, 'mag_out'); a.hand('o', 0.34, g.grip(g.d), g.pose, { ease: 'outQuad' });
    // The flip: a short toss, one turn end over end, caught by the same palm.
    const palm = a.cam('o', [-0.09, -0.15, -0.4], [0.45, 0.1, -0.9], [0.9, 0.2, 0.3]), low = a.cam('o', [-0.09, -0.19, -0.4], [0.45, 0.2, -0.9], [0.7, 0.6, 0.3]), air = new X().mul(palm.x, g.inPalm), top = air.clone(); top.p.y += 0.13;
    a.hand('o', 0.5, palm, 'mag'); a.put(pair, 0.5, { space: 'cam', x: air }); a.put(pair, 0.67, { space: 'cam', x: top }, { ease: 'outQuad', turns: 0.5, axis: [1, 0, 0] }); a.put(pair, 0.84, { space: 'cam', x: air }, { ease: 'inQuad', turns: 0.5, axis: [1, 0, 0] }); g.carry(pair, 0.841);
    a.hand('o', 0.6, low, 'open'); a.hand('o', 0.76, low, 'open'); a.hand('o', 0.84, palm, 'mag'); a.sfx(0.5, 'whoosh', { gain: 0.5 }).sfx(0.56, 'twirl').sfx(0.84, 'slap', { gain: 0.5 });
    g.insert(0.86, 0.98, 1.12, pair, 1.5); boltSlap(a, 1.24, 1.32); a.gun(1.2, work(a), tilt(a)); a.handHome('o', 1.58); a.gunHome(1.65);
  } },
  { name: 'MAG FLICK', dur: 1.65, ok: (a) => external(a) && !new Mag(a).drum, run(a) { // fresh mag knocks the old one into next week, then rack from underneath
    const g = new Mag(a), f = g.make(); a.gun(0.18, work(a, 0, 0.02), [0.2, 0.4, -0.55], { ease: 'outCubic' }); a.below(0.2); g.carry(f, 0.2); const hit = g.grip(g.d * 0.1); hit.x.p.z += 0.055; hit.x.p.y -= 0.045; const wind = g.grip(g.d * 0.4); wind.x.p.z += 0.12; wind.x.p.y -= 0.06;
    a.hand('o', 0.46, wind, 'mag'); a.hand('o', 0.54, hit, 'mag', { ease: 'inCubic' }); a.sfx(0.54, 'clank', { gain: 0.6, pitch: 1.4 }); const old = g.make(); a.show('mag', 0.54, false); a.fling(old, 0.54, g.seat(0.01), [-0.5, 0.4, -3], [-14, 1, 2]); a.sfx(0.55, 'mag_out').sfx(1.1, 'mag_drop', { gain: 0.5 }); a.bump(0.54, [0, 0, -0.03], [-0.06, 0, 0]);
    g.insert(0.62, 0.68, 0.82, f, 1.4); a.gun(0.9, work(a, 0, 0.03), [0.15, 0.2, 0.3]); rackAction(a, 1.04, 1.15, 1.2, true); a.gun(1.25, work(a, 0, 0.02), [0.15, 0.15, 0.2]); a.handHome('o', 1.5); a.gunHome(1.56);
  } },
  { name: 'HK SLAP', dur: 1.8, ok: (a) => external(a) && a.w.has('charging') && a.w.actionHand.p.x * a.m < 0.02, run(a) {
    const g = new Mag(a), n = 'charging' as const, t = a.w.throws.get(n)!; const keep = t.p.clone(), keepR = t.r.clone(); t.p.set(0, 0.004, 0.075); t.r.set(0, 0, -0.75 * a.m); // back, and up into the notch
    const H = a.w.actionHand.p, top = a.w.on(n, v3(H.x - 0.045 * a.m, H.y + 0.002, H.z - 0.012)), hook = a.at('o', a.w.rig[n]!, top, [0.9, 0.1, -0.5], [0.35, -0.25, 1]);
    a.gun(0.18, work(a, 0.02, -0.03, -0.16), [0.1, 0.32, -0.1], { ease: 'outCubic' }); a.hand('o', 0.2, hook, 'hook'); a.rig(n, 0.2, 0).rig(n, 0.33, 1, 'outQuad'); a.hand('o', 0.34, hook, 'hook'); a.sfx(0.24, 'bolt_open'); a.bump(0.33, [0, 0, 0.02]);
    a.gun(0.5, work(a, 0, 0.01), tilt(a)); const old = g.pull(0.48, 0.58); g.toss(old, 0.64, [-1.8, 0.2, 0.3], [2, 8, 3]); a.below(0.76); g.carry(g.insert(0.76, 0.98, 1.1), 0.76); a.gun(1.18, work(a, 0.02, -0.03, -0.16), [0.1, 0.3, 0.05]);
    const P = v3(H.x - 0.01 * a.m, H.y, H.z + 0.05), s0 = a.at('o', a.g, v3(P.x - 0.05 * a.m, P.y + 0.085, P.z - 0.03), [0.6, 0.2, -0.8], [0.25, -1, -0.1]), s1 = a.at('o', a.g, v3(P.x - 0.02 * a.m, P.y + 0.018, P.z), [0.8, -0.1, -0.6], [0.25, -1, -0.1]), s2 = a.at('o', a.g, v3(P.x - 0.06 * a.m, P.y - 0.07, P.z), [0.7, -0.6, -0.5], [0.5, -0.8, -0.1]);
    a.hand('o', 1.3, s0, 'flat', { ease: 'outQuad' }); a.hand('o', 1.4, s1, 'flat', { ease: 'inCubic' }); a.rig(n, 1.39, 1).rig(n, 1.44, 0, 'inQuad'); a.hand('o', 1.47, s2, 'flat', { ease: 'linear' }); a.sfx(1.39, 'slap').sfx(1.41, 'bolt_close'); a.bump(1.41, [0, -0.02, -0.02], [-0.06, 0, 0.05]); a.handHome('o', 1.68); a.gunHome(1.72); a.tl.undo.push(() => { t.p.copy(keep); t.r.copy(keepR); });
  } },
  { name: 'AIR DROP', dur: 1.75, ok: (a) => !new Mag(a).drum && a.gi.gun.weapons.length < 5, run: airDrop },
];
/** Palm on the left side of the receiver; AR people know. */
function boltSlap(a: Act, t0: number, t: number) {
  if (!isLocked(a) && a.w.action && (Math.abs(a.w.actionHand.p.x) > 0.014 || inGrip(a))) { rackAction(a, t0, t0 + 0.09, t0 + 0.12); return; } const b = a.w.box, x = a.m > 0 ? Math.max(b.min.x, -0.035) : Math.min(b.max.x, 0.035), p = v3(x - 0.004 * a.m, 0.055, a.w.well.p.z + 0.035), f: P3 = [0.35, 0.45, -0.85], palm: P3 = [1, -0.1, 0.1];
  a.hand('o', t0, a.at('o', a.g, v3(p.x - 0.09 * a.m, p.y, p.z + 0.02), f, palm), 'slap'); a.hand('o', t, a.at('o', a.g, p, f, palm), 'slap', { ease: 'inCubic' }); a.sfx(t - 0.01, 'slap'); a.bump(t, [0.02, 0.004, 0], [0, 0, -0.07]); if (isLocked(a)) release(a, t); else { a.sfx(t + 0.02, 'bolt_close'); if (a.w.has('charging')) a.rig('charging', t, 0).rig('charging', t + 0.03, 0.12).rig('charging', t + 0.08, 0); } a.hand('o', t + 0.08, a.at('o', a.g, v3(p.x - 0.05 * a.m, p.y, p.z), f, palm), 'slap', { ease: 'outQuad' });
}
export { inGrip };

/** Bolt guns that feed from a box: open, swap, close. */
export const BOLT_MAG: Style[] = [
  { name: 'COLD BORE', dur: 1.9, ok: (a) => a.w.has('mag'), run(a) {
    const g = new Mag(a); a.gun(0.18, work(a, a.st.portrait ? -0.1 : -0.01, 0.01, a.st.portrait ? -0.08 : 0), [0.28, a.st.portrait ? 0.2 : 0.32, -0.4], { ease: 'outCubic' }); workBolt(a, 0.2, 0.42, true, false); const old = g.pull(0.3, 0.42); g.toss(old, 0.5, [-1.5, 1.2, 0.2], [4, 9, 6]); a.below(0.68); g.carry(g.insert(0.68, 0.9, 1.04), 0.68); g.slap(1.12, 1.18); a.gun(1.2, work(a), [0.2, 0.24, -0.1]); workBolt(a, 1.22, 0.42, false, true); a.handHome('o', 1.5); a.handHome('m', 1.62); a.gunHome(1.8);
  } },
  { name: 'OVER THE SHOULDER', dur: 1.95, ok: (a) => a.w.has('mag'), run(a) { // old mag flicked out by the bolt hand's momentum; the new one drops in from above and gets palmed
    const g = new Mag(a), m = g.make(); a.gun(0.2, work(a, 0.0, 0.0), [0.3, 0.35, 1.0], { ease: 'outBack' }); g.eject(0.22, [-1.6, 1.9, 1.4], [9, 3, 7]); a.sfx(0.22, 'whoosh'); a.below(0.28); g.carry(m, 0.28); a.hand('o', 0.5, a.cam('o', [-0.14, -0.08, -0.36], [0.4, 0.3, -0.85], [0.7, 0.7, 0.1]), g.pose); const up = a.cam('o', [-0.12, 0.0, -0.36], [0.4, 0.5, -0.75], [0.6, 0.8, 0.0]); a.hand('o', 0.6, up, 'open', { ease: 'outQuad' }); g.carry(m, 0.58);
    a.put(m, 1.0, g.seat(g.d * 0.8), { arc: 0.11, turns: 1, axis: [1, 0, 0], ease: 'linear' }); a.put(m, 1.1, g.seat(), { ease: 'inQuad' }); g.home(m, 1.1, 1.3); a.sfx(0.6, 'twirl', { pitch: 1.2 }); g.slap(1.03, 1.12, 1.3); a.gun(1.28, work(a), [0.2, 0.25, 0]); workBolt(a, 1.26, 0.46, true, true); a.handHome('o', 1.5); a.handHome('m', 1.8); a.gunHome(1.86);
  } },
];
/** Fat magazines get played like a bongo. */
export const DRUM_SOLO: Style = { name: 'DRUM SOLO', dur: 1.95, ok: (a) => a.w.has('mag') && !inGrip(a), run(a) {
  const g = new Mag(a); a.gun(0.18, work(a, 0, 0.03), tilt(a), { ease: 'outCubic' }); const old = g.pull(0.18, 0.32); g.toss(old, 0.4, [-1.7, -0.3, -0.2], [2, 5, 6]); a.below(0.6); g.carry(g.insert(0.6, 0.86, 1.02, undefined, 1.5), 0.6); g.slap(1.1, 1.16); g.slap(1.22, 1.27, 0.7); g.slap(1.31, 1.36, 1.2); isLocked(a) ? release(a, 1.46) : rackAction(a, 1.5, 1.58, 1.62); a.gun(1.46, work(a), [0.2, 0.2, -0.1]); a.handHome('o', 1.82); a.gunHome(1.88);
} };
