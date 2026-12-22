import * as THREE from 'three';
import type { LoopHandle, ProjectileKind, WeaponStats } from '../core/types';
import { Sculpt } from '../core/sculpt';
import { rand } from '../core/math';
import type { PropImpl, World } from './world';

interface P { k: ProjectileKind; o: THREE.Object3D | null; p: THREE.Vector3; v: THREE.Vector3; life: number; s: WeaponStats['splash']; dmg: number; bounces: number; hit: Set<PropImpl>; loop: LoopHandle | null; trail: number; spin: number }
const G: Partial<Record<ProjectileKind, number>> = { grenade: 9, bowling: 9, toast: 8, nuke: 5, firework: 1.5 };
const LIFE: Partial<Record<ProjectileKind, number>> = { flame: 0.62, grenade: 2.2, bowling: 7, toast: 5, firework: 1.6, rocket: 6, nuke: 9 };
const DEFAULTS: Partial<Record<ProjectileKind, WeaponStats['splash']>> = {
  rocket: { radius: 6, damage: 700, force: 14, style: 'he' }, grenade: { radius: 5, damage: 380, force: 12, style: 'he' }, firework: { radius: 5, damage: 160, force: 9, style: 'firework' },
  nuke: { radius: 28, damage: 6000, force: 30, style: 'nuke' },
};
const protos = new Map<ProjectileKind, THREE.Object3D>();
function mesh(k: ProjectileKind): THREE.Object3D | null {
  if (k === 'flame' || k === 'bullet' || k === 'rail') return null;
  let m = protos.get(k);
  if (!m) {
    const s = new Sculpt();
    if (k === 'rocket') s.cyl(['paint', '#4a5a34'], 0.045, 0.045, 0.4, undefined, 'z').cone(['paint', '#6d7f45'], 0.075, 0.2, { p: [0, 0, -0.28], r: [-Math.PI / 2, 0, 0] }).box(['steel', '#888'], 0.2, 0.008, 0.09, { p: [0, 0, 0.18] }).box(['steel', '#888'], 0.008, 0.2, 0.09, { p: [0, 0, 0.18] }).sphere(['glow', '#ffb347'], 0.05, { p: [0, 0, 0.22] }, 8);
    else if (k === 'grenade') s.capsule(['paint', '#55632f'], 0.035, 0.05, undefined, 'z').cyl(['gold', '#d9a441'], 0.036, 0.036, 0.02, undefined, 'z');
    else if (k === 'bowling') s.sphere(['ceramic', '#3b1a78'], 0.12, undefined, 20).sphere(['matte', '#000'], 0.018, { p: [0, 0.112, 0] }, 6).sphere(['matte', '#000'], 0.018, { p: [0.035, 0.108, 0.02] }, 6);
    else if (k === 'firework') s.cyl(['paint', '#e6263c'], 0.03, 0.03, 0.22, undefined, 'z').cone(['paint', '#ffd23f'], 0.04, 0.09, { p: [0, 0, -0.15], r: [-Math.PI / 2, 0, 0] }).cyl(['wood', '#c9a26b'], 0.005, 0.005, 0.4, { p: [0.03, 0, 0.18] }, 'z', 5).sphere(['glow', '#fff0a0'], 0.03, { p: [0, 0, 0.13] }, 6);
    else if (k === 'toast') s.rbox(['matte', '#c98a4a'], 0.12, 0.12, 0.018, 0.008).rbox(['matte', '#8a5524'], 0.13, 0.13, 0.014, 0.007);
    else if (k === 'nuke') s.sphere(['paint', '#e8d21d'], 0.15, { s: [1, 1, 1.5] }).cyl(['paint', '#222'], 0.153, 0.153, 0.05, undefined, 'z').cone(['steel', '#888'], 0.12, 0.18, { p: [0, 0, 0.25], r: [-Math.PI / 2, 0, 0] }).box(['steel', '#666'], 0.36, 0.01, 0.12, { p: [0, 0, 0.27] }).box(['steel', '#666'], 0.01, 0.36, 0.12, { p: [0, 0, 0.27] });
    protos.set(k, (m = s.build()));
  }
  return m.clone();
}
const _d = new THREE.Vector3(), _t = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, -1);

