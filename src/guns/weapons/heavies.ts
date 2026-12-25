import { Color } from 'three';
import type { PartDef } from '../../core/types';
import { BORE, BRASS, Gun, PI, RUBBER, STEEL, TAU, blade, engrave, notch, paint, perforate, post, rail, rings, screws, serrate, sil, sock, strip, tones, turned } from './kit';
import type { Sculpt, Surf } from '../../core/sculpt';

const hdr = (r: number, g: number, b: number) => new Color(r, g, b) as unknown as string;
const OD: Surf = ['paint', '#4a5632'];
/** Steel ammunition can centred at p, lid up, handle on top. */
export function ammoCan(s: Sculpt, surf: Surf, p: readonly [number, number, number], w: number, h: number, d: number, label: string) {
  const [x, y, z] = p; s.rbox(surf, w, h, d, 0.006, { p: [x, y, z] }, 2).rbox(surf, w + 0.006, 0.016, d + 0.006, 0.004, { p: [x, y + h / 2 - 0.004, z] }); for (const k of [-1, 1]) s.rbox(surf, w + 0.004, h * 0.62, 0.008, 0.002, { p: [x, y - 0.006, z + k * d * 0.33] });
  s.box(STEEL, 0.014, 0.034, 0.005, { p: [x, y + h / 2 - 0.02, z + d / 2 + 0.003] });
  for (const k of [-1, 1]) s.sign(label, d * 0.52, h * 0.34, { fg: '#ffd84a', bg: 'transparent' }, { p: [x + k * (w / 2 + 0.0008), y - 0.004, z], r: [0, (k * PI) / 2, 0] });
  return s;
}
/** Pair of vertical spade grips with a butterfly trigger between them. */
function spades(g: Gun, y: number, wood: Surf, metal: Surf) {
  const b = g.body; for (const k of [-1, 1]) { b.capsule(wood, 0.0155, 0.066, { p: [k * 0.058, y, 0] }).cyl(metal, 0.012, 0.012, 0.012, { p: [k * 0.058, y + 0.05, 0] }, 'y', 14).cyl(metal, 0.012, 0.012, 0.012, { p: [k * 0.058, y - 0.05, 0] }, 'y', 14); for (let i = 0; i < 4; i++) b.torus(metal, 0.0158, 0.0011, { p: [k * 0.058, y - 0.024 + i * 0.016, 0], r: [PI / 2, 0, 0] }, TAU, 14); }
  for (const q of [-1, 1]) b.pipe(metal, [[-0.058, y + q * 0.052, 0], [-0.045, y + q * 0.053, -0.018], [-0.02, y + q * 0.045, -0.036], [0.02, y + q * 0.045, -0.036], [0.045, y + q * 0.053, -0.018], [0.058, y + q * 0.052, 0]], 0.007, 16, 8);
  g.node('trigger', [0, y + 0.004, -0.026], (s) => { s.rbox(metal, 0.018, 0.03, 0.012, 0.003, {}); for (const k of [-1, 1]) s.rbox(STEEL, 0.026, 0.018, 0.005, 0.002, { p: [k * 0.02, 0.008, 0.005], r: [0, -k * 0.2, 0] }); }, { local: true });
  g.anchor('grip', [0.058, y, 0], [-0.05, 0, 0]).anchor('support', [-0.058, y, 0], [-0.22, 0, 0]);
}

