import { knell, type Bell } from '../props/steel';
import * as THREE from 'three';
import type { Engine } from '../core/engine';
import type { AltKind, AudioApi, BuiltGun, FireGroup, FxApi, HitInfo, LoopHandle, MountedWeapon, ViewModelApi, WeaponStats } from '../core/types';
import { altOf, JET } from '../core/jet';
import { clamp, damp, DEG, rand } from '../core/math';
import { carries, GLORY } from '../guns/perks';
import type { Debris, PropImpl, RayHit, World } from './world';
import type { Player } from './player';
import type { Projectiles } from './projectiles';
import { Beats, SCENERY, type Beat } from './tally';

/** How far the small shot carries, and where its rays write. */
const DUST = 14, /** What it does to what grows. */ HUSK = { damage: 0 }, /** What a round comes off. */ HARD: ReadonlySet<string> = new Set(['metal', 'concrete', 'ceramic', 'gold']), SPECK: RayHit = { point: new THREE.Vector3(), normal: new THREE.Vector3(), dist: 0, surf: null!, body: null };

/** A sign, for the books: a round on one is a hit like on any other scenery that breaks. */
interface Slot { hand: 'right' | 'left'; gun: BuiltGun; i: number; mw: MountedWeapon; ammo: number; cd: number; spin: number; burst: number; dry: number; key: string; under: boolean; /** Seconds it has been empty. */ out: number; /** Old Glory is on it. */ usa: boolean; /** Flamethrower only. Rounds owed for globs that cost more than one, how far it is held above the crosshair, and whether it is running. */ owed: number; rise: number; on: '' | 'lit' | 'wet' }
/** One glob: on fire or not, how many plain ones it stands for, how late in this frame it leaves, how many degrees off the crosshair this nozzle points. */
interface Squirt { lit: boolean; load: number; wait: number; fan: number; noz: number }
export interface GunnerHooks { hit(kill: boolean): void; shot(): void }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

/** More rounds a minute than this, all barrels together, and it is spraying: soft spots then want the crosshair on them, not just a stray round. One gun with one shot per pull never is. */
const SPRAY = 300;
/** More damage a second than this, all barrels together, and it is a hose: every minigun and everything built like one. World then wants him to hold it on a soft spot for a moment, and what plate stops neither shoves nor stuns. */
const HOSE = 1200;
/** One gun fired one pull at a time, and no more than this in the pull: plate lets it be. That is everything up to a hunting rifle; an elephant gun has to aim like the rest. */
const PLAIN = 350, /** Nor with one gun whose rounds are no bigger than a pistol's, however many there are: an Uzi. */ SMALL = 20;
/** The jet goes where he points up to here, and further out less and less: from the second one on he has to lob it. Metres. */
const POINT = 12, LOB = 20, /** Between bolted-on nozzles, degrees: a wall, not a thicker rope. */ FAN = 4;
/** The empty tank: thrown this fast, forward and up, with less than this in it, and so many at once. Anything fuller only gets put down. */
const THROW = 11, LOFT = 4, EMPTY = 0.25, TANKS = 2;
/** Something heavy stops climbing here, radians. */
const CEILING = 0.12;

/** One shot and it is a stick. Those are never left empty for long: */ const few = (w: { magSize: number; projectile: string }) => w.magSize <= 2 || w.projectile === 'nukelet' /* nor is anything else with an atom in it */;
/** this many seconds at most, whatever else he is doing. Put away counts. */ const patience = (w: { reloadTime: number }) => w.reloadTime + 1.5;
/** Fires every weapon in the current contraption. Yes, all of them. */
export class Gunner {
  slots: Slot[] = []; group: FireGroup = 'all'; heat = 0; reloading = false;
  private prev = false; private prevAlt = false; private spinLoop: LoopHandle | null = null; private flameLoop: LoopHandle | null = null; private brrtLoop: LoopHandle | null = null; private turn: 'right' | 'left' = 'right'; private reloadToken = 0; private idle = 0; private spent = 0;
  /** Rounds left in guns that are put away. Swapping is not a reload. */
  private stash = new Map<string, { ammo: number; at: number }>(); /** Seconds he has been at it. */ private clock = 0; /** What ALT does on this build. */ private alt: AltKind | undefined; private wetLoop: LoopHandle | null = null; private at: { w: World; pl: Player; proj: Projectiles } | null = null; private tanks = 0; /** Guns whose tank is gone and whose new one is not in yet: put away halfway, there is nothing left to throw. */ private readonly bare = new Set<string>(); private shotHit = 0; /** Shots under the flag, which decides whose turn it is. */ private stripe = 0;
  /** How well he is doing with it. */ readonly beats = new Beats(); /** Times the upward kick of the camera: core/heft.ts, set by Game with the gun. */ heft = 1; private spraying = false; private hosing = false; private plain = false;
  constructor(private e: Engine, private fx: FxApi, private audio: AudioApi, private vm: ViewModelApi, private hooks: GunnerHooks) {}

