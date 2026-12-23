import * as THREE from 'three';
import type { PlayOpts, RigNode, SfxName, StanceId } from '../../core/types';
import type { Arm } from '../arm';
import type { GunInfo, WInfo } from '../gunInfo';
import { POSES, type Pose, type PoseName } from '../poses';
import type { Ease, Hand, KeyOpts, PropTrack, Space, Timeline } from '../timeline';
import { handQ, rot, X } from '../xf';

export interface Stage { arms: Record<Hand, Arm>; readonly kx: number; readonly portrait: boolean; readonly stance: StanceId; /** Last style per category, to avoid repeats. */ last: Record<string, string>; play(n: SfxName, o?: PlayOpts): void }
export type P3 = readonly [number, number, number];
export interface Loc { space: Space; x: X }
/** 'm' = the hand holding this gun, 'o' = the other one. */
export type Who = 'm' | 'o';
const arr = (p: THREE.Vector3 | P3): P3 => (p instanceof THREE.Vector3 ? [p.x, p.y, p.z] : p);

/**
 * Choreography for one gun and two hands. Everything is authored for a gun in the right hand; the left gun mirrors
 * camera-space positions and all directions. Positions in a weapon's own space are physical and never mirrored.
 */
export class Act {
  readonly m: 1 | -1; readonly off: Hand; readonly g: THREE.Group;
  constructor(readonly tl: Timeline, readonly st: Stage, readonly gi: GunInfo, readonly main: Hand, readonly load: (i: number) => void, readonly w: WInfo = gi.w[0]!) {
    this.m = main === 'right' ? 1 : -1; this.off = main === 'right' ? 'left' : 'right'; this.g = w.group; tl.touched.add(w);
  }
  get size() { return this.gi.gun.size; }
  /** Same hands, another weapon bolted to the gun. */
  with(w: WInfo) { return new Act(this.tl, this.st, this.gi, this.main, this.load, w); }
  sideOf(h: Who): Hand { return h === 'm' ? this.main : this.off; }
  sign(h: Who) { return h === 'm' ? this.m : -this.m; }
  loaded(t: number) { const i = this.w.i; this.tl.cue(t, () => this.load(i)); }
  /** The empty tank goes, and takes its picture along if it really went. Otherwise the picture falls where `fling` sends it, and clatters. */
  tossed(t: number, old: PropTrack, land = 0.5) { const i = this.w.i; let gone = false; this.tl.cue(t, () => { gone = !!this.tl.tossed?.(i); if (gone) this.hide(old, t); }); this.tl.cue(t + land, () => { if (!gone) this.tl.play('clank', { gain: 0.7, pitch: 0.7 }); }); }
  sfx(t: number, n: SfxName, o?: PlayOpts) { this.tl.sfx(t, n, o); return this; }

  // ── gun ──
  /** Gun grip at a camera-space point: r = [pitch up, yaw left, roll (top leans left)]. */
  gun(t: number, p: P3, r: P3, o?: KeyOpts) {
    if (this.gi.gun.weapons.length > 6) return this.nudge(t, [0, 0, -0.03], [r[0] * 0.3, r[1] * 0.3, r[2] * 0.3], o); // a hedge of guns stays where it fits; bringing it to the face shows nothing but stock
    this.tl.gun[this.main].add(t, 'cam', this.camX(p, r), o); return this;
  }
  camX(p: P3, r: P3) { return new X([p[0] * this.m * this.st.kx, p[1] - (this.st.portrait ? 0.02 : 0), p[2] - (this.st.portrait ? 0.05 : 0)], rot(r[0], r[1] * this.m, r[2] * this.m)); }
  /** Offset from the live stance pose, in the gun's own frame. */
  nudge(t: number, p: P3, r: P3 = [0, 0, 0], o?: KeyOpts) { this.tl.gun[this.main].add(t, 'home', new X([p[0] * this.m, p[1], p[2]], rot(r[0], r[1] * this.m, r[2] * this.m)), o); return this; }
  gunHome(t: number, o?: KeyOpts) { this.tl.gun[this.main].add(t, 'home', new X(), o); return this; }
  /** Impact shudder. */
  bump(t: number, p: P3 = [0, 0.018, 0], r: P3 = [0, 0, 0], hz = 24) { this.tl.bumps.push({ t, hand: this.main, p: new THREE.Vector3(p[0] * this.m, p[1], p[2]), r: new THREE.Vector3(r[0], r[1] * this.m, r[2] * this.m), hz }); return this; }

