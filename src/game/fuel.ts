import * as THREE from 'three';
import type { FxHandle, HitInfo, PuddleFx, Quality } from '../core/types';
import { clamp, damp, rand } from '../core/math';
import { GLOBS, JET, PUDDLES, TORCHES } from '../core/jet';
import { isFungus } from '../core/catalog';
import { SCENERY, type Beat, type Beats } from './tally';
import { rise, type Slope } from './nav';
import { GROUP, type PropImpl, type RayHit, type World } from './world';

/** Seconds of burning that one glob leaves behind: on fire, and only wet. And the most that stays on anything. */
const STICK = 0.5, SOAK = 0.75, FULL = 5;
/** What stuck burns with, cold and hot, a second; what it takes to get hot and to cool down, per second; how often it bites. */
const COLD = 14, HOT = 50, WARM = 0.45, COOL = 0.5, TICK = 0.25;
/** Something wet catches: this much at once per second of fuel on it, and it starts out this hot. */
const FLASH = 12, FLASH_HEAT = 0.4, /** The flame front, m/s. */ FRONT = 12, /** Fire lights what is wet within this many metres. */ REACH = 1;
/** Wet and nobody brings a light: gone off a thing, gone off the floor. Seconds. */
const DRIP = 12, DRY = 15;
/** Puddles. Damage and seconds of fuel for every second in one, how long one burns after the last glob, how small and how big, after how many globs, and up to what height it gets you. */
const SCALD = 20, WADE = 3, BURN = 7, SMALL = 0.5, BIG = 1.3, FILL = 10, KNEE = 1.2, STEP = 0.125, /** A glob this close to one makes that one bigger. */ JOIN = 0.9, /** Floor, not wall: hit normal. */ FLAT = 0.87, /** Never this close to his own feet. */ TOES = 1.6;
/** Standing in his own: nothing for so long, then so much every so often. Running through is free. */
const DAWDLE = 0.6, SINGED = 4, SINGED_EVERY = 0.5;
/** Thick steel wants the jet on it this long before it catches, and in act one so does everything else, a little. */ const ROAST = 2, SINGE = 0.4;
/** A robot this hot stops thinking for a moment, once every so many seconds. */ const SHORT = 0.6, SHORT_FOR = 0.5, SHORT_EVERY = 4;
/** Three or more robots off one match. */ const BATCH = 3, BATCH_PAY = 40, BATCH_TIME = 0.6;
const COATS = 48, NOZZLES = 16, /** Most that one frame of jet does to the Landlord. */ RENT = 24;

/** What sticks to one thing. `fuel` is seconds of burning left, lit or not; `heat` 0..1. */
export interface Coat { fuel: number; lit: boolean; heat: number }
interface Smear extends Coat { p: PropImpl | null; gen: number; dry: number; tick: number; roast: number; short: number; pend: boolean; fire: FxHandle | null }
/** `on`: 0 free, 1 in the air, 2 just landed, which is only kept as the far end of the rope. */
interface Glob { on: 0 | 1 | 2; p: THREE.Vector3; v: THREE.Vector3; t: number; wait: number; out: number; lit: boolean; load: number; dmg: number; noz: number; seq: number; last: Glob | null; beat: Beat | null; aim: NonNullable<HitInfo['aim']>; aimed: boolean }
interface Pool { slope: Slope | null; on: boolean; gen: number; p: THREE.Vector3; r: number; vol: number; lit: boolean; t: number; max: number; pend: boolean; fx: PuddleFx | null; beats: (Beat | null)[]; b: number }
const _d = new THREE.Vector3(), _a = new THREE.Vector3(), _q = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
const half = (p: PropImpl) => Math.max(p.size.x, p.size.y, p.size.z) * 0.5;

