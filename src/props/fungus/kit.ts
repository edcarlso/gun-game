import * as THREE from 'three';
import type { DebrisOpts, HitInfo, Prop, SfxName, WorldApi } from '../../core/types';
import type { FungusId } from '../../core/catalog';
import { clamp, damp, rand } from '../../core/math';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mats, type MatId } from '../../core/mats';
import { Sculpt, type Surf, type Xf } from '../../core/sculpt';
import type { PropDef } from '../../core/types';
import { node } from '../robots/core';

/**
 * House style of whatever came back on your boots. Pale flesh, violet gills, one loud cap colour per kind, and anything worth shooting GLOWS: amber means here.
 * It walks about in junk it has found (pots, cones, buckets, dead robots). It has no face, no blood and nobody in it. Model space: feet at y 0, facing +Z.
 * Moving parts, `node`, `local`, `tip`, `limbs`, `rock`: all from the robots, same rules.
 */
export type FungusDef = PropDef & { id: FungusId };
export { aim, local, node, tip } from '../robots/core';
export { hitRock, limbs, part, reel, rock } from '../robots/kit';

const hdr = (r: number, g: number, b: number) => new THREE.Color(r, g, b) as unknown as string;
export const AMBER_GLOW: Surf = ['glow', hdr(1.65, 0.86, 0.14)], GILL_GLOW: Surf = ['glow', hdr(1.15, 0.45, 1.5)], MOSS_GLOW: Surf = ['glow', hdr(0.95, 1.5, 0.35)];
export const FLESH: Surf = ['matte', '#e9dcba'], FLESH2: Surf = ['matte', '#c9b48a'], GILL: Surf = ['matte', '#8d5fa8'], BARK: Surf = ['matte', '#6f5636'], MOSS: Surf = ['matte', '#8a9a3e'], SPOT: Surf = ['paint', '#fff3d6'], POT: Surf = ['matte', '#c4683a'];
/** Cap colours. Who is who at thirty metres. */
export const CAP = { shambler: ['paint', '#dc3416'], runner: ['paint', '#f5ab08'], puffer: ['matte', '#d9cf9a'], spitter: ['paint', '#7c3ad0'], husk: ['paint', '#e08a2a'], mother: ['paint', '#c43c8a'], boss: ['paint', '#d9572c'] } satisfies Record<FungusId extends `fun_${infer K}` ? K : never, Surf>;

