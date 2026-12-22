/** Lookahead sequencer. Reads songs.ts a bar at a time, varies it, and layers it with combo heat. */
import { type Inst, ROOT } from './instruments';
import type { Mixer, Voice } from './mixer';
import { type Kitline, type Section, SONGS } from './songs';

export type Song = keyof typeof SONGS;
const LEVEL: Partial<Record<Inst, number>> = { kick: 0.62, snare: 0.66, hat: 0.34, hat_open: 0.3, ride: 0.34, crash: 0.42, tom_hi: 0.6, tom_lo: 0.65, stomp: 0.75, tamb: 0.4, anvil: 0.32, organ: 0.2 };
const PAN: Partial<Record<Inst, number>> = { hat: 0.3, hat_open: 0.3, ride: -0.35, crash: -0.25, tom_hi: -0.3, tom_lo: 0.35, tamb: -0.4, anvil: 0.45 };
const AHEAD = 0.28;

export class Band {
  private song: Song | null = null; private t = 0; private step = 0; private bar = 0; private secBar = 0; private secIdx = 0; private heat = 0; private timer: ReturnType<typeof setInterval> | null = null; private mx: Mixer; private get: (i: Inst, take: number) => AudioBuffer | null; private lite: boolean;
  private out: GainNode | null = null; private twangOut: GainNode | null = null; private lfo: OscillatorNode | null = null; private ringing: Voice[] = []; private n = 0; private lead: [number, number, number][] | null = null; private fill: Kitline | null = null; private ready = false;
  constructor(mx: Mixer, get: (i: Inst, take: number) => AudioBuffer | null, lite: boolean) { this.mx = mx; this.get = get; this.lite = lite; }
  setHeat(v: number) { this.heat += (v - this.heat) * (v > this.heat ? 0.2 : 0.02); } // called every frame: quick to excite, slow to calm down

  play(s: Song, offline = false) {
    if (this.song === s) return; this.stop(); this.song = s; const c = this.mx.c;
    this.out = c.createGain(); this.out.gain.value = SONGS[s].level; this.out.connect(this.mx.input('music')); this.twangOut = c.createGain(); this.twangOut.connect(this.out);
    const tr = SONGS[s].tremolo; if (tr) { const depth = c.createGain(); depth.gain.value = 0.3; this.twangOut.gain.value = 0.7; this.lfo = c.createOscillator(); this.lfo.frequency.value = tr; this.lfo.connect(depth); depth.connect(this.twangOut.gain); this.lfo.start(); }
    this.t = c.currentTime + 0.08; this.step = this.bar = this.secBar = this.secIdx = 0; this.lead = this.fill = null; this.ready = false;
    if (!offline) { this.timer = setInterval(() => this.pump(c.currentTime + AHEAD), 70); this.pump(this.t + AHEAD); }
  }
  /** Ring out rather than cut: stop writing new notes and let the last ones die under a short fade. */
  stop() {
    if (this.timer) clearInterval(this.timer); this.timer = null; if (!this.song) return; this.song = null; const o = this.out!, l = this.lfo, t = this.mx.c.currentTime; o.gain.setTargetAtTime(0, t + 0.12, 0.22);
    l?.stop(t + 2); this.ringing = []; setTimeout(() => o.disconnect(), 2200); this.out = this.twangOut = this.lfo = null;
  }

