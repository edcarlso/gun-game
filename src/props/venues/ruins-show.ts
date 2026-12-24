import * as THREE from 'three';
import type { HitInfo, LoopHandle, Prop, PropDef, V3, WorldApi } from '../../core/types';
import { clamp, rand } from '../../core/math';
import { compact } from '../boom/compact';
import { v3 } from '../boom/kit';

/** The ruins' set pieces: what rolls, what falls over, and what was under it all along. */
export const TOP = 6, TEMPLE = v3(0, TOP, -13.1);
interface Site { gone: number; fin: 0 | 1 | 2; walls: Set<Prop>; comb: Prop | null; panels: Set<Prop>; rolls: number[]; loose: (() => void)[]; proud: boolean; tour: number; camp: number; free: number }
const sites = new WeakMap<WorldApi, Site>();
export const site = (w: WorldApi): Site => { let s = sites.get(w); if (!s) { sites.set(w, (s = { gone: 0, fin: 0, walls: new Set(), comb: null, panels: new Set(), rolls: [], loose: [], proud: false, tour: 0, camp: 0, free: 0 })); pace(w, s); } return s; };
const actOf = (w: WorldApi) => (w as WorldApi & { act?: number }).act ?? 1;

/** Explosions take turns, 45 ms apart, so a camp going up is a drum roll and not one long frame. Also the only one who sees all of them, so it counts. */
function pace(w: WorldApi, s: Site) {
  const now = w.explode.bind(w); w.explode = (at, o) => {
    const big = o.style === 'propane' && o.radius > 12, c = at.clone(), go = () => {
      now(c, o); if (c.x > 13 && c.z < -4) { s.camp++; if (big && s.camp > 8) w.after(0.7, () => w.bonus(c.setY(3), 'HEALTH AND SAFETY', 600)); if (big) { w.slowmo(0.6, 0.3); w.shake(1.2); } }
      if (s.fin === 2 && !s.proud && c.distanceTo(TEMPLE) < o.radius + 1) { s.proud = true; w.after(0.4, () => w.bonus(v3(0, TOP + 4.4, -11), 'BUILT PROPERLY', 100)); }
    };
    if (o.style === 'nuke' || o.style === 'nukelet' || o.style === 'small') return go(); const t = Math.max(w.time, s.free); s.free = t + 0.045; if (t <= w.time) go(); else w.after(t - w.time, go);
  };
}

// ───────── things that roll ─────────
const _l = v3(), _i = new THREE.Quaternion();
/** Really touching: `near` measures from the middle and calls a wall three metres off a hit. */
export function touching(w: WorldApi, at: THREE.Vector3, r: number) { return w.near(at, r).filter((q) => { _l.copy(at).sub(q.center).applyQuaternion(_i.copy(q.quat).invert()); return Math.hypot(Math.max(0, Math.abs(_l.x) - q.size.x / 2), Math.max(0, Math.abs(_l.y) - q.size.y / 2), Math.max(0, Math.abs(_l.z) - q.size.z / 2)) < r; }); }
export interface Roll { r: number; vel: THREE.Vector3; damage: number; life?: number; mass: number; axis?: 'x'; half?: number; colors: number[]; touched?(q: Prop, n: number, at: THREE.Vector3): void; done?(at: THREE.Vector3): void }
/** Everything it meets it meets once. The noise goes with it, and at the end it is gravel. */
export function roll(w: WorldApi, o: THREE.Object3D, k: Roll) {
  const life = k.life ?? 11, seen = new Set<number>(), last = o.position.clone(), snd: LoopHandle = w.own(w.audio.loop('stone_roll', { pos: o.position, gain: 0.7, pitch: 0.7 })); let t = 0, next = 0, n = 0, vy = 0, y = o.position.y, over = false;
  const end = (p: THREE.Vector3) => { if (over) return; over = true; snd.stop(); o.visible = false; w.fx.shatter({ center: p.clone(), size: v3(k.r * 1.6, k.r * 1.6, k.r * 1.6), material: 'concrete', colors: k.colors, count: 22, power: 1.1 }); w.fx.burst(p, 'dust', 26, 1.5); w.audio.play('break_concrete', { pos: p, gain: 1.2, pitch: 0.7 }); k.done?.(p); };
  w.debris(o, { vel: k.vel, spin: v3(k.vel.z / k.r, 0, -k.vel.x / k.r), mass: k.mass, life, keep: true, collider: k.axis ? { k: 'cyl', r: k.r, h: (k.half ?? 0.2) * 2, axis: k.axis } : { k: 'ball', r: k.r }, onUpdate: (d, dt) => {
    if (over) return; t += dt; const v = (d.position.y - y) / Math.max(dt, 1e-3); y = d.position.y; if (vy < -3 && v > vy * 0.4) { w.shake(clamp(-vy * 0.08, 0.2, 0.8)); w.audio.play('thud', { pos: d.position, gain: 1.2, pitch: 0.55 }); w.fx.burst(d.position.clone().setY(d.position.y - k.r), 'dust', 16, 1.2); } vy = v;
    if ((next -= dt) > 0) return; const sp = last.distanceTo(d.position) / (0.07 - next); next = 0.07; last.copy(d.position); snd.set({ pos: d.position, gain: clamp(sp * 0.16, 0, 1.1), pitch: clamp(0.55 + sp * 0.05, 0.5, 1.1) });
    if (t > life - 0.6 || (t > 5 && sp < 0.15)) return end(d.position); if (sp < 0.7) return; if (sp > 3 && d.position.y - k.r < 7) w.fx.burst(v3(d.position.x, d.position.y - k.r * 0.95, d.position.z), 'dust', 2, 0.8);
    for (const q of touching(w, d.position, k.r + 0.22)) { if (seen.has(q.uid)) continue; seen.add(q.uid); n++; w.damage(q, { damage: k.damage, source: 'impact', point: d.position.clone(), dir: q.center.clone().sub(d.position).setY(0.15).normalize() }); k.touched?.(q, n, d.position); }
  } });
}
/** Both of them at once is not a coincidence. */
export function released(w: WorldApi, at: THREE.Vector3) { const s = site(w); s.rolls = s.rolls.filter((t) => w.time - t < 4); s.rolls.push(w.time); if (s.rolls.length === 2) w.bonus(at.clone().setY(at.y + 1.5), 'NO REFUNDS', 300); }

