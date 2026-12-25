/** Gunshots. Most share one physical model (blast wave, gas, body, sub, action, landscape); launchers are hand-built around an open pipe. */
import type { GunSound } from '../core/types';
import { type Buf, type Job, type Kit, type Mode, R, type Recipes } from './dsp';
import { RIP } from './gau8';
import { clack, tick } from './mech';

export type GunBufferId = GunSound | 'sup_small' | 'sup_big' | 'gau8_start' | 'gau8_tail';

interface Shot {
  len: number; peak: number;
  /** Blast wave: positive phase (s), level. */ T: number; blast?: number;
  /** Supersonic snap: level, highpass Hz, decay. */ crack: [number, number, number];
  /** Resonant bark: level, start Hz, end Hz, Q, decay. */ body: [number, number, number, number, number];
  /** Escaping gas, falling lowpass: level, start Hz, end Hz, decay. */ gas: [number, number, number, number];
  /** Sub: level, start Hz, end Hz, glide tau, decay. */ sub: [number, number, number, number, number];
  /** Saturation of everything above. Higher = denser, more violent. */ drive: number;
  /** Rolling tail: level, decay, brightness. */ tail: [number, number, number];
  /** Slap-back from the landscape: time, level. */ slaps?: [number, number][];
  /** Action noise: time, pitch Hz, level. */ mech?: [number, number, number][];
  /** Ringing metal. */ ring?: Mode[];
}

function* shot(k: Kit, s: Shot): Job {
  // The bright half and the heavy half are driven separately; together, the lows would chop the crack into a buzz.
  const hot = Math.min(s.len, 1.1), a = k.buf(s.len), low = k.buf(s.len);
  k.mix(a, k.blast(k.v(s.T, 0.12)), 0, (s.blast ?? 1.3) * 0.7);
  k.mix(a, k.exp(k.hp(k.noise(s.crack[2] * 7), k.v(s.crack[1])), s.crack[2], 0.0001), 0, s.crack[0] * 1.6);
  const [bl, b0, b1, bq, bd] = s.body, v = k.v(1, 0.05);
  k.mix(a, k.exp(k.fall(k.noise(Math.min(hot, bd * 7)), b0 * v, b1 * v, bd * 0.8, bq, 'bp'), bd, 0.0003), 0, bl * 2.2);
  yield;
  const [gl, g0, g1, gd] = s.gas;
  k.mix(a, k.exp(k.fall(k.noise(Math.min(hot, gd * 7)), k.v(g0, 0.1), k.v(g1, 0.1), gd * 0.6), gd, 0.0003, gd * 0.12), 0, gl * 1.4);
  const [sl, s0, s1, st, sd] = s.sub;
  k.mix(low, k.punch(Math.min(s.len, sd * 7), k.v(s0), k.v(s1), st, sd), 0.0006); k.mix(low, k.blast(k.v(s.T * 1.6, 0.1)), 0, 0.8);
  yield;
  // Two gentle stages sound thicker than one brutal one.
  k.sat(a, s.drive * 0.6, 0.12); k.peak(a, 3000, 0.8, 3); k.sat(low, 1.6 + s.drive * 0.2); k.mix(a, low, 0, 0.16 + sl * 0.26); k.sat(a, 1.4 + s.drive * 0.13);
  if (s.ring) k.addModes(a, 0.001, s.ring.map(([f, d, g]) => [k.v(f, 0.02), d, g] as const));
  yield;
  yield* landscape(k, a, s.tail, s.slaps);
  for (const [t, f, g] of s.mech ?? []) k.mix(a, clack(k, k.v(f, 0.08), 0.35, 0.012), k.v(t, 0.08), g);
  return k.finish(a, s.peak, Math.min(0.12, s.len * 0.25));
}

