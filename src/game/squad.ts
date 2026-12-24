import * as THREE from 'three';
import type { LevelId, PropId } from '../core/catalog';
import { clamp, rand } from '../core/math';
import type { Prop } from '../core/types';
import type { Detour } from './nav';
import type { PropImpl, World } from './world';

/** How far he may shuffle and still be standing there; how close they pass on their way round him; how many go at once and how long they wait for each other. */
const FEET = 2.2, KEEP = 5.2, CREW = 3, PATIENCE = 2.6;
/** Seconds from the ring to the roof of his skull, how many of them it is in the air, how far up it starts (it has to fit under a shop's ceiling), and the size of the ring. */
const NOTICE = 1.5, FALL = 0.7, UP = 3.1, SPOT = 2.3;
/** What he gets, what it does to somebody who is still there to sign for it, and what sending it back is worth: not what a safe is worth, or people would stand there and order safes. */
const TREATS: readonly (readonly [PropId, string, number, number])[] = [['printer', 'PRINTER', 12, 25], ['piano', 'PIANO', 18, 60], ['safe', 'SAFE', 26, 120]];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How far down the road he is, 0..1: how many of them have a plan, how soon they lose patience. Deliveries start at 0.4. `lane`: too narrow to go round anybody. `first`: seconds until the first delivery, where the usual is wrong. */
interface Wits { nerve: number; lane?: true; first?: number }
const WITS: Partial<Record<LevelId, Wits>> = {
  china_shop: { nerve: 0.1 }, gas_station: { nerve: 0.15 }, pinata_shop: { nerve: 0.2 }, museum: { nerve: 0.55 }, army_depot: { nerve: 0.65, first: 5 }, aquarium: { nerve: 0.75 }, mayan_ruins: { nerve: 0.8 },
  fireworks_factory: { nerve: 0.8 }, balloon_factory: { nerve: 0.85 }, great_wall: { nerve: 0.85, lane: true }, everything_store: { nerve: 0.9 }, amusement_park: { nerve: 0.95 }, oil_refinery: { nerve: 1 }, mars: { nerve: 1 },
};
export const wits = (id: LevelId): Wits | null => WITS[id] ?? null;

/** What one robot has been told. */
export interface Post {
  /** Nothing yet (it stands about with the others), on its way round, there and waiting, off, out in front keeping him busy, queueing behind a door. */ on: 'new' | 'round' | 'wait' | 'off' | 'bait' | 'tow';
  /** The huddle has broken up: go. */ told: boolean; side: 0 | 1; t: number; lookT: number; hp: number; way: THREE.Vector3; door: PropImpl | null;
}
export const post = (): Post => ({ on: 'new', told: false, side: 0, t: 0, lookT: 0, hp: 0, way: new THREE.Vector3(), door: null });
interface Side { x: number; z: number; field: Detour; age: number; users: number }

/** Act two only: what the robots have worked out between them. They point him out, go round both sides, wait for each other, hide behind the doorman, and lose patience with people who stand still. */
export class Squad {
  /** Seconds he has been standing there. */ camp = 0; /** The first wave of a place is for finding out. */ wave = 0; /** Between waves. */ rest = false; /** He has nothing in the gun. */ dry = false; /** For tests and nosy people. */ readonly log = { calls: 0, hits: 0, refused: 0, round: 0, there: 0, go: 0, tow: 0, duck: 0 };
  readonly nerve: number; private at = new THREE.Vector3(9e3, 0, 0); private next = 0; private treat = 0; /** Delivered in vain. */ private again = 0; private due = 0; private met = false; private dt = 0; private turn = 0; private front = NaN; private sides: [Side, Side] | null = null; private wasDry = false; private run = 0;
  /** On its way down: what, where, when it lands. */ private drop = { what: '', at: new THREE.Vector3(), t: 0 };
  constructor(private w: World, readonly wits: Wits) { this.nerve = wits.nerve; }
  /** 0 on his feet, 1 a fixture. */ get stood() { return clamp((this.camp - 2) / 4); }
  private get first() { return (this.wits.first ?? mix(10, 5.5, this.nerve)) * (this.wave ? 1 : 1.5); }
  /** Whatever is about to land on him, 1 just ordered .. 0 here. For the screen: his own feet are not on it. */
  over(me: THREE.Vector3, out: { what: string; t: number }) { const d = this.drop, on = d.t > 0 && Math.hypot(me.x - d.at.x, me.z - d.at.z) < SPOT; out.what = on ? d.what : ''; out.t = on ? d.t / NOTICE : 0; }
  /** It is over. Whatever is still in the air is only furniture. */
  off() { this.run++; this.drop.t = 0; this.camp = 0; }

