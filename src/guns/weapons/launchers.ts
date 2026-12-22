import type { PartDef } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { BLACK, BORE, BRASS, Gun, PI, RUBBER, STEEL, TAU, blade, engrave, notch, paint, post, rail, rings, screws, serrate, sil, sock, strip, tones, turned, wood } from './kit';

/** 40mm grenade, base at z = 0, nose forward. */
export function grenade40(s: Sculpt, x: number, y: number, z: number, r = 0.0195, len = 0.095, tip: Surf = BRASS) {
  turned(s, STEEL, [[0, 0], [r * 1.07, 0], [r * 1.07, len * 0.04], [r, len * 0.06], [r, len * 0.48], [0, len * 0.48]], [x, y, z], 16);
  return turned(s, tip, [[r * 0.93, len * 0.47], [r * 0.95, len * 0.66], [r * 0.72, len * 0.88], [r * 0.3, len], [0, len]], [x, y, z], 16);
}
const OLIVE = '#4a5632';

const launcher_underbarrel: PartDef = {
  id: 'launcher_underbarrel', name: 'M203 Grenade Launcher', tagline: 'For when the rifle needs a bigger opinion.', kind: 'weapon', fits: ['rail'], weight: 1.4, size: 'longarm', underslung: true,
  sockets: [sock.at('left', 'left', [-0.0275, 0, -0.17], 'Left Side', 0.12), sock.at('right', 'right', [0.0275, 0, -0.17], 'Right Side', 0.12), sock.under(-0.031, -0.18, 0.12), sock.muzzle(0, -0.305)],
  weapon: { damage: 90, rpm: 60, auto: false, pellets: 1, spread: 0.5, range: 150, recoil: 3, magSize: 1, reloadTime: 1.6, reloadType: 'grenade_cyl', projectile: 'grenade', speed: 34, splash: { radius: 5, damage: 420, force: 12, style: 'he' }, impulse: 12, sound: 'grenade', flash: 1.8, casing: 'none', tracer: 0xffc46a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#4a4f57'], furniture: ['polymer', '#94774e'], accent: STEEL, dark: ['polymer', '#26282d'] }), g = new Gun(c, 'launcher_underbarrel'), b = g.body;
    // Breech block, slide rail and trigger group hugging the host barrel.
    sil(b, t.body, [[-0.02, 0.0], [-0.02, 0.034], [0.045, 0.034, 0.004], [0.052, 0.012, 0.01], [0.04, -0.022, 0.012], [-0.0, -0.027, 0.006], [-0.004, -0.02]], 0.044, { bevel: 0.005 }); sil(b, t.body, [[-0.26, 0.022], [-0.26, 0.034, 0.003], [-0.01, 0.034], [-0.01, 0.022]], 0.022, { bevel: 0.002 });
    b.cyl(t.body, 0.026, 0.026, 0.018, { p: [0, 0, 0.001] }, 'z', 24).cyl(STEEL, 0.0035, 0.0035, 0.001, { p: [0, 0, -0.0085] }, 'z', 8);
    for (const z of [-0.235, -0.055]) { b.rbox(t.dark, 0.036, 0.026, 0.022, 0.005, { p: [0, 0.042, z] }); screws(b, STEEL, 0.018, 0.0048, [[z, 0.044]]); }
    strip(b, t.dark, [[0.038, -0.018], [0.036, -0.046], [0.012, -0.058], [-0.016, -0.05], [-0.022, -0.026]], 0.012, 0.004); screws(b, STEEL, 0.022, 0.0042, [[0.032, 0.02], [0.028, -0.008]], false);
    // Quadrant sight on the flank.
    b.rbox(t.dark, 0.008, 0.02, 0.034, 0.003, { p: [-0.025, 0.004, 0.022] }).tube(t.dark, 0.0165, 0.0125, 0.004, { p: [-0.0305, 0.006, 0.022] }, 'x', 20).box(STEEL, 0.002, 0.003, 0.026, { p: [-0.0312, 0.006, 0.022], r: [0.6, 0, 0] });
    g.node('pump', [0, 0, -0.15], (s) => {
      s.tube(t.body, 0.0238, 0.0202, 0.292, { p: [0, 0, -0.156] }, 'z', 26).cyl(BORE, 0.0203, 0.0203, 0.002, { p: [0, 0, -0.255] }, 'z', 18); turned(s, t.furniture, [[0.0238, 0], [0.027, 0.004], [0.027, 0.13], [0.0238, 0.136]], [0, 0, -0.09], 24); rings(s, t.dark, 0.0278, 0, -0.1, -0.215, 9, 0, 24, 0.42); s.tube(t.accent, 0.0252, 0.0204, 0.008, { p: [0, 0, -0.299] }, 'z', 26);
      s.rbox(t.dark, 0.012, 0.012, 0.024, 0.003, { p: [0.0265, 0.006, -0.036] });
    });
    g.node('round', [0, 0, -0.012], (s) => { grenade40(s, 0, 0, 0, 0.0192, 0.09, ['gold', '#e0a63c']); }, { local: true });
    g.node('trigger', [0, -0.018, 0.012], (s) => { blade(s, STEEL, 0.024); }, { local: true });
    g.anchor('grip', [0, -0.03, 0.04], [-0.3, 0, 0]).anchor('support', [0, -0.01, -0.16], [0, 0, 0], 'pump').anchor('charge', [0, -0.01, -0.16], [0, 0, 0], 'pump').anchor('magwell', [0, 0, -0.012], [PI / 2, 0, 0]);
    g.muzzle([0, 0, -0.306], 'pump');
    return g.done({ mount: [0, 0.034, -0.13], sight: [0.062, 0.02], rot: { trigger: [-0.3, 0, 0] }, manual: { node: 'pump', move: [0, 0, -0.115], still: true }, ride: { left: 'pump', right: 'pump', under: 'pump', muzzle: 'pump' } });
  },
};

