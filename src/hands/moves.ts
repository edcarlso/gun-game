import type { StanceId } from '../core/types';
import type { GunInfo } from './gunInfo';
import { Act, v3, type P3, type Stage } from './reloads/act';
import { workBolt } from './reloads/bolt';
import { startKeys } from './reloads';
import { Mag } from './reloads/mag';
import { tilt, work } from './reloads/poses';
import { spinCock } from './reloads/tubeStyles';
import { Scalar, Timeline, type Hand } from './timeline';
import { X } from './xf';

type Infos = [GunInfo | null, GunInfo | null];
const noop = () => {};
const acts = (tl: Timeline, st: Stage, g: Infos) => (['right', 'left'] as const).flatMap((h, i) => (g[i] ? [new Act(tl, st, g[i]!, h, noop)] : []));
const HOME = () => ({ space: 'home' as const, x: new X() });
/** Finger-ring spin between two moments. */
function twirl(a: Act, t: number, d: number, turns: number) { const T = (a.tl.twirl[a.main] ??= new Scalar()), v = T.keys.length ? T.keys[T.keys.length - 1]!.v : 0; T.add(t, v).add(t + d, v + turns, 'inOut'); a.hand('m', t, HOME(), 'twirl'); a.hand('m', t + d - 0.06, HOME(), 'twirl'); a.handHome('m', t + d + 0.03); for (let k = 0; k < Math.abs(turns); k++) a.sfx(t + ((k + 0.3) / Math.abs(turns)) * d, 'twirl', { pitch: 1 + k * 0.1 }); }

export function buildDraw(st: Stage, g: Infos, stance: StanceId): Timeline {
  const tl = new Timeline('draw', st.play), list = acts(tl, st, g); let dur = 0.5; const n = Math.random();
  list.forEach((a, i) => {
    const d = i * 0.06; const K = (t: number, p: P3, r: P3, o = {}) => a.gun(t + d, p, r, o); if (d) a.gun(0, [0.2, -0.7, -0.3], [0, 0, 0]);
    if (a.size === 'handgun') { dur = 0.52; K(0, [0.14, -0.4, -0.26], [-1.1, 0, 0.2]); a.sfx(0.02 + d, 'whoosh', { gain: 0.4, pitch: 1.3 }); if (n < 0.75) { twirl(a, 0.08 + d, 0.32, n < 0.4 ? 1 : -1); K(0.2, [0.12, -0.12, -0.36], [0.2, 0.2, 0], { ease: 'outCubic' }); } a.gunHome(dur - 0.02 + d, { ease: 'outBack' }); }
    else if (a.size === 'longarm') { dur = 0.5; a.sfx(0.02 + d, 'whoosh', { gain: 0.5 }); if (n < 0.5) K(0, [0.3, -0.5, -0.25], [0.9, -0.6, 0.6]); else K(0, [-0.1, -0.55, -0.3], [-0.3, 1.2, -0.6]); K(0.28, [0.12, -0.08, -0.36], [0.35, 0.2, -0.15], { ease: 'outCubic' }); a.sfx(0.3 + d, 'slap', { gain: 0.4 }); a.bump(0.3 + d, [0, -0.01, 0]); a.gunHome(dur - 0.02 + d); }
    else { dur = 0.68; a.sfx(0.02 + d, 'whoosh', { pitch: 0.7 }); K(0, [0.34, 0.5, -0.4], [0.9, -0.3, -1.2]); K(0.34, [0.2, 0.0, -0.5], [0.35, 0.1, -0.2], { ease: 'inOut' }); a.gunHome(0.52 + d, { ease: 'inQuad' }); a.sfx(0.5 + d, 'clank', { gain: 0.35, pitch: 0.6 }); a.bump(0.52 + d, [0, -0.06, 0], [-0.12, 0, 0.03], 15); a.gunHome(0.67 + d); }
  }); void stance; tl.dur = dur + (list.length - 1) * 0.06 + 0.02; tl.name = 'DRAW'; return tl;
}

