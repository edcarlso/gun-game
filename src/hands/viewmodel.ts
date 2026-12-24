import * as THREE from 'three';
import type { AudioApi, BuiltGun, StanceId, ViewFrame, ViewModelApi } from '../core/types';
import { heft } from '../core/heft';
import { clamp, damp, lerp, Spring } from '../core/math';
import { Arm, lerpPose } from './arm';
import { GunInfo } from './gunInfo';
import { buildDraw, buildFlourish, buildRack } from './moves';
import { POSE_LEN, POSES, type Pose } from './poses';
import { buildReload } from './reloads';
import type { Stage } from './reloads/act';
import { AKIMBO, aimEase, aimPose, holdFor, restPose, STANCE_NAMES, stancesFor, tuck, type Hold } from './stances';
import type { Hand, Timeline } from './timeline';
import { handQ, rot, X } from './xf';

const SIDES: readonly Hand[] = ['right', 'left'];
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _x = new X(), _tw = new X(), _pv = new THREE.Vector3();
const wob = (t: number, a: number, b: number, c: number) => (Math.sin(t * a) + Math.sin(t * b + 1.3) * 0.6 + Math.sin(t * c + 2.1) * 0.4) / 2;

/** Everything belonging to one side: its gun (if any), its arm, and the springs that shake them. */
class Side {
  readonly arm: Arm; gun: BuiltGun | null = null; info: GunInfo | null = null; hold!: Hold;
  readonly rest = new X(); readonly aim = new X(); readonly home = new X(); readonly cur = new X(); readonly carry = new X(); carryK = 0; carryRate = 7;
  readonly hHome = new X(); readonly hCur = new X(); readonly hCarry = new X(); hCarryK = 0; readonly poseHome: Pose = new Float32Array(POSE_LEN); readonly poseCarry: Pose = new Float32Array(POSE_LEN);
  readonly pitch = new Spring(230, 17); readonly back = new Spring(250, 20); readonly roll = new Spring(170, 13); readonly side = new Spring(170, 14); pull = 0;
  constructor(readonly hand: Hand) { this.arm = new Arm(hand); this.arm.mesh.visible = false; }
  get m() { return this.hand === 'right' ? 1 : -1; }
}

export class ViewModel implements ViewModelApi {
  private size = 1; private pivot = new THREE.Vector3(); peek = false; shrink = 1;
  readonly object = new THREE.Group(); stance: StanceId = 'classic'; aim01 = 0;
  private readonly sides = { right: new Side('right'), left: new Side('left') };
  private tl: Timeline | null = null; private loaded: ((i: number) => void) | null = null; private done: (() => void) | null = null; private pending = new Set<number>();
  private aspect = 1.7; private kx = 1; private aimT = 0; private sprint = 0; private walk = 0; private bob = 0; private rattle = 0; private air = 0; private lastKick: Hand = 'right'; private grounded = true;
  private readonly lagX = new Spring(120, 16); private readonly lagY = new Spring(120, 16); private readonly drop = new Spring(140, 13);
  private readonly last: Record<string, string> = {}; private readonly stage: Stage; private fistK = 0;

  constructor(private audio: AudioApi) {
    this.object.name = 'viewmodel'; this.object.add(this.sides.right.arm.mesh, this.sides.left.arm.mesh); const self = this;
    this.stage = { arms: { right: this.sides.right.arm, left: this.sides.left.arm }, get kx() { return self.kx; }, get portrait() { return self.aspect < 1; }, get stance() { return self.stance; }, last: this.last, play: (n, o) => this.audio.play(n, o) };
  }

  get busy() { return !!this.tl && this.tl.kind !== 'rack'; }
  stancesFor(g: Pick<BuiltGun, 'size'>, akimbo: boolean) { return stancesFor(g, akimbo); }
  stanceName(s: StanceId) { return STANCE_NAMES[s]; }

