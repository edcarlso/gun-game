import * as THREE from 'three';
import type { HitInfo, Prop, SfxName, WorldApi } from '../../core/types';
import { clamp, damp, rand } from '../../core/math';
import { Sculpt, type Surf, type Xf } from '../../core/sculpt';
import { FUSED, FUSED_DEAD } from '../smash/fuse';
import { node } from './core';

/**
 * The visitors' house style, shared by every robot and both bosses: one round glowing eye with a brow that does the acting (amber where shooting it helps, and nothing else on a robot is amber), a dark skeleton with steel
 * joints, riveted painted shell in ONE loud colour per type, cables where a body would have a neck, a bent aerial. All of it fuses into one draw call per
 * named part whatever the surfaces are, so mix metals freely and count names and triangles, not materials. Model space: feet at y 0, facing +Z.
 */
type P3 = readonly [number, number, number];
/** A colour above 1: burns through the tone mapping. */
export const hdr = (r: number, g: number, b: number) => new THREE.Color(r, g, b) as unknown as string;
export const GREEN = hdr(0.45, 2.1, 0.3), /** Any brighter and the tone mapping turns red into amber and amber into lemon. */ HOTRED = hdr(1.5, 0.05, 0.03), AMBER = hdr(1.6, 0.56, 0.03);
export const BONE: Surf = ['gunmetal', '#4a525d'], DARK: Surf = ['gunmetal', '#262b32'], STEEL: Surf = ['steel', '#b4bdc7'], CHROME: Surf = ['chrome', '#e6ecf2'], RUBBER: Surf = ['rubber', '#1b1d21'], CREAM: Surf = ['paint', '#e9e2cf'], HAZARD: Surf = ['paint', '#f2b51d'], INK: Surf = ['paint', '#17191d'];
/** Shell colours. Who is who at thirty metres: keep them apart. */
export const SHELL = { claw: ['paint', '#d42a22'], laser: ['paint', '#3aa2f7'], saw: ['paint', '#f4b814'], roller: ['paint', '#e8479b'], shield: ['paint', '#8259e6'], fat: ['paint', '#e06a1c'], big: ['paint', '#c8cfd6'], pod: ['paint', '#23b3a4'] } satisfies Record<string, Surf>;