/** Everything that flies slower than a bullet. */
export class Projectiles {
  private list: P[] = [];
  constructor(private w: World, private onHit: (kill: boolean) => void) {}
  add(k: ProjectileKind, p: THREE.Vector3, v: THREE.Vector3, s?: WeaponStats['splash'], dmg = 50) {
    if (this.list.length > 160) this.kill(this.list[0]!);
    const o = mesh(k); if (o) this.w.scene.add(o);
    this.list.push({ k, o, p: p.clone(), v: v.clone(), life: (LIFE[k] ?? 5) * (k === 'firework' || k === 'flame' ? rand(0.75, 1.15) : 1), s: s ?? DEFAULTS[k], dmg, bounces: 0, hit: new Set(), loop: k === 'rocket' || k === 'nuke' ? this.w.audio.loop('rocket_fly', { pos: p, gain: 0.6 }) : null, trail: 0, spin: rand(4, 14) });
    if (k === 'firework') this.w.audio.play('firework_whistle', { pos: p, gain: 0.5, pitch: rand(0.85, 1.25) });
  }
  private kill(x: P) { const i = this.list.indexOf(x); if (i >= 0) this.list.splice(i, 1); x.o?.removeFromParent(); x.loop?.stop(); }
  private boom(x: P) { this.kill(x); if (x.s) this.w.explode(x.p, x.s); }
  update(dt: number) {
    const fx = this.w.fx;
    for (const x of [...this.list]) {
      x.life -= dt; x.v.y -= (G[x.k] ?? 0) * dt; if (x.k === 'flame') x.v.multiplyScalar(1 - 1.6 * dt); if (x.k === 'rocket') x.v.multiplyScalar(1 + 0.9 * dt);
      if (x.k === 'firework') { x.v.x += rand(-14, 14) * dt; x.v.y += rand(-12, 14) * dt; x.v.z += rand(-14, 14) * dt; }
      const dist = x.v.length() * dt; _d.copy(x.v).normalize();
      const h = dist > 1e-5 ? this.w.raycast(x.p, _d, dist + (x.k === 'bowling' ? 0.12 : 0.03), x.hit) : null;
      if (h) {
        const prop = h.surf.kind === 'prop' ? h.surf.prop : null;
        if (x.k === 'rocket' || x.k === 'firework' || x.k === 'nuke' || (x.k === 'grenade' && prop)) { x.p.copy(h.point).addScaledVector(h.normal, 0.05); if (prop) { this.w.damage(prop, { damage: x.dmg, point: h.point, normal: h.normal, dir: _d.clone(), source: 'bullet', impulse: 0 }); this.onHit(!prop.alive); } this.boom(x); continue; }
        if (x.k === 'flame') { if (prop) { this.w.damage(prop, { damage: x.dmg, point: h.point, normal: h.normal, dir: _d.clone(), source: 'fire', incendiary: true, impulse: 0 }); this.onHit(!prop.alive); } if (Math.random() < 0.25) fx.flame(h.point, _t.set(0, 1, 0), 0.6); this.kill(x); continue; }
        if (prop) {
          x.hit.add(prop); const imp = _d.clone().multiplyScalar(x.k === 'bowling' ? 260 : 6);
          this.w.push(prop, imp, h.point); this.w.damage(prop, { damage: x.dmg, point: h.point, normal: h.normal, dir: _d.clone(), source: 'bullet', impulse: 0 }); this.onHit(!prop.alive);
          this.w.audio.play(x.k === 'toast' ? 'hit_paper' : 'thud', { pos: h.point, gain: 0.8 });
          if (x.k === 'bowling') { x.v.multiplyScalar(prop.alive ? 0.55 : 0.94); if (!prop.alive) { x.p.addScaledVector(_d, dist * 0.5); if (x.o) x.o.position.copy(x.p); continue; } }
          else { fx.burst(h.point, 'toast', 5, 0.6); this.kill(x); continue; }
        }
        // bounce
        x.p.copy(h.point).addScaledVector(h.normal, x.k === 'bowling' ? 0.13 : 0.05); const vn = x.v.dot(h.normal);
        x.v.addScaledVector(h.normal, -vn * (x.k === 'bowling' ? 1.35 : 1.45)); x.v.multiplyScalar(x.k === 'bowling' ? 0.97 : 0.7); x.bounces++;
        if (Math.abs(vn) > 2.5) this.w.audio.play(x.k === 'grenade' ? 'clank' : x.k === 'toast' ? 'hit_paper' : 'thud', { pos: x.p, gain: 0.5 });
        if (x.bounces > 25) x.life = Math.min(x.life, 0.6);
      } else x.p.addScaledVector(x.v, dt);
      if (x.life <= 0) { if (x.k === 'grenade' || x.k === 'firework' || x.k === 'rocket' || x.k === 'nuke') this.boom(x); else this.kill(x); continue; }
      if (x.o) { x.o.position.copy(x.p); if (x.k === 'bowling' || x.k === 'toast' || x.k === 'grenade') { x.o.rotation.x -= x.spin * dt; x.o.rotation.y += x.spin * 0.3 * dt; } else x.o.quaternion.setFromUnitVectors(Z, _d); }
      x.loop?.set({ pos: x.p });
      if ((x.trail -= dt) <= 0) {
        x.trail = 0.022;
        if (x.k === 'rocket' || x.k === 'nuke') { fx.smoke(x.p, _t.copy(x.v).multiplyScalar(-0.03).add({ x: rand(-0.4, 0.4), y: rand(0.5), z: rand(-0.4, 0.4) } as THREE.Vector3), x.k === 'nuke' ? 0.5 : 0.32, 0xbbbbbb, 1.1); fx.flame(x.p, _t.copy(x.v).multiplyScalar(-0.05), 0.16); }
        else if (x.k === 'firework') fx.burst(x.p, 'sparks', 2, 0.35);
        else if (x.k === 'flame') { x.trail = 0.05; fx.flame(x.p, _t.copy(x.v).multiplyScalar(0.7), 0.25 + (0.62 - x.life) * 1.3); }
        else if (x.k === 'grenade') fx.smoke(x.p, _t.set(0, 0.2, 0), 0.1, 0x999999, 0.5);
      }
    }
  }
  clear() { for (const x of [...this.list]) this.kill(x); }
}
