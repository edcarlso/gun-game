/**
 * HOW TO WRITE A SONG
 *
 * A Score is a list of sections played in `order`, forever. Time is counted in steps, four to a beat: a bar is 16 steps, or 12
 * with `beats: 3`. Every string that describes a bar must add up to exactly one bar; `node dev/tunes.mjs lint` says where not.
 * Lists of bars (chords, line, comp, riff) are cycled when the section is longer than the list.
 *
 * HEAT runs from 0 (nothing happening) to 1 (mayhem). Free fire uses it as it comes; rampage starts at `run.heat` and squeezes
 * the rest above it, plays `run.tempo` times faster and may have its own `run.order`. Anything with `heat: 0.4` joins at 0.4;
 * `heat: [0, 0.4]` leaves again. Tunes and riffs join and leave at the barline, chords and drums on the beat. Whatever has come
 * in stays until the heat is 0.12 lower, so nothing flickers. A `Ladder` is one thing, or [[0, calm], [0.4, busy], [0.8, mad]]:
 * the last step reached REPLACES the ones before it. Section `more` rows and song `heat` rows are ADDED on top of the drums.
 *
 * chords: one string per bar, chords share the bar equally or say how many steps they take: "Em", "C D", "Am:12 E7:4", "G/B".
 *   Qualities: m 7 m7 maj7 6 m6 9 m9 add9 sus2 sus4 7sus4 dim dim7 m7b5 aug 5 7b9 7#9. Capital roots, # or b.
 *
 * A Part is one player (or several in unison: by: ['gtr', 'bass']) and does one of three things:
 *   line   notes by name, space separated: "e5:4 g5 .:2 [length carries over] c5+e5:8".
 *          note:steps   . rest   = keeps the last note sounding (across the barline too)   ~g5 slides there without striking again
 *          /g5 scoops up into the note   ! after a note = accent, ? = quiet, ' = short.  "" is an empty bar.  c4 is middle C.
 *   comp   one character per step, follows `chords`:   x chord, X accent, o quiet, - let it ring, . silence
 *          one chord tone instead: 1 root (or the slash bass), 3, 5, 7, 8 the octave, v the fifth below
 *          gtr plays x as a power chord on the root, and m as a palm-muted one.  e.g. tuba "1---....v---....", nylon "....x-......x-.."
 *   riff   two characters per step, for gtr and bass: semitones above `root` (0-9, a = 10, b = 11, c = 12 ...) and an articulation,
 *          o let it ring, m palm mute; "--" sustains, ".." is silence. The bass lands an octave below the guitar by itself.
 *   gain 1 is a tune on any voice; 0.4 to 0.7 is right for chords and countermelodies. gtr at 1 buries a tune, at 0.6 it backs one. near moves chords and arpeggios up or down ("g4").
 *   pan -1..1. trem: through the tremolo. wet: into the echo. on: [2, 4] = only every 4th time round this section, the 2nd of them.
 *   chance: decided once per visit. up: transpose by semitones.
 * Voices and what they are: VOICES in instruments.ts. Only what a song names gets rendered, so name what you like.
 *
 * Drum rows: X accent, x normal, o ghost, - or . nothing. A fill takes over the last 8 steps of a section (and sometimes bar 4 of
 * a long one), so only its last 8 characters are heard. A crash falls on the first beat of a section once heat passes `crash`.
 *
 * `swing` delays the odd steps, `shuffle` turns pairs of eighths into triplets (1 = all the way). Both 0..1.
 * `level` evens out the finished song: tunes.mjs prints what it should be.
 *
 * PHONES play nothing below 200 Hz: if the point of a bar is in the bass, double it higher up.
 */
import { type Inst, ROOT, type VoiceDef, type VoiceName, VOICES } from './instruments';

export type DrumName = 'kick' | 'snare' | 'hat' | 'hat_open' | 'ride' | 'crash' | 'tom_hi' | 'tom_lo' | 'stomp' | 'tamb' | 'anvil'
  | 'clap' | 'shaker' | 'conga_hi' | 'conga_lo' | 'rim' | 'block' | 'cowbell' | 'field' | 'bdrum' | 'clank' | 'fuse' | 'steam' | 'bubble' | 'boing' | 'whomp';
