import * as THREE from 'three';
import type { FightHud } from '../core/types';
import { clamp } from '../core/math';

/** Seconds without a scratch before it grows back, and how fast it does. */
const REST = 4, REGEN = 25, REGEN_BREAK = 60;
/** The most that can come off in one go, refilled per second: three robots hitting in the same frame is bad luck, not the end. */
const BURST = 45, BURST_RATE = 45;

/** The player's 100 hit points. Only exists where there are robots. */
export class Health {
  hp = 100; dead = false; private since = 9; private room = BURST; private beat = 0; /** Share of every hit that gets through. */ guard = 1;
  readonly hits = Array.from({ length: 4 }, () => ({ a: 0, t: 0, from: new THREE.Vector3() }));
  constructor(private immortal: boolean, private on: { hurt(n: number): void; dead(): void; beat(k: number): void }) {}
  /** Takes what it can. False when nothing got through. */
  hurt(n: number, from: THREE.Vector3): boolean {
    if (this.dead || !(n > 0)) return false; const take = Math.min(n * this.guard, this.room); if (take < 0.5) return false; this.room -= take; this.since = 0;
    const h = this.hits.find((x) => x.t > 0 && x.from.distanceToSquared(from) < 4) ?? this.hits.reduce((a, x) => (x.t < a.t ? x : a)); h.from.copy(from); h.t = 1;
    this.hp -= take; if (this.hp <= 0) { this.hp = this.immortal ? 1 : 0; if (!this.immortal) { this.dead = true; this.on.dead(); } } this.on.hurt(take); return true;
  }
  update(dt: number, resting: boolean, at: THREE.Vector3, yaw: number, hud: FightHud) {
    this.since += dt; this.room = Math.min(BURST, this.room + BURST_RATE * dt); if (!this.dead && this.hp < 100 && (resting || this.since > REST)) this.hp = Math.min(100, this.hp + (resting ? REGEN_BREAK : REGEN) * dt);
    if (!this.dead && this.hp < 35) { this.beat -= dt; if (this.beat <= 0) { this.beat = 0.55 + this.hp / 70; this.on.beat(1 - this.hp / 50); } } else this.beat = 0;
    hud.hp = clamp(this.hp / 100); hud.immortal = this.immortal; this.hits.forEach((h, i) => { h.t = Math.max(0, h.t - dt * 0.9); const o = hud.hits[i]!; o.t = h.t; if (h.t > 0) o.a = bearing(h.from, at, yaw); });
  }
}
/** Angle from straight ahead to a point, clockwise, -PI..PI. */
export const bearing = (to: THREE.Vector3, at: THREE.Vector3, yaw: number) => { const a = Math.atan2(-(to.x - at.x), -(to.z - at.z)) - yaw; return -Math.atan2(Math.sin(a), Math.cos(a)); };
