import * as THREE from 'three';
import type { ColliderSpec, HitInfo, Prop, PropDef, V3, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { clamp, lerp, rand } from '../../core/math';
import { compact } from '../boom/compact';
import { boom, sc, strut, toss, v3, world, wrapSign } from '../boom/kit';
import { detach, smash, stages } from '../smash/util';
import { below, drive, flatDir, GOLD, IRON, lands, RED, ROPE, TIMBER, TIN, YEL } from './wall-kit';

/** OUT OF SERVICE. The cable car, and a balloon that has nothing to do with it. */
const box = (x: number, y: number, z: number, px = 0, py = y, pz = 0): ColliderSpec => ({ k: 'box', half: [x, y, z], p: [px, py, pz] });
/** Bottom and top of the line, and how much it hangs through. */
export const LINE: readonly [V3, V3] = [[10, 15.8, 10], [28, 18.6, -61]], SAG = 0.5;
export const along = (t: number, out = v3()) => out.set(lerp(LINE[0][0], LINE[1][0], t), lerp(LINE[0][1], LINE[1][1], t) - SAG * 4 * t * (1 - t), lerp(LINE[0][2], LINE[1][2], t));
interface Ride { cabins: { t: number; p: Prop }[]; rope: THREE.Mesh | null }
const rides = new WeakMap<WorldApi, Ride>();
const ride = (w: WorldApi) => { let r = rides.get(w); if (!r) rides.set(w, (r = { cabins: [], rope: null })); return r; };

// ───────── cable ─────────
const N = 44;
function string(w: WorldApi) {
  const g = w.own(new THREE.BufferGeometry()), idx: number[] = []; for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = c * (N + 1) * 3 + i * 3 + k, b = c * (N + 1) * 3 + i * 3 + ((k + 1) % 3); idx.push(a, b, a + 3, b, b + 3, a + 3); } g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 18), 3)); lay(g, 0);
  const m = new THREE.Mesh(g, w.own(new THREE.MeshBasicMaterial({ color: 0x2a2c31 }))); m.frustumCulled = false; w.scene.add(m); return m;
}
const _p = v3();
/** `t` seconds after it was cut at the top: the far end goes first and takes the rest with it. */
function lay(g: THREE.BufferGeometry, t: number) {
  const a = g.attributes.position as THREE.BufferAttribute; for (let c = 0; c < 2; c++) for (let i = 0; i <= N; i++) { const u = i / N; along(u, _p); if (t > 0) { const s = Math.max(0, t - (1 - u) * 0.9), k = Math.sin(u * 14 - t * 11) * Math.min(1, s) * 2.4 * u; _p.y = Math.max(below(_p.x, _p.z) + 0.05, _p.y - 6 * s * s + Math.abs(k) * 0.5); _p.x += k; _p.z += s * 5 * u; } const r = c ? 0.022 : 0.04, y = c ? -0.28 : 0; for (let q = 0; q < 3; q++) a.setXYZ(c * (N + 1) * 3 + i * 3 + q, _p.x + Math.cos(q * 2.094) * r, _p.y + y + Math.sin(q * 2.094) * r, _p.z); } a.needsUpdate = true;
}

