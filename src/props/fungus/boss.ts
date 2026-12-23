import * as THREE from 'three';
import { clamp, damp, ease as curve, lerp, rand, smooth } from '../../core/math';
import type { HitInfo, Prop, WorldApi } from '../../core/types';
import { FUSED, FUSED_DEAD } from '../smash/fuse';
import { angleTo, cues, ease, enlist, flat, husk, mode, prog, wrap } from '../robots/boss-kit';
import { BUDS, HEART, KNOTS, PARTS, REACH, TOP, model } from './boss-model';
import { node, out, tip, type FungusDef } from './kit';

/**
 * The Landlord. Thirteen metres of fungus on the roundabout, and it is all wall except what he opens. Every attack ends with something soft on show for three seconds:
 * first notice, one of three buds; second, the crown, when he has slammed his cap on the road and cannot get it up again; final, the heart, while he breathes in. Hurt it enough and he chokes.
 * A window only lets so much through, so a minigun buys little that a steady pistol does not. Hosing the wall in between makes him squint (`brace`). The roots he hits the road with stick for a moment: kill the lamp and that root is gone.
 */
const HP = 9600, FLOORS = [6800, 3600, 0] as const, WINDOW = 600, RED = 0xff4a34, SLAM = 8.2, HALF = 1.35, FAN = 0.86, KNOCK = 9;
const SOFT = new Set<string>([...BUDS, ...KNOTS, 'crown', 'heart']), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), wide = (a: number, b: number) => Math.abs(wrap(a - b));
type Arm = { m: '' | 'up' | 'hold' | 'down' | 'sweep' | 'back'; t: number; a: number; /** Where it came up. */ base: THREE.Vector3; /** Seconds it stands there being obvious. */ hold: number; sweep: boolean; hit: boolean; dir: number; up: number; lie: number };

// ── what he paints on the road first ──
const flatten = (g: THREE.BufferGeometry) => { g.userData.shared = true; return g; }, paint = (opacity: number) => { const m = new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); m.userData.shared = true; return m; };
/** One long lane from his foot, 1 by 1, and a slice of cake. Rim and filling, as the round ones. */
const LANE = flatten(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5)), SIDE = flatten((() => { const v: number[] = []; const q = (x0: number, z0: number, x1: number, z1: number) => v.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0); q(-0.5, 0, -0.44, 1); q(0.44, 0, 0.5, 1); q(-0.44, 0.985, 0.44, 1); return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); })());
const CAKE = flatten(new THREE.RingGeometry(0.2, 1, 36, 1, Math.PI / 2 - FAN, FAN * 2).rotateX(Math.PI / 2)), CRUST = flatten((() => { const v: number[] = [], P = (a: number, r: number, o = 0) => [Math.sin(a) * r + Math.cos(a) * o, 0, Math.cos(a) * r - Math.sin(a) * o], q = (a: number[], b: number[], c: number[], d: number[]) => v.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 36; i++) { const a = -FAN + (i / 36) * FAN * 2, b = a + FAN / 18; q(P(a, 0.985), P(a, 1), P(b, 1), P(b, 0.985)); } for (const d of [-1, 1]) q(P(d * FAN, 0.2), P(d * FAN, 1), P(d * FAN, 1, -d * 0.013), P(d * FAN, 0.2, -d * 0.013)); return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); })()), FILL = paint(0.3), EDGE = paint(0.95);
interface Mark { on: number; of: number; at: THREE.Vector3; a: number; len: number; w: number; cake: boolean }
class Marks {
  private list: Mark[] = Array.from({ length: 3 }, () => ({ on: 0, of: 1, at: V(0, 0, 0), a: 0, len: 1, w: 1, cake: false })); private mesh: THREE.InstancedMesh[]; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = V(1, 1, 1);
  constructor(w: WorldApi) { this.mesh = [[LANE, FILL], [SIDE, EDGE], [CAKE, FILL], [CRUST, EDGE]].map(([g, m]) => { const im = new THREE.InstancedMesh(g as THREE.BufferGeometry, m as THREE.Material, 3); im.frustumCulled = false; im.renderOrder = 3; im.count = 3; const c = new THREE.Color(RED).multiplyScalar(1.5); for (let i = 0; i < 3; i++) { im.setMatrixAt(i, this.m.makeScale(0, 0, 0)); im.setColorAt(i, c); } w.scene.add(im); return w.own(im); }); }
  lane(at: THREE.Vector3, a: number, len: number, t: number) { this.put(at, a, len, HALF * 2, t, false); } cake(at: THREE.Vector3, a: number, len: number, t: number) { this.put(at, a, len, len, t, true); }
  private put(at: THREE.Vector3, a: number, len: number, w: number, t: number, cake: boolean) { const x = this.list.find((q) => q.on <= 0) ?? this.list[0]!; Object.assign(x, { on: t, of: t, a, len, w, cake }); x.at.copy(at); }
  clear() { for (const x of this.list) x.on = 0; this.update(1); }
  update(dt: number) {
    let any = false; this.list.forEach((x, i) => { x.on -= dt; const on = x.on > 0, k = clamp(1 - x.on / x.of); if (on) any = true; this.q.setFromAxisAngle(UP, x.a); this.mesh.forEach((im, j) => { const mine = on && (j > 1) === x.cake, fill = !(j & 1), l = fill && !(x.on < 0.35 && Math.sin(x.on * 44) > 0) ? k : 1; im.setMatrixAt(i, mine ? this.m.compose(x.at, this.q, x.cake ? this.s.set(x.w * l, 1, x.len * l) : this.s.set(x.w, 1, x.len * l)) : this.m.makeScale(0, 0, 0)); im.instanceMatrix.needsUpdate = true; }); });
    for (const im of this.mesh) im.visible = any;
  }
}
const UP = V(0, 1, 0);

