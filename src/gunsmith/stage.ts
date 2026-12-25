import * as THREE from 'three';
import type { AudioApi, BuiltGun, GunBuild, LoopHandle, SocketInstance } from '../core/types';
import { clamp, damp, ease, Spring } from '../core/math';
import { buildGun } from '../guns';
import { buildShop, buildTurntable, Flashes, glowTex, Sparks, Streaks } from './shop';
import { carries, GLORY } from '../guns/perks';

interface Fly { items: { o: THREE.Object3D; rest: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; out: THREE.Vector3; dist: number }[]; t: number; delay: number; mount: THREE.Object3D }
interface Shed { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; t: number; gun: BuiltGun; s: THREE.Vector3 }
export interface Pin { x: number; y: number; facing: number; ok: boolean }

const VFOV = 30, HOME_YAW = 2.02, HOME_PITCH = 0.17, _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _n = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Workshop scene: turntable, camera rig, attach/detach animation and the test-fire show. */
export class Stage {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(VFOV, 1, 0.05, 30);
  gun: BuiltGun | null = null;
  private turn = new THREE.Group(); private recoil = new THREE.Group(); private fit = new THREE.Group();
  private w = 1; private h = 1; private free = { x: 0, y: 0, w: 1, h: 1 }; private off = new THREE.Vector2();
  private yaw = HOME_YAW - 1.6; private pitch = 0.4; private vy = 0; private vp = 0; private yawTo: number | null = HOME_YAW; private pitchTo: number | null = HOME_PITCH; private zoom = 1; private zoomTo = 1; private dist = 3.4; private distTo = 3; private look = new THREE.Vector3(); dragging = false;
  private punch = new Spring(260, 15); private kickZ = new Spring(330, 20); private kickR = new Spring(260, 15); private bump = new Spring(300, 12); private scale = 1; private scaleTo = 1; private center = new THREE.Vector3(); private centerTo = new THREE.Vector3();
  private fly: Fly[] = []; private shed: Shed[] = []; private sparks = new Sparks(); private flashes = new Flashes(); private streaks = new Streaks(); private flashLight = new THREE.PointLight(0xffa040, 0, 5, 1.6);
  private shots: { left: number; cd: number; spin: number; empty: number }[] = []; private trigger = false; /** The flamethrower is lit. */ private pilot = false; private firing = 0; private loops: Partial<Record<'gau8' | 'flame' | 'minigun_spin', LoopHandle>> = {}; private ray = new THREE.Raycaster();
  onLand: (() => void) | null = null;

