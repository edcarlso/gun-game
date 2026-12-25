import type { PartDef } from '../../core/types';
import { BORE, BRASS, CHROME, Gun, PI, STEEL, TAU, barrel, blade, engrave, paint, rail, screws, serrate, sil, sock, strip, tones, wood } from './kit';

const pistol_9mm: PartDef = {
  id: 'pistol_9mm', name: '9mm Pistol', tagline: 'Seventeen polite suggestions.', kind: 'weapon', fits: ['rail'], weight: 1, size: 'handgun',
  sockets: [sock.muzzle(0.074, -0.158), sock.top(0.0935, -0.045, 0.05, 'Optic Plate'), sock.under(0.0345, -0.105, 0.055), sock.left(0.0138, 0.05, -0.09, 0.05), sock.right(0.0138, 0.05, -0.09, 0.05), sock.mag(-0.052, 0.022), sock.stock(-0.012, 0.047), sock.ammo(0.0138, 0.077, 0.018, 0.036)],
  weapon: { damage: 20, rpm: 420, auto: false, pellets: 1, spread: 0.55, range: 90, recoil: 1, magSize: 17, reloadTime: 1.15, reloadType: 'pistol_mag', projectile: 'bullet', impulse: 1.6, sound: 'pistol', flash: 1, casing: 'pistol', tracer: 0xffd27a },
  build(c) {
    const t = tones(c, { body: ['gunmetal', '#6a727d'], furniture: ['polymer', '#34373e'], accent: STEEL, dark: ['polymer', '#24262b'] }), g = new Gun(c, 'pistol_9mm'), b = g.body;
    // Polymer frame and grip in one silhouette.
    sil(b, t.furniture, [[-0.138, 0.04, 0.004], [-0.138, 0.057], [0.036, 0.057], [0.05, 0.05, 0.004], [0.034, 0.038, 0.012], [0.031, 0.012, 0.02], [0.047, -0.056, 0.006], [0.045, -0.066, 0.004], [-0.004, -0.06, 0.005], [-0.006, -0.048, 0.006], [-0.022, 0.004, 0.02], [-0.028, 0.038, 0.012], [-0.09, 0.038]], 0.027, { bevel: 0.0045 });
    strip(b, t.furniture, [[-0.026, 0.004], [-0.045, 0.001], [-0.072, 0.003], [-0.081, 0.012], [-0.079, 0.028], [-0.088, 0.041]], 0.011, 0.0055, 16);
    // Grip panels with stipple bars.
    for (const k of [-1, 1]) { sil(b, t.dark, [[-0.014, 0.018, 0.006], [0.022, 0.018, 0.01], [0.037, -0.048, 0.006], [0.001, -0.046, 0.006]], 0.0025, { x: k * 0.0132, bevel: 0.0008 }); for (let i = 0; i < 6; i++) b.box(t.furniture, 0.0018, 0.0022, 0.029 - i * 0.0005, { p: [k * 0.0146, 0.01 - i * 0.0095, 0.006 + i * 0.0027] }); }
    rail(b, t.dark, [0, 0.0345, -0.112], 0.05, 'down', 0.02);
    b.box(STEEL, 0.029, 0.005, 0.02, { p: [0, 0.052, -0.03] }).cyl(STEEL, 0.003, 0.003, 0.03, { p: [0, 0.047, -0.047] }, 'x', 8);
    b.rbox(t.dark, 0.004, 0.008, 0.012, 0.002, { p: [-0.0145, 0.03, -0.022] });
    barrel(b, STEEL, 0, 0.074, 0.0, -0.157, 0.0068, 0.0046); b.cyl(STEEL, 0.0035, 0.0035, 0.1, { p: [0, 0.063, -0.09] }, 'z', 8);
    g.node('slide', [0, 0.074, 0], (s) => {
      sil(s, t.body, [[-0.152, 0.0575], [-0.152, 0.084, 0.006], [-0.146, 0.09, 0.003], [0.036, 0.09, 0.003], [0.042, 0.083, 0.004], [0.042, 0.0575]], 0.0255, { bevel: 0.003 });
      s.tube(t.body, 0.0092, 0.0072, 0.004, { p: [0, 0.074, -0.1525] }).cyl(BORE, 0.0035, 0.0035, 0.002, { p: [0, 0.063, -0.1522] }, 'z', 8);
      serrate(s, t.dark, 0.0128, 0.074, 0.026, 0.033, 0.004, 7, 0.12); serrate(s, t.dark, 0.0128, 0.074, 0.02, -0.122, -0.142, 4, 0.12);
      s.box(BORE, 0.012, 0.011, 0.034, { p: [0.0078, 0.0855, -0.036] }).box(STEEL, 0.011, 0.01, 0.031, { p: [0.0072, 0.0853, -0.036] });
      s.rbox(t.dark, 0.004, 0.009, 0.006, 0.001, { p: [0, 0.0945, -0.141] }).box(['glow', '#ffffff'], 0.0022, 0.0022, 0.001, { p: [0, 0.0965, -0.1376] });
      for (const k of [-1, 1]) s.box(t.dark, 0.0066, 0.009, 0.008, { p: [k * 0.0057, 0.0945, 0.031] }).box(['glow', '#ffffff'], 0.002, 0.002, 0.001, { p: [k * 0.0055, 0.0965, 0.0353] });
      s.box(t.dark, 0.018, 0.003, 0.008, { p: [0, 0.0912, 0.031] });
      engrave(s, '9 mm', -1, 0.01305, 0.077, -0.055, 0.03, 0.01, '#e8ecf0');
    });
    g.node('trigger', [0, 0.034, -0.042], (s) => { blade(s, t.dark, 0.024); }, { local: true });
    g.node('mag', [0, -0.05, 0.022], (s) => { s.rbox(STEEL, 0.02, 0.05, 0.03, 0.003, { p: [0, 0.012, 0] }).rbox(t.dark, 0.027, 0.011, 0.054, 0.004, { p: [0, -0.0165, 0] }); }, { local: true, tilt: -0.24 });
    g.anchor('grip', [0, 0, 0.01], [-0.24, 0, 0]).anchor('support', [-0.012, -0.012, -0.012], [-0.24, 0, 0]).anchor('charge', [0, 0.082, 0.02], [0, 0, 0], 'slide').anchor('magwell', [0, -0.05, 0.022], [-0.24, 0, 0]);
    g.muzzle([0, 0.074, -0.158]).ejector([0.013, 0.086, -0.036]);
    return g.done({ sight: [0.0985, 0.031], eyeBack: 0.42, kick: { slide: [0, 0, 0.038] }, rot: { trigger: [-0.35, 0, 0] }, lock: 'slide', ride: { ammo: 'slide' } });
  },
};

