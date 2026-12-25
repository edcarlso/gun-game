import { CatmullRomCurve3, Vector3 } from 'three';
import type { PartDef } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { BORE, BRASS, Gun, PI, RUBBER, STEEL, TAU, blade, notch, paint, post, rail, rings, screws, sil, sock, strip, tones, turned } from './kit';
import { ammoCan } from './heavies';

/** Barrel cluster drawn around the spin axis: n barrels from z0 to z1 with clamp discs. */
function cluster(s: Sculpt, n: number, R: number, r: number, bore: number, z0: number, z1: number, tube: Surf, clamp: Surf, discs: readonly number[], seg: number) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R; turned(s, tube, [[r * 1.18, 0], [r * 1.18, (z0 - z1) * 0.12], [r, (z0 - z1) * 0.16], [r, z0 - z1], [bore, z0 - z1], [bore, (z0 - z1) - 0.04]], [x, y, z0], seg); s.cyl(BORE, bore * 1.03, bore * 1.03, 0.002, { p: [x, y, z1 + 0.03] }, 'z', 10); }
  for (const z of discs) { s.cyl(clamp, R + r * 0.35, R + r * 0.35, 0.016, { p: [0, 0, z] }, 'z', 26); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; s.cyl(clamp, r * 1.42, r * 1.42, 0.02, { p: [Math.cos(a) * R, Math.sin(a) * R, z] }, 'z', 12); const h = a + PI / n; s.cyl(STEEL, r * 0.35, r * 0.35, 0.021, { p: [Math.cos(h) * R * 0.82, Math.sin(h) * R * 0.82, z] }, 'z', 6); } }
  s.cyl(clamp, R * 0.34, R * 0.34, (z0 - z1) * 0.93, { p: [0, 0, z0 - (z0 - z1) * 0.465] }, 'z', 12);
}

/** Flexible ammunition chute: overlapping links swept along an XY path, with a bright rib on every joint. */
function chute(s: Sculpt, path: readonly (readonly [number, number])[], z: number, depth: number, thick: number, n: number, link: Surf, rib: Surf) {
  const curve = new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, z))), len = curve.getLength() / (n - 1);
  for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / (n - 1)), t = curve.getTangentAt(i / (n - 1)), r: [number, number, number] = [0, 0, Math.atan2(t.y, t.x)]; s.rbox(link, len * 1.25, thick, depth, 0.003, { p: [p.x, p.y, z], r }); s.rbox(rib, len * 0.42, thick * 1.2, depth * 1.05, 0.002, { p: [p.x, p.y, z], r }); }
}