  update(dt: number, list: readonly PropImpl[]) {
    const w = this.w, me = w.playerPos, N = this.nerve; this.dt = dt; this.drop.t -= dt; if (this.front !== this.front) this.front = w.playerYaw + Math.PI; this.front = wrap(this.front + wrap(w.playerYaw + Math.PI - this.front) * (1 - Math.exp(-dt / 1.5)));
    if (Math.hypot(me.x - this.at.x, me.z - this.at.z) > FEET) { this.at.copy(me); this.camp = Math.max(0, this.camp - 3); this.treat = this.again = 0; this.next = Math.max(this.next, this.camp + mix(4, 2, N)); }
    let live = 0, there = 0, out = 0, old = 0; const S = this.sides; if (S) S[0].users = S[1].users = 0;
    for (const p of list) { if (p.def.bot!.still) continue; live++; const o = p.bot!.post; if (o.on === 'round') { out++; if (S) S[o.side].users++; } else if (o.on === 'wait') { there++; old = Math.max(old, (o.t += dt)); } }
    if (this.rest) { this.camp = Math.min(this.camp, this.first - 2.5); this.next = 0; } /* a breather is not an alibi */ else if (live) this.camp += dt;
    // Everybody who is there goes together, and nobody waits for a better moment than an empty gun.
    if (there && (there >= CREW || !out || old > PATIENCE || (this.dry && !this.wasDry))) { let c: PropImpl | null = null; for (const p of list) { const o = p.bot!.post; if (o.on === 'wait') c = p; if (o.on === 'wait' || o.on === 'bait') o.on = 'off'; } this.log.go++; if (c) { w.audio.play('bot_arm', { pos: c.center, gain: 0.7, pitch: 1.3 }); w.audio.play('bot_talk', { pos: c.center, gain: 0.7, pitch: 1.5 }); } } this.wasDry = this.dry;
    if (S && out) this.scout(S, dt, me);
    if ((this.due -= dt) <= 0 && N >= 0.4 && this.camp > Math.max(this.first, this.next)) this.call(list);
  }