  // ── guns ──
  private assign(s: Side, g: BuiltGun | null) {
    if (s.gun === g) return; if (s.gun && s.gun.root.parent === this.object) s.gun.root.removeFromParent();
    s.gun = g; s.info = null; if (g) { g.root.position.set(0, 0, 0); g.root.quaternion.identity(); g.root.scale.setScalar(1); this.object.add(g.root); g.weapons.forEach((w, i) => g.setAmmo(i, w.stats.magSize)); /* measured with its round in: an empty launcher hides it, and then no reload would know what to put where. Gunner sets the real count right after */ s.info = new GunInfo(g); }
  }
  equip(right: BuiltGun, left: BuiltGun | null, stance: StanceId) {
    this.drop_(); this.resetObject(); this.assign(this.sides.right, right); this.assign(this.sides.left, left); this.stance = this.legal(stance, left); this.layout(); this.aimT = 0;
    for (const h of SIDES) { const s = this.sides[h]; s.carryK = s.hCarryK = 0; s.pitch.reset(); s.back.reset(); s.roll.reset(); s.side.reset(); s.arm.mesh.visible = true; }
    this.weigh(); this.start(buildDraw(this.stage, this.infos(), this.stance)); if (this.tl) this.tl.rate /= this.load.draw;
  }
  setStance(s: StanceId, left: BuiltGun | null) {
    const next = this.legal(s, left); if (next === this.stance && left === this.sides.left.gun) return;
    this.cancel(); this.resetObject(); const was = this.sides.left.gun; this.hold(4.2); this.assign(this.sides.left, left); this.weigh(); this.stance = next; if (!this.sides.right.gun) return; this.layout();
    if (left && !was) { this.sides.left.carryK = 0; this.start(buildDraw(this.stage, [null, this.sides.left.info], next)); if (this.tl) this.tl.rate /= this.load.draw; } else { this.audio.play('whoosh', { gain: 0.35, pitch: 1.2 }); this.audio.play('twirl', { gain: 0.4, delay: 0.08 }); }
  }
  /** Akimbo without a second gun falls back to the plain stance. */
  private legal(s: StanceId, left: BuiltGun | null): StanceId { return AKIMBO.has(s) && !left ? 'classic' : s; }
  /** Everything in both hands counts. */ private weigh() { this.load = heft((this.sides.right.gun?.kg ?? 0) + (this.sides.left.gun?.kg ?? 0)); } private load = heft(0);
  private infos(): [GunInfo | null, GunInfo | null] { return [this.sides.right.info, this.sides.left.info]; }
  private layout() {
    const main = this.sides.right.gun; this.peek = !!main && !main.optics[0]?.overlay && main.weapons.filter((w) => !w.def.underslung).length > 1;
    this.kx = this.aspect < 1 ? clamp(0.36 + this.aspect * 0.4, 0.42, 0.76) : clamp(this.aspect / 1.6, 0.78, 1.1);
    for (const h of SIDES) {
      const s = this.sides[h], root = this.sides.right.gun; if (!root) continue; s.hold = holdFor(this.stance, (s.gun ?? root).size);
      if (s.info) { restPose(s.info, s.hold, h === 'left', this.aspect, s.rest, !!this.sides.left.gun); aimPose(s.info, this.stance, s.rest, h === 'left', this.aspect, s.aim); if (this.peek) s.aim.copy(s.rest); if (h === 'right') this.size = tuck(s.info, s.hold, s.rest, this.aspect, !!this.sides.left.gun, this.pivot); }
      const own = h === 'right' || !!s.gun, sh = (own ? s.hold.shoulder : s.hold.offShoulder) ?? [0.23, -0.3, 0.1], po = (own ? s.hold.pole : s.hold.offPole) ?? [0.55, -1, 0.15];
      s.arm.shoulder.set(Math.abs(sh[0]) * s.m * lerp(1, this.kx, 0.6), sh[1], sh[2]); s.arm.pole.set(Math.abs(po[0]) * s.m, po[1], po[2]);
    }
  }
  private resetObject() { this.object.position.set(0, 0, 0); this.object.quaternion.identity(); this.object.scale.setScalar(1); }
  /** Freeze what is on screen and melt into whatever comes next. */
  private hold(rate = 7) { for (const h of SIDES) { const s = this.sides[h]; s.carry.copy(s.cur); s.carryK = 1; s.carryRate = rate; s.hCarry.copy(s.hCur); s.poseCarry.set(s.arm.pose); s.hCarryK = 1; } }

