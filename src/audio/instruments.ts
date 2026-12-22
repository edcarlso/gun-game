/** The band. Notes are rendered once with amp and cabinet baked in, then repitched a few semitones by the sequencer. */
import { type Buf, type Job, type Kit, R, type Recipe } from './dsp';
import { snap } from './materials';
import { thump } from './mech';

export type Inst =
  | 'g_open_e' | 'g_open_a' | 'g_mute_e' | 'g_mute_a' | 'lead_a' | 'lead_e' | 'twang_e' | 'twang_b' | 'twang_a' | 'bass_e' | 'bass_a' | 'organ'
  | 'kick' | 'snare' | 'hat' | 'hat_open' | 'ride' | 'crash' | 'tom_hi' | 'tom_lo' | 'stomp' | 'tamb' | 'anvil';
/** MIDI note each pitched sample was recorded at. */
export const ROOT: Partial<Record<Inst, number>> = { g_open_e: 40, g_open_a: 45, g_mute_e: 40, g_mute_a: 45, lead_a: 57, lead_e: 64, twang_e: 40, twang_b: 47, twang_a: 57, bass_e: 28, bass_a: 33, organ: 52 };
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** Two gain stages into a closed-back 4x12. */
function* amp(k: Kit, b: Buf, gain: number): Job {
  k.hp(b, 95); k.peak(b, 750, 0.7, 5); k.sat(b, gain, 0.25); yield; k.hp(b, 70); k.sat(b, 2.4, -0.1); yield;
  k.hp(b, 85, 0.8); k.peak(b, 115, 1.1, 3.5); k.peak(b, 430, 0.9, -4); k.peak(b, 2500, 1, 4.5); yield; k.lp(b, 4300, 0.9); return k.lp(b, 5400, 0.7);
}
function chord(root: number, sec: number, mute: boolean): (k: Kit) => Job {
  return function* (k) {
    const b = k.buf(sec), f = hz(root) * k.v(1, 0.0012);
    // Root, fifth, octave, struck low to high a few ms apart.
    for (const [m, t, g] of [[1, 0, 1], [1.4983, 0.004, 0.85], [2, 0.009, 0.7]] as const) { k.mix(b, k.norm(k.pluck(sec - t, f * m * k.v(1, 0.001), mute ? { t60: 0.34, damp: 0.5, pick: 0.08, tone: 4200 } : { t60: 6, damp: 0.3, pick: 0.1, tone: 6500 })), t, g); yield; }
    if (mute) k.mix(b, k.exp(k.tone(sec, f * 1.02, f, 0.02), 0.05), 0, 0.6);
    yield* amp(k, b, mute ? 7 : 11); if (mute) k.exp(b, 0.12, 0.001, 0.05); else k.exp(b, 1.9, 0.001, 0.4);
    return k.finish(b, 0.7, mute ? 0.03 : 0.3);
  };
}
const lead = (root: number, sec: number) => function* (k: Kit): Job {
  // Vibrato arrives late, like a guitarist remembering to emote.
  const f = hz(root), src = k.pluck(sec, f, { t60: 7, damp: 0.25, pick: 0.22, tone: 6000 }), b = k.buf(sec); k.norm(src); yield;
  const d = 0.0011 * k.sr; for (let i = 0; i < b.length; i++) { const t = i / k.sr, x = i - d * (1 + Math.min(1, Math.max(0, t - 0.22) * 4) * Math.sin(t * 35)) - 1, j = Math.floor(x), u = x - j; if (j >= 0) b[i] = src[j]! * (1 - u) + (src[j + 1] ?? 0) * u; } yield;
  k.sat(b, 5); yield* amp(k, b, 9); k.exp(b, 1.1, 0.002, 0.35); k.echo(b, [[0.21, 0.24, 2600], [0.42, 0.11, 1900]]); return k.finish(b, 0.6, 0.25);
};
const twang = (root: number, sec: number) => function* (k: Kit): Job {
  const f = hz(root), b = k.norm(k.pluck(sec, f, { t60: 4.5, damp: 0.2, pick: 0.07, tone: 9000 })); yield; k.mix(b, k.norm(k.pluck(sec, f * 1.0016, { t60: 4, damp: 0.22, pick: 0.05, tone: 8000 })), 0.0004, 0.5); yield;
  k.peak(b, 1900, 0.8, 6); k.peak(b, 240, 1, 2); k.sat(b, 1.7, 0.2); k.hp(b, 75);
  // Spring tank: a tight cluster of dispersive repeats that go "boing" on every pick.
  const wet = k.hp(b.slice(), 350); k.echo(wet, [[0.033, 0.7, 3400], [0.041, -0.6, 3000], [0.067, 0.5, 2600], [0.083, -0.4, 2400], [0.121, 0.35, 2000], [0.163, -0.25, 1700]]); yield; k.mix(b, wet, 0.012, 0.42); return k.finish(k.exp(b, 1.5, 0.001, 0.2), 0.66, 0.3);
};
const bass = (root: number) => function* (k: Kit): Job {
  const f = hz(root), b = k.norm(k.pluck(1.5, f, { t60: 3.2, damp: 0.42, pick: 0.09, tone: 3800 })); yield; k.mix(b, k.exp(k.tone(1.5, f), 0.7), 0, 0.5); k.mix(b, k.exp(k.tone(1.5, f * 2), 0.6), 0, 0.3); k.sat(b, 3.2, 0.2); k.lp(b, 2600); k.peak(b, 850, 1, 4); k.hp(b, 34); return k.finish(k.exp(b, 0.7, 0.001, 0.1), 0.74, 0.12);
};
/** Struck metal disc: dense inharmonic squares through a highpass. */
function* cymbal(k: Kit, sec: number, tau: number, hp: number, noise: number, peak: number): Job {
  const b = k.buf(sec); for (const f of [317, 446, 523, 631, 797, 1041]) { k.mix(b, k.tone(sec, f * 1.63, f * 1.63, 1, 'sq'), 0, 0.2); } yield; k.mix(b, k.noise(sec), 0, noise); k.hp(b, hp); k.hp(b, hp * 0.8); yield; k.exp(b, tau, 0.0005); return k.finish(b, peak, sec * 0.25);
}

