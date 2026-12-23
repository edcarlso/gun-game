import * as THREE from 'three';
import type { HitInfo, LoopHandle, LoopName, Prop, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { clamp, rand } from '../../core/math';
import { allow, doom, fling, puff, sc, ticking, v3, type Toss } from '../boom/kit';
import { FUSED, fuseModel } from '../smash/fuse';

export const CORAL: Surf = ['paint', '#ff4f63'], CREAM: Surf = ['paint', '#fff0d2'], TEAL: Surf = ['paint', '#1fb5a8'], YEL: Surf = ['paint', '#ffc42a'], BLUE: Surf = ['paint', '#3f6fe0'], PLUM: Surf = ['paint', '#6a3f9a'], NAVY: Surf = ['matte', '#2a2448'], DARK: Surf = ['gunmetal', '#3a3947'], STEEL: Surf = ['steel', '#c3c8d2'], CHROME: Surf = ['chrome', '#e4e8ee'], BRASS: Surf = ['gold', '#e8b545'], PLANK: Surf = ['wood', '#b57f4c'], PLANK2: Surf = ['wood', '#8c5d38'], BLACK: Surf = ['matte', '#17151d'];
/** Bulbs. All of them are paint that ignores the light: nothing here costs a lamp. */
export const WARM: Surf = ['glow', '#ffe2a0'], PINK: Surf = ['glow', '#ff86b4'], ICE: Surf = ['glow', '#a8ecff'], HOT: Surf = ['glow', '#ff3a22'], AMBER: Surf = ['glow', '#ffb02e'];
/** Six colours a ride comes in, the first is the one nobody wants. */
export const LIVERY = ['#ffc42a', '#ff4f63', '#1fb5a8', '#3f6fe0', '#ff8ab8', '#8a5bd0'] as const;
export const TAU = Math.PI * 2;
export const bulb = (s: Sculpt, c: Surf, x: number, y: number, z: number, r = 0.09) => s.ico(c, r, 0, { p: [x, y, z] });
export const HAZARD = { bg: '#ffc42a', fg: '#1a1420', border: '#1a1420' }, BOARD = { bg: '#fff0d2', fg: '#c2263f', border: '#c2263f' }, NIGHT = { bg: '#2a2448', fg: '#ffd98a', border: '#ffd98a' };

// ───────── what every ride knows about every other ride ─────────
interface Ride { /** Rides in the middle of leaving: two is a show, three is a slide show. */ out: number; /** Until when everything runs double, and when that began. */ surge: number; /** When each of the big ones went. */ gone: Record<string, number>; hum: Set<LoopHandle> }
const fairs = new WeakMap<WorldApi, Ride>();
export function fair(w: WorldApi): Ride { let f = fairs.get(w); if (!f) fairs.set(w, (f = { out: 0, surge: -9, gone: {}, hum: new Set() })); return f; }
export const actOf = (w: WorldApi) => (w as WorldApi & { act?: number }).act ?? 1;
/** 1, or 2 while the transformer is having its moment. Act three has let itself go. */
export const pep = (w: WorldApi) => (w.time < fair(w).surge ? 2.1 : 1) * (actOf(w) === 3 ? 0.4 : 1);
/** The angry seconds before a ride goes: 0..1 while it counts, -1 when it does not. A third ride at once is told to wait, and does, furiously. */
export function angry(p: Prop, dt: number, w: WorldApi): number {
  if (p.state.doom === undefined) return -1; const f = fair(w);
  if (p.state.doom - dt <= 0 && f.out >= 2 && (p.state.held = (p.state.held ?? 0) + dt) < 5) { p.hp = Math.max(p.hp, 1); return 1; }
  return ticking(p, dt, w) ? clamp(1 - p.state.doom / p.state.doomLen) : -1;
}
/** Ordinary doom, but nothing small finishes a big ride by standing next to it: what a neighbour throws counts for a third. */
export function sturdy(p: Prop, h: HitInfo, secs: number): boolean {
  if (p.state.doom !== undefined) return h.source !== 'script'; if ((h.source === 'blast' || h.source === 'chain') && h.damage < 260) h.damage *= 0.34; return doom(p, h, secs);
}
/** Marks a ride as leaving for `secs`; the last of them hands in the certificate. */
export function leave(w: WorldApi, key: string, secs: number, at: THREE.Vector3) {
  const f = fair(w); f.out++; f.gone[key] = w.time; w.after(secs, () => { f.out--; });
  const c = at.clone(); if (['wheel', 'shed', 'train'].every((k) => w.time - (f.gone[k] ?? -99) < 22)) { f.gone.wheel = -99; w.after(0.8, () => w.bonus(c, 'FULL REFUND', 3000)); }
}

// ───────── things that move by themselves ─────────
/** fn every frame until it says false. For a stunt that is over in seconds. */
export function drive(w: WorldApi, fn: (dt: number, t: number) => boolean | void) { const t0 = w.time; let last = t0; const tick = () => { const dt = Math.min(w.time - last, 0.05); last = w.time; if (fn(dt, w.time - t0) !== false) w.after(0, tick); }; w.after(0, tick); }
/** One moving part drawn n times in one call, each in its own colour. */
export class Herd {
  readonly im: THREE.InstancedMesh; readonly up: boolean[];
  constructor(w: WorldApi, parent: THREE.Object3D, geo: THREE.BufferGeometry, readonly n: number, tint?: readonly string[]) {
    this.im = new THREE.InstancedMesh(geo, FUSED, n); this.im.frustumCulled = false; this.up = Array.from({ length: n }, () => true); const c = new THREE.Color(); if (tint) for (let i = 0; i < n; i++) this.im.setColorAt(i, c.set(tint[i % tint.length]!)); parent.add(this.im); w.own({ dispose: () => { this.im.dispose(); } });
  }
  set(i: number, m: THREE.Matrix4) { this.im.setMatrixAt(i, this.up[i] ? m : NONE); }
  drop(i: number) { this.up[i] = false; this.im.setMatrixAt(i, NONE); this.done(); }
  done() { this.im.instanceMatrix.needsUpdate = true; }
}
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const geos = new Map<string, THREE.BufferGeometry>();
/** A model as one lump of geometry, made once. */
export function lump(key: string, build: () => THREE.Object3D): THREE.BufferGeometry { let g = geos.get(key); if (!g) { g = (fuseModel(build()).getObjectByName('fused') as THREE.Mesh).geometry; g.userData.shared = true; geos.set(key, g); } return g; }
export const near45 = (p: Prop, w: WorldApi) => p.pos.distanceToSquared(w.playerPos) < 2025;
/** True twenty times a second. */
export const beat = (p: Prop, dt: number) => { if ((p.state.beat = (p.state.beat ?? 0) - dt) > 0) return false; p.state.beat = 0.05; return true; };
/** Two sets of bulbs, never both. Dead ones stay dead. */
export function twinkle(p: Prop, w: WorldApi, fast = 1) { const s = p.state, a = (s.lA ??= p.object?.getObjectByName('litA')) as THREE.Object3D | undefined, b = (s.lB ??= p.object?.getObjectByName('litB')) as THREE.Object3D | undefined, on = Math.floor(w.time * 3 * fast + p.uid * 0.3) % 2 === 0, off = actOf(w) === 3 && Math.floor(w.time * 0.9 + p.uid) % 3 > 0; if (a) a.visible = on && !off; if (b) b.visible = !on; }
/** A noise that belongs to a ride and stops with it, or with the level. */
export function hum(p: Prop, w: WorldApi, n: LoopName, gain: number, pitch: number): LoopHandle { const h = w.own(w.audio.loop(n, { pos: p.center.clone(), gain, pitch })); let on = true; return { set: (o) => { if (on) h.set(o); }, stop: () => { if (on) { on = false; h.stop(); } } }; }

// ───────── wreckage ─────────
const PIECES = new Map<string, () => THREE.Object3D>();
/** Every piece of wreckage in the place, by name, so that all of them can be made before anybody needs one. */
export function piece(key: string, build: () => THREE.Object3D) { PIECES.set(key, build); return key; }
export function throwPiece(w: WorldApi, key: string, at: THREE.Vector3, vel: THREE.Vector3, o: Toss & { yaw?: number } = {}) { fling(w, key, PIECES.get(key)!, at, vel, { life: 8, mass: 30, ...o }); }
/** Models every piece once, in a world where nothing happens. Not the refinery's: that one only does it for whoever comes first. */
export function rehearsePark() { const nil = { scene: new THREE.Group(), debris: () => {} } as unknown as WorldApi; for (const [k, b] of PIECES) fling(nil, k, b, v3(), v3()); }
/** Seconds until something thrown from y with that upward speed is at `floor`, in this place's gravity. */
export const airtime = (y: number, vy: number, floor = 0.4) => { const h = Math.max(0, y - floor); return (vy + Math.sqrt(vy * vy + 24 * h)) / 12; };
/** Something heavy and visible that must not land on him: aims a throw so that it comes down at least `off` metres from where he stands. */
export function spare(w: WorldApi, at: THREE.Vector3, vel: THREE.Vector3, off = 3): THREE.Vector3 {
  const t = airtime(at.y, vel.y), x = at.x + vel.x * t - w.playerPos.x, z = at.z + vel.z * t - w.playerPos.z, d = Math.hypot(x, z); if (d < off && t > 0.05) { const k = (off + 0.5 - d) / t, l = d || 1; vel.x += (d ? x / l : 1) * k; vel.z += (z / l) * k; } return vel;
}
/** Rides hurt what came to visit, up to a point: a boss is only inconvenienced. Never him. */
export function squash(w: WorldApi, q: Prop, damage: number, at: THREE.Vector3, seen?: Set<number>) {
  if (seen) { if (seen.has(q.uid)) return; seen.add(q.uid); } const dir = q.center.clone().sub(at).setY(0.6).normalize(); if (q.def.bot) damage = Math.min(damage * 2, q.def.bot.boss ? q.def.hp * 0.22 : 1500); w.damage(q, { damage, source: 'chain', point: at.clone(), dir }); if (q.alive && !q.def.fixed) w.push(q, dir.multiplyScalar(q.def.mass * 4));
}
export const show = (w: WorldApi, at: THREE.Vector3, r: number, style: Parameters<typeof puff>[3]) => { if (allow(w, 'pk-show', 3, 0.15)) puff(w, at, r, style); };
export const dust = (w: WorldApi, at: THREE.Vector3, n = 20, r = 1.5) => { w.fx.burst(at, 'dust', n, 1.7); for (let i = 0; i < 4; i++) w.fx.smoke(v3(at.x + rand(-r, r), at.y + 0.2, at.z + rand(-r, r)), v3(rand(-1.5, 1.5), rand(0.4, 1.2), rand(-1.5, 1.5)), 1.3, 0x9a8a94, 1.6); };
export const model = (name = '') => sc(name);
/** A tall flat or thin thing going over about a line on the floor: `f` is which way, `o` is a detached object, `foot` a point of the hinge. Faster and faster, then `land`. Never solid. */
export function tip(w: WorldApi, o: THREE.Object3D, foot: THREE.Vector3, f: THREE.Vector3, secs: number, land: () => void, slide?: (k: number, out: THREE.Vector3) => void) {
  const p0 = o.position.clone(), q0 = o.quaternion.clone(), ax = v3(f.z, 0, -f.x), q = new THREE.Quaternion(), d = v3(), off = v3(); w.scene.add(o);
  drive(w, (_dt, t) => { const k = Math.min(1, t / secs); q.setFromAxisAngle(ax, (Math.PI / 2) * k ** 2.7); d.copy(p0).sub(foot).applyQuaternion(q); slide?.(k, off); o.position.copy(foot).add(d).add(off); o.quaternion.copy(q).multiply(q0); if (k >= 1) { land(); return false; } return true; });
}
/** Flattened wreckage that nobody has come to collect: lies about for a while, then sinks. */
export function linger(w: WorldApi, o: THREE.Object3D, secs = 8) { w.after(secs, () => { const y = o.position.y; drive(w, (_dt, t) => { o.position.y = y - t * 0.12; if (t < 1.2) return true; o.removeFromParent(); return false; }); }); }
/** What a zone passes on to the ride it hangs from: as good as nothing. Not 0: with visitors about, the core takes a dead stop for somebody being hurt, and a gondola is nobody. */
export const NIL = 1e-6;
