import type { PartDef } from '../../core/types';
import { BORE, COPPER, Gun, PI, STEEL, TAU, blade, engrave, notch, paint, post, rail, round, screws, serrate, sil, sock, strip, tones, turned } from './kit';

const sniper_bolt: PartDef = {
  id: 'sniper_bolt', name: 'AWM Sniper Rifle', tagline: 'For things that thought they were far enough away.', kind: 'weapon', fits: ['rail'], weight: 4.2, size: 'longarm',
  sockets: [sock.muzzle(0.082, -0.83), sock.top(0.119, -0.09, 0.2), sock.front(0.101, -0.36, 0.1), sock.under(0.012, -0.33, 0.12), sock.left(0.0275, 0.05, -0.3, 0.14), sock.right(0.0275, 0.05, -0.3, 0.14), sock.mag(0.012, -0.128), sock.stock(0.02, 0.1), sock.ammo(0.027, 0.04, -0.058, 0.05)],
  weapon: { damage: 260, rpm: 58, auto: false, pellets: 1, spread: 0.03, range: 400, recoil: 3.2, magSize: 5, reloadTime: 2.2, reloadType: 'bolt', projectile: 'bullet', pierce: 3, impulse: 16, sound: 'sniper', flash: 2.4, casing: 'rifle', tracer: 0xffe9b0 },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#3f444c'], furniture: ['polymer', '#4c5a30'], accent: STEEL, dark: ['polymer', '#24262a'] }), g = new Gun(c, 'sniper_bolt'), b = g.body, Y = 0.082;
    // Thumbhole chassis: deep fore-end, real hole behind the grip, flat-bottomed butt.
    const o = { bevel: 0.0095, seg: 4, holes: [[[0.052, 0.034, 0.012], [0.098, 0.036, 0.016], [0.092, -0.018, 0.012], [0.066, -0.026, 0.01], [0.044, 0.006, 0.02]]] as [number, number, number][][] };
    sil(b, t.furniture, [[-0.415, 0.03, 0.02], [-0.415, 0.066, 0.006], [0.01, 0.068, 0.004], [0.05, 0.062, 0.02], [0.118, 0.066, 0.01], [0.122, -0.026, 0.006], [0.1, -0.034, 0.012], [0.072, -0.064, 0.014], [0.036, -0.07, 0.014], [0.012, -0.024, 0.03], [-0.008, 0.012, 0.014], [-0.09, 0.012, 0.004], [-0.17, 0.012, 0.004], [-0.36, 0.014, 0.03]], 0.054, o);
    g.stock((s) => {
      sil(s, t.furniture, [[0.1, -0.026, 0.006], [0.1, 0.066, 0.01], [0.16, 0.076, 0.03], [0.31, 0.076, 0.006], [0.31, -0.076, 0.012], [0.25, -0.078, 0.012], [0.19, -0.034, 0.03]], 0.048, { bevel: 0.0095, seg: 4 });
      s.rbox(t.dark, 0.047, 0.024, 0.11, 0.008, { p: [0, 0.084, 0.225] }); for (const z of [0.312, 0.32]) s.rbox(t.dark, 0.044, 0.148, 0.006, 0.0025, { p: [0, 0.0, z] }); s.rbox(['rubber', '#17181b'], 0.046, 0.156, 0.016, 0.007, { p: [0, 0.0, 0.333] });
      for (const k of [-1, 1]) s.cyl(STEEL, 0.006, 0.006, 0.003, { p: [k * 0.0245, 0.045, 0.2] }, 'x', 8).cyl(STEEL, 0.006, 0.006, 0.003, { p: [k * 0.0245, 0.045, 0.26] }, 'x', 8); s.cyl(t.dark, 0.0075, 0.0075, 0.06, { p: [0, -0.09, 0.27] }, 'y', 12).cyl(t.dark, 0.013, 0.013, 0.008, { p: [0, -0.122, 0.27] }, 'y', 14);
    });
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.rbox(BORE, 0.002, 0.012, 0.03, 0.004, { p: [k * 0.0268, 0.052, -0.24 - i * 0.045] }); screws(b, STEEL, 0.027, 0.005, [[-0.185, 0.032], [-0.02, 0.05], [0.0, 0.026]]);
    // Fluted heavy barrel, two-chamber brake.
    turned(b, t.body, [[0.0205, -0.03], [0.0205, 0.004], [0.0172, 0.03], [0.0158, 0.2], [0.0138, 0.545]], [0, Y, -0.21], 20); b.cyl(t.body, 0.0138, 0.0138, 0.002, { p: [0, Y, -0.755] }, 'z', 20);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.rbox(BORE, 0.0042, 0.003, 0.3, 0.0015, { p: [Math.cos(a) * 0.0148, Y + Math.sin(a) * 0.0148, -0.51], r: [0, 0, a - PI / 2] }); }
    b.tube(t.dark, 0.019, 0.0062, 0.078, { p: [0, Y, -0.79] }, 'z', 20).cyl(BORE, 0.0064, 0.0064, 0.002, { p: [0, Y, -0.8] }, 'z', 10); for (const z of [-0.775, -0.805]) for (const k of [-1, 1]) b.rbox(BORE, 0.006, 0.018, 0.018, 0.002, { p: [k * 0.0172, Y, z] });
    // Receiver.
    b.cyl(t.body, 0.0208, 0.0208, 0.235, { p: [0, Y, -0.1] }, 'z', 22); sil(b, t.body, [[-0.215, 0.06], [-0.215, 0.094, 0.006], [0.016, 0.094, 0.01], [0.022, 0.06]], 0.036, { bevel: 0.006 }); b.rbox(BORE, 0.018, 0.018, 0.085, 0.003, { p: [0.0125, 0.091, -0.12] });
    rail(b, t.dark, [0, 0.119, -0.09], 0.225); b.box(t.dark, 0.016, 0.012, 0.225, { p: [0, 0.109, -0.09] }); rail(b, t.dark, [0, 0.101, -0.36], 0.09, 'up', 0.018); b.box(t.dark, 0.014, 0.006, 0.09, { p: [0, 0.094, -0.36] });
    b.box(t.dark, 0.012, 0.012, 0.03, { p: [0, 0.099, -0.7] }); post(b, t.dark, 0.1, 0.13, -0.7, '#7dff5a'); g.irons((s) => notch(s, t.dark, 0.116, 0.13, 0.014));
    strip(b, t.dark, [[0.006, 0.012], [-0.014, -0.012], [-0.05, -0.016], [-0.078, -0.004], [-0.083, 0.014]], 0.014, 0.004); engrave(b, '.338', -1, 0.0186, 0.081, -0.05, 0.03, 0.01, '#d7dde4');
    g.node('bolt', [0, Y, -0.02], (s) => {
      s.cyl(STEEL, 0.0125, 0.0125, 0.17, { p: [0, Y, -0.09] }, 'z', 18).cyl(t.dark, 0.0165, 0.0145, 0.035, { p: [0, Y, 0.034] }, 'z', 18).cyl(paint('#e03a24'), 0.004, 0.004, 0.004, { p: [0, Y, 0.053] }, 'z', 8); for (let i = 0; i < 3; i++) s.cyl(BORE, 0.0128, 0.0128, 0.0022, { p: [0, Y, -0.14 + i * 0.03] }, 'z', 18);
      s.pipe(STEEL, [[0.012, Y, 0.012], [0.036, Y - 0.005, 0.014], [0.056, Y - 0.022, 0.022]], 0.0052, 8, 8); s.capsule(t.dark, 0.0112, 0.014, { p: [0.061, Y - 0.029, 0.0245], r: [0, 0, 1.0] }, 'y');
    });
    g.node('trigger', [0, 0.016, -0.036], (s) => { blade(s, STEEL, 0.026); }, { local: true });
    g.node('mag', [0, 0.014, -0.128], (s) => { s.rbox(t.dark, 0.03, 0.085, 0.082, 0.004, { p: [0, -0.012, 0] }).rbox(t.body, 0.034, 0.008, 0.088, 0.003, { p: [0, -0.053, 0] }); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.box(t.body, 0.0015, 0.028, 0.004, { p: [k * 0.0152, -0.026, -0.02 + i * 0.02] }); round(s, [0, 0.032, 0.035], 0.0075, 0.075, COPPER, undefined, 10); }, { local: true });
    g.anchor('grip', [0, -0.014, 0.03], [-0.42, 0, 0]).anchor('support', [0, 0.022, -0.29]).anchor('charge', [0.061, Y - 0.028, 0.024], [0, 0, 0], 'bolt').anchor('magwell', [0, 0.012, -0.128]);
    g.muzzle([0, Y, -0.832]).ejector([0.022, 0.092, -0.12]);
    return g.done({ sight: [0.1262, 0.014], eyeBack: 0.2, rot: { trigger: [-0.3, 0, 0] }, manual: { node: 'bolt', move: [0, 0, 0.095], rot: [0, 0, 1.05] } });
  },
};

