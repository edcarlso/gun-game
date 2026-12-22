import * as THREE from 'three';
import type { ColliderSpec, HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import type { PropId } from '../../core/catalog';
import { clamp, ease, lerp, rand } from '../../core/math';
import type { Surf } from '../../core/sculpt';
import { allow, boom, brag, char, doom, every, sc, smoulder, thrust, ticking, toss, v3, world } from '../boom/kit';
import { detach, smash, spun, streak, upright } from '../smash/util';
import { ARENA, burstBig, chainPop, drive, isSoft, letGo, limp, pivot, popFx, popNear, reach, type Cluster } from './balloon-fx';
import { ARCH_LEG, ARCH_R, BALL, basketOnly, BRIGHT, blimp, bunch, arch, castle, clusterOf, DOGS, dog, FOIL, GAS, GIANTS, giant, GOO, hex, hotAir, inflator, keep, letter, LETTERS, NOZZLE, popperBox, press, puddle, RAM, skin, staticBall, tank, vat, waterCrate } from './balloon-models';

const cy = (r: number, h: number, y = h / 2): ColliderSpec => ({ k: 'cyl', r, h, p: [0, y, 0] }), box = (x: number, y: number, z: number, px: number, py: number, pz: number): ColliderSpec => ({ k: 'box', half: [x, y, z], p: [px, py, pz] });
const X1 = v3(1), Y1 = v3(0, 1), Z1 = v3(0, 0, 1), PARTY = BRIGHT.map(hex), YEL: Surf = ['paint', '#ffc526'];
/** Rubber takes a bullet personally. */
const yelp = (p: Prop, h: HitInfo, w: WorldApi, pitch: number) => { if (h.source !== 'bullet') return; w.audio.play('squeak', { pos: h.point, pitch: pitch * rand(0.9, 1.15), gain: 0.8 }); w.fx.jet(h.point, h.normal, 'gas', 0.5); };

// ───────── clusters ─────────
function burstCluster(p: Prop, h: HitInfo, w: WorldApi, b: Cluster, gap: number, back = false, r = 1.5): true {
  const gen = reach(h), c = p.center.clone(); if (streak(w, 'bunch', 1.6) === 6) brag(w, c, 'POP QUIZ', 150);
  // Neighbours go while this one is still popping, so a chain reads as one long ripple.
  if (gen > 0) w.after(b.spots.length * gap * 0.55, () => popNear(w, c, r, gen - 1, 7));
  chainPop(p, w, b, gap, back); return true;
}
// ───────── loose skins ─────────
function zip(p: Prop, h: HitInfo, w: WorldApi, colors: number[], secs: number, nose: THREE.Vector3): true {
  const c = p.center.clone(), gen = reach(h), sz = p.size.clone(), o = skin(`dog:${p.variant}`); o.position.copy(p.pos); o.quaternion.copy(p.quat); o.scale.setScalar(p.scale); w.scene.add(o); w.audio.play('squeak', { pos: c, pitch: 1.5 });
  if (!letGo(w, o, c, h, { nose, r: Math.max(0.12, sz.length() * 0.3), secs, small: true, speed: 9, shrink: 0.35, pops: 0 })) { o.removeFromParent(); popFx(w, c, sz.length() * 0.35, colors[0]!); w.fx.shatter({ center: c, size: sz, material: 'rubber', colors, count: 7, power: 1.4 }); }
  if (gen > 0) popNear(w, c, 0.9, gen - 1, 5); return true;
}

// ───────── bottled gas ─────────
const HYDRO = 3, _a = v3(), _b = v3(), _up = v3();
function gasHit(p: Prop, h: HitInfo, w: WorldApi): boolean | void {
  if (p.state.doom !== undefined) return h.source === 'impact' || h.source === 'fire' || w.time - p.state.lit < 0.8; // let it get off the ground before the same burst finishes it
  if (h.source === 'script' || h.source === 'impact' || (h.source !== 'bullet' && h.damage < 24)) return;
  const bad = p.variant === HYDRO; if (!allow(w, 'torpedo', 7, 2.5)) return; // too many in the air already: this one just bursts
  p.state.lit = w.time; p.state.doom = bad ? rand(1.1, 1.7) : rand(2.4, 3.4); p.state.ex = v3(rand(-0.12, 0.12), 1, rand(-0.12, 0.12)).normalize(); p.state.wob = rand(0.02, 0.05) * (Math.random() < 0.5 ? -1 : 1);
  // Knock it off its feet, or it would only try to drill through the floor.
  const m = p.def.mass, d = v3(h.dir.x + rand(-0.4, 0.4), 0, h.dir.z + rand(-0.4, 0.4)).normalize(); w.push(p, d.multiplyScalar(m * 2.4).setY(m * 3.2), world(p, 0, 1.15, 0));
  w.audio.play('clank', { pos: p.center, pitch: 1.3 }); w.audio.play('hiss', { pos: p.center, pitch: bad ? 0.8 : 1.6 });
  // The flame that comes out of a hydrogen bottle is pointed at the next hydrogen bottle.
  if (bad) { const c = p.center.clone(); w.after(rand(0.22, 0.4), () => { for (const q of w.near(c, 0.75)) if (q !== p && q.def === p.def && q.variant === HYDRO && q.state.doom === undefined) w.damage(q, { damage: 25, source: 'chain', impulse: 0, dir: q.center.clone().sub(c).normalize() }); }); }
  return true;
}
function gasFly(p: Prop, dt: number, w: WorldApi) {
  if (!ticking(p, dt, w)) return;
  const s = p.state, bad = p.variant === HYDRO, e = thrust(p, dt, w, s.ex, 44, 13, s.wob);
  // Standing on its base it would drill into the floor: haul the nose up and over until it points somewhere interesting.
  if (p.center.y < 1.7 && e.y > -0.35) { _up.set(0, p.def.mass * Math.min(dt, 0.033) * 78, 0); w.push(p, _up, world(p, 0.05, 0.05, 0.03, _b)); }
  // A slow-moving leash: it may cross the whole hall, just not all at once.
  if (s.home) { s.home.lerp(p.pos, Math.min(1, dt * 1.6)); s.home.x = clamp(s.home.x, -ARENA.x + 4, ARENA.x - 4); s.home.z = clamp(s.home.z, ARENA.z0 + 4, ARENA.z1 - 4); }
  if (every(p, 'a', 0.045, dt)) { const at = world(p, 0, 1.28, 0); if (bad) w.fx.flame(at, v3(e.x * 8, e.y * 8, e.z * 8), 0.45); else w.fx.smoke(at, v3(e.x * 7, e.y * 7, e.z * 7), 0.3, 0xffffff, 0.6); }
  if (every(p, 'b', 0.4, dt)) w.audio.play(bad ? 'hiss' : 'firework_whistle', { pos: p.center, gain: 0.6, pitch: bad ? 0.9 : rand(1.2, 1.7) });
  if (every(p, 'c', 0.12, dt)) popNear(w, p.center, 0.55, 0, 4, 0);
}
function gasDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = p.center.clone(), bad = p.variant === HYDRO; if (p.state.doom > 0 && h.source === 'bullet' && p.pos.y > 1) brag(w, c, 'SKEET', 150);
  if (bad) { boom(w, c, 3.6, 90, 11, 'fuel'); if (streak(w, 'hydro', 2.5) === 3) brag(w, c, 'SO THAT IS WHY WE USE HELIUM', 250); } else { boom(w, c, 2, 22, 7, 'small'); w.fx.smoke(c, v3(0, 1, 0), 0.9, 0xffffff, 1); }
  toss(p, w, `gas-${p.variant}`, () => tank(p.variant), { up: 7, out: 4, burnt: bad, trail: bad ? 'fire' : 'smoke', life: 6, mass: 14 }); w.audio.play('clank', { pos: c, pitch: 0.8 }); return true;
}

