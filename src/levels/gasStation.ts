import { Color } from 'three';
import type { LevelDef } from '../core/types';
import type { Surf } from '../core/sculpt';
import type { PropId } from '../core/catalog';
import { cracks, deg, speckle, Stage } from './kit';
import { cactus, mesa, powerLine, ridge, rock, stockShelf, grass } from './scenery';

type Item = readonly [PropId, number?];
const RED: Surf = ['paint', '#d8342b'], CREAM: Surf = ['paint', '#f3dfb6'], TEAL: Surf = ['paint', '#1f9c94'], STEEL: Surf = ['steel', '#b9bec4'], DARK: Surf = ['matte', '#2b2a30'];

/** Brighter than white, so tubes stay white under tone mapping. */
const NEON: Surf = ['glow', new Color(2.6, 0.75, 0.22) as never];

function canopy(st: Stage) {
  const f = st.at(-4, 0, -4), w = 14, d = 8.4, h = 4.7;
  f.art((s) => {
    s.rbox(CREAM, w, 0.75, d, 0.12, { p: [0, h + 0.37, 0] }, 2); s.box(RED, w + 0.06, 0.24, d + 0.06, { p: [0, h + 0.24, 0] }); s.box(TEAL, w + 0.05, 0.09, d + 0.05, { p: [0, h + 0.5, 0] });
    for (const x of [-3.4, 3.4]) for (const z of [-3.1, 3.1]) { s.box(CREAM, 0.42, h, 0.42, { p: [x, h / 2, z] }); s.box(RED, 0.46, 0.9, 0.46, { p: [x, 0.65, z] }); s.box(['paint', '#ffd23f'], 0.5, 0.2, 0.5, { p: [x, 0.1, z] }); }
    for (const x of [-3.4, 3.4]) { s.box(['matte', '#c9c2b4'], 1.3, 0.16, 7.4, { p: [x, 0.08, 0] }); s.box(['paint', '#ffd23f'], 1.36, 0.06, 7.46, { p: [x, 0.15, 0] }); }
  });
  for (const x of [-3.4, 3.4]) for (const z of [-3.95, 3.95]) f.breaks({ name: 'Parking Sensor', mat: 'metal', hp: 40, value: 4, bits: 1 }, (f) => f.art((s) => s.cyl(['paint', '#ffd23f'], 0.09, 0.09, 0.95, { p: [x, 0.6, z] }, 'y', 10)));
  for (const x of [-4.6, -1.6, 1.6, 4.6]) for (const z of [-2.2, 2.2]) f.breaks({ name: 'Dimmer', mat: 'glass', hp: 14, value: 4, bits: 2 }, (f) => f.art((s) => s.box(['glow', '#fff3cf'], 1.6, 0.03, 0.42, { p: [x, h - 0.015, z] }), false));
  for (const x of [-3.4, 3.4]) { for (const z of [-3.1, 3.1]) f.solid(0.46, h, 0.46, x, 0, z, 'metal'); f.solid(1.34, 0.18, 7.44, x, 0, 0); } f.solid(w, 0.75, d, 0, h, 0, 'metal');
  for (const [x, z] of [[-3.4, -1.45], [-3.4, 1.45], [3.4, -1.45], [3.4, 1.45]] as const) f.put('gas_pump', x, 0.18, z, { ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, v: z < 0 ? 0 : 1 });
  f.sign('LAST CHANCE GAS', 8.4, 0.92, 0, h + 1.31, d / 2 - 0.15, { bg: 'transparent', fg: '#ff5a2e' }, true); f.art((s) => { s.rbox(DARK, 8.8, 1.12, 0.08, 0.04, { p: [0, h + 1.31, d / 2 - 0.22] }, 1); for (const x of [-3.6, -1.2, 1.2, 3.6]) s.box(DARK, 0.05, 0.9, 0.05, { p: [x, h + 1.05, d / 2 - 0.29] }); for (const y of [0.77, 1.85]) s.box(NEON, 8.6, 0.035, 0.035, { p: [0, h + y, d / 2 - 0.16] }); for (const x of [-4.3, 4.3]) s.box(NEON, 0.035, 1.08, 0.035, { p: [x, h + 1.31, d / 2 - 0.16] }); });
}