/** Liquid fire: globs in the air, puddles on the floor, and what sticks to things. One idea: fuel is seconds of burning, wherever it is. One per World, made when somebody first asks for it; every pool is as big as it will ever be. */
export class Fuel {
  /** Which row of GLOBS, PUDDLES and TORCHES applies. Set by Gunner, as are the next two. */ quality: Quality = 'medium'; beats: Beats | null = null; onHit: ((kill: boolean) => void) | null = null;
  readonly globs: Glob[] = Array.from({ length: GLOBS.high }, () => ({ on: 0 as const, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, wait: 0, out: 0, lit: false, load: 1, dmg: 0, noz: 0, seq: 0, last: null, beat: null, aim: { from: new THREE.Vector3(), dir: new THREE.Vector3() }, aimed: false }));
  readonly pools: Pool[] = Array.from({ length: PUDDLES.high }, () => ({ slope: null, on: false, gen: 0, p: new THREE.Vector3(), r: 0, vol: 0, lit: false, t: 0, max: 1, pend: false, fx: null, beats: Array.from({ length: 8 }, () => null), b: 0 }));
  readonly coats: Smear[] = Array.from({ length: COATS }, () => ({ p: null, gen: 0, fuel: 0, lit: false, heat: 0, dry: 0, tick: 0, roast: 0, short: 0, pend: false, fire: null }));
  private nozzles = Array.from({ length: NOZZLES }, () => ({ p: new THREE.Vector3(), at: -1, seq: 0, last: null as Glob | null }));
  /** Something somewhere is wet and not on fire. */ private wet = false; private look = 0; private step = 0; private markT = -9; private noiseT = -9; private batch = { n: 0, t: 0, at: new THREE.Vector3() }; private rent = 0;
  /** Seconds in his own puddle, and until it hurts again. */ private stood = 0; private sting = 0; /** When it last did. */ stung = -9;
  private hit: RayHit = { point: new THREE.Vector3(), normal: new THREE.Vector3(), dist: 0, surf: { kind: 'static', material: 'concrete' }, body: null };
  constructor(private w: World) {}

  /** Something is burning that World does not know about. */ get lit() { return this.pools.some((q) => q.on && q.lit) || this.coats.some((c) => c.p && c.lit); }
  /** Rounds from all guns together, a second: what the pool can fly. */ get most() { return Math.min(JET.most, GLOBS[this.quality] / JET.life - 0.5); }
  /** Where a nozzle is while the trigger is held, every frame: the near end of its rope. */
  hold(nozzle: number, at: THREE.Vector3) { const n = this.nozzles[nozzle % NOZZLES]!; n.p.copy(at); n.at = this.w.time; }
  /**
   * One glob leaves a nozzle at `v` m/s. `load`: how many plain globs it stands for (four guns share two guns' worth of globs, so 2), `dmg` what all of that does on contact. `nozzle` tells ropes apart: any number that is the same for one gun from shot to shot.
   * `aim` as in HitInfo; there is no `plain` on purpose, see wound. `wait`: seconds of the coming frame before it leaves, or a slow phone shoots it in clumps. */
  spray(from: THREE.Vector3, v: THREE.Vector3, lit: boolean, load: number, dmg: number, nozzle: number, beat: Beat | null, aim?: HitInfo['aim'], wait = 0) {
    let g: Glob | null = null, n = 0; for (const x of this.globs) if (x.on) n++; const full = n >= GLOBS[this.quality];
    for (const x of this.globs) if (full ? x.on && (!g || x.on > g.on || (x.on === g.on && x.t > g.t)) : !x.on) { g = x; if (!full) break; } if (!g) return;
    const z = this.nozzles[nozzle % NOZZLES]!; g.on = 1; g.p.copy(from); g.v.copy(v); g.t = g.out = 0; g.wait = wait; g.lit = lit; g.load = load; g.dmg = dmg; g.noz = nozzle; g.seq = ++z.seq; g.last = z.last; z.last = g; g.beat = beat; g.aimed = !!aim; if (aim) { g.aim.from.copy(aim.from); g.aim.dir.copy(aim.dir); g.aim.hose = aim.hose; }
  }
  /** A bullet went by, from `o` along `d` for `len`: lights whatever is wet close to its path. */
  shoot(o: THREE.Vector3, d: THREE.Vector3, len: number) {
    if (!this.wet) return; this.w.tinder.shoot(o, d, len); const off = (c: THREE.Vector3) => { const t = clamp(_a.copy(c).sub(o).dot(d), 0, len); return _a.copy(o).addScaledVector(d, t).distanceTo(c); };
    for (const c of this.coats) if (c.p && !c.lit && c.fuel > 0 && !c.pend && off(c.p.center) < half(c.p) + 0.3) this.fuse(c, 0); for (const q of this.pools) if (q.on && !q.lit && !q.pend && off(q.p) < q.r + 0.3) this.fuse(q, 0);
  }
  /** Fire of any kind here: everything wet within `r` metres catches, nearest first. */
  light(at: THREE.Vector3, r: number) {
    if (!this.wet) return; this.w.tinder.light(at, r); for (const c of this.coats) if (c.p && !c.lit && c.fuel > 0 && !c.pend) { const d = Math.max(0, c.p.center.distanceTo(at) - half(c.p)); if (d <= r) this.fuse(c, d); } for (const q of this.pools) if (q.on && !q.lit && !q.pend) { const d = Math.max(0, q.p.distanceTo(at) - q.r); if (d <= r) this.fuse(q, d); }
  }
  /** It gets there in its own time. */
  private fuse(x: Smear | Pool, d: number) { const gen = x.gen; x.pend = true; this.w.after(d / FRONT, () => { if (x.gen !== gen || !x.pend) return; x.pend = false; if (!x.lit) 'vol' in x ? this.flare(x) : this.flash(x); }); }
  /** `p` caught fire by itself (World.ignite). */ caught(p: PropImpl) { const c = p.coat as Smear | null; if (c && !c.lit && c.fuel > 0) this.flash(c); }
  /** A puddle without a jet: what the thrown tank leaves. */
  spill(at: THREE.Vector3, seconds: number, lit: boolean) { const h = this.w.raycast(_a.copy(at).setY(at.y + 0.2), DOWN, 2.5, undefined, GROUP.STATIC, this.hit), q = h && h.normal.y > FLAT ? this.pour(h.point, FILL * 0.7, lit, null, h.normal) : null; if (q) q.t = q.max = Math.max(seconds, q.vol > FILL * 0.7 ? q.t : 0); }
  /** What is on it, or null. For the tint. Do not keep it. */ coat(p: PropImpl): Readonly<Coat> | null { return p.coat; }
  /** It is gone, and so is what stuck to it. */ drop(p: PropImpl) { if (p.coat) this.peel(p.coat as Smear); }

