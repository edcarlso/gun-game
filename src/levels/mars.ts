import * as THREE from 'three';
import type { LevelBuilder, LevelDef, Prop } from '../core/types';
import type { PropId } from '../core/catalog';
import type { Surf } from '../core/sculpt';
import type { World } from '../game/world';
import type { Thing } from '../props/extra';
import { deg, speckle, Stage, type Frame } from './kit';
import { mesa } from './scenery';
import { arch, boulder, crater, devils, dunes, hose, moons, mothership, pebbles, type Devils, type Ship } from './mars-land';
import { MARS } from '../props/mars';
import { DOORS, SIDE, WALL } from '../props/mars-glass';
import { BELT } from '../props/mars-alien';
import { rehearseMars } from '../props/mars-rehearse';
import { pace } from '../props/venues/refinery-kit';

/** A third of the usual. Loose things only: you brought heavy boots. */
const GRAVITY = -3.7, HAZE = 0xe2a56e, LINE = -21.5, FROM = -13.6, FORGE = 13.2;
const CONC: Surf = ['matte', '#b9a08c'], YEL: Surf = ['paint', '#ffc21a'], LAMP: Surf = ['glow', '#ffe0a0'], CABLE: Surf = ['rubber', '#2c2346'], PIPE: Surf = ['matte', '#d9cfc0'];
/** Goes across the floor, so nobody is pointed at it. */
const LEAD: Thing = { name: 'Loose Connection', mat: 'rubber', hp: 20, value: 12, bits: 7, soft: true, shy: true, throws: { '': { out: 0.6, up: 1.3, mass: 3, sound: 'thud' } /* a bin or two stand on it */ }, bursts: [['sparks', 24]] };
const id = (s: string) => s as PropId;
/** Eight-sided glass house with potatoes in it. */
function greenhouse(f: Frame) {
  f.put(id('mars_frame'), 0, 0, 0); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, x = Math.sin(a) * SIDE, z = Math.cos(a) * SIDE; if (!DOORS.includes(i)) f.put(id('mars_pane'), x, 0.12, z, { ry: a }); f.put(id('mars_pane'), x, WALL + 0.06, z, { ry: a, v: 1 }); }
  f.art((s) => { s.cyl(CONC, 4.5, 4.7, 0.05, { p: [0, 0.02, 0] }, 'y', 8); s.box(['matte', '#8f7a68'], 1.2, 0.06, 9.6, { p: [0, 0.025, 0] }); }, false); for (const x of [-2.6, -1.35, 1.35, 2.6]) for (const z of [-0.85, 0.85]) f.put('potato_planter', x, 0.05, z, { ry: Math.PI / 2 }); f.put('oxygen_tank', -1.2, 0.05, -2.9); f.put('supply_crate', 1.4, 0.05, -2.8, { v: 2, ry: 0.3 });
}
/** Overhead rail: shells ride from the printer to the furnace and round again, for as long as there is a line to ride on. */
function line(b: LevelBuilder, f: Frame) {
  const n = 7, x0 = FROM + 1.9, belts = Array.from({ length: n }, (_, i) => f.put(id('xeno_belt'), x0 + (i + 0.5) * BELT, 0, LINE)), press = f.put(id('xeno_press'), FROM, 0, LINE), forge = f.put(id('xeno_forge'), FORGE, 0, LINE), len = FORGE - FROM, m = 9;
  const shells = Array.from({ length: m }, (_, i) => ({ p: f.put(id('xeno_shell'), FROM + (i / m) * len, 1.3, LINE, { v: i, ry: Math.PI / 2 }), u: (i / m) * len }));
  b.tick((dt) => { const run = press.alive && forge.alive ? 0.6 : 0; for (const s of shells) { if (!s.p.alive) continue; const x = FROM + s.u, k = Math.floor((x - x0) / BELT); if (k >= 0 && k < n && !belts[k]!.alive) { b.destroy(s.p, { source: 'chain' }); continue; } if (!run) continue; s.u += run * dt; if (s.u > len) s.u -= len; const p = s.p as Prop & { pos: THREE.Vector3 }; p.pos.x = FROM + s.u; p.quat.setFromEuler(E.set(Math.sin(b.time * 2 + s.p.uid) * 0.05, Math.PI / 2, 0)); (b as unknown as World).place(p as never); } });
}
const E = new THREE.Euler(); let ship: Ship | null = null, devil: Devils | null = null;