// ───────── cabins ─────────
const PAINT: readonly Surf[] = [['paint', '#f2b632'], ['paint', '#2f8f86'], ['paint', '#efe6d2'], ['paint', '#3f79b8'], ['paint', '#f2b632']];
const door = () => sc().rbox(['paint', '#fff3e0'], 0.62, 1.7, 0.05, 0.02, { p: [0, 0.98, 0] }).box(['matte', '#22303a'], 0.42, 0.62, 0.06, { p: [0, 1.36, 0] }).box(IRON, 0.05, 0.18, 0.1, { p: [0.22, 0.86, 0] });
function cabin(v: number) {
  const c = PAINT[v]!, s = sc(); s.rbox(c, 2, 0.95, 1.6, 0.12, { p: [0, 0.5, 0] }).rbox(c, 2.08, 0.22, 1.68, 0.09, { p: [0, 2.0, 0] }).box(TIN, 2.1, 0.08, 1.7, { p: [0, 0.98, 0] }).box(IRON, 1.7, 0.1, 1.3, { p: [0, 0.03, 0] }); for (const x of [-0.93, 0.93]) for (const z of [-0.73, 0.73]) s.box(c, 0.12, 1.05, 0.12, { p: [x, 1.45, z] }); for (const z of [-0.74, 0.74]) s.box(c, 0.1, 1.05, 0.1, { p: [-0.32, 1.45, z] });
  s.rbox(RED, 0.5, 0.5, 0.5, 0.03, { p: [-0.4, 1.28, 0] }).box(GOLD, 0.52, 0.52, 0.1, { p: [-0.4, 1.28, 0] }).box(GOLD, 0.1, 0.52, 0.52, { p: [-0.4, 1.28, 0] }).ico(GOLD, 0.12, 0, { p: [-0.4, 1.6, 0] }); for (const z of [-0.82, 0.82]) s.sign('No. ' + (v + 1), 0.6, 0.3, { bg: '#fff6e0', fg: '#1b1a1c' }, { p: [-0.55, 0.55, z], r: [0, z < 0 ? Math.PI : 0, 0] });
  s.box(IRON, 0.12, 1.15, 0.12, { p: [0, 2.65, 0] }).box(IRON, 0.5, 0.14, 0.16, { p: [0, 3.18, 0] }); for (const x of [-0.18, 0.18]) s.cyl(IRON, 0.11, 0.11, 0.08, { p: [x, 3.18, 0.1] }, 'z', 8);
  const g = s.build(), gl = sc('glass').box(['glass', '#bfe3ea'], 1.9, 0.92, 0.03, { p: [0, 1.46, 0.76] }).box(['glass', '#bfe3ea'], 1.9, 0.92, 0.03, { p: [0, 1.46, -0.76] }).box(['glass', '#bfe3ea'], 0.03, 0.92, 1.45, { p: [0.96, 1.46, 0] }).box(['glass', '#bfe3ea'], 0.03, 0.92, 1.45, { p: [-0.96, 1.46, 0] }), dg = door().build(); dg.name = 'door'; dg.position.set(0.45, 0.06, 0.82); g.add(gl.build(), dg); return g;
}
/** One coach a day. The second one is only much shorter afterwards. */
const crushed = new WeakSet<WorldApi>();
function drop(p: Prop, h: HitInfo, w: WorldApi) {
  const o = detach(p), c = p.center.clone(), d = flatDir(h), k = h.source === 'chain' ? 0.4 : 1.4; w.audio.play('clank', { pos: c, gain: 1.2, pitch: 0.6 }); w.audio.play('break_glass', { pos: c, gain: 0.7 }); w.fx.burst(c, 'sparks', 22, 1.4); if (!o) return true;
  const gl = o.getObjectByName('glass'); if (gl) { gl.visible = false; w.fx.burst(c, 'sparks', 6, 1); w.fx.shatter({ center: c, size: v3(1.8, 0.8, 1.4), material: 'glass', colors: [0xbfe3ea], count: 9, power: 0.8 }); }
  w.debris(o, { vel: v3(d.x * k, 0.4, d.z * k), spin: v3(rand(-0.5, 0.5), rand(-0.4, 0.4), rand(-0.5, 0.5)), mass: 320, life: 10, keep: true, material: 'metal', collider: { k: 'box', half: [0.98, 0.98, 0.8], p: [0, 1.02, 0] }, onUpdate: lands((at) => {
    boom(w, at, 2.4, 90, 8, 'small'); w.audio.play('break_metal', { pos: at, gain: 1.3, pitch: 0.7 }); w.audio.play('gong_tin', { pos: at, gain: 0.6, pitch: 1.3 }); w.fx.burst(at, 'dust', 30, 2); w.fx.burst(at, 'paper', 14, 1.4); w.shake(0.25);
    for (const q of w.near(at, 2.6)) if (q.def.id === 'city_bus') { const first = !crushed.has(w); crushed.add(w); w.damage(q, { damage: first ? 1600 : 700, source: 'chain', point: at }); if (first) w.bonus(at.setY(at.y + 2), 'DOUBLE DECKER', 200); break; }
  }) }); return true;
}

