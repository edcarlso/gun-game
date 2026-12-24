/** Game-facing audio: picks takes, positions them, and keeps a battlefield's worth of guns loud but legible. */
import type * as THREE from 'three';
import { claimMediaChannel, releaseMediaChannel } from './ios';
import type { AudioApi, GunSound, LoopHandle, LoopName, PlayOpts, SfxName } from '../core/types';
import { type BankId, BankRenderer, type Take } from './bank';
import { Band } from './music';
import { pick, tune } from './songs';
import { type Bus, Mixer, type Voice, type VoiceOpts } from './mixer';

/** Playback level, reverb send, music duck depth, suppressed flavour [take, pitch, gain]; null = just muffle it. */
interface GunMix { g: number; send: number; duck: number; sup: ['gun:sup_small' | 'gun:sup_big', number, number] | null }
const small = (p: number, g = 1): GunMix['sup'] => ['gun:sup_small', p, g], big = (p: number, g = 1): GunMix['sup'] => ['gun:sup_big', p, g];
const GUN: Record<GunSound, GunMix> = {
  plink22: { g: 0.95, send: 0.2, duck: 0.72, sup: small(1.35, 0.8) }, pistol: { g: 0.9, send: 0.16, duck: 0.7, sup: small(1) }, magnum: { g: 1, send: 0.3, duck: 0.5, sup: big(1.1) }, shotgun: { g: 1.05, send: 0.3, duck: 0.45, sup: big(0.82, 1.2) },
  smg: { g: 0.85, send: 0.12, duck: 0.6, sup: small(1.12, 0.95) }, tommy: { g: 0.95, send: 0.15, duck: 0.55, sup: small(0.8, 1.2) }, rifle: { g: 0.95, send: 0.2, duck: 0.55, sup: big(1.3) }, ak: { g: 1, send: 0.2, duck: 0.5, sup: big(1.15, 1.1) },
  sniper: { g: 1.05, send: 0.45, duck: 0.4, sup: big(1, 1.15) }, fifty: { g: 1.15, send: 0.5, duck: 0.3, sup: big(0.7, 1.5) }, lmg: { g: 1, send: 0.2, duck: 0.45, sup: big(0.95, 1.1) }, hmg: { g: 1.12, send: 0.35, duck: 0.35, sup: big(0.72, 1.4) }, minigun: { g: 0.72, send: 0.1, duck: 0.4, sup: null },
  rocket: { g: 1.05, send: 0.3, duck: 0.35, sup: null }, grenade: { g: 1, send: 0.2, duck: 0.6, sup: null }, mk19: { g: 1, send: 0.25, duck: 0.5, sup: null }, recoilless: { g: 1.2, send: 0.55, duck: 0.25, sup: null }, davy: { g: 1.2, send: 0.6, duck: 0.2, sup: null }, davy_jr: { g: 1.15, send: 0.45, duck: 0.35, sup: null }, flame: { g: 0.7, send: 0.05, duck: 0.7, sup: null }, gau8: { g: 0.5, send: 0, duck: 1, sup: null },
};
/** If a take has not been rendered yet, the closest thing that has. */
const NEAR: Partial<Record<BankId, [BankId, number]>> = { 'gun:tommy': ['gun:pistol', 0.8], 'gun:hmg': ['gun:pistol', 0.6], 'gun:recoilless': ['sfx:boom_small', 1], 'sfx:boom_huge': ['sfx:boom_big', 0.8], 'sfx:boom_nuke': ['sfx:boom_huge', 0.7], 'gun:mk19': ['gun:grenade', 0.9], 'gun:davy': ['sfx:boom_big', 0.9], 'gun:davy_jr': ['gun:grenade', 0.6], 'sfx:boom_nukelet': ['sfx:boom_big', 0.85], 'sfx:hit_fungus': ['sfx:hit_dirt', 1.2], 'sfx:break_fungus': ['sfx:break_fruit', 0.8], 'sfx:weak_kill': ['sfx:pop', 1], 'sfx:weak_hit': ['sfx:hitmarker', 1.3], 'sfx:fuel_catch': ['sfx:whoosh', 0.6], 'sfx:short_out': ['sfx:zap', 0.8], 'sfx:steel_lo': ['sfx:ding', 0.354], 'sfx:steel_hi': ['sfx:ding', 0.667], 'sfx:bauble': ['sfx:break_glass', 1.6], 'sfx:hit_fir': ['sfx:hit_paper', 0.9], 'sfx:break_fir': ['sfx:break_wood', 1.1], 'sfx:snow_puff': ['sfx:hit_dirt', 0.7], 'sfx:gift_bang': ['sfx:pop', 0.7], 'sfx:fir_blaze': ['sfx:whoosh', 0.7], 'sfx:sproing': ['sfx:pop', 1.2] };
const BOOM: Partial<Record<SfxName, { near: number; duck: number; stun: number }>> = { boom_small: { near: 10, duck: 0.45, stun: 0 }, boom_big: { near: 16, duck: 0.28, stun: 0 }, boom_huge: { near: 26, duck: 0.15, stun: 0.62 }, boom_nuke: { near: 80, duck: 0.04, stun: 1 }, boom_nukelet: { near: 18, duck: 0.3, stun: 0 }, fun_roar: { near: 24, duck: 0.4, stun: 0 }, fun_rumble: { near: 24, duck: 0.6, stun: 0 } };
/** What tells you to get out of the way is heard further off than what does not. */
const CARRY: Partial<Record<SfxName, number>> = { fun_rise: 9, fun_swell: 9, fun_leap: 8, fun_spit: 8, fun_bulb: 14, fuel_catch: 9, snow_puff: 9, gift_bang: 9, fir_blaze: 10, sleigh_bells: 8 };
const FOLEY = new Set<string>('mag_out mag_in mag_drop slide_back slide_release bolt_open bolt_close bolt22_open bolt22_close pump shell_in cylinder_open cylinder_close cylinder_spin break_open break_close lever_cock belt_rattle cover_open cover_slam rocket_in charge_up dry_fire whoosh slap casing toast_pop twirl servo hitmarker cash combo_up tick footstep land'.split(' '));
const NOOP: LoopHandle = { set() {}, stop() {} };