  /** Write every step due before `until` (context time). */
  pump(until: number) {
    const s = this.song && SONGS[this.song]; if (!s) return; const now = this.mx.c.currentTime, len = 60 / s.bpm / 4;
    if (!this.ready) { if (this.get('kick', 0) && this.get('g_open_e', 0) && this.get('bass_e', 0) && this.get(s.tremolo ? 'twang_e' : 'snare', 0)) this.ready = true; else { this.t = now + 0.08; return; } }
    if (this.t < now - 0.3) this.t = now + 0.03; // tab was throttled: drop the missed notes instead of machine-gunning them
    while (this.t < until) {
      const id = s.order[this.secIdx % s.order.length]!, sec = s.sections[id]!; if (this.step === 0) this.plan(sec);
      this.write(sec, Math.max(now, this.t + (this.step % 2 ? len * s.swing : 0)), len); this.t += len;
      if (++this.step === 16) { this.step = 0; this.bar++; if (++this.secBar >= sec.bars) { this.secBar = 0; this.secIdx++; } }
    }
  }
  /** Decide at the barline: fill or not, lead phrase or not. */
  private plan(sec: Section) {
    const s = SONGS[this.song!], last = this.secBar === sec.bars - 1, half = sec.bars > 4 && this.secBar === 3; this.fill = last || (half && Math.random() < 0.5) ? s.fills[Math.floor(Math.random() * s.fills.length)]! : null;
    const chance = this.song === 'menu' ? 0 : this.heat > 0.6 ? 0.9 : this.heat > 0.4 ? 0.45 : 0; this.lead = Math.random() < chance ? s.leads[Math.floor(Math.random() * s.leads.length)]! : null;
  }
  private write(sec: Section, t: number, len: number) {
    const s = SONGS[this.song!], i = this.step, lv = sec.level ?? 1, riff = sec.riff[this.secBar % sec.riff.length]!, tok = riff.slice(i * 2, i * 2 + 2), hum = () => Math.random() * 0.006;
    // ── riff ──
    if (tok && tok !== '--') {
      const at = t + hum(); this.choke(at); if (tok !== '..') {
        const semi = parseInt(tok[0]!, 36), mute = tok[1] === 'm'; let hold = 1; while (i + hold < 16 && riff.slice((i + hold) * 2, (i + hold) * 2 + 2) === '--') hold++;
        if (sec.by.includes('g')) this.guitar(semi, mute, at, lv * (i % 4 ? 0.88 : 1));
        if (sec.by.includes('b')) this.note(semi >= 5 ? 'bass_a' : 'bass_e', 28 + semi, at, 0.62 * lv, 0, mute ? len * 0.9 : len * hold, true);
        if (sec.by.includes('t')) { this.note(semi >= 5 ? 'twang_b' : 'twang_e', 40 + semi, at, 0.62, -0.12, len * (hold + 1.5), true); if (this.secIdx > 1) this.note('bass_e', 28 + semi, at, 0.4, 0, len * hold, true); }
      }
    }
    // ── melody ──
    const tune = this.lead ?? sec.tune?.[this.secBar % sec.tune.length]; if (tune) for (const [st, n, l] of tune) if (st === i) {
      const lead = !!this.lead || sec.tuneBy === 'lead'; if (lead) this.note(n > 71 ? 'lead_e' : 'lead_a', n, t + hum(), 0.4, 0.18, len * l * 1.05, false); else this.note(n >= 54 ? 'twang_a' : 'twang_b', n, t + hum(), 0.5, 0.22, len * (l + 1), false);
    }
    if (i === 0 && sec.organ) { const n = 52 + sec.organ[this.secBar % sec.organ.length]!; this.note('organ', n, t, LEVEL.organ!, -0.3, len * 16, false); this.note('organ', n + 7, t, LEVEL.organ! * 0.7, 0.3, len * 16, false); }
    // ── drums ──
    const f = this.fill, base = f && i >= 8 ? f : sec.drums; this.drums(base, i, t, lv); if (!(f && i >= 8)) for (const [th, k] of s.heat) if (this.heat > th) this.drums(k, i, t, 0.8, base);
    if (i === 0 && this.secBar === 0 && this.bar > 0 && sec.by) this.hit('crash', t, 0.9);
  }
  private drums(k: Kitline, i: number, t: number, lv: number, under?: Kitline) {
    for (const n in k) { const d = n as keyof Kitline, ch = k[d]![i]; if (!ch || ch === '.' || (under && under[d] && under[d]![i] !== '.')) continue; this.hit(d, t + (d === 'kick' ? 0 : Math.random() * 0.005), lv * (ch === 'X' ? 1 : ch === 'x' ? 0.78 : 0.35) * (0.93 + Math.random() * 0.1)); }
  }
  private hit(i: Inst, t: number, g: number) { const b = this.get(i, this.n++); if (!b || !this.out) return; const v = this.mx.start(b, 'music', { to: this.out, when: t, gain: g * LEVEL[i]!, pan: this.lite ? undefined : PAN[i], rate: 0.985 + Math.random() * 0.03 }); if (v && i === 'kick') v.amp.gain.setTargetAtTime(0, t + SONGS[this.song!].kick, 0.03); }
  private guitar(semi: number, mute: boolean, t: number, g: number) {
    const a = semi >= 5, id: Inst = mute ? (a ? 'g_mute_a' : 'g_mute_e') : a ? 'g_open_a' : 'g_open_e', rate = 2 ** ((semi - (a ? 5 : 0)) / 12);
    // Double-tracked: two different takes, hard left and right, a few ms apart.
    for (const [side, k] of this.lite ? ([[0, 1.25]] as const) : ([[-0.75, 1], [0.75, 1]] as const)) { const b = this.get(id, side > 0 ? this.n + 1 : this.n); if (!b) continue; const v = this.mx.start(b, 'music', { to: this.out!, when: t + (side > 0 ? 0.007 : 0), gain: g * k * (mute ? 0.72 : 0.6), rate: rate * (side > 0 ? 1.002 : 0.999), pan: this.lite ? undefined : side }); if (v && !mute) this.ringing.push(v); } this.n++;
  }
  private note(id: Inst, midi: number, t: number, g: number, pan: number, dur: number, choke: boolean) {
    const b = this.get(id, this.n++); if (!b || !this.out) return; const v = this.mx.start(b, 'music', { to: id.startsWith('twang') ? this.twangOut! : this.out, when: t, gain: g, rate: 2 ** ((midi - ROOT[id]!) / 12), pan: this.lite ? undefined : pan });
    if (!v) return; if (choke) this.ringing.push(v); v.amp.gain.setValueAtTime(g, t + dur); v.amp.gain.setTargetAtTime(0, t + dur, 0.05); try { v.src.stop(t + dur + 0.35); } catch { /* shorter than its slot */ }
  }
  /** The hand comes down on the strings before the next chord. */
  private choke(t: number) { for (const v of this.ringing) { v.amp.gain.cancelScheduledValues(t); v.amp.gain.setTargetAtTime(0, t, 0.012); try { v.src.stop(t + 0.12); } catch { /* already ended */ } } this.ringing.length = 0; }
}
