/** Seamless loops. Tonal ones use whole numbers of cycles so they repeat exactly; noisy ones are crossfaded onto themselves. */
import type { LoopName } from '../core/types';
import { type Kit, R, type Recipes } from './dsp';
import { RIP } from './gau8';
import { bubble, squelch } from './materials';
import { ROLLING } from './places';

/** Nearest frequency that completes whole cycles in the loop. */
const whole = (f: number, len: number) => Math.round(f * len) / len;
const TAU = Math.PI * 2;
/** Renders a tonal loop: runs one extra pass so filters are already in steady state, then keeps the second. */
function steady(k: Kit, len: number, make: (sec: number) => Float32Array): Float32Array { const n = Math.round(len * k.sr), b = make((n * 2) / k.sr); return b.slice(n, n * 2); }

export const LOOPS: Recipes<LoopName> = {
  ...ROLLING,
  gau8: RIP.loop,
  fire: R(1, 32000, function* (k) {
    const L = 3.4, b = k.grit(k.lp(k.noise(L, 'brown'), 420), 9, 0.55, 1); k.norm(b, 0.5); yield; k.mix(b, k.grit(k.bp(k.noise(L, 'pink'), 900, 0.5), 14, 0.7, 1), 0, 0.5); yield;
    k.scatter(70, 0, L - 0.05, 1, (t) => k.mix(b, k.exp(k.bp(k.noise(0.03), k.r(1100, 5200), 1.2), k.r(0.0008, 0.005), 0.0001), t, k.rnd() ** 3 * 2.2 + 0.15)); return k.loopify(b, 0.4, 0.62);
  }),
  // Three things at once: the roar, the flutter of something burning faster than it can breathe, and the liquid in the pipe. The last one is what makes it a hose and not a stove.
  flame: R(1, 32000, function* (k) {
    const L = 3.3, b = k.noise(L, 'pink'); k.sweep(b, 'bp', (t) => 520 + 120 * Math.sin(t * 23) + 85 * Math.sin(t * 57) + 60 * Math.sin(t * 7), 0.45); yield; k.grit(b, 33, 0.5, 1); k.norm(b); const low = k.grit(k.lp(k.noise(L, 'brown'), 175), 17, 0.55, 1); k.mix(b, k.norm(low), 0, 1); yield;
    k.mix(b, k.norm(squelch(k, L, 700, 2100, 34)), 0, 0.3); yield; k.scatter(34, 0, L - 0.1, 1, (t) => k.mix(b, bubble(k, k.r(420, 1100), k.r(0.008, 0.018)), t, k.r(0.08, 0.26))); k.mix(b, k.grit(k.hp(k.noise(L), 3200), 26, 0.4, 1), 0, 0.1); yield; return k.loopify(k.sat(b, 2.8), 0.35, 0.74);
  }),
  fuel_wet: R(1, 32000, function* (k) {
    const L = 2.6, b = k.noise(L); k.sweep(b, 'bp', (t) => 2300 + 420 * Math.sin(t * 19) + 260 * Math.sin(t * 43), 0.7); k.grit(b, 70, 0.35, 1); k.norm(b); yield; const p = k.comb(k.bp(k.noise(L, 'pink'), 620, 0.8), 310, 0.72, 0.4); k.mix(b, k.norm(p), 0, 0.45); yield;
    k.mix(b, k.norm(squelch(k, L, 500, 1700, 40)), 0, 0.5); k.scatter(46, 0, L - 0.1, 1, (t) => k.mix(b, bubble(k, k.r(480, 1500), k.r(0.006, 0.014)), t, k.r(0.1, 0.34))); return k.loopify(k.sat(b, 1.3), 0.3, 0.44);
  }),
  minigun_spin: R(1, 32000, function* (k) {
    // Pitch 1 = full speed. Gear whine over a blade-pass throb and bearing rattle.
    const L = 1, b = steady(k, L, (s) => { const x = k.buf(s); for (const [f, g] of [[96, 0.4], [288, 0.45], [576, 0.6], [582, 0.35], [1152, 0.4], [1734, 0.22], [2310, 0.12]] as const) k.mix(x, k.tone(s, f, f, 1, 'saw'), 0, g); return k.lp(x, 3800); }); yield;
    k.norm(b); k.mod(b, (t) => 0.8 + 0.2 * Math.sin(TAU * 96 * t)); const n = k.loopify(k.bp(k.noise(L + 0.2), 2600, 1.2), 0.2, 1); k.mod(n, (t) => 0.4 + 0.6 * Math.max(0, Math.sin(TAU * 48 * t))); k.mix(b, n, 0, 0.3); return k.norm(b, 0.5);
  }),
  chainsaw: R(1, 32000, function* (k) {
    const L = 1.2, f = whole(112, L), b = steady(k, L, (s) => { const x = k.tone(s, f, f, 1, 'saw'); k.mix(x, k.tone(s, f / 2, f / 2, 1, 'sq'), 0, 0.7); k.mix(x, k.tone(s, whole(f * 1.51, L), whole(f * 1.51, L), 1, 'saw'), 0, 0.35); k.sat(x, 3); k.peak(x, 780, 1.6, 8); k.peak(x, 2300, 2, 7); return k.lp(x, 5200); }); yield;
    k.norm(b); k.mod(b, (t) => 0.72 + 0.28 * Math.sin(TAU * whole(11, L) * t)); const n = k.loopify(k.hp(k.noise(L + 0.2), 1800), 0.2, 1); k.mod(n, (t) => 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * f * t))); k.mix(b, n, 0, 0.3); k.sat(b, 2); return k.norm(b, 0.66);
  }),
  // A circular saw on wings: a small angry motor and a ringing blade.
  saw: R(1, 24000, function* (k) { const L = 1, b = steady(k, L, (s) => { const x = k.tone(s, 340, 340, 1, 'saw'); k.mix(x, k.tone(s, 347, 347, 1, 'saw'), 0, 0.7); k.mix(x, k.tone(s, 1190, 1190, 1, 'saw'), 0, 0.3); return k.bp(x, 1500, 0.5); }); yield; k.norm(b); k.mix(b, k.loopify(k.bp(k.noise(L + 0.2), 4200, 3), 0.2, 1), 0, 0.25); k.mod(b, (t) => 0.8 + 0.2 * Math.sin(TAU * 17 * t)); return k.norm(b, 0.45); }),
  hum: R(1, 24000, function* (k) { const L = 1, b = k.buf(L); for (const [f, g] of [[60, 0.7], [120, 1], [180, 0.35], [240, 0.5], [360, 0.3], [480, 0.16], [723, 0.06], [1440, 0.05]] as const) k.mix(b, k.tone(L, f), 0, g); yield; k.mod(b, (t) => 0.88 + 0.12 * Math.sin(TAU * 3 * t)); return k.norm(b, 0.42); }),
  rocket_fly: R(1, 32000, function* (k) { const L = 2, b = k.noise(L, 'pink'); k.sweep(b, 'bp', (t) => 1050 + 160 * Math.sin(t * 41), 0.6); k.norm(b); yield; const l = k.lp(k.noise(L, 'brown'), 260); k.mix(b, k.norm(l), 0, 0.8); k.grit(b, 62, 0.5, 1); yield; k.mix(b, k.hp(k.noise(L), 4000), 0, 0.12); return k.loopify(k.sat(b, 2.4), 0.3, 0.64); }),
  // Lungs would be an exaggeration. Two notes a fifth apart that never agree, and air going in and out of a gas mask nobody is wearing. Four seconds, two breaths.
  fun_hum: R(1, 24000, function* (k) {
    const L = 4, b = k.buf(L); for (const [f, g] of [[110, 0.7], [110.5, 0.7], [165, 0.6], [165.75, 0.5], [220.5, 0.45], [330, 0.62], [331.5, 0.5], [495, 0.42], [660.5, 0.24]] as const) k.mix(b, k.tone(L, f), 0, g); yield; k.norm(b); k.mod(b, (t) => 0.62 + 0.24 * Math.sin(TAU * 0.5 * t) + 0.14 * Math.sin(TAU * 5 * t)); yield;
    const a = k.loopify(k.sweep(k.noise(L + 0.3, 'pink'), 'bp', (t) => 760 + 420 * Math.sin(TAU * 0.5 * t), 2.2), 0.3, 1); k.mod(a, (t) => 0.12 + 0.88 * Math.sin(TAU * 0.5 * t) ** 4); k.mix(b, a, 0, 0.55); return k.norm(b, 0.5);
  }),
  gas_leak: R(1, 32000, function* (k) { const L = 1.8, b = k.bp(k.noise(L), 5200, 0.6); k.mix(b, k.bp(k.noise(L), 2750, 14), 0, 1.1); yield; k.grit(b, 24, 0.22, 1); return k.loopify(b, 0.3, 0.45); }),
};