// ── modelling ──
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _v = new THREE.Vector3(), OUT = new THREE.Vector3(0, 1, 0);
type P3 = readonly [number, number, number];
/** Any geometry, coloured vertex by vertex: `f` writes into `c`. Everything gets fused afterwards anyway, so a gradient costs nothing. */
export function skin(s: Sculpt, mat: MatId, g: THREE.BufferGeometry, f: (c: THREE.Color, x: number, y: number, z: number) => void, t: Xf = {}) {
  const p = g.attributes.position!, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { f(_c1, p.getX(i), p.getY(i), p.getZ(i)); _c1.toArray(col, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, mats[mat]); m.castShadow = mat !== 'glow'; m.receiveShadow = true; if (t.p) m.position.set(t.p[0], t.p[1], t.p[2]); if (t.r) m.rotation.set(t.r[0], t.r[1], t.r[2]); if (t.s) typeof t.s === 'number' ? m.scale.setScalar(t.s) : m.scale.set(t.s[0], t.s[1], t.s[2]); return s.add(m);
}
/** From colour a to colour b. */
export const mix = (c: THREE.Color, a: string, b: string, k: number) => c.set(a).lerp(_c2.set(b), clamp(k));
/** Push the vertices about and light the result properly. Nothing that grew in a cellar is round. */
export function warp(g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void) { for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); const m = mergeVertices(g, 1e-4), p = m.attributes.position!; for (let i = 0; i < p.count; i++) { f(_v.fromBufferAttribute(p, i)); p.setXYZ(i, _v.x, _v.y, _v.z); } m.computeVertexNormals(); return m; }
export const turn = (profile: readonly (readonly [number, number])[], seg = 12) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg);
/** Tapered root, arm or leg along points. seg * radial * 2 triangles. */
export function tendril(pts: readonly P3[], r0: number, r1: number, seg = 6, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(curve, seg, 1, radial), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / (radial + 1)) / seg, c = curve.getPointAt(k); _v.fromBufferAttribute(p, i).sub(c).multiplyScalar(r0 + (r1 - r0) * k).add(c); p.setXYZ(i, _v.x, _v.y, _v.z); } return g;
}
/** Pale at the top, damp and dirty at the bottom (y0..y1), with streaks. */
export const grime = (y0: number, y1: number, lo = '#5f4426', hi = '#ead6a6') => (c: THREE.Color, x: number, y: number, z: number) => { mix(c, lo, hi, (y - y0) / (y1 - y0) + 0.13 * Math.sin(x * 23 + z * 19) * Math.sin(y * 9 + x * 7)); };
/** A light you are meant to shoot: white-hot in the middle, deep orange at the edge, so it reads as a lamp and not as a sticker. */
export const ember = (r: number, k = 1) => (c: THREE.Color, x: number, y: number, z: number) => { const q = clamp(1 - Math.hypot(x, z) / r); c.setRGB((1.05 + q * 0.85) * k, (0.3 + q * 0.95) * k, (0.03 + q * q * 0.5) * k); void y; };
/** Glowing blister on a surface: at p, pointing along n. 21 triangles. */
export function blister(s: Sculpt, r: number, p: P3, n: THREE.Vector3, o: { h?: number; seg?: number; paint?: (c: THREE.Color, x: number, y: number, z: number) => void; mat?: MatId } = {}) { const g = new THREE.SphereGeometry(r, o.seg ?? 7, 2, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, o.h ?? 0.55, 1); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(OUT, n)); return skin(s, o.mat ?? 'glow', g, o.paint ?? ember(r), { p, r: [e.x, e.y, e.z] }); }
export interface CapOpts { gill?: Surf; spots?: number; spot?: Surf; seg?: number; droop?: number; /** How wavy the rim is, 0..0.2. */ wave?: number; /** Outline from the rim to the top, as shares of r and h. */ shape?: readonly (readonly [number, number])[]; /** Colour of the rim. */ rim?: string }
const DOME = [[1, 0], [0.95, 0.3], [0.78, 0.64], [0.5, 0.88], [0.22, 0.98], [0, 1]] as const;
/** The good cap, for creatures (the level pieces use the plain one below). Stands on `y`: skin above, pleated gills below, spots on top. About 18 * seg triangles, 21 a spot. */
export function crown(s: Sculpt, r: number, h: number, y: number, sk: Surf, o: CapOpts = {}) {
  const seg = o.seg ?? 16, lip = -h * (o.droop ?? 0.18), wave = o.wave ?? 0.05, shape = o.shape ?? DOME, base = new THREE.Color(sk[1] as THREE.ColorRepresentation), rim = new THREE.Color(o.rim ?? '#fff0cc'), gl = new THREE.Color((o.gill ?? GILL)[1] as THREE.ColorRepresentation);
  const bend = (v: THREE.Vector3) => { const q = Math.hypot(v.x, v.z) / r, a = Math.atan2(v.x, v.z), k = q * q; v.x *= 1 + wave * k * Math.sin(a * 3 + 1); v.z *= 1 + wave * k * Math.sin(a * 2 + 0.4); v.y += h * wave * 1.8 * k * Math.sin(a * 5 + 0.7); };
  const top = warp(turn([[r * 0.955, lip * 1.05], [r * 1.01, lip * 0.45], ...shape.map(([a, b]) => [r * a, h * b] as const)], seg), bend);
  skin(s, sk[0], top, (c, x, yy, z) => { const q = Math.hypot(x, z) / r, a = Math.atan2(x, z), t = clamp(yy / h); c.copy(base).multiplyScalar(0.62 + 0.5 * t + 0.07 * Math.sin(a * 11) * q); if (yy < lip * 0.2) c.lerp(rim, 0.55); }, { p: [0, y, 0] });
  const pleats = seg * 2, g = turn([[r * 0.24, h * 0.16], [r * 0.6, h * 0.1], [r * 0.955, lip * 1.05]], pleats); skin(s, 'matte', warp(g, (v) => { const n = Math.round((Math.atan2(v.x, v.z) / (Math.PI * 2)) * pleats), q = Math.hypot(v.x, v.z) / r; bend(v); if (n & 1) v.y += h * 0.13 * Math.sin(clamp((q - 0.2) / 0.78) * Math.PI); }), (c, x, _y, z) => { const n = Math.round((Math.atan2(x, z) / (Math.PI * 2)) * pleats); c.copy(gl); if (n & 1) c.multiplyScalar(0.45); else c.lerp(rim, 0.22); }, { p: [0, y, 0] });
  for (let i = 0; i < (o.spots ?? 0); i++) { // spread over the skin by the golden angle, each one flat on it
    const a = i * 2.4 + 0.3, t = 0.16 + (((i * 0.618) % 1) * 0.62), f = t * (shape.length - 1), j = Math.min(shape.length - 2, Math.floor(f)), [ra, ya] = shape[j]!, [rb, yb] = shape[j + 1]!, q = (ra + (rb - ra) * (f - j)) * r, yy = (ya + (yb - ya) * (f - j)) * h, n = new THREE.Vector3(Math.sin(a) * (yb - ya) * h, (ra - rb) * r, Math.cos(a) * (yb - ya) * h).normalize(), sz = r * (0.13 + 0.07 * ((i * 0.37) % 1)), hot = !o.spot || o.spot[0] === 'glow';
    const v = new THREE.Vector3(Math.sin(a) * q, yy, Math.cos(a) * q); bend(v); v.addScaledVector(n, -sz * 0.08); blister(s, sz, [v.x, v.y + y, v.z], n, { h: 0.42, mat: hot ? 'glow' : o.spot![0], paint: hot ? undefined : (c) => { c.set(o.spot![1] as THREE.ColorRepresentation); } });
  } return s;
}
/** A mushroom cap on y 0: skin above, gills below, spots on top. About 14 * seg triangles. */
export function cap(s: Sculpt, r: number, h: number, y: number, skin: Surf, o: { gill?: Surf; spots?: number; spot?: Surf; seg?: number; droop?: number } = {}) {
  const seg = o.seg ?? 16, d = o.droop ?? 0.18; s.lathe(skin, [[r * 0.97, -h * d], [r, 0], [r * 0.93, h * 0.34], [r * 0.7, h * 0.72], [r * 0.36, h * 0.95], [0, h]], { p: [0, y, 0] }, seg); s.lathe(o.gill ?? GILL, [[0, h * 0.1], [r * 0.3, h * 0.12], [r * 0.97, -h * d]], { p: [0, y, 0] }, seg);
  for (let i = 0; i < (o.spots ?? 0); i++) { const a = i * 2.4 + 0.3, k = 0.28 + ((i * 0.37) % 0.55), q = Math.sin(k * 1.45) * r * 0.98, yy = y + h * Math.cos(k * 1.42), sz = r * (0.2 - k * 0.09); s.ico(o.spot ?? SPOT, sz, 0, { p: [Math.sin(a) * q, yy - sz * 0.1, Math.cos(a) * q], r: [i, i, 0], s: [1, 0.45, 1] }); } return s;
}
/** A stalk that has been thinking about growing straight. */
export const stalk = (s: Sculpt, m: Surf, pts: readonly (readonly [number, number, number])[], r: number, seg = 8, radial = 7) => s.pipe(m, pts, r, seg, radial);
/** A few small ones along for the ride. */
export function sprigs(s: Sculpt, at: readonly (readonly [number, number, number, number])[], skin: Surf = ['paint', '#f0a63c']) { for (const [x, y, z, k] of at) { s.cyl(FLESH, 0.02 * k, 0.03 * k, 0.12 * k, { p: [x, y + 0.06 * k, z] }, 'y', 5); s.sphere(skin, 0.07 * k, { p: [x, y + 0.12 * k, z], s: [1, 0.7, 1] }, 7); } return s; }