interface Spot { gain: number; pan: number; lowpass: number; dist: number }

/** Everything except owning the AudioContext, so tests can hand it an offline one. */
export class Sound {
  readonly mix: Mixer; readonly band: Band; paused = false;
  private takes: Map<BankId, AudioBuffer[]>; private want: (id: BankId) => void;
  private last = new Map<string, { t: number; n: number; v: Voice | null; i: number }>(); private lx = 0; private ly = 1.66; private lz = 0; private rx = 1; private rz = 0;
  private spot: Spot = { gain: 1, pan: 0, lowpass: 20000, dist: 0 }; private recent: number[] = []; private miniT = 0; private waiting = new Map<BankId, (() => void)[]>(); private live = new Set<{ refresh(): void }>(); private sweepT = 0;

  constructor(c: BaseAudioContext, takes: Map<BankId, AudioBuffer[]>, want: (id: BankId) => void, lite: boolean) {
    this.mix = new Mixer(c, lite); this.takes = takes; this.want = want;
    this.band = new Band(this.mix, (i, v) => { const a = takes.get(`mus:${i}`); if (!a?.length) { want(`mus:${i}`); return null; } return a[v % a.length]!; }, lite);
  }
  /** A new take arrived; loops asked for too early can begin. */
  arrived(id: BankId) { const w = this.waiting.get(id); if (w) { this.waiting.delete(id); for (const f of w) f(); } }
  private slot(key: string) { let s = this.last.get(key); if (!s) this.last.set(key, (s = { t: -1, n: 0, v: null, i: Math.floor(Math.random() * 6) })); return s; }
  /** Next take, never the same one twice running. */
  private take(id: BankId): [AudioBuffer, number] | null {
    const a = this.takes.get(id); if (a?.length) { const s = this.slot('take' + id); s.i = (s.i + 1 + (a.length > 2 ? Math.floor(Math.random() * (a.length - 1)) : 0)) % a.length; return [a[s.i]!, 1]; }
    this.want(id); const n = NEAR[id] ?? (id.startsWith('gun:') ? (['gun:pistol', 0.85] as [BankId, number]) : null); if (!n || n[0] === id) return null; const t = this.take(n[0]); return t && [t[0], t[1] * n[1]];
  }
  listen(p: THREE.Vector3, f: THREE.Vector3) {
    this.lx = p.x; this.ly = p.y; this.lz = p.z; const l = Math.hypot(f.x, f.z) || 1; this.rx = -f.z / l; this.rz = f.x / l;
    const t = this.mix.c.currentTime; if (t - this.sweepT > 0.09) { this.sweepT = t; for (const h of this.live) h.refresh(); }
  }
  private place(p: THREE.Vector3, near: number): Spot {
    const dx = p.x - this.lx, dy = p.y - this.ly, dz = p.z - this.lz, d = Math.hypot(dx, dy, dz), s = this.spot, over = Math.max(0, d - near);
    s.dist = d; s.gain = near / (near + over * 0.8); s.pan = d < 0.3 ? 0 : (((dx * this.rx + dz * this.rz) / d) * 0.78 * d) / (d + 1.5); s.lowpass = Math.max(700, 19000 * Math.exp(-over / 38)); return s;
  }

