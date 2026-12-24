import * as THREE from 'three';
import type { LevelId } from '../core/catalog';
import type { ColliderSpec, InvasionDef, LevelBuilder, SkyDef, V3 } from '../core/types';
import { Sculpt, type Surf } from '../core/sculpt';
import { clamp, ease, makeRng, rand, smooth } from '../core/math';
import { getProp } from '../props';
import { x } from '../props/city-art';
import { AMBER_GLOW, BARK, FLESH, FLESH2, GILL, GILL_GLOW, MOSS, SPOT } from '../props/fungus/kit';
import { FUSED, fuse } from '../props/smash/fuse';
import { shroom, type Shroom } from '../game/shrooms';
import type { World } from '../game/world';
import { downtown } from './downtown';
import { at, byHand, g, Growth, SKIN, sooner, wave, type Skin } from './outbreak-kit';

/**
 * Act three, second half: the aquarium to downtown. The first six are in outbreak.ts, the words for writing waves with in outbreak-kit.ts.
 * Everybody has been introduced by now, so these are about who to shoot first: a puffer on the same `at` as a crowd is a gift, a mother behind a husk is not.
 */

/** What this run's scenery still has up its sleeve: see Growth.later. */
let wild: Growth | null = null;
/** Up it comes; without a show if that wave was won on an earlier try and he starts from the checkpoint. */
const wake = (b: LevelBuilder, n: number) => wild?.wake(n, b.time < 0.5);

