import * as THREE from 'three';
import type { HitInfo, Prop, WorldApi } from '../../core/types';
import { clamp, damp, rand } from '../../core/math';
import { node } from './core';
import { fling, gait, glow } from './kit';

/** What both bosses share: heavy feet, attack modes, floor thumps, and going out in stages. */
const _v = new THREE.Vector3();
export const angleTo = (p: Prop, q: THREE.Vector3) => Math.atan2(q.x - p.pos.x, q.z - p.pos.z);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A point `d` metres from the boss at compass angle `a`, `y` above its feet. */
export const ahead = (p: Prop, a: number, d: number, y = 0) => new THREE.Vector3(p.pos.x + Math.sin(a) * d, p.pos.y + y, p.pos.z + Math.cos(a) * d);
export const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
/** Next thing to do, for `t` seconds. s.T remembers how long it was meant to take. */
export const mode = (p: Prop, m: string, t = 0) => { const s = p.state; s.mode = m; s.t = s.T = t; };
/** 0..1 through the current mode. */
export const prog = (p: Prop) => clamp(1 - p.state.t / (p.state.T || 1));
/** Smooth a pose value held in state. */
export const ease = (p: Prop, k: string, to: number, sp: number, dt: number): number => (p.state[k] = damp(p.state[k] ?? to, to, sp, dt));
export const turn = (p: Prop, n: string, x: number, y = 0, z = 0) => node(p, n)?.rotation.set(x, y, z);

/**
 * Too close for a fair fight: takes a few steps back, still looking at you. A corner with a boss in it would otherwise be the end. True while he does. Only once he sees you: backing off from the far side of a crate went on for ever.
 * Straight back if there is room, else to one side of it. With walls all round he leans on one: better him in the plaster than you in the corner.
 */
export function room(p: Prop, w: WorldApi, dt: number, d: number, near: number, speed: number) {
  const s = p.state; if (d < near && !(s.back > 0)) { s.back = 1.1; s.bend = 0; } if (!((s.back = (s.back ?? 0) - dt) > 0)) return false;
  const a = angleTo(p, w.playerPos) + Math.PI, shut = (k: number) => walled(p, w, a + k, 1.75, 1.8, 0.8); if (shut(s.bend)) s.bend = [0, 0.9, -0.9, 1.5, -1.5].find((k) => !shut(k)) ?? 0;
  w.walk(p, ahead(p, a + s.bend, 4), { speed, face: w.playerEye }); return true;
}
/** Every boss standing, for the bar on the screen: there can be two of them. */
export const standing: Prop[] = [];
export function enlist(p: Prop, w: WorldApi) { standing.push(p); w.own({ stop() { const i = standing.indexOf(p); if (i >= 0) standing.splice(i, 1); } }); }