/** Diffuse roar plus discrete echoes that arrive later, longer and duller. */
function* landscape(k: Kit, a: Buf, [level, tau, cut]: [number, number, number], slaps: [number, number][] = []): Job {
  const len = a.length / k.sr;
  k.mix(a, k.exp(k.fall(k.noise(len, 'pink'), cut * 2.2, cut * 0.35, tau), tau, 0.012), 0, level * 2.4);
  yield;
  for (const [t0, g] of slaps) {
    const t = k.v(t0, 0.07), c = Math.max(260, cut * 1.3 * Math.exp(-t * 1.1)), d = 0.045 + t * 0.22; if (t > len - 0.05) continue;
    const e = k.exp(k.lp(k.noise(Math.min(len - t, d * 6), 'pink'), c), d, 0.006 + t * 0.035);
    k.mix(a, e, t, g * 3); k.mix(a, k.exp(k.tone(Math.min(len - t, d * 4), 120, 55, 0.05), d * 0.6, 0.012), t, g * 0.5);
    yield;
  }
  return a;
}

// Small, dry and sharp, but still plainly a rifle: it has to outrank its own bolt.
const PLINK: Shot = { len: 0.46, peak: 0.66, T: 0.0003, blast: 1.2, crack: [1.5, 2500, 0.011], body: [0.95, 1550, 640, 1, 0.026], gas: [0.7, 10500, 1300, 0.03], sub: [0.75, 230, 88, 0.018, 0.042], drive: 2.8, tail: [0.09, 0.1, 2300], slaps: [[0.1, 0.05], [0.21, 0.025]] };
const PISTOL: Shot = { len: 0.55, peak: 0.7, T: 0.0004, crack: [1.1, 2200, 0.012], body: [1, 1150, 480, 0.9, 0.03], gas: [0.9, 9500, 950, 0.04], sub: [1, 190, 62, 0.022, 0.06], drive: 3.4, tail: [0.1, 0.11, 1900], slaps: [[0.11, 0.045]], mech: [[0.052, 1900, 0.16], [0.088, 1500, 0.2]] };
const MAGNUM: Shot = { len: 1.15, peak: 0.86, T: 0.0009, blast: 1.7, crack: [1.5, 1900, 0.02], body: [1.1, 900, 300, 0.9, 0.06], gas: [1.2, 13000, 700, 0.08], sub: [1.25, 165, 44, 0.03, 0.13], drive: 6, tail: [0.15, 0.22, 1700], slaps: [[0.13, 0.08], [0.27, 0.045]] };
const SHOTGUN: Shot = { len: 1.2, peak: 0.92, T: 0.0017, blast: 1.5, crack: [0.7, 1500, 0.022], body: [1.4, 520, 170, 0.8, 0.1], gas: [1.4, 6500, 380, 0.13], sub: [1.7, 135, 38, 0.04, 0.2], drive: 6.5, tail: [0.17, 0.26, 1100], slaps: [[0.12, 0.09], [0.26, 0.055]] };
const SMG: Shot = { len: 0.27, peak: 0.66, T: 0.0003, crack: [1, 2600, 0.008], body: [1.2, 1400, 700, 1.3, 0.02], gas: [0.7, 8500, 1300, 0.024], sub: [0.9, 210, 80, 0.016, 0.036], drive: 3.6, tail: [0.06, 0.06, 2000], mech: [[0.03, 2600, 0.24], [0.058, 1700, 0.26]] };
const RIFLE: Shot = { len: 0.62, peak: 0.8, T: 0.0005, blast: 1.5, crack: [1.7, 3000, 0.014], body: [1, 1500, 560, 1, 0.034], gas: [1.1, 14000, 1100, 0.05], sub: [1, 170, 56, 0.022, 0.07], drive: 5, tail: [0.13, 0.13, 2300], slaps: [[0.1, 0.06], [0.2, 0.03]], mech: [[0.045, 2300, 0.12]], ring: [[1870, 0.05, 0.1], [2630, 0.035, 0.06]] };
const AK: Shot = { len: 0.66, peak: 0.84, T: 0.0008, blast: 1.4, crack: [1.1, 1700, 0.018], body: [1.8, 820, 390, 1.6, 0.05], gas: [1, 7500, 800, 0.055], sub: [1.2, 155, 50, 0.025, 0.09], drive: 7, tail: [0.13, 0.14, 1500], slaps: [[0.12, 0.06]], mech: [[0.034, 900, 0.36], [0.062, 1350, 0.4], [0.083, 760, 0.24]], ring: [[690, 0.045, 0.16], [1130, 0.035, 0.13], [1910, 0.028, 0.1], [2710, 0.02, 0.07]] };
const SNIPER: Shot = { len: 2.7, peak: 0.9, T: 0.0007, blast: 1.9, crack: [2, 2600, 0.02], body: [1, 1100, 330, 0.9, 0.055], gas: [1.2, 15000, 600, 0.075], sub: [1.3, 150, 42, 0.03, 0.15], drive: 6, tail: [0.2, 0.55, 1500], slaps: [[0.17, 0.22], [0.36, 0.19], [0.62, 0.17], [0.97, 0.12], [1.45, 0.08]] };
const FIFTY: Shot = { len: 2.6, peak: 0.97, T: 0.0024, blast: 2, crack: [1.4, 1700, 0.03], body: [1.5, 640, 130, 0.8, 0.15], gas: [1.7, 11000, 300, 0.19], sub: [2.3, 118, 29, 0.05, 0.36], drive: 9, tail: [0.24, 0.55, 1100], slaps: [[0.16, 0.16], [0.36, 0.13], [0.7, 0.09], [1.15, 0.055]], ring: [[1240, 0.5, 0.05], [2170, 0.42, 0.045], [3310, 0.55, 0.03]] };
const LMG: Shot = { len: 0.44, peak: 0.86, T: 0.0009, blast: 1.4, crack: [0.9, 1900, 0.013], body: [1.5, 680, 260, 1.1, 0.045], gas: [1.1, 7500, 600, 0.05], sub: [1.8, 140, 46, 0.022, 0.09], drive: 7, tail: [0.11, 0.1, 1300], mech: [[0.036, 1200, 0.26], [0.066, 2800, 0.18], [0.09, 3300, 0.14]] };
const MINIGUN: Shot = { len: 0.125, peak: 0.72, T: 0.0005, crack: [0.9, 2400, 0.007], body: [1.5, 980, 420, 1.4, 0.02], gas: [0.9, 9000, 900, 0.022], sub: [1.4, 165, 85, 0.012, 0.028], drive: 6, tail: [0.04, 0.03, 1800] };

