/** hit_* and break_* for every MaterialKind. */
import type { MaterialKind } from '../core/types';
import { type Buf, type Job, type Kit, type Mode, R, type Recipes } from './dsp';
import { clack, thump, tick } from './mech';

/** All but the ones that live in fungus.ts and festive.ts. */ type Kind = Exclude<MaterialKind, 'fungus' | 'fir'>;
export type MaterialSfx = `hit_${Kind}` | `break_${Kind}`;

const PLATE = [1, 1.47, 2.09, 2.56, 3.42, 4.21, 5.4, 6.83];
export const plate = (k: Kit, f: number, tau: number, bright = 0.35): Mode[] => PLATE.map((r, i) => [k.v(f * r, 0.07), tau / (1 + i * bright), 1 / (1 + i * 0.3)] as const);
export const shard = (k: Kit, lo: number, hi: number, tau: number): Mode[] => { const f = k.r(lo, hi); return [[f, tau, 1], [f * k.r(1.35, 1.9), tau * 0.7, 0.7], [f * k.r(2.2, 3.1), tau * 0.45, 0.45]]; };
/** Contact noise band. */
export const snap = (k: Kit, f: number, q: number, tau: number, len = tau * 7): Buf => k.exp(k.bp(k.noise(len), f, q), tau, 0.0002);
/** Rising sine blip: an air bubble. */
export const bubble = (k: Kit, f: number, tau: number): Buf => k.exp(k.glide(tau * 6, (t) => f * (1 + (t * 0.9) / tau / 4)), tau, 0.003);

/** Falling glass: a dense crash that thins into individual tinkles. */
export function* glassFall(k: Kit, a: Buf, n: number, t0: number, t1: number, g: number, lo = 2300, hi = 8200): Job {
  for (let i = 0; i < n; i++) { const u = k.rnd() ** 1.9; k.addModes(a, t0 + (t1 - t0) * u, shard(k, lo, hi, k.r(0.012, 0.075)), g * k.r(0.25, 1) * (1 - u * 0.65)); if (i % 16 === 15) yield; }
  return a;
}
/** Wood giving way: a volley of fibre snaps through the plank's own resonances. */
function* splinter(k: Kit, a: Buf, n: number, span: number, body: number): Job {
  const x = k.buf(span + 0.1); k.scatter(n, 0, span, 1.7, (t, u) => k.mix(x, k.exp(k.noise(0.03), k.r(0.0008, 0.005), 0.0001), t, k.r(0.3, 1) * (1 - u * 0.5))); yield;
  const w = x.slice(); k.bp(w, body, 2.2); const w2 = x.slice(); k.bp(w2, body * 2.7, 2.5); k.mix(a, w, 0, 2.4); k.mix(a, w2, 0, 2); yield;
  k.mix(a, k.hp(x, 1700), 0, 0.8); return a;
}
/** Wet: noise pushed through quickly wandering resonances. */
export function squelch(k: Kit, len: number, lo: number, hi: number, rate: number): Buf {
  const f = Array.from({ length: Math.ceil(len * rate) + 2 }, () => k.r(lo, hi));
  return k.sweep(k.noise(len, 'pink'), 'bp', (t) => { const x = t * rate, i = Math.floor(x), u = x - i; return f[i]! * (1 - u) + f[i + 1]! * u; }, 3.2);
}
function* crunch(k: Kit, a: Buf, n: number, t1: number, lo: number, hi: number, tau: number, g: number): Job {
  for (let i = 0; i < n; i++) { const u = k.rnd() ** 1.6; k.mix(a, snap(k, k.r(lo, hi), 2, tau * k.r(0.5, 1.6)), t1 * u, g * k.r(0.3, 1) * (1 - u * 0.6)); if (i % 16 === 15) yield; }
  return a;
}

