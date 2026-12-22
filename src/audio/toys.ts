/** Everything with a personality: bells, horns, pianos, alarms, fireworks. */
import type { SfxName } from '../core/types';
import { type Buf, type Kit, type Mode, R, type Recipes } from './dsp';
import { glassFall, snap } from './materials';
import { clack, thump, tick } from './mech';

export type ToyName = Extract<SfxName, 'ding' | 'bell' | 'ricochet' | 'pop' | 'splash' | 'zap' | 'piano_crash' | 'car_alarm' | 'jackpot' | 'glass_rain' | 'squeak' | 'party_horn' | 'arcade_death' | 'quack' | 'airhorn' | 'clank' | 'thud' | 'firework_whistle' | 'firework_crackle' | 'fuse' | 'hiss'>;

export const chime = (f: number, tau: number): Mode[] => [[f, tau, 1], [f * 1.004, tau * 0.9, 0.6], [f * 2.76, tau * 0.45, 0.5], [f * 5.4, tau * 0.18, 0.3], [f * 8.9, tau * 0.08, 0.15]];
/** Reed or brass-like tone: saw through formants. */
function reed(k: Kit, len: number, f: (t: number) => number, formants: [number, number, number][], shape: 'saw' | 'sq' = 'saw'): Buf {
  const src = k.glide(len, f, shape), out = k.buf(len); for (const [hz, q, g] of formants) k.mix(out, k.bp(src.slice(), hz, q), 0, g); return out;
}