// ── modelling ──
/** A moving part: a named group at its pivot. Nest them with s.add(). */
export const part = (name: string, x: number, y: number, z: number, f: (s: Sculpt) => void) => { const s = new Sculpt(name); f(s); const g = s.build(); g.name = name; g.position.set(x, y, z); return g; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
/** Tapered rod from a to b (radius ra at a). */
export function rod(s: Sculpt, m: Surf, a: P3, b: P3, ra: number, rb = ra, seg = 7) { _a.set(...(a as [number, number, number])); _b.set(...(b as [number, number, number])).sub(_a); const l = _b.length(), g = new THREE.CylinderGeometry(rb, ra, l, seg); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, _b.divideScalar(l))); g.translate(_a.x, _a.y, _a.z); return s.geo(m, g); }
/** The eye: socket, steel ring, lens and a white-hot pupil, looking down +Z. AMBER means shoot here: give it another colour where that is not true. `brow` is the lid: negative angry (inner end down), positive worried, undefined none. `lid` 0..1 how sleepy. */
export function eye(s: Sculpt, r: number, p: P3, o: { color?: string; brow?: number; lid?: number; shell?: Surf; seg?: number } = {}) {
  const [x, y, z] = p, seg = o.seg ?? 12, lens = new THREE.SphereGeometry(r, seg, 3, 0, Math.PI * 2, 0, Math.PI / 2); lens.rotateX(Math.PI / 2); s.cyl(DARK, r * 1.22, r * 1.3, r * 0.7, { p: [x, y, z - r * 0.25] }, 'z', seg).tube(STEEL, r * 1.27, r * 0.98, r * 0.3, { p: [x, y, z + r * 0.12] }, 'z', seg).geo(['glow', o.color ?? AMBER], lens, { p, s: [1, 1, 0.5] }).cyl(['glow', o.color ? hdr(2.6, 2.8, 2.4) : hdr(2.6, 1.9, 0.9)], r * 0.2, r * (o.color ? 0.36 : 0.28), r * 0.16, { p: [x, y, z + r * 0.5] }, 'z', 7);
  if (o.brow !== undefined || o.lid) s.box(o.shell ?? BONE, r * 2.7, r * (0.45 + (o.lid ?? 0) * 0.9), r * 0.9, { p: [x, y + r * (1.12 - (o.lid ?? 0) * 0.5), z + r * 0.35], r: [0.25, 0, o.brow ?? 0] }); return s;
}
/** Two brows that meet in the middle: k > 0 furious, k < 0 anxious. */
export const brows = (s: Sculpt, r: number, p: P3, k: number, m: Surf) => { for (const d of [-1, 1]) s.box(m, r * 1.5, r * 0.42, r * 0.8, { p: [p[0] + d * r * 0.68, p[1] + r * 1.05, p[2] + r * 0.45], r: [0.2, 0, d * k] }); return s; };
/** Visible joint: a dark drum with a steel bolt head at each end. */
export const joint = (s: Sculpt, r: number, w: number, p: P3, axis: 'x' | 'y' | 'z' = 'x', seg = 10) => s.cyl(DARK, r, r, w, { p }, axis, seg).cyl(STEEL, r * 0.52, r * 0.52, w * 1.22, { p }, axis, 6);
/** Rivets facing +Z (or along `n`). Ten triangles each: a dozen is plenty. */
export const bolts = (s: Sculpt, at: readonly P3[], r = 0.02, axis: 'x' | 'y' | 'z' = 'z', m: Surf = STEEL) => { for (const p of at) s.cyl(m, r, r, r * 1.1, { p }, axis, 5); return s; };
/** Shell plate with a rivet in each corner of its +Z face. */
export function plate(s: Sculpt, m: Surf, w: number, h: number, d: number, p: P3, o: { r?: P3; bevel?: number; rivet?: number } = {}) {
  s.rbox(m, w, h, d, o.bevel ?? Math.min(w, h, d) * 0.3, { p, r: o.r }, 1); const k = o.rivet ?? Math.min(w, h) * 0.05; if (k <= 0) return s; const q = new THREE.Vector3(); _e.set(...((o.r ?? [0, 0, 0]) as [number, number, number]));
  for (const x of [-1, 1]) for (const y of [-1, 1]) { q.set(x * (w / 2 - k * 2.6), y * (h / 2 - k * 2.6), d / 2 + k * 0.2).applyEuler(_e); s.cyl(STEEL, k, k, k, { p: [p[0] + q.x, p[1] + q.y, p[2] + q.z], r: o.r }, 'z', 5); } return s;
}
/** Sagging cable with a gland at each end. */
export const hose = (s: Sculpt, pts: readonly P3[], r = 0.022, m: Surf = RUBBER, seg = 7) => { s.pipe(m, pts, r, seg, 5); for (const p of [pts[0]!, pts[pts.length - 1]!]) s.ico(STEEL, r * 1.7, 0, { p }); return s; };
/** Laser barrel down +Z from p: cooling rings, flared nose, glowing bore. The muzzle is at z = p.z + len. */
export function barrel(s: Sculpt, p: P3, len: number, r: number, o: { color?: string; rings?: number; m?: Surf; seg?: number } = {}) {
  const [x, y, z] = p, seg = o.seg ?? 9, n = o.rings ?? 3; s.cyl(o.m ?? DARK, r, r, len, { p: [x, y, z + len / 2] }, 'z', seg).cyl(STEEL, r * 1.5, r * 1.15, len * 0.16, { p: [x, y, z + len * 0.92] }, 'z', seg).cyl(['glow', o.color ?? GREEN], r * 1.05, r * 1.05, 0.012, { p: [x, y, z + len + 0.004] }, 'z', seg);
  for (let i = 0; i < n; i++) s.cyl(STEEL, r * 1.4, r * 1.4, len * 0.045, { p: [x, y, z + len * (0.25 + (0.5 * i) / Math.max(1, n - 1))] }, 'z', seg); return s;
}
/** Bent aerial with a light on the end. */
export const aerial = (s: Sculpt, p: P3, h: number, lean = 0.25, color = GREEN) => { const m: P3 = [p[0] + lean * h * 0.15, p[1] + h * 0.55, p[2] - h * 0.05], t: P3 = [p[0] + lean * h, p[1] + h, p[2] - h * 0.18]; rod(s, STEEL, p, m, h * 0.03, h * 0.022, 5); rod(s, STEEL, m, t, h * 0.022, h * 0.016, 5); return s.ico(['glow', color], h * 0.09, 0, { p: t }); };
/** Curved metal talon: starts at p, `len` long down +Z, hooks towards `hook` (x, y). */
export function talon(s: Sculpt, p: P3, len: number, r: number, hook: readonly [number, number], m: Surf = CHROME) { const k = (t: number): P3 => [p[0] + hook[0] * len * Math.sin(t * 2.4) * 0.42, p[1] + hook[1] * len * Math.sin(t * 2.4) * 0.42, p[2] + len * t]; rod(s, m, k(0), k(0.4), r, r * 0.92, 6); rod(s, m, k(0.38), k(0.74), r * 0.92, r * 0.6, 6); return rod(s, m, k(0.72), k(1), r * 0.6, 0.003, 6); }
/** Hazard stripes along X on a bar whose front face is at p. */
export const stripes = (s: Sculpt, w: number, h: number, p: P3, n = 6) => { s.box(HAZARD, w, h, 0.012, { p }); for (let i = 0; i < n; i++) s.box(INK, (w / n) * 0.42, h * 1.01, 0.014, { p: [p[0] - w / 2 + (w / n) * (i + 0.5), p[1], p[2] + 0.001], r: [0, 0, 0] }); return s; };
export const xf = (p: P3, r?: P3, s?: number | P3): Xf => ({ p, r, s });