// ───────── wreckage ─────────
const PIECES = new Map<string, () => THREE.Object3D>(), made = new Map<string, THREE.Object3D>();
export const piece = (key: string, make: () => THREE.Object3D) => { PIECES.set(key, make); };
export const spare = (key: string) => { let m = made.get(key); if (!m) made.set(key, (m = compact(PIECES.get(key)!()))); return m.clone(true); };
/** Throws a modelled piece from where it stood. It hurts whatever it lands on, once each. */
export function shed(p: Prop, w: WorldApi, key: string, o: { vel: THREE.Vector3; spin: THREE.Vector3; mass: number; life?: number; damage?: number; keep?: boolean; at?: V3; lean?: THREE.Quaternion }) {
  const g = spare(key), a = o.at ?? [0, 0, 0]; g.position.set(a[0], a[1], a[2]).applyQuaternion(p.quat).add(p.pos); g.quaternion.copy(p.quat); if (o.lean) g.quaternion.premultiply(o.lean); w.scene.add(g);
  const seen = new Set<number>(), b = new THREE.Box3().setFromObject(spare(key)), mid = b.getCenter(v3()), reach = Math.max(0.6, b.getSize(v3()).length() * 0.3), at = v3(), was = v3(); let next = 0.1, y = 0, vy = 0, hit = false, gone = false;
  if (p.def.id === 'ruin_casing' || p.def.id === 'ruin_comb') site(w).loose.push(() => { if (gone || !g.parent || at.y < TOP || at.z > -7) return; gone = true; g.visible = false; w.fx.shatter({ center: at.clone(), size: v3(2, 0.8, 1.2), material: 'concrete', colors: [0xb4b1a6, 0xa19e94, 0x8d8a80], count: 14, power: 1 }); w.fx.burst(at, 'dust', 18, 1.4); });
  w.debris(g, { vel: o.vel, spin: o.spin, mass: o.mass, life: o.life ?? 9, keep: o.keep, onUpdate: (d, dt) => {
    if (gone) { d.position.y = -40; return; } at.copy(mid).applyQuaternion(d.quaternion).add(d.position); const v = (at.y - y) / Math.max(dt, 1e-3); y = at.y; if (!hit && vy < -2.5 && v > vy * 0.45) { hit = true; w.shake(0.35); w.fx.burst(at, 'dust', 14, 1.3); w.audio.play('break_concrete', { pos: at, gain: 0.8, pitch: rand(0.5, 0.7) }); } vy = v;
    if (!o.damage || (next -= dt) > 0) return; next = 0.1; if (was.distanceTo(at) < 0.12) { was.copy(at); return; } was.copy(at);
    for (const q of touching(w, at, reach)) { if (seen.has(q.uid) || q.def.id === 'ruin_casing' || q.def.id === 'ruin_comb') continue; seen.add(q.uid); w.damage(q, { damage: o.damage, source: 'impact', point: at.clone(), dir: v3(0, 0, 1) }); }
  } });
}
export const cloud = (w: WorldApi, x: number, y: number, z: number, n: number, k = 1.6) => { w.fx.burst(v3(x, y, z), 'dust', n, k); for (let i = 0; i < n / 14; i++) w.fx.smoke(v3(x + rand(-1, 1), y + rand(-0.3, 0.8), z + rand(-0.6, 0.6)), v3(rand(-0.8, 0.8), rand(0.4, 1.2), rand(0, 0.8)), rand(1.4, 2.4), 0xd9cba8, 2.2); };