export const TOYS: Recipes<ToyName> = {
  ding: R(2, 32000, function* (k) { const b = k.modes(1.6, chime(k.v(2093, 0.005), 0.36), 0.6); k.mix(b, tick(k, 5200, 0.003), 0, 0.5); return k.finish(b, 0.56, 0.3); }),
  bell: R(1, 32000, function* (k) {
    const f = k.v(440, 0.01), b = k.modes(3.2, [[f * 0.5, 1.1, 0.7], [f, 0.8, 1], [f * 1.19, 0.65, 0.8], [f * 1.503, 0.5, 0.5], [f * 2.003, 0.55, 0.9], [f * 2.52, 0.3, 0.5], [f * 3.01, 0.25, 0.45], [f * 4.17, 0.14, 0.4], [f * 5.43, 0.08, 0.3]], 0.5); yield; k.mix(b, clack(k, 1400, 0.6), 0, 0.7); return k.finish(b, 0.68, 0.5);
  }),
  ricochet: R(5, 32000, function* (k) {
    const L = k.r(0.4, 0.62), f0 = k.r(3200, 4900), f1 = k.r(900, 1500), spin = k.r(28, 55); // pyeeeow, with the slug tumbling
    const b = k.glide(L, (t) => (f1 + (f0 - f1) * Math.exp((-t / L) * 1.9)) * (1 + 0.035 * Math.sin(t * spin * 6.28))); k.mod(b, (t) => 0.65 + 0.35 * Math.sin(t * spin * 6.28)); yield;
    k.mix(b, k.sweep(k.noise(L), 'bp', (t) => (f1 + (f0 - f1) * Math.exp((-t / L) * 1.9)) * 1.02, 9), 0, 1.6); k.env(b, [0, 0], [0.012, 0.5], [0.07, 0.8], [L * 0.5, 0.4], [L, 0]); k.mix(b, snap(k, 3500, 0.8, 0.0022), 0, 1.4); return k.finish(b, 0.46, 0.06);
  }),
  pop: R(5, 44100, function* (k) { const b = k.buf(0.16); k.mix(b, k.blast(0.0007), 0, 1.4); k.mix(b, k.exp(k.fall(k.noise(0.1), 8000, 900, 0.012), 0.012, 0.0001), 0, 0.9); k.mix(b, k.exp(k.tone(0.1, 780, 260, 0.012), 0.02), 0, 0.6); return k.finish(k.sat(b, 2), 0.68, 0.03); }),
  splash: R(4, 32000, function* (k) {
    const b = k.exp(k.fall(k.noise(1.2), 7500, 700, 0.16), 0.17, 0.006); k.grit(b, 130, 0.45, 1); k.mix(b, thump(k, 140, 55, 0.07, 1), 0, 1); yield;
    k.scatter(24, 0.08, 1, 1.3, (t, u) => { const f = k.r(380, 1500), tau = k.r(0.008, 0.03); k.mix(b, k.exp(k.glide(tau * 6, (x) => f * (1 + (x / tau) * 0.22)), tau, 0.002), t, 0.4 * (1 - u * 0.6)); }); return k.finish(b, 0.7, 0.2);
  }),
  zap: R(4, 44100, function* (k) {
    const L = 0.42, b = k.glide(L, (t) => 100 + 2600 * Math.exp(-t * 26) + 70 * Math.sin(t * 420), 'sq'); k.grit(b, 210, 0.95, 2.5); k.hp(b, 500); k.exp(b, 0.1); yield;
    k.mix(b, k.exp(k.grit(k.hp(k.noise(L), 2800), 170, 1, 5), 0.12), 0, 1.5); k.mix(b, k.exp(k.hp(k.noise(0.03), 1500), 0.004), 0, 1.2); return k.finish(k.sat(b, 2.2), 0.66, 0.05);
  }),
  piano_crash: R(1, 32000, function* (k) {
    const b = k.buf(4.2); k.mix(b, thump(k, 120, 42, 0.12, 1.3, 1200), 0, 1.5); k.mix(b, k.exp(k.fall(k.noise(0.6), 4000, 400, 0.08), 0.1), 0, 0.9); yield;
    // Eighty-eight strings, none of them happy: loose clusters rather than a chord.
    for (let i = 0; i < 17; i++) { const n = i < 7 ? k.r(24, 42) : k.r(42, 84), f = 440 * 2 ** ((n - 69) / 12), t = i < 10 ? k.r(0, 0.03) : k.r(0.08, 0.75), s = k.pluck(3.4 - t, f, { t60: k.r(2, 5) * (f > 700 ? 0.4 : 1), damp: 0.42, pick: 0.11, tone: 3200 }); k.mix(b, k.norm(s), t, k.r(0.16, 0.32)); if (i % 2) yield; }
    for (let i = 0; i < 9; i++) { const f = k.r(180, 620); k.addModes(b, k.r(0.05, 1.1), [[f, 0.035, 1], [f * 1.8, 0.02, 0.7], [f * 3.1, 0.012, 0.4]], k.r(0.15, 0.4)); } yield;
    return k.finish(k.sat(b, 2.4), 0.88, 1.1);
  }),
  car_alarm: R(1, 32000, function* (k) {
    const b = k.buf(3.3); // two chirps of three different alarms, like every car park ever
    k.mix(b, k.env(k.glide(1.05, (t) => 760 + 620 * ((t * 3.8) % 1), 'sq'), [0, 0], [0.01, 1], [1.03, 1], [1.05, 0]), 0.02, 0.5); yield;
    k.mix(b, k.env(k.glide(1.05, (t) => ((t * 5.7) % 1 < 0.5 ? 1180 : 880), 'sq'), [0, 0], [0.01, 1], [1.03, 1], [1.05, 0]), 1.1, 0.5); yield;
    k.mix(b, k.env(k.glide(1.05, (t) => 1050 + 420 * Math.sin(t * 60), 'sq'), [0, 0], [0.01, 1], [0.95, 1], [1.05, 0]), 2.18, 0.5); yield;
    k.hp(b, 480); k.peak(b, 1700, 1.2, 7); k.lp(b, 5200); return k.finish(k.sat(b, 1.8), 0.5, 0.05);
  }),
  jackpot: R(1, 32000, function* (k) {
    const b = k.buf(3.4), scale = [0, 4, 7, 12, 16, 19, 24]; for (let i = 0; i < 28; i++) { const n = scale[(i * 3 + (i >> 2)) % 7]!, f = 784 * 2 ** (n / 12); k.addModes(b, i * 0.085, chime(f, 0.12), 0.32); const s = k.exp(k.tone(0.12, f / 2, f / 2, 1, 'sq'), 0.03); k.mix(b, k.lp(s, 3000), i * 0.085, 0.14); if (i % 4 === 3) yield; }
    for (let i = 0; i < 62; i++) { const f = k.r(2800, 5600), t = 0.5 + k.rnd() ** 0.8 * 2.6; k.addModes(b, t, [[f, 0.035, 1], [f * 1.51, 0.025, 0.6]], k.r(0.08, 0.26)); if (i % 16 === 15) yield; } // coins hitting the tray
    return k.finish(k.sat(b, 1.7), 0.68, 0.25);
  }),
  glass_rain: R(2, 32000, function* (k) { const b = k.buf(2.7); k.mix(b, k.env(k.hp(k.noise(1.6), 3800), [0, 0], [0.12, 0.13], [1.6, 0])); yield; yield* glassFall(k, b, 120, 0, 2.4, 0.4, 2100, 9000); return k.finish(k.sat(b, 1.8), 0.62, 0.3); }),
  squeak: R(4, 32000, function* (k) {
    const f = k.v(1050, 0.1), one = (len: number, up: number) => { const s = reed(k, len, (t) => f * (1 + up * Math.sin((t / len) * 3.1)) * (1 + 0.012 * Math.sin(t * 210)), [[1900, 2.5, 1], [3400, 3, 0.8], [1000, 2, 0.5]]); k.mix(s, k.bp(k.noise(len), 3200, 1), 0, 0.12); return k.env(s, [0, 0], [0.012, 1], [len * 0.7, 0.7], [len, 0]); };
    const b = k.buf(0.36); k.mix(b, one(0.12, 0.45)); k.mix(b, one(0.17, 0.25), 0.15, 0.75); return k.finish(b, 0.5, 0.02);
  }),
  party_horn: R(3, 32000, function* (k) {
    const L = 0.85, f = k.v(330, 0.05), b = reed(k, L, (t) => f * (0.82 + 0.2 * Math.min(1, t / 0.09) + (t > 0.6 ? -(t - 0.6) * 0.75 : 0)) * (1 + 0.014 * Math.sin(t * 165)), [[850, 2, 1], [1750, 2.5, 1], [2900, 3, 0.6]]); yield;
    k.mod(b, (t) => 0.75 + 0.25 * Math.sin(t * 170)); k.mix(b, k.bp(k.noise(L), 2400, 0.7), 0, 0.1); k.env(b, [0, 0], [0.03, 1], [0.62, 0.95], [L, 0]); return k.finish(k.sat(b, 2.2), 0.6, 0.03);
  }),
  arcade_death: R(2, 32000, function* (k) {
    const L = 1.25, b = k.glide(L, (t) => { const s = Math.floor(t * 17); return 880 * 2 ** (-s / 7) * (s % 2 ? 1.5 : 1); }, 'sq'); k.env(b, [0, 0.5], [0.85, 0.4], [0.95, 0]); yield; // 8-bit, so quantise it
    const n = k.noise(0.75); let h = 0; for (let i = 0; i < n.length; i++) { const hold = 6 + Math.floor((i / n.length) * 34); if (i % hold === 0) h = n[i]! > 0 ? 1 : -1; n[i] = h; } k.exp(n, 0.2); k.mix(b, n, 0.42, 0.75); return k.finish(k.lp(b, 7500), 0.55, 0.05);
  }),
  quack: R(4, 32000, function* (k) {
    const q = (len: number, f: number) => { const s = reed(k, len, (t) => f * (1.12 - 0.35 * (t / len)) * (1 + 0.03 * Math.sin(t * 380)), [[1150, 4, 1.2], [2350, 5, 1], [3300, 5, 0.4]]); return k.env(s, [0, 0], [0.014, 1], [len * 0.6, 0.8], [len, 0]); };
    const f = k.v(235, 0.07), b = k.buf(0.44); k.mix(b, q(0.18, f)); if (k.chance(0.6)) k.mix(b, q(0.15, f * 0.92), 0.22, 0.8); return k.finish(k.sat(b, 2.5), 0.62, 0.02);
  }),
  airhorn: R(1, 32000, function* (k) {
    const toot = (len: number) => { const s = k.buf(len + 0.05); for (const f of [466, 554, 622, 233]) k.mix(s, k.glide(len, (t) => f * (1 - 0.12 * Math.exp(-t * 55)) * (1 - (t > len - 0.06 ? (t - len + 0.06) * 1.6 : 0)), 'saw'), 0, 0.3); k.env(s, [0, 0], [0.012, 1], [len - 0.04, 1], [len, 0]); return s; };
    const b = k.buf(1.65); k.mix(b, toot(0.13)); k.mix(b, toot(0.13), 0.18); k.mix(b, toot(0.13), 0.36); yield; k.mix(b, toot(0.95), 0.56); yield; k.peak(b, 1300, 1, 6); k.peak(b, 2900, 1.4, 5); k.hp(b, 260); k.sat(b, 3.5); k.echo(b, [[0.09, 0.2, 2200]]); return k.finish(b, 0.72, 0.08);
  }),
  clank: R(4, 32000, function* (k) { const f = k.r(380, 620), b = k.modes(0.9, [[f, 0.16, 1], [f * 1.41, 0.13, 0.8], [f * 2.24, 0.1, 0.8], [f * 3.37, 0.07, 0.6], [f * 4.9, 0.04, 0.5]], 0.5); k.mix(b, clack(k, 1200, 1), 0, 1); k.mix(b, tick(k, f * 3, 0.03), k.r(0.07, 0.11), 0.35); return k.finish(k.sat(b, 2), 0.68, 0.1); }),
  thud: R(4, 24000, function* (k) { return k.finish(k.sat(k.mix(k.buf(0.5), thump(k, k.v(120), 45, 0.06, 1.1, 650)), 2.2), 0.76, 0.08); }),
  firework_whistle: R(3, 32000, function* (k) {
    const L = 1.25, f0 = k.r(1500, 1900), f1 = k.r(3300, 4300), f = (t: number) => (f0 + (f1 - f0) * Math.sin((t / L) * 1.7)) * (1 + 0.02 * Math.sin(t * 95)); const b = k.glide(L, f); k.mix(b, k.glide(L, (t) => f(t) * 2.02), 0, 0.22); yield;
    k.mix(b, k.sweep(k.noise(L), 'bp', f, 5), 0, 0.7); k.env(b, [0, 0], [0.05, 0.7], [0.9, 1], [L, 0]); return k.finish(b, 0.42, 0.1);
  }),
  firework_crackle: R(1, 32000, function* (k) {
    const b = k.buf(1.9); k.mix(b, thump(k, 150, 50, 0.07, 1), 0, 0.8);
    for (let i = 0; i < 130; i++) { const u = k.rnd() ** 1.15, g = k.r(0.15, 1) * (1 - u * 0.75); k.mix(b, k.exp(k.hp(k.noise(0.012), k.r(1200, 4500)), k.r(0.0006, 0.0025), 0.0001), 0.05 + u * 1.75, g); if (i % 26 === 25) yield; }
    k.mix(b, k.exp(k.hp(k.noise(1.8), 5000), 0.5, 0.05), 0.03, 0.05); return k.finish(k.sat(b, 2), 0.7, 0.15);
  }),
  fuse: R(2, 32000, function* (k) { const L = 1.7, b = k.grit(k.hp(k.noise(L), 2600), 420, 0.85, 2); k.mix(b, k.grit(k.bp(k.noise(L), 1300, 1), 60, 1, 6), 0, 1.4); k.env(b, [0, 0], [0.06, 1], [1.45, 0.9], [L, 0]); return k.finish(b, 0.42, 0.15); }),
  hiss: R(3, 32000, function* (k) { const b = k.noise(1.15); k.sweep(b, 'bp', (t) => 5600 - 2200 * t, 0.7); k.env(b, [0, 0], [0.012, 1], [0.2, 0.65], [1.15, 0]); return k.finish(b, 0.46, 0.25); }),
};