const hand_cannon: PartDef = {
  id: 'hand_cannon', name: 'Desert Eagle .50', tagline: 'Bring a wrist brace.', kind: 'weapon', fits: ['rail'], weight: 2.4, size: 'handgun',
  sockets: [sock.muzzle(0.098, -0.292), sock.top(0.138, -0.12, 0.13), sock.front(0.138, -0.235, 0.06), sock.under(0.043, -0.18, 0.1), sock.left(0.017, 0.098, -0.18, 0.1), sock.right(0.017, 0.098, -0.18, 0.1), sock.mag(-0.066, 0.03), sock.stock(-0.02, 0.058), sock.ammo(0.019, 0.112, 0.014, 0.04)],
  weapon: { damage: 155, rpm: 240, auto: false, pellets: 1, spread: 0.6, range: 140, recoil: 3.4, magSize: 8, reloadTime: 1.5, reloadType: 'pistol_mag', projectile: 'bullet', pierce: 1, impulse: 14, sound: 'magnum', flash: 2.4, casing: 'big', tracer: 0xffb84a },
  build(c) {
    const t = tones(c, { body: CHROME, furniture: wood('#7a2f1c'), accent: ['gold', '#ffc64a'], dark: ['gunmetal', '#4b5059'] }), g = new Gun(c, 'hand_cannon'), b = g.body;
    sil(b, t.body, [[-0.27, 0.05, 0.006], [-0.27, 0.074], [0.05, 0.074], [0.066, 0.064, 0.006], [0.042, 0.044, 0.016], [0.038, 0.012, 0.03], [0.06, -0.07, 0.006], [-0.004, -0.076, 0.006], [-0.03, 0.01, 0.03], [-0.036, 0.046, 0.012]], 0.031, { bevel: 0.004 });
    strip(b, t.body, [[-0.03, 0.004], [-0.055, -0.004], [-0.088, -0.002], [-0.1, 0.012], [-0.098, 0.034], [-0.108, 0.05]], 0.014, 0.0065, 16);
    for (const k of [-1, 1]) { sil(b, t.furniture, [[-0.02, 0.03, 0.012], [0.03, 0.034, 0.012], [0.05, -0.064, 0.008], [0.004, -0.068, 0.008]], 0.008, { x: k * 0.0165, bevel: 0.0038 }); b.cyl(t.accent, 0.009, 0.009, 0.003, { p: [k * 0.021, -0.004, 0.018] }, 'x', 14); b.cyl(t.dark, 0.0035, 0.0035, 0.002, { p: [k * 0.0212, 0.024, 0.008] }, 'x', 8).cyl(t.dark, 0.0035, 0.0035, 0.002, { p: [k * 0.0212, -0.055, 0.03] }, 'x', 8); }
    // Slab-sided triangular barrel with a full-length rib. The barrel is fixed, only the rear slide moves.
    sil(b, t.body, [[-0.285, 0.076], [-0.285, 0.112, 0.01], [-0.272, 0.13, 0.006], [-0.07, 0.13], [-0.07, 0.076]], 0.034, { bevel: 0.006, taper: (_z, y) => (y > 0.115 ? 0.72 : 1) });
    b.tube(t.dark, 0.014, 0.0088, 0.012, { p: [0, 0.098, -0.287] }).cyl(BORE, 0.009, 0.009, 0.002, { p: [0, 0.098, -0.27] }, 'z', 12);
    rail(b, t.dark, [0, 0.138, -0.17], 0.2, 'up', 0.02);
    for (let i = 0; i < 4; i++) b.box(BORE, 0.036, 0.004, 0.011, { p: [0, 0.114, -0.268 + i * 0.019], r: [0.5, 0, 0] });
    rail(b, t.dark, [0, 0.043, -0.18], 0.1, 'down');
    screws(b, t.accent, 0.0155, 0.005, [[-0.13, 0.062], [-0.245, 0.062]], false);
    g.node('slide', [0, 0.1, 0], (s) => {
      sil(s, t.body, [[-0.069, 0.0755], [-0.069, 0.13, 0.004], [0.052, 0.13, 0.006], [0.062, 0.116, 0.006], [0.062, 0.0755]], 0.036, { bevel: 0.005 });
      serrate(s, t.dark, 0.018, 0.102, 0.038, 0.055, 0.012, 7, 0.15);
      s.box(BORE, 0.014, 0.018, 0.05, { p: [0.012, 0.122, -0.036] }).cyl(BRASS, 0.007, 0.007, 0.044, { p: [0.0115, 0.121, -0.037] }, 'z', 8);
      for (const k of [-1, 1]) s.box(t.dark, 0.008, 0.012, 0.01, { p: [k * 0.0075, 0.137, 0.045] });
      s.box(t.dark, 0.023, 0.004, 0.01, { p: [0, 0.132, 0.045] });
      engrave(s, '.50\nCALIBRE', -1, 0.0183, 0.103, -0.03, 0.05, 0.026, '#3a2408', 'transparent', 'italic 900 {}px Georgia, serif');
    });
    b.rbox(t.accent, 0.004, 0.011, 0.008, 0.001, { p: [0, 0.143, -0.274] });
    g.node('hammer', [0, 0.082, 0.06], (s) => { sil(s, t.accent, [[-0.006, -0.006], [0.006, -0.006], [0.01, 0.02], [0.024, 0.032, 0.004], [0.02, 0.038, 0.003], [0, 0.026]], 0.009); }, { local: true });
    g.node('trigger', [0, 0.042, -0.055], (s) => { blade(s, t.accent, 0.034); }, { local: true });
    g.node('mag', [0, -0.07, 0.03], (s) => { s.rbox(t.dark, 0.024, 0.06, 0.044, 0.003, { p: [0, 0.018, 0] }).rbox(t.accent, 0.033, 0.013, 0.07, 0.004, { p: [0, -0.012, 0] }); }, { local: true, tilt: -0.22 });
    g.anchor('grip', [0, -0.002, 0.012], [-0.22, 0, 0]).anchor('support', [-0.014, -0.014, -0.014], [-0.22, 0, 0]).anchor('charge', [0, 0.115, 0.035], [0, 0, 0], 'slide').anchor('magwell', [0, -0.07, 0.03], [-0.22, 0, 0]);
    g.muzzle([0, 0.098, -0.294]).ejector([0.018, 0.122, -0.036]);
    return g.done({ sight: [0.1465, 0.045], eyeBack: 0.44, kick: { slide: [0, 0, 0.05] }, rot: { trigger: [-0.3, 0, 0], hammer: [0.7, 0, 0] }, lock: 'slide', ride: { ammo: 'slide' } });
  },
};