export const mars: LevelDef = {
  id: 'mars', name: 'Mars', blurb: 'We tried living here. They tried harder. Return the favour.', space: 'outdoor', accent: '#ff6a3a',
  poster: 'radial-gradient(ellipse 34% 3.4% at 60% 20%, #8dff6a 0 30%, transparent 34%), radial-gradient(ellipse 40% 6% at 60% 17%, #3b2f5c 0 96%, transparent 100%), radial-gradient(ellipse 18% 7% at 60% 12.5%, #6a56a0 0 96%, transparent 100%), linear-gradient(98deg, transparent 57.5%, rgba(141,255,106,.42) 58% 63%, transparent 63.5%) 0 20%/100% 58% no-repeat, radial-gradient(circle at 16% 13%, #fff2d8 0 4.2%, transparent 4.8%), radial-gradient(circle at 31% 7%, #f2dcc0 0 2%, transparent 2.5%), linear-gradient(#2a6fc4, #2a6fc4) 8.7% 81%/31% 2.4% no-repeat, radial-gradient(ellipse 50% 100% at 50% 100%, #f2efe8 0 98%, transparent) 8% 82%/32% 15% no-repeat, linear-gradient(#2c2346, #2c2346) 59% 70%/7% 26% no-repeat, linear-gradient(#5b4a86, #5b4a86) 60% 71%/16% 14% no-repeat, radial-gradient(ellipse 60% 14% at 78% 78%, #8a3f22 0 98%, transparent), linear-gradient(transparent 74%, #a8522c 74.5% 84%, #7a3620), linear-gradient(#9a5f3e, #e8ae78 72%)',
  sky: { top: 0x9a6340, horizon: HAZE, ground: 0x8a4a2c, sun: [-0.55, 0.62, 0.5], sunColor: 0xffe2c0, sunIntensity: 3.1, ambient: 0xffdcc0, ambientIntensity: 0.95, fog: { color: 0xd8995f, near: 45, far: 215 } },
  spawn: { p: [0, 0, 25], yaw: 0 }, bounds: { min: [-29, 0, -29], max: [29, 40, 29] },
  build(b) {
    const st = new Stage(b, 41), f = st.root, w = b as Partial<World>; st.shadowMin = 0.45; if (w.phys) w.phys.gravity = { x: 0, y: GRAVITY, z: 0 }; pace(b); rehearseMars(MARS); f.solid(260, 1, 260, 0, -1.14, 0, 'dirt');

    // ── the way in ──
    f.put(id('mars_sign'), -4.6, 0, 16.4, { ry: deg(16) }); f.put('mars_flag', 4.4, 0, 17.6, { ry: deg(-14) }); f.put('mars_rover', 6.8, 0, 13.4, { ry: deg(-118) }); f.put('golf_cart', -9.6, 0, 20.4, { ry: deg(52) });
    { const q = st.at(-2.6, 0, 9.6, deg(12)); q.stack('supply_crate', 3, 0, 0, 0, { vs: [0, 1, 2, 1, 0, 0], spread: 1.03 }); q.put('oxygen_tank', -2.3, 0, 0.1); q.put('oxygen_tank', -2.95, 0, 0.2); }

    // ── the last bus ──
    const pad = st.at(3.4, 0, -2.6, deg(-14)); pad.art((s) => { s.cyl(CONC, 4.7, 5, 0.06, { p: [0, 0.03, 0] }, 'y', 20); s.tube(YEL, 4.2, 3.95, 0.07, { p: [0, 0.032, 0] }, 'y', 28); for (const r of [0, Math.PI / 2]) s.box(YEL, 0.3, 0.072, 5, { p: [0, 0.03, 0], r: [0, r + 0.785, 0] }); }, false); for (let i = 0; i < 10; i++) { const a = i * 0.628; pad.breaks({ name: 'Landing Lightly', mat: 'glass', hp: 10, value: 8, soft: true, throws: { bulb: { shards: 10 } }, bursts: [['sparks', 10]] }, (f) => f.art((s) => s.bit('bulb').box(LAMP, 0.16, 0.1, 0.16, { p: [Math.sin(a) * 4.75, 0.06, Math.cos(a) * 4.75] }), false)); } pad.put('lander', 0, 0.065, 0);
    for (const [x, z] of [[5.7, 1.5], [6.35, 1.1], [5.8, 0.75]] as const) pad.put('mars_barrel', x, 0, z); pad.put('mars_barrel', -5.6, 0, -1.2); pad.put('mars_barrel', -5.9, 0, -0.5); pad.at(-5.8, 0, 2.4, 0.3).stack('supply_crate', 2, 0, 0, 0, { vs: [0, 2, 1], spread: 1.04 });

    // ── the colony ──
    greenhouse(st.at(-12.4, 0, 6.2, deg(62))); f.put('habitat_dome', -22.6, 0, 12.6, { v: 0, ry: deg(112) }); f.put('habitat_dome', -24.2, 0, 1.6, { v: 1, ry: deg(84) }); f.put('habitat_dome', -20.8, 0, -8.6, { v: 2, ry: deg(48) });
    const DUCT: Thing = { name: 'Shared Plumbing', mat: 'metal', hp: 110, value: 60, bits: 5, sound: 'gong_tin', bursts: [['steam', 24]] };
    f.breaks(DUCT, (f) => hose(f, PIPE, [[-23.6, 0.24, 9.4], [-24.6, 0.3, 7], [-24.4, 0.24, 4.7]], 0.24, 10, 7, 5).solid(0.5, 0.5, 4.6, -24.4, 0, 7)); f.breaks(DUCT, (f) => hose(f, PIPE, [[-23.7, 0.24, -1.4], [-23.4, 0.3, -3.6], [-22.4, 0.24, -5.8]], 0.24, 10, 7, 5).solid(0.5, 0.5, 4.4, -23.2, 0, -3.6, 'metal', 0.3));
    { const q = st.at(-17.4, 0, -1.6, deg(70)); for (let i = 0; i < 5; i++) q.put('oxygen_tank', -1.3 + i * 0.6, 0, 0); q.put('supply_crate', 2.2, 0, 0.1, { v: 1 }); }
    f.put('space_toilet', -16.4, 0, 15.6, { ry: deg(150) }); f.put(id('mars_sign'), -14.2, 0, 17.4, { v: 6, ry: deg(150) }); f.put('antenna_dish', -26, 0, 20.4, { ry: deg(130) }); f.put('antenna_dish', -26.2, 0, -15.6, { ry: deg(60) }); for (const [x, z] of [[-18.2, 19.4], [-19.8, 20.2], [-16.6, 20.6]] as const) f.put('potato_planter', x, 0, z, { ry: deg(20) });
    f.put('mars_rover', -10.4, 0, -4, { ry: deg(150) }); f.put('mars_rover', 17.6, 0, 19.4, { ry: deg(200) }); f.put('mars_rover', 20, 0, 21.2, { ry: deg(205) }); f.put(id('mars_sign'), 21.4, 0, 18, { v: 7, ry: deg(-130) });

    // ── free electricity ──
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) f.put('solar_panel', 14 + k * 3.8, 0, 12.2 - i * 3.2, { ry: deg(-74) }); f.put(id('mars_sign'), 11.4, 0, 4.4, { v: 4, ry: deg(-60) }); for (let k = 0; k < 3; k++) f.breaks(LEAD, (f) => hose(f, CABLE, [[14 + k * 3.8, 0.04, 13], [14.3 + k * 3.8, 0.04, 6], [14 + k * 3.8, 0.04, 1.2], [11, 0.04, -0.4]], 0.05, 14, 5, 7, true));
    { const q = st.at(26, 0, 1.6, deg(-80)); q.stack('supply_crate', 3, 0, 0, 0, { vs: [1, 0, 2, 0, 1, 2], spread: 1.03 }); q.put('mars_barrel', -2.4, 0, 0); q.put('mars_barrel', -3.1, 0, 0.2); q.put('mars_barrel', 2.3, 0, 0.1); } f.put('antenna_dish', 26, 0, -5.4, { ry: deg(-100) });

    // ── golf ──
    crater(st.at(11, 0, 22.2), 4.3, [deg(200), deg(40), deg(-70)]); f.put('mars_flag', 11, 0, 22.4, { v: 1 }); f.put(id('mars_sign'), 5.4, 0, 21.4, { v: 1, ry: deg(-30) });
    crater(st.at(-13, 0, -14), 3.6, [deg(10), deg(130), deg(-110)]); f.put('crystal_cluster', -13.3, 0, -14.2, { v: 0, s: 1.7 }); f.put('crystal_cluster', -12, 0, -13.2, { v: 1 });

    // ── the factory ──
    line(b, f); for (const [x, z, r] of [[-7.6, -23.8, 0], [2.4, -23.8, 0], [-3.6, -19.3, 180], [5.4, -19.3, 180]] as const) f.put(id('xeno_arm'), x, 0, z, { ry: deg(r) });
    for (let i = 0; i < 6; i++) f.put(id('xeno_vat'), -11 + i * 3.7, 0, -26.8); for (const [x, z] of [[-18.4, -24], [19, -25], [-6.6, -14.4], [7.4, -14.6], [20, -14.6], [-19.6, -17.6]] as const) f.put(id('xeno_pylon'), x, 0, z, { ry: x });
    for (const [x, z, r] of [[-1.2, -17.4, 0.2], [2.9, -17.2, -0.3], [10.4, -15.8, 0.5], [-10.6, -18.6, -0.2], [16.6, -17, 0.9], [18.2, -21.4, 1.5]] as const) f.put(id('xeno_bin'), x, 0, z, { ry: r });
    f.put(id('mars_sign'), -3.4, 0, -13, { v: 3, ry: deg(6) }); f.put(id('mars_sign'), 14.6, 0, -13.6, { v: 5, ry: deg(-18) }); f.put(id('mars_sign'), -17.2, 0, -12.2, { v: 2, ry: deg(20) });
    for (const [a, m, c] of [[[-18.4, -24], [-16.6, -23.4], [-14.8, -22.6]], [[19, -25], [17.6, -24.2], [15.6, -22.8]], [[7.4, -14.6], [8.6, -17], [11.2, -19.6]], [[-6.6, -14.4], [-9.4, -17.2], [-12.4, -20]], [[20, -14.6], [18, -17.4], [15.4, -20.2]]] as const) f.breaks(LEAD, (f) => hose(f, CABLE, [[a[0], 0.08, a[1]], [m[0], 0.1, m[1]], [c[0], 0.08, c[1]]], 0.11, 12, 6, 6, true));

    // ── minerals ──
    for (const [x, z, v, k] of [[-27, -24, 0, 2.2], [-24.8, -26.4, 0, 1.5], [26.6, -21.4, 0, 2.1], [25.2, -24, 2, 1.4], [27, -11, 1, 1.4], [-8.4, 12.6, 1, 1.1], [23.6, 26, 1, 1.8], [26.2, 24.4, 2, 1.2], [-3, -8.4, 0, 1.2], [12.4, -8.2, 2, 1.4], [-27.2, 25.6, 2, 1.7], [13.6, -9.6, 0, 1]] as const) f.put('crystal_cluster', x, 0, z, { v, s: k, ry: x });
    for (const [x, z, n] of [[-7.2, 1.4, 3], [24.6, -9, 3], [-17.6, -20.8, 2]] as const) st.at(x, 0, z, x).stack('supply_crate', n, 0, 0, 0, { vs: [0, 2, 1], spread: 1.03, levels: 2 }); for (const [x, z] of [[9.2, -7], [9.9, -6.8], [23.6, 14.8], [-4.8, 22.4], [-5.5, 22.2]] as const) f.put('mars_barrel', x, 0, z);

    // ── rock ──
    arch(st.at(-7.4, 0, -10.2, deg(24)), 7.4, 6.3, 1.3); arch(st.at(15.6, 0, -9.4, deg(-20)), 7.6, 6.4, 1.35);
    for (const [x, z, r, h] of [[9.4, 7.2, 1.5, 2.2], [-6.6, 14.6, 1.2, 1.6], [-28, 7.4, 1.4, 2.4], [27.6, -16.6, 1.6, 2.8], [-23.4, -20.4, 1.7, 2.6], [-8.6, 9.8, 0.9, 1.1], [27.6, 18.4, 1.7, 2.6], [-11.4, 26, 1.8, 2.4], [4.4, 7.4, 1.1, 1.5], [-1.2, 27.8, 1.2, 1.4]] as const) boulder(st.at(x, 0, z, x), r, h);
    pebbles(st, 70, (x, z) => Math.abs(x) + Math.abs(z) > 6 && z > -18 && Math.hypot(x + 12.4, z - 6.2) > 5 && Math.hypot(x - 3.4, z + 2.6) > 5.2); dunes(st, 29.5);
    for (const [a, d, W, h] of [[-2.7, 105, 34, 22], [-1.9, 90, 26, 16], [-1.2, 120, 40, 30], [-0.62, 100, 24, 18], [0.55, 96, 30, 26], [1.1, 118, 44, 24], [1.8, 92, 26, 20], [2.6, 110, 36, 28]] as const) mesa(st.at(Math.sin(a) * -d, 0, -Math.cos(a) * d, a), W, h, ['#8a4426', '#a85a34', '#bd6b40', '#ab5e38', '#d08a56']); arch(st.at(-52, -1, -58, 0.7), 20, 17, 4, false); arch(st.at(66, -1, -34, -1), 16, 14, 3.4, false);

    // ── sky ──
    moons(b, HAZE); ship = mothership(b, HAZE, new THREE.Vector3(FORGE, 7, LINE)); devil = devils(b);
    b.lamp([FORGE - 4.5, 3, LINE + 4], 0x7dff5a, 30, 17); b.lamp([-4, 3.4, LINE - 3.4], 0x7dff5a, 26, 16); b.lamp([-12.4, 3, 6.2], 0xff9ae0, 9, 9);
    st.ground(66, '#a05a38', 'dirt', (g, px, m, rng) => {
      speckle(g, px, m, rng, ['#8f4426', '#b8633a', '#9c4c2a', '#c4744a'], 700, 0.5, 3.4, 0.16);
      g.lineWidth = 1.6; for (let y = -20; y < px + 20; y += 7) { g.strokeStyle = `rgba(${rng() < 0.5 ? '96,40,20' : '214,138,92'},${0.1 + rng() * 0.14})`; g.beginPath(); for (let x = 0; x <= px; x += 16) g.lineTo(x, y + Math.sin(x * 0.013 + y * 0.03) * 9 + Math.sin(x * 0.041) * 3); g.stroke(); }
      const c = px / 2, at = (x: number, z: number) => [c + x * m, c + z * m] as const; for (const [x, z, r] of [[11, 22.2, 4.4], [-13, -14, 3.7], [3.4, -2.6, 7], [22, -3, 2], [-2, 20, 1.6], [24, 9, 1.4]] as const) { const [u, v] = at(x, z), q = g.createRadialGradient(u, v, 0, u, v, r * m); q.addColorStop(0, 'rgba(70,28,16,.5)'); q.addColorStop(0.7, 'rgba(84,34,18,.34)'); q.addColorStop(0.9, 'rgba(226,150,104,.3)'); q.addColorStop(1, 'rgba(226,150,104,0)'); g.fillStyle = q; g.fillRect(u - r * m, v - r * m, r * 2 * m, r * 2 * m); }
      // where the rovers have been, which is round and round
      g.strokeStyle = 'rgba(74,30,17,.4)'; for (const o of [-0.72, 0.72]) { g.lineWidth = 0.24 * m; g.setLineDash([0.13 * m, 0.09 * m]); for (const q of [[[6.8, 13.4], [0, 14], [-5, 5], [-6, -4], [-10.4, -4]], [[17.6, 19.4], [8, 15], [10, 10], [10.4, 0], [14, -4]], [[0, 25], [0.4, 16], [-1, 6], [-3, -5], [0, -16]]] as const) { g.beginPath(); g.moveTo(...at(q[0][0] + o, q[0][1])); g.bezierCurveTo(...at(q[1][0] + o, q[1][1]), ...at(q[2][0] + o, q[2][1]), ...at(q[3][0] + o, q[3][1])); g.lineTo(...at(q[4][0] + o, q[4][1])); g.stroke(); } } g.setLineDash([]);
      g.fillStyle = 'rgba(40,26,60,.34)'; const [u, v] = at(-17, -28.6); g.beginPath(); g.roundRect(u, v, 35 * m, 11.6 * m, 1.4 * m); g.fill(); g.strokeStyle = 'rgba(141,255,106,.34)'; g.lineWidth = 0.12 * m; g.stroke(); g.fillStyle = 'rgba(141,255,106,.3)'; for (let i = 0; i < 12; i++) { const [a, d] = at(-14 + i * 2.7, -17.6); g.beginPath(); g.moveTo(a, d); g.lineTo(a + 0.5 * m, d + 0.3 * m); g.lineTo(a, d + 0.6 * m); g.fill(); }
      speckle(g, px, m, rng, ['#5c2814', '#e0a070'], 900, 0.03, 0.13, 0.4);
    });
    st.finish();
  },
  invasion: {
    hello: 'Their place, this time.',
    arrivals: [{ p: [0.5, 0, -11] }, { p: [16.4, 0, LINE], how: 'walk' }, { p: [-9.4, 0, 12.4] }, { p: [7.4, 0, 9.6] }, { p: [22.4, 0, -12], how: 'pod' }, { p: [-16.6, 0, -4.8] }, { p: [22, 0, 24.6] }, { p: [-22, 0, 24] }, { p: [11.6, 0, -2.4] }, { p: [-22.6, 0, -23.4] }, { p: [9.2, 0, 14.8] }],
    waves: [
      { title: 'WELCOME PARTY', sub: 'There is no cake.', groups: [{ bot: 'bot_claw', count: 6 }, { bot: 'bot_saw', count: 3, delay: 6 }] },
      { title: 'HOME GUARD', sub: 'This is their home.', groups: [{ bot: 'bot_laser', count: 4 }, { bot: 'bot_roller', count: 4, delay: 6 }] },
      { title: 'BAD WEATHER', sub: 'Dusty, with a chance of saws.', groups: [{ bot: 'bot_saw', count: 7, gap: 1.6 }, { bot: 'bot_claw', count: 4, delay: 7 }] },
      { title: 'KEVIN AGAIN', sub: 'He asked for a transfer.', boss: true, groups: [{ bot: 'bot_boss_fat', count: 1, at: 0 }, { bot: 'bot_claw', count: 5, delay: 9, gap: 5 }] },
      { title: 'THE WALL', sub: 'It walks.', groups: [{ bot: 'bot_shield', count: 3, gap: 4 }, { bot: 'bot_laser', count: 3, delay: 6 }, { bot: 'bot_roller', count: 4, delay: 14 }] },
      { title: 'ALL HANDS', sub: 'Mostly claws, actually.', groups: [{ bot: 'bot_claw', count: 6 }, { bot: 'bot_laser', count: 3, delay: 5 }, { bot: 'bot_saw', count: 4, delay: 10 }, { bot: 'bot_shield', count: 2, delay: 14, gap: 5 }, { bot: 'bot_roller', count: 3, delay: 20 }] },
      { title: 'HEAD OFFICE', sub: 'He would like a word.', boss: true, checkpoint: true, groups: [{ bot: 'bot_boss_big', count: 1, at: 0 }, { bot: 'bot_roller', count: 5, delay: 16, gap: 10 }, { bot: 'bot_claw', count: 4, delay: 24, gap: 9 }] },
    ],
    onWave(n, b) {
      if (ship) ship.hot = n > 2 ? n / 6 : 0; if (devil && n === 2) devil.wild = true;
      if (n === 3) b.skyTo({ top: 0x7a4a3c, horizon: 0xd68a56, sunIntensity: 2.7 }, 8); if (n === 6) { b.skyTo({ top: 0x4a2436, horizon: 0xc2563a, sunColor: 0xffb080, sunIntensity: 2.3, ambient: 0xffc0b0, fog: { color: 0xa84e30, near: 26, far: 150 } }, 7); b.shake(0.8); b.audio.play('bot_arm', { gain: 0.8, pitch: 0.5 }); }
    },
    onWin(b) { ship?.leave(); if (devil) devil.wild = false; b.skyTo({ ...mars.sky }, 4); },
  },
};
