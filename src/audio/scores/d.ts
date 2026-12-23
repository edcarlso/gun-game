/** Mayan ruins, the Great Wall, Last Chance Fair. How to write one: ../score.ts */
import type { Score } from '../score';

// Tunes that come back in other hands.
/** First point. Two people at one marimba: thirds, and a roll where anybody else would hold the note. */
const POINT = ['c5+e5:3 e5+a5 a5+c6:2 g5+b5:3 e5+a5 d5+g5:2', 'c5+a5:1 c5+a5 c5+a5 c5+a5 c5+a5 c5+a5 c5+a5:2 .:8', 'd5+f#5:3 f#5+a5 a5+d6:2 a5+c6:3 g5+b5 f#5+a5:2', 'd5+f#5:1 d5+f#5 d5+f#5 d5+f#5 d5+f#5 d5+f#5 d5+f#5:2 .:8', 'c5+e5:3 e5+g5 g5+c6:2 g5+b5:3 e5+g5 c5+e5:2', 'b4+d5:3 d5+g5 g5+b5:2 f#5+a5:3 d5+g5 b4+d5:2', 'd5+f#5:3 c5+e5 a4+d5:2 d5+f#5:3 f#5+a5 a5+c6:2', 'c5+a5:1 c5+a5 c5+a5 c5+a5 c5+a5 c5+a5 c5+a5:2 .:4 c5+e5:2 e5+g5'];
/** The top voice of it, for people with amplifiers. */
const POINT_LOUD = ['e5:3 a5 c6:2 b5:3 a5 g5:2', 'a5:8 .', 'f#5:3 a5 d6:2 c6:3 b5 a5:2', 'f#5:8 .', 'e5:3 g5 c6:2 b5:3 g5 e5:2', 'd5:3 g5 b5:2 a5:3 g5 d5:2', 'f#5:3 e5 d5:2 f#5:3 a5 c6:2', 'a5:8 .:4 e5:2 g5'];
/** What was under the concrete. */
const TEMPLE = ['e5:6 a5:2 c6:8', 'b5:6 a5:2 g5:8', 'f#5:6 a5:2 d6:8', 'c6:3 b5 a5:2 a5:8', 'e5:6 a5:2 c6:6 d6:2', 'd6:6 b5:2 g5:8', 'a5:6 f#5:2 e5:4 f#5', 'a5:12 .:4'];
const CLIMB = ['g5:3 e5:1 g5:4 c6:6 .:2', 'a5:3 g5:1 e5:4 a5:6 .:2', 'f5:3 a5:1 c6:4 d6:4 c6', 'b5:4 a5:2 b5 g5:6 .:2', 'g5:3 e5:1 g5:4 c6:4 g5', 'd6:3 c6:1 a5:4 e5:6 .:2', 'f5:4 a5 g5:2 b5 d6:4', 'c6:12 .:4'];
/** Round and round, with one leg shorter than the other. */
const GATE = ['eb5:4 g5 bb5', 'c6:4 bb5:2 a5 bb5:4', 'd5:4 f5 ab5', 'bb5:4 ab5:2 g5 ab5:4', 'd5:4 f5 ab5', 'c6:4 bb5:2 a5 bb5:4', 'g5:4 bb5 eb6', 'eb6:2 d6 c6 bb5 ab5 f5', 'c6:8 ab5:4', 'a5:4 c6 eb6', 'bb5:4 eb6 g5', 'bb5:4 g5 e5', 'a5:2 c6 a5 f5 eb5 f5', 'd5:2 f5 ab5 bb5 c6 d6', 'eb6:3 bb5 g5 eb5', 'eb5:4! .:8'];
/** Mind the other cars. Do not mind the other cars. */
const BUMPERS = ['0o----0m0o--7o--5o--3o--', '0o----0m0o--ao--7o--5o--', '0o----0m0o--7o--5o--3o--', '3o--4o--..0m0o----------', '5o----5m5o--co--ao--8o--', '5o----5m5o--ao--8o--5o--', '0o----0m0o--7o--5o--3o--', '7o--7m..6o--5o--3o--..0m'];