const lmg_belt: PartDef = {
  id: 'lmg_belt', name: 'M249 SAW', tagline: 'Two hundred rounds of making a point.', kind: 'weapon', fits: ['rail'], weight: 6, size: 'heavy',
  sockets: [sock.muzzle(0.084, -0.735), sock.top(0.142, -0.05, 0.2), sock.front(0.1295, -0.34, 0.16), sock.under(0.038, -0.36, 0.12), sock.left(0.0345, 0.082, -0.35, 0.14), sock.right(0.0345, 0.082, -0.35, 0.14), sock.at('right_rear', 'right', [0.0275, 0.08, 0.02], 'Right Rear', 0.1), sock.mag(0.032, -0.12), sock.stock(0.078, 0.11), sock.ammo(0.0262, 0.08, -0.02, 0.06)],
  weapon: { damage: 42, rpm: 850, auto: true, pellets: 1, spread: 1.3, range: 220, recoil: 1.35, magSize: 200, reloadTime: 3.2, reloadType: 'belt', projectile: 'bullet', pierce: 2, impulse: 4.5, sound: 'lmg', flash: 2.2, casing: 'rifle', tracer: 0xff7a4a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#4a4f56'], furniture: ['polymer', '#5c6244'], accent: STEEL, dark: ['gunmetal', '#2a2d32'] }), g = new Gun(c, 'lmg_belt'), b = g.body, Y = 0.084;
    sil(b, t.body, [[-0.235, 0.036, 0.006], [-0.235, 0.104, 0.004], [0.1, 0.104, 0.006], [0.11, 0.094, 0.006], [0.11, 0.05, 0.006], [0.05, 0.034, 0.012]], 0.05, { bevel: 0.004 }); for (const k of [-1, 1]) { b.rbox(t.body, 0.006, 0.012, 0.32, 0.0025, { p: [k * 0.0255, 0.062, -0.07] }); b.rbox(t.dark, 0.0025, 0.02, 0.07, 0.001, { p: [k * 0.0252, 0.084, 0.05] }); }
    screws(b, STEEL, 0.025, 0.0042, [[-0.215, 0.046], [-0.215, 0.09], [0.09, 0.088], [0.09, 0.056], [0.0, 0.048], [-0.05, 0.048]], false); b.rbox(BORE, 0.003, 0.018, 0.06, 0.002, { p: [0.0255, 0.08, -0.11] });
    b.rbox(t.dark, 0.036, 0.012, 0.09, 0.003, { p: [-0.04, 0.093, -0.115] }).rbox(t.dark, 0.036, 0.004, 0.09, 0.0015, { p: [-0.04, 0.117, -0.115] });
    // Ribbed handguard, heat shield over a chunky barrel.
    sil(b, t.furniture, [[-0.455, 0.05, 0.012], [-0.455, 0.09, 0.008], [-0.235, 0.096], [-0.235, 0.04, 0.008], [-0.38, 0.038, 0.03]], 0.066, { bevel: 0.0145, seg: 4 }); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) b.rbox(t.dark, 0.003, 0.034, 0.008, 0.0014, { p: [k * 0.0328, 0.068, -0.262 - i * 0.021] });
    turned(b, t.dark, [[0.017, 0], [0.017, 0.22], [0.0135, 0.24], [0.0125, 0.46]], [0, Y, -0.23], 20); sil(b, t.dark, [[-0.46, 0.09], [-0.46, 0.112, 0.008], [-0.24, 0.112, 0.008], [-0.24, 0.09]], 0.036, { bevel: 0.007 }); for (let i = 0; i < 7; i++) for (const k of [-1, 0, 1]) b.rbox(BORE, 0.007, 0.003, 0.017, 0.0015, { p: [k * 0.0105, 0.1118 - Math.abs(k) * 0.0006, -0.265 - i * 0.027] }); rail(b, t.dark, [0, 0.1295, -0.34], 0.17); b.box(t.dark, 0.016, 0.014, 0.17, { p: [0, 0.119, -0.34] });
    b.cyl(t.body, 0.0105, 0.0105, 0.18, { p: [0, 0.055, -0.53] }, 'z', 14).cyl(t.body, 0.0135, 0.0135, 0.03, { p: [0, 0.055, -0.61] }, 'z', 14).rbox(t.dark, 0.026, 0.056, 0.026, 0.005, { p: [0, 0.07, -0.575] }); turned(b, t.dark, [[0.012, 0], [0.015, 0.004], [0.015, 0.05], [0.0125, 0.056], [0.006, 0.056], [0.006, 0.03]], [0, Y, -0.68], 18); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.rbox(BORE, 0.005, 0.003, 0.028, 0.0015, { p: [Math.cos(a) * 0.0145, Y + Math.sin(a) * 0.0145, -0.708], r: [0, 0, a - PI / 2] }); }
    b.rbox(t.dark, 0.012, 0.05, 0.016, 0.003, { p: [0, 0.114, -0.575] }); post(b, t.dark, 0.135, 0.154, -0.575); for (const k of [-1, 1]) b.box(t.dark, 0.003, 0.022, 0.014, { p: [k * 0.008, 0.144, -0.575] });
    // Folding carry handle and splayed bipod.
    b.pipe(t.dark, [[0.012, 0.1, -0.25], [0.04, 0.122, -0.25], [0.052, 0.13, -0.245]], 0.005, 8, 8).capsule(RUBBER, 0.0105, 0.075, { p: [0.054, 0.131, -0.205] }, 'z'); b.rbox(t.dark, 0.05, 0.016, 0.028, 0.004, { p: [0, 0.041, -0.575] });
    for (const k of [-1, 1]) b.pipe(t.dark, [[k * 0.02, 0.04, -0.575], [k * 0.058, -0.07, -0.6]], 0.0085, 1, 10).pipe(STEEL, [[k * 0.056, -0.066, -0.599], [k * 0.088, -0.16, -0.622]], 0.0058, 1, 10).cyl(t.dark, 0.0108, 0.0108, 0.014, { p: [k * 0.057, -0.068, -0.5995], r: [-0.23, 0, k * 0.33] }, 'y', 12).rbox(RUBBER, 0.024, 0.01, 0.036, 0.004, { p: [k * 0.089, -0.164, -0.623] });
    sil(b, ['polymer', '#26282c'], [[-0.022, 0.036], [0.034, 0.038, 0.012], [0.032, 0.006, 0.03], [0.058, -0.074, 0.01], [0.016, -0.082, 0.01], [-0.004, -0.03, 0.02], [-0.016, 0.01, 0.012]], 0.032, { bevel: 0.009, seg: 3 }); serrate(b, t.dark, 0.0162, -0.032, 0.05, 0.004, 0.036, 6, -0.32); strip(b, t.dark, [[-0.014, 0.012], [-0.032, 0.0], [-0.062, 0.002], [-0.072, 0.016], [-0.07, 0.036]], 0.014, 0.0045);
    g.stock((s) => { sil(s, t.furniture, [[0.105, 0.05, 0.006], [0.105, 0.102, 0.008], [0.16, 0.1, 0.02], [0.35, 0.106, 0.006], [0.35, -0.032, 0.012], [0.31, -0.036, 0.014], [0.27, 0.02, 0.03], [0.17, 0.048, 0.03]], 0.042, { bevel: 0.0105, seg: 3, holes: [[[0.26, 0.05, 0.008], [0.27, 0.078, 0.008], [0.328, 0.08, 0.008], [0.328, 0.01, 0.01], [0.31, 0.01, 0.01]]] }); s.rbox(RUBBER, 0.044, 0.146, 0.016, 0.006, { p: [0, 0.036, 0.354] }); s.pipe(t.dark, [[0, 0.108, 0.36], [0, 0.118, 0.34], [0, 0.115, 0.28], [0, 0.104, 0.25]], 0.0045, 10, 8); });
    g.node('cover', [0, 0.104, -0.215], (s) => { sil(s, t.body, [[-0.22, 0.102], [-0.215, 0.12, 0.006], [-0.17, 0.129, 0.01], [0.03, 0.129, 0.012], [0.055, 0.102]], 0.052, { bevel: 0.006, seg: 3 }); rail(s, t.dark, [0, 0.142, -0.065], 0.19); s.box(t.dark, 0.017, 0.01, 0.19, { p: [0, 0.1335, -0.065] }).rbox(t.dark, 0.06, 0.012, 0.018, 0.003, { p: [0, 0.112, 0.042] }); notch(s, t.dark, 0.142, 0.153, 0.024, 0.009); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.rbox(t.dark, 0.0025, 0.006, 0.05, 0.001, { p: [k * 0.0262, 0.112, -0.17 + i * 0.065] }); });
    g.node('charging', [0.026, 0.07, -0.06], (s) => { s.rbox(STEEL, 0.02, 0.008, 0.014, 0.002, { p: [0.034, 0.072, -0.06] }).capsule(t.dark, 0.0075, 0.02, { p: [0.05, 0.072, -0.06] }, 'z'); });
    g.node('trigger', [0, 0.036, -0.038], (s) => { blade(s, STEEL, 0.026); }, { local: true });
    g.node('mag', [0, 0.03, -0.12], (s) => { ammoCan(s, c.finish === 'stock' ? ['polymer', '#3f4a2c'] : t.furniture, [-0.005, -0.05, -0.12], 0.082, 0.13, 0.125, '200\nCARTRIDGES'); s.rbox(t.dark, 0.04, 0.02, 0.07, 0.004, { p: [0, 0.02, -0.12] }); });
    g.node('belt', [-0.03, 0.1, -0.12], null, { parent: 'mag' }).position.set(-0.03, 0.07, 0); g.belt('belt', [[-0.012, 0.106, -0.115], [-0.045, 0.106, -0.115], [-0.066, 0.09, -0.115], [-0.07, 0.06, -0.115], [-0.06, 0.03, -0.115], [-0.03, 0.012, -0.115]], 13, 0.0045, 0.058);
    g.anchor('grip', [0, -0.014, 0.014], [-0.34, 0, 0]).anchor('support', [0, 0.045, -0.33]).anchor('charge', [0.05, 0.072, -0.06], [0, 0, 0], 'charging').anchor('magwell', [0, 0.032, -0.12]);
    g.muzzle([0, Y, -0.737]).ejector([0.027, 0.08, -0.11]);
    return g.done({ sight: [0.15, 0.024], eyeBack: 0.24, rot: { trigger: [-0.3, 0, 0] }, kick: { charging: [0, 0, 0.05] }, ride: { top: 'cover' } });
  },
};