  // ── arriving ──
  private land(g: Glob, h: RayHit, d: THREE.Vector3) {
    const w = this.w; w.fx.splat(h.point, h.normal, g.lit); if (g.lit) this.light(h.point, REACH); if (h.surf.kind === 'static') { const b = h.surf.bell ?? w.bellAt(h.point, d); if (b && w.tinder.touch(b, h.point, g.lit, g.lit ? g.load / JET.rate : SOAK * g.load)) { if (g.lit) this.mark(false); else this.wet = true; this.beats?.touch(g.beat, SCENERY, true); } if (h.normal.y > FLAT) this.pour(h.point, g.load, g.lit, g.beat, h.normal); return; } if (h.surf.kind !== 'prop') return;
    const p = h.surf.prop, z = h.surf.part ? p.parts[h.surf.part] : undefined, door = !!z?.alive && z.def.mult === 0, lord = !!p.bot?.d.boss && isFungus(p.def.id); let bit = true;
    if (g.lit) {
      const dmg = lord ? Math.min(g.dmg, this.rent) : g.dmg, air = w.airborne(p); if (lord) this.rent -= dmg;
      bit = w.damage(p, { damage: dmg, point: h.point.clone(), normal: h.normal.clone(), dir: d.clone(), source: 'fire', fuel: 'jet', incendiary: !p.bot, part: h.surf.part, air, aim: g.aimed ? g.aim : undefined }); if (bit || p.bot) this.mark(!p.alive);
    }
    this.beats?.touch(g.beat, p, bit || !!p.def.burns); if (p.alive && !lord) this.stick(p, (g.lit ? STICK : SOAK) * g.load * (door ? 0.5 : 1), g.lit, g.load / JET.rate); // round the door, not through it
  }
  /** `held`: seconds of jet this stands for, for whatever has to be heated through first. */
  private stick(p: PropImpl, secs: number, lit: boolean, held = 0) {
    if (p.burning || (p.bot && p.bot.sink > 0.5)) return; let c = p.coat as Smear | null;
    if (!c) { c = this.coats.find((x) => !x.p) ?? this.coats.reduce((a, x) => (x.fuel < a.fuel ? x : a)); if (c.p) this.peel(c); c.p = p; p.coat = c; c.fuel = c.heat = c.roast = 0; c.lit = c.pend = false; c.short = 1; c.tick = ((p.uid % 4) / 4) * TICK + 0.05; }
    if (lit && !c.lit) { if (c.fuel > 0) this.flash(c); else c.lit = true; if (!p.alive || p.coat !== c) return; } c.fuel = Math.min(FULL, c.fuel + secs); c.dry = DRIP; if (!c.lit) this.wet = true;
    if (lit && p.def.burns && (p.def.armor || this.w.act === 1) && (c.roast += held) >= (p.def.armor ? ROAST : SINGE)) this.w.ignite(p, 0);
  }
  private peel(c: Smear) { if (c.p) c.p.coat = null; c.p = null; c.gen++; c.pend = c.lit = false; c.fuel = 0; c.fire?.stop(); c.fire = null; }
  /** A glob on the floor, or more. */
  private pour(at: THREE.Vector3, n: number, lit: boolean, beat: Beat | null, up: THREE.Vector3) {
    const w = this.w, me = w.playerPos; let q: Pool | null = null, near = JOIN; for (const x of this.pools) if (x.on && Math.abs(x.p.y - at.y) < 0.5) { const d = Math.hypot(x.p.x - at.x, x.p.z - at.z); if (d < near) { near = d; q = x; } }
    if (!q) {
      if (Math.hypot(at.x - me.x, at.z - me.z) < TOES && Math.abs(at.y - me.y) < 1.5) return null; let live = 0; for (const x of this.pools) if (x.on) live++;
      if (live >= PUDDLES[this.quality]) { let old: Pool | null = null; for (const x of this.pools) if (x.on && (!old || x.t / x.max < old.t / old.max)) old = x; if (old) this.mop(old); } q = this.pools.find((x) => !x.on)!;
      q.on = true; q.p.copy(at); q.slope = w.climb !== undefined && up.y < 0.9999 ? { x: -up.x / up.y, z: -up.z / up.y, y: at.y } : null; q.vol = 0; q.r = SMALL * 0.6; q.lit = lit; q.pend = false; q.b = 0; q.beats.fill(null); q.t = q.max = 1; q.fx = w.fx.puddle(q.p, q.r, lit, w.climb === undefined ? undefined : up);
    } else if (lit && !q.lit) this.flare(q);
    q.vol = Math.min(FILL, q.vol + n); q.t = q.max = q.lit ? BURN : DRY; if (!q.lit) this.wet = true; if (beat && !beat.good && !q.beats.includes(beat)) q.beats[q.b++ % q.beats.length] = beat; return q;
  }
  private mop(q: Pool) { q.on = q.pend = false; q.gen++; q.fx?.stop(); q.fx = null; q.beats.fill(null); }