/** Every footfall is felt: dust under the foot that landed, a thump, and the floor shakes the closer you are. Returns the walk phase. */
export function tread(p: Prop, dt: number, w: WorldApi, every: number, side: number, shake: number) {
  const s = p.state, a0 = Math.floor(s.gait ?? 0), a = gait(p, dt, w, every, { sfx: 'bot_stomp', gain: 0.9, pitch: 1.2 - shake * 0.35 }); if (Math.floor(s.gait) === a0 || !(s.pace > 0.15)) return a;
  const y = p.bot!.yaw, k = Math.floor(s.gait) % 2 ? side : -side; _v.set(p.pos.x + Math.cos(y) * k, p.pos.y + 0.1, p.pos.z - Math.sin(y) * k); w.fx.burst(_v, 'dust', Math.round(5 + shake * 9), 0.8 + shake); w.shake(shake * clamp(1.35 - p.pos.distanceTo(w.playerPos) / 18)); s.foot = 1; return a;
}
/** Hit the floor: a ring of dust runs outwards, everything loose hops, and so do you if you are standing in it. */
export function thump(p: Prop, w: WorldApi, at: THREE.Vector3, r: number, hurt: number, knock = 7) {
  w.audio.play('bot_stomp', { pos: at, gain: 1, pitch: 0.75 }); w.audio.play('boom_small', { pos: at, gain: 0.6, pitch: 0.6 }); w.shake(1.25 * clamp(1.5 - at.distanceTo(w.playerPos) / 16, 0.15, 1)); w.fx.light(at.clone().setY(at.y + 0.5), 0xffb060, 8, r * 2, 0.15);
  for (let i = 0; i < 3; i++) w.after(i * 0.07, () => { for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283 + i * 0.3, q = r * (0.35 + i * 0.32); w.fx.burst(new THREE.Vector3(at.x + Math.sin(a) * q, at.y + 0.1, at.z + Math.cos(a) * q), 'dust', 3, 1.3); } });
  for (const q of w.near(at, r)) if (q !== p && !q.bot) { w.damage(q, { damage: 60, source: 'impact', foe: true }); if (q.alive && !q.def.fixed) w.push(q, new THREE.Vector3(0, Math.min(q.def.mass, 900) * 4, 0)); }
  if (flat(at, w.playerPos) < r && Math.abs(w.playerPos.y - at.y) < 1.2) w.hurt(hurt, at, { knock });
}
/** Smoke, sparks and the odd flame out of a failing machine. k 0..1 how badly it is going. */
export function ail(p: Prop, dt: number, w: WorldApi, k: number, y: number, r: number) {
  const s = p.state; if (k <= 0 || (s.ail = (s.ail ?? 0) - dt) > 0) return; s.ail = rand(0.1, 0.22) / (0.4 + k); const a = rand(6.28), q = ahead(p, a, r * rand(0.5, 1), y * rand(0.75, 1.15)); w.fx.smoke(q, new THREE.Vector3(rand(-0.3, 0.3), 1.6, rand(-0.3, 0.3)), 0.7 + k * 0.6, 0x2b2c30, 1.6);
  if (Math.random() < 0.35 * k + 0.1) { w.fx.burst(q, 'sparks', 7, 1.2); w.fx.light(q, 0xffb050, 4, 6, 0.08); if (Math.random() < 0.4) w.audio.play('zap', { pos: q, gain: 0.35, pitch: rand(0.7, 1.2) }); } if (Math.random() < 0.3 * k) w.fx.flame(q, new THREE.Vector3(0, 1.4, 0), 0.5);
}
/** Calm colours, lights and lines off: on stagger, on death, after an attack. */
export const relax = (p: Prop, w: WorldApi) => { glow(p, 0); sight(w, 0, false); sight(w, 1, false); };
/** Aiming line. Slots 10 and 11 of the laser pool: the player's own never get that high. */
export const sight = (w: WorldApi, n: 0 | 1, on: boolean, a = _v, b = _v) => w.fx.laser(10 + n, a, b, 0xff4a20, on);

/**
 * What stands there once the health bar is empty: same pose, no longer a robot. `tick` animates it for `seconds` (o is the model, t the time so far), then `end` takes it apart.
 * Everything in here is the player's doing, so whatever it takes with it pays.
 */
