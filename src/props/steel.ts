import * as THREE from 'three';
import { signMaterial } from '../core/mats';
import { deal, Song, strike, type Tune, TUNES, WINDOW } from '../core/tunes';
import type { ColliderSpec, HitInfo, Prop, PropDef, WorldApi } from '../core/types';
import type { World } from '../game/world';
import { Sheet, toll } from './sheet';

/**
 * Metal that plays: steel targets, road signs, shop signs, and the notices screwed to somebody else's scenery. One set of rules for all of them.
 * `play` is a hit on something that is paid for and may then stand for its tune, `sings` makes a sign of a prop, `plated` is a notice on a machine that has other worries, `knell` is for what nobody can break.
 */
/** Anything heavier than this has no patience for music. */ export const LIGHT = 26;
/** Fresh starts something that has been paid for puts up with. */ const AGAIN = 2;
/** Seconds one of them may cost the clock, and how long he may be gone in between: that is a new magazine. */ const TREAT = 12, REST = 3;
/** Paid for and left alone this long, a sign goes home by itself: nothing that has been counted stays about looking as if it had not. */ const TIRED = 6;

/** The best noise in the game. Carries further than physics says it should, because hearing it is the point. */
export function ring(at3: THREE.Vector3, w: WorldApi, midi: number, k = 1, delay = 0, /** A second one with it, just as loud. */ two?: number) {
  const gain = 1.15 * k * (two === undefined ? 1 : 0.75) * Math.min(2.4, Math.max(1, at3.distanceTo(w.playerPos) / 6)), t = strike(midi); w.audio.play(t.s, { pos: at3, gain, pitch: t.pitch, delay }); if (two === undefined) return; const u = strike(two); w.audio.play(u.s, { pos: at3, gain, pitch: u.pitch, delay, under: true });
}
/** Oh well. */
export const clunk = (at3: THREE.Vector3, w: WorldApi) => w.audio.play('clank', { pos: at3, gain: 0.4, pitch: 0.42 });
/** Everything that has a tune in this level, for good, so that no two neighbours get the same. What shares a `key` shares a song; once that has been played there is another. */
const bands = new WeakMap<WorldApi, { at: THREE.Vector3; tune: Tune; key: string; song: Song }[]>();
export function songOf(w: WorldApi, key: string, at: THREE.Vector3, from: readonly Tune[] = TUNES): Song {
  let all = bands.get(w); if (!all) bands.set(w, (all = [])); const i = all.findIndex((x) => x.key === key), had = all[i]?.song; if (had && !had.done) return had;
  const tune = deal(from, new Set(all.filter((x) => x.at.distanceTo(at) < 6).map((x) => x.tune))), song = new Song(tune, had); all[i < 0 ? all.length : i] = { at: at.clone(), tune, key, song }; /* only the last one counts as heard, or a sign that has played them all is stuck */ return song;
}
/** The first note, if the tune is to sit in the middle of the octave above `low`. */
const base = (low: number, s: Song) => low + Math.floor((12 - Math.max(...s.tune)) / 2);
const sound = (at3: THREE.Vector3, w: WorldApi, low: number, s: Song, note: { n: number; under?: number; wait: number }) => { const b = base(low, s); ring(at3, w, b + note.n, s.done ? 1.25 : 1, note.wait, note.under === undefined ? undefined : b + note.under); };