  // ── catching ──
  private whump(at: THREE.Vector3, size: number) { const w = this.w; w.fx.light(at, 0xff8a30, 5, 7, 0.2); if (w.time - this.noiseT < 0.05) return; this.noiseT = w.time; w.audio.play('fuel_catch', { pos: at, gain: clamp(0.5 + size * 0.25, 0.5, 1), pitch: clamp(1.35 - size * 0.3, 0.6, 1.3) * rand(0.93, 1.07) }); }
  private flare(q: Pool) { q.lit = true; q.pend = false; q.t = q.max = BURN; this.whump(q.p, q.r); this.light(q.p, q.r + REACH); }
  private flash(c: Smear) {
    const p = c.p!, w = this.w, n = c.fuel, r = half(p); c.lit = true; c.pend = false; c.heat = Math.max(c.heat, FLASH_HEAT); _a.copy(p.center); const at = _a.clone(); this.whump(at, r * 2);
    if (p.bot && !p.bot.d.still && !p.state.lot /* each of them once, or he waters the same three all day */) { p.state.lot = 1; const b = this.batch; b.n++; b.t = w.time; b.at.copy(at); } this.sear(p, FLASH * n); if (p.alive && p.def.burns && !p.def.armor) w.ignite(p, 0); this.light(at, r + REACH);
  }
  /** Whatever is not the jet itself: no aim, no soft spots, no mark on the crosshair unless that was it. */
  private sear(p: PropImpl, damage: number) { const bit = this.w.damage(p, { damage, source: 'fire', fuel: 'burn', incendiary: !p.bot }); if (!p.alive) this.mark(true); return bit; }
  private mark(kill: boolean) { const t = this.w.time; if (!kill && t - this.markT < 0.125) return; this.markT = t; this.onHit?.(kill); }