// ── opening and closing ──
/** What gets through in one go. Half of it if he saw it coming. */
const room = (brace: number) => WINDOW * (1 - 0.65 * brace);
/** What is on show now. */
const showing = (p: Prop) => p.state.open as string;
function show(p: Prop, w: WorldApi, name: string, seconds: number) { if (!p.parts[name]?.alive) return; const s = p.state; s.open = name; s.openT = seconds; s.win = 0; s.shutting = false; w.audio.play('fun_swell', { pos: tip(p, name), gain: 0.9, pitch: 1.3 }); }
function close(p: Prop, w: WorldApi) { const s = p.state; if (!s.open) return; w.open(p, s.open, false); s.last = s.open; s.open = ''; s.openT = 0; w.audio.play('fun_step', { pos: p.center, gain: 0.8, pitch: 0.6 }); }
/** Bang, off, and nobody gets paid twice. */
function burst(p: Prop, w: WorldApi, name: string) { const z = p.parts[name]; if (!z?.alive) return; const hp = p.hp; z.hp = 0.01; w.damage(p, { part: name, damage: 0.02, source: 'script', dir: V(Math.sin(p.bot!.yaw), 0.4, Math.cos(p.bot!.yaw)) }); p.hp = hp; }
/** Where it says ground, for somebody standing on a roundabout. */
const road = (p: Prop, w: WorldApi) => clamp(w.playerPos.y, p.pos.y - 1.2, p.pos.y + 0.3) + 0.09;
const near = (p: Prop, a: number, r: number, y: number) => V(p.pos.x + Math.sin(a) * r, y, p.pos.z + Math.cos(a) * r);
const helpers = (w: WorldApi) => w.bots.reduce((n, b) => n + (b.def.bot!.boss ? 0 : 1), 0);

