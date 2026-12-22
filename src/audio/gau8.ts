/**
 * GAU-8/A Avenger. 3,900 rounds a minute is 65 a second: fast enough that the ear stops hearing shots and starts hearing
 * a note. Everything here serves that: pulses long enough to run into each other, driven until they fuse, then shaped by
 * fixed resonances so the harmonics of 65 Hz growl like a voice.
 */
import { type Buf, type Job, type Kit, R } from './dsp';

const RATE = 65, SR = 32000;
/** Seven barrels, none quite alike; the pattern repeats 9 times a second and is most of the "tearing". */
const BARREL = [1, 0.93, 1.05, 0.88, 1.01, 0.95, 1.07];

/**
 * One round, plus the crack every round has in common. The shared part is what makes the train a note with harmonics up
 * into the kilohertz; the random part on top is the tearing.
 */
interface Round { body: Buf; air: Buf }
function same(k: Kit): Round {
  const body = k.blast(0.0011, 0.05), air = k.exp(k.hp(k.noise(0.024), 1000), 0.0045, 0.0002); k.gain(body, 1.3);
  k.addModes(body, 0, [[65, 0.016, 0.36], [130, 0.014, 0.6], [196, 0.012, 0.6], [292, 0.01, 0.6], [415, 0.0085, 0.95], [640, 0.0065, 0.9], [890, 0.0055, 0.85]]);
  return { body: k.mix(body, k.exp(k.bp(k.noise(0.02), 700, 0.7), 0.005, 0.0002), 0, 1.3), air };
}
function round(k: Kit, s: Round, body: Buf, air: Buf, at: number, g: number) {
  k.mix(body, s.body, at, g); k.mix(air, s.air, at, g * 0.8);
  k.mix(body, k.exp(k.bp(k.noise(0.016), k.v(620, 0.15), 0.8), 0.0045, 0.0002), at, g * 1.1); k.mix(air, k.exp(k.hp(k.noise(0.024), 1300), 0.006, 0.0002), at, g * 1.1);
}
/** Overdrive and formants. Runs on a whole track at once so the state carries from pulse to pulse. */
function* voice(k: Kit, body: Buf, air: Buf): Job {
  k.lp(air, 7500, 0.6);
  k.sat(body, 5.5, 0.15); yield; k.peak(body, 440, 1, 7.5); k.peak(body, 830, 1.2, 7); k.peak(body, 130, 0.9, 1.5); yield; k.sat(body, 2.6, -0.1); yield;
  k.mix(body, k.sat(air, 3), 0, 0.3); k.peak(body, 2300, 0.8, 4); yield; k.hp(body, 34); return k.lp(body, 9000, 0.6);
}

export const RIP = {
  loop: R(1, SR, function* (k) {
    // Rendered twice round with identical pulses; the second lap has settled filters, so its ends meet exactly.
    const pulses = 7 * 20, L = Math.round((pulses / RATE) * SR), lap = L / SR, body = new Float32Array(L * 2), air = new Float32Array(L * 2);
    const one = k.buf(lap + 0.09), oneAir = k.buf(lap + 0.09), s = same(k);
    for (let i = 0; i < pulses; i++) { round(k, s, one, oneAir, (i + k.r(-0.028, 0.028) + 0.1) / RATE, BARREL[i % 7]! * k.r(0.92, 1.08)); if (i % 12 === 11) yield; }
    for (const at of [0, L]) { for (const [d, src] of [[body, one], [air, oneAir]] as const) for (let i = 0; i < src.length && at + i < d.length; i++) d[at + i]! += src[i]!; } yield;
    yield* voice(k, body, air); yield; const b = body.slice(L, L * 2);
    // Gas roar filling the gaps, and the hydraulic motor underneath it all.
    const roar = k.loopify(k.bp(k.noise(lap + 0.2, 'pink'), 520, 0.5), 0.2, 1).slice(0, L); k.mix(b, roar, 0, 0.17); yield;
    const w = (f: number) => Math.round(f * lap) / lap; for (const [f, g] of [[455, 0.03], [910, 0.02], [1365, 0.014]] as const) k.mix(b, k.tone(lap, w(f)), 0, g);
    return k.norm(b, 0.98);
  }),
  /** Ragged first rounds while the barrels come up to speed. Overlaps the start of the loop. */
  start: R(3, SR, function* (k) {
    const body = k.buf(0.2), air = k.buf(0.2), gaps = [0, 0.021, 0.038, 0.0545, 0.07, 0.0854], s = same(k); // converging on 65 Hz
    gaps.forEach((t, i) => round(k, s, body, air, t + k.r(-0.0015, 0.0015) + 0.002, [1.25, 0.7, 1.05, 0.9, 1, 0.9][i]! * k.r(0.9, 1.1))); yield;
    yield* voice(k, body, air); k.mix(body, k.exp(k.tone(0.2, 130, 48, 0.03), 0.05, 0.002), 0, 0.55); k.env(body, [0, 1], [0.075, 1], [0.105, 0], [0.2, 0]);
    return k.finish(k.sat(body, 1.6), 0.98, 0.01);
  }),
  /** The valley answering. Half the reason anyone remembers this gun. */
  tail: R(2, SR, function* (k): Job {
    const LEN = 3.4, out = k.buf(LEN), body = k.buf(1.1), air = k.buf(1.1), s = same(k); let t = 0.001, i = 0;
    // The echo of the burst drops in pitch as it dies: brrrrrooooom.
    while (t < 1) { round(k, s, body, air, t, BARREL[i++ % 7]! * k.r(0.88, 1.12)); t += (1 + k.r(-0.05, 0.05)) / (RATE * (1 - 0.2 * t)); if (i % 12 === 11) yield; }
    const growl = yield* voice(k, body, air); yield;
    // [delay, level, brightness, length, onset]: each ridge is further away, so duller, longer and softer-edged.
    for (const [d, g, cut, len, on] of [[0, 0.95, 2600, 0.12, 0.0005], [0.05, 0.5, 1300, 0.35, 0.03], [0.3, 0.52, 850, 0.4, 0.07], [0.72, 0.4, 560, 0.5, 0.12], [1.28, 0.27, 400, 0.55, 0.16], [1.95, 0.15, 300, 0.5, 0.2]] as const) {
      const e = k.lp(k.lp(growl.slice(), k.v(cut, 0.08)), cut * 1.3); k.norm(e); k.exp(e, len * 0.55, on, len * 0.35); k.mix(out, e, k.v(d, 0.06), g); yield;
    }
    const roll = k.grit(k.lp(k.noise(LEN, 'brown'), 240), 13, 0.65, 1); k.norm(roll); k.exp(roll, 0.85, 0.05); k.mix(out, roll, 0.01, 0.42); yield;
    const haze = k.fall(k.noise(LEN, 'pink'), 1700, 260, 0.8); k.exp(haze, 0.6, 0.02); k.mix(out, haze, 0, 0.3);
    return k.finish(out, 0.9, 0.9);
  }),
};
