/**
 * Hired hands: everything the level songs play that a rock band does not own. Voiced for a phone speaker: whatever sits
 * below 200 Hz carries enough overtones above it to be followed without the bottom.
 *
 * Sustained instruments are stored as an attack plus a stretch that repeats for as long as the note is held. Everything in
 * that stretch completes whole cycles, so there is no seam and no crossfade, and a whole-bar pad costs under 150 kB.
 */
import { type Buf, type Job, type Kit, peakOf, type Recipe } from './dsp';
import { snap } from './materials';
import { thump, tick } from './mech';

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12), midi = (f: number) => 69 + 12 * Math.log2(f / 440), TAU = Math.PI * 2;
export interface Sample extends Recipe { /** MIDI note it was recorded at; may be fractional. */ root?: number }
const one = (rate: number, make: (k: Kit, v: number) => Job, variants = 1): Sample => ({ make, variants, rate });
/** Decaying note. */
const note = (rate: number, root: number, make: (k: Kit, f: number) => Job): Sample => ({ make: (k) => make(k, hz(root)), variants: 1, rate, root });
/** Held note: `a` seconds of attack, then `len` seconds that repeat. `w` rounds a frequency to one that fits the repeat; vibrato rates must fit too. */
const held = (rate: number, root: number, a: number, len: number, peak: number, make: (k: Kit, f: number, sec: number, w: (f: number) => number) => Job): Sample => {
  const w = (f: number) => Math.round(f * len) / len, f = w(hz(root));
  return { variants: 1, rate, root: midi(f), hold: a, make: function* (k) { const b = k.hp(yield* make(k, f, a + len, w), 25, 0.6), g = peak / (peakOf(b) || 1), n = Math.round(rate * 0.002); for (let i = 0; i < b.length; i++) b[i]! *= g * Math.min(1, i / n); return b; } };
};
/** Several oscillators, each [frequency, gain, vibrato depth, vibrato Hz]. Vibrato and scoop are over by the time the repeat starts. */
function* stack(k: Kit, sec: number, a: number, shape: 'sin' | 'saw' | 'sq', list: readonly (readonly [number, number, number?, number?])[], scoop = 0): Job {
  const b = k.buf(sec); let p = 0; for (const [f, g, d = 0, r = 6] of list) { k.mix(b, k.glide(sec, (t) => f * (1 + d * Math.min(1, t / a) * Math.sin(TAU * r * t) - (t < a ? scoop * Math.exp(-t / (a * 0.12)) : 0)), shape, p), 0, g); p = (p + 0.31) % 1; yield; } return b;
}
/** Breath, bow or steam: noise folded onto itself so that it repeats too. */
const air = (k: Kit, sec: number, a: number, f: number, q: number): Buf => { const x = a * 0.8, n = k.bp(k.noise(sec + 0.02), f, q), L = Math.round((sec - a) * k.sr), o = Math.round(a * k.sr), m = Math.round(x * k.sr), b = n.slice(0, o + L); for (let i = 0; i < m; i++) { const u = i / m, j = o + L - m + i; b[j] = n[j]! * Math.cos((u * Math.PI) / 2) + b[o - m + i]! * Math.sin((u * Math.PI) / 2); } return k.norm(b); };
const swell = (k: Kit, b: Buf, up: number, peak: number, a: number) => k.env(b, [0, 0], [up, peak], [a * 0.9, 1]);