const ONE_HAND: ReadonlySet<StanceId> = new Set<StanceId>(['commando', 'one_hand_long', 'gangsta', 'akimbo', 'akimbo_x', 'gangsta_x2', 'upside_down']);
export function buildRack(st: Stage, g: Infos, kind: 'pump' | 'bolt' | 'lever', d: number, last: Hand): Timeline | null {
  const i = last === 'left' && g[1] ? 1 : 0, tl = new Timeline('rack', st.play), a = new Act(tl, st, g[i]!, i ? 'left' : 'right', noop), one = ONE_HAND.has(st.stance), t0 = d * 0.16, e = d - t0; tl.dur = d; if (!a.w.has(kind)) return null;
  if (kind === 'pump') {
    a.sfx(t0, 'pump'); a.rig('pump', t0, 0).rig('pump', t0 + e * 0.3, 1, 'outQuad').rig('pump', t0 + e * 0.42, 1).rig('pump', t0 + e * 0.75, 0, 'inQuad');
    // One arm: throw the gun up and let the pump's own weight do it.
    if (one) { a.gunHome(t0 * 0.4); a.nudge(t0 + e * 0.32, [0.0, 0.05, 0.03], [0.75, 0, 0.1], { ease: 'outQuad' }); a.nudge(t0 + e * 0.7, [0, -0.03, -0.03], [-0.16, 0, 0], { ease: 'inCubic' }); } else { a.gunHome(t0 * 0.6); a.nudge(t0 + e * 0.3, [0, -0.008, 0.022], [0.1, 0.03, 0.07], { ease: 'outQuad' }); a.nudge(t0 + e * 0.75, [0, 0.002, -0.012], [-0.02, 0, -0.02], { ease: 'inQuad' }); } a.gunHome(d * 0.98); a.bump(t0 + e * 0.74, [0, 0, -0.012], [-0.03, 0, 0]);
  } else if (kind === 'bolt') { a.gunHome(t0 * 0.6); a.nudge(t0 + e * 0.35, [0, -0.012, 0.02], [0.06, 0, one ? 0.35 : 0.13], { ease: 'outQuad' }); a.nudge(t0 + e * 0.75, [0, -0.004, 0], [0, 0, 0.08]); a.gunHome(d * 0.98); workBolt(a, t0 + e * 0.12, e * 0.76, true, true, one ? 'o' : undefined); if (!one) a.handHome('m', d * 0.99); else if (!g[1]) a.handHome('o', d * 0.99); }
  else if (one) { a.gunHome(t0 * 0.5); a.nudge(t0 + e * 0.3, [0.03, 0.03, -0.05], [0.1, 0, -0.1]); a.gunHome(d * 0.98); spinCock(a, t0 * 0.6, d * 0.8); }
  else {
    const grip = a.gi.grip(a.m), node = a.w.rig.lever!, r = a.w.rest.get('lever')!, W = new X().world(grip.node!), G = new X().world(a.g).invert(), gx = new X().mul(G, new X().mul(W, grip.x)), x = new X().mul(r.x.clone().invert(), gx), loc = { space: node, x };
    a.sfx(t0, 'lever_cock'); a.rig('lever', t0, 0).rig('lever', t0 + e * 0.34, 1, 'outQuad').rig('lever', t0 + e * 0.42, 1).rig('lever', t0 + e * 0.78, 0, 'inQuad'); a.hand('m', t0, loc, grip.pose); a.hand('m', t0 + e * 0.8, loc, grip.pose); a.handHome('m', d * 0.95); a.gunHome(t0 * 0.6); a.nudge(t0 + e * 0.34, [0, -0.01, 0.01], [0.13, 0, 0.06], { ease: 'outQuad' }); a.gunHome(d * 0.95);
  }
  startKeys(tl, g); return tl;
}

