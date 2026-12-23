/**
 * What the steel plays, and every metal sign: one note a hit, at whatever pace he shoots, so only melodies whose pitches alone give them away. All of them old enough to belong to nobody.
 * Never named on screen: he is to notice by himself. Ten notes at most, that is one magazine of the .22, and each stops where a phrase does.
 * Written in C (or A minor, or C minor) where that is easy to read; only the steps count, the plate decides how high. A wrong note kills the joke: tests/steel.mjs has every one typed out again.
 */
export type Tune = /** Semitones above its lowest note. */ readonly number[] & { /** The other finger, where it takes two: a lower note with each. */ readonly under?: readonly number[] };
const STEP: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** `a4`, `eb5`, `d#5`. */
const midi = (s: string) => { const m = /^([a-g])([#b]?)(\d)$/.exec(s)!; return 12 * (+m[3]! + 1) + STEP[m[1]!]! + (m[2] === '#' ? 1 : m[2] ? -1 : 0); };
const T = (score: string): Tune => { const n = score.split(' ').map(midi), low = Math.min(...n); return n.map((x) => x - low); };

/** Two notes to a hit, the lower one first: `f4+g4`. */
const TWO = (score: string): Tune => { const n = score.split(' ').map((x) => x.split('+').map(midi)), low = Math.min(...n.flat()); return Object.assign(n.map((x) => x[1]! - low), { under: n.map((x) => x[0]! - low) }); };

/** For a plate or a sign on its own. */
export const TUNES: readonly Tune[] = [
  T('e4 e4 f4 g4 g4 f4 e4 d4 c4 c4'), // Ode to Joy: Beethoven, 1824
  T('c4 c4 g4 g4 a4 a4 g4'), // Twinkle, Twinkle: 1761
  T('a4 b4 c5 d5 e5 c5 e5 a5'), // In the Hall of the Mountain King: Grieg, 1875. Bars three and four, which land on their feet
  T('c4 d4 f4 e4 d4 g4 g4'), // Can-can: Offenbach, 1858
  T('e5 d#5 e5 d#5 e5 b4 d5 c5 a4'), // Fur Elise: Beethoven, 1810
  T('g4 g4 g4 eb4 f4 f4 f4 d4'), // the Fifth: Beethoven, 1808
  T('c5 c5 d5 e5 c5 e5 d5'), // Yankee Doodle: about 1755. Went to town
  T('c4 c4 d4 d4 e4 g4 e4 c4'), // Pop Goes the Weasel: 1853
  T('g4 g4 g4 c5 e5 g4 g4 g4 c5 e5'), // La Cucaracha: older than anyone who wrote it down
  T('e4 e4 e4 e4 g4 c4 d4 e4'), // Jingle Bells: Pierpont, 1857. The second time he says it, and then all the way
  T('c5 g4 g4 a4 g4 b4 c5'), // Shave and a Haircut: 1899. The plate is paid for by the haircut; the two bits are a matter of honour
  T('c4 d4 e4 c4 c4 d4 e4 c4'), // Frere Jacques: about 1780
  T('e4 d4 c4 d4 e4 e4 e4'), // Mary Had a Little Lamb: Mason, 1830s
  T('g4 f4 e4 d4 c4 d4 e4 c4'), // Deck the Halls: Welsh, sixteenth century
  T('g4 c5 c5 c5 g4 d5 b4 c5'), // Here Comes the Bride: Wagner, 1850
  T('e5 a4 b4 c5 d5 e5 c5 e5 c5 e5'), // Swan Lake: Tchaikovsky, 1876
  T('g4 d4 g4 d4 g4 d4 g4 b4 d5'), // Eine kleine Nachtmusik: Mozart, 1787
  T('eb5 d5 d5 eb5 d5 d5 eb5 d5 d5 bb5'), // Symphony No. 40: Mozart, 1788
  T('c5 e5 d5 g4 c5 d5 e5 c5'), // Big Ben, half past: Cambridge, 1793
  T('d4 d#4 e4 c5 e4 c5 e4 c5'), // The Entertainer: Joplin, 1902
  TWO('f4+g4 f4+g4 f4+g4 e4+g4 e4+g4 e4+g4 d4+b4 d4+b4 d4+b4 c4+c5'), // Chopsticks: Euphemia Allen, 1877, aged sixteen
];
/** For a rack: six plates, six notes, whichever he shoots first. Taps, 1862; Three Blind Mice, 1609; Happy Birthday, the second time round, 1893. */
export const SIXES: readonly Tune[] = [T('g4 g4 c5 g4 c5 e5'), T('e4 d4 c4 e4 d4 c4'), T('g4 g4 a4 g4 d5 c5')];
/** For the target that gets up again three times. */
export const FATE = T('g4 g4 g4 eb4');
/** For the one that goes round: up a step each time, and over the top when it flies off. */
export const SCALE = T('c4 d4 e4 f4 g4 a4 b4 c5');

/** Seconds. A hit within this of the last one is the next note, a later one is the first note again. The .22 fires every 0.63: one miss is forgiven, a reload is not. */
export const WINDOW = 1.4;
/** Faster than this it is a noise and not a tune: half of what an Uzi does, and one pull of a shotgun, are no note. */
const GAP = 0.11;

/** The struck steel in audio/steel.ts, and the MIDI note of each at pitch 1. */
export const STEEL_ROOT = { steel_lo: 78, steel_hi: 89 } as const;
/** Which of the two to strike for a MIDI note, and how fast to play it. */
export const strike = (n: number) => { const s = n < 84 ? 'steel_lo' : 'steel_hi'; return { s, pitch: 2 ** ((n - STEEL_ROOT[s]) / 12) } as const; };

const pile = new Map<readonly Tune[], Tune[]>();
/** The next one off a shuffled pile, so that he has heard them all before one comes back. Never one that is already hanging `about`. */
export function deal(from: readonly Tune[], about: ReadonlySet<Tune>): Tune {
  let p = pile.get(from); if (!p) pile.set(from, (p = [])); if (p.length <= about.size) p.unshift(...from.filter((t) => !p.includes(t)).map((t) => [Math.random(), t] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]));
  let i = p.length - 1; while (i > 0 && about.has(p[i]!)) i--; return p.splice(i, 1)[0]!;
}

/** One tune on its way through one target, or through several that share it. It does not wait. */
export class Song {
  /** Notes played in this go. */ i = 0; /** How far he got last time. */ last = 0; /** Game time of the last hit, note or no note. */ at = -9; /** When the last note sounds. */ private on = -9;
  readonly tune: Tune; constructor(tune: Tune, /** What was playing here just now. */ after?: Song) { this.tune = tune; if (after) { this.at = after.at; this.on = after.on; } }
  get done() { return this.i >= this.tune.length; }
  /** True once, when he has let it go: back to the beginning. */
  lapse(now: number) { if (!this.i || now - this.at <= WINDOW) return false; this.last = this.i; this.i = 0; return true; }
  /** The note for a hit at `now`: semitones, and how long to wait with it. Null when it comes too soon after the last. `queue`: then play it in its turn. */
  hit(now: number, queue = false): { n: number; under?: number; wait: number } | null {
    this.lapse(now); this.at = now; const wait = Math.max(0, this.on + GAP - now); if (this.done || (wait > 0 && !queue)) return null; this.on = now + wait; const i = this.i++; return { n: this.tune[i]!, under: this.tune.under?.[i], wait };
  }
}