  gun(s: GunSound, o: PlayOpts & { suppressed?: boolean; loudness?: number } = {}) {
    if (this.paused) return; const m = GUN[s] ?? GUN.pistol, now = this.mix.c.currentTime, k = this.slot('gun' + s), loud = o.loudness ?? 1; let when = now + (o.delay ?? 0);
    if (s === 'gau8' && now - k.t < 0.045) return;
    // Several of the same gun in one frame: the first three are fanned out by a few ms (a volley, not one louder shot), the rest just add weight.
    if (when - k.t < 0.012) { if (++k.n > 2) { if (k.v && !k.v.dead && k.n < 9) k.v.amp.gain.value = k.v.level *= 1.07; return; } when += 0.006 + Math.random() * 0.012; } else k.n = 0; k.t = now;
    // Frame timing would make a minigun stutter at 60 fps; schedule its slices on an even grid slightly ahead.
    if (s === 'minigun') { if (now - this.miniT > 0.08) this.miniT = now; this.miniT = Math.min(now + 0.03, Math.max(now, this.miniT + 0.018)); when = this.miniT; }
    let bus: Bus = loud > 1.05 ? 'mega' : 'gun', id = `gun:${s}` as BankId, pitch = o.pitch ?? 1, g = m.g * (o.gain ?? 1), send = m.send;
    if (o.suppressed) { send *= 0.3; if (m.sup) { id = m.sup[0]; pitch *= m.sup[1]; g *= m.sup[2]; } else bus = 'muffle'; }
    g *= loud > 1 ? Math.min(1.7, loud ** 0.5) : Math.max(0.3, loud);
    // Crowd control: thirty barrels should be one enormous noise, not a clipped one.
    const r = this.recent; while (r.length && r[0]! < now - 0.09) r.shift(); g /= Math.sqrt(1 + r.length * 0.3); if (s !== 'gau8' && r.length < 64) r.push(now);
    const t = this.take(id); if (!t) return; const v: VoiceOpts = { rate: t[1] * pitch * (0.985 + Math.random() * 0.03), gain: g, when, send: send * g };
    if (o.pos) { const p = this.place(o.pos, 8); v.gain = g * p.gain; v.pan = p.pan; v.lowpass = p.lowpass; }
    k.v = this.mix.start(t[0], bus, v); if (!o.suppressed && m.duck < 1) this.mix.pump(m.duck, 0.09, 0.22 + (1 - m.duck) * 0.3);
  }