// ── attacks ──
/** Slow, high, violet, and you can shoot them down. The first is for where you are, the rest for where you were going. */
function lobs(p: Prop, w: WorldApi, n: number) {
  for (let i = 0; i < n; i++) w.after(i * 0.32, () => { if (!p.alive || p.state.mode === 'turn') return; const a = angleTo(p, w.playerPos) + (i % 2 ? 1 : -1) * 0.5, from = tip(p, 'cap', 0, 0.4, 0).add(V(Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4)), to = w.playerPos.clone().addScaledVector(w.playerVel, i % 2 ? 1.1 : 0); if (i > 1) to.add(V(rand(-3.4, 3.4), 0, rand(-3.4, 3.4))); else { const e = i ? -1.1 : 1.1; to.add(V(Math.cos(a) * e, 0, -Math.sin(a) * e)); } /* beside him, not in his eye: it still counts, and he can see who threw it */ w.lob(from, to, { time: 2 + i * 0.08, size: 1.6, radius: 1.9, damage: 14, puddle: { r: 1.7, seconds: 4.5, dps: 12 } }); p.state.shiver = 0.4; });
}
/** One ring after the other where you stand. Do not stand. */
function rings(p: Prop, w: WorldApi, n: number, gap: number) {
  for (let i = 0; i < n; i++) w.after(i * gap, () => { if (!p.alive || p.state.mode === 'turn') return; const at = w.playerPos.clone().addScaledVector(w.playerVel, i % 2 ? 0.55 : 0), r = 2.3 + (i % 2) * 0.4; w.warn(at, r, 1.35, RED); w.audio.play('fun_rise', { pos: at, gain: 0.5, pitch: 1.5 }); w.after(1.35, () => { if (!p.alive || p.state.mode === 'turn') return; w.fx.burst(at.clone().setY(at.y + 0.2), 'soil', 14, 1.1); w.fx.burst(at.clone().setY(at.y + 0.5), 'goo', 8, 1.2); w.audio.play('fun_burst', { pos: at, gain: 0.8, pitch: 1.1 }); if (flat(at, w.playerPos) < r) w.hurt(13, at, { knock: 3 }); w.cloud(at, { r, seconds: 1.9, dps: 10, grow: 0.3 }); }); });
}
/** Balls of it rolling outwards, with room between them to stand. */
function rollers(p: Prop, w: WorldApi, a0: number, n: number, step: number, speed: number, from: number, to: number) {
  const s = p.state, y = road(p, w); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * step, q = near(p, a, from, y); (s.rolling as { h: ReturnType<WorldApi['cloud']>; a: number; r: number; v: number; to: number }[]).push({ h: w.cloud(q, { r: 1.55, seconds: (to - from) / speed + 0.5, dps: 17, grow: 0.25, color: 0xd96cff }), a, r: from, v: speed, to }); }
}
function helpersUp(p: Prop, w: WorldApi, ids: ('fun_shambler' | 'fun_runner' | 'fun_puffer')[]) { if (helpers(w) >= 3) return; const at = w.arrivals(ids.length, 7); ids.forEach((id, i) => { const q = at[i]; if (q) w.summon(id, q); }); w.audio.play('fun_talk', { pos: p.center, gain: 1, pitch: 0.4 }); }
/** Out of the ground, up, over, down. He aims while it is going up and not after. */
function raise(p: Prop, w: WorldApi, i: number, sweep: boolean, hold: number) {
  const m = p.state.arms[i] as Arm, side = i ? 1 : -1, a = angleTo(p, w.playerPos), base = V(p.pos.x + Math.sin(a) * 1.4 + Math.cos(a) * side * 2.5, road(p, w), p.pos.z + Math.cos(a) * 1.4 - Math.sin(a) * side * 2.5), to = Math.atan2(w.playerPos.x - base.x, w.playerPos.z - base.z); Object.assign(m, { m: 'up', t: 0, hit: false, dir: side, sweep, hold, base, a: sweep ? wrap(to + side * FAN) : to });
  if (sweep) p.state.marks.cake(base, to, REACH + 0.6, 0.5 + hold + 0.75); else p.state.marks.lane(base, to, REACH, 0.5 + hold);
  w.audio.play('fun_rise', { pos: base, gain: 1.1, pitch: 0.7 }); w.fx.burst(base, 'soil', 26, 1.5); w.shake(0.3);
}
/** Whatever was parked there. */
function flattened(p: Prop, w: WorldApi, base: THREE.Vector3, a: number) { const mid = V(base.x + Math.sin(a) * REACH * 0.55, base.y, base.z + Math.cos(a) * REACH * 0.55); for (const q of w.near(mid, REACH * 0.6)) { if (q === p || q.bot) continue; const x = q.center.x - base.x, z = q.center.z - base.z, along = x * Math.sin(a) + z * Math.cos(a), off = Math.abs(x * Math.cos(a) - z * Math.sin(a)); if (along > 0 && along < REACH && off < HALF + 0.3 && q.center.y - q.size.y / 2 < 2) w.damage(q, { damage: 260, source: 'impact', dir: V(0, 1, 0), foe: true }); } }
function arms(p: Prop, dt: number, w: WorldApi) {
  const s = p.state, b = p.bot!, me = w.playerPos; for (const [i, m] of (s.arms as Arm[]).entries()) {
    const o = node(p, `arm${i}`), f = node(p, `fore${i}`), n = KNOTS[i]!; if (!o || !f) continue; o.visible = m.m !== ''; if (!m.m) { w.open(p, n, false); continue; } m.t += dt; const base = m.base, y = base.y; let up = m.up, lie = m.lie;
    if (m.m === 'up') { up = curve.outBack(clamp(m.t / 0.5)); lie = 0; if (m.t >= 0.5) { m.m = 'hold'; m.t = 0; } }
    else if (m.m === 'hold') { up = 1; lie = -0.16 * smooth(m.t / m.hold) + Math.sin(m.t * 30) * 0.01; if (m.t >= m.hold) { m.m = 'down'; m.t = 0; w.audio.play('fun_swipe', { pos: base, gain: 1.2, pitch: 0.5 }); } }
    else if (m.m === 'down') {
      const T = 0.17; lie = lerp(-0.16, 1, clamp(m.t / T) ** 2); if (m.t >= T && m.t - dt < T) { land(p, w, base, m.a); if (!m.sweep && lane(base, m.a, me) && Math.abs(me.y - base.y) < 2) w.hurt(26, base, { knock: KNOCK }); } if (m.t >= T) lie = 1 + Math.sin((m.t - T) * 26) * 0.03 * Math.exp(-(m.t - T) * 7);
      if (m.sweep ? m.t > T + 0.42 : m.t > T + 2.5) { m.m = m.sweep ? 'sweep' : 'back'; m.t = 0; if (m.sweep) w.audio.play('fun_roar', { pos: base, gain: 0.8, pitch: 1.5 }); }
    } else if (m.m === 'sweep') { // along the road like a wiper
      const T = 1.25, was = m.a, k = clamp(m.t / T); lie = 1; m.a = wrap(m.a - m.dir * ((FAN * 2) / T) * dt); const d = Math.hypot(me.x - base.x, me.z - base.z), a = Math.atan2(me.x - base.x, me.z - base.z); if (!m.hit && d < REACH + 0.6 && Math.min(wide(a, m.a), wide(a, was)) * d < 1.25 && Math.abs(me.y - base.y) < 1.2) { m.hit = true; w.hurt(24, base, { knock: KNOCK }); }
      if ((s.grit = (s.grit ?? 0) - dt) <= 0) { s.grit = 0.07; const r = rand(4, REACH); w.fx.burst(V(base.x + Math.sin(m.a) * r, y, base.z + Math.cos(m.a) * r), 'dust', 2, 0.7); } if (k >= 1) { m.m = 'down'; m.sweep = false; m.t = 0.6; }
    } else { up = 1 - smooth(m.t / 0.7); if (m.t >= 0.7) { m.m = ''; o.visible = false; w.open(p, n, false); continue; } }
    m.up = up; m.lie = lie; const stuck = m.m === 'down' && m.t > 0.2 && !m.sweep; w.open(p, n, stuck); const l = node(p, n); if (l && p.parts[n]!.alive) l.scale.setScalar(damp(l.scale.x, stuck ? 1.12 + Math.sin(b.age * 11) * 0.08 : 0.55, 12, dt));
    // Curls clear of his own roof on the way up, straight as a plank on the way down.
    const c = Math.cos(b.yaw), z = Math.sin(b.yaw), x0 = base.x - p.pos.x, z0 = base.z - p.pos.z, straight = clamp(lie); o.position.set(x0 * c - z0 * z, base.y - p.pos.y - 0.1 - (1 - up) * 9 + straight * 0.42, x0 * z + z0 * c); o.rotation.set(lerp(0.5, 1.545, straight) + Math.min(0, lie) * 1.4, wrap(m.a - b.yaw), 0, 'YXZ'); f.rotation.set(lerp(1.35 + lie * 2, 0.03, straight), 0, 0);
  }
}
const lane = (b: THREE.Vector3, a: number, q: THREE.Vector3) => { const x = q.x - b.x, z = q.z - b.z, along = x * Math.sin(a) + z * Math.cos(a); return along > -0.5 && along < REACH + 0.2 && Math.abs(x * Math.cos(a) - z * Math.sin(a)) < HALF; };
function land(p: Prop, w: WorldApi, base: THREE.Vector3, a: number) { for (let k = 1; k < 7; k++) { const r = (k / 6) * REACH; w.fx.burst(V(base.x + Math.sin(a) * r, base.y + 0.1, base.z + Math.cos(a) * r), 'dust', 4, 1.3); } w.audio.play('bot_stomp', { pos: near(p, a, 8, base.y), gain: 1, pitch: 0.7 }); w.audio.play('fun_splat', { pos: near(p, a, 8, base.y), gain: 0.9, pitch: 0.6 }); w.shake(clamp(9 / (6 + flat(near(p, a, 8, 0), w.playerPos)), 0.2, 0.9)); flattened(p, w, base, a); }