// ───────── inflator ─────────
function inflatorHit(p: Prop, h: HitInfo, w: WorldApi): boolean | void {
  if (h.source === 'script' || h.source === 'impact') return;
  if (p.state.doom !== undefined) { if (h.source === 'bullet') p.state.doom -= 0.25; return true; }
  if (h.damage < (h.source === 'bullet' ? 5 : 26)) return; const s = h.source === 'bullet' ? rand(2, 2.5) : rand(0.7, 1.6); p.state.doom = p.state.doomLen = s; p.state.from = p.state.k ?? 1; w.audio.play('hiss', { pos: p.center, pitch: 0.8 }); w.audio.play('hit_metal', { pos: h.point }); w.fx.burst(h.point, 'sparks', 8, 1); return true;
}
function inflatorRun(p: Prop, dt: number, w: WorldApi) {
  const b = spun(p, 'bal'), s = p.state; if (!b) return;
  if (s.doom === undefined) { const k = (s.k = 0.98 + 0.2 * Math.sin(w.time * 1.7 + p.uid)); b.scale.set(k, k * 1.04, k); return; }
  if (!ticking(p, dt, w)) return;
  const t = 1 - s.doom / s.doomLen, k = lerp(s.from, 4.5, t ** 1.5), j = Math.sin(w.time * 70) * 0.05 * t * k; b.scale.set(k + j, k * 1.02 - j, k + j);
  if (every(p, 'q', 0.26 - t * 0.17, dt)) { w.audio.play('squeak', { pos: p.center, pitch: 0.55 + t * 1.5, gain: 0.6 + t * 0.5 }); w.fx.smoke(world(p, 0, 1.6, 0), v3(rand(-1, 1), 0.6, rand(-1, 1)), 0.22, 0xffffff, 0.4); }
}
const bangAt = (p: Prop) => world(p, NOZZLE[0], NOZZLE[1] + (p.state.doom !== undefined ? 1 : 0.3), NOZZLE[2]);
function inflatorDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = bangAt(p); w.audio.play('pop', { pos: c, pitch: 0.4, gain: 1.4 }); boom(w, c, 3.6, 46, 11, 'confetti'); w.fx.shatter({ center: c, size: v3(1.7, 1.7, 1.7), material: 'rubber', colors: [[0xffd000, 0xff4fb0, 0x3fd06a][p.variant]!], count: 22, power: 2 });
  if (streak(w, 'inflator', 6) === 3) brag(w, c, 'PEER PRESSURE', 200);
  toss(p, w, 'inf-noz', () => sc().cyl(YEL, 0.1, 0.13, 0.5, { p: [0, 1.3, 0] }, 'y', 10).build(), { up: 13, out: 2, trail: 'smoke', life: 6, mass: 4 });
  return smash(p, h, w, { material: 'metal', colors: [[0xf0364c, 0x19b5a5, 0x8a4fe0][p.variant]!, 0xfff3dc, 0x33363f], count: 16, power: 1.4 });
}

