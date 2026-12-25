import type { PartBuildCtx, PartDef } from '../../core/types';
import { BLUED, BORE, BRASS, Gun, PI, RUBBER, STEEL, TAU, barrel, blade, engrave, notch, paint, post, rail, rings, screws, serrate, sil, sock, splitStock, strip, tones, turned, wood } from './kit';
import type { Color, Sculpt, Surf } from '../../core/sculpt';

const RED: Color = '#c9281c';
/** Shotgun shell, base at z = 0, pointing forward. */
function shell(s: Sculpt, x: number, y: number, z: number, r: number, len: number, hull: Surf = paint(RED), axis: 'y' | 'z' = 'z') {
  const at = (d: number): [number, number, number] => (axis === 'z' ? [x, y, z - d] : [x, y + d, z]);
  return s.cyl(BRASS, r * 1.1, r * 1.1, len * 0.04, { p: at(len * 0.02) }, axis, 14).cyl(BRASS, r, r, len * 0.24, { p: at(len * 0.14) }, axis, 14).cyl(hull, r * 0.97, r * 0.97, len * 0.72, { p: at(len * 0.62) }, axis, 14).cyl(BORE, r * 0.5, r * 0.5, len * 0.01, { p: at(len * 0.985) }, axis, 8);
}

const shotgun_pump: PartDef = {
  id: 'shotgun_pump', name: 'Pump-Action 12 Gauge', tagline: 'The sound alone has ended meetings.', kind: 'weapon', fits: ['rail'], weight: 3.2, size: 'longarm',
  sockets: [sock.muzzle(0.084, -0.655), sock.top(0.117, -0.09, 0.12), sock.front(0.0975, -0.42, 0.1), sock.under(0.0265, -0.49, 0.06), sock.left(0.0195, 0.074, -0.14, 0.05), sock.right(0.0195, 0.057, -0.06, 0.05), sock.stock(0.04, 0.075), sock.ammo(0.0195, 0.068, -0.0698, 0.086)],
  weapon: { damage: 19, rpm: 78, auto: false, pellets: 9, spread: 4, range: 60, recoil: 2.6, magSize: 7, reloadTime: 2.6, reloadType: 'shells', projectile: 'bullet', impulse: 3.6, sound: 'shotgun', flash: 2.5, casing: 'shell', tracer: 0xffd27a },
  build(c) {
    const t = tones(c, { body: BLUED, furniture: wood('#7a4320'), accent: BRASS, dark: ['gunmetal', '#2b313b'] }), g = new Gun(c, 'shotgun_pump'), b = g.body, Y = 0.084;
    sil(b, t.body, [[-0.185, 0.038, 0.006], [-0.185, 0.102, 0.004], [-0.02, 0.102, 0.02], [0.03, 0.084, 0.03], [0.05, 0.054, 0.01], [0.044, 0.032, 0.006], [-0.02, 0.03, 0.006]], 0.036, { bevel: 0.005 });
    splitStock(g, t.furniture, [[0.026, 0.034], [0.032, 0.076, 0.012], [0.07, 0.044, 0.04], [0.12, 0.046, 0.03], [0.36, 0.028, 0.006], [0.366, -0.1, 0.008], [0.15, -0.05, 0.08], [0.09, -0.052, 0.03], [0.058, -0.06, 0.016], [0.034, -0.044, 0.02], [0.026, 0.0, 0.03]], 0.037, 0.09, { bevel: 0.0115, seg: 4 }, (s) => { s.rbox(['rubber', '#7d2a1c'], 0.038, 0.134, 0.02, 0.007, { p: [0, -0.036, 0.374], r: [-0.04, 0, 0] }).box(paint('#17181b'), 0.036, 0.131, 0.003, { p: [0, -0.036, 0.3645], r: [-0.04, 0, 0] }); });
    const chk = wood('#4f2810'); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) for (const a of [-0.7, 0.7]) b.box(chk, 0.0012, 0.0013, 0.026, { p: [k * 0.0186, -0.002 - i * 0.006, 0.058 + i * 0.001], r: [a, 0, 0] });
    // Barrel over magazine tube with a ventilated rib.
    barrel(b, t.body, 0, Y, -0.18, -0.652, 0.0125, 0.0092, 20); b.box(t.body, 0.008, 0.003, 0.44, { p: [0, 0.1025, -0.42] }); for (let i = 0; i < 12; i++) b.box(t.body, 0.006, 0.006, 0.008, { p: [0, 0.0985, -0.22 - i * 0.036] });
    b.cyl(t.dark, 0.0122, 0.0122, 0.35, { p: [0, 0.054, -0.35] }, 'z', 18); turned(b, t.accent, [[0, 0], [0.0142, 0], [0.0142, 0.012], [0.011, 0.018], [0, 0.018]], [0, 0.054, -0.522], 18); rings(b, t.body, 0.0146, 0.054, -0.523, -0.533, 3); b.rbox(t.body, 0.026, 0.056, 0.013, 0.005, { p: [0, 0.068, -0.505] });
    b.sphere(t.accent, 0.0036, { p: [0, 0.1075, -0.64] }, 10); rail(b, t.dark, [0, 0.117, -0.09], 0.13, 'up', 0.02); b.box(t.dark, 0.014, 0.012, 0.13, { p: [0, 0.107, -0.09] });
    b.rbox(BORE, 0.003, 0.021, 0.062, 0.003, { p: [0.0172, 0.076, -0.12] }).rbox(STEEL, 0.003, 0.016, 0.056, 0.002, { p: [0.0176, 0.076, -0.119] }); b.rbox(BORE, 0.018, 0.003, 0.07, 0.001, { p: [0, 0.033, -0.12] });
    // Six spares in a side saddle.
    b.rbox(t.dark, 0.004, 0.034, 0.09, 0.002, { p: [-0.0195, 0.066, -0.066] }); for (let i = 0; i < 4; i++) shell(b, -0.0275, 0.042, -0.102 + i * 0.0215, 0.0085, 0.052, paint(RED), 'y'); b.rbox(RUBBER, 0.012, 0.016, 0.09, 0.004, { p: [-0.0265, 0.064, -0.07] });
    screws(b, STEEL, 0.018, 0.004, [[-0.155, 0.045], [0.012, 0.05]], false); engrave(b, '12 GA', 1, 0.0184, 0.052, -0.03, 0.036, 0.012, '#c9d2de');
    strip(b, t.dark, [[0.014, 0.032], [0.012, 0.004], [-0.014, -0.01], [-0.044, -0.004], [-0.052, 0.014], [-0.056, 0.034]], 0.013, 0.0045); b.box(t.dark, 0.014, 0.006, 0.085, { p: [0, 0.031, -0.02] });
    g.node('pump', [0, 0.054, -0.31], (s) => { turned(s, t.furniture, [[0.013, -0.082], [0.022, -0.082], [0.0245, -0.07], [0.0225, -0.04], [0.0225, 0.04], [0.0245, 0.07], [0.021, 0.084], [0.013, 0.084]], [0, 0.056, -0.33], 22); for (let i = 0; i < 9; i++) s.cyl(chk, 0.0235, 0.0235, 0.0035, { p: [0, 0.056, -0.295 - i * 0.0085] }, 'z', 22); for (const k of [-1, 1]) s.box(STEEL, 0.003, 0.007, 0.1, { p: [k * 0.0118, 0.052, -0.21] }); });
    g.node('trigger', [0, 0.034, -0.016], (s) => { blade(s, t.accent, 0.028); }, { local: true });
    g.anchor('grip', [0, -0.008, 0.052], [-0.5, 0, 0]).anchor('support', [0, 0.05, -0.33], [0, 0, 0], 'pump').anchor('charge', [0, 0.05, -0.33], [0, 0, 0], 'pump').anchor('magwell', [0, 0.03, -0.12]);
    g.muzzle([0, Y, -0.657]).ejector([0.019, 0.078, -0.12]);
    return g.done({ sight: [0.1215, -0.03], eyeBack: 0.3, rot: { trigger: [-0.3, 0, 0] }, manual: { node: 'pump', move: [0, 0, 0.088] } });
  },
};