export type Kitline = Partial<Record<DrumName, string>>;
export type Ladder<T> = T | readonly (readonly [number, T])[];
export type Mode = 'major' | 'minor' | 'dorian' | 'phrygian' | 'lydian' | 'mixo' | 'harmonic' | 'phrydom' | 'blues' | 'hungarian';
export type Part = {
  by: VoiceName | readonly VoiceName[]; heat?: number | readonly [number, number]; gain?: number; pan?: number; near?: string; up?: number; trem?: boolean; wet?: boolean; on?: readonly [number, number]; chance?: number;
} & ({ line: readonly string[]; comp?: never; riff?: never } | { comp: readonly string[]; line?: never; riff?: never } | { riff: readonly string[]; line?: never; comp?: never });
/** [step, midi, length in steps], how the first three songs write a melody. */
export type Triple = [number, number, number];

export interface Section {
  bars: number; drums?: Ladder<Kitline>; /** Drum rows added above a heat, in this section only. */ more?: readonly (readonly [number, Kitline])[]; chords?: readonly string[]; parts?: readonly Part[]; level?: number;
  /** Modulation: for the checker, and moves `root` with it. */ key?: readonly [string, Mode];
  // The rest is the older shorthand of the menu, play and rampage songs: one riff above low E, by g(uitar), b(ass), t(wang), one tune, one organ note per bar.
  riff?: string[]; by?: string; tune?: Triple[][]; tuneBy?: 'twang' | 'lead'; organ?: number[];
}
export interface Score {
  bpm: number; level: number; order: string[]; sections: Record<string, Section>; key?: readonly [string, Mode]; beats?: 3 | 4; swing?: number; shuffle?: number;
  /** Seconds before a kick is damped; fast double-kick needs dry drums. */ kick?: number;
  /** Rampage: tempo factor (1.15 if not given), heat it starts at (0.35), and optionally another order. */ run?: { tempo?: number; heat?: number; order?: string[] };
  /** Lowest note of riffs, e.g. "d2". Default: the key's root, between c2 and b2. */ root?: string;
  /** Drum rows added above a heat, in every section. */ heat?: readonly (readonly [number, Kitline])[]; fills?: Ladder<readonly Kitline[]>; crash?: number;
  /** Rate in Hz of the tremolo that twang and `trem` parts go through. */ tremolo?: number;
  /** Echo for `wet` parts: [steps between repeats, how much of each repeat survives, level]. */ echo?: readonly [number, number, number];
  /** The old songs improvise from these when it gets hot. */ leads?: Triple[][];
  /** Gone off: see `rot`. Set by it, never by hand. */ rotten?: true;
}

/**
 * What act three does to a song: the same tune, left out in the rain. `compile` moves every note of it into the phrygian mode (what was
 * cheerful is now looking over its shoulder), the band plays it lower, slower and slightly out of true, and something bubbles.
 * Ask for it by name: "museum~" is a rotten "museum".
 */
export const rot = (s: Score): Score => ({ ...s, rotten: true, bpm: s.bpm * 0.95, swing: Math.min(0.24, (s.swing ?? 0) + (s.shuffle ? 0 : 0.08)), level: s.level * 0.96, heat: [[0, { bubble: s.beats === 3 ? 'x....o..x...' : 'x.....o...x..o..' }], ...(s.heat ?? [])] });
/** Major and minor alike end up as 0 1 3 5 7 8 10 above the key. */
const OFF: Record<number, number> = { 2: 1, 4: 3, 9: 8, 11: 10 };