// ───────── goo ─────────
const pools: (THREE.Object3D | undefined)[] = [];
function vatDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = p.center.clone(), col = hex(GOO[p.variant]!), src = (pools[p.variant] ??= puddle(p.variant)), m = src.clone(true); m.position.copy(p.pos).setY(p.pos.y + 0.014 + p.variant * 0.002); m.rotation.y = rand(6); m.scale.set(0.3, 1, 0.3); w.scene.add(m);
  drive(w, (_dt, t) => { const k = 0.4 + 2.3 * ease.outCubic(clamp(t / 1.1)); m.scale.set(k, 1, k); return t < 1.1; });
  for (let i = 0; i < 4; i++) w.after(i * 0.06, () => w.fx.burst(c.clone().add(v3(rand(-0.6, 0.6), 0.5 + i * 0.2, rand(-0.6, 0.6))), 'paint', 26, 1.9));
  w.fx.shatter({ center: c, size: v3(1.5, 1, 1.5), material: 'rubber', colors: [col], count: 34, power: 2.2 }); w.audio.play('splash', { pos: c, gain: 1.3, pitch: 0.6 }); w.audio.play('splash', { pos: c, gain: 0.9, pitch: 0.9, delay: 0.12 }); w.audio.play('break_rubber', { pos: c, pitch: 0.6 }); w.shake(0.35);
  for (const q of w.near(c, 3)) if (q !== p) w.after(0.05 + q.center.distanceTo(c) * 0.04, () => { if (!q.alive) return; const d = q.center.clone().sub(c).setY(0).normalize(); w.push(q, d.clone().multiplyScalar(4).setY(3).multiplyScalar(Math.min(q.def.mass, 60))); w.damage(q, { damage: 22, source: 'chain', impulse: 0, dir: d }); });
  brag(w, c, 'WET FLOOR', 80); toss(p, w, 'vat-lid', vatLid, { up: 11, out: 2, spin: 8, life: 7, mass: 20 }); return smash(p, h, w, { material: 'metal', colors: [0xb4bcc6, col, 0x33363f], count: 14, power: 1.3 });
}
const vatLid = () => sc().box(YEL, 2.1, 0.09, 0.2, { p: [0, 1.6, 0] }).cyl(['paint', '#19b5a5'], 0.16, 0.16, 0.36, { p: [0, 1.83, 0] }, 'y', 10).build();

// ───────── press ─────────
function pressRun(p: Prop, dt: number, w: WorldApi) {
  const r = spun(p, 'ram'), s = p.state; if (!r) return; const mad = s.doom !== undefined; if (mad && !ticking(p, dt, w)) return;
  const was = (s.ph ??= rand(1)) as number, ph = (s.ph = (was + dt * (mad ? 3 + 5 * (1 - s.doom / s.doomLen) : 0.3)) % 1), k = ph < 0.62 ? 0 : ph < 0.7 ? (ph - 0.62) / 0.08 : ph < 0.78 ? 1 : 1 - (ph - 0.78) / 0.22; r.position.y = lerp(RAM.top, RAM.low, k * k);
  if (was < 0.7 && ph >= 0.7) { w.audio.play(mad ? 'clank' : 'thud', { pos: p.center, gain: mad ? 1.1 : 0.45, pitch: mad ? rand(0.6, 0.9) : 0.8 }); if (mad) { const c = world(p, rand(-0.5, 0.5), 0.95, 0.3); w.shake(0.16); popFx(w, c, 0.2, PARTY[Math.floor(rand(7))]!); w.fx.burst(c, 'sparks', 10, 1.2); w.fx.smoke(c, v3(0, 1.4, 0.6), 0.4, 0xffffff, 0.7); } }
}
function pressDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = p.center.clone(); boom(w, c, 3.6, 100, 11, 'small'); for (let i = 0; i < 4; i++) w.after(i * 0.07, () => w.fx.explosion(c.clone().add(v3(rand(-0.8, 0.8), rand(1.2), rand(-0.4, 0.4))), i % 2 ? 'electric' : 'confetti', 1.2));
  const o = detach(p, 'ram'); if (o) { w.debris(o, { vel: v3(rand(-1.5, 1.5), 12, rand(1, 3)), spin: v3(rand(-3, 3), rand(-3, 3), rand(-3, 3)), mass: 120, life: 9, trail: 'smoke' }); w.after(1.9, () => { w.audio.play('clank', { pos: p.pos, pitch: 0.5, gain: 1.2 }); w.shake(0.3); }); }
  brag(w, c, 'PRESSED FOR TIME', 120); return smash(p, h, w, { colors: [0x19b5a5, 0xf0364c, 0xb4bcc6, 0xffc526], count: 26, power: 1.7 });
}