// ───────── machinery ─────────
const TOP = 4.6;
const bull = () => { const s = sc('bull'); s.torus(YEL, 1.62, 0.1, { r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 24).torus(IRON, 1.72, 0.05, { r: [Math.PI / 2, 0, 0] }, Math.PI * 2, 24).cyl(IRON, 0.32, 0.32, 0.3, undefined, 'y', 12); for (let i = 0; i < 6; i++) { const a = i * 1.047; strut(s, i % 2 ? YEL : RED, [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], [Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], 0.13, 0.09); } return s.build(); };
const gantry = (s = sc()) => { for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) { strut(s, YEL, [x * 1.15, 0, z * 1.15], [x * 0.45, TOP - 0.3, z * 0.45], 0.2); s.box(IRON, 0.42, 0.08, 0.42, { p: [x * 1.15, 0.04, z * 1.15] }); } for (const y of [1.5, 2.9]) { const k = 1.09 - (y / TOP) * 0.72; for (const q of [-1, 1]) s.box(YEL, k * 1.9, 0.1, 0.1, { p: [0, y, q * k * 0.95] }).box(YEL, 0.1, 0.1, k * 1.9, { p: [q * k * 0.95, y, 0] }); strut(s, YEL, [-0.95 * k, y, 0.95 * k], [0.8 * k, y + 1.2, 0.8 * k], 0.07); } s.box(IRON, 1.1, 0.24, 1.1, { p: [0, TOP - 0.36, 0] }).cyl(IRON, 0.12, 0.12, 0.6, { p: [0, TOP - 0.1, 0] }, 'y', 8); return s; };
function machinery() {
  const s = gantry(); s.rbox(['paint', '#2f7a6c'], 1.15, 1.1, 1.2, 0.06, { p: [0, 0.62, 0] }).cyl(IRON, 0.1, 0.1, TOP - 1.3, { p: [0, 2.6, 0] }, 'y', 8).cyl(TIN, 0.34, 0.34, 0.3, { p: [0, 1.3, 0] }, 'y', 12); for (let i = 0; i < 4; i++) s.box(IRON, 0.8, 0.06, 0.02, { p: [0, 0.4 + i * 0.14, 0.61] }); s.box(TIN, 0.5, 0.7, 0.24, { p: [0.95, 1.1, 1.25] }).box(IRON, 0.1, 0.8, 0.1, { p: [0.95, 0.4, 1.25] }).sphere(['glow', new THREE.Color(2.4, 0.3, 0.15) as unknown as string], 0.09, { p: [0.95, 1.55, 1.25] }, 8).sphere(['glow', new THREE.Color(2.4, 0.3, 0.15) as unknown as string], 0.14, { p: [0, TOP + 0.3, 0] }, 8);
  for (const r of [0, Math.PI]) s.box(TIMBER, 1.9, 0.62, 0.05, { p: [0, 2.2, Math.cos(r) * 0.98] }).sign('CABLE CAR\nOUT OF SERVICE SINCE OPENING', 1.84, 0.56, { bg: '#ffd23f', fg: '#1b1a1c', border: '#1b1a1c' }, { p: [0, 2.2, Math.cos(r) * 1.012], r: [0, r, 0] }); const g = s.build(), b = bull(); b.position.y = TOP; g.add(b); return g;
}
function snap(p: Prop, h: HitInfo, w: WorldApi) {
  const r = ride(w), c = world(p, 0, TOP, 0), d = flatDir(h), live = r.cabins.filter((x) => x.p.alive).sort((a, b) => b.t - a.t); w.audio.play('gong_tin', { pos: c, gain: 1.3, pitch: 0.7 }); w.audio.play('boom_big', { pos: c, gain: 0.9, pitch: 1.2 }); w.audio.play('whoosh', { gain: 0.8, pitch: 0.5 }); w.fx.burst(c, 'sparks', 60, 2.4); w.fx.explosion(world(p, 0, 1, 0), 'small', 2.2); w.shake(0.4);
  toss(p, w, 'bull', () => { const g = bull(); g.name = ''; return g; }, { at: [0, TOP, 0], vel: v3(d.x * 3 - 1.5, 5, d.z * 2 + 5), spinV: v3(5, 1, rand(-2, 2)), mass: 300, life: 10, keep: true, material: 'metal', collider: { k: 'cyl', r: 1.7, h: 0.22 } }); toss(p, w, 'gantry', () => gantry().build(), { vel: v3(d.x * 1.2, 1, d.z * 1.2), spinV: v3(d.z * 1.3, 0, -d.x * 1.3), mass: 400, life: 9 });
  const m = r.rope; if (m) drive(w, (_dt, t) => { lay(m.geometry, t); if (t < 2.6) return true; m.visible = false; return false; });
  live.forEach(({ p: q }, i) => w.after(0.45 + i * 0.35, () => { if (q.alive) w.destroy(q, { source: 'chain', point: q.center }); })); if (live.length === 5) w.after(0.45 + 5 * 0.35 + 0.8, () => w.bonus(w.playerPos.clone().add(v3(0, 3, 0)).lerp(along(0.45), 0.3), 'ALL CHANGE', 800)); return smash(p, h, w, { colors: [0xf4b81f, 0x2f7a6c, 0x3b3c42], count: 20, power: 1.6, bursts: [['sparks', 40]] });
}