export interface Piece {
  song: Song; /** MIDI, the lowest it goes. An octave and it is through. */ low: number;
  /** This hit would have been the end of it, or it has been paid for already. */ due: boolean;
  /** Flattened, whoever plays. */ big: boolean;
  /** Does not play on once it is due. */ short?: boolean;
  /** Outlives a tune when it is not due: big ones know several. */ long?: boolean;
  /** Notes too close together wait their turn instead of being dropped. */ queue?: boolean;
}
/** Paid for when it is `due` whoever he is, and then something light may play the tune out: `encore`. It goes on the last note, or as soon as he is plainly not playing. */
export function play(p: Prop, h: HitInfo, w: WorldApi, o: Piece): { /** Now is when it pays. */ first: boolean; /** And now is when it goes. */ goes: boolean; /** On the last note. */ bow: boolean } {
  const s = p.state, { song } = o, light = h.source === 'bullet' && h.damage <= LIGHT && !h.foe, volley = s.hit === w.time, since = w.time - (s.hit ?? w.time), note = song.hit(w.time, o.queue), end = song.done && (o.due || !o.long); s.hit = w.time;
  if (note) sound(h.point, w, o.low, song, note);
  w.fx.burst(h.point, 'sparks', song.done ? 26 : 9, 1, h.normal); w.fx.light(h.point.clone().addScaledVector(h.normal, 0.3), 0xfff0c0, 3, 5, 0.09);
  const first = !s.paid && (o.due || o.big || end), back = song.i === 1 && !!note; if (back && s.paid) s.again = (s.again ?? 0) + 1; const lost = back && ((song.last > 0 && song.last < 4) || s.again > AGAIN); // at the first note again, and he never got far or never will
  const spent = s.paid && since < REST ? Math.min(since, TREAT - (s.spent ?? 0)) : 0; s.spent = (s.spent ?? 0) + spent; if (o.due && light && !o.short && (s.paid || !(end || volley || lost))) { w.encore(p, h, spent); s.paid = true; }
  return { first, goes: o.big || end || (o.due && (!!o.short || !light || volley || lost)), bow: end };
}