  // ── every frame ──
  update(dt: number) {
    if (!(dt > 0)) return; this.rent = RENT; this.fly(dt); this.wet = false; this.stuck(dt); this.floor(dt); const w = this.w; if (w.tinder.wet) this.wet = true;
    if (this.wet && (this.look -= dt) <= 0) { this.look = 0.2; for (const c of this.coats) if (c.p && c.lit) this.light(c.p.center, half(c.p) + REACH); for (const q of this.pools) if (q.on && q.lit) this.light(q.p, q.r + REACH); for (const p of w.alight) this.light(p.center, half(p) + REACH); }
    if (this.batch.n && w.time - this.batch.t > BATCH_TIME) { if (this.batch.n >= BATCH) w.bonus(this.batch.at, 'BATCH JOB', BATCH_PAY * this.batch.n); this.batch.n = 0; }
  }
  private fly(dt: number) {
    const w = this.w;
    for (const g of this.globs) {
      if (!g.on) continue; if (g.on === 2) { if ((g.t -= dt) <= 0) g.on = 0; continue; } const s = dt - g.wait; g.wait = 0; if (s <= 0) continue;
      g.t += s; g.v.y -= JET.gravity * s; g.v.multiplyScalar(1 - JET.drag * s); const len = Math.min(g.v.length() * s, JET.reach - g.out); _d.copy(g.v).normalize(); const h = w.raycast(g.p, _d, len + 0.02, undefined, undefined, this.hit);
      if (g.lit && w.swat(g.p, _d, h ? h.dist : len)) this.beats?.hit(g.beat); if (g.lit && w.prune(g.p, _d, h ? h.dist + 0.06 : len, { damage: g.dmg, fire: true })) this.beats?.graze(g.beat);
      if (h) { g.p.copy(h.point); g.out += h.dist; g.on = 2; g.t = (1.6 * g.load) / JET.rate; this.land(g, h, _d); } else { g.p.addScaledVector(_d, len); g.out += len; if (g.t >= JET.life || g.out >= JET.reach - 0.01 || !Number.isFinite(g.p.x + g.p.y + g.p.z)) g.on = 0; }
    }
    for (const g of this.globs) { const b = g.last; if (g.on !== 1) continue; if (b?.on && b.noz === g.noz && b.seq === g.seq - 1 && b.p.distanceTo(g.p) < JET.gap * Math.max(1, g.load)) w.fx.rope(g.p, b.p, b.out, b.lit, g.load); const n = this.nozzles[g.noz % NOZZLES]!; if (n.last === g && w.time - n.at < dt * 1.5 && n.p.distanceTo(g.p) < JET.gap * Math.max(1, g.load)) w.fx.rope(n.p, g.p, g.out, g.lit, g.load); }
  }
  private stuck(dt: number) {
    const w = this.w; let torches = 0; for (const c of this.coats) if (c.fire) torches++;
    for (const c of this.coats) {
      const p = c.p; if (!p) continue; if (!p.alive || p.burning || (p.bot && p.bot.sink > 0.5)) { this.peel(c); continue; }
      if (!c.lit) { c.fire?.stop(); c.fire = null; c.heat = Math.max(0, c.heat - COOL * dt); if (c.fuel > 0 && (c.dry -= dt) > 0) this.wet = true; else { c.fuel = 0; if (!c.heat) this.peel(c); } continue; }
      if (p.state.hot > 0) p.state.hot = 0; // set alight by something else as well: it only burns once
      c.heat = Math.min(1, c.heat + WARM * dt); c.fuel -= dt; if (!c.fire && torches < TORCHES[this.quality]) { torches++; c.fire = w.fx.fire(this.skin(p), clamp(half(p) * 1.15, 0.3, 1.7), { clean: true }); } c.fire?.move?.(this.skin(p));
      if ((c.tick -= dt) <= 0) { c.tick += TICK; this.sear(p, (COLD + (HOT - COLD) * c.heat) * TICK * (p.def.explosive ? 2 : 1)); if (c.p !== p) continue; }
      const b = p.bot; if (b && (c.short -= dt) <= 0 && c.heat >= SHORT && !b.d.boss && !b.d.still && !isFungus(p.def.id)) { c.short = SHORT_EVERY; b.stun = Math.max(b.stun, SHORT_FOR); b.ask.shoot = b.ask.melee = 0; w.fx.burst(p.center, 'sparks', 16, 1.1); w.audio.play('short_out', { pos: p.center, gain: 0.7, pitch: rand(0.9, 1.1) }); }
      if (c.fuel <= 0) { c.fuel = 0; c.lit = false; }
    }
  }
  /** Somewhere on the outside of it, on the side he can see, another place every frame. In the middle of a robot nobody sees it burn. */
  private skin(p: PropImpl) {
    const b = p.bot, e = this.w.playerEye, r = b ? b.d.r : Math.min(p.size.x, p.size.z) * 0.5, h = b ? b.d.h : p.size.y, a = Math.atan2(e.x - p.center.x, e.z - p.center.z) + rand(-1.5, 1.5);
    return _a.set(p.center.x + Math.sin(a) * r * 1.05, (b ? p.pos.y : p.center.y - h * 0.5) + h * rand(0.12, 0.8), p.center.z + Math.cos(a) * r * 1.05);
  }
  private floor(dt: number) {
    const w = this.w; let lit = false; for (const q of this.pools) { if (!q.on) continue; if ((q.t -= dt) <= 0) { this.mop(q); continue; } if (q.lit) lit = true; else this.wet = true; q.r = damp(q.r, SMALL + (BIG - SMALL) * clamp(q.vol / FILL), 8, dt); q.fx?.set(q.r, q.lit, q.t / q.max); }
    if (!lit) { this.stood = 0; return; } this.wade(dt); if ((this.step -= dt) > 0) return; this.step = Math.max(0, this.step + STEP); for (const q of this.pools) if (q.on && q.lit) { w.blaze(q.p, q.r, STEP); w.tinder.pool(q.p, q.r, STEP); }
    for (const p of w.props.values()) {
      if (!p.alive || (p.bot && (p.bot.sink > 0.5 || (p.bot.d.boss && isFungus(p.def.id))))) continue; const q = this.under(p); if (!q) continue;
      const bit = this.sear(p, SCALD * STEP); if (p.bot || (bit && this.beats?.rule === 'all')) for (let i = 0; i < q.beats.length; i++) { this.beats?.touch(q.beats[i]!, p, bit); q.beats[i] = null; } if (p.alive) this.stick(p, WADE * STEP, true, STEP);
    }
  }
  /** The burning puddle it stands in. One is enough: two of them on top of each other are not hotter. */
  private under(p: PropImpl): Pool | null {
    const low = p.bot ? p.pos.y : p.center.y - p.size.y * 0.5, far = p.size.x + p.size.z;
    for (const q of this.pools) {
      if (!q.on || !q.lit || low - q.p.y - rise(q.slope, p.center.x - q.p.x, p.center.z - q.p.z) > KNEE || p.center.y + p.size.y * 0.5 < q.p.y - 0.1) continue; const x = q.p.x - p.center.x, z = q.p.z - p.center.z; if (Math.abs(x) + Math.abs(z) > (q.r + far) * 1.5) continue;
      if (p.bot) { if (Math.hypot(q.p.x - p.pos.x, q.p.z - p.pos.z) < q.r + p.bot.d.r * 0.5) return q; continue; } _a.set(x, 0, z).applyQuaternion(_q.copy(p.quat).conjugate()); if (Math.hypot(Math.max(0, Math.abs(_a.x) - p.size.x / 2), Math.max(0, Math.abs(_a.z) - p.size.z / 2)) < q.r) return q;
    }
    return null;
  }
  /** His own feet. Never in act one: nobody has any health there. */
  private wade(dt: number) {
    const w = this.w, me = w.playerPos; if (w.act === 1) return; let q: Pool | null = null; for (const x of this.pools) if (x.on && x.lit && Math.abs(x.p.y + rise(x.slope, me.x - x.p.x, me.z - x.p.z) - me.y) < 0.6 && Math.hypot(x.p.x - me.x, x.p.z - me.z) < x.r * 0.95) { q = x; break; }
    if (!q) { this.stood = this.sting = 0; return; } this.stood += dt; if (this.stood < DAWDLE || (this.sting -= dt) > 0) return; this.sting = SINGED_EVERY; const was = this.stung; this.stung = w.time; if (!w.hurt(SINGED, q.p.clone())) this.stung = was;
  }
  clear() { for (const g of this.globs) { g.on = 0; g.beat = g.last = null; } for (const q of this.pools) if (q.on) this.mop(q); for (const c of this.coats) this.peel(c); for (const n of this.nozzles) n.last = null; this.wet = false; this.batch.n = 0; this.stood = 0; }
}
