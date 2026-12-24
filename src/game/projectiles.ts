import * as THREE from 'three';
import type { HitInfo, LoopHandle, ProjectileKind, WeaponStats } from '../core/types';
import { Sculpt } from '../core/sculpt';
import { rand } from '../core/math';
import type { World } from './world';
import type { Beat, Beats } from './tally';

interface P { k: ProjectileKind; o: THREE.Object3D | null; p: THREE.Vector3; v: THREE.Vector3; life: number; s: WeaponStats['splash']; dmg: number; mine: boolean; loop: LoopHandle | null; trail: number; spin: number; beat: Beat | null; aim?: HitInfo['aim']; build?: string }
const G: Partial<Record<ProjectileKind, number>> = { grenade: 9, nukelet: 5, tank: 12, firework: 1.5, nuke: 0.7 };
const LIFE: Partial<Record<ProjectileKind, number>> = { grenade: 2.2, nukelet: 6, firework: 1.6, rocket: 6, nuke: 7 };
/** Share of the blast that finishes plated things. A direct hit always does, unless it came off a belt and missed the soft spot: then all of it counts as far off. */
const CORE = 0.2, CORE_NUKE = 0.5;
const DEFAULTS: Partial<Record<ProjectileKind, WeaponStats['splash']>> = {
  rocket: { radius: 6, damage: 700, force: 14, style: 'he' }, grenade: { radius: 5, damage: 380, force: 12, style: 'he' }, firework: { radius: 5, damage: 160, force: 9, style: 'firework' },
  tank: { radius: 4, damage: 200, force: 8, style: 'fuel' }, nuke: { radius: 32, damage: 9000, force: 34, style: 'nuke' }, nukelet: { radius: 4.4, damage: 2000, force: 18, style: 'nukelet' },
};
/** The empty one leaves a puddle that burns this long. */ const DREGS = 3;
const protos = new Map<ProjectileKind, THREE.Object3D>();
function mesh(k: ProjectileKind): THREE.Object3D | null {
  if (k === 'flame' /* that is Fuel's */ || k === 'bullet') return null;
  let m = protos.get(k);
  if (!m) {
    const s = new Sculpt();
    if (k === 'rocket') s.cyl(['paint', '#4a5a34'], 0.045, 0.045, 0.4, undefined, 'z').cone(['paint', '#6d7f45'], 0.075, 0.2, { p: [0, 0, -0.28], r: [-Math.PI / 2, 0, 0] }).box(['steel', '#888'], 0.2, 0.008, 0.09, { p: [0, 0, 0.18] }).box(['steel', '#888'], 0.008, 0.2, 0.09, { p: [0, 0, 0.18] }).sphere(['glow', '#ffb347'], 0.05, { p: [0, 0, 0.22] }, 8);
    else if (k === 'grenade') s.capsule(['paint', '#55632f'], 0.035, 0.05, undefined, 'z').cyl(['gold', '#d9a441'], 0.036, 0.036, 0.02, undefined, 'z');
    else if (k === 'tank') { for (const x of [-1, 1]) s.capsule(['paint', '#5d6a3c'], 0.045, 0.2, { p: [x * 0.05, 0, 0] }, 'z').cyl(['gold', '#c79a4a'], 0.012, 0.012, 0.03, { p: [x * 0.05, 0, 0.15] }, 'z', 10); s.capsule(['paint', '#c9b03a'], 0.021, 0.16, { p: [0, -0.04, 0] }, 'z'); }
    else if (k === 'firework') s.cyl(['paint', '#e6263c'], 0.03, 0.03, 0.22, undefined, 'z').cone(['paint', '#ffd23f'], 0.04, 0.09, { p: [0, 0, -0.15], r: [-Math.PI / 2, 0, 0] }).cyl(['wood', '#c9a26b'], 0.005, 0.005, 0.4, { p: [0.03, 0, 0.18] }, 'z', 5).sphere(['glow', '#fff0a0'], 0.03, { p: [0, 0, 0.13] }, 6);
    else if (k === 'nuke') s.sphere(['paint', '#5b6b3c'], 0.14, { s: [1, 1, 1.75] }, 20).cyl(['paint', '#e8d21d'], 0.1385, 0.1385, 0.045, { p: [0, 0, -0.04] }, 'z', 20).cyl(['steel', '#8a8f94'], 0.07, 0.09, 0.2, { p: [0, 0, 0.28] }, 'z').box(['paint', '#46532e'], 0.36, 0.01, 0.13, { p: [0, 0, 0.32] }).box(['paint', '#46532e'], 0.01, 0.36, 0.13, { p: [0, 0, 0.32] });
    else if (k === 'nukelet') { s.sphere(['paint', '#5b6b3c'], 0.05, { s: [1, 1, 1.8] }, 16).cyl(['paint', '#e8d21d'], 0.0495, 0.0495, 0.018, { p: [0, 0, -0.016] }, 'z', 16).cyl(['steel', '#8a8f94'], 0.02, 0.026, 0.08, { p: [0, 0, 0.1] }, 'z', 10); for (const q of [0, 1]) s.box(['paint', '#c4261a'], q ? 0.005 : 0.12, q ? 0.12 : 0.005, 0.05, { p: [0, 0, 0.12] }); }
    protos.set(k, (m = s.build())); if (k === 'nuke') m.scale.setScalar(2); // it is worth watching
  }
  return m.clone();
}
const _d = new THREE.Vector3(), _t = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, -1);