// ───────── balloon ─────────
const skinOf = () => { const s = sc(), P: [number, number][] = [[0.5, 2], [1.35, 2.9], [2.25, 3.9], [2.85, 5], [3, 6], [2.75, 7.1], [2, 8.1], [1, 8.75], [0, 8.95]]; for (let i = 0; i < 12; i++) { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), 2, (i / 12) * 6.283, 0.5236); s.geo(i % 2 ? ['paint', '#f6f0e2'] : ['paint', '#d8402c'], g); } s.cyl(['paint', '#8d2a20'], 0.52, 0.44, 0.3, { p: [0, 1.95, 0] }, 'y', 12, true); return s; };
const wicker = (s = sc()) => { s.rbox(['wood', '#a8733c'], 1.1, 0.8, 1.1, 0.06, { p: [0, 0.4, 0] }).box(['wood', '#6f4829'], 1.18, 0.1, 1.18, { p: [0, 0.8, 0] }).box(TIN, 0.4, 0.2, 0.4, { p: [0, 1.5, 0] }); for (const x of [-0.48, 0.48]) for (const z of [-0.48, 0.48]) { strut(s, ROPE, [x, 0.8, z], [x * 0.85, 1.9, z * 0.85], 0.035); s.sphere(['matte', '#c9b083'], 0.14, { p: [x * 1.25, 0.45, z * 1.25] }, 6); } return s; };
function airship() { const s = skinOf(); wicker(s); const g = s.build(); for (const r of [0, Math.PI]) g.add(wrapSign('WALL, INC.', 3.03, 1.05, 1.5, 5.9, { bg: '#fff6e0', fg: '#b3261c', border: '#b3261c' }, r)); return g; }
let sack: THREE.Object3D | null = null;
function letDown(p: Prop, h: HitInfo, w: WorldApi) {
  const o = (sack ??= compact(skinOf().build())).clone(true), a = p.pos.clone(), y0 = a.y, s = Math.sign(h.dir.x) || 1; o.position.copy(a); w.scene.add(o); (p.state.rope as THREE.Object3D | undefined)?.removeFromParent(); w.audio.play('hiss', { pos: p.center, gain: 1.4, pitch: 0.6 }); w.audio.play('break_fabric', { pos: p.center, gain: 1.3, pitch: 0.7 }); w.fx.burst(p.center, 'confetti', 60, 2.6);
  drive(w, (_dt, t) => { const u = Math.min(1, t / 2.6), k = 1 - u * 0.75; o.scale.set(k * (1 + Math.sin(t * 17) * 0.12), 1 - u * 0.35, k * (1 - Math.sin(t * 17) * 0.12)); o.position.set(a.x + s * Math.sin(t * 2.6) * 6 * u, y0 + Math.sin(u * Math.PI) * 9 - u * u * 5, a.z - t * 4); o.rotation.set(Math.sin(t * 4) * 0.6, t * 3, s * u * 2.2); w.fx.smoke(o.position.clone().setY(o.position.y + 2), v3(0, -3, 0), 0.6, 0xf6f0e2, 0.6); if (u < 1) return true; w.fx.burst(o.position, 'confetti', 40, 2); w.audio.play('pop', { pos: o.position, gain: 1, pitch: 0.6 }); o.removeFromParent(); return false; });
  toss(p, w, 'wicker', () => wicker().build(), { vel: v3(h.dir.x, 0.5, h.dir.z), spinV: v3(rand(-0.8, 0.8), 0.5, rand(-0.8, 0.8)), mass: 90, life: 10, keep: true, collider: { k: 'box', half: [0.55, 0.42, 0.55], p: [0, 0.42, 0] }, onUpdate: lands((at) => { boom(w, at, 2.2, 60, 7, 'small'); w.audio.play('break_wood', { pos: at, gain: 1.2, pitch: 0.7 }); w.fx.burst(at, 'dust', 24, 1.8); }) }); w.after(0.6, () => w.bonus(p.center, 'RESTRUCTURING', 200)); return true;
}