function store(st: Stage) {
  const f = st.at(-3, 0, -17), w = 15.6, d = 7.6, h = 3.7, zc = -d / 2;
  f.art((s) => {
    s.box(['matte', '#cdb893'], w, 0.12, d, { p: [0, 0.05, zc] }); s.box(CREAM, w, h, 0.2, { p: [0, h / 2, -d] }); for (const sd of [-1, 1]) { s.box(CREAM, 0.2, h, d, { p: [sd * w / 2, h / 2, zc] }); s.box(TEAL, 0.24, 0.9, d + 0.04, { p: [sd * w / 2, 0.45, zc] }); }
    s.box(CREAM, w + 0.2, h - 2.66, 0.24, { p: [0, (h + 2.66) / 2, 0] }); s.box(RED, w + 0.6, 0.34, 0.5, { p: [0, h + 0.1, 0.1] }); s.box(['paint', '#ffd23f'], w + 0.62, 0.08, 0.52, { p: [0, h - 0.12, 0.1] });
    for (const x of [-7.65, -5.55, -3.45, -1.35, -0.3, 0.78, 2.9, 5, 7.1, 7.65]) s.box(STEEL, 0.09, 2.7, 0.14, { p: [x, 1.35, 0] });
    s.box(TEAL, 6.3, 0.18, 0.2, { p: [-4.5, 0.09, 0] }); s.box(TEAL, 6.9, 0.18, 0.2, { p: [4.2, 0.09, 0] });
  });
  for (let e = 0; e < 5; e++) f.breaks({ name: 'Partly Sunny', mat: 'fabric', hp: 30, value: 5, bits: 3, soft: true }, (f) => f.art((s) => { for (let i = Math.round(e * 5.2); i < Math.round((e + 1) * 5.2); i++) { const x = -w / 2 + (i + 0.5) * (w / 26); s.box(['matte', i % 2 ? '#fff0d0' : '#d8342b'], w / 26 + 0.002, 0.04, 1.5, { p: [x, 2.95, 0.78], r: [0.28, 0, 0] }); s.box(['matte', i % 2 ? '#fff0d0' : '#d8342b'], w / 26 + 0.002, 0.2, 0.03, { p: [x, 2.67, 1.49] }); } }));
  // the fridges, a door at a time
  for (let i = 0; i < 6; i++) f.breaks({ name: 'Cold Case', mat: 'glass', hp: 70, value: 10, bits: 5, bursts: [['soda', 20]], throws: Object.fromEntries([0, 1, 2, 3].map((r) => [`r${r}`, { out: -1.4 - r * 0.5, up: 1 + r * 0.4, spin: 3, mass: 12, sound: 'clank' as const }])) }, (f) => f.art((s) => { const a = i ? -7.02 + i * 1.14 : -7.1, c = i < 5 ? -5.88 + i * 1.14 : -0.1; for (let r = 0; r < 4; r++) s.bit(`r${r}`).box(DARK, c - a, 0.575, 0.3, { p: [(a + c) / 2, 0.3375 + r * 0.575, -d + 0.25] }).box(['glow', '#bfe9ff'], 1, 0.475, 0.02, { p: [-6.45 + i * 1.14, 0.5375 + r * 0.475, -d + 0.41] }); s.bit(''); for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) s.cyl(['paint', st.pick(['#e8483c', '#3f9f5a', '#ffd23f', '#3f7fd0', '#f08a2e'])], 0.045, 0.045, 0.26, { p: [-6.83 + i * 1.14 + k * 0.127, 0.5 + r * 0.46, -d + 0.46] }, 'y', 6); }));
  f.art((s) => { s.box(['matte', '#8d8478'], w, 0.2, d, { p: [0, h, zc] }); }, false);
  for (const x of [-4.5, 0, 4.5]) f.breaks({ name: 'Dimmer', mat: 'glass', hp: 14, value: 4, bits: 2 }, (f) => f.art((s) => s.box(['glow', '#fff3d0'], 1.8, 0.04, 0.5, { p: [x, h - 0.13, zc] }), false));
  f.breaks({ name: 'Conditions Apply', mat: 'metal', hp: 120, value: 15, sound: 'gong_tin', bursts: [['steam', 14]] }, (f) => f.art((s) => s.box(STEEL, 1.6, 0.9, 1.2, { p: [5, h + 0.5, zc - 1] }), false)); f.breaks({ name: 'Exhausted', mat: 'metal', hp: 35, value: 5 }, (f) => f.art((s) => s.cyl(STEEL, 0.2, 0.2, 0.9, { p: [2.5, h + 0.5, zc - 1.6] }, 'y', 10), false));
  f.solid(w, h, 0.24, 0, 0, -d); for (const sd of [-1, 1]) f.solid(0.24, h, d, sd * w / 2, 0, zc); f.solid(w, h - 2.66, 0.24, 0, 2.66, 0, 'metal'); f.solid(w, 0.2, d, 0, h - 0.1, zc, 'metal').solid(w, 0.11, d - 0.2, 0, 0, zc);
  f.solid(6.3, 0.18, 0.2, -4.5, 0, 0).solid(6.9, 0.18, 0.2, 4.2, 0, 0);
  for (const x of [-6.6, -4.5, -2.4, 1.84, 3.95, 6.05]) f.put('glass_pane', x, 0.182, 0, { v: 1 }); f.put('glass_door', 0.24, 0.112, 0);
  f.sign('BOOTS  BAIT  GAS  REGRET', 7.4, 0.6, -2.8, 3.24, 0.14, { bg: '#fff0d0', fg: '#1f7f78' });
  const junk: Record<string, readonly Item[]> = { a: [['can', 0], ['jar', 0], ['can', 1], ['can', 2]], b: [['bottle_wine', 0], ['bottle_beer', 0], ['bottle_wine', 1], ['bottle_beer', 1]], c: [['jug_glass'], ['jar', 1], ['paint_can', 1]], d: [['candy_jar'], ['can', 0], ['jar', 1]] };
  for (const [i, x] of [-6.2, -3.6, -1].entries()) stockShelf(f.at(x, 0.11, -3.2), [junk.c!, junk.a!, junk.b!, i % 2 ? junk.d! : junk.a!], { max: 6 });
  f.put('vending_machine', 3.4, 0.11, -d + 0.65); f.put('vending_machine', 4.6, 0.11, -d + 0.65, { v: 1 }); f.put('atm', 6.7, 0.11, -d + 0.6); f.put('slot_machine', 6.95, 0.11, -4.4, { ry: -Math.PI / 2 });
  const c = f.at(4.6, 0.11, -3.6); c.breaks({ name: 'Out of Change', hp: 160, value: 15, bits: 5 }, (c) => { c.boards(4, ['wood', '#8f5a34'], 2.6, 0.95, 0.7, 0, 0, 0, { mat: 'wood' }).boards(4, STEEL, 2.7, 0.05, 0.8, 0, 0.95, 0, { mat: 'metal' }); }); c.put('lucky_cat', -0.9, 1, 0); c.put('candy_jar', -0.3, 1, 0.1); c.put('lava_lamp', 0.4, 1, 0); c.put('gumball_machine', 1.75, 0, 0.1);
  st.at(2.4, h + 0.1, -18.4, deg(62)).put('boot_sign', 0, 0, 0); st.b.lamp([-3, 2.2, -20.6], 0xffe2b0, 9, 13);
}