const minigun: PartDef = {
  id: 'minigun', name: 'M134 Minigun', tagline: 'Mini compared to what? Keep going, you will find out.', kind: 'weapon', fits: ['rail'], weight: 12, size: 'heavy',
  sockets: [sock.top(0.198, -0.13, 0.12), sock.front(0.186, -0.36, 0.1), sock.left(0.0745, 0.1, -0.19, 0.16), sock.right(0.0745, 0.1, -0.12, 0.08), sock.under(0.0225, -0.35, 0.1), sock.at('right_front', 'right', [0.0635, 0.1, -0.35], 'Right Front', 0.08), sock.at('left_front', 'left', [-0.0635, 0.1, -0.35], 'Left Front', 0.08), sock.ammo(0.058, 0.1, -0.085, 0.06)],
  weapon: { damage: 52, rpm: 3000, auto: true, pellets: 1, spread: 1.7, range: 260, recoil: 0.95, magSize: 500, reloadTime: 3.4, reloadType: 'belt', projectile: 'bullet', pierce: 2, spinup: 0.55, impulse: 6, sound: 'minigun', flash: 2.6, casing: 'rifle', tracer: 0xff7a3a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#59606a'], furniture: ['polymer', '#25272b'], accent: STEEL, dark: ['gunmetal', '#2f343b'] }), g = new Gun(c, 'minigun'), b = g.body, Y = 0.1;
    // Rotor housing, feeder and electric drive.
    turned(b, t.body, [[0, 0], [0.05, 0], [0.058, 0.01], [0.058, 0.07], [0.066, 0.078], [0.066, 0.2], [0.06, 0.21], [0.06, 0.3], [0.0635, 0.304], [0.0635, 0.34], [0.05, 0.345], [0.05, 0.33]], [0, Y, -0.045], 30); for (const z of [-0.13, -0.24, -0.33]) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; b.cyl(STEEL, 0.0045, 0.0045, 0.004, { p: [Math.cos(a) * (z < -0.3 ? 0.0635 : 0.066), Y + Math.sin(a) * (z < -0.3 ? 0.0635 : 0.066), z], r: [0, 0, a - PI / 2] }, 'y', 6); }
    b.cyl(t.dark, 0.034, 0.034, 0.15, { p: [-0.048, Y + 0.062, -0.16] }, 'z', 22).cyl(t.accent, 0.02, 0.02, 0.012, { p: [-0.048, Y + 0.062, -0.24] }, 'z', 18).rbox(t.dark, 0.04, 0.04, 0.06, 0.006, { p: [-0.03, Y + 0.05, -0.16] }); rings(b, t.body, 0.0355, Y + 0.062, -0.1, -0.2, 7, -0.048, 22, 0.35);
    // Feeder/delinker on the right with the chute dropping to the can.
    sil(b, t.dark, [[-0.27, 0.05, 0.01], [-0.27, 0.14, 0.012], [-0.17, 0.14, 0.012], [-0.17, 0.05, 0.01]], 0.05, { x: 0.06, bevel: 0.005 }); b.rbox(BORE, 0.003, 0.03, 0.05, 0.003, { p: [0.0855, 0.115, -0.22] }); screws(b, STEEL, 0.085, 0.0045, [[-0.26, 0.06], [-0.18, 0.06], [-0.26, 0.13], [-0.18, 0.13]]);
    // Top strap with the carry handle everybody remembers.
    for (const z of [-0.075, -0.34]) b.rbox(t.dark, 0.026, 0.05, 0.02, 0.004, { p: [0, 0.166, z] }); b.rbox(t.dark, 0.024, 0.012, 0.285, 0.003, { p: [0, 0.186, -0.208] }); rail(b, t.dark, [0, 0.198, -0.13], 0.13); rail(b, t.dark, [0, 0.186 + 0.012, -0.355], 0.09);
    b.pipe(t.dark, [[-0.008, 0.186, -0.215], [-0.045, 0.222, -0.222], [-0.056, 0.23, -0.245], [-0.056, 0.23, -0.292], [-0.045, 0.222, -0.316], [-0.008, 0.186, -0.322]], 0.0065, 24, 8).capsule(RUBBER, 0.0125, 0.05, { p: [-0.056, 0.23, -0.268] }, 'z');
    // Rear grip frame.
    b.rbox(t.dark, 0.036, 0.04, 0.1, 0.006, { p: [0, 0.052, -0.04] }); sil(b, t.furniture, [[-0.024, 0.04], [0.034, 0.04, 0.012], [0.032, 0.004, 0.03], [0.054, -0.076, 0.012], [0.014, -0.084, 0.012], [-0.006, -0.026, 0.03]], 0.034, { bevel: 0.0105, seg: 4 }); for (let i = 0; i < 4; i++) b.rbox(RUBBER, 0.036, 0.005, 0.04, 0.002, { p: [0, 0.004 - i * 0.018, 0.014 + i * 0.005], r: [-0.22, 0, 0] }); strip(b, t.dark, [[-0.014, 0.008], [-0.03, -0.008], [-0.062, -0.008], [-0.078, 0.008], [-0.078, 0.034]], 0.015, 0.0055); b.rbox(paint('#d8261c'), 0.018, 0.008, 0.012, 0.003, { p: [0, 0.075, 0.012] });
    b.pipe(RUBBER, [[-0.048, Y + 0.062, -0.085], [-0.05, Y + 0.05, -0.05], [-0.035, 0.09, -0.025], [-0.016, 0.06, -0.012]], 0.006, 14, 8);
    rail(b, t.dark, [0, 0.0225, -0.35], 0.1, 'down'); b.rbox(t.dark, 0.024, 0.02, 0.1, 0.003, { p: [0, 0.036, -0.35] });
    g.irons((s) => notch(s, t.dark, 0.198, 0.21, -0.07)); post(b, t.dark, 0.198, 0.21, -0.395);
    g.node('barrels', [0, Y, -0.36], (s) => { cluster(s, 6, 0.0355, 0.0108, 0.0062, 0.01, -0.56, t.dark, t.accent, [-0.12, -0.32, -0.525], 14); s.tube(t.body, 0.049, 0.043, 0.02, { p: [0, 0, -0.525] }, 'z', 26); }, { local: true });
    g.node('mag', [0.02, -0.04, -0.22], (s) => { ammoCan(s, c.finish === 'stock' ? ['paint', '#4a5632'] : t.furniture, [0.02, -0.058, -0.22], 0.1, 0.13, 0.17, '7.62MM\nMANY'); });
    // Segmented flexible chute.
    chute(b, [[0.086, 0.1], [0.108, 0.088], [0.119, 0.055], [0.114, 0.015], [0.092, -0.008], [0.07, -0.016]], -0.22, 0.078, 0.02, 9, t.dark, t.accent);
    g.node('belt', [0.09, 0.1, -0.22], null); g.belt('belt', [[0.062, 0.144, -0.22], [0.082, 0.143, -0.22], [0.098, 0.13, -0.22], [0.104, 0.112, -0.22]], 5, 0.0055, 0.066);
    g.node('trigger', [0, 0.034, -0.042], (s) => { blade(s, STEEL, 0.032); }, { local: true });
    g.anchor('grip', [0, -0.016, 0.014], [-0.24, 0, 0]).anchor('support', [-0.056, 0.23, -0.268], [0, 0, 0]).anchor('charge', [-0.05, Y + 0.06, -0.1]).anchor('magwell', [0.02, 0.0, -0.22]);
    g.muzzle([0, Y + 0.0355, -0.925]).ejector([0.088, 0.115, -0.22]);
    return g.done({ sight: [0.206, -0.07], eyeBack: 0.36, rot: { trigger: [-0.3, 0, 0] } });
  },
};

