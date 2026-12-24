import * as THREE from 'three';
import type { HitInfo, LevelDef, Prop, WorldApi } from '../core/types';
import { rand } from '../core/math';
import { fling, sc, v3 } from '../props/boom/kit';
import { at } from '../props/smash/util';
import { lands } from '../props/landmarks';
import { deg, type Frame, speckle, Stage } from './kit';
import { boardFence, bush, duelingTree, gongFrame, grass, hayBale, house, plankRail, plateRack, powerLine, ridge, rock, stump, tree } from './scenery';

const PLANKS = ['#c79a68', '#b98a58', '#d2a674', '#ad7f50'];

function shed(st: Stage) {
  const f = st.at(-11.5, 0, -9.5, deg(38)), w = 4.2, d = 3.2, h = 2.4;
  f.breaks({ name: 'Man Cave', hp: 420, value: 15, bits: 9, mass: 600, pitch: 0.6 }, (f) => {
  f.art((s) => {
    for (let i = 0; i < 24; i++) { const x = -w / 2 + (i + 0.5) * (w / 24); if (Math.abs(x) > 0.72) s.box(['wood', st.pick(['#a8443a', '#b54c40', '#9c3d35'])], w / 24 - 0.012, h, 0.05, { p: [x, h / 2, d / 2] }); }
    for (const sd of [-1, 1]) s.box(['wood', '#94382f'], 0.05, h, d, { p: [sd * w / 2, h / 2, 0] });
    s.box(['matte', '#2a1512'], 1.5, 2.1, 0.02, { p: [0, 1.05, d / 2 - 0.1] }); s.box(['wood', '#a8443a'], 1.5, 0.32, 0.05, { p: [0, h - 0.16, d / 2] });
    for (const [a, b, c, e] of [[0.12, h, -w / 2, h / 2], [0.12, h, w / 2, h / 2], [0.1, 2.1, -0.78, 1.05], [0.1, 2.1, 0.78, 1.05]] as const) s.box(['matte', '#fbf1dc'], a, b, 0.09, { p: [c, e, d / 2 + 0.02] });
    s.box(['matte', '#fbf1dc'], 1.66, 0.1, 0.09, { p: [0, 2.12, d / 2 + 0.02] });
    const pk = 1.15, sl = Math.hypot(w / 2, pk) + 0.35, a = Math.atan2(pk, w / 2);
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) s.box(['matte', st.pick(['#5d6470', '#525a66', '#69707c'])], sl / 6 + 0.03, 0.07, d + 0.6, { p: [sd * ((i + 0.5) / 6) * (w / 2 + 0.3), h + pk - ((i + 0.5) / 6) * (pk + 0.16) + 0.05, 0], r: [0, 0, -sd * (a + 0.06)] });
    for (let i = 0; i < 9; i++) { const x = -w / 2 + (i + 0.5) * (w / 9), hh = pk * (1 - Math.abs(x) / (w / 2)); s.box(['wood', '#b54c40'], w / 9 - 0.01, hh + 0.1, 0.05, { p: [x, h + hh / 2, d / 2] }); }
    s.torus(['steel', '#cfd3d6'], 0.12, 0.02, { p: [0, 2.72, d / 2 + 0.05], r: [0, 0, Math.PI] }, Math.PI, 10);
  });
  // An open door, a wagon wheel and a horseshoe: instant shed.
  f.breaks({ name: 'Open Door Policy', hp: 65, value: 3, bits: 3 }, (f) => f.art((s) => {
    s.box(['wood', '#b54c40'], 0.72, 2, 0.05, { p: [-1.1, 1.02, d / 2 + 0.12] }); s.box(['matte', '#fbf1dc'], 0.09, 1.9, 0.02, { p: [-1.1, 1.02, d / 2 + 0.16], r: [0, 0, 0.32] });
  }));
  f.breaks({ name: 'Third Wheel', hp: 40, value: 3 }, (f) => f.art((s) => {
    s.torus(['wood', '#7b5433'], 0.42, 0.045, { p: [1.45, 0.5, d / 2 + 0.12], r: [-0.12, 0, 0] }, Math.PI * 2, 18); for (let i = 0; i < 4; i++) s.box(['wood', '#7b5433'], 0.8, 0.035, 0.035, { p: [1.45, 0.5, d / 2 + 0.12], r: [0, 0, (i * Math.PI) / 4] });
  }));
  f.solid(w, h, d, 0, 0, 0, 'wood');
  f.sign('MAN CAVE\n(NO GNOMES)', 1.05, 0.42, 1.3, 1.75, d / 2 + 0.06, { dull: true, bg: '#f4e3b8', fg: '#5a2018', border: '#5a2018' });
  });
}