const sniper_50: PartDef = {
  id: 'sniper_50', name: 'M82 .50 Cal', tagline: 'Technically for engine blocks. Emotionally for everything.', kind: 'weapon', fits: ['rail'], weight: 7.5, size: 'longarm',
  sockets: [sock.muzzle(0.09, -1.105), sock.top(0.142, -0.13, 0.24), sock.front(0.142, -0.4, 0.16), sock.under(0.0305, -0.4, 0.14), sock.left(0.03, 0.085, -0.34, 0.18), sock.right(0.03, 0.085, -0.4, 0.14), sock.mag(0.022, -0.15), sock.stock(0.075, 0.1), sock.ammo(0.0247, 0.078, 0.004, 0.08)],
  weapon: { damage: 460, rpm: 105, auto: false, pellets: 1, spread: 0.05, range: 500, recoil: 4.4, magSize: 10, reloadTime: 2.4, reloadType: 'rifle_mag', projectile: 'bullet', pierce: 5, impulse: 42, sound: 'fifty', flash: 4.2, casing: 'big', tracer: 0xffc36a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#5b5f60'], furniture: ['paint', '#a89468'], accent: STEEL, dark: ['gunmetal', '#2a2d32'] }), g = new Gun(c, 'sniper_50'), b = g.body, Y = 0.09;
    // Long slab upper with rows of vents over a stamped lower.
    sil(b, t.furniture, [[-0.5, 0.058, 0.004], [-0.5, 0.118, 0.01], [-0.485, 0.127, 0.006], [0.09, 0.127, 0.012], [0.11, 0.108, 0.01], [0.11, 0.058, 0.004]], 0.05, { bevel: 0.006, seg: 3 });
    sil(b, t.body, [[-0.5, 0.034, 0.02], [-0.5, 0.064], [0.112, 0.064], [0.112, 0.05, 0.008], [0.05, 0.032, 0.02], [-0.06, 0.032], [-0.1, 0.022], [-0.205, 0.022], [-0.21, 0.034]], 0.046, { bevel: 0.004 });
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) b.rbox(BORE, 0.002, 0.011, 0.024, 0.005, { p: [k * 0.0252, 0.1, -0.245 - i * 0.036] }); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.cyl(BORE, 0.007, 0.007, 0.002, { p: [k * 0.0235, 0.048, -0.27 - i * 0.055] }, 'x', 14);
    rail(b, t.dark, [0, 0.142, -0.21], 0.56, 'up', 0.022); b.box(t.dark, 0.017, 0.014, 0.56, { p: [0, 0.131, -0.21] }); screws(b, STEEL, 0.0235, 0.0052, [[0.09, 0.052], [-0.03, 0.05], [-0.22, 0.05], [-0.485, 0.05]]);
    engrave(b, '.50 CAL', -1, 0.0256, 0.093, -0.1, 0.11, 0.024, '#3b3323');
    // Fluted barrel and the arrowhead brake.
    turned(b, t.dark, [[0.026, -0.02], [0.026, 0.02], [0.0205, 0.04], [0.019, 0.5]], [0, Y, -0.48], 22); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.rbox(BORE, 0.0048, 0.0032, 0.3, 0.0015, { p: [Math.cos(a) * 0.0196, Y + Math.sin(a) * 0.0196, -0.72], r: [0, 0, a - PI / 2] }); }
    b.cyl(STEEL, 0.023, 0.023, 0.02, { p: [0, Y, -0.965] }, 'z', 20);
    // The brake is two stacked arrowheads in plan view.
    const half: [number, number][] = [[-1.104, 0.016], [-1.1, 0.03], [-1.056, 0.056], [-1.043, 0.056], [-1.043, 0.044], [-1.066, 0.017], [-1.044, 0.017], [-1.036, 0.036], [-0.992, 0.062], [-0.979, 0.062], [-0.979, 0.05], [-1.004, 0.017], [-0.97, 0.017]];
    sil(b, t.dark, [...half, ...half.map(([z, x]): [number, number] => [z, -x]).reverse()], 0.046, { plan: Y, bevel: 0.003 }); for (const [z, w] of [[-1.074, 0.0365], [-1.01, 0.0425]] as const) for (const k of [-1, 1]) for (const q of [-1, 1]) b.cyl(STEEL, 0.003, 0.003, 0.002, { p: [k * (w - 0.008), Y + q * 0.0232, z] }, 'y', 6);
    b.cyl(BORE, 0.0092, 0.0092, 0.002, { p: [0, Y, -1.1045] }, 'z', 16).tube(STEEL, 0.0135, 0.0088, 0.004, { p: [0, Y, -1.1045] }, 'z', 18);
    // Carry handle, pistol grip.
    b.pipe(t.dark, [[-0.026, 0.12, -0.335], [-0.05, 0.128, -0.33], [-0.056, 0.128, -0.29], [-0.056, 0.128, -0.21], [-0.05, 0.128, -0.17], [-0.026, 0.12, -0.165]], 0.0048, 22, 8).capsule(['rubber', '#1c1d20'], 0.0095, 0.075, { p: [-0.056, 0.128, -0.25] }, 'z');
    sil(b, ['polymer', '#26282c'], [[-0.026, 0.034], [0.03, 0.036, 0.012], [0.03, 0.006, 0.03], [0.056, -0.076, 0.01], [0.016, -0.084, 0.01], [-0.006, -0.03, 0.02], [-0.018, 0.008, 0.012]], 0.031, { bevel: 0.008, seg: 3 }); serrate(b, t.dark, 0.016, -0.034, 0.05, 0.004, 0.036, 5, -0.34);
    strip(b, t.body, [[-0.016, 0.012], [-0.034, 0.0], [-0.066, 0.002], [-0.076, 0.016], [-0.074, 0.034]], 0.014, 0.0045);
    // Folding bipod, splayed.
    b.rbox(t.dark, 0.052, 0.018, 0.034, 0.004, { p: [0, 0.03, -0.485] }); for (const k of [-1, 1]) { b.pipe(t.dark, [[k * 0.024, 0.026, -0.485], [k * 0.055, -0.07, -0.51]], 0.0085, 1, 10).pipe(STEEL, [[k * 0.053, -0.066, -0.509], [k * 0.08, -0.15, -0.53]], 0.0055, 1, 10).cyl(t.dark, 0.0105, 0.0105, 0.012, { p: [k * 0.0545, -0.068, -0.5095], r: [-0.25, 0, k * 0.31] }, 'y', 12).rbox(['rubber', '#1b1c1f'], 0.022, 0.012, 0.032, 0.004, { p: [k * 0.081, -0.154, -0.532] }); }
    g.stock((s) => {
      sil(s, t.furniture, [[0.105, 0.052], [0.105, 0.12, 0.01], [0.25, 0.12, 0.006], [0.25, 0.052]], 0.042, { bevel: 0.006, seg: 3, holes: [[[0.135, 0.068, 0.008], [0.135, 0.1, 0.008], [0.225, 0.1, 0.008], [0.225, 0.068, 0.008]]] });
      sil(s, t.body, [[0.245, -0.045, 0.012], [0.245, 0.13, 0.01], [0.27, 0.13, 0.006], [0.27, -0.045, 0.006]], 0.046, { bevel: 0.004 }); s.rbox(['rubber', '#1b1c1f'], 0.05, 0.184, 0.03, 0.01, { p: [0, 0.042, 0.284] }); for (let i = 0; i < 5; i++) s.box(BORE, 0.0512, 0.004, 0.02, { p: [0, -0.02 + i * 0.03, 0.286] });
      s.rbox(t.dark, 0.032, 0.014, 0.12, 0.006, { p: [0, 0.127, 0.18] }); s.pipe(t.dark, [[0, 0.054, 0.15], [0, 0.0, 0.155], [0, -0.012, 0.18], [0, -0.012, 0.245]], 0.007, 14, 8);
    });
    b.rbox(BORE, 0.003, 0.03, 0.11, 0.003, { p: [0.0246, 0.093, -0.15] });
    g.node('bolt', [0, Y, -0.12], (s) => { s.rbox(STEEL, 0.004, 0.024, 0.1, 0.002, { p: [0.0245, 0.093, -0.15] }).pipe(STEEL, [[0.024, 0.09, -0.112], [0.045, 0.092, -0.112], [0.06, 0.102, -0.106]], 0.0055, 8, 8).sphere(t.dark, 0.0095, { p: [0.063, 0.1045, -0.105] }, 12); });
    g.irons((s) => notch(s, t.dark, 0.142, 0.16, 0.05)); post(b, t.dark, 0.142, 0.16, -0.478, '#ff5a2a');
    g.node('trigger', [0, 0.032, -0.044], (s) => { blade(s, STEEL, 0.028); }, { local: true });
    g.node('mag', [0, 0.024, -0.15], (s) => { sil(s, t.dark, [[-0.055, 0.02], [0.05, 0.02], [0.05, -0.105, 0.004], [-0.055, -0.115, 0.004]], 0.034, { bevel: 0.004 }); s.rbox(t.dark, 0.041, 0.01, 0.116, 0.003, { p: [0, -0.113, -0.003], r: [-0.09, 0, 0] }); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.box(t.body, 0.0018, 0.1, 0.006, { p: [k * 0.0172, -0.045, -0.03 + i * 0.028] }); round(s, [0, 0.026, 0.046], 0.0095, 0.1, COPPER, undefined, 10); }, { local: true });
    g.anchor('grip', [0, -0.016, 0.014], [-0.34, 0, 0]).anchor('support', [0, 0.05, -0.33]).anchor('charge', [0.063, 0.104, -0.105], [0, 0, 0], 'bolt').anchor('magwell', [0, 0.022, -0.15]);
    g.muzzle([0, Y, -1.107]).ejector([0.026, 0.093, -0.15]);
    return g.done({ sight: [0.1562, 0.05], eyeBack: 0.16, rot: { trigger: [-0.3, 0, 0] }, kick: { bolt: [0, 0, 0.09] } });
  },
};
export const SNIPERS = [sniper_bolt, sniper_50];
