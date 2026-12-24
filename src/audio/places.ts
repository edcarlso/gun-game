/** What the ruins, the wall and the fair need that nobody else has: a tin roof with ideas, a drum in the next valley, timber, stone and a railway. */
import type { LoopName, SfxName } from '../core/types';
import { type Kit, R, type Recipes } from './dsp';
import { snap } from './materials';
import { clack, thump, tick } from './mech';

export type PlaceSfx = Extract<SfxName, 'gong_tin' | 'drum_far' | 'wood_creak' | 'groan' | 'collapse'>;
export type PlaceLoop = Extract<LoopName, 'stone_roll' | 'ride_clatter'>;
const TAU = Math.PI * 2;
/** One knock of a boulder that is nearly round. The gravel is what a phone hears of it. */
const lump = (k: Kit) => { const b = thump(k, k.r(95, 130), 58, 0.05, 1, 800); k.mix(b, k.exp(k.bp(k.noise(0.12, 'pink'), k.r(420, 760), 1.1), 0.022, 0.002), 0, 2.6); return b; };

export const PLACES: Recipes<PlaceSfx> = {
  // Four square metres of the cheapest sheet there is. It hits, it rings, and then it flaps on the way down, slower each time.
  gong_tin: R(2, 32000, function* (k) {
    const L = 2.3, f = k.v(168, 0.05), b = k.modes(L, ([[1, 0.5, 0.7], [1.47, 0.42, 0.8], [2.09, 0.5, 1], [2.93, 0.36, 0.9], [4.31, 0.27, 0.7], [6.7, 0.17, 0.5], [9.4, 0.1, 0.35], [13.1, 0.06, 0.25]] as const).map(([r, t, g]) => [k.v(f * r, 0.015), t, g] as const), 0.5); yield;
    k.norm(b); const w = k.r(6.5, 8.5); k.mod(b, (t) => 0.7 + 0.3 * Math.sin(TAU * w * (t - 0.35 * t * t * 0.5) + 1.4)); yield;
    const s = k.grit(k.comb(k.bp(k.noise(L, 'pink'), 1500, 0.5), f * 2.09, 0.8), 48, 0.7, 1); k.exp(s, 0.3, 0.004); k.norm(b); k.mix(b, k.norm(s), 0, 0.4); k.mix(b, k.norm(clack(k, 950, 0.8)), 0, 0.5); return k.finish(k.sat(b, 2.6), 0.66, 0.35);
  }),
  // A big drum and three hillsides. No attack left by the time it gets here; the skin sits at 230 Hz so that a phone can hear somebody answering.
  drum_far: R(2, 32000, function* (k) {
    const b = k.buf(1.9), d = k.buf(0.7); k.mix(d, k.exp(k.tone(0.7, 128, 74, 0.05), 0.17, 0.006), 0, 0.8); k.mix(d, k.exp(k.tone(0.5, 262, 226, 0.03), 0.1, 0.006), 0, 0.75); k.mix(d, k.exp(k.bp(k.noise(0.4), 390, 1), 0.05, 0.005), 0, 1.6); k.norm(d); yield;
    k.mix(b, d, 0.004); for (const [t, g, cut] of [[0.17, 0.42, 620], [0.39, 0.3, 480], [0.71, 0.17, 380]] as const) k.mix(b, k.lp(d.slice(), cut), k.v(t, 0.08), g); yield; k.mix(b, k.norm(k.exp(k.bp(k.noise(1.8, 'pink'), 300, 0.6), 0.34, 0.03)), 0.05, 0.2); return k.finish(k.lp(b, 1100), 0.64, 0.4);
  }),
  // Stick, slip, stick, and at the end one small crack: a decision has been made.
  wood_creak: R(3, 32000, function* (k, v) {
    const L = k.r(0.75, 1.05), b = k.buf(L + 0.14), f = k.r(270, 370), up = v === 1 ? -0.3 : 0.5; let t = 0.02;
    while (t < L - 0.08) { const u = t / L; k.mix(b, k.modes(0.09, [[f * (1 + u * up), 0.02, 1], [f * 2.3 * (1 + u * up * 0.6), 0.012, 0.8], [f * 4.1, 0.006, 0.6], [f * 7.3, 0.003, 0.4]], 0.6), t, (0.35 + Math.sin(u * 3.1) * 0.75) * k.r(0.75, 1)); t += 0.011 + 0.045 * Math.abs(Math.cos(u * 2.6)) * k.r(0.6, 1.3); } yield;
    k.mix(b, snap(k, 1500, 0.8, 0.008), L - 0.05, 0.8); k.mix(b, k.modes(0.12, [[f * 1.9, 0.02, 0.6], [f * 3.4, 0.012, 0.5]], 0.6), L - 0.05); return k.finish(b, 0.52, 0.05);
  }),
  // Steel and masonry, leaning on each other. Two low voices that slide apart, and grit running down inside the wall.
  groan: R(2, 32000, function* (k) {
    const L = 1.7, f = k.r(88, 104), b = k.buf(L); for (const [m, to, g] of [[1, 0.8, 0.9], [1.52, 1.62, 0.6], [2.9, 2.5, 0.45], [4.7, 5.2, 0.2]] as const) k.mix(b, k.tone(L, f * m, f * to, 0.7, 'saw'), 0, g * 0.5); yield;
    k.bp(b, 260, 0.6); k.mod(b, (t) => Math.sin(Math.min(1, t / L) * Math.PI) ** 0.8 * (0.55 + 0.45 * Math.sin(TAU * (7 + t * 5) * t))); k.norm(b); yield; const s = k.norm(k.grit(k.bp(k.noise(L, 'pink'), 1300, 0.6), 40, 0.8, 2)); k.mod(s, (t) => Math.min(1, t / 0.5) * Math.exp(-Math.max(0, t - 0.9) * 2.4)); k.mix(b, s, 0, 0.45);
    for (let i = 0; i < 5; i++) k.mix(b, snap(k, k.r(700, 1500), 0.7, 0.012), k.r(0.1, L - 0.2), k.r(0.25, 0.6)); return k.finish(k.sat(b, 2.2), 0.6, 0.25);
  }),
  // Floors, one after another and then all of them, a long roll of brick, and the street getting its breath back.
  collapse: R(1, 32000, function* (k) {
    const L = 4.5, b = k.norm(k.lp(k.noise(L, 'brown'), 190)); k.mod(b, (t) => Math.min(1, t / 0.9) * Math.exp(-Math.max(0, t - 2.4) * 1.25)); yield; const s = k.norm(k.grit(k.bp(k.noise(L, 'pink'), 620, 0.5), 30, 0.55, 1.2)); k.mod(s, (t) => Math.min(1, 0.15 + t / 1.6) * Math.exp(-Math.max(0, t - 2.5) * 1.5)); k.mix(b, s, 0, 0.75); yield;
    const c = k.norm(k.grit(k.bp(k.noise(L), 2300, 0.7), 70, 0.9, 2.5)); k.mod(c, (t) => Math.min(1, t / 0.4) * Math.exp(-Math.max(0, t - 2.2) * 1.05)); k.mix(b, c, 0, 0.3); yield;
    let t = 0.12, gap = 0.4; for (let i = 0; i < 9; i++) { k.mix(b, thump(k, k.r(80, 120), 40, 0.09, 1, 900), t, 0.55 + i * 0.07); k.mix(b, k.norm(lump(k)), t + k.r(0.02, 0.09), 0.4); t += gap * k.r(0.85, 1.15); gap = Math.max(0.17, gap * 0.8); if (i % 3 === 2) yield; } return k.finish(k.sat(b, 2.4), 0.85, 1.1);
  }),
};
export const ROLLING: Recipes<PlaceLoop> = {
  // Low rumble, gravel under it, and the bumps of something hand-made. Pitch follows its speed.
  stone_roll: R(1, 32000, function* (k) {
    const L = 2.4, x = 0.35, b = k.norm(k.grit(k.lp(k.noise(L + x, 'brown'), 260), 19, 0.5, 1)); yield; k.mix(b, k.norm(k.grit(k.bp(k.noise(L + x, 'pink'), 680, 0.6), 26, 0.8, 1.4)), 0, 0.85); k.mix(b, k.norm(k.grit(k.bp(k.noise(L + x), 2100, 0.8), 60, 0.95, 3)), 0, 0.22); yield;
    for (let i = 0; i < 8; i++) k.mix(b, k.norm(lump(k)), x + 0.02 + i * 0.255 + k.r(0, 0.05), k.r(0.5, 1)); return k.loopify(k.sat(b, 1.7), x, 0.6);
  }),
  // Two axles, four rail joints and a rattle nobody has reported. Exactly four joints to the loop, or it limps.
  ride_clatter: R(1, 32000, function* (k) {
    const L = 1.6, x = 0.1, b = k.norm(k.grit(k.bp(k.noise(L + x, 'pink'), 520, 0.6), 34, 0.5, 1), 0.34); k.mix(b, k.norm(k.bp(k.noise(L + x), 2700, 5)), 0, 0.1); yield;
    for (let i = 0; i < 4; i++) for (const [d, f, g] of [[0, 1050, 1], [0.085, 1250, 0.8]] as const) { k.mix(b, k.norm(clack(k, f, 1, 0.022)), x + i * 0.4 + d + 0.01, g * k.r(0.8, 1)); k.mix(b, tick(k, k.r(2100, 3000), 0.014), x + i * 0.4 + d + k.r(0.12, 0.17), 0.22); } yield; return k.loopify(k.sat(b, 2), x, 0.54);
  }),
};