const gau8: PartDef = {
  id: 'gau8', name: 'GAU-8/A Avenger', tagline: 'They built an entire aeroplane just to carry it. You have hands.', kind: 'weapon', fits: ['rail'], weight: 20, size: 'heavy',
  sockets: [sock.top(0.31, -0.2, 0.2), sock.front(0.31, -0.5, 0.2), sock.left(0.131, 0.15, -0.3, 0.2), sock.right(0.131, 0.15, -0.44, 0.2), sock.at('left_front', 'left', [-0.127, 0.15, -0.62], 'Left Front', 0.14), sock.at('right_front', 'right', [0.127, 0.15, -0.62], 'Right Front', 0.14), sock.under(0.02, -0.64, 0.14), sock.ammo(0.084, 0.149, -0.068, 0.085)],
  weapon: { damage: 320, rpm: 3900, auto: true, pellets: 1, spread: 1.1, range: 500, recoil: 5, magSize: 390, reloadTime: 3.5, reloadType: 'drum', projectile: 'bullet', splash: { radius: 1.6, damage: 150, force: 7, style: 'small' }, pierce: 2, spinup: 0.55, impulse: 60, sound: 'gau8', flash: 6.5, casing: 'big', tracer: 0xffa040 },
  build(c) {
    const t = tones(c, { body: ['steel', '#8d949b'], furniture: ['polymer', '#25272b'], accent: ['gold', '#c9973a'], dark: ['gunmetal', '#3a4048'] }), g = new Gun(c, 'gau8'), b = g.body, Y = 0.15, stock = c.finish === 'stock';
    // Stepped rotor housing the size of a beer keg.
    turned(b, t.body, [[0, 0], [0.07, 0], [0.085, 0.015], [0.085, 0.09], [0.118, 0.105], [0.122, 0.115], [0.122, 0.34], [0.114, 0.352], [0.114, 0.56], [0.122, 0.566], [0.122, 0.66], [0.112, 0.672], [0.1, 0.672], [0.1, 0.62]], [0, Y, -0.02], 36);
    for (const [z, r, n] of [[-0.155, 0.122, 14], [-0.35, 0.122, 14], [-0.6, 0.122, 14], [-0.665, 0.122, 14]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.cyl(STEEL, 0.006, 0.006, 0.005, { p: [Math.cos(a) * r, Y + Math.sin(a) * r, z], r: [0, 0, a - PI / 2] }, 'y', 6); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3; b.rbox(BORE, 0.02, 0.004, 0.11, 0.0019, { p: [Math.cos(a) * 0.1135, Y + Math.sin(a) * 0.1135, -0.48], r: [0, 0, a - PI / 2] }); } b.cyl(paint('#c4261a'), 0.1145, 0.1145, 0.012, { p: [0, Y, -0.395] }, 'z', 36);
    // Twin hydraulic motors and their plumbing.
    for (const k of [-1, 1]) { b.cyl(t.dark, 0.034, 0.034, 0.12, { p: [k * 0.075, Y + 0.105, -0.07] }, 'z', 22).cyl(t.accent, 0.038, 0.038, 0.014, { p: [k * 0.075, Y + 0.105, -0.135] }, 'z', 6).cyl(t.body, 0.024, 0.024, 0.02, { p: [k * 0.075, Y + 0.105, 0.0] }, 'z', 18); b.pipe(t.accent, [[k * 0.075, Y + 0.13, -0.03], [k * 0.095, Y + 0.12, -0.16], [k * 0.115, Y + 0.085, -0.3], [k * 0.12, Y + 0.06, -0.44], [k * 0.108, Y + 0.05, -0.56]], 0.0075, 24, 8); }
    // Spine rail, carried on arches.
    for (const z of [-0.13, -0.36, -0.58]) b.rbox(t.dark, 0.04, 0.05, 0.03, 0.006, { p: [0, 0.284, z] }); b.rbox(t.dark, 0.034, 0.012, 0.52, 0.004, { p: [0, 0.3, -0.355] }); rail(b, t.dark, [0, 0.31, -0.355], 0.52, 'up', 0.024);
    b.pipe(t.dark, [[-0.12, 0.17, -0.42], [-0.168, 0.196, -0.42], [-0.175, 0.2, -0.45]], 0.0085, 10, 8).pipe(t.dark, [[-0.12, 0.17, -0.56], [-0.168, 0.196, -0.56], [-0.175, 0.2, -0.53]], 0.0085, 10, 8).capsule(RUBBER, 0.015, 0.08, { p: [-0.175, 0.2, -0.49] }, 'z');
    // Grip frame.
    b.rbox(t.dark, 0.042, 0.06, 0.12, 0.008, { p: [0, 0.058, -0.045] }); sil(b, t.furniture, [[-0.024, 0.04], [0.036, 0.042, 0.012], [0.034, 0.004, 0.03], [0.056, -0.08, 0.012], [0.014, -0.088, 0.012], [-0.006, -0.026, 0.03]], 0.036, { bevel: 0.011, seg: 4 }); for (let i = 0; i < 4; i++) b.rbox(RUBBER, 0.038, 0.005, 0.042, 0.002, { p: [0, 0.004 - i * 0.018, 0.015 + i * 0.005], r: [-0.22, 0, 0] }); strip(b, t.dark, [[-0.014, 0.01], [-0.03, -0.01], [-0.062, -0.01], [-0.08, 0.008], [-0.08, 0.036]], 0.016, 0.006);
    // Feed chute sweeping from the drum up into the right of the housing.
    chute(b, [[0.12, -0.1], [0.17, -0.055], [0.198, 0.03], [0.185, 0.115], [0.14, 0.158], [0.1, 0.165]], -0.25, 0.15, 0.036, 15, t.dark, t.accent);
    b.sign('30MM', 0.13, 0.05, { fg: '#17181b', bg: 'transparent' }, { p: [-0.1235, Y + 0.012, -0.24], r: [0, -PI / 2, 0] });
    g.irons((s) => notch(s, t.dark, 0.31, 0.328, -0.105, 0.012)); post(b, t.dark, 0.31, 0.328, -0.605);
    // Seven barrels. The star of the show.
    g.node('barrels', [0, Y, -0.66], (s) => { cluster(s, 7, 0.073, 0.0225, 0.0135, 0.02, -1.22, t.dark, t.body, [-0.2, -0.62, -1.02], 16); turned(s, t.body, [[0.09, 0], [0.105, 0.006], [0.105, 0.05], [0.09, 0.056], [0.086, 0.056], [0.086, 0]], [0, 0, -1.12], 32); for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * TAU; s.rbox(BORE, 0.026, 0.004, 0.028, 0.002, { p: [Math.cos(a) * 0.1042, Math.sin(a) * 0.1042, -1.148], r: [0, 0, a - PI / 2] }); } }, { local: true });
    // The drum. Roughly a dustbin.
    g.node('mag', [0, -0.13, -0.3], (s) => {
      const y = -0.13, z = -0.31, R = 0.148, skin: Surf = stock ? ['paint', '#59645a'] : t.body; s.cyl(skin, R, R, 0.34, { p: [0, y, z] }, 'z', 40); for (const q of [-0.17, -0.06, 0.06, 0.17]) s.cyl(t.dark, R + 0.005, R + 0.005, 0.014, { p: [0, y, z + q] }, 'z', 40);
      for (const k of [-1, 1]) { s.cyl(t.body, R * 0.42, R * 0.5, 0.018, { p: [0, y, z + k * 0.18], r: [0, k > 0 ? PI : 0, 0] }, 'z', 28).cyl(t.accent, 0.022, 0.022, 0.014, { p: [0, y, z + k * 0.19] }, 'z', 6); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.cyl(BRASS, 0.0155, 0.0155, 0.006, { p: [Math.cos(a) * 0.116, y + Math.sin(a) * 0.116, z + k * 0.171] }, 'z', 14).cyl(STEEL, 0.005, 0.005, 0.0075, { p: [Math.cos(a) * 0.116, y + Math.sin(a) * 0.116, z + k * 0.171] }, 'z', 8); } }
      s.sign('1,174 ROUNDS\n(HALF SIZE)', 0.1, 0.05, { fg: '#ffd84a', bg: 'transparent' }, { p: [-R - 0.0012, y + 0.01, z], r: [0, -PI / 2, 0] }); s.rbox(t.dark, 0.05, 0.05, 0.1, 0.006, { p: [0, 0.018, z] });
    });
    g.node('trigger', [0, 0.034, -0.044], (s) => { blade(s, STEEL, 0.034); }, { local: true });
    g.anchor('grip', [0, -0.016, 0.014], [-0.24, 0, 0]).anchor('support', [-0.175, 0.2, -0.49], [0, 0, 0]).anchor('charge', [-0.075, 0.26, -0.03]).anchor('magwell', [0, 0.02, -0.31]);
    g.muzzle([0, Y + 0.073, -1.885]).ejector([0.122, 0.1, -0.44]);
    return g.done({ sight: [0.3235, -0.105], eyeBack: 0.34, rot: { trigger: [-0.3, 0, 0] } });
  },
};
export const ROTARY = [minigun, gau8];