  // ── timelines ──
  private start(tl: Timeline | null) {
    if (!tl) return; for (const p of tl.props) { this.object.add(p.o); p.o.visible = false; } for (const w of tl.touched) w.mw.busy = true; this.tl = tl.seal();
  }
  /** Remove the running timeline without firing callbacks. */
  private drop_() {
    const tl = this.tl; this.tl = null; this.loaded = this.done = null; this.pending.clear(); if (!tl) return;
    for (const p of tl.props) p.o.removeFromParent(); for (const w of tl.touched) { w.restore(); w.mw.busy = false; } for (const u of tl.undo) u();
  }
  cancel() { if (this.tl) { this.hold(); this.drop_(); } }
  private finish() {
    const l = this.loaded, d = this.done, rest = [...this.pending], clean = this.tl!.kind === 'draw'; if (!clean) this.hold(12); this.drop_(); if (l) for (const i of rest) l(i); d?.();
  }
  reload(weapons: number[], speed: number, loaded: (i: number) => void, done: () => void, tossed?: (i: number) => boolean) {
    const infos = this.infos(); if (!infos[0]) { weapons.forEach(loaded); done(); return ''; }
    if (this.tl) { this.hold(); this.drop_(); } this.resetObject(); this.pending = new Set(weapons); this.loaded = loaded; this.done = done;
    // Two hands throw at once but are one weapon: asked once, answered twice. A style that forgets to throw does it when the new one is in.
    const gone = new Map<number, boolean>(), toss = (i: number) => { let r = gone.get(i); if (r === undefined) gone.set(i, (r = tossed?.(i) ?? false)); return r; };
    const tl = buildReload(this.stage, infos, weapons, Math.max(0.2, speed), (i) => { if (!this.pending.delete(i)) return; if (infos[0]!.gun.weapons[i]?.stats.reloadType === 'fuel') toss(i); this.loaded?.(i); }); tl.tossed = toss; this.start(tl); return tl.name;
  }
  rack(kind: 'pump' | 'bolt' | 'lever', duration: number) {
    if (this.busy) return; if (this.tl) this.drop_(); this.start(buildRack(this.stage, this.infos(), kind, duration, this.lastKick));
  }
  flourish() { if (this.busy || !this.sides.right.info) return ''; if (this.tl) this.drop_(); this.resetObject(); const tl = buildFlourish(this.stage, this.infos()); this.start(tl); return tl.name; }

  // ── recoil ──
  kick(hand: Hand, strength: number) {
    const s = this.sides[hand]; if (!s.gun || !s.info) return; this.lastKick = hand; const f = s.hold.f, st = s.gun.weapons[0]!.stats, auto = st.auto ? clamp(240 / st.rpm, 0.16, 0.6) : 1;
    const k = Math.min(3.4, Math.max(0.12, strength) ** 0.62) * auto * (1 - this.aimT * 0.35), r = () => Math.random() - 0.5, heavy = 1 / (1 + s.gun.weight * 0.035);
    s.pitch.vel = clamp(s.pitch.vel + f.pitch * k * 3.6 * heavy, -11, 11); s.back.vel = Math.min(2.6, s.back.vel + f.back * k * 0.85); s.roll.vel = clamp(s.roll.vel + (f.roll * k * 1.9 + r() * k * 1.4) * s.m, -14, 14); s.side.vel = clamp(s.side.vel + r() * k * 1.6 + f.wobble * k * 1.1 * s.m, -7, 7);
    this.rattle = Math.min(1.25, this.rattle + (f.rattle * 0.5 + 0.05) * k * (auto < 1 ? 1.6 : 1)); s.pull = 1;
  }

  // ── per frame ──
  update(f: ViewFrame) {
    const R = this.sides.right; if (!R.gun || !R.info) return; const dt = Math.min(f.dt, 0.05), tl0 = this.tl;
    if (Math.abs(f.aspect - this.aspect) > 0.02) { this.aspect = f.aspect; this.resetObject(); this.layout(); }
    this.resetObject(); const heavy = clamp(R.gun.weight / 6), locked = this.busy;
    this.aimT = damp(this.aimT, f.aim && !locked ? 1 : 0, lerp(17, 10, heavy) / this.load.aim, dt); if (this.aimT > 0.999) this.aimT = 1; else if (this.aimT < 0.001) this.aimT = 0; this.aim01 = this.aimT; const E = aimEase(this.aimT);
    this.sprint = damp(this.sprint, f.sprint && !locked && !f.aim ? 1 : 0, 9, dt); this.bob = damp(this.bob, f.grounded ? f.speed01 : 0, 8, dt); this.walk += dt * lerp(7.5, 11.5, this.sprint) * (0.35 + 0.65 * f.speed01) * (f.speed01 > 0.02 ? 1 : 0);
    this.air = damp(this.air, f.grounded ? 0 : clamp(-f.velY * 0.02, -0.09, 0.07), 9, dt); if (f.grounded && !this.grounded) this.drop.kick(-0.85 - heavy * 0.5); this.grounded = f.grounded; this.drop.update(dt);
    const inv = dt > 0 ? 1 / dt : 0; this.lagX.target = clamp(f.lookDX * inv * 0.022, -0.16, 0.16) * (1 + heavy); this.lagY.target = clamp(f.lookDY * inv * 0.02, -0.13, 0.13) * (1 + heavy); this.lagX.update(dt); this.lagY.update(dt);
    this.rattle = Math.max(0, this.rattle * Math.exp(-7 * dt) - 0.02 * dt); const free = 1 - E * 0.86;

    if (this.tl) { this.tl.t += dt * this.tl.rate; this.tl.run(); }
    const tl = this.tl; // cues may cancel
    for (const h of SIDES) this.gunHome(this.sides[h], f.time, E, free, heavy, dt);
    if (tl) for (const r of tl.rig) r.w.setRig(r.n, r.v.at(tl.t), r.r ? r.r.at(tl.t) : undefined);
    for (const h of SIDES) this.placeHand(this.sides[h], tl, f, dt);
    if (tl) for (const p of tl.props) { const on = p.track.at(tl.t, R.home, _x); p.o.visible = on; if (on) _x.to(p.o); }
    this.shake(f, free);
    if (tl && tl === this.tl && tl.over && (tl0 === tl || tl.dur <= 0)) this.finish();
  }