const shotgun_db: PartDef = {
  id: 'shotgun_db', name: 'Sawed-Off Double Barrel', tagline: 'Someone lost patience with the other two feet.', kind: 'weapon', fits: ['rail'], weight: 2.1, size: 'longarm',
  sockets: [sock.muzzle(0.079, -0.405), sock.top(0.0985, -0.06, 0.05), sock.at('top_front', 'up', [0, 0.0975, -0.24], 'Barrel Rib', 0.14), sock.under(0.0355, -0.21, 0.1), sock.left(0.0285, 0.072, -0.2, 0.12), sock.right(0.0285, 0.072, -0.2, 0.12), sock.ammo(0.0225, 0.061, -0.036, 0.06)],
  weapon: { damage: 21, rpm: 320, auto: false, pellets: 12, spread: 6.2, range: 45, recoil: 3.3, magSize: 2, reloadTime: 1.5, reloadType: 'break', projectile: 'bullet', impulse: 4.6, sound: 'shotgun', flash: 3.2, casing: 'none', tracer: 0xffc46a },
  build(c) {
    const t = tones(c, { body: ['steel', '#a9a294'], furniture: wood('#6a3214'), accent: BRASS, dark: ['gunmetal', '#39404c'] }), g = new Gun(c, 'shotgun_db'), b = g.body, Y = 0.079, X = 0.0132;
    // Case-coloured action body with side plates.
    sil(b, t.body, [[-0.125, 0.034, 0.006], [-0.125, 0.056], [-0.075, 0.058], [-0.073, 0.092, 0.006], [-0.03, 0.09, 0.02], [0.012, 0.064, 0.03], [0.036, 0.05, 0.004], [0.03, 0.03, 0.01], [-0.05, 0.028, 0.01]], 0.044, { bevel: 0.007, seg: 3 }); rail(b, t.dark, [0, 0.0985, -0.058], 0.036, 'up', 0.018); b.rbox(t.body, 0.016, 0.01, 0.036, 0.002, { p: [0, 0.0895, -0.056] });
    for (const k of [-1, 1] as const) { sil(b, t.accent, [[-0.066, 0.04, 0.012], [-0.066, 0.072, 0.012], [-0.026, 0.074, 0.02], [0.016, 0.052, 0.012], [0.012, 0.038, 0.012]], 0.0025, { x: k * 0.0222, bevel: 0.0009 }); engrave(b, '\u2766', k, 0.0238, 0.057, -0.034, 0.034, 0.024, '#5c3a0c'); } screws(b, STEEL, 0.0235, 0.003, [[-0.058, 0.048], [0.006, 0.045]], false);
    // Bird's-head stock.
    sil(b, t.furniture, [[0.02, 0.031, 0.01], [0.02, 0.062, 0.014], [0.052, 0.05, 0.03], [0.09, 0.006, 0.04], [0.12, -0.062, 0.024], [0.092, -0.088, 0.024], [0.054, -0.066, 0.02], [0.028, -0.004, 0.04], [-0.01, 0.026, 0.012]], 0.037, { bevel: 0.0125, seg: 4 });
    strip(b, t.dark, [[0.012, 0.03], [0.004, 0.002], [-0.03, -0.01], [-0.068, 0.0], [-0.078, 0.016], [-0.082, 0.032]], 0.013, 0.0045);
    g.node('break', [0, 0.044, -0.112], (s) => {
      for (const k of [-1, 1]) { s.tube(t.dark, 0.0136, 0.0096, 0.328, { p: [k * X, Y, -0.24] }, 'z', 20).cyl(BORE, 0.0097, 0.0097, 0.002, { p: [k * X, Y, -0.36] }, 'z', 14).tube(STEEL, 0.01355, 0.0097, 0.0016, { p: [k * X, Y, -0.4046] }, 'z', 20); }
      s.box(t.dark, 0.008, 0.005, 0.326, { p: [0, 0.0905, -0.24] }); rail(s, t.dark, [0, 0.0975, -0.24], 0.13, 'up', 0.016); s.sphere(BRASS, 0.003, { p: [0, 0.0955, -0.396] }, 8); s.rbox(t.body, 0.046, 0.022, 0.03, 0.004, { p: [0, 0.069, -0.092] });
      sil(s, t.furniture, [[-0.3, 0.052, 0.014], [-0.3, 0.076, 0.01], [-0.13, 0.078], [-0.13, 0.036, 0.006], [-0.22, 0.036, 0.03]], 0.052, { bevel: 0.0145, seg: 4 }); s.rbox(t.accent, 0.012, 0.004, 0.03, 0.002, { p: [0, 0.0355, -0.19] });
    });
    g.rounds('break', [[-X, Y, -0.074], [X, Y, -0.074]], (s) => shell(s, 0, 0, 0, 0.0094, 0.06));
    g.node('hammer', [0, 0.074, -0.012], (s) => { for (const k of [-1, 1]) sil(s, t.dark, [[-0.006, -0.006], [0.007, -0.006], [0.009, 0.014, 0.006], [0.026, 0.026, 0.003], [0.022, 0.032, 0.003], [-0.004, 0.022, 0.006]], 0.0075, { x: k * 0.0135 }); }, { local: true });
    g.node('trigger', [0, 0.032, -0.026], (s) => { blade(s, t.accent, 0.028); sil(s, t.accent, [[-0.026, 0.006], [-0.018, 0.006], [-0.02, -0.014, 0.01], [-0.028, -0.026], [-0.031, -0.025], [-0.026, -0.012, 0.01]], 0.006, { bevel: 0.001 }); }, { local: true });
    g.anchor('grip', [0, -0.012, 0.058], [-0.52, 0, 0]).anchor('support', [0, 0.045, -0.2], [0, 0, 0], 'break').anchor('charge', [0, 0.09, 0], [0, 0, 0]).anchor('magwell', [0, Y, -0.074], [PI / 2, 0, 0], 'break');
    g.muzzle([-X, Y, -0.407], 'break').muzzle([X, Y, -0.407], 'break');
    return g.done({ sight: [0.104, -0.05], eyeBack: 0.32, rot: { trigger: [-0.3, 0, 0], hammer: [0.6, 0, 0] }, ride: { top_front: 'break', muzzle: 'break', under: 'break', left: 'break', right: 'break' } });
  },
};

