/** The season: glass that weighs nothing, needles that have been indoors since November, powder, bells and a spring. */
import type { SfxName } from '../core/types';
import { type Buf, type Kit, R, type Recipes } from './dsp';
import { bubble, shard, snap } from './materials';
import { clack, thump, tick } from './mech';

export type FestiveSfx = Extract<SfxName, 'hit_fir' | 'break_fir' | 'bauble' | 'bulb_out' | 'fir_blaze' | 'fir_crackle' | 'gift_bang' | 'snow_puff' | 'sleigh_bells' | 'sproing'>;
const TAU = Math.PI * 2;
/** Boughs brushed the wrong way: a hiss made of very many small things. */
const swish = (k: Kit, L: number, f: number, tau: number): Buf => k.exp(k.grit(k.bp(k.noise(L, 'pink'), f, 0.55), 160, 0.85, 1.6), tau, 0.006);
/** Resin boiling off and saying so. Dry, sharp, and more often than you would like. */
const crackle = (k: Kit, b: Buf, n: number, t0: number, t1: number, bunch: number, g: number) => k.scatter(n, t0, t1, bunch, (t, u) => k.mix(b, snap(k, k.r(1300, 5600), 1.2, k.r(0.0012, 0.006)), t, g * k.r(0.25, 1) ** 1.5 * (1 - u * 0.35)));
/** One pea in one brass ball. */
const jingle = (k: Kit, b: Buf, t: number, g: number) => { const f = k.r(3100, 5200); k.addModes(b, t, [[f, k.r(0.05, 0.11), 1], [f * 1.51, 0.05, 0.6], [f * 2.27, 0.028, 0.35]], g); k.mix(b, tick(k, f * 0.8, 0.0016), t, g * 0.35); };

