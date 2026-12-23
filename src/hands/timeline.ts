import * as THREE from 'three';
import type { PlayOpts, RigNode, SfxName } from '../core/types';
import { ease, lerp } from '../core/math';
import type { WInfo } from './gunInfo';
import type { Pose } from './poses';
import { X } from './xf';

export type Ease = keyof typeof ease;
/** What a key's transform is relative to. 'home' is wherever the live stance wants the thing to be. */
export type Space = THREE.Object3D | 'home' | 'cam';
export type Hand = 'right' | 'left';
export interface KeyOpts {
  ease?: Ease;
  /** Extra height at the middle of the move into this key. */
  arc?: number;
  /** Whole turns added while moving into this key, about `axis` in the key's local frame, through `piv`. */
  turns?: number; axis?: readonly [number, number, number]; piv?: THREE.Vector3;
}
export interface Key extends KeyOpts {
  t: number; space: Space; x: X; pose?: Pose;
  /** From this key on: ballistic flight. */
  vel?: THREE.Vector3; spin?: THREE.Vector3; hide?: boolean;
}
const AX = new THREE.Vector3(1, 0, 0);
const _a = new X(), _b = new X(), _s = new X(), _q = new THREE.Quaternion(), _ax = new THREE.Vector3(), _v = new THREE.Vector3(), GRAVITY = -7.5;

const resolve = (k: Key, home: X, out: X) => (k.space === 'cam' ? out.copy(k.x) : out.mul(k.space === 'home' ? home : _s.world(k.space), k.x));

/** Keyframed transform (plus optional finger pose). Keys may each live in a different space. */
export class Track {
  keys: Key[] = [];
  add(t: number, space: Space, x: X, o: KeyOpts = {}, pose?: Pose): Key {
    const k: Key = { ...o, t, space, x, pose }; let i = this.keys.length; while (i > 0 && this.keys[i - 1]!.t > t) i--; this.keys.splice(i, 0, k); return k;
  }
  /** Evaluate. Returns false when hidden or not started. `homePose` stands in for keys without a pose. */
  at(t: number, home: X, out: X, pose?: Pose, homePose?: Pose): boolean {
    const ks = this.keys; if (!ks.length || t < ks[0]!.t) return false; let i = ks.length - 1; while (i > 0 && ks[i]!.t > t) i--;
    const a = ks[i]!, b = ks[i + 1]; if (a.hide) return false;
    if (a.vel) {
      if (a.space !== 'cam') { resolve(a, home, _a); a.x = _a.clone(); a.space = 'cam'; } // latch the launch pose
      const d = t - a.t; out.copy(a.x); out.p.addScaledVector(a.vel, d); out.p.y += 0.5 * GRAVITY * d * d;
      if (a.spin) { const w = a.spin.length(); if (w > 0) out.q.premultiply(_q.setFromAxisAngle(_ax.copy(a.spin).divideScalar(w), w * d)); } return true;
    }
    const pa = a.pose ?? homePose; if (!b || b.hide) { resolve(a, home, out); if (pose && pa) pose.set(pa); return true; }
    const u = (t - a.t) / Math.max(1e-4, b.t - a.t), e = ease[b.ease ?? 'inOut'](u); resolve(a, home, _a); resolve(b, home, _b); out.mix(_a, _b, e);
    if (b.arc) out.p.y += b.arc * 4 * u * (1 - u);
    if (b.turns) { _q.setFromAxisAngle(b.axis ? _ax.set(...(b.axis as [number, number, number])) : AX, b.turns * Math.PI * 2 * u); if (b.piv) { _v.copy(b.piv).applyQuaternion(out.q); out.p.add(_v); } out.q.multiply(_q); if (b.piv) out.p.sub(_v.copy(b.piv).applyQuaternion(out.q)); }
    const pb = b.pose ?? homePose; if (pose && pa && pb) { const pe = Math.min(1, u * 1.3); for (let k = 0; k < pose.length; k++) pose[k] = lerp(pa[k]!, pb[k]!, pe); }
    return true;
  }
}
export class Scalar {
  keys: { t: number; v: number; ease: Ease }[] = [];
  add(t: number, v: number, e: Ease = 'inOut') { let i = this.keys.length; while (i > 0 && this.keys[i - 1]!.t > t) i--; this.keys.splice(i, 0, { t, v, ease: e }); return this; }
  at(t: number) { const k = this.keys; if (!k.length) return 0; let i = k.length - 1; while (i > 0 && k[i]!.t > t) i--; const a = k[i]!, b = k[i + 1]; return !b || t <= a.t ? a.v : lerp(a.v, b.v, ease[b.ease]((t - a.t) / Math.max(1e-4, b.t - a.t))); }
}
export interface RigTrack { w: WInfo; n: RigNode; v: Scalar; /** Rotation part when it leads the slide, as on a turn-bolt. */ r?: Scalar }
export interface PropTrack { o: THREE.Object3D; track: Track }
/** A decaying shove on a gun: impacts, recoil of a slammed magazine. */
export interface Bump { t: number; p: THREE.Vector3; r: THREE.Vector3; hz: number; hand: Hand }

export type TlKind = 'reload' | 'draw' | 'flourish' | 'rack';
export class Timeline {
  t = 0; dur = 1; rate = 1; name = '';
  gun: Record<Hand, Track> = { right: new Track(), left: new Track() }; hand: Record<Hand, Track> = { right: new Track(), left: new Track() };
  /** Turns about the trigger finger, per gun. The holding hand stays put. */
  twirl: Record<Hand, Scalar | null> = { right: null, left: null };
  rig: RigTrack[] = []; props: PropTrack[] = []; bumps: Bump[] = []; readonly touched = new Set<WInfo>();
  /** An empty fuel tank has left the hand: weapon index in, true if it is out in the world now. Asked once per weapon, see ViewModel. */ tossed: ((i: number) => boolean) | null = null;
  /** Run when the timeline ends for any reason. */
  readonly undo: (() => void)[] = [];
  private cues: { t: number; fn: () => void }[] = []; private next = 0;
  constructor(readonly kind: TlKind, readonly play: (n: SfxName, o?: PlayOpts) => void) {}
  cue(t: number, fn: () => void) { this.cues.push({ t, fn }); }
  sfx(t: number, n: SfxName, o?: PlayOpts) { this.cue(t, () => this.play(n, o)); }
  scalar(w: WInfo, n: RigNode) { let r = this.rig.find((x) => x.w === w && x.n === n); if (!r) { r = { w, n, v: new Scalar() }; this.rig.push(r); this.touched.add(w); r.v.add(0, w.openness(n)); } return r; }
  prop(o: THREE.Object3D) { const p: PropTrack = { o, track: new Track() }; o.visible = false; this.props.push(p); return p; }
  seal() { this.cues.sort((a, b) => a.t - b.t); return this; }
  run() { while (this.next < this.cues.length && this.cues[this.next]!.t <= this.t) this.cues[this.next++]!.fn(); }
  get over() { return this.t >= this.dur; }
}