  private gunHome(s: Side, time: number, E: number, free: number, heavy: number, dt: number) {
    if (!s.gun || !s.info) return; const m = s.m, h = s.home, F = s.hold.f, tl = this.tl; h.mix(s.rest, s.aim, E);
    // Sprint: pistols tip up by the shoulder, long guns swing across the chest.
    const sp = this.sprint * (this.stance === 'overhead' ? 0.3 : 1); if (sp > 0.001) { const pistol = s.gun.size === 'handgun', side = (this.stance === 'gangsta' || this.stance === 'gangsta_x2'), hand = side || pistol || AKIMBO.has(this.stance); h.p.x += (side && pistol ? 0.035 : hand ? 0.02 : -0.03) * m * sp * this.kx; h.p.y += (side ? -0.08 : hand ? -0.03 : -0.055) * sp; h.p.z += (hand ? 0.05 : 0.02) * sp; h.q.multiply(rot((side ? (pistol ? -0.05 : 0.12) : hand ? 0.55 : -0.3) * sp, (side ? (pistol ? -0.4 : -0.24) : hand ? 0.15 : 0.62) * m * sp, (hand ? 0.1 : 0.25) * m * sp, _q)); }
    // Look lag and swagger pivot about the grip.
    _q2.setFromEuler(_e.set(-this.lagY.value * 0.7 * free - this.air * 0.8, this.lagX.value * 0.8 * free, this.lagX.value * 0.5 * free, 'YXZ')); h.q.premultiply(_q2);
    h.p.x -= this.lagX.value * 0.09 * free; h.p.y += (this.lagY.value * 0.06 + this.air * 0.35 + this.drop.value * (0.5 + heavy)) * lerp(1, 0.35, E);
    if (F.wobble) { const w = F.wobble * free; h.q.multiply(rot(Math.sin(time * 1.9 + m) * 0.018 * w, 0, Math.sin(time * 1.35 + m * 0.7) * 0.05 * w, _q)); h.p.x += Math.sin(time * 1.35) * 0.004 * w; }
    // Recoil in the gun's own frame.
    const ek = lerp(1, 0.55, E), p = clamp(s.pitch.update(dt), -0.62, 0.62) * ek, b = clamp(s.back.update(dt), -0.05, 0.2), r = clamp(s.roll.update(dt), -0.5, 0.5) * ek, y = clamp(s.side.update(dt), -0.25, 0.25) * ek;
    h.q.multiply(rot(p, y * 0.5, r, _q)); h.p.add(_v.set(0, b * 0.12 * free, b).applyQuaternion(s.rest.q));
    s.carryK = Math.max(0, s.carryK - dt * s.carryRate);
    const root = s.gun.root, tr = tl?.gun[s.hand];
    if (tr && tr.at(tl!.t, h, s.cur)) this.bumps(s, tl!); else s.cur.copy(h);
    if (s.carryK > 0) s.cur.mix(s.cur, s.carry, s.carryK * s.carryK * (3 - 2 * s.carryK));
    s.cur.to(root); s.pull = Math.max(0, s.pull - dt * 9);
  }
  private bumps(s: Side, tl: Timeline) {
    for (const b of tl.bumps) { const d = (tl.t - b.t) / tl.rate; if (b.hand !== s.hand || d < 0 || d > 0.6) continue; const k = Math.exp(-9 * d) * Math.sin(b.hz * d) * 1.5; s.cur.p.addScaledVector(b.p, k); s.cur.q.multiply(rot(b.r.x * k, b.r.y * k, b.r.z * k, _q)); }
  }