/** A section of trumpets and trombones that arrives late, sharp and all at once. */
const brass = (root: number) => held(24000, root, 0.25, 1, 0.6, function* (k, f, s, w) {
  const b = yield* stack(k, s, 0.25, 'saw', [[f, 1, 0.002, 5], [w(f * 1.004), 0.5, 0.002, 6], [w(f * 0.996), 0.36, 0.003, 4]], 0.02); k.sweep(b, 'lp', (t) => f * 2 + 1500 + 1900 * Math.min(1, t / 0.03) * (0.45 + 0.55 * Math.exp(-t / 0.05)), 0.9); yield; k.peak(b, 1250, 1, 5); k.hp(b, 170); k.sat(b, 1.7, 0.15); return swell(k, b, 0.018, 1.35, 0.25);
});
/** One trumpet with a sombrero. */
const trumpet = (root: number) => held(32000, root, 0.36, 0.5, 0.55, function* (k, f, s) {
  const b = yield* stack(k, s, 0.36, 'saw', [[f, 1, 0.0065]], 0.03); k.sweep(b, 'lp', (t) => 1400 + f * 3 * (1 - 0.5 * Math.exp(-t / 0.03)) + 900 * Math.exp(-t / 0.05), 0.8); yield; k.peak(b, 1400, 1.2, 6); k.peak(b, 2700, 1.5, 4); k.hp(b, 250); k.sat(b, 1.5, 0.2); k.mix(b, snap(k, f * 3, 1, 0.006), 0, 0.12); return swell(k, b, 0.012, 1.25, 0.36);
});
/** Wooden fife: thin, shrill, slightly breathless. */
const fife = (root: number) => held(32000, root, 0.2, 0.5, 0.5, function* (k, f, s) {
  const b = yield* stack(k, s, 0.2, 'sin', [[f, 1, 0.003], [f * 2, 0.42, 0.003], [f * 3, 0.2, 0.003], [f * 4, 0.07, 0.003]], 0.015); k.mix(b, air(k, s, 0.2, f * 2, 2), 0, 0.09); k.mix(b, snap(k, f * 2.5, 1.5, 0.012), 0, 0.45); return swell(k, b, 0.014, 1.15, 0.2);
});
const flute = (root: number) => held(24000, root, 0.35, 0.5, 0.5, function* (k, f, s) {
  const b = yield* stack(k, s, 0.35, 'sin', [[f, 1, 0.005], [f * 2, 0.5, 0.005], [f * 3, 0.13, 0.005], [f * 4, 0.05, 0.005]], 0.01); k.mix(b, air(k, s, 0.35, f * 1.6, 1.2), 0, 0.12); k.mod(b, (t) => 1 + 0.13 * Math.min(1, t / 0.35) * Math.sin(TAU * 6 * t)); return swell(k, b, 0.03, 1.1, 0.35);
});
/** Steam organ: two whistles that never agree, blown far too hard. */
const calliope = (root: number) => held(32000, root, 0.2, 0.5, 0.5, function* (k, f, s, w) {
  const b = yield* stack(k, s, 0.2, 'sin', [[f, 1, 0.004, 8], [w(f * 1.007), 0.45, 0.004, 6], [f * 2, 0.3], [f * 3, 0.34, 0.004, 8], [f * 5, 0.1]], -0.02); k.mix(b, air(k, s, 0.2, f * 2.5, 0.8), 0, 0.16); k.mix(b, snap(k, 3200, 0.7, 0.02), 0, 0.4); k.sat(b, 1.4); return swell(k, b, 0.02, 1.1, 0.2);
});
/** A thumb dragged down a wet balloon. Every note starts too low and has to be rubbed up to pitch. */
const squeak = (root: number) => held(32000, root, 0.2, 0.5, 0.5, function* (k, f, s) {
  const b = k.glide(s, (t) => f * (1 - (t < 0.2 ? 0.32 * Math.exp(-t / 0.022) : 0) + 0.014 * Math.min(1, t / 0.2) * Math.sin(TAU * 8 * t)), 'saw'); yield; k.sweep(b, 'bp', (t) => f * (1.6 + 1.1 * (t < 0.2 ? Math.exp(-t / 0.05) : 0) + 0.3 * Math.sin(TAU * 4 * t)), 1.6); yield; k.peak(b, f, 2, 5); k.sat(b, 2); return swell(k, b, 0.014, 1.3, 0.2);
});
/** Oompah. Its overtones do the talking on a phone. */
const tuba = (root: number) => held(24000, root, 0.14, 0.5, 0.75, function* (k, f, s) {
  const b = yield* stack(k, s, 0.14, 'saw', [[f, 1]], 0.05); k.sweep(b, 'lp', (t) => 620 + 700 * Math.exp(-t / 0.04), 0.8); yield; k.peak(b, 330, 0.9, 6); k.peak(b, 640, 1, 6); k.hp(b, 60); k.sat(b, 2, 0.25); k.mix(b, snap(k, 500, 0.8, 0.012), 0, 0.25); return swell(k, b, 0.016, 1.3, 0.14);
});
/** Nobody is touching it. */
const theremin = (root: number) => held(24000, root, 0.4, 0.5, 0.5, function* (k, f, s) { const b = yield* stack(k, s, 0.4, 'sin', [[f, 1, 0.013], [f * 2, 0.36, 0.013], [f * 3, 0.16, 0.013], [f * 4, 0.07, 0.013]]); k.sat(b, 1.3, 0.2); return k.env(b, [0, 0], [0.07, 0.9], [0.36, 1]); });
const strings = (root: number) => held(24000, root, 0.3, 1, 0.55, function* (k, f, s, w) {
  const b = yield* stack(k, s, 0.3, 'saw', [[f, 1, 0.003, 5], [w(f * 1.005), 0.5, 0.003, 6], [w(f * 0.994), 0.38, 0.003, 4], [f * 2, 0.3, 0.003, 5]]); k.lp(b, 3600); k.hp(b, 190); k.peak(b, 520, 1, 3); k.peak(b, 2300, 1, 3); yield; k.mix(b, k.norm(snap(k, 2400, 0.6, 0.03)), 0, 0.12); return k.env(b, [0, 0], [0.06, 0.85], [0.27, 1]);
});
/** Cathedral ranks: 8', 4', 2 2/3', 2' and mixture. */
const pipes = (root: number) => held(24000, root, 0.2, 0.5, 0.5, function* (k, f, s, w) { const b = yield* stack(k, s, 0.2, 'sin', [[f, 1], [f * 2, 0.8], [f * 3, 0.4], [f * 4, 0.55], [f * 6, 0.32], [f * 8, 0.24], [w(f * 2.007), 0.35], [w(f * 4.01), 0.2], [f * 5, 0.12]]); k.mix(b, snap(k, f * 5, 1, 0.02), 0, 0.3); return k.env(b, [0, 0], [0.035, 1], [0.18, 1]); });
/** The rock organ of the old songs, able to hold a note. */
const drawbar = (root: number) => held(24000, root, 0.12, 0.5, 0.5, function* (k, f, s, w) { const b = yield* stack(k, s, 0.12, 'sin', [[f, 1, 0.004], [w(f * 0.5), 0.5, 0.004], [w(f * 1.5), 0.6, 0.004], [f * 2, 0.7, 0.004], [f * 3, 0.42, 0.004], [f * 4, 0.36, 0.004], [f * 6, 0.12]]); k.sat(b, 2.2); k.lp(b, 3200); k.mix(b, snap(k, 2200, 0.8, 0.004), 0, 0.2); return k.env(b, [0, 0], [0.01, 1]); });
/** Fat sci-fi lead. With slides it is also the air raid siren. */
const synth = (root: number) => held(32000, root, 0.16, 0.5, 0.55, function* (k, f, s, w) {
  const b = yield* stack(k, s, 0.16, 'saw', [[f, 1, 0.004], [w(f * 1.008), 0.5, 0.004], [w(f * 0.993), 0.36, 0.004]]); k.mix(b, k.glide(s, () => f, 'sq'), 0, 0.5); yield; k.sweep(b, 'lp', (t) => 2200 + f * 1.5 + 2600 * Math.exp(-t / 0.05), 1.6); k.hp(b, 200); k.sat(b, 1.8); return swell(k, b, 0.006, 1.2, 0.16);
});
/** Sequencer bass: all knock and filter, no patience. */
const pulse = (root: number) => note(24000, root, function* (k, f) { const b = k.tone(0.5, f, f, 1, 'saw'); k.mix(b, k.tone(0.5, f * 2.004, f * 2.004, 1, 'sq'), 0, 0.55); yield; k.sweep(b, 'lp', (t) => 330 + 2300 * Math.exp(-t / 0.07), 2.2); k.peak(b, 700, 0.9, 5); k.sat(b, 2.4, 0.15); k.hp(b, 45); return k.finish(k.exp(b, 0.2, 0.001, 0.05), 0.72, 0.08); });

