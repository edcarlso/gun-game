/** The flamethrower, apart from its roar (loops.ts). The weight is down where a phone cannot go, so every one of these also says its piece between 400 and 3000 Hz. */
import type { SfxName } from '../core/types';
import { type Buf, type Kit, R, type Recipes } from './dsp';
import { bubble, snap, squelch } from './materials';
import { thump, tick } from './mech';

export type FuelSfx = Extract<SfxName, 'flame_start' | 'flame_stop' | 'fuel_catch' | 'tank_off' | 'short_out'>;
const TAU = Math.PI * 2;
/** Air rushing in, then everything at once. `at`: when it peaks. */
const fwoomp = (k: Kit, L: number, at: number, hi: number, lo: number, tau: number): Buf => { const b = k.sweep(k.noise(L, 'pink'), 'lp', (t) => (t < at ? 300 + (hi - 300) * (t / at) ** 2 : lo + (hi - lo) * Math.exp(-(t - at) / tau)), 0.9); k.grit(b, 24, 0.4, 1); k.mod(b, (t) => (t < at ? (t / at) ** 1.6 : Math.exp(-(t - at) / (tau * 1.5)))); return k.norm(b); };

export const FUEL: Recipes<FuelSfx> = {
  // Click. Click. Oh good.
  flame_start: R(3, 32000, function* (k) {
    const b = k.buf(0.75); k.mix(b, tick(k, k.v(3100), 0.006), 0.002, 0.3); k.mix(b, tick(k, k.v(2700), 0.008), 0.055, 0.42); k.mix(b, k.exp(k.hp(k.noise(0.03), 4200), 0.006), 0.057, 0.3); yield;
    k.mix(b, fwoomp(k, 0.6, 0.045, 3600, 420, 0.1), 0.07, 1); k.mix(b, k.punch(0.4, 150, 48, 0.04, 0.09), 0.1, 0.8); yield; return k.finish(k.sat(b, 1.9), 0.8, 0.15);
  }),
  // The valve shuts, the pipe swallows, and the rest ends up on his shoes.
  flame_stop: R(3, 32000, function* (k) {
    const b = k.buf(0.85); k.mix(b, k.exp(k.fall(k.noise(0.4, 'pink'), 2400, 260, 0.07), 0.08, 0.004), 0, 1.3); k.mix(b, thump(k, 420, 170, 0.02, 0.5, 1400), 0.05, 0.5); yield;
    k.mix(b, k.exp(k.glide(0.2, (t) => 210 + 420 * Math.exp(-t / 0.05)), 0.05, 0.004), 0.075, 0.6); k.mix(b, k.exp(squelch(k, 0.16, 380, 1300, 40), 0.04, 0.004), 0.08, 1); yield;
    let t = 0.27; for (let i = 0; i < 4; i++) { k.mix(b, bubble(k, k.r(620, 1250), k.r(0.008, 0.015)), t, 0.36 - i * 0.06); t += k.r(0.07, 0.15); } return k.finish(b, 0.5, 0.05);
  }),
  // Soft and deep: it was lying there quite peacefully.
  fuel_catch: R(4, 32000, function* (k) {
    const b = k.buf(0.95); k.mix(b, k.punch(0.7, 120, 40, 0.06, 0.16), 0.02, 0.75); k.mix(b, fwoomp(k, 0.9, 0.07, 3400, 380, 0.17), 0, 1.3); yield;
    k.scatter(16, 0.08, 0.8, 1.3, (t, u) => k.mix(b, snap(k, k.r(1200, 4200), 1.2, k.r(0.001, 0.004)), t, 0.4 * (1 - u * 0.6))); return k.finish(k.sat(b, 1.7), 0.78, 0.2);
  }),
  // Two turns of a thread, then it says what it thinks of the job.
  tank_off: R(2, 32000, function* (k) {
    const b = k.buf(0.8); for (let i = 0; i < 9; i++) k.mix(b, tick(k, k.v(1500 + i * 90, 0.04), 0.007), 0.005 + i * 0.019, 0.22 + i * 0.03); const s = k.grit(k.glide(0.19, (t) => 480 + 900 * t, 'saw'), 95, 0.9, 2); k.bp(s, 1500, 1.4); k.mix(b, k.exp(s, 0.2, 0.02), 0, 0.5); yield;
    k.mix(b, thump(k, 520, 240, 0.014, 0.5, 1800), 0.19, 0.7); const g = k.sweep(k.noise(0.6), 'bp', (t) => 900 + 4200 * Math.exp(-t / 0.14), 0.9); k.mix(b, k.norm(k.exp(g, 0.13, 0.008)), 0.195, 0.8); yield; return k.finish(b, 0.6, 0.12);
  }),
  // Something behind the eyes has melted, and it was load-bearing.
  short_out: R(4, 32000, function* (k) {
    const L = 0.62, b = k.buf(L), f = k.v(118, 0.08), z = k.glide(L, (t) => f * (1 + 0.5 * Math.exp(-t / 0.06)), 'saw'); k.grit(z, 46, 1, 3); k.hp(z, 700); k.mix(b, k.norm(k.exp(z, 0.13, 0.001)), 0, 0.75); yield;
    k.scatter(13, 0, 0.42, 1.2, (t) => k.mix(b, snap(k, k.r(1800, 6000), 0.8, k.r(0.001, 0.005)), t, k.r(0.5, 1.2))); yield;
    const w = k.glide(L, (t) => 240 + 1150 * Math.exp(-t / 0.13), 'sq'); k.lp(w, 2600); k.mod(w, (t) => 0.6 + 0.4 * Math.sin(t * TAU * 31)); k.mix(b, k.exp(w, 0.12, 0.012), 0.03, 0.3); return k.finish(k.sat(b, 1.8), 0.62, 0.08);
  }),
};