interface Move { name: string; dur: number; ok?: (a: Act) => boolean; run(a: Act): void }
const hand = (a: Act) => a.size === 'handgun', long = (a: Act) => a.size === 'longarm', big = (a: Act) => a.size === 'heavy' || a.size === 'shoulder', one = (a: Act) => ONE_HAND.has(a.st.stance), open = (a: Act) => a.cam('m', [0.15, -0.16, -0.42], [-0.5, 0.35, -0.7], [-0.5, 0.8, 0]);
const pat = (a: Act, t: number, z: number, n: number) => { const b = a.gi.gun.bounds, y = Math.min(b.max.y, a.gi.muzzle.y + 0.03); for (let k = 0; k < n; k++) { const T = t + k * 0.24, l = (dy: number) => a.at('o', a.g, v3(-0.012 * a.m, y + dy, z), [0.75, -0.1, -0.65], [0.1, -1, 0]); a.hand('o', T - 0.1, l(0.08), 'flat'); a.hand('o', T, l(0.0), 'flat', { ease: 'inQuad' }); a.sfx(T, 'slap', { gain: 0.45, pitch: 1.1 }); a.bump(T, [0, -0.012, 0]); } };
const MOVES: Move[] = [
  { name: 'THE FULL WESTERN', dur: 1.7, ok: hand, run(a) { if (!one(a)) { a.below(0.2, 'open'); a.handHome('o', 1.56); } a.gun(0.18, work(a, 0.05, 0.02), [0.1, 0.35, 0], { ease: 'outCubic' }); twirl(a, 0.2, 0.55, 3); twirl(a, 0.82, 0.5, -2); a.gun(1.4, work(a, 0.05, 0.0), [0.1, 0.2, 0]); a.gunHome(1.62, { ease: 'outBack' }); } },
  { name: 'SMOKE SIGNAL', dur: 2.0, ok: (a) => hand(a) || long(a), run(a) { const L = Math.abs(a.gi.muzzle.z); a.gun(0.4, [0.03, -0.09 - L * 0.62, -0.31], [1.25, 0.15, 0.05]); a.gun(1.3, [0.025, -0.075 - L * 0.62, -0.29], [1.3, 0.12, 0.08]); a.sfx(0.75, 'hiss', { gain: 0.35, pitch: 0.7 }); a.gunHome(1.88, { ease: 'outBack' }); } },
  { name: 'CHROME CHECK', dur: 2.2, run(a) { const p = work(a, -0.04, 0.03, big(a) ? -0.1 : -0.02); a.gun(0.36, p, [0.1, 1.05, 0.12], { ease: 'outCubic' }); a.gun(0.95, p, [0.05, 1.2, 0.2]); a.gun(1.25, [p[0] - 0.02, p[1], p[2]], [0.1, -0.95, -0.15]); a.gun(1.75, [p[0] - 0.02, p[1], p[2]], [0.1, -1.1, -0.25]); a.sfx(0.1, 'whoosh', { gain: 0.3 }).sfx(1.1, 'whoosh', { gain: 0.3 }).sfx(0.7, 'ding', { gain: 0.25, pitch: 1.6 }); a.gunHome(2.12); } },
  { name: 'MAG CHECK', dur: 1.9, ok: (a) => a.w.has('mag') && !one(a), run(a) { const g = new Mag(a); a.gun(0.24, work(a), tilt(a), { ease: 'outCubic' }); const m = g.pull(0.28, 0.46); const look = a.cam('o', [-0.1, -0.07, -0.34], [0.5, 0.2, -0.8], [0.7, 0.6, 0.2]); a.hand('o', 0.7, look, g.pose); a.hand('o', 1.05, look, g.pose); a.hand('o', 1.24, g.grip(g.d), g.pose); a.hand('o', 1.38, g.grip(), g.pose, { ease: 'inQuad' }); a.hide(m, 1.38); a.show('mag', 1.38, true); a.sfx(1.37, 'mag_in'); a.bump(1.38); a.handHome('o', 1.7); a.gunHome(1.8); } },
  { name: 'AIR MAIL', dur: 1.7, ok: (a) => !big(a), run(a) { const p = work(a, 0.03, -0.02), piv = v3(0, 0.03, a.gi.com.z * 0.7); a.gun(0.22, [p[0], p[1] - 0.05, p[2]], [-0.15, 0.2, 0]); a.gun(1.12, [p[0], p[1], p[2]], [0.2, 0.2, 0], { arc: 0.24, turns: 2, piv, ease: 'linear' }); a.sfx(0.22, 'whoosh').sfx(0.45, 'twirl').sfx(0.75, 'twirl', { pitch: 1.1 }).sfx(1.12, 'slap', { gain: 0.6 }); a.hand('m', 0.22, HOME(), 'grip'); a.hand('m', 0.4, open(a), 'open'); a.hand('m', 0.94, open(a), 'open'); a.handHome('m', 1.12, { ease: 'inQuad' }); if (!one(a)) { a.hand('o', 0.22, HOME(), 'cradle'); a.hand('o', 0.42, a.cam('o', [-0.17, -0.2, -0.4], [0.4, 0.4, -0.7], [0.4, 0.9, 0]), 'open'); a.hand('o', 1.0, a.cam('o', [-0.17, -0.2, -0.4], [0.4, 0.4, -0.7], [0.4, 0.9, 0]), 'open'); a.handHome('o', 1.3); } a.bump(1.12, [0, -0.04, 0], [0.1, 0, 0], 16); a.gunHome(1.6); } },
  { name: 'GOOD BOY', dur: 1.8, ok: (a) => !one(a) || a.st.stance === 'commando', run(a) { a.gun(0.26, work(a, -0.01, 0.0), [0.18, 0.3, -0.1], { ease: 'outCubic' }); pat(a, 0.5, Math.max(a.gi.muzzle.z * 0.5, -0.4), 3); a.handHome('o', 1.45); a.gunHome(1.62); } },
  { name: 'DRILL TEAM', dur: 1.9, ok: (a) => long(a), run(a) { const p = work(a, 0.0, -0.02, -0.16), piv = v3(0, 0.03, a.gi.com.z); a.gun(0.24, p, [0.1, 0.5, 0], { ease: 'outCubic' }); a.gun(1.2, p, [0.1, 0.5, 0], { turns: 2, axis: [0, 0.35, 1], piv, ease: 'inOut', arc: 0.05 }); for (const t of [0.35, 0.6, 0.85]) a.sfx(t, 'twirl', { pitch: 0.8 + t * 0.4 }); a.sfx(1.22, 'slap', { gain: 0.7 }); a.bump(1.22, [0, -0.03, 0]); a.hand('m', 0.24, HOME(), 'grip'); a.hand('m', 0.42, open(a), 'open'); a.hand('m', 1.04, open(a), 'open'); a.handHome('m', 1.2); if (!one(a)) { const l = a.cam('o', [-0.15, -0.17, -0.45], [0.5, 0.4, -0.7], [0.5, 0.8, 0]); a.hand('o', 0.24, HOME(), 'cradle'); a.hand('o', 0.42, l, 'open'); a.hand('o', 1.04, l, 'open'); a.handHome('o', 1.24); } a.gunHome(1.75, { ease: 'outBack' }); } },
  { name: 'WARM-UP SHRUG', dur: 1.7, ok: big, run(a) { for (let k = 0; k < 2; k++) { const t = 0.05 + k * 0.7; a.nudge(t + 0.24, [0, 0.09, 0.03], [0.16, 0, k ? -0.12 : 0.12], { ease: 'outQuad' }); a.nudge(t + 0.42, [0, -0.04, 0], [-0.05, 0, 0], { ease: 'inQuad' }); a.sfx(t + 0.42, 'clank', { gain: 0.3, pitch: 0.6 }); a.bump(t + 0.42, [0, -0.04, 0], [-0.05, 0, 0], 16); a.nudge(t + 0.62, [0, 0, 0]); } a.gunHome(1.62); } },
  { name: 'LEG DAY SKIPPER', dur: 2.1, ok: big, run(a) { const p = work(a, 0.02, 0, -0.1); for (let k = 0; k < 2; k++) { const t = 0.3 + k * 0.72; a.gun(t, [p[0], p[1] - 0.05, p[2]], [0.05, 0.1, 0]); a.gun(t + 0.34, [p[0], p[1] + 0.24, p[2]], [0.18, 0.15, 0.05], { ease: 'outCubic' }); a.sfx(t + 0.05, 'servo', { gain: 0.3 }); } a.gunHome(1.95, { ease: 'outBack' }); } },
];
export function buildFlourish(st: Stage, g: Infos): Timeline {
  const tl = new Timeline('flourish', st.play), list = acts(tl, st, g), a = list[0]!;
  if (list.length === 2) {
    const [r, l] = list as [Act, Act], swap = Math.random() < 0.5 || !hand(a); tl.name = swap ? 'JUGGLER, BASICALLY' : 'DOUBLE FULL WESTERN';
    if (!swap) { for (const x of [r, l]) { x.gun(0.2, work(x, 0.07, 0.01), [0.1, 0.2, 0]); twirl(x, 0.22, 0.6, x === r ? 3 : -3); x.gun(0.9, work(x, 0.07, 0.03), [0.1, 0.2, 0]); twirl(x, 0.9, 0.4, x === r ? -2 : 2); x.gunHome(1.6, { ease: 'outBack' }); } tl.dur = 1.65; }
    // Guns trade hands across the middle, then trade back.
    else { const z = -0.42 - (hand(a) ? 0 : 0.14), H: P3 = [0.16, -0.1, z], O: P3 = [-0.16, -0.1, z], piv = v3(0, 0.03, a.gi.com.z * 0.6); [r, l].forEach((x, i) => { x.gun(0.2, H, [0, 0.1, 0]); x.gun(0.82, O, [0.1, -0.1, 0], { arc: 0.16 + i * 0.1, turns: 1, piv, ease: 'linear' }); x.gun(1.0, O, [0, -0.1, 0]); x.gun(1.62, H, [0.1, 0.1, 0], { arc: 0.26 - i * 0.1, turns: 1, piv, ease: 'linear' }); x.gunHome(1.95); const rest = x.cam('m', [0.16, -0.12, z], [-0.4, 0.4, -0.8], [-0.6, 0.8, 0]); x.hand('m', 0.2, HOME(), 'grip'); x.hand('m', 0.34, rest, 'open'); x.hand('m', 0.74, rest, 'open'); x.hand('m', 0.84, rest, 'grip'); x.hand('m', 1.0, rest, 'grip'); x.hand('m', 1.14, rest, 'open'); x.hand('m', 1.5, rest, 'open'); x.handHome('m', 1.62); x.sfx(0.2 + i * 0.05, 'whoosh').sfx(0.82, 'slap', { gain: 0.5 }).sfx(1.0, 'whoosh').sfx(1.62, 'slap', { gain: 0.6 }); }); tl.dur = 2; }
  } else { const o = MOVES.filter((m) => (!m.ok || m.ok(a)) && m.name !== st.last.flourish), m = (flourishDebug.force && MOVES.find((x) => x.name === flourishDebug.force)) || o[Math.floor(Math.random() * o.length)]!; st.last.flourish = m.name; m.run(a); tl.name = m.name; tl.dur = m.dur; }
  startKeys(tl, g); return tl;
}
export const flourishDebug = { force: '' };
export const FLOURISHES = MOVES.map((m) => m.name);
