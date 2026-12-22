/** Catalogue of every buffer, and the background renderer that fills it. */
import type { LoopName, SfxName } from '../core/types';
import { BOOMS } from './booms';
import { type Buf, type Job, Kit, type Recipe } from './dsp';
import { FOLEY } from './foley';
import { type GunBufferId, GUNS } from './guns';
import { type Inst, INSTRUMENTS } from './instruments';
import { LOOPS } from './loops';
import { MATERIALS } from './materials';
import { TOYS } from './toys';
import { UI } from './uisounds';

export type BankId = `gun:${GunBufferId}` | `sfx:${SfxName}` | `loop:${LoopName}` | `mus:${Inst}`;
export interface Take { id: BankId; variant: number; data: Buf; rate: number }

const SFX: Record<SfxName, Recipe> = { ...BOOMS, ...MATERIALS, ...TOYS, ...FOLEY, ...UI };
export const RECIPES = {} as Record<BankId, Recipe>;
for (const [p, set] of [['gun', GUNS], ['sfx', SFX], ['loop', LOOPS], ['mus', INSTRUMENTS]] as const) for (const [n, r] of Object.entries(set)) RECIPES[`${p}:${n}` as BankId] = r;

/** Heard in the first minute of a new career; rendered before anything else. */
const FIRST: BankId[] = [
  'sfx:ui_click', 'gun:pistol', 'sfx:hitmarker', 'sfx:break_glass', 'sfx:hit_dirt', 'sfx:hit_metal', 'sfx:casing', 'sfx:slide_back', 'sfx:slide_release', 'sfx:mag_out', 'sfx:mag_in', 'sfx:footstep', 'gun:plink22', 'sfx:bolt22_open', 'sfx:bolt22_close', 'sfx:hit_wood', 'sfx:hit_glass',
  'sfx:break_wood', 'sfx:break_metal', 'sfx:break_fruit', 'sfx:break_ceramic', 'sfx:boom_small', 'sfx:boom_big', 'sfx:ui_back', 'sfx:ricochet', 'loop:fire', 'sfx:dry_fire', 'sfx:whoosh', 'sfx:ding', 'sfx:pop', 'sfx:land',
  'mus:twang_e', 'mus:twang_b', 'mus:twang_a', 'mus:stomp', 'mus:tamb', 'mus:kick', 'mus:snare', 'mus:bass_e', 'mus:bass_a', 'mus:organ', 'mus:hat', 'mus:g_mute_e', 'mus:g_open_e', 'mus:g_mute_a', 'mus:g_open_a', 'mus:crash',
];
/** [id, variant] in render order: one take of everything first, then the variations. */
export function renderOrder(maxTakes = 9): [BankId, number][] {
  const ids = [...new Set<BankId>([...FIRST, ...(Object.keys(RECIPES) as BankId[])])], out: [BankId, number][] = [];
  for (const id of FIRST.slice(0, 4)) for (let v = 0; v < Math.min(maxTakes, RECIPES[id].variants); v++) out.push([id, v]);
  for (let v = 0; v < Math.min(maxTakes, 6); v++) for (const id of ids) if (v < RECIPES[id].variants && !(FIRST.indexOf(id) >= 0 && FIRST.indexOf(id) < 4)) out.push([id, v]);
  return out;
}
let salt = 0; const seeds = new Map<string, number>(); for (const id of Object.keys(RECIPES)) seeds.set(id, ++salt);
export function startJob(id: BankId, v: number): Job { const r = RECIPES[id]; return r.make(new Kit(r.rate, seeds.get(id)! * 131 + v * 17 + 7), v); }
export function render(id: BankId, v: number): Take { const j = startJob(id, v); for (;;) { const s = j.next(); if (s.done) return { id, variant: v, data: s.value, rate: RECIPES[id].rate }; } }

