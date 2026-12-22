/** Small offline DSP toolkit. Everything works on plain Float32Arrays so it runs in a worker, on the main thread, or in Node for tests. */

export type Buf = Float32Array;
/** Recipes yield between layers so the main-thread fallback can spread one sound over several frames. */
export type Job = Generator<void, Buf, void>;
export type Color = 'white' | 'pink' | 'brown';
export type FilterKind = 'lp' | 'hp' | 'bp';
/** [frequency Hz, decay time constant s, amplitude] */
export type Mode = readonly [number, number, number];

const TAU = Math.PI * 2;

export class Kit {
  readonly sr: number;
  private s: number;
  constructor(sr: number, seed: number) { this.sr = sr; this.s = (seed * 2654435761) >>> 0 || 1; }

  // ── randomness ──
  rnd(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  r(a: number, b: number) { return a + this.rnd() * (b - a); }
  /** Value wobbled by +-pct. */
  v(x: number, pct = 0.06) { return x * (1 + (this.rnd() * 2 - 1) * pct); }
  chance(p: number) { return this.rnd() < p; }

  // ── sources ──
  buf(sec: number): Buf { return new Float32Array(Math.max(8, Math.round(sec * this.sr))); }
  noise(sec: number, color: Color = 'white'): Buf {
    const b = this.buf(sec), n = b.length;
    // Inline xorshift: this is the hottest loop in the module.
    let s = (this.rnd() * 4294967296) | 1, l = 0, p0 = 0, p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const w = s / 2147483648;
      if (color === 'white') b[i] = w;
      else if (color === 'pink') { p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913; b[i] = (p0 + p1 + p2 + w * 0.1848) * 0.22; }
      else { l = (l + 0.02 * w) / 1.02; b[i] = l * 3.5; }
    }
    return b;
  }
  /** Oscillator gliding exponentially from f0 to f1 with time constant tau. */
  tone(sec: number, f0: number, f1 = f0, tau = 0.05, shape: 'sin' | 'saw' | 'sq' | 'tri' = 'sin', phase = 0): Buf {
    const b = this.buf(sec), k = Math.exp(-1 / (tau * this.sr)); let p = phase, d = f0 - f1;
    for (let i = 0; i < b.length; i++) {
      const inc = (f1 + d) / this.sr; d *= k; p += inc; p -= Math.floor(p);
      if (shape === 'sin') b[i] = Math.sin(p * TAU);
      else if (shape === 'tri') b[i] = 1 - 4 * Math.abs(p - 0.5);
      else {
        // PolyBLEP keeps the edges from aliasing into fizz.
        let y = 2 * p - 1 - blep(p, inc);
        if (shape === 'sq') { const q = p < 0.5 ? p + 0.5 : p - 0.5; y -= 2 * q - 1 - blep(q, inc); }
        b[i] = y;
      }
    }
    return b;
  }
  /** Oscillator following a frequency function, evaluated every 16 samples. */
  glide(sec: number, f: (t: number) => number, shape: 'sin' | 'saw' | 'sq' = 'sin', phase = 0): Buf {
    const b = this.buf(sec); let p = phase, inc = 0;
    for (let i = 0; i < b.length; i++) {
      if (!(i & 15)) inc = f(i / this.sr) / this.sr;
      p += inc; p -= Math.floor(p);
      if (shape === 'sin') b[i] = Math.sin(p * TAU);
      else { let y = 2 * p - 1 - blep(p, inc); if (shape === 'sq') { const q = p < 0.5 ? p + 0.5 : p - 0.5; y -= 2 * q - 1 - blep(q, inc); } b[i] = y; }
    }
    return b;
  }
  /** Friedlander blast wave: what an actual muzzle blast or explosion looks like on a pressure gauge. T = positive phase, seconds. */
  blast(T: number, sec = T * 8): Buf {
    const b = this.buf(sec);
    for (let i = 0; i < b.length; i++) { const x = i / this.sr / T; b[i] = (1 - x) * Math.exp(-1.1 * x); }
    return b;
  }
  /**
   * Weight without pitch. A bare sine sweep under a bang reads as a kick drum, so most of the low end is noise and the
   * sine only gives it direction.
   */
  punch(sec: number, f0: number, f1: number, glide: number, tau: number): Buf {
    const b = this.exp(this.tone(sec, f0, f1, glide), tau * 0.55, 0.0015, tau * 0.12), n = this.noise(sec), f = (t: number) => f1 * 2.6 + (f0 * 1.9 - f1 * 2.6) * Math.exp(-t / tau);
    this.sweep(n, 'lp', f, 0.9); this.hp(n, f1 * 0.7, 0.7); this.norm(n); this.exp(n, tau, 0.0008, tau * 0.1);
    for (let i = 0; i < b.length; i++) b[i] = b[i]! * 0.5 + n[i]! * 1.1; return b;
  }
  /** Struck object: a bank of decaying resonances. */
  modes(sec: number, list: readonly Mode[], g = 1): Buf { const b = this.buf(sec); this.addModes(b, 0, list, g); return b; }
  addModes(dst: Buf, at: number, list: readonly Mode[], g = 1) {
    const o = Math.max(0, Math.round(at * this.sr));
    for (const [f, tau, a] of list) {
      if (f > this.sr * 0.46) continue;
      const w = (TAU * f) / this.sr, r = Math.exp(-1 / (tau * this.sr)), c = 2 * r * Math.cos(w), r2 = r * r;
      const n = Math.min(dst.length - o, Math.ceil(tau * 7.5 * this.sr));
      let y1 = a * g * r * Math.sin(w), y2 = 0;
      for (let i = 1; i < n; i++) { dst[o + i]! += y1; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; }
    }
  }
  /** Karplus-Strong string. t60 = ring time, damp 0..0.5 = brightness loss, pick = pluck position, tone = pick hardness lowpass Hz. */
  pluck(sec: number, f: number, o: { t60?: number; damp?: number; pick?: number; tone?: number } = {}): Buf {
    const { t60 = 3, damp = 0.35, pick = 0.13, tone = 7000 } = o, b = this.buf(sec), P = this.sr / f, g = 10 ** ((-3 * P) / (this.sr * t60));
    let D = Math.floor(P - damp - 0.2), fr = P - damp - D; if (fr > 1.2) { D++; fr--; }
    const ap = (1 - fr) / (1 + fr), L = D + 2, line = new Float32Array(L), ex = this.noise((Math.ceil(P) + 1) / this.sr);
    this.lp(ex, tone, 0.6); const c = Math.max(1, Math.round(P * pick)), n0 = Math.ceil(P); let mean = 0;
    for (let i = 0; i < n0; i++) mean += ex[i]! / n0;
    let w = 0, ax = 0, ay = 0;
    for (let i = 0; i < b.length; i++) {
      const a = line[(w - D + L) % L]!, a1 = line[(w - D - 1 + L * 2) % L]!, x = g * ((1 - damp) * a + damp * a1);
      const y = ap * x + ax - ap * ay; ax = x; ay = y;
      let e = 0; if (i < n0) e += ex[i]! - mean; if (i >= c && i < n0 + c) e -= ex[i - c]! - mean;
      const s = y + e; line[w] = s; w = (w + 1) % L; b[i] = s;
    }
    return b;
  }

