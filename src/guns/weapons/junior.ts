import type { PartDef } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { trefoil } from './davy';
import { BORE, BRASS, Gun, PI, RUBBER, STEEL, TAU, blade, notch, paint, post, rail, screws, serrate, sil, sock, strip, tones, turned } from './kit';

const N = 10, /** Ring the warheads sit on. */ RB = 0.0925, RW = 0.0268;
/** The M29 again, sawn off, on the receiver of a grenade machine gun. The warheads are footballs now, and there are ten of them in a drum. */
export const davy_junior: PartDef = {
  id: 'davy_junior', name: 'M29A10 Davy Junior', tagline: 'Sixty nukes a minute. Holds ten. Nobody asked for the other fifty.', kind: 'weapon', fits: ['rail'], weight: 13, size: 'heavy',
  sockets: [sock.top(0.186, -0.16, 0.2), sock.front(0.186, -0.37, 0.12), sock.left(0.0515, 0.12, -0.37, 0.11), sock.right(0.0515, 0.12, -0.37, 0.11), sock.at('left_rear', 'left', [-0.0465, 0.115, 0.015], 'Left Rear', 0.1), sock.at('right_rear', 'right', [0.0465, 0.115, 0.015], 'Right Rear', 0.1), sock.under(0.068, -0.425, 0.06)],
  weapon: { damage: 600, rpm: 60, auto: true, pellets: 1, spread: 0.7, range: 300, recoil: 5.4, magSize: N, reloadTime: 3.4, reloadType: 'drum', projectile: 'nukelet', speed: 48, splash: { radius: 4.4, damage: 2000, force: 18, style: 'nukelet' }, impulse: 40, sound: 'davy_jr', flash: 4.2, casing: 'none', tracer: 0xffd27a },
  build(c) {
    const t = tones(c, { body: ['paint', '#4a5534'], furniture: ['polymer', '#24262a'], accent: BRASS, dark: ['gunmetal', '#33383c'] }), g = new Gun(c, 'davy_junior'), b = g.body, Y = 0.12, CY = Y - RB, W: Surf = c.finish === 'stock' ? paint('#5c6b3a') : t.body, YEL = paint('#e8c41c'), RED = paint('#c4261a');
    // Receiver: a block behind the drum, a block in front of it, and a bridge over the top.
    sil(b, t.body, [[-0.098, 0.036, 0.006], [-0.098, 0.165, 0.008], [0.075, 0.165, 0.012], [0.085, 0.09, 0.012], [0.05, 0.036, 0.012]], 0.084, { bevel: 0.006 }); b.rbox(t.body, 0.05, 0.02, 0.27, 0.005, { p: [0, 0.166, -0.2] });
    sil(b, t.body, [[-0.33, 0.06, 0.012], [-0.33, 0.165, 0.008], [-0.288, 0.165, 0.004], [-0.288, 0.0, 0.012], [-0.304, -0.006, 0.006]], 0.088, { bevel: 0.006 }); b.rbox(t.dark, 0.036, 0.02, 0.02, 0.004, { p: [0, 0.02, -0.294] });
    screws(b, STEEL, 0.042, 0.005, [[-0.075, 0.148], [-0.075, 0.056], [0.055, 0.148], [0.045, 0.07]]); screws(b, STEEL, 0.044, 0.005, [[-0.31, 0.15], [-0.31, 0.08]]);
    for (const z of [-0.16, -0.37]) { const l = z < -0.3 ? 0.13 : 0.22; rail(b, t.dark, [0, 0.186, z], l); b.box(t.dark, 0.017, 0.014, l - 0.01, { p: [0, 0.176, z] }); }
    // Sleeve the tube slides in, and the bell at the back, which his father has too.
    b.tube(t.body, 0.0505, 0.0415, 0.12, { p: [0, Y, -0.385] }, 'z', 30); for (const z of [-0.336, -0.438]) b.cyl(t.dark, 0.0525, 0.0525, 0.012, { p: [0, Y, z] }, 'z', 30); b.rbox(t.dark, 0.03, 0.022, 0.115, 0.004, { p: [0, 0.166, -0.375] });
    turned(b, t.body, [[0.034, 0.0], [0.04, 0.0], [0.036, -0.02], [0.041, -0.035], [0.057, -0.07], [0.0585, -0.077], [0.053, -0.077], [0.034, -0.035], [0.026, -0.02]], [0, Y, 0.08], 28); b.cyl(BORE, 0.028, 0.028, 0.002, { p: [0, Y, 0.106] }, 'z', 18);
    b.sign('ATOMIC MUNITIONS (10)\nDO NOT DROP THESE EITHER', 0.115, 0.026, { fg: '#ffd84a', bg: 'transparent' }, { p: [-0.0432, 0.138, -0.022], r: [0, -PI / 2, 0] }).sign('ATOMIC MUNITIONS (10)\nDO NOT DROP THESE EITHER', 0.115, 0.026, { fg: '#ffd84a', bg: 'transparent' }, { p: [0.0432, 0.138, -0.022], r: [0, PI / 2, 0] });
    // Grips: one behind the drum, one in front.
    b.rbox(t.dark, 0.038, 0.02, 0.1, 0.005, { p: [0, 0.036, -0.01] }); sil(b, t.furniture, [[-0.024, 0.036], [0.034, 0.036, 0.01], [0.034, 0.004, 0.03], [0.054, -0.072, 0.012], [0.016, -0.082, 0.012], [-0.006, -0.024, 0.03]], 0.034, { bevel: 0.0105, seg: 4 }); serrate(b, t.dark, 0.0172, -0.03, 0.05, 0.004, 0.034, 6, -0.28); strip(b, t.dark, [[-0.016, 0.01], [-0.03, -0.006], [-0.058, -0.006], [-0.074, 0.008], [-0.076, 0.034]], 0.015, 0.005);
    sil(b, t.furniture, [[-0.402, 0.072], [-0.352, 0.072], [-0.358, 0.02, 0.02], [-0.35, -0.036, 0.01], [-0.39, -0.04, 0.01], [-0.394, 0.02, 0.02]], 0.034, { bevel: 0.0105, seg: 4 }); b.rbox(t.dark, 0.034, 0.012, 0.09, 0.004, { p: [0, 0.071, -0.385] });
    sil(b, RUBBER, [[0.05, 0.08, 0.006], [0.088, 0.08, 0.006], [0.094, 0.03, 0.02], [0.084, 0.0, 0.01], [0.07, 0.03, 0.02]], 0.05, { bevel: 0.012, seg: 3 });
    g.irons((s) => { s.rbox(t.dark, 0.016, 0.03, 0.014, 0.003, { p: [0, 0.196, -0.03] }); notch(s, t.dark, 0.206, 0.236, -0.03, 0.011); }); b.rbox(t.dark, 0.012, 0.03, 0.014, 0.003, { p: [0, 0.196, -0.442] }); post(b, t.dark, 0.208, 0.2365, -0.442);
    // The tube comes back with every shot and goes home again before the drum moves.
    g.node('pump', [0, Y, -0.45], (s) => {
      turned(s, t.dark, [[0.03, 0], [0.0405, 0], [0.0405, 0.2], [0.03, 0.2]], [0, Y, -0.3], 28); turned(s, t.body, [[0.0405, 0], [0.047, 0.004], [0.047, 0.05], [0.0425, 0.06], [0.0425, 0.13], [0.05, 0.142], [0.054, 0.185], [0.0545, 0.195], [0.046, 0.195], [0.0335, 0.14], [0.0335, 0.02]], [0, Y, -0.46], 30);
      s.cyl(BORE, 0.034, 0.034, 0.002, { p: [0, Y, -0.602] }, 'z', 20).cyl(YEL, 0.0478, 0.0478, 0.013, { p: [0, Y, -0.487] }, 'z', 30); for (const z of [-0.54, -0.575]) s.cyl(t.dark, 0.0448, 0.0448, 0.008, { p: [0, Y, z] }, 'z', 28);
    });
    // Bolt handle, both sides: big enough for a mitten.
    g.node('charging', [0, 0.1, 0.02], (s) => { for (const k of [-1, 1]) s.rbox(STEEL, 0.01, 0.014, 0.06, 0.003, { p: [k * 0.0455, 0.085, -0.045] }).capsule(RED, 0.0105, 0.03, { p: [k * 0.064, 0.085, -0.028] }, 'x'); });
    g.node('mag', [0, CY, -0.2], null);
    g.node('cylinder', [0, CY, -0.2], (s) => {
      turned(s, t.body, [[0.113, 0], [0.12, 0], [0.1225, 0.004], [0.1225, 0.013], [0.119, 0.017], [0.113, 0.017], [0.113, 0]], [0, CY, -0.106], 40); turned(s, t.body, [[0.012, 0], [0.05, 0], [0.056, 0.006], [0.056, 0.017], [0.012, 0.017]], [0, CY, -0.106], 28); s.sign('', 0.07, 0.07, { bg: 'transparent', draw: trefoil, key: 'trefoil' }, { p: [0, CY, -0.1052] }); s.tube(YEL, 0.1234, 0.1125, 0.005, { p: [0, CY, -0.1145] }, 'z', 40).cyl(t.dark, 0.04, 0.04, 0.15, { p: [0, CY, -0.19] }, 'z', 24).cyl(STEEL, 0.014, 0.014, 0.176, { p: [0, CY, -0.193] }, 'z', 14);
      s.tube(t.dark, 0.1225, 0.1155, 0.018, { p: [0, CY, -0.21] }, 'z', 40); s.sign('', 0.062, 0.062, { bg: 'transparent', draw: trefoil, key: 'trefoil' }, { p: [0, CY, -0.2655], r: [0, PI, 0] });
      for (let i = 0; i < N; i++) { const a = PI / 2 + ((i + 0.5) / N) * TAU, x = Math.cos(a), y = Math.sin(a); s.cyl(STEEL, 0.0036, 0.0036, 0.1, { p: [x * 0.1165, CY + y * 0.1165, -0.165] }, 'z', 6).rbox(t.dark, 0.082, 0.005, 0.014, 0.002, { p: [x * 0.078, CY + y * 0.078, -0.21], r: [0, 0, a] }).rbox(t.body, 0.066, 0.009, 0.014, 0.003, { p: [x * 0.084, CY + y * 0.084, -0.114], r: [0, 0, a] }); }
    }, { parent: 'mag' });
    g.rounds('cylinder', Array.from({ length: N }, (_, i) => { const a = PI / 2 - (i / N) * TAU; return [Math.cos(a) * RB, CY + Math.sin(a) * RB, -0.124] as const; }), (s, i) => {
      turned(s, W, [[0, 0.022], [0.0105, 0.022], [0.014, 0.034], [0.0225, 0.056], [RW, 0.08], [0.0262, 0.098], [0.0205, 0.121], [0.011, 0.137], [0, 0.142]], [0, 0, 0], 16); s.cyl(YEL, RW + 0.0004, RW + 0.0004, 0.006, { p: [0, 0, -0.084] }, 'z', 16).cyl(STEEL, 0.0075, 0.0095, 0.03, { p: [0, 0, -0.012] }, 'z', 10).cyl(STEEL, 0.0042, 0.006, 0.01, { p: [0, 0, -0.145] }, 'z', 8);
      for (let k = 0; k < 4; k++) { const a = PI / 2 - (i / N) * TAU + PI / 4 + (k / 4) * TAU; s.rbox(RED, 0.02, 0.004, 0.026, 0.001, { p: [Math.cos(a) * 0.0135, Math.sin(a) * 0.0135, -0.02], r: [0, 0, a] }); }
    });
    g.node('trigger', [0, 0.034, -0.042], (s) => { blade(s, STEEL, 0.03); }, { local: true });
    g.anchor('grip', [0, -0.014, 0.014], [-0.28, 0, 0]).anchor('support', [0, 0.016, -0.374], [-0.22, 0, 0]).anchor('charge', [-0.064, 0.085, -0.028], [0, 0, 0], 'charging').anchor('magwell', [0, CY + 0.12, -0.19]);
    g.muzzle([0, Y, -0.66]);
    return g.done({ sight: [0.2335, -0.03], eyeBack: 0.34, steps: N, turn: [0.34, 0.66], rot: { trigger: [-0.3, 0, 0] }, kick: { pump: [0, 0, 0.075], charging: [0, 0, 0.06] } });
  },
};