// ───────── more ways to ruin a floor ─────────
const TURF: Surf = ['matte', '#63753a'], TURF2: Surf = ['matte', '#7d8c42'], TURF3: Surf = ['matte', '#8c7a3c'], THREAD: Surf = ['matte', '#e6dcc0'];
/** Moss, in patches, thick enough to see and too thin to trip over: [x, z, radius]. 80 triangles each. It is what makes a clean floor look like nobody has been in for a month. */
function moss(s: Growth, list: readonly (readonly [number, number, number])[], tones: readonly Surf[] = [TURF, TURF2, TURF3]) {
  return s.art((q) => list.forEach(([X, Z, R], i) => {
    const y = s.floor(X, Z) + 0.007 + (i % 5) * 0.0016, n = 17, blob = (r: number, h: number, m: Surf, cx: number, cz: number) => { const v: number[] = [], u = s.r(0, 6), e: number[] = Array.from({ length: n }, (_, k) => r * (0.88 + 0.13 * Math.sin((k / n) * 18.85 + u) + 0.07 * Math.sin((k / n) * 43.98 + u * 3) + s.r(-0.04, 0.04))); for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, b = ((k + 1) / n) * 6.283, p = e[k]!, t = e[(k + 1) % n]!; v.push(cx, h, cz, cx + Math.sin(a) * p, h * 0.2, cz + Math.cos(a) * p, cx + Math.sin(b) * t, h * 0.2, cz + Math.cos(b) * t); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); q.geo(m, f, { p: [0, y, 0] }); };
    blob(R, 0.012, tones[i % tones.length]!, X, Z); blob(R * 0.62, 0.03, tones[(i + 1) % tones.length]!, X + s.r(-0.2, 0.2) * R, Z + s.r(-0.2, 0.2) * R); for (let k = 0; k < 3; k++) { const a = s.r(0, 6.28), d = R * s.r(0.3, 0.8); q.ico(k % 2 ? MOSS : TURF2, s.r(0.08, 0.2), 0, { p: [X + Math.sin(a) * d, y + 0.02, Z + Math.cos(a) * d], s: [1.3, 0.55, 1.1], r: [0, a, 0] }); }
  }));
}
/** A root as thick as a drainpipe, with squatters. For walls, ceilings and the edges of things: nothing solid. */
function root(s: Growth, pts: readonly V3[], r = 0.16, buds = 5, skin: Skin = 'ochre', m: Surf = BARK) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))); s.art((q) => {
    q.pipe(m, pts, r, pts.length * 3, 5); q.pipe(FLESH2, pts.map((p, i): V3 => [p[0] + Math.sin(i * 2.3) * r * 0.9, p[1] + r * 0.7, p[2] + Math.cos(i * 2.3) * r * 0.9]), r * 0.38, pts.length * 3, 3);
  });
  for (let i = 0; i < buds; i++) s.own(() => s.art((q) => { const p = c.getPoint((i + 0.7) / (buds + 0.4)), h = r * s.r(1.4, 2.6); q.cyl(FLESH, h * 0.16, h * 0.24, h, { p: [p.x, p.y + r + h * 0.4, p.z] }, 'y', 5, true).lathe(SKIN[skin], [[h * 0.62, h * 0.8], [h * 0.52, h * 1.06], [h * 0.26, h * 1.26], [0, h * 1.3]], { p: [p.x, p.y + r, p.z] }, 7).lathe(i % 2 ? AMBER_GLOW : GILL, [[0, h * 0.86], [h * 0.62, h * 0.8]], { p: [p.x, p.y + r, p.z] }, 7); }), { colors: [new THREE.Color(SKIN[skin][1]).getHex(), 0xe9dcba] }); return s;
}
/** One geometry of whatever `f` draws. */
const one = (b: LevelBuilder, f: (s: Sculpt) => void) => { const s = new Sculpt(), l: { mat: THREE.Material; geo: THREE.BufferGeometry }[] = []; f(s); s.build().traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) l.push({ mat: m.material as THREE.Material, geo: m.geometry }); }); return b.own(fuse(l)); };
/** The same thing many times over, moving a little: one draw call. `move` sets position, rotation and scale of number i. */
function swarm(b: LevelBuilder, n: number, f: (s: Sculpt) => void, move: (i: number, t: number, o: THREE.Object3D) => void, tint?: readonly number[]) {
  const im = b.own(new THREE.InstancedMesh(one(b, f), FUSED, n)), o = new THREE.Object3D(), c = new THREE.Color(), gone: boolean[] = (im.userData.gone = []); im.frustumCulled = false; const set = (t: number) => { for (let i = 0; i < n; i++) { move(i, t, o); if (gone[i]) o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) im.setColorAt(i, c.set(tint?.[i % tint.length] ?? 0xffffff)); set(0); b.statics(im, []); b.tick((_dt, t) => { if (im.visible) set(t); }); return im;
}
/** These float about, and burst like anything else that grows: number i is `r(i)` round, `y` off its middle. `with`: what is tied to them. */
function prey(b: LevelBuilder, im: THREE.InstancedMesh, r: (i: number) => number, tint: readonly number[], y = 0, tied: readonly THREE.InstancedMesh[] = []) {
  (b as unknown as World).shrooms.plant(Array.from({ length: im.count }, (_, i) => shroom({ r: r(i), colors: [tint[i % tint.length]!, 0xfff3d6], follow: (at) => { at.fromArray(im.instanceMatrix.array, i * 16 + 12); at.y += y; return r(i); }, hide: () => { for (const m of [im, ...tied]) m.userData.gone[i] = true; } })));
}
/** A piece of growth that is its own object, for whatever has to move later on. Its mushrooms are for whoever knows when it stands still. */
function solo(s: Growth, seed: number, f: (s: Growth) => void) { const o = new THREE.Group(), q = new Growth(Object.create(s.b, { statics: { value: (m: THREE.Object3D) => { o.add(m); } } }) as LevelBuilder, seed); q.nested = true; q.skins = s.skins; f(q); q.done(); s.b.statics(o, []); return { o, crop: q.crop as Shroom[] }; }
/** Far away and enormous, a lot of them: [x, z, height, skin, y]. */
const horizon = (s: Growth, list: readonly (readonly [number, number, number, Skin, number?])[]) => { for (const [X, Z, h, skin, y] of list) s.giant(X, Z, h, { skin, y: y ?? 0, solid: false, seg: 16 }); return s; };

// ───────── one thing per place that nobody else has ─────────
/** The aquarium: they never learnt to swim, so they do it in the air. */
function jellies(b: LevelBuilder) {
  const P = [[-3.4, 5.2, 5.8, 0.8], [3.2, 4.6, 3.6, 0.62], [-6.6, 5.4, 0.4, 0.95], [5.4, 5.6, 0.8, 0.8], [-2.6, 4.9, -3.6, 0.7], [2.9, 5.7, -8.6, 1], [-8.6, 5.9, -8.4, 0.9], [9.6, 6, -9.4, 0.8], [-10.6, 4.9, 8.2, 0.7], [7.2, 6.1, 5.4, 0.72], [0.4, 6.6, -11.4, 0.85], [-5.4, 6.3, -12, 0.66]] as const;
  const TINT = [0xff9a4a, 0xb98aff, 0x4fd0b8, 0xffc84a, 0xff7fb0], im = swarm(b, P.length, (s) => { s.lathe(['paint', '#ffffff'], [[0.94, -0.05], [1, 0.08], [0.9, 0.38], [0.6, 0.66], [0.25, 0.79], [0, 0.82]], undefined, 14).lathe(GILL_GLOW, [[0, 0.22], [0.5, 0.16], [0.94, -0.05]], undefined, 14); for (let i = 0; i < 7; i++) { const a = i * 0.898, r = 0.32 + (i % 3) * 0.2, l = 1.1 + (i % 4) * 0.34; s.pipe(i % 2 ? THREAD : FLESH, [[Math.sin(a) * r, 0.1, Math.cos(a) * r], [Math.sin(a + 0.4) * r * 1.2, -l * 0.5, Math.cos(a + 0.4) * r * 1.2], [Math.sin(a) * r * 0.8, -l, Math.cos(a) * r * 0.8]], 0.024, 5, 3); } for (let i = 0; i < 5; i++) s.ico(SPOT, 0.13, 0, { p: [Math.sin(i * 1.26) * 0.62, 0.6, Math.cos(i * 1.26) * 0.62], s: [1, 0.5, 1] }); },
    (i, t, o) => { const [X, y, Z, r] = P[i]!, k = Math.sin(t * 1.5 + i * 1.9); o.position.set(X + Math.sin(t * 0.13 + i * 2.1) * 1.1, y + Math.sin(t * 0.42 + i) * 0.28 + k * 0.05, Z + Math.cos(t * 0.11 + i * 1.3) * 1.1); o.rotation.set(Math.sin(t * 0.5 + i) * 0.13, i + t * 0.1, Math.cos(t * 0.4 + i) * 0.13); o.scale.set(r * (1 - k * 0.09), r * (1 + k * 0.13), r * (1 - k * 0.09)); }, TINT); prey(b, im, (i) => P[i]![3] * 1.02, TINT, 0.1);
}
/** The balloon factory: full of its own spores and on a string, like everything else here. */
function floaters(b: LevelBuilder, s: Growth) {
  const P = ([[-6.2, 9.6, 3.1, 0.62], [6.4, 11, 3.4, 0.7], [7.8, 4.4, 4.2, 0.9], [-3.4, 1.6, 5, 0.72], [3.4, 3, 5.6, 0.66], [-3.6, -8, 5.2, 0.8], [6.4, -7.2, 4.2, 0.72], [11.4, -4, 3.6, 0.66], [-6.4, -13.4, 4.6, 0.85], [7.2, -14, 5.4, 0.9], [12.2, -17.4, 4, 0.7], [-13, -15.6, 3.8, 0.66], [11.8, 1, 6, 0.8], [-10.4, 12.2, 4.4, 0.74]] as const).map(([X, Z, y, r]) => ({ X, Z, y, r, f: s.floor(X, Z) }));
  s.art((q) => { for (const p of P) q.ico(BARK, 0.17, 0, { p: [p.X, p.f + 0.08, p.Z], s: [1.2, 0.8, 1] }); }); const sway = (i: number, t: number) => [Math.sin(t * 0.5 + i * 1.7) * 0.4, Math.cos(t * 0.43 + i * 2.3) * 0.4] as const;
  const TINT = [0xf07a5a, 0x9f7ae8, 0xf2c24a, 0xe87ab0, 0xa8bc52], im = swarm(b, P.length, (q) => { q.lathe(['paint', '#ffffff'], [[0, -0.98], [0.3, -0.93], [0.74, -0.62], [0.98, -0.1], [0.9, 0.44], [0.55, 0.84], [0, 1]], undefined, 15).torus(AMBER_GLOW, 0.86, 0.035, { p: [0, -0.42, 0], r: [Math.PI / 2, 0, 0] }, 6.283, 15).cyl(FLESH2, 0.05, 0.13, 0.16, { p: [0, -1.04, 0] }, 'y', 7); for (let i = 0; i < 12; i++) { const a = i * 2.4, e = 1.1 - i * 0.16; q.ico(SPOT, 0.14, 0, { p: [Math.sin(a) * Math.cos(e) * 0.94, Math.sin(e) * 0.95, Math.cos(a) * Math.cos(e) * 0.94], s: [1, 1, 1] }); } }, (i, t, o) => { const p = P[i]!, [sx, sz] = sway(i, t), k = 1 + Math.sin(t * 1.1 + i) * 0.03; o.position.set(p.X + sx, p.y + Math.sin(t * 0.8 + i) * 0.14, p.Z + sz); o.rotation.set(sz * 0.3, i, -sx * 0.3); o.scale.set(p.r * k, p.r / k, p.r * k); }, TINT);
  const lift = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), strings = swarm(b, P.length, (q) => q.cyl(THREAD, 0.012, 0.02, 1, { p: [0, 0.5, 0] }, 'y', 3, true), (i, t, o) => { const p = P[i]!, [sx, sz] = sway(i, t); lift.set(sx, p.y + Math.sin(t * 0.8 + i) * 0.14 - p.r * 1.05 - p.f, sz); o.position.set(p.X, p.f, p.Z); o.scale.set(1, lift.length(), 1); o.quaternion.setFromUnitVectors(up, lift.normalize()); }); prey(b, im, (i) => P[i]!.r * 1.02, TINT, 0, [strings]);
}
/** Boom & Sons, outside: some of what went up last year is still going up. */
function display(b: LevelBuilder, from: readonly (readonly [number, number, number])[]) { let t = 5, i = 0; const p = new THREE.Vector3(); b.tick((dt) => { if ((t -= dt) > 0) return; t = rand(4, 8); const f = from[i++ % from.length]!; p.set(f[0] + rand(-5, 5), f[1] + rand(5, 12), f[2]); b.fx.explosion(p, 'firework', 5); b.audio.play('firework_crackle', { pos: p, gain: 0.3, pitch: rand(0.7, 1) }); }); }
/** The store: it stocks itself now. */
function stand(s: Growth, X: number, Z: number, ry: number, text: string, skin: Skin) {
  if (!s.free(X, Z, 0.9)) return; const y = s.floor(X, Z), c = Math.cos(ry), n = Math.sin(ry); s.art((q) => { for (let i = 0; i < 3; i++) q.box(['wood', '#b98a52'], 1.7, 0.14, 0.05, { p: [0, 0.12 + i * 0.2, 0.42] }).box(['wood', '#a87a45'], 1.7, 0.14, 0.05, { p: [0, 0.12 + i * 0.2, -0.42] }); for (const k of [-1, 1]) q.box(['wood', '#8f6638'], 0.06, 0.62, 0.86, { p: [k * 0.84, 0.31, 0] }); q.box(['matte', '#6b4b31'], 1.62, 0.08, 0.8, { p: [0, 0.54, 0] }); }, { p: [X, y, Z], r: [0, ry, 0] });
  s.solid({ k: 'box', half: [0.87, 0.33, 0.46], p: [X, y + 0.33, Z], ry }); for (const k of [-0.5, 0, 0.5]) s.cluster(X + c * k, Z - n * k, 4, 0.32, { y: y + 0.56, skin, k: 1.1, glow: k === 0 }); s.sign(text, 1.3, 0.44, [X + n * 0.47, y + 0.34, Z + c * 0.47], ry, { bg: '#ffc81f', fg: '#c01c30', border: '#c01c30' });
}

