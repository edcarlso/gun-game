/**
 * Signal graph and voices. Works on any BaseAudioContext so the dev harness can run a full battle through an
 * OfflineAudioContext and measure what comes out.
 *
 *   guns ─┬─────────────┐
 *   sfx ──┤             ├─ concussion lowpass ─┐
 *   loops ┘→ reverb ────┘                      ├─ glue compressor ─ soft clip ─ volume ─ out
 *   music ─ duck ───────┘        booms ────────┤
 *                                ui / foley ───┘
 */
import { impulse } from './bank';

export type Bus = 'gun' | 'sfx' | 'boom' | 'ui' | 'music' | 'mega' | 'muffle';
export interface VoiceOpts { rate?: number; gain?: number; when?: number; pan?: number; lowpass?: number; send?: number; loop?: boolean; keep?: boolean; to?: AudioNode }
export interface Voice { src: AudioBufferSourceNode; amp: GainNode; pan: StereoPannerNode | null; lp: BiquadFilterNode | null; end: number; level: number; keep: boolean; dead: boolean }

function curve(f: (x: number) => number, n = 2049): Float32Array<ArrayBuffer> { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = f((i / (n - 1)) * 2 - 1); return c; }

export class Mixer {
  readonly c: BaseAudioContext; readonly lite: boolean; readonly duck: GainNode;
  /** Everything belonging to the game world; faded out while paused so menus still click. */
  readonly world: GainNode;
  private bus = {} as Record<Bus, GainNode>; private master: GainNode; private musicVol: GainNode; private stun: BiquadFilterNode; private verb: ConvolverNode | null = null; private wet: GainNode;
  private voices: Voice[] = []; private max: number; private irs = new Map<string, AudioBuffer>(); private floor = 1;

