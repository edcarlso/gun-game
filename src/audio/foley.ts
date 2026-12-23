/** Hands-on gun noises. Close-miked, exaggerated, and always at least two parts metal. */
import type { SfxName } from '../core/types';
import { type Buf, type Kit, R, type Recipes } from './dsp';
import { clack, knock, scrape, spring, swish, thump, tick } from './mech';

export type FoleyName = Extract<SfxName, 'mag_out' | 'mag_in' | 'mag_drop' | 'slide_back' | 'slide_release' | 'bolt_open' | 'bolt_close' | 'bolt22_open' | 'bolt22_close' | 'pump' | 'shell_in' | 'cylinder_open' | 'cylinder_close' | 'cylinder_spin' | 'break_open' | 'break_close' | 'lever_cock' | 'belt_rattle' | 'cover_open' | 'cover_slam' | 'rocket_in' | 'charge_up' | 'dry_fire' | 'whoosh' | 'slap' | 'casing' | 'toast_pop' | 'twirl' | 'servo'>;

/** Place layers at times: [when, gain, sound]. Slight timing jitter keeps repeats human. */
function seq(k: Kit, len: number, peak: number, ...ev: [number, number, Buf][]): Buf {
  const b = k.buf(len); for (const [t, g, s] of ev) k.mix(b, s, t ? k.v(t, 0.05) : 0, g);
  return k.finish(k.sat(b, 1.9), peak, 0.04);
}
const S = 44100;