export const RIDE: PropDef[] = [
  { id: 'wall_cabin', name: 'Cable Car Cabin', value: 1200, hp: 160, material: 'metal', mass: 320, hang: 0.02, variants: 5, model: cabin, colliders: [box(1, 1.05, 0.82)], onSpawn: (p, w) => { ride(w).cabins.push({ t: p.state.t ?? 0, p }); }, onHit: (p, h, w) => stages(p, h, [0.66, 0.33], (i) => { if (!i) { const g = p.object?.getObjectByName('glass'); if (g) g.visible = false; w.audio.play('break_glass', { pos: p.center }); w.fx.shatter({ center: p.center.clone(), size: v3(1.9, 0.9, 1.5), quat: p.quat, material: 'glass', colors: [0xbfe3ea], count: 12, power: 1 }); } else { const g = detach(p, 'door'); if (g) w.debris(g, { vel: v3(h.dir.x * 3, 2, h.dir.z * 3 + 1), spin: v3(3, 2, 1), mass: 12, life: 7 }); w.audio.play('clank', { pos: p.center }); } }), onDestroy: drop },
  { id: 'wall_wheel', name: 'Cable Car Machinery', value: 3000, hp: 380, material: 'metal', mass: 2500, fixed: true, model: machinery, colliders: [box(1.15, 0.75, 1.15), box(0.75, 1.4, 0.75, 0, 2.9), { k: 'cyl', r: 1.72, h: 0.3, p: [0, TOP, 0] }], onSpawn: (p, w) => { ride(w).rope = string(w); p.state.a = rand(6); }, onHit: (p, h, w) => { p.state.v = clamp((p.state.v ?? 0) + h.damage * 0.04, 0, 6); if (h.source === 'bullet') w.fx.burst(h.point, 'sparks', 5, 1); }, onUpdate: (p, dt, w) => { const b = (p.state.b ??= p.object?.getObjectByName('bull')) as THREE.Object3D | undefined; if (!b) return; p.state.v = (p.state.v ?? 0) * Math.exp(-dt); b.rotation.y += (p.state.v + Math.max(0, Math.sin(w.time * 0.8)) * 0.12) * dt; }, onDestroy: snap },
  { id: 'wall_balloon', name: 'The Shareholder View', value: 2000, hp: 160, material: 'fabric', mass: 120, hang: 0.02, model: airship, colliders: [{ k: 'ball', r: 2.95, p: [0, 5.9, 0] }, box(0.58, 0.45, 0.58)], onSpawn: (p, w) => { const y = below(p.pos.x, p.pos.z), l = p.pos.y - y, m = new THREE.Mesh(w.own(new THREE.CylinderGeometry(0.03, 0.03, l, 4)), w.own(new THREE.MeshBasicMaterial({ color: 0x8f7d58 }))); m.position.set(p.pos.x, y + l / 2, p.pos.z); w.scene.add(m); p.state.rope = m; }, onDestroy: letDown },
];
