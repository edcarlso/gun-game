import * as THREE from 'three';
import type { FxHandle } from '../core/types';
import { clamp, rand } from '../core/math';
import type { Bell } from '../props/steel';
import type { Sheet } from '../props/sheet';
import type { World } from './world';

/** By what it is made of: seconds of jet before it catches, and seconds from then until it is on the floor. */
const KIN = { wood: { catch: 0.4, life: 2.5 }, paper: { catch: 0.15, life: 1 } } as const;
/** Fuel that nobody has lit: the most it holds and how long that takes to drip off, seconds. How fast fire gets to it, m/s. */ const FULL = 5, DRIP = 12, FRONT = 12;
/** Out of the jet this long and it cools down, by so much a second. */ const LULL = 0.3, COOL = 0.5;
/** How often it bites, seconds. Paper feels it ten times. */ const TICK = 0.1;
/** So many a frame get their black, because somebody has to go and look which corners are theirs, and so often it gets higher, seconds. */ const FRESH = 1, LOOK = 1 / 31;
/** A puddle is under it if it is no higher above it than this. As for everything else. */ const KNEE = 1.2;

interface Spot { b: Bell; s: Sheet; /** Seconds of jet so far, and since the last of it. */ heat: number; idle: number; fuel: number; dry: number; pend: boolean; lit: boolean; /** Where it caught, left or right, -1 to 1. */ side: number; /** How far gone it was when it caught, 0..1. */ was: number; life: number; bite: number; look: number; foe: boolean; fire: FxHandle | null }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), RISE = new THREE.Vector3(0, 0.8, 0);

/**
 * Wooden, paper and cloth signs on fire. They are no props, so nobody else would. Fire is only one more thing that wears a sign out: it takes `life` seconds from whole to gone, by way of `Sheet.take`,
 * so it folds, hangs and falls as if shot, and is paid for in the same place. It goes black from below meanwhile. What burns here lights nothing: no prop, no sign, no puddle.
 */
export class Tinder {
  private readonly spots: Spot[] = [];
  constructor(private w: World) {}
  /** On fire. */ get lit() { let n = 0; for (const x of this.spots) if (x.lit) n++; return n; }
  /** Something here waits for a match. */ get wet() { return this.spots.some((x) => !x.lit && x.fuel > 0); }
  /** Neither metal, nor neon tubes with nothing behind them. */ burns(b: Bell) { const { o, gone } = b.sheet; return !gone && !!o.dull && !o.bare && !o.prop; }
  private spot(b: Bell): Spot { let x = this.spots.find((q) => q.b === b); if (!x) this.spots.push((x = { b, s: b.sheet, heat: 0, idle: 0, fuel: 0, dry: 0, pend: false, lit: false, side: 0, was: 0, life: 1, bite: 0, look: 0, foe: false, fire: null })); return x; }

