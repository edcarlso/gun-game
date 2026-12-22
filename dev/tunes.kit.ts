/** Shared by the composer's page and its node script: plays a song without sound, and checks what was written. */
import type { Mixer, Voice } from '../src/audio/mixer';
import { Band, type Listener, type Played } from '../src/audio/music';
import { type Chord, MODES, named, pitch, type Scene } from '../src/audio/score';

export interface Bar { t: number; section: string; bar: number; sc: Scene; len: number; heat: number }
export interface Take { notes: Played[]; bars: Bar[]; sec: number }
export interface Ask { song: string; hot?: boolean; /** 0..1, or 'ramp' for 0 to 1 over the whole take. */ heat?: number | 'ramp'; sec?: number; seed?: number }

/** The band improvises with Math.random; a fixed seed makes two takes comparable. */
export function seeded<T>(seed: number, f: () => T): T { const r = Math.random; let s = seed >>> 0 || 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = r; } }
export const tapInto = (b: Band): Take => { const take: Take = { notes: [], bars: [], sec: 0 }, l: Listener = { note: (p) => take.notes.push(p), bar: (t, section, bar, sc, len, heat) => take.bars.push({ t, section, bar, sc, len, heat }) }; b.tap = l; return take; };
/** Straight to a heat, past the smoothing. */
export const warmTo = (b: Band, h: number) => { for (let i = 0; i < 700; i++) b.setHeat(h + 0.001); };

const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
const node = (): any => ({ gain: param(), frequency: param(), delayTime: param(), pan: param(), playbackRate: param(), connect() {}, disconnect() {}, start() {}, stop() {} });
/** Every note of `sec` seconds, in a few milliseconds, without an audio device. */
export function silent({ song, hot = false, heat = 0.5, sec = 60, seed = 1 }: Ask, lite = false): Take & { starts: { t: number; gain: number }[] } {
  const c = { currentTime: 0, createGain: node, createOscillator: node, createDelay: node, createBiquadFilter: node }, starts: { t: number; gain: number }[] = [];
  const mx = { c, input: node, start: (_b: AudioBuffer, _u: string, o: { when: number; gain: number }) => { starts.push({ t: o.when, gain: o.gain }); return { src: node(), amp: node(), pan: null, lp: null } as unknown as Voice; } } as unknown as Mixer;
  const band = new Band(mx, () => ({ duration: 1 }) as AudioBuffer, lite), take = tapInto(band); take.sec = sec;
  seeded(seed, () => { band.play(song, hot, true); warmTo(band, heat === 'ramp' ? 0 : heat); for (let t = 0; t < sec; t += 0.05) { c.currentTime = t; if (heat === 'ramp') warmTo(band, t / sec); band.pump(Math.min(sec, t + 0.1)); } }); band.stop(); return { ...take, starts };
}

