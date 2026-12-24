import type { BotId } from '../core/catalog';
import type { Arrival, InvasionDef, LevelBuilder, V3, WaveGroup } from '../core/types';
import { rand } from '../core/math';
import { FLESH, FLESH2 } from '../props/fungus/kit';
import { FAR, land, walkway } from '../props/venues/wall-kit';
import { Site } from './invasion-kit';
import { at, g as fun, Growth, wave, type Skin } from './outbreak-kit';
import { greatWall } from './greatWall';
import { farTop } from './wall-stone';

const bot = (kind: string, count: number, delay = 0, gap = 1.1, on?: number): WaveGroup => ({ bot: `bot_${kind}` as BotId, count, delay, gap, at: on }), pod = (x: number, z: number, y: number): Arrival => ({ p: [x, y, z], how: 'pod' }), beam = (x: number, z: number, y: number): Arrival => ({ p: [x, y, z], how: 'beam' });

/** The place is 125 metres long and he may be anywhere on it. Two arrival points stay with him, one round the corner and one a little further off, or everything that comes spends the wave walking and gets shot on the way. */
const SPOTS: readonly (readonly [number, number])[] = [[-6, 24.6], [4.4, 23.8], [-5.6, 14.8], [6.4, 15.6], [0, 5], [0, -2], [0, -8.4], [0, -16], [4, -23.4], [-3.4, -22.8], [12, -18.6], [18.6, -18.2], [25, -18.6], [31, -17.2], [33.6, -24.6], [39.6, -21.4], [36, -13.4], [35.5, -33], [35.5, -40.6], [35.5, -48], [35.5, -55], [37.6, -62.2], [30.6, -66], [38, -69.6]];
const ROUND = 14, OFF = 23;
const tail = (how: Arrival['how']): Arrival[] => [ROUND, OFF].map((d) => ({ p: [0, 4 + d / 10, 4 - d], how }));
/** Keeps those two up to date. A new pick every few seconds, so that nobody waits at the door. */
function follow(b: LevelBuilder, two: readonly Arrival[]) {
  let t = 0; b.tick((dt) => { if ((t -= dt) > 0) return; t = 2.5; const me = b.playerPos; let was = -1; [ROUND, OFF].forEach((want, k) => {
    const l = SPOTS.map(([x, z], i) => ({ i, e: Math.abs(Math.hypot(x - me.x, z - me.z) - want) + rand(5) + (i === was ? 99 : 0) })).sort((p, q) => p.e - q.e), [x, z] = SPOTS[(was = l[0]!.i)]!; two[k]!.p = [x, walkway(x, z), z];
  }); });
}

const HERE = tail('beam'), SOIL = tail('sprout');
/** Act two: a six metre lane, a hundred and twenty metres long, and they are at the other end of it. */
export const INVASION: InvasionDef = {
  hello: 'It was built to keep things out. It was not asked about these.',
  waves: [
    wave('GROUP BOOKING', 'They did not use the turnstile.', bot('claw', 5, 0, 1.1, 0), bot('laser', 3, 5, 1.5, 8)),
    wave('SKIP THE LINE', 'They fly.', bot('saw', 6, 0, 1.2, 8), bot('claw', 3, 6, 1.1, 7)),
    wave('ROLLING TOUR', 'It is downhill from there.', bot('roller', 6, 0, 1.6, 1), bot('laser', 3, 4, 1.5, 7), bot('roller', 1, 13, 1, 3)),
    wave('SECURITY', 'Two of them. The width of a wall.', bot('shield', 2, 0, 3, 8), bot('laser', 2, 3, 1.4, 7), bot('laser', 3, 4, 1.4, 8), bot('claw', 4, 8, 1, 7)),
    wave('LAST ENTRY', 'Closing time was an hour ago.', bot('shield', 2, 0, 5, 8), bot('roller', 3, 2, 1.6, 1), bot('saw', 4, 6, 1.2, 8), bot('laser', 2, 8, 1.4, 7), bot('laser', 2, 10, 1.4, 8)),
  ],
  arrivals: [pod(4, -23.4, 6), pod(36, -13.4, 9), pod(33.6, -24.6, 9), pod(37.6, -62.2, 14), beam(-6, 15.4, 4), pod(38, -69.5, 15.2), beam(-3.4, -22.8, 8.4), ...HERE],
  sky: { top: 0x31206e, horizon: 0xf0905e, sunColor: 0xffc48a, sunIntensity: 2.8, ambient: 0xccd0f0, ambientIntensity: 1.25, fog: { color: 0xb08a92, near: 80, far: 420 } },
  onWave(n, b) { if (n === 4) b.skyTo({ horizon: 0xf0703c, sunColor: 0xffa468, fog: { color: 0xb0685a, near: 80, far: 400 } }, 6); },
  onWin(b) { const { top, horizon, sunColor, sunIntensity, ambient, ambientIntensity, fog } = greatWall.sky; b.skyTo({ top, horizon, sunColor, sunIntensity, ambient, ambientIntensity, fog }, 5); },
  extras(b) {
    follow(b, HERE); const s = new Site(b, 15); // On the far towers, like gulls on posts.
    for (const [i, r, tilt] of [[1, 8.5, [0.06, 0, 0.05]], [2, 9.5, [0.05, 0, -0.08]]] as const) { const [x, y, z] = farTop(i); s.saucer([x, y + r * 0.5 + 3, z], r, { tilt: [...tilt], spin: 0.12 }); }
    s.saucer([19.5, 27, -73], 5.6, { tilt: [0.16, 0, -0.2], spin: 0.3 }); s.cable([[28.6, 18.9, -61], [27.2, 21.4, -63.4], [24, 22, -67], [21.4, 24.6, -71], [20, 26.4, -72.6]], 0.09);
    s.relic('bot_pod', [12.4, 21.5, -108], [0.5, 0.4, 1.1], 3.6).breaks({ name: 'Return to Sender', mat: 'metal', hp: 130, value: 60, bursts: [['sparks', 24]] }, (s) => s.relic('bot_pod', [10.4, 3.85, 25.8], [0.2, 2.2, 0.24]).solid({ k: 'cyl', r: 0.9, h: 2, p: [10.6, 5, 25.6] })).cable([[10.2, 5, 25.6], [9, 4.1, 26.6], [7.6, 4.08, 26.4], [7, 4.6, 27.2]], 0.05);
    s.sign('HUMANS: FULL PRICE\nEVERYONE ELSE: ALSO', 1.7, 0.5, [-6.95, 5.75, 12.5], 0.35).sign('EXIT THROUGH THE SHOP. THERE IS NO SHOP.', 4.6, 0.5, [0, 6.1, 27.44], Math.PI); s.done();
  },
};

