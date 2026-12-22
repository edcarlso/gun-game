import * as THREE from 'three';
import type { Engine } from '../core/engine';
import type { AudioApi, BuiltGun, FireGroup, FxApi, LoopHandle, MountedWeapon, ViewModelApi } from '../core/types';
import { clamp, DEG, rand } from '../core/math';
import type { PropImpl, RayHit, World } from './world';
import type { Player } from './player';
import type { Projectiles } from './projectiles';

interface Slot { hand: 'right' | 'left'; gun: BuiltGun; i: number; mw: MountedWeapon; ammo: number; cd: number; spin: number; burst: number; dry: number }
export interface GunnerHooks { hit(kill: boolean): void; shot(): void; style(name: string): void }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

/** Fires every weapon in the current contraption. Yes, all of them. */
export class Gunner {
  slots: Slot[] = []; group: FireGroup = 'all'; heat = 0; reloading = false;
  private prev = false; private prevAlt = false; private spinLoop: LoopHandle | null = null; private flameLoop: LoopHandle | null = null; private brrtLoop: LoopHandle | null = null; private alt = 0; private reloadToken = 0;
  constructor(private e: Engine, private fx: FxApi, private audio: AudioApi, private vm: ViewModelApi, private hooks: GunnerHooks) {}

  setGuns(right: BuiltGun, left: BuiltGun | null, keepAmmo = false) {
    const old = this.slots; this.stopLoops(); this.reloading = false; this.reloadToken++;
    this.slots = (left ? [['right', right], ['left', left]] as const : [['right', right]] as const).flatMap(([hand, gun]) => gun.weapons.map((mw, i): Slot => {
      const was = keepAmmo ? old.find((s) => s.hand === hand && s.i === i) : undefined, ammo = was?.ammo ?? mw.stats.magSize;
      gun.setAmmo(i, ammo); return { hand, gun, i, mw, ammo, cd: 0, spin: 0, burst: 0, dry: 0 };
    }));
    if (this.group !== 'all' && right.weapons.length < 2) this.group = 'all';
  }
  private active(s: Slot) { return !s.mw.def.underslung && this.main(s); }
  private main(s: Slot) { return this.group === 'all' || (this.group === 'main' ? s.i === 0 : s.i > 0); }
  cycleGroup() { if (!this.slots.some((s) => s.i > 0 && !s.mw.def.underslung)) return this.group; this.group = this.group === 'all' ? 'main' : this.group === 'main' ? 'mounted' : 'all'; return this.group; }

  reload(only?: number) {
    if (this.reloading || !this.slots.length) return;
    const need = [...new Set(this.slots.filter((s) => (only === undefined || s.i === only) && s.ammo < s.mw.stats.magSize).map((s) => s.i))].sort((a, b) => a - b); if (!need.length) return;
    this.reloading = true; const token = ++this.reloadToken; this.stopLoops();
    const name = this.vm.reload(need, 1, (i) => {
      if (token !== this.reloadToken) return;
      for (const s of this.slots) if (s.i === i) { s.ammo = s.mw.stats.magSize; s.gun.setAmmo(i, s.ammo); s.dry = 0; }
    }, () => { if (token === this.reloadToken) this.reloading = false; });
    this.hooks.style(name);
  }