// ───────── downtown: how it ends ─────────
const PEACE: SkyDef = downtown.sky, CITY = { ...PEACE, top: 0x5c4c8c, horizon: 0xe2bc6c, ground: 0x6d6a4a, sunColor: 0xffdca6, sunIntensity: 3.15, ambient: 0xdfd8cc, ambientIntensity: 1.4, fog: { color: 0xceb67c, near: 55, far: 260 } } satisfies SkyDef;
/** Lower and greener by the wave. Every one names everything, or a checkpoint would leave the sky half way. */
const DUSK: SkyDef = { ...CITY, top: 0x46346f, horizon: 0xd99a50, sunColor: 0xffc487, sunIntensity: 3, fog: { color: 0xc09658, near: 50, far: 240 } }, RENT: SkyDef = { ...CITY, top: 0x24524a, horizon: 0xc6d47a, sunColor: 0xfff0b4, sunIntensity: 3.1, ambient: 0xdce0c8, ambientIntensity: 1.5, fog: { color: 0xb6c27a, near: 60, far: 280 } };
/** The landlord wants the roundabout, so whatever stands on it goes: the donut has had a good run. The banner over the street goes too, it hung in front of his hat. */
const evict = (b: LevelBuilder) => { for (const p of [...(b as unknown as World).props.values()]) if (!p.def.bot && (p.def.id === 'city_banner' || Math.hypot(p.center.x, p.center.z) < 3.6)) b.destroy(p, { source: 'script', foe: true }); b.shake(0.6); };

/** Seconds after he falls. The town lets go of its mushrooms one at a time, nearest the park last; the sky comes back; the deposit is returned; and somebody drops by to see whether anyone has handed in a spore. */
class Credits {
  private t = -1; private up = false; private trees: { o: THREE.Object3D; crop: Shroom[]; at: number; lean: number; done: boolean }[] = []; private donut = new THREE.Group(); private bud: THREE.Object3D; private ship: THREE.Group; private garden: THREE.InstancedMesh; private beds: { x: number; y: number; z: number; r: number; at: number }[] = []; private cues = 0; private next = 0; private p = new THREE.Vector3();
  constructor(private b: LevelBuilder, private s: Growth) {
    this.donut.add(getProp(x('donut')).model(0)); this.bud = solo(s, 5, (q) => q.cluster(0, 0, 3, 0.12, { skin: 'violet', k: 1.5 })).o; this.donut.add(this.bud); this.bud.position.set(0.1, 4, 0); this.bud.scale.setScalar(0.001); this.donut.rotation.y = 0.25; this.donut.visible = false; b.statics(this.donut, []); this.shrooms.plant([shroom({ r: 0.35, colors: [0x8a4fd0, 0xe9dcba], follow: (at) => (this.bud.scale.x > 0.5 && this.bud.visible ? (this.bud.getWorldPosition(at).setY(at.y + 0.25), 0.35) : 0), hide: () => { this.bud.visible = false; } })]);
    const r = makeRng(77); for (let i = 0; i < 900 && this.beds.length < 130; i++) { const a = r() * 6.283, q = i % 3 ? 4.5 + r() * 14 : 1.4 + r() * 1.6, X = Math.sin(a) * q, Z = Math.cos(a) * q, y = q < 3.1 ? 0.7 : s.floor(X, Z); if ((q > 3.1 && !s.free(X, Z, 0.15)) || (Math.abs(X) > 10 && Math.abs(Z) > 10)) continue; this.beds.push({ x: X, y, z: Z, r: 1.2 + r() * 1, at: 6 + q * 0.13 + r() * 0.5 }); }
    this.garden = swarm(b, this.beds.length, (q) => { q.cyl(['matte', '#4f8a3a'], 0.014, 0.022, 0.5, { p: [0, 0.25, 0] }, 'y', 4, true).ico(['matte', '#4f8a3a'], 0.09, 0, { p: [0.08, 0.14, 0], s: [1.2, 0.3, 0.6], r: [0, 0, 0.5] }).ico(['matte', '#ffd24a'], 0.055, 0, { p: [0, 0.53, 0.02] }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; q.ico(['paint', '#ffffff'], 0.085, 0, { p: [Math.sin(a) * 0.105, 0.52, Math.cos(a) * 0.105], s: [1, 0.4, 1] }); } }, (i, t, o) => { const d = this.beds[i]!, k = this.t < d.at ? 0 : ease.outBack(clamp((this.t - d.at) / 0.5)); o.position.set(d.x, d.y, d.z); o.rotation.set(Math.sin(t * 1.4 + d.x) * 0.08, i, Math.cos(t * 1.2 + d.z) * 0.08); o.scale.setScalar(Math.max(0.001, k * d.r)); }, [0xff8fb8, 0xffffff, 0xffc05a, 0xa8b8ff, 0xff8a6a]); this.garden.visible = false;
    this.ship = this.visitor(); this.ship.visible = false; b.statics(this.ship, []); b.tick((dt) => { if (!this.up) this.ready(); if (this.t >= 0) this.play(dt); });
  }
  /** Everything he planted, so that it can go when he does. */
  tree(X: number, Z: number, h: number, skin: Skin, y = 0, near = false) { const stem: ColliderSpec = { k: 'cyl', r: h * 0.075, h: h * 0.72, p: [X, y + h * 0.36, Z] }; if (near) this.s.solid(stem); const { o, crop } = solo(this.s, 11 + this.trees.length, (q) => { q.giant(0, 0, h, { skin, solid: false, seg: 18 }); if (near) q.veins(0, 0, 3.2, 9).cluster(0.7, 0.4, 5, 0.5, { k: 1.6 }); }); o.position.set(X, y, Z); if (near) crop[0]!.stem = stem; this.trees.push({ o, crop, at: 1.2 + this.trees.length * 0.3, lean: Math.sign(X || 1) * -1.35, done: false }); }
  /** Everything of his is up: now it can be shot. In the first frame, because Growth.done is what stands the stems up. */ private ready() { this.up = true; for (const q of this.trees) this.shrooms.plant(q.crop, q.o.position.x, q.o.position.y, q.o.position.z); }
  private get shrooms() { return (this.b as unknown as World).shrooms; }
  roll() { if (this.t >= 0) return; this.t = 0; const { b } = this; this.garden.visible = true; b.after(1.6, () => b.skyTo({ ...PEACE }, 4.5)); }
  private visitor() {
    const o = new THREE.Group(), s = new Sculpt(), H: Surf = ['steel', '#9aa3b2'], D: Surf = ['gunmetal', '#3a3f4c'], L: Surf = ['glow', '#7dff5a']; s.lathe(H, [[0, -0.5], [1.1, -0.45], [2.6, 0], [1.3, 0.5], [0, 0.6]], undefined, 20).lathe(['ceramic', '#3fae86'], [[1.05, 0.5], [0.85, 1], [0.4, 1.3], [0, 1.36]], undefined, 14).cyl(L, 0.7, 0.7, 0.08, { p: [0, -0.5, 0] }, 'y', 14); for (let i = 0; i < 10; i++) s.sphere(L, 0.11, { p: [Math.sin(i * 0.628) * 2.45, 0.02, Math.cos(i * 0.628) * 2.45] }, 6);
    for (const k of [-1, 1]) s.cyl(D, 0.02, 0.02, 1.7, { p: [k * 2.2, -1.1, 0] }, 'y', 4); s.box(D, 6.1, 1.75, 0.06, { p: [0, -2.75, 0] }).sign('LOST: ONE (1) SPORE\nPLEASE KEEP IT', 6, 1.65, { bg: '#fff6e0', fg: '#1f4a38', border: '#7dbf5a' }, { p: [0, -2.75, 0.035] }).sign('LOST: ONE (1) SPORE\nPLEASE KEEP IT', 6, 1.65, { bg: '#fff6e0', fg: '#1f4a38', border: '#7dbf5a' }, { p: [0, -2.75, -0.035], r: [0, Math.PI, 0] }); o.add(s.build()); return o;
  }
  private play(dt: number) {
    const { b, p } = this, was = this.t, t = (this.t += dt), hit = (k: number) => was < k && t >= k;
    for (const q of this.trees) { const k = (t - q.at) / 1.5; if (k < 0 || q.done) continue; const y = clamp(k); if (was < q.at) { if (!q.crop[0]!.on) { q.done = true; this.shrooms.drop(q.crop); q.o.visible = false; continue; } /* he has seen to that one himself */ this.shrooms.drop(q.crop); b.audio.play('fun_die', { pos: q.o.position.clone().setY(8), gain: 0.5, pitch: rand(0.35, 0.5) }); } q.o.rotation.z = q.lean * y * y; q.o.scale.set(1 + y * 0.15, 1 - 0.75 * smooth(y), 1 + y * 0.15); if (k >= 1) { q.done = true; q.o.visible = false; p.copy(q.o.position).setY(q.o.position.y + 3); b.fx.explosion(p, 'confetti', 6); b.fx.burst(p, 'spores', 24, 3); b.audio.play('pop', { pos: p.clone(), gain: 0.8, pitch: 0.6 }); } }
    if (t > 3.6 && t < 5.6) for (const q of this.s.sink()) { q.g.position.y -= dt * 0.7; q.g.visible &&= t < 5.4; } // his roots go under with him
    if (hit(5.4)) { this.donut.visible = true; p.set(0, 0.8, 0); b.fx.burst(p, 'soil', 40, 2.2); b.audio.play('fun_out', { pos: p.clone(), gain: 1, pitch: 0.8 }); b.shake(0.4); this.cues = 0; }
    if (this.donut.visible) { const k = clamp((t - 5.4) / 0.9); this.donut.position.y = 0.7 - 4.4 * (1 - ease.outBack(k)); if (hit(6.2)) { p.set(0, 3, 0); b.fx.burst(p, 'confetti', 60, 2.6); b.fx.burst(p, 'candy', 30, 2); b.audio.play('jackpot', { gain: 0.7 }); b.audio.play('party_horn', { pos: p.clone(), gain: 0.8 }); b.bonus(p.clone().setY(4.6), 'DEPOSIT RETURNED', 1); } }
    if (t > 5.8 && t < 13 && t > this.next) { this.next = t + 0.42; const a = this.cues++ * 2.4; p.set(Math.sin(a) * rand(18, 34), rand(26, 40), Math.cos(a) * rand(18, 34) - 8); b.fx.explosion(p, 'firework', 7); b.audio.play('firework_crackle', { pos: p.clone(), gain: 0.45, pitch: rand(0.7, 1.2) }); }
    // In over the rooftops, a look, a think, and out rather faster.
    const u = t - 7.4; if (u > 0 && u < 6.2) { this.ship.visible = true; if (hit(7.42)) b.audio.play('whoosh', { gain: 0.7, pitch: 0.5 }); const me = b.playerEye, a = Math.atan2(-me.x, -me.z), c = Math.cos(a), n = Math.sin(a), d = Math.min(13, Math.max(8, Math.hypot(me.x, me.z) - 4)), side = u < 1.9 ? -62 * (1 - smooth(u / 1.9)) ** 1.5 : u < 4.4 ? 0 : 90 * ((u - 4.4) / 1.8) ** 2.4, look = clamp((u - 2) * 3) * clamp((4.4 - u) * 3); this.ship.position.set(me.x + n * d + c * side, 7.2 + Math.sin(u * 2.2) * 0.25 + Math.max(0, u - 4.4) ** 2 * 7, me.z + c * d - n * side); this.ship.rotation.set(look * 0.22, a + Math.PI, (u < 1.9 ? 0.25 * (1 - u / 1.9) : u > 4.4 ? -0.4 : 0), 'YXZ'); if (hit(9.8)) b.audio.play('bot_talk', { gain: 0.8, pitch: 1.5 }); if (hit(11.2)) b.audio.play('bot_talk', { gain: 0.8, pitch: 2 }); if (hit(11.8)) b.audio.play('whoosh', { gain: 1, pitch: 1.3 }); } else this.ship.visible = false;
    if (t > 11.9) { this.bud.scale.setScalar(Math.max(0.001, ease.outBack(clamp((t - 11.9) / 0.4)))); if (hit(11.9)) b.audio.play('pop', { pos: p.set(0, 4.6, 0).clone(), gain: 1, pitch: 1.3 }); } // they never listen
  }
}
let credits: Credits | null = null;