  // ── going round ──
  /** Where they meet on either side of him, behind something if there is anything, and the way there. One side at a time. */
  private scout(S: [Side, Side], dt: number, me: THREE.Vector3) {
    const nav = this.w.mech.nav; for (const s of S) s.age += dt; for (const s of S) if (s.field.busy) { s.field.work(3000); return; }
    for (let i = 0; i < 2; i++) {
      const s = S[i]!; if (!s.users || s.age < (s.field.to ? 0.9 : 0)) continue; const d = i ? 1 : -1; let best = -9, bx = 0, bz = 0;
      for (const k of [1.75, 1.35, 2.15, 1]) for (const r of [7.2, 9.4, 6]) { const a = this.front + d * k, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; if (!nav.reachable(x, z)) continue; const v = (nav.clear(me.x, me.z, x, z) ? 0 : 1.2) - Math.abs(k - 1.75) - Math.abs(r - 7.2) * 0.12 + (Math.hypot(x - s.x, z - s.z) < 1.6 ? 0.5 : 0); if (v > best) { best = v; bx = x; bz = z; } }
      s.age = 0; if (best === -9) { s.field.to = null; continue; } s.x = bx; s.z = bz; s.field.start(bx, bz, me, KEEP); s.field.work(3000); return;
    }
  }
  /** A walker on its way to him. Changes the goal the brain has just set. */
  steer(p: PropImpl) {
    const b = p.bot!, o = b.post, w = this.w, me = w.playerPos, id = p.def.id; if (o.on === 'off') return; if (id !== 'bot_claw' && id !== 'bot_roller') { o.on = 'off'; return; }
    const x = p.pos.x - me.x, z = p.pos.z - me.z, d = Math.hypot(x, z), stay = () => { b.goal.copy(p.pos); b.look.copy(me); b.looking = true; b.stop = 0; };
    if (d < 3.6 || (p.hp < o.hp && d < 9)) { o.on = 'off'; return; } // seen: never mind the plan
    if (o.on === 'new') {
      o.hp ||= p.hp; if (p.hp < o.hp) o.told = true; /* somebody shot the meeting */ if (id === 'bot_claw' && (o.door = this.door(p, d))) { o.on = 'tow'; o.t = 0; this.log.tow++; return; } if (this.wits.lane) { o.on = 'off'; return; }
      if (d > 8 && b.age < 3 && !o.told) { let k = 0, cx = 0, cz = 0; for (const q of w.bots) if (q.def.id === id && (q as PropImpl).bot!.post.on === 'new' && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 6) { k++; cx += q.pos.x; cz += q.pos.z; } if (k < CREW || b.age < 0.8) { stay(); if (k > 1 && Math.sin(b.age * 2.6 + p.uid * 2) > -0.3) b.look.set(cx / k, 0, cz / k); return; } } // heads together
      for (const q of w.bots) if (q.def.id === id && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 6) (q as PropImpl).bot!.post.told = true;
      o.hp = p.hp; const n = this.turn++, plan = n % 3; if (plan === 2 || (this.nerve < 0.4 && n % 2)) { o.on = 'bait'; o.t = 0; return; } const nav = w.mech.nav; this.sides ??= [{ x: 9e3, z: 0, field: nav.detour(), age: 9, users: 0 }, { x: 9e3, z: 0, field: nav.detour(), age: 9, users: 0 }]; const a = wrap(Math.atan2(x, z) - this.front); o.side = Math.abs(a) > 0.5 ? (a > 0 ? 1 : 0) : plan ? 1 : 0; o.on = 'round'; const S = this.sides[o.side]; if (!S.users) { S.field.to = null; S.field.busy = false; S.age = 9; } /* the last map is of where he used to be */ o.t = o.lookT = 0; o.way.copy(p.pos); this.log.round++;
    }
    if (o.on === 'tow') { const q = o.door!, e = Math.hypot(q.pos.x - me.x, q.pos.z - me.z) || 1; if (!q.alive || !q.parts.shield!.alive || e < 5.5 || d < 4.5 || (o.t += this.dt) > 14) { o.on = 'off'; return; } const i = p.uid % 2 ? 0.32 : -0.32, l = p.uid % 2 ? 1.35 : 2.2, ux = (q.pos.x - me.x) / e, uz = (q.pos.z - me.z) / e; b.goal.set(q.pos.x + ux * l + uz * i, q.pos.y, q.pos.z + uz * l - ux * i); b.stop = 0.1; b.look.copy(me); b.looking = true; if (Math.hypot(b.goal.x - p.pos.x, b.goal.z - p.pos.z) < 1) b.speed *= 0.6; return; }
    if (o.on === 'bait') { if ((o.t += this.dt) > 5 || d < 7) { o.on = 'off'; return; } let k = 0; for (const q of w.bots) if ((q as PropImpl).bot!.post.on === 'round') k++; if (!k && o.t > 1) { o.on = 'off'; return; } b.speed *= 0.4; return; } // look at me. No, at me
    const s = this.sides![o.side], f = s.field; if (o.on === 'wait') { stay(); return; }
    o.t += this.dt; if (!f.to) { if (o.t > 1.2) o.on = 'off'; b.speed *= 0.4; return; } const left = f.left(p.pos.x, p.pos.z);
    if (left < 1.7) { o.on = 'wait'; o.t = 0; this.log.there++; stay(); return; }
    if (o.t > 10 || (o.t < 1.3 && left > b.path + 24)) { o.on = 'off'; return; } // scenic routes only up to a point
    if ((o.lookT -= this.dt) <= 0) { o.lookT = 0.2; if (!w.mech.nav.next(p.pos.x, p.pos.z, false, o.way, f.to)) { o.on = 'off'; return; } }
    b.goal.copy(o.way); b.stop = 0; b.speed *= 1.2; b.looking = false;
  }
  /** Two of them fit behind a Doorman. */
  private door(p: PropImpl, d: number) { for (const q of this.w.bots) { if (q.def.id !== 'bot_shield' || !q.parts.shield!.alive || q.pos.distanceTo(p.pos) > 13 || q.pos.distanceTo(this.w.playerPos) < 7 || d < 6) continue; let n = 0; for (const o of this.w.bots) if ((o as PropImpl).bot!.post.door === q && (o as PropImpl).bot!.post.on === 'tow') n++; if (n < 2) return q as PropImpl; } return null; }