export const D: Record<string, Score> = {
  // Marimba against a rock band, best of five. A dorian, 3+3+2 on top of a straight four. Nobody pretends the tune is old: it was written for the gift shop.
  mayan_ruins: {
    key: ['a', 'dorian'], bpm: 108, swing: 0.06, level: 0.94, kick: 0.12, crash: 0.45, echo: [3, 0.35, 0.35], run: { tempo: 1.24, heat: 0.4, order: ['stairs', 'clearing', 'comb', 'court', 'clearing', 'stairs', 'comb'] }, order: ['clearing', 'court', 'clearing', 'stairs', 'comb'],
    fills: [[0, [{ conga_hi: '........x..x.xx.', conga_lo: '..........x...X.' }, { block: '........x..x..x.', conga_lo: '........x.....xx' }]], [0.45, [{ tom_hi: '........X..X....', tom_lo: '..............X.', snare: '...........x..XX', kick: '........x..x..x.' }, { snare: '........XxxXxxXx', kick: '........x..x..x.' }]]],
    heat: [[0.85, { crash: 'x...............', block: 'x..x..x.x..x..x.' }]],
    sections: {
      // Marimba and a flute. Pleasant. Somebody has parked a helicopter in it.
      clearing: { bars: 8, chords: ['Am', 'Am', 'D', 'D', 'C', 'G', 'D', 'Am'], drums: [[0, { conga_lo: 'X.....x...X.....', conga_hi: '...x..x.....x.x.', shaker: 'x.o.x.o.x.o.x.o.' }], [0.4, { kick: 'X..x..x.X.......', snare: '....X.......X..o', conga_hi: '..xx..x...x.x.x.', shaker: 'xoxoxoxoxoxoxoxo' }], [0.7, { kick: 'X..X..X.X..X..X.', snare: '....X..o....X.xx', tom_lo: '..x...x...x.....', hat_open: 'x...x...x...x...' }]], parts: [
        { by: 'xylo', line: POINT, gain: 1 }, { by: 'flute', wet: true, gain: 0.7, line: ['', '.:8 c6:2 b5 a5:4', '', '.:8 a5:2 b5 d6:4', '', '', '', '.:8 /e6:6 .:2'] }, { by: 'brass', heat: 0.6, line: POINT_LOUD, up: -12, gain: 0.8 },
        { by: 'vibes', heat: [0, 0.6], near: 'c5', gain: 0.4, comp: ['x-----x-........', '........x-----x-'] }, { by: 'bass', gain: 0.75, comp: ['1.....5.8...5...', '1.....5.1..5..8.'] }, { by: 'gtr', heat: 0.4, gain: 0.45, comp: ['x--x--x-m.m.m.m.', 'x--x--x-..x-m.m.'] } ] },
      // Two walls, one ball. The rally gets shorter until somebody misses, and then it rolls away.
      court: { bars: 8, chords: ['Am', 'G', 'Am', 'G', 'C', 'G', 'D', 'E'], drums: [[0, { conga_lo: 'X.......X.......', block: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.' }], [0.4, { kick: 'X...X...X...X...', conga_hi: '..xx..x...xx..x.', snare: '....x.......x...' }], [0.7, { kick: 'X.x.X...X.x.X...', snare: '....X..o....X.ox', tom_hi: '..x...x...x...x.', hat_open: 'x...x...x...x...' }]], parts: [
        { by: 'xylo', pan: -0.6, gain: 1, line: ['a5:2 a5:1 c6 e6:4 .:8', 'g5:2 g5:1 b5 d6:4 .:8', 'a5:2 c6 .:4 e6:2 c6 .:4', 'b5:2 d6 .:4 g5:2 b5 .:4', 'c6:2 . e6 . g5 . c6 .', 'b5:2 . d6 . g5 . b5 .', 'f#5:1 . a5 . d6 . a5 . f#5 . a5 . d6 . c6 .', 'g#5+e6:3! .:3 e5:2 .:1 e5 . e5 . e5 e5 .'] },
        { by: 'vibes', pan: 0.6, gain: 0.8, line: ['.:8 a4:2 a4:1 c5 e5:4', '.:8 g4:2 g4:1 b4 d5:4', '.:4 a4:2 c5 .:4 e5:2 a4', '.:4 g4:2 b4 .:4 d5:2 g4', '.:2 g4 . c5 . e5 . g4', '.:2 d5 . b4 . g4 . d5', '.:1 d5 . f#5 . a5 . f#5 . d5 . f#5 . a5 . f#5', ''] },
        { by: 'bass', gain: 0.75, comp: ['1..1..5.1...5...', '1..1..5.1...5...', '1..1..5.1...5...', '1..1..5.1...5...', '1..1..5.1...5...', '1..1..5.1...5...', '1.1.1.1.1.1.1.1.', '1--.............'] }, { by: 'gtr', heat: 0.4, gain: 0.45, comp: ['m.mmm.mmm.mmx---', 'm.mmm.mmm.mmx---', 'm.mmm.mmm.mmx---', 'm.mmm.mmm.mmx---', 'm.mmm.mmm.mmx---', 'm.mmm.mmm.mmx---', 'mmmmmmmmmmmmmmmm', 'x--.............'] } ] },
      // Each bar is one step. There are eight here and thirty outside.
      stairs: { bars: 8, chords: ['Am', 'Bm', 'C', 'D', 'Em', 'D/F#', 'G', 'E7'], drums: [[0, { conga_lo: 'X...x...X...x...', conga_hi: '..x...x...x...x.', shaker: 'x.x.x.x.x.x.x.x.' }], [0.4, { kick: 'X...X...X...X...', snare: '....X.......X...', tom_lo: 'x..x..x...x.....' }], [0.7, { kick: 'X.X.X.X.X.X.X.X.', snare: '....X.......X.xx', tom_hi: '...x..x....x..x.', hat_open: 'x...x...x...x...' }]], parts: [
        { by: 'xylo', gain: 1, line: ['a4:2 b4 c5 a4 e5:4 c5', 'b4:2 c5 d5 b4 f#5:4 d5', 'c5:2 d5 e5 c5 g5:4 e5', 'd5:2 e5 f#5 d5 a5:4 f#5', 'e5:2 f#5 g5 e5 b5:4 g5', 'f#5:2 g5 a5 f#5 d6:4 a5', 'g5:2 a5 b5 g5 d6:4 b5', 'g#5:2 b5 d6 b5 e6:4! .'] },
        { by: 'tpt', heat: 0.6, gain: 0.7, line: ['c5:8 e5', 'd5:8 f#5', 'e5:8 g5', 'f#5:8 a5', 'g5:8 b5', 'a5:8 d6', 'b5:8 d6', 'g#5:4 b5 d6:8'] }, { by: 'brass', heat: 0.4, gain: 0.6, near: 'e4', comp: ['X-----..X-X-....', 'X-----..X-X-X---'] }, { by: 'vibes', heat: [0, 0.4], near: 'c5', gain: 0.4, comp: ['x-------x-------'] },
        { by: 'bass', gain: 0.75, comp: ['1.1.1.1.1.1.5.5.'] }, { by: 'gtr', heat: 0.4, gain: 0.45, comp: ['m.m.x---m.m.x---', 'm.m.x---m.mmx---'] } ] },
      // The top comes off. It is the same height it always was.
      comb: { bars: 8, chords: ['Am', 'G', 'D', 'Am', 'Am', 'G', 'D', 'Am'], level: 1.05, drums: [[0, { conga_lo: 'X.....x...x.....', tom_lo: 'x...............', shaker: 'x.o.x.o.x.o.x.o.' }], [0.4, { kick: 'X.....x...X.....', snare: '........X.......', tom_lo: 'x..x..x.....x.x.', hat_open: 'x...x...x...x...' }], [0.7, { kick: 'X.xx..x.X.xx..x.', snare: '....X..o....X.xx', tom_lo: 'x..x..x...x.....', hat_open: 'x...x...x...x...' }]], parts: [
        { by: 'flute', heat: [0, 0.4], wet: true, gain: 0.85, line: TEMPLE }, { by: 'brass', heat: 0.4, gain: 0.85, up: -12, line: TEMPLE }, { by: 'tpt', heat: 0.6, gain: 0.75, line: TEMPLE },
        { by: 'xylo', gain: 0.7, near: 'a4', comp: ['x..x..x.x..x..x.'] }, { by: 'bass', gain: 0.75, comp: ['1..1..1...1.5...'] }, { by: 'gtr', heat: 0.4, gain: 0.45, comp: ['x-----x---x-----', 'x-----x---x-m.m.'] } ] },
    },
  },
  // Somebody calls, the next tower answers, a third one repeats it a long way off. Between towers there is a hill, and between hills there is another one.
  great_wall: {
    key: ['c', 'major'], bpm: 138, level: 0.91, kick: 0.13, crash: 0.45, echo: [3, 0.35, 0.4], run: { tempo: 1.12, heat: 0.4, order: ['climb', 'gallop', 'ridge', 'relay', 'gallop', 'ridge'] }, order: ['climb', 'relay', 'climb', 'ridge', 'watch', 'gallop', 'relay'],
    fills: [[0, [{ bdrum: '........X...X.X.' }, { tom_lo: '........x..x..x.', block: '............x.x.' }]], [0.45, [{ tom_hi: '........XxXx....', tom_lo: '............XxXx', kick: '........x...x...' }, { snare: '........XxxXxxXx', bdrum: '........X.....X.' }]]],
    heat: [[0.85, { crash: 'x...............', bdrum: 'X.......X.......' }]],
    sections: {
      // Up the steps. Everybody can hum it by the second landing.
      climb: { bars: 8, chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F G', 'C'], drums: [[0, { bdrum: 'X.......x.......', block: '....x.......x.x.', shaker: 'x.o.x.o.x.o.x.o.' }], [0.4, { kick: 'X.....x.X.......', snare: '....X.......X..o', tamb: 'x.x.x.x.x.x.x.x.', bdrum: 'X.......X.......' }], [0.7, { kick: 'X..xX...X..xX...', snare: '....X..o....X.xx', hat_open: 'x...x...x...x...', tom_lo: '..x.........x...' }]], parts: [
        { by: 'flute', heat: [0, 0.5], line: CLIMB, gain: 0.85 }, { by: 'tpt', heat: 0.5, line: CLIMB, gain: 0.85 }, { by: 'twang', heat: 0.5, up: -12, line: CLIMB, gain: 0.6, pan: -0.4 },
        { by: 'pizz', gain: 0.6, near: 'e4', comp: ['x...o.x...o.x...', 'x...o.x...x.o.x.'] }, { by: 'bass', gain: 0.75, comp: ['1.....1.5.......', '1.....1.5...8...'] }, { by: 'gtr', heat: 0.4, gain: 0.42, comp: ['x---..mmx---..mm', 'x---..mmx---mmmm'] } ] },
      // The level in eight bars: a call goes out, the next tower picks it up, the one after that is further away.
      relay: { bars: 8, chords: ['C', 'C', 'Am', 'Am', 'F', 'F', 'G', 'G'], drums: [[0, { bdrum: 'X...............', tom_lo: '........x.......', shaker: 'x.o.x.o.x.o.x.o.' }], [0.4, { kick: 'X...X...X...X...', field: 'X.ooX.ooX.ooX.xx' }], [0.7, { kick: 'X.x.X.x.X.x.X.x.', snare: '....X.......X.xx', hat_open: '..x...x...x...x.' }]], parts: [
        { by: 'tpt', gain: 0.9, line: ['g5:2 g5:1 g5 c6:6 .:6', '', 'e5:2 e5:1 e5 a5:6 .:6', '', 'a5:2 a5:1 a5 c6:6 .:6', '', 'b5:2 b5:1 b5 d6:6 .:6', 'g5:2 g5:1 g5 b5:4 d6 .'] },
        { by: 'brass', gain: 0.65, line: ['.:10 g4:2 g4:1 g4 c5:2', '~c5:8 .', '.:10 e4:2 e4:1 e4 a4:2', '~a4:8 .', '.:10 a4:2 a4:1 a4 c5:2', '~c5:8 .', '.:10 b4:2 b4:1 b4 d5:2', '~d5:8 .'] },
        { by: 'flute', wet: true, gain: 0.4, line: ['', '.:4 g5:2 g5:1 g5 c6:4 .', '', '.:4 a5:2 a5:1 a5 e6:4 .', '', '.:4 a5:2 a5:1 a5 c6:4 .', '', ''] },
        { by: 'twang', heat: 0.7, gain: 0.8, up: -12, line: ['g5:2 g5:1 g5 c6:6 .:6', '', 'e5:2 e5:1 e5 a5:6 .:6', '', 'a5:2 a5:1 a5 c6:6 .:6', '', 'b5:2 b5:1 b5 d6:6 .:6', 'g5:2 g5:1 g5 b5:4 d6 .'] }, { by: 'pizz', gain: 0.5, near: 'e4', comp: ['x.....x.....x...'] }, { by: 'bass', gain: 0.75, comp: ['1...1...1...1...'] }, { by: 'gtr', heat: 0.4, gain: 0.42, comp: ['x---m.m.x---m.m.'] } ] },
      // The view.
      ridge: { bars: 8, key: ['a', 'minor'], chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E7'], drums: [[0, { bdrum: 'X.....x.X.......', hat: 'x...x...x...x...' }], [0.4, { kick: 'X.....x.X..x....', snare: '....X.......X...', hat: 'x...x...x...x...' }], [0.7, { kick: 'X.xxX...X.xxX...', snare: '....X..o....X.xx', hat_open: 'x...x...x...x...' }]], parts: [
        { by: 'strings', gain: 0.85, up: -12, line: ['e5:8 a5', 'c6:6 a5:2 f5:8', 'g5:8 c6:4 e6', 'd6:6 b5:2 g5:8', 'e6:8 c6:4 a5', 'f5:4 a5 c6:8', 'd6:8 b5:4 g5', 'g#5:4 b5 e6:8'] },
        { by: 'pizz', gain: 0.5, near: 'e4', comp: ['x.x.x.x.x.x.x.x.'] }, { by: 'brass', heat: 0.4, gain: 0.5, near: 'e4', comp: ['x-------x---....'] }, { by: 'bass', gain: 0.75, comp: ['1..11...1..15...'] }, { by: 'gtr', heat: 0.4, gain: 0.42, comp: ['x-----mmx-----mm'] } ] },
      // Nobody else about. One drum a bar.
      watch: { bars: 8, chords: ['Am', 'Am', 'F', 'F', 'C', 'C', 'G', 'G'], drums: [[0, { bdrum: 'X...............' }], [0.4, { bdrum: 'X.......X.......', tom_lo: '....x.......x.x.', kick: 'X.......X.......' }], [0.7, { bdrum: 'X...X...X...X...', kick: 'X...X...X...X...', tom_lo: '..xx..xx..xx..xx', snare: '............X.xx' }]], parts: [
        { by: 'flute', wet: true, gain: 0.7, line: ['e5:12 .:4', 'a5:6 g5:2 e5:8', 'c5:12 .:4', 'f5:6 e5:2 c5:8', 'g5:12 .:4', 'c6:6 a5:2 g5:8', 'd5:12 .:4', 'g5:4 a5 b5 d6'] },
        { by: 'pizz', gain: 0.45, near: 'e4', comp: ['x.......x.......'] }, { by: 'bass', gain: 0.7, comp: ['1-------5---....'] }, { by: 'gtr', heat: 0.5, gain: 0.5, comp: ['x-------x---mmmm'] } ] },
      gallop: { bars: 8, chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'], drums: [[0, { bdrum: 'X...X...X...X...', block: 'x.xxx.xxx.xxx.xx' }], [0.4, { kick: 'X.......X...x...', snare: '..xx..xo..xxX.xo', tamb: 'x...x...x...x...' }], [0.7, { kick: 'X.xxX.xxX.xxX.xx', snare: '....X.......X.xx', hat_open: 'x...x...x...x...' }]], parts: [
        { by: 'twang', gain: 0.85, line: ['c5:2 c5:1 c5 a4:2 c5 f5:6 .:2', 'd5:2 d5:1 d5 b4:2 d5 g5:6 .:2', 'e5:2 e5:1 e5 b4:2 e5 g5:4 e5', 'a5:3 g5:1 e5:4 c5:6 .:2', 'f5:2 f5:1 f5 c5:2 f5 a5:6 .:2', 'g5:3 a5:1 g5:4 d5:4 g5', 'e5:4 g5 e5:8', 'g5:2 g5:1 g5 e5:2 g5 c5:4 .'] },
        { by: 'brass', heat: 0.7, gain: 0.55, near: 'e4', comp: ['X--.X--.X--.X---', 'X--.X--.X--.X-X.'] }, { by: 'tpt', heat: 0.5, gain: 0.7, line: ['.:12 a5:4', '.:12 b5:4', '.:12 b5:4', '.:12 c6:4', '.:12 c6:4', '.:12 d6:4', '', ''] },
        { by: 'pizz', gain: 0.5, near: 'e4', comp: ['x.xxx.xxx.xxx.xx'] }, { by: 'bass', gain: 0.75, comp: ['1.111.111.111.11'] }, { by: 'gtr', heat: 0.4, gain: 0.42, comp: ['m.mmm.mmx---m.mm'] } ] },
    },
    },
  // A band organ, a glockenspiel and a waltz that leans. Eb until the lift hill; whatever goes over the top comes down a semitone higher.
  amusement_park: {
    key: ['eb', 'major'], beats: 3, bpm: 168, level: 0.79, kick: 0.1, crash: 0.45, run: { tempo: 1.12, heat: 0.4, order: ['gallop', 'dodgems', 'gate', 'lift', 'top', 'gallop', 'wheel', 'dodgems'] }, order: ['gate', 'dodgems', 'gate', 'wheel', 'lift', 'top', 'gallop'],
    fills: [[0, [{ snare: '....x.xoX.x.', bdrum: '....x.......' }, { block: '....x.x.xxx.', bdrum: '....x...x...' }]], [0.45, [{ snare: '....XxXxXXXX', kick: '....x.x.x.x.' }, { snare: '....XX......', tom_hi: '......XXX...', tom_lo: '.........XXX', kick: '....x..x..x.' }]]],
    heat: [[0.85, { crash: 'x...........', cowbell: 'x...x...x...' }]],
    sections: {
      // One, two, three. One, two, three. The horse on the outside is bolted on with one bolt.
      gate: { bars: 16, chords: ['Eb', 'Eb', 'Bb7', 'Bb7', 'Bb7', 'Bb7', 'Eb', 'Eb', 'Ab', 'Adim7', 'Eb/Bb', 'C7', 'F7', 'Bb7', 'Eb', 'Eb'], drums: [[0, { bdrum: 'X...........', snare: '....o...o...' }], [0.4, { kick: 'X.....x.....', snare: '....X...X..o', bdrum: 'X...........', tamb: '....x...x...' }], [0.7, { kick: 'X..x..X..x..', snare: '....X...X.xx', hat_open: 'x...x...x...' }]], parts: [
        { by: 'pipes', line: GATE, gain: 0.9 }, { by: 'glock', on: [2, 2], line: GATE, gain: 0.45, pan: 0.35 }, { by: 'organ', heat: 0.6, line: GATE, up: -12, gain: 0.8 },
        { by: 'tuba', near: 'd#2', gain: 0.85, comp: ['1---........', 'v---........'] }, { by: 'pizz', near: 'g4', gain: 0.6, comp: ['....x...x...'] }, { by: 'gtr', heat: 0.4, near: 'd3', gain: 0.46, comp: ['x---x-..x-..', 'x-..x-..x-..'] } ] },
      // Six cars, one rule, no survivors among the paintwork.
      dodgems: { bars: 8, key: ['c', 'blues'], chords: ['C7', 'C7', 'C7', 'C7', 'F7', 'F7', 'C7', 'G7'], drums: [[0, { kick: 'X.....X.....', cowbell: 'x...x...x...', block: '........x...' }], [0.4, { kick: 'X..x..X.....', snare: '....X...X...', cowbell: 'x...x...x...', block: '...x.......x' }], [0.7, { kick: 'X.xX.xX.xX.x', snare: '....X...X.xx', hat_open: 'x...x...x...', block: '...x.......x' }]], parts: [
        { by: 'bass', gain: 0.8, riff: BUMPERS }, { by: 'twang', heat: [0, 0.4], gain: 0.6, riff: BUMPERS }, { by: 'gtr', heat: 0.4, gain: 0.62, riff: BUMPERS },
        { by: 'pipes', pan: -0.5, gain: 0.8, line: ["c5+g5:2' .:10", '', "eb5+g5:2' .:10", '.:8 g5:2 bb5', '/c6:6 a5:2 f5 eb5', 'f5:8 .:4', "c5+g5:2' .:10", 'd5:2 f5 g5 f5 d5 b4'] }, { by: 'glock', pan: 0.5, gain: 0.5, line: ['', "g5+c6:2' .:10", '', '', '', '.:8 c6:2 eb6', "bb5+eb6:2' .:10", ''] } ] },
      // It stops at the top. It always stops at the top.
      wheel: { bars: 8, chords: ['Ab', 'Bb7', 'Gm7', 'Cm', 'Fm7', 'Bb7', 'Eb', 'Bb7'], drums: [[0, { bdrum: 'x...........', tamb: '........o...' }], [0.4, { kick: 'X.......x...', snare: '......X.....', hat_open: 'x..x..x..x..' }], [0.7, { kick: 'X..x..X..x..', snare: '......X...xx', hat_open: 'x..x..x..x..', tom_lo: '..x..x......' }]], parts: [
        { by: 'strings', gain: 0.95, line: ['c5:8 ab4:4', 'd5:12', 'bb4:8 g4:4', 'c5:12', 'ab4:8 c5:4', 'd5:8 f5:4', 'g5:12', '~f5:6 ~d5'] }, { by: 'glock', gain: 0.45, pan: 0.35, near: 'g#5', comp: ['1.3.5.8.5.3.'] },
        { by: 'tuba', heat: [0, 0.4], near: 'd#2', gain: 0.75, comp: ['1-------....'] }, { by: 'bass', heat: 0.4, gain: 0.75, comp: ['1..1..5..1..'] }, { by: 'organ', heat: 0.6, up: -12, gain: 0.7, line: ['.:6 eb5:2 ab5 c6', 'd6:6 bb5', '.:6 d5:2 g5 bb5', 'c6:6 g5', '.:6 c5:2 f5 ab5', 'bb5:6 f5', '.:6 eb5:2 g5 bb5', 'ab5:6 bb5'] }, { by: 'gtr', heat: 0.4, near: 'd3', gain: 0.46, comp: ['x-----------', 'x-----x-----'] } ] },
      // Keep your arms, legs and belongings.
      lift: { bars: 6, key: ['c', 'minor'], chords: ['Cm', 'Ddim', 'Eb', 'Fm', 'G7', 'Bb7'], drums: [[0, { block: 'XoxoxoXoxoxo' }], [0.4, { kick: 'X...X...X...', block: 'XoxoxoXoxoxo' }], [0.7, { kick: 'X.X.X.X.X.X.', snare: 'o.o.o.x.x.xx', block: 'XoxoxoXoxoxo' }]], parts: [
        { by: 'pipes', gain: 0.85, line: ['c5:2 eb5 g5 eb5 g5 eb5', 'd5:2 f5 ab5 f5 ab5 f5', 'eb5:2 g5 bb5 g5 bb5 g5', 'f5:2 ab5 c6 ab5 c6 ab5', 'g5:2 b5 d6 b5 d6 b5', 'ab5:2 bb5 d6 bb5 d6 eb6'] }, { by: 'tuba', near: 'd#2', gain: 0.85, comp: ['1---1---1---'] }, { by: 'gtr', heat: 0.4, near: 'd3', gain: 0.46, comp: ['m.m.m.m.m.m.', 'm.m.m.m.m.m.', 'm.m.m.m.m.m.', 'm.m.m.m.m.m.', 'mmmmmmmmmmmm', 'mmmmmmmmmmmm'] } ] },
      // There is a good view of the car park.
      top: { bars: 2, key: ['e', 'major'], chords: ['B7', 'B7'], parts: [{ by: 'glock', gain: 0.75, line: ['b5:12', '.:4 d#6:2 b5 a5 f#5'] }] },
      gallop: { bars: 16, key: ['e', 'major'], chords: ['E', 'E', 'B7', 'B7', 'B7', 'B7', 'E', 'E', 'A', 'A#dim7', 'E/B', 'C#7', 'F#7', 'B7', 'E', 'E'], drums: [[0, { bdrum: 'X.....x.....', snare: '..o.o...o.o.', block: '....x...x...' }], [0.4, { kick: 'X..xX..xX..x', snare: '..X...X...X.', tamb: 'x...x...x...' }], [0.7, { kick: 'XxXxXxXxXxXx', snare: '..X...X...Xx', hat_open: 'x...x...x...' }]], parts: [
        { by: 'glock', gain: 0.6, up: 1, line: GATE, pan: 0.35 }, { by: 'pipes', heat: [0, 0.4], up: -11, line: GATE, gain: 0.9 }, { by: 'organ', heat: 0.4, up: -11, line: GATE, gain: 0.75 },
        { by: 'tuba', heat: [0, 0.4], near: 'd#2', gain: 0.85, comp: ['1---1---5---'] }, { by: 'bass', heat: 0.4, gain: 0.75, comp: ['1.1.1.1.5.1.'] }, { by: 'pizz', heat: [0, 0.7], near: 'g4', gain: 0.6, comp: ['..x...x...x.'] }, { by: 'gtr', heat: 0.4, near: 'd3', gain: 0.46, comp: ['x-mmx-mmx-mm'] } ] },
    },
  },
};