function billboard(st: Stage) {
  const f = st.at(-17.5, 0, -12, deg(38));
  f.breaks({ name: 'Distant Relative', hp: 300, value: 30, bits: 7, mass: 400, pitch: 0.6 }, (f) => {
  f.art((s) => { for (const x of [-2.6, 2.6]) s.cyl(['wood', '#5d4330'], 0.14, 0.18, 7, { p: [x, 3.5, -0.2] }, 'y', 8); s.box(['wood', '#4c3626'], 8, 3.6, 0.16, { p: [0, 5.2, 0] }); s.box(['wood', '#7d5b3e'], 8.2, 0.12, 0.7, { p: [0, 3.3, 0.35] });
    s.sign('NEXT GAS\n214 MILES', 7.7, 3.3, { bg: '#1f7f78', fg: '#fff0d0', key: 'bb', draw: (g, w, h) => { g.fillStyle = '#f5a53b'; g.beginPath(); g.arc(w * 0.5, h * 1.02, h * 0.62, 0, 7); g.fill(); g.fillStyle = '#d8342b'; g.fillRect(0, h * 0.9, w, h * 0.1); } }, { p: [0, 5.2, 0.1] }); });
  // You can shoot between the posts, and walk.
  for (const x of [-2.6, 2.6]) f.solid(0.36, 7, 0.36, x, 0, -0.2, 'wood'); f.solid(8, 3.6, 0.2, 0, 3.4, 0, 'wood');
  });
}