// .45 out of a long heavy receiver: round, woody, unhurried.
const TOMMY: Shot = { len: 0.4, peak: 0.76, T: 0.0009, blast: 1.2, crack: [0.55, 1500, 0.01], body: [1.7, 560, 270, 1.5, 0.038], gas: [0.85, 5200, 600, 0.036], sub: [1.5, 150, 58, 0.02, 0.07], drive: 5, tail: [0.09, 0.08, 1300], mech: [[0.04, 780, 0.34], [0.075, 1150, 0.3]], ring: [[520, 0.04, 0.12], [1240, 0.025, 0.07]] };
const HMG: Shot = { len: 0.95, peak: 0.95, T: 0.0019, blast: 1.9, crack: [1.2, 1700, 0.024], body: [1.7, 500, 140, 0.9, 0.085], gas: [1.4, 9000, 380, 0.1], sub: [2.3, 120, 34, 0.035, 0.17], drive: 8.5, tail: [0.17, 0.2, 1100], slaps: [[0.14, 0.12], [0.31, 0.07]], mech: [[0.048, 640, 0.4], [0.092, 980, 0.34], [0.118, 2400, 0.14]], ring: [[860, 0.09, 0.07], [1530, 0.07, 0.05]] };

const std = (s: Shot, variants: number, rate = 32000) => R(variants, rate, (k) => shot(k, s));