  // ── filters (in place) ──
  private biquad(b: Buf, b0: number, b1: number, b2: number, a0: number, a1: number, a2: number): Buf {
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let z1 = 0, z2 = 0;
    for (let i = 0; i < b.length; i++) { const x = b[i]!, y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; b[i] = y; }
    return b;
  }
  private wq(f: number, q: number) { const w = (TAU * Math.min(f, this.sr * 0.47)) / this.sr; return { c: Math.cos(w), al: Math.sin(w) / (2 * q) }; }
  lp(b: Buf, f: number, q = 0.707): Buf { const { c, al } = this.wq(f, q); return this.biquad(b, (1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al); }
  hp(b: Buf, f: number, q = 0.707): Buf { const { c, al } = this.wq(f, q); return this.biquad(b, (1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al); }
  bp(b: Buf, f: number, q = 1): Buf { const { c, al } = this.wq(f, q); return this.biquad(b, al, 0, -al, 1 + al, -2 * c, 1 - al); }
  peak(b: Buf, f: number, q: number, db: number): Buf { const { c, al } = this.wq(f, q), A = 10 ** (db / 40); return this.biquad(b, 1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A); }
  /** State-variable filter whose cutoff follows f(t). bp is gain-compensated so resonance does not eat level. */
  sweep(b: Buf, kind: FilterKind, f: (t: number) => number, q = 0.8): Buf {
    const k = 1 / q; let s1 = 0, s2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < b.length; i++) {
      if (!(i & 15)) { g = Math.tan(Math.PI * Math.min(0.45, Math.max(0.0004, f(i / this.sr) / this.sr))); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
      const x = b[i]!, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      b[i] = kind === 'lp' ? v2 : kind === 'bp' ? v1 * k : x - k * v1 - v2;
    }
    return b;
  }
  /** Lowpass falling exponentially: the classic "gas expanding and cooling" shape. */
  fall(b: Buf, f0: number, f1: number, tau: number, q = 0.7, kind: FilterKind = 'lp'): Buf { return this.sweep(b, kind, (t) => f1 + (f0 - f1) * Math.exp(-t / tau), q); }

  // ── shaping (in place) ──
  /** Attack, hold, then exponential decay. */
  exp(b: Buf, tau: number, attack = 0.0004, hold = 0): Buf {
    const a = Math.max(1, attack * this.sr), h = a + hold * this.sr, k = Math.exp(-1 / (tau * this.sr)); let e = 1;
    for (let i = 0; i < b.length; i++) { if (i < a) b[i]! *= i / a; else { if (i > h) e *= k; b[i]! *= e; } }
    return b;
  }
  /** Piecewise linear envelope [t, v]... */
  env(b: Buf, ...pts: [number, number][]): Buf {
    let j = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / this.sr; while (j < pts.length - 1 && t >= pts[j + 1]![0]) j++;
      const p = pts[j]!, q = pts[j + 1]; b[i]! *= !q || t < p[0] ? p[1] : p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0]);
    }
    return b;
  }
  /** Multiply by a function of time (evaluated per sample; keep it cheap). */
  mod(b: Buf, f: (t: number) => number): Buf { const d = 1 / this.sr; for (let i = 0; i < b.length; i++) b[i]! *= f(i * d); return b; }
  /** Saturate. Normalises first so `drive` means the same thing for every sound. bias adds even harmonics. */
  sat(b: Buf, drive: number, bias = 0): Buf {
    const p = peakOf(b) || 1, k = drive / p, o = Math.tanh(bias), n = 1 / (Math.tanh(drive + bias) - o);
    for (let i = 0; i < b.length; i++) b[i] = (Math.tanh(b[i]! * k + bias) - o) * n;
    return b;
  }
  gain(b: Buf, g: number): Buf { for (let i = 0; i < b.length; i++) b[i]! *= g; return b; }
  norm(b: Buf, p = 1): Buf { const m = peakOf(b); return m ? this.gain(b, p / m) : b; }
  /** Gritty amplitude: random steps at `rate` Hz, for scrapes, tears and crackle. */
  grit(b: Buf, rate: number, depth = 1, sharp = 2): Buf {
    let next = 0, a = 1, cur = 1; const sm = Math.exp(-1 / (0.0006 * this.sr));
    for (let i = 0; i < b.length; i++) { if (i >= next) { a = 1 - depth + depth * this.rnd() ** sharp; next = i + (this.sr / rate) * (0.4 + this.rnd() * 1.2); } cur = a + (cur - a) * sm; b[i]! *= cur; }
    return b;
  }

  // ── assembly ──
  mix(dst: Buf, src: Buf, at = 0, g = 1): Buf {
    const o = Math.round(at * this.sr), n = Math.min(src.length, dst.length - o);
    for (let i = Math.max(0, -o); i < n; i++) dst[o + i]! += src[i]! * g;
    return dst;
  }
  /** Add delayed, darkened copies: slap-back off a wall, a ridge line, the far side of a tube. */
  echo(b: Buf, taps: readonly (readonly [number, number, number])[]): Buf {
    const dry = b.slice(); for (const [t, g, cut] of taps) this.mix(b, this.lp(dry.slice(0, Math.max(8, b.length - Math.round(t * this.sr))), cut), t, g);
    return b;
  }
  /** Feedback comb: tubes, barrels, tin boxes. */
  comb(b: Buf, f: number, fb: number, damp = 0.3): Buf {
    const D = Math.max(1, Math.round(this.sr / f)); let l = 0;
    for (let i = D; i < b.length; i++) { l = b[i - D]! * (1 - damp) + l * damp; b[i]! += l * fb; }
    return b;
  }
  /** Scatter `count` events between t0 and t1. bunch > 1 crowds them toward t0. fn receives (time, 0..1 progress). */
  scatter(count: number, t0: number, t1: number, bunch: number, fn: (t: number, u: number) => void) { for (let i = 0; i < count; i++) { const u = this.rnd() ** bunch; fn(t0 + (t1 - t0) * u, u); } }
  /** Remove DC, trim dead air, fade the ends, set the peak. Every one-shot goes through here. */
  finish(b: Buf, peak: number, fadeOut = 0.012): Buf {
    this.hp(b, 22, 0.6); const m = peakOf(b) || 1, th = m * 0.0014; let n = b.length; while (n > 64 && Math.abs(b[n - 1]!) < th) n--;
    n = Math.min(b.length, n + 32); const out = b.slice(0, n), g = peak / m, fi = 6, fo = Math.min(n >> 1, Math.round(Math.max(fadeOut, 0.004) * this.sr));
    for (let i = 0; i < n; i++) { let e = g; if (i < fi) e *= i / fi; const k = n - 1 - i; if (k < fo) e *= 0.5 - 0.5 * Math.cos((Math.PI * k) / fo); out[i]! *= e; }
    return out;
  }
  /** Turn a buffer into a seamless loop by folding the last xf seconds over the start (equal power). */
  loopify(b: Buf, xf: number, peak: number): Buf {
    this.hp(b, 25, 0.6); const x = Math.round(xf * this.sr), n = b.length - x, out = b.slice(0, n);
    for (let i = 0; i < x; i++) { const u = i / x; out[i] = b[i]! * Math.sin((u * Math.PI) / 2) + b[n + i]! * Math.cos((u * Math.PI) / 2); }
    return this.norm(out, peak);
  }
}

function blep(p: number, d: number) { if (p < d) { p /= d; return p + p - p * p - 1; } if (p > 1 - d) { p = (p - 1) / d; return p * p + p + p + 1; } return 0; }
export function peakOf(b: Buf) { let m = 0; for (let i = 0; i < b.length; i++) { const a = Math.abs(b[i]!); if (a > m) m = a; } return m; }

/** One renderable sound. `rate` is chosen per sound: dull ones do not need treble storage. */
export interface Recipe { make: (k: Kit, variant: number) => Job; variants: number; rate: number; /** From here to the end, in seconds, the sound repeats without a seam. */ hold?: number }
export type Recipes<N extends string> = Record<N, Recipe>;
export const R = (variants: number, rate: number, make: (k: Kit, v: number) => Job): Recipe => ({ make, variants, rate });