  private placeHand(s: Side, tl: Timeline | null, f: ViewFrame, dt: number) {
    const own = s.info, arm = s.arm; const st = this.stance;
    if (own) {
      const g = own.grip(s.m, st === 'upside_down'); if (own.root === g.node) s.hHome.mul(s.cur, g.x); else s.hHome.mul(_x.world(g.node!), g.x);
      // Trigger finger: indexes along the frame at a run, squeezes on the shot.
      s.poseHome.set(g.pose); const o = st === 'upside_down' ? 12 : 0, out = this.sprint; if (out > 0.01 && !o) for (let i = 0; i < 4; i++) s.poseHome[i] = lerp(s.poseHome[i]!, POSES.index_out[i]!, out);
      const pull = Math.max(s.pull, f.firing ? 0.35 : 0); s.poseHome[o + 1]! += pull * 0.3; s.poseHome[o + 2]! += pull * 0.15;
      const tw = tl?.twirl[s.hand]; if (tw) { const a = tw.at(tl!.t) * Math.PI * 2; if (a) { _pv.copy(own.trigger); _tw.p.copy(_pv); _tw.q.copy(rot(a, 0, 0, _q)); _tw.p.sub(_pv.applyQuaternion(_q)); s.cur.mul(s.cur, _tw); s.cur.to(s.gun!.root); } }
    } else this.offHand(s, f, dt);
    const tr = tl?.hand[s.hand]; if (!tr || !tr.at(tl!.t, s.hHome, s.hCur, arm.pose, s.poseHome)) { s.hCur.copy(s.hHome); arm.pose.set(s.poseHome); }
    if (s.hCarryK > 0) { s.hCarryK = Math.max(0, s.hCarryK - dt * s.carryRate); const k = s.hCarryK * s.hCarryK * (3 - 2 * s.hCarryK); s.hCur.mix(s.hCur, s.hCarry, k); lerpPose(arm.pose, arm.pose, s.poseCarry, k); }
    arm.applyPose(); arm.place(s.hCur.p, s.hCur.q);
  }
  /** Where the free hand lives when it has no gun of its own. */
  private offHand(s: Side, f: ViewFrame, dt: number) {
    const main = this.sides.right, sup = main.info!.support(s.m, main.hold.support);
    if (sup) { s.hHome.mul(_x.world(sup.node!), sup.x); s.poseHome.set(sup.pose); return; }
    // One-handed stances: a fist that comes up and shakes while the trigger is down.
    const show = this.stance === 'commando' ? 1 : this.stance === 'gangsta' ? 0.25 : 0; this.fistK = damp(this.fistK, f.firing && show === 1 ? 1 : 0, 7, dt); const k = this.fistK, shake = k * 0.007;
    s.hHome.p.set((-0.235 - k * 0.0) * lerp(1, this.kx, 0.9), -0.44 + show * 0.13 + k * 0.05 + Math.sin(f.time * 1.7) * 0.004 + Math.sin(f.time * 61) * shake, -0.36 - k * 0.03 + Math.cos(f.time * 53) * shake);
    handQ(s.m, [0.35, 0.62, -0.6], [0.85, 0.1, 0.5], s.hHome.q); s.poseHome.set(POSES.fist);
  }

  /** Whole-body motion goes on the group, so hands, guns and loose parts all move together. */
  private shake(f: ViewFrame, free: number) {
    const o = this.object, b = this.bob * free, w = this.walk, r = this.rattle * lerp(1, 0.4, 1 - free), t = f.time, br = free;
    o.position.set(Math.sin(w) * 0.011 * b * this.kx + wob(t, 71, 97, 53) * 0.011 * r, -Math.abs(Math.cos(w)) * 0.012 * b + 0.006 * b + Math.sin(t * 1.55) * 0.0022 * br + wob(t, 83, 61, 109) * 0.011 * r, wob(t, 67, 101, 47) * 0.012 * r + this.sprint * Math.sin(w * 2) * 0.006);
    o.rotation.set(Math.sin(t * 1.55 + 0.6) * 0.0028 * br + Math.sin(w * 2) * 0.006 * b + wob(t, 77, 59, 113) * 0.016 * r, Math.sin(w) * 0.008 * b + Math.sin(t * 0.8) * 0.002 * br, Math.sin(w) * 0.016 * b * (1 + this.sprint) + wob(t, 63, 91, 37) * 0.022 * r);
    // Contraptions live tucked into the corner; aiming one tucks it further, unless its scope takes over the picture.
    const E = aimEase(this.aimT), k = (this.shrink = this.peek ? this.size * lerp(1, 0.8, E) : lerp(this.size, 1, E)); if (k < 1) { o.scale.setScalar(k); o.position.multiplyScalar(k).addScaledVector(this.pivot, 1 - k); }
  }
}
const _e = new THREE.Euler();
