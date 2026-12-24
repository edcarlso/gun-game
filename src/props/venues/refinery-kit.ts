import * as THREE from 'three';
import type { ColliderSpec, ExplosionStyle, HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { signMaterial, signTexture, type SignStyle } from '../../core/mats';
import { rand } from '../../core/math';
import { allow, boom, char, doom, every, puff as rawPuff, ticking, v3 } from '../boom/kit';
import { compact } from '../boom/compact';

export const STEEL: Surf = ['steel', '#c9ced4'], PIPE: Surf = ['steel', '#aeb6bd'], DARK: Surf = ['gunmetal', '#34373d'], CONC: Surf = ['matte', '#97928a'], YEL: Surf = ['paint', '#ffc21a'], RED: Surf = ['paint', '#e02d18'], WHITE: Surf = ['paint', '#f3f1ea'], BLACK: Surf = ['matte', '#141416'];
export const BULB: Surf = ['glow', '#ffe6a8'], BEACON: Surf = ['glow', '#ff3b22'];

const paced = new WeakSet<WorldApi>();
/**
 * Every bang in this level, borrowed barrels included, goes through one queue about 40 ms apart, so a tank farm going up is a drum roll
 * the phone can draw instead of one frame it cannot. The player's own shells ('he', 'small', 'nuke', 'nukelet') never wait.
 */
export function pace(w: WorldApi) {
  if (paced.has(w)) return; paced.add(w); const now = w.explode.bind(w); let free = 0;
  w.explode = (at, o) => {
    if (o.style === 'he' || o.style === 'small' || o.style === 'nuke' || o.style === 'nukelet') return now(at, o);
    const t = Math.max(w.time, free); free = t + 0.04; if (t <= w.time) return now(at, o); const c = at.clone(); w.after(t - w.time, () => now(c, o));
  };
}
export function bang(w: WorldApi, at: THREE.Vector3, radius: number, damage: number, force: number, style: ExplosionStyle = 'fuel') { pace(w); boom(w, at, radius, damage, force, style); }
/** Fireballs for show only. In a big chain most are skipped: nobody misses them and the phone has enough to draw. */
const room = (w: WorldApi) => allow(w, 'rf-show', 2, 0.12);
export function puff(w: WorldApi, at: THREE.Vector3, r: number, style: ExplosionStyle) { if (room(w)) rawPuff(w, at, r, style); }
/** Cosmetic fireballs climbing out of a big one. */
export function mushroom(w: WorldApi, at: THREE.Vector3, r: number, n = 3) {
  for (let i = 1; i <= n; i++) w.after(i * 0.16, () => { if (allow(w, 'rf-mush', 4, 0.6) && room(w)) w.fx.explosion(v3(at.x + rand(-1, 1), at.y + i * r * 0.55, at.z + rand(-1, 1)), 'fuel', r * (0.75 - i * 0.12)); });
}

const jets = new WeakMap<WorldApi, { n: number }>();
/** A ruptured line: a roaring blowtorch for `secs` that cooks whatever is in front of it. At most eight at once. */
export function burnJet(w: WorldApi, at: THREE.Vector3, dir: THREE.Vector3, secs: number, size = 0.6) {
  let j = jets.get(w); if (!j) jets.set(w, (j = { n: 0 }));
  if (j.n >= 8) { w.fx.burst(at, 'sparks', 8, 1.2, dir); return; }
  j.n++; const q = j, p = at.clone(), d = dir.clone().normalize(), end = w.time + secs, aim = p.clone().addScaledVector(d, 1.9 + size); let i = 0;
  w.audio.play('hiss', { pos: p, gain: 1, pitch: 0.6 });
  const go = () => {
    const left = end - w.time; if (left <= 0) { q.n--; return; } const k = Math.min(1, 0.35 + left / secs) * size;
    w.fx.flame(p, v3(d.x * 11 + rand(-1, 1), d.y * 11 + rand(-0.4, 1.6), d.z * 11 + rand(-1, 1)), k);
    if (i % 14 === 6) { w.audio.play('hiss', { pos: p, gain: 0.6, pitch: rand(0.5, 0.75) }); w.fx.light(aim, 0xff8a2a, 9, 9, 0.5); }
    if (i++ % 10 === 0) for (const v of w.near(aim, 0.7 + size)) w.damage(v, { damage: 12, source: 'chain', point: aim, dir: d, incendiary: true });
    w.after(0.055, go);
  };
  w.after(0.02, go);
}
/** Crude oil going where it likes. */
export function spill(w: WorldApi, at: THREE.Vector3, dir: THREE.Vector3, n = 8) { w.fx.burst(at, 'soda', n, 1.1, dir); w.fx.smoke(at, dir.clone().multiplyScalar(2.5), 0.45, 0x0d0b0a, 1); }

/**
 * Fire breaks. Without these one barrel clears the whole refinery: big kit shrugs off most of a neighbour's bang and does not catch
 * fire from it. A rocket that actually lands on it still counts in full.
 */
export function brace(h: HitInfo) { if ((h.source === 'blast' || h.source === 'chain') && h.damage < 260) { h.damage *= 0.3; h.incendiary = false; } }
/** Lethal hits and burning down both end in the same countdown. True = this hit is dealt with. */
export function lit(p: Prop, h: HitInfo, secs: number): boolean {
  if (p.state.doom !== undefined) { if (h.source === 'bullet') p.state.doom -= 0.08; return h.source !== 'script'; }
  return doom(p, h, secs * rand(0.8, 1.3));
}
/** Armour stops small bullets, not small flames: a torch held to a fuel tank still counts. */
export function torch(p: Prop, h: HitInfo, w: WorldApi) { if (!p.burning && (h.source === 'fire' || (h.incendiary && (h.source === 'bullet' || (h.source === 'chain' && Math.random() < 0.12))))) w.ignite(p); }
/** Per-frame half of lit(). Returns 0..1 progress while counting down, or -1. */
export function counting(p: Prop, dt: number, w: WorldApi, secs: number): number {
  // Thick steel: burns down at under half the usual speed and keeps it to itself. Who goes next is up to onDestroy.
  if (p.burning) { (p as Prop & { spreadT: number }).spreadT = 1; if (p.state.doom === undefined) p.hp += p.def.hp * 0.1 * dt; }
  if (p.state.doom === undefined && p.burning && p.hp < p.def.hp * 0.3) p.state.doom = p.state.doomLen = secs * rand(0.8, 1.3);
  return ticking(p, dt, w) ? Math.min(1, Math.max(0, 1 - p.state.doom / p.state.doomLen)) : -1;
}
export const whine = (p: Prop, w: WorldApi, k: number, dt: number, at = p.center) => { if (every(p, 'whine', 0.32, dt)) w.audio.play('hiss', { pos: at, gain: 0.8 + k * 0.6, pitch: 0.6 + k * 1.2 }); };

const protos = new Map<string, THREE.Object3D>();
const _q = new THREE.Quaternion(), _ax = v3();
export interface Cut { key: string; build: () => THREE.Object3D; y: number; mass: number; collider?: ColliderSpec }
/** Break a leaning column into its sections, each keeping the speed it had as part of the fall, and flatten whatever is underneath. */
export function fell(p: Prop, w: WorldApi, f: THREE.Vector3, a: number, om: number, cuts: Cut[], hurt: (y: number, at: THREE.Vector3) => void) {
  for (const c of cuts) {
    let o = protos.get(c.key); if (!o) protos.set(c.key, (o = compact(c.build())));
    const g = o.clone(true), sn = Math.sin(a), cs = Math.cos(a), vh = om * c.y * cs, vy = -om * c.y * sn; if (c.y > 4) char(g);
    g.position.copy(p.pos); g.quaternion.copy(_q.setFromAxisAngle(_ax.set(f.z, 0, -f.x), a)).multiply(p.quat); w.scene.add(g);
    w.debris(g, { vel: v3(f.x * vh, vy, f.z * vh), spin: v3(f.z * om, rand(-0.12, 0.12), -f.x * om), mass: c.mass, life: 14, burning: c.y > 6, trail: 'fire', collider: c.collider });
    const drop = Math.max(0.1, c.y * cs - 0.9), t = (vy + Math.sqrt(vy * vy + 24 * drop)) / 12, d = c.y * sn + vh * t;
    w.after(t, () => hurt(c.y, v3(p.pos.x + f.x * d, 0.7, p.pos.z + f.z * d)));
  }
}
/** Flat heading away from the shooter, or anywhere if hit from above. */
export function heading(h: HitInfo) { const f = v3(h.dir.x, 0, h.dir.z); if (f.lengthSq() < 0.02) f.set(rand(-1, 1), 0, rand(-1, 1)); return f.normalize(); }

// ───────────────────────── modelling ─────────────────────────
/** Ring of steel decking with a yellow handrail. */
export function deck(s: Sculpt, y: number, r0: number, r1: number, posts = 10, rail = 0.85) {
  s.tube(DARK, r1, r0, 0.07, { p: [0, y, 0] }, 'y', 14);
  for (const k of [0.5, 1]) s.tube(YEL, r1, r1 - 0.035, 0.035, { p: [0, y + rail * k, 0] }, 'y', 12);
  for (let i = 0; i < posts; i++) { const a = (i / posts) * 6.283; s.box(YEL, 0.035, rail, 0.035, { p: [Math.cos(a) * (r1 - 0.02), y + rail / 2, Math.sin(a) * (r1 - 0.02)] }); }
}
/** Ladder standing off the +Z side of a column, turned by ry. */
export function ladder(s: Sculpt, y0: number, y1: number, r: number, ry = 0) {
  const c = Math.cos(ry), n = Math.sin(ry), P = (x: number, z: number, y: number) => [x * c + z * n, y, -x * n + z * c] as const, h = y1 - y0;
  for (const x of [-0.18, 0.18]) s.box(YEL, 0.03, h, 0.03, { p: P(x, r + 0.1, y0 + h / 2), r: [0, ry, 0] });
  for (let y = y0 + 0.2; y < y1; y += 0.42) s.box(YEL, 0.36, 0.022, 0.022, { p: P(0, r + 0.1, y), r: [0, ry, 0] });
}
/** Red handwheel facing +Z. */
export function wheelV(s: Sculpt, x: number, y: number, z: number, r = 0.2, c: Surf = RED) {
  s.geo(c, new THREE.TorusGeometry(r, r * 0.13, 3, 10), { p: [x, y, z] }); for (const a of [0, 1.047, 2.094]) s.box(c, r * 1.9, r * 0.14, r * 0.1, { p: [x, y, z], r: [0, 0, a] }); s.cyl(DARK, r * 0.14, r * 0.14, 0.18, { p: [x, y, z - 0.07] }, 'z', 6);
}
export const flange = (s: Sculpt, c: Surf, r: number, p: readonly [number, number, number], axis: 'x' | 'y' | 'z') => s.cyl(c, r * 1.45, r * 1.45, 0.07, { p }, axis, 8);
/** Label painted on a ball, facing +Z (turned by ry), `up` radians above the equator. */
export function ballSign(text: string, r: number, w: number, h: number, style: SignStyle, ry = 0, up = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 6, Math.PI / 2 - w / 2, w, Math.PI / 2 - up - h / 2, h), signMaterial(signTexture(text, { w: 512, h: Math.round((512 * h) / w), ...style }))); m.rotation.y = ry; return m;
}

