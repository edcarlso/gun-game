/** Lookahead sequencer. Reads a score a bar at a time, varies it, and layers it with combo heat. */
import { type Inst, INSTRUMENTS, ROOT, TRIM } from './instruments';
import type { Mixer, Voice } from './mixer';
import { type DrumName, type Ev, gtrZone, type Kitline, type Player, rung, type Scene, type Score, type Triple, type Tune, zone } from './score';
import { tune } from './songs';

const LEVEL: Partial<Record<Inst, number>> = {
  kick: 0.62, snare: 0.66, hat: 0.34, hat_open: 0.3, ride: 0.34, crash: 0.42, tom_hi: 0.6, tom_lo: 0.65, stomp: 0.75, tamb: 0.4, anvil: 0.32, organ: 0.2,
  clap: 0.42, shaker: 0.5, conga_hi: 0.4, conga_lo: 0.5, rim: 1, block: 0.65, cowbell: 0.35, field: 0.55, bdrum: 0.7, clank: 0.4, fuse: 0.5, steam: 0.4, bubble: 0.5, boing: 0.6, whomp: 0.75,
};
const PAN: Partial<Record<Inst, number>> = { hat: 0.3, hat_open: 0.3, ride: -0.35, crash: -0.25, tom_hi: -0.3, tom_lo: 0.35, tamb: -0.4, anvil: 0.45, shaker: -0.4, conga_hi: -0.3, conga_lo: 0.25, clap: 0.15, rim: 0.2, block: -0.45, cowbell: 0.35, clank: -0.45, fuse: 0.4, steam: 0.5, bubble: -0.5 };
const AHEAD = 0.28;
/** For the composer's tools (dev/tunes): everything that is about to sound, and every barline. `voice` is null for drums. */
export interface Played { inst: Inst; voice: string | null; n: number; t: number; dur: number; /** As written, without the ringing. */ len: number; gain: number; bend?: [number, number][] }
export interface Listener { note(p: Played): void; bar(t: number, section: string, bar: number, sc: Scene, len: number, heat: number): void }

export class Band {
  private song: string | null = null; private hot = false; private tune!: Tune; private s!: Score; private t = 0; private step = 0; private bar = 0; private secBar = 0; private secIdx = 0; private raw = 0; private timer: ReturnType<typeof setInterval> | null = null; private mx: Mixer; private get: (i: Inst, take: number) => AudioBuffer | null; private lite: boolean;
  private out: GainNode | null = null; private twangOut: GainNode | null = null; private wet: GainNode | null = null; private lfo: OscillatorNode | null = null; private ringing: Voice[] = []; private n = 0; private lead: Triple[] | null = null; private fill: Kitline | null = null; private ready = false;
  private next: [string, boolean] | null = null; private left: { song: string; at: number } | null = null; private kept: { song: string; hot: boolean; at: number; left: Band['left'] } | null = null; private visits = new Map<string, number>(); private on = new Set<number>(); private kit = 0; private dealt = new Set<number>();
  tap: Listener | null = null;
  constructor(mx: Mixer, get: (i: Inst, take: number) => AudioBuffer | null, lite: boolean) { this.mx = mx; this.get = get; this.lite = lite; }
  setHeat(v: number) { this.raw += (v - this.raw) * (v > this.raw ? 0.2 : 0.02); } // called every frame: quick to excite, slow to calm down
  /** Rampage never quite cools off. */
  private get heat() { const f = this.hot ? this.s.run?.heat ?? 0.35 : 0; return f + (1 - f) * this.raw; }
  get scene(): Scene | undefined { return this.tune?.scenes[this.section]; }
  get section() { const o = (this.hot && this.s.run?.order) || this.s.order; return o[this.secIdx % o.length]!; }
  get now() { return this.next?.[0] ?? this.song; }