// ── reading it ──
const SEMI: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const pitch = (s: string): number => { const m = /^([a-gA-G])([#b]?)(-?\d)?$/.exec(s); return m ? SEMI[m[1]!.toLowerCase()]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+(m[3] ?? -1) + 1) : NaN; };
export const named = (n: number) => 'c c# d d# e f f# g g# a a# b'.split(' ')[((Math.round(n) % 12) + 12) % 12]! + (Math.floor(Math.round(n) / 12) - 1);
export const MODES: Record<Mode, readonly number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], phrydom: [0, 1, 4, 5, 7, 8, 10], blues: [0, 2, 3, 4, 5, 6, 7, 9, 10], hungarian: [0, 2, 3, 6, 7, 8, 11] };
const QUAL: Record<string, readonly number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], add9: [0, 4, 7, 14], sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], 5: [0, 7], '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 7, 10, 15] };
export interface Chord { name: string; root: number; bass: number; tones: readonly number[] }
export function chord(s: string): Chord | null { const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(s), q = m && QUAL[m[2]!]; if (!m || !q) return null; const root = (pitch(m[1]!) + 12) % 12; return { name: s, root, bass: m[3] ? (pitch(m[3]) + 12) % 12 : root, tones: q }; }
/** Three notes at most, the ones that say which chord it is, each as close to `near` as it gets. */
function voicing(c: Chord, near: number): number[] {
  const c4 = c.tones, t = c4.length === 5 ? [c4[1]!, c4[3]!, c4[4]!] : c4.length < 4 ? c4 : c4.includes(7) && !c4.includes(11) && !c4.includes(14) ? c4.filter((x) => x !== 7) : c4.slice(1);
  return t.map((x) => above(c.root + x, near - 6)).sort((a, b) => a - b);
}
/** The first note of this pitch class at or above `lo`. */
const above = (pc: number, lo: number) => lo + ((((pc - lo) % 12) + 12) % 12);

/** One attack: what sounds from step `i` for `len` steps. bend: slides, as [step after the attack, note]. */
export interface Ev { i: number; n: number[]; len: number; v: number; mute?: boolean; scoop?: boolean; bend?: [number, number][] }
export interface Player { voice: VoiceName; def: VoiceDef; from: number; to: number; /** Decided at the barline rather than on the beat. */ whole: boolean; ev: Ev[][]; part: Part; gain: number; id: number }
export interface Scene { sec: Section; bars: number; players: Player[]; chords: (Chord | null)[]; key: readonly [string, Mode]; drums: readonly (readonly [number, Kitline])[] }
export interface Tune { score: Score; steps: number; scenes: Record<string, Scene>; fills: readonly (readonly [number, readonly Kitline[]])[]; /** Everything it can ever play. */ uses: Inst[]; /** Enough of it to begin. */ core: Inst[]; errors: string[] }

export const ladder = <T,>(l: Ladder<T> | undefined): readonly (readonly [number, T])[] => (l === undefined ? [] : Array.isArray(l) && (l.length === 0 || (Array.isArray(l[0]) && typeof l[0][0] === 'number')) ? (l as readonly (readonly [number, T])[]) : [[0, l as T]]);
/** How far up a ladder this heat gets; -1 is not on it. */
export const rung = (l: readonly (readonly [number, unknown])[], h: number): number => { let r = -1; l.forEach(([at], i) => { if (h >= at) r = i; }); return r; };
export function zone(d: VoiceDef, n: number): Inst { let best = d.zones[0]!; for (const z of d.zones) if (Math.abs(ROOT[z]! - n) < Math.abs(ROOT[best]! - n)) best = z; return best; }
/** Power chords come from two strings: low E, and A from its open note up. */
export const gtrZone = (n: number, mute: boolean): Inst => (n >= 45 ? (mute ? 'g_mute_a' : 'g_open_a') : mute ? 'g_mute_e' : 'g_open_e');
const LOUD: Record<string, number> = { '!': 1.25, '?': 0.55 };

