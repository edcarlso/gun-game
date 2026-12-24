/** Christmas trees: every ball breaks by itself, the star comes off, and the whole thing burns like it has been waiting for it. */
import * as THREE from 'three';
import type { FxHandle, HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import type { PropId } from '../../core/catalog';
import { clamp, makeRng, rand } from '../../core/math';
import { whiteUv } from '../smash/atlas';
import { at, chance, local, pick } from '../smash/util';
import { TREES, treeShape, useWhite, type Spot, type TreeShape, type TreeSpec } from './fir';
import { ghost, groveOf, matrixOf, nearest, starPiece, type Grove, type Herd, type Item } from './grove';

useWhite(whiteUv);
const WARM = 0xffb04a, PALETTES = [
  { balls: [0xd4151f, 0xd4151f, 0xffb52a, 0xb00d18], lamps: [WARM] },
  { balls: [0x1f58d8, 0xffb52a, 0xc9d6e6, 0xd4151f, 0x1f58d8], lamps: [0x9fd0ff, 0xcfe6ff] },
  { balls: [0xe0168a, 0x12b8a8, 0xff7a1a, 0x8a35e0, 0xffd02a], lamps: [0xff3020, 0x30ff50, 0x3a70ff, 0xffc020, 0xff40c0] },
  { balls: [0xd4151f, 0x118a3a, 0xffb52a, 0xe8e8ee, 0x1f58d8], lamps: [0xff3020, 0x30ff50, 0x3a70ff, 0xffc020] },
].map((p) => ({ hex: p.balls, balls: p.balls.map((h) => new THREE.Color(h)), lamps: p.lamps.map((h) => new THREE.Color(h)) }));
/** For whoever leaves not one ball on it. */ const BARE = ['TREE UNDRESSED', 'NOT A BALL LEFT', 'MINIMALIST TREE', 'IT WAS TOO MUCH ANYWAY'], BURNT = ['IT WAS DRY ANYWAY', 'SMELLS LIKE CHRISTMAS', 'CANDLES WERE A MISTAKE'];

interface Flame { fx: FxHandle; k: number; a: number; at: THREE.Vector3 }
interface Tree extends Item { s: TreeShape; t: TreeSpec; g: Grove; hue: (typeof PALETTES)[number]; body: Herd; slot: number; ball: number; lamp: number; star: number; /** Whole balls, whole lamps. */ up: Uint8Array; lit: Uint8Array; left: number; shot: number; /** Balls that have just lost a neighbour. */ sway: Uint8Array; /** A robot lit it: nobody is paid. */ foe: boolean; m: THREE.Matrix4; /** Shiver. */ wob: number; ax: THREE.Vector3; w: WorldApi; fire: { t: number; lv: number; flames: Flame[]; crack: number } | null; bare: boolean; age: number }
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Matrix4();
const treeOf = (p: Prop) => p.state.tree as Tree | undefined;
/** How many flames there are to go round, over all burning trees. */ const FLAMES = 14, burning = new WeakMap<WorldApi, { n: number }>(), pool = (w: WorldApi) => { let b = burning.get(w); if (!b) burning.set(w, (b = { n: 0 })); return b; };

const place = (T: Tree, moved = true) => {
  T.body.set(T.slot, T.m); const k = T.p.scale; if (!moved) return;
  const t = T.w.time * 15, far = Math.min(1, T.wob * 2.5) * 1.1; T.s.balls.forEach((b, i) => { if (!T.up[i]) return; _v.copy(b.p); if (T.sway[i]) { _v.x += Math.sin(t + i) * b.r * far; _v.z += Math.cos(t * 0.9 + i) * b.r * far; } T.g.balls.spot(T.ball + i, _v.applyMatrix4(T.m), b.r * k); }); T.s.lamps.forEach((b, i) => { if (T.lit[i]) T.g.lamps.spot(T.lamp + i, _v.copy(b.p).applyMatrix4(T.m), b.r * k); });
  if (T.star >= 0) T.g.stars.set(T.star, _s.copy(T.m).multiply(_m.makeTranslation(T.s.star.p.x, T.s.star.p.y, T.s.star.p.z)).multiply(_m.makeScale(T.t.star, T.t.star, T.t.star)));
};
/** One ball, gone. `loud` false: colour and glitter, but somebody else is making the noise. */
function pop(T: Tree, i: number, loud = true, dir?: THREE.Vector3) {
  if (!T.up[i]) return false; T.up[i] = 0; T.left--; T.g.balls.hide(T.ball + i); const b = T.s.balls[i]!, k = T.p.scale, r = b.r * k, c = b.p.clone().applyMatrix4(T.m), hex = T.hue.hex[i % T.hue.hex.length]!;
  // Coloured shards one can see from over there, a glint, and glitter coming down. No dust: it is glass.
  const o = { center: c, size: new THREE.Vector3(r * 3.7, r * 3.7, r * 3.7), from: dir ? c.clone().addScaledVector(dir, -r * 2) : undefined, power: 0.8 }; T.w.fx.shatter({ ...o, material: 'plastic', colors: [hex, hex, 0xf4f4f8], count: loud ? 8 : 4 }); if (loud) T.w.fx.shatter({ ...o, material: 'glass', colors: [hex], count: 3 });
  T.s.balls.forEach((q, j) => { if (T.up[j] && q.p.distanceToSquared(b.p) < (0.42 * T.t.r) ** 2) T.sway[j] = 1; });
  if (loud) T.w.audio.play('bauble', { pos: c, pitch: clamp(1.28 - r * 4.5, 0.75, 1.3) * rand(0.92, 1.1), gain: 0.75 }); return true;
}
function dark(T: Tree, i: number, loud: boolean) { if (!T.lit[i]) return; T.lit[i] = 0; T.g.lamps.hide(T.lamp + i); if (!loud) return; const c = T.s.lamps[i]!.p.clone().applyMatrix4(T.m); T.w.fx.burst(c, 'sparks', 5, 0.6); T.w.audio.play('bulb_out', { pos: c, gain: 0.5, pitch: rand(0.85, 1.2) }); }
function starOff(T: Tree, vel: THREE.Vector3, paid: boolean) {
  if (T.star < 0) return; T.g.stars.give(T.star, 1); T.star = -1; const o = starPiece(), k = T.t.star * T.p.scale; o.position.copy(T.s.star.p).applyMatrix4(T.m); o.quaternion.copy(T.p.quat); o.scale.setScalar(k); T.w.scene.add(o);
  T.w.debris(o, { vel, spin: new THREE.Vector3(rand(-4, 4), rand(-14, 14), rand(-9, 9)), mass: 0.4, life: 9 }); T.w.fx.burst(o.position, 'sparks', 8, 0.9); T.w.audio.play('ding', { pos: o.position, gain: 0.8, pitch: rand(1, 1.2) }); if (paid) T.w.bonus(o.position, 'STAR DEMOTED', T.t.key === 'l' ? 12 : 5);
}
/** Shot at, by somebody with eyes: whatever ball the bullet passes, not whatever the drum around the tree says. */
function pick1(T: Tree, h: HitInfo, slack: number): number {
  const o = local(T.p, h.point), d = h.dir.clone().applyQuaternion(T.p.quat.clone().invert()).normalize(); let best = -1, bd = Infinity;
  // A ball on the far side is behind a tree.
  T.s.balls.forEach((b, i) => { if (!T.up[i]) return; const thick = Math.hypot(b.p.x, b.p.z); if (thick > 0.3 * T.t.r && b.p.x * d.x + b.p.z * d.z > thick * 0.35) return; _v.copy(b.p).sub(o); const t = _v.dot(d); if (t < -0.25 * T.t.r) return; const miss = _v.addScaledVector(d, -t).length() - b.r; if (miss > slack / T.p.scale) return; const at = t + Math.max(0, miss) * 6; if (at < bd) { bd = at; best = i; } });
  return best;
}
/** Not hit, only closest: `n` of them round a point. */
const round = (T: Tree, o: THREE.Vector3, n: number) => T.s.balls.map((b, i) => [b.p.distanceTo(o), i] as const).filter(([, i]) => T.up[i]).sort((a, b) => a[0] - b[0]).slice(0, n);
const owed = (T: Tree, h: HitInfo, n: number) => { if (h.foe || !n) return; T.shot += n; const c = T.p.center; T.g.owe(c, n * T.t.pay); if (T.left === 0 && !T.bare && !T.fire && T.shot >= T.t.balls * 0.75) { T.bare = true; T.w.bonus(c.clone().setY(T.p.pos.y + T.t.h * T.p.scale), pick(BARE), { s: 12, m: 30, l: 80 }[T.t.key as 's']); T.w.audio.play('sleigh_bells', { pos: c, gain: 0.7 }); } };
function shiver(T: Tree, h: HitInfo, k: number) { T.ax.set(h.dir.z, 0, -h.dir.x).normalize(); T.wob = Math.min(1, T.wob + k); }

function onHit(p: Prop, h: HitInfo, w: WorldApi): boolean | void {
  const T = treeOf(p); if (!T || h.source === 'script') return; if (!p.burning) T.foe = !!h.foe;
  if (h.source === 'fire') { if (h.fuel && !T.fire) { h.damage = 0; return; } /* wet, or warming up: Fuel says when */ if (!h.fuel) w.ignite(p); h.damage = Math.min(h.damage, p.hp * 0.2); return; }
  if (h.source === 'blast') {
    const o = local(p, h.point), n = Math.min(T.left, Math.ceil(clamp(h.damage / 90, 0.06, 1) * T.t.balls)), near = round(T, o, n); let k = 0, got = 0;
    for (const [d, i] of near) w.after(0.01 + d * 0.03 + rand(0.03), () => { if (T.slot >= 0 && pop(T, i, k++ < 5, h.dir)) got++; }); w.after(0.4, () => owed(T, h, got)); /* two blasts at once find the same ball, and it is only broken once */
    shiver(T, h, 1); if (h.damage >= 25) { w.ignite(p); if (h.damage < p.def.hp * 1.6) { h.damage = Math.min(h.damage * 0.35, p.hp * 0.6); } if (o.y > T.t.h * 0.55) starOff(T, h.dir.clone().multiplyScalar(4).setY(6), !h.foe); } return;
  }
  if (h.incendiary) w.ignite(p); if (h.source === 'impact') { for (let i = 0, n = 0; i < T.up.length && n < 2 + h.damage; i++) if (T.up[i] && chance(0.3)) { pop(T, i, n < 3); n++; } return; }
  // Pellets of one shell find a ball each, and are not asked to be as exact about it.
  const same = p.state.tick === w.time; p.state.tick = w.time; p.state.many = same ? (p.state.many as number) + 1 : 1; const y = local(p, h.point), s = T.s.star; _v.copy(s.p).sub(y);
  if (T.star >= 0 && y.y > T.t.h - 0.02 && _v.length() < s.r * 1.8) { starOff(T, h.dir.clone().multiplyScalar(rand(3, 5)).setY(rand(4, 6)), !h.foe); return true; }
  shiver(T, h, clamp(h.damage / 90, 0.2, 0.6));
  // What he aims at, or else what the bullet very nearly hit, or else what the shaking brings down. The big ones take the neighbours along.
  let i = pick1(T, h, same ? 0.09 + T.t.ball * 2.4 : 0.022 + T.t.ball * 0.35); if (i < 0) i = pick1(T, h, T.t.r * 0.2 + T.t.ball); if (i < 0 && chance(0.4)) i = round(T, y, 1)[0]?.[1] ?? -1;
  if (i >= 0) { const loud = (p.state.many as number) < 5; let n = 0; for (const [, j] of round(T, T.s.balls[i]!.p, 1 + Math.min(7, Math.floor(h.damage / 110)))) if (pop(T, j, loud && n < 3, h.dir)) n++; owed(T, h, n); return true; }
  if (chance(0.5)) w.fx.burst(h.point, 'needles', 6, 0.7); for (let k = 0, n = 0; k < T.lit.length && n < 1; k++) if (T.lit[k] && T.s.lamps[k]!.p.distanceTo(y) < T.t.r * 0.11) { dark(T, k, true); n++; } h.damage *= 0.3;
  // Lead does not light a tree that still has its glass on: first the balls, then the fire. Tracers, bangs and flames do not wait.
  if (!h.incendiary && !p.burning && T.left > T.t.balls * 0.25) h.damage = Math.min(h.damage, Math.max(0, p.hp - p.def.hp * 0.5));
}

function burn(p: Prop, T: Tree, dt: number, w: WorldApi) {
  const L = { s: 3.4, m: 5.4, l: 8 }[T.t.key as 's'], b = pool(w), span = T.t.h - T.t.y0;
  if (!T.fire) { T.fire = { t: 0, lv: 0, flames: [], crack: 0 }; const q = p as Prop & { fire?: FxHandle | null }; q.fire?.stop(); q.fire = null; /* it climbs, that one sits */ w.audio.play('fir_blaze', { pos: p.center, pitch: { s: 1.3, m: 1, l: 0.8 }[T.t.key as 's'], gain: 1 }); }
  const F = T.fire; F.t += dt; p.hp = Math.max(p.hp, p.def.hp * 0.5); const u = F.t / L, was = F.lv; F.lv = clamp(u ** 1.35 * 0.96 + 0.04); if (F.lv !== was) T.body.tint(T.slot, F.lv, p.state.snow ?? 0, 0); const front = F.lv * 1.3 - 0.06, k = p.scale;
  // Flames on the line where green turns black, a few more hanging back.
  const want = u < 1 ? { s: 1, m: 3, l: 5 }[T.t.key as 's'] : 0; while (F.flames.length < Math.min(want, 1 + Math.floor(u * 9)) && b.n < FLAMES) { const j = F.flames.length, f: Flame = { k: j, a: j * 2.4 + rand(1), at: new THREE.Vector3(), fx: null as unknown as FxHandle }; seat(T, f, front); f.fx = w.fx.fire(f.at, clamp(T.t.r * k * { s: 1.2, m: 0.85, l: 0.72 }[T.t.key as 's'], 0.2, 1.6)); F.flames.push(f); b.n++; }
  for (const f of F.flames) { f.a += dt * 0.7; seat(T, f, front); f.fx.move?.(f.at); }
  T.s.balls.forEach((s, i) => { if (T.up[i] && front > s.h + 0.02 + ((i * 37) % 17) * 0.006) pop(T, i, i % 3 !== 0 || T.t.key === 's'); });
  T.s.lamps.forEach((s, i) => { if (T.lit[i] && front > s.h - 0.01 + ((i * 53) % 19) * 0.004) dark(T, i, i % (T.t.key === 'l' ? 6 : 3) === 0); }); if (front > 1.02 && T.star >= 0) starOff(T, new THREE.Vector3(rand(-1, 1), 1.5, rand(-1, 1)), false);
  if ((F.crack -= dt) <= 0) {
    F.crack = rand(0.16, 0.34); const a = rand(6.28), y = T.t.y0 + clamp(front) * span; _v.set(Math.cos(a) * T.t.r * 0.4 * (1 - clamp(front) * 0.8), y, Math.sin(a) * T.t.r * 0.4 * (1 - clamp(front) * 0.8)).applyMatrix4(T.m);
    if (u < 1.1) { w.fx.burst(_v, 'embers', T.t.key === 's' ? 3 : 6, 0.9, UP); if (chance(0.55)) w.audio.play('fir_crackle', { pos: _v, gain: 0.7, pitch: rand(0.85, 1.25) }); if (chance(0.6)) w.fx.light(_v, 0xff8a30, 5 * T.t.r + 1, 4 + T.t.r * 5, 0.3); } else w.fx.smoke(_v, new THREE.Vector3(rand(-0.2, 0.2), rand(0.8, 1.5), rand(-0.2, 0.2)), 0.5 + T.t.r * 0.4, 0x2c2826, 1.8);
    // Snow does not care for this.
    if (u < 1) for (const q of w.near(p.center, 0.9 + T.t.r * k + T.t.h * k * 0.3)) if (q.def.id === 'xmas_snowman') w.damage(q, { damage: 6, source: 'fire' });
  }
  if (u >= 1 && F.flames.length) quench(T); if (u >= 1.02 && !p.state.told) { p.state.told = true; if (!T.foe) w.bonus(at(p, 0, T.t.h * 0.8, 0), pick(BURNT), { s: 3, m: 8, l: 20 }[T.t.key as 's']); }
  if (F.t > L + 1.7) w.destroy(p, { source: 'fire', foe: T.foe, dir: new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize() });
}
const UP = new THREE.Vector3(0, 1, 0);
const seat = (T: Tree, f: Flame, front: number) => { const h = clamp(front - 0.02 - f.k * 0.11 * Math.min(1, front * 1.5), 0, 0.96), y = T.t.y0 + (T.t.h - T.t.y0) * h, r = f.k ? T.t.r * (1 - h) * 0.55 : 0; f.at.set(Math.cos(f.a) * r, y - T.t.r * 0.1, Math.sin(f.a) * r).applyMatrix4(T.m); };
function quench(T: Tree) { const F = T.fire; if (!F) return; const b = pool(T.w); for (const f of F.flames) { f.fx.stop(); b.n--; } F.flames.length = 0; }

const lean = (T: Tree, t: number) => _q.setFromAxisAngle(T.ax, Math.sin(t * { s: 26, m: 17, l: 9 }[T.t.key as 's']) * T.wob * { s: 0.07, m: 0.03, l: 0.014 }[T.t.key as 's']);
function onUpdate(p: Prop, dt: number, w: WorldApi) {
  const T = treeOf(p); if (!T) return;
  if (T.wob > 0) { T.wob = T.wob < 0.02 ? 0 : T.wob * Math.exp(-3.4 * dt); if (!T.wob) T.sway.fill(0); matrixOf(p, T.m, lean(T, w.time)); place(T); }
  else if (!p.def.fixed) { matrixOf(p, _m); const a = _m.elements, b = T.m.elements; let d = 0; for (let i = 0; i < 16; i++) d += Math.abs(a[i]! - b[i]!); if (d > 1e-4) { T.m.copy(_m); place(T); } }
  if (p.burning) burn(p, T, dt, w);
}
function onSpawn(p: Prop, w: WorldApi, t: TreeSpec) {
  const s = treeShape(t), g = groveOf(w), rng = makeRng(p.variant * 977 + t.seed), hue = PALETTES[p.variant % PALETTES.length]!, body = g.fir(t.key, () => s.geo); for (let i = 0; i < 3; i++) rng();
  const T: Tree = { p, o: null, s, t, g, w, hue, body, slot: body.take(1), ball: g.balls.take(s.balls.length), lamp: g.lamps.take(s.lamps.length), star: g.stars.take(1), up: new Uint8Array(s.balls.length).fill(1), lit: new Uint8Array(s.lamps.length).fill(1), left: s.balls.length, shot: 0, sway: new Uint8Array(s.balls.length), foe: false, m: matrixOf(p, new THREE.Matrix4()), wob: 0, ax: new THREE.Vector3(1, 0, 0), fire: null, bare: false, age: 0, frame: (dt) => falling(T, dt), clear: () => clear(T) };
  body.tint(T.slot, 0, p.state.snow ?? 0, 0); s.balls.forEach((_, i) => { const c = hue.balls[i % hue.balls.length]!; g.balls.tint(T.ball + i, c.r, c.g, c.b); }); s.lamps.forEach((_, i) => { const c = hue.lamps[i % hue.lamps.length]!; g.lamps.tint(T.lamp + i, c.r, c.g, c.b); }); g.stars.tint(T.star, 1, 1, 1);
  p.state.tree = T; g.items.add(T); place(T);
}
function clear(T: Tree) { quench(T); if (T.slot < 0) return; T.body.give(T.slot, 1); T.slot = -1; T.g.balls.give(T.ball, T.up.length); T.g.lamps.give(T.lamp, T.lit.length); if (T.star >= 0) T.g.stars.give(T.star, 1); T.star = -1; T.up.fill(0); T.lit.fill(0); }
/** On its way down: what is still on it goes when the floor arrives. */
function falling(T: Tree, dt: number) {
  const o = T.o!; T.age += dt; o.updateMatrixWorld(); T.m.compose(o.position, o.quaternion, o.scale); place(T, T.age < 4 && T.left + T.lit.length > 0);
  const tilt = _v.set(0, 1, 0).applyQuaternion(o.quaternion).y; if (T.age > 0.15 && (tilt < 0.25 || T.age > 1.3) && T.left) { let n = 0; for (let i = 0; i < T.up.length; i++) if (T.up[i]) { if (n < 16) { pop(T, i, n < 4); n++; } else { T.up[i] = 0; T.left--; T.g.balls.hide(T.ball + i); } } for (let i = 0; i < T.lit.length; i++) dark(T, i, i % 40 === 7); T.w.audio.play('thud', { pos: o.position, gain: 0.8, pitch: T.t.key === 'l' ? 0.7 : 1 }); T.w.fx.burst(_v.set(0, T.t.h * 0.5, 0).applyMatrix4(T.m), T.fire ? 'embers' : 'needles', 16, 1.2); }
}
function onDestroy(p: Prop, h: HitInfo, w: WorldApi) {
  const T = treeOf(p); if (!T) return true; quench(T); const o = new THREE.Group(), k = p.scale, H = T.t.h * k; matrixOf(p, _m); _m.decompose(o.position, o.quaternion, o.scale); w.scene.add(o); if (T.star >= 0) starOff(T, new THREE.Vector3(h.dir.x * 3, 2, h.dir.z * 3), false);
  const blast = h.source === 'blast' ? 1.8 : 1, a = Math.atan2(h.dir.x, h.dir.z), v = (0.5 + H * 0.12) * blast, spin = clamp(2.6 / Math.sqrt(H), 1, 3) * blast; w.audio.play('break_fir', { pos: p.center, gain: 1, pitch: { s: 1.4, m: 1, l: 0.72 }[T.t.key as 's'] * rand(0.95, 1.05) }); w.fx.burst(p.center, 'needles', T.t.key === 's' ? 14 : 30, 1.1);
  w.debris(o, { vel: new THREE.Vector3(h.dir.x * v, 0.6 * blast, h.dir.z * v), spin: new THREE.Vector3(Math.cos(a) * spin, rand(-0.5, 0.5), -Math.sin(a) * spin), mass: { s: 1.5, m: 14, l: 90 }[T.t.key as 's'], life: T.t.key === 's' ? 7 : 9, burning: p.burning && !(T.fire && T.fire.lv >= 1), collider: { k: 'cyl', r: Math.max(0.05, T.t.r * k * (T.fire && T.fire.lv > 0.7 ? 0.3 : 0.5)), h: H * 0.96, p: [0, H * 0.5, 0] } });
  T.age = 0; T.g.loosen(T, o); w.after(0.75, () => w.audio.play('thud', { pos: p.pos, gain: 0.9, pitch: T.t.key === 'l' ? 0.65 : 0.95 })); return true;
}
const tree = (id: PropId, name: string, t: TreeSpec, value: number, hp: number, mass: number, fixed: boolean): PropDef => ({
  id, name, value, hp, material: 'fir', mass, fixed, variants: PALETTES.length, burns: true, counts: false, festive: true, sound: 'break_fir', shatter: false,
  /* The nearest ball on his side. Nothing left on it: nothing to help with. */
  aim(p, from, f, out) { const T = treeOf(p); if (!T || T.fire || !T.left) return false; const ex = from.x - p.pos.x, ez = from.z - p.pos.z, e = Math.hypot(ex, ez); return nearest(T.up.length, (i, o) => { if (!T.up[i]) return false; o.copy(T.s.balls[i]!.p).applyMatrix4(T.m); const x = o.x - p.pos.x, z = o.z - p.pos.z; return x * ex + z * ez > 0.25 * e * Math.hypot(x, z); }, from, f, out); },
  model: () => ghost(t.r * 1.9, t.h + t.star * 1.5, t.r * 1.9), colliders: () => treeShape(t).cols, onSpawn: (p, w) => onSpawn(p, w, t), onHit, onUpdate, onDestroy,
});
/** Balls still on it, for the tests and for anybody who counts. */ export const ballsOn = (p: Prop) => { const T = treeOf(p); return T ? { left: T.left, of: T.up.length, lit: T.lit.reduce((a, b) => a + b, 0), burnt: T.fire?.lv ?? 0 } : null; };
export const spots = (p: Prop): { at: THREE.Vector3; up: boolean; s: Spot }[] => { const T = treeOf(p); return T ? T.s.balls.map((s, i) => ({ at: s.p.clone().applyMatrix4(T.m), up: !!T.up[i], s })) : []; };
export const TREE_DEFS: PropDef[] = [
  tree('xmas_tree_s', 'Tabletop Tree', TREES.s, 8, 18, 2.5, false), tree('xmas_tree', 'Christmas Tree', TREES.m, 25, 150, 30, true), tree('xmas_tree_l', 'Very Large Christmas Tree', TREES.l, 70, 420, 400, true),
];