const launcher_grenade: PartDef = {
  id: 'launcher_grenade', name: 'MGL Grenade Launcher', tagline: 'A revolver that went to the gym and then to war.', kind: 'weapon', fits: ['rail'], weight: 5.6, size: 'longarm',
  sockets: [sock.muzzle(0.075, -0.5), sock.top(0.168, -0.12, 0.2), sock.front(0.116, -0.37, 0.08), sock.under(0.036, -0.42, 0.06), sock.left(0.0335, 0.075, -0.38, 0.1), sock.right(0.0335, 0.075, -0.38, 0.1), sock.stock(0.07, 0.055)],
  weapon: { damage: 110, rpm: 170, auto: false, pellets: 1, spread: 0.9, range: 150, recoil: 3.4, magSize: 6, reloadTime: 3.0, reloadType: 'grenade_cyl', projectile: 'grenade', speed: 36, splash: { radius: 5.4, damage: 460, force: 13, style: 'he' }, impulse: 12, sound: 'grenade', flash: 2, casing: 'none', tracer: 0xffc46a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#474b46'], furniture: ['paint', '#5b6340'], accent: STEEL, dark: ['polymer', '#232529'] }), g = new Gun(c, 'launcher_grenade'), b = g.body, CY = 0.0495, CZ = -0.115, RB = 0.0255;
    // Skeleton frame: back plate, front plate and a spine carrying the rail.
    b.cyl(t.body, 0.064, 0.064, 0.016, { p: [0, CY, -0.044] }, 'z', 28).cyl(t.body, 0.064, 0.06, 0.018, { p: [0, CY, -0.189] }, 'z', 28); sil(b, t.body, [[-0.215, 0.112], [-0.2, 0.15, 0.01], [-0.03, 0.15, 0.01], [0.0, 0.125, 0.012], [0.02, 0.09, 0.012], [0.05, 0.088, 0.008], [0.05, 0.05, 0.008], [0.0, 0.032, 0.01], [-0.05, 0.02, 0.006], [-0.05, 0.1], [-0.06, 0.122], [-0.19, 0.122], [-0.2, 0.112]], 0.026, { bevel: 0.004 });
    rail(b, t.dark, [0, 0.168, -0.12], 0.21); b.box(t.dark, 0.017, 0.016, 0.2, { p: [0, 0.156, -0.12] }); sil(b, t.body, [[-0.2, -0.012, 0.004], [-0.2, 0.0], [-0.034, 0.0], [-0.034, -0.012, 0.004]], 0.03, { bevel: 0.003 });
    // Barrel with a chunky ported end, green fore-grip.
    b.tube(t.body, 0.0265, 0.0205, 0.3, { p: [0, 0.075, -0.348] }, 'z', 26).cyl(BORE, 0.0206, 0.0206, 0.002, { p: [0, 0.075, -0.46] }, 'z', 18).tube(t.dark, 0.031, 0.0206, 0.03, { p: [0, 0.075, -0.484] }, 'z', 26); turned(b, t.dark, [[0.026, -0.004], [0.036, -0.004], [0.033, 0.03], [0.0265, 0.036]], [0, 0.075, -0.2], 24);
    b.cyl(t.furniture, 0.0325, 0.0325, 0.13, { p: [0, 0.075, -0.375] }, 'z', 26); rings(b, t.dark, 0.0332, 0.075, -0.32, -0.43, 7, 0, 26, 0.3); rail(b, t.dark, [0, 0.116, -0.37], 0.08, 'up', 0.02); b.box(t.dark, 0.016, 0.01, 0.08, { p: [0, 0.109, -0.37] });
    sil(b, t.dark, [[-0.352, 0.046], [-0.392, 0.046], [-0.382, 0.01, 0.02], [-0.386, -0.044, 0.01], [-0.354, -0.05, 0.01], [-0.35, 0.01, 0.02]], 0.03, { bevel: 0.009, seg: 3 }); for (let i = 0; i < 4; i++) b.rbox(RUBBER, 0.032, 0.0055, 0.034, 0.002, { p: [0, 0.004 - i * 0.012, -0.368] });
    sil(b, t.dark, [[-0.024, 0.03], [0.032, 0.034, 0.012], [0.032, 0.002, 0.03], [0.058, -0.08, 0.01], [0.016, -0.088, 0.01], [-0.004, -0.03, 0.02], [-0.018, 0.004, 0.012]], 0.032, { bevel: 0.009, seg: 3 }); serrate(b, t.furniture, 0.0162, -0.034, 0.05, 0.004, 0.036, 6, -0.32); strip(b, t.body, [[-0.016, 0.004], [-0.034, -0.012], [-0.064, -0.012], [-0.074, 0.0]], 0.014, 0.005);
    b.rbox(t.dark, 0.012, 0.006, 0.02, 0.002, { p: [0, 0.17, -0.01] }); g.irons((s) => notch(s, t.dark, 0.168, 0.184, -0.022, 0.009)); post(b, t.dark, 0.168, 0.184, -0.215); screws(b, STEEL, 0.0135, 0.005, [[-0.018, 0.12], [-0.03, 0.05], [0.034, 0.07], [-0.19, 0.136]]);
    b.cyl(t.dark, 0.012, 0.012, 0.02, { p: [0, 0.07, 0.06] }, 'z', 16); g.stock((s) => { for (const k of [-1, 1]) s.pipe(t.dark, [[k * 0.013, 0.076, 0.055], [k * 0.013, 0.078, 0.14], [k * 0.013, 0.078, 0.235]], 0.0062, 6, 8); sil(s, t.furniture, [[0.215, -0.03, 0.014], [0.215, 0.094, 0.012], [0.262, 0.098, 0.006], [0.262, -0.044, 0.006]], 0.036, { bevel: 0.007, seg: 3, holes: [[[0.228, 0.0, 0.006], [0.228, 0.055, 0.006], [0.248, 0.055, 0.006], [0.248, -0.012, 0.006]]] }); s.rbox(RUBBER, 0.038, 0.148, 0.018, 0.007, { p: [0, 0.027, 0.27] }).rbox(t.dark, 0.03, 0.016, 0.09, 0.006, { p: [0, 0.095, 0.16] }); });
    g.node('crane', [-0.03, -0.006, CZ], (s) => { s.cyl(STEEL, 0.0055, 0.0055, 0.13, { p: [-0.03, -0.008, CZ] }, 'z', 12); });
    g.node('cylinder', [0, CY, CZ], (s) => {
      // Six bored chambers around a hub so the grenades are visible from both ends.
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + PI / 2, x = Math.cos(a) * RB * 1.45, y = Math.sin(a) * RB * 1.45, h = a + PI / 6; s.tube(t.furniture, 0.0228, 0.0198, 0.118, { p: [x, y, 0] }, 'z', 20); s.rbox(t.body, 0.012, 0.03, 0.1, 0.003, { p: [Math.cos(h) * 0.044, Math.sin(h) * 0.044, 0], r: [0, 0, h] }); s.cyl(BORE, 0.0199, 0.0199, 0.001, { p: [x, y, -0.03] }, 'z', 14); }
      s.cyl(t.body, 0.022, 0.022, 0.12, undefined, 'z', 18).tube(t.accent, 0.0615, 0.057, 0.008, { p: [0, 0, 0.035] }, 'z', 32).tube(t.accent, 0.0615, 0.057, 0.008, { p: [0, 0, -0.035] }, 'z', 32);
    }, { parent: 'crane', local: true });
    g.rounds('cylinder', Array.from({ length: 6 }, (_, i) => { const a = -(i / 6) * TAU + PI / 2; return [Math.cos(a) * RB * 1.45, CY + Math.sin(a) * RB * 1.45, CZ + 0.0585] as const; }), (s) => grenade40(s, 0, 0, 0, 0.0192, 0.11, ['gold', '#e8a72e']));
    g.node('trigger', [0, 0.018, -0.04], (s) => { blade(s, STEEL, 0.026); }, { local: true });
    g.anchor('grip', [0, -0.018, 0.014], [-0.32, 0, 0]).anchor('support', [0, -0.012, -0.368], [-0.22, 0, 0]).anchor('charge', [0, 0.06, -0.02]).anchor('magwell', [-0.04, CY, -0.05], [PI / 2, 0, 0]);
    g.muzzle([0, 0.075, -0.502]);
    return g.done({ sight: [0.18, -0.022], eyeBack: 0.24, steps: 6, rot: { trigger: [-0.3, 0, 0] } });
  },
};