  setGuns(right: BuiltGun, left: BuiltGun | null) {
    this.stopLoops(); this.reloading = false; this.reloadToken++; this.idle = this.spent = 0; for (const s of this.slots) this.stash.set(s.key, { ammo: s.ammo, at: this.clock });
    this.slots = (left ? [['right', right], ['left', left]] as const : [['right', right]] as const).flatMap(([hand, gun]) => gun.weapons.map((mw, i): Slot => {
      const key = `${gun.build.id}|${hand}|${mw.path}|${mw.def.id}`, had = this.stash.get(key), ammo = !had || (few(mw.stats) && this.clock - had.at > patience(mw.stats)) ? mw.stats.magSize : Math.min(had.ammo, mw.stats.magSize);
      gun.setAmmo(i, ammo); gun.setSpin(i, 0); return { hand, gun, i, mw, ammo, cd: 0, spin: 0, burst: 0, dry: 0, key, under: i > 0 && !!mw.def.underslung, usa: carries(gun.build.tree, 'flag_usa'), owed: 0, rise: 0, on: '', out: 0 };
    }));
    this.alt = altOf(right.weapons.map((m) => m.def)); if (!this.mounted) this.group = 'all';
  }
  /** The world is going: do not hold on to it. */ leave() { this.stopLoops(); this.at = null; }
  /** Full magazines everywhere, for the start of a run. Call before setGuns. */
  refill() { this.slots = []; this.stash.clear(); this.bare.clear(); this.turn = 'right'; }
  /** Is there anything besides the main gun that the main trigger can fire? */
  private get mounted() { return this.slots.some((s) => s.i > 0 && !s.under); }
  private active(s: Slot) { return !s.under && (this.group === 'all' || (this.group === 'main' ? s.i === 0 : s.i > 0)); }
  cycleGroup() { if (this.mounted) this.group = this.group === 'all' ? 'main' : this.group === 'main' ? 'mounted' : 'all'; return this.group; }

  reload(only?: number | ReadonlySet<number>) {
    if (this.reloading || !this.slots.length) return;
    const need = [...new Set(this.slots.filter((s) => (only === undefined || (typeof only === 'number' ? s.i === only : only.has(s.i))) && s.ammo < s.mw.stats.magSize).map((s) => s.i))].sort((a, b) => a - b); if (!need.length) return;
    this.reloading = true; this.tanks = 0; const token = ++this.reloadToken; this.stopLoops();
    const full = (i: number) => {
      if (token !== this.reloadToken) return;
      for (const s of this.slots) if (s.i === i) { s.ammo = s.mw.stats.magSize; s.gun.setAmmo(i, s.ammo); s.dry = 0; this.bare.delete(s.key); }
    };
    try { this.vm.reload(need, 1, full, () => { if (token === this.reloadToken) this.reloading = false; }, (i) => token === this.reloadToken && this.toss(i)); } catch (e) { console.error(e); this.vm.cancel(); need.forEach(full); this.reloading = false; } // no picture is no reason to stand there with an empty gun
  }
  /** He has let go of an empty fuel tank. True: it is a bomb now, and out there. */
  private toss(i: number) {
    const a = this.at; let gone = false; if (!a) return false; const cam = this.e.camera, d = cam.getWorldDirection(new THREE.Vector3());
    for (const s of this.slots) if (s.i === i && s.mw.stats.projectile === 'flame' && this.tanks < TANKS && s.ammo < s.mw.stats.magSize * EMPTY && !this.bare.has(s.key)) {
      const side = _a.set(-d.z, 0, d.x).normalize().multiplyScalar(s.hand === 'left' ? -0.3 : 0.3), from = cam.position.clone().add(side).addScaledVector(d, 0.5); from.y -= 0.15; const way = _b.copy(from).sub(cam.position), l = way.length(); if (a.w.raycast(cam.position, way.divideScalar(l), l + 0.1)) from.copy(cam.position);
      this.lend(a.w); a.proj.add('tank', from, d.clone().multiplyScalar(THROW).add(_a.set(0, LOFT, 0)), undefined, 0, true); this.tanks++; gone = true; this.bare.add(s.key); s.ammo = 0; s.owed = 0;
    }
    this.audio.play(gone ? 'whoosh' : 'clank', { gain: 0.5, pitch: gone ? 0.8 : 1.1 }); return gone;
  }
  /** Fuel does the hitting, Gunner keeps the books. */
  private lend(w: World) { const f = w.fuel; f.quality = this.e.quality; f.beats = this.beats; f.onHit = this.hooks.hit; return f; }

