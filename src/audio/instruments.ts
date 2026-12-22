/** The band. Notes are rendered once with amp and cabinet baked in, then repitched a few semitones by the sequencer. */
import { type Buf, type Job, type Kit, R, type Recipe } from './dsp';
import { snap } from './materials';
import { thump } from './mech';
import { ORCHESTRA, type OrchInst } from './orchestra';

export type Inst = OrchInst
  | 'g_open_e' | 'g_open_a' | 'g_mute_e' | 'g_mute_a' | 'lead_a' | 'lead_e' | 'twang_e' | 'twang_b' | 'twang_a' | 'twang_hi' | 'lead_hi' | 'bass_hi' | 'bass_e' | 'bass_a' | 'organ'
  | 'kick' | 'snare' | 'hat' | 'hat_open' | 'ride' | 'crash' | 'tom_hi' | 'tom_lo' | 'stomp' | 'tamb' | 'anvil';
/** MIDI note each pitched sample was recorded at. */
export const ROOT: Partial<Record<Inst, number>> = { ...Object.fromEntries(Object.entries(ORCHESTRA).map(([k, v]) => [k, v.root])), g_open_e: 40, g_open_a: 45, g_mute_e: 40, g_mute_a: 45, lead_a: 57, lead_e: 64, twang_e: 40, twang_b: 47, twang_a: 57, twang_hi: 69, lead_hi: 76, bass_hi: 43, bass_e: 28, bass_a: 33, organ: 52 };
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
  ...ORCHESTRA, twang_hi: R(1, 32000, twang(69, 1.5)), lead_hi: R(1, 32000, lead(76, 1.7)), bass_hi: R(1, 24000, bass(43)), // new ones last: a sound's random seed is its place in the catalogue
};

/**
 * What a score can ask for by name. zones: samples from low to high, the nearest one plays; near: where chords and arpeggios sit; tail: steps a plucked or struck note rings
 * past its length; rel: seconds a held note takes to stop; strum: seconds between the notes of a chord.
 */
export interface VoiceDef { zones: readonly Inst[]; near: number; pan?: number; tail?: number; rel?: number; strum?: number }
const V = (zones: string, near: number, o: Omit<VoiceDef, 'zones' | 'near'> = {}): VoiceDef => ({ zones: zones.split(' ') as Inst[], near, ...o });
/**
 * Evens the samples out, so that a part gain of 1 is a tune on any voice: loudest quarter second, K-weighted, as a phone
 * speaker plays it (basses: as headphones do). Measured, then short dry sounds held back a little. Guitars stay bigger than a tune.
 */
export const TRIM: Partial<Record<Inst, number>> = {
  g_open_e: 0.6, g_open_a: 0.6, g_mute_e: 0.6, g_mute_a: 0.6, bass_e: 0.6, bass_a: 0.5, bass_hi: 0.45, twang_e: 0.58, twang_b: 0.62, twang_a: 0.5, twang_hi: 0.57, lead_a: 0.49, lead_e: 0.52, lead_hi: 0.44, org_lo: 0.75, org_hi: 0.57,
  brass_lo: 0.85, brass_hi: 0.63, tpt_lo: 0.9, tpt_hi: 0.7, fife: 0.6, flute: 0.65, calli_lo: 0.46, calli_hi: 0.47, squeak: 0.5, tuba_lo: 0.7, tuba_hi: 0.6, there_lo: 0.58, there_hi: 0.53, str_lo: 1.2, str_hi: 0.9, pipes_lo: 1, pipes_mid: 0.75, pipes_hi: 0.7, synth_lo: 0.79, synth_hi: 0.57, pulse_lo: 0.8, pulse_hi: 0.65,
  harpsi_lo: 1, harpsi_mid: 1.1, harpsi_hi: 1.4, nylon_lo: 1.1, nylon_hi: 1.07, banjo_lo: 1.3, banjo_hi: 1.5, pizz_lo: 1.4, pizz_hi: 1.3, mbox_lo: 0.79, mbox_hi: 0.66, glock: 0.8, chime: 0.9, vibes_lo: 1.3, vibes_hi: 0.8, xylo_lo: 1.6, xylo_hi: 1.6, ep_lo: 1.1, ep_hi: 0.6,
};
export const VOICES = {
  /** Distorted power chords, double tracked. One note = root, fifth and octave. */ gtr: V('g_open_e g_open_a', 43), bass: V('bass_e bass_a bass_hi', 33), twang: V('twang_e twang_b twang_a twang_hi', 57, { tail: 1.5 }), lead: V('lead_a lead_e lead_hi', 69, { pan: 0.18 }), organ: V('org_lo org_hi', 60),
  brass: V('brass_lo brass_hi', 65), tpt: V('tpt_lo tpt_hi', 72), fife: V('fife', 84), flute: V('flute', 76), calli: V('calli_lo calli_hi', 72), squeak: V('squeak', 79), tuba: V('tuba_lo tuba_hi', 36), there: V('there_lo there_hi', 74, { rel: 0.1 }),
  strings: V('str_lo str_hi', 67, { rel: 0.12 }), pipes: V('pipes_lo pipes_mid pipes_hi', 67, { rel: 0.08 }), synth: V('synth_lo synth_hi', 72), pulse: V('pulse_lo pulse_hi', 40),
  harpsi: V('harpsi_lo harpsi_mid harpsi_hi', 67, { tail: 0.5, strum: 0.012 }), nylon: V('nylon_lo nylon_hi', 60, { tail: 1, strum: 0.014 }), banjo: V('banjo_lo banjo_hi', 62, { tail: 2, strum: 0.02 }), pizz: V('pizz_lo pizz_hi', 62, { tail: 2 }),
  mbox: V('mbox_lo mbox_hi', 84, { tail: 8 }), glock: V('glock', 84, { tail: 6 }), chime: V('chime', 67, { tail: 12 }), vibes: V('vibes_lo vibes_hi', 67, { tail: 4 }), xylo: V('xylo_lo xylo_hi', 76, { tail: 2 }), ep: V('ep_lo ep_hi', 64, { tail: 0.5 }),
} satisfies Record<string, VoiceDef>;
export type VoiceName = keyof typeof VOICES;