// ───────────────────────── rehearsal ─────────────────────────
let rehearsed = false;
/**
 * Wreckage is modelled the first time it is thrown, which would be in the middle of the biggest bang. So blow each prop up once
 * at load in a world where nothing happens, and every piece is already cached when it matters.
 */
export function rehearse(defs: readonly PropDef[]) {
  if (rehearsed) return; rehearsed = true; let deep = false;
  const nil: unknown = new Proxy(() => {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : nil), apply: () => nil });
  const own: Record<string, unknown> = { time: 0, scene: new THREE.Group(), near: () => [], debris: () => {}, explode: () => {}, after: (_t: number, fn: () => void) => { if (deep) return; deep = true; fn(); deep = false; } };
  for (const def of defs) for (let v = 0; v < (def.variants ?? 1); v++) {
    const w = new Proxy(own, { get: (t, k) => (k in t ? t[k as string] : nil), set: () => true }) as unknown as WorldApi;
    const p = { def, variant: v, uid: 1, pos: v3(), quat: new THREE.Quaternion(), center: v3(0, 1, 0), size: v3(1, 1, 1), hp: 1, alive: false, burning: false, state: {}, object: null } as unknown as Prop;
    def.onDestroy?.(p, { damage: 1, source: 'script', point: v3(), dir: v3(0, 0, -1), normal: v3(0, 0, 1) } as HitInfo, w);
  }
}