  update(dt: number, fire: boolean, alt: boolean, autoFire: boolean, w: World, pl: Player, proj: Projectiles, aim01: number) {
    const fireEdge = fire && !this.prev, altEdge = alt && !this.prevAlt; this.clock += dt; this.prev = fire; this.prevAlt = alt; this.heat = Math.max(0, this.heat - dt * 2.2); let anySpin = 0, flaming = false, hissing = false, brrt = false; this.at = { w, pl, proj };
    const pair = this.slots.some((s) => s.hand === 'left'), empty = this.slots.every((s) => !this.active(s) || s.ammo <= 0);
    { let n = 0, rpm = 0, pull = 0, dps = 0, auto = false; for (const s of this.slots) if (this.active(s) && s.ammo > 0) { const x = s.mw.stats; n++; rpm += x.rpm; pull += x.damage * x.pellets; dps += (x.damage * x.pellets * x.rpm) / 60; auto ||= x.auto; } this.spraying = rpm > SPRAY && (n > 1 || auto); this.hosing = this.spraying && dps > HOSE; this.plain = n === 1 && pull <= (auto ? SMALL : PLAIN); }
    // All jets share one supply of globs. Past two guns each glob stands for more than one, and costs as much.
    const wetting = alt && this.alt === 'wet'; let jets = 0, share = 1, noz = 0; for (const s of this.slots) if (s.mw.stats.projectile === 'flame' && s.ammo > 0 && ((fire && this.active(s)) || wetting)) jets += s.mw.stats.rpm / 60; if (jets) share = Math.max(1, jets / this.lend(w).most);
    for (const s of this.slots) {
      const st = s.mw.stats; s.cd -= dt; const jet = st.projectile === 'flame', wet = jet && wetting && !(fire && this.active(s)), under = s.under || wet /* ALT is what fires it */, edge = under ? altEdge : fireEdge, want = (under ? alt : fire && this.active(s)) && !this.reloading && !this.vm.busy; if (jet && s.on && (!want || s.ammo <= 0)) { this.audio.play('flame_stop', { gain: s.on === 'lit' ? 0.7 : 0.45 }); s.on = ''; }
      if (st.spinup) { s.spin = clamp(s.spin + (want && s.ammo > 0 ? dt / st.spinup : -dt * 0.8)); s.gun.setSpin(s.i, s.spin); anySpin = Math.max(anySpin, s.spin); }
      if (!want) { s.burst = 0; s.dry = 0; continue; }
      if (s.ammo <= 0) {
        // A dry passenger stays quiet while the others still have something to say.
        s.dry += dt; if (!under && !empty) continue;
        if (edge) this.audio.play('dry_fire', { gain: 0.7 }); if (edge || s.dry > 0.35) { this.reload(under ? s.i : undefined); break; } continue;
      }
      const root = s.i === 0 || under;
      if (st.spinup && s.spin < 0.95) continue;
      if (jet) { const k = noz++, now = wet ? 'wet' : 'lit'; if (wet) hissing = true; else flaming = true; if (s.on !== now) { if (now === 'lit' && k < 2) this.audio.play('flame_start', { gain: 0.8, pitch: rand(0.95, 1.05) }); s.on = now; s.rise = -1; if (k) s.cd = Math.max(s.cd, ((60 / st.rpm) * share * (k % 4)) / 4); /* one after the other, not in volleys */ } this.pour(s, w, pl, proj, aim01, dt, { lit: !wet, load: share, wait: 0, fan: k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * FAN : 0, noz: this.slots.indexOf(s) }); continue; }
      if (st.sound === 'gau8') brrt = true;
      const holdFires = st.auto || !root || autoFire, trigger = holdFires || edge || s.burst > 0;
      if (!trigger || s.cd > 0) continue;
      // Dual wield alternates hands for semi-autos, tapped or held; full autos take turns when tapped and run half a beat apart when held.
      if (pair && s.i === 0) {
        const other = this.slots.find((x) => x.i === 0 && x.hand !== s.hand)!;
        if (st.auto ? edge : s.burst <= 0) { if (this.turn !== s.hand && other.ammo > 0 && !(st.auto && other.cd > 0)) continue; this.turn = other.hand; other.cd = Math.max(other.cd, 30 / st.rpm); }
      }
      if (st.burst && s.burst <= 0) s.burst = st.burst;
      const gap = 60 / st.rpm; let n = 0;
      do { this.shoot(s, w, pl, proj, aim01); s.ammo--; s.cd = Math.max(s.cd, -dt) + gap; n++; } while (s.cd <= 0 && s.ammo > 0 && n < 4 && holdFires);
      if (st.burst && --s.burst <= 0) s.cd += 0.22;
      s.gun.setAmmo(s.i, s.ammo);
    }
    // Everything empty and the finger off: get on with it. Never while something is still firing.
    const free = !this.reloading && !this.vm.busy, calm = free && !fire && !alt;
    this.idle = empty && calm ? this.idle + dt : 0; if (this.idle > 0.45) { this.idle = 0; this.reload(); }
    // One of several has run dry, whichever: seen to between bursts, however much the others have left. Nobody should empty a minigun to reload one nuke.
    this.spent = !empty && free && this.slots.some((s) => s.ammo <= 0) ? this.spent + dt * (fire || alt ? 0.25 : 1) : 0;
    if (this.spent > 0.8 && calm) { this.spent = 0; this.reload(new Set(this.slots.filter((s) => s.ammo <= 0).map((s) => s.i))); }
    // And if there never is a between: what holds a shot or two gets its next one anyway, from whichever hand is not busy.
    for (const s of this.slots) { s.out = s.ammo > 0 ? 0 : s.out + dt; if (s.out > patience(s.mw.stats) && few(s.mw.stats) && free && !this.reloading) { s.ammo = s.mw.stats.magSize; s.gun.setAmmo(s.i, s.ammo); s.dry = s.out = 0; this.audio.play('rocket_in', { gain: 0.6 }); } }
    if (anySpin > 0.03) { this.spinLoop ??= this.audio.loop('minigun_spin', { gain: 0.6 }); this.spinLoop.set({ pitch: 0.4 + anySpin * 0.8, gain: anySpin * 0.6 }); } else if (this.spinLoop) { this.spinLoop.stop(); this.spinLoop = null; }
    if (brrt) this.brrtLoop ??= this.audio.loop('gau8', { gain: 1 }); else if (this.brrtLoop) { this.brrtLoop.stop(); this.brrtLoop = null; }
    if (flaming) this.flameLoop ??= this.audio.loop('flame', { gain: 0.9 }); else if (this.flameLoop) { this.flameLoop.stop(); this.flameLoop = null; }
    if (hissing) this.wetLoop ??= this.audio.loop('fuel_wet', { gain: 0.7 }); else if (this.wetLoop) { this.wetLoop.stop(); this.wetLoop = null; }
  }
  /** One frame of one nozzle. Its own clock, so that a slow phone gets the same rope. */
  private pour(s: Slot, w: World, pl: Player, proj: Projectiles, aim01: number, dt: number, q: Squirt) {
    const st = s.mw.stats, gap = (60 / st.rpm) * q.load, mz = s.mw.built.muzzles?.[0] ?? s.mw.group; mz.updateWorldMatrix(true, false); mz.getWorldPosition(_m); this.fx.nozzle(_m, _n.set(0, 0, -1).applyQuaternion(mz.getWorldQuaternion(_q)), q.lit); w.fuel.hold(q.noz, this.e.viewToWorld(_m));
    s.cd = Math.max(s.cd, -dt); for (let n = 0; s.cd <= 0 && s.ammo > 0 && n < 4; n++) { q.wait = clamp(dt + s.cd, 0, dt); this.shoot(s, w, pl, proj, aim01, q); s.owed += q.load; const k = Math.floor(s.owed + 1e-6); s.owed -= k; s.ammo = Math.max(0, s.ammo - k); s.cd += gap; } s.gun.setAmmo(s.i, s.ammo);
  }

