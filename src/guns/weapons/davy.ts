import type { PartDef } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { BORE, BRASS, Gun, PI, RUBBER, STEEL, TAU, blade, notch, paint, post, rail, screws, serrate, sil, sock, strip, tones, turned } from './kit';

/** Radiation trefoil on a yellow disc. */
export const trefoil = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const x = w / 2, y = h / 2, R = h * 0.47; g.fillStyle = '#f5c518'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#17181a'; g.lineWidth = h * 0.03; g.beginPath(); g.arc(x, y, R * 0.93, 0, 7); g.stroke();
  for (let i = 0; i < 3; i++) { const a = PI / 6 + (i * TAU) / 3; g.beginPath(); g.arc(x, y, R * 0.78, a, a + PI / 3); g.arc(x, y, R * 0.26, a + PI / 3, a, true); g.fill(); } g.beginPath(); g.arc(x, y, R * 0.16, 0, 7); g.fill();
};

/** M29: a watermelon-sized warhead on a spigot, stuck in the front of a recoilless tube. A real thing real people signed off on. */
export const davy_crockett: PartDef = {
  id: 'davy_crockett', name: 'M29 Davy Crockett', tagline: 'Smallest nuke ever fielded. Range: slightly under regret.', kind: 'weapon', fits: ['rail'], weight: 14, size: 'shoulder',
  sockets: [sock.top(0.176, -0.12, 0.18), sock.front(0.176, -0.38, 0.18), sock.left(0.0575, 0.105, -0.36, 0.2), sock.right(0.0575, 0.105, -0.36, 0.2), sock.at('left_rear', 'left', [-0.0575, 0.105, 0.1], 'Left Rear', 0.14), sock.at('right_rear', 'right', [0.0575, 0.105, 0.1], 'Right Rear', 0.14), sock.under(0.043, -0.46, 0.12)],
  weapon: { damage: 2600, rpm: 40, auto: false, pellets: 1, spread: 0.3, range: 400, recoil: 7, magSize: 1, reloadTime: 3.5, reloadType: 'rocket', projectile: 'nuke', speed: 36, splash: { radius: 32, damage: 9000, force: 34, style: 'nuke' }, impulse: 200, sound: 'davy', flash: 7, casing: 'none', tracer: 0xffd27a },
  build(c) {
    const t = tones(c, { body: ['paint', '#4a5534'], furniture: ['polymer', '#24262a'], accent: BRASS, dark: ['gunmetal', '#33383c'] }), g = new Gun(c, 'davy_crockett'), b = g.body, Y = 0.105, W: Surf = c.finish === 'stock' ? paint('#5c6b3a') : t.body;
    // Launch tube with reinforcing bands and a bell-mouthed breech.
    turned(b, t.body, [[0.041, 0.6], [0.054, 0.6], [0.054, 0.57], [0.0475, 0.56], [0.0475, -0.22], [0.056, -0.235], [0.056, -0.27], [0.044, -0.3], [0.05, -0.34], [0.088, -0.43], [0.09, -0.44], [0.083, -0.44], [0.044, -0.34], [0.034, -0.3], [0.04, -0.2]], [0, Y, 0], 32); b.cyl(BORE, 0.035, 0.035, 0.002, { p: [0, Y, 0.31] }, 'z', 20);
    for (const z of [-0.53, -0.27, -0.21, -0.01, 0.19]) { b.cyl(t.dark, 0.0515, 0.0515, 0.018, { p: [0, Y, z] }, 'z', 30); for (const k of [-1, 1]) b.rbox(STEEL, 0.01, 0.014, 0.018, 0.003, { p: [k * 0.052, Y - 0.006, z] }); } b.cyl(paint('#e8b414'), 0.0482, 0.0482, 0.02, { p: [0, Y, -0.24] }, 'z', 30);
    for (const z of [-0.12, -0.38]) { rail(b, t.dark, [0, 0.176, z], 0.2); b.box(t.dark, 0.017, 0.022, 0.19, { p: [0, 0.161, z] }); }
    // 20mm spotting gun slung beneath, because you do want to check first.
    b.cyl(t.dark, 0.0125, 0.0125, 0.36, { p: [0.034, 0.05, -0.36] }, 'z', 16).cyl(STEEL, 0.0085, 0.0085, 0.12, { p: [0.034, 0.05, -0.58] }, 'z', 12).cyl(BORE, 0.0045, 0.0045, 0.001, { p: [0.034, 0.05, -0.6405] }, 'z', 10); for (const z of [-0.5, -0.24]) b.rbox(t.dark, 0.036, 0.026, 0.02, 0.004, { p: [0.03, 0.06, z] });
    b.rbox(t.dark, 0.04, 0.034, 0.17, 0.006, { p: [0, 0.048, -0.04] }); sil(b, t.furniture, [[-0.024, 0.036], [0.034, 0.036, 0.01], [0.034, 0.004, 0.03], [0.054, -0.072, 0.012], [0.016, -0.082, 0.012], [-0.006, -0.024, 0.03]], 0.034, { bevel: 0.0105, seg: 4 }); serrate(b, t.dark, 0.0172, -0.03, 0.05, 0.004, 0.034, 6, -0.28); strip(b, t.dark, [[-0.016, 0.01], [-0.032, -0.006], [-0.062, -0.006], [-0.078, 0.008], [-0.08, 0.034]], 0.015, 0.005);
    sil(b, t.furniture, [[-0.352, 0.055], [-0.302, 0.055], [-0.308, 0.0, 0.02], [-0.3, -0.056, 0.01], [-0.34, -0.06, 0.01], [-0.344, 0.0, 0.02]], 0.034, { bevel: 0.0105, seg: 4 }); b.rbox(t.dark, 0.034, 0.018, 0.07, 0.004, { p: [0, 0.055, -0.326] });
    sil(b, RUBBER, [[0.09, 0.06, 0.006], [0.2, 0.06, 0.006], [0.204, 0.0, 0.03], [0.19, -0.036, 0.012], [0.17, 0.0, 0.04], [0.09, 0.034, 0.02]], 0.052, { bevel: 0.0125, seg: 3 });
    // Tripod legs folded back along the tube.
    for (const k of [-1, 1]) b.pipe(STEEL, [[k * 0.03, 0.055, -0.19], [k * 0.046, 0.036, 0.02], [k * 0.05, 0.034, 0.24]], 0.0075, 6, 8).rbox(RUBBER, 0.022, 0.02, 0.03, 0.005, { p: [k * 0.05, 0.034, 0.25] });
    screws(b, STEEL, 0.02, 0.005, [[-0.1, 0.05], [0.02, 0.05]]); b.sign('ATOMIC MUNITION\nDO NOT DROP', 0.14, 0.032, { fg: '#ffd84a', bg: 'transparent' }, { p: [-0.0483, Y + 0.008, -0.11], r: [0, -PI / 2, 0] }).sign('ATOMIC MUNITION\nDO NOT DROP', 0.14, 0.032, { fg: '#ffd84a', bg: 'transparent' }, { p: [0.0483, Y + 0.008, -0.11], r: [0, PI / 2, 0] });
    b.rbox(paint('#c4261a'), 0.02, 0.026, 0.03, 0.004, { p: [-0.028, 0.044, 0.02] }).cyl(STEEL, 0.004, 0.004, 0.02, { p: [-0.042, 0.046, 0.02] }, 'x', 8);
    // Sights stand tall enough to see over the warhead.
    b.rbox(t.dark, 0.016, 0.05, 0.016, 0.004, { p: [0, 0.198, -0.005] }); notch(b, t.dark, 0.215, 0.25, -0.005, 0.011); b.rbox(t.dark, 0.012, 0.05, 0.016, 0.003, { p: [0, 0.198, -0.49] }); post(b, t.dark, 0.22, 0.25, -0.49);
    // The warhead: melon body, tail boom, four box fins.
    g.node('round', [0, Y, -0.62], (s) => {
      turned(s, W, [[0, 0.0], [0.05, 0.0], [0.056, 0.02], [0.082, 0.1], [0.108, 0.19], [0.12, 0.28], [0.1195, 0.35], [0.106, 0.43], [0.078, 0.5], [0.044, 0.545], [0.03, 0.555]], [0, Y, -0.63], 34); turned(s, STEEL, [[0.031, 0], [0.031, 0.012], [0.017, 0.022], [0.013, 0.06], [0, 0.066]], [0, Y, -1.182], 18); s.cyl(STEEL, 0.036, 0.036, 0.14, { p: [0, Y, -0.57] }, 'z', 22);
      s.cyl(paint('#e8c41c'), 0.1212, 0.1212, 0.022, { p: [0, Y, -0.935] }, 'z', 36).cyl(t.dark, 0.111, 0.1075, 0.006, { p: [0, Y, -0.823] , r: [0, 0, 0] }, 'z', 34);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4, x = Math.cos(a), y = Math.sin(a); s.rbox(t.dark, 0.007, 0.075, 0.12, 0.002, { p: [x * 0.092, Y + y * 0.092, -0.69], r: [0, 0, a - PI / 2] }).rbox(paint('#c4261a'), 0.05, 0.007, 0.12, 0.002, { p: [x * 0.13, Y + y * 0.13, -0.69], r: [0, 0, a - PI / 2] }); }
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.cyl(STEEL, 0.0042, 0.0042, 0.004, { p: [Math.cos(a) * 0.1195, Y + Math.sin(a) * 0.1195, -0.965], r: [0, 0, a - PI / 2] }, 'y', 6); }
      for (const k of [-1, 1]) s.sign('', 0.088, 0.088, { bg: 'transparent', draw: trefoil, key: 'trefoil' }, { p: [k * 0.1185, Y + 0.004, -0.875], r: [0, (k * PI) / 2 + k * -0.12, 0] });
    });
    g.node('trigger', [0, 0.034, -0.042], (s) => { blade(s, STEEL, 0.03); }, { local: true });
    g.anchor('grip', [0, -0.014, 0.014], [-0.28, 0, 0]).anchor('support', [0, -0.004, -0.324], [-0.22, 0, 0]).anchor('charge', [-0.04, 0.046, 0.02]).anchor('magwell', [0, Y, -0.62], [-PI / 2, 0, 0]);
    g.muzzle([0, Y, -0.66]);
    return g.done({ sight: [0.2465, -0.005], eyeBack: 0.28, rot: { trigger: [-0.3, 0, 0] } });
  },
};