export const gasStation: LevelDef = {
  id: 'gas_station', name: 'Last Chance Gas', blurb: 'No smoking. No naked flames. Nobody mentioned bazookas.', space: 'outdoor', accent: '#ff6a3a',
  poster: 'radial-gradient(circle at 74% 50%, #fff0b8 0 7%, #ffb648 8% 10%, transparent 30%), linear-gradient(#fff0d0 0 60%, #d8342b 60%) 20% 46%/48% 9% no-repeat, linear-gradient(90deg, #fff0d0 0 5%, transparent 5% 95%, #fff0d0 95%) 23% 74%/34% 26% no-repeat, linear-gradient(#d8342b, #d8342b) 30% 71%/5% 13% no-repeat, linear-gradient(#8d4030, #6a2a26) 100% 60%/18% 22% no-repeat, linear-gradient(#a3523a, #7a3428) 82% 62%/12% 13% no-repeat, linear-gradient(#5a3a86 0%, #d8527a 34%, #ff8f4a 65%, #c4703c 66%, #8a4a2c 100%)',
  sky: { top: 0x4a4fae, horizon: 0xee8850, ground: 0xb06a42, sun: [0.72, 0.36, 0.3], sunColor: 0xffb070, sunIntensity: 3.2, ambient: 0xffd9e0, ambientIntensity: 1.05, fog: { color: 0xee8f60, near: 70, far: 420 } },
  spawn: { p: [1.5, 0, 9.5], yaw: deg(4) }, bounds: { min: [-25, 0, -31], max: [25, 20, 19] },
  fuse: 2.6, // one bullet used to do two stars' worth
  build(b) {
    const st = new Stage(b, 33), f = st.root;
    // ── highway to the horizon ──
    f.art((s) => {
      s.box(['matte', '#46434a'], 8, 0.04, 420, { p: [17.5, 0, -150] }); for (const x of [13.75, 21.25]) s.box(['matte', '#f5ead0'], 0.14, 0.046, 420, { p: [x, 0, -150] }); for (let i = 0; i < 46; i++) s.box(['matte', '#ffc83a'], 0.16, 0.046, 2.6, { p: [17.5, 0, 38 - i * 6] });
      s.box(['matte', '#8c8279'], 24, 0.03, 22, { p: [-2, 0, -5.4] }); s.box(['matte', '#8c8279'], 5, 0.03, 8, { p: [11.8, 0, 3] });
      for (let i = 0; i < 7; i++) s.box(['matte', '#7d746c'], 24, 0.032, 0.05, { p: [-2, 0, 4 - i * 3.2] });
      for (let i = 0; i < 6; i++) s.box(['matte', '#fff0d0'], 0.1, 0.034, 3.2, { p: [-9.5 + i * 2.6, 0, -14.4] });
      for (const [x, z, r] of [[-0.8, -3, 0.5], [-7, 1, 0.6], [5, -9, 0.8]] as const) s.cyl(['ceramic', '#2c2a30'], r, r, 0.034, { p: [x, 0, z], s: [1.3, 1, 0.8] }, 'y', 14);
    }, false);
    canopy(st); store(st); billboard(st);

    // ── things that really should not be next to each other ──
    f.put('car_sedan', -4.05, 0, -3.8, { v: 0 }); f.put('car_sports', 2.35, 0, -4.4, { ry: Math.PI, v: 1 }); f.put('pickup', -10.3, 0, -4.2, { ry: deg(8), v: 0 });
    f.put('fuel_truck', 8.7, 0, -9.4, { ry: deg(-14) }); f.put('gas_sign', 10.4, 0, 1.6, { ry: deg(-22) });
    f.put('car_sedan', 16, 0, -16, { v: 1 }); f.put('car_sports', 19.3, 0, 1.5, { ry: Math.PI, v: 0 }); f.put('pickup', 15.6, 0, -27, { v: 1 });
    f.put('ice_machine', -12.6, 0, -17.6, { ry: deg(24) }); f.put('water_tower', -19.5, 0, -24.5);
    const cage = st.at(6.4, 0, -15.9);
    cage.breaks({ name: 'Obviously', mat: 'metal', hp: 90, value: 15, bits: 5, piece: 1 }, (cage) => { cage.art((s) => { for (const x of [-1.05, 1.05]) for (const z of [-0.4, 0.4]) s.box(STEEL, 0.05, 1.5, 0.05, { p: [x, 0.75, z] }); for (const y of [0.05, 0.76, 1.5]) for (const z of [-0.4, 0.4]) s.box(STEEL, 2.1, 0.04, 0.04, { p: [0, y, z] }); s.box(STEEL, 2.1, 0.04, 0.84, { p: [0, 0.74, 0] }); s.box(RED, 2.2, 0.05, 0.94, { p: [0, 1.52, 0] }); });
    cage.solid(2.1, 0.04, 0.84, 0, 0.72, 0, 'metal').solid(2.2, 0.05, 0.94, 0, 1.5, 0, 'metal').sign('PROPANE. OBVIOUSLY.', 1.9, 0.26, 0, 1.68, 0.44, { bg: '#fff0d0', fg: '#d8342b' }); });
    cage.row([['propane_tank']], 5, -0.8, 0.8, 0, 0.0, { s: 0.92 }); cage.row([['propane_tank']], 5, -0.8, 0.8, 0.762, 0.0, { s: 0.92 });
    f.put('propane_big', -14.6, 0, -9.6, { ry: deg(38) });
    const dump = st.at(-13.6, 0, 2.2, deg(20)); dump.grid('barrel_fuel', 3, 2, 0.72, 0.74, 0, 0, 0, { spin: 3 }); dump.stack('barrel_fuel', 2, 0, 0.9, 0, { spread: 1.2 }); dump.put('barrel_toxic', 1.7, 0, 0.6); dump.put('jerry_can', -1.5, 0, 0.7); dump.put('jerry_can', -1.85, 0, 0.45, { ry: 0.7 });
    f.put('barrel_fuel', 5.7, 0, 1.6); f.put('barrel_fuel', 6.45, 0, 1.2); f.put('barrel_fuel', 6, 0, 0.75); f.put('jerry_can', 5.1, 0, 1.2, { ry: 0.6 }); f.put('jerry_can', -0.6, 0.182, -6.6, { ry: 1.2 }); f.put('fire_extinguisher', -7.4, 0.18, -4);
    f.put('generator', 9.2, 0, -18.6, { ry: -0.4 }); f.put('porta_potty', 7.4, 0, -21.6, { ry: 0.3 }); f.put('porta_potty', 8.8, 0, -21.4, { ry: 0.12 }); f.put('transformer', -14.2, 0, -21.4, { ry: 0.5 });
    f.put('mailbox', 12.3, 0, 7.8, { ry: -0.6 }); f.put('hydrant', 11.7, 0, -4.6); f.put('street_lamp', 12.6, 0, -8.6, { ry: Math.PI }); f.put('street_lamp', 12.6, 0, 10.5, { ry: Math.PI });
    f.put('tube_guy', -9.4, 0, 6.4, { ry: 0.3 }); f.put('tube_guy', 7.6, 0, 6.2, { ry: -0.3, v: 1 });
    const pal = st.at(-3.4, 0, 4.4, deg(16)); pal.put('pallet', 0, 0, 0); pal.stack('paint_can', 4, 0, 0.153, 0.1, { vs: [0, 1, 2] }); f.put('crate_wood', -1.7, 0, 4.7, { ry: 0.3 }); f.row([['bottle_beer'], ['can'], ['bottle_beer', 1]], 3, -1.86, -1.54, 0.606, 4.7);
    f.put('toilet', -12, 0, 9.4, { ry: 0.8 }); f.put('tv_old', -12.9, 0, 8.8, { ry: 0.9 }); f.put('crate_wood', 13, 0, -13.2); f.put('watermelon', 13, 0.606, -13.2);

    // stacks of old tyres: the only landscaping budget
    for (const [x, z, v] of [[-11, -11.6, 2], [-11.9, -11.3, 1], [-11.5, -10.5, 0], [9.6, 9.2, 0]] as const) f.put('tyre_stack', x, 0, z, { v });
    for (const [x, z, h] of [[-15.5, 10, 3.4], [-22, 3, 4.2], [10.4, -26, 3.6], [23.6, -8, 3.2], [24, 12, 4], [-8, -28.5, 3], [-23.5, -17, 3.8], [-9.5, 16.5, 2.8], [6.4, 17.6, 2.4]] as const) cactus(st.at(x, 0, z, x), h);
    for (let i = 0; i < 16; i++) { const a = st.r(0, 6.28), r = st.r(34, 70), x = Math.sin(a) * r, z = Math.cos(a) * r; if (x < 12 || x > 23) cactus(st.at(x, 0, z, a), st.r(3, 5), true); }
    for (const [x, z, r] of [[-20, 8, 1.1], [-24, -5, 1.4], [23.7, 4, 0.8], [11.2, -22, 0.7], [-17, 16, 0.9], [24, -20, 1.3], [-12, -29, 1], [9.4, 13.4, 0.35], [-7, 11, 0.3]] as const) rock(st.at(x, 0, z, z), r, '#8a4a34', '#d99a6a');
    grass(st, 240, -32, 32, -40, 24, ['#b8a25a', '#8f9a52', '#c9b26a'], 0.3, (x, z) => !(x > 12.8 && x < 22) && !(x > -14 && x < 10 && z < 5.6 && z > -26));
    powerLine(st, [[24.5, 40], [24.5, 8], [24.5, -26], [24.5, -60], [24.5, -94], [24.5, -128]], 9);
    for (const [x, z, w, h] of [[-90, -150, 70, 46], [-38, -190, 46, 62], [62, -200, 90, 50], [118, -120, 60, 38], [-150, -60, 80, 44], [140, 10, 70, 40], [-120, 60, 80, 36], [10, 170, 120, 40], [-4, -230, 40, 34]] as const) mesa(st.at(x, -1, z, x), w, h);
    ridge(st, 300, -1.9, 1.9, 10, 38, '#8f4f5e', 44, 0.5);
    b.lamp([-4, 2.6, -4], 0xffe6b4, 7, 12); // well below the soffit: half a metre under it, it burned a white hole in the canopy
    st.outer(700, '#c98a55');
    st.ground(76, '#c98a55', 'dirt', (g, px, m, rng) => { speckle(g, px, m, rng, ['#b87743', '#d99c64', '#e2ab74', '#a9683a'], 1800, 0.2, 2.2, 0.22); speckle(g, px, m, rng, ['#7a4a2c', '#f0c491'], 1400, 0.02, 0.09, 0.5); cracks(g, px, rng, 60, 'rgba(120,66,36,0.4)'); });
    st.finish();
  },
};