  private shoot(s: Slot, w: World, pl: Player, proj: Projectiles, aim01: number, jet?: Squirt) {
    const st = s.mw.stats, cam = this.e.camera, muzzles = s.mw.built.muzzles ?? [], mz = muzzles.length ? muzzles[Math.abs(st.magSize - s.ammo) % muzzles.length]! : s.mw.group;
    mz.updateWorldMatrix(true, false);
    const mv = mz.getWorldPosition(new THREE.Vector3()), mdir = new THREE.Vector3(0, 0, -1).applyQuaternion(mz.getWorldQuaternion(_q)), from = this.e.viewToWorld(mv.clone());
    if (!jet) this.audio.gun(st.sound, { suppressed: s.mw.suppressed, loudness: s.mw.loudness, pitch: rand(0.95, 1.05), gain: s.i ? 0.8 : 1 });
    if (!jet) { const c = s.usa ? GLORY[++this.stripe % 3]! : 0; this.fx.muzzleFlash(mv, mdir, st.flash * (st.glow === undefined ? 1 : 0.4) /* or one would see nothing of what comes out */ * this.vm.shrink * (st.auto ? 1 - 0.5 * aim01 : 1) /* what he is aiming at is behind it */, c || (st.glow ?? 0xffc46b), 'view', s.usa ? GLORY : undefined); this.fx.light(from, c || (st.glow ?? 0xffb060), 3 * st.flash, 9 + st.flash * 3, 0.06); }
    if (st.projectile === 'rocket' || st.projectile === 'nuke') { const back = from.clone().addScaledVector(cam.getWorldDirection(_a), -1.6); for (let k = 0; k < 6; k++) this.fx.smoke(back, _b.copy(_a).multiplyScalar(-rand(3, 8)).add({ x: rand(-1, 1), y: rand(-0.5, 1), z: rand(-1, 1) } as THREE.Vector3), rand(0.4, 0.9), 0xcccccc, 0.9); }
    if (st.casing !== 'none' && s.mw.built.ejector) {
      const ej = s.mw.built.ejector; ej.updateWorldMatrix(true, false); const p = this.e.viewToWorld(ej.getWorldPosition(new THREE.Vector3()));
      const v = this.e.viewDirToWorld(new THREE.Vector3(1, 0, 0).applyQuaternion(ej.getWorldQuaternion(_q))).multiplyScalar(rand(1.6, 3)); v.y += rand(1.2, 2.4); v.x += pl.vel.x; v.z += pl.vel.z; this.fx.casing(p, v, st.casing);
    }
    s.gun.cycle(s.i); const rk = st.recoil; this.vm.kick(s.hand, rk * (this.slots.length > 2 ? 1.6 / this.slots.length : 1));
    if (s.i === 0 && !st.auto && s.ammo > 1) { const t = Math.min(0.75, (60 / st.rpm) * 0.85); if (st.reloadType === 'bolt') this.vm.rack('bolt', t); else if (st.reloadType === 'shells') this.vm.rack('pump', t); else if (st.reloadType === 'lever') this.vm.rack('lever', t); }
    const soft = clamp(1 / Math.sqrt(1 + this.slots.length * 0.25), 0.3, 1);
    // Automatics climb per second, not per round, or 3900 rpm would aim at the moon.
    const climb = st.auto ? Math.min(1, 420 / st.rpm) : 1;
    pl.recoilPitch.kick(clamp(rk, 0.1, 6) * 0.16 * soft * climb * (this.heft <= 1 ? 1 : pl.recoilPitch.value > CEILING ? 0 : this.heft)); pl.recoilYaw.kick(rand(-1, 1) * clamp(rk, 0.1, 6) * 0.06 * soft); pl.trauma = Math.min(1.1, pl.trauma + clamp(rk * 0.07, 0.02, 0.5) * soft);
    // Big bores shove the shooter backwards.
    if (rk > 4) pl.shove(Math.min(3.5, (rk - 3) * (st.auto ? 0.12 : 0.9)));
    this.heat = Math.min(1, this.heat + 0.05 + rk * 0.03); this.hooks.shot();

    const spread = this.cone(st.spread, aim01), pat = rand(Math.PI * 2);
    this.shotHit = 0; this.singed.clear(); const beat = this.beats.shot(w.time, s.mw.def.id, s.gun.weapons.length), aim = this.spraying && !s.under ? { from: cam.position.clone(), dir: this.magnet?.clone() ?? pl.aimed(new THREE.Vector3()), hose: this.hosing } : undefined;
    for (let k = 0; k < st.pellets; k++) {
      const d = this.spreadDir(cam, spread, st.pellets > 1 ? k : -1, st.pellets, pat); if (jet) { this.squirt(from, d, s, w, beat, aim, jet); continue; }
      if (st.projectile === 'bullet') this.hitscan(from, d, s, w, k, beat, aim);
      else {
        // Aim projectiles at whatever the crosshair is on, launched from the real muzzle.
        const h = w.raycast(cam.position, d, 120), target = h ? h.point : cam.position.clone().addScaledVector(d, 80), start = from.clone();
        const block = w.raycast(cam.position, _a.copy(start).sub(cam.position).normalize(), cam.position.distanceTo(start)); if (block) start.copy(cam.position).addScaledVector(d, 0.2);
        const v = target.sub(start); if (v.dot(d) < 0.5) v.copy(d); v.normalize().multiplyScalar(st.speed ?? 30);
        if (st.projectile === 'grenade') v.y += (st.speed ?? 20) * 0.07; else if (st.projectile === 'nukelet') v.y += (2.5 * Math.min(h?.dist ?? 45, 45)) / (st.speed ?? 30); // as much as it falls on the way there
        proj.add(st.projectile, start, v, st.splash, st.damage, true, beat, aim);
      }
    }
    if (st.pellets > 1 && st.projectile === 'bullet') this.dust(cam, spread, s, w, beat, aim);
    if (this.shotHit) this.hooks.hit(this.shotHit > 1);
  }
  private squirt(from: THREE.Vector3, d: THREE.Vector3, s: Slot, w: World, beat: Beat | null, aim: HitInfo['aim'], q: Squirt) {
    const st = s.mw.stats, cam = this.e.camera.position; if (q.fan) d.applyAxisAngle(UP, q.fan * DEG); const h = w.raycast(cam, d, 120), far = h?.dist ?? 80, to = d.clone().multiplyScalar(far).add(cam), l = _b.copy(from).sub(cam).length(); if (w.raycast(cam, _b.divideScalar(l), l)) from.copy(cam).addScaledVector(d, 0.2);
    const v = to.sub(from); if (v.dot(d) < 0.5) v.copy(d); const run = v.length(), speed = st.speed ?? JET.speed, t = (run / speed) * (1 + (JET.drag * run) / speed / 2), rise = (0.5 * JET.gravity * t * t * clamp((LOB - far) / (LOB - POINT))) / run; v.divideScalar(run);
    s.rise = s.rise < 0 ? rise : damp(s.rise, rise, 18, (60 / st.rpm) * q.load); v.y += s.rise; v.normalize().multiplyScalar(speed); w.fuel.spray(from, v, q.lit, q.load, st.damage * q.load, q.noz, beat, aim, q.wait); // what the crosshair slides off does not make it jump
  }
  /** Half the angle a shot can stray, in radians. The ring on the screen is drawn from this too, so what is inside it is what gets hit. */
  cone(spread: number, aim01: number) { return spread * (1 - aim01 * 0.65) * (1 + this.heat * 0.7) * DEG; }
  /**
   * The small shot between the big pellets. Nine of those leave holes a teapot fits through, so this fills the ring evenly and breaks whatever is
   * one tap from broken anyway. It does nothing at all to anything tougher, and is spent after DUST metres.
   */
  private dust(cam: THREE.Camera, spread: number, s: Slot, w: World, beat: Beat | null, aim: HitInfo['aim']) {
    const st = s.mw.stats, o = this.e.camera.position, n = Math.max(16, Math.round(Math.min(120, 1100 * spread) /* wider ring, more of it */ / this.slots.filter((x) => x.mw.stats.pellets > 1 && x.ammo >= 0).length)), pat = rand(Math.PI * 2);
    for (let k = 0; k < n; k++) {
      const d = this.spreadDir(cam, spread, k, n, pat), h = w.raycast(o, d, Math.min(st.range, DUST), undefined, undefined, SPECK); if (w.prune(o, d, h?.dist ?? Math.min(st.range, DUST), HUSK)) this.beats.graze(beat); if (!h || h.surf.kind !== 'prop') continue; const p = h.surf.prop; if (p.def.hp > 5 || p.def.bot || p.def.material === 'metal') continue;
      if (w.damage(p, { damage: p.def.hp + 1, point: h.point.clone(), normal: h.normal.clone(), dir: d, source: 'bullet', impulse: st.impulse * 0.5, incendiary: st.incendiary, part: h.surf.part, air: w.airborne(p), aim, plain: this.plain && !s.under })) { this.beats.touch(beat, p, true); this.shotHit = Math.max(this.shotHit, p.alive ? 1 : 2); }
    }
  }
  /** Somewhere in the cone. The k-th of n pellets has a place of its own in the pattern, give or take, so that no shot has a hole in it. */
  private spreadDir(cam: THREE.Camera, spread: number, k = -1, n = 1, pat = 0) {
    const d = new THREE.Vector3(0, 0, -1), r = Math.sqrt(k < 0 ? Math.random() : (k + Math.random()) / n) * spread, a = k < 0 ? rand(Math.PI * 2) : pat + k * 2.39996 + rand(-0.25, 0.25); d.x = Math.cos(a) * Math.tan(r); d.y = Math.sin(a) * Math.tan(r); d.normalize().applyQuaternion(cam.quaternion);
    // Bend the aim, not the pellets: a shotgun keeps its pattern.
    if (this.magnet) d.applyQuaternion(_q.setFromUnitVectors(_b.set(0, 0, -1).applyQuaternion(cam.quaternion), _a.copy(this.magnet))); return d;
  }
  /** Touch aim-assist: when set, bullets bend toward this direction. */
  magnet: THREE.Vector3 | null = null;