export const FOLEY: Recipes<FoleyName> = {
  // Magazines and slides are thick steel in a fist: knocks and thumps, a dark scrape, and next to nothing left ringing.
  mag_out: R(3, S, function* (k) { return seq(k, 0.3, 0.6, [0, 1.1, knock(k, 820, 0.9)], [0.022, 0.6, scrape(k, 0.11, 420, 1150, 300)], [0.125, 1.1, knock(k, 520, 1.6)], [0.126, 0.6, thump(k, 170, 85, 0.02, 0.7, 700)]); }),
  mag_in: R(3, S, function* (k) { return seq(k, 0.36, 0.76, [0, 0.55, scrape(k, 0.085, 1100, 480, 320)], [0.086, 1.5, knock(k, 560, 1.8)], [0.088, 1.5, thump(k, 165, 70, 0.03, 0.9, 800)], [0.116, 0.8, knock(k, 1050, 0.8)]); }),
  mag_drop: R(3, S, function* (k) { return seq(k, 0.55, 0.55, [0, 1, clack(k, 430, 1.4, 0.016)], [0.11, 0.6, clack(k, 560, 0.8, 0.013)], [0.18, 0.4, knock(k, 620, 1)], [0.225, 0.25, knock(k, 800, 0.6)]); }),
  slide_back: R(3, S, function* (k) { return seq(k, 0.24, 0.66, [0, 0.7, knock(k, 700, 0.8)], [0.004, 0.75, scrape(k, 0.085, 600, 1500, 380)], [0.084, 1.5, knock(k, 640, 1.6)], [0.085, 0.8, thump(k, 190, 90, 0.018, 0.8, 900)]); }),
  slide_release: R(3, S, function* (k) { return seq(k, 0.3, 0.76, [0, 0.7, knock(k, 900, 0.6)], [0.008, 0.6, scrape(k, 0.04, 1500, 700, 420)], [0.044, 2.4, knock(k, 760, 1.6)], [0.045, 0.9, clack(k, 520, 1.2, 0.01)], [0.046, 0.75, thump(k, 185, 80, 0.024, 0.9, 900)]); }),
  bolt_open: R(3, S, function* (k) { return seq(k, 0.36, 0.68, [0, 1, clack(k, 1700, 0.4, 0.012)], [0.055, 1.1, scrape(k, 0.12, 1100, 2700, 560)], [0.172, 1.2, clack(k, 1050, 0.8, 0.022)]); }),
  bolt_close: R(3, S, function* (k) { return seq(k, 0.36, 0.74, [0, 1, scrape(k, 0.11, 2700, 1200, 560)], [0.108, 1.2, clack(k, 1250, 0.8, 0.02)], [0.172, 1.5, clack(k, 820, 1.3, 0.024)]); }),
  bolt22_open: R(3, S, function* (k) { return seq(k, 0.26, 0.4, [0, 0.8, knock(k, 1150, 0.4)], [0.045, 0.5, k.env(k.sweep(k.noise(0.1), 'bp', (t) => 1500 + t * 9000, 0.8), [0, 0], [0.03, 0.8], [0.08, 1], [0.1, 0])], [0.142, 1.2, knock(k, 820, 0.9)]); }),
  bolt22_close: R(3, S, function* (k) { return seq(k, 0.28, 0.46, [0, 0.5, k.env(k.sweep(k.noise(0.09), 'bp', (t) => 2500 - t * 10000, 0.8), [0, 0], [0.02, 0.8], [0.07, 1], [0.09, 0])], [0.088, 1, knock(k, 900, 0.8)], [0.15, 1.4, knock(k, 640, 1.3)]); }),
  pump: R(4, S, function* (k) {
    const up = scrape(k, 0.08, 700, 2000, 380), down = scrape(k, 0.08, 2000, 800, 380); yield; // ch-CHAK
    return seq(k, 0.46, 0.82, [0, 1.3, up], [0.078, 1.5, clack(k, 900, 1.2, 0.024)], [0.08, 0.7, thump(k, 230, 110, 0.02)], [0.19, 1.2, down], [0.262, 2, clack(k, 680, 1.8, 0.028)], [0.264, 1, thump(k, 190, 85, 0.026)], [0.275, 0.6, tick(k, 2400, 0.014)]);
  }),
  shell_in: R(4, S, function* (k) { return seq(k, 0.26, 0.62, [0, 0.8, clack(k, 1900, 0.3, 0.01)], [0.018, 0.8, scrape(k, 0.07, 1500, 3000, 420)], [0.088, 1.2, clack(k, 1200, 0.9, 0.016)], [0.094, 0.3, spring(k, 0.1, 1700)]); }),
  cylinder_open: R(3, S, function* (k) { return seq(k, 0.26, 0.6, [0, 0.8, tick(k, 2700, 0.008)], [0.026, 0.6, scrape(k, 0.05, 1800, 2600, 700)], [0.075, 1.2, clack(k, 1350, 0.8, 0.026)]); }),
  cylinder_close: R(3, S, function* (k) { return seq(k, 0.28, 0.74, [0, 0.35, swish(k, 0.06, 500, 1500)], [0.05, 1.7, clack(k, 1100, 1.3, 0.03)], [0.066, 0.7, tick(k, 2900, 0.014)]); }),
  cylinder_spin: R(3, S, function* (k) {
    const b = k.buf(1.05); let t = 0, d = 0.017, i = 0; // ratchet slowing down
    while (t < 0.92) { k.mix(b, tick(k, k.v(3300, 0.05), 0.006), t, 0.7 * (1 - t * 0.6)); t += d; d *= 1.052; if (++i % 8 === 0) yield; }
    k.mix(b, k.env(k.bp(k.noise(0.8), 2600, 3), [0, 0], [0.05, 0.4], [0.8, 0]), 0, 1); return k.finish(b, 0.55, 0.05);
  }),
  break_open: R(3, S, function* (k) { return seq(k, 0.42, 0.7, [0, 0.9, clack(k, 1500, 0.6, 0.014)], [0.05, 0.6, scrape(k, 0.12, 600, 1000, 240)], [0.17, 1.5, clack(k, 640, 1.7, 0.034)], [0.172, 0.8, thump(k, 170, 80, 0.03)]); }),
  break_close: R(3, S, function* (k) { return seq(k, 0.36, 0.84, [0, 0.4, swish(k, 0.08, 300, 1100, 0.8)], [0.07, 2, clack(k, 600, 2, 0.036)], [0.071, 1.4, thump(k, 180, 70, 0.035, 0.9)], [0.092, 0.8, tick(k, 2200, 0.018)]); }),
  lever_cock: R(3, S, function* (k) { return seq(k, 0.44, 0.76, [0, 1.1, clack(k, 1250, 0.8, 0.018)], [0.03, 0.9, scrape(k, 0.08, 900, 2300, 480)], [0.105, 1.1, clack(k, 950, 1, 0.022)], [0.19, 0.9, scrape(k, 0.06, 2300, 1100, 480)], [0.25, 1.7, clack(k, 760, 1.5, 0.026)], [0.268, 0.5, tick(k, 2600, 0.012)]); }),
  belt_rattle: R(3, S, function* (k) {
    const b = k.buf(0.75); for (let i = 0; i < 24; i++) { const t = i * 0.027 + k.r(0, 0.014); k.mix(b, tick(k, k.r(2600, 5200), k.r(0.008, 0.024)), t, k.r(0.25, 0.8) * (1 - (i / 24) * 0.4)); if (i % 8 === 7) yield; }
    k.mix(b, k.env(k.grit(k.bp(k.noise(0.68), 4200, 1), 200, 1), [0, 0], [0.05, 0.6], [0.68, 0]), 0, 0.6); return k.finish(b, 0.56, 0.06);
  }),
  cover_open: R(3, S, function* (k) { return seq(k, 0.42, 0.64, [0, 1, clack(k, 1700, 0.5, 0.012)], [0.04, 0.5, scrape(k, 0.14, 500, 900, 180)], [0.19, 1.2, clack(k, 560, 1, 0.045)]); }),
  cover_slam: R(3, S, function* (k) { return seq(k, 0.5, 0.86, [0, 2, clack(k, 430, 2.2, 0.05)], [0, 1.5, thump(k, 170, 62, 0.045, 1)], [0.012, 0.9, clack(k, 1300, 0.6, 0.024)], [0.05, 0.35, tick(k, 2600, 0.03)]); }),
  rocket_in: R(3, S, function* (k) {
    const slide = k.comb(scrape(k, 0.26, 420, 900, 260), 160, 0.7); k.norm(slide, 0.9); yield; // sliding down a pipe
    return seq(k, 0.66, 0.8, [0, 1, slide], [0.255, 1.8, clack(k, 480, 2, 0.045)], [0.257, 1.5, thump(k, 140, 58, 0.05)], [0.35, 0.7, clack(k, 1500, 0.3, 0.014)]);
  }),
  charge_up: R(2, 32000, function* (k) {
    // Rises for ~1 s then hangs; the railgun shot cuts in over the top.
    const f = (t: number) => 90 * 2 ** (4.2 * Math.min(1, t / 0.95) ** 1.4), L = 1.35, b = k.glide(L, f, 'saw'); yield; k.sweep(b, 'lp', (t) => 300 + f(t) * 3, 2.4);
    k.mix(b, k.glide(L, (t) => f(t) * 2.01), 0, 0.6); yield; k.mod(b, (t) => 0.72 + 0.28 * Math.sin(t * (60 + t * 160)));
    const c = k.grit(k.hp(k.noise(L), 4000), 120, 1, 7); k.env(c, [0, 0], [0.9, 1.2], [L, 0.2]); k.mix(b, c); k.env(b, [0, 0], [0.08, 0.3], [0.95, 1], [L, 0]); return k.finish(k.sat(b, 1.8), 0.6, 0.2);
  }),
  dry_fire: R(3, S, function* (k) { return seq(k, 0.12, 0.5, [0, 1, tick(k, 3100, 0.007)], [0.011, 0.9, clack(k, 1900, 0.35, 0.009)]); }),
  whoosh: R(4, 32000, function* (k) { return k.finish(swish(k, k.r(0.26, 0.34), 260, 2100, 0.55), 0.6, 0.03); }),
  slap: R(4, S, function* (k) { return seq(k, 0.16, 0.7, [0, 1.8, k.exp(k.bp(k.noise(0.06), 1500, 0.6), 0.006, 0.0002)], [0.001, 1, thump(k, 280, 120, 0.018, 1, 1400)]); }),
  casing: R(6, S, function* (k) {
    const b = k.buf(0.6), f = k.r(3400, 5200); let t = 0, d = k.r(0.09, 0.15), g = 1; // tink, tink-tink-tinktink
    while (t < 0.45 && g > 0.06) { k.addModes(b, t, [[k.v(f, 0.02), 0.03, 1], [k.v(f * 1.62, 0.02), 0.02, 0.7], [k.v(f * 2.2, 0.02), 0.013, 0.4]], g * 0.6); k.mix(b, k.exp(k.hp(k.noise(0.006), 5000), 0.001), t, g * 0.5); t += d; d *= 0.6; g *= 0.58; if (d < 0.012) break; }
    return k.finish(b, 0.34, 0.05);
  }),
  toast_pop: R(3, S, function* (k) { return seq(k, 0.5, 0.68, [0, 1.2, clack(k, 1400, 1, 0.014)], [0.004, 0.9, spring(k, 0.34, k.v(700))], [0.006, 0.8, scrape(k, 0.05, 2200, 4600, 500)], [0.02, 0.5, k.exp(k.glide(0.1, (t) => 300 + 3600 * t), 0.02)]); }),
  twirl: R(3, 32000, function* (k) { const b = k.buf(0.72); for (let i = 0; i < 4; i++) { k.mix(b, swish(k, 0.17, 380, 1700 + i * 160, 0.5), i * 0.15, 0.75 + i * 0.08); k.mix(b, tick(k, 2800, 0.004), i * 0.15 + 0.08, 0.07); yield; } return k.finish(b, 0.52, 0.05); }),
  servo: R(3, 32000, function* (k) {
    const b = k.glide(0.34, (t) => 190 + 330 * Math.sin(Math.min(1, t / 0.3) * Math.PI) ** 0.6, 'sq'); k.bp(b, 1400, 0.8); k.mix(b, k.glide(0.34, (t) => 760 + 900 * Math.sin(Math.min(1, t / 0.3) * Math.PI)), 0, 0.25); yield;
    k.env(b, [0, 0], [0.02, 1], [0.27, 0.9], [0.33, 0]); k.mix(b, tick(k, 1700, 0.01), 0.3, 0.9); return k.finish(b, 0.46, 0.02);
  }),
};