  play(n: SfxName, o: PlayOpts = {}) {
    const ui = n.startsWith('ui_'), steel = n.startsWith('steel_'), foley = FOLEY.has(n); if (this.paused && !ui) return;
    const now = this.mix.c.currentTime, k = this.slot(steel ? (o.under ? 'under' : 'steel') : n), b = BOOM[n], delay = o.delay ?? 0; let g = (o.gain ?? 1) * (n === 'boom_nuke' ? 1.9 : 1);
    if (now + delay - k.t < 0.025 && now + delay >= k.t) { if (k.v && !k.v.dead && k.n++ < 4) k.v.amp.gain.value = k.v.level *= 1.1; return; }
    const t = this.take(`sfx:${n}`); if (!t) return; k.t = now + delay; k.n = 0;
    const v: VoiceOpts = { rate: t[1] * (o.pitch ?? 1) * (ui || steel ? 1 : 0.98 + Math.random() * 0.04), when: now + delay, keep: n === 'boom_nuke' };
    if (o.pos) { const p = this.place(o.pos, b?.near ?? CARRY[n] ?? 5); g *= p.gain; v.pan = p.pan; if (p.lowpass < 16000) v.lowpass = p.lowpass; v.send = g * (b ? 0.35 : 0.08 + Math.min(0.22, p.dist * 0.008)); if (b && p.dist > 15) v.when! += Math.min(0.25, p.dist / 343); } // sound is slower than light, and it is worth noticing
    else if (b) v.send = 0.35 * g;
    if (steel) { v.send = g * 0.05; if (k.v) this.mix.fade(k.v, 0.1, v.when); if (!o.under) { const u = this.slot('under'); if (u.v) this.mix.fade(u.v, 0.1, v.when); u.v = null; this.mix.pump(0.35, delay + 0.7, 0.5); } } // one note at a time, or the two that belong together, and the band listens
    v.gain = g; k.v = this.mix.start(t[0], b ? 'boom' : ui || (foley && !o.pos) ? 'ui' : 'sfx', v);
    if (b && g > 0.12) { this.mix.pump(1 - (1 - b.duck) * Math.min(1, g * 1.2), 0.18 + (1 - b.duck) * 0.3, 0.5); if (b.stun) this.mix.concuss(b.stun * Math.min(1, g * 1.15)); } else if (n === 'jackpot' || n === 'ui_fanfare') this.mix.pump(0.35, 1.8, 0.6);
  }

  loop(n: LoopName, o: PlayOpts = {}): LoopHandle {
    if (n === 'gau8') return this.brrrt(o);
    const id = `loop:${n}` as BankId, fadeIn = n === 'fire' ? 0.5 : n === 'flame' ? 0.05 : 0.08; let gain = o.gain ?? 1, pitch = o.pitch ?? 1, v: Voice | null = null, done = false; const pos = o.pos ? { x: o.pos.x, y: o.pos.y, z: o.pos.z } as THREE.Vector3 : null;
    const self = {
      refresh: () => { if (!v || done) return; const c = this.mix.c.currentTime; let g = gain; if (pos) { const s = this.place(pos, 6); g *= s.gain; v.pan?.pan.setTargetAtTime(s.pan, c, 0.04); v.lp?.frequency.setTargetAtTime(s.lowpass, c, 0.05); } v.level = g; v.amp.gain.setTargetAtTime(g, c, 0.04); v.src.playbackRate.setTargetAtTime(pitch, c, 0.03); },
    };
    const begin = () => {
      if (done) return; const b = this.takes.get(id)![0]!, s = pos ? this.place(pos, 6) : null, g = gain * (s?.gain ?? 1);
      v = this.mix.start(b, 'sfx', { loop: true, keep: true, gain: Math.max(0.005, g), rate: pitch, pan: s?.pan, lowpass: s?.lowpass }); if (!v) return;
      const c = this.mix.c.currentTime; v.amp.gain.setValueAtTime(0, c); v.amp.gain.setTargetAtTime(g, c, fadeIn / 3); if (pos) this.live.add(self);
    };
    if (this.takes.get(id)?.length) begin(); else { this.want(id); this.waiting.set(id, [...(this.waiting.get(id) ?? []), begin]); }
    let lastSet = -1;
    return {
      set: (x) => { if (done) return; if (x.gain !== undefined) gain = x.gain; if (x.pitch !== undefined) pitch = x.pitch; if (x.pos && pos) { pos.x = x.pos.x; pos.y = x.pos.y; pos.z = x.pos.z; } const t = this.mix.c.currentTime; if (t - lastSet > 0.03) { lastSet = t; self.refresh(); } },
      stop: () => { if (done) return; done = true; this.live.delete(self); if (v) this.mix.fade(v, n === 'fire' ? 0.6 : n === 'flame' ? 0.22 : n === 'fuel_wet' ? 0.16 : 0.12); },
    };
  }

