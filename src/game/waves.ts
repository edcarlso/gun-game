import * as THREE from 'three';
import { isFungus, type BotId } from '../core/catalog';
import type { Arrival, FightHud, InvasionDef, Wave } from '../core/types';
import { clamp, rand } from '../core/math';
import { getProp } from '../props';
import { GROUP, type PropImpl, type World } from './world';

/** Robots per pod, seconds to breathe between waves, and how far up things fall from. */
const CREW = 3, BREATHER = 7, SKY = 34, WARN = 1.5;
/** Seconds in which nobody scratches anybody before the core goes and fetches them, and before it writes them off. A wave always ends. */
const DULL = 16, HOPELESS = 75;
interface Job { bot: BotId; t: number; at?: number }
interface Pod { p: PropImpl; crew: BotId[]; t: number; open: boolean }
export interface InvasionHooks { alarm(): void; wave(n: number, w: Wave): void; cleared(n: number): void; won(): void }

/** Runs an invasion: the peace, the alarm, wave after wave, and the end of it. */
export class Invasion {
  phase: 'calm' | 'break' | 'fight' | 'won' = 'calm'; n = 0; /** Weight killed and planned: this is what the stars count. */ done = 0; readonly total: number; kills = 0; beaten = 0;
  private t: number; private clock = 0; private jobs: Job[] = []; private crew = new Set<PropImpl>(); private pods: Pod[] = []; private falling = 0; private points: Arrival[]; private last = -1; private dir = new THREE.Vector3(0, 1, 0); private dull = 0; private fetched = 0; private sumT = 0; private sum = 0;
  constructor(private w: World, private def: InvasionDef, private o: { cap: number; indoor: boolean; hooks: InvasionHooks; /** How they come when a level does not say. Default pod outdoors, beam indoors. */ how?: Arrival['how']; /** Go on from here: waves already beaten, robots already scrapped. */ from?: { wave: number; kills: number } }) {
    this.total = def.waves.reduce((a, x) => a + weigh(x), 0); this.points = def.arrivals ?? []; this.t = def.calm ?? 0; if (!this.t) { this.phase = 'break'; this.t = 4.5; }
    if (o.from) { this.phase = 'break'; this.t = 4.5; this.n = this.beaten = o.from.wave; this.kills = o.from.kills; this.done = def.waves.slice(0, this.n).reduce((a, x) => a + weigh(x), 0); for (let i = 0; i < this.n; i++) def.onWave?.(i, w); /* the sky has been through all that */ }
  }
  /** Robots about at once. */ set cap(n: number) { this.o.cap = n; }
  /** Nothing has happened yet and nobody is to know. */ get calm() { return this.phase === 'calm'; } /** Something is badly wrong, but it has not got here yet: no health bar, no countdown. */ get eve() { return this.phase === 'break' && !this.n && !!this.def.calm && this.t > 3.3; } get cleared() { return this.phase === 'won'; } get hudWaves() { return this.def.waves.length; }
  get pct() { return this.cleared ? 1 : clamp(this.done / (this.total || 1)); } get resting() { return this.phase === 'break' || this.phase === 'won'; }
  /** Everyone still to be killed in this wave, arrived or not. */ get left() { return this.jobs.length + this.falling + this.crew.size + this.pods.reduce((a, p) => a + p.crew.length, 0); }
  /** Something with this level's name on it is gone from the world, however it happened. */
  gone(p: PropImpl) {
    if (this.crew.delete(p)) { this.credit(p.def.id as BotId); return; } const i = this.pods.findIndex((x) => x.p === p); if (i < 0) return; const [pod] = this.pods.splice(i, 1);
    // Shot open with everybody still inside.
    if (pod!.crew.length) { const v = pod!.crew.reduce((a, id) => a + getProp(id).value, 0); for (const id of pod!.crew) this.credit(id); if (this.phase === 'fight') this.w.bonus(p.center, 'TINNED ROBOTS', v); }
  }
  private credit(id: BotId) { this.done += weight(id); this.kills++; }
  update(dt: number) {
    const w = this.w;
    if (this.phase === 'won') return;
    if (this.phase === 'calm') { if ((this.t -= dt) <= 0) this.alarm(); return; }
    this.openPods(dt); if (this.phase === 'break') { if ((this.t -= dt) <= 0) this.start(); return; }
    this.clock += dt; let live = this.falling + this.pods.reduce((a, p) => a + p.crew.length, 0); for (const b of w.bots) if (!b.def.bot!.still) live++;
    if (!live && this.jobs.length) this.clock = Math.max(this.clock, this.jobs[0]!.t - 1.5); // he was quicker than the timetable: nobody waits a minute for the second Kevin
    for (let i = 0; i < this.jobs.length && live < this.o.cap; i++) {
      const j = this.jobs[i]!; if (j.t > this.clock) continue; const load = [j.bot]; this.jobs.splice(i--, 1); if (!getProp(j.bot).bot?.boss) for (let k = i + 1; k < this.jobs.length && load.length < CREW && live + load.length < this.o.cap; k++) { const q = this.jobs[k]!; if (q.bot === j.bot && q.at === j.at && q.t - this.clock < 3) { load.push(q.bot); this.jobs.splice(k--, 1); } }
      live += load.length; this.arrive(load, j.at);
    }
    this.fetch(dt); if (!this.left) this.waveOver();
  }
  /** Somebody got hurt, so the fight is still on. */ stir() { this.dull = this.fetched = 0; }
  /** The last one is behind a wall, under a shelf or on a roof, and nothing is happening: it turns up in front of him instead. If even that does not help, it hands in its notice. */
  private fetch(dt: number) {
    if ((this.dull += dt) && (this.sumT -= dt) <= 0) { this.sumT = 0.5; let s = this.kills * -1e6; for (const b of this.crew) s += b.hp + b.def.bot!.weight; for (const b of this.crew) for (const k in b.parts) { const q = b.parts[k]!.hp; if (q > 0 && q < 1e6) s += q; } /* a core that cannot break is Infinity, and Infinity never changes */ if (Math.abs(s - this.sum) > 0.5) this.stir(); this.sum = s; } if (this.jobs.length && this.crew.size > 2) return;
    if (this.dull > HOPELESS) { for (const b of [...this.crew]) if (!b.def.bot!.boss) this.w.destroy(b, { source: 'script', foe: true }); this.stir(); return; }
    if (this.dull < DULL * (this.fetched + 1)) return; this.fetched++; for (const b of this.crew) if (this.fetched > 2 || !this.w.sees(b)) this.w.mech.relocate(b, undefined, true);
  }
  /** End the peace now. */
  alarm() { if (this.phase !== 'calm') return; const s = this.def.alarm?.(this.w); this.phase = 'break'; this.t = typeof s === 'number' ? s : 3; this.o.hooks.alarm(); }
  private start() {
    const wave = this.def.waves[this.n]!; this.phase = 'fight'; this.clock = 0; const sq = this.w.mech.squad; if (sq) { sq.wave = this.n; sq.rest = false; } this.jobs = wave.groups.flatMap((g) => Array.from({ length: g.count }, (_, i) => ({ bot: g.bot, t: (g.delay ?? 0) + i * (g.gap ?? 1.1), at: g.at }))).sort((a, b) => a.t - b.t);
    // Empties from the last wave make room, or by wave six the street is a car park.
    for (const x of [...this.pods]) if (!x.crew.length) { this.pods.splice(this.pods.indexOf(x), 1); if (x.p.alive) { this.w.fx.burst(x.p.center, 'dust', 20, 1.5); this.w.mech.beam(x.p.pos, 2); this.w.vanish(x.p); } }
    this.o.hooks.wave(this.n, wave); this.def.onWave?.(this.n, this.w);
  }
  private waveOver() {
    const sq = this.w.mech.squad; if (sq) sq.rest = true; this.beaten = ++this.n; if (this.n < this.def.waves.length) { this.phase = 'break'; this.t = BREATHER; this.o.hooks.cleared(this.n - 1); return; }
    this.phase = 'won'; this.w.ceasefire(); [...this.w.bots].forEach((b, i) => this.w.after(0.2 + i * 0.12, () => this.w.destroy(b, { source: 'script', foe: true }))); this.def.onWin?.(this.w); this.o.hooks.won();
  }