export const FESTIVE: Recipes<FestiveSfx> = {
  hit_fir: R(4, 32000, function* (k) { const b = k.buf(0.34); k.mix(b, k.norm(swish(k, 0.3, k.r(1700, 2500), 0.055)), 0, 0.8); k.mix(b, thump(k, 330, 190, 0.012, 0.5, 900), 0, 0.5); k.scatter(4, 0.004, 0.09, 1.2, (t) => k.mix(b, snap(k, k.r(1400, 3200), 1.4, 0.003), t, k.r(0.2, 0.6))); return k.finish(b, 0.42, 0.06); }),
  // The whole tree changes its mind about standing.
  break_fir: R(3, 32000, function* (k) {
    const b = k.buf(1.25); k.scatter(13, 0, 0.2, 1.5, (t, u) => k.mix(b, k.modes(0.1, [[k.r(280, 460), 0.02, 1], [k.r(820, 1300), 0.011, 0.7], [k.r(2300, 3400), 0.004, 0.5]], 0.7), t, k.r(0.4, 1) * (1 - u * 0.5))); yield;
    k.mix(b, k.norm(k.env(k.grit(k.bp(k.noise(1.15, 'pink'), 1500, 0.5), 120, 0.8, 1.4), [0, 0], [0.12, 0.35], [0.52, 1], [0.7, 0.45], [1.15, 0])), 0.04, 0.6); yield; k.mix(b, thump(k, 210, 84, 0.05, 0.8, 800), 0.56, 0.8); return k.finish(k.sat(b, 1.6), 0.7, 0.12);
  }),
  // Thinner than any wine glass: a tick, a ping with nothing behind it, five crumbs.
  bauble: R(6, 32000, function* (k) {
    const b = k.buf(0.42); k.mix(b, tick(k, k.r(4200, 6200), 0.0022), 0, 0.9); k.addModes(b, 0, shard(k, 2500, 3900, 0.03), 0.8); k.mix(b, k.exp(k.tone(0.05, k.r(900, 1300), k.r(420, 560), 0.01), 0.009, 0.0004), 0, 0.7); yield;
    k.scatter(7, 0.008, 0.26, 1.5, (t, u) => k.addModes(b, t, shard(k, 3600, 8800, k.r(0.008, 0.032)), k.r(0.14, 0.42) * (1 - u * 0.6))); return k.finish(b, 0.5, 0.05);
  }),
  bulb_out: R(3, 32000, function* (k) { const b = k.buf(0.24); k.mix(b, tick(k, 5400, 0.0016), 0, 0.8); k.mix(b, k.exp(k.grit(k.glide(0.16, () => 118, 'saw'), 95, 0.9, 1), 0.035, 0.002), 0.004, 0.5); k.mix(b, k.exp(k.hp(k.noise(0.12), 4800), 0.014), 0, 0.55); return k.finish(b, 0.4, 0.05); }),
  // Nothing, then everything: the draught first, the crackling after it, and no gap in between.
  fir_blaze: R(2, 32000, function* (k) {
    const L = 2.5, b = k.buf(L), d = k.sweep(k.noise(L, 'pink'), 'bp', (t) => 260 + 900 * Math.min(1, t / 0.5) + 160 * Math.sin(t * 23), 0.6); yield; k.mix(b, k.norm(k.env(d, [0, 0], [0.05, 0.5], [0.42, 1], [0.9, 0.62], [L, 0])), 0, 0.85); k.mix(b, thump(k, 190, 90, 0.09, 0.8, 700), 0.02, 0.7); yield;
    crackle(k, b, 90, 0.08, L - 0.15, 0.9, 1.05); yield; crackle(k, b, 60, 0.3, 1.5, 1, 0.7); return k.finish(k.sat(b, 1.9), 0.74, 0.4);
  }),
  fir_crackle: R(5, 32000, function* (k) { const b = k.buf(0.7); crackle(k, b, 26, 0, 0.55, 1.3, 1); k.mix(b, clack(k, k.r(900, 1500), 0.5), k.r(0.02, 0.2), 0.5); return k.finish(b, 0.52, 0.08); }),
  // More cork than bomb, then paper in the air for as long as paper likes.
  gift_bang: R(4, 32000, function* (k) {
    const b = k.buf(1.15), f = k.v(420, 0.12); k.mix(b, k.exp(k.glide(0.16, (t) => f * (0.55 + 1.5 * Math.exp(-t / 0.012))), 0.036, 0.0005), 0, 1.1); k.mix(b, k.blast(0.0032), 0, 0.75); k.mix(b, thump(k, 240, 96, 0.05, 1, 1000), 0, 0.9); k.mix(b, k.exp(k.bp(k.noise(0.2), 1500, 0.6), 0.022), 0, 1.2); yield;
    k.mix(b, k.norm(k.exp(k.grit(k.bp(k.noise(1.05), 3300, 0.6), 70, 0.9, 1.6), 0.26, 0.03)), 0.05, 0.34); k.scatter(10, 0.12, 0.8, 1.2, (t, u) => k.mix(b, snap(k, k.r(1800, 3800), 1.2, k.r(0.004, 0.011)), t, 0.22 * (1 - u * 0.6))); return k.finish(k.sat(b, 2), 0.8, 0.2);
  }),
  // A pillow the size of a man, dropped from a roof.
  snow_puff: R(3, 32000, function* (k) {
    const b = k.buf(1.1); k.mix(b, k.exp(k.fall(k.noise(1, 'pink'), 2400, 260, 0.13), 0.17, 0.004), 0, 2.1); k.mix(b, thump(k, 260, 110, 0.045, 0.9, 700), 0, 1); yield; k.mix(b, k.norm(k.exp(k.grit(k.bp(k.noise(1), 2900, 0.7), 90, 0.8, 1.5), 0.24, 0.05)), 0.04, 0.2); k.scatter(6, 0.3, 0.75, 1, (t, u) => k.mix(b, thump(k, k.r(200, 330), 120, 0.014, 0.6, 700), t, 0.32 * (1 - u * 0.5))); return k.finish(k.sat(b, 1.5), 0.72, 0.25);
  }),
  // Two shakes of a strap with twenty bells on it. Nobody is pulling.
  sleigh_bells: R(3, 32000, function* (k) { const b = k.buf(1.15); for (const [t0, g] of [[0, 1], [0.17, 0.75], [0.34, 0.85], [0.52, 0.45]] as const) { for (let i = 0; i < 8; i++) jingle(k, b, k.v(t0, 0.02) + k.rnd() ** 1.6 * 0.09 + 0.001, g * k.r(0.35, 1)); yield; } return k.finish(b, 0.5, 0.25); }),
  // A spring that has waited all year for this.
  sproing: R(2, 32000, function* (k) {
    const L = 0.95, f = k.v(172, 0.05), w = k.r(15, 18), b = k.glide(L, (t) => f * (1 + 0.55 * Math.exp(-t / 0.2)) * (1 + 0.16 * Math.sin(TAU * w * t) * Math.exp(-t / 0.4)), 'saw'), c = k.bp(b.slice(), 1250, 1.6); yield; k.bp(b, 620, 1.2); k.mix(b, c, 0, 0.9); k.exp(b, 0.24, 0.002); k.mix(b, clack(k, 1700, 0.8), 0, 0.3); k.mix(b, bubble(k, 700, 0.03), 0.02, 0.2); return k.finish(k.sat(b, 1.4), 0.6, 0.2);
  }),
};