export const INSTRUMENTS: Record<Inst, Recipe> = {
  g_open_e: R(2, 32000, chord(40, 2.6, false)), g_open_a: R(2, 32000, chord(45, 2.6, false)), g_mute_e: R(3, 32000, chord(40, 0.36, true)), g_mute_a: R(3, 32000, chord(45, 0.36, true)),
  lead_a: R(1, 32000, lead(57, 1.9)), lead_e: R(1, 32000, lead(64, 1.9)), twang_e: R(2, 32000, twang(40, 2.2)), twang_b: R(1, 32000, twang(47, 2)), twang_a: R(2, 32000, twang(57, 1.8)), bass_e: R(1, 24000, bass(28)), bass_a: R(1, 24000, bass(33)),
  organ: R(1, 24000, function* (k) { const L = 2.4, f = hz(52), b = k.buf(L); for (const [m, g] of [[0.5, 0.6], [1, 1], [1.5, 0.6], [2, 0.7], [3, 0.4], [4, 0.35]] as const) { k.mix(b, k.glide(L, (t) => f * m * (1 + 0.004 * Math.sin(t * 40))), 0, g); } yield; k.sat(b, 2.2); k.lp(b, 2600); k.env(b, [0, 0], [0.03, 1], [1.8, 0.9], [L, 0]); return k.finish(b, 0.5, 0.2); }),

  kick: R(2, 32000, function* (k) { const b = k.exp(k.tone(0.42, 170, 47, 0.022), 0.1, 0.0008, 0.03); k.mix(b, snap(k, 3600, 0.8, 0.0025), 0, 1.3); k.mix(b, k.exp(k.lp(k.noise(0.08), 900), 0.012), 0, 0.5); return k.finish(k.sat(b, 2.6), 0.92, 0.06); }),
  snare: R(3, 32000, function* (k) { const b = k.exp(k.tone(0.3, 290, 188, 0.012), 0.055); k.mix(b, k.exp(k.tone(0.3, 420, 330, 0.01), 0.03), 0, 0.5); k.mix(b, k.exp(k.bp(k.noise(0.45), 3300, 0.5), 0.085, 0.0004), 0, 2.2); k.mix(b, k.exp(k.hp(k.noise(0.05), 2500), 0.006), 0, 0.9); yield; k.mix(b, k.exp(k.lp(k.hp(k.noise(0.4), 500), 2800), 0.07, 0.01), 0.018, 0.45); return k.finish(k.sat(b, 2.4), 0.86, 0.1); }),
  hat: R(3, 44100, (k) => cymbal(k, 0.11, 0.018, 7000, 0.7, 0.4)), hat_open: R(1, 44100, (k) => cymbal(k, 0.55, 0.14, 6200, 0.7, 0.42)),
  ride: R(1, 44100, function* (k) { const b = yield* cymbal(k, 1.1, 0.3, 5200, 0.35, 0.3); k.addModes(b, 0, [[3150, 0.12, 0.16], [4710, 0.08, 0.12]]); return k.finish(b, 0.4, 0.3); }), crash: R(1, 44100, (k) => cymbal(k, 2.1, 0.5, 3000, 1.3, 0.55)),
  tom_hi: R(1, 32000, function* (k) { const b = k.exp(k.tone(0.5, 260, 142, 0.03), 0.12); k.mix(b, snap(k, 2200, 0.7, 0.005), 0, 0.9); return k.finish(k.sat(b, 2), 0.8, 0.1); }), tom_lo: R(1, 32000, function* (k) { const b = k.exp(k.tone(0.6, 180, 86, 0.04), 0.16); k.mix(b, snap(k, 1800, 0.7, 0.005), 0, 0.9); return k.finish(k.sat(b, 2), 0.86, 0.12); }),
  stomp: R(2, 32000, function* (k) { const b = k.buf(0.45); k.mix(b, thump(k, 125, 48, 0.055, 1.4, 700)); k.mix(b, thump(k, 150, 60, 0.03, 1, 1200), 0.009, 0.5); return k.finish(k.sat(b, 2.2), 0.86, 0.1); }),
  tamb: R(2, 44100, function* (k) { const b = k.buf(0.22); k.scatter(12, 0, 0.05, 1.5, (t) => k.addModes(b, t, [[k.r(5200, 9500), 0.022, 1]], 0.4)); k.mix(b, k.exp(k.hp(k.noise(0.2), 6500), 0.03, 0.003), 0, 0.5); return k.finish(b, 0.36, 0.04); }),
  anvil: R(1, 44100, function* (k) { const b = k.modes(0.8, [[1130, 0.12, 1], [1730, 0.1, 0.9], [2890, 0.08, 0.7], [4210, 0.05, 0.5], [6120, 0.03, 0.4]], 0.5); k.mix(b, snap(k, 4000, 0.8, 0.003), 0, 1.2); return k.finish(k.sat(b, 2), 0.5, 0.15); }),
};
