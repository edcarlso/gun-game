import type * as THREE from 'three';
import { clamp, rand } from '../core/math';
import { SPR } from './atlas';
import { col, type Ctx } from './ctx';

/** Rounds in the air, and those of them that have come off something hard and are on their way out. A slot is a line for the smoke, two for the round and a point for its nose. */
const N = 64, RICO = 16, F = 14;
/** Lines and points of one frame, over and above those of `EXTRA`. */ export const GLOWS = (N + RICO) * 4;
/** Slow enough to follow, quick enough to arrive with the damage: seconds to get going, and metres a second from there on. */ const OFF = 0.05, SPEED = 190;
/** Seconds the path glows after it, and how long the burning bit is, metres. */ const AFTER = 0.26, TAIL = 8;

/** Tracer rounds: a fat bar of light with a nose, that takes its time, and the line it has drawn. From fifty a second up the bars overlap, and it is a rope. */
export class Glow {
  private t = new Float32Array((N + RICO) * F); // from3 dir3 len age time width rgb hop
  constructor(private c: Ctx) {}
  /** In the air. */ get live() { let n = 0; for (let i = 0; i < N + RICO; i++) if (this.t[i * F + 6]) n++; return n; }
  /** Seconds until it gets there. `late`: it is a ricochet, and starts in so many. Full is full: nobody misses one in a rope, but cutting one short shows. */
  add(a: THREE.Vector3, b: THREE.Vector3, color: number, width: number, late?: number): number {
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z), hop = late !== undefined, time = hop ? l / 55 : OFF + l / SPEED; if (l < 0.3) return time;
    const { t } = this, from = hop ? N : 0, to = hop ? N + RICO : N; let at = -1, n = 0; for (let i = from; i < to; i++) if (t[i * F + 6]) n++; else at = i; if (at < 0 || (!hop && Math.random() > (1 - n / N) * 3)) return time;
    const h = col(color), o = at * F; t[o] = a.x; t[o + 1] = a.y; t[o + 2] = a.z; t[o + 3] = x / l; t[o + 4] = y / l; t[o + 5] = z / l; t[o + 6] = l; t[o + 7] = hop ? -late : rand(0, 0.012); t[o + 8] = time; t[o + 9] = clamp(width, 0.4, 2.5); t[o + 10] = h.r; t[o + 11] = h.g; t[o + 12] = h.b; t[o + 13] = hop ? 1 : 0; return time;
  }
  draw(dt: number) {
    const { t, c } = this, { sp, cam } = c, thin = Math.min(1, Math.sqrt(4 / this.live)); // the more lines, the fainter each: he has to see what he is shooting at
    for (let i = 0; i < N + RICO; i++) {
      const o = i * F, len = t[o + 6]!; if (!len) continue; const age = t[o + 7]!, time = t[o + 8]!, hop = t[o + 13]! > 0; t[o + 7] = age + dt; if (age < 0) continue; if (age > time + AFTER) { t[o + 6] = 0; continue; }
      const x = t[o]!, y = t[o + 1]!, z = t[o + 2]!, dx = t[o + 3]!, dy = t[o + 4]!, dz = t[o + 5]!, r = t[o + 10]!, g = t[o + 11]!, b = t[o + 12]!, k = hop ? clamp(1.25 - age / time) : 1, go = Math.min(1, (age + 0.012) / time) * len, tail = hop ? 1.6 : TAIL, head = Math.min(len, go), back = Math.max(0, (hop ? go : ((age + 0.012) / time) * len) - tail);
      // It gets smaller on its way out, so that one sees it go, but never so small that a phone shows a hair.
      const m = (head + Math.min(back, head)) / 2, d = Math.hypot(x + dx * m - cam.x, y + dy * m - cam.y, z + dz * m - cam.z), w = Math.min(t[o + 9]! * (hop ? 0.04 : 0.14) + d * (hop ? 0.009 : 0.015), d * 0.045), dim = (age < time ? 0.7 : 0.7 * (1 - (age - time) / AFTER)) * k * (hop ? 1 : thin);
      // Colour first and nearly solid, so that it is as red against the sky as in a cellar; then the hot wire in it.
      sp.seg(x, y, z, x + dx * head, y + dy * head, z + dz * head, w * 0.75, r * 0.8, g * 0.8, b * 0.8, dim, SPR.plus, 0.25, -1, hop ? 0 : 0.3);
      if (back >= head || (hop && age > time)) continue; const ax = x + dx * back, ay = y + dy * back, az = z + dz * back, bx = x + dx * head, by = y + dy * head, bz = z + dz * head;
      sp.line(ax, ay, az, bx, by, bz, w * 2, r * 0.85, g * 0.85, b * 0.85, k, SPR.plus, true); sp.line(ax, ay, az, bx, by, bz, w * 0.5, r + 0.9, g + 0.9, b + 0.6, k, SPR.streak, true);
      sp.point(bx, by, bz, w * 1.5, r * 1.4, g * 1.4, b * 1.4, k, SPR.dot, 0, 0.3);
    }
  }
  clear() { this.t.fill(0); }
}