export function husk(p: Prop, w: WorldApi, seconds: number, tick: (o: THREE.Object3D, t: number, dt: number) => void, end: (o: THREE.Object3D) => void) {
  const o = p.object!.clone(true), t0 = w.time; let last = 0; o.updateMatrixWorld(true); w.scene.add(o);
  const go = () => { const t = w.time - t0; if (t >= seconds) { end(o); o.removeFromParent(); return; } tick(o, t, t - last); last = t; o.updateMatrixWorld(true); w.after(0.001, go); }; go();
}
/** Do things on a timetable inside a husk's tick: cue(t, [[0.2, fn], ...]). */
export function cues(list: [number, () => void][]) { let i = 0; const l = [...list].sort((a, b) => a[0] - b[0]); return (t: number) => { while (i < l.length && t >= l[i]![0]) l[i++]![1](); }; }
/** Throw named parts of a husk up and out. They come down again. */
export function rain(p: Prop, o: THREE.Object3D, w: WorldApi, names: string[], power: number) {
  const q = { state: {}, object: o, center: p.center } as unknown as Prop, c = _v.set(o.position.x, 0, o.position.z).clone();
  for (const n of names) { const x = o.getObjectByName(n); if (!x) continue; const d = x.getWorldPosition(new THREE.Vector3()).sub(c).setY(0); if (d.lengthSq() < 0.05) d.set(rand(-1, 1), 0, rand(-1, 1)); fling(q, n, w, d.normalize(), power, { up: rand(2, 4.5), life: rand(7, 10), lights: rand(0.6, 1.6), trail: Math.random() < 0.6 ? 'smoke' : 'fire', spin: 4 }); }
}
/**
 * Bullets on plate, plate on robot: scales a hit by what it struck. `most` is about what he can lose in a second on the outside, `core` through the open door: ordinary guns never notice, a GAU-8 gets a fight instead of
 * a three second one. Three accounts, so that hosing the belly does not spoil the shot that matters: the outside (splinters and all), the core, and arms and rockets. No single hit takes more than a third of him, or a
 * quarter through the core, or the nuke would be the whole wave.
 */
const ARMS = 340;
export function soak(p: Prop, h: HitInfo, w: WorldApi, most: number, core: number, body: number, blast: number, zones: Record<string, number>) {
  if (h.source === 'script' || h.source === 'impact') return; const z = h.part && zones[h.part], s = p.state, m = (h.part && p.parts[h.part]?.alive && p.def.parts?.find((q) => q.name === h.part)?.mult) || 1; h.damage *= z || (h.part ? 1 : h.source === 'blast' ? blast : body);
  const k = h.part === 'core' ? 1 : h.shell || (h.part && !z) ? 2 : 0, l = (s.lost ??= [0, 0, 0]) as number[], q = Math.exp((s.lostT ?? 0) - w.time); s.lostT = w.time; for (let i = 0; i < 3; i++) l[i]! *= q;
  h.damage = Math.min(k === 1 ? p.def.hp / 4 / m : p.def.hp / 3, h.damage / (1 + (l[k]! / [most, core, ARMS][k]!) ** 4)); l[k]! += h.damage * m;
}
/** First line of a boss's onHit: a core with its door shut is just more of him. It never clangs, because his middle is where every thumb points. Pass the zones on to soak. */
export const closed = (p: Prop, h: HitInfo) => { if (h.part === 'core' && p.parts.core!.shut) h.part = undefined; };
type Ray = (o: THREE.Vector3, d: THREE.Vector3, max: number, skip: undefined, groups: number) => { dist: number } | null;
/** Where a shot really starts: at the muzzle, or on this side of whatever the arm is poking through. Moves `m` and returns it. 7 is everything a bolt hits. */
export function muzzle(p: Prop, w: WorldApi, m: THREE.Vector3) { const o = _v.set(p.pos.x, m.y, p.pos.z), d = m.clone().sub(o), l = d.length(), h = l > 0.01 && (w as unknown as { raycast?: Ray }).raycast?.call(w, o, d.divideScalar(l), l, undefined, 7); return h ? m.copy(o).addScaledVector(d, Math.max(0, h.dist - 0.08)) : m; }
/** Scenery within `len` metres at compass angle `a`, belly high and one belly wide. The world has a ray for this; it is just not part of what robots are usually told about. */
export function walled(p: Prop, w: WorldApi, a: number, len: number, y: number, r: number) { const ray = (w as unknown as { raycast?: Ray }).raycast; if (!ray) return false; const d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); for (const k of [0, -1, 1]) if (ray.call(w, new THREE.Vector3(p.pos.x + d.z * k * r, p.pos.y + y, p.pos.z - d.x * k * r), d, k ? len * 0.8 : len, undefined, 1)) return true; return false; }