  constructor(private audio: AudioApi) {
    const s = this.scene; s.background = new THREE.Color(0x120a06); s.fog = new THREE.Fog(0x120a06, 4.5, 8.5); s.environmentIntensity = 0.62;
    this.turn.add(buildTurntable(), this.recoil); this.recoil.add(this.fit); s.add(buildShop(), this.turn, this.sparks.points, this.streaks.group, this.flashLight);
    const key = new THREE.SpotLight(0xffd9a6, 46, 9, 0.62, 0.75, 1.7); key.position.set(-1.1, 2.7, 2.0); key.target.position.set(0, -0.2, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 0.8; key.shadow.camera.far = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012;
    const rimB = new THREE.DirectionalLight(0x6fb0ff, 1.9); rimB.position.set(2.4, 1.1, -1.6); const rimO = new THREE.DirectionalLight(0xff6a24, 1.7); rimO.position.set(-2.6, 0.5, -1.2);
    const wall = new THREE.PointLight(0xff7a33, 4.5, 3.6, 1.6); wall.position.set(0, 0.95, -1.3); const fill = new THREE.DirectionalLight(0xffe9cf, 0.75); fill.position.set(1.2, 0.6, 3);
    s.add(key, key.target, rimB, rimO, wall, fill, new THREE.HemisphereLight(0xffe2c0, 0x3a2416, 0.55));
    // Soft contact pool so the gun never looks pasted on, even where shadows are off.
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false })); blob.rotation.set(-Math.PI / 2, 0, Math.PI / 2); blob.position.y = -0.62 + 0.0665; blob.renderOrder = 1; this.turn.add(blob);
  }

  // ── building ──
  /** Rebuild the model. `arrive` paths fly in, `leave` path pops off the old gun. */
  show(b: GunBuild, o: { arrive?: string[]; leave?: string[]; intro?: boolean } = {}) {
    const old = this.gun; this.settleFly(); this.stopFire(true); this.flashes.clear(); this.streaks.clear(); let keep = false;
    if (old && o.leave?.length) for (const p of o.leave) { const m = this.mountOf(old, p); if (!m) continue; for (const c of m.kids) { this.scene.attach(c); const v = m.out.clone().transformDirection(this.scene.matrixWorld).multiplyScalar(1.1); v.y += 1.5; v.z += 0.5; this.shed.push({ o: c, v, w: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, 5), t: 0, gun: old, s: c.scale.clone() }); keep = true; } }
    if (old) { old.root.removeFromParent(); if (!keep) old.dispose(); }
    const g = (this.gun = buildGun(b)); this.fit.add(g.root); g.root.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh && m.castShadow) m.receiveShadow = true; });
    this.shots = g.weapons.map(() => ({ left: 0, cd: 0, spin: 0, empty: 0 })); this.frame(!old || !!o.intro);
    (o.arrive ?? []).forEach((p, i) => {
      this.fit.updateWorldMatrix(true, true); const m = this.mountOf(g, p); if (!m || !m.kids.length) return; const inv = m.mount.getWorldQuaternion(new THREE.Quaternion()).invert(), out = m.out.clone().applyQuaternion(inv);
      this.fly.push({ mount: m.mount, t: 0, delay: i * 0.1, items: m.kids.map((k) => ({ o: k, rest: k.position.clone(), q: k.quaternion.clone(), s: k.scale.clone(), out, dist: 0.42 / this.scaleTo })) });
    });
    this.poseFly(0);
  }
  /** Visible pieces of an attached part and the world direction it leaves in. */
  private mountOf(g: BuiltGun, path: string) {
    const s = g.sockets.find((x) => x.path === path); if (!s) return null; const mount = s.object.parent!; g.root.updateWorldMatrix(true, true);
    const out = new THREE.Vector3(0, 1, 0).applyQuaternion(s.object.getWorldQuaternion(_q)), skip = new Set(g.sockets.filter((x) => x.object.parent === mount).map((x) => x.object)); let kids = mount.children.filter((c) => !skip.has(c) && !c.name.startsWith('@'));
    // Magazines live inside the weapon's own moving mag node instead of on the socket.
    if (!kids.length && s.def.type === 'mag') { const owner = g.weapons.find((w) => w.path === path.split('/').slice(0, -1).join('/')), mag = owner?.built.rig?.mag; if (mag) kids = mag.children.filter((c) => c.visible && !c.name.startsWith('@')); }
    return { mount, out, kids };
  }
  private frame(snap: boolean) {
    const b = this.gun!.bounds; b.getCenter(this.centerTo); b.getSize(_v); const r = Math.max(0.06, _v.length() / 2);
    // Big guns look bigger, but only a little: everything has to fit the bench.
    this.scaleTo = (0.62 * (r / 0.5) ** 0.2) / r; this.half.set(_v.x, _v.y, _v.z).multiplyScalar(this.scaleTo / 2); this.refit(); if (snap) { this.scale = this.scaleTo; this.center.copy(this.centerTo); }
  }
  private half = new THREE.Vector3(0.1, 0.1, 0.5);
  private refit() {
    const t = Math.tan((VFOV * Math.PI) / 360), fx = clamp(this.free.w / this.w, 0.2, 1), fy = clamp(this.free.h / this.h, 0.2, 1), hw = this.half.z * 0.93 + this.half.x * 0.42, hh = this.half.y + this.half.z * 0.1, asp = this.w / this.h;
    this.distTo = clamp(Math.max((hw * 1.12) / (t * asp * fx), (hh * 1.16) / (t * fy)) + this.half.x * 0.6, 1.2, 7.5);
  }
  resize(w: number, h: number) { this.w = w; this.h = h; this.camera.aspect = w / h; this.refit(); }
  /** Screen area not covered by panels: the gun is centred in it. */
  setFree(x: number, y: number, w: number, h: number) { this.free = { x, y, w, h }; this.refit(); }

  // ── camera ──
  drag(dx: number, dy: number, dt: number) { const k = 0.0075; this.yawTo = this.pitchTo = null; this.yaw += dx * k; this.pitch = clamp(this.pitch + dy * k * 0.7, -0.06, 1.25); this.vy = this.vy * 0.4 + ((dx * k) / Math.max(dt, 0.008)) * 0.6; this.vp = ((dy * k * 0.7) / Math.max(dt, 0.008)) * 0.6; }
  pinch(k: number) { this.zoomTo = clamp(this.zoomTo * k, 0.7, 3.2); }
  home() { this.aimAt(HOME_YAW, HOME_PITCH); this.zoomTo = 1; }
  private aimAt(yaw: number, pitch: number) { this.yawTo = this.yaw + wrap(yaw - this.yaw); this.pitchTo = pitch; this.vy = this.vp = 0; }
  /** Turn the bench so this socket faces the customer. */
  present(s: SocketInstance) {
    s.object.updateWorldMatrix(true, false); _n.set(0, 1, 0).applyQuaternion(s.object.getWorldQuaternion(_q)).applyQuaternion(this.turn.getWorldQuaternion(_q).invert());
    if (_n.x < -0.6) this.aimAt(HOME_YAW - 0.25, 0.2); else if (_n.x > 0.6) this.aimAt(-HOME_YAW + 0.25, 0.2); else if (_n.y > 0.6) this.aimAt(Math.sin(this.yaw) >= 0 ? HOME_YAW : -HOME_YAW, 0.36); else if (_n.y < -0.6) this.aimAt(Math.sin(this.yaw) >= 0 ? HOME_YAW : -HOME_YAW, 0.0); else if (_n.z < -0.6) this.aimAt(Math.sin(this.yaw) >= 0 ? 2.35 : -2.35, 0.16); else this.aimAt(Math.sin(this.yaw) >= 0 ? 1.15 : -1.15, 0.16);
  }
  /** Projects a socket marker to css pixels. facing: 1 = toward the camera, -1 = away. */
  pin(s: SocketInstance, out: Pin): Pin {
    s.object.getWorldPosition(_v); _n.set(0, 1, 0).applyQuaternion(s.object.getWorldQuaternion(_q)); _v.addScaledVector(_n, 0.035); const f = _n.dot(_p.copy(this.camera.position).sub(_v).normalize()); _v.project(this.camera);
    out.x = ((_v.x + 1) / 2) * this.w; out.y = ((1 - _v.y) / 2) * this.h; out.facing = f; out.ok = _v.z < 1; return out;
  }
  /** Which attached part is under the finger. '' = the base gun, null = nothing. */
  pick(px: number, py: number): string | null {
    if (!this.gun) return null; this.ray.setFromCamera(new THREE.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.camera); const hit = this.ray.intersectObject(this.gun.root, true).find((h) => (h.object as THREE.Mesh).isMesh); if (!hit) return null;
    const mounts = new Map(this.gun.sockets.filter((s) => s.part).map((s) => [s.object.parent!, s.path])); for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) { const p = mounts.get(o); if (p !== undefined) return p; } return '';
  }

  // ── fireworks ──
  fire(on: boolean) {
    if (!on) { this.trigger = false; return; } const g = this.gun; if (!g || this.fly.length) return; this.trigger = true; this.firing = 1;
    g.weapons.forEach((w, i) => { const s = this.shots[i]!; s.left = w.stats.auto ? 2 : (w.stats.burst ?? 1); });
  }
  private snuff() { if (this.pilot) { this.pilot = false; this.audio.play('flame_stop', { gain: 0.6 }); } }
  private stopFire(hard = false) { this.snuff(); this.trigger = false; this.firing = 0; for (const l of Object.values(this.loops)) l?.stop(); this.loops = {}; if (hard) for (const s of this.shots) s.left = s.empty = 0; }
  private runFire(dt: number) {
    const g = this.gun!; let any = false, brrt = false, flame = false, spin = 0, sounds = 0;
    g.weapons.forEach((w, i) => {
      const s = this.shots[i]!, st = w.stats, want = s.left > 0 || (this.trigger && st.auto); s.cd -= dt;
      if (st.spinup) { s.spin = clamp(s.spin + (want ? dt / Math.max(0.1, st.spinup * 0.6) : -dt * 0.8)); g.setSpin(i, s.spin); spin = Math.max(spin, s.spin); if (s.spin > 0) any = true; }
      if (s.empty > 0 && (s.empty -= dt) <= 0) g.setAmmo(i, st.magSize); if (s.empty > 0) any = true;
      if (!want) return; any = true; if (st.spinup && s.spin < 0.95) return; if (st.sound === 'gau8') brrt = true; if (st.projectile === 'flame') flame = true; if (s.cd > 0) return;
      s.cd = Math.max(60 / st.rpm, 0.034); if (s.left > 0) s.left--; g.cycle(i); const mz = w.built.muzzles ?? [], m = mz[s.left % Math.max(1, mz.length)] ?? w.group; m.getWorldPosition(_v); _n.set(0, 0, -1).applyQuaternion(m.getWorldQuaternion(_q));
      if (st.projectile === 'flame') { // no floor to ruin in here: it goes out in a long arc and is gone before it lands
        if (!this.pilot) { this.pilot = true; this.audio.play('flame_start', { gain: 0.7 }); this.sparks.burst(_v, 14, 0.9, 0xffd890, _n.clone().multiplyScalar(1.5)); }
        this.flashes.fire(m, 1, EMBERS, true); this.flashLight.position.copy(_v).addScaledVector(_n, 0.3); this.flashLight.intensity = 9 + Math.random() * 5; for (let k = 0; k < 4; k++) this.sparks.burst(_v.addScaledVector(_n, k ? 0.045 : 0.01), 1, 0.3, k & 1 ? 0xff7a1a : 0xffb030, _n.clone().multiplyScalar(1.3 + k * 0.8));
      }
      else { const usa = carries(g.build.tree, 'flag_usa'); this.flashes.fire(m, st.flash * (w.suppressed ? 0.3 : 1) * (st.glow === undefined ? 1 : 0.15), usa ? GLORY : undefined); if (st.glow !== undefined) this.streaks.fire(_v, _n, usa ? GLORY[s.left % 3]! : st.glow, st.pellets); this.flashLight.position.copy(_v); this.flashLight.intensity = Math.min(26, 4 + st.flash * 4); this.sparks.burst(_v, 3, 0.5, usa ? GLORY[s.left % 3]! : st.tracer, _n.clone().multiplyScalar(2)); }
      if (st.casing !== 'none' && w.built.ejector) { w.built.ejector.getWorldPosition(_v); this.sparks.burst(_v, 1, 0.5, 0xd9942a, _p.set(1, 1.2, 0).applyQuaternion(w.built.ejector.getWorldQuaternion(_q))); }
      if (st.magSize <= 4 || st.projectile === 'rocket') { g.setAmmo(i, 0); s.empty = 0.9; }
      if (st.projectile !== 'flame' && sounds++ < 5) this.audio.gun(st.sound, { suppressed: w.suppressed, loudness: w.loudness, gain: i ? 0.6 : 0.9, pitch: 0.96 + Math.random() * 0.08 });
      const k = Math.min(3.4, st.recoil) / (st.auto ? 2.6 : 1); this.kickZ.kick(k * 0.5); this.kickR.kick(k * 0.55); this.punch.kick(-Math.min(2, k) * 0.28);
    });
    const loop = (n: 'gau8' | 'flame' | 'minigun_spin', on: boolean, gain: number) => { const l = this.loops[n]; if (on && !l) this.loops[n] = this.audio.loop(n, { gain }); else if (!on && l) { l.stop(); delete this.loops[n]; } };
    loop('gau8', brrt, 0.9); loop('flame', flame, 0.8); if (!flame) this.snuff(); loop('minigun_spin', spin > 0.03, 0.5); this.loops.minigun_spin?.set({ pitch: 0.4 + spin * 0.8, gain: spin * 0.5 });
    if (!any) this.firing = 0;
  }

  // ── animation ──
  private poseFly(dt: number) {
    for (let i = this.fly.length - 1; i >= 0; i--) {
      const f = this.fly[i]!; f.t += dt; const t = clamp((f.t - f.delay) / 0.42), k = 1 - ease.inCubic(t), sw = 1 - ease.outCubic(t);
      for (const it of f.items) { it.o.position.copy(it.rest).addScaledVector(it.out, it.dist * k); it.o.quaternion.copy(it.q).premultiply(_q.setFromAxisAngle(it.out, sw * 2.2)); it.o.scale.copy(it.s).multiplyScalar(0.55 + 0.45 * Math.min(1, t * 3)); }
      if (t < 1) continue;
      for (const it of f.items) { it.o.position.copy(it.rest); it.o.quaternion.copy(it.q); it.o.scale.copy(it.s); } this.fly.splice(i, 1);
      f.mount.getWorldPosition(_v); this.sparks.burst(_v, 26, 0.9, 0xffb040); this.sparks.burst(_v, 10, 1.4, 0xfff0c0); this.flashLight.position.copy(_v).setZ(_v.z + 0.2); this.flashLight.intensity = 9; this.punch.kick(1.4); this.bump.kick(-0.55); this.onLand?.();
    }
  }
  private settleFly() { for (const f of this.fly) for (const it of f.items) { it.o.position.copy(it.rest); it.o.quaternion.copy(it.q); it.o.scale.copy(it.s); } this.fly.length = 0; }
  get busy() { return this.fly.length > 0; }

  update(dt: number, time: number) {
    const g = this.gun; if (!g) return;
    if (this.yawTo !== null) { this.yaw = damp(this.yaw, this.yawTo, 6, dt); this.pitch = damp(this.pitch, this.pitchTo!, 6, dt); } else if (!this.dragging) { this.yaw += this.vy * dt; this.pitch = clamp(this.pitch + this.vp * dt, -0.06, 1.25); const k = Math.exp(-3.2 * dt); this.vy *= k; this.vp *= k * k; }
    this.zoom = damp(this.zoom, this.zoomTo, 10, dt); this.dist = damp(this.dist, this.distTo, 5, dt); this.scale = damp(this.scale, this.scaleTo, 6, dt); this.center.lerp(this.centerTo, 1 - Math.exp(-6 * dt));
    if (this.firing) this.runFire(dt); this.kickZ.update(dt); this.kickR.update(dt); this.punch.update(dt); this.bump.update(dt); g.update(dt, time);
    this.turn.rotation.y = this.yaw; this.fit.scale.setScalar(this.scale); this.fit.position.copy(this.center).multiplyScalar(-this.scale);
    this.recoil.position.set(0, this.bump.value * 0.4 + Math.sin(time * 1.1) * 0.006, this.kickZ.value * 0.35); this.recoil.rotation.set(this.kickR.value * 0.28, 0, 0);
    const d = (this.dist / this.zoom) * (1 - this.punch.value * 0.05), cp = Math.cos(this.pitch); this.camera.position.set(0, Math.sin(this.pitch) * d, cp * d); this.camera.lookAt(this.look); const fog = this.scene.fog as THREE.Fog; fog.near = d + 1.3; fog.far = d + 6;
    // Slide the picture so the gun sits in the middle of the area panels leave free.
    const f = this.free, ox = f.x + f.w / 2 - this.w / 2, oy = f.y + f.h / 2 - this.h / 2; this.off.x = damp(this.off.x, ox, 8, dt); this.off.y = damp(this.off.y, oy, 8, dt); this.camera.setViewOffset(this.w, this.h, -this.off.x, -this.off.y, this.w, this.h);
    this.scene.updateMatrixWorld(true); this.camera.updateMatrixWorld(true); this.poseFly(dt); this.flashes.update(dt); this.streaks.update(dt); this.sparks.update(dt); this.flashLight.intensity *= Math.exp(-22 * dt);
    for (let i = this.shed.length - 1; i >= 0; i--) {
      const s = this.shed[i]!; s.t += dt; s.v.y -= 6.5 * dt; s.o.position.addScaledVector(s.v, dt); _q.setFromAxisAngle(Z, s.w.z * dt).multiply(_q2.setFromAxisAngle(X, s.w.x * dt)).multiply(_q2.setFromAxisAngle(Y, s.w.y * dt)); s.o.quaternion.premultiply(_q); s.o.scale.copy(s.s).multiplyScalar(clamp(1.35 - s.t * 1.5));
      if (s.t > 0.88) { s.o.removeFromParent(); this.shed.splice(i, 1); if (!this.shed.some((x) => x.gun === s.gun)) s.gun.dispose(); }
    }
  }
  close() { this.stopFire(true); this.settleFly(); this.flashes.clear(); this.streaks.clear(); for (const s of this.shed) { s.o.removeFromParent(); s.gun.dispose(); } this.shed.length = 0; this.gun?.dispose(); this.gun = null; }
  /** Entrance spin. */
  intro() { this.yaw = HOME_YAW - 1.9; this.pitch = 0.5; this.dist = this.distTo * 1.25; this.home(); }
}
/** What a flame is made of, in shop light. */ const EMBERS = [0xff6a18, 0xff5210, 0xff7420, 0xff3c08];
const _p = new THREE.Vector3(), _q2 = new THREE.Quaternion();