// ───────── static ─────────
function zapAll(p: Prop, w: WorldApi, r: number, gen: number, max: number) {
  const c = world(p, BALL[0], BALL[1], BALL[2]), l = w.near(c, r).filter(isSoft).sort((a, b) => a.center.distanceToSquared(c) - b.center.distanceToSquared(c)).slice(0, max);
  l.forEach((q, i) => w.after(0.02 + q.center.distanceTo(c) * 0.075 + rand(0.05), () => {
    if (!q.alive) return; const to = q.center.clone(); let from = c;
    if (i < 22) { for (let k = 1; k <= 3; k++) { const n = c.clone().lerp(to, k / 3); if (k < 3) n.add(v3(rand(-0.4, 0.4), rand(-0.4, 0.4), rand(-0.4, 0.4))); w.fx.beam(from, n, 0xb9a4ff, 0.035, 0.16); from = n; } if (i % 4 === 0) w.audio.play('zap', { pos: to, pitch: rand(1, 1.6), gain: 0.5 }); }
    w.damage(q, { damage: 60, source: 'chain', impulse: gen, dir: to.clone().sub(c).normalize() });
  })); return l.length;
}
function ballIdle(p: Prop, dt: number, w: WorldApi) {
  if (!every(p, 'z', 0.7, dt)) return; const a = rand(6.283); world(p, BALL[0] + Math.sin(a) * 0.5, BALL[1] + 0.2, BALL[2] + Math.cos(a) * 0.5, _a); world(p, Math.sin(a) * 1.05, BALL[1] + rand(-0.5, 0.6), Math.cos(a) * 1.05, _b); w.fx.beam(_a, _b, 0xa58cff, 0.02, 0.09);
}

// ───────── bouncy castle ─────────
const riders = (p: Prop, w: WorldApi, up: number) => { for (const q of w.near(p.center, 2.6)) if (!q.def.fixed && q.def.mass < 90 && Math.abs(q.pos.x - p.pos.x) < 2.4) w.push(q, v3(rand(-0.6, 0.6), up * rand(0.8, 1.2), rand(-0.6, 0.6)).multiplyScalar(q.def.mass)); };
function castleHit(p: Prop, h: HitInfo, w: WorldApi) {
  yelp(p, h, w, 0.6); if (h.source === 'fire') return; const t = w.time; if (p.state.busy > t) return; p.state.busy = t + 0.55; riders(p, w, 5.5); w.audio.play('hit_rubber', { pos: h.point, pitch: 0.5 });
  const o = p.object; if (o) drive(w, (_d, s) => { const k = Math.sin(s * 22) * 0.06 * Math.exp(-s * 5); o.scale.set(p.scale * (1 + k * 0.6), p.scale * (1 - k), p.scale * (1 + k * 0.6)); if (p.alive && s < 0.7) return true; o.scale.setScalar(p.scale); return false; });
}
function castleDie(p: Prop, h: HitInfo, w: WorldApi): true {
  riders(p, w, 8); const o = detach(p), c = p.center.clone(), sd = Math.sign(h.dir.x || 1) * (Math.random() < 0.8 ? 1 : -1); if (!o) return true; w.scene.add(o); o.updateMatrix(); o.matrixAutoUpdate = false;
  const base = o.matrix.clone(), m = new THREE.Matrix4(), hiss = w.own(w.audio.loop('gas_leak', { pos: c, gain: 1, pitch: 0.7 })); let blow = 0;
  w.audio.play('pop', { pos: c, pitch: 0.4, gain: 1.3 }); w.audio.play('hit_rubber', { pos: c, pitch: 0.35, gain: 1.2 }); w.after(0.5, () => w.bonus(c, 'SHOES OFF', 250));
  drive(w, (dt, t) => {
    const k = clamp(t / 3.6), e = k * k * (3 - 2 * k), y = lerp(1, 0.045, e) * (1 + Math.sin(t * 19) * 0.05 * (1 - k)), sh = sd * Math.sin(k * 3.14 * 0.62) * 0.95 + Math.sin(t * 8) * 0.05 * (1 - k), wide = 1 + e * 0.12;
    m.set(wide, sh, 0, 0, 0, y, 0, 0.05 * e, 0, Math.sin(k * 3) * 0.25, wide, 0, 0, 0, 0, 1); o.matrix.multiplyMatrices(base, m); o.matrixWorldNeedsUpdate = true;
    if ((blow -= dt) < 0) { blow = rand(0.1, 0.22); w.audio.play('squeak', { pos: c, pitch: 0.3 + k * 0.35 + rand(0.1), gain: 0.9 * (1 - k * 0.5) }); w.fx.smoke(v3(c.x + rand(-2, 2), 0.4 + 1.6 * (1 - k), c.z + rand(1, 2)), v3(rand(-3, 3), 1, 3), 0.5, 0xffffff, 0.6); } hiss.set({ pitch: 0.7 + k * 0.8, gain: 1 - k * 0.7 });
    if (k < 1) return true; hiss.stop(); w.audio.play('party_horn', { pos: c, pitch: 0.42, gain: 0.8 }); return false;
  });
  return true;
}