  /** Thirty millimetres, sixty-five times a second. Attack, rip, and then the valley has its say. */
  private brrrt(o: PlayOpts): LoopHandle {
    const mx = this.mix, t0 = mx.c.currentTime + 0.004, start = this.take('gun:gau8_start'), rip = this.takes.get('loop:gau8')?.[0]; this.take('gun:gau8_tail');
    if (!rip) { this.want('loop:gau8'); this.want('gun:gau8_tail'); return NOOP; }
    let gain = (o.gain ?? 1) * 1.3, done = false; const pitch = (o.pitch ?? 1) * (0.99 + Math.random() * 0.02);
    // The loop starts on a pulse exactly where the attack take's converging rounds would have put the next one.
    const at = t0 + 0.0859 / pitch, a = this.paused || !start || start[0] === this.takes.get('gun:pistol')?.[0] ? null : mx.start(start[0], 'gun', { gain, rate: pitch, when: t0, send: 0.3, keep: true });
    const v = this.paused ? null : mx.start(rip, 'gun', { loop: true, gain, rate: pitch, when: at, send: 0.3 * gain, keep: true }); if (!v) return NOOP;
    v.amp.gain.setValueAtTime(a ? 0 : gain, mx.c.currentTime); v.amp.gain.setValueAtTime(a ? 0 : gain, at); v.amp.gain.linearRampToValueAtTime(gain, at + 0.016); mx.holdDuck(0.14);
    return {
      set: (x) => { if (done || x.gain === undefined) return; gain = x.gain * 1.3; v.amp.gain.setTargetAtTime(gain, Math.max(mx.c.currentTime, at + 0.02), 0.03); },
      stop: () => {
        if (done) return; done = true; const now = mx.c.currentTime, end = Math.max(now, t0 + 0.17), held = end - t0; // even a tap is a dozen rounds
        mx.fade(v, 0.035, end); const tail = this.take('gun:gau8_tail'); if (tail && !this.paused) mx.start(tail[0], 'gun', { gain: gain * Math.min(1, 0.62 + held * 0.4), rate: pitch, when: end, send: 0.2, keep: true }); mx.holdDuck(1);
      },
    };
  }

  pause(b: boolean) { if (this.paused === b) return; this.paused = b; const g = this.mix.world.gain, t = this.mix.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(b ? 0 : 1, t, 0.04); }
}