const pcs = (c: Chord | null) => (c ? [...c.tones.map((x) => (c.root + x) % 12), c.bass] : []);
export interface Report { key: string; notesPerSec: number; drumsPerSec: number; busiest: number; voices: number; odd: string[]; oddShare: number; clashes: string[]; clashShare: number; mud: string[]; silentBars: number; sections: string; marked: Set<Played>; players: string }
/** Wrong notes, rubbing notes, mud and density. Notes of the chord of the moment are never wrong; major sevenths inside it do not count as clashes. */
export function check({ notes, bars, sec }: Take): Report {
  const at = (t: number) => { let r = bars[0]!; for (const b of bars) { if (b.t > t + 0.02) break; r = b; } return r; }, chordAt = (t: number) => { const b = at(t); return b.sc.chords[Math.min(b.sc.chords.length - 1, b.bar * Math.round(b.sc.chords.length / b.sc.bars) + Math.max(0, Math.round((t - b.t) / b.len - 0.3)))] ?? null; };
  const tuned = notes.filter((p) => p.voice), drums = notes.filter((p) => !p.voice), marked = new Set<Played>(), tally = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} x${v}`), odd = new Map<string, number>(), rub = new Map<string, number>(), mud = new Map<string, number>(); let oddT = 0, allT = 0, rubT = 0;
  const where = (p: Played) => { const b = at(p.t); return `${b.section} bar ${b.bar + 1}`; }, who = (p: Played, n = p.n) => `${p.voice!} ${named(n)}`;
  // A plucked note counts for as long as it is written; what rings on after that is how the instrument sounds.
  type Tone = { p: Played; n: number; a: number; b: number; ok: boolean }; const tones: Tone[] = [];
  for (const p of tuned) {
    const b = at(p.t), key = MODES[b.sc.key[1]], root = pitch(b.sc.key[0]), steps: [number, number][] = [[p.t, p.n], ...(p.bend ?? [])];
    steps.forEach(([a, n], i) => {
      const end = Math.min(steps[i + 1]?.[0] ?? p.t + p.dur, p.t + p.len), ch = pcs(chordAt(a)), pc = ((n % 12) + 12) % 12, inKey = key.includes((((pc - root) % 12) + 12) % 12), inChord = ch.includes(pc); allT += end - a;
      if (!inKey && !inChord) { oddT += end - a; marked.add(p); const k = `${where(p)}: ${who(p, n)}`; odd.set(k, (odd.get(k) ?? 0) + 1); }
      for (const m of p.voice! === 'gtr' ? [n, n + 7] : [n]) tones.push({ p, n: m, a, b: end, ok: inChord });
    });
  }
  tones.sort((x, y) => x.a - y.a);
  for (let i = 0; i < tones.length; i++) for (let j = i + 1; j < tones.length && tones[j]!.a < tones[i]!.b; j++) {
    const x = tones[i]!, y = tones[j]!, o = Math.min(x.b, y.b) - y.a, d = Math.abs(x.n - y.n), long = 0.14; if (o < long || x.p === y.p) continue;
    if ((d % 12 === 1 || d % 12 === 11) && d < 26 && !(x.ok && y.ok)) { rubT += o; marked.add(x.p).add(y.p); const [l, h] = x.n < y.n ? [x, y] : [y, x], k = `${where(y.p)}: ${who(l!.p, l!.n)} / ${who(h!.p, h!.n)}`; rub.set(k, (rub.get(k) ?? 0) + 1); }
    if (d > 0 && d < 5 && Math.max(x.n, y.n) < 51 && o > 0.2) { const k = `${where(y.p)}: ${who(x.p, x.n)} / ${who(y.p, y.n)}`; mud.set(k, (mud.get(k) ?? 0) + 1); }
  }
  let busiest = 0, voices = 0; for (let t = 0; t < sec; t += 0.25) busiest = Math.max(busiest, notes.filter((p) => p.t >= t && p.t < t + 1).length); for (const p of notes) voices = Math.max(voices, notes.filter((q) => q.t <= p.t && q.t + q.dur > p.t).length);
  const gone = bars.slice(0, -1).filter((b, i) => !tuned.some((p) => p.t < bars[i + 1]!.t - 0.05 && p.t + p.dur > b.t + 0.05)).length, cast = new Map<string, number>(); for (const p of tuned) cast.set(p.voice!, (cast.get(p.voice!) ?? 0) + 1);
  return { key: bars[0]?.sc.key.join(' ') ?? '', notesPerSec: tuned.length / sec, drumsPerSec: drums.length / sec, busiest, voices, odd: tally(odd), oddShare: oddT / (allT || 1), clashes: tally(rub), clashShare: rubT / (allT || 1), mud: tally(mud), silentBars: gone, sections: bars.filter((b) => b.bar === 0).map((b) => b.section).join(' '), marked, players: [...cast].map(([k, v]) => `${k} ${v}`).join(', ') };
}
export const line = (name: string, r: Report) => `${name}: ${r.key}; ${r.notesPerSec.toFixed(1)} notes/s + ${r.drumsPerSec.toFixed(1)} drums/s, busiest second ${r.busiest}, up to ${r.voices} sounding; out of scale ${(r.oddShare * 100).toFixed(1)}%, rubbing ${(r.clashShare * 100).toFixed(1)}%${r.silentBars ? `, ${r.silentBars} bars without a pitch` : ''}`;
