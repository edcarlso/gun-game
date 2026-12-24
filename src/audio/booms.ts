/** Explosions: blast wave, roiling fireball, sub, then everything that used to be there coming back down. */
import type { SfxName } from '../core/types';
import { type Buf, type Job, type Kit, R, type Recipes } from './dsp';
import { tick } from './mech';

export type BoomName = Extract<SfxName, `boom_${string}`>;

interface Boom { len: number; peak: number; T: number; bright: number; dark: number; body: number; sub: [number, number, number, number]; drive: number; rumble: [number, number]; debris: number; slaps: [number, number][] }

function* boom(k: Kit, s: Boom): Job {
  const a = k.buf(s.len);
  k.mix(a, k.blast(k.v(s.T, 0.1)), 0, 2); k.mix(a, k.exp(k.hp(k.noise(0.12), 1600), 0.016), 0, 0.9);
  k.mix(a, k.exp(k.fall(k.noise(Math.min(s.len, s.body * 7)), s.bright, s.dark, s.body * 0.5), s.body, 0.0006, s.body * 0.2), 0, 2.1); yield;
  const [f0, f1, g, d] = s.sub; k.mix(a, k.punch(Math.min(s.len, d * 7), k.v(f0), k.v(f1), g, d), 0, 1.5); yield;
  k.sat(a, s.drive, 0.1); yield;
  // Fireball: low noise boiling at 10-25 Hz, never a smooth fade.
  const roll = k.grit(k.lp(k.noise(s.len, 'brown'), k.v(330)), 16, 0.7, 1); yield; k.norm(roll); k.exp(roll, s.rumble[1], 0.03); k.mix(a, roll, 0.01, s.rumble[0]); yield;
  const air = k.fall(k.noise(s.len, 'pink'), 2600, 420, s.rumble[1]); yield; k.exp(air, s.rumble[1] * 0.7, 0.02); k.mix(a, air, 0, s.rumble[0] * 0.9); yield;
  for (const [t, g2] of s.slaps) { const L = Math.min(s.len - t, 0.9); if (L <= 0.1) continue; const e = k.lp(k.noise(L, 'pink'), 1500 * Math.exp(-t)); k.exp(e, 0.08 + t * 0.15, 0.02 + t * 0.03); k.mix(a, e, k.v(t, 0.08), g2 * 3); yield; }
  yield* debris(k, a, s.debris, 0.12, s.len * 0.8);
  return k.finish(k.sat(a, 1.6), s.peak, Math.min(0.8, s.len * 0.25));
}
/** Pebbles, bolts, planks and the occasional hubcap. */
function* debris(k: Kit, a: Buf, n: number, t0: number, t1: number): Job {
  for (let i = 0; i < n; i++) {
    const u = k.rnd() ** 1.4, t = t0 + (t1 - t0) * u, g = k.r(0.04, 0.2) * (1 - u * 0.7), kind = k.rnd();
    if (kind < 0.55) k.mix(a, k.exp(k.bp(k.noise(0.05), k.r(500, 3500), 1.4), k.r(0.003, 0.011)), t, g * 2);
    else if (kind < 0.8) k.mix(a, tick(k, k.r(700, 3200), k.r(0.01, 0.04)), t, g * 0.8);
    else k.mix(a, k.exp(k.tone(0.12, k.r(150, 320), 90, 0.02), 0.018), t, g * 1.6);
    if (i % 12 === 11) yield;
  }
  return a;
}

export const BOOMS: Recipes<BoomName> = {
  boom_small: R(4, 32000, (k) => boom(k, { len: 1.15, peak: 0.86, T: 0.003, bright: 7500, dark: 420, body: 0.1, sub: [150, 44, 0.035, 0.15], drive: 5, rumble: [0.22, 0.2], debris: 12, slaps: [[0.15, 0.09]] })),
  boom_big: R(3, 32000, (k) => boom(k, { len: 2.3, peak: 0.95, T: 0.006, bright: 6500, dark: 260, body: 0.2, sub: [120, 32, 0.06, 0.32], drive: 7, rumble: [0.36, 0.45], debris: 34, slaps: [[0.2, 0.12], [0.48, 0.07]] })),
  boom_huge: R(2, 32000, (k) => boom(k, { len: 3.7, peak: 1, T: 0.01, bright: 6000, dark: 190, body: 0.36, sub: [105, 26, 0.09, 0.55], drive: 9, rumble: [0.5, 0.8], debris: 60, slaps: [[0.26, 0.17], [0.62, 0.12], [1.2, 0.07]] })),
  boom_nuke: R(1, 24000, function* (k) {
    const a = yield* boom(k, { len: 7, peak: 1, T: 0.022, bright: 7000, dark: 130, body: 0.8, sub: [90, 20, 0.16, 1.2], drive: 11, rumble: [0.75, 1.9], debris: 70, slaps: [[0.5, 0.26], [1.1, 0.2], [2, 0.14], [3.2, 0.08]] });
    yield;
    // Second front: the air rushing back in.
    const s = k.noise(2.6, 'pink'); k.sweep(s, 'lp', (t) => 200 + 1500 * Math.exp(-(((t - 0.9) / 0.4) ** 2)), 0.9); k.env(s, [0, 0], [0.8, 1], [1.2, 0.7], [2.6, 0]); k.mix(a, k.norm(s), 0.55, 0.4); yield;
    return k.finish(k.sat(a, 1.8), 1, 1.6);
  }),
  // The big one with the reverb taken away: crack, one deep knock, and the air falling back in. Short enough to do again in a second.
  boom_nukelet: R(3, 32000, function* (k) {
    const a = yield* boom(k, { len: 2.1, peak: 1, T: 0.008, bright: 8000, dark: 170, body: 0.17, sub: [112, 27, 0.075, 0.42], drive: 8, rumble: [0.42, 0.36], debris: 14, slaps: [[0.24, 0.14], [0.55, 0.08]] }); yield;
    k.mix(a, k.exp(k.hp(k.noise(0.06), 2400), 0.008), 0, 0.5); const s = k.noise(0.9, 'pink'); k.sweep(s, 'lp', (t) => 180 + 1300 * Math.exp(-(((t - 0.3) / 0.14) ** 2)), 0.9); k.env(s, [0, 0], [0.26, 1], [0.45, 0.6], [0.9, 0]); k.mix(a, k.norm(s), 0.16, 0.26); yield;
    return k.finish(k.sat(a, 1.5), 0.96, 0.6);
  }),
};