const plucked = (rate: number, root: number, sec: number, tau: number, o: { t60: number; damp: number; pick: number; tone: number }, voice: (k: Kit, b: Buf, f: number, sec: number) => void, peak = 0.6) => note(rate, root, function* (k, f) { const b = k.norm(k.pluck(sec, f, o)); yield; voice(k, b, f, sec); return k.finish(k.exp(b, tau, 0.0006, tau * 0.2), peak, 0.08); });
/** Two sets of strings an octave apart, plucked by a quill. No dynamics whatsoever. */
const harpsi = (root: number) => plucked(32000, root, 1.3, 0.55, { t60: 2.6, damp: 0.16, pick: 0.06, tone: 12000 }, (k, b, f, s) => { k.mix(b, k.norm(k.pluck(s, f * 2.002, { t60: 1.8, damp: 0.16, pick: 0.09, tone: 12000 })), 0.002, 0.5); k.hp(b, 210); k.peak(b, 1700, 0.8, 4); k.mix(b, tick(k, 2600, 0.004), 0, 0.22); });
const nylon = (root: number) => plucked(24000, root, 1.3, 0.5, { t60: 2.2, damp: 0.42, pick: 0.2, tone: 3200 }, (k, b) => { k.peak(b, 230, 1.6, 4); k.peak(b, 480, 1.2, 3); k.peak(b, 1500, 1, 4); k.mix(b, snap(k, 1900, 0.8, 0.004), 0, 0.25); });
const banjo = (root: number) => plucked(32000, root, 0.7, 0.17, { t60: 1.1, damp: 0.2, pick: 0.05, tone: 11000 }, (k, b) => { k.hp(b, 240); k.peak(b, 850, 1.3, 6); k.peak(b, 2100, 1.2, 5); k.mix(b, snap(k, 1200, 1.4, 0.007), 0, 0.5); });
const pizz = (root: number) => plucked(24000, root, 0.5, 0.11, { t60: 0.7, damp: 0.45, pick: 0.16, tone: 2800 }, (k, b, f, s) => { k.mix(b, k.norm(k.pluck(s, f * 1.004, { t60: 0.6, damp: 0.45, pick: 0.2, tone: 2400 })), 0.006, 0.7); k.peak(b, 420, 1, 5); k.peak(b, 1300, 1, 4); k.hp(b, 120); });