const bazooka: PartDef = {
  id: 'bazooka', name: 'RPG-7 Bazooka', tagline: 'Technically two different things. The wall did not mind.', kind: 'weapon', fits: ['rail'], weight: 6.5, size: 'shoulder',
  sockets: [sock.top(0.142, -0.13, 0.16), sock.front(0.142, -0.37, 0.16), sock.at('top_rear', 'up', [0, 0.142, 0.2], 'Rear Top Rail', 0.14), sock.left(0.0465, 0.085, -0.34, 0.2), sock.right(0.0465, 0.085, -0.34, 0.2), sock.at('left_rear', 'left', [-0.046, 0.085, 0.09, ], 'Left Rear', 0.14), sock.at('right_rear', 'right', [0.046, 0.085, 0.09], 'Right Rear', 0.14), sock.under(0.0405, -0.42, 0.1)],
  weapon: { damage: 400, rpm: 60, auto: false, pellets: 1, spread: 0.4, range: 300, recoil: 4.6, magSize: 1, reloadTime: 2.4, reloadType: 'rocket', projectile: 'rocket', speed: 38, splash: { radius: 6.8, damage: 900, force: 15, style: 'he' }, impulse: 40, sound: 'rocket', flash: 4, casing: 'none', tracer: 0xffb060 },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#4c5148'], furniture: wood('#7a3f1a'), accent: STEEL, dark: ['gunmetal', '#2c3034'] }), g = new Gun(c, 'bazooka'), b = g.body, Y = 0.085, green: Surf = c.finish === 'stock' ? paint(OLIVE) : t.body;
    // One lathe for the whole launch tube: muzzle ring, tube, heat shield swell, venturi flare.
    turned(b, t.body, [[0.028, 0.57], [0.036, 0.57], [0.036, 0.55], [0.0325, 0.545], [0.0325, 0.05], [0.04, 0.0], [0.04, -0.06], [0.0325, -0.1], [0.0325, -0.31], [0.066, -0.41], [0.07, -0.42], [0.064, -0.42], [0.028, -0.32], [0.028, 0.57]], [0, Y, 0], 30); b.cyl(BORE, 0.0285, 0.0285, 0.002, { p: [0, Y, 0.315] }, 'z', 20);
    // Walnut heat guards with brass bands.
    for (const [z0, z1] of [[-0.265, -0.47], [0.14, -0.04]] as const) { turned(b, t.furniture, [[0.032, 0], [0.041, 0.004], [0.0445, 0.02], [0.0445, z0 - z1 - 0.02], [0.041, z0 - z1 - 0.004], [0.032, z0 - z1]], [0, Y, z0], 26); for (const z of [z0 - 0.03, z1 + 0.03]) b.cyl(t.dark, 0.0458, 0.0458, 0.01, { p: [0, Y, z] }, 'z', 26); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.rbox(wood('#4a230c'), 0.003, 0.005, (z0 - z1) * 0.42, 0.0014, { p: [k * 0.0438, Y + (i - 1) * 0.012, (z0 + z1) / 2] }); }
    for (const [z, l] of [[-0.13, 0.17], [-0.37, 0.16], [0.2, 0.13]] as const) { rail(b, t.dark, [0, 0.142, z], l); b.box(t.dark, 0.016, 0.022, l * 0.94, { p: [0, 0.128, z] }); for (const q of [-1, 1]) b.rbox(t.dark, 0.028, 0.014, 0.018, 0.003, { p: [0, 0.118, z + q * l * 0.36] }); }
    b.rbox(t.dark, 0.05, 0.03, 0.17, 0.006, { p: [0, 0.052, -0.06] });
    sil(b, t.furniture, [[-0.022, 0.044], [0.034, 0.044, 0.01], [0.034, 0.012, 0.03], [0.054, -0.064, 0.012], [0.018, -0.074, 0.012], [-0.004, -0.02, 0.03]], 0.033, { bevel: 0.0105, seg: 4 }); strip(b, t.dark, [[-0.016, 0.014], [-0.03, 0.0], [-0.06, 0.0], [-0.074, 0.014], [-0.076, 0.04]], 0.014, 0.005);
    sil(b, t.furniture, [[0.112, 0.046], [0.16, 0.046], [0.156, 0.0, 0.02], [0.164, -0.05, 0.01], [0.126, -0.054, 0.01], [0.12, 0.0, 0.02]], 0.032, { bevel: 0.0105, seg: 4 }); b.rbox(t.dark, 0.036, 0.018, 0.064, 0.004, { p: [0, 0.052, 0.137] });
    sil(b, t.dark, [[0.054, 0.034], [0.068, 0.034], [0.074, 0.052, 0.004], [0.052, 0.052, 0.004]], 0.016); screws(b, STEEL, 0.025, 0.005, [[-0.12, 0.054], [0.008, 0.054]]);
    // Side-mounted iron sights.
    b.rbox(t.dark, 0.022, 0.012, 0.018, 0.003, { p: [-0.03, 0.118, -0.485] }).pipe(t.dark, [[-0.036, 0.116, -0.485], [-0.036, 0.166, -0.485]], 0.0035, 1, 8).tube(t.dark, 0.0095, 0.0072, 0.006, { p: [-0.036, 0.173, -0.485] }, 'z', 16).box(['glow', '#ff5a2a'], 0.002, 0.007, 0.002, { p: [-0.036, 0.17, -0.485] });
    b.rbox(t.dark, 0.018, 0.02, 0.014, 0.003, { p: [-0.028, 0.118, -0.02] }).box(t.dark, 0.022, 0.044, 0.004, { p: [-0.036, 0.142, -0.02] }).box(t.dark, 0.0065, 0.012, 0.004, { p: [-0.0445, 0.169, -0.02] }).box(t.dark, 0.0065, 0.012, 0.004, { p: [-0.0275, 0.169, -0.02] });
    b.pipe(['matte', '#5a5238'], [[0.02, 0.045, -0.47], [0.044, 0.0, -0.36], [0.05, -0.05, -0.16], [0.052, -0.045, 0.1], [0.036, 0.02, 0.28], [0.026, 0.058, 0.3]], 0.0042, 26, 5);
    engrave(b, 'THIS END TOWARD WALL', 1, 0.0333, 0.087, -0.195, 0.1, 0.012, '#f3e9c4');
    // The famous onion-shaped warhead.
    g.node('round', [0, Y, -0.55], (s) => {
      turned(s, green, [[0.0265, -0.2], [0.0265, 0.03], [0.031, 0.05], [0.05, 0.1], [0.0535, 0.125], [0.049, 0.16], [0.03, 0.24], [0.017, 0.29], [0.0145, 0.295], [0.0145, 0.3]], [0, Y, -0.55], 28); turned(s, STEEL, [[0.0145, 0], [0.0145, 0.012], [0.0105, 0.018], [0.0095, 0.04], [0.004, 0.05], [0, 0.05]], [0, Y, -0.848], 18);
      s.cyl(paint('#ffc414'), 0.0538, 0.0538, 0.009, { p: [0, Y, -0.676] }, 'z', 28).cyl(paint('#d8d2b4'), 0.0272, 0.0272, 0.012, { p: [0, Y, -0.578] }, 'z', 22); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; s.box(BLACK, 0.0022, 0.02, 0.12, { p: [Math.cos(a) * 0.017, Y + Math.sin(a) * 0.017, -0.43], r: [0, 0, a - PI / 2] }); }
    });
    g.node('hammer', [0, 0.046, 0.044], (s) => { sil(s, STEEL, [[-0.005, -0.004], [0.006, -0.004], [0.02, 0.004, 0.004], [0.018, 0.01, 0.004], [0.002, 0.006]], 0.009); }, { local: true });
    g.node('trigger', [0, 0.042, -0.038], (s) => { blade(s, STEEL, 0.03); }, { local: true });
    g.anchor('grip', [0, -0.01, 0.014], [-0.28, 0, 0]).anchor('support', [0, 0.05, -0.38]).anchor('charge', [0, 0.045, 0.06]).anchor('magwell', [0, Y, -0.6], [-PI / 2, 0, 0]);
    g.muzzle([0, Y, -0.62]);
    return g.done({ sight: [0.172, -0.02], eyeBack: 0.3, rot: { trigger: [-0.3, 0, 0], hammer: [0.5, 0, 0] } });
  },
};