  update(dt: number, fire: boolean, alt: boolean, autoFire: boolean, w: World, pl: Player, proj: Projectiles, aim01: number) {
    const fireEdge = fire && !this.prev, altEdge = alt && !this.prevAlt; this.prev = fire; this.prevAlt = alt; this.heat = Math.max(0, this.heat - dt * 2.2); let anySpin = 0, flaming = false, brrt = false;
    for (const s of this.slots) {
      const st = s.mw.stats; s.cd -= dt; const under = !!s.mw.def.underslung, edge = under ? altEdge : fireEdge, want = (under ? alt : fire && this.active(s)) && !this.reloading && !this.vm.busy;
      if (st.spinup) { s.spin = clamp(s.spin + (want ? dt / st.spinup : -dt * 0.8)); s.gun.setSpin(s.i, s.spin); anySpin = Math.max(anySpin, s.spin); }
      if (!want) { s.burst = 0; continue; }
      if (s.ammo <= 0) { if (edge) this.audio.play('dry_fire', { gain: 0.7 }); s.dry += dt; if (edge || s.dry > 0.35) { if (under) this.reload(s.i); else if (this.slots.filter((x) => this.active(x)).every((x) => x.ammo <= 0) || s.i === 0) this.reload(); } continue; }
      const root = s.i === 0 || under;
      if (st.spinup && s.spin < 0.95) continue;
      if (st.projectile === 'flame') flaming = true; if (st.sound === 'gau8') brrt = true;
      const holdFires = st.auto || !root || autoFire, trigger = holdFires || edge || s.burst > 0;
      if (!trigger || s.cd > 0) continue;
      // Dual wield alternates hands for semi-autos.
      if (!under && this.slots.some((x) => x.hand === 'left') && !st.auto && root && (s.hand === 'left') !== (this.alt % 2 === 1) && edge) continue;
      if (st.burst && s.burst <= 0) s.burst = st.burst;
      const gap = 60 / st.rpm; let n = 0;
      do { this.shoot(s, w, pl, proj, aim01); s.ammo--; s.cd = Math.max(s.cd, -dt) + gap; n++; } while (s.cd <= 0 && s.ammo > 0 && n < 4 && holdFires);
      if (st.burst && --s.burst <= 0) s.cd += 0.22;
      if (s.i === 0 && !st.auto) this.alt++;
      s.gun.setAmmo(s.i, s.ammo);
    }
    if (anySpin > 0.03) { this.spinLoop ??= this.audio.loop('minigun_spin', { gain: 0.6 }); this.spinLoop.set({ pitch: 0.4 + anySpin * 0.8, gain: anySpin * 0.6 }); } else if (this.spinLoop) { this.spinLoop.stop(); this.spinLoop = null; }
    if (brrt) this.brrtLoop ??= this.audio.loop('gau8', { gain: 1 }); else if (this.brrtLoop) { this.brrtLoop.stop(); this.brrtLoop = null; }
    if (flaming) this.flameLoop ??= this.audio.loop('flame', { gain: 0.9 }); else if (this.flameLoop) { this.flameLoop.stop(); this.flameLoop = null; }
  }

  private shoot(s: Slot, w: World, pl: Player, proj: Projectiles, aim01: number) {
    const st = s.mw.stats, cam = this.e.camera, muzzles = s.mw.built.muzzles ?? [], mz = muzzles.length ? muzzles[Math.abs(st.magSize - s.ammo) % muzzles.length]! : s.mw.group;
    mz.updateWorldMatrix(true, false);
    const mv = mz.getWorldPosition(new THREE.Vector3()), mdir = new THREE.Vector3(0, 0, -1).applyQuaternion(mz.getWorldQuaternion(_q)), from = this.e.viewToWorld(mv.clone());
    this.audio.gun(st.sound, { suppressed: s.mw.suppressed, loudness: s.mw.loudness, pitch: rand(0.95, 1.05), gain: s.i ? 0.8 : 1 });
    if (st.projectile !== 'flame') { this.fx.muzzleFlash(mv, mdir, st.flash, 0xffc46b, 'view'); this.fx.light(from, 0xffb060, 3 * st.flash, 9 + st.flash * 3, 0.06); }
    if (st.projectile === 'rocket' || st.projectile === 'nuke') { const back = from.clone().addScaledVector(cam.getWorldDirection(_a), -1.6); for (let k = 0; k < 6; k++) this.fx.smoke(back, _b.copy(_a).multiplyScalar(-rand(3, 8)).add({ x: rand(-1, 1), y: rand(-0.5, 1), z: rand(-1, 1) } as THREE.Vector3), rand(0.4, 0.9), 0xcccccc, 0.9); }
    if (st.casing !== 'none' && s.mw.built.ejector) {
      const ej = s.mw.built.ejector; ej.updateWorldMatrix(true, false); const p = this.e.viewToWorld(ej.getWorldPosition(new THREE.Vector3()));
      const v = this.e.viewDirToWorld(new THREE.Vector3(1, 0, 0).applyQuaternion(ej.getWorldQuaternion(_q))).multiplyScalar(rand(1.6, 3)); v.y += rand(1.2, 2.4); v.x += pl.vel.x; v.z += pl.vel.z; this.fx.casing(p, v, st.casing);
    }
    s.gun.cycle(s.i); const rk = st.recoil; this.vm.kick(s.hand, rk);
    if (s.i === 0 && !st.auto && s.ammo > 1) { const t = Math.min(0.75, (60 / st.rpm) * 0.85); if (st.reloadType === 'bolt') this.vm.rack('bolt', t); else if (st.reloadType === 'shells') this.vm.rack('pump', t); else if (st.reloadType === 'lever') this.vm.rack('lever', t); }
    const soft = clamp(1 / Math.sqrt(1 + this.slots.length * 0.25), 0.3, 1);
    // Automatics climb per second, not per round, or 3900 rpm would aim at the moon.
    const climb = st.auto ? Math.min(1, 420 / st.rpm) : 1;
    pl.recoilPitch.kick(clamp(rk, 0.1, 6) * 0.16 * soft * climb); pl.recoilYaw.kick(rand(-1, 1) * clamp(rk, 0.1, 6) * 0.06 * soft); pl.trauma = Math.min(1.1, pl.trauma + clamp(rk * 0.07, 0.02, 0.5) * soft);
    // Big bores shove the shooter backwards.
    if (rk > 4) { const shove = Math.min(3.5, (rk - 3) * (st.auto ? 0.12 : 0.9)); pl.vel.x += Math.sin(pl.yaw) * shove; pl.vel.z += Math.cos(pl.yaw) * shove; }
    this.heat = Math.min(1, this.heat + 0.05 + rk * 0.03); this.hooks.shot();

    const spread = st.spread * (1 - aim01 * 0.65) * (1 + this.heat * 0.7) * DEG;
    for (let k = 0; k < st.pellets; k++) {
      const d = this.spreadDir(cam, spread);
      if (st.projectile === 'bullet') this.hitscan(from, d, s, w);
      else {
        // Aim projectiles at whatever the crosshair is on, launched from the real muzzle.
        const h = w.raycast(cam.position, d, 120), target = h ? h.point : cam.position.clone().addScaledVector(d, 80), start = from.clone();
        const block = w.raycast(cam.position, _a.copy(start).sub(cam.position).normalize(), cam.position.distanceTo(start)); if (block) start.copy(cam.position).addScaledVector(d, 0.2);
        const v = target.sub(start); if (v.dot(d) < 0.5) v.copy(d); v.normalize().multiplyScalar(st.speed ?? 30);
        if (st.projectile === 'grenade' || st.projectile === 'nuke') v.y += (st.speed ?? 20) * 0.07;
        proj.add(st.projectile, start, v, st.splash, st.damage);
      }
    }
  }
  private spreadDir(cam: THREE.Camera, spread: number) {
    const d = new THREE.Vector3(0, 0, -1), r = Math.sqrt(Math.random()) * spread, a = rand(Math.PI * 2); d.x = Math.cos(a) * Math.tan(r); d.y = Math.sin(a) * Math.tan(r); d.normalize().applyQuaternion(cam.quaternion);
    if (this.magnet) d.lerp(this.magnet, 0.8).normalize(); return d;
  }
  /** Touch aim-assist: when set, bullets bend toward this direction. */
  magnet: THREE.Vector3 | null = null;