// ── acting ──
/** Telegraph: 0 calm .. 1 about to do it, 2 any moment. Everything on it warms up, the eye most. */
export const glow = (p: Prop, k: number) => p.bot!.tint.setRGB(1 + k * 1.5, 1 + k * 0.35, 1 + k * 0.15);
/** Does the walk cycle bookkeeping: `every` metres per step. Returns the phase (pi per step) and plays a foot when one lands. */
export function gait(p: Prop, dt: number, w: WorldApi, every: number, o: { sfx?: SfxName; gain?: number; pitch?: number } = {}) {
  const v = p.bot!.vel, s = p.state, sp = Math.hypot(v.x, v.z), a = s.gait ?? rand(2); s.gait = a + (sp * dt) / every; s.pace = damp(s.pace ?? 0, clamp(sp / 1.6), 10, dt);
  if (Math.floor(s.gait) !== Math.floor(a) && p.bot!.grounded && sp > 0.4) { const d = p.pos.distanceTo(w.playerPos); if (d < 16) w.audio.play(o.sfx ?? 'bot_step', { pos: p.pos, gain: (o.gain ?? 0.35) * (1 - d / 20), pitch: (o.pitch ?? 1) * rand(0.92, 1.08) }); } return s.gait * Math.PI;
}
/** Springy wobble that hits kick and stagger feeds: rock.x / rock.z in radians, already damped. Call hitRock from onHit. */
export function rock(p: Prop, dt: number, k = 150, c = 9) { const r = (p.state.rock ??= { x: 0, z: 0, vx: 0, vz: 0 }) as { x: number; z: number; vx: number; vz: number }, h = Math.min(dt, 0.033); r.vx += (-r.x * k - r.vx * c) * h; r.vz += (-r.z * k - r.vz * c) * h; r.x = clamp(r.x + r.vx * h, -0.7, 0.7); r.z = clamp(r.z + r.vz * h, -0.7, 0.7); return r; }
export function hitRock(p: Prop, h: HitInfo, k = 1) { const r = p.state.rock, y = p.bot!.yaw; if (!r) return; const f = clamp(h.damage / 30, 0.15, 2.2) * k * 3.4, fx = h.dir.x * Math.cos(y) - h.dir.z * Math.sin(y), fz = h.dir.x * Math.sin(y) + h.dir.z * Math.cos(y); r.vx += fz * f; r.vz -= fx * f; }
/** Head tracking: turns a named head towards the player, on top of where the body points. */
export function watch(p: Prop, name: string, w: WorldApi, dt: number, lim = 0.9, speed = 7) { const o = node(p, name); if (!o) return; const e = w.playerEye, y = Math.atan2(e.x - p.pos.x, e.z - p.pos.z) - p.bot!.yaw, a = Math.atan2(Math.sin(y), Math.cos(y)), pitch = Math.atan2(p.bot!.eye.y - e.y, Math.hypot(e.x - p.pos.x, e.z - p.pos.z)); o.rotation.y = damp(o.rotation.y, clamp(a, -lim, lim), speed, dt); o.rotation.x = damp(o.rotation.x, clamp(pitch, -0.5, 0.5), speed, dt); }
/** Say something in bleeps. `every` seconds at least between remarks of this one. */
export const chat = (p: Prop, w: WorldApi, pitch = 1, gain = 0.45, n: SfxName = 'bot_talk') => w.audio.play(n, { pos: p.center, gain, pitch: pitch * rand(0.92, 1.1) });