// ── signs ──
type Posable = Prop & { sync(): void };
interface Sign { /** MIDI, the lowest it goes. */ low: number | readonly number[]; /** Radians, for a light round. */ sway: number; /** Radians per second it shakes at. */ rate: number; /** Has lamps in it that go out when it is paid for. */ lit?: boolean; /** What it says when it is paid for, by variant. */ says?: readonly string[]; pays?: number; /** The bolt that holds to the last. */ pin?: 1 | -1; /** An awning right under it. */ sag?: number; /** A box: twists instead of folding. */ stiff?: boolean }
/** Every prop that is a metal sign. Low for big. */
const SIGNS: Record<string, Sign> = {
  street_sign: { low: [80, 84, 81], sway: 0.07, rate: 30 }, mars_sign: { low: [75, 78, 79, 78, 77, 79, 78, 77], sway: 0.05, rate: 26 },
  shop_sign: { sag: 0.1, low: 75, sway: 0.014, rate: 44, says: ['SIGN OF THE TIMES'], pays: 40 }, blade_sign: { low: 76, pin: -1, stiff: true, sway: 0.05, rate: 22, lit: true, says: ['NO VACANCY'], pays: 60 },
  billboard: { low: 71, sway: 0.008, rate: 20, lit: true, says: ['SOLD OUT OF DONUTS', 'YOU ARE NOW ALONE', 'SEE YOU IN COURT'], pays: 200 }, gas_sign: { low: 72, sway: 0.014, rate: 15, lit: true },
  ruin_turnstile: { low: 82, sway: 0.03, rate: 40 }, wall_turnstile: { low: 81, sway: 0.03, rate: 40 },
};
const dead = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Lights out. What glows is written on its vertices, so it takes other vertices; every sign of a kind shares them. */
export function dim(o: THREE.Object3D) {
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; const mat = m.material as THREE.MeshBasicMaterial; if (mat.isMeshBasicMaterial && mat.userData.sign && mat.map) { m.material = signMaterial(mat.map); return; } const surf = m.geometry.attributes.surf as THREE.BufferAttribute | undefined; if (!surf) return;
    let g = dead.get(m.geometry); if (!g) { g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(m.geometry.attributes)) g.setAttribute(k, a); g.setIndex(m.geometry.index); const s = surf.clone(), q = (m.geometry.attributes.color as THREE.BufferAttribute).clone(); for (let i = 0; i < s.count; i++) if (s.getZ(i) > 0.5) { s.setZ(i, 0); q.setXYZ(i, q.getX(i) * 0.3, q.getY(i) * 0.3, q.getZ(i) * 0.3); } g.setAttribute('surf', s); g.setAttribute('color', q); g.userData.shared = true; dead.set(m.geometry, g); dead.set(g, g); } m.geometry = g; }); return o;
}
const _q = new THREE.Quaternion(), _q0 = new THREE.Quaternion(), _c = new THREE.Vector3(), _a = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** Leans it over about its foot, then twists it: only what is drawn, instanced or not. What gets hit stays where it was. */
function lean(p: Prop, a: number, t: number, way: THREE.Vector3) { _q0.copy(p.quat); _c.copy(p.center); p.quat.premultiply(_q.setFromAxisAngle(way, a)).multiply(_q.setFromAxisAngle(UP, t)); (p as Posable).sync(); p.quat.copy(_q0); p.center.copy(_c); }
/** Its board, by its biggest flat box: what bends, and by whose size it is measured. A turnstile has none, and only leans. */
const panel = (p: Prop, w: WorldApi, { pin, sag, stiff }: Sign): Sheet | null => { const c = typeof p.def.colliders === 'function' ? p.def.colliders(p.variant) : p.def.colliders ?? []; let b: Extract<ColliderSpec, { k: 'box' }> | null = null; for (const q of c) if (q.k === 'box' && q.half[2] < q.half[0] * 0.3 && (!b || q.half[0] * q.half[1] > b.half[0] * b.half[1])) b = q; if (!b) return null; const k = (p as Prop & { scale: number }).scale, [x, y, z] = b.p ?? [0, 0, 0], W = b.half[0] * 2, H = b.half[1] * 2, s = new Sheet(w as World, { at: new THREE.Matrix4().makeTranslation(x, y, z + b.half[2]), w: W, h: H, takes: toll(W * H * k * k), prop: p, pin, sag, stiff }); s.back = b.half[2] * 2; return s; };
/** Its own names in `state`: the turnstiles have a `v` and an `s` already. It pays and counts on the hit that always felled it, whatever he shoots with, and not one later. Then it stands there, paid for, plays whatever comes next, and comes down when it has had what any sign takes: twenty or thirty of the smallest. Left alone, it comes down by itself. */
function sings(d: PropDef, o: Sign): PropDef {
  const low = (v: number) => (typeof o.low === 'number' ? o.low : o.low[v % o.low.length]!);
  return { ...d,
    onHit(p, h, w) {
      if (d.onHit?.(p, h, w)) return true; if (h.source !== 'bullet' || !p.alive) return false; const s = p.state, song = (s.song = songOf(w, `${p.uid}`, p.center)) as Song;
      const sheet = (s.sheet === undefined ? (s.sheet = panel(p, w, o)) : s.sheet) as Sheet | null, takes = sheet?.o.takes ?? toll(0), last = (s.worn = (s.worn ?? 0) + h.damage) >= takes - 1e-6; sheet?.take(h);
      const r = play(p, h, w, { song, low: low(p.variant), due: !!s.paid || p.hp <= h.damage, big: false, long: true }), k = o.sway * Math.min(2.5, 0.5 + h.damage / 30), side = _c.copy(h.point).sub(p.center).applyQuaternion(_q.copy(p.quat).invert()).x / Math.max(0.3, p.size.x / 2);
      _a.set(h.dir.z, 0, -h.dir.x); if (_a.lengthSq() > 0.01) (s.way ??= new THREE.Vector3()).copy(_a.normalize()); s.dir = h.dir.clone(); s.swayV = Math.min(o.sway * o.rate * 2, (s.swayV ?? 0) + k * o.rate); s.twistV = Math.max(-o.sway * o.rate * 3, Math.min(o.sway * o.rate * 3, (s.twistV ?? 0) + side * k * o.rate * 1.4 * (_a.copy(h.dir).applyQuaternion(_q).z < 0 ? 1 : -1)));
      if (!r.first && !s.paid) return false; if (h.foe) { w.destroy(p, h); return true; }
      if (r.bow && !s.bowed) { s.bowed = true; w.bonus(h.point, 'TAKE A BOW', 20); } if (last) { s.bow = !!s.paid; w.destroy(p, h); return true; } if (!s.paid) { w.encore(p, h, -1); s.paid = true; }
      if (r.first) { p.hp = 1; if (o.says) w.bonus(p.center, o.says[p.variant % o.says.length]!, o.pays!); if (o.lit && p.object) { dim(p.object); w.fx.burst(h.point, 'sparks', 20, 1.4); w.audio.play('zap', { pos: p.center, gain: 0.5 }); } } return true;
    },
    onUpdate(p, dt, w) {
      d.onUpdate?.(p, dt, w); const s = p.state; if (!p.alive || s.hit === undefined) return;
      if ((s.song as Song | undefined)?.lapse(w.time) && s.song.last > 1) clunk(p.center, w);
      if (s.paid && w.time - s.hit > TIRED) { w.destroy(p, { source: 'script', dir: s.dir }); return; }
      if (!s.swayV && !s.swayA && !s.twistV && !s.twist) return; const f = o.rate * o.rate; dt = Math.min(dt, 0.5 / o.rate); s.swayV = ((s.swayV ?? 0) - (s.swayA ?? 0) * f * dt) * (1 - o.rate * 0.16 * dt); s.swayA = (s.swayA ?? 0) + s.swayV * dt; s.twistV = ((s.twistV ?? 0) - (s.twist ?? 0) * f * 1.6 * dt) * (1 - o.rate * 0.16 * dt); s.twist = (s.twist ?? 0) + s.twistV * dt;
      if (Math.abs(s.swayA) + Math.abs(s.twist) < o.sway * 0.03 && Math.abs(s.swayV) + Math.abs(s.twistV) < o.sway * o.rate * 0.03) s.swayA = s.swayV = s.twist = s.twistV = 0; if (s.way) lean(p, s.swayA, s.twist, s.way);
    } };
}