  // ── hands ──
  /** Hand frame at a point in some object's space. */
  at(h: Who, space: THREE.Object3D, p: THREE.Vector3 | P3, fingers: P3, palm: P3): Loc { const m = this.m; return { space, x: new X(arr(p), handQ(this.sign(h), [fingers[0] * m, fingers[1], fingers[2]], [palm[0] * m, palm[1], palm[2]])) }; }
  cam(h: Who, p: P3, fingers: P3, palm: P3): Loc { const m = this.m; return { space: 'cam', x: new X([p[0] * m * this.st.kx, p[1], p[2]], handQ(this.sign(h), [fingers[0] * m, fingers[1], fingers[2]], [palm[0] * m, palm[1], palm[2]])) }; }
  hand(h: Who, t: number, l: Loc, pose: PoseName | Pose, o?: KeyOpts) { this.tl.hand[this.sideOf(h)].add(t, l.space, l.x, o, typeof pose === 'string' ? POSES[pose] : pose); return this; }
  handHome(h: Who, t: number, o?: KeyOpts) { this.tl.hand[this.sideOf(h)].add(t, 'home', new X(), o); return this; }
  /** Free hand drops below the frame, where the spare ammunition lives. */
  below(t: number, pose: PoseName = 'mag', o?: KeyOpts, x = -0.13) { return this.hand('o', t, this.cam('o', [x, -0.43, -0.3], [0.25, 0.75, -0.6], [0.9, 0, 0.2]), pose, o); }

  // ── moving parts ──
  rig(n: RigNode, t: number, v: number, e: Ease = 'inOut') { if (this.w.has(n)) this.tl.scalar(this.w, n).v.add(t, v, e); return this; }
  show(n: RigNode, t: number, on: boolean) { this.tl.cue(t, () => this.w.show(n, on)); return this; }

  // ── loose objects ──
  prop(o: THREE.Object3D) { return this.tl.prop(o); }
  put(p: PropTrack, t: number, l: Loc, o?: KeyOpts) { return p.track.add(t, l.space, l.x, o); }
  /** Prop rides in a hand. `x` is the prop's transform in hand space (origin = what the palm holds). */
  inHand(p: PropTrack, t: number, h: Who, x = new X(), o?: KeyOpts) { return p.track.add(t, this.st.arms[this.sideOf(h)].hand, x, o); }
  hide(p: PropTrack, t: number) { p.track.add(t, 'cam', new X()).hide = true; }
  /** Let go: velocity and spin in camera space, mirrored for the left gun. */
  fling(p: PropTrack, t: number, l: Loc, v: P3, spin: P3 = [4, 2, 3]) { const k = this.put(p, t, l); k.vel = new THREE.Vector3(v[0] * this.m, v[1], v[2]); k.spin = new THREE.Vector3(spin[0], spin[1] * this.m, spin[2] * this.m); return k; }
}
/** Prop pose in hand space, from hand and prop poses in one shared space. */
export const held = (hand: X, prop: X) => { const i = hand.clone().invert(); return new X().mul(i, prop); };
/** Orientation with -Z along `d`. */
export function along(d: P3, up: P3 = [0, 1, 0]) { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), new THREE.Vector3(...d), new THREE.Vector3(...up)); return new THREE.Quaternion().setFromRotationMatrix(m); }
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