  // ── getting here ──
  private point(at?: number, big = false): Arrival { const a = this.pick(at, big), o = this.w.detour?.(a.p); return o ? { ...a, ...o } : a; }
  private pick(at?: number, big = false): Arrival {
    // The place it was told to, unless he is standing in it. A landlord does not care who is standing in it: he has a ring and 2.6 seconds to leave.
    const own = at === undefined ? undefined : this.points[at]; if (own && (big || Math.hypot(own.p[0] - this.w.playerPos.x, own.p[2] - this.w.playerPos.z) > 6)) return own; if (this.points.length) {
      // Not on top of him, not twice running, and whatever grows has to be able to get off it: the middle of the roundabout is for the landlord.
      const me = this.w.playerPos, nav = this.w.mech.nav, all = this.points.map((p, i) => ({ p, i, d: Math.hypot(p.p[0] - me.x, p.p[2] - me.z) })), walk = this.o.how === 'sprout' ? all.filter((x) => nav.reachable(x.p.p[0], x.p.p[2])) : all, some = walk.length ? walk : all, fresh = some.filter((x) => x.i !== this.last), far = fresh.length ? fresh : some, ok = far.filter((x) => x.d > 7), sq = this.w.mech.squad, off = (x: { p: Arrival }) => this.w.offView(x.p.p[0], x.p.p[2]), side = sq && !sq.wits.lane && rand(1) < sq.nerve * sq.stood ? ok.filter((x) => x.d < 24 && off(x) > 1 && off(x) < 2.5) : [], /* whoever stands looking at one door gets the other one */ pick = side.length ? side : ok, c = (pick.length ? pick : far.sort((a, b) => b.d - a.d).slice(0, 1))[Math.floor(rand(pick.length || 1))]!; this.last = c.i; return c.p;
    }
    const p = this.w.arrivals(1, this.o.indoor ? 6 : 9)[0]!; return { p: [p.x, p.y, p.z] };
  }
  private arrive(load: BotId[], at?: number) {
    const w = this.w; if (this.o.how === 'sprout') w.mech.nav.update(9, w.playerPos); /* the first wave comes before anybody has walked anywhere, and without a map they all shared one hole */
    const rooted = this.o.how === 'sprout' && !!getProp(load[0]!).bot!.boss, a = this.point(at, rooted), p = new THREE.Vector3(...(a.p as [number, number, number])), d = getProp(load[0]!).bot!, up = p.clone().setY(p.y + 0.5); let how = a.how ?? this.o.how ?? (this.o.indoor ? 'beam' : 'pod');
    if (how === 'pod' && w.raycast(up, this.dir, SKY - 2, undefined, GROUP.STATIC)) how = 'beam'; // there is a roof in the way
    if (how === 'sprout') { load.forEach((id, i) => { const b = getProp(id).bot!, q = this.beside(p, i, Math.max(1.3, b.r * 2.6)); if (!rooted && Math.hypot(q.x - w.playerPos.x, q.z - w.playerPos.z) < b.r + 2.2) { const [o] = w.arrivals(1, 7); if (o) q.copy(o); } /* not between his feet */ w.mech.sprout(this.enter(id, q, 0, true), (b.boss ? 2.6 : WARN) + i * 0.3); }); return; }
    if (how === 'walk') { load.forEach((id, i) => { this.falling++; w.after(i * 0.5, () => { this.falling--; this.enter(id, this.beside(p, i)); }); }); return; }
    if (how === 'beam') { load.forEach((id, i) => { const q = this.beside(p, i); w.warn(q, d.r + 0.5, WARN, 0x7dff5a); this.falling++; w.after(WARN + i * 0.35, () => { this.falling--; if (Math.hypot(q.x - w.playerPos.x, q.z - w.playerPos.z) < 4.5) { const o = this.points.length ? this.point() : a; if (o.how !== 'walk') q.set(o.p[0], o.p[1], o.p[2]); } /* he walked into the light: somewhere else, then */ w.mech.beam(q, d.h); this.enter(id, q, 0.45); }); }); return; }
    w.warn(p, d.boss ? d.r + 1.6 : 1.9, WARN + 0.9); w.audio.play('pod_fall', { pos: p, gain: 0.9 }); this.falling += load.length;
    w.after(WARN, () => {
      this.falling -= load.length; const high = p.clone().setY(p.y + SKY); if (d.boss) { const b = this.enter(load[0]!, high); b.bot!.grounded = false; b.bot!.vy = -26; return; }
      const pod = w.spawn('bot_pod', high, { ry: Math.atan2(w.playerPos.x - p.x, w.playerPos.z - p.z) }) as PropImpl; pod.bot!.grounded = false; pod.bot!.vy = -26; this.pods.push({ p: pod, crew: load, t: 0.7, open: false });
    });
  }
  private enter(id: BotId, at: THREE.Vector3, stun = 0, quiet = false) { const me = this.w.playerPos, d = getProp(id).bot!, p = this.w.spawn(id, d.fly !== undefined ? at.clone().setY(at.y + d.fly) : at, { ry: Math.atan2(me.x - at.x, me.z - at.z) }) as PropImpl; p.bot!.stun = stun; this.crew.add(p); if (!quiet) this.w.audio.play(isFungus(id) ? 'fun_talk' : 'bot_talk', { pos: p.center, gain: 0.6, pitch: clamp(1.7 - d.h * 0.35, 0.4, 1.6) * rand(0.9, 1.1) }); return p; }
  private beside(p: THREE.Vector3, i: number, r = 1.3) { if (!i) return p.clone(); const nav = this.w.mech.nav; for (let k = 0; k < 8; k++) { const a = i * 2.1 + k * 0.8, q = new THREE.Vector3(p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r); if (nav.reachable(q.x, q.z)) return q.setY(nav.floorAt(q.x, q.z) + p.y - nav.floorAt(p.x, p.z)); /* a hatch in the ceiling is as high for the second one */ } return p.clone(); }
  private openPods(dt: number) {
    for (const x of this.pods) {
      if (!x.p.alive || !x.p.bot!.grounded || !x.crew.length || (x.t -= dt) > 0) continue; if (!x.open) { x.open = true; x.p.state.open = true; x.t = 0.45; this.w.audio.play('bot_arm', { pos: x.p.center, gain: 0.5 }); continue; }
      x.t = 0.4; const a = x.p.bot!.yaw + rand(-0.5, 0.5), nav = this.w.mech.nav, r = 1.3, q = x.p.pos.clone(); q.x += Math.sin(a) * r; q.z += Math.cos(a) * r; q.y = nav.reachable(q.x, q.z) ? nav.floorAt(q.x, q.z) : x.p.pos.y; const b = this.enter(x.crew.shift()!, q, 0.15); b.bot!.kick.set(Math.sin(a) * 4, 0, Math.cos(a) * 4);
    }
  }

  // ── for the screen ──
  hud(h: FightHud) {
    h.wave = Math.min(this.n + 1, this.def.waves.length); h.waves = this.def.waves.length; h.title = this.def.waves[Math.min(this.n, h.waves - 1)]!.title; h.left = this.left; h.breather = this.phase === 'break' ? Math.max(0, this.t) : null;
    let boss: PropImpl | null = null; for (const b of this.w.bots) if (b.def.bot!.boss && (!boss || b.hp > boss.hp)) boss = b; h.boss = boss ? { name: boss.def.bot!.boss!, hp: clamp(boss.hp / boss.def.hp) } : null;
  }
}
const weight = (id: BotId) => getProp(id).bot?.weight ?? 1, weigh = (x: Wave) => x.groups.reduce((a, g) => a + g.count * weight(g.bot), 0);