function picnicTable(st: Stage, x: number, z: number, ry: number) {
  const f = st.at(x, 0, z, ry);
  f.breaks({ name: 'Rained Off', hp: 110, value: 6, bits: 6 }, (f) => {
  f.art((s) => {
    for (let i = 0; i < 5; i++) s.box(['wood', i % 2 ? '#b98350' : '#c79060'], 2, 0.045, 0.145, { p: [0, 0.7375, (i - 2) * 0.155] });
    for (const sd of [-1, 1]) { for (const k of [-1, 1]) s.box(['wood', i2(k)], 2, 0.045, 0.14, { p: [0, 0.44, sd * 0.72 + k * 0.075] }); for (const e of [-0.75, 0.75]) s.box(['wood', '#8c5f38'], 0.05, 0.92, 0.09, { p: [e, 0.36, sd * 0.42], r: [-sd * 0.52, 0, 0] }); }
    for (const e of [-0.75, 0.75]) { s.box(['wood', '#8c5f38'], 0.05, 0.09, 1.65, { p: [e, 0.4, 0] }); s.box(['wood', '#8c5f38'], 0.05, 0.08, 0.75, { p: [e, 0.68, 0] }); }
  });
  f.solid(2, 0.05, 0.78, 0, 0.71, 0, 'wood'); for (const sd of [-1, 1]) f.solid(2, 0.06, 0.3, 0, 0.403, sd * 0.72, 'wood'); for (const e of [-0.75, 0.75]) f.solid(0.08, 0.7, 0.5, e, 0, 0, 'wood');
  });
  return { f, y: 0.762, bench: 0.465 };
}
const i2 = (k: number) => (k > 0 ? '#c79060' : '#b98350');

function washingLine(st: Stage) {
  const x = 9.6, z0 = -14, z1 = -8;
  st.root.breaks({ name: 'Dry Spell', mat: 'metal', hp: 65, value: 4, bits: 4 }, (f) => {
  f.art((s) => {
    for (const z of [z0, z1]) { s.cyl(['paint', '#e9e4d8'], 0.045, 0.05, 2.3, { p: [x, 1.15, z] }, 'y', 8); s.box(['paint', '#e9e4d8'], 1.1, 0.06, 0.06, { p: [x, 2.25, z] }); }
    for (const k of [-0.45, 0.45]) s.pipe(['matte', '#f5f0e2'], [[x + k, 2.27, z0], [x + k, 2.12, (z0 + z1) / 2], [x + k, 2.27, z1]], 0.008, 10, 3);
  });
    const hang = (k: number, z: number, w: number, h: number, c: string, extra?: 'shirt' | 'pants' | 'polka') => {
      f.breaks({ name: extra === 'polka' ? 'Weather Balloons' : extra === 'pants' ? 'Slacker' : extra === 'shirt' ? 'Short Notice' : 'Clean Sheet', mat: 'fabric', hp: 18, value: 2, bits: 2, soft: true }, (f) => f.art((s) => {
      const y = 2.13; s.box(['matte', c], 0.018, h, w, { p: [x + k, y - h / 2, z], r: [0, 0, st.r(-0.05, 0.05)] });
      if (extra === 'shirt') for (const e of [-1, 1]) s.box(['matte', c], 0.018, 0.34, 0.24, { p: [x + k, y - 0.2, z + e * (w / 2 + 0.06)], r: [e * 0.5, 0, 0] });
      if (extra === 'pants') s.box(['matte', '#8fae5c'], 0.022, h * 0.62, 0.05, { p: [x + k, y - h * 0.7, z] });
      if (extra === 'polka') for (let i = 0; i < 9; i++) s.cyl(['matte', '#ff5a6e'], 0.05, 0.05, 0.024, { p: [x + k, y - 0.12 - (i % 3) * 0.16, z + (Math.floor(i / 3) - 1) * 0.2] }, 'x', 8);
      for (const e of [-0.35, 0.35]) s.box(['wood', '#e0b878'], 0.03, 0.09, 0.02, { p: [x + k, y + 0.01, z + e * w] });
      }));
    };
    hang(-0.45, -13, 1.35, 1.25, '#f7f4ea'); hang(-0.45, -11.4, 0.62, 0.72, '#e8483c', 'shirt'); hang(-0.45, -10, 0.72, 0.54, '#fff3f0', 'polka'); hang(-0.45, -9, 0.6, 0.7, '#3f7fd0', 'shirt');
    hang(0.45, -12.6, 0.55, 0.95, '#3d5a92', 'pants'); hang(0.45, -10.8, 1.5, 1.3, '#ffd35c'); hang(0.45, -9.1, 0.5, 0.9, '#54607a', 'pants');
  for (const z of [z0, z1]) f.solid(0.1, 2.3, 0.1, x, 0, z, 'metal');
  });
}