export const OUTBREAKS_B: Partial<Record<LevelId, InvasionDef>> = {
  // ── 7. wet already ──
  aquarium: {
    soil: 0x3c6a78, hello: 'Damp, dark, and nobody ever cleans the filters.',
    waves: [
      wave('BRACKISH', 'Something got into the filters. It liked it there.', g('shambler', 3, 0, 1, 0), g('runner', 2, 5, 2, 3), g('shambler', 3, 9, 1, 4)),
      wave('SEA LEGS', 'Two each. None of them from the sea.', g('runner', 3, 0, 0.8, 1), g('spitter', 1, 3, 1, 6), g('runner', 3, 7, 0.8, 7), g('spitter', 1, 10, 1, 3), g('shambler', 3, 13, 1.2, 0)),
      wave('PUFFERFISH, SORT OF', 'This time, do startle them.', g('shambler', 3, 0, 0.6, 3), g('puffer', 1, 1.4, 1, 3), g('spitter', 1, 5, 1, 8), g('shambler', 3, 9, 0.6, 4), g('puffer', 1, 10.4, 1, 4), g('runner', 4, 15, 1.4), g('puffer', 2, 18, 3, 0)),
      wave('DO NOT TAP ON THE GLASS', 'Tap on her bulb. Repeatedly.', g('mother', 1, 0, 1, 3), g('husk', 1, 2.5, 1, 1), g('shambler', 3, 6, 0.8, 4), g('runner', 4, 12, 1.4), g('spitter', 1, 16, 1, 6), g('puffer', 2, 20, 3, 7)),
    ],
    arrivals: [at(0, -2.4), at(-4.6, -2), at(3.3, -6.7), at(-3.2, -9.7), at(3.3, -10.2), at(-10.4, -2.4), at(10.2, -10.4), at(10.2, 1.8), at(-10.7, 7.8)],
    sky: { top: 0x3a4a86, horizon: 0x7fbf98, sunColor: 0xfff0c0, sunIntensity: 1.75, ambient: 0xbcd8c0, ambientIntensity: 1.24, fog: { color: 0x2c5a58, near: 14, far: 62 } },
    onWave(n, b) { if (n === 2) wake(b, 0); if (n === 3) wake(b, 1); }, onWin: (b) => b.skyTo({ ambient: 0xd8f0ff, sunColor: 0xffffff }, 4),
    extras: byHand(307, [0, 0, 10.6], (s) => {
      wild = s; s.skins = ['teal', 'violet', 'rose', 'ochre']; s.lamps(0.34, 1.05, new THREE.Color(0xffd89a)); jellies(s.b);
      moss(s, [[-3.4, 6.8, 1.9], [3.3, 7.6, 1.5], [0.6, 2.6, 2.6], [-10.4, 4.4, 2.6], [10.2, 3.4, 2.5], [-3.6, -2.6, 2.4], [3.6, -5, 2.2], [-6, -10.4, 3], [5.6, -10.8, 2.8], [11, -10.8, 1.8], [-11.2, -9.8, 1.6]]);
      s.plant([[-10.8, -10.4, 5.4, 'violet'], [10.9, -11.4, 5.8, 'ochre'], [-11.2, 4.6, 4.8, 'teal'], [11.3, 4.6, 5, 'rose'], [3.4, 3.4, 3.4, 'teal']]);
      root(s, [[-12.3, 0, -9], [-12, 3.8, -9.6], [-9.2, 6.9, -9.4], [-4, 7.3, -7.4], [1.6, 7, -6.2], [6.4, 7.3, -8], [11.8, 5.6, -8.4], [12.4, 1.2, -9.4]], 0.24, 8, 'teal'); root(s, [[-12.4, 5, 1], [-8.6, 7.3, 2.4], [-2, 7.4, 5.4], [4.4, 7.2, 4.4], [9.6, 7.1, 5.8], [12.4, 4, 5]], 0.17, 6, 'violet'); for (const [X, Z] of [[-2, 5.2], [4.4, 4.6], [1.6, -6.2], [-4, -7.4], [8.8, -8]] as const) s.hang(X, 7.1, Z, 5, 0.7, 1.7);
      s.notice('TOUCH POOL\nIT TOUCHES BACK', 1.5, 0.5, -5.9, -0.6, 0.5).notice('WET FLOOR\nLIVE FLOOR', 1.2, 0.5, 3.1, 6.2, -0.35, { bg: '#ffc81f', fg: '#12304c', border: '#12304c' });
      s.later(-5.4, -12.4, (q) => q.giant(0, 0, 6.6, { solid: false, skin: 'rose', seg: 20 }).veins(0, 0, 3.2, 10).cluster(0.8, 0.6, 6, 0.6, { k: 1.8 }), { when: 0, size: 1 }).later(5.3, -12.4, (q) => q.giant(0, 0, 5.6, { solid: false, skin: 'teal', seg: 20 }).veins(0, 0, 3, 9), { when: 1, size: 1 });
    }, { climb: 5, about: 7, clusters: 5, motes: 150 }),
  },
  // ── 8. everything here goes off, and now so does everything else ──
  fireworks_factory: {
    soil: 0x7a7488, hello: 'It is damp in here now. Safest it has ever been.',
    waves: [
      wave('SHORT FUSES', 'Long stalks.', g('shambler', 3, 0, 0.7, 1), g('puffer', 1, 1.6, 1, 1), g('runner', 4, 5, 1.2, 0), g('shambler', 4, 9, 0.7, 4), g('puffer', 1, 10.6, 1, 4)),
      wave('SMOKE BREAK', 'Take yours outside the ring.', g('spitter', 2, 0, 3, 6), g('puffer', 2, 3, 2, 0), g('runner', 4, 7, 1.2, 3), g('spitter', 1, 11, 1, 5), g('puffer', 2, 13, 2, 2), g('shambler', 4, 14, 0.7, 4)),
      wave('SAFETY INSPECTION', 'Armour in front. No budget for the back.', g('husk', 1, 0, 1, 0), g('spitter', 1, 3, 1, 7), g('husk', 1, 7, 1, 2), g('runner', 4, 10, 1.2, 4), g('shambler', 5, 14, 0.6, 1), g('puffer', 1, 15.5, 1, 1), g('husk', 1, 18, 1, 0)),
      wave('GRAND FINALE', 'She brought the finale. It walks.', g('mother', 1, 0, 1, 0), g('puffer', 2, 3, 2, 4), g('husk', 1, 7, 1, 1), g('runner', 4, 11, 1.2), g('spitter', 2, 17, 3, 6), g('puffer', 3, 21, 1.6, 2)),
    ],
    arrivals: [at(0.6, -10.8), at(2.1, -6.2), at(-9.9, -8.8), at(10.4, 6.6), at(10.1, -10.8), at(-9.4, 6.3), at(-6.4, -21.3), at(5.1, -23.8), at(2.6, 4.3)],
    sky: { top: 0x1c1640, horizon: 0x8a6a4e, ground: 0x4a4438, sunColor: 0xffd6a0, sunIntensity: 1, ambient: 0xb0a4c8, ambientIntensity: 0.72, fog: { color: 0x54443e, near: 60, far: 270 } },
    onWave(n, b) { if (n === 1) wake(b, 0); if (n === 3) wake(b, 1); },
    extras: byHand(308, [0, 0, 12], (s) => {
      wild = s; s.skins = ['rust', 'violet', 'ochre', 'rose']; s.lamps(0.3, 1.05, new THREE.Color(0xffd08a)); const far = [[-20, 20, -66], [24, 26, -74], [4, 34, -96]] as const; horizon(s, [[-20, -66, 22, 'violet'], [24, -74, 28, 'rust'], [4, -96, 38, 'ochre'], [-46, -90, 30, 'rose'], [50, -96, 30, 'violet']]); display(s.b, far);
      moss(s, [[2.6, 8.4, 1.9], [-1.6, 5.2, 1.6], [4, -1.6, 2.2], [0.4, -7.4, 2.6], [-8.8, 9.6, 2.2], [-9.2, -2.2, 2], [9.6, 9.8, 2.2], [9.4, -14.6, 2.4], [-7, -14.4, 2.6], [0, -20.6, 3], [-8, -26, 3.2], [8.4, -28, 3.2]]);
      s.plant([[9.6, 11.6, 4.6, 'violet'], [-9.8, 11.8, 4.2, 'rust'], [-10.4, -14.4, 5, 'ochre'], [4.6, -15.2, 4.4, 'rose'], [-10.6, -22.4, 7.5, 'rust'], [11, -29.4, 8.5, 'violet'], [-8, -32.6, 6.4, 'ochre']]);
      root(s, [[-12.9, 0, 9.6], [-12.2, 4.4, 9], [-8, 6.6, 7], [-2, 6.5, 3], [4, 6.7, -1.4], [9, 6.3, -4.6], [12.6, 3.4, -5.8], [12.8, 0, -6.2]], 0.22, 8, 'rust'); root(s, [[-6.6, 0, -16.4], [-6.4, 3.6, -16.2], [-1, 4.9, -16.2], [5.6, 4.6, -16.2], [6.6, 0, -16.5]], 0.2, 6, 'violet'); for (const [X, Z] of [[-2, 3], [4, -1.4], [8, -4.4], [-7.4, 6.8]] as const) s.hang(X, 6.4, Z, 5, 0.7, 1.5);
      for (let i = 0; i < 7; i++) s.cluster(-4.4 + (i % 2 ? 0.12 : -0.12), 7.1 - i * 1.5 - (i > 2 ? 3 : 0), 3, 0.22, { y: 0.93, k: 1.1 }); /* it has got on to the line */ s.notice('DAYS SINCE LAST\nMUSHROOM CLOUD: 0', 1.6, 0.5, -2.2, 6.6, 0.3, { bg: '#f3efe0', fg: '#c8283c', border: '#c8283c' }).notice('KEEP DRY', 1.1, 0.36, 7.4, -18.8, -0.3);
      s.later(-3.4, -24, (q) => q.giant(0, 0, 9, { solid: false, skin: 'rose', seg: 20 }).veins(0, 0, 4, 11), { when: 0, size: 1 }).later(3, -50, (q) => q.giant(0, 0, 33, { solid: false, skin: 'rust', seg: 20 }), { when: 1, size: 1 });
    }, { climb: 5, about: 7, clusters: 5, motes: 150 }),
  },
  // ── 9. pressure ──
  balloon_factory: {
    soil: 0xd8b8b4, hello: 'Everything here is round, full of air and up to something.',
    waves: [
      wave('HOT AIR', 'Now with something in it.', g('puffer', 1, 0, 1, 0), g('shambler', 3, 1, 0.6, 0), g('puffer', 1, 6, 1, 1), g('shambler', 4, 7, 0.6, 1), g('runner', 5, 11, 1.1)),
      wave('LATEX ALLERGY', 'It is allergic to you.', g('runner', 3, 0, 1, 5), g('spitter', 1, 3, 1, 2), g('shambler', 4, 5, 0.7, 0), g('runner', 3, 8, 1, 6), g('spitter', 1, 10, 1, 3), g('puffer', 3, 12, 2, 4)),
      wave('DEAD WEIGHT', 'Tough in front, soft behind. Like management.', g('husk', 1, 0, 1, 0), g('husk', 1, 3, 1, 5), g('spitter', 1, 5, 1, 7), g('runner', 4, 8, 1.2), g('husk', 1, 13, 1, 4), g('puffer', 2, 15, 2, 4), g('shambler', 4, 16, 0.7, 1)),
      wave('INFLATION', 'Everything keeps going up. Start with her.', g('mother', 1, 0, 1, 4), g('spitter', 2, 3, 5, 2), g('shambler', 4, 7, 0.7, 0), g('puffer', 1, 8.6, 1, 0), g('runner', 5, 13, 1.1), g('husk', 1, 17, 1, 6), g('puffer', 3, 21, 1.8, 5)),
    ],
    arrivals: [at(3.6, -4.6), at(-3.6, -4.4), at(9.5, -18.4), at(-8.4, -16.6), at(1.4, -11.6), at(8.6, -7.6), at(8.5, 3.1), at(-10.2, -13), at(4.2, 3.2)],
    sky: { top: 0x6a5a9a, horizon: 0xecd9a4, ground: 0xb0a070, sunColor: 0xffd690, sunIntensity: 1.2, ambient: 0xe2dca4, ambientIntensity: 0.8 },
    onWave(n, b) { if (n === 2) wake(b, 0); if (n === 3) wake(b, 1); },
    extras: byHand(309, [0, 0, 12.4], (s) => {
      wild = s; s.skins = ['ochre', 'violet', 'rose', 'rust']; s.lamps(0.5, 1, new THREE.Color(0xffd080)); floaters(s.b, s);
      moss(s, [[-3.2, 9.2, 1.9], [3.4, 8.2, 1.6], [0.4, 3.4, 2.4], [8.4, 5.4, 2.4], [10.6, -2.4, 2.4], [4.8, -5.4, 2.4], [-4, -5.6, 2.2], [-10.4, 10.8, 2.2], [10.8, 12, 1.8], [-8.4, -15.6, 3], [8, -16.6, 3], [0.6, -11.4, 2.2]]);
      s.plant([[11.8, 5.8, 6.8, 'violet'], [-6.1, 4.6, 6.2, 'rust'], [6.2, -1.4, 7, 'ochre'], [11.4, -9.8, 6, 'rust'], [-6.2, -16.4, 7.2, 'ochre'], [6.6, -18.4, 7.4, 'violet'], [-5, -8.6, 6.6, 'violet'], [-13.2, -17.8, 4.8, 'rose']]);
      root(s, [[13.6, 0, 1.6], [13.2, 4.2, 1], [9.6, 7.6, -0.6], [3.4, 7.9, -2.8], [-3.6, 7.7, -2], [-9.6, 7.9, -4.6], [-13.9, 4.8, -5.4], [-14.2, 0, -5.8]], 0.24, 8, 'rust'); root(s, [[-14.2, 0, 4.8], [-13.8, 4, 4.6], [-9, 7.6, 6.4], [-2, 7.9, 8], [5.6, 7.6, 7.4], [13.4, 5, 8]], 0.18, 6, 'violet'); for (const [X, Z] of [[-2, 7.8], [3.4, -2.8], [-6.4, -3.2], [6, 7.2]] as const) s.hang(X, 7.7, Z, 5, 0.8, 1.8);
      s.notice('DO NOT POP\nIT POPS BACK', 1.5, 0.5, -2.5, 7.3, 0.3, { bg: '#17a99b', fg: '#fff3dc', border: '#ffc526' }).notice('INFLATED BY MOUTH\nWHOSE IS UNCLEAR', 1.8, 0.52, 6.2, -12.2, -0.3);
      s.later(-2.6, -18.4, (q) => q.giant(0, 0, 7.4, { solid: false, skin: 'violet', seg: 20 }).veins(0, 0, 3.4, 10), { when: 0, size: 1 }).later(12, -2.6, (q) => q.giant(0, 0, 6.2, { solid: false, skin: 'rust', seg: 20 }).veins(0, 0, 3, 9), { when: 1, size: 1 });
    }, { climb: 4, about: 7, clusters: 5, motes: 130 }),
  },
  // ── 10. it stocks itself ──
  everything_store: {
    soil: 0xb8b0b4, hello: 'Now with a produce section. The produce runs the section.',
    waves: [
      wave('FRESH PRODUCE', 'Aisle all of them.', g('shambler', 3, 0, 0.7, 0), g('runner', 3, 4, 1.2, 3), g('shambler', 4, 7, 0.7, 4), g('puffer', 1, 8.6, 1, 4), g('runner', 4, 12, 1.1)),
      wave('FREE SAMPLES', 'Do not breathe them.', g('puffer', 2, 0, 2.4, 1), g('shambler', 3, 2, 0.6, 1), g('runner', 4, 6, 1.2, 5), g('spitter', 1, 8, 1, 7), g('puffer', 2, 11, 2, 2), g('shambler', 4, 12, 0.6, 2), g('spitter', 1, 16, 1, 6)),
      wave('RETURNS', 'The plates are in front. The receipt is at the back.', g('husk', 1, 0, 1, 0), g('spitter', 1, 3, 1, 7), g('husk', 1, 6, 1, 4), g('runner', 4, 9, 1.1), g('husk', 1, 13, 1, 3), g('spitter', 2, 15, 3, 6), g('shambler', 4, 17, 0.7, 1)),
      wave('CUSTOMER SERVICE', 'She will see to all of them. See to her first.', g('mother', 1, 0, 1, 1), g('husk', 1, 2.5, 1, 0), g('shambler', 3, 6, 0.8, 5), g('puffer', 1, 7.4, 1, 5), g('spitter', 2, 12, 3, 7), g('runner', 4, 18, 1.2)),
      wave('BUY ONE, GET ONE', 'Nobody asked for one.', g('mother', 1, 0, 1, 1), g('puffer', 3, 3, 1.8, 0), g('mother', 1, 12, 1, 2), g('runner', 4, 15, 1.2), g('husk', 2, 20, 4, 4), g('spitter', 2, 25, 3, 6), g('shambler', 4, 28, 0.8)),
    ],
    arrivals: [at(0, -7.4), at(-8.6, -6.6), at(7.9, 1.4), at(-10.4, 3.4), at(3.4, -11.6), at(12.6, 6.6), at(-15.2, -14.2), at(17.6, 4), at(-8.6, 6.9)],
    sky: { top: 0xb0a0c8, horizon: 0xf4e2b4, ground: 0x8a7c4e, sunColor: 0xffd896, sunIntensity: 1.15, ambient: 0xe4dea8, ambientIntensity: 1.02 },
    onWave(n, b) { if (n === 2) wake(b, 0); if (n === 4) wake(b, 1); },
    extras: byHand(310, [0, 0, 18.5], (s) => {
      wild = s; s.skins = ['rust', 'ochre', 'cream', 'violet']; s.lamps(0.5, 1, new THREE.Color(0xffd48a));
      moss(s, [[-3.6, 14.6, 1.9], [3.6, 13, 1.8], [-6, 6.4, 2.6], [6.4, 7.6, 2.4], [5.4, -4.4, 2.6], [-5.6, -4.6, 2.6], [0, -9.4, 3], [12.4, 5.4, 3], [-14, 3.4, 3.2], [16.6, 14, 3], [-15.4, -13.8, 3.2], [8.8, -13.6, 2.6], [-6.8, -16, 3], [15.6, -22, 3.2], [20.4, 0.6, 2.6], [-21.6, 13.4, 2.8]]);
      s.plant([[-8.6, 16.4, 5, 'rust'], [9, 17.2, 4.6, 'violet'], [-13.4, 6.2, 6.6, 'ochre'], [15.8, 9.4, 7, 'rust'], [-6.4, -10.4, 6.8, 'violet'], [8.8, -7.4, 6.6, 'rust'], [-7.4, 1.4, 6.4, 'ochre'], [8.8, 5.6, 6.2, 'violet'], [-18.6, -15.4, 7, 'rust'], [21.6, -23.4, 6.6, 'ochre'], [21.8, 3.2, 5.8, 'violet'], [-5, -21, 6.4, 'cream']]);
      stand(s, -4.9, 10.4, 0.45, 'MUSHROOMS\n2 FOR 1. 1 FOR 2.', 'rust'); stand(s, 4.9, 9.6, -0.45, 'PICKED TODAY\nBY EACH OTHER', 'ochre'); stand(s, -4.6, 3.6, 0.6, 'BEST BEFORE:\nYOU CAME IN', 'violet'); stand(s, 9.4, 13.2, -0.5, 'LOOSE\nALL OF THEM', 'cream');
      root(s, [[-25.2, 0, 4], [-24.6, 5, 4], [-18, 7.9, 3], [-9, 8.1, 5.4], [0, 7.8, 3.6], [9, 8.1, 5], [18, 7.8, 3.4], [25, 4.6, 4.4], [25.4, 0, 4]], 0.3, 9, 'rust'); root(s, [[-25.2, 5, -12], [-16, 8, -11], [-7, 7.8, -13], [3, 8.1, -10.4], [13, 7.9, -9], [25, 5, -8]], 0.24, 7, 'violet'); for (const [X, Z] of [[-9, 5.4], [0, 3.6], [9, 5], [-3, 8], [3, -10.4]] as const) s.hang(X, 7.9, Z, 6, 0.9, 2.2);
      s.notice('AISLE 7\nIS NOW A HABITAT', 1.6, 0.5, -3.2, 12.2, 0.3, { bg: '#ffc81f', fg: '#c01c30', border: '#c01c30' }); s.later(-2.8, -12.4, (q) => q.giant(0, 0, 7.8, { solid: false, skin: 'violet', seg: 22 }).veins(0, 0, 4, 12), { when: 0, size: 1 }).later(12.8, -3.2, (q) => q.giant(0, 0, 7.4, { solid: false, skin: 'ochre', seg: 22 }).veins(0, 0, 4, 11), { when: 1, size: 1 });
    }, { climb: 6, about: 9, clusters: 6, motes: 200 }),
  },
  // ── 11. the last stop before town ──
  oil_refinery: {
    soil: 0x4e463c, hello: 'Fossil fuel. The fossils would like it back.',
    waves: [
      wave('CRUDE', 'And getting cruder.', g('shambler', 3, 0, 0.8, 0), g('husk', 1, 4, 1, 1), g('runner', 3, 8, 1.4, 2), g('shambler', 3, 13, 0.8, 3)),
      wave('CRACKING', 'It is a real refinery word. So is the car park.', g('spitter', 2, 0, 3, 4), g('runner', 3, 4, 1.3, 0), g('spitter', 2, 9, 3, 5), g('puffer', 2, 13, 2, 1), g('shambler', 3, 15, 0.6, 1)),
      wave('PIPE DREAM', 'Fully armoured. Fully plumbed. Wide open at the back.', g('husk', 2, 0, 3, 0), g('spitter', 1, 5, 1, 6), g('runner', 3, 9, 1.2, 2), g('husk', 1, 14, 1, 3), g('puffer', 3, 17, 1.6, 1)),
      wave('REFINED TASTE', 'She has it. She made them out of it.', g('mother', 1, 0, 1, 0), g('husk', 1, 3, 1, 1), g('shambler', 3, 7, 0.7, 3), g('puffer', 1, 8.4, 1, 3), g('spitter', 2, 12, 3, 5), g('runner', 4, 17, 1.2), g('husk', 1, 23, 1, 7)),
      wave('LAST OF THE BARREL', 'After this there is only town.', g('mother', 1, 0, 1, 0), g('spitter', 2, 3, 4, 6), g('puffer', 3, 8, 1.6, 1), g('mother', 1, 14, 1, 3), g('runner', 5, 17, 1.1), g('husk', 2, 23, 4, 7), g('spitter', 1, 28, 1, 4), g('shambler', 4, 30, 0.8)),
    ],
    arrivals: [at(0, -9.6), at(-5, -1.6), at(9.6, 13.6), at(8.8, 1.3), at(-11.8, 18.2), at(17, -4), at(9.2, -8.8), at(-8.3, -8.8), at(-0.8, 9.8)],
    sky: { top: 0x3a2c74, horizon: 0xf0a850, ground: 0x5a5038, sunColor: 0xffbc74, sunIntensity: 3, ambient: 0xe2d2cc, ambientIntensity: 1.28, fog: { color: 0xc98c48, near: 60, far: 330 } },
    onWave(n, b) { if (n === 2) wake(b, 0); if (n === 4) { wake(b, 1); b.skyTo({ top: 0x2c2450, horizon: 0xc9b04e, fog: { color: 0xa48c48, near: 60, far: 320 } }, 6); } },
    extras: byHand(311, [0, 0, 19], (s) => {
      wild = s; s.skins = ['rust', 'violet', 'ochre', 'cream']; horizon(s, [[-52, -30, 32, 'rust'], [-46, 14, 22, 'violet'], [52, -40, 36, 'ochre'], [50, 18, 24, 'rose'], [12, -88, 46, 'violet'], [-30, -74, 34, 'ochre'], [40, -76, 30, 'rust']]);
      let t = 0, i = 0; const p = new THREE.Vector3(), up = new THREE.Vector3(0.5, 2.2, 0), stacks = [[-52, 31, -30], [52, 35, -40], [12, 45, -88], [-30, 33, -74]] as const; const flue = stacks.map(([X, , Z]) => s.grown(X, Z)); s.b.tick((dt) => { if ((t -= dt) > 0) return; t = 0.45; const k = i++ % 4, q = stacks[k]!; if (flue[k]!.on) s.b.fx.smoke(p.set(q[0], q[1], q[2]), up, 7, 0xc8a85a, 5); }); // the chimneys have been replaced. Output is up
      moss(s, [[-2.4, 14.6, 1.9], [2.6, 16.4, 1.7], [-0.6, 9.8, 1.7], [9.4, 14.8, 3], [-10.8, 14.2, 3.2], [5.2, 0.8, 2.6], [-4.8, -1.4, 2.4], [0.2, -9.6, 3], [11, -9, 3], [-11, -9, 2.8], [14.4, 8, 2.4], [-18, 2.6, 2.6], [8, -22, 3], [-10, -22.4, 2.6]]);
      s.plant([[-10.6, 13.2, 5.6, 'rust'], [10.4, 11.4, 5.4, 'violet'], [15.4, 17.6, 6.4, 'ochre'], [-18.6, 16.8, 6.6, 'violet'], [12.6, -9.4, 5.6, 'rust'], [-13.6, -8.8, 5.2, 'cream'], [-21.4, 1.4, 6.4, 'ochre'], [6.6, 18, 4, 'cream']]);
      root(s, [[-13.4, 0, 14.6], [-9, 0.06, 12.4], [-4.6, 0, 12.8], [-0.6, 0.03, 11.4], [4, 0, 11.8], [8.4, 0.06, 13], [14.6, 0, 12.6]], 0.13, 6, 'rust'); root(s, [[-14, 0, -7.6], [-8, 0.1, -8.4], [-2, 0.04, -7.6], [4, 0.1, -8.8], [10.4, 0, -7.4], [15.6, 0.1, -8.2]], 0.2, 7, 'violet'); root(s, [[3, 0, 9.2], [6.4, 0.1, 9.8], [9.6, 0.02, 8], [13.4, 0.1, 9.6], [17.4, 0, 8.6]], 0.16, 4, 'ochre');
      s.notice('PLEASE SIGN IN\nIT DID NOT', 1.6, 0.52, -2.9, 13.8, 0.3, { bg: '#1f8a4a', fg: '#fff', border: '#fff' }).notice('CRUDE OIL\nRUDER SOIL', 1.5, 0.52, -4.4, 6.8, 0.5);
      s.later(-2.2, -11.8, (q) => q.giant(0, 0, 8.6, { solid: false, skin: 'violet', seg: 20 }).veins(0, 0, 4, 11), { when: 0, size: 1 }).later(-60, -58, (q) => q.giant(0, 0, 44, { solid: false, skin: 'rust' }), { when: 0, delay: 1, size: 1 }).later(22, -110, (q) => q.giant(0, 0, 66, { solid: false, skin: 'ochre', seg: 20 }), { when: 1, size: 1 });
    }, { climb: 5, about: 10, clusters: 8, motes: 200 }),
  },
  // ── 12. the finale: act one's street, none of act one's visitors ──
  downtown: {
    calm: 0, coda: 13.7, soil: 0x5a564e, hello: 'It has taken the whole block. It would like a word about the rent.', sky: CITY,
    waves: [
      wave('RUSH HOUR', 'On foot. Some of them in a bucket.', g('shambler', 3, 0, 0.7, 1), g('runner', 2, 4, 1.6, 2), g('shambler', 3, 8, 0.7, 3), g('puffer', 1, 9.4, 1, 3), g('runner', 3, 14, 1.3, 4)),
      wave('PUBLIC WORKS', 'Digging up the road again.', g('spitter', 2, 0, 3, 5), g('runner', 3, 3, 1.3, 1), g('husk', 1, 8, 1, 2), g('spitter', 1, 12, 1, 6), g('puffer', 3, 15, 1.8, 4), g('shambler', 3, 17, 0.6, 4)),
      wave('NO PARKING', 'Rooted at any time.', g('husk', 2, 0, 4, 1), g('spitter', 1, 4, 1, 7), g('puffer', 2, 9, 2, 3), g('runner', 3, 13, 1.2, 6), g('husk', 1, 17, 1, 2), g('spitter', 2, 21, 3, 5)),
      wave('URBAN SPRAWL', 'Bulbs first. Then the sprawl.', g('mother', 1, 0, 1, 2), g('shambler', 3, 3, 0.7, 1), g('puffer', 1, 4.6, 1, 1), g('mother', 1, 12, 1, 3), g('runner', 4, 15, 1.2), g('husk', 1, 20, 1, 4), g('spitter', 2, 24, 3, 7)),
      wave('THE TENANTS ASSOCIATION', 'Everybody came. The motion is you.', g('mother', 1, 0, 1, 1), g('husk', 2, 2, 5, 4), g('spitter', 2, 8, 3, 5), g('runner', 4, 13, 1.1), g('puffer', 3, 18, 1.5, 2), g('shambler', 4, 20, 0.6, 2), g('spitter', 1, 27, 1, 6), g('husk', 1, 30, 1, 3), g('runner', 3, 33, 1)),
      { title: 'THE LANDLORD', sub: 'He opens up after every attack. Be on time.', boss: true, checkpoint: true, groups: [g('boss', 1, 0, 1, 0)] },
    ],
    arrivals: [at(0, 0, 0.7), at(0, 7.4), at(-9, 0.4), at(9.4, -1.4), at(0.4, -9.4), at(-8.9, 12.1, 0.15), at(9.2, -9.4, 0.15), at(6.2, 9.1, 0.15), at(0, -20)],
    onWave(n, b) { if (n < 5) wake(b, n); if (n === 3) b.skyTo({ ...DUSK }, 7); if (n === 5) { b.skyTo({ ...RENT }, 5); evict(b); } if (n && n < 5) { b.shake(0.35); b.audio.play('fun_roar', { gain: 0.25 + n * 0.12, pitch: 0.34 }); } /* somebody downstairs, getting up */ },
    onWin: () => credits?.roll(),
    extras: byHand(312, [0, 0, 21], (s) => {
      wild = s; s.skins = ['violet', 'ochre', 'cream', 'rose']; /* red is the landlord's */ const c = (credits = new Credits(s.b, s)); for (const [X, Z, h, skin, y] of [[17, -56, 32, 'ochre'], [-16.4, -17.4, 17, 'rose', 23], [-18.6, 16.6, 12, 'violet', 8.6], [0, -72, 40, 'violet'], [18, 18.6, 13, 'cream', 30.2], [-48, -2, 26, 'ochre'], [48, 2, 28, 'rose'], [0, 60, 30, 'ochre'], [-28, -50, 34, 'cream'], [34, -46, 34, 'violet']] as const) c.tree(X, Z, h, skin, y);
      for (const [X, Z, h, skin] of [[17.4, -19.6, 6.4, 'violet'], [-8.6, 21.6, 4.6, 'cream'], [9.4, -11.2, 6, 'rose'], [-9.2, -9.8, 5.8, 'ochre'], [9.3, 9.6, 5.4, 'ochre'], [-9.4, 9.4, 5.4, 'violet']] as const) if (s.free(X, Z, 0.5)) c.tree(X, Z, h, skin, s.floor(X, Z), true);
      moss(s, [[-2.8, 15.4, 1.9], [2.4, 12.2, 1.7], [-1.4, 7.4, 1.8], [7.8, 2.4, 2.4], [-7.6, -1.6, 2.4], [2.6, -8, 2.2], [-3.2, -10.6, 2], [0.4, -18, 2.8], [15, 0.4, 2.8], [-15, 1, 2.8], [8.9, 13.6, 1.7], [-8.8, 12.6, 1.8], [8.6, -8.4, 1.8], [-8.6, -7.6, 1.6], [16, -14.6, 3]]);
      root(s, [[-11, 8, 13.4], [-10.7, 4, 12.4], [-10.4, 0.6, 10.8], [-8, 0.2, 8.6], [-4.6, 0.06, 7]], 0.2, 5, 'violet'); root(s, [[11, 13, 12.6], [10.7, 7, 13.4], [10.6, 1, 11.6], [8, 0.2, 9], [5.4, 0.04, 6.6]], 0.24, 6, 'ochre'); root(s, [[-11, 15, -13], [-10.6, 7, -14.6], [-10.5, 0.8, -12], [-7.4, 0.2, -9], [-5, 0.04, -5.4]], 0.24, 6, 'ochre');
      s.notice('RENT DUE\nALL OF IT', 1.5, 0.56, 6.9, 13.8, -0.4).notice('EVICTION NOTICE\nTO: EVERYBODY', 1.8, 0.56, -7, 11, 0.45).notice('2 HOURS PARKING\nOR UNTIL ROOTED', 1.7, 0.52, 7.4, -13.2, 0.2);
      // One more pair of these after every wave: whatever is under the roundabout is stretching.
      for (let n = 1; n < 5; n++) for (const k of [0, 1]) { const a = n * 0.785 + k * Math.PI + 0.3, l = 6 + n * 1.1; s.later(Math.sin(a) * 3.3, Math.cos(a) * 3.3, (q) => { root(q, [[-Math.sin(a) * 0.5, 0.75, -Math.cos(a) * 0.5], [Math.sin(a) * 0.7, 0.35, Math.cos(a) * 0.7], [Math.sin(a + 0.25) * l * 0.35, 0.12, Math.cos(a + 0.25) * l * 0.35], [Math.sin(a - 0.1) * l * 0.65, 0.05, Math.cos(a - 0.1) * l * 0.65], [Math.sin(a + 0.1) * l, -0.1, Math.cos(a + 0.1) * l]], 0.2 + n * 0.035, 4, 'rust', FLESH2).veins(Math.sin(a) * 2, Math.cos(a) * 2, 2.6, 8); }, { when: n, delay: k * 0.7, size: 0.7 }); }
    }, { climb: 8, about: 14, clusters: 6, motes: 220 }),
  },
};
for (const d of Object.values(OUTBREAKS_B)) sooner(d);