  // ── what lights it ──
  /** Fuel on it, or a flame that stays: `secs` of it. False: not that kind of sign. */
  touch(b: Bell, at: THREE.Vector3, lit: boolean, secs: number): boolean {
    if (!this.burns(b)) return false; const x = this.spot(b); if (x.lit) return true; if (!lit) { x.fuel = Math.min(FULL, x.fuel + secs); x.dry = DRIP; return true; }
    const hot = KIN[x.s.o.dull!].catch; x.heat = Math.min(hot, x.heat + secs); x.idle = 0; if (x.fuel > 0 || x.heat >= hot) this.kindle(b, at); return true;
  }
  /** That did it. Twelve at once, for phones: one too many has to wait until there is room, and catches as soon as the jet is on it then. */
  kindle(b: Bell, at: THREE.Vector3, foe = false) {
    if (!this.burns(b) || !this.w.spare) return; const x = this.spot(b), { s } = x, { w } = this, { w: wide, dull } = s.o; if (x.lit) return;
    x.lit = true; x.pend = false; x.foe = foe; x.was = s.worn / s.o.takes; x.life = KIN[dull!].life * rand(0.92, 1.08); x.bite = x.look = 0; x.side = clamp((2 * _a.copy(at).applyMatrix4(s.place(_m).invert()).x) / wide, -1, 1);
    w.fx.light(at, 0xff8a30, 5, 7, 0.2); w.audio.play('fuel_catch', { pos: at, gain: x.fuel > 0 ? 0.7 : 0.45, pitch: (dull === 'paper' ? 1.45 : 1.15) * rand(0.93, 1.07) });
  }
  /** Those within `r` metres, and how far. */
  private around(p: THREE.Vector3, r: number, f: (b: Bell, d: number) => void) { for (const b of this.w.bells) { if (!this.burns(b)) continue; const { w, h } = b.sheet.o; if (b.at.distanceTo(p) > r + (w + h) / 2) continue; const d = b.sheet.gap(p); if (d < r) f(b, d); } }
  /** Something next to it is burning, and has been for a while. */ spread(p: THREE.Vector3, r: number, odds: number) { this.around(p, r, (b) => { if (Math.random() < odds) this.kindle(b, p); }); }
  /** A burning puddle, for `dt` seconds: only what it reaches from below. */
  pool(p: THREE.Vector3, r: number, dt: number) { this.around(p, r + KNEE, (b) => { const y = b.sheet.middle.y - b.sheet.o.h / 2; if (y - p.y < KNEE && b.sheet.gap(_b.copy(p).setY(Math.max(p.y, y + 0.02))) < r) this.touch(b, p, true, dt); }); }
  /** Fire of any kind here: what is wet catches. */ light(p: THREE.Vector3, r: number) { for (const x of this.spots) if (!x.lit && x.fuel > 0) { const d = x.s.gap(p); if (d <= r) this.fuse(x, p, d); } }
  /** A bullet went by, from `o` along `d` for `len`. */ shoot(o: THREE.Vector3, d: THREE.Vector3, len: number) { for (const x of this.spots) if (!x.lit && x.fuel > 0) for (const t of [clamp(_a.copy(x.b.at).sub(o).dot(d), 0, len), len]) if (x.s.gap(_b.copy(o).addScaledVector(d, t)) < 0.3) { this.fuse(x, _b, 0); break; } }
  private fuse(x: Spot, p: THREE.Vector3, d: number) { if (x.pend) return; x.pend = true; const at = p.clone(); this.w.after(d / FRONT, () => { x.pend = false; if (x.fuel > 0 && this.spots.includes(x)) this.kindle(x.b, at); }); }

  // ── every frame ──
  update(dt: number) {
    let fresh = FRESH;
    for (let i = this.spots.length; i--;) {
      const x = this.spots[i]!, { s } = x; if (s.gone) { this.drop(i); continue; }
      if (!x.lit) { if ((x.idle += dt) > LULL) x.heat = Math.max(0, x.heat - COOL * dt); if (x.fuel > 0 && (x.dry -= dt) <= 0) x.fuel = 0; if (!x.fuel && !x.heat && !x.pend) this.drop(i); continue; }
      const { w } = this, { w: wide, h, takes } = s.o, size = clamp(h * 0.9, 0.35, 1.3); x.bite += dt; let done = false;
      for (; x.bite >= TICK && !done; x.bite -= TICK) done = s.take({ source: 'fire', damage: (takes * TICK) / x.life, point: _a.set(x.side * wide * 0.4, 0, 0).applyMatrix4(s.place(_m)).clone(), dir: RISE });
      const u = done ? 1 : clamp((s.worn / takes + x.bite / x.life - x.was) / Math.max(0.05, 1 - x.was)); if (done || ((x.look -= dt) <= 0 && (s.black || fresh-- > 0))) { s.scorch(u); x.look = LOOK; }
      if (done) { s.at(0, 0, 0.1, _a); w.fx.burst(_a, 'embers', 16, clamp(wide * 0.6, 0.6, 2)); w.topple(x.b, { source: 'fire', foe: x.foe }); this.drop(i); continue; }
      // Along the edge of what is black, another place every frame, on the side he can see: one fire for all of it, and a few licks more for a long one.
      const front = !s.back || _a.copy(w.playerEye).applyMatrix4(s.place(_m).invert()).z > -s.back / 2, y = (Math.min(u * 1.15, 0.92) - 0.5) * h, z = front ? 0.07 : -s.back - 0.07; s.at(rand(-0.46, 0.46) * wide, y - size * 0.15, z, _a);
      if (!x.fire && w.drawable) x.fire = w.fx.fire(_a, size); x.fire?.move?.(_a); if (Math.random() < dt * Math.min(30, 9 * wide)) w.fx.flame(s.at(rand(-0.48, 0.48) * wide, y * rand(0.7, 1) - h * 0.05, z, _a), RISE, size * rand(0.35, 0.6));
    }
  }
  /** Flames drawn here. */ get drawn() { let n = 0; for (const x of this.spots) if (x.fire) n++; return n; }
  /** Something that counts wants one of them. The black and a few licks do for a sign. */ yield() { const x = this.spots.find((q) => q.fire); if (x) { x.fire!.stop(); x.fire = null; } }
  private drop(i: number) { this.spots[i]!.fire?.stop(); this.spots.splice(i, 1); }
  clear() { while (this.spots.length) this.drop(0); }
}