const hmg_50: PartDef = {
  id: 'hmg_50', name: 'M2 Browning .50', tagline: 'Designed in 1918. Nobody has found the off switch.', kind: 'weapon', fits: ['rail'], weight: 11, size: 'heavy',
  sockets: [sock.top(0.128, -0.17, 0.2), sock.front(0.118, -0.72, 0.18), sock.at('top_mid', 'up', [0, 0.128, -0.42], 'Middle Top Rail', 0.14), sock.left(0.0465, 0.06, -0.46, 0.12), sock.right(0.0465, 0.06, -0.4, 0.16), sock.at('left_front', 'left', [-0.0415, 0.075, -0.72], 'Left Jacket Rail', 0.14), sock.at('right_front', 'right', [0.0415, 0.075, -0.72], 'Right Jacket Rail', 0.14), sock.under(0.002, -0.42, 0.14), sock.at('under_front', 'down', [0, 0.034, -0.72], 'Under Jacket', 0.14), sock.muzzle(0.075, -1.4), sock.ammo(0.0438, 0.048, -0.098, 0.09)],
  weapon: { damage: 210, rpm: 520, auto: true, pellets: 1, spread: 0.9, range: 420, recoil: 2.9, magSize: 100, reloadTime: 3.4, reloadType: 'belt', projectile: 'bullet', pierce: 3, impulse: 24, sound: 'hmg', flash: 3.8, casing: 'big', tracer: 0xff6a3a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#50565e'], furniture: ['wood', '#5c2c16'], accent: STEEL, dark: ['gunmetal', '#30353c'] }), g = new Gun(c, 'hmg_50'), b = g.body, Y = 0.075;
    // Riveted slab receiver.
    sil(b, t.body, [[-0.52, 0.004, 0.006], [-0.52, 0.112, 0.004], [-0.045, 0.112, 0.004], [-0.045, 0.004, 0.006]], 0.082, { bevel: 0.004 }); b.rbox(t.dark, 0.09, 0.122, 0.022, 0.005, { p: [0, 0.057, -0.05] }).rbox(t.dark, 0.086, 0.118, 0.026, 0.006, { p: [0, 0.058, -0.525] });
    screws(b, STEEL, 0.0415, 0.0045, [[-0.08, 0.02], [-0.08, 0.096], [-0.14, 0.02], [-0.2, 0.02], [-0.26, 0.02], [-0.32, 0.02], [-0.38, 0.02], [-0.49, 0.02], [-0.49, 0.096], [-0.36, 0.096]], false); for (const k of [-1, 1]) b.rbox(t.dark, 0.004, 0.046, 0.13, 0.0015, { p: [k * 0.0415, 0.054, -0.14] });
    // Perforated barrel support, then a very long barrel.
    turned(b, t.dark, [[0.037, 0], [0.044, 0.004], [0.044, 0.024], [0.0375, 0.03], [0.0375, 0.31], [0.041, 0.314], [0.041, 0.336], [0.032, 0.34], [0.022, 0.34]], [0, Y, -0.53], 28); perforate(b, 0.0376, Y, -0.575, -0.835, 6, 8, 0.0098); turned(b, t.body, [[0.026, 0], [0.026, 0.06], [0.0215, 0.09], [0.0185, 0.5], [0.0215, 0.506], [0.0235, 0.53], [0.0235, 0.542], [0.008, 0.542], [0.008, 0.5]], [0, Y, -0.858], 22);
    for (let i = 0; i < 2; i++) b.cyl(t.accent, 0.0272, 0.0272, 0.012, { p: [0, Y, -0.895 - i * 0.02] }, 'z', 6); b.pipe(t.dark, [[0.0, 0.1, -0.945], [0.03, 0.115, -0.945], [0.055, 0.118, -0.945]], 0.0045, 8, 8).capsule(t.furniture, 0.011, 0.055, { p: [0.058, 0.118, -0.985] }, 'z');
    rail(b, t.dark, [0, 0.118, -0.72], 0.2); b.box(t.dark, 0.017, 0.014, 0.19, { p: [0, 0.107, -0.72] }); for (const k of [-1, 1] as const) rail(b, t.dark, [k * 0.0415, Y, -0.72], 0.15, k > 0 ? 'right' : 'left');
    b.rbox(t.dark, 0.015, 0.03, 0.02, 0.003, { p: [0, 0.128, -0.52] }); post(b, t.dark, 0.138, 0.163, -0.52); for (const k of [-1, 1]) b.box(t.dark, 0.003, 0.03, 0.018, { p: [k * 0.009, 0.151, -0.52] });
    // Feedway, belt and can on the left; charging handle on the right.
    b.rbox(t.dark, 0.05, 0.03, 0.095, 0.005, { p: [-0.056, 0.086, -0.29] }); b.rbox(BORE, 0.003, 0.018, 0.08, 0.002, { p: [-0.0815, 0.09, -0.29] }); b.rbox(BORE, 0.003, 0.03, 0.085, 0.002, { p: [0.0415, 0.08, -0.26] }); engrave(b, 'CAL .50', 1, 0.0438, 0.054, -0.14, 0.1, 0.022, '#d9e0e8'); engrave(b, 'POINT AT PROBLEM', -1, 0.0438, 0.054, -0.14, 0.12, 0.014, '#d9e0e8');
    b.rbox(t.dark, 0.05, 0.012, 0.11, 0.003, { p: [-0.098, -0.082, -0.29] }).pipe(t.dark, [[-0.04, 0.02, -0.25], [-0.06, -0.03, -0.25], [-0.075, -0.075, -0.25]], 0.006, 8, 8).pipe(t.dark, [[-0.04, 0.02, -0.33], [-0.06, -0.03, -0.33], [-0.075, -0.075, -0.33]], 0.006, 8, 8);
    spades(g, 0.056, t.furniture, t.dark);
    g.node('cover', [0, 0.112, -0.4], (s) => { sil(s, t.body, [[-0.4, 0.108], [-0.396, 0.12, 0.006], [-0.1, 0.12, 0.006], [-0.09, 0.108]], 0.078, { bevel: 0.005 }); rail(s, t.dark, [0, 0.128, -0.2], 0.18); s.box(t.dark, 0.017, 0.006, 0.18, { p: [0, 0.122, -0.2] }).rbox(t.dark, 0.088, 0.014, 0.026, 0.004, { p: [0, 0.112, -0.115] }); s.rbox(t.dark, 0.05, 0.008, 0.03, 0.002, { p: [0, 0.122, -0.33] }); });
    rail(b, t.dark, [0, 0.128, -0.45], 0.08); b.box(t.dark, 0.017, 0.01, 0.08, { p: [0, 0.119, -0.45] });
    b.rbox(t.dark, 0.05, 0.01, 0.03, 0.003, { p: [0, 0.116, -0.075] }); g.irons((s) => notch(s, t.dark, 0.12, 0.158, -0.075, 0.01)); for (const k of [-1, 1]) b.box(t.dark, 0.004, 0.036, 0.006, { p: [k * 0.013, 0.136, -0.075] });
    g.node('charging', [0.042, 0.04, -0.2], (s) => { s.rbox(STEEL, 0.008, 0.012, 0.09, 0.002, { p: [0.0445, 0.04, -0.23] }).cyl(STEEL, 0.006, 0.006, 0.03, { p: [0.06, 0.04, -0.2] }, 'x', 10).capsule(t.furniture, 0.0115, 0.034, { p: [0.083, 0.04, -0.2] }, 'y'); });
    g.node('mag', [-0.1, 0.0, -0.29], (s) => { ammoCan(s, c.finish === 'stock' ? OD : t.furniture, [-0.115, -0.022, -0.29], 0.066, 0.115, 0.17, '100 CAL .50\nLINKED'); });
    g.node('belt', [-0.09, 0.09, -0.29], null); g.belt('belt', [[-0.05, 0.094, -0.27], [-0.09, 0.098, -0.27], [-0.115, 0.088, -0.27], [-0.122, 0.06, -0.27], [-0.118, 0.03, -0.27]], 7, 0.0095, 0.118);
    g.anchor('charge', [0.083, 0.04, -0.2], [0, 0, 0], 'charging').anchor('magwell', [-0.115, 0.03, -0.29]);
    g.muzzle([0, Y, -1.402]).ejector([0.043, 0.08, -0.26]);
    return g.done({ sight: [0.1545, -0.075], eyeBack: 0.34, rot: { trigger: [0.12, 0, 0] }, kick: { charging: [0, 0, 0.07] } });
  },
};