// ───────── things that used to hang ─────────
const BIG: { nose: THREE.Vector3; voice?: 'quack' }[] = [{ nose: Z1, voice: 'quack' }, { nose: X1 }, { nose: Y1 }, { nose: Z1 }];
function giantDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const v = p.variant, c = p.center.clone(), sz = p.size.clone(), o = detach(p), n = streak(w, 'giant', 999);
  if (v === 0) w.audio.play('quack', { pos: c, pitch: 0.45, gain: 1.3 }); w.shake(0.2); w.bonus(c, ['SITTING DUCK', 'HOLE IN ONE', 'WE HAVE LIFT OFF', 'BAD DOG'][v]!, 150);
  if (!o || !letGo(w, o, c, h, { nose: BIG[v]!.nose, voice: BIG[v]!.voice, r: 1.15, secs: rand(4.2, 5.2), speed: 11, pops: 1, up: 0.5 })) { o?.removeFromParent(); burstBig(w, c, sz, GIANTS[v]!); popNear(w, c, 3, 1); }
  if (n === 5) w.after(1.2, () => w.bonus(c, 'PARADE CANCELLED', 600)); return true;
}
function hotAirDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = p.center.clone(), sz = p.size.clone(), o = detach(p); w.audio.play('whoosh', { pos: c, pitch: 0.5, gain: 1.3 }); w.bonus(c, 'WHAT GOES UP', 300);
  toss(p, w, 'ha-basket', basketOnly, { vel: v3(h.dir.x * 2, 1, h.dir.z * 2), spin: 1.5, mass: 60, life: 10 }); w.after(1, () => { w.audio.play('break_wood', { pos: c, pitch: 0.7 }); });
  if (o) { const cut = c.clone(); cut.y += p.scale * 0.8; if (letGo(w, o, cut, h, { nose: Y1, r: 1.7, secs: 6, speed: 9.5, up: 2.2, pops: 1, shrink: 0.36 })) return true; o.removeFromParent(); }
  burstBig(w, c, sz, [0xff3f52, 0xffc81f, 0x1fb0ff]); return true;
}
/** The sign on the side turns out to be optimistic. */
function blimpDie(p: Prop, h: HitInfo, w: WorldApi): true {
  const c = p.center.clone(), o = detach(p); if (!o) return true; const g = pivot(w, o, c), yaw = Math.atan2(X1.clone().applyQuaternion(p.quat).z, X1.clone().applyQuaternion(p.quat).x), y0 = g.rotation.y; let fire = 0, a = 0;
  const f = w.fx.fire(c, 2), hiss = w.own(w.audio.loop('gas_leak', { pos: c, gain: 1, pitch: 0.5 })); w.audio.play('whoosh', { pos: c, pitch: 0.4, gain: 1.3 }); w.fx.explosion(c, 'fuel', 2.5); w.audio.play('boom_big', { pos: c, pitch: 1.2 }); w.shake(0.4);
  drive(w, (dt, t) => {
    const k = clamp(t / 2.7); a += dt * (0.3 + k * 0.7); const v = 2 + k * 5; g.rotation.set(0, y0 - a, -0.5 * Math.min(1, t) - k * 0.15, 'YXZ'); g.position.x = clamp(g.position.x + Math.cos(yaw + a) * v * dt, -ARENA.x + 3, ARENA.x - 3); g.position.z = clamp(g.position.z + Math.sin(yaw + a) * v * dt, ARENA.z0 + 3, ARENA.z1 - 3); g.position.y = Math.max(1.1, lerp(c.y, 1.1, k * k)); g.scale.y = 1 - k * 0.3 + Math.sin(t * 30) * 0.03; f.move?.(g.position); hiss.set({ pos: g.position, pitch: 0.5 + k });
    if ((fire -= dt) < 0) { fire = 0.05; w.fx.flame(_a.copy(g.position).add(_b.set(rand(-1.5, 1.5), 0.6, rand(-1, 1))), _b.set(0, 2.5, 0), 0.8); if (k > 0.2) popNear(w, g.position, 2, 0, 3, 0); }
    if (k < 1) return true;
    f.stop(); hiss.stop(); const at = g.position.clone(); boom(w, at, 4.8, 120, 15, 'fuel'); w.bonus(at, 'OH, THE HUMIDITY', 800); smoulder(w, at, 5, 1.4); char(g); g.rotation.z = 0; limp(w, g, 0.1, 7); return false;
  });
  return true;
}