/** Anything this returns true for, the brain should skip its turn: still in the ground, or reeling. */
export const out = (p: Prop) => p.bot!.sink > 0.05 || p.bot!.stun > 0;
/** Two feet, no knees: bobs, sways and squelches along. Call every frame; it reads how fast the thing really moves. */
export function shamble(p: Prop, dt: number, w: WorldApi, names: { body: string; l?: string; r?: string }, o: { stride?: number; sway?: number; hop?: number; sfx?: SfxName; gain?: number; pitch?: number } = {}) {
  const s = p.state, b = p.bot!, v = Math.hypot(b.vel.x, b.vel.z), was = s.gait ?? 0; s.gait = was + (v * dt * Math.PI) / (o.stride ?? 0.7); s.go = damp(s.go ?? 0, clamp(v / 1.2), 8, dt); const t = Math.sin(s.gait), body = node(p, names.body), L = names.l && node(p, names.l), R = names.r && node(p, names.r);
  if (body) { body.rotation.z = t * (o.sway ?? 0.16) * s.go + Math.sin(b.age * 1.7 + p.uid) * 0.03; body.position.y = (body.userData.y ??= body.position.y) + Math.abs(t) * (o.hop ?? 0.06) * s.go; } if (L) { L.rotation.x = t * 0.7 * s.go; L.position.y = (L.userData.y ??= L.position.y) + Math.max(0, t) * 0.07 * s.go; } if (R) { R.rotation.x = -t * 0.7 * s.go; R.position.y = (R.userData.y ??= R.position.y) + Math.max(0, -t) * 0.07 * s.go; }
  if (Math.floor(was / Math.PI) !== Math.floor(s.gait / Math.PI) && s.go > 0.3) w.audio.play(o.sfx ?? 'fun_step', { pos: p.pos, gain: o.gain ?? 0.22, pitch: (o.pitch ?? 1) * rand(0.9, 1.1) });
}
export interface Slap { /** Starts when he is this near. */ reach: number; /** Seconds of rearing up. He can be gone by then. */ wind: number; /** How long the blow itself is, and the pause after. */ hit?: number; rest?: number; damage: number; /** Metres past `reach` it still connects. */ slack?: number; /** Half the angle in front that gets it, radians. */ arc?: number; knock?: number }
/**
 * One slow melee attack. Call every frame; returns 0 when idle, 0..1 while winding up, 1..2 through the blow and the rest. While it is not 0, do not walk.
 * Glows on the way up: that is the tell. Misses anybody who stepped back or to the side.
 */