/** What was under the lid. */
function dinner(p: Prop, h: HitInfo, w: WorldApi) {
  const c = at(p, -0.2, 0.95, 0), go = (k: number, up: number) => v3(h.dir.x * k + rand(-1.6, 1.6), up * rand(0.7, 1.2), h.dir.z * k + rand(-1.6, 1.6)), spot = () => c.clone().add(v3(rand(-0.25, 0.25), rand(0, 0.12), rand(-0.2, 0.2)));
  for (let i = 0; i < 6; i++) fling(w, `coal-${i % 3}`, () => sc().ico([i % 3 ? 'glow' : 'matte', i % 3 ? new THREE.Color(1.5, 0.42, 0.08).getHex() : '#2a2624'], 0.05, 0).build(), spot(), go(1.4, 3.6), { life: rand(3, 5), mass: 0.3 });
  for (let i = 0; i < 2; i++) fling(w, 'sausage', () => sc().capsule(['paint', '#9c4a2a'], 0.026, 0.15, {}, 'x').box(['matte', '#3a1c12'], 0.012, 0.008, 0.045, { p: [-0.04, 0.024, 0], r: [0, 0.5, 0] }).box(['matte', '#3a1c12'], 0.012, 0.008, 0.045, { p: [0.04, 0.024, 0], r: [0, 0.5, 0] }).build(), spot(), go(1, 5.5), { life: 11, mass: 0.2, spin: 12, onUpdate: lands(w, 'thud', 0.15) });
  w.audio.play('clank', { pos: p.center, gain: 1, pitch: 0.7 }); w.audio.play('hiss', { pos: p.center, gain: 0.35, pitch: 1.3 }); w.fx.smoke(c, v3(0, 1.2, 0), 0.8, 0x6a625c, 2);
}