/** Hollow launch tube: pressure pop exciting an open pipe. */
function tube(k: Kit, len: number, f: number, fall: number, decay: number): Buf {
  const b = k.exp(k.lp(k.noise(len), f * 9), decay * 0.35, 0.002);
  k.comb(b, f, 0.93, 0.35); k.comb(b, f * 2.01, 0.5, 0.4);
  k.mix(k.norm(b, 0.5), k.exp(k.tone(len, f * fall, f, 0.03), decay, 0.003), 0, 0.9);
  for (const [m, a] of [[2.95, 0.28], [4.9, 0.14], [6.8, 0.07]] as const) k.mix(b, k.exp(k.tone(len, f * m * 1.12, f * m, 0.02), decay / m ** 0.6, 0.002), 0, a);
  return b;
}

export const GUNS: Recipes<GunBufferId> = {
  plink22: std(PLINK, 4, 44100), pistol: std(PISTOL, 5, 44100), magnum: std(MAGNUM, 4), shotgun: std(SHOTGUN, 4), smg: std(SMG, 5), rifle: std(RIFLE, 5), ak: std(AK, 5),
  sniper: std(SNIPER, 2), fifty: std(FIFTY, 3), lmg: std(LMG, 5), minigun: std(MINIGUN, 6), tommy: std(TOMMY, 5), hmg: std(HMG, 4),

  sup_small: R(4, 32000, function* (k) {
    const b = k.buf(0.3);
    k.mix(b, k.exp(k.fall(k.noise(0.22), 3400, 480, 0.03, 0.9), 0.034, 0.0015, 0.004), 0, 1);
    k.mix(b, k.exp(k.tone(0.12, 190, 90, 0.015), 0.025, 0.001), 0, 0.5); yield;
    k.mix(b, clack(k, k.v(2100), 0.3), 0.034, 0.3); k.mix(b, clack(k, k.v(1600), 0.4), 0.07, 0.34);
    return k.finish(b, 0.4, 0.04);
  }),
  sup_big: R(4, 32000, function* (k) {
    const b = k.buf(0.6);
    k.mix(b, k.exp(k.fall(k.noise(0.5), 2600, 260, 0.055, 0.9), 0.07, 0.002, 0.008), 0, 1.1);
    k.mix(b, k.punch(0.4, 150, 56, 0.03, 0.06), 0, 0.6); yield;
    k.sat(b, 2); k.mix(b, clack(k, k.v(1250), 0.5), 0.05, 0.22);
    return k.finish(b, 0.5, 0.06);
  }),

  rocket: R(3, 32000, function* (k) {
    const a = k.buf(1.9);
    k.mix(a, k.blast(0.004), 0, 1.4); k.mix(a, k.exp(k.fall(k.noise(0.5), 9000, 400, 0.05), 0.09), 0, 1.3);
    k.mix(a, k.punch(0.9, 120, 38, 0.06, 0.17), 0, 1.1); k.sat(a, 5); yield;
    // Motor: rushing noise that climbs, then leaves for somewhere else.
    const w = k.noise(1.85, 'pink'); k.sweep(w, 'bp', (t) => 420 + 2300 * Math.sin(Math.min(1, t / 0.55) * 1.57) * Math.exp(-Math.max(0, t - 0.35) * 1.5), 0.7); yield;
    k.grit(w, 90, 0.35, 1); k.env(w, [0, 0], [0.05, 0.8], [0.22, 1], [0.6, 0.55], [1.3, 0.12], [1.85, 0]); k.mix(a, k.sat(w, 2.2), 0.015, 0.62); yield;
    const roar = k.exp(k.lp(k.noise(1.6, 'brown'), 260), 0.4, 0.04); k.mix(a, k.norm(roar), 0.02, 0.5);
    return k.finish(k.sat(a, 1.7), 0.92, 0.25);
  }),
  grenade: R(4, 32000, function* (k) {
    const b = tube(k, 0.6, k.v(172, 0.03), 1.7, 0.075); yield;
    k.mix(b, k.exp(k.hp(k.noise(0.05), 1500), 0.007), 0, 0.55); k.mix(b, k.exp(k.fall(k.noise(0.3), 3000, 500, 0.05), 0.06, 0.004), 0.004, 0.4);
    k.sat(b, 3); k.mix(b, clack(k, 1100, 0.3), 0.1, 0.1);
    return k.finish(b, 0.8, 0.08);
  }),
  flame: R(4, 24000, function* (k) {
    const b = k.noise(0.34, 'pink'); k.sweep(b, 'lp', (t) => 500 + 1500 * Math.sin(Math.min(1, t / 0.2) * 3.1), 0.8); yield;
    k.grit(b, 70, 0.5, 1); k.env(b, [0, 0], [0.05, 1], [0.12, 0.7], [0.34, 0]); k.mix(b, k.exp(k.tone(0.3, 95, 60, 0.05), 0.07, 0.02), 0, 0.35);
    return k.finish(b, 0.32, 0.08);
  }),
  // Hollow, metallic, and it keeps doing it: a pipe organ that hates you.
  mk19: R(5, 32000, function* (k) {
    const f = k.v(148, 0.03), b = tube(k, 0.62, f, 1.9, 0.085); yield;
    k.mix(b, k.blast(0.0022), 0, 0.9); k.mix(b, k.exp(k.fall(k.noise(0.25), 3600, 420, 0.035), 0.045, 0.001), 0, 0.75);
    k.mix(b, k.exp(k.tone(0.4, 135, 48, 0.03), 0.07, 0.002), 0, 0.45); k.sat(b, 4); yield;
    // The bolt weighs as much as a small dog and slams home between rounds.
    k.mix(b, clack(k, k.v(620), 1.4, 0.03), k.v(0.085), 0.42); k.mix(b, clack(k, k.v(980), 0.7, 0.022), k.v(0.125), 0.3); k.mix(b, k.exp(k.grit(k.bp(k.noise(0.12), 2900, 1.4), 90, 1, 3), 0.05), 0.1, 0.35);
    k.echo(b, [[0.21, 0.13, 900]]); return k.finish(b, 0.86, 0.1);
  }),
  // Both ends open: the crack out front, the back-blast scouring everything behind.
  recoilless: R(2, 32000, function* (k) {
    const a = k.buf(2.7);
    k.mix(a, k.blast(0.003), 0, 2.6); k.mix(a, k.exp(k.hp(k.noise(0.3), 1500), 0.034, 0.0001), 0, 2.2); k.mix(a, k.exp(k.fall(k.noise(1.5), 14000, 520, 0.16), 0.23, 0.0003, 0.05), 0, 2.6); yield;
    k.mix(a, k.punch(2, 125, 32, 0.05, 0.3), 0, 1.6); k.mix(a, k.exp(k.bp(k.noise(0.6), 330, 2.5), 0.085), 0, 2.4); k.sat(a, 9, 0.12); yield;
    const jet = k.grit(k.noise(1.1, 'pink'), 75, 0.5, 1); k.sweep(jet, 'bp', (t) => 350 + 2100 * Math.exp(-t * 3.4), 0.6); k.env(jet, [0, 0], [0.03, 1], [0.24, 0.8], [0.6, 0.22], [1.1, 0]); k.mix(a, k.sat(jet, 3), 0.012, 0.6); yield;
    k.scatter(16, 0.18, 1.2, 1.4, (t, u) => k.mix(a, k.exp(k.bp(k.noise(0.05), k.r(600, 3200), 1.4), 0.006), t, 0.22 * (1 - u))); k.addModes(a, 0.002, [[430, 0.3, 0.07], [910, 0.24, 0.05], [1610, 0.18, 0.04]]);
    yield* landscape(k, a, [0.2, 0.55, 1200], [[0.17, 0.17], [0.4, 0.13], [0.78, 0.09], [1.3, 0.05]]);
    return k.finish(k.sat(a, 1.7), 1, 0.5);
  }),
  // M29 Davy Crockett: a watermelon-sized warhead leaving a drainpipe. All hollow boom, very little crack, long silence implied.
  davy: R(2, 32000, function* (k) {
    const a = tube(k, 2.9, k.v(74, 0.02), 1.9, 0.34); yield; k.norm(a, 0.9);
    k.mix(a, k.blast(0.006), 0, 1.5); k.mix(a, k.punch(2.4, 95, 30, 0.07, 0.36), 0, 1.2); k.mix(a, k.exp(k.fall(k.noise(1.2), 5200, 300, 0.12), 0.2, 0.001, 0.04), 0, 1.6); k.sat(a, 6, 0.1); yield;
    for (const [f, q, g] of [[222, 5, 1.6], [370, 6, 1.1], [520, 6, 0.7]] as const) k.mix(a, k.exp(k.bp(k.noise(1.4), f, q), 0.22, 0.002), 0, g); yield;
    const jet = k.grit(k.noise(1.3, 'pink'), 60, 0.5, 1); k.sweep(jet, 'bp', (t) => 300 + 1300 * Math.exp(-t * 3), 0.6); k.env(jet, [0, 0], [0.05, 1], [0.35, 0.6], [1.3, 0]); k.mix(a, jet, 0.02, 0.7); k.sat(a, 2);
    yield* landscape(k, a, [0.22, 0.7, 800], [[0.2, 0.2], [0.5, 0.17], [1, 0.12], [1.6, 0.07]]);
    return k.finish(k.sat(a, 1.6), 1, 0.7);
  }),
  // His son. The same drainpipe sawn short, and in the quiet afterwards the drum comes round for the next one: that quarter of a second has to be worth hearing too.
  davy_jr: R(4, 32000, function* (k) {
    const f = k.v(88, 0.025), a = k.buf(1.35), b = tube(k, 1.3, f, 2, 0.2); yield; k.mix(a, k.norm(b, 0.9));
    k.mix(a, k.blast(0.0045), 0, 1.5); k.mix(a, k.punch(1.1, 112, 33, 0.05, 0.22), 0, 1.25); k.mix(a, k.exp(k.fall(k.noise(0.7), 6000, 320, 0.07), 0.1, 0.0008, 0.02), 0, 1.4); k.sat(a, 6, 0.1); yield;
    for (const [m, q, g] of [[2.9, 5, 1.3], [4.8, 6, 0.8]] as const) k.mix(a, k.exp(k.bp(k.noise(0.7), f * m, q), 0.12, 0.002), 0, g); yield;
    yield* landscape(k, a, [0.14, 0.26, 900], [[0.17, 0.12]]); k.norm(a);
    // Tube back into battery; ratchet, ratchet, ratchet; and ten kilos of drum stops dead.
    k.mix(a, clack(k, k.v(420), 1.6, 0.04), k.v(0.09, 0.03), 0.34); k.mix(a, k.exp(k.tone(0.2, 120, 62, 0.03), 0.05, 0.002), 0.09, 0.3);
    for (let i = 0; i < 5; i++) k.mix(a, tick(k, k.v(1500 + i * 90, 0.05), 0.012), 0.18 + i * 0.026, 0.18 + i * 0.017); yield;
    k.mix(a, clack(k, k.v(300), 2, 0.06), 0.325, 0.54); k.mix(a, clack(k, k.v(760), 1, 0.03), 0.34, 0.28); k.mix(a, k.exp(k.tone(0.25, 105, 52, 0.03), 0.06, 0.002), 0.325, 0.42);
    return k.finish(k.sat(a, 1.4), 0.95, 0.25);
  }),
  // The rip itself lives in gau8.ts. This is only feed-chain rattle, because it gets called 65 times a second.
  gau8: R(4, 32000, function* (k) { const b = k.buf(0.05); k.mix(b, tick(k, k.v(2300, 0.2), 0.005), 0, 0.6); k.mix(b, k.exp(k.bp(k.noise(0.04), 1500, 1), 0.005), 0, 0.8); return k.finish(b, 0.24, 0.015); }),
  gau8_start: RIP.start, gau8_tail: RIP.tail,
};