export const MATERIALS: Recipes<MaterialSfx> = {
  hit_metal: R(5, 44100, function* (k) { const b = k.modes(0.7, plate(k, k.r(420, 980), k.r(0.09, 0.2)), 0.5); k.mix(b, snap(k, 3200, 0.8, 0.0025), 0, 2.2); k.mix(b, snap(k, 700, 1, 0.008), 0, 0.8); return k.finish(k.sat(b, 1.6), 0.62, 0.06); }),
  hit_glass: R(5, 44100, function* (k) { const b = k.modes(0.4, shard(k, 2400, 4200, 0.07), 0.6); k.addModes(b, 0, shard(k, 4200, 7000, 0.04), 0.4); k.mix(b, snap(k, 5000, 0.7, 0.0025), 0, 1.6); k.addModes(b, k.r(0.02, 0.06), shard(k, 3500, 7500, 0.03), 0.22); return k.finish(b, 0.52, 0.04); }),
  hit_ceramic: R(5, 44100, function* (k) { const b = k.modes(0.35, shard(k, 1100, 2100, 0.045), 0.7); k.mix(b, snap(k, 2600, 0.9, 0.003), 0, 1.6); k.addModes(b, k.r(0.015, 0.05), shard(k, 1800, 3600, 0.02), 0.3); return k.finish(b, 0.56, 0.04); }),
  hit_wood: R(5, 32000, function* (k) { const f = k.r(190, 330), b = k.modes(0.3, [[f, 0.04, 1], [f * 1.72, 0.03, 0.8], [f * 2.9, 0.02, 0.6], [f * 4.6, 0.012, 0.4]], 0.7); k.mix(b, snap(k, 1700, 0.8, 0.005), 0, 1.5); return k.finish(k.sat(b, 1.7), 0.62, 0.04); }),
  hit_concrete: R(5, 32000, function* (k) { const b = k.buf(0.4); k.mix(b, snap(k, 900, 0.6, 0.012), 0, 1.8); k.mix(b, snap(k, 3800, 0.7, 0.004), 0, 1); k.mix(b, k.exp(k.tone(0.12, 180, 90, 0.02), 0.02), 0, 0.6); yield; yield* crunch(k, b, 16, 0.24, 1500, 5000, 0.002, 0.35); return k.finish(k.sat(b, 1.8), 0.6, 0.06); }),
  hit_paper: R(4, 32000, function* (k) { const b = k.buf(0.16); k.mix(b, snap(k, 1300, 0.7, 0.007), 0, 1.4); k.mix(b, k.exp(k.grit(k.hp(k.noise(0.12), 2200), 700, 0.9), 0.025), 0, 0.5); return k.finish(b, 0.46, 0.03); }),
  hit_plastic: R(5, 32000, function* (k) { const f = k.r(420, 760), b = k.modes(0.22, [[f, 0.022, 1], [f * 1.9, 0.014, 0.8], [f * 3.3, 0.009, 0.5]], 0.8); k.mix(b, snap(k, 2400, 0.9, 0.003), 0, 1.3); return k.finish(b, 0.54, 0.03); }),
  hit_rubber: R(4, 24000, function* (k) { const f = k.r(120, 170), b = k.exp(k.glide(0.4, (t) => f * (1 + 0.9 * Math.exp(-t * 45) + 0.12 * Math.sin(t * 95))), 0.075, 0.001); k.mix(b, snap(k, 700, 1, 0.006), 0, 1.1); return k.finish(k.sat(b, 2), 0.6, 0.06); }),
  hit_candy: R(4, 44100, function* (k) { const b = k.buf(0.22); yield* crunch(k, b, 7, 0.05, 1800, 5200, 0.004, 1.3); k.addModes(b, 0.004, shard(k, 2600, 4600, 0.018), 0.4); return k.finish(b, 0.5, 0.03); }),
  hit_fruit: R(4, 32000, function* (k) { const b = thump(k, 230, 85, 0.028, 0.6, 800); const out = k.buf(0.3); k.mix(out, b); k.mix(out, k.exp(squelch(k, 0.24, 350, 1700, 70), 0.05, 0.004), 0.004, 1.8); return k.finish(k.sat(out, 1.8), 0.6, 0.05); }),
  hit_dirt: R(4, 24000, function* (k) { const b = k.buf(0.3); k.mix(b, thump(k, 150, 62, 0.025, 1, 600)); k.mix(b, k.exp(k.grit(k.lp(k.noise(0.28), 2400), 300, 0.9), 0.045, 0.003), 0, 0.45); return k.finish(k.sat(b, 1.6), 0.55, 0.06); }),
  hit_fabric: R(4, 24000, function* (k) { const b = k.buf(0.22); k.mix(b, k.exp(k.lp(k.noise(0.2, 'pink'), 900), 0.028, 0.002), 0, 1.8); k.mix(b, k.exp(k.tone(0.15, 130, 75, 0.02), 0.025, 0.001), 0, 0.6); return k.finish(b, 0.5, 0.05); }),
  hit_electronics: R(4, 44100, function* (k) { const b = k.buf(0.35); k.mix(b, clack(k, k.v(900), 0.6), 0, 0.8); yield; const z = k.grit(k.glide(0.22, (t) => 120 + 60 * Math.sin(t * 300), 'saw'), 260, 1, 4); k.exp(k.hp(z, 1400), 0.06); k.mix(b, z, 0.012, 1.1); k.mix(b, k.exp(k.grit(k.hp(k.noise(0.25), 4000), 220, 1, 6), 0.08), 0.01, 0.9); return k.finish(b, 0.58, 0.05); }),
  hit_cake: R(4, 24000, function* (k) { const b = k.buf(0.3); k.mix(b, thump(k, 160, 70, 0.03, 0.9, 500)); k.mix(b, k.exp(squelch(k, 0.26, 200, 800, 45), 0.05, 0.01), 0.006, 2); return k.finish(b, 0.52, 0.05); }),
  hit_gold: R(3, 32000, function* (k) { const f = k.r(1500, 2300), b = k.modes(0.9, [[f, 0.2, 1], [f * 1.006, 0.18, 0.5], [f * 2.41, 0.13, 0.6], [f * 3.9, 0.08, 0.4], [f * 5.2, 0.05, 0.25]], 0.5); k.mix(b, snap(k, 5000, 1, 0.002), 0, 1); return k.finish(b, 0.55, 0.12); }),
  hit_water: R(4, 32000, function* (k) { const b = k.exp(k.fall(k.noise(0.4), 4200, 700, 0.05), 0.045, 0.002); for (let i = 0; i < 4; i++) k.mix(b, bubble(k, k.r(420, 1100), k.r(0.012, 0.03)), k.r(0.01, 0.13), 0.7); return k.finish(b, 0.5, 0.06); }),

  break_metal: R(3, 32000, function* (k) {
    const b = k.buf(1.4); k.mix(b, k.exp(k.fall(k.noise(0.4), 7000, 500, 0.04), 0.06), 0, 1.4); k.mix(b, thump(k, 160, 55, 0.07, 1), 0, 1.1); yield;
    for (let i = 0; i < 6; i++) { k.addModes(b, i ? k.r(0.02, 0.75) ** 1.2 : 0, plate(k, k.r(180, 720), k.r(0.06, 0.24)), i ? k.r(0.12, 0.3) : 0.45); yield; }
    const t = k.grit(k.noise(0.4), 130, 0.9); k.sweep(t, 'bp', (x) => 1800 - x * 2200, 3); k.env(t, [0, 0], [0.04, 1], [0.4, 0]); k.mix(b, t, 0.01, 1.2);
    return k.finish(k.sat(b, 2.4), 0.8, 0.2);
  }),
  break_glass: R(4, 44100, function* (k) {
    const b = k.buf(0.95); k.mix(b, k.exp(k.hp(k.noise(0.25), 2600), 0.022, 0.0002), 0, 1.3); k.mix(b, snap(k, 1300, 0.8, 0.008), 0, 1.4); yield;
    for (let i = 0; i < 9; i++) k.addModes(b, k.r(0, 0.012), shard(k, 1500, 5200, k.r(0.03, 0.09)), 0.3); yield;
    yield* glassFall(k, b, 46, 0.015, 0.8, 0.34);
    return k.finish(k.sat(b, 1.9), 0.74, 0.12);
  }),
  break_ceramic: R(4, 32000, function* (k) {
    const b = k.buf(0.75); k.mix(b, snap(k, 1800, 0.6, 0.014), 0, 1.7); k.mix(b, k.exp(k.tone(0.1, 420, 210, 0.01), 0.018), 0, 0.7); yield;
    for (let i = 0; i < 6; i++) k.addModes(b, k.r(0, 0.012), shard(k, 750, 2300, k.r(0.02, 0.05)), 0.4); yield;
    yield* glassFall(k, b, 26, 0.02, 0.6, 0.4, 1200, 4300); yield* crunch(k, b, 14, 0.35, 1500, 4200, 0.003, 0.35);
    return k.finish(k.sat(b, 2), 0.74, 0.1);
  }),
  break_wood: R(4, 32000, function* (k) {
    const b = k.buf(0.8); k.mix(b, thump(k, 210, 75, 0.045, 0.9), 0, 1); yield* splinter(k, b, 40, 0.3, k.r(330, 520)); yield;
    for (let i = 0; i < 6; i++) { const f = k.r(260, 700); k.addModes(b, k.r(0.12, 0.6), [[f, 0.03, 1], [f * 1.8, 0.02, 0.7], [f * 3, 0.012, 0.4]], k.r(0.12, 0.35)); }
    return k.finish(k.sat(b, 2.6), 0.78, 0.1);
  }),
  break_concrete: R(3, 32000, function* (k) {
    const b = k.buf(1.2); k.mix(b, thump(k, 130, 45, 0.09, 1.3, 1100), 0, 1.3); k.mix(b, k.exp(k.fall(k.noise(0.5), 5000, 500, 0.06), 0.08), 0, 1.2); yield;
    yield* crunch(k, b, 70, 0.95, 400, 3200, 0.006, 0.75); const g = k.exp(k.grit(k.lp(k.noise(1.1), 1800), 240, 0.9), 0.28, 0.03); k.mix(b, g, 0.03, 0.4);
    return k.finish(k.sat(b, 2.4), 0.78, 0.2);
  }),
  break_paper: R(4, 32000, function* (k) {
    const b = k.grit(k.noise(0.42), 520, 0.95, 2); k.sweep(b, 'bp', (t) => 1400 + 5200 * t, 0.8); k.env(b, [0, 0], [0.006, 1], [0.16, 0.7], [0.42, 0]); yield; k.mix(b, k.exp(k.lp(k.noise(0.2), 700), 0.03, 0.001), 0, 1.4); return k.finish(b, 0.58, 0.06);
  }),
  break_plastic: R(4, 32000, function* (k) {
    const b = k.buf(0.6); k.mix(b, snap(k, 1500, 0.7, 0.012), 0, 1.8); k.mix(b, k.exp(k.tone(0.1, 330, 160, 0.012), 0.02), 0, 0.8); yield;
    for (let i = 0; i < 11; i++) { const f = k.r(480, 1700); k.addModes(b, k.rnd() ** 1.8 * 0.42, [[f, 0.018, 1], [f * 2.1, 0.01, 0.6]], k.r(0.2, 0.6)); } yield* crunch(k, b, 16, 0.2, 2000, 5000, 0.002, 0.6);
    return k.finish(k.sat(b, 2), 0.7, 0.08);
  }),
  break_rubber: R(4, 32000, function* (k) {
    const b = k.buf(0.55); k.mix(b, k.exp(k.fall(k.noise(0.2), 6500, 700, 0.02), 0.022, 0.0002), 0, 1.5); k.mix(b, k.blast(0.0014), 0, 1.2); yield;
    const w = k.glide(0.5, (t) => 260 * Math.exp(-t * 4) + 40 * Math.sin(t * 110), 'saw'); k.lp(w, 1100); k.exp(w, 0.1, 0.01); k.mix(b, w, 0.02, 0.5);
    return k.finish(k.sat(b, 2), 0.74, 0.08);
  }),
  break_candy: R(3, 32000, function* (k) {
    const b = k.buf(0.85); k.mix(b, snap(k, 1100, 0.6, 0.02), 0, 1.6); k.mix(b, k.exp(k.tone(0.15, 240, 100, 0.02), 0.03), 0, 0.8); yield; yield* crunch(k, b, 34, 0.3, 1300, 5200, 0.004, 0.9);
    // Sweets bouncing across the floor.
    k.scatter(30, 0.1, 0.78, 1.1, (t, u) => k.addModes(b, t, [[k.r(1500, 4200), 0.008, 1]], 0.4 * (1 - u * 0.7))); return k.finish(k.sat(b, 1.7), 0.7, 0.1);
  }),
  break_fruit: R(5, 32000, function* (k) {
    const b = k.buf(0.75); k.mix(b, thump(k, 200, 58, 0.055, 1.1, 1000), 0, 1.2); k.mix(b, snap(k, 1100, 0.8, 0.007), 0, 1.6); yield; // rind cracks first
    k.mix(b, k.exp(squelch(k, 0.55, 280, 2200, 55), 0.11, 0.008), 0.012, 2.8); yield;
    k.scatter(12, 0.1, 0.62, 1.2, (t, u) => k.mix(b, k.exp(k.lp(k.noise(0.06), k.r(500, 1500)), k.r(0.005, 0.014)), t, 0.8 * (1 - u * 0.6))); // seeds and pulp landing
    return k.finish(k.sat(b, 2.2), 0.78, 0.1);
  }),
  break_dirt: R(4, 24000, function* (k) {
    const b = k.buf(0.7); k.mix(b, thump(k, 140, 48, 0.06, 1.3, 700), 0, 1.2); k.mix(b, k.exp(k.grit(k.lp(k.noise(0.68), 2600), 260, 0.95), 0.13, 0.01), 0, 0.75); return k.finish(k.sat(b, 1.8), 0.68, 0.12);
  }),
  break_fabric: R(4, 32000, function* (k) {
    const b = k.buf(0.5); const r = k.grit(k.noise(0.3), 380, 0.8, 1.5); k.sweep(r, 'bp', (t) => 900 + 5200 * t, 1); k.env(r, [0, 0], [0.01, 0.8], [0.22, 1], [0.3, 0]); k.mix(b, r, 0, 1); k.mix(b, k.exp(k.lp(k.noise(0.4, 'pink'), 800), 0.07, 0.003), 0, 2); return k.finish(b, 0.6, 0.08);
  }),
  break_electronics: R(3, 32000, function* (k) {
    const b = k.buf(1.15); k.mix(b, snap(k, 1200, 0.6, 0.018), 0, 1.7); k.mix(b, thump(k, 180, 70, 0.04, 0.8), 0, 0.9); yield; yield* glassFall(k, b, 22, 0.01, 0.6, 0.3, 2000, 6500);
    const z = k.grit(k.glide(0.9, (t) => 110 + 900 * Math.exp(-t * 7), 'sq'), 90, 1, 5); k.hp(z, 700); k.exp(z, 0.22, 0.004); k.mix(b, z, 0.02, 0.8); yield;
    k.mix(b, k.exp(k.grit(k.hp(k.noise(1), 3600), 130, 1, 8), 0.3), 0.03, 1.2); const die = k.glide(0.75, (t) => 700 * Math.exp(-t * 4) + 60); k.env(die, [0, 0], [0.05, 0.22], [0.75, 0]); k.mix(b, die, 0.12, 1);
    return k.finish(k.sat(b, 2), 0.76, 0.15);
  }),
  break_cake: R(4, 24000, function* (k) {
    const b = k.buf(0.7); k.mix(b, thump(k, 150, 50, 0.07, 1.4, 600), 0, 1.3); k.mix(b, k.exp(squelch(k, 0.6, 160, 900, 34), 0.13, 0.012), 0.012, 3); k.scatter(9, 0.12, 0.6, 1, (t) => k.mix(b, k.exp(k.lp(k.noise(0.06), 600), 0.012, 0.002), t, 1)); return k.finish(k.sat(b, 1.8), 0.7, 0.1);
  }),
  break_gold: R(3, 32000, function* (k) {
    const b = k.buf(1.6); k.mix(b, clack(k, 1100, 1), 0, 1); k.addModes(b, 0, plate(k, 700, 0.25), 0.4); yield;
    for (let i = 0; i < 26; i++) { const u = k.rnd() ** 1.3, f = k.r(2600, 5200); k.addModes(b, 0.03 + u * 1.2, [[f, 0.07, 1], [f * 1.48, 0.05, 0.6], [f * 2.3, 0.03, 0.3]], 0.3 * (1 - u * 0.6)); if (i % 8 === 7) yield; }
    return k.finish(k.sat(b, 1.6), 0.7, 0.2);
  }),
  break_water: R(4, 32000, function* (k) {
    const b = k.exp(k.fall(k.noise(0.95), 6000, 500, 0.12), 0.14, 0.004); k.mix(b, thump(k, 150, 60, 0.05, 1), 0, 0.8); yield; for (let i = 0; i < 16; i++) k.mix(b, bubble(k, k.r(320, 1300), k.r(0.01, 0.035)), 0.03 + k.rnd() * 0.65, k.r(0.2, 0.7)); return k.finish(b, 0.66, 0.15);
  }),
};