/** The named nodes, looked up once. They stay valid as loose debris after a part has come off, so check p.parts before you move one. */
export const limbs = <K extends string>(p: Prop, ...names: K[]) => (p.state.limbs ??= Object.fromEntries(names.map((n) => [n, node(p, n)]))) as Record<K, THREE.Object3D>;
/** First line of onHit for robots with parts: a blast that would finish it anyway does so in one go, instead of paying for every limb on the way. */
export const flattened = (p: Prop, h: HitInfo, w: WorldApi) => { if (h.source !== 'blast' || h.damage < p.hp) return false; w.destroy(p, h); return true; };
/** Set alight: onHit calls singe, onUpdate calls smoulder, which licks flames for a while and nibbles at the hp. False = that finished it off. */
export const singe = (p: Prop, h: HitInfo) => { if (h.incendiary) p.state.hot = 2.4; };
export function smoulder(p: Prop, dt: number, w: WorldApi, dps = 22) { const s = p.state; if (!(s.hot > 0)) return true; s.hot -= dt; if ((s.lick = (s.lick ?? 0) - dt) > 0) return true; s.lick = 0.11; w.fx.flame(p.center.clone().add(new THREE.Vector3(rand(-0.4, 0.4) * p.size.x, rand(-0.3, 0.4) * p.size.y, rand(-0.4, 0.4) * p.size.z)), new THREE.Vector3(0, 1.4, 0), rand(0.3, 0.55)); w.damage(p, { damage: dps * 0.11, source: 'fire' }); return p.alive; }
/** Stagger look: lights stutter while the core holds it still. */
export const reel = (p: Prop) => { const k = Math.sin(p.bot!.age * 61 + p.uid) > 0 ? 0.35 : 1.25; p.bot!.tint.setRGB(k, k, k); };

// ── falling apart ──
const dress = (o: THREE.Object3D, dead: boolean) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.material === FUSED || m.material === FUSED_DEAD)) m.material = dead ? FUSED_DEAD : FUSED; });
/** The lights on a loose piece stutter and go out. Pass as `onUpdate` of w.debris; one per piece. */
export function blackout(after = 0.7) { let t = 0, dead = false; return (o: THREE.Object3D, dt: number) => { if (t > after) return; t += dt; const d = t > after || Math.sin(t * t * 90 + t * 37) > 0.35 + (1 - t / after) * 0.5; if (d !== dead) dress(o, (dead = d)); }; }
/** Throw one named part. `lights` = seconds before its glow dies. Returns false when it was already off. */
export function fling(p: Prop, name: string, w: WorldApi, dir: THREE.Vector3, power = 1, o: { up?: number; life?: number; lights?: number; trail?: 'smoke' | 'fire'; spin?: number; act?: (o: THREE.Object3D, dt: number) => void } = {}) {
  const n = node(p, name); if (!n || !n.visible) return false; const s = (o.spin ?? 9) * power, dim = blackout(o.lights ?? rand(0.25, 0.9)); w.debris(n, { vel: new THREE.Vector3(rand(-1.6, 1.6), rand(2.2, 4.2) + (o.up ?? 0), rand(-1.6, 1.6)).addScaledVector(dir, rand(2.5, 4)).multiplyScalar(power), spin: new THREE.Vector3(rand(-s, s), rand(-s, s), rand(-s, s)), material: 'metal', life: o.life ?? rand(4, 6), trail: o.trail, onUpdate: o.act ? (x, dt) => { dim(x, dt); o.act!(x, dt); } : dim }); return true;
}
/** Sparks, smoke, a flash and the sound of a service contract ending. */
export function pop(p: Prop, h: HitInfo, w: WorldApi, k = 1, at = p.center) { w.fx.burst(at, 'sparks', Math.round(20 * k), 1.3 * k, h.dir); w.fx.burst(at, 'embers', Math.round(8 * k), k); w.fx.smoke(at, new THREE.Vector3(0, 1.3, 0), 0.7 * k, 0x33343a, 1.5); w.fx.light(at, 0xffc070, 7 * k, 8, 0.12); w.audio.play('break_metal', { pos: at, gain: 0.8, pitch: rand(0.9, 1.15) }); }
/** Pays a small bonus with a remark that fits how it went. First matching label wins. */
export function remark(p: Prop, h: HitInfo, w: WorldApi, value: number, l: { fire?: string[]; blast?: string[]; far?: string[]; close?: string[]; any?: string[] }) {
  if (h.foe || h.source === 'script') return; const d = p.pos.distanceTo(w.playerPos), one = h.source === 'fire' || p.burning ? l.fire : h.source === 'blast' || h.source === 'chain' ? l.blast : d > 18 ? l.far : d < 2.6 ? l.close : undefined, a = one ?? (Math.random() < 0.3 ? l.any : undefined); if (a?.length) w.bonus(p.center, a[Math.floor(rand(a.length))]!, value);
}
