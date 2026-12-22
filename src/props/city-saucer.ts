import * as THREE from 'three';
import type { ColliderSpec, LevelBuilder, Prop, SkyDef } from '../core/types';
import type { Surf } from '../core/sculpt';
import type { PropImpl, World } from '../game/world';
import { clamp, rand, smooth } from '../core/math';
import { fling, sc, v3 } from './boom/kit';
import { fuseModel } from './smash/fuse';
import { setOff } from './city-cars';

const HULL: Surf = ['steel', '#8f98a6'], DARK: Surf = ['gunmetal', '#3a3f4c'], GRN: Surf = ['glow', '#7dff5a'], VIO: Surf = ['paint', '#5a3f8c'], SOOT: Surf = ['matte', '#1c1a1c'];
/** Ten metres of somebody else's insurance claim. */
function saucer() {
  const s = sc(); s.lathe(HULL, [[0.01, -0.75], [1.6, -0.75], [3.2, -0.35], [4.9, 0.08], [5, 0.2], [4.9, 0.32], [3.3, 0.72], [2.3, 0.98], [2.2, 1.0]], undefined, 32).lathe(DARK, [[2.5, 0.92], [2.42, 1.12], [2.1, 1.16], [2.05, 1]], undefined, 24).lathe(VIO, [[3.4, 0.7], [3.55, 0.7], [4.4, 0.47], [4.35, 0.44]], undefined, 32);
  s.lathe(['ceramic', '#3fae86'], [[2.1, 1.05], [1.95, 1.7], [1.5, 2.2], [0.8, 2.5], [0.01, 2.58]], undefined, 16); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; s.box(DARK, 0.1, 0.1, 1.7, { p: [Math.sin(a) * 1.42, 2.02, Math.cos(a) * 1.42], r: [0.86, a, 0] }); }
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 6.283; s.box(i % 5 === 2 ? SOOT : GRN, 0.42, 0.16, 0.12, { p: [Math.sin(a) * 4.93, 0.2, Math.cos(a) * 4.93], r: [0, a, 0] }).box(DARK, 0.08, 0.03, 1.3, { p: [Math.sin(a) * 3.9, 0.56, Math.cos(a) * 3.9], r: [0.28, a, 0] }); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.6; s.cyl(DARK, 0.5, 0.7, 0.5, { p: [Math.sin(a) * 2.5, -0.75, Math.cos(a) * 2.5] }, 'y', 10).cyl(GRN, 0.42, 0.42, 0.06, { p: [Math.sin(a) * 2.5, -1.02, Math.cos(a) * 2.5] }, 'y', 10); }
  s.box(SOOT, 1.7, 0.5, 0.6, { p: [0, 0.18, 4.72] }).box(GRN, 1.4, 0.05, 0.62, { p: [0, 0.4, 4.74] }); return fuseModel(s.build());
}
const ramp = () => { const s = sc(); s.box(HULL, 1.7, 0.1, 2.3, { p: [0, 0, 1.15] }); for (let i = 0; i < 5; i++) s.box(DARK, 1.6, 0.06, 0.08, { p: [0, 0.07, 0.3 + i * 0.44] }); for (const k of [-1, 1]) s.box(GRN, 0.06, 0.08, 2.2, { p: [k * 0.82, 0.05, 1.15] }); return fuseModel(s.build()); };
function crater() {
  const s = sc(); s.cyl(SOOT, 6.4, 6.6, 0.05, { p: [0, 0.03, 0] }, 'y', 22); for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283 + rand(0.12), r = 5 + ((i * 7) % 5) * 0.32, k = 0.3 + ((i * 13) % 7) * 0.09; if (Math.abs(Math.sin(a)) < 0.24 && Math.cos(a) > 0) continue; s.box(['matte', ['#5a5c62', '#8b867c', '#44464c'][i % 3]!], k * 1.5, k * 0.7, k, { p: [Math.sin(a) * r, k * 0.2, Math.cos(a) * r], r: [rand(-0.5, 0.5), a + rand(-0.4, 0.4), rand(-0.5, 0.5)] }); } return fuseModel(s.build());
}
/** The rest of them, over the rooftops. Half a city wide, and not many triangles for it. */
function mother() {
  const s = sc(), M: Surf = ['matte', '#4a4a62'], D: Surf = ['matte', '#2e2d40']; s.lathe(M, [[0.01, 9], [14, 8], [30, 5], [52, 1.5], [56, 0], [52, -2], [38, -4]], undefined, 36).lathe(D, [[38, -4], [36, -7], [20, -7.5], [18, -10], [7, -10.5], [6, -7], [0.01, -7]], undefined, 30);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, q = i % 3; s.box(GRN, 2.2, 0.8, 0.8, { p: [Math.sin(a) * 55, 0, Math.cos(a) * 55], r: [0, a, 0] }).box(q ? M : D, 3 + q * 2, 1.8, 9 + q * 3, { p: [Math.sin(a) * 45, -3.2, Math.cos(a) * 45], r: [0.05, a, 0] }); if (i % 2) s.box(GRN, 0.8, 0.5, 6, { p: [Math.sin(a) * 28, -7.5, Math.cos(a) * 28], r: [0, a, 0] }); } s.cyl(GRN, 5.6, 5.6, 0.4, { p: [0, -8, 0] }, 'y', 18); return fuseModel(s.build());
}
const scout = () => fuseModel(sc().lathe(HULL, [[0.01, -0.6], [1.2, -0.5], [3, 0], [1.4, 0.6], [0.01, 0.7]], undefined, 14).lathe(['ceramic', '#3fae86'], [[1.2, 0.6], [0.9, 1.2], [0.01, 1.5]], undefined, 10).cyl(GRN, 0.9, 0.9, 0.1, { p: [0, -0.62, 0] }, 'y', 10).build());