export const backyard: LevelDef = {
  id: 'backyard', name: 'The Backyard', blurb: 'Tins. Bottles. A toilet nobody will explain. Everyone starts somewhere.', space: 'outdoor', accent: '#ffb545',
  poster: 'radial-gradient(circle at 24% 46%, #fff3c4 0 7%, #ffd98a 8% 14%, transparent 34%), linear-gradient(90deg, transparent 0 8%, #7b4a2e 8% 9.4%, transparent 9.4% 90%, #7b4a2e 90% 91.4%, transparent 91.4%) 0 100%/100% 34% no-repeat, linear-gradient(#a8713f, #8a5830) 0 74%/100% 5% no-repeat, linear-gradient(#4b7a35, #35592a) 0 100%/100% 32% no-repeat, linear-gradient(#5aa0e0 0%, #ffd9a0 48%, #ff9d55 66%, #6f8f3c 67%)',
  sky: { top: 0x2f9fe8, horizon: 0xffc274, ground: 0x7d7a48, sun: [-0.8, 0.4, 0.2], sunColor: 0xffb765, sunIntensity: 4.6, ambient: 0xc4d4ff, ambientIntensity: 0.95, fog: { color: 0xffcb92, near: 40, far: 260 } },
  spawn: { p: [0, 0, 8], yaw: 0 }, bounds: { min: [-16.4, 0, -25.4], max: [16.4, 20, 11.4] },
  build(b) {
    const st = new Stage(b, 11), f = st.root;

    // ── hero: the fence of bottles, 7 m out ──
    const y = plankRail(st.at(0, 0, 2), 7.4), mix = [['bottle_beer', 0], ['can', 0], ['bottle_wine', 0], ['can', 1], ['jar', 0], ['bottle_beer', 1], ['can', 2], ['jug_glass', 0]] as const;
    f.row(mix, 17, -3.45, 3.45, y, 2, { s: 1.25, jit: 0.03, spin: 0.8 });
    stump(st.at(-5.2, 0, 0.2)); f.put('watermelon', -5.2, 0.512, 0.2); stump(st.at(5.1, 0, 0.4), 0.36, 0.62); f.put('garden_gnome', 5.1, 0.632, 0.4, { ry: -0.5 });

    // ── picnic (left) ──
    const p = picnicTable(st, -6.3, -4.2, deg(24));
    p.f.put('watermelon', -0.6, p.y, 0.05); p.f.put('jug_glass', -0.12, p.y, -0.12); p.f.put('jar', 0.18, p.y, 0.14); p.f.put('bottle_wine', 0.42, p.y, -0.1, { v: 1 }); p.f.put('bottle_beer', 0.6, p.y, 0.16); p.f.put('bottle_beer', 0.78, p.y, -0.06, { v: 1 }); p.f.put('can', -0.2, p.y, 0.22, { v: 1 }); p.f.put('pumpkin', 0.5, p.bench, 0.72, { s: 0.8 });

    // ── crate stack with a can pyramid, and the surprise tucked behind ──
    const c = st.at(5.4, 0, -4.6, deg(-14));
    c.stack('crate_wood', 3, 0, 0, 0, { levels: 2, spread: 1.04 }); c.ziggurat('can', 7, 0, 1.206, 0, { vs: [0, 1, 2] });
    c.put('barrel_fuel', 0.1, 0, -1); c.put('barrel_fuel', 0.85, 0, -1.15); c.put('jerry_can', -0.62, 0, -1, { ry: 0.5 });

    // ── junk corner (right) ──
    const j = st.at(10.6, 0, -3.2, deg(-42));
    j.put('crate_wood', 0, 0, 0); j.put('tv_old', 0, 0.606, 0); j.put('toilet', -1.5, 0, 0.1, { ry: 0.3 }); j.put('cardboard_box', 1.05, 0, 0.1, { ry: 0.2 }); j.put('cardboard_box', 1.05, 0.406, 0.1, { ry: -0.15, s: 0.8 }); j.put('lava_lamp', -1, 0, 0.75); j.put('paint_can', 1.5, 0, 0.7, { v: 1 }); j.put('paint_can', 1.78, 0, 0.55, { v: 2 });

    // ── BBQ ──
    const q = st.at(-9.6, 0, -0.4, deg(55));
    q.breaks({ name: 'Well Done', mat: 'metal', hp: 90, value: 12, sound: 'gong_tin', bursts: [['embers', 26], ['dust', 14]], also: dinner, throws: { lid: { out: 1.4, up: 8.5, spin: 9, mass: 6, life: 10, sound: 'clank' }, pan: { out: 1.6, up: 1.8, spin: 3, mass: 14, sound: 'clank' }, shelf: { up: 2.4, spin: 4, mass: 4 } } }, (q) => q.art((s) => {
      const half = (a: number) => new THREE.SphereGeometry(0.42, 16, 6, 0, Math.PI * 2, a, Math.PI / 2), at = { p: [0, 0.88, 0], s: [1.25, 0.72, 0.9] } as const; s.bit('pan').geo(['paint', '#d23a2e'], half(Math.PI / 2), at).bit('lid').geo(['paint', '#d23a2e'], half(0), at).box(['wood', '#7a4e2c'], 0.3, 0.035, 0.035, { p: [0, 1.06, 0.36] }).bit('pan'); s.cyl(['chrome', '#dddddd'], 0.53, 0.53, 0.03, { p: [0, 0.88, 0], s: [1, 1, 0.75] }, 'y', 20);
      s.bit(''); for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) s.cyl(['gunmetal', '#3a3a40'], 0.018, 0.018, 0.72, { p: [x, 0.36, z] }, 'y', 6);
      s.bit('shelf').box(['wood', '#b07b46'], 0.5, 0.03, 0.4, { p: [0.78, 0.83, 0] }).bit(''); s.cyl(['rubber', '#222'], 0.1, 0.1, 0.05, { p: [-0.34, 0.1, -0.22] }, 'x', 12); s.cyl(['rubber', '#222'], 0.1, 0.1, 0.05, { p: [-0.34, 0.1, 0.22] }, 'x', 12);
    }).solid(0.95, 1.18, 0.7, 0, 0, 0, 'metal').solid(0.5, 0.03, 0.4, 0.78, 0.815, 0, 'wood'));
    q.put('propane_tank', -0.95, 0, 0.1); q.put('jar', 0.72, 0.848, 0.05); q.put('jar', 0.9, 0.848, -0.06, { v: 1 });

    // ── the steel: spread sideways so 8, 10, 11, 12 and 18 m all show at once, even on an upright phone, above the bottles ──
    gongFrame(st.at(-2.05, 0, 0, deg(4)), 2.3, 2.2, [1, 2], 'SHOOT THE STEEL');
    plateRack(st.at(1.95, 0, -2, deg(-3))); duelingTree(st.at(-0.15, 0, -3)); gongFrame(st.at(2.35, 0, -4.2, deg(-4)), 2.5, 2.6, [3, 4, 2]); gongFrame(st.at(5.1, 0, -10, deg(-10)), 2.4, 2.75, [2, 3, 1]);
    // ── and the rest of the range, back to 27 m ──
    f.put('target_paper', -7.4, 0, -10.6, { ry: 0.3 }); f.put('target_spinner', 0.7, 0, -7.5); f.put('target_paper', -3.8, 0, -9.5); f.put('target_popup', 2.4, 0, -11.5); f.put('target_steel', 0.8, 0, -14); f.put('target_paper', -1.7, 0, -17.5); f.put('target_steel', 3.4, 0, -18.5);
    for (const [x, z, r] of [[-3, -20.6, 0.06], [-1.65, -20.5, -0.05], [-0.3, -20.6, 0.02], [1.05, -20.55, 0.05], [2.4, -20.6, -0.04], [3.75, -20.5, 0.03]] as const) hayBale(st.at(x, 0, z, r));
    for (const [x, z] of [[-2.3, -20.6], [-0.95, -20.55], [0.4, -20.6], [1.75, -20.55], [3.05, -20.55]] as const) hayBale(st.at(x, 0.7, z));
    f.row([['pumpkin'], ['bottle_wine'], ['watermelon'], ['bottle_wine', 1], ['pumpkin']], 5, -2.3, 3.05, 1.403, -20.56);

    // ── gnome pond ──
    const g = st.at(-3.2, 0, -14.2);
    g.art((s) => { s.cyl(['ceramic', '#3aa4cf'], 1.5, 1.5, 0.03, { p: [0, 0.04, 0], s: [1.2, 1, 0.8] }, 'y', 24); s.cyl(['ceramic', '#79d0e6'], 0.9, 0.9, 0.03, { p: [-0.3, 0.048, 0.1], s: [1.2, 1, 0.7] }, 'y', 18); }, false);
    for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283; rock(g.at(Math.cos(a) * 1.85, 0, Math.sin(a) * 1.25, a), st.r(0.17, 0.27), '#7b766c', '#cfc8b8', 0.7); }
    for (const [x, z, r, v] of [[-2.55, 0.9, 0.6, 0], [-1.6, 1.75, 0.3, 1], [-0.4, 2, 0, 2], [0.9, 1.9, -0.3, 0], [2.5, 1.1, -0.7, 1]] as const) g.put('garden_gnome', x, 0, z, { ry: r, v });
    for (const [x, z, r] of [[-2.4, -1.4, 0.7], [-1.3, -1.9, 0.4], [0.2, -2, -2.8], [1.5, -1.7, -0.6]] as const) g.put('flamingo', x, 0, z, { ry: r });

    // ── back lot ──
    f.put('pickup', 11.2, 0, -19.5, { ry: deg(-62) }); f.put('mailbox', 7.2, 0, -16.2, { ry: 0.3 }); f.put('hydrant', -8, 0, -17.6); f.put('porta_potty', -12.8, 0, -19.5, { ry: deg(28) });
    f.put('barrel_fuel', -9.9, 0, -20.2); f.put('barrel_fuel', -10.6, 0, -20.7); f.put('propane_tank', 8.7, 0, -21.4);
    f.stack('crate_wood', 2, 6.6, 0, -22.4, { ry: 0 }); f.put('jug_glass', 6.6, 1.212, -22.4);
    for (const x of [-7.6, -5.55]) f.put('fence_section', x, 0, -7.6); f.row([['bottle_beer', 1], ['jar', 1], ['can', 2], ['bottle_beer'], ['can']], 5, -8.2, -4.9, 1.2, -7.6);
    for (let i = 0; i < 3; i++) { stump(st.at(8.6 + i * 1.05, 0, -6.6 - i * 0.5), 0.27, 0.4 + i * 0.18); }
    f.put('vase_small', 8.6, 0.412, -6.6); f.put('plate', 9.65, 0.592, -7.1); f.put('pumpkin', 10.7, 0.772, -7.6, { s: 0.8 });
    st.at(-9.2, 0, -13.4).stack('paint_can', 3, 0, 0, 0, { vs: [0, 1, 2] });

    shed(st); washingLine(st);

    // ── edges and beyond ──
    const fence = (f: Frame) => f.breaks({ name: 'Neighbourly Terms', hp: 100, value: 1, bits: 6, shy: true }, (f) => boardFence(f, 5.4, 1.9, PLANKS));
    for (let i = 0; i < 6; i++) fence(st.at(-13.75 + i * 5.5, 0, -26));
    for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) fence(st.at(sd * 17, 0, -23.2 + i * 5.5, sd * -Math.PI / 2));
    for (let i = 0; i < 6; i++) fence(st.at(-13.75 + i * 5.5, 0, 12.1, Math.PI));
    house(st.at(-13, 0, -39, deg(14)), { w: 11, d: 8, h: 5, wall: '#f0c98a', roof: '#8a4636' }); house(st.at(5.5, 0, -42, deg(-4)), { w: 10, d: 8, h: 5.2, wall: '#9fc4cf', roof: '#5a5f73' }); house(st.at(23, 0, -36, deg(-24)), { w: 10, d: 8, h: 4.6, wall: '#efa58c', roof: '#6d4a3a' });
    house(st.at(-31, 0, -20, deg(66)), { w: 10, d: 8, h: 4.6, wall: '#c8d6a4', roof: '#7a4a3a' }); house(st.at(32, 0, -8, deg(-80)), { w: 11, d: 8, h: 5, wall: '#f3e6c8', roof: '#80493c' }); house(st.at(3, 0, 25, Math.PI), { w: 14, d: 8, h: 5, wall: '#f3e2c0', roof: '#7a4238' }); house(st.at(-27, 0, 9, deg(88)), { w: 10, d: 8, wall: '#e6a26e' });
    for (const [x, z, h] of [[-4, -33, 8.5], [14.5, -31.5, 9.5], [-20.5, -30, 8], [20.5, -15, 7.5], [-21, -5, 8.5], [21, 4, 8], [-1, -50, 11], [30, -46, 11], [-33, -44, 11], [15, 19, 8], [-15, 20, 9]] as const) tree(st.at(x, 0, z, x), h, st.pick(['#3c6b2c', '#4a6e28', '#346235']), st.pick(['#b4cf4e', '#d4c04a', '#a2c64c']), false);
    tree(st.at(13.4, 0, -12.6), 6.4, '#3c6b2c', '#c2d450'); tree(st.at(-14.2, 0, -14.6), 5.6, '#5a6e26', '#e2b843');
    for (const [x, z, r] of [[-15.6, 3, 0.8], [15.4, 6, 0.9], [15.5, 0.4, 0.7], [-15.5, -4, 0.8], [7, -25, 0.8], [-6.5, -25.1, 0.9], [0.6, -25.2, 0.75], [15.4, -24.4, 0.9]] as const) st.at(x, 0, z, Math.abs(x) > 15 ? 1.57 : 0).breaks({ name: 'Hedge Fund', mat: 'fir', hp: 40, value: 2, bits: 3, shy: true, soft: true, bursts: [['needles', 30]] }, (f) => bush(f, r));
    powerLine(st, [[-34, -30], [-12, -31], [11, -31.5], [36, -29]], 9);
    ridge(st, 130, -1.7, 1.7, 8, 20, '#6f9a6a', 36, 0.55); ridge(st, 165, -1.7, 1.7, 18, 36, '#7d93a8', 30, 0.5);
    grass(st, 620, -16.6, 16.6, -25.6, 11.5, ['#7fa53c', '#98b94a', '#6b9434', '#b9c258'], 0.2, (x, z) => Math.hypot((x + 3.2) / 1.9, (z + 14.2) / 1.3) > 1.15);
    f.art((s) => { for (let i = 0; i < 46; i++) { const x = st.r(-15.5, 15.5), z = st.r(-25, 9); s.ico(['matte', st.pick(['#fff4d6', '#ffd23f', '#ff7d9c', '#fff4d6'])], 0.045, 0, { p: [x, 0.13, z] }); s.cyl(['matte', '#6b9434'], 0.006, 0.006, 0.13, { p: [x, 0.06, z] }, 'y', 3); } }, false);
    // stepping stones toward the range
    f.art((s) => { for (let i = 0; i < 9; i++) s.cyl(['matte', st.pick(['#c9bfae', '#b5ab9b', '#d6ccba'])], 0.36, 0.38, 0.05, { p: [0.35 * Math.sin(i * 1.3), 0.015, 6.6 - i * 1.15], s: [1.1, 1, 0.8], r: [0, i, 0] }, 'y', 8); }, false);

    st.outer(420, '#6f9238'); st.ground(76, '#6f9438', 'dirt', (g2, px, m, rng) => {
      speckle(g2, px, m, rng, ['#6c8d3a', '#8fae4e', '#a3b552', '#66863a'], 2200, 0.2, 1.9, 0.22); speckle(g2, px, m, rng, ['#a98f57', '#b89c62'], 90, 0.4, 1.8, 0.28);
      g2.save(); g2.translate(px / 2, px / 2); g2.scale(m, m); g2.fillStyle = 'rgba(178,148,92,0.13)'; for (const [x, z, a, d] of [[0, 7, 1.7, 1.2], [0, -9, 1.5, 9], [0.4, -19, 4, 1.5], [-8.6, -6, 1.6, 1.3], [11, -18.5, 3.4, 2.4]] as const) for (let k = 0; k < 6; k++) { g2.beginPath(); g2.ellipse(x + (rng() - 0.5) * 0.4, z + (rng() - 0.5) * 0.4, a * (0.55 + k * 0.12), d * (0.8 + k * 0.05), 0, 0, 6.3); g2.fill(); } g2.restore();
    });
    st.finish();
  },
};