// ── the building itself ──
function pose(p: Prop, dt: number, w: WorldApi) {
  const s = p.state, t = p.bot!.age, m = s.mode as string, down = m === 'slam' && s.landed, tall = m === 'lift' ? 1 + 0.13 * smooth(prog(p) * 1.5) : down ? 0.24 : m === 'inhale' ? 1.05 : m === 'choke' ? 0.9 + Math.sin(t * 17) * 0.03 : 1, q = (s.tall = damp(s.tall ?? 1, tall, down ? 26 : m === 'slam' ? 30 : 4, dt)), boil = (s.shiver = Math.max(0, (s.shiver ?? 0) - dt)) > 0 || m === 'turn' ? 1 : m === 'lift' ? 0.5 : 0, stem = node(p, 'stem')!, head = node(p, 'cap')!;
  s.hurtT = Math.max(0, (s.hurtT ?? 0) - dt); const fat = 1 + (1 - q) * 0.42, sway = Math.sin(t * 0.8) * 0.018 + boil * Math.sin(t * 34) * 0.012; stem.scale.set(fat, q, fat); stem.rotation.set(sway, 0, Math.cos(t * 0.63) * 0.014);
  const nod = ease(p, 'nod', down ? 0.5 : m === 'lift' ? -0.2 : m === 'lob' ? -0.12 : m === 'inhale' ? -0.16 : m === 'choke' ? 0.16 : s.open ? -0.05 : 0.05, down ? 22 : 4, dt); head.position.set(Math.sin(t * 0.63) * -0.12, TOP * q + (down ? 0.2 : 0), sway * TOP); head.rotation.set(nod + Math.sin(t * 0.9) * 0.02, 0, Math.sin(t * 0.7) * 0.03 + boil * Math.sin(t * 27) * 0.03); const puff = 1 + Math.sin(t * 1.6) * 0.008 + (s.hurtT > 0 ? Math.sin(s.hurtT * 40) * 0.02 : 0); head.scale.set(puff, 1 / puff, puff);
  // Lids. A crack of light half a second early, then all the way.
  const lids = (name: string, a: string, b: string, axis: 'x' | 'y', far: number) => { const o = node(p, name); if (!o || !p.parts[name]?.alive) return; const on = s.open === name, k = ease(p, `o_${name}`, on ? (s.openT > 0 ? 1 - 0.42 * s.brace : 0) : s.soon === name ? 0.16 + Math.sin(t * 30) * 0.05 : 0.03, on ? 11 : 9, dt), A = node(p, a), B = node(p, b); if (A) A.rotation[axis] = -far * k; if (B) B.rotation[axis] = far * k; const beat = on ? 1.05 + Math.sin(t * 9) * 0.05 + (s.hurtT > 0 ? 0.1 : 0) : 0.9; o.scale.setScalar(damp(o.scale.x, beat, 14, dt)); w.open(p, name, on && k > 0.45); };
  const bulge = ease(p, 'bulge', s.stage > 1 ? 1 : 0, 2, dt); for (const n of ['heart', 'door0', 'door1']) { const o = node(p, n); if (o) o.position.z = HEART[2] - 0.62 * (1 - bulge); } for (const n of BUDS) lids(n, `${n}a`, `${n}b`, 'x', 1.5); lids('crown', 'crowna', 'crownb', 'x', 1.6); lids('heart', 'door0', 'door1', 'y', 1.45); const c = node(p, 'cracks'); if (c) c.visible = s.stage > 1;
  const k = s.hurtT > 0 ? 0.25 : 0, tell = m === 'lift' ? smooth(prog(p)) * 0.35 : 0; p.bot!.tint.setRGB(1 + k + tell, 1 + k * 0.8, 1 + k * 0.5); (p.bot as unknown as { flash: number }).flash = 0; // thirteen metres of white flicker is nobody's idea of feedback
}
/** Notice is served: what is left of this part of him comes off, and for three seconds nobody does anything to anybody. */
function serve(p: Prop, w: WorldApi) {
  const s = p.state; close(p, w); s.stage++; s.soon = ''; mode(p, 'turn', 3.4); s.marks.clear(); for (const m of s.arms as Arm[]) if (m.m && m.m !== 'back') { m.m = 'back'; m.t = 0; } w.audio.play('fun_roar', { pos: p.center, gain: 1.3, pitch: 0.75 }); w.shake(1); w.slowmo(0.5, 0.45); w.bonus(tip(p, 'cap', 0, 1, 4), s.stage === 1 ? 'SECOND NOTICE' : 'FINAL NOTICE', 1000);
  const off = (n: string, up: number) => { const o = node(p, n); if (o?.parent) w.debris(o, { vel: V(rand(-2, 2) + Math.sin(p.bot!.yaw) * 3, up, rand(-2, 2) + Math.cos(p.bot!.yaw) * 3), material: 'fungus', life: 6 }); };
  if (s.stage === 1) { BUDS.forEach((n, i) => w.after(0.25 + i * 0.3, () => { if (p.alive) burst(p, w, n); })); w.after(1.2, () => { if (p.alive) off('skirt', 5); }); } else { w.after(0.4, () => { if (!p.alive) return; burst(p, w, 'crown'); w.fx.explosion(tip(p, 'cap', 0, 3, 3), 'spore', 4); w.shake(1); }); w.after(1.3, () => { if (!p.alive) return; off('sign', 4); w.audio.play('break_wood', { pos: p.center, gain: 1, pitch: 0.7 }); }); }
}
/** What he does, notice by notice, over and over. A letter each: l lobs, r rings, a a root, A both, h helpers, s the cap, i breathes in, w the wiper. */
const PLAN = ['lrahr', 'srasA', 'iAiriw'] as const;
function next(p: Prop, w: WorldApi) {
  const s = p.state, plan = PLAN[s.stage as 0 | 1 | 2], far = flat(p.pos, w.playerPos); let k = plan[s.step++ % plan.length]!; const free = [0, 1].filter((i) => p.parts[KNOTS[i]!]!.alive && !(s.arms[i] as Arm).m); if ('aAw'.includes(k) && (!free.length || far > REACH + 5)) k = s.step % 2 ? 'l' : 'r'; const pick = free[Math.floor(rand(free.length))] ?? 0, fast = s.stage > 1 ? 0.85 : 1.1; w.mayAttack(p, 'shoot', 3);
  if (s.stage && (s.step % 5) === 2) helpersUp(p, w, s.stage > 1 ? ['fun_runner', 'fun_shambler'] : ['fun_puffer', 'fun_runner']);
  switch (k) {
    case 'l': mode(p, 'lob', 2.7); lobs(p, w, s.stage ? 5 : 4); s.show = 2; break;
    case 'r': mode(p, 'ring', s.stage > 1 ? 3.1 : 2.7); rings(p, w, s.stage > 1 ? 5 : 3, s.stage > 1 ? 0.68 : 0.85); s.show = 1.7; break;
    case 'h': mode(p, 'call', 1.6); helpersUp(p, w, ['fun_shambler', 'fun_shambler']); s.shiver = 1; s.show = 0.9; break;
    case 'a': mode(p, 'root', 2.3); raise(p, w, pick, false, fast); s.show = 1.9; break;
    case 'A': mode(p, 'root', free.length > 1 ? 3.1 : 2.3); raise(p, w, pick, false, fast); if (free.length > 1) w.after(0.8, () => { if (p.alive && s.mode === 'root' && !(s.arms[1 - pick] as Arm).m) raise(p, w, 1 - pick, false, fast); }); s.show = 2; break;
    case 'w': mode(p, 'root', 4.2); raise(p, w, pick, true, 1.15); s.show = 9; break;
    case 's': mode(p, 'lift', 1.75); s.landed = false; { const at = p.pos.clone(); at.y = road(p, w); w.warn(at, SLAM, 1.85, RED); } w.audio.play('fun_swell', { pos: p.center, gain: 1.2, pitch: 0.5 }); s.show = 99; break;
    case 'i': mode(p, 'inhale', 3); s.chok = 0; show(p, w, 'heart', 3.1); w.audio.play('fun_rumble', { pos: p.center, gain: 1, pitch: 0.75 }); s.show = 99; break;
  }
  // First notice: one bud after every attack, never the same twice running while there is a choice.
  const buds = BUDS.filter((n) => p.parts[n]!.alive), pool = buds.length > 1 ? buds.filter((n) => n !== s.last) : buds; s.bud = s.stage === 0 && pool.length ? pool[Math.floor(rand(pool.length))] : '';
}
function brain(p: Prop, dt: number, w: WorldApi) {
  const s = p.state, was = s.t as number; s.t -= dt; s.drip = Math.min(24, (s.drip ?? 0) + 9 * dt); if (!s.open) s.brace = Math.max(0, s.brace - 0.55 * dt); if (s.openT > 0 && (s.openT -= dt) <= 0) close(p, w); if (s.open && s.win >= room(s.brace) * 0.985) { w.bonus(tip(p, s.open), 'RENT CONTROL', 250); s.stung = true; close(p, w); }
  if (s.mode !== 'turn' && s.stage < 2 && (p.hp <= FLOORS[s.stage as 0 | 1] + 1 || (!s.stage && !BUDS.some((n) => p.parts[n]!.alive)))) { p.hp = FLOORS[s.stage as 0 | 1]; serve(p, w); return; }
  if (!s.open && !['slam', 'root'].includes(s.mode)) w.face(p); if (s.bud && s.mode !== 'turn') { s.show -= dt; s.soon = s.show < 0.55 ? s.bud : ''; if (s.show <= 0) { show(p, w, s.bud, 3.3); s.bud = s.soon = ''; } }
  switch (s.mode) {
    case 'turn': if (s.t <= 0) { mode(p, 'idle', 0.4); s.step = 0; } return;
    case 'lift': s.soon = s.t < 0.6 ? 'crown' : ''; if (s.t <= 0) { mode(p, 'slam', 4.3); } return;
    case 'slam':
      if (!s.landed && s.T - s.t > 0.1) { // everything he has, on the road
        s.landed = true; s.soon = ''; const y = road(p, w), at = near(p, 0, 0, y); w.audio.play('bot_stomp', { pos: at, gain: 1.2, pitch: 0.5 }); w.audio.play('fun_burst', { pos: at, gain: 1.1, pitch: 0.5 }); w.shake(clamp(22 / (8 + flat(p.pos, w.playerPos)), 0.4, 1.4)); for (let k = 0; k < 14; k++) w.fx.burst(near(p, k * 0.449, 6.6, y), 'dust', 4, 1.6); if (flat(p.pos, w.playerPos) < SLAM && w.playerPos.y < p.pos.y + 3) w.hurt(30, at, { knock: 14 });
        for (const q of w.near(at, SLAM - 1)) if (q !== p && !q.bot && flat(q.center, p.pos) < SLAM) w.damage(q, { damage: 300, source: 'impact', foe: true }); rollers(p, w, angleTo(p, w.playerPos) + rand(-0.35, 0.35), 8, Math.PI / 4, 5.2, SLAM - 0.5, 23); w.after(0.25, () => { if (p.alive && s.mode === 'slam') show(p, w, 'crown', 3.3); });
      } if (s.stung) { s.stung = false; s.t = Math.min(s.t, 0.5); } if (s.t <= 0) { close(p, w); mode(p, 'idle', 1.1); } return;
    case 'inhale': {
      const u = prog(p); if ((s.puffT = (s.puffT ?? 0) - dt) <= 0) { s.puffT = 0.09; const a = p.bot!.yaw + (rand() < 0.5 ? 1 : -1) * rand(0.7, 1.5), q = near(p, a, rand(4, 7), p.pos.y + rand(0.5, 3)); w.fx.burst(q, 'spores', 3, 0.5, V(p.pos.x - q.x, 2.5, p.pos.z - q.z).normalize()); /* from the sides: the middle is what you are aiming at */ }
      if (s.chok >= 330) { s.stung = false; w.bonus(tip(p, 'heart'), 'CHOKED', 300); w.audio.play('fun_hurt', { pos: p.center, gain: 1.3, pitch: 0.4 }); w.shake(0.4); s.openT = 2.4; if (!s.open) { s.open = 'heart'; } s.win = Math.min(s.win, WINDOW * 0.5); mode(p, 'choke', 2.6); return; }
      if (u > 0.7) s.shiver = 0.2; if (s.t <= 0) { close(p, w); w.audio.play('fun_burst', { pos: p.center, gain: 1.2, pitch: 0.45 }); rollers(p, w, angleTo(p, w.playerPos), 5, 0.4, 6.6, 4.2, 25); w.after(0.7, () => { if (p.alive && s.mode !== 'turn') rollers(p, w, angleTo(p, w.playerPos) + 0.2, 4, 0.4, 6.6, 4.2, 25); }); mode(p, 'idle', 1.7); } return;
    }
    case 'reel': s.shiver = 0.1; if (s.t <= 0) mode(p, 'idle', 0.5); return;
    case 'choke': if (s.t <= 0) { close(p, w); mode(p, 'idle', 0.9); } return;
    default: s.stung = false; if (s.t <= 0 && was <= 0 && !s.open && !s.bud && !(s.arms as Arm[]).some((m) => m.m && m.m !== 'back' && m.m !== 'down') && w.mayAttack(p, 'shoot')) next(p, w);
  }
}