/** The root. It came along the outside, because the inside was full of steps. */
function root(s: Growth) {
  const p: V3[] = [], q = (x: number, z: number, under: number, wx = x, wz = z) => p.push([x, walkway(wx, wz) - under, z]);
  p.push([31, 11.2, -77.4], [25.2, 11.9, -75.4], [24.8, 12.7, -70], [25, 11.6, -64], [25.6, 12.6, -58.4], [29.6, 11.6, -57]); for (let i = 0; i <= 6; i++) q(31.3 - (i % 2) * 0.35, -54 + i * 4, i % 2 ? 0.5 : 1.7, 33); p.push([29.8, 7.6, -28.8], [27.3, 8.2, -27.4], [27.4, 7.2, -23.4]); for (let i = 0; i <= 4; i++) q(25.4 - i * 4, -22.7 - (i % 2) * 0.3, i % 2 ? 0.6 : 1.8, 25.4 - i * 4, -21); p.push([8.6, 4.4, -24.4], [8.5, 5, -28.3], [3, 4.2, -28.8], [-3, 5.6, -28.7], [-8.4, 6.6, -28.4], [-8.7, 5, -23], [-8.8, 2.6, -17]);
  s.art((k) => { k.pipe(FLESH, p, 0.62, 110, 7); for (let i = 3; i < p.length - 1; i += 2) { const [x, y, z] = p[i]!; k.pipe(FLESH2, [[x, y + 0.3, z], [x + s.r(-1.4, 1.4), y - 0.9, z + s.r(-1.4, 0.2)], [x + s.r(-2.4, 1.2), Math.max(land(x, z), y - 3.4), z + s.r(-2, 0)]], 0.17, 8, 5); } });
}
const HILL: readonly (readonly [number, number, number, Skin])[] = [[-19, -8, 11, 'rose'], [-20, 14, 13, 'teal'], [15.5, -2, 8.4, 'ochre'], [47.8, -79, 13, 'ochre'], [22, -80, 15, 'rose'], [50, -34, 12, 'cream'], [51, -14, 14, 'rose'], [-16, -36, 12, 'ochre'], [17, 18, 11, 'cream'], [6, -52, 13, 'teal'], [-46, -58, 26, 'rose'], [70, -72, 30, 'teal'], [-40, 24, 20, 'cream']];
let wild: Growth | null = null;
/** Act three. It likes something long to hold on to. How it is written: outbreak-kit.ts */
export const OUTBREAK: InvasionDef = {
  hello: 'It found something long to grow along.', soil: 0x6b5a44,
  waves: [
    wave('OFF SEASON', 'Still somehow crowded.', fun('shambler', 6, 0, 0.9, 9), fun('runner', 4, 4, 1, 1), fun('shambler', 3, 9, 0.9, 8)),
    wave('HIGH GROUND', 'They have it. Look up.', fun('spitter', 2, 0, 1.6, 5), fun('runner', 5, 2, 1, 9), fun('shambler', 5, 7, 0.8, 9), fun('spitter', 1, 11, 1, 9), fun('puffer', 2, 13, 1.2, 8)),
    wave('LOAD BEARING', 'The mortar is mostly her.', fun('husk', 2, 0, 2.5, 9), fun('mother', 1, 2, 1, 0), fun('shambler', 6, 5, 0.8, 9), fun('runner', 4, 11, 1, 8), fun('puffer', 2, 15, 1, 8)),
    wave('ALL THE WAY ALONG', 'Every tower has some.', fun('husk', 2, 0, 2.5, 9), fun('spitter', 2, 2, 1.6, 5), fun('runner', 5, 5, 0.9, 7), fun('shambler', 4, 9, 0.7, 9), fun('puffer', 1, 14, 1, 8), fun('mother', 1, 16, 1, 0)),
  ],
  arrivals: [at(4, -23.4, 6), at(33.6, -24.6, 9), at(39.4, -21.6, 9), at(-6, 15, 4), at(38, -72, 15.2), at(-3.4, -22.8, 8.4), at(37.6, -62.2, 14), at(6.6, 23.2, 4), ...SOIL],
  sky: { top: 0x3f6f78, horizon: 0xe8d488, sunColor: 0xffe0a0, sunIntensity: 2.8, ambient: 0xd8e4c0, ambientIntensity: 1.25, fog: { color: 0xb9c286, near: 80, far: 400 } },
  onWave(n) { if (n) wild?.wake(n); },
  extras(b: LevelBuilder) {
    follow(b, SOIL); const s = (wild = new Growth(b, 317)); s.skins = ['ochre', 'rose', 'teal', 'cream', 'rust']; root(s);
    for (const [x, z, h, skin] of HILL) s.giant(x, z, h, { y: land(x, z) - 0.3, solid: false, skin, seg: 12 }); for (const [i, h, skin, o] of [[0, 17, 'rose', -7], [2, 24, 'ochre', 9], [3, 26, 'teal', -11]] as const) { const [x, y, z] = FAR[i]!; s.giant(x + o, z + 3, h, { y: y - 3, solid: false, skin, seg: 12 }); }
    s.giant(13, -33.4, 9.5, { y: land(13, -33.4) - 0.3, solid: false, skin: 'rust', lean: 0, seg: 17 }).join(() => s.relic('wall_cabin', [13, land(13, -33.4) + 9.0, -33.4], [0.05, 0.7, 0.14], 1.1)); // Number six. It suits it.
    // Rows of it up the corners, spaced like the teeth on top.
    for (const [x, y, z, a, n] of [[-7.4, 1.4, -11.9, 0, 7], [7.2, 1.2, -11.9, 0, 7], [28.8, 2, -9.9, 0, 9], [43.2, 2, -9.9, 0, 8], [26.9, 8, -57.9, 0, 8], [43.2, 8, -57.9, 0, 7], [44.1, 9, -66, Math.PI / 2, 8], [-1.9, 6.1, -20.9, 0, 6], [-0.9, 6.1, -24.4, Math.PI / 2, 6]] as const) s.shelf(x, y, z, a, n, n * 0.55, { k: 1.5 });
    const c = (x: number, z: number, n = 6, k = 1.7) => { s.cluster(x, z, n, 0.55, { y: walkway(x, z) - 0.02, k }); return s; };
    for (const [x, z] of [[-10.7, 26.4], [10.8, 11.6], [-10.6, 9.6], [7.4, -26.8], [-7, -16.2], [29.4, -26.6], [42.8, -11.4], [27.4, -59.4], [42.7, -74.6], [31.4, -74.2]] as const) c(x, z, 6, 2); for (const [x, z] of [[-2.7, 7], [2.7, -2], [-2.7, -7.4], [10, -21], [16, -16.1], [25.6, -16.2], [33, -30], [38, -44.6], [33, -52]] as const) c(x, z, 4);
    for (const [x, z, r, n] of [[-6.4, 22.4, 2.6, 8], [4.6, 13, 2.4, 7], [2, -20, 2.6, 8], [-3, -15, 1.8, 6], [38, -23, 2.8, 8], [32.4, -14.4, 2.2, 7], [30.4, -69.6, 0, 0], [41, -63.4, 2.2, 7], [29.6, -64, 2, 6]] as const) if (n) s.veins(x, z, r, n, walkway(x, z) + 0.014);
    s.sign('PLEASE DO NOT FEED THE WALL', 2.4, 0.5, [-6.6, 5.7, 8.56], 0, { bg: '#efe2bd', fg: '#5a3a1c', border: '#8d5fa8' }); for (const [x0, x1, y, z0, z1, n] of [[-12, 12, 4, 6, 28, 60], [-10, 28, 6, -28, 6, 70], [26, 44, 11, -76, -26, 80]] as const) s.motes(n, { min: [x0, y, z0], max: [x1, y + 6, z1] });
    const up = (x: number, z: number, h: number, skin: Skin, when: number, delay = 0) => s.later(x, z, (q) => q.giant(0, 0, h, { solid: false, skin, seg: 12 }), { when, delay, y: land(x, z) - 0.3, size: 1 }); up(-17, 4, 14, 'ochre', 1); up(20.6, -8, 12, 'rose', 1, 0.8); up(18, -63, 19, 'teal', 2); up(50, -52, 17, 'ochre', 2, 0.9); up(14, 33, 15, 'rust', 3); up(-22, -22, 20, 'rose', 3, 0.7); up(56, -66, 22, 'cream', 3, 1.4); s.done();
  },
};