  private hitscan(from: THREE.Vector3, d: THREE.Vector3, s: Slot, w: World, n: number, beat: Beat | null, aim: HitInfo['aim']) {
    const st = s.mw.stats, o = this.e.camera.position.clone(), skip = new Set<PropImpl | Debris>(); let left = st.range, pierce = st.pierce ?? 0, end: THREE.Vector3 | null = null, dmg = st.damage, past = 0.1, wall: THREE.Vector3 | null = null;
    if (w.shoot(o, d, w.raycast(o, d, left)?.dist ?? left)) { this.shotHit = Math.max(this.shotHit, 1); this.beats.hit(beat); } // spat at you, and now not
    for (let k = 0; k < 24; k++) {
      const h: RayHit | null = w.raycast(o, d, left, skip); if (!h) break; end = h.point;
      const m = h.surf.kind === 'prop' ? (h.surf.part && h.surf.prop.parts[h.surf.part]?.def.material) || h.surf.prop.def.material : h.surf.kind === 'static' ? h.surf.material : 'metal';
      this.fx.impact(h.point, h.normal, m, clamp(dmg / 40, 0.4, 3)); if (k < 2) this.audio.play(`hit_${m}` as 'hit_metal', { pos: h.point, gain: 0.55, pitch: rand(0.9, 1.15) });
      if (h.surf.kind === 'debris') { h.body?.applyImpulseAtPoint(_b.copy(d).multiplyScalar(st.impulse), h.point, true); skip.add(h.surf.d); if (pierce-- <= 0) break; }
      else if (h.surf.kind === 'prop') {
        const p = h.surf.prop, air = w.airborne(p), give = aim?.hose && p.bot?.d.plate ? p.bot : null, shove = (k: number) => w.push(p, _b.copy(d).multiplyScalar(Math.min(st.impulse, p.mass * 7) * k), h.point); if (give) give.give = 1; else shove(1);
        const bit = w.damage(p, { damage: dmg, point: h.point, normal: h.normal, dir: d.clone(), source: 'bullet', impulse: st.impulse, incendiary: st.incendiary, part: h.surf.part, air, aim, plain: this.plain && !s.under }); if (bit) this.singe(p, h.point, st, w); if (p.alive && HARD.has(m)) wall = h.normal; if (give) shove(give.give); this.beats.touch(beat, p, bit); if (bit) this.shotHit = Math.max(this.shotHit, p.alive ? 1 : 2); skip.add(p);
        const soft = m === 'glass' || m === 'paper' || m === 'fir' || p.def.hp <= 2; if (!soft && pierce-- <= 0) break; if (!soft) dmg *= 0.8;
      } else { if (HARD.has(m)) wall = h.normal; if (h.surf.kind === 'static' && h.surf.of) w.damage(h.surf.of, { damage: dmg, point: h.point, normal: h.normal, dir: d.clone(), source: 'bullet' }); const bell = h.surf.kind === 'static' ? h.surf.bell ?? w.bellAt(h.point, d) : undefined; if (bell) { const last = knell(bell, { point: h.point, normal: h.normal, dir: d.clone(), damage: dmg, source: 'bullet' }, w); if (st.incendiary) w.tinder.kindle(bell, h.point); else if (!last) this.singe(bell, h.point, st, w); this.beats.touch(beat, SCENERY, true); this.shotHit = Math.max(this.shotHit, last ? 2 : 1); break; } if (m === 'fungus') past = 0.9; if (Math.random() < 0.12 && m !== 'dirt' && m !== 'fungus') this.audio.play('ricochet', { pos: h.point, gain: 0.35, pitch: rand(0.8, 1.3) }); break; }
      left -= h.dist; o.copy(h.point).addScaledVector(d, 0.01); end = wall = null; if (left <= 0) break;
    }
    const to = end ?? o.clone().addScaledVector(d, Math.min(left, 120));
    if (st.glow !== undefined) { const c = s.usa ? GLORY[(this.stripe + n) % 3]! : st.glow, k = clamp(0.75 + st.damage / 160, 0.8, 2) * (st.pellets > 1 || st.rpm > 2000 ? 0.6 : 1), t = this.fx.glow(from, to, c, k); if (wall && end) this.carom(end, wall, d, w, c, k, t); }
    else if (st.pellets < 2 || Math.random() < 0.5) this.fx.tracer(from, to, s.usa ? GLORY[(this.stripe + n) % 3]! : st.tracer, clamp(st.damage / 60, s.usa ? 1.1 : 0.5, 2.5), s.usa);
    /* a hair further than it got: shelves sit in the wall, and small ones in the foot of a giant */ _m.copy(this.e.camera.position); if (w.prune(_m, d, end ? end.distanceTo(_m) + past : st.range, { damage: st.damage, fire: st.incendiary })) this.beats.graze(beat);
    if (st.splash && st.projectile === 'bullet' && end) w.explode(end, { ...st.splash, gun: true, core: 0 });
  }
  /** One tracer round in something. A load of buckshot is one round. */
  private singe(on: PropImpl | Bell, at: THREE.Vector3, st: WeaponStats, w: World) { if (st.glow === undefined || st.incendiary || this.singed.has(on)) return; this.singed.add(on); w.singe(on, at, st.rpm); }
  /** Off a hard wall some of them go on, the flatter they came in the more. Nothing but a light: it hits nothing and pays nothing. */
  private carom(at: THREE.Vector3, n: THREE.Vector3, d: THREE.Vector3, w: World, color: number, width: number, late: number) {
    const flat = 1 + d.dot(n); if ((this.skips += 0.15 + 0.55 * clamp(flat)) < 1) return; this.skips -= 1; const r = d.clone().addScaledVector(n, -(1.2 + 0.6 * Math.random()) * d.dot(n)); r.x += rand(-0.14, 0.14); r.y += rand(-0.05, 0.2); r.z += rand(-0.14, 0.14); r.addScaledVector(n, Math.max(0, 0.08 - r.dot(n))).normalize();
    const o = at.clone().addScaledVector(n, 0.03), far = rand(9, 18); this.fx.glow(o, o.clone().addScaledVector(r, w.raycast(o, r, far)?.dist ?? far), color, width, late);
  }
  private skips = 0; /** What the shot being fired has had its tracer round of. */ private readonly singed = new Set<PropImpl | Bell>();
  stopLoops() { this.spinLoop?.stop(); this.flameLoop?.stop(); this.brrtLoop?.stop(); this.wetLoop?.stop(); this.spinLoop = this.flameLoop = this.brrtLoop = this.wetLoop = null; for (const s of this.slots) s.on = ''; }
}