export function slap(p: Prop, dt: number, w: WorldApi, o: Slap): number {
  const s = p.state, b = p.bot!, hit = o.hit ?? 0.18, rest = o.rest ?? 0.7, me = w.playerPos, d = Math.hypot(me.x - p.pos.x, me.z - p.pos.z); if (out(p)) { s.slap = -1; b.tint.setRGB(1, 1, 1); return 0; }
  if ((s.slap ?? -1) < 0) { if (d > o.reach || Math.abs(me.y - p.pos.y) > 1.6 || w.face(p) > 0.5 || !w.mayAttack(p, 'melee', o.wind + hit + 0.2)) return 0; s.slap = 0; s.slapped = false; w.audio.play('fun_talk', { pos: p.center, gain: 0.5, pitch: 1.3 * rand(0.92, 1.08) }); }
  s.slap += dt; const t = s.slap as number; if (t < o.wind) { if (t < o.wind * 0.72) w.face(p); /* after that he has made up his mind, and you can walk round it */ w.mayAttack(p, 'melee', hit + 0.3); const k = t / o.wind; b.tint.setRGB(1 + k * 0.9, 1 + k * 0.45, 1); return Math.max(0.001, k * 0.999); }
  if (!s.slapped) { s.slapped = true; b.tint.setRGB(1, 1, 1); w.audio.play('fun_swipe', { pos: p.center, gain: 0.7, pitch: rand(0.9, 1.1) }); }
  if (!s.landed && t < o.wind + hit) { const a = Math.atan2(me.x - p.pos.x, me.z - p.pos.z) - b.yaw, off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d < o.reach + (o.slack ?? 0.35) && off < (o.arc ?? 0.8) && Math.abs(me.y - p.pos.y) < 1.6) { s.landed = true; w.hurt(o.damage, p.center.clone(), { knock: o.knock ?? 2 }); } }
  if (t > o.wind + hit + rest) { s.slap = -1; s.landed = false; return 0; } return 1 + clamp((t - o.wind) / (hit + rest));
}
/** Comes apart: the named nodes fly, the rest is dust and pulp. Return the result from onDestroy. `node`s that burst (caps) go up, not sideways. */
export function splat(p: Prop, h: HitInfo, w: WorldApi, nodes: string[], k = 1, soft: string[] = []) {
  for (const n of soft) { const o = node(p, n); if (o?.parent && o.visible) { const q = o.getWorldPosition(new THREE.Vector3()); q.y -= 0.3; w.fx.burst(q, 'goo', 5, 0.7); w.fx.burst(q, 'spores', 7, 0.8); } } // arms go up in dust: a pale one lying about on its own looks like somebody's
  const kick = h.source === 'blast' ? 6 : 2.6; for (const n of nodes) { const o = node(p, n); if (!o || !o.parent || !o.visible) continue; w.debris(o, { vel: h.dir.clone().multiplyScalar(kick).add(new THREE.Vector3(rand(-2, 2), h.weak ? rand(5, 7.5) : rand(2, 4), rand(-2, 2))), material: 'fungus', life: rand(4, 6.5) }); }
  const c = p.center; w.fx.burst(c, 'goo', Math.round(18 * k), 1.1 * k); w.fx.burst(c, 'spores', Math.round(26 * k), 1.2 * k); w.fx.light(c, 0xffb52e, 5 * k, 7, 0.14); w.audio.play('break_fungus', { pos: c, gain: 0.85, pitch: clamp(1.35 - p.size.y * 0.2, 0.5, 1.3) * rand(0.92, 1.08) }); w.audio.play('fun_die', { pos: c, gain: 0.5, pitch: clamp(1.4 - p.size.y * 0.25, 0.4, 1.4) * rand(0.9, 1.1) }); return true;
}
/** Wet cardboard: a bullet through the body leaves the same small hole whatever the gun cost. `most` is what an elephant gun does. Soft spots get everything, and so do blasts off the scenery or off each other. First line of onHit. How many holes a second is `plate` in the BotDef. */
export const soak = (p: Prop, h: HitInfo, most = 40) => {
  muffle(p, h); if (h.source !== 'bullet' || h.weak || (h.part && h.part !== 'body') || h.damage >= 800 /* no bullet does that: it is a rocket, and it is in his belly */) return;
  const s = p.state, now = p.bot!.age; if (s.wetAt !== now) { s.wetAt = now; s.wet = 0; } h.damage = Math.min(most * (1 - Math.exp(-h.damage / most)), most * 2.5 - s.wet); s.wet += h.damage; // nine pellets, or six guns, at once: one big hole, not nine
};
/** Shells go off against wet cardboard too: a grenade is about three per customer, not one per crowd. Put it in the hat, or in something that bursts. */
export const muffle = (p: Prop, h: HitInfo, again?: number) => { if (h.source === 'blast' && h.gun) h.damage = Math.min(h.damage, 2.8 * Math.sqrt(h.damage)); numb(p, h, again); };
/** The first shell does all of that. The next one lands in what the first has left, and it takes a moment to grow back: `again` is the share each one uses up, so a belt of grenades is mostly noise. Never for a soft spot. */
export function numb(p: Prop, h: HitInfo, again = 1) {
  if (h.foe || !p.def.bot!.plate || (h.part && p.def.parts?.some((z) => z.name === h.part && z.weak))) return; const blast = h.source === 'blast' && h.gun; if (!blast && !h.shell) return;
  const s = p.state, now = p.bot!.age; s.pulp = Math.max(0, (s.pulp ?? 0) - (now - (s.pulpAt ?? now)) / REGROW); s.pulpAt = now; const k = 1 - s.pulp; h.damage *= k; if (blast) { const b = p.bot as unknown as { kick: THREE.Vector3; vy: number }; b.kick.multiplyScalar(k); if (b.vy > 0) b.vy *= k; /* nor does a stream of them keep a crowd off */ s.pulp = Math.min(1, s.pulp + again); } // the shell itself comes first and is the same shell
}
const REGROW = 3;
/** What a loose piece does in its last seconds. The collider is a puck: nobody wants to shoot at an invisible man. */
const puck = (r: number): DebrisOpts['collider'] => ({ k: 'cyl', r: Math.max(0.12, r * 0.6), h: 0.14, p: [0, 0.09, 0] });
/** The cap goes up like a cork, spinning, with a trail of spores. */
export function pop(p: Prop, name: string, w: WorldApi, dir: THREE.Vector3, up = 6.5, out = 1.6, life = 5) { const o = node(p, name); if (!o || !o.parent || !o.visible) return; let t = 0, n = 0; w.debris(o, { vel: new THREE.Vector3(dir.x * out + rand(-0.7, 0.7), up, dir.z * out + rand(-0.7, 0.7)), spin: new THREE.Vector3(rand(-3, 3), rand(9, 15), rand(-3, 3)), material: 'fungus', life, onUpdate: (q, dt) => { if ((t += dt) < 0.7 && t > n * 0.06) { n++; w.fx.burst(q.position, 'spores', 3, 0.3); } } }); }
/**
 * The rest of him: stays up a moment, wonders where his cap went, then goes down like a tent with the pole pulled. `rig` is the node with everything in it, `body` the soft one inside it.
 * `lean` topples it instead, for things too tall to fold.
 */