const recoilless: PartDef = {
  id: 'recoilless', name: 'Carl Gustaf 84mm', tagline: 'No recoil. All of it goes to whoever stood behind you.', kind: 'weapon', fits: ['rail'], weight: 8, size: 'shoulder',
  sockets: [sock.top(0.169, -0.12, 0.18), sock.front(0.169, -0.42, 0.18), sock.left(0.0605, 0.1, -0.42, 0.2), sock.right(0.0605, 0.1, -0.36, 0.2), sock.at('left_rear', 'left', [-0.0605, 0.1, 0.13], 'Left Rear', 0.12), sock.at('right_rear', 'right', [0.0605, 0.1, 0.05], 'Right Rear', 0.12), sock.under(0.032, -0.52, 0.12)],
  weapon: { damage: 700, rpm: 60, auto: false, pellets: 1, spread: 0.2, range: 400, recoil: 5, magSize: 1, reloadTime: 2.6, reloadType: 'rocket', projectile: 'rocket', speed: 70, splash: { radius: 8, damage: 1500, force: 18, style: 'he' }, impulse: 60, sound: 'recoilless', flash: 5.5, casing: 'none', tracer: 0xffb060 },
  build(c) {
    const t = tones(c, { body: ['paint', '#3f4a38'], furniture: ['polymer', '#24262a'], accent: STEEL, dark: ['gunmetal', '#2b2f34'] }), g = new Gun(c, 'recoilless'), b = g.body, Y = 0.1;
    // Fat rifled tube, carbon-dark with a machined muzzle.
    turned(b, t.body, [[0.0425, 0.66], [0.0535, 0.66], [0.056, 0.65], [0.056, 0.61], [0.0505, 0.6], [0.0505, -0.24], [0.0425, -0.24], [0.0425, 0.66]], [0, Y, 0], 34); b.cyl(BORE, 0.043, 0.043, 0.002, { p: [0, Y, -0.46] }, 'z', 24); rings(b, t.dark, 0.0525, Y, -0.55, -0.59, 3, 0, 34, 0.5);
    for (const [z, l] of [[-0.12, 0.2], [-0.42, 0.2]] as const) { rail(b, t.dark, [0, 0.169, z], l); b.box(t.dark, 0.016, 0.02, l * 0.95, { p: [0, 0.156, z] }); } for (const z of [-0.5, -0.3, -0.2, 0.0, 0.17]) { b.cyl(t.dark, 0.0545, 0.0545, 0.014, { p: [0, Y, z] }, 'z', 34); b.rbox(STEEL, 0.012, 0.012, 0.016, 0.003, { p: [-0.054, Y - 0.012, z] }); }
    b.cyl(paint('#e8b414'), 0.051, 0.051, 0.014, { p: [0, Y, -0.25] }, 'z', 34); engrave(b, '84 MM', -1, 0.0513, Y + 0.008, -0.1, 0.09, 0.022, '#efe6bd'); engrave(b, 'BACKBLAST\nSERIOUSLY', 1, 0.0513, Y, 0.085, 0.1, 0.03, '#ffd21f');
    // Grips, shoulder pad, bipod leg.
    b.rbox(t.dark, 0.034, 0.03, 0.16, 0.005, { p: [0, 0.046, -0.03] }); sil(b, t.furniture, [[-0.024, 0.036], [0.034, 0.036, 0.01], [0.034, 0.006, 0.03], [0.054, -0.07, 0.012], [0.016, -0.08, 0.012], [-0.006, -0.024, 0.03]], 0.033, { bevel: 0.0095, seg: 4 }); serrate(b, t.dark, 0.0168, -0.03, 0.05, 0.004, 0.034, 6, -0.28);
    strip(b, t.dark, [[-0.016, 0.01], [-0.032, -0.006], [-0.062, -0.006], [-0.078, 0.008], [-0.08, 0.034]], 0.015, 0.005);
    sil(b, t.furniture, [[-0.352, 0.05], [-0.304, 0.05], [-0.31, 0.0, 0.02], [-0.302, -0.056, 0.01], [-0.34, -0.06, 0.01], [-0.344, 0.0, 0.02]], 0.034, { bevel: 0.0105, seg: 4 }); b.rbox(t.dark, 0.038, 0.016, 0.07, 0.004, { p: [0, 0.048, -0.328] });
    sil(b, ['rubber', '#1d1e21'], [[0.09, 0.052, 0.006], [0.2, 0.052, 0.006], [0.205, 0.0, 0.03], [0.19, -0.04, 0.012], [0.17, -0.01, 0.04], [0.09, 0.026, 0.02]], 0.05, { bevel: 0.0125, seg: 3 });
    for (const k of [-1, 1]) b.pipe(t.dark, [[k * 0.016, 0.052, -0.6], [k * 0.022, 0.03, -0.55], [k * 0.026, 0.026, -0.44]], 0.006, 8, 8).rbox(RUBBER, 0.018, 0.014, 0.026, 0.004, { p: [k * 0.026, 0.025, -0.432] });
    // Telescope-style range sight on the left, irons on top.
    b.rbox(t.dark, 0.034, 0.03, 0.05, 0.005, { p: [-0.056, 0.14, -0.05] }).cyl(t.dark, 0.0155, 0.0155, 0.1, { p: [-0.066, 0.17, -0.06] }, 'z', 18).cyl(t.dark, 0.02, 0.0165, 0.035, { p: [-0.066, 0.17, -0.125] }, 'z', 18).cyl(['glow', '#3a5fa8'], 0.0165, 0.0165, 0.001, { p: [-0.066, 0.17, -0.1428] }, 'z', 16).cyl(RUBBER, 0.0185, 0.0165, 0.03, { p: [-0.066, 0.17, 0.0], r: [0, PI, 0] }, 'z', 18);
    g.irons((s) => notch(s, t.dark, 0.169, 0.184, -0.03, 0.01)); post(b, t.dark, 0.169, 0.184, -0.512);
    // Venturi: hinges aside so the shell goes in the back.
    g.node('break', [0.056, Y, 0.244], (s) => {
      turned(s, t.dark, [[0.0555, 0.004], [0.0555, -0.02], [0.04, -0.045], [0.036, -0.06], [0.05, -0.1], [0.083, -0.205], [0.086, -0.215], [0.079, -0.215], [0.044, -0.1], [0.03, -0.06], [0.038, -0.02], [0.038, 0.004]], [0, Y, 0.244], 34); s.cyl(BORE, 0.031, 0.031, 0.002, { p: [0, Y, 0.31] }, 'z', 20); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.rbox(STEEL, 0.01, 0.007, 0.024, 0.002, { p: [Math.cos(a) * 0.0555, Y + Math.sin(a) * 0.0555, 0.254], r: [0, 0, a - PI / 2] }); }
      s.cyl(STEEL, 0.008, 0.008, 0.05, { p: [0.058, Y, 0.246] }, 'y', 12).pipe(t.dark, [[-0.05, Y, 0.256], [-0.07, Y + 0.004, 0.26], [-0.092, Y + 0.012, 0.25]], 0.006, 8, 8).sphere(paint('#d8261c'), 0.011, { p: [-0.095, Y + 0.013, 0.249] }, 12);
    });
    g.node('round', [0, Y, 0.2], (s) => { turned(s, BRASS, [[0, 0], [0.044, 0], [0.044, 0.006], [0.0415, 0.01], [0.0415, 0.2], [0.03, 0.2]], [0, Y, 0.226], 28); turned(s, paint(OLIVE), [[0.0405, 0.195], [0.0405, 0.28], [0.028, 0.34], [0.013, 0.385], [0.013, 0.42], [0, 0.42]], [0, Y, 0.226], 26); s.cyl(paint('#ffc414'), 0.041, 0.041, 0.012, { p: [0, Y, -0.02] }, 'z', 26); });
    g.node('trigger', [0, 0.034, -0.042], (s) => { blade(s, STEEL, 0.03); }, { local: true });
    g.anchor('grip', [0, -0.014, 0.014], [-0.28, 0, 0]).anchor('support', [0, -0.006, -0.326], [-0.22, 0, 0]).anchor('charge', [-0.09, Y + 0.012, 0.25], [0, 0, 0], 'break').anchor('magwell', [0, Y, 0.235], [-PI / 2, 0, 0]);
    g.muzzle([0, Y, -0.662]);
    return g.done({ sight: [0.18, -0.03], eyeBack: 0.24, rot: { trigger: [-0.3, 0, 0] }, manual: { node: 'break', rot: [0, 1.75, 0], still: true } });
  },
};