  private hitscan(from: THREE.Vector3, d: THREE.Vector3, s: Slot, w: World) {
    const st = s.mw.stats, o = this.e.camera.position.clone(), skip = new Set<PropImpl>(); let left = st.range, pierce = st.pierce ?? 0, end: THREE.Vector3 | null = null, dmg = st.damage;
    for (let k = 0; k < 24; k++) {
      const h: RayHit | null = w.raycast(o, d, left, skip); if (!h) break; end = h.point;
      const m = h.surf.kind === 'prop' ? h.surf.prop.def.material : h.surf.kind === 'static' ? h.surf.material : 'metal';
      this.fx.impact(h.point, h.normal, m, clamp(dmg / 40, 0.4, 3)); if (k < 2) this.audio.play(`hit_${m}` as 'hit_metal', { pos: h.point, gain: 0.55, pitch: rand(0.9, 1.15) });
      if (h.surf.kind === 'debris') { h.body?.applyImpulseAtPoint(_b.copy(d).multiplyScalar(st.impulse), h.point, true); if (pierce-- <= 0) break; }
      else if (h.surf.kind === 'prop') {
        const p = h.surf.prop; w.push(p, _b.copy(d).multiplyScalar(Math.min(st.impulse, p.def.mass * 7)), h.point);
        w.damage(p, { damage: dmg, point: h.point, normal: h.normal, dir: d.clone(), source: 'bullet', impulse: st.impulse, incendiary: st.incendiary }); this.hooks.hit(!p.alive); skip.add(p);
        const soft = m === 'glass' || m === 'paper' || p.def.hp <= 2; if (!soft && pierce-- <= 0) break; if (!soft) dmg *= 0.8;
      } else { if (Math.random() < 0.12 && m !== 'dirt') this.audio.play('ricochet', { pos: h.point, gain: 0.35, pitch: rand(0.8, 1.3) }); break; }
      left -= h.dist; o.copy(h.point).addScaledVector(d, 0.01); end = null; if (left <= 0) break;
    }
    const to = end ?? o.clone().addScaledVector(d, Math.min(left, 120));
    if (st.pellets < 2 || Math.random() < 0.5) this.fx.tracer(from, to, st.tracer, clamp(st.damage / 60, 0.5, 2.5));
    if (st.splash && st.projectile === 'bullet' && end) w.explode(end, st.splash);
  }
  stopLoops() { this.spinLoop?.stop(); this.flameLoop?.stop(); this.brrtLoop?.stop(); this.spinLoop = this.flameLoop = this.brrtLoop = null; }
}
