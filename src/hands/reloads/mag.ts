import * as THREE from 'three';
import type { RigNode } from '../../core/types';
import type { PropTrack } from '../timeline';
import { handQ, X } from '../xf';
import { held, v3, type Act, type Loc, type P3 } from './act';
import { cartridge } from './props';
import { work } from './poses';

/** Where a magazine lives, how a hand holds it, and the canned moves every magazine reload is made of. */
export class Mag {
  readonly rest: X; readonly hold: X; readonly out: THREE.Vector3; readonly base: THREE.Vector3; readonly d: number; readonly len: number; readonly inGrip: boolean; readonly drum: boolean; readonly inPalm: X; readonly pose: 'palm_big' | 'mag';
  constructor(readonly a: Act) {
    const w = a.w, c = w.cargo, W = w.well.p, m = a.m; this.out = w.wellAxis.clone(); if (this.out.y > -0.3) this.out.set(0, -1, 0);
    const box = c?.box ?? new THREE.Box3(v3(W.x - 0.012, W.y - 0.1, W.z - 0.015), v3(W.x + 0.012, W.y, W.z + 0.015)), size = box.getSize(v3()), mid = box.getCenter(v3());
    this.rest = c?.rest ?? new X(W); this.inGrip = Math.abs(W.z) < 0.055 && w.i === 0 && W.y < 0.01; this.drum = size.x > 0.07 && size.z > 0.07; this.len = Math.max(0.03, W.y - box.min.y);
    this.base = this.inGrip || this.drum ? v3(mid.x, box.min.y, mid.z) : v3(mid.x, box.min.y, mid.z).lerp(W, 0.25); this.d = Math.min(0.17, size.y + 0.045);
    // Pistol magazines stand on the palm; rifle magazines are held like a beer can; drums get cradled.
    const palmUp = this.inGrip || this.drum;
    if (palmUp) this.hold = new X([mid.x + (this.drum ? -0.01 * m : 0), box.min.y + (this.drum ? 0.02 : 0.013), mid.z + 0.012], handQ(a.sign('o'), [0.5 * m, 0.05, -0.85], [0.12 * m, 1, 0.12]));
    else this.hold = new X(v3(mid.x, W.y - this.len * 0.62, box.min.y + 0.05 < W.y ? THREE.MathUtils.lerp(W.z, mid.z, 0.8) : mid.z), handQ(a.sign('o'), [0.45 * m, 0.1, -0.9], [m, 0.05, 0.3]));
    this.pose = palmUp ? 'palm_big' : 'mag'; this.inPalm = held(this.hold, this.rest);
  }
  seat(dist = 0, side = 0): Loc { const x = this.rest.clone(); x.p.addScaledVector(this.out, dist); x.p.x += side; return { space: this.a.g, x }; }
  grip(dist = 0, side = 0): Loc { const x = this.hold.clone(); x.p.addScaledVector(this.out, dist); x.p.x += side; return { space: this.a.g, x }; }
  make(old = false): PropTrack {
    const o = this.a.w.cloneCargo(old); if (!o) return this.a.prop(cartridge(0.012, 0.06));
    // Pistol magazines are modelled as the stub that shows; loose ones get their full length back.
    const c = this.a.w.cargo!; if (this.inGrip && c.size.y < 0.085) { const k = 0.105 / c.size.y, n = o.children[0]!; n.scale.y = k; n.position.y = (c.box.min.y - this.rest.p.y) * (1 - k); }
    return this.a.prop(o);
  }
  /** Magazine falls out on its own. */
  eject(t: number, v: P3 = [0.05, -0.5, 0], spin: P3 = [1.5, 0.5, 2]) {
    const a = this.a, p = this.make(true); a.show('mag', t, false); a.put(p, t, this.seat()); a.put(p, t + 0.07, this.seat(this.d * 0.7), { ease: 'inQuad' }); a.fling(p, t + 0.0701, this.seat(this.d * 0.7), v, spin);
    a.sfx(t, 'mag_out'); a.sfx(t + 0.62, 'mag_drop', { gain: 0.5 }); return p;
  }
  /** Hand grabs the old magazine at t0 and has it clear at t1. */
  pull(t0: number, t1: number) {
    const a = this.a, p = this.make(true); a.hand('o', t0, this.grip(), this.pose); a.show('mag', t0, false); a.put(p, t0, this.seat()); this.carry(p, t0 + 0.001); a.hand('o', t1, this.grip(this.d), this.pose, { ease: 'outQuad' }); a.sfx(t0 + 0.02, 'mag_out'); a.bump(t0, [0, -0.012, 0]); return p;
  }
  carry(p: PropTrack, t: number) { this.a.inHand(p, t, 'o', this.inPalm); }
  /** Hand opens and the magazine leaves at speed. */
  toss(p: PropTrack, t: number, v: P3, spin: P3 = [6, 3, 9]) { const k = this.a.inHand(p, t, 'o', this.inPalm); k.vel = v3(v[0] * this.a.m, v[1], v[2]); k.spin = v3(spin[0], spin[1] * this.a.m, spin[2] * this.a.m); this.a.sfx(t, 'whoosh', { gain: 0.4, pitch: 1.3 }).sfx(t + 0.5, 'mag_drop', { gain: 0.4 }); }
  /** Fresh magazine: already in hand from t0, lined up at t1, home at t2. */
  insert(t0: number, t1: number, t2: number, p = this.make(), hard = 1) {
    const a = this.a; if (!p.track.keys.length) this.carry(p, t0); a.hand('o', t1, this.grip(this.d * 0.85), this.pose); a.hand('o', t2, this.grip(), this.pose, { ease: 'inQuad' }); this.home(p, t2, hard); return p;
  }
  home(p: PropTrack, t: number, hard = 1) { const a = this.a; a.hide(p, t); a.show('mag', t, true); a.sfx(t - 0.01, 'mag_in'); a.bump(t, [0, 0.022 * hard, 0], [0.05 * hard, 0, 0]); a.loaded(t); }
  /** Heel of the palm on the baseplate. */
  slap(t0: number, t: number, hard = 1) {
    const a = this.a, b = this.base, f: P3 = [0.75, 0, -0.65], up: P3 = [0.05, 1, 0.05], away = v3(b.x, b.y, b.z).addScaledVector(this.out, 0.1); a.hand('o', t0, a.at('o', a.g, away, f, up), 'slap'); a.hand('o', t, a.at('o', a.g, v3(b.x, b.y + 0.014, b.z), f, up), 'slap', { ease: 'inCubic' }); a.sfx(t - 0.01, 'slap'); a.bump(t, [0, 0.032 * hard, 0], [0.09 * hard, 0, 0]);
    a.hand('o', t + 0.1, a.at('o', a.g, v3(b.x - 0.03 * a.m, b.y, b.z).addScaledVector(this.out, 0.05), f, up), 'slap', { ease: 'outQuad' });
  }
}