export function compile(s: Score): Tune {
  const steps = (s.beats ?? 4) * 4, errors: string[] = [], uses = new Set<Inst>(), core = new Set<Inst>(), scenes: Record<string, Scene> = {}, order = [...s.order, ...(s.run?.order ?? [])], first = new Set([s.order[0], s.run?.order?.[0]]); let id = 0;
  const rows = (k: Kitline, at: string, calm: boolean) => { for (const [d, r] of Object.entries(k)) { uses.add(d as Inst); if (calm) core.add(d as Inst); if (r.length !== steps || /[^Xxo.-]/.test(r)) errors.push(`${at} ${d}: "${r}" is ${r.length} steps, not ${steps}, or has odd characters`); } };
  for (const o of order) if (!s.sections[o]) errors.push(`order names a section "${o}" that does not exist`);
  for (const [name, sec] of Object.entries(s.sections)) {
    if (!order.includes(name)) errors.push(`section "${name}" is never played`);
    const key = sec.key ?? s.key ?? ['e', 'blues'], chords: (Chord | null)[] = [], players: Player[] = [], root = sec.key || !s.root ? 36 + ((pitch(key[0]) + 12) % 12) : pitch(s.root), begins = first.has(name), home = pitch(key[0]) + 12, spoil = (n: number) => { const pc = (((n - home) % 12) + 12) % 12; return n - pc + (OFF[pc] ?? pc); };
    for (let b = 0; b < sec.bars; b++) {
      const bar = sec.chords?.length ? sec.chords[b % sec.chords.length]!.split(/\s+/).filter(Boolean) : [], free = bar.filter((x) => !x.includes(':')).length, taken = bar.reduce((a, x) => a + (+(x.split(':')[1] ?? 0)), 0); let n = 0;
      for (const x of bar) { const [c, l] = x.split(':'), len = l ? +l : (steps - taken) / free, ch = chord(c!); if (!ch) errors.push(`${name} bar ${b + 1}: no such chord "${c}"`); for (let k = 0; k < len; k++) chords.push(ch); n += len; }
      if (bar.length && n !== steps) errors.push(`${name} bar ${b + 1}: chords "${bar.join(' ')}" fill ${n} of ${steps} steps`); chords.length = (b + 1) * steps;
    }
    (sec.parts ?? []).forEach((p, pi) => {
      const list = (Array.isArray(p.by) ? p.by : [p.by]) as readonly VoiceName[], [from, to] = typeof p.heat === 'object' ? p.heat : [p.heat ?? 0, 9], src = p.line ?? p.comp ?? p.riff ?? [], kind = p.line ? 'line' : p.comp ? 'comp' : 'riff'; if (!src.length) errors.push(`${name} part ${pi + 1}: empty`);
      for (const voice of list) {
        const def: VoiceDef = VOICES[voice], at = `${name} part ${pi + 1} (${voice})`, near = (p.near ? pitch(p.near) : def.near), up = p.up ?? 0; if (Number.isNaN(near)) errors.push(`${at}: near "${p.near}"`);
        const ev: Ev[][] = []; let last: Ev | null = null;
        for (let b = 0; b < sec.bars; b++) {
          const out: Ev[] = [], text = src[b % src.length] ?? '', where = `${at} bar ${b + 1}`; ev.push(out);
          if (kind === 'line') {
            let i = 0, len = 0; if (!text.trim()) { last = null; continue; }
            for (const tok of text.trim().split(/\s+/)) {
              const m = /^([/~]?)([.=]|[a-g][#b]?\d(?:\+[a-g][#b]?\d)*)([!?']*)(?::(\d+))?([!?']*)$/.exec(tok); if (!m) { errors.push(`${where}: cannot read "${tok}"`); continue; }
              if (m[4]) len = +m[4]; if (!len) { errors.push(`${where}: "${tok}" needs a length`); continue; } const marks = m[3]! + m[5]!;
              if (m[2] === '=') { if (last) last.len += len; } else if (m[2] === '.') last = null;
              else {
                const n = m[2]!.split('+').map((x) => pitch(x) + up);
                if (m[1] === '~' && last) { (last.bend ??= []).push([last.len, n[0]!]); last.len += len; } else { out.push((last = { i, n, len: marks.includes("'") ? Math.min(len, 1) * 0.7 : len, v: LOUD[marks.replace("'", '')] ?? 1, scoop: m[1] === '/' })); if (marks.includes("'")) last = null; }
              } i += len;
            } if (i !== steps) errors.push(`${where}: "${text}" fills ${i} of ${steps} steps`);
          } else {
            const w = kind === 'riff' ? 2 : 1; if (text && text.length !== steps * w) errors.push(`${where}: "${text}" is ${text.length / w} of ${steps} steps`); if (!text) { last = null; continue; }
            for (let i = 0; i < steps; i++) {
              const c = text[i * w] ?? '.', art = text[i * w + 1]; if (c === '-') { if (last) last.len++; continue; } last = null; if (c === '.') continue; let n: number[];
              if (kind === 'riff') { n = [root + parseInt(c, 36) + up - (voice === 'bass' || voice === 'pulse' ? 12 : voice === 'gtr' ? 0 : -12)]; if (Number.isNaN(n[0]!) || !'om'.includes(art!)) { errors.push(`${where}: riff token "${c}${art}"`); continue; } }
              else {
                const h = chords[b * steps + i]; if (!h) { errors.push(`${where} step ${i + 1}: no chord to play`); continue; } const r = above(h.bass, near - 6), tone = (lo: number, want: readonly number[]) => above(h.root + (h.tones.find((x) => want.includes(x)) ?? 0), lo);
                if ('xXom'.includes(c)) n = voice === 'gtr' ? [above(h.root, near - 6)] : voicing(h, near);
                else if (c === '1') n = [r]; else if (c === '8') n = [r + 12]; else if (c === '3') n = [tone(r, [3, 4, 5, 2])]; else if (c === '5') n = [tone(r, [7, 6, 8])]; else if (c === '7') n = [tone(r, h.tones.some((x) => x === 9 || x === 10 || x === 11) ? [9, 10, 11] : [0])]; else if (c === 'v') n = [tone(r, [7, 6, 8]) - 12];
                else { errors.push(`${where}: "${c}" in "${text}"`); continue; } n = n.map((x) => x + up);
              }
              out.push((last = { i, n, len: 1, v: c === 'X' ? 1.25 : c === 'o' && kind === 'comp' ? 0.55 : 1, mute: kind === 'riff' ? art === 'm' : c === 'm' }));
            }
          }
        }
        if (s.rotten) for (const e of ev.flat()) { e.n = [...new Set(e.n.map(spoil))]; for (const x of e.bend ?? []) x[1] = spoil(x[1]); }
        for (const e of ev.flat()) for (const n of e.n) { const z = voice === 'gtr' ? gtrZone(n, !!e.mute) : zone(def, n); uses.add(z); if (begins && from <= Math.max(0.05, s.run?.heat ?? 0.35)) core.add(z); if (Math.abs(ROOT[z]! - n) > 12.1) errors.push(`${at}: ${named(n)} is ${Math.round(Math.abs(n - ROOT[z]!))} semitones from the nearest sample (${named(ROOT[z]!)}) and will sound like a toy`); }
        players.push({ voice, def, from, to, whole: kind !== 'comp', ev, part: p, gain: p.gain ?? 1, id: id++ });
      }
    });
    // For the checker, which wants to know what the chords became.
    if (s.rotten) chords.forEach((c, i) => { if (c) { const at = (x: number) => (spoil(x + 12) + 12) % 12, r = at(c.root); chords[i] = { ...c, root: r, bass: at(c.bass), tones: c.tones.map((x) => (at(c.root + x) - r + 12) % 12) }; } });
    const drums = ladder(sec.drums); for (const [h, k] of drums) rows(k, `${name} drums`, begins && !!players.length && h <= 0.35); for (const [, k] of sec.more ?? []) rows(k, `${name} more`, false);
    scenes[name] = { sec, bars: sec.bars, players, chords, key: s.rotten ? [key[0], 'phrygian'] : key, drums };
    // The old shorthand.
    if (sec.by?.includes('g')) for (const x of ['g_open_e', 'g_open_a', 'g_mute_e', 'g_mute_a'] as const) uses.add(x); if (/[bt]/.test(sec.by ?? '')) for (const x of ['bass_e', 'bass_a'] as const) uses.add(x); if (sec.by?.includes('t') || (sec.tune && sec.tuneBy !== 'lead')) for (const x of ['twang_e', 'twang_b', 'twang_a'] as const) uses.add(x); if (sec.organ) uses.add('organ');
  }
  for (const [, k] of s.heat ?? []) rows(k, 'heat', false); const fills = ladder(s.fills); for (const [, l] of fills) for (const k of l) rows(k, 'fill', false); if (s.crash === undefined || s.crash < 1) uses.add('crash'); if (s.leads && !s.tremolo) { uses.add('lead_a'); uses.add('lead_e'); }
  if (!core.size) for (const x of ['kick', 'g_open_e', 'bass_e', s.tremolo ? 'twang_e' : 'snare'] as const) core.add(x);
  return { score: s, steps, scenes, fills, uses: [...core, ...[...uses].filter((x) => !core.has(x))], core: [...core], errors: [...new Set(errors)] };
}
