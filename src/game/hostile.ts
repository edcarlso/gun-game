import * as THREE from 'three';
import type { LoopHandle, Prop, WorldApi } from '../core/types';
import { rand } from '../core/math';
import { lay, type Slope } from './nav';
import { GROUP, SOLID, type PropImpl, type World } from './world';

const BOLTS = 40, RINGS = 16, REACH = 0.36;
interface Bolt { p: THREE.Vector3; v: THREE.Vector3; life: number; dmg: number; size: number; color: THREE.Color; on: boolean }
interface Missile { prop: PropImpl; v: THREE.Vector3; life: number; dmg: number; radius: number; homing: number; by?: Prop; puff: number; speed: number; loop: LoopHandle }
const _d = new THREE.Vector3(), _t = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
/** One draw call for every bolt in the air, one for each half of the warning rings. */
const shell = (() => { const g = new THREE.CapsuleGeometry(0.06, 0.75, 2, 7); g.rotateX(Math.PI / 2); return g; })(), glow = new THREE.MeshBasicMaterial({ toneMapped: false });
const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2), rim = flat(new THREE.RingGeometry(0.93, 1, 40)), disc = flat(new THREE.CircleGeometry(1, 32));
const rimMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), discMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
for (const x of [shell, rim, disc]) x.userData.shared = true; for (const x of [glow, rimMat, discMat]) x.userData.shared = true;

