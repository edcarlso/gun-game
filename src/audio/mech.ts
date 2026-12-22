/** Small mechanical noises shared by gun actions, foley and debris. All return short unnormalised buffers around +-1. */
import type { Buf, Kit, Mode } from './dsp';

/** Inharmonic partials of a stubby steel part. */
const STEEL = [1, 1.51, 2.32, 3.17, 4.43, 5.87];
export function steel(k: Kit, f: number, tau: number, spread = 0.05): Mode[] { return STEEL.map((r, i) => [k.v(f * r, spread), tau / (1 + i * 0.45), 0.9 / (1 + i * 0.4)] as const); }

/** Sharp metal tick: 1-2 ms of contact noise exciting a small part. */
export function tick(k: Kit, f = 2200, tau = 0.012, noise = 0.8): Buf {
  const b = k.modes(tau * 6 + 0.01, steel(k, f, tau), 0.6);
  return k.mix(b, k.exp(k.hp(k.noise(0.012), f * 0.8), 0.0016), 0, noise);
}
/** Two hard surfaces meeting with weight behind them. */
export function clack(k: Kit, f = 1300, weight = 0.6, tau = 0.018): Buf {
  const b = k.buf(0.16); k.mix(b, tick(k, f, tau));
  k.mix(b, k.exp(k.bp(k.noise(0.05), f * 0.7, 1.2), 0.007), 0, 0.9);
  if (weight) { k.mix(b, k.exp(k.tone(0.1, k.v(290), 130, 0.01), 0.009), 0, weight * 0.8); k.mix(b, k.exp(k.bp(k.noise(0.09), f * 0.3, 0.9), 0.014, 0.0003), 0, weight * 1.5); }
  return b;
}
/** Small oiled parts meeting in a wooden stock: all contact and body, nothing left ringing. */
export function knock(k: Kit, f = 900, body = 0.8): Buf {
  const b = k.buf(0.1); k.mix(b, k.exp(k.bp(k.noise(0.03), f * 2.6, 0.6), 0.006, 0.0002), 0, 2.4);
  k.mix(b, k.exp(k.bp(k.noise(0.06), f * 1.1, 0.8), 0.011, 0.0004), 0, 1.7); return k.mix(b, k.exp(k.tone(0.09, k.v(250), 160, 0.01), 0.009, 0.0008), 0, body * 0.4);
}
/** Metal sliding on metal. */
export function scrape(k: Kit, sec: number, f0: number, f1: number, rate = 420): Buf {
  const b = k.grit(k.noise(sec), rate, 0.85, 1.6); k.sweep(b, 'bp', (t) => f0 + (f1 - f0) * (t / sec), 1.6);
  return k.env(b, [0, 0], [sec * 0.15, 0.7], [sec * 0.8, 1], [sec, 0]);
}
/** Coil spring: fast upward chirps riding on a wobbling partial. */
export function spring(k: Kit, sec: number, f = 900): Buf {
  const b = k.buf(sec);
  for (const [m, a] of [[1, 1], [2.71, 0.5], [4.9, 0.25]] as const) k.mix(b, k.exp(k.glide(sec, (t) => f * m * (1 + 0.05 * Math.sin(t * 190) + 0.25 * Math.exp(-t * 30))), sec * 0.28), 0, a * 0.5);
  return b;
}
/** Soft bump of a hand, a boot, a magazine meeting a palm. */
export function thump(k: Kit, f0: number, f1: number, tau: number, noise = 0.5, cut = 900): Buf {
  const b = k.exp(k.tone(tau * 7, f0, f1, tau * 0.4), tau * 0.6, 0.001);
  k.mix(b, k.norm(k.exp(k.lp(k.noise(tau * 7), f0 * 1.7, 0.8), tau, 0.001)), 0, 0.75);
  return k.mix(b, k.exp(k.lp(k.noise(tau * 5, 'pink'), cut), tau * 0.6, 0.001), 0, noise * 2.2);
}
/** Air moving past something swung quickly. */
export function swish(k: Kit, sec: number, lo: number, hi: number, at = 0.5, q = 1.1): Buf {
  const arc = (t: number) => { const x = t / sec, w = x < at ? x / at : (1 - x) / (1 - at); return w > 0 ? w * w : 0; };
  return k.mod(k.sweep(k.noise(sec, 'pink'), 'bp', (t) => lo + (hi - lo) * arc(t), q), (t) => 3 * arc(t));
}