const shotgun_auto: PartDef = {
  id: 'shotgun_auto', name: 'AA-12 Auto Shotgun', tagline: 'Thirty-two arguments, one very long sentence.', kind: 'weapon', fits: ['rail'], weight: 5.2, size: 'longarm',
  sockets: [sock.muzzle(0.074, -0.605), sock.top(0.1435, -0.06, 0.16), sock.front(0.1155, -0.35, 0.1), sock.under(0.024, -0.33, 0.12), sock.left(0.0285, 0.076, -0.29, 0.16), sock.right(0.0285, 0.076, -0.33, 0.12), sock.mag(0.016, -0.128), sock.stock(0.07, 0.13), sock.ammo(0.0255, 0.069, -0.01, 0.08)],
  weapon: { damage: 26, rpm: 300, auto: true, pellets: 9, spread: 4.4, range: 60, recoil: 2.3, magSize: 32, reloadTime: 2.4, reloadType: 'drum', projectile: 'bullet', impulse: 4.4, sound: 'shotgun', flash: 2.8, casing: 'shell', tracer: 0xffc46a },
  build(c) {
    const t = tones(c, { body: ['polymer', '#3b3f45'], furniture: ['polymer', '#5a604a'], accent: STEEL, dark: ['polymer', '#212327'] }), g = new Gun(c, 'shotgun_auto'), b = g.body, Y = 0.074;
    // A brick with opinions: slab-sided clamshell receiver.
    sil(b, t.body, [[-0.43, 0.028, 0.012], [-0.43, 0.098, 0.014], [-0.4, 0.106, 0.01], [0.12, 0.106, 0.012], [0.135, 0.09, 0.006], [0.135, 0.044, 0.008], [0.06, 0.03, 0.02], [-0.04, 0.03, 0.006], [-0.076, 0.016, 0.004], [-0.18, 0.016, 0.004], [-0.2, 0.026, 0.01]], 0.05, { bevel: 0.007, seg: 3 });
    for (const k of [-1, 1]) { for (let i = 0; i < 6; i++) b.rbox(t.dark, 0.003, 0.042, 0.011, 0.0015, { p: [k * 0.0252, 0.064, -0.25 - i * 0.027], r: [0.22, 0, 0] }); b.rbox(t.furniture, 0.0035, 0.012, 0.15, 0.0017, { p: [k * 0.0252, 0.092, -0.31] }); b.rbox(t.dark, 0.003, 0.004, 0.36, 0.001, { p: [k * 0.0252, 0.042, -0.04] }); }
    b.rbox(BORE, 0.003, 0.026, 0.07, 0.003, { p: [0.0248, 0.078, -0.12] }).rbox(STEEL, 0.003, 0.021, 0.064, 0.002, { p: [0.0252, 0.078, -0.119] }); screws(b, STEEL, 0.025, 0.0048, [[0.115, 0.09], [0.115, 0.056], [-0.055, 0.09], [-0.215, 0.09], [-0.41, 0.09], [-0.41, 0.04]]);
    // Tall sight bridge that doubles as a carry handle.
    sil(b, t.dark, [[-0.17, 0.1], [-0.15, 0.13, 0.008], [-0.145, 0.138], [0.03, 0.138], [0.036, 0.13, 0.008], [0.055, 0.1]], 0.02, { bevel: 0.003, holes: [[[-0.136, 0.108, 0.004], [-0.124, 0.126, 0.005], [0.012, 0.126, 0.005], [0.024, 0.108, 0.004]]] }); rail(b, t.dark, [0, 0.1435, -0.058], 0.17); rail(b, t.dark, [0, 0.1155, -0.35], 0.1); b.box(t.dark, 0.016, 0.006, 0.1, { p: [0, 0.1085, -0.35] }); rail(b, t.dark, [0, 0.024, -0.335], 0.12, 'down'); b.box(t.dark, 0.016, 0.008, 0.12, { p: [0, 0.031, -0.335] });
    barrel(b, STEEL, 0, Y, -0.42, -0.57, 0.0135, 0.0095, 20); turned(b, t.dark, [[0.0135, -0.008], [0.019, -0.008], [0.019, 0.034], [0.0165, 0.04], [0.0098, 0.04], [0.0098, 0.02]], [0, Y, -0.564], 20); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + PI / 6; b.rbox(BORE, 0.007, 0.003, 0.022, 0.0015, { p: [Math.cos(a) * 0.0185, Y + Math.sin(a) * 0.0185, -0.582], r: [0, 0, a - PI / 2] }); }
    b.rbox(t.dark, 0.02, 0.03, 0.02, 0.004, { p: [0, 0.113, -0.415] }); post(b, t.dark, 0.126, 0.153, -0.415, '#ff5a2a'); for (const k of [-1, 1]) b.box(t.dark, 0.003, 0.024, 0.014, { p: [k * 0.008, 0.138, -0.415] }); g.irons((s) => notch(s, t.dark, 0.1435, 0.153, 0.024));
    sil(b, t.furniture, [[-0.028, 0.032], [0.034, 0.034, 0.012], [0.032, 0.004, 0.03], [0.056, -0.078, 0.01], [0.012, -0.086, 0.01], [-0.008, -0.03, 0.02], [-0.02, 0.006, 0.012]], 0.034, { bevel: 0.009, seg: 3 }); serrate(b, t.dark, 0.0172, -0.034, 0.05, 0.0, 0.036, 6, -0.32);
    strip(b, t.body, [[-0.018, 0.008], [-0.036, -0.006], [-0.066, -0.004], [-0.074, 0.01], [-0.072, 0.024]], 0.016, 0.006);
    g.stock((s) => { sil(s, t.body, [[0.13, 0.046, 0.006], [0.13, 0.104, 0.006], [0.33, 0.1, 0.006], [0.33, -0.036, 0.01], [0.29, -0.04, 0.012], [0.2, 0.034, 0.03]], 0.044, { bevel: 0.008, seg: 3 }); sil(s, t.dark, [[0.2, 0.06, 0.008], [0.2, 0.086, 0.008], [0.3, 0.084, 0.008], [0.3, 0.022, 0.012]], 0.0455, { bevel: 0.001 }); s.rbox(['rubber', '#17181b'], 0.046, 0.146, 0.022, 0.008, { p: [0, 0.031, 0.337] }); });
    g.node('charging', [0, 0.112, -0.2], (s) => { s.rbox(t.dark, 0.012, 0.012, 0.03, 0.003, { p: [0, 0.111, -0.215] }).capsule(paint('#ff6a13'), 0.0085, 0.036, { p: [0, 0.121, -0.215] }, 'x'); });
    g.node('trigger', [0, 0.028, -0.04], (s) => { blade(s, STEEL, 0.026); }, { local: true });
    g.node('mag', [0, 0.016, -0.128], (s) => {
      const cy = -0.082; s.rbox(t.dark, 0.036, 0.05, 0.08, 0.004, { p: [0, -0.012, 0] }).cyl(t.dark, 0.086, 0.086, 0.062, { p: [0, cy, 0] }, 'x', 32); for (const k of [-1, 1]) { s.cyl(t.body, 0.079, 0.084, 0.006, { p: [k * 0.034, cy, 0], r: [0, k > 0 ? 0 : PI, 0] }, 'x', 32).cyl(STEEL, 0.014, 0.016, 0.006, { p: [k * 0.0385, cy, 0], r: [0, k > 0 ? 0 : PI, 0] }, 'x', 6); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.rbox(t.dark, 0.003, 0.042, 0.009, 0.0014, { p: [k * 0.0368, cy + Math.cos(a) * 0.049, Math.sin(a) * 0.049], r: [a, 0, 0] }); } }
      for (let i = 0; i < 14; i++) { const a = PI * 0.75 + (i / 14) * TAU * 0.82; s.cyl(i % 2 ? paint(RED) : BRASS, 0.009, 0.009, 0.05, { p: [0, cy + Math.cos(a) * 0.0795, Math.sin(a) * 0.0795] }, 'x', 10); }
    }, { local: true });
    g.anchor('grip', [0, -0.016, 0.014], [-0.32, 0, 0]).anchor('support', [0, 0.03, -0.33]).anchor('charge', [0, 0.121, -0.215], [0, 0, 0], 'charging').anchor('magwell', [0, 0.016, -0.128]);
    g.muzzle([0, Y, -0.607]).ejector([0.026, 0.08, -0.12]);
    return g.done({ sight: [0.1492, 0.024], eyeBack: 0.2, rot: { trigger: [-0.3, 0, 0] }, kick: { charging: [0, 0, 0.012] } });
  },
};