  // ── deliveries ──
  /** Somebody who can see him points him out, and something is sent down. No witness, no delivery. */
  private call(list: readonly PropImpl[]) {
    this.due = 0.3; const w = this.w, me = w.playerPos; let who: PropImpl | null = null, far = -999;
    for (const p of list) { const b = p.bot!; if (b.d.still || b.d.boss || b.stun > 0 || b.age < 0.8) continue; const d = p.pos.distanceTo(me), s = d - (w.offView(p.pos.x, p.pos.z) > 0.6 ? 40 : 0) + (p.def.id === 'bot_laser' ? 20 : 0); if (s > far && d < 28 && w.sees(p)) { far = s; who = p; } /* preferably where he can watch it being done */ } if (!who) return;
    const [id, what, dmg, tip] = TREATS[this.treat]!, nav = w.mech.nav, at = me.clone(), run = this.run;
    if (!this.met) { this.met = true; for (const k of [0, 0.5, -0.5]) { const x = me.x - Math.sin(w.playerYaw + k) * 3.4, z = me.z - Math.cos(w.playerYaw + k) * 3.4; if (nav.reachable(x, z) && nav.clear(me.x, me.z, x, z)) { at.set(x, nav.floorAt(x, z), z); break; } } this.next = this.camp + mix(5, 3, this.nerve); } // wrong address. The next one is not
    else { this.treat = Math.min(TREATS.length - 1, this.treat + 1); this.next = this.camp + Math.max(2.4, mix(7, 4, this.nerve) * 0.78 ** this.again++) * (this.wave ? 1 : 1.4); } // no answer: sooner next time
    this.log.calls++; const s = who.state; if (who.def.id === 'bot_laser') s.point = 1.2; else if (who.def.id === 'bot_claw') s.gloat = 0.9; else if (who.def.id === 'bot_shield') s.knock = 0.88;
    w.audio.play('bot_beep', { pos: who.center, gain: 0.8, pitch: 0.9 }); w.audio.play('pod_fall', { pos: at, gain: 0.8, pitch: 1.4 }); w.warn(at, SPOT, NOTICE, 0xffb020); this.drop.what = what; this.drop.at.copy(at); this.drop.t = NOTICE;
    w.after(NOTICE - FALL, () => {
      if (run !== this.run) return; const top = at.clone().setY(at.y + UP); w.fx.beam(at, top.clone().setY(top.y + 1), 0x8dff6a, 0.7, 0.3); const q = w.spawn(id, top, { ry: rand(6.28), asleep: false }) as PropImpl; q.paid = true; q.body.setLinvel({ x: 0, y: -(UP - 0.3 - 6 * FALL * FALL) / FALL, z: 0 }, true); w.blame(q);
      w.after(FALL, () => {
        if (run !== this.run) return; if (!q.alive) { this.drop.t = 0; this.log.refused++; this.next = Math.max(this.next, this.camp + 6); /* they have to find another one */ w.bonus(top, 'DELIVERY REFUSED', tip); return; }
        if (Math.hypot(w.playerPos.x - at.x, w.playerPos.z - at.z) < SPOT) this.log.hits++; w.destroy(q, { source: 'impact', foe: true }); w.explode(at.clone().setY(at.y + 0.3), { style: 'small', radius: SPOT, damage: 140, force: 6, hurt: dmg });
      });
    });
  }
  /** Props it needs, so the first piano does not cost him a frame. */ static readonly needs: readonly PropId[] = TREATS.map((t) => t[0]);
  /** Behind something after a volley. More often when he makes it worth the walk. */
  ducks() { return Math.random() < this.nerve * (0.35 + 0.65 * this.stood); }
  /** Desk Troopers fan out round somebody who stays put. */ fan(p: Prop) { return this.nerve * this.stood * ((p as PropImpl).uid % 2 ? 0.9 : -0.9); }
}
