/** Interface sounds. Short, dry, and never louder than a gun. */
import type { SfxName } from '../core/types';
import { type Buf, type Kit, R, type Recipes } from './dsp';
import { snap } from './materials';
import { clack, scrape, swish, thump, tick } from './mech';
import { chime } from './toys';

export type UiName = Extract<SfxName, 'ui_click' | 'ui_back' | 'ui_attach' | 'ui_detach' | 'ui_unlock' | 'ui_star' | 'ui_fanfare' | 'hitmarker' | 'cash' | 'combo_up' | 'tick' | 'footstep' | 'land'>;
const S = 44100, hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Overdriven power stab, so menus sound like the rest of the game. */
function stab(k: Kit, len: number, n: number, tau: number): Buf {
  const b = k.buf(len), f = hz(n); for (const m of [1, 1.004, 1.5, 2, 2.004]) k.mix(b, k.tone(len, f * m, f * m, 1, 'saw'), 0, 0.3); k.exp(b, tau, 0.003); k.sat(b, 4); k.hp(b, 110); return k.lp(k.lp(b, 3600), 5000);
}

export const UI: Recipes<UiName> = {
  ui_click: R(3, S, function* (k) { const b = k.buf(0.1); k.mix(b, tick(k, 2700, 0.006), 0, 0.8); k.mix(b, clack(k, 1500, 0.5, 0.008), 0.014, 0.8); return k.finish(b, 0.4, 0.02); }),
  ui_back: R(2, S, function* (k) { const b = k.buf(0.13); k.mix(b, clack(k, 1300, 0.5, 0.009), 0, 0.8); k.mix(b, clack(k, 850, 0.7, 0.01), 0.032, 0.8); return k.finish(b, 0.4, 0.02); }),
  ui_attach: R(3, S, function* (k) { // slide on, clunk, ratchet it tight
    const b = k.buf(0.48); k.mix(b, scrape(k, 0.09, 1300, 2700, 560), 0, 0.8); k.mix(b, clack(k, 900, 1.6, 0.026), 0.088, 1.5); k.mix(b, thump(k, 200, 85, 0.024), 0.089, 0.9); yield; for (let i = 0; i < 5; i++) k.mix(b, tick(k, 2500 + i * 170, 0.006), 0.19 + i * 0.034, 0.5 + i * 0.07); return k.finish(k.sat(b, 1.8), 0.66, 0.04); }),
  ui_detach: R(3, S, function* (k) { const b = k.buf(0.36); for (let i = 0; i < 3; i++) k.mix(b, tick(k, 2900 - i * 260, 0.006), i * 0.034, 0.6); k.mix(b, clack(k, 1100, 0.9, 0.018), 0.115, 1.2); k.mix(b, scrape(k, 0.1, 2600, 1200, 560), 0.13, 0.7); return k.finish(k.sat(b, 1.6), 0.56, 0.04); }),
  ui_unlock: R(1, 32000, function* (k) {
    const b = k.buf(1.6); k.mix(b, clack(k, 700, 1.8, 0.03), 0, 0.9); k.mix(b, stab(k, 0.16, 45, 0.09), 0.05, 0.55); k.mix(b, stab(k, 0.16, 48, 0.09), 0.17, 0.55); yield; k.mix(b, stab(k, 1.25, 52, 0.4), 0.29, 0.7); yield;
    for (const [i, n] of [76, 80, 83, 88].entries()) k.addModes(b, 0.29 + i * 0.055, chime(hz(n), 0.3), 0.24); return k.finish(b, 0.68, 0.4);
  }),
  ui_star: R(2, S, function* (k) { const b = k.buf(1.1); k.mix(b, swish(k, 0.13, 500, 3500, 0.9), 0, 0.5); k.mix(b, clack(k, 1000, 1.6, 0.02), 0.11, 0.9); k.mix(b, thump(k, 190, 75, 0.035), 0.11, 0.9); k.addModes(b, 0.112, chime(hz(88), 0.24), 0.5); k.addModes(b, 0.15, chime(hz(95), 0.2), 0.32); return k.finish(k.sat(b, 1.4), 0.68, 0.25); }),
  ui_fanfare: R(1, 32000, function* (k) {
    const b = k.buf(3.3), hits: [number, number, number][] = [[0, 45, 0.1], [0.15, 45, 0.1], [0.3, 45, 0.1], [0.45, 50, 0.22], [0.75, 48, 0.22], [1.05, 52, 0.9]];
    for (const [t, n, tau] of hits) { k.mix(b, stab(k, Math.min(2.2, tau * 5), n, tau), t, 0.6); k.mix(b, thump(k, 170, 50, 0.05, 1), t, 0.8); k.mix(b, k.exp(k.hp(k.noise(0.4), 1700), 0.05), t, 0.35); yield; }
    k.mix(b, k.exp(k.hp(k.noise(2), 4200), 0.5), 1.05, 0.3); for (const [i, n] of [76, 80, 83, 88, 92].entries()) k.addModes(b, 1.05 + i * 0.075, chime(hz(n), 0.42), 0.22); yield; return k.finish(k.sat(b, 1.5), 0.76, 0.7);
  }),
  hitmarker: R(3, S, function* (k) { const b = k.buf(0.07); k.mix(b, snap(k, 2900, 1.1, 0.004), 0, 1.4); k.addModes(b, 0, [[1750, 0.007, 1], [2640, 0.005, 0.7]], 0.6); return k.finish(b, 0.5, 0.015); }),
  cash: R(3, S, function* (k) { const b = k.buf(0.85); k.mix(b, clack(k, 1300, 1, 0.014), 0, 0.9); k.mix(b, scrape(k, 0.07, 800, 1500, 300), 0.015, 0.6); k.mix(b, clack(k, 700, 1.2, 0.02), 0.085, 0.9); k.addModes(b, 0.1, chime(k.v(2350, 0.01), 0.17), 0.5); k.scatter(6, 0.14, 0.45, 1, (t) => k.addModes(b, t, [[k.r(3600, 5400), 0.025, 1]], 0.16)); return k.finish(b, 0.52, 0.15); }),
  combo_up: R(2, 32000, function* (k) { const b = k.buf(0.55); k.mix(b, stab(k, 0.09, 57, 0.06), 0, 0.6); k.mix(b, stab(k, 0.42, 64, 0.1), 0.075, 0.75); k.addModes(b, 0.075, chime(hz(88), 0.11), 0.3); return k.finish(b, 0.56, 0.1); }),
  tick: R(2, S, function* (k) { const b = k.modes(0.14, [[1240, 0.016, 1], [1870, 0.011, 0.7], [3100, 0.006, 0.4]], 0.7); k.mix(b, tick(k, 3300, 0.003), 0, 0.5); return k.finish(b, 0.56, 0.02); }),
  footstep: R(6, 24000, function* (k) { const b = k.buf(0.26); k.mix(b, thump(k, k.v(125, 0.12), 58, 0.018, 1, 700), 0, 1); k.mix(b, k.exp(k.grit(k.bp(k.noise(0.2), k.r(1100, 2100), 0.7), 330, 0.95), 0.036, 0.008), 0.012, 0.75); return k.finish(b, 0.5, 0.05); }),
  land: R(3, 24000, function* (k) { const b = k.buf(0.42); k.mix(b, thump(k, 120, 46, 0.045, 1.1, 800), 0, 1.3); k.mix(b, thump(k, 135, 52, 0.03, 1, 800), 0.045, 0.8); k.mix(b, k.exp(k.grit(k.bp(k.noise(0.35), 1500, 0.7), 260, 0.9), 0.06, 0.01), 0.01, 0.7); return k.finish(k.sat(b, 1.7), 0.62, 0.08); }),
};