export function slump(p: Prop, w: WorldApi, dir: THREE.Vector3, o: { rig?: string; body?: string; limbs?: string[]; stand?: number; life?: number; lean?: boolean; neck?: number } = {}) {
  const rig = node(p, o.rig ?? 'rig'); if (!rig || !rig.parent) return; const soft = o.body ? node(p, o.body) : null, arms = (o.limbs ?? []).map((n) => node(p, n)).filter((n) => !!n && n.visible) as THREE.Object3D[], stand = o.stand ?? 0.45, at = p.pos.clone(), yaw = p.bot!.yaw, side = dir.x * Math.cos(yaw) - dir.z * Math.sin(yaw), back = dir.x * Math.sin(yaw) + dir.z * Math.cos(yaw), pose = rig.rotation.clone(), a0 = arms.map((x) => x.rotation.x), top = o.neck ?? p.size.y * 0.7; let t = 0, n = 0, thud = false; rig.rotation.set(0, 0, 0); rig.position.set(0, 0, 0);
  const wrap = new THREE.Group(); rig.parent.add(wrap); wrap.add(rig);
  w.debris(wrap, { vel: new THREE.Vector3(dir.x * 0.5, 0, dir.z * 0.5), spin: new THREE.Vector3(), mass: 20, collider: puck(p.def.bot!.r), material: 'fungus', life: o.life ?? 4.5, onUpdate: (_o, dt) => {
    t += dt; const k = clamp((t - stand) / (o.lean ? 0.75 : 0.5)), f = o.lean ? k * k * (1.5 - 0.06 * Math.sin(clamp((t - stand - 0.75) * 5) * Math.PI)) : (1 - (1 - k) ** 2) * 0.55, sway = Math.sin(t * 13) * 0.1 * (1 - k); rig.rotation.set(pose.x * (1 - k) + back * f + sway * 0.6, 0, pose.z * (1 - k) - side * f + sway);
    if (soft) { const q = k * k * (3 - 2 * k); soft.scale.set(1 + q * 0.42, 1 - q * 0.74, 1 + q * 0.42); } arms.forEach((x, i) => { x.rotation.x = a0[i]! * (1 - k) + 1.1 * k; }); if (t < stand + 0.4 && t > n * 0.07) { n++; w.fx.burst(_v.set(at.x, at.y + top * (1 - k * 0.7), at.z), 'spores', 4, 0.55); } if (!thud && k > (o.lean ? 0.97 : 0.7)) { thud = true; w.audio.play('fun_step', { pos: at, gain: 0.6, pitch: 0.6 }); w.fx.burst(_v.set(at.x, at.y + 0.1, at.z), 'dust', 6, 0.7); }
  } });
}
/** Noise, goo and dust of something coming apart. `splat` without the pieces. */
export function squelch(p: Prop, w: WorldApi, k = 1) { const c = p.center; w.fx.burst(c, 'goo', Math.round(16 * k), 1.1 * k); w.fx.burst(c, 'spores', Math.round(24 * k), 1.2 * k); w.fx.light(c, 0xffb52e, 5 * k, 7, 0.14); w.audio.play('break_fungus', { pos: c, gain: 0.85, pitch: clamp(1.35 - p.size.y * 0.2, 0.5, 1.3) * rand(0.92, 1.08) }); w.audio.play('fun_die', { pos: c, gain: 0.5, pitch: clamp(1.4 - p.size.y * 0.25, 0.4, 1.4) * rand(0.9, 1.1) }); }
/** Soft things notice being shot: leans away from it and springs back. Give it the top node. */
export const wobble = (p: Prop, name: string, dt: number, k = 130, c = 7) => { const s = p.state, o = node(p, name); if (!o) return; s.wob ??= 0; s.wobV ??= 0; const h = Math.min(dt, 0.033); s.wobV += (-s.wob * k - s.wobV * c) * h; s.wob += s.wobV * h; o.scale.set(1 - s.wob * 0.5, 1 + s.wob, 1 - s.wob * 0.5); };
export const flinch = (p: Prop, h: HitInfo) => { p.state.wobV = (p.state.wobV ?? 0) - clamp(h.damage / 25, 0.3, 2) * 2.2; };
/** Another of its kind close by that is hurt, worst first. For healers. */
export const patient = (p: Prop, w: WorldApi, r: number) => { let best: Prop | null = null, low = 0.98; for (const b of w.bots) if (b !== p && b.alive && b.bot!.sink < 0.1 && !b.def.bot!.boss && b.pos.distanceTo(p.pos) < r && b.hp / b.def.hp < low) { low = b.hp / b.def.hp; best = b; } return best; };
