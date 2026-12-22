import * as THREE from 'three';
import type { HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import type { PropId } from '../../core/catalog';
import { clamp, rand } from '../../core/math';
import { Sculpt } from '../../core/sculpt';

export type RobotDef = PropDef & { id: PropId };
/** A named moving part of this robot. Animate it freely: rotation, position, visible. */
export const node = (p: Prop, name: string) => p.object?.getObjectByName(name);
/** Model space to world: muzzles, claws, exhausts. */
export const local = (p: Prop, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).multiplyScalar(p.scale).applyQuaternion(p.quat).add(p.pos);
/** World position of a named node, plus an offset in its own space. Follows its animation. */
export function tip(p: Prop, name: string, x = 0, y = 0, z = 0) { const o = node(p, name); if (!o) return p.center.clone(); o.updateWorldMatrix(true, false); return o.localToWorld(new THREE.Vector3(x, y, z)); }
/** Direction from a muzzle to the player's chest. `lead` 0..1 of a perfect lead at `speed` m/s; `miss` in radians. Somebody on a phone who keeps moving should mostly be missed. */
export function aim(w: WorldApi, from: THREE.Vector3, speed = 15, lead = 0.35, miss = 0.03) {
  const to = w.playerEye.clone(); to.y -= 0.3; const t = to.distanceTo(from) / speed; to.addScaledVector(w.playerVel, t * lead); to.y = clamp(to.y, w.playerPos.y + 0.4, w.playerPos.y + 1.8);
  return to.sub(from).normalize().add(new THREE.Vector3(rand(-miss, miss), rand(-miss, miss) * 0.6, rand(-miss, miss))).normalize();
}
/** Fly to bits: the named nodes come off as debris, with sparks and smoke. Return the result from onDestroy so the usual shatter is skipped. */
export function scrap(p: Prop, h: HitInfo, w: WorldApi, nodes: string[], power = 1) {
  const kick = h.source === 'blast' ? 6 : 3.2; for (const n of nodes) { const o = node(p, n); if (!o || o.parent === null || !o.visible) continue; w.debris(o, { vel: h.dir.clone().multiplyScalar(kick).add(new THREE.Vector3(rand(-2.5, 2.5), rand(2, 5), rand(-2.5, 2.5)).multiplyScalar(power)), material: 'metal', life: rand(5, 8), trail: Math.random() < 0.4 ? 'smoke' : undefined }); }
  w.fx.burst(p.center, 'sparks', 22, 1.2 * power); w.fx.smoke(p.center, new THREE.Vector3(0, 1.2, 0), 0.8 * power, 0x3a3a40, 1.6); w.fx.light(p.center, 0xffc070, 6, 8, 0.12); w.audio.play('bot_die', { pos: p.center, gain: 0.7, pitch: clamp(1.4 - p.size.y * 0.25, 0.4, 1.3) * rand(0.9, 1.1) }); w.audio.play('break_metal', { pos: p.center, gain: 0.8 }); return true;
}
/** What w.missile fires. Lives here because the core depends on it. Faces +Z, shot down by anything. */
export const ROCKET: RobotDef = {
  id: 'bot_rocket', name: 'Return to Sender', value: 60, hp: 14, material: 'metal', mass: 12, counts: false, bot: { weight: 0, r: 0.2, h: 0.3, speed: 9, stagger: Infinity, knock: 0 },
  model: () => new Sculpt().cyl(['paint', '#7a2230'], 0.1, 0.1, 0.62, undefined, 'z', 10).cone(['paint', '#e8e2d2'], 0.1, 0.24, { p: [0, 0, 0.43], r: [Math.PI / 2, 0, 0] }).box(['gunmetal', '#5a5f66'], 0.44, 0.015, 0.18, { p: [0, 0, -0.24] }).box(['gunmetal', '#5a5f66'], 0.015, 0.44, 0.18, { p: [0, 0, -0.24] }).sphere(['glow', '#ffb347'], 0.09, { p: [0, 0, -0.34] }, 8).build(),
  colliders: [{ k: 'ball', r: 0.3 }], // generous: hitting one should feel clever, not lucky
  onDestroy(p, _h, w) { w.explode(p.center, { style: 'rocket', radius: 2.6, damage: 160, force: 7 }); return true; },
};