const letters = new WeakMap<WorldApi, number>();
const crateSplash = (p: Prop, h: HitInfo, w: WorldApi): true => {
  const c = p.center.clone(); w.fx.explosion(c, 'water', 1.7); for (let i = 0; i < 5; i++) w.after(0.1 + i * 0.13, () => { const at = c.clone().add(v3(rand(-1.5, 1.5), rand(-0.1, 0.8), rand(-1.5, 1.5))); w.fx.burst(at, 'water', 14, 1.1); w.audio.play('splash', { pos: at, gain: 0.5, pitch: rand(1.1, 1.6) }); w.audio.play('pop', { pos: at, gain: 0.5, pitch: rand(0.7, 1) }); });
  for (const q of w.near(c, 1.8)) if (q !== p && !q.def.fixed) w.push(q, q.center.clone().sub(c).setY(0.6).normalize().multiplyScalar(3.5 * Math.min(40, q.def.mass))); if (streak(w, 'water', 2) === 4) brag(w, c, 'KEPT DRY', 120); return smash(p, h, w, { material: 'wood', colors: [0xd9a566, 0xc08c4e], count: 9, bursts: [['water', 24]] });
};

type D = Omit<PropDef, 'id'> & { id: Extract<PropId, `balloon${string}` | 'helium_tank' | 'inflator' | 'latex_vat' | 'bouncy_castle' | 'hot_air_balloon' | 'blimp' | 'water_balloon_crate' | 'party_popper_box' | 'static_ball'> };
/** Things to wreck in the balloon level. Ids: the `balloon` line of VENUE_PROP_IDS in core/catalog.ts. */
const LIST: D[] = [
  { id: 'balloon_bunch', name: 'Bunch Of Balloons', value: 45, hp: 1, material: 'rubber', mass: 1, fixed: true, instanced: true, variants: 5, model: bunch, colliders: (v) => (v > 2 ? [box(0.72, 0.36, 0.72, 0, 0.46, 0)] : [{ k: 'ball', r: 0.52, p: [0, 1.92, 0] }, box(0.09, 0.12, 0.09, 0, 0.12, 0)]), onDestroy: (p, h, w) => burstCluster(p, h, w, clusterOf('balloon_bunch', p.variant), 0.042) },
  { id: 'balloon_arch', name: 'Arch Of Triumph', value: 180, hp: 1, material: 'rubber', mass: 5, fixed: true, instanced: true, variants: 3, model: arch, colliders: [box(0.34, 0.75, 0.32, -ARCH_R, 0.75, 0), box(0.34, 0.75, 0.32, ARCH_R, 0.75, 0), ...[-1, 0, 1].map((i): ColliderSpec => ({ k: 'box', half: [0.72, 0.32, 0.32], p: [Math.sin(i * 0.95) * ARCH_R, ARCH_LEG + 0.26 + Math.cos(i * 0.95) * ARCH_R, 0], rz: -i * 0.95 }))], onDestroy: (p, h, w) => { const side = h.point.clone().sub(p.pos).applyQuaternion(p.quat.clone().invert()).x > 0; w.after(1.3, () => brag(w, p.center, 'ARCH ENEMY', 80)); return burstCluster(p, h, w, clusterOf('balloon_arch', p.variant), 0.026, side, 2.4); } },
  { id: 'balloon_letter', name: 'Foil Letter', value: 60, hp: 1, material: 'plastic', mass: 0.4, fixed: true, instanced: true, variants: LETTERS.length, model: (v) => keep(`letter:${v}`, letter(v)), colliders: [box(0.36, 0.54, 0.12, 0, 0.55, 0)], onDestroy: (p, h, w) => {
    const n = (letters.get(w) ?? 0) + 1; letters.set(w, n); if (n === 8) w.bonus(p.center, 'IT DID SAY NOT TO', 400); const v = p.variant, c = p.center.clone(), g = skin(`letter:${v}`); g.position.copy(p.pos); g.quaternion.copy(p.quat); g.scale.setScalar(p.scale); w.scene.add(g);
    w.audio.play('hit_paper', { pos: c, pitch: 1.4 }); popFx(w, c, 0.2, hex(FOIL[v]!), 1.1); if (!letGo(w, g, c, h, { nose: Y1, r: 0.3, secs: rand(1.4, 2.4), small: true, speed: 9, shrink: 0.4, pops: 0 })) { g.removeFromParent(); w.fx.shatter({ center: c, size: p.size.clone(), material: 'plastic', colors: [hex(FOIL[v]!)], count: 8, power: 1.5 }); } const gen = reach(h); if (gen > 0) popNear(w, c, 0.7, gen - 1, 3); return true; } },
  { id: 'balloon_dog', name: 'Balloon Dog', value: 30, hp: 1, material: 'rubber', mass: 0.5, variants: 4, instanced: true, model: (v) => keep(`dog:${v}`, dog(['ceramic', DOGS[v]!]).build()), colliders: [box(0.1, 0.17, 0.2, 0, 0.17, -0.02), box(0.075, 0.15, 0.14, 0, 0.48, 0.23)], onDestroy: (p, h, w) => zip(p, h, w, [hex(DOGS[p.variant]!)], rand(1.2, 2), Z1) },
  { id: 'balloon_giant', name: 'Parade Balloon', value: 900, hp: 60, material: 'rubber', mass: 30, hang: 0.5, variants: 4, model: giant, colliders: (v) => [[box(0.8, 0.68, 1.05, 0, 0.8, -0.1), box(0.6, 0.58, 0.62, 0, 1.98, 0.66)], [box(1.28, 0.5, 0.4, 0, 0.55, 0), box(1.28, 0.5, 0.4, 0, 2.18, 0), box(0.42, 0.4, 0.4, -0.88, 1.36, 0), box(0.42, 0.4, 0.4, 0.88, 1.36, 0)], [cy(0.68, 2.3, 1.75), box(0.7, 0.35, 0.7, 0, 0.5, 0)], [box(0.44, 0.75, 0.9, 0, 0.75, -0.1), box(0.33, 0.66, 0.6, 0, 2.1, 1)]][v]!, onHit: (p, h, w) => { yelp(p, h, w, p.variant ? 0.6 : 0.5); if (!p.variant && h.source === 'bullet') w.audio.play('quack', { pos: p.center, pitch: 0.55, gain: 0.8 }); }, onDestroy: giantDie },
  { id: 'helium_tank', name: 'Cannot Explode', value: 90, hp: 40, material: 'metal', mass: 26, instanced: true, variants: GAS.length, model: tank, colliders: [...upright(0.13, 1.28, 0.1)], onHit: gasHit, onUpdate: gasFly, onDestroy: gasDie },
  { id: 'inflator', name: 'The Over-Inflator', value: 380, hp: 60, material: 'metal', mass: 160, fixed: true, variants: 3, model: inflator, colliders: [box(0.53, 0.5, 0.42, 0, 0.5, 0), box(0.2, 0.4, 0.2, 0, 1.35, 0.05), { k: 'ball', r: 0.24, p: [NOZZLE[0], NOZZLE[1] + 0.3, NOZZLE[2]] }], onHit: inflatorHit, onUpdate: inflatorRun, onDestroy: inflatorDie },
  { id: 'latex_vat', name: 'Vat Of Pre-Balloon', value: 650, hp: 130, material: 'metal', mass: 900, fixed: true, variants: 3, model: vat, colliders: [cy(0.98, 1.5), box(1.05, 0.2, 0.17, 0, 1.75, 0)], onHit: (p, h, w) => { if (h.source !== 'bullet') return; w.fx.burst(h.point, 'paint', 12, 1.2, h.normal); w.audio.play('splash', { pos: h.point, gain: 0.5, pitch: 0.8 }); }, onDestroy: vatDie },
  { id: 'bouncy_castle', name: 'Fort Wobbly', value: 1800, hp: 380, material: 'rubber', mass: 300, fixed: true, model: castle, colliders: [box(2.1, 0.27, 1.9, 0, 0.27, 0), box(1.75, 1.0, 0.26, 0, 1.3, -1.62), box(0.25, 0.7, 1.4, -1.84, 1.0, 0), box(0.25, 0.7, 1.4, 1.84, 1.0, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.45, 1.8, 0.45, x * 1.98, 1.8, z * 1.78))), box(1.5, 0.24, 0.2, 0, 3.0, 1.78), box(0.95, 0.14, 0.3, 0, 0.14, 2.16)], onHit: castleHit, onDestroy: castleDie },
  { id: 'hot_air_balloon', name: 'Tasteful Company Transport', value: 2200, hp: 160, material: 'fabric', mass: 120, hang: 0.25, model: hotAir, colliders: [{ k: 'ball', r: 1.72, p: [0, 3.5, 0] }, box(0.44, 0.34, 0.44, 0, 0.34, 0), box(0.6, 0.5, 0.6, 0, 1.8, 0)], onHit: (p, h, w) => yelp(p, h, w, 0.45), onDestroy: hotAirDie },
  { id: 'blimp', name: 'The Goodish Blimp', value: 2600, hp: 220, material: 'fabric', mass: 200, hang: 0.45, model: blimp, colliders: [{ k: 'cyl', r: 0.95, h: 4.6, p: [0.1, 1.75, 0], axis: 'x' }, box(0.75, 0.24, 0.34, 0.2, 0.42, 0), box(0.4, 0.9, 0.9, -2.5, 1.75, 0)], onHit: (p, h, w) => yelp(p, h, w, 0.4), onDestroy: blimpDie },
  { id: 'water_balloon_crate', name: 'Water Balloons (Dry Goods)', value: 40, hp: 24, material: 'wood', mass: 14, instanced: true, model: waterCrate, colliders: [box(0.34, 0.15, 0.24, 0, 0.15, 0)], onDestroy: crateSplash },
  { id: 'party_popper_box', name: 'Party Poppers, Bulk', value: 65, hp: 34, material: 'paper', mass: 9, instanced: true, variants: 2, burns: true, model: popperBox, colliders: [box(0.26, 0.21, 0.2, 0, 0.21, 0)], explosive: { style: 'confetti', radius: 2.1, damage: 24, force: 8 }, shatter: { colors: [0x8a4fe0, 0xff5a3c, 0xffc526], count: 8, power: 1.5 }, onDestroy: (p, _h, w) => { w.audio.play('party_horn', { pos: p.center, pitch: rand(0.8, 1.3), gain: 0.7 }); for (let i = 0; i < 4; i++) w.after(0.05 + i * 0.09, () => { w.fx.burst(p.center, 'confetti', 14, 1.6); w.audio.play('pop', { pos: p.center, pitch: rand(0.8, 1.6), gain: 0.6 }); }); if (streak(w, 'popper', 1.5) === 5) brag(w, p.center, 'SURPRISE PARTY', 200); } },
  { id: 'static_ball', name: 'Hair Tester 9000', value: 550, hp: 38, material: 'metal', mass: 200, fixed: true, model: staticBall, colliders: [cy(0.66, 0.4), cy(0.2, 1.1, 0.9), { k: 'ball', r: 0.57, p: BALL }], onUpdate: ballIdle, onHit: (p, h, w) => { if (h.source !== 'bullet') return; w.audio.play('zap', { pos: h.point, pitch: 1.3 }); w.audio.play('bell', { pos: h.point, pitch: 1.4, gain: 0.5 }); if (h.damage < p.hp && allow(w, 'zapsome', 3, 0.5)) zapAll(p, w, 3.6, 0, 6); }, onDestroy: (p, h, w) => {
    const c = world(p, BALL[0], BALL[1], BALL[2]), n = zapAll(p, w, 8, 1, 32); w.fx.explosion(c, 'electric', 5); w.audio.play('zap', { pos: c, pitch: 0.6, gain: 1.4 }); w.audio.play('boom_big', { pos: c, pitch: 1.3 }); w.fx.light(c, 0xa58cff, 14, 18, 0.5); w.shake(0.5); if (n > 5) w.bonus(c, 'BAD HAIR DAY', 300);
    toss(p, w, 'st-ball', () => sc().sphere(['chrome', '#e4eaf4'], 0.54, { p: BALL }, 20).build(), { vel: v3(h.dir.x * 5, 7, h.dir.z * 5), collider: { k: 'ball', r: 0.54, p: BALL }, mass: 30, life: 9 }); return smash(p, h, w, { colors: [0x8a4fe0, 0xffc526, 0xe4eaf4], count: 16, power: 1.5, bursts: [['sparks', 40]] }); } },
  { id: 'balloon_press', name: 'The Balloon Press', value: 950, hp: 240, material: 'metal', mass: 1400, fixed: true, model: press, colliders: [box(0.96, 0.44, 0.62, 0, 0.44, 0), box(0.13, 1.1, 0.26, -0.82, 1.9, 0), box(0.13, 1.1, 0.26, 0.82, 1.9, 0), box(1.02, 0.3, 0.45, 0, 2.84, 0), box(0.62, 0.36, 0.42, 0, 2.05, 0)], onHit: (p, h, w) => { if (doom(p, h, h.source === 'blast' ? 0.9 : 1.9)) return true; if (h.source === 'bullet') w.fx.burst(h.point, 'sparks', 5, 0.8); }, onUpdate: pressRun, onDestroy: pressDie },
];
export const BALLOON: PropDef[] = LIST;