const revolver_357: PartDef = {
  id: 'revolver_357', name: '.357 Magnum', tagline: 'Six shots. No committee.', kind: 'weapon', fits: ['rail'], weight: 1.5, size: 'handgun',
  sockets: [sock.muzzle(0.09, -0.252), sock.top(0.1155, -0.1, 0.12), sock.under(0.056, -0.17, 0.07), sock.left(0.0135, 0.085, -0.17, 0.1), sock.right(0.0135, 0.085, -0.17, 0.1), sock.stock(-0.02, 0.06), sock.ammo(0.0135, 0.068, 0.012, 0.04)],
  weapon: { damage: 65, rpm: 210, auto: false, pellets: 1, spread: 0.4, range: 130, recoil: 2.2, magSize: 6, reloadTime: 1.7, reloadType: 'revolver', projectile: 'bullet', pierce: 1, impulse: 6, sound: 'magnum', flash: 1.8, casing: 'none', tracer: 0xffc060 },
  build(c) {
    const t = tones(c, { body: ['steel', '#c9ced6'], furniture: wood('#8c4a22'), accent: BRASS, dark: ['gunmetal', '#59606b'] }), g = new Gun(c, 'revolver_357'), b = g.body, CY = 0.074, CZ = -0.047;
    // Frame with a real window for the cylinder.
    sil(b, t.body, [[-0.084, 0.044, 0.006], [-0.084, 0.109], [-0.02, 0.112, 0.004], [0.022, 0.106, 0.01], [0.04, 0.084, 0.014], [0.046, 0.052, 0.01], [0.034, 0.03, 0.02], [-0.018, 0.022, 0.012], [-0.03, 0.04, 0.008]], 0.021, { bevel: 0.003, holes: [[[-0.075, 0.053, 0.003], [-0.075, 0.099, 0.003], [-0.018, 0.099, 0.003], [-0.018, 0.053, 0.003]]] });
    sil(b, t.furniture, [[-0.02, 0.026, 0.006], [0.036, 0.034, 0.014], [0.036, 0.004, 0.03], [0.074, -0.066, 0.022], [0.058, -0.082, 0.012], [0.02, -0.066, 0.014], [-0.006, -0.002, 0.03]], 0.033, { bevel: 0.011, seg: 4, taper: (_z, y) => 0.86 + Math.max(0, -y) * 2.4 });
    for (const k of [-1, 1]) b.cyl(t.accent, 0.0075, 0.0075, 0.002, { p: [k * 0.0152, 0.008, 0.012] }, 'x', 14);
    strip(b, t.body, [[-0.016, 0.022], [-0.03, -0.004], [-0.058, -0.008], [-0.078, 0.008], [-0.08, 0.034], [-0.082, 0.046]], 0.011, 0.005, 16);
    // Heavy full-lug barrel, ventilated rib.
    barrel(b, t.body, 0, 0.09, -0.08, -0.25, 0.0135, 0.0062); sil(b, t.body, [[-0.082, 0.06], [-0.082, 0.09], [-0.243, 0.09], [-0.238, 0.062, 0.012]], 0.0165, { bevel: 0.005 });
    b.box(t.body, 0.0095, 0.006, 0.165, { p: [0, 0.1115, -0.166] }); for (let i = 0; i < 6; i++) b.box(BORE, 0.0105, 0.0045, 0.014, { p: [0, 0.1065, -0.1 - i * 0.025] });
    b.cyl(t.dark, 0.004, 0.004, 0.05, { p: [0, 0.071, -0.11] }, 'z', 8);
    for (let i = 0; i < 5; i++) b.box(t.dark, 0.0055, 0.0012, 0.008, { p: [0, 0.1152, -0.1 - i * 0.02] });
    b.box(paint('#ff4b1f'), 0.0032, 0.011, 0.013, { p: [0, 0.1185, -0.238], r: [-0.28, 0, 0] }); for (const k of [-1, 1]) b.box(t.dark, 0.0055, 0.009, 0.01, { p: [k * 0.0052, 0.116, 0.004] });
    b.rbox(t.dark, 0.004, 0.012, 0.014, 0.002, { p: [-0.012, 0.074, 0.006] });
    engrave(b, '.357 MAGNUM CTG.', -1, 0.0088, 0.0755, -0.166, 0.11, 0.0085, '#23262c');
    g.node('crane', [-0.006, 0.05, CZ], (s) => { s.cyl(t.body, 0.0055, 0.0055, 0.02, { p: [-0.002, 0.056, -0.079] }, 'z', 10).box(t.body, 0.008, 0.02, 0.006, { p: [-0.001, 0.063, -0.0785] }).cyl(STEEL, 0.0035, 0.0035, 0.062, { p: [0, CY, -0.048] }, 'z', 8); });
    g.node('cylinder', [0, CY, CZ], (s) => {
      s.cyl(t.body, 0.0236, 0.0236, 0.05, undefined, 'z', 24).cyl(t.dark, 0.022, 0.0236, 0.003, { p: [0, 0, -0.0262] }, 'z', 24).cyl(STEEL, 0.0065, 0.0065, 0.006, { p: [0, 0, 0.0265] }, 'z', 6);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + PI / 2, x = Math.cos(a), y = Math.sin(a), h = a + PI / 6; s.capsule(t.dark, 0.0052, 0.024, { p: [Math.cos(h) * 0.0246, Math.sin(h) * 0.0246, -0.012] }, 'z').cyl(BORE, 0.0055, 0.0055, 0.001, { p: [x * 0.0155, y * 0.0155, -0.028] }, 'z', 10).cyl(BRASS, 0.0062, 0.0062, 0.002, { p: [x * 0.0155, y * 0.0155, 0.0258] }, 'z', 12); }
    }, { parent: 'crane', local: true });
    g.node('hammer', [0, 0.08, 0.026], (s) => { sil(s, t.dark, [[-0.006, -0.008], [0.008, -0.008], [0.008, 0.012, 0.006], [0.028, 0.03, 0.004], [0.022, 0.036, 0.004], [-0.004, 0.022, 0.006]], 0.008); }, { local: true });
    g.node('trigger', [0, 0.032, -0.044], (s) => { blade(s, t.accent, 0.03); }, { local: true });
    g.anchor('grip', [0, 0, 0.012], [-0.3, 0, 0]).anchor('support', [-0.014, -0.014, -0.012], [-0.3, 0, 0]).anchor('charge', [0, 0.1, 0.045], [0, 0, 0]).anchor('magwell', [-0.03, CY, 0.03], [PI / 2, 0, 0]);
    g.muzzle([0, 0.09, -0.252]);
    return g.done({ sight: [0.1225, 0.004], eyeBack: 0.42, steps: 6, rot: { hammer: [0.75, 0, 0], trigger: [-0.45, 0, 0] } });
  },
};
export const PISTOLS = [pistol_9mm, revolver_357, hand_cannon];