/** Struck bars and tubes: [ratio, decay s, level]. */
const bar = (root: number, sec: number, modes: readonly [number, number, number][], stick: number, hard: number, peak = 0.5, trem = 0, rate = 32000) => note(rate, root, function* (k, f) { const b = k.modes(sec, modes.map(([r, t, g]) => [f * r, t, g] as const), 0.6); k.norm(b); k.mix(b, k.norm(snap(k, stick, 0.9, 0.0025)), 0, hard); yield; if (trem) k.mod(b, (t) => 1 - trem * (0.5 - 0.5 * Math.cos(TAU * 5.2 * t))); return k.finish(b, peak, sec * 0.2); });
const musicBox = (root: number) => bar(root, 1.5, [[1, 0.42, 1], [2.002, 0.2, 0.22], [3.98, 0.09, 0.16], [6.27, 0.035, 0.3]], 5200, 0.35);
const glock = (root: number) => bar(root, 1.5, [[1, 0.36, 1], [2.76, 0.13, 0.45], [5.4, 0.05, 0.3]], 6000, 0.3);
const chime = (root: number) => bar(root, 2.3, [[0.5, 0.7, 0.35], [1, 0.65, 1], [1.503, 0.6, 0.75], [2.1, 0.4, 0.6], [2.72, 0.25, 0.4], [3.4, 0.16, 0.3]], 3000, 0.3, 0.55, 0, 24000);
const vibes = (root: number) => bar(root, 1.7, [[1, 0.62, 1], [3.99, 0.16, 0.3], [9.6, 0.03, 0.12]], 1500, 0.14, 0.5, 0.45, 24000);
const xylo = (root: number) => bar(root, 0.4, [[1, 0.06, 1], [3, 0.035, 0.55], [6.1, 0.014, 0.4]], 2800, 0.45);
/** Electric piano: a tine, its bark and a lazy tremolo. */
const epiano = (root: number) => note(24000, root, function* (k, f) { const b = k.modes(1.4, [[f, 0.55, 1], [f * 2, 0.34, 0.42], [f * 3, 0.16, 0.22], [f * 4.02, 0.08, 0.16], [f * 7.1, 0.05, 0.22]], 0.6); yield; k.sat(b, 1.9, 0.3); k.mod(b, (t) => 1 - 0.14 * (1 - Math.cos(TAU * 4.6 * t))); return k.finish(b, 0.55, 0.3); });