// ── notices ──
/** A metal notice that is part of something else. It plays; what happens to the something else is not its department. */
export interface Bell { at: THREE.Vector3; low: number; key: string; song?: Song; /** When it last did. */ rang?: number; /** What it is as a thing, and what is left of that. */ sheet: Sheet; /** Scenery that breaks and has it screwed on. */ on?: Prop }
let made = 0;
/** Low for big: a lunch menu 82, a shop front 74, and never below what the sample can take. */
export const bell = (at: THREE.Vector3, area: number, sheet: Sheet): Bell => ({ at, sheet, low: Math.round(Math.max(72, Math.min(84, 78.5 - 2 * Math.log2(area)))), key: `bell${++made}` });
/** A round on a sign: the next note, and one less it can take. After the last one the note comes first and the clang after it. True if that was the last. */
export function knell(b: Bell, h: Pick<HitInfo, 'point' | 'normal' | 'dir' | 'damage' | 'source' | 'foe'>, w: WorldApi): boolean {
  const { sheet } = b; if (sheet.gone) return false; const last = !h.foe && sheet.take(h);
  if (!sheet.o.dull) {
    const song = songOf(w, b.key, b.at), fresh = b.song !== song || !song.i; b.song = song; const note = song.hit(w.time) ?? (last && b.rang !== w.time /* the rest of the buckshot */ ? { n: song.tune[Math.max(0, song.i - 1)]!, wait: 0 } : null), end = song.done || last;
    if (note) { b.rang = w.time; sound(h.point, w, b.low, song, note); w.fx.burst(h.point, 'sparks', end ? 40 : 9, end ? 1.6 : 1, h.normal); w.fx.light(h.point.clone().addScaledVector(h.normal, 0.3), 0xfff0c0, end ? 7 : 3, 5, end ? 0.2 : 0.09); if (song.done) w.fx.burst(b.at, 'dust', 14, 1.2); }
    if (note && fresh && !last) { const wait = () => w.after(WINDOW * 0.25, () => { if (b.song !== song || song.done || sheet.gone) return; if (!song.lapse(w.time)) wait(); else if (song.last > 1) clunk(b.at, w); }); wait(); }
  }
  if (last) (w as World).fell(b, h); return last;
}
/** A bang that does this much to something does for a sign on it. */ export const SLAM = 60;
/** Machines with a metal notice screwed on. Shot there, they play along with whatever else is happening to them, and the notice may be the first to go. Paint on a tank is not a sign, and neither is a label. */
const PLATED = new Set(['pipe_rack', 'heat_exchanger', 'valve_station', 'flare_stack', 'transformer', 'balloon_press', 'coaster_span', 'coaster_station', 'swing_ride', 'bumper_roof', 'ferris_wheel', 'firework_shed', 'high_striker', 'ruin_lights', 'ruin_ball', 'ruin_ball_big', 'ruin_casing', 'ruin_stela', 'wall_wheel', 'wall_cover', 'antenna_dish']);
interface Plate { at: THREE.Vector3; n: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; w: number; h: number }
const plates = new Map<string, Plate[]>(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
/** Its signs as they hang in the model: flat ones only. */
function platesOf(p: Prop) {
  const key = `${p.def.id}:${p.variant}`; let l = plates.get(key); if (l) return l; plates.set(key, (l = [])); const o = p.def.model(p.variant); o.updateMatrixWorld(true);
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || !(m.material as THREE.Material).userData.sign || m.geometry.type === 'CylinderGeometry') return; const g = m.geometry, pos = g.attributes.position as THREE.BufferAttribute, v = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, g.index ? g.index.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let i = 0; i < (g.index ?? pos).count; i += 6) { const a = v(i), b = v(i + 1), d = v(i + 2) /* top left, bottom left, top right: so does every plane begin, merged or not */, x = d.clone().sub(a), y = a.clone().sub(b), w = x.length(), h = y.length(); x.divideScalar(w); y.divideScalar(h); l!.push({ at: b.add(d).multiplyScalar(0.5), n: x.clone().cross(y), x, y, w, h }); } }); return l;
}
const bellOn = (p: Prop, w: WorldApi, i: number, q: Plate) => { const k = p.object?.scale.x ?? 1; return ((p.state.bells ??= {})[i] ??= bell(q.at.clone().multiplyScalar(k).applyQuaternion(p.quat).add(p.pos), q.w * q.h * k * k, new Sheet(w as World, { at: new THREE.Matrix4().makeBasis(q.x, q.y, q.n).setPosition(q.at), w: q.w, h: q.h, takes: toll(q.w * q.h * k * k), prop: p }))) as Bell; };
function plated(d: PropDef): PropDef {
  return { ...d, onHit(p, h, w) {
    if (h.source === 'bullet' && !h.foe) { _q.copy(p.quat).invert(); const k = p.object?.scale.x ?? 1; _p.copy(h.point).sub(p.pos).applyQuaternion(_q).divideScalar(k); _d.copy(h.dir).applyQuaternion(_q); // what gets hit is a box round it, so follow the bullet to the sign itself
      const all = platesOf(p); for (let i = 0; i < all.length; i++) { const q = all[i]!, f = _d.dot(q.n); if (f > -0.15) continue; const t = _c.copy(q.at).sub(_p).dot(q.n) / f; if (Math.abs(t) > 0.7) continue; _c.copy(_p).addScaledVector(_d, t).sub(q.at); const x = _c.dot(q.x), y = _c.dot(q.y), was = p.state.bells?.[i] as Bell | undefined; if (was ? was.sheet.gone || !was.sheet.holds(x, y, 0.03) : Math.abs(x) > q.w / 2 + 0.03 || Math.abs(y) > q.h / 2 + 0.03) continue; knell(bellOn(p, w, i, q), h, w); break; } }
    else if (h.source === 'blast' && !h.foe && h.damage < p.hp) platesOf(p).forEach((q, i) => { const b = p.state.bells?.[i] as Bell | undefined; if (b?.sheet.gone || _c.copy(q.at).multiplyScalar(p.object?.scale.x ?? 1).applyQuaternion(p.quat).add(p.pos).distanceTo(h.point) > 2.5 || h.damage < SLAM) return; (w as World).topple(bellOn(p, w, i, q), h); });
    return d.onHit?.(p, h, w);
  } };
}
/** The one place where a prop learns to play. */
export const musical = (d: PropDef): PropDef => (SIGNS[d.id] ? sings(d, SIGNS[d.id]!) : PLATED.has(d.id) ? plated(d) : d);
/** For the tests. */ export const SINGERS = Object.keys(SIGNS);