const quad_rocket: PartDef = {
  id: 'quad_rocket', name: 'M202 FLASH', tagline: 'Four rockets, one trigger, zero follow-up questions.', kind: 'weapon', fits: ['rail'], weight: 9, size: 'shoulder',
  sockets: [sock.top(0.2435, -0.08, 0.2), sock.front(0.2435, -0.33, 0.2), sock.left(0.0885, 0.145, -0.28, 0.24), sock.right(0.0885, 0.145, -0.28, 0.24), sock.at('left_rear', 'left', [-0.0885, 0.145, 0.05], 'Left Rear', 0.18), sock.at('right_rear', 'right', [0.0885, 0.145, 0.05], 'Right Rear', 0.18), sock.under(0.058, -0.36, 0.16)],
  weapon: { damage: 450, rpm: 190, auto: false, pellets: 1, spread: 1.3, range: 300, recoil: 4, magSize: 4, reloadTime: 3.2, reloadType: 'rocket', projectile: 'rocket', speed: 46, splash: { radius: 7, damage: 1050, force: 16, style: 'fuel' }, impulse: 40, sound: 'rocket', flash: 4.5, casing: 'none', tracer: 0xffb060 },
  build(c) {
    const t = tones(c, { body: ['paint', '#56613a'], furniture: ['polymer', '#26282c'], accent: STEEL, dark: ['paint', '#333b24'] }), g = new Gun(c, 'quad_rocket'), b = g.body, CY = 0.145, D = 0.0385, at = (i: number) => [i % 2 ? D : -D, CY + (i < 2 ? D : -D)] as const;
    // The box: thick ribbed shell around four tubes.
    for (const k of [-1, 1]) { b.rbox(t.body, 0.008, 0.168, 0.63, 0.003, { p: [k * 0.0805, CY, -0.14] }).rbox(t.body, 0.166, 0.008, 0.63, 0.003, { p: [0, CY + k * 0.0805, -0.14] }); for (const z of [-0.44, -0.33, -0.2, -0.07, 0.06, 0.16]) b.rbox(t.dark, 0.0125, 0.176, 0.016, 0.003, { p: [k * 0.081, CY, z] }).rbox(t.dark, 0.174, 0.0125, 0.016, 0.003, { p: [0, CY + k * 0.081, z] }); }
    for (const z of [-0.452, 0.172]) b.rbox(t.dark, 0.176, 0.176, 0.006, 0.003, { p: [0, CY, z] }); for (let i = 0; i < 4; i++) { const [x, y] = at(i); b.tube(t.body, 0.0372, 0.0335, 0.66, { p: [x, y, -0.14] }, 'z', 26).cyl(BORE, 0.0336, 0.0336, 0.002, { p: [x, y, -0.4] }, 'z', 20).cyl(BORE, 0.0336, 0.0336, 0.002, { p: [x, y, 0.15] }, 'z', 20); }
    // Clamshell doors folded flat above and below.
    b.rbox(t.body, 0.16, 0.012, 0.09, 0.004, { p: [0, CY + 0.084, -0.503], r: [0.05, 0, 0] }).rbox(t.dark, 0.13, 0.004, 0.07, 0.002, { p: [0, CY + 0.0775, -0.503], r: [0.05, 0, 0] }).cyl(STEEL, 0.006, 0.006, 0.15, { p: [0, CY + 0.084, -0.455] }, 'x', 10); b.rbox(t.body, 0.16, 0.012, 0.09, 0.004, { p: [0, CY - 0.098, -0.5], r: [-0.32, 0, 0] }).cyl(STEEL, 0.006, 0.006, 0.15, { p: [0, CY - 0.084, -0.455] }, 'x', 10); b.rbox(t.body, 0.16, 0.012, 0.09, 0.004, { p: [0, CY - 0.1, 0.22], r: [0.4, 0, 0] }).cyl(STEEL, 0.006, 0.006, 0.15, { p: [0, CY - 0.084, 0.177] }, 'x', 10);
    for (const z of [-0.08, -0.33]) { rail(b, BLACK, [0, 0.2435, z], 0.2); b.box(BLACK, 0.017, 0.014, 0.19, { p: [0, 0.231, z] }); }
    b.sign('ROCKET, INCENDIARY\n66MM, QTY 4', 0.106, 0.03, { fg: '#f2d23c', bg: 'transparent' }, { p: [-0.0852, CY + 0.034, -0.135], r: [0, -PI / 2, 0] }).sign('FRONT TOWARD\nPROBLEM', 0.105, 0.05, { fg: '#17181b', bg: '#f2c62c', border: '#17181b' }, { p: [0.0852, CY + 0.012, -0.135], r: [0, PI / 2, 0] });
    // Grip group and shoulder pad.
    b.rbox(BLACK, 0.044, 0.018, 0.2, 0.005, { p: [0, 0.054, -0.06] }); sil(b, t.furniture, [[-0.024, 0.048], [0.034, 0.048, 0.01], [0.034, 0.01, 0.03], [0.054, -0.068, 0.012], [0.016, -0.078, 0.012], [-0.006, -0.02, 0.03]], 0.033, { bevel: 0.0095, seg: 4 }); strip(b, BLACK, [[-0.016, 0.014], [-0.032, 0.0], [-0.062, 0.0], [-0.078, 0.014], [-0.08, 0.044]], 0.015, 0.005);
    sil(b, t.furniture, [[-0.262, 0.056], [-0.212, 0.056], [-0.218, 0.0, 0.02], [-0.21, -0.052, 0.01], [-0.25, -0.056, 0.01], [-0.254, 0.0, 0.02]], 0.034, { bevel: 0.0105, seg: 4 }); sil(b, RUBBER, [[0.075, 0.06, 0.006], [0.17, 0.06, 0.006], [0.172, 0.022, 0.02], [0.12, 0.034, 0.04], [0.075, 0.038, 0.01]], 0.12, { bevel: 0.01, seg: 3 });
    // Reflex sight arm on the left, plain irons on the rail.
    b.rbox(BLACK, 0.02, 0.014, 0.05, 0.004, { p: [-0.092, 0.216, -0.12] }).rbox(BLACK, 0.012, 0.04, 0.03, 0.003, { p: [-0.1, 0.238, -0.12] }).tube(BLACK, 0.017, 0.0142, 0.05, { p: [-0.1, 0.268, -0.12] }, 'z', 20).cyl(['glass', '#ff8a5a'], 0.0143, 0.0143, 0.002, { p: [-0.1, 0.268, -0.14] }, 'z', 18);
    g.irons((s) => notch(s, BLACK, 0.2435, 0.259, 0.03, 0.01)); b.rbox(BLACK, 0.017, 0.014, 0.02, 0.002, { p: [0, 0.236, 0.03] }); post(b, BLACK, 0.2435, 0.259, -0.434);
    g.node('round', [0, CY, -0.43], null);
    g.rounds('round', Array.from({ length: 4 }, (_, i) => [...at(i), -0.44] as const), (s) => { turned(s, paint('#cfd3d6'), [[0.029, -0.2], [0.031, 0.0], [0.031, 0.045]], [0, 0, 0], 22); turned(s, paint('#c4261a'), [[0.031, 0.04], [0.03, 0.058], [0.022, 0.092], [0.01, 0.118], [0.0065, 0.122], [0.0065, 0.13], [0, 0.132]], [0, 0, 0], 22); s.cyl(paint('#f2c62c'), 0.0314, 0.0314, 0.009, { p: [0, 0, -0.024] }, 'z', 22); });
    g.node('trigger', [0, 0.044, -0.042], (s) => { blade(s, STEEL, 0.03); }, { local: true });
    g.anchor('grip', [0, -0.01, 0.014], [-0.28, 0, 0]).anchor('support', [0, -0.002, -0.234], [-0.22, 0, 0]).anchor('charge', [0, 0.05, 0.05]).anchor('magwell', [0, CY, -0.5], [-PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) { const [x, y] = at(i); g.muzzle([x, y, -0.48]); }
    return g.done({ sight: [0.2552, 0.03], eyeBack: 0.24, rot: { trigger: [-0.3, 0, 0] } });
  },
};
export const LAUNCHERS = [launcher_underbarrel, launcher_grenade, bazooka, recoilless, quad_rocket];