  play(s: string, hot = false, offline = false) {
    if (this.song === s && this.hot === hot) { this.next = null; return; } this.stop(); this.t = this.mx.c.currentTime + 0.08; const k = this.kept?.song === s && this.kept.hot === hot ? this.kept : null; this.open(s, hot, k?.at); this.left = k?.left ?? null;
    if (!offline) { const c = this.mx.c; this.timer = setInterval(() => this.pump(c.currentTime + AHEAD), 70); this.pump(this.t + AHEAD); }
  }
  /** Change songs without missing a beat: at the next barline, once enough of the new band has turned up. */
  cue(s: string, hot = false) { if (!this.song) return; this.next = this.song === s && this.hot === hot ? null : [s, hot]; }
  /** Ring out rather than cut: stop writing new notes and let the last ones die under a short fade. */
  stop() { if (this.song && this.song !== 'menu') this.kept = { song: this.song, hot: this.hot, at: this.secIdx, left: this.left }; if (this.timer) clearInterval(this.timer); this.timer = null; this.next = this.left = null; this.close(this.mx.c.currentTime); }

  /** After a pause or a visit to the gunsmith a song picks up at the section it was in; a new run starts it from the top. */
  fresh() { this.kept = null; }

  private open(name: string, hot: boolean, at = 0) {
    this.song = name; this.hot = hot; this.tune = tune(name); const s = (this.s = this.tune.score), c = this.mx.c; this.visits.clear(); this.on.clear();
    this.out = c.createGain(); this.out.gain.value = s.level; if (s.rotten) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3600; this.out.connect(f); f.connect(this.mx.input('music')); } else this.out.connect(this.mx.input('music')); this.twangOut = c.createGain(); this.twangOut.connect(this.out);
    const tr = s.tremolo; if (tr) { const depth = c.createGain(); depth.gain.value = 0.3; this.twangOut.gain.value = 0.7; this.lfo = c.createOscillator(); this.lfo.frequency.value = tr; this.lfo.connect(depth); depth.connect(this.twangOut.gain); this.lfo.start(); }
    if (s.echo) { const [st, fb, lv] = s.echo, d = c.createDelay(1.5), back = c.createGain(), dark = c.createBiquadFilter(), w = (this.wet = c.createGain()); d.delayTime.value = Math.min(1.5, st * this.len); back.gain.value = Math.min(0.7, fb); dark.type = 'lowpass'; dark.frequency.value = 2600; w.gain.value = lv; w.connect(d); d.connect(dark); dark.connect(back); back.connect(d); dark.connect(this.out); }
    this.step = this.bar = this.secBar = 0; this.secIdx = at; this.lead = this.fill = null; this.ready = false;
  }
  private close(t: number) {
    if (!this.song) return; this.song = null; const o = this.out!, l = this.lfo, w = this.wet; o.gain.setTargetAtTime(0, t + 0.12, 0.22);
    l?.stop(t + 2); this.ringing = []; setTimeout(() => { o.disconnect(); w?.disconnect(); }, 2200 + (t - this.mx.c.currentTime) * 1000); this.out = this.twangOut = this.wet = this.lfo = null;
  }
  /** A rotten song sits a tone low and never quite at the same speed: a gramophone somebody has to keep winding. */
  private warp(t: number) { return this.s.rotten ? 0.891 * (1 + 0.006 * Math.sin(t * 3.3) + 0.003 * Math.sin(t * 19)) : 1; }
  private get len() { return 60 / (this.s.bpm * (this.hot ? this.s.run?.tempo ?? 1.15 : 1)) / 4; }
  private here(t: Tune) { let all = true; for (const i of t.core) if (!this.get(i, 0)) all = false; return all; }

  /** Write every step due before `until` (context time). */
  pump(until: number) {
    if (!this.song) return; const now = this.mx.c.currentTime;
    if (!this.ready) { if (this.here(this.tune)) this.ready = true; else { this.t = now + 0.08; if (!this.next) return; } }
    if (this.t < now - 0.3) this.t = now + 0.03; // tab was throttled: drop the missed notes instead of machine-gunning them
    while (this.t < until) {
      if (this.step === 0 && this.next && this.here(tune(this.next[0]))) {
        const [n, hot] = this.next, back = this.left?.song === n ? this.left.at : 0; this.left = { song: this.song, at: this.secIdx }; this.next = null; this.close(this.t); this.open(n, hot, back); this.ready = true; this.bar = 1; // counts as a section change: crash
      }
      if (!this.ready) return; const sc = this.scene; if (!sc) return; if (this.step === 0) { this.plan(sc); this.tap?.bar(this.t, this.section, this.secBar, sc, this.len, this.heat); }
      const s = this.s, len = this.len, i = this.step, k = i % 4, sh = (s.shuffle ?? 0) * 0.667;
      this.write(sc, Math.max(now, this.t + len * ((i % 2 ? s.swing ?? 0 : 0) + sh * (k < 3 ? k / 2 : 0.5))), len); this.t += len;
      if (++this.step === this.tune.steps) { this.step = 0; this.bar++; if (++this.secBar >= sc.bars) { this.secBar = 0; this.secIdx++; } }
    }
  }
  /** Decide at the barline: fill or not, lead phrase or not, and who sits this one out. */
  private plan({ sec, players }: Scene) {
    const s = this.s, last = this.secBar === sec.bars - 1, half = sec.bars > 4 && this.secBar === 3, fills = this.tune.fills[rung(this.tune.fills, this.heat)]?.[1]; this.fill = (last || (half && Math.random() < 0.5)) && fills?.length ? fills[Math.floor(Math.random() * fills.length)]! : null;
    const chance = !s.leads || this.song === 'menu' ? 0 : this.heat > 0.6 ? 0.9 : this.heat > 0.4 ? 0.45 : 0; this.lead = Math.random() < chance ? s.leads![Math.floor(Math.random() * s.leads!.length)]! : null;
    if (!players.length) return; if (this.secBar === 0) { const v = this.visits.get(this.section) ?? 0; this.visits.set(this.section, v + 1); this.dealt.clear(); for (const { part: p, id } of players) if ((!p.on || v % p.on[1] === p.on[0] - 1) && (p.chance === undefined || Math.random() < p.chance)) this.dealt.add(id); }
    this.listen(players, true);
  }
  /** Who is playing at this heat. */
  private listen(players: Player[], bar: boolean) { const h = this.heat; for (const p of players) if (bar || !p.whole) { if (this.dealt.has(p.id) && h >= p.from - (p.from && this.on.has(p.id) ? 0.12 : 0) && h < p.to) this.on.add(p.id); else this.on.delete(p.id); } }

  private write({ sec, players, drums }: Scene, t: number, len: number) {
    const s = this.s, i = this.step, lv = sec.level ?? 1, hum = () => Math.random() * 0.006;
    if (sec.riff) this.old(sec.riff[this.secBar % sec.riff.length]!, sec.by ?? '', t, len, lv);
    const mel = this.lead ?? sec.tune?.[this.secBar % sec.tune.length]; if (mel) for (const [st, n, l] of mel) if (st === i) {
      const lead = !!this.lead || sec.tuneBy === 'lead'; if (lead) this.note(n > 71 ? 'lead_e' : 'lead_a', n, t + hum(), 0.4, 0.18, len * l * 1.05, false); else this.note(n >= 54 ? 'twang_a' : 'twang_b', n, t + hum(), 0.5, 0.22, len * (l + 1), false);
    }
    if (i === 0 && sec.organ) { const n = 52 + sec.organ[this.secBar % sec.organ.length]!; this.note('organ', n, t, LEVEL.organ!, -0.3, len * 16, false); this.note('organ', n + 7, t, LEVEL.organ! * 0.7, 0.3, len * 16, false); }
    // ── players ──
    if (players.length) { if (i && i % 4 === 0) this.listen(players, false); for (const p of players) if (this.on.has(p.id)) for (const e of p.ev[this.secBar]!) if (e.i === i) this.attack(p, e, t + hum(), len, lv); }
    // ── drums ──
    const at = this.tune.steps - 8, f = this.fill, up = rung(drums, this.heat); if (i % 4 === 0) this.kit = i || this.secBar ? Math.max(up, Math.min(this.kit, rung(drums, this.heat + 0.12))) : up; const base = f && i >= at ? f : drums[this.kit]?.[1]; if (base) this.drums(base, i, t, lv); if (!(f && i >= at)) for (const more of [s.heat, sec.more]) if (more) for (const [th, k] of more) if (this.heat > th) this.drums(k, i, t, 0.8, base);
    if (i === 0 && this.secBar === 0 && this.bar > 0 && (players.length ? this.heat >= (s.crash ?? 0.45) : sec.by)) this.hit('crash', t, 0.9);
  }
  private attack(p: Player, e: Ev, t: number, len: number, lv: number) {
    const { def, part } = p, g = (p.gain * lv * e.v * (e.i % 4 ? 0.92 : 1) * (0.95 + Math.random() * 0.08)) / Math.sqrt(e.n.length), dur = e.len * len + (def.tail ?? 0) * len * (e.len < 1 ? 0.3 : 1);
    e.n.forEach((n, k) => {
      if (p.voice === 'gtr') { this.guitar(gtrZone(n, !!e.mute), n, !!e.mute, t, g * TRIM.g_open_e!, p, dur); return; }
      const id = zone(def, n), at = t + k * (def.strum ?? 0), b = this.get(id, this.n++), lv = g * (TRIM[id] ?? 1); if (!b || !this.out) return; const rate = 2 ** ((n - ROOT[id]!) / 12) * this.warp(at), pan = part.pan ?? def.pan ?? 0;
      const v = this.mx.start(b, 'music', { to: part.trem || p.voice === 'twang' ? this.twangOut! : this.out, when: at, gain: lv, rate, pan: this.lite || !pan ? undefined : pan }); if (!v) return; this.end(v, b, id, at, dur, lv, def.rel ?? 0.05); if (part.wet && this.wet) (v.pan ?? v.amp).connect(this.wet);
      const r = v.src.playbackRate; if (e.scoop) { r.setValueAtTime(rate * 0.89, at); r.exponentialRampToValueAtTime(rate, at + Math.min(0.09, dur * 0.4)); } if (this.s.rotten && dur > 0.45 && !e.bend) { r.setValueAtTime(rate, at + Math.max(0.1, dur * 0.55)); r.exponentialRampToValueAtTime(rate * 0.972, at + dur); } /* long notes sag before they let go */ let from = rate;
      for (const [st, m] of e.bend ?? []) { const x = at + st * len, to = rate * 2 ** ((m - n) / 12); r.setValueAtTime(from, x - 0.02); r.exponentialRampToValueAtTime(to, x + Math.min(0.1, len)); from = to; }
      this.tap?.note({ inst: id, voice: p.voice, n, t: at, dur, len: e.len * len, gain: g, bend: e.bend?.map(([st, m]) => [at + st * len, m]) });
    });
  }
  /** Every note knows when it stops; the held ones go round their last stretch until then. */
  private end(v: Voice, b: AudioBuffer, id: Inst, t: number, dur: number, g: number, rel: number) {
    const h = INSTRUMENTS[id].hold; if (h) { v.src.loop = true; v.src.loopStart = h; v.src.loopEnd = b.duration; } v.amp.gain.setValueAtTime(g, t + dur); v.amp.gain.setTargetAtTime(0, t + dur, rel); try { v.src.stop(t + dur + rel * 7); } catch { /* shorter than its slot */ }
  }
  private old(riff: string, by: string, t: number, len: number, lv: number) {
    const i = this.step, tok = riff.slice(i * 2, i * 2 + 2); if (!tok || tok === '--') return; const at = t + Math.random() * 0.006; this.choke(at); if (tok === '..') return;
    const semi = parseInt(tok[0]!, 36), mute = tok[1] === 'm'; let hold = 1; while (i + hold < 16 && riff.slice((i + hold) * 2, (i + hold) * 2 + 2) === '--') hold++;
    if (by.includes('g')) this.guitar(gtrZone(40 + semi, mute), 40 + semi, mute, at, lv * (i % 4 ? 0.88 : 1));
    if (by.includes('b')) this.note(semi >= 5 ? 'bass_a' : 'bass_e', 28 + semi, at, 0.62 * lv, 0, mute ? len * 0.9 : len * hold, true);
    if (by.includes('t')) { this.note(semi >= 5 ? 'twang_b' : 'twang_e', 40 + semi, at, 0.62, -0.12, len * (hold + 1.5), true); if (this.secIdx > 1) this.note('bass_e', 28 + semi, at, 0.4, 0, len * hold, true); }
  }
  private drums(k: Kitline, i: number, t: number, lv: number, under?: Kitline) {
    for (const n in k) { const d = n as DrumName, ch = k[d]![i]; if (!ch || ch === '.' || ch === '-' || (under && under[d] && under[d]![i] !== '.')) continue; this.hit(d, t + (d === 'kick' ? 0 : Math.random() * 0.005), lv * (ch === 'X' ? 1 : ch === 'x' ? 0.78 : 0.35) * (0.93 + Math.random() * 0.1)); }
  }
  private hit(i: Inst, t: number, g: number) {
    const b = this.get(i, this.n++); if (!b || !this.out) return; const v = this.mx.start(b, 'music', { to: this.out, when: t, gain: g * LEVEL[i]!, pan: this.lite ? undefined : PAN[i], rate: (0.985 + Math.random() * 0.03) * (this.s.rotten ? 0.9 : 1) }); if (v && i === 'kick') v.amp.gain.setTargetAtTime(0, t + (this.s.kick ?? 0.16), 0.03);
    this.tap?.note({ inst: i, voice: null, n: 0, t, dur: b.duration, len: 0, gain: g * LEVEL[i]! });
  }
  private guitar(id: Inst, n: number, mute: boolean, t: number, g: number, p: Player | null = null, dur = 0) {
    // Double-tracked: two different takes, hard left and right, a few ms apart.
    const rate = 2 ** ((n - ROOT[id]!) / 12) * this.warp(t);
    for (const [side, k] of this.lite ? ([[0, 1.25]] as const) : ([[-0.75, 1], [0.75, 1]] as const)) { const b = this.get(id, side > 0 ? this.n + 1 : this.n); if (!b) continue; const at = t + (side > 0 ? 0.007 : 0), gain = g * k * (mute ? 0.72 : 0.6), v = this.mx.start(b, 'music', { to: this.out!, when: at, gain, rate: rate * (side > 0 ? 1.002 : 0.999), pan: this.lite ? undefined : side }); if (v && !mute) { if (p) this.end(v, b, id, at, dur, gain, 0.02); else this.ringing.push(v); } } this.n++;
    this.tap?.note({ inst: id, voice: 'gtr', n, t, dur: mute ? 0.15 : dur || 0.3, len: mute ? 0.15 : dur || 0.3, gain: g });
  }
  private note(id: Inst, midi: number, t: number, g: number, pan: number, dur: number, choke: boolean) {
    const b = this.get(id, this.n++); if (!b || !this.out) return; const v = this.mx.start(b, 'music', { to: id.startsWith('twang') ? this.twangOut! : this.out, when: t, gain: g, rate: 2 ** ((midi - ROOT[id]!) / 12) * this.warp(t), pan: this.lite ? undefined : pan });
    this.tap?.note({ inst: id, voice: id.split('_')[0]!, n: midi, t, dur, len: dur, gain: g }); if (!v) return; if (choke) this.ringing.push(v); v.amp.gain.setValueAtTime(g, t + dur); v.amp.gain.setTargetAtTime(0, t + dur, 0.05); try { v.src.stop(t + dur + 0.35); } catch { /* shorter than its slot */ }
  }
  /** The hand comes down on the strings before the next chord. */
  private choke(t: number) { for (const v of this.ringing) { v.amp.gain.cancelScheduledValues(t); v.amp.gain.setTargetAtTime(0, t, 0.012); try { v.src.stop(t + 0.12); } catch { /* already ended */ } } this.ringing.length = 0; }
}