export function createAudio(): AudioApi {
  const Ctx: typeof AudioContext | undefined = typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const takes = new Map<BankId, AudioBuffer[]>(), lite = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  let ctx: AudioContext | null = null, snd: Sound | null = null, dead = false, vol: [number, number] = [0.8, 0.5], space: 'outdoor' | 'indoor' = 'outdoor', mode: 'menu' | 'play' | 'rampage' | 'off' = 'off', place: string | undefined, boss = false, rotten = false, heat = 0, paused = false, unlockedAt = -1e9;
  /** Has this context ever played; when a real gesture first failed to start it; how many contexts in a row came to nothing. */
  let ran = false, triedAt = 0, builtAt = -1e9, fails = 0, clock = -1, clockAt = 0, frozen = 0;
  let early: Take[] = [];
  const store = (t: Take) => {
    let b: AudioBuffer, d: Float32Array = t.data;
    // Old iPhones refuse buffers below 44.1 kHz or so: double the rate until one is accepted.
    for (let rate = t.rate; ; rate *= 2) {
      try { b = ctx!.createBuffer(1, d.length, rate); break; } catch (e) { if (rate > 48000) { console.warn('audio take', t.id, e); return; } }
      const up = new Float32Array(d.length * 2); for (let i = 0; i < d.length; i++) { up[i * 2] = d[i]!; up[i * 2 + 1] = (d[i]! + (d[i + 1] ?? d[i]!)) / 2; } d = up;
    }
    b.getChannelData(0).set(d); const a = takes.get(t.id); if (a) a.push(b); else takes.set(t.id, [b]); snd?.arrived(t.id);
  };
  // Rendering starts before the first tap, so the first shot is ready when it comes.
  const bank = !Ctx ? null : new BankRenderer((t) => { if (ctx) store(t); else early.push(t); }, (id) => { takes.delete(id); early = early.filter((t) => t.id !== id); }, typeof Worker === 'function' ? () => new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' }) : null, tune('menu').uses, lite ? 3 : undefined);
  /** The song for right now, and whether to play it hot. */
  const track = (): [string, boolean] | null => { if (mode === 'off') return null; const [s, hot]: [string, boolean] = boss && mode !== 'menu' ? ['boss', mode === 'rampage'] : pick(mode, place); return [rotten && mode !== 'menu' ? s + '~' : s, hot]; };
  /** Only the menu's instruments and this level's are kept. A pause or a visit to the gunsmith changes nothing. */
  const cast = () => { const t = track(); if (t && mode !== 'menu') bank?.setBand([...new Set([...tune(t[0]).uses, ...tune(pick(mode as 'play', place)[0] + (rotten ? '~' : '')).uses, ...tune('menu').uses])]); };
  /** The first gesture both unlocks audio and makes a noise; let that noise through while the context wakes up. */
  const ok = () => !!snd && !dead && (ctx!.state === 'running' || performance.now() - unlockedAt < 300);
  const safe = <T,>(f: () => T, fallback: T): T => { try { return f(); } catch (e) { if (!dead) console.warn('audio', e); return fallback; } };

  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const resume = () => { try { void ctx?.resume()?.catch(() => {}); } catch { /* closed or mid-interruption: the next tap deals with it */ } };
  const alive = () => !!ctx && ctx.state === 'running' && frozen < 2;

  /** A context and everything hanging off it. Called again when iOS hands back one that will not wake up. */
  function build() {
    const old = ctx, oldSnd = snd; ctx = null; snd = null; builtAt = performance.now(); ran = false; triedAt = 0; clock = -1; frozen = 0;
    if (old) { old.onstatechange = null; try { oldSnd?.band.stop(); } catch { /* it is going anyway */ } try { void old.close()?.catch(() => {}); } catch { /* already closed */ } } // iOS allows only a handful at once
    let c: AudioContext; try { c = new Ctx!({ latencyHint: 'interactive' }); } catch { try { c = new Ctx!(); } catch (e) { console.warn('audio', e); return; } }
    ctx = c; c.onstatechange = () => { if (c !== ctx) return; if (c.state === 'running') { ran = true; triedAt = 0; } else if (ran && !hidden()) setTimeout(() => { if (c === ctx && c.state !== 'running' && !hidden()) resume(); }, 250); };
    try { snd = new Sound(c, takes, (id) => bank?.want(id), lite); } catch (e) { console.warn('audio', e); dead = true; bank?.dispose(); return; }
    const s = snd; for (const t of early.splice(0)) store(t);
    for (const f of [() => s.mix.setVolume(...vol), () => s.mix.setSpace(space), () => s.band.setHeat(heat), () => { if (paused) s.pause(true); }, () => { const t = track(); if (t) s.band.play(...t); }]) safe(f, undefined);
  }
  // Watches the clock: after a lock screen iOS can report "running" while time stands still. Also retries quietly after a call.
  if (bank) setInterval(() => {
    if (!ctx || hidden()) { frozen = 0; clock = -1; return; }
    if (ctx.state === 'running') { const now = performance.now(), t = ctx.currentTime; if (now - clockAt < 400) return; clockAt = now; ran = true; if (t !== clock) { if (clock >= 0) fails = 0; frozen = 0; clock = t; } else frozen++; } else { frozen = 0; clock = -1; if (ran) resume(); }
  }, 500);
  // Coming back from the lock screen, another tab or the app switcher. No gesture needed if iOS is in a good mood; otherwise the next tap does it.
  const back = () => { if (ctx && ran && !hidden()) { claimMediaChannel(); resume(); } };
  if (bank && typeof document !== 'undefined') { document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); addEventListener('focus', back); }

  const api: AudioApi & { readonly running: boolean | undefined } = {
    /** Is sound really coming out? undefined = this browser has no audio at all, so there is nothing to ask the player for. */
    get running() { return !bank || dead ? undefined : alive(); },
    unlock: () => {
      if (!bank || dead || hidden()) return; claimMediaChannel(); if (alive()) return;
      safe(() => {
        const now = performance.now(), active = window.event?.type !== 'pointerdown' || (navigator as unknown as { userActivation?: { isActive: boolean } }).userActivation?.isActive !== false; // a finger going down does not count, lifting it does
        const stuck = !!ctx && (ctx.state === 'closed' || frozen >= 2 || (triedAt > 0 && now - triedAt > 1200));
        if (!ctx || (stuck && active && now - builtAt > Math.min(12000, 1200 * 2 ** fails))) { if (ctx) fails++; build(); }
        if (!ctx || dead) return; if (active && !triedAt) triedAt = now;
        unlockedAt = now; resume(); // also covers iOS "interrupted" after a phone call
        const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start();
      }, undefined);
    },
    setVolume: (m, mu) => { vol = [m, mu]; safe(() => snd?.mix.setVolume(m, mu), undefined); },
    setListener: (p, f) => { if (ok()) safe(() => snd!.listen(p, f), undefined); },
    setSpace: (s) => { if (s === space) return; space = s; safe(() => snd?.mix.setSpace(s), undefined); },
    gun: (s, o) => { if (ok()) safe(() => snd!.gun(s, o), undefined); },
    play: (n, o) => { if (ok()) safe(() => snd!.play(n, o), undefined); },
    loop: (n, o) => (ok() ? safe(() => snd!.loop(n, o), NOOP) : NOOP),
    music: (want, level) => {
      // Act two plays a place's own song the hard way; a boss brings his own.
      // Act three plays the same two after they have been left in a cellar.
      const m = want === 'invasion' || want === 'boss' || want === 'outbreak' || want === 'rotboss' ? 'rampage' : want, bad = want === 'outbreak' || want === 'rotboss', big = want === 'boss' || want === 'rotboss';
      const lv = m === 'play' || m === 'rampage' ? level : place; if (mode === m && place === lv && (rotten === bad || m === 'menu' || m === 'off')) { if (m === 'play' || m === 'rampage') api.setBoss(big); return; } if (lv !== place) boss = false; mode = m; place = lv; if (m !== 'off') rotten = bad;
      safe(() => { cast(); const t = track(); if (t) snd?.band.play(...t); else snd?.band.stop(); }, undefined);
      if (m === 'play' || m === 'rampage') api.setBoss(big);
    },
    setBoss: (on) => { const now = mode === 'play' || mode === 'rampage'; if (!on && !now) snd?.band.fresh(); /* a new run is about to begin */ if (boss === on) return; boss = on; if (now) safe(() => { if (on) cast(); snd?.band.cue(...track()!); }, undefined); },
    setIntensity: (v) => { heat = v; snd?.band.setHeat(v); },
    suspend: (b) => {
      paused = b; safe(() => snd?.pause(b), undefined); if (!ctx) return;
      // Pausing silences the world but keeps menus audible; a hidden tab stops the hardware altogether.
      if (b && hidden()) { releaseMediaChannel(); try { void ctx.suspend()?.catch(() => {}); } catch { /* already asleep */ } } else if (!b && !hidden() && ran) resume();
    },
  };
  return api;
}