/** One linked 40mm round seen nose-forward, for the instanced belt. All in the 'gold' material class. */
const link40 = (s: Sculpt) => { turned(s, ['gold', '#b9bec4'], [[0, 0], [0.0205, 0], [0.0205, 0.004], [0.0192, 0.006], [0.0192, 0.05], [0, 0.05]], [0, 0, 0.05], 12); turned(s, ['gold', '#7d8f3a'], [[0.0182, 0.049], [0.0182, 0.07], [0.0135, 0.092]], [0, 0, 0.05], 12); turned(s, BRASS, [[0.0137, 0.091], [0.009, 0.102], [0, 0.104]], [0, 0, 0.05], 12); s.box(['gold', '#55585c'], 0.034, 0.008, 0.012, { p: [0, 0, 0.018] }); };
const mk19: PartDef = {
  id: 'mk19', name: 'Mk 19 Grenade Machine Gun', tagline: 'Sixty grenades a minute, times six.', kind: 'weapon', fits: ['rail'], weight: 12, size: 'heavy',
  sockets: [sock.top(0.146, -0.2, 0.22), sock.front(0.1525, -0.6, 0.12), sock.left(0.0665, 0.06, -0.46, 0.12), sock.right(0.0665, 0.06, -0.36, 0.2), sock.at('right_rear', 'right', [0.0665, 0.06, -0.14], 'Right Rear', 0.12), sock.under(-0.01, -0.42, 0.18), sock.muzzle(0.078, -0.84)],
  weapon: { damage: 130, rpm: 350, auto: true, pellets: 1, spread: 1.6, range: 200, recoil: 2.7, magSize: 48, reloadTime: 3.5, reloadType: 'belt', projectile: 'grenade', speed: 46, splash: { radius: 5.2, damage: 480, force: 12, style: 'he' }, impulse: 14, sound: 'mk19', flash: 2.8, casing: 'none', tracer: 0xffc46a },
  build(c) {
    const t = tones(c, { body: ['paint', '#59624a'], furniture: ['polymer', '#25272b'], accent: STEEL, dark: ['gunmetal', '#33383a'] }), g = new Gun(c, 'mk19'), b = g.body, Y = 0.078;
    // Wide steel box with a stepped front.
    sil(b, t.body, [[-0.56, 0.0, 0.01], [-0.56, 0.118, 0.008], [-0.05, 0.118, 0.006], [-0.05, -0.008, 0.008], [-0.44, -0.01, 0.01]], 0.122, { bevel: 0.0055 }); b.rbox(t.dark, 0.132, 0.136, 0.022, 0.006, { p: [0, 0.056, -0.052] }).rbox(t.dark, 0.104, 0.11, 0.05, 0.008, { p: [0, 0.066, -0.575] });
    for (const k of [-1, 1]) { b.rbox(t.dark, 0.008, 0.02, 0.44, 0.003, { p: [k * 0.0625, 0.016, -0.29] }).rbox(t.dark, 0.005, 0.044, 0.2, 0.002, { p: [k * 0.0615, 0.076, -0.17] }); for (let i = 0; i < 3; i++) b.rbox(BORE, 0.003, 0.012, 0.03, 0.005, { p: [k * 0.0612, 0.09, -0.44 - i * 0.038] }); } screws(b, STEEL, 0.0615, 0.0055, [[-0.08, 0.1], [-0.08, 0.034], [-0.42, 0.05], [-0.54, 0.05], [-0.54, 0.018], [-0.3, 0.1], [-0.38, 0.1]]);
    // Fat fluted barrel with a slotted flash hider.
    turned(b, t.dark, [[0.044, 0], [0.044, 0.02], [0.0355, 0.03], [0.0335, 0.14], [0.042, 0.15], [0.042, 0.232], [0.0385, 0.238], [0.0205, 0.238], [0.0205, 0.12]], [0, Y, -0.6], 26); b.cyl(BORE, 0.0208, 0.0208, 0.002, { p: [0, Y, -0.79] }, 'z', 18); rings(b, t.body, 0.039, Y, -0.645, -0.73, 5, 0, 26, 0.4); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.rbox(BORE, 0.009, 0.004, 0.05, 0.002, { p: [Math.cos(a) * 0.0408, Y + Math.sin(a) * 0.0408, -0.792], r: [0, 0, a - PI / 2] }); }
    rail(b, t.dark, [0, 0.1525, -0.6], 0.1); b.rbox(t.dark, 0.02, 0.035, 0.1, 0.004, { p: [0, 0.132, -0.6] }); b.rbox(t.dark, 0.016, 0.03, 0.016, 0.003, { p: [0, 0.16, -0.535] }); post(b, t.dark, 0.17, 0.192, -0.535);
    b.rbox(t.dark, 0.06, 0.052, 0.14, 0.006, { p: [-0.086, 0.076, -0.3] }).rbox(BORE, 0.003, 0.04, 0.12, 0.003, { p: [-0.1165, 0.078, -0.3] }); b.rbox(BORE, 0.05, 0.003, 0.11, 0.003, { p: [0, -0.0095, -0.28] }); engrave(b, '40 MM  MK 19', 1, 0.0648, 0.077, -0.17, 0.17, 0.026, '#e6ecd2');
    b.rbox(t.dark, 0.08, 0.012, 0.13, 0.003, { p: [-0.15, -0.106, -0.3] }).pipe(t.dark, [[-0.06, 0.016, -0.25], [-0.09, -0.05, -0.25], [-0.115, -0.1, -0.25]], 0.0075, 8, 8).pipe(t.dark, [[-0.06, 0.016, -0.35], [-0.09, -0.05, -0.35], [-0.115, -0.1, -0.35]], 0.0075, 8, 8);
    spades(g, 0.054, t.furniture, t.dark);
    g.node('cover', [0, 0.118, -0.44], (s) => { sil(s, t.body, [[-0.44, 0.114], [-0.434, 0.132, 0.008], [-0.11, 0.132, 0.008], [-0.1, 0.114]], 0.114, { bevel: 0.006, seg: 2 }); rail(s, t.dark, [0, 0.146, -0.24], 0.24); s.box(t.dark, 0.018, 0.01, 0.24, { p: [0, 0.137, -0.24] }); for (const k of [-1, 1]) { s.rbox(t.dark, 0.012, 0.006, 0.26, 0.002, { p: [k * 0.034, 0.133, -0.27] }); s.rbox(t.dark, 0.02, 0.02, 0.026, 0.004, { p: [k * 0.05, 0.122, -0.115] }); } });
    b.rbox(t.dark, 0.05, 0.03, 0.02, 0.004, { p: [0, 0.13, -0.075] }); g.irons((s) => notch(s, t.dark, 0.14, 0.187, -0.075, 0.011)); for (const k of [-1, 1]) b.box(t.dark, 0.004, 0.044, 0.006, { p: [k * 0.0135, 0.162, -0.075] });
    g.node('charging', [0, 0.012, -0.12], (s) => { for (const k of [-1, 1]) s.rbox(STEEL, 0.012, 0.012, 0.09, 0.003, { p: [k * 0.069, 0.016, -0.14] }).capsule(paint('#c4261a'), 0.0105, 0.034, { p: [k * 0.088, 0.016, -0.105] }, 'x'); });
    g.node('mag', [-0.15, -0.02, -0.3], (s) => { ammoCan(s, c.finish === 'stock' ? OD : t.furniture, [-0.165, -0.03, -0.3], 0.096, 0.14, 0.2, '48 GRENADES\n40MM LINKED'); });
    g.node('belt', [-0.12, 0.08, -0.3], null); g.belt('belt', [[-0.1, 0.082, -0.28], [-0.135, 0.094, -0.28], [-0.168, 0.082, -0.28], [-0.178, 0.045, -0.28]], 4, 0.0195, 0.1, link40);
    g.anchor('charge', [0.088, 0.016, -0.105], [0, 0, 0], 'charging').anchor('magwell', [-0.165, 0.04, -0.3]);
    g.muzzle([0, Y, -0.842]);
    return g.done({ sight: [0.1835, -0.075], eyeBack: 0.34, rot: { trigger: [0.12, 0, 0] }, kick: { charging: [0, 0, 0.055] }, ride: { top: 'cover' } });
  },
};

