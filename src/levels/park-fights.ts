import type { BotId } from '../core/catalog';
import type { Arrival, InvasionDef, LevelBuilder, Wave, WaveGroup } from '../core/types';
import { Site, STICK } from './invasion-kit';
import { at, byHand, g as fun, Growth, wave } from './outbreak-kit';
import { fair } from '../props/venues/park-kit';
import type { Surf } from '../core/sculpt';
import * as THREE from 'three';

const bot = (kind: string, count: number, delay = 0, gap = 1.1, at?: number): WaveGroup => ({ bot: `bot_${kind}` as BotId, count, delay, gap, at });
const way = (how: 'pod' | 'beam' | 'walk') => (x: number, z: number, y = 0): Arrival => ({ p: [x, y, z], how }), pod = way('pod'), beam = way('beam'), walk = way('walk');
/** Whatever still turns, turns twice as fast for a while. */
const surge = (b: LevelBuilder, secs: number) => { fair(b).surge = b.time + secs; b.audio.play('bell', { gain: 0.7, pitch: 1.3 }); };

/** Act two: they have been waiting their turn, correctly, which is the most unsettling thing they have done so far. The rides do not care who is in the way. */
export const INVASION: InvasionDef = {
  hello: 'They have been standing in line since noon.',
  waves: [
    wave('FAST PASS', 'They paid extra.', bot('claw', 5, 0, 1.1), bot('laser', 3, 5, 1.6), bot('claw', 3, 10)),
    wave('HEIGHT RESTRICTION', 'They meet it.', bot('saw', 6, 0, 1.3), bot('laser', 2, 6, 1.6), bot('claw', 3, 11)),
    wave('DODGEMS', 'You are the other car.', bot('roller', 6, 0, 1.8), bot('shield', 1, 6), bot('claw', 4, 10, 1.1, 6)),
    wave('GROUP BOOKING', 'One of them has a clipboard.', bot('claw', 5, 0, 1.1), bot('shield', 2, 4, 4), bot('laser', 3, 7, 1.8, 6), bot('saw', 4, 14, 1.4)),
    { ...wave('BIG KEVIN', 'He would like to go on everything.', bot('boss_fat', 1, 2.6, 1, 0), bot('claw', 4, 14, 5, 6), bot('roller', 3, 28, 3), bot('laser', 2, 42, 3)), boss: true } satisfies Wave,
  ],
  arrivals: [beam(0, -11.4), beam(-7.2, -7.5), beam(17, -6), pod(2.6, -19.8), walk(-18.4, 0), beam(18.4, 7.4), walk(7, 16.4), pod(-3.6, -19.8)],
  sky: { top: 0x241062, horizon: 0xc060a8, sunColor: 0xffb090, sunIntensity: 2.6, ambient: 0xcdc4f4, ambientIntensity: 1.35, fog: { color: 0x8c4c8c, near: 60, far: 310 } },
  onWave(n, b) { if (n === 2) surge(b, 5); if (n === 4) { surge(b, 12); b.skyTo({ horizon: 0xe0587a, sunColor: 0xff9a78, fog: { color: 0xa04a68, near: 60, far: 300 } }, 6); } },
  extras(b) {
    const s = new Site(b, 14); s.saucer([14, 0.9, 32], 4.2, { tilt: [0.04, 0.3, 0] }); s.saucer([-6.4, 13.2, -29.4], 5, { tilt: [0.34, 0, -0.42] }); s.saucer([30, 38, -84], 10, { tilt: [0.12, 0, -0.14], beam: 0.1 }); s.saucer([-50, 34, -80], 9, { tilt: [0.1, 0, 0.16] });
    s.cable([[-7.6, 12, -28.6], [-9.4, 6, -25.6], [-11, 3.9, -24.6], [-12.6, 3.9, -23.6]], 0.08).post('NOW BOARDING\nPLANET', 1.6, 0.6, 3.9, 10, -0.4, {}, STICK).post('ONE HUMAN\nONE RIDE', 1.4, 0.6, -4.1, -2.6, 0.5, {}, STICK).post('PLEASE STOP\nWINNING', 1.4, 0.56, 6.2, 3.8, -0.8, {}, STICK).post('PARKING FOR\nVISITORS ONLY', 1.8, 0.6, 9.6, 27.4, 0, {}, STICK);
    s.breaks({ name: 'Return to Sender', mat: 'metal', hp: 130, value: 60, bursts: [['sparks', 24]] }, (s) => s.relic('bot_pod', [-7.2, -0.2, -20.4], [0.14, 0.6, 0.26]).solid({ k: 'cyl', r: 0.9, h: 2, p: [-7.4, 0.95, -20.25] })).ring(0, -11.4, 1.4).lamps(0.42).done();
  },
};