/** Victorian scrollwork, burnished into the action. */
const scroll = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.strokeStyle = '#4a3a22'; g.lineWidth = h * 0.022; g.lineCap = 'round';
  const curl = (x: number, y: number, r: number, d: number, a0: number) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, a = a0 + d * k * 8.5, q = r * (1 - k * 0.92); const px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); for (let i = 0; i < 5; i++) { const a = a0 + d * i * 0.9; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12, r * 0.2, r * 0.07, a + 0.8 * d, 0, 7); g.stroke(); } };
  for (let i = 0; i < 6; i++) { curl(w * (0.09 + i * 0.165), h * (i % 2 ? 0.66 : 0.34), h * 0.23, i % 2 ? 1 : -1, i); curl(w * (0.17 + i * 0.165), h * (i % 2 ? 0.24 : 0.78), h * 0.13, i % 2 ? -1 : 1, i * 2); }
  g.lineWidth = h * 0.03; g.strokeRect(w * 0.012, h * 0.05, w * 0.976, h * 0.9);
};
const elephant_gun: PartDef = {
  id: 'elephant_gun', name: '.700 Nitro Elephant Gun', tagline: 'A crashing bore. Mostly the crashing.', kind: 'weapon', fits: ['rail'], weight: 6.5, size: 'longarm',
  sockets: [sock.muzzle(0.09, -0.785), sock.top(0.118, -0.075, 0.05), sock.front(0.1175, -0.36, 0.2), sock.under(0.026, -0.27, 0.12), sock.left(0.037, 0.08, -0.3, 0.16), sock.right(0.037, 0.08, -0.3, 0.16), sock.stock(0.0, 0.1), sock.ammo(0.0302, 0.066, -0.035, 0.056)],
  weapon: { damage: 720, rpm: 110, auto: false, pellets: 1, spread: 0.3, range: 260, recoil: 6.2, magSize: 2, reloadTime: 2.6, reloadType: 'break', projectile: 'bullet', pierce: 3, impulse: 95, sound: 'fifty', flash: 5.5, casing: 'none', tracer: 0xffb03a },
  build(c) { return elephant(c); },
};
function elephant(c: PartBuildCtx) {
  const t = tones(c, { body: ['steel', '#c2b9a6'], furniture: wood('#64301a'), accent: BRASS, dark: ['gunmetal', '#39465c'] }), g = new Gun(c, 'elephant_gun'), b = g.body, Y = 0.09, X = 0.0188, stock = c.finish === 'stock';
  // Sculpted action with fences that swell behind each barrel.
  sil(b, t.body, [[-0.18, 0.03, 0.008], [-0.18, 0.06], [-0.092, 0.064], [-0.088, 0.106, 0.012], [-0.05, 0.108, 0.02], [0.0, 0.082, 0.04], [0.056, 0.056, 0.006], [0.05, 0.034, 0.01], [-0.05, 0.024, 0.02]], 0.056, { bevel: 0.0085, seg: 4 });
  for (const k of [-1, 1] as const) { b.sphere(t.body, 0.0205, { p: [k * X, 0.087, -0.077], s: [1, 1, 0.75] }, 16); sil(b, t.accent, [[-0.162, 0.034, 0.012], [-0.162, 0.056, 0.01], [-0.082, 0.06, 0.02], [-0.05, 0.082, 0.02], [-0.008, 0.07, 0.03], [0.044, 0.05, 0.01], [0.036, 0.038, 0.01], [-0.05, 0.031, 0.02]], 0.0024, { x: k * 0.0284, bevel: 0.0008 }); if (stock) b.sign('', 0.12, 0.02, { bg: 'transparent', draw: scroll, key: 'scroll' }, { p: [k * 0.0299, 0.0475, -0.076], r: [0, (k * PI) / 2, 0] }); }
  screws(b, STEEL, 0.0295, 0.0032, [[-0.152, 0.045], [0.034, 0.045], [-0.012, 0.06]], false); rail(b, t.dark, [0, 0.118, -0.074], 0.04, 'up', 0.02); b.rbox(t.body, 0.018, 0.014, 0.044, 0.003, { p: [0, 0.107, -0.072] }); b.rbox(t.accent, 0.009, 0.005, 0.045, 0.002, { p: [0, 0.083, 0.008], r: [0.5, 0, 0] });
  // Exhibition walnut: long, swept, with a cheekpiece and a gold oval.
  splitStock(g, t.furniture, [[0.03, 0.032, 0.006], [0.03, 0.068, 0.01], [0.075, 0.044, 0.05], [0.125, 0.05, 0.03], [0.4, 0.026, 0.006], [0.408, -0.112, 0.01], [0.16, -0.05, 0.1], [0.1, -0.056, 0.03], [0.066, -0.066, 0.02], [0.042, -0.05, 0.02], [0.028, -0.006, 0.03]], 0.044, 0.1, { bevel: 0.0145, seg: 4 }, (s) => {
    s.rbox(['rubber', '#7c2a1e'], 0.044, 0.146, 0.026, 0.009, { p: [0, -0.043, 0.417], r: [-0.05, 0, 0] }).rbox(paint('#141416'), 0.0425, 0.142, 0.004, 0.001, { p: [0, -0.043, 0.4035], r: [-0.05, 0, 0] }); sil(s, t.furniture, [[0.16, 0.03, 0.03], [0.3, 0.032, 0.03], [0.33, -0.03, 0.03], [0.24, -0.046, 0.04]], 0.012, { x: -0.022, bevel: 0.0055, seg: 3 });
    s.cyl(BRASS, 0.011, 0.011, 0.002, { p: [0, -0.0655, 0.215], r: [0.24, 0, 0], s: [0.7, 1, 1] }, 'y', 18).torus(BRASS, 0.01, 0.002, { p: [0, -0.094, 0.3], r: [0, PI / 2, 0] }, TAU, 16);
  });
  sil(b, t.accent, [[0.05, -0.062, 0.01], [0.092, -0.058, 0.014], [0.09, -0.0655, 0.01], [0.066, -0.072, 0.01], [0.048, -0.067, 0.006]], 0.026, { bevel: 0.003 });
  const chk = wood('#3d1c0c'); for (const k of [-1, 1]) for (let i = 0; i < 7; i++) for (const a of [-0.75, 0.75]) b.box(chk, 0.0012, 0.0013, 0.03, { p: [k * 0.0221, 0.012 - i * 0.0075, 0.062 + i * 0.002], r: [a, 0, 0] });
  strip(b, t.dark, [[0.03, 0.03], [0.022, -0.004], [-0.014, -0.022], [-0.062, -0.014], [-0.076, 0.006], [-0.082, 0.028]], 0.015, 0.0045, 20);
  g.node('break', [0, 0.042, -0.166], (s) => {
    for (const k of [-1, 1]) { turned(s, t.dark, [[0.0145, 0], [0.0204, 0], [0.0204, 0.05], [0.0184, 0.12], [0.0165, 0.4], [0.0165, 0.688], [0.0112, 0.688], [0.0112, 0.6]], [k * X, Y, -0.092], 24); s.cyl(BORE, 0.0114, 0.0114, 0.002, { p: [k * X, Y, -0.74] }, 'z', 16).cyl(BORE, 0.0146, 0.0146, 0.002, { p: [k * X, Y, -0.1] }, 'z', 16).cyl(t.accent, 0.0172, 0.0172, 0.006, { p: [k * X, Y, -0.772] }, 'z', 24).cyl(t.accent, 0.0212, 0.0212, 0.006, { p: [k * X, Y, -0.14] }, 'z', 24); }
    s.box(t.dark, 0.012, 0.007, 0.68, { p: [0, 0.1065, -0.435] }).box(t.dark, 0.018, 0.012, 0.66, { p: [0, 0.078, -0.44] }); rail(s, t.dark, [0, 0.1175, -0.36], 0.2, 'up', 0.018); s.box(t.dark, 0.012, 0.005, 0.2, { p: [0, 0.1105, -0.36] });
    // Express sights: a rank of folding leaves for increasingly optimistic distances.
    s.rbox(t.dark, 0.016, 0.006, 0.05, 0.002, { p: [0, 0.111, -0.2] }); notch(s, t.dark, 0.113, 0.127, -0.185, 0.009); for (let i = 1; i < 3; i++) s.box(t.dark, 0.02, 0.003, 0.012, { p: [0, 0.1155, -0.19 - i * 0.014] }); s.rbox(t.dark, 0.012, 0.012, 0.03, 0.003, { p: [0, 0.112, -0.755] }); s.box(t.dark, 0.003, 0.012, 0.012, { p: [0, 0.12, -0.758] }).sphere(['ceramic', '#fffbe8'], 0.0028, { p: [0, 0.1262, -0.752] }, 8);
    sil(s, t.furniture, [[-0.42, 0.058, 0.02], [-0.42, 0.082, 0.012], [-0.186, 0.088], [-0.186, 0.028, 0.008], [-0.3, 0.026, 0.05]], 0.07, { bevel: 0.0185, seg: 4 }); sil(s, wood('#1a1210'), [[-0.434, 0.062, 0.014], [-0.434, 0.082, 0.01], [-0.412, 0.0825], [-0.412, 0.056]], 0.066, { bevel: 0.0165, seg: 4 }); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) for (const a of [-0.75, 0.75]) s.box(chk, 0.0012, 0.0013, 0.028, { p: [k * 0.0351, 0.058, -0.24 - i * 0.015], r: [a, 0, 0] });
    s.rbox(t.accent, 0.014, 0.003, 0.05, 0.0014, { p: [0, 0.0262, -0.27] }); s.torus(BRASS, 0.01, 0.002, { p: [0, 0.066, -0.56], r: [0, PI / 2, 0] }, TAU, 16);
  });
  g.rounds('break', [[-X, Y, -0.09], [X, Y, -0.09]], (s) => { s.cyl(BRASS, 0.0162, 0.0162, 0.004, { p: [0, 0, -0.001] }, 'z', 20).cyl(BRASS, 0.0128, 0.0138, 0.1, { p: [0, 0, -0.053], r: [0, 0, 0] }, 'z', 18).cyl(STEEL, 0.0042, 0.0042, 0.001, { p: [0, 0, 0.0015] }, 'z', 12); turned(s, ['gold', '#c8703c'], [[0.0112, 0], [0.0112, 0.012], [0.0086, 0.027], [0.004, 0.033], [0, 0.034]], [0, 0, -0.102], 16); });
  // Double hammers, big enough to hang a coat on.
  g.node('hammer', [0, 0.092, -0.034], (s) => { for (const k of [-1, 1]) sil(s, t.accent, [[-0.008, -0.014], [0.008, -0.014], [0.01, 0.01, 0.008], [0.02, 0.026, 0.01], [0.038, 0.034, 0.004], [0.034, 0.042, 0.004], [0.006, 0.038, 0.01], [-0.02, 0.024, 0.004], [-0.018, 0.016, 0.004], [-0.004, 0.014, 0.006]], 0.0095, { x: k * 0.0215, bevel: 0.0025 }); }, { local: true });
  g.node('trigger', [0, 0.03, -0.018], (s) => { blade(s, t.accent, 0.032); sil(s, t.accent, [[-0.034, 0.006], [-0.026, 0.006], [-0.028, -0.016, 0.01], [-0.036, -0.032], [-0.04, -0.03], [-0.034, -0.014, 0.01]], 0.007, { bevel: 0.0012 }); }, { local: true });
  g.anchor('grip', [0, -0.008, 0.06], [-0.5, 0, 0]).anchor('support', [0, 0.042, -0.29], [0, 0, 0], 'break').anchor('charge', [0, 0.11, 0], [0, 0, 0]).anchor('magwell', [0, Y, -0.09], [PI / 2, 0, 0], 'break');
  g.muzzle([-X, Y, -0.782], 'break').muzzle([X, Y, -0.782], 'break');
  return g.done({ sight: [0.1262, -0.185], eyeBack: 0.34, rot: { trigger: [-0.3, 0, 0], hammer: [0.75, 0, 0] }, ride: { top_front: 'break', muzzle: 'break', under: 'break', left: 'break', right: 'break' } });
}
export const SHOTGUNS = [shotgun_pump, shotgun_db, shotgun_auto, elephant_gun];
