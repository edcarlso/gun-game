/**
 * Every song in the game. How to write one: score.ts. The level songs live in scores/, keyed by level id; the three here are older
 * and use a shorthand: riff tokens are two characters, semitones above low E (0-9, a=10, b=11, c=12 ...) and an articulation:
 * o = let it ring, m = palm mute. "--" sustains, ".." is silence. Drum rows: X accent, x normal, o ghost.
 */
import { compile, type Kitline, rot, type Score, type Tune } from './score';
import { A } from './scores/a';
import { B } from './scores/b';
import { C } from './scores/c';
import { D } from './scores/d';

const PENT_FILLS: Kitline[] = [
  { snare: '........x.xoX.X.', tom_lo: '..............x.', kick: 'x.......x.....x.' },
  { snare: '........X.x.....', tom_hi: '..........x.xx..', tom_lo: '..............XX', kick: 'x.....x.x.......' },
  { snare: '....X.......XXXX', kick: 'x..x..x.x...x...' },
];

const MENU: Score = {
  bpm: 92, level: 1.35, kick: 0.3, swing: 0.1, tremolo: 6.13, fills: PENT_FILLS, order: ['walk', 'walk', 'showdown', 'walk', 'ride', 'showdown', 'ride', 'dust'],
  sections: {
    // Boots on boards. Someone is about to have a very bad day.
    walk: { bars: 4, by: 't', riff: ['0o--..0o..3o5o--0o----..7o6o5o3o', '0o--..0o..3o5o--ao--7o--5o--3o--', '0o--..0o..3o5o--0o----..7o6o5o3o', '0o--..0o3o--1o--0o--------------'], drums: { stomp: 'X.......X..x....', tamb: '....X.......X...' } },
    showdown: { bars: 8, by: 'gb', level: 0.85, riff: ['0o--------------..........0m0m0m', '3o--------------..........3m3m3m', '5o--------------..........5m5m5m', '7o--------------7o----6o--5o----'], drums: { kick: 'X......xX.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tamb: '....x.......x...' }, tuneBy: 'twang', tune: [[[0, 64, 3], [3, 67, 3], [6, 71, 6], [12, 69, 4]], [[0, 67, 6], [6, 66, 2], [8, 67, 4], [12, 62, 4]], [[0, 69, 3], [3, 72, 3], [6, 76, 6], [12, 74, 2], [14, 72, 2]], [[0, 71, 8], [8, 75, 4], [12, 71, 4]]], organ: [0, 3, 5, 7] },
    ride: { bars: 8, by: 'gb', level: 0.9, riff: ['0o--0m0m3o--0m0m5o--0m0m6o5o3o--', '0o--0m0m3o--0m0m1o------0m0m0m0m', '0o--0m0m3o--0m0m5o--0m0m6o5o3o--', '8o------7o------5o--3o--1o------'], drums: { kick: 'X..xX..xX..xX.x.', snare: '....X.......X..o', hat: 'X.xxX.xxX.xxX.xx', tamb: '....x.......x...' } },
    dust: { bars: 4, by: '', riff: ['0o--'], drums: { stomp: 'X.......x.......', tamb: '....o.......x...' }, tuneBy: 'twang', tune: [[[0, 52, 4], [4, 59, 4], [8, 64, 8]], [[0, 65, 4], [4, 64, 4], [8, 59, 8]], [[0, 52, 4], [4, 57, 4], [8, 60, 4], [12, 64, 4]], [[0, 63, 12], [12, 59, 4]]], organ: [0, 1, 5, 7] },
  },
  heat: [[0.5, { hat_open: '..x...x...x...x.' }]], leads: [[[0, 76, 6], [6, 74, 2], [8, 71, 8]]],
};

const PLAY: Score = {
  bpm: 108, level: 0.85, kick: 0.16, swing: 0.16, tremolo: 0, fills: PENT_FILLS, order: ['groove', 'groove', 'climb', 'groove', 'space', 'stomp', 'stomp', 'climb'],
  sections: {
    groove: { bars: 4, by: 'gb', riff: ['0o----0m3o--0m0m5o--6o5o3o--0m..', '0o----0m3o--0m0mao----7o--5o--3o', '0o----0m3o--0m0m5o--6o5o3o--0m..', '0o----0m3o--5o--3o--0o--........'], drums: { kick: 'X.....x.X..x....', snare: '....X.......X..o', hat: 'x.x.x.x.x.x.x.x.' } },
    climb: { bars: 4, by: 'gb', riff: ['5o------5m5m8o--7o--5o--3o--5o--', '5o------5m5m8o--ao--8o--7o--5o--', '3o------3m3m7o--5o--3o--3m3m3m3m', '7o--------------6o------5o--3o--'], drums: { kick: 'X..x..x.X..x..x.', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' } },
    space: { bars: 4, by: 'b', level: 0.8, riff: ['0o----0o3o------5o----6o5o--3o--', '0o----0o3o------ao------7o--5o--', '0o----0o3o------5o----6o5o--3o--', '0o----0o3o------1o--------------'], drums: { kick: 'X.....x...x.....', snare: '........X.......', hat: 'x...x...x...x...', tom_lo: '..............x.' }, organ: [0, 0, 5, 1] },
    stomp: { bars: 4, by: 'gb', riff: ['0o--0m0m..0m0m0m0o--0m0m..3o--0m', '0o--0m0m..0m0m0m1o------0o------', '0o--0m0m..0m0m0m0o--0m0m..3o--0m', '6o------5o------3o------1o--0m0m'], drums: { kick: 'X.xx.xxxX.xx.x.x', snare: '........X.......', hat_open: 'x...x...x...x...' } },
  },
  heat: [[0.25, { hat: '.o.o.o.o.o.o.o.o', tamb: '....x.......x...' }], [0.55, { kick: '..x.....x.x...x.', hat_open: '..x...x...x...x.' }], [0.82, { kick: 'x.xxx.xxx.xxx.xx', crash: 'x...............' }]],
  leads: [[[0, 76, 4], [4, 79, 2], [6, 76, 2], [8, 74, 4], [12, 71, 4]], [[0, 69, 3], [3, 71, 3], [6, 74, 2], [8, 76, 8]], [[0, 83, 6], [6, 81, 2], [8, 79, 4], [12, 76, 4]], [[0, 74, 2], [2, 76, 2], [4, 74, 2], [6, 71, 2], [8, 69, 2], [10, 67, 2], [12, 64, 4]], [[0, 79, 2], [2, 79, 2], [4, 82, 4], [8, 81, 2], [10, 79, 2], [12, 76, 4]]],
};

const RAMPAGE: Score = {
  bpm: 172, level: 0.68, kick: 0.055, swing: 0, tremolo: 0, order: ['gallop', 'gallop', 'machine', 'gallop', 'charge', 'machine', 'halftime', 'charge'],
  fills: [{ snare: 'X.xxX.xxX.xxXXXX', kick: 'x.x.x.x.x.x.x.x.' }, { snare: 'XXXX............', tom_hi: '....XXXX........', tom_lo: '........XXXX....', kick: '............XXXX', crash: '............X...' }],
  sections: {
    gallop: { bars: 8, by: 'gb', riff: ['0o--0m0m0m0m0m0m3o--0m0m0m0m0m0m', '1o--0m0m0m0m0m0m6o--5o--3o--1o--', '0o--0m0m0m0m0m0m3o--0m0m0m0m0m0m', '8o------7o------6o------5o--3o--'], drums: { kick: 'X.xxX.xxX.xxX.xx', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' } },
    machine: { bars: 8, by: 'gb', riff: ['0m0m..0m0m..0m0m..0m0m..0m0m1o--', '0m0m..0m0m..0m0m..0m0m..6o--5o--', '0m0m..0m0m..0m0m..0m0m..0m0m1o--', '3m3m..3m3m..3m3m..1m1m..1m1m0o--'], drums: { kick: 'XX.XX.XX.XX.XX.x', snare: '........X.......', anvil: '..x..x..x..x..x.', hat_open: 'x...x...x...x...' } },
    charge: { bars: 8, by: 'gb', riff: ['0o------------------------------', '3o--------------5o--------------', '1o------------------------------', '6o--------------5o------3o------'], drums: { kick: 'XxXxXxXxXxXxXxXx', snare: '..x...x...x...x.', crash: 'X.......x.......' } },
    halftime: { bars: 4, by: 'gb', riff: ['0o------..0m0m0m1o------0m0m0m0m', '0o------..0m0m0m6o------5o------', '0o------..0m0m0m1o------0m0m0m0m', '3o--2o--1o--0o--........0m0m0m0m'], drums: { kick: 'X.......X.x.xxxx', snare: '........X.......', hat_open: 'X...X...X...X...', anvil: '....x.......x...' } },
  },
  heat: [[0.3, { hat_open: '..x...x...x...x.' }], [0.55, { kick: 'xxxxxxxxxxxxxxxx' }], [0.8, { anvil: '....x..x....x..x', tom_lo: 'x.......x.......' }]],
  leads: [[[0, 88, 2], [2, 86, 2], [4, 83, 2], [6, 81, 2], [8, 79, 2], [10, 76, 2], [12, 79, 4]], [[0, 76, 1], [1, 79, 1], [2, 83, 1], [3, 79, 1], [4, 76, 1], [5, 79, 1], [6, 83, 1], [7, 79, 1], [8, 77, 1], [9, 81, 1], [10, 84, 1], [11, 81, 1], [12, 77, 1], [13, 81, 1], [14, 84, 1], [15, 81, 1]], [[0, 88, 8], [8, 89, 4], [12, 88, 4]], [[0, 82, 4], [4, 81, 4], [8, 79, 4], [12, 77, 2], [14, 76, 2]]],
};
export const SONGS: Record<string, Score> = { menu: MENU, play: PLAY, rampage: RAMPAGE, ...A, ...B, ...C, ...D };
const tunes = new Map<string, Tune>();
/** "museum", or "museum~" for the one that has gone off (act three). */
export function tune(name: string): Tune { let t = tunes.get(name); if (!t) { tunes.set(name, (t = compile(name.endsWith('~') ? rot(SONGS[name.slice(0, -1)]!) : SONGS[name]!))); if (t.errors.length) console.warn(`song ${name}:`, t.errors); } return t; }
/** What to play, and whether to play it hot. A level without a song of its own gets the old pair. */
export function pick(mode: 'menu' | 'play' | 'rampage', level?: string): [song: string, hot: boolean] { return mode === 'menu' ? ['menu', false] : level && level !== 'boss' && level in SONGS && !(level in { menu: 1, play: 1, rampage: 1 }) ? [level, mode === 'rampage'] : [mode, false]; }