/** Everything that flies slower than a bullet. */
export class Projectiles {
  private list: P[] = [];
  constructor(private w: World, private onHit: (kill: boolean) => void, private beats?: Beats, /** Id of the build in his hands. */ private held?: () => string) {}
  /** `mine` = the player fired it, so hits light up the crosshair. */
  add(k: ProjectileKind, p: THREE.Vector3, v: THREE.Vector3, s?: WeaponStats['splash'], dmg = 50, mine = false, beat: Beat | null = null, aim?: HitInfo['aim']) {
    if (this.list.length > 160) this.kill(this.list[0]!);
    const o = mesh(k); if (o) this.w.scene.add(o);
    this.list.push({ k, o, p: p.clone(), v: v.clone(), life: (LIFE[k] ?? 5) * (k === 'firework' ? rand(0.75, 1.15) : 1), s: s ?? DEFAULTS[k], dmg, mine, loop: k === 'rocket' || k === 'nuke' ? this.w.audio.loop('rocket_fly', { pos: p, gain: 0.6 }) : null, trail: 0, spin: rand(4, 14), beat, aim, build: mine ? this.held?.() : undefined });
    if (k === 'firework') this.w.audio.play('firework_whistle', { pos: p, gain: 0.5, pitch: rand(0.85, 1.25) });
  }
  private kill(x: P) { const i = this.list.indexOf(x); if (i >= 0) this.list.splice(i, 1); x.o?.removeFromParent(); x.loop?.stop(); }
  private boom(x: P, weak = false) { this.kill(x); if (x.k === 'tank') this.w.fuel.spill(x.p, DREGS, true); if (x.s) { if (x.beat && !x.beat.good) for (const q of this.w.near(x.p, x.s.radius)) this.beats?.touch(x.beat, q, true); if (this.w.explode(x.p, x.mine ? { ...x.s, gun: true, build: x.build, core: x.k === 'nuke' ? CORE_NUKE : x.aim && !weak ? -1 : CORE } : x.s)) this.beats?.graze(x.beat); } }
  update(dt: number) {
    const fx = this.w.fx;
    for (const x of [...this.list]) {
      if (!Number.isFinite(x.p.x + x.p.y + x.p.z + x.v.x + x.v.y + x.v.z)) { this.kill(x); continue; }
      x.life -= dt; x.v.y -= (G[x.k] ?? 0) * dt; if (x.k === 'rocket' || (x.k === 'nuke' && x.v.lengthSq() < 95 * 95)) x.v.multiplyScalar(1 + 0.9 * dt);
      if (x.k === 'firework') { x.v.x += rand(-14, 14) * dt; x.v.y += rand(-12, 14) * dt; x.v.z += rand(-14, 14) * dt; }
      const dist = x.v.length() * dt; _d.copy(x.v).normalize();
      const h = dist > 1e-5 ? this.w.raycast(x.p, _d, dist + 0.03) : null; if (x.mine && dist > 1e-5 && this.w.prune(x.p, _d, h ? h.dist : dist, { damage: x.dmg, build: x.build })) this.beats?.graze(x.beat);
      if (h) {
        const prop = h.surf.kind === 'prop' ? h.surf.prop : null, part = h.surf.kind === 'prop' ? h.surf.part : undefined;
        if (x.k === 'rocket' || x.k === 'nuke' || x.k === 'nukelet' || x.k === 'firework' || (x.k === 'grenade' && (prop || (h.surf.kind === 'static' && (h.surf.bell ?? this.w.bellAt(h.point, _d))) /* a sign breaks too */))) { x.p.copy(h.point).addScaledVector(h.normal, 0.05); if (prop) { const air = x.mine && this.w.airborne(prop), bit = this.w.damage(prop, { damage: x.dmg, point: h.point, normal: h.normal, dir: _d.clone(), source: 'bullet', impulse: 0, part, air, shell: true, aim: x.aim, build: x.build }); this.beats?.touch(x.beat, prop, bit); if (x.mine && bit) this.onHit(!prop.alive); } else if (x.k !== 'nuke' /* the blast is enough, and it has to find the house standing */ && h.surf.kind === 'static' && h.surf.of) this.w.damage(h.surf.of, { damage: x.dmg, point: h.point, normal: h.normal, dir: _d.clone(), source: 'bullet', shell: true, build: x.build }); this.boom(x, !!prop && !!part && !!prop.def.parts?.some((z) => z.weak && z.name === part)); continue; }
        if (x.k === 'tank') { x.p.copy(h.point).addScaledVector(h.normal, 0.05); this.boom(x); continue; }
        // grenade bounce off scenery
        x.p.copy(h.point).addScaledVector(h.normal, 0.05); const vn = x.v.dot(h.normal);
        x.v.addScaledVector(h.normal, -vn * 1.45); x.v.multiplyScalar(0.7);
        if (Math.abs(vn) > 2.5) this.w.audio.play('clank', { pos: x.p, gain: 0.5 });
      } else x.p.addScaledVector(x.v, dt);
      // Over the fence is not out of the game: anything explosive that leaves the map goes off at ground level, close enough to enjoy.
      if (!h && x.p.y < 0 && x.v.y < 0) { const c = this.w.playerPos, far = x.k === 'nuke' ? 55 : 90; x.p.y = 0.1; _t.set(x.p.x - c.x, 0, x.p.z - c.z); if (_t.length() > far) { _t.setLength(far); x.p.x = c.x + _t.x; x.p.z = c.z + _t.z; } this.boom(x); continue; }
      if (!h && x.k === 'nuke' && x.p.distanceToSquared(this.w.playerPos) > 100 * 100) { this.boom(x); continue; } // missed everything: still a show
      if (x.life <= 0) { this.boom(x); continue; }
      if (x.o) { x.o.position.copy(x.p); if (x.k === 'grenade' || x.k === 'tank') { x.o.rotation.x -= x.spin * dt; x.o.rotation.y += x.spin * 0.3 * dt; } else x.o.quaternion.setFromUnitVectors(Z, _d); }
      x.loop?.set({ pos: x.p });
      if ((x.trail -= dt) <= 0) {
        x.trail = 0.022;
        if (x.k === 'rocket') { fx.smoke(x.p, _t.copy(x.v).multiplyScalar(-0.03).add({ x: rand(-0.4, 0.4), y: rand(0.5), z: rand(-0.4, 0.4) } as THREE.Vector3), 0.32, 0xbbbbbb, 1.1); fx.flame(x.p, _t.copy(x.v).multiplyScalar(-0.05), 0.16); }
        else if (x.k === 'nuke') fx.smoke(x.p, _t.set(rand(-0.2, 0.2), 0.3, rand(-0.2, 0.2)), 0.3, 0x4a4540, 1.5), fx.flame(x.p, _t.copy(x.v).multiplyScalar(-0.06), 0.32);
        else if (x.k === 'nukelet') fx.smoke(x.p, _t.set(rand(-0.1, 0.1), 0.2, rand(-0.1, 0.1)), 0.11, 0x5a544e, 0.7);
        else if (x.k === 'firework') fx.burst(x.p, 'sparks', 2, 0.35);
        else if (x.k === 'grenade' || x.k === 'tank') fx.smoke(x.p, _t.set(0, 0.2, 0), 0.1, 0x999999, 0.5);
      }
    }
  }
  clear() { for (const x of [...this.list]) this.kill(x); }
}