/** A hand drum: skin with a falling pitch, plus the slap. */
const skin = (f: number, tau: number, slap: number, bright: number) => one(32000, function* (k) { const b = k.exp(k.tone(tau * 7, f * 1.35, f, 0.012), tau, 0.0006); k.mix(b, k.exp(k.tone(tau * 5, f * 2.3, f * 2.1, 0.01), tau * 0.4), 0, 0.4); k.mix(b, snap(k, bright, 0.9, 0.005), 0, slap); return k.finish(k.sat(b, 1.8), 0.75, 0.05); }, 2);

export const ORCHESTRA = {
  org_lo: drawbar(52), org_hi: drawbar(65),
  brass_lo: brass(58), brass_hi: brass(72), tpt_lo: trumpet(64), tpt_hi: trumpet(74), fife: fife(81), flute: flute(76), calli_lo: calliope(64), calli_hi: calliope(76), squeak: squeak(79), tuba_lo: tuba(34), tuba_hi: tuba(43),
  there_lo: theremin(66), there_hi: theremin(78), str_lo: strings(55), str_hi: strings(69), pipes_lo: pipes(48), pipes_mid: pipes(62), pipes_hi: pipes(75), synth_lo: synth(62), synth_hi: synth(75), pulse_lo: pulse(33), pulse_hi: pulse(43),
  harpsi_lo: harpsi(50), harpsi_mid: harpsi(62), harpsi_hi: harpsi(75), nylon_lo: nylon(50), nylon_hi: nylon(63), banjo_lo: banjo(54), banjo_hi: banjo(67), pizz_lo: pizz(50), pizz_hi: pizz(65),
  mbox_lo: musicBox(72), mbox_hi: musicBox(86), glock: glock(84), chime: chime(67), vibes_lo: vibes(58), vibes_hi: vibes(71), xylo_lo: xylo(65), xylo_hi: xylo(79), ep_lo: epiano(55), ep_hi: epiano(68),

  /** Half a dozen people who cannot quite clap together. */
  clap: one(32000, function* (k) { const b = k.buf(0.26); for (let i = 0; i < 6; i++) k.mix(b, snap(k, k.r(950, 1900), 1.1, 0.005), i * 0.0065 * k.r(0.6, 1.3), k.r(0.6, 1)); k.mix(b, k.exp(k.bp(k.noise(0.24), 1350, 0.7), 0.05, 0.004), 0.03, 0.55); return k.finish(k.sat(b, 1.8), 0.7, 0.06); }, 2),
  shaker: one(32000, function* (k) { const b = k.bp(k.noise(0.13), 6200, 0.8); k.env(b, [0, 0], [0.028, 1], [0.05, 0.45], [0.13, 0]); return k.finish(b, 0.34, 0.03); }, 2),
  conga_hi: skin(330, 0.085, 0.7, 2100), conga_lo: skin(205, 0.13, 0.45, 1300),
  rim: one(32000, function* (k) { const b = k.modes(0.14, [[1720, 0.011, 1], [2650, 0.007, 0.7], [820, 0.016, 0.6]], 0.6); k.mix(b, snap(k, 3200, 0.8, 0.002), 0, 0.8); return k.finish(b, 0.55, 0.03); }),
  block: one(32000, function* (k) { const b = k.modes(0.25, [[980, 0.03, 1], [1490, 0.022, 0.5], [2700, 0.009, 0.35]], 0.6); k.mix(b, snap(k, 2400, 1, 0.0025), 0, 0.5); return k.finish(b, 0.55, 0.04); }),
  cowbell: one(32000, function* (k) { const b = k.tone(0.4, 562, 562, 1, 'sq'); k.mix(b, k.tone(0.4, 845, 845, 1, 'sq'), 0, 0.8); k.bp(b, 1500, 0.8); k.exp(b, 0.055, 0.0005, 0.008); return k.finish(k.sat(b, 1.6), 0.5, 0.08); }),
  /** Field drum: tight, deep shell and very loud snares. */
  field: one(32000, function* (k) { const b = k.exp(k.tone(0.3, 330, 236, 0.008), 0.045); k.mix(b, k.exp(k.bp(k.noise(0.3), 4200, 0.5), 0.05, 0.0004), 0, 1.6); k.mix(b, k.exp(k.bp(k.noise(0.3), 1700, 1.2), 0.028), 0, 1.1); yield; k.mix(b, snap(k, 5200, 0.7, 0.003), 0, 1.4); return k.finish(k.sat(b, 2), 0.78, 0.06); }, 3),
  /** Parade bass drum with a felt beater; the thud is up where phones can reach. */
  bdrum: one(24000, function* (k) { const b = k.exp(k.tone(0.7, 112, 66, 0.03), 0.17, 0.001); k.mix(b, k.exp(k.bp(k.noise(0.2), 320, 0.9), 0.045, 0.0006), 0, 1.5); k.mix(b, snap(k, 900, 0.8, 0.007), 0, 0.5); return k.finish(k.sat(b, 2.2), 0.86, 0.12); }),
  /** Scaffold pole against storage tank. */
  clank: one(32000, function* (k, v) { const f = [610, 790][v % 2]!, b = k.modes(0.9, [[f, 0.13, 1], [f * 1.52, 0.1, 0.9], [f * 2.41, 0.12, 0.8], [f * 3.37, 0.07, 0.6], [f * 5.1, 0.04, 0.5]], 0.5); k.mix(b, snap(k, 2600, 0.7, 0.004), 0, 1.3); k.mix(b, k.exp(k.comb(k.bp(k.noise(0.4), 900, 0.8), 172, 0.8), 0.07), 0, 0.5); return k.finish(k.sat(b, 2.2), 0.55, 0.15); }, 2),
  /** Lit, and getting shorter. */
  fuse: one(32000, function* (k) { const b = k.grit(k.hp(k.noise(0.16), 4200), 260, 0.9, 1); k.env(b, [0, 0.2], [0.03, 1], [0.16, 0]); return k.finish(b, 0.34, 0.05); }, 3),
  steam: one(32000, function* (k) { const b = k.noise(0.5); k.sweep(b, 'bp', (t) => 2300 + 3600 * Math.exp(-t / 0.12), 0.7); return k.finish(k.exp(b, 0.11, 0.012, 0.03), 0.4, 0.12); }),
  bubble: one(24000, function* (k, v) { const f = [430, 610, 520][v % 3]!, b = k.exp(k.glide(0.16, (t) => f * (1 + t * 9)), 0.03, 0.004); k.mix(b, k.exp(k.glide(0.1, (t) => f * 1.7 * (1 + t * 12)), 0.016, 0.003), 0.055, 0.6); return k.finish(b, 0.5, 0.04); }, 3),
  boing: one(24000, function* (k) { const b = k.glide(0.6, (t) => 240 + 150 * Math.exp(-t / 0.12) * (1 + 0.5 * Math.sin(TAU * 17 * t)), 'saw'); yield; k.sweep(b, 'bp', (t) => 900 + 500 * Math.sin(TAU * 17 * t), 1.4); return k.finish(k.exp(b, 0.16, 0.002), 0.5, 0.12); }),
  whomp: one(32000, function* (k) { const b = k.exp(k.tone(0.5, 190, 52, 0.05), 0.12, 0.001); k.mix(b, thump(k, 240, 90, 0.05, 1.2, 1500)); k.mix(b, snap(k, 1400, 0.6, 0.012), 0, 0.8); return k.finish(k.sat(b, 2.6), 0.85, 0.1); }),
} satisfies Record<string, Sample>;
export type OrchInst = keyof typeof ORCHESTRA;