/** Stereo impulse response, rendered at the context rate because ConvolverNode insists. */
export function impulse(sr: number, space: 'outdoor' | 'indoor', long: boolean): [Buf, Buf] {
  const side = (seed: number): Buf => {
    const k = new Kit(sr, seed);
    if (space === 'indoor') {
      const b = k.fall(k.noise(long ? 0.75 : 0.5), 7500, 1300, 0.16); k.exp(b, 0.11, 0.004); // tight room: early clatter, short dense tail
      for (let i = 0; i < 10; i++) { const t = k.r(0.004, 0.05); b[Math.round(t * sr)]! += k.r(-1, 1) * 2.2 * (1 - t * 12); } return b;
    }
    // Valley: sparse, distinct returns off far walls with a thin diffuse bed between them.
    const L = long ? 2.3 : 1.3, b = k.fall(k.noise(L), 3600, 500, 0.6); k.exp(b, 0.38, 0.03); k.gain(b, 0.35);
    for (const [t, g] of [[0.11, 1], [0.19, 0.6], [0.31, 0.75], [0.52, 0.5], [0.83, 0.34], [1.25, 0.2]] as const) { if (t > L - 0.2) break; const e = k.lp(k.noise(0.16), 3000 * Math.exp(-t)); k.mix(b, k.exp(e, 0.02 + t * 0.03, 0.006), k.v(t, 0.12), g * 2.4); } return b;
  };
  const l = side(11), r = side(29); let e = 0; for (let i = 0; i < l.length; i++) e += l[i]! ** 2 + r[i]! ** 2; const g = 1 / Math.sqrt(e / 2); for (const b of [l, r]) { const n = b.length, f = Math.round(sr * 0.1); for (let i = 0; i < n; i++) b[i]! *= g * Math.min(1, (n - i) / f); } return [l, r];
}

/**
 * Renders the whole bank off the main thread. If workers are unavailable (strict CSP, ancient browser) it falls back to
 * slices of a few ms on the main thread.
 */
export class BankRenderer {
  private order: [BankId, number][]; private worker: Worker | null = null; private job: { id: BankId; v: number; it: Job } | null = null; private dead = false; private heard = false; private slicing = false; private got = new Set<string>();
  private watch: ReturnType<typeof setInterval> | null = null;
  done = false;
  private onTake: (t: Take) => void;
  constructor(onTake: (t: Take) => void, makeWorker: (() => Worker) | null, maxTakes?: number) {
    this.onTake = onTake; this.order = renderOrder(maxTakes);
    try {
      if (!makeWorker) throw 0;
      const w = (this.worker = makeWorker());
      // Some blocked workers never raise an error, and phones kill busy ones without a word. If a whole period passes in
      // silence, help from here, but leave the worker running: it may only be late.
      this.watch = setInterval(() => { if (!this.heard) this.help(); this.heard = false; }, 1500);
      w.onmessage = (e: MessageEvent<Take[] | 'done'>) => { this.heard = true; if (e.data === 'done') this.finish(); else for (const t of e.data) this.take(t); };
      w.onerror = (e) => { e.preventDefault(); this.dropWorker(); }; w.onmessageerror = () => this.dropWorker();
      w.postMessage({ order: this.order });
    } catch { this.dropWorker(); }
  }
  private stopWatch() { if (this.watch) clearInterval(this.watch); this.watch = null; }
  private finish() { this.done = true; this.stopWatch(); this.worker?.terminate(); this.worker = null; this.job = null; }
  private dropWorker() { this.stopWatch(); this.worker?.terminate(); this.worker = null; this.help(); }
  private help() { if (!this.slicing && !this.done && !this.dead) { this.slicing = true; setTimeout(this.slice, 12); } }
  private take(t: Take) { const k = t.id + t.variant; if (this.got.has(k)) return; this.got.add(k); this.onTake(t); }
  /** Something wants this sound now: jump the queue. */
  want(id: BankId) {
    if (this.done) return; this.worker?.postMessage({ want: id });
    const i = this.order.findIndex(([x]) => x === id); if (i > 0) this.order.unshift(...this.order.splice(i, 1));
  }
  private slice = () => {
    if (this.dead || this.done || (this.worker && this.heard)) { this.slicing = false; return; } const t0 = performance.now();
    while (performance.now() - t0 < 4) {
      try {
        if (!this.job) { const n = this.order.shift(); if (!n) { this.finish(); this.slicing = false; return; } if (this.got.has(n[0] + n[1])) continue; this.job = { id: n[0], v: n[1], it: startJob(n[0], n[1]) }; }
        const s = this.job.it.next(); if (s.done) { const { id, v } = this.job; this.job = null; this.take({ id, variant: v, data: s.value, rate: RECIPES[id].rate }); }
      } catch (e) { console.warn('audio take', this.job?.id, e); this.job = null; } // one bad sound must not cost the rest
    }
    setTimeout(this.slice, 12);
  };
  dispose() { this.dead = true; this.stopWatch(); this.worker?.terminate(); this.worker = null; }
}