// ───────── Under Construction Since 692 ─────────
/** Two walls of 1974 down, or the comb it never had: the rest goes by itself, and there is the real one. */
export function finale(w: WorldApi) {
  const s = site(w); if (s.fin) return; s.fin = 1; const comb = s.comb?.alive ? s.comb : null;
  w.slowmo(0.5, 0.35); w.shake(0.5); w.audio.play('break_concrete', { pos: TEMPLE, gain: 1.4, pitch: 0.4 }); w.audio.play('wood_creak', { pos: TEMPLE, gain: 1.2, pitch: 0.55 }); cloud(w, 0, TOP + 3.4, -10.8, 24, 1);
  if (comb?.object) { const all = comb.object.getObjectByName('comb'); for (let i = 1; i <= 24; i++) w.after(i * 0.025, () => { if (comb.alive && all) all.rotation.x = 0.24 * (i / 24) ** 2; }); }
  w.after(0.62, () => { if (comb?.alive) w.destroy(comb, { source: 'script' }); w.audio.play('boom_big', { pos: TEMPLE, gain: 0.8, pitch: 0.6 }); let i = 0; for (const c of [...s.walls]) if (c.alive) w.after(0.05 + i++ * 0.13, () => { if (c.alive) w.destroy(c, { source: 'script' }); }); });
  w.after(1.4, () => { let i = 0; for (const q of [...s.panels]) if (q.alive) w.after(i++ * 0.12, () => { if (q.alive) w.destroy(q, { source: 'chain', point: q.center.clone(), dir: v3(0, 0, 1) }); }); });
  w.after(0.9, () => cloud(w, 0, TOP + 1.2, -10.4, 40, 1.8)); w.after(1.2, () => { cloud(w, -3, TOP + 0.8, -12.8, 20); cloud(w, 3, TOP + 0.8, -12.8, 20); });
  // Whatever has not found the stair by now is in the way of the point.
  w.after(2.2, () => { for (const f of s.loose) f(); s.loose = []; });
  w.after(2.6, () => { s.fin = 2; w.audio.play('jackpot', { pos: TEMPLE, gain: 1 }); w.audio.play('bell', { pos: TEMPLE, gain: 0.8, pitch: 0.8 }); w.fx.light(v3(0, TOP + 3, -9.4), 0xffd890, 12, 12, 0.9); for (const x of [-1.5, 0, 1.5]) w.fx.burst(v3(x, TOP + 3.2, -11), 'coins', 8, 1); w.bonus(v3(0, TOP + 4, -10.6), actOf(w) === 3 ? 'STILL FINE' : 'THE ORIGINAL IS FINE', 2500); });
}
export function wallDown(p: Prop, w: WorldApi) { const s = site(w); s.walls.delete(p); if (++s.gone >= 2) w.after(0.35, () => finale(w)); }

// ───────── rehearsal ─────────
let rehearsed = false;
/** Break one of each at load, in a world where nothing happens, so that no wreckage is modelled in the middle of it. */
export function rehearse(defs: readonly PropDef[]) {
  if (rehearsed) return; rehearsed = true; for (const k of PIECES.keys()) spare(k); let deep = false;
  const nil: unknown = new Proxy(() => {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : nil), apply: () => nil }), own: Record<string, unknown> = { time: 0, scene: new THREE.Group(), near: () => [], debris: () => {}, explode: () => {}, after: (_t: number, fn: () => void) => { if (deep) return; deep = true; fn(); deep = false; } };
  for (const def of defs) for (let v = 0; v < (def.variants ?? 1); v++) {
    const w = new Proxy({ ...own }, { get: (t, k) => (k in t ? t[k as string] : nil), set: (t, k, x) => { t[k as string] = x; return true; } }) as unknown as WorldApi;
    def.onDestroy?.({ def, variant: v, uid: 1, pos: v3(), quat: new THREE.Quaternion(), center: v3(0, 1, 0), size: v3(1, 1, 1), scale: 1, hp: 1, alive: false, burning: false, state: {}, object: null, parts: {} } as unknown as Prop, { damage: 1, source: 'script', point: v3(), dir: v3(0, 0, -1), normal: v3(0, 0, 1) } as HitInfo, w);
  }
}