const flamethrower: PartDef = {
  id: 'flamethrower', name: 'M2 Flamethrower', tagline: 'Medium rare is not on the menu.', kind: 'weapon', fits: ['rail'], weight: 7, size: 'heavy',
  sockets: [sock.top(0.137, -0.14, 0.18), sock.front(0.137, -0.42, 0.14), sock.left(0.0275, 0.09, -0.52, 0.1), sock.right(0.0275, 0.09, -0.52, 0.1), sock.under(0.062, -0.545, 0.08), sock.stock(0.07, 0.07)],
  weapon: { damage: 6, rpm: 1200, auto: true, pellets: 1, spread: 1.2, range: 30, recoil: 0.2, magSize: 160, reloadTime: 2.6, reloadType: 'fuel', projectile: 'flame', speed: 34, impulse: 0.4, sound: 'flame', flash: 0.8, casing: 'none', tracer: 0xff8a2a, incendiary: true },
  perk: 'Goes on burning after you have lost interest. Alt sprays it unlit. Somebody has to bring the spark.',
  build(c) {
    const t = tones(c, { body: ['paint', '#5d6a3c'], furniture: ['polymer', '#26282c'], accent: BRASS, dark: ['gunmetal', '#34393f'] }), g = new Gun(c, 'flamethrower'), b = g.body, Y = 0.09;
    // The wand: fuel pipe in a vented heat shield, igniter head.
    b.cyl(t.dark, 0.0145, 0.0145, 0.6, { p: [0, Y, -0.3] }, 'z', 18).cyl(t.body, 0.026, 0.026, 0.24, { p: [0, Y, -0.45] }, 'z', 24); perforate(b, 0.0262, Y, -0.345, -0.555, 6, 7, 0.0072); for (const z of [-0.33, -0.57]) turned(b, t.accent, [[0.0145, 0], [0.0285, 0], [0.0285, 0.014], [0.0145, 0.014]], [0, Y, z + 0.007], 24);
    turned(b, t.dark, [[0.02, 0], [0.034, 0.008], [0.034, 0.07], [0.03, 0.08], [0.038, 0.13], [0.0385, 0.138], [0.034, 0.138], [0.024, 0.08], [0.012, 0.07]], [0, Y, -0.59], 26); b.cyl(BORE, 0.02, 0.02, 0.002, { p: [0, Y, -0.672] }, 'z', 16); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.rbox(BORE, 0.012, 0.004, 0.03, 0.002, { p: [Math.cos(a) * 0.0335, Y + Math.sin(a) * 0.0335, -0.634], r: [0, 0, a - PI / 2] }); }
    b.cyl(t.accent, 0.0055, 0.0055, 0.2, { p: [0.016, Y - 0.034, -0.62] }, 'z', 10).cyl(STEEL, 0.0085, 0.0085, 0.024, { p: [0.016, Y - 0.034, -0.72] }, 'z', 12);
    // Valve body, pressure gauge.
    b.rbox(t.dark, 0.044, 0.06, 0.12, 0.009, { p: [0, 0.082, -0.03] }).cyl(t.accent, 0.021, 0.021, 0.016, { p: [0, Y, -0.098] }, 'z', 6); b.cyl(BRASS, 0.019, 0.019, 0.014, { p: [-0.026, 0.1, -0.03] }, 'x', 24).cyl(paint('#f6f2e4'), 0.0165, 0.0165, 0.001, { p: [-0.0336, 0.1, -0.03] }, 'x', 24).box(paint('#d11f14'), 0.001, 0.0135, 0.0022, { p: [-0.0345, 0.105, -0.0335], r: [0.7, 0, 0] }); for (let i = 0; i < 6; i++) { const a = -0.4 + i * 0.75; b.box(BORE, 0.001, 0.003, 0.0014, { p: [-0.0343, 0.1 + Math.sin(a) * 0.0135, -0.03 + Math.cos(a) * 0.0135], r: [-a + PI / 2, 0, 0] }); }
    rail(b, t.dark, [0, 0.137, -0.14], 0.2); b.box(t.dark, 0.017, 0.024, 0.18, { p: [0, 0.122, -0.13] }); rail(b, t.dark, [0, 0.137, -0.43], 0.16); b.box(t.dark, 0.017, 0.022, 0.15, { p: [0, 0.124, -0.43] }); b.rbox(t.dark, 0.018, 0.034, 0.02, 0.003, { p: [0, 0.122, -0.032] }); g.irons((s) => notch(s, t.dark, 0.137, 0.15, -0.03)); post(b, t.dark, 0.137, 0.15, -0.5);
    for (const [z, y] of [[0, 0], [-0.485, 0.002]] as const) { sil(b, t.furniture, [[z - 0.022, 0.066], [z + 0.03, 0.066], [z + 0.03, 0.01 + y, 0.03], [z + 0.046, -0.07 + y, 0.012], [z + 0.012, -0.076 + y, 0.012], [z - 0.008, -0.02 + y, 0.03]], 0.031, { bevel: 0.0095, seg: 4 }); for (let i = 0; i < 4; i++) b.rbox(RUBBER, 0.033, 0.005, 0.036, 0.002, { p: [0, 0.012 - i * 0.017, z + 0.012 + i * 0.0045], r: [-0.2, 0, 0] }); } strip(b, t.dark, [[-0.018, 0.03], [-0.032, 0.012], [-0.062, 0.012], [-0.076, 0.03], [-0.074, 0.056]], 0.014, 0.005);
    g.stock((s) => { s.pipe(t.dark, [[0, 0.084, 0.02], [0, 0.082, 0.1], [0, 0.074, 0.2]], 0.0085, 8, 10); sil(s, t.furniture, [[0.18, -0.03, 0.014], [0.184, 0.092, 0.014], [0.21, 0.094, 0.006], [0.21, -0.036, 0.006]], 0.036, { bevel: 0.008 }); s.rbox(RUBBER, 0.038, 0.136, 0.014, 0.006, { p: [0, 0.028, 0.216] }); });
    // Twin fuel tanks and the nitrogen bottle, slung in a cradle so the whole lot drops out for refuelling.
    g.node('mag', [0, 0.03, -0.24], (s) => {
      for (const k of [-1, 1]) { s.capsule(t.body, 0.045, 0.2, { p: [k * 0.05, -0.012, -0.25] }, 'z'); for (const z of [-0.33, -0.17]) s.cyl(t.dark, 0.0462, 0.0462, 0.016, { p: [k * 0.05, -0.012, z] }, 'z', 24); s.cyl(t.accent, 0.012, 0.012, 0.016, { p: [k * 0.05, -0.012, -0.105] }, 'z', 12); s.pipe(t.accent, [[k * 0.05, -0.012, -0.1], [k * 0.05, 0.004, -0.084], [k * 0.03, 0.03, -0.082], [0, 0.044, -0.086]], 0.0055, 12, 8); s.sign('FLAMMABLE', 0.12, 0.026, { fg: '#fff', bg: '#c4261a', border: '#fff' }, { p: [k * 0.0958, -0.012, -0.25], r: [0, (k * PI) / 2, 0] }); }
      s.capsule(paint('#c9b03a'), 0.021, 0.16, { p: [0, -0.052, -0.25] }, 'z').cyl(STEEL, 0.008, 0.008, 0.02, { p: [0, -0.052, -0.138] }, 'z', 10); for (const z of [-0.33, -0.17]) s.rbox(t.dark, 0.026, 0.046, 0.016, 0.004, { p: [0, 0.046, z] });
    });
    b.pipe(RUBBER, [[0.02, 0.07, -0.08], [0.046, 0.045, -0.09], [0.058, 0.058, -0.16], [0.045, 0.082, -0.27], [0.022, 0.088, -0.33]], 0.0075, 20, 8);
    const pilot = c.sculpt('flame'); turned(pilot, ['glow', hdr(1.9, 0.62, 0.1)], [[0, -0.004], [0.007, 0.004], [0.0085, 0.014], [0.0045, 0.034], [0, 0.05]], [0, 0, 0], 10); turned(pilot, ['glow', hdr(0.4, 0.8, 2.2)], [[0, -0.005], [0.0085, 0.001], [0.0088, 0.008], [0, 0.012]], [0, 0, 0], 10); const pg = pilot.build(); pg.name = 'pilot'; pg.position.set(0.016, Y - 0.034, -0.733); g.group.add(pg);
    g.node('trigger', [0, 0.05, -0.034], (s) => { blade(s, STEEL, 0.03); }, { local: true });
    g.anchor('grip', [0, 0.004, 0.012], [-0.22, 0, 0]).anchor('support', [0, 0.004, -0.473], [-0.22, 0, 0]).anchor('charge', [-0.03, 0.1, -0.03]).anchor('magwell', [0, 0.05, -0.25]);
    g.muzzle([0, Y, -0.73]);
    return g.done({ sight: [0.146, -0.03], eyeBack: 0.28, rot: { trigger: [-0.3, 0, 0] } });
  },
};
export const HEAVIES = [lmg_belt, flamethrower, hmg_50, mk19];