export const BOSS: FungusDef = {
  id: 'fun_boss', name: 'The Landlord', value: 20000, hp: HP, material: 'fungus', mass: 9000, model, parts: PARTS,
  bot: { weight: 30, r: 3, h: 13, speed: 0, turn: 0.8, eye: [0, 6.5, 3], boss: 'THE LANDLORD', big: true, rooted: true, stagger: Infinity, knock: 0 }, colliders: [{ k: 'cyl', r: 2.6, h: 0.9, p: [0, 0.35, 0] }],
  onSpawn(p, w) { enlist(p, w); p.state.was = Object.fromEntries([...SOFT].map((n) => [n, node(p, n)])); Object.assign(p.state, { stage: 0, brace: 0, step: 0, open: '', openT: 0, soon: '', bud: '', win: 0, drip: 0, rolling: [], marks: new Marks(w), arms: [0, 1].map(() => ({ m: '', t: 0, a: 0, base: V(0, 0, 0), hold: 1, sweep: false, hit: false, dir: 1, up: 0, lie: 0 })) }); mode(p, 'idle', 1.2); for (const n of ['arm0', 'arm1', 'cracks']) { const o = node(p, n); if (o) o.visible = false; } for (const n of KNOTS) node(p, n)?.scale.setScalar(0.55); },
  /** Walls take a scratch a second between them, whoever is shooting, and somebody who empties something enormous into them only makes him squint: he opens half way and most of it bounces. Soft spots take what you put in, less and less of it as the window fills up. */
  onHit(p, h, w) {
    const s = p.state; if (h.source === 'script') return; if (h.source === 'impact' || s.mode === 'turn') { h.damage = 0; h.part = undefined; return; }
    if (h.source === 'blast' && !h.part) for (const n of [showing(p), ...KNOTS]) if (n && p.parts[n]?.alive && !p.parts[n]!.shut && h.point.distanceTo(tip(p, n)) < 2.6) { h.part = n; break; } // close enough for a rocket
    const z = h.part ? p.parts[h.part] : undefined; if (h.part && SOFT.has(h.part) && z?.alive) {
      if (z.shut) { if (!s.open) s.brace = Math.min(1, s.brace + Math.min(0.4, h.damage * 0.0008)); return; } const knot = h.part.startsWith('knot'); s.hurtT = 0.12; if (knot) h.damage = Math.min(160, h.damage * 1.7); else { const most = room(s.brace); h.damage = Math.max(0, Math.min(most * 0.45, most - s.win, h.damage * 2.3 * (1 - (0.75 * s.win) / most) * (1 - 0.6 * s.brace))); s.win += h.damage; if (s.mode === 'inhale') s.chok += h.damage; }
    } else { if (!s.open && h.source !== 'blast') s.brace = Math.min(1, s.brace + Math.min(0.4, h.damage * 0.0008)); h.damage = Math.min(h.damage * 0.05, s.drip ?? 0); s.drip -= h.damage; }
    if (s.stage < 2) h.damage = Math.max(0, Math.min(h.damage, p.hp - FLOORS[s.stage as 0 | 1])); void w;
  },
  onPart(p, part, _h, w) { (p.state.was[part] as THREE.Object3D | undefined)?.traverse((o) => { const m = o as THREE.Mesh; if (m.material === FUSED) m.material = FUSED_DEAD; }); /* off the wall, out of current: only what is still on him glows */ const at = tip(p, part.startsWith('knot') ? `fore${part.at(-1)}` : 'stem'); w.shake(0.5); w.audio.play('fun_hurt', { pos: p.center, gain: 1.2, pitch: 0.5 }); if (p.state.open === part) { p.state.open = ''; p.state.openT = 0; p.state.last = part; if (p.state.mode !== 'turn') mode(p, 'reel', 1.1); } if (part.startsWith('knot')) { const i = +part.at(-1)!, m = p.state.arms[i] as Arm, o = node(p, `fore${i}`); if (o?.parent) { w.debris(o, { vel: V(rand(-2, 2), 6, rand(-2, 2)), material: 'fungus', life: 6 }); w.fx.burst(at, 'goo', 24, 1.8); } m.m = 'back'; m.t = 0; } },
  onUpdate(p, dt, w) {
    const s = p.state; s.rolling = s.rolling.filter((r: { h: { move(q: THREE.Vector3): void; stop(): void; alive: boolean }; a: number; r: number; v: number; to: number }) => { r.r += r.v * dt; if (r.r > r.to) r.h.stop(); r.h.move(near(p, r.a, r.r, 0)); return r.h.alive; }); s.marks.update(dt); pose(p, dt, w); arms(p, dt, w); if (out(p)) return; brain(p, dt, w);
  },
  /** Last rites. He swells, every window goes, he folds down floor by floor, and then the cork comes out. */
  onDestroy(p, _h, w) {
    p.state.marks.clear(); for (const r of p.state.rolling) r.h.stop(); w.slowmo(1, 0.3); w.shake(1.4); const c = p.pos.clone(), y0 = p.bot!.yaw, spot = (h: number, a: number, r = 2) => V(c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r), list: [number, () => void][] = [[0, () => { w.audio.play('fun_roar', { pos: p.center, gain: 1.4, pitch: 0.55 }); w.audio.play('weak_kill', { gain: 0.9, pitch: 0.6 }); }]];
    for (let i = 0; i < 10; i++) list.push([0.2 + i * 0.14, () => { const q = spot(0.8 + i * 0.75, y0 + i * 2.1, 2.2); w.fx.burst(q, i % 2 ? 'goo' : 'spores', 26, 1.8); w.fx.burst(q, 'paper', 8, 1.4); w.audio.play('fun_burst', { pos: q, gain: 0.8, pitch: 0.7 + i * 0.07 }); w.shake(0.25); }]);
    list.push([1.75, () => { w.audio.play('fun_swell', { pos: c, gain: 1.4, pitch: 0.45 }); }], [2.45, () => { w.shake(1.6); w.audio.play('bot_stomp', { pos: c, gain: 1.2, pitch: 0.45 }); for (let k = 0; k < 14; k++) w.fx.burst(spot(-0.4, k * 0.449, 6), 'dust', 5, 2); }], [3.05, () => { w.audio.play('fun_talk', { pos: c, gain: 0.9, pitch: 1.9 }); }]); const at = cues(list);
    husk(p, w, 3.4, (o, t, dt) => {
      at(t); const g = (k: string) => o.getObjectByName(k), stem = g('stem'), cap = g('cap'), swell = smooth(clamp((t - 0.2) / 1.7)), fall = clamp((t - 2) / 0.45) ** 2, q = lerp(1 + swell * 0.1, 0.16, fall) + (t > 2.45 ? Math.exp(-(t - 2.45) * 5) * Math.sin((t - 2.45) * 22) * 0.08 : 0), fat = 1 + swell * 0.16 + fall * 0.35, j = (1 - fall) * (0.4 + swell) * 0.03;
      if (stem) { stem.scale.set(fat, q, fat); stem.rotation.set(Math.sin(t * 31) * j, 0, Math.cos(t * 27) * j); } if (cap) { cap.position.set(0, TOP * q + fall * 0.25, 0); const k = 1 + swell * 0.17 + Math.sin(t * 24) * 0.02 * swell + (t > 3.05 ? Math.sin((t - 3.05) * 40) * 0.05 : 0); cap.scale.set(k, k * (1 - 0.1 * swell), k); cap.rotation.set(Math.sin(t * 19) * j * 1.5 + 0.06, 0, Math.cos(t * 23) * j * 1.5); }
      for (const n of [0, 1]) { const d = g(`door${n}`); if (d) d.rotation.y = (n ? 1 : -1) * 1.5 * clamp(t * 4); const a = g(`arm${n}`); if (a?.visible) a.position.y -= dt * 5; } const e = g('heart'); if (e) e.scale.setScalar(1 + swell * 0.35 + Math.sin(t * 30) * 0.08);
    }, (o) => {
      const cap = o.getObjectByName('cap'), m = c.clone().setY(c.y + 1.6); w.explode(m, { style: 'spore', radius: 9, damage: 900, force: 15 }); w.shake(2); w.audio.play('boom_huge', { pos: m, gain: 1 }); w.audio.play('fun_burst', { pos: m, gain: 1.4, pitch: 0.4 }); for (let k = 0; k < 12; k++) { w.fx.burst(spot(0.4, k * 0.52, 3), 'soil', 10, 3); w.fx.burst(spot(1, k * 0.52, 2), 'goo', 12, 3); }
      if (cap) { let t = 0, n = 0; w.debris(cap, { vel: V(rand(-0.6, 0.6), 15.5, rand(-0.6, 0.6)), spin: V(0.5, 8, 0.4), material: 'fungus', life: 9, onUpdate: (q, dt) => { t += dt; if (t < 1.15 && t > n * 0.05) { n++; w.fx.burst(q.position, n % 3 ? 'spores' : 'goo', 7, 1.2); } if (t >= 1.15 && q.visible) { q.visible = false; sky(w, q.position.clone()); } } }); } // straight up. It has a very good view from there, briefly
      for (const n of ['fore0', 'fore1', 'skirt', 'sign']) { const x = o.getObjectByName(n); if (x?.parent && x.visible) w.debris(x, { vel: V(rand(-5, 5), rand(8, 13), rand(-5, 5)), spin: V(rand(-5, 5), rand(-5, 5), rand(-5, 5)), material: n === 'sign' ? 'wood' : 'fungus', life: 8 }); }
    }); return true;
  },
};
/** The deposit, returned in full. */
function sky(w: WorldApi, at: THREE.Vector3) {
  w.fx.explosion(at, 'firework', 9); w.fx.explosion(at, 'spore', 9); w.audio.play('boom_huge', { gain: 0.8, pitch: 1.3 }); w.fx.light(at, 0xffb52e, 30, 60, 0.5); w.shake(0.8); for (const [k, n] of [['goo', 90], ['spores', 90], ['confetti', 90], ['cash', 70], ['paper', 70], ['coins', 60]] as const) w.fx.burst(at, k, n, 4); for (let i = 0; i < 6; i++) w.after(0.15 + i * 0.13, () => w.launch('firework', at.clone(), V(rand(-14, 14), rand(-4, 9), rand(-14, 14)))); for (let i = 0; i < 5; i++) w.after(0.5 + i * 0.3, () => w.fx.burst(at.clone().add(V(rand(-9, 9), -8, rand(-9, 9))), i % 2 ? 'cash' : 'paper', 24, 1.2));
}
