/** Backyard, china shop, gas station, pinata shop, museum. How to write one: ../score.ts */
import type { Score } from '../score';

export const A: Record<string, Score> = {
  /**
   * Somebody's uncle, a slide guitar and a loose floorboard. Slow shuffle in G; the tune leans into every long note and the A7 slips into the D7
   * by a semitone. The banjo takes the second verse, a musical saw the bridge. Hot: the porch goes double time and falls into the yard.
   */
  backyard: {
    key: ['g', 'blues'], bpm: 88, shuffle: 0.75, level: 1.07, crash: 0.5, run: { tempo: 1.28, heat: 0.4, order: ['porch', 'barn', 'yard', 'porch', 'creek', 'barn'] }, order: ['porch', 'yard', 'porch', 'creek', 'barn'],
    fills: [[0, [{ stomp: '........x...x.x.', tamb: '............x.xx' }, { stomp: '........X.......', block: '..........x.x.xx' }]], [0.4, [{ kick: '........X.......', snare: '........x.x.X.xX', tamb: '........x...x...' }, { kick: '........X...X...', tom_hi: '........X.x.....', tom_lo: '............X.xx' }]]],
    sections: {
      porch: {
        bars: 8, chords: ['G', 'G', 'C', 'G', 'G', 'Em', 'A7 D7', 'G'],
        drums: [[0, { stomp: 'X.......X.....x.', tamb: '....x.......x...' }], [0.35, { stomp: 'X.......X.....x.', kick: 'X.....x.X.......', snare: '....x.......x...', tamb: '..x.X.x...x.X.x.' }], [0.62, { kick: 'X.....x.X.x.....', snare: '....X..o....X..o', hat: 'x.x.x.x.x.x.x.x.', tamb: '....X.......X...' }], [0.86, { kick: 'X...X...X...X...', snare: 'o.X.o.X.o.X.o.Xo', tamb: 'x.x.x.x.x.x.x.x.', stomp: 'X.......X.......' }]],
        parts: [
          { by: 'twang', gain: 1.2, line: ['/b4:4 b4:2 d5 ~e5 d5 b4:4', 'a4:2 g4 e4 g4:6 .:4', '/e5:4 e5:2 g5 ~e5 c5 a4:4', 'b4:2 d5 ~b4 g4:6 .:4', '/b4:4 b4:2 d5 ~e5 d5 b4:4', 'g4:2 a4 b4 e5:6 .:4', '/c#5:4 e5:2 c#5 ~c5:4 a4', '/b4:2 a4 g4:6 .:6'] },
          { by: 'twang', on: [2, 2], gain: 0.5, pan: 0.4, line: ['/g4:4 g4:2 b4 ~c5 b4 g4:4', '', '/c5:4 c5:2 e5 ~c5 g4 e4:4', '', '/g4:4 g4:2 b4 ~c5 b4 g4:4', 'e4:2 e4 g4 b4:6 .:4', '/a4:4 c#5:2 a4 ~f#4:4 f#4', '/g4:2 d4 b3:4 .:8'] },
          { by: 'nylon', comp: ['1...x...v...x..o'], gain: 0.55 }, { by: 'bass', comp: ['1---....v---....', '1---....v---..1.'], gain: 0.85 },
          { by: 'banjo', heat: 0.25, comp: ['..3.5.8...5.3.8.', '..3.5.8.5.8.....'], gain: 0.5, near: 'c4', pan: -0.4 }, { by: 'gtr', heat: 0.55, comp: ['x---..mmx---..mm', 'x---..mmx-..mmmm'], gain: 0.6 },
          { by: 'lead', heat: 0.75, gain: 0.7, line: ['', '.:10 /d5:2 g5:4', '', '.:10 /f5:2 ~g5:4', '', '.:12 g5:2 b5', '', '.:8 a#4:2 ~b4 d5 g5'] },
        ],
      },
      yard: {
        bars: 8, chords: ['C', 'C', 'G', 'G', 'D7', 'C', 'G', 'D7'],
        drums: [[0, { stomp: 'X.......X..x....', block: '....x.......x...', tamb: '............x...' }], [0.35, { kick: 'X.....x.X.......', snare: '....x.......x...', tamb: 'x.x.X.x.x.x.X.x.' }], [0.62, { kick: 'X..x..x.X..x..x.', snare: '....X.......X..o', hat: 'x.x.x.x.x.x.x.x.', cowbell: 'x...x...x...x...' }], [0.86, { kick: 'X...X...X...X...', snare: 'o.X.o.X.o.X.o.Xo', tamb: 'x.x.x.x.x.x.x.x.', cowbell: 'x...x...x...x...' }]],
        parts: [
          { by: 'banjo', gain: 1.2, line: ['e5:2 c5 g4 c5 e5:4 d5:2 c5', 'a4:2 g4 e4 g4 .:8', 'd5:2 b4 g4 b4 d5:4 c5:2 b4', 'a4:2 g4 d4 g4 .:8', 'f#4:2 a4 c5 a4 d5:4 c5:2 a4', 'g4:2 c5 e5 c5 g4:4 .', 'b4:2 g4 b4 d5 e5 d5 b4:4', 'c5:2 a4 f#4 a4 d4:4 .'] },
          { by: 'twang', gain: 0.8, line: ['', '.:8 /g5:4 ~e5', '', '.:8 /d5:4 ~b4', '', '.:12 a#4:2 a4', '', '.:10 d5:2 ~e5 ~f#5'] },
          { by: 'nylon', comp: ['1...x...v...x...'], gain: 0.55 }, { by: 'bass', comp: ['1---....v---....', '1---....v---1---'], gain: 0.85 }, { by: 'gtr', heat: 0.55, comp: ['x-..x-..x-..x-mm', 'x-..x-..x---....'], gain: 0.55 },
          { by: 'lead', heat: 0.78, gain: 0.55, line: ['g5:8 e5', '', 'd5:8 b4', '', 'a5:8 f#5', 'e5:8 g5', '/b5:12 .:4', '/a5:8 .'] },
        ],
      },
      // Uncle has found his saw.
      creek: {
        bars: 8, chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'A7', 'D7'],
        drums: [[0, { stomp: 'X...............', shaker: 'x...o...x...o...' }], [0.35, { kick: 'X.........x.....', snare: '........x.......', shaker: 'x.o.x.o.x.o.x.o.' }], [0.65, { kick: 'X.....x...x.....', snare: '........X.....o.', hat_open: 'x...x...x...x...', tamb: '....x.......x...' }], [0.88, { kick: 'X..x..x.X..x..x.', snare: '....X.......X..o', hat_open: 'x...x...x...x...', tamb: 'x.x.x.x.x.x.x.x.' }]],
        parts: [
          { by: 'there', gain: 0.85, line: ['/g5:8 ~b5:4 a5', 'g5:6 e5:2 ~g5:8', '/b5:8 ~d6:4 b5', 'a5:12 .:4', '/g5:8 ~b5:4 a5', 'g5:6 e5:2 ~c5:8', '/c#5:4 e5 ~g5 e5', 'f#5:12 .:4'] },
          { by: 'nylon', comp: ['1.5.8.x...5.8...'], gain: 0.7, near: 'g3' }, { by: 'bass', comp: ['1-------....v---'], gain: 0.85 }, { by: 'twang', gain: 0.5, trem: true, line: ['', '.:12 e4:2 g4', '', '.:4 a4:2 ~f#4 d4:8', '', '.:12 c5:2 a4', '', '.:4 c5:2 a4 f#4:4 d5:2 a4'] },
          { by: 'banjo', heat: 0.3, comp: ['....x...x.......'], gain: 0.4 }, { by: 'gtr', heat: 0.55, comp: ['x-------x-----mm'], gain: 0.6 },
        ],
      },
      // Two bars of stomp, everybody answers.
      barn: {
        bars: 8, chords: ['G7', 'G7', 'G7', 'G7', 'C7', 'G7', 'D7', 'G'],
        drums: [[0, { stomp: 'X..x....X.......', clap: '............x...' }], [0.35, { stomp: 'X..x....X.......', kick: 'X..x....X..x....', snare: '....x.......X...', clap: '............x...' }], [0.62, { kick: 'X..x..x.X..x....', snare: '....X.......X..o', hat_open: 'x...x...x...x...', clap: '....x.......x...' }], [0.86, { kick: 'X...X...X...X...', snare: 'o.X.o.X.o.X.o.Xo', hat_open: 'x...x...x...x...', clap: '....x.......x...' }]],
        parts: [
          { by: ['twang', 'bass'], gain: 0.85, riff: ['0o--..0m3o--4o--0o--............', '0o--..0m3o--4o--7o--5o--3o--0o..', '0o--..0m3o--4o--0o--............', '0o--..0m3o--4o--7o--5o--3o--0o..', '5o--..5m8o--9o--5o--............', '0o--..0m3o--4o--7o--5o--3o--0o..', '7o--..7mao--bo--7o--..5o--5o3o--', '0o--............................'] },
          { by: 'gtr', heat: 0.3, gain: 0.6, riff: ['0o--..0m3o--4o--0o--..0m0m0m0m0m', '0o--..0m3o--4o--7o--5o--3o--0o..', '0o--..0m3o--4o--0o--..0m0m0m0m0m', '0o--..0m3o--4o--7o--5o--3o--0o..', '5o--..5m8o--9o--5o--..5m5m5m5m5m', '0o--..0m3o--4o--7o--5o--3o--0o..', '7o--..7mao--bo--7o--..5o--5o3o--', '0o--............0m0m0m0m0m0m0m0m'] },
          { by: 'banjo', line: ['.:10 d5:2 b4+d5:4', '', '.:10 d5:2 ~e5 d5', '', '.:10 g5:2 e5+g5:4', '', '', '.:4 g4:2 b4 d5 e5 g5:4'] }, { by: 'nylon', comp: ['........x...x...', '................'], gain: 0.5 },
          { by: 'lead', heat: 0.72, gain: 0.65, line: ['.:8 /f5:4 ~d5:2 f5', '', '.:8 /d6:4 ~c6:2 d6', '', '.:8 /e5:4 ~g5:4', '', '/a5:8 ~c6:8', '~b5:12 .:4'] },
        ],
      },
    },
  },

  /**
   * A very well behaved minuet: long-short-long, down the stairs in the bass. The music box has the trio. Then the wall comes in and a rock band
   * is standing there, also in three. A silence, a cup falls, the harpsichord clears its throat and starts again. The band is there at any heat; hot, it stays.
   */
  china_shop: {
    key: ['d', 'major'], beats: 3, bpm: 126, level: 1.0, crash: 0.4, run: { tempo: 1.2, heat: 0.4, order: ['minuet', 'bull', 'ballroom', 'bull', 'sorry', 'minuet', 'trio', 'bull'] }, order: ['minuet', 'trio', 'bull', 'sorry', 'minuet', 'ballroom', 'bull', 'sorry'],
    fills: [[0, []], [0.45, [{ kick: '....X.......', snare: '....x.xxX.X.' }, { kick: '....X...X...', tom_hi: '....X.x.....', tom_lo: '........X.xx' }]]],
    sections: {
      minuet: {
        bars: 16, chords: ['D', 'A7/C#', 'Bm', 'D/A', 'G', 'D/F#', 'Em:8 A7:4', 'A7', 'D', 'A7/C#', 'Bm', 'D/A', 'G', 'D/F#', 'Em:4 A7:8', 'D'],
        drums: [[0, {}], [0.25, { tamb: '....o...o...' }], [0.42, { kick: 'X...........', snare: '....x...x...', hat: 'x...x...x...' }], [0.65, { kick: 'X.....x.....', snare: '....X...X..o', hat: 'x.x.x.x.x.x.' }], [0.86, { kick: 'X.x.x.X.x.x.', snare: '....X...X.xx', hat_open: 'x...x...x...' }]],
        parts: [
          { by: 'harpsi', line: ['f#5:3 g5:1 f#5:4 d5', 'e5:3 f#5:1 e5:4 c#5', 'd5:3 e5:1 d5:4 b4', 'a4:4 d5 f#5', 'b5:3 a5:1 g5:4 b5', 'a5:3 g5:1 f#5:4 a5', 'g5:2 f#5 e5 d5 c#5 b4', 'c#5:4 e5 .', 'f#5:3 g5:1 f#5:4 d5', 'e5:3 f#5:1 e5:4 c#5', 'd5:3 e5:1 d5:4 b4', 'a4:2 b4:1 c#5 d5:4 f#5', 'b5:3 a5:1 g5:2 a5 b5:4', 'a5:3 g5:1 f#5:2 g5 a5:4', 'g5:2 e5 c#5 e5 a4 c#5', 'd5:8 .:4'] },
          { by: 'pizz', comp: ['1...x...x...'], gain: 0.6 }, { by: 'strings', on: [2, 2], gain: 0.5, line: ['', '', '', '', '', '', '', '', 'a4:12', 'g4:12', 'f#4:12', 'f#4:8 a4:4', 'd5:12', 'd5:12', 'b4:4 g4:8', 'f#4:8 .:4'] },
          { by: 'mbox', on: [1, 2], gain: 0.4, line: ['', '', '', '.:8 a6:2 f#6', '', '', '', '.:4 a6:2 g6 e6:4', '', '', '', '.:8 a6:2 f#6', '', '', '', '.:4 f#6:2 a6 d7:4'] },
          { by: 'bass', heat: 0.4, comp: ['1-------v-..', '1-------....'], gain: 0.8 }, { by: 'gtr', heat: 0.5, comp: ['x---x---x---', 'x---mm..mm..'], gain: 0.55 }, { by: 'lead', heat: 0.78, gain: 0.55, line: ['d5:12', 'c#5:12', 'b4:12', '/d5:8 f#5:4', '/g5:12', '/f#5:12', 'e5:8 g5:4', '/a5:8 .:4'] },
        ],
      },
      trio: {
        key: ['g', 'major'], bars: 8, chords: ['G', 'Em', 'Am', 'D7', 'Bm', 'Em', 'Am:8 D7:4', 'G'],
        drums: [[0, {}], [0.42, { kick: 'X...........', rim: '....x...x...', shaker: 'x.o.x.o.x.o.' }], [0.65, { kick: 'X.......x...', snare: '....x...X...', hat: 'x.x.x.x.x.x.' }], [0.86, { kick: 'X.x...X.x...', snare: '....X...X..o', hat_open: 'x...x...x...' }]],
        parts: [
          { by: 'mbox', line: ['d6:4 b5 g5', 'e6:4 b5 g5', 'c6:4 a5:2 b5 c6:4', 'a5:8 .:4', 'f#6:4 d6 b5', 'g6:4 e6 b5', 'c6:2 b5 a5 g5 f#5 a5', 'g5:8 .:4'] }, { by: 'pizz', comp: ['1.......x...', '1...x.......'], gain: 0.65 },
          { by: 'strings', gain: 0.5, line: ['b4:12', 'g4:12', 'a4:8 c5:4', 'f#4:8 .:4', 'b4:8 d5:4', 'e5:12', 'c5:8 a4:4', 'b4:8 .:4'] }, { by: 'harpsi', heat: 0.3, comp: ['..5.8.5.3.5.'], gain: 0.4 }, { by: 'gtr', heat: 0.55, comp: ['x-------mmmm'], gain: 0.5 }, { by: 'bass', heat: 0.5, comp: ['1-------v---'], gain: 0.8 },
        ],
      },
      // No, you cannot bring that in here.
      bull: {
        key: ['d', 'blues'], bars: 4, level: 0.9, chords: ['D5', 'D5', 'D5', 'D5'],
        drums: [[0, { kick: 'X.....x.....', snare: '....X...X...', hat_open: 'x...x...x...' }], [0.55, { kick: 'X.x...X.x...', snare: '....X...X..o', hat_open: 'x...x...x...', cowbell: 'x...x...x...' }], [0.84, { kick: 'X.x.X.x.X.x.', snare: '....X...X.XX', hat_open: 'x...x...x...', crash: 'x...........' }]],
        parts: [
          { by: ['gtr', 'bass'], gain: 0.75, riff: ['0o--0m0m3o--5o--0m0m0m..', '6o--5o--3o--0o--....0m0m', '0o--0m0m3o--5o--0m0m0m..', '8o------7o------3o--4o--'] }, { by: 'lead', heat: 0.35, gain: 0.7, line: ['', '.:8 /a5:4', '~c6:4 a5:2 g5 ~f5 d5', '/a#5:4 a5 ~f#5'] },
          { by: 'harpsi', on: [2, 2], gain: 0.7, line: ['d6:1 a5 f5 d5 d6 a5 f5 d5 d6 a5 f5 d5', '', 'd6:1 a5 f5 d5 d6 a5 f5 d5 d6 a5 f5 d5', ''] }, { by: 'strings', heat: 0.6, gain: 0.55, line: ['d5:12', '=:8 f5:4', '~a5:12', 'bb4:4 a4 f#4'] },
        ],
      },
      // Everybody look at the ceiling.
      sorry: {
        bars: 4, chords: ['D', 'A7/C#', 'D', 'A7'], drums: [[0, {}], [0.7, { kick: 'X...........', rim: '....x...x...' }]],
        parts: [{ by: 'harpsi', gain: 0.85, line: ['.:4 f#5:3 g5:1 f#5:4', '.:4 e5:3 f#5:1 e5:4', '', '.:4 a4:2 c#5 e5 g5'] }, { by: 'pizz', comp: ['1...........', '1...........', '............', '1...........'], gain: 0.7 }, { by: 'mbox', gain: 0.7, line: ['', '', 'a6:1 f#6 d6 a5 .:3 d6:1 .:4', ''] }, { by: 'gtr', heat: 0.5, comp: ['............', '............', '............', '......mmmmmm'], gain: 0.5 }],
      },
      ballroom: {
        bars: 16, chords: ['G', 'A', 'F#m', 'Bm', 'Em', 'A7', 'D', 'D7', 'G', 'Gm', 'D/A', 'B7', 'Em', 'A7', 'D', 'A7'],
        drums: [[0, { bdrum: 'o...........' }], [0.25, { bdrum: 'x...........', tamb: '....o...o...' }], [0.42, { kick: 'X...........', snare: '....x...x...', hat: 'x...x.x.x...' }], [0.65, { kick: 'X.....x.....', snare: '....X...X..o', hat: 'x.x.x.x.x.x.' }], [0.86, { kick: 'X.x.x.X.x.x.', snare: '....X...X.xx', hat_open: 'x...x...x...' }]],
        parts: [
          { by: 'strings', line: ['b4:8 d5:4', 'c#5:8 e5:4', 'a5:8 f#5:4', 'f#5:8 d5:4', 'e5:4 f#5 g5', 'a5:6 g5:2 e5:4', 'f#5:12', 'a5:4 f#5 c5', 'b4:8 d5:4', 'bb4:8 d5:4', 'a5:8 f#5:4', 'd#5:4 f#5 a5', 'g5:6 f#5:2 e5:4', 'e5:4 g5 c#5', 'd5:12', ''] },
          { by: 'pizz', comp: ['1...x...x...'], gain: 0.55 }, { by: 'harpsi', gain: 0.5, line: ['', '', '.:4 c#6:2 a5 f#5 a5', '.:4 b5:2 f#5 d5 f#5', '', '', '.:4 a5:2 f#5 d5 f#5', '', '', '', '.:4 a5:2 f#5 d5 f#5', '', '', '', '.:4 f#5:2 a5 d6:4', 'e5:2 c#5 a4 c#5 e5 g5'] },
          { by: 'bass', heat: 0.35, comp: ['1-------v---'], gain: 0.8 }, { by: 'gtr', heat: 0.5, comp: ['x-------x---', 'x---x---mmmm'], gain: 0.6 }, { by: 'lead', heat: 0.75, gain: 0.5, line: ['', '', 'c#5:12', 'b4:12', '', '', '/a5:12', 'c5:12', '', '', '/f#5:12', '/a5:12', '', '', '/f#5:12', '/a5:8 g5:4'] },
        ],
      },
    },
  },

  /**
   * Two-lane blacktop in E. A galloping baritone twang with a raised seventh, a twelve-bar boogie as soon as there is asphalt, a whistled mirage
   * and a chase. Hot: surf drums, then all of the toms.
   */
  gas_station: {
    key: ['e', 'harmonic'], bpm: 144, level: 0.93, tremolo: 6.5, crash: 0.45, kick: 0.12, echo: [3, 0.35, 0.4], run: { tempo: 1.12, heat: 0.4, order: ['dust', 'highway', 'chase', 'dust', 'mirage', 'chase'] }, order: ['dust', 'highway', 'dust', 'mirage', 'chase'],
    fills: [[0, [{ rim: '........x..x..x.', shaker: '........x.x.x.x.' }]], [0.38, [{ kick: '........X.......', snare: '........X.xxX.xX' }, { tom_hi: '........XxX.....', tom_lo: '...........xX.Xx', kick: '........X...X...' }]]],
    sections: {
      dust: {
        bars: 8, chords: ['Em', 'Em', 'C', 'B7', 'Em', 'G', 'Am', 'B7'],
        drums: [[0, { shaker: 'x.oox.oox.oox.oo', rim: '....x.......x...' }], [0.32, { kick: 'X..x....X..x....', snare: '....x.......x...', shaker: 'x.oox.oox.oox.oo' }], [0.58, { kick: 'X.....x.X.x.....', snare: '....X.X.....X...', hat: 'x.x.x.x.x.x.x.x.' }], [0.85, { kick: 'X...X...X...X...', snare: '..X...X...X...XX', tom_lo: 'X..x..x.X..x..x.', hat: 'x...x...x...x...' }]],
        parts: [
          { by: 'twang', wet: true, gain: 1.25, line: ['b4:3 b4:1 e5:4 ~d#5:2 e5 b4:4', 'g4:3 a4:1 b4:8 .:4', 'c5:3 c5:1 e5:4 ~d#5:2 e5 c5:4', 'a4:3 g4:1 f#4:8 .:4', 'b4:3 b4:1 e5:4 ~d#5:2 e5 b4:4', 'd5:3 e5:1 ~g5:8 .:4', '/e5:4 c5:2 a4 b4 c5 e5:4', 'd#5:4 f#5 b4:8'] },
          { by: 'bass', comp: ['1..11...v..v1...'], gain: 0.85 }, { by: 'nylon', comp: ['....x.......x..o', '....x.......x.x.'], gain: 0.55, near: 'e4' }, { by: 'gtr', heat: 0.5, comp: ['x---..mmx---..mm', 'x---..mmmm..mmmm'], gain: 0.55 },
          { by: 'flute', on: [2, 2], wet: true, gain: 0.6, line: ['', '.:12 b5:1 b5 b5:2', '', '.:12 b5:1 b5 b5:2', '', '.:12 b5:1 b5 d6:2', 'c6:8 a5', '.:8 b5'] }, { by: 'lead', heat: 0.76, gain: 0.6, line: ['', '.:8 /e5:4 ~g5', '', '.:8 /b5:4 ~a5:2 f#5', '', '.:8 /d6:4 ~b5', '/a5:8 e5', '/f#5:8 ~b5'] },
        ],
      },
      // Twelve bars, as the law requires.
      highway: {
        key: ['e', 'blues'], bars: 12, chords: ['E7', 'E7', 'E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7', 'E7', 'B7'],
        drums: [[0, { kick: 'X.......X.......', rim: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }], [0.32, { kick: 'X.......X.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }], [0.58, { kick: 'X...X...X...X...', snare: '....X.......X..o', hat: 'x.x.x.x.x.x.x.x.', cowbell: 'x...x...x...x...' }], [0.85, { kick: 'X.x.X.x.X.x.X.x.', snare: '....X..x.X..X.x.', hat_open: 'x...x...x...x...', cowbell: 'x...x...x...x...' }]],
        parts: [
          { by: ['twang', 'bass'], gain: 0.7, pan: 0.2, riff: ['0o--0m..7o--9o--ao--7o--4o--....', '0o--0m..7o--9o--ao--7o--4o--0o--', '0o--0m..7o--9o--ao--7o--4o--....', '0o--0m..7o--9o--ao--7o--4o--0o--', '5o--5m..co--eo--fo--co--9o--....', '5o--5m..co--eo--fo--co--9o--5o--', '0o--0m..7o--9o--ao--7o--4o--....', '0o--0m..7o--9o--ao--7o--4o--0o--', '7o--7m..eo--go--ho--eo--bo--....', '5o--5m..co--eo--fo--co--9o--....', '0o--0m..7o--9o--ao--7o--4o--0o--', '7o--7m..eo--....7o--9o--bo--....'] },
          { by: 'lead', gain: 1.1, line: ['/g#4:2 b4 e5:4 .:2 d5 ~e5:4', '', '/g#4:2 b4 e5:4 .:2 d5 b4:4', '/g4:2 ~g#4 e4:4 .:8', '/c#5:2 e5 a5:4 .:2 g5 ~e5:4', '', '/g#4:2 b4 e5:4 .:2 d5 b4:4', '', "f#5':2 f#5' d#5 b4 .:8", "e5':2 e5' c#5 a4 .:8", 'g#4:2 a4 a#4 b4 /e5:8', 'd#5:4 b4 .:8'] },
          { by: 'organ', gain: 0.6, comp: ['................', '....X-....X-....', '................', '..........x-X-..', '................', '....X-....X-....', '................', '....X-....X-....', '........x-X-....', '........x-X-....', '................', '........x-X-X-..'] },
          { by: 'gtr', heat: 0.4, gain: 0.5, comp: ['x-mmx-mmx-mmx-mm'] }, { by: 'nylon', heat: 0.25, gain: 0.6, line: ['', '.:4 g#4+d5:2 .:4 g#4+d5:2 .:4', '', '.:10 g#4+d5:2 g#4+d5:4', '', '.:4 g4+c#5:2 .:4 g4+c#5:2 .:4', '', '.:4 g#4+d5:2 .:4 g#4+d5:2 .:4', '.:8 a4+d#5:2 a4+d#5:4 .:2', '.:8 g4+c#5:2 g4+c#5:4 .:2', '', '.:8 a4+d#5:2 a4+d#5 a4+d#5 .'] },
        ],
      },
      // That is not water.
      mirage: {
        bars: 8, chords: ['Am', 'Em', 'F', 'Em', 'Am', 'Em', 'F', 'B7'],
        drums: [[0, { shaker: 'x...o...x...o...' }], [0.32, { kick: 'X.....x.........', rim: '........x.......', shaker: 'x.o.x.o.x.o.x.o.' }], [0.58, { kick: 'X.....x...x.....', snare: '........X.......', hat: 'x...x...x...x...', tom_lo: '............x.x.' }], [0.85, { kick: 'X..x..x.X..x..x.', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tom_lo: '..............xx' }]],
        parts: [
          { by: 'flute', wet: true, line: ['e5:4 a5:8 b5:2 c6', 'b5:12 .:4', 'a5:4 c6:8 b5:2 a5', 'g5:12 .:4', 'e5:4 a5:8 b5:2 c6', 'e6:8 b5', 'c6:6 b5:2 a5:4 f5', 'f#5:12 .:4'] },
          { by: 'nylon', comp: ['1.5.8.5...x.....', '1.5.8.5...x..x..'], gain: 0.7, near: 'g3' }, { by: 'bass', comp: ['1-------..1-v---'], gain: 0.85 }, { by: 'twang', trem: true, gain: 0.4, comp: ['x---------------'] },
          { by: 'gtr', heat: 0.52, comp: ['x-------x-----mm'], gain: 0.55 }, { by: 'organ', heat: 0.35, gain: 0.45, comp: ['x---------------'] },
        ],
      },
      chase: {
        bars: 8, level: 0.86, chords: ['Em', 'D', 'C', 'B7', 'Em', 'D', 'C', 'B7'],
        drums: [[0, { tom_lo: 'x..x..x.x..x..x.', shaker: 'x.o.x.o.x.o.x.o.' }], [0.32, { tom_lo: 'x..x..x.x..x..x.', kick: 'X.......X.......', snare: '....x.......x...' }], [0.58, { kick: 'X.....x.X.x.....', snare: '....X.X.....X...', hat: 'x.x.x.x.x.x.x.x.', tom_lo: '..........x...x.' }], [0.85, { kick: 'X...X...X...X...', snare: '..X...X...X...XX', tom_hi: 'x..x....x..x....', hat_open: 'x...x...x...x...' }]],
        parts: [
          { by: 'twang', wet: true, gain: 1.25, line: ['e5:1 e5 e5 e5 g5 g5 e5 e5 b4:4 .', 'f#5:1 f#5 f#5 f#5 a5 a5 f#5 f#5 d5:4 .', 'e5:1 e5 e5 e5 g5 g5 e5 e5 c5:4 .', 'd#5:2 c5 b4 a4 ~b4:4 .', 'g5:1 g5 g5 g5 a5 a5 g5 g5 e5:4 .', 'a5:1 a5 a5 a5 f#5 f#5 a5 a5 d5:4 .', 'g5:2 e5 c5 e5 g5:4 .', 'f#5:2 d#5 b4 d#5 ~b4:8'] },
          { by: 'bass', comp: ['1.1.1.5.8.5.1...'], gain: 0.85 }, { by: 'nylon', comp: ['..x...x...x...x.'], gain: 0.55 }, { by: 'organ', heat: 0.25, gain: 0.5, comp: ['............x-x-', '............x-x-', '............x-x-', '........x---x---'] }, { by: 'gtr', heat: 0.48, comp: ['x-mmmmmmx-mmmm..', 'x-mmmmmmx-mmmmmm'], gain: 0.55 },
          { by: 'lead', heat: 0.76, gain: 0.6, line: ['/e5:8 .', '/f#5:8 .', '/g5:8 .', '/a5:8 ~b5', '/b5:8 .', '/a5:8 .', '/g5:4 e5 c6:8', '~b5:8 ~d#5'] },
        ],
      },
    },
  },

  /**
   * Two trumpets in thirds who have never once played quietly. Ranchera oompah in F, then ska with a walking bass, a marimba in three-three-two and
   * a matador's entrance in A. Every eight bars somebody says DUM, da-DUM. Hot: it was always a punk band.
   */
  pinata_shop: {
    key: ['f', 'major'], bpm: 160, level: 0.9, crash: 0.42, kick: 0.12, run: { tempo: 1.1, heat: 0.4, order: ['fiesta', 'skank', 'marimba', 'fiesta', 'ole', 'skank'] }, order: ['fiesta', 'skank', 'fiesta', 'marimba', 'skank', 'ole'],
    fills: [[0, [{ clap: '........x..xx...', shaker: '........x.x.x...' }, { clap: '........x.xxx...' }]], [0.4, [{ kick: '........X...X...', snare: '........X.xxX...', clap: '............X...' }, { kick: '........X..X....', snare: '........xxX.X.XX', tom_lo: '...........x....' }]]],
    sections: {
      fiesta: {
        bars: 8, chords: ['F', 'F', 'C7', 'C7', 'F', 'Bb', 'F:8 C7:8', 'F'],
        drums: [[0, { shaker: 'x.oox.oox.oox.oo', clap: '....x.......x...' }], [0.32, { kick: 'X.......X.......', snare: '....x.......x...', shaker: 'x.oox.oox.oox.oo', clap: '....x.......x...' }], [0.58, { kick: 'X...X...X...X...', snare: '..x...x...x...x.', clap: '....x.......x...', tamb: 'x.x.x.x.x.x.x.x.' }], [0.85, { kick: 'X.x.X.x.X.x.X.x.', snare: '..X...X...X...XX', hat_open: 'x...x...x...x...', clap: '....x.......x...' }]],
        parts: [
          { by: 'tpt', gain: 0.95, line: ["f5+a5:4 c5+f5':2 e5+g5' f5+a5:4 .:2 f5+a5'", "g5+a#5':2 f5+a5' e5+g5' f5+a5' c5+f5:4 .", "e5+g5:4 c5+e5':2 d5+f5' e5+g5:4 .:2 e5+g5'", "f5+a5':2 e5+g5' d5+f5' e5+g5' c5+e5:4 .", "f5+a5:4 c5+f5':2 e5+g5' f5+a5:4 .:2 f5+a5'", "f5+a#5':2 f5+c6' f5+d6' f5+c6' d5+a#5:4 .", "f5+a5':2 f5+a5' f5+c6:4 e5+a#5:2 e5+g5 c5+e5:4", "c5+f5:4 .:2 c5+f5' c5+f5:4 ."] },
          { by: 'tuba', comp: ['1---....v---....', '1---....v---....', '1---....v---....', '1---....v---5-3-', '1---....v---....', '1---....v---....', '1---....1---....', '1---..1-1---....'], gain: 0.85 }, { by: 'nylon', comp: ['..x...x...x...xo', '..x...x...x...x.', '..x...x...x...xo', '..x...x...x...x.', '..x...x...x...xo', '..x...x...x...x.', '..x...x...x...x.', 'x.....x.x.......'], gain: 0.65 },
          { by: 'xylo', on: [2, 2], gain: 0.5, line: ['', '.:12 a5:1 c6 f6:2', '', '.:12 g5:1 a#5 e6:2', '', '.:12 a#5:1 d6 f6:2', '', ''] }, { by: 'gtr', heat: 0.52, comp: ['..x-..x-..x-..x-', '..x-..x-x---....'], gain: 0.5 }, { by: 'bass', heat: 0.45, comp: ['1...5...v...5...'], gain: 0.7 },
          { by: 'squeak', heat: 0.7, gain: 0.45, line: ['', '.:10 /c6:2 ~f6:4', '', '.:10 /c6:2 ~e6:4', '', '.:10 /d6:2 ~f6:4', '', '.:10 /f6:2 ~c6:4'] },
        ],
      },
      skank: {
        bars: 8, chords: ['Dm', 'Dm', 'Bb', 'Bb', 'C7', 'C7', 'F', 'C7'],
        drums: [[0, { rim: '....x.......x...', hat: '..x...x...x...x.', kick: 'x.......x.......' }], [0.32, { kick: 'X.......X.......', snare: '....x.......x...', hat_open: '..x...x...x...x.' }], [0.58, { kick: 'X.....x.X.......', snare: '....X.......X..o', hat_open: '..x...x...x...x.', cowbell: 'x...x...x...x...' }], [0.85, { kick: 'X...X...X...X...', snare: '..X...X...X...X.', hat_open: 'x...x...x...x...', clap: '....x.......x...' }]],
        parts: [
          { by: 'tpt', gain: 0.9, line: [".:2 d5' f5' a5:6 g5:2 f5", 'd5:4 .:12', ".:2 d5' f5' a#5:6 a5:2 f5", 'd5:4 .:12', ".:2 e5' g5' a#5:6 g5:2 e5", 'c5:4 .:12', ".:2 c5' f5' a5:6 g5:2 f5", 'e5:4 . c5:2 d5 e5 g5'] },
          { by: 'tpt', on: [2, 2], gain: 0.6, pan: -0.4, line: [".:2 a4' d5' f5:6 e5:2 d5", 'a4:4 .:12', ".:2 a#4' d5' f5:6 f5:2 d5", 'a#4:4 .:12', ".:2 c5' e5' g5:6 e5:2 c5", 'g4:4 .:12', ".:2 a4' c5' f5:6 e5:2 c5", 'c5:4 .:12'] },
          { by: 'organ', comp: ['..x...x...x...x.'], gain: 0.6 }, { by: 'bass', comp: ['1...3...5...3...', '8...5...3...v...'], gain: 0.9 }, { by: 'nylon', comp: ['..o...o...o...o.'], gain: 0.5, near: 'g4' },
          { by: 'tuba', gain: 0.8, line: ['', '.:6 d3:2 f3 d3 .:4', '', '.:6 a#2:2 d3 f3 .:4', '', '.:6 c3:2 e3 g3 .:4', '', ''] }, { by: 'xylo', on: [2, 2], gain: 0.6, line: ['', ".:10 a5:1 a5 d6:2 a5", '', '.:10 a#5:1 a#5 d6:2 a#5', '', '.:10 g5:1 g5 c6:2 g5', '', ''] },
          { by: 'gtr', heat: 0.5, comp: ['..x...x...x...x.', '..x...x...x-x-x-'], gain: 0.55 }, { by: 'squeak', heat: 0.74, gain: 0.45, line: ['', '', '', '.:8 /f6:4 ~d6', '', '', '', '.:4 /g6:4 ~c6 .'] },
        ],
      },
      // Three, three, two, and whoever is holding the stick.
      marimba: {
        bars: 8, chords: ['Bb', 'Bb', 'F', 'F', 'C7', 'C7', 'F', 'F7'],
        drums: [[0, { block: 'x..x..x.....x.x.', rim: '........x.x.....', shaker: 'x.o.x.o.x.o.x.o.' }], [0.32, { block: 'x..x..x.....x.x.', rim: '........x.x.....', kick: 'X.......X.......', clap: '....x.......x...' }], [0.58, { kick: 'X..x..x.X.......', snare: '....x.......X...', block: 'x..x..x.....x.x.', cowbell: 'x...x...x...x...' }], [0.85, { kick: 'X...X...X...X...', snare: 'X..X..X...X.X.X.', hat_open: 'x...x...x...x...', cowbell: 'x..x..x...x.x...' }]],
        parts: [
          { by: 'xylo', gain: 1.3, line: ['d5+f5:3 f5+a#5 a#5+d6:2 f5+a#5:4 .', 'g5+a#5:3 f5+a5 d5+g5:2 d5+f5:4 .', 'c5+f5:3 f5+a5 a5+c6:2 f5+a5:4 .', 'a#5+d6:3 a5+c6 g5+a#5:2 f5+a5:4 .', 'e5+g5:3 g5+a#5 a#5+d6:2 g5+c6:4 .', 'g5+a#5:3 e5+g5 d5+f5:2 c5+e5:4 .', 'c5+f5:3 e5+g5 f5+a5:2 a5+c6:4 .', 'a5+c6:3 f5+a5 eb5+f5:2 c5+eb5:4 .'] },
          { by: 'bass', comp: ['1..v..1.........', '1..v..1.....5.3.'], gain: 0.9 }, { by: 'nylon', comp: ['x..x..x...x.....'], gain: 0.6 }, { by: 'tpt', heat: 0.2, gain: 0.7, line: ['', '', "", ".:12 c5':1 c5' f5':2", '', ".:12 c5':1 c5' e5':2", '', '.:10 eb5:2 f5 a5'] },
          { by: 'gtr', heat: 0.5, comp: ['x--x--x---......', 'x--x--x---mmmmmm'], gain: 0.55 }, { by: 'organ', heat: 0.65, gain: 0.45, comp: ['..........x-x-..'] },
        ],
      },
      // Enter the papier-mache bull.
      ole: {
        key: ['a', 'phrydom'], bars: 8, chords: ['A', 'Bb', 'A', 'A', 'Bb', 'Gm', 'A7', 'C7'],
        drums: [[0, { field: 'x..oxoo.x..ox.x.', clap: '............x...' }], [0.32, { field: 'x..oxoo.x..ox.x.', kick: 'X.......X.......', clap: '....x.......x...' }], [0.58, { field: 'X.ooX.ooX.ooXoXo', kick: 'X...X...X...X...', tamb: '....x.......x...', clap: '....x.......x...' }], [0.85, { snare: 'XoooXoooXoooXoXX', kick: 'X.x.X.x.X.x.X.x.', hat_open: 'x...x...x...x...' }]],
        parts: [
          { by: 'tpt', line: ['a5:6 a#5:1 a5 g5:4 e5', 'f5:6 g5:1 f5 d5:8', 'c#5:2 d5 e5 g5 ~a5:8', 'e5:12 .:4', 'a#5:6 c6:1 a#5 a5:4 f5', 'g5:6 a5:1 g5 f5:4 d5', 'e5:4 c#5 e5 g5', "g5':2 g5' g5:4 e5':2 c5' .:4"] }, { by: 'nylon', comp: ['x..xx.x.x..xx.x.', 'x..xx.x.x.......'], gain: 0.6 }, { by: 'tuba', comp: ['1---....1---....'], gain: 0.85 },
          { by: 'organ', heat: 0.2, gain: 0.5, comp: ['x---------------', 'x-----------....'] }, { by: 'gtr', heat: 0.48, comp: ['x---x-mmx---x-mm', 'x---x-mmx-mmmmmm'], gain: 0.55 }, { by: 'bass', heat: 0.4, comp: ['1...1...1...1...'], gain: 0.7 },
        ],
      },
    },
  },

  /**
   * A French overture in C minor with its nose in the air, a fugue whose fourth voice turns out to be a man with an amplifier, and then the riff
   * the whole building has been trying not to play. Hot: the statues headbang.
   */
  museum: {
    key: ['c', 'harmonic'], bpm: 84, level: 1.0, crash: 0.4, kick: 0.12, run: { tempo: 1.3, heat: 0.4, order: ['hall', 'vandals', 'fugue', 'vandals', 'gallery'] }, order: ['hall', 'fugue', 'vandals', 'hall', 'gallery', 'vandals'],
    fills: [[0, [{ bdrum: '........x...x.xx' }]], [0.4, [{ kick: '........X...X...', tom_hi: '........xxX.....', tom_lo: '............xxXx' }, { kick: '........XxXxXxXx', snare: '........X...X.XX' }]]],
    sections: {
      hall: {
        bars: 8, chords: ['Cm', 'G/B', 'Cm Fm', 'G', 'Ab', 'Eb/G', 'Fm G7', 'Cm'],
        drums: [[0, { bdrum: 'x..............o' }], [0.32, { bdrum: 'X.......x......x', snare: '....o......xx...' }], [0.55, { kick: 'X......xX.......', snare: '....X.......X...', hat_open: 'x...x...x...x...' }], [0.82, { kick: 'X.xxX.xxX.xxX.xx', snare: '....X.......X..o', hat_open: 'x...x...x...x...' }]],
        parts: [
          { by: 'pipes', line: ['c5:4 .:3 g4:1 c5:3 d5:1 eb5:4', 'd5:4 .:3 g4:1 d5:3 eb5:1 f5:4', 'eb5:3 f5:1 g5:4 ab5:3 g5:1 f5:3 eb5:1', 'd5:8 .', 'c5:4 .:3 ab4:1 c5:3 d5:1 eb5:4', 'eb5:4 .:3 bb4:1 eb5:3 f5:1 g5:4', 'ab5:3 g5:1 f5:3 eb5:1 d5:3 c5:1 b4:4', 'c5:8 .'] },
          { by: 'strings', gain: 0.55, near: 'g4', comp: ['x---....x-------', 'x---....x-------', 'x-------x-------', 'x-------........', 'x---....x-------', 'x---....x-------', 'x-------x-------', 'x-------........'] }, { by: 'tuba', gain: 0.75, comp: ['1---....1--v1---', '1---....1--11---', '1-------1-------', '1-------v---....', '1---....1--v1---', '1---....1--11---', '1-------1-------', '1---v---1---....'] },
          { by: 'harpsi', gain: 0.6, line: ['', '', '', '.:8 g5:1 ab5 g5 f5 eb5 d5 c5 b4', '', '', '', '.:8 g5:1 f5 eb5 d5 c5:4'] }, { by: 'strings', on: [2, 2], gain: 0.55, line: ['', '', 'c5:8 c5', 'd5:4 g5 d5 .', '', '', 'c5:8 b4', ''] },
          { by: 'gtr', heat: 0.45, gain: 0.55, comp: ['x---..mmx--mx---', 'x---..mmx--mx---', 'x-------x-------', 'x---mmmmmmmmmmmm'] }, { by: 'bass', heat: 0.4, comp: ['1---..111--11---'], gain: 0.75 }, { by: 'lead', heat: 0.72, gain: 0.5, line: ['', '', 'c5:8 f5', '/g5:8 ~b5', '', '', 'f5:8 d5', '/eb5:8 ~g5'] },
        ],
      },
      // Subject, answer, subject, amplifier.
      fugue: {
        bars: 8, chords: ['Cm:14 G:2', 'Cm:2 G7:6 Cm:8', 'Gm:8 D7:4 Gm:2 D7:2', 'Gm:2 D7:6 Gm:4 G7:4', 'Cm:8 G7:4 Cm:2 G7:2', 'Cm:2 G7:6 Cm:8', 'Cm:8 G7:4 Cm:4', 'Cm:4 G7:4 Cm:4 G7:4'],
        drums: [[0, {}], [0.32, { hat: 'x...x...x...x...', kick: 'x.......x.......' }], [0.55, { kick: 'X.....x.X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' }], [0.82, { kick: 'X.X.X.X.X.X.X.X.', snare: '....X.......X.xx', hat_open: 'x...x...x...x...' }]],
        parts: [
          { by: 'harpsi', gain: 1.3, line: ['c5:4 g5:2 ab5 g5 f5 eb5 d5', 'eb5:2 d5 c5 b4 c5:4 eb5:2 g5', '.:2 bb5 a5 g5 f#5:4 g5:2 c6', 'd6:2 c6 bb5 a5 bb5:4 b5', 'c6:4 . d6 c6:2 b5', 'c6:4 .:12', '.:2 eb6 d6 c6 b5:4 c6:2 g5', 'g5:2 f5 eb5 d5 eb5 g5 f5 d5'] },
          { by: 'strings', gain: 0.85, line: ['', '', 'g4:4 d5:2 eb5 d5 c5 bb4 a4', 'bb4:2 a4 g4 f#4 g4:4 .', '.:2 eb5 d5 c5 b4:4 c5:2 f5', 'g5:2 f5 eb5 d5 eb5:8', '=:8 d5:4 eb5', 'c5:4 b4 c5 b4'] },
          { by: 'pipes', gain: 0.8, line: ['', '', '', '', 'c4:4 g4:2 ab4 g4 f4 eb4 d4', 'eb4:2 d4 c4 b3 c4:4 .', 'c4:4 g4:2 ab4 g4 f4 eb4:4', 'eb4:2 d4 c4 b3 c4:4 d4'] },
          { by: ['gtr', 'bass'], gain: 0.7, riff: ['', '', '', '', '', '', '0o--0m0m7o--8o--7o--5o--3o--2o--', '3o--2o--0m0m7m7m0o----..7m7m7m7m'] }, { by: 'tuba', heat: 0.2, gain: 0.6, line: ['', '', '', '', '', '', 'c3:8 g2', 'c3:4 g2 c3 g2'] },
          { by: 'gtr', heat: 0.6, gain: 0.5, comp: ['x---mmmmx---mm..', 'x-mmmmmmx---....', 'x---mmmmx---mm..', 'x-mmmmmmx---x---', 'x---mmmmx---mm..', 'x-mmmmmmx---mmmm', '', ''] }, { by: 'bass', heat: 0.45, gain: 0.75, comp: ['1---1.1.1---1.1.', '1.1.1.1.1---....', '1---1.1.1---1.1.', '1.1.1.1.1---1---', '1---1.1.1---1.1.', '1.1.1.1.1---1.1.', '', ''] },
        ],
      },
      // Please do not lean on the exhibits.
      vandals: {
        bars: 8, level: 0.88, chords: ['Cm', 'Cm', 'Ab', 'G', 'Cm', 'Cm', 'Fm', 'G7'],
        drums: [[0, { kick: 'X......xX.......', snare: '........X.......', hat_open: 'x...x...x...x...' }], [0.45, { kick: 'X..x...xX..x....', snare: '....X.......X...', hat_open: 'x...x...x...x...' }], [0.65, { kick: 'X.xxX..xX.xxX..x', snare: '....X.......X..o', hat_open: 'x...x...x...x...' }], [0.85, { kick: 'XxXxXxXxXxXxXxXx', snare: '..X...X...X...X.', hat_open: 'x...x...x...x...', crash: 'x...............' }]],
        parts: [
          { by: ['gtr', 'bass'], gain: 0.7, riff: ['0o------..0m0o--..0m3o--..2o3o--', '0o------..0m0o--..0m6o----..5o--', '8o------..8m8o--..8m7o--..5o3o--', '7o------..7m7o----..bo------....', '0o------..0m0o--..0m3o--..2o3o--', '0o------..0m0o--..0m6o----..5o--', '5o------..5m5o--..5m8o--..7o5o--', '7o--7m7m7o--7m7m7o--8o--bo--....'] },
          { by: 'pipes', gain: 0.75, line: ['g4+c5:8 g4+eb5', '=:8 .', 'ab4+eb5:8 ab4+c5', 'g4+d5:12 .:4', 'g4+c5:8 g4+eb5', '=:4 c5+g5:8 .:4', 'c5+ab5:8 c5+f5', 'b4+g5:8 b4+d5:4 .'] },
          { by: 'harpsi', gain: 0.55, line: ['', '.:8 c6:1 b5 c6 g5 eb5 d5 c5:2', '', '.:12 b4:1 d5 f5 g5', '', '.:12 g5:1 f5 eb5 d5', '', ''] }, { by: 'strings', heat: 0.4, gain: 0.5, line: ['eb5:1 d5 eb5 c5 .:4 eb5:1 d5 eb5 g5 .:4', '', 'eb5:1 d5 eb5 c5 .:4 ab5:1 g5 ab5 eb5 .:4', '', 'eb5:1 d5 eb5 c5 .:4 eb5:1 d5 eb5 g5 .:4', '', 'ab5:1 g5 ab5 f5 .:4 c5:1 b4 c5 ab4 .:4', ''] },
          { by: 'lead', heat: 0.7, gain: 0.65, line: ['', '.:4 /g5:4 ~eb5:2 d5 c5:4', '', '/d5:4 g5 ~b5:8', '', '.:4 /c6:4 ~bb5:2 g5 eb5:4', '/ab5:8 f5', '/g5:4 b5 ~d6:8'] },
        ],
      },
      // The nice room, with the ladies made of marble.
      gallery: {
        key: ['eb', 'major'], bars: 8, chords: ['Eb', 'Bb/D', 'Cm', 'Gm/Bb', 'Ab', 'Eb/G', 'Fm', 'G7'],
        drums: [[0, {}], [0.32, { bdrum: 'x.......o.......', tamb: '....o.......o...' }], [0.55, { kick: 'X.....x...x.....', snare: '........X.......', hat: 'x...x...x...x...' }], [0.82, { kick: 'X..x..x.X..x..x.', snare: '....X.......X..o', hat_open: 'x...x...x...x...' }]],
        parts: [
          { by: 'strings', line: ['eb5:8 g5:4 f5:2 eb5', 'd5:12 .:4', 'c5:8 eb5:4 d5:2 c5', 'bb4:12 .:4', 'ab4:4 c5 ab5:8', 'g5:6 f5:2 eb5:8', 'ab5:6 g5:2 f5:8', 'g5:8 f5:4 d5'] }, { by: 'harpsi', gain: 0.6, comp: ['1.5.8...5.8.....', '1.5.8.5...8.5...'], near: 'g4' },
          { by: 'tuba', gain: 0.65, comp: ['1-------..1-v---', '1-----------....'] }, { by: 'pipes', heat: 0.25, gain: 0.45, near: 'c5', comp: ['x---------------'] }, { by: 'gtr', heat: 0.5, gain: 0.6, comp: ['x-------x---x---', 'x-------..mmmmmm'] }, { by: 'bass', heat: 0.45, gain: 0.75, comp: ['1-----1-1---1---'] },
          { by: 'lead', heat: 0.72, gain: 0.55, line: ['', '.:4 /d5:4 f5 bb5', '', '.:4 /bb4:4 d5 g5', '', '.:8 bb5:4 g5', '', '/b5:8 ~d6:4 b5'] },
        ],
      },
    },
  },
};