const TURF: readonly Surf[] = [['matte', '#63753a'], ['matte', '#7d8c42'], ['matte', '#8c7a3c']];
/** Moss with a ragged edge, too thin to trip over: [x, z, radius]. */
const moss = (s: Growth, list: readonly (readonly [number, number, number])[]) => s.art((q) => list.forEach(([X, Z, R], i) => { for (const [k, h] of [[1, 0.012], [0.6, 0.026]] as const) { const n = 15, r = R * k, cx = X + (1 - k) * s.r(-0.5, 0.5) * R, cz = Z + (1 - k) * s.r(-0.5, 0.5) * R, e = Array.from({ length: n }, () => r * s.r(0.8, 1.08)), v: number[] = []; for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, b = ((j + 1) / n) * 6.283, c = e[j]!, d = e[(j + 1) % n]!; v.push(cx, h, cz, cx + Math.sin(a) * c, h * 0.3, cz + Math.cos(a) * c, cx + Math.sin(b) * d, h * 0.3, cz + Math.cos(b) * d); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.computeVertexNormals(); q.geo(TURF[(i + (k < 1 ? 1 : 0)) % 3]!, f, { p: [0, s.floor(X, Z) + 0.006 + (i % 5) * 0.0016, 0] }); } }));

let wild: Growth | null = null; const wake = (b: LevelBuilder, n: number) => wild?.wake(n, b.time < 0.5);
/** Act three: closed for the season. The rides are at a third of their speed, two bulbs in three are out, and the way the wheel would roll is still open. */
export const OUTBREAK: InvasionDef = {
  soil: 0x7a6a58, hello: 'The queue has put down roots.',
  waves: [
    wave('OFF SEASON', 'Something is still running.', fun('shambler', 4, 0, 0.7, 0), fun('runner', 3, 4, 1.2, 3), fun('shambler', 4, 7, 0.7, 4)),
    wave('CANDY FLOSS', 'It is not candy. It is not floss.', fun('puffer', 3, 0, 2, 5), fun('shambler', 4, 3, 0.6, 1), fun('runner', 4, 8, 1.2), fun('puffer', 2, 13, 2, 2)),
    wave('HOOPLA', 'They throw. You do not have to stand there.', fun('spitter', 2, 0, 3, 6), fun('husk', 1, 3, 1, 0), fun('runner', 4, 7, 1.1, 8), fun('spitter', 2, 12, 3, 7), fun('husk', 1, 15, 1, 4)),
    wave('MERRY GO ROUND', 'She is in the middle of it.', fun('mother', 1, 0, 1, 1), fun('shambler', 4, 4, 0.7, 8), fun('husk', 2, 9, 4, 3), fun('spitter', 2, 14, 3, 6)),
    wave('LAST RIDE', 'Everyone back on. Then off.', fun('mother', 1, 0, 1, 2), fun('puffer', 3, 4, 1.8, 0), fun('mother', 1, 12, 1, 1), fun('runner', 5, 15, 1.1, 8), fun('husk', 2, 21, 4, 4), fun('shambler', 4, 27, 0.8)),
  ],
  arrivals: [at(0, -11.4), at(16.8, -2), at(-7.2, -7.5), at(-18.4, 0), at(18.4, 7.4), at(2.6, -19.8), at(-5, -19.8), at(17, -6), at(7, 16.4) /* the gate: nobody holds this place with their back to it */],
  sky: { top: 0x3a3470, horizon: 0xf0b060, ground: 0x5c5244, sunColor: 0xffc488, sunIntensity: 2.9, ambient: 0xe0d2d0, ambientIntensity: 1.36, fog: { color: 0xb88a58, near: 55, far: 300 } },
  onWave(n, b) { if (n === 2) wake(b, 0); if (n === 4) { wake(b, 1); surge(b, 10); b.skyTo({ top: 0x2c2856, horizon: 0xd08a4e, fog: { color: 0xa07448, near: 55, far: 290 } }, 6); } },
  extras: byHand(331, [0, 0, 17], (s) => {
    wild = s; s.skins = ['ochre', 'rose', 'cream', 'teal'];
    for (const [x, z, h, k] of [[1.6, -30, 12.5, 'rose'], [-34, -40, 26, 'ochre'], [36, -34, 30, 'teal'], [-30, 28, 16, 'cream']] as const) s.giant(x, z, h, { skin: k, solid: false, seg: 16, lean: 0.03 });
    moss(s, [[-1.6, 13.4, 1.8], [2, 9.6, 1.5], [-2.2, 5, 1.6], [1.4, 0.8, 1.9], [-1, -5.6, 2.1], [2, -10.4, 1.7], [-6.4, -13.8, 2], [6.6, -13.4, 2], [-11.4, 9.4, 2.4], [-10, -4, 2.4], [17.6, 2.4, 2.4], [17.4, -5, 2.2], [11.4, 15.8, 2.4], [-16.6, 3, 2], [4, -19.6, 1.8]]);
    s.plant([[-19.2, 5.2, 5.6, 'ochre'], [-6.6, 15.8, 4.6, 'rose'], [19.8, 16.4, 6.2, 'teal'], [-6.4, -4.2, 5.2, 'cream'], [19.9, -12, 5.4, 'rose'], [-19.6, -13.4, 6, 'teal'], [20.4, -2.8, 5.2, 'ochre'], [10.6, 16.9, 5, 'cream']]);
    s.shelf(-14.6, 3.1, 10.2, Math.PI / 2, 6, 2, { k: 1.3 }).shelf(-14.6, 3.1, 13.6, Math.PI / 2, 6, 2.2, { k: 1.2 }).shelf(-11.65, 0.4, -11, Math.PI / 2, 4, 1.8); for (let i = 0; i < 8; i++) s.hang((i % 2 ? 1 : -1) * 4.4, 4.36, 12.6 - i * 3.8, 3, 0.24, 1.3).cluster((i % 2 ? 1 : -1) * 4.5, 12.4 - i * 3.8, 5, 0.4, { k: 1.4 });
    s.veins(-12, -13.4, 3.4, 9, 0.19).veins(14.8, -12.6, 3, 8).veins(10.4, 3.2, 2.6, 8).notice('THIS RIDE IS NOW A HABITAT\nEXIT VIA THE GIFT SHOP\nIT IS ALSO A HABITAT', 2.3, 0.86, -3.9, 7, 0.4).notice('HANDS, FEET AND SPORES\nINSIDE THE RIDE', 2, 0.56, 3.9, -10.8, -0.4);
    s.later(17.6, -20.4, (q) => q.giant(0, 0, 8.4, { solid: false, skin: 'teal', seg: 16 }).veins(0, 0, 2.6, 8), { when: 0, size: 1 }).later(-18.6, -19.4, (q) => q.giant(0, 0, 9.6, { solid: false, skin: 'ochre', seg: 16 }).veins(0, 0, 3, 8), { when: 1, size: 1 }).later(30, -44, (q) => q.giant(0, 0, 34, { solid: false, skin: 'rose' }), { when: 1, delay: 1.2, size: 1 });
  }, { climb: 4, about: 5, clusters: 3, motes: 110 }),
};