const LOCKED: RigNode[] = ['slide', 'bolt', 'charging'];
export const isLocked = (a: Act) => LOCKED.some((n) => a.w.has(n) && a.w.openness(n) > 0.35);
/** Everything that was hanging open flies forward. */
export function release(a: Act, t: number) { let any = false; for (const n of LOCKED) if (a.w.has(n) && a.w.openness(n) > 0.35) { a.rig(n, t, a.w.openness(n)); a.rig(n, t + 0.045, 0, 'inQuad'); any = true; } a.sfx(t + 0.02, any && a.w.action === 'slide' ? 'slide_release' : 'bolt_close'); a.bump(t + 0.03, [0, 0.004, -0.02], [-0.03, 0, 0]); }

/** Hand frame on whatever this gun has for a charging handle, riding the moving part. */
export function actionGrip(a: Act, under = false): { loc: (dx?: number, dy?: number, dz?: number) => Loc; pose: 'pinch' | 'hook' | 'tongs'; node: RigNode } | null {
  const w = a.w, n = w.action; if (!n) return null; const p = w.actionHand.p, box = w.box, cx = (box.min.x + box.max.x) / 2, side = p.x - cx, space = w.rig[n]!, o = w.on(n, p); let f: P3, palm: P3, pose: 'pinch' | 'hook' | 'tongs' = 'hook';
  const mine = side * a.m < -0.014, theirs = side * a.m > 0.014;
  if (n === 'slide') { f = [0.85, 0.12, -0.5]; palm = [0.3, -0.95, 0.05]; pose = 'pinch'; }
  else if (mine) { f = [0.9, 0.1, -0.5]; palm = [0.35, -0.25, 1]; }
  else if (theirs) { if (under) { f = [0.9, 0.45, -0.3]; palm = [-0.1, 0.5, 1]; } else { f = [0.9, -0.5, -0.25]; palm = [0, -0.5, 1]; } }
  else if (p.z > box.max.z - 0.25 * (box.max.z - box.min.z) && n === 'charging' && p.y < box.max.y - 0.03) { f = [0.95, -0.2, -0.3]; palm = [0.1, -0.5, 1]; }
  else { f = [0.85, -0.15, -0.5]; palm = [0.3, -0.8, 0.5]; pose = 'tongs'; }
  // The palm sits over the knob for overhand grabs; the fingers do for hooks.
  const lift: P3 = pose === 'pinch' ? [0, -0.002, 0.004] : pose === 'tongs' ? [-0.034 * a.m, 0.036, 0.012] : mine ? [-0.05 * a.m, 0, -0.012] : theirs ? (under ? [-0.05 * a.m, -0.036, -0.012] : [-0.055 * a.m, 0.035, -0.01]) : [-0.045 * a.m, 0.014, -0.004];
  return { node: n, pose, loc: (dx = 0, dy = 0, dz = 0) => a.at('o', space, v3(o.x + lift[0] + dx * a.m, o.y + lift[1] + dy, o.z + lift[2] + dz), f, palm) };
}
/** Free hand works the action: touch at t0, fully back at t1, let fly at t2. */
export function rackAction(a: Act, t0: number, t1: number, t2: number, under = false) {
  const g = actionGrip(a, under); if (!g) { a.sfx(t2, 'bolt_close'); return; } const n = g.node, slide = n === 'slide';
  // Lean the top of the gun toward the working hand.
  if (!under && a.size !== 'heavy') { const gt = a.tl.gun[a.main]; gt.keys = gt.keys.filter((k) => k.t < t0 - 0.12 || k.t > t2 + 0.02); a.gun(t0, work(a, 0.01, -0.025, -0.06), [0.2, 0.3, 0.32]); a.gun(t2 + 0.02, work(a, 0.01, -0.025, -0.06), [0.2, 0.28, 0.3]); }
  a.hand('o', t0, g.loc(0, 0, 0), g.pose); a.rig(n, t0, a.w.openness(n)); a.rig(n, t1, 1, 'outQuad'); a.hand('o', t1, g.loc(), g.pose); a.rig(n, t2, 1); a.rig(n, t2 + 0.045, 0, 'inQuad');
  a.sfx(t0 + 0.02, slide ? 'slide_back' : 'bolt_open'); a.sfx(t2 + 0.02, slide ? 'slide_release' : 'bolt_close'); a.bump(t1, [0, 0, 0.018], [0.04, 0, 0]); a.bump(t2 + 0.03, [0, 0.004, -0.024], [-0.05, 0, 0]);
  const x = a.w.throws.get(n)?.p ?? v3(0, 0, 0.05); a.hand('o', t2 + 0.001, { space: a.g, x: groupLoc(a, g.loc(), n, x) }, g.pose); const far = groupLoc(a, g.loc(-0.03, 0.03, 0.05), n, x); a.hand('o', t2 + 0.12, { space: a.g, x: far }, 'open', { ease: 'outQuad' });
}
/** Convert a frame on a rig node (displaced by `d`) into weapon space, so a hand can let go of it. */
function groupLoc(a: Act, l: Loc, n: RigNode, d: THREE.Vector3) { const r = a.w.rest.get(n)!; const x = new X().mul(r.x, l.x); x.p.add(d); return x; }