  constructor(c: BaseAudioContext, lite: boolean) {
    this.c = c; this.lite = lite; this.max = lite ? 24 : 40;
    const g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; };
    this.master = g(); this.master.connect(c.destination);
    // Transparent up to about -5 dBFS, then rounds off smoothly; the output can never pass 1.
    const clip = c.createWaveShaper(), kn = 0.55; clip.curve = curve((x) => { const y = x * 4, a = Math.abs(y); return Math.sign(y) * (a < kn ? a : kn + (1 - kn) * Math.tanh((a - kn) / (1 - kn))) * 0.985; }, 8193); if (!lite) clip.oversample = '2x';
    const pre = g(0.25); pre.connect(clip); clip.connect(this.master);
    // Attack is slow enough to let the crack of each shot through before the squeeze.
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -13; comp.knee.value = 9; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16;
    const trim = g(1.05); comp.connect(trim); trim.connect(pre);
    this.world = g(); this.world.connect(comp);
    this.stun = c.createBiquadFilter(); this.stun.type = 'lowpass'; this.stun.frequency.value = 20000; this.stun.Q.value = 0.5; this.stun.connect(this.world);
    this.wet = g(0.5); this.wet.connect(this.stun); try { const v = c.createConvolver(); v.normalize = false; v.connect(this.wet); this.verb = v; } catch { /* no reverb: a dry game beats a silent one */ }
    this.bus.gun = g(0.86); this.bus.gun.connect(this.stun); this.bus.sfx = g(0.8); this.bus.sfx.connect(this.stun); this.bus.boom = g(0.95); this.bus.boom.connect(this.world); this.bus.ui = g(0.7); this.bus.ui.connect(comp);
    this.duck = g(); this.musicVol = g(0.5); this.bus.music = g(0.6); this.bus.music.connect(this.duck); this.duck.connect(this.musicVol); this.musicVol.connect(comp);
    // Megaphone: squeeze through a cheap horn, then overdrive the horn.
    const honk = g(), hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), sh = c.createWaveShaper(), lp = c.createBiquadFilter(), body = g(0.55), dry = g(0.6); hp.type = 'highpass'; hp.frequency.value = 380; pk.type = 'peaking'; pk.frequency.value = 1350; pk.Q.value = 1.1; pk.gain.value = 13; sh.curve = curve((x) => Math.tanh(x * 5 + 0.3) - Math.tanh(0.3)); lp.type = 'lowpass'; lp.frequency.value = 4600;
    honk.connect(hp); hp.connect(pk); pk.connect(sh); sh.connect(lp); lp.connect(body); body.connect(this.bus.gun); honk.connect(dry); dry.connect(this.bus.gun); this.bus.mega = honk;
    const wrap = c.createBiquadFilter(), muf = g(0.62); wrap.type = 'lowpass'; wrap.frequency.value = 900; wrap.Q.value = 0.6; muf.connect(wrap); wrap.connect(this.bus.gun); this.bus.muffle = muf;
    this.setSpace('outdoor');
  }
  setVolume(m: number, mu: number) { if (!Number.isFinite(m)) m = 0.8; if (!Number.isFinite(mu)) mu = 0.5; const t = this.c.currentTime; this.master.gain.setTargetAtTime(Math.min(1, Math.max(0, m)), t, 0.03); this.musicVol.gain.setTargetAtTime(Math.max(0, mu) * 0.8, t, 0.05); }
  setSpace(s: 'outdoor' | 'indoor') {
    if (!this.verb) return; try {
      let b = this.irs.get(s); if (!b) { const [l, r] = impulse(this.c.sampleRate, s, !this.lite); b = this.c.createBuffer(2, l.length, this.c.sampleRate); b.getChannelData(0).set(l); b.getChannelData(1).set(r); this.irs.set(s, b); }
      this.verb.buffer = b; this.wet.gain.value = s === 'indoor' ? 0.42 : 0.34;
    } catch { this.verb.disconnect(); this.verb = null; }
  }

  input(b: Bus): AudioNode { return this.bus[b]; }
  get count() { return this.voices.length; }
  /** Returns null when the sound would be the quietest thing in an already full mix. */
  start(buf: AudioBuffer, bus: Bus, o: VoiceOpts = {}): Voice | null {
    const c = this.c, now = c.currentTime, when = Math.max(now, o.when ?? now), rate = o.rate ?? 1, level = o.gain ?? 1;
    if (level < 0.004) return null; if (bus !== 'music' && !this.room(level, o.keep ?? false)) return null;
    const src = c.createBufferSource(), amp = c.createGain(); src.buffer = buf; src.playbackRate.value = rate; src.loop = o.loop ?? false; amp.gain.value = level;
    let tail: AudioNode = src, lp: BiquadFilterNode | null = null, pan: StereoPannerNode | null = null;
    if (o.lowpass !== undefined) { lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lowpass; lp.Q.value = 0.4; tail.connect(lp); tail = lp; }
    tail.connect(amp); tail = amp; if (o.pan !== undefined && typeof c.createStereoPanner === 'function') { pan = c.createStereoPanner(); pan.pan.value = o.pan; tail.connect(pan); tail = pan; }
    tail.connect(o.to ?? this.bus[bus]); let send: GainNode | null = null; if (o.send && this.verb) { send = c.createGain(); send.gain.value = o.send; tail.connect(send); send.connect(this.verb); }
    const v: Voice = { src, amp, pan, lp, end: src.loop ? Infinity : when + buf.duration / rate, level, keep: o.keep ?? false, dead: false };
    src.onended = () => { v.dead = true; src.disconnect(); amp.disconnect(); lp?.disconnect(); pan?.disconnect(); send?.disconnect(); if (bus !== 'music') { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); } };
    src.start(when); if (bus !== 'music') this.voices.push(v); return v;
  }
  private room(level: number, keep: boolean): boolean {
    if (this.voices.length < this.max) return true;
    const now = this.c.currentTime; let worst: Voice | null = null, score = keep ? Infinity : level;
    for (const v of this.voices) { if (v.keep) continue; const left = Math.max(0, v.end - now), s = v.level * Math.min(1, left * 1.6); if (s < score) { score = s; worst = v; } }
    if (!worst) return keep; this.fade(worst, 0.008); this.voices.splice(this.voices.indexOf(worst), 1); return true;
  }
  /** Fade a voice out and let it go. */
  fade(v: Voice, sec: number, at = this.c.currentTime) { if (v.dead) return; v.amp.gain.cancelScheduledValues(at); v.amp.gain.setTargetAtTime(0, at, sec / 3); try { v.src.stop(at + sec * 1.6 + 0.01); } catch { /* already stopped */ } }

  /** Push the music down under a bang. depth 0..1 = how much is left. */
  pump(depth: number, hold: number, release: number) { const g = this.duck.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(Math.min(depth, this.floor), t, 0.01); g.setTargetAtTime(this.floor, t + hold, release); }
  /** Keep the music down until released. */
  holdDuck(level: number) { this.floor = level; this.pump(level, 0.05, level < 1 ? 0.05 : 1.3); }
  /** Ears stop working for a moment. The explosion itself is on a path around this filter. */
  concuss(k: number) { const f = this.stun.frequency, t = this.c.currentTime; f.cancelScheduledValues(t); f.setTargetAtTime(20000 * (300 / 20000) ** k, t, 0.012); f.setTargetAtTime(2600, t + 0.2 + k * 0.45, 0.22 + k * 0.35); f.setTargetAtTime(20000, t + 0.8 + k * 1.1, 0.4); }
}