const PEACE_DIM = 0.55, HOLD = 24;
/** Glass near the crash goes; most of the rest is left for him. */
const PANES = new Set<string>(['city_window', 'glass_pane', 'glass_door']), CLOTH = new Set<string>(['shop_awning', 'cafe_table', 'traffic_cone', 'trash_can']);

/** Everything that happens to downtown, from the first shadow to the smoke afterwards. Built hidden with the level, so nothing is compiled or allocated when it matters. */
export class Show {
  private disc = saucer(); private rampG = ramp(); private hole = crater(); private big = mother(); private shade: THREE.Mesh; private ring: THREE.Mesh; private scouts: THREE.Group[] = []; private beams: THREE.Mesh; private from = v3(0, 70, -90); private seen = 0; private clock = -1; private dusk = false; private solid = false; private smokeT = 0; private leaving = 0; private crashed = false; private shove = 0.2;
  constructor(private b: LevelBuilder, private sky: SkyDef, private donut: Prop, private at = v3(0, 0, 0)) {
    const soft = (r: number, a0: number, inner: number, color: number, add = false) => { const g = new THREE.RingGeometry(r * inner, r, 40, 6).rotateX(-Math.PI / 2), p = g.attributes.position!, c = new Float32Array(p.count * 4).fill(1); for (let i = 0; i < p.count; i++) { const k = Math.hypot(p.getX(i), p.getZ(i)) / r, t = inner ? Math.sin(((k - inner) / (1 - inner)) * Math.PI) : 1 - smooth((k - 0.6) / 0.4); c[i * 4 + 3] = a0 * Math.max(0, t); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const m = new THREE.Mesh(b.own(g), b.own(new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }))); m.renderOrder = 1; m.visible = false; b.statics(m, []); return m; };
    this.shade = soft(19, 0.56, 0, 0x05060c); this.ring = soft(1, 0.9, 0.7, 0xb8ffa0, true); this.disc.add(this.rampG); this.rampG.position.set(0, -0.02, 4.7); this.rampG.visible = false;
    const cone = new THREE.CylinderGeometry(0.8, 3.4, 1, 14, 1, true).translate(0, -0.5, 0), cp = cone.attributes.position!, cc = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) cc.fill(cp.getY(i) > -0.5 ? 0.3 : 0.01, i * 3, i * 3 + 3); cone.setAttribute('color', new THREE.BufferAttribute(cc, 3)); const bm = b.own(new THREE.MeshBasicMaterial({ color: 0x7dff5a, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); b.own(cone); this.beams = new THREE.Mesh(cone, bm);
    const sm = scout(); for (let i = 0; i < 4; i++) { const g = new THREE.Group(), q = this.beams.clone(); q.position.y = -0.7; q.scale.set(1, 26, 1); g.add(sm.clone(true), q); g.scale.setScalar(1.3); this.scouts.push(g); }
    for (const o of [this.disc, this.hole, this.big, ...this.scouts]) { o.visible = false; b.statics(o, []); } this.hole.position.copy(at); b.tick((dt) => this.tick(dt));
  }
  // ── before ──
  private tick(dt: number) {
    const { b } = this; if (this.clock < 0) { if (b.playerEye.x || b.playerEye.z) this.omen((this.seen += dt)); return; } const t = (this.clock += dt);
    // the big one drifts in over the roofs and stays there
    if (this.big.visible) { const k = 1 - Math.pow(1 - clamp(t / 7), 3); this.leaving += this.leaving ? dt : 0; this.big.position.set(22 - 14 * k, 170 - 90 * k + this.leaving ** 2 * 9, -260 + 128 * k); this.big.rotation.y += dt * 0.03; this.big.rotation.x = 0.1; if (this.leaving > 7) this.big.visible = false; }
    this.scouts.forEach((g, i) => { const k = clamp((t - 7 - i * 1.6) / 5), a = t * 0.07 * (i % 2 ? 1 : -1) + i * 1.6, r = 52 + i * 5; g.visible = k > 0 && this.leaving < 5; g.position.set(Math.sin(a) * r, 44 + i * 4 + (1 - smooth(k)) * 90 + Math.sin(t * 0.8 + i) * 1.5 + this.leaving ** 2 * 6, Math.cos(a) * r); g.rotation.set(Math.sin(t + i) * 0.08, t, 0); });
    if (t > 2.2 && t < 5.2) { const k = (t - 2.2) / 3; this.disc.visible = true; this.disc.position.lerpVectors(this.from, this.at, k ** 1.25); this.disc.position.y = this.from.y * (1 - k) ** 1.7 + Math.sin(k * Math.PI) * 5 + 1; this.disc.rotation.set(0.5 * Math.sin(t * 6), t * 5, 0.4 * Math.cos(t * 5)); if ((this.smokeT -= dt) < 0) { this.smokeT = 0.035; const p = this.disc.position; b.fx.smoke(p, v3(rand(-1, 1), rand(1, 2), rand(-1, 1)), 3.2, 0x2a2628, 2.6); b.fx.burst(p, 'embers', 5, 2); b.fx.flame(p, v3(rand(-2, 2), 2, rand(-2, 2)), 2.2); } }
    else if (t >= 5.2 && !this.crashed) this.crash(); if (!this.crashed) return;
    const q = t - 5.2; if (this.ring.visible) { const r = 2 + q * 30; this.ring.scale.set(r, 1, r); (this.ring.material as THREE.Material).opacity = clamp(1.4 - q * 1.1); if (q > 1.3) this.ring.visible = false; }
    { const k = smooth((q - 1.7) / 0.6); this.rampG.visible = k > 0; this.rampG.scale.z = Math.max(0.05, k); this.rampG.rotation.x = 0.1 + 0.42 * k; } if ((this.smokeT -= dt) < 0) { this.smokeT = q < 6 ? 0.12 : 0.3; const c = v3(rand(-1.6, 1.6), 2.6, rand(-2.4, 0)); b.fx.smoke(c, v3(rand(-0.3, 0.5), rand(1.8, 2.8), rand(-0.3, 0.3)), rand(1.4, 2.3), q < 6 ? 0x2b2729 : 0x4a464c, 3.6); if (Math.random() < 0.12) b.fx.burst(v3(rand(-3, 3), 1.8, rand(-3, 3)), 'sparks', 8, 1); }
    // he may be standing in it: it only turns solid once he is not
    const me = b.playerPos; if (!this.solid) { const d = Math.hypot(me.x, me.z); if (d > 5.7) this.harden(); else if ((this.shove -= dt) < 0) { this.shove = 0.4; b.hurt(1, this.at.clone().setY(0.5), { knock: 9 }); } }
  }
  /** A shadow with nothing to throw it, from behind him, up the street. */
  private omen(t: number) {
    const k = (t - 18.2) / 3.4; if (k > 0 && !this.dusk) { this.dusk = true; this.shade.visible = true; const { sky, b } = this; b.skyTo({ sunIntensity: sky.sunIntensity * PEACE_DIM, ambientIntensity: sky.ambientIntensity * 0.72 }, 0.9); b.after(2.3, () => { if (this.clock < 0) b.skyTo({ sunIntensity: sky.sunIntensity, ambientIntensity: sky.ambientIntensity }, 1); }); b.audio.play('whoosh', { gain: 1.2, pitch: 0.32 }); b.audio.play('pod_fall', { gain: 0.35, pitch: 0.4 }); b.shake(0.14); b.after(1, () => b.shake(0.2)); }
    if (this.shade.visible) { this.shade.position.set(Math.sin(k * 3) * 2, 0.19, 46 - k * 105); if (k > 1.05) this.shade.visible = false; }
  }
  // ── the end of the peace ──
  alarm(): number {
    const { b, sky } = this; this.clock = 0; this.shade.visible = false; this.big.visible = true; const me = b.playerPos, a = (Math.round((Math.hypot(me.x, me.z) > 2 ? Math.atan2(-me.x, -me.z) : Math.PI) / (Math.PI / 2)) * Math.PI) / 2; this.from.set(Math.sin(a) * 95, 66, Math.cos(a) * 95); /* low, up the street opposite him, so he sees it coming */ const all = b.near(v3(0, 1, 0), 60);
    // the power goes first
    const dim = (k: number, s = 0.05) => b.skyTo({ sunIntensity: sky.sunIntensity * k, ambientIntensity: sky.ambientIntensity * (0.45 + k * 0.5) }, s); [0.35, 0.9, 0.25, 0.75, 0.2].forEach((k, i) => b.after(0.02 + i * 0.13, () => dim(k)));
    b.after(0.75, () => b.skyTo({ top: 0x2b1a55, horizon: 0x8fbf6a, sunColor: 0xcfe8a0, sunIntensity: sky.sunIntensity * 0.72, ambient: 0xb7a6f0, ambientIntensity: sky.ambientIntensity * 1.02, fog: { color: 0x7d9a72, near: 40, far: 230 } }, 4.5));
    for (const p of all) if (['city_lamp', 'traffic_light', 'blade_sign'].includes(p.def.id)) b.after(rand(0.1, 1.6), () => { if (!p.alive) return; const c = p.center.clone(); c.y = p.pos.y + p.size.y * 0.9; b.fx.burst(c, 'sparks', 16, 1.4); b.fx.light(c, 0xbfe0ff, 5, 8, 0.12); if (Math.random() < 0.5) b.audio.play('zap', { pos: c, gain: 0.6, pitch: rand(0.7, 1.3) }); });
    all.filter((p) => p.def.id === 'taxi').forEach((p, i) => b.after(0.5 + i * 0.35, () => setOff(p, b, i > 2)));
    b.shake(0.35); b.audio.play('boom_huge', { gain: 0.35, pitch: 0.4 }); b.after(2.2, () => { b.warn(this.at.clone().setY(0.1), 6.5, 3); b.audio.play('pod_fall', { gain: 1.2, pitch: 0.7 }); }); return 8.6;
  }
  private crash() {
    const { b, at } = this, c = at.clone().setY(0.8); this.crashed = true; b.explode(c, { style: 'he', radius: 8.5, damage: 700, force: 16, hurt: 25 }); b.fx.explosion(c.clone().setY(2.5), 'fuel', 8); b.fx.light(c.clone().setY(4), 0xc8ffb0, 40, 60, 0.5); b.slowmo(0.7, 0.3); b.shake(1.5); b.audio.play('boom_huge', { gain: 1, pitch: 0.7 }); b.audio.play('pod_land', { pos: c, gain: 1.3, pitch: 0.5 }); if (this.donut.alive) b.destroy(this.donut, { source: 'blast', foe: true, point: c, dir: v3(0, 1, 0) });
    this.disc.position.set(at.x, 1.08, at.z - 0.2); this.disc.rotation.set(-0.2, 0, 0.06); this.disc.visible = true; this.hole.visible = true; this.ring.visible = true; this.ring.position.set(at.x, 0.5, at.z); this.smokeT = 0;
    for (let i = 0; i < 12; i++) { const a = rand(6.28); fling(b, `street${i % 3}`, () => sc().box(['matte', ['#5a5c62', '#8b867c', '#44464c'][i % 3]!], 0.9, 0.4, 0.7, { r: [0.2, 0, 0.3] }).build(), v3(Math.sin(a) * 4, 1, Math.cos(a) * 4), v3(Math.sin(a) * rand(5, 10), rand(7, 13), Math.cos(a) * rand(5, 10)), { mass: 120, life: 9, trail: i % 4 ? undefined : 'smoke' }); }
    for (const p of b.near(c, 34)) { const id = p.def.id as string, d = Math.hypot(p.center.x - at.x, p.center.z - at.z), odds = PANES.has(id) ? 0.95 - d * 0.024 : CLOTH.has(id) ? 0.7 - d * 0.026 : -1; if (Math.random() < odds) b.after(d / 30, () => { if (p.alive) b.destroy(p, { source: 'blast', foe: true, point: c.clone(), dir: p.center.clone().sub(c).normalize() }); }); else if (!p.def.fixed && !p.def.bot) b.after(d / 30, () => { if (p.alive) b.push(p, p.center.clone().sub(c).setY(1).normalize().multiplyScalar(p.def.mass * Math.max(0.5, 5 - d * 0.15))); }); }
    b.after(1.7, () => { b.audio.play('hiss', { pos: v3(0, 1, 5), gain: 1.2 }); b.audio.play('servo', { pos: v3(0, 1, 5), gain: 1.3, pitch: 0.5 }); for (let i = 0; i < 8; i++) b.fx.smoke(v3(rand(-1, 1), 1.4, 5.2), v3(rand(-0.6, 0.6), 0.4, rand(1.5, 3)), 1.4, 0xb8ffa8, 1.6); b.fx.light(v3(0, 1.4, 6), 0x7dff5a, 12, 14, 1.6); });
    const f = b.own(b.fx.fire(v3(-1.8, 1.9, -1.6), 1.3)); b.after(HOLD, () => f.stop());
  }
  private harden() {
    this.solid = true; const { x, z } = this.at, cs: ColliderSpec[] = [{ k: 'cyl', r: 4.5, h: 1.7, p: [x, 0.85, z - 0.1] }, { k: 'cyl', r: 2.9, h: 0.7, p: [x, 2.05, z - 0.2] }, { k: 'ball', r: 2.1, p: [x, 2.3, z - 0.3] }]; this.b.statics(new THREE.Group(), cs, 'metal');
    // the robots' map was drawn when this was a flower bed
    const nav = (this.b as unknown as Partial<World>).mech?.nav; nav?.add({ def: { fixed: true, hp: 1e9 }, solids: [{ k: 'cyl', r: 4.6, h: 2.6, p: [0, 1.3, 0] }], pos: v3(x, 0, z), quat: new THREE.Quaternion(), scale: 1 } as unknown as PropImpl);
  }
  won() { const { b, sky } = this; if (this.clock < 0) return; this.leaving = 0.01; b.audio.play('whoosh', { gain: 1.2, pitch: 0.3 }); b.skyTo({ top: sky.top, horizon: sky.horizon, sunColor: sky.sunColor, sunIntensity: sky.sunIntensity, ambient: sky.ambient, ambientIntensity: sky.ambientIntensity, fog: sky.fog }, 6); }
}