/** Everything robots throw at the player. */
export class Hostile {
  private bolts: Bolt[] = Array.from({ length: BOLTS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, dmg: 0, size: 1, color: new THREE.Color(), on: false })); private im: THREE.InstancedMesh;
  private rings = Array.from({ length: RINGS }, () => ({ p: new THREE.Vector3(), r: 1, t: 0, max: 1, color: new THREE.Color(), slope: null as Slope | null })); private rims: THREE.InstancedMesh; private discs: THREE.InstancedMesh; private ringing = false;
  missiles: Missile[] = []; private live = 0;
  constructor(private w: World) {
    const make = (g: THREE.BufferGeometry, m: THREE.Material, n: number, order = 0) => { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.renderOrder = order; for (let i = 0; i < n; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, new THREE.Color(1, 1, 1)); } im.count = 0; w.scene.add(im); return w.own(im); };
    this.im = make(shell, glow, BOLTS); this.rims = make(rim, rimMat, RINGS, 3); this.discs = make(disc, discMat, RINGS, 3);
  }
  bolt(from: THREE.Vector3, dir: THREE.Vector3, o: Parameters<WorldApi['bolt']>[2] = {}) {
    const b = this.bolts.find((x) => !x.on) ?? this.bolts.reduce((a, x) => (x.life < a.life ? x : a)); b.on = true; b.p.copy(from); b.v.copy(dir).normalize().multiplyScalar(o.speed ?? 15); b.life = 4; b.dmg = o.damage ?? 8; b.size = o.size ?? 1; b.color.set(o.color ?? 0x7dff5a).multiplyScalar(2.2);
    this.w.fx.light(from, o.color ?? 0x7dff5a, 3 * b.size, 7, 0.07);
  }
  warn(at: THREE.Vector3, r: number, sec: number, color = 0xff3a1c) { const x = this.rings.find((q) => q.t <= 0) ?? this.rings[0]!; x.p.copy(at); if ((x.slope = this.w.slope(at))) x.p.y = x.slope.y; x.p.y += 0.06; x.r = r; x.t = x.max = sec; x.color.set(color).multiplyScalar(1.5); this.ringing = true; }
  missile(from: THREE.Vector3, dir: THREE.Vector3, o: Parameters<WorldApi['missile']>[2] = {}): Prop {
    const p = this.w.spawn('bot_rocket', from) as PropImpl, speed = o.speed ?? 9; this.w.fx.smoke(from, _t.copy(dir).multiplyScalar(-2), 0.7, 0xdddddd, 1);
    this.missiles.push({ prop: p, v: dir.clone().normalize().multiplyScalar(speed * 0.55), speed, life: 7, dmg: o.damage ?? 26, radius: o.radius ?? 3.6, homing: o.homing ?? 0.7, by: o.by, puff: 0, loop: this.w.audio.loop('rocket_fly', { pos: from, gain: 0.5 }) }); return p;
  }
  /** Does the path from a to a+d*len pass through the player? Distance along it, or -1. */
  private grazes(a: THREE.Vector3, d: THREE.Vector3, len: number, r: number) {
    const f = this.w.playerPos, x = f.x - a.x, z = f.z - a.z, h = d.x * d.x + d.z * d.z, t = h > 1e-6 ? Math.min(len, Math.max(0, (x * d.x + z * d.z) / h)) : 0, y = a.y + d.y * t; return y > f.y - r && y < f.y + 1.8 + r && Math.hypot(x - d.x * t, z - d.z * t) < r ? t : -1;
  }
  update(dt: number) {
    const w = this.w; let top = 0;
    for (let i = 0; i < BOLTS; i++) {
      const b = this.bolts[i]!; if (!b.on) { if (i < this.live) this.im.setMatrixAt(i, ZERO); continue; } const len = b.v.length() * dt; _d.copy(b.v).normalize(); b.life -= dt;
      const h = w.raycast(b.p, _d, len + 0.05, undefined, SOLID | GROUP.LIGHT), t = this.grazes(b.p, _d, len, REACH + 0.05 * b.size);
      if (t >= 0 && (!h || t < h.dist)) { b.on = false; w.hurt(b.dmg, b.p.clone().addScaledVector(_d, -2)); w.fx.burst(b.p.addScaledVector(_d, t - 0.5), 'sparks', 5, 0.6); this.im.setMatrixAt(i, ZERO); continue; }
      if (h) {
        b.on = false; w.spark(h.point, 0.6); const m = h.surf.kind === 'prop' ? h.surf.prop.def.material : h.surf.kind === 'static' ? h.surf.material : 'metal'; w.fx.impact(h.point, h.normal, m, 0.7); w.fx.light(h.point, 0x9dff7a, 2, 4, 0.08); w.audio.play('zap', { pos: h.point, gain: 0.16, pitch: rand(1.3, 1.8) });
        if (h.surf.kind === 'prop') { const q = h.surf.prop; w.push(q, _t.copy(_d).multiplyScalar(Math.min(6, q.mass * 3)), h.point); w.damage(q, { damage: 12 + b.dmg, point: h.point, normal: h.normal, dir: _d.clone(), source: 'bullet', foe: true }); } this.im.setMatrixAt(i, ZERO); continue;
      }
      b.p.addScaledVector(_d, len); if (b.life <= 0) b.on = false; this.im.setMatrixAt(i, b.on ? _m.compose(b.p, _q.setFromUnitVectors(Z, _d), _s.setScalar(b.size)) : ZERO); this.im.setColorAt(i, b.color); if (b.on) top = i + 1;
    }
    if (top || this.live) { this.im.count = Math.max(top, this.live); this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor!.needsUpdate = true; this.im.visible = top > 0; this.live = top; }
    if (this.ringing) {
      this.ringing = false; let top = 1; this.rings.forEach((x, i) => { x.t -= dt; const on = x.t > 0; if (on) { this.ringing = true; top = i + 1; } const k = 1 - x.t / x.max, blink = k > 0.7 && Math.sin(x.t * 40) > 0 ? 0.5 : 1; this.rims.setMatrixAt(i, on ? lay(_m.makeScale(x.r, 1, x.r).setPosition(x.p), x.p, x.slope) : ZERO); this.discs.setMatrixAt(i, on ? lay(_m.makeScale(x.r * k, 1, x.r * k).setPosition(x.p), x.p, x.slope) : ZERO); this.rims.setColorAt(i, x.color); this.discs.setColorAt(i, glowing.copy(x.color).multiplyScalar(blink)); });
      for (const m of [this.rims, this.discs]) { m.count = top; m.visible = this.ringing; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
    }
    for (const m of [...this.missiles]) {
      const p = m.prop; if (!p.alive) { this.lose(m); continue; } m.life -= dt; const eye = w.playerEye; _t.copy(eye); _t.y -= 0.4; _t.sub(p.pos); const far = _t.length(); _t.normalize(); _d.copy(m.v).normalize();
      // Turns only so fast, and gives up close in: a step to the side beats it.
      if (far > 2.5) { const a = _d.angleTo(_t), k = a > 1e-3 ? Math.min(1, (m.homing * dt) / a) : 1; _d.lerp(_t, k).normalize(); } const sp = Math.min(m.speed, m.v.length() + m.speed * 1.2 * dt), len = sp * dt; m.v.copy(_d).multiplyScalar(sp);
      const h = w.raycast(p.pos, _d, len + 0.15, undefined, SOLID | GROUP.LIGHT), hit = this.grazes(p.pos, _d, len, 0.6) >= 0;
      if (h || hit || m.life <= 0) { const at = (h && !hit ? h.point.addScaledVector(h.normal, 0.1) : p.pos.clone().addScaledVector(_d, len)); this.lose(m); w.vanish(p); w.explode(at, { style: 'rocket', radius: m.radius, damage: 260, force: 9, hurt: m.dmg, by: m.by }); continue; }
      p.pos.addScaledVector(_d, len); p.quat.setFromUnitVectors(Z, _d); w.place(p); w.mech.draw(p); m.loop.set({ pos: p.pos, gain: 0.5 });
      if ((m.puff -= dt) <= 0) { m.puff = 0.07; w.fx.smoke(p.pos, _t.set(rand(-0.2, 0.2), 0.3, rand(-0.2, 0.2)), 0.2, 0xb8b8b8, 0.6); /* thin: eight of these in a row hid whoever fired them, for as long as you were meant to shoot him */ w.fx.flame(p.pos, _t.copy(m.v).multiplyScalar(-0.2), 0.2); }
    }
  }
  private lose(m: Missile) { const i = this.missiles.indexOf(m); if (i >= 0) this.missiles.splice(i, 1); m.loop.stop(); }
  /** Not a sound until the next frame. */ hush() { for (const m of this.missiles) m.loop.set({ gain: 0 }); }
  /** Peace: nothing left in the air. */
  clear() { for (const b of this.bolts) b.on = false; for (const m of [...this.missiles]) { this.lose(m); if (m.prop.alive) this.w.vanish(m.prop); } }
}
const glowing = new THREE.Color();
