import type * as THREE from 'three';
import type { ColliderSpec, Prop, PropDef } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { bolts, boom, every, hull, puff, sc, smoulder, strut, toLocal, toss, v3, wheel, world } from './kit';
import { dim } from '../steel';
import { shatterGlass } from './cars';

const dark: Surf = ['polymer', '#1d1e22'], chrome: Surf = ['chrome', '#dfe4e8'], black: Surf = ['matte', '#121214'], red: Surf = ['paint', '#e3230f'], cream: Surf = ['paint', '#fff2d6'], steel: Surf = ['steel', '#a9afb6'];

// ───────────────────────── gas pump ─────────────────────────
const nozzle = (s: ReturnType<typeof sc>, k: number) => s.box(dark, 0.05, 0.1, 0.17, { p: [k * 0.47, 1.12, 0.1], r: [0.3, 0, 0] }).pipe(steel, [[k * 0.47, 1.16, 0.17], [k * 0.47, 1.17, 0.27], [k * 0.47, 1.08, 0.35]], 0.014, 8, 6).pipe(red, [[k * 0.47, 1.07, 0.14], [k * 0.47, 1.0, 0.13], [k * 0.47, 1.0, 0.05], [k * 0.47, 1.07, 0.03]], 0.011, 8, 5);
const pumpHead = () => sc().rbox(red, 0.92, 0.36, 0.5, 0.05, { p: [0, 1.78, 0] }).box(cream, 0.94, 0.05, 0.52, { p: [0, 1.59, 0] }).build();
const pumpHose = () => { const s = sc(); nozzle(s, 1); return s.pipe(['rubber', '#17171a'], [[0.47, 1.06, 0.05], [0.6, 0.6, 0.1], [0.62, 0.25, 0.14], [0.6, 0.6, 0.0], [0.47, 1.6, 0]], 0.022, 26, 7).build(); };
const pumpModel = (v: number) => {
  const body: Surf = v ? ['paint', '#17a0a5'] : red, s = sc();
  s.box(['matte', '#9a968c'], 1.15, 0.12, 0.72, { p: [0, 0.06, 0] }).rbox(cream, 0.86, 1.05, 0.46, 0.04, { p: [0, 0.64, 0] }).box(body, 0.88, 0.3, 0.475, { p: [0, 0.3, 0] }).rbox(body, 0.92, 0.46, 0.5, 0.05, { p: [0, 1.38, 0] });
  for (const x of [-0.4, 0.4]) s.box(chrome, 0.05, 0.4, 0.3, { p: [x, 1.7, 0] });
  s.rbox(body, 0.96, 0.42, 0.34, 0.06, { p: [0, 1.98, 0] });
  for (const [z, r] of [[1, 0], [-1, Math.PI]] as const) {
    s.box(black, 0.62, 0.3, 0.02, { p: [0, 1.4, z * 0.25] });
    s.sign(' 99.99\n$ GULP', 0.56, 0.25, { bg: '#0a1a12', fg: '#5dff9a', font: '700 {}px "Courier New",monospace' }, { p: [0, 1.4, z * 0.263], r: [0, r, 0] }, true);
    s.sign(v ? 'PREMIUM' : 'REGULAR', 0.88, 0.32, { bg: '#fff7d8', fg: v ? '#0c7478' : '#d3230f' }, { p: [0, 1.98, z * 0.172], r: [0, r, 0] }, true);
    s.sign('PAY INSIDE\nRUN OUTSIDE', 0.5, 0.2, { bg: 'transparent', fg: '#3a2a20' }, { p: [0, 0.98, z * 0.232], r: [0, r, 0] });
    s.rbox(['polymer', '#33363d'], 0.2, 0.26, 0.02, 0.01, { p: [0.22, 0.67, z * 0.232] }); for (let i = 0; i < 9; i++) s.box(['polymer', '#d8dade'], 0.035, 0.028, 0.012, { p: [0.17 + (i % 3) * 0.05, 0.62 + Math.floor(i / 3) * 0.045, z * 0.244] });
    s.box(['glow', '#ffd21a'], 0.18, 0.045, 0.012, { p: [-0.22, 0.75, z * 0.234] }).box(black, 0.2, 0.012, 0.014, { p: [-0.22, 0.67, z * 0.234] });
  }
  for (const k of [1, -1]) { s.box(dark, 0.05, 0.26, 0.2, { p: [k * 0.445, 1.12, 0.08] }); nozzle(s, k); s.pipe(['rubber', '#17171a'], [[k * 0.47, 1.06, 0.03], [k * 0.56, 0.6, 0.08], [k * 0.6, 0.24, 0.1], [k * 0.64, 0.4, -0.02], [k * 0.58, 1.1, -0.1], [k * 0.44, 1.56, -0.08]], 0.02, 30, 7); }
  return s.build();
};
const gasPump: PropDef = {
  id: 'gas_pump', name: 'Gas Pump', value: 350, hp: 120, material: 'metal', mass: 300, fixed: true, variants: 2, burns: true, model: pumpModel,
  colliders: [{ k: 'box', half: [0.46, 1.1, 0.25], p: [0, 1.1, 0] }],
  explosive: { style: 'fuel', radius: 7, damage: 260, force: 13 },
  onHit(p, h, w) { if (h.source === 'bullet' && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 4) w.fx.jet(h.point, h.normal, 'gas', 1.6); },
  onDestroy(p, _h, w) {
    const base = p.pos.clone().add(v3(0, 0.2, 0)), v = p.variant;
    boom(w, p.center, 7, 260, 13); w.audio.play('break_metal', { pos: p.center });
    toss(p, w, `pump-${v}`, () => pumpModel(v), { vel: v3(rand(-3, 3), 13, rand(-3, 3)), spin: 5, burnt: true, burning: true, trail: 'fire', life: 11, mass: 120 });
    toss(p, w, 'pump-hose', pumpHose, { up: 9, out: 5, spin: 14, trail: 'fire', life: 7, mass: 5 }); toss(p, w, 'pump-head', pumpHead, { up: 17, out: 3, spin: 8, trail: 'smoke', mass: 20 });
    // the pipe keeps feeding it for a while
    for (let i = 0; i < 46; i++) w.after(0.1 + i * 0.055, () => { const k = 1 - i / 60; w.fx.flame(base, v3(rand(-1.2, 1.2), rand(9, 13) * k, rand(-1.2, 1.2)), rand(0.6, 1) * k); if (i % 9 === 0) w.fx.light(base.clone().setY(base.y + 2), 0xff8a2a, 14, 14, 0.5); });
    w.after(0.2, () => w.audio.play('hiss', { pos: base, gain: 1, pitch: 0.55 }));
    const f = w.fx.fire(base, 1.5); w.after(5, () => f.stop()); smoulder(w, base, 5, 1); return true;
  },
};

// ───────────────────────── fuel truck ─────────────────────────
const TZ0 = -4.35, TZ1 = 1.95, TY = 1.98, TRX = 1.2, TRY = 0.95;
const truckCab = (s: ReturnType<typeof sc>, live: boolean) => {
  const w = 2.3, warp = (v: THREE.Vector3) => { v.x *= v.y > 1.75 ? 1 - (v.y - 1.75) * 0.13 : 1; if (v.z > 3.6) v.x *= 1 - (v.z - 3.6) * 0.16; };
  hull(s, red, [[2.25, 0.62], [4.75, 0.62], [4.78, 1.55], [4.6, 1.68], [3.55, 1.78], [3.25, 2.72], [3.1, 2.8], [2.25, 2.8]], w, 0.07, warp);
  s.box(black, 1.5, 0.35, 4.2, { p: [0, 0.6, 3] });
  for (const k of [1, -1]) {
    hull(s, red, [[2.95, 0.55], [2.95, 0.95], [3.3, 1.18], [4.1, 1.18], [4.7, 0.9], [4.75, 0.55], [4.55, 0.55], [4.35, 0.9], [4.05, 1.06], [3.45, 1.06], [3.15, 0.9], [3.1, 0.55]], 0.5, 0.02, undefined, { p: [k * 1.02, 0, 0] });
    s.box(black, 0.02, 0.62, 0.72, { p: [k * 1.085, 2.2, 2.82] }).box(['glass', '#8cc4dd'], 0.02, 0.6, 0.7, { p: [k * 1.1, 2.2, 2.82] }).box(black, 0.02, 0.9, 0.02, { p: [k * 1.15, 1.35, 3.22] }).box(chrome, 0.04, 0.04, 0.2, { p: [k * 1.17, 1.62, 2.5] });
    if (live) s.cyl(chrome, 0.075, 0.075, 2.3, { p: [k * 1.02, 2.15, 2.12] }, 'y', 12).cyl(black, 0.06, 0.06, 0.02, { p: [k * 1.02, 3.31, 2.12] }, 'y', 12).cyl(steel, 0.3, 0.3, 0.95, { p: [k * 0.98, 0.72, 2.45] }, 'z', 18).box(chrome, 0.06, 0.4, 0.2, { p: [k * 1.34, 2.15, 3.42] }).pipe(chrome, [[k * 1.1, 1.95, 3.35], [k * 1.33, 1.98, 3.42], [k * 1.33, 2.34, 3.42], [k * 1.05, 2.36, 3.3]], 0.015, 12, 5);
  }
  s.box(black, 1.86, 0.74, 0.03, { p: [0, 2.2, 3.43], r: [-0.31, 0, 0] }).box(['glass', '#8cc4dd'], 1.8, 0.68, 0.03, { p: [0, 2.21, 3.46], r: [-0.31, 0, 0] });
  if (!live) return s;
  s.box(chrome, 1.3, 0.78, 0.06, { p: [0, 1.13, 4.76] }); for (let i = -6; i <= 6; i++) s.box(black, 0.045, 0.68, 0.03, { p: [i * 0.093, 1.13, 4.785] });
  s.rbox(chrome, 2.36, 0.32, 0.2, 0.05, { p: [0, 0.58, 4.84] });
  for (const k of [1, -1]) s.cyl(chrome, 0.17, 0.1, 0.2, { p: [k * 0.93, 1.3, 4.6] }, 'z', 16).cyl(['glow', '#fff3cf'], 0.145, 0.145, 0.03, { p: [k * 0.93, 1.3, 4.71] }, 'z', 16);
  for (let i = -2; i <= 2; i++) s.rbox(['glow', '#ffae2a'], 0.14, 0.07, 0.1, 0.02, { p: [i * 0.38, 2.84, 3.02] }, 1);
  s.capsule(chrome, 0.05, 0.5, { p: [0.5, 2.92, 2.7] }, 'z').cone(chrome, 0.1, 0.16, { p: [0.5, 2.92, 3.08], r: [-Math.PI / 2, 0, 0] });
  return s.sign('DANGER: ME', 1.3, 0.24, { bg: '#ffd21a', fg: '#17120f' }, { p: [0, 0.58, 4.945] });
};
const ell = (s: ReturnType<typeof sc>, c: Surf, z0: number, z1: number, k = 1, seg = 26) => s.cyl(c, 1, 1, z1 - z0, { p: [0, TY, (z0 + z1) / 2], s: [TRX * k, TRY * k, 1] }, 'z', seg);
const TW: [number, number][] = [[3.85, 0.52], [-2.3, 0.52], [-3.45, 0.52]];
const chassis = (s: ReturnType<typeof sc>) => { for (const k of [1, -1]) s.box(['gunmetal', '#2d2f33'], 0.12, 0.24, 7.4, { p: [k * 0.42, 0.88, -0.7] }); s.box(['gunmetal', '#2d2f33'], 0.9, 0.2, 0.2, { p: [0, 0.86, 1.8] }).box(['gunmetal', '#2d2f33'], 0.9, 0.2, 0.2, { p: [0, 0.86, -4.2] }); return s; };
const truckModel = () => {
  const s = sc(), skin: Surf = ['chrome', '#cfd6dc'], band: Surf = ['paint', '#e3230f'];
  chassis(s); truckCab(s, true); ell(s, skin, TZ0, TZ1);
  for (const z of [TZ1, TZ0]) s.sphere(skin, 1, { p: [0, TY, z], s: [TRX * 0.99, TRY * 0.99, 0.22] }, 20);
  for (const z of [TZ0 + 0.12, -2.5, -0.85, 0.75, TZ1 - 0.12]) ell(s, band, z - 0.05, z + 0.05, 1.015);
  s.box(steel, 0.5, 0.04, 6, { p: [0, TY + TRY + 0.03, -1.2] }); for (const z of [-3.4, -1.65, -0.05, 1.3]) s.cyl(steel, 0.24, 0.26, 0.13, { p: [0, TY + TRY + 0.08, z] }, 'y', 14).torus(red, 0.11, 0.018, { p: [0, TY + TRY + 0.17, z], r: [1.57, 0, 0] });
  for (const k of [1, -1]) {
    s.box(red, 0.5, 0.05, 2.35, { p: [k * 0.98, 1.13, -2.88] }).box(dark, 0.42, 0.42, 0.04, { p: [k * 0.95, 0.75, -4.1] }).box(steel, 0.36, 0.44, 1.5, { p: [k * 0.92, 0.8, 0.3] });
    for (const z of [-0.2, 0.25, 0.7]) s.cyl(brass, 0.05, 0.05, 0.12, { p: [k * 1.12, 0.78, z] }, 'x', 10).torus(red, 0.07, 0.014, { p: [k * 1.19, 0.78, z], r: [0, 1.57, 0] });
    for (const [z, r] of TW) { wheel(s, k * 0.97, r, z, r, 0.34, k, chrome, 8); }
    s.rbox(['glow', '#ff2414'], 0.26, 0.12, 0.05, 0.02, { p: [k * 0.85, 0.98, -4.42] }, 1);
    s.sign('BOOMCO', 3.3, 0.86, { bg: '#fff2d6', fg: '#e3230f', border: '#e3230f' }, { p: [k * (TRX + 0.03), TY + 0.02, -0.05], r: [0, (k * Math.PI) / 2, 0] });
    s.sign('EXTREMELY\nFLAMMABLE', 1.35, 0.7, { bg: '#ffd21a', fg: '#17120f', border: '#17120f' }, { p: [k * (TRX + 0.03), TY + 0.02, -3.3], r: [0, (k * Math.PI) / 2, 0] });
  }
  s.box(steel, 2.2, 0.16, 0.1, { p: [0, 0.72, -4.42] }).sign('IF YOU CAN READ THIS\nRUN', 1.5, 0.56, { bg: '#fff2d6', fg: '#17120f', border: '#e3230f' }, { p: [0, TY, TZ0 - 0.23], r: [0, Math.PI, 0] });
  for (const x of [-0.26, 0.26]) strut(s, steel, [x + 0.6, 1.05, -4.47], [x + 0.4, 2.85, -4.4], 0.03); for (let i = 0; i < 5; i++) s.box(steel, 0.5, 0.03, 0.03, { p: [0.58 - i * 0.045, 1.25 + i * 0.33, -4.46] });
  return s.build();
};
const brass: Surf = ['gold', '#d9a441'];
/** Quarter-ish shell of the tank, torn open. */
const peel = (z: number) => () => { const s = sc(); for (let i = 0; i < 6; i++) { const a = -0.1 + i * 0.26, k = 1 + i * i * 0.018; s.box(['steel', '#aab2b9'], 0.03, 0.27, 1.7 - i * 0.16, { p: [Math.cos(a) * TRX * k, TY + Math.sin(a) * TRY * k, z + (i % 2) * 0.07], r: [0, 0, a] }); } return s.build(); };
const fuelTruck: PropDef = {
  id: 'fuel_truck', name: 'Rolling Bad Idea', value: 2500, hp: 520, material: 'metal', mass: 7000, burns: true, model: truckModel,
  colliders: [{ k: 'cyl', r: 1.04, h: 6.5, p: [0, TY, -1.2], axis: 'z' }, { k: 'box', half: [1.12, 0.55, 1.25], p: [0, 1.15, 3.5] }, { k: 'box', half: [1.1, 0.55, 0.55], p: [0, 2.2, 2.8] }, { k: 'box', half: [1.0, 0.2, 4.2], p: [0, 0.75, -0.3] }, ...TW.map(([z, r]) => ({ k: 'cyl', r, h: 2.2, p: [0, r, z], axis: 'x' }) as ColliderSpec)],
  explosive: { style: 'fuel', radius: 13, damage: 700, force: 18 },
  onHit(p, h, w) {
    if (h.source !== 'bullet') return; const l = toLocal(p, h.point);
    if (l.z < 2.1 && l.y > 1.05) { if ((p.state.leaks = (p.state.leaks ?? 0) + 1) < 7) w.fx.jet(h.point, h.normal, 'gas', 4); } else if (l.y > 1.8) shatterGlass(p, w, [0, 2.2, 3.1], [2, 0.7, 0.8], h.point);
  },
  onUpdate(p, dt, w) { if (p.burning && every(p, 'g', 0.5, dt)) { const at = world(p, rand(-0.8, 0.8), 2.9, rand(-4, 1.8)); w.fx.flame(at, v3(0, 5, 0), 1); w.audio.play('hiss', { pos: at, gain: 0.7, pitch: rand(0.6, 1.4) }); } },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), at = [-3.8, -1.9, 0].map((z) => world(p, 0, 1.9, z));
    boom(w, at[0]!, 6, 200, 10); w.audio.play('break_metal', { pos: c, gain: 1.3, pitch: 0.55 }); w.shake(0.5);
    toss(p, w, 'truck-chassis', () => { const s = chassis(sc()); s.box(black, 1.4, 0.3, 4.4, { p: [0, 1.15, -1.2] }); for (const k of [1, -1]) wheel(s, k * 0.97, 0.52, -2.3, 0.52, 0.34, k); return s.build(); }, { vel: v3(0, 2.5, 0), spin: 0.6, burnt: true, burning: true, life: 15, mass: 2500 });
    toss(p, w, 'truck-cab', () => { const s = sc(); truckCab(s, false); return s.build(); }, { vel: v3(0, 11, 10).applyQuaternion(p.quat).setY(12), spinV: v3(rand(3, 5), rand(-1, 1), 1).applyQuaternion(p.quat), burnt: true, burning: true, trail: 'fire', life: 13, mass: 900 });
    [[-3, 1], [-0.8, 1], [-2.2, -1], [0.4, -1]].forEach(([z, k], i) => w.after(i * 0.1, () => toss(p, w, `peel-${z}`, () => { const o = peel(z!)(); if (k! < 0) o.rotation.y = Math.PI; o.updateMatrix(); return sc().add(o).build(); }, { at: k! < 0 ? [0, 0, z! * 2] : undefined, up: 11, out: 8, spin: 6, burnt: i % 2 === 0, trail: 'fire', life: 9, mass: 80 })));
    for (const z of [3.85, -3.45]) toss(p, w, 'truck-wheel', () => { const s = sc(); wheel(s, 0, 0, 0, 0.52, 0.34, 1, chrome, 8); return s.build(); }, { at: [z > 0 ? 1 : -1, 0.52, z], up: 9, out: 8, spin: 12, trail: 'smoke', mass: 60 });
    w.after(0.14, () => boom(w, at[1]!, 7, 200, 10)); w.after(0.3, () => { boom(w, at[2]!, 13, 700, 18); w.slowmo(0.5, 0.3); });
    for (let i = 0; i < 4; i++) w.after(0.7 + i * 0.35, () => puff(w, c.clone().add(v3(rand(-3, 3), rand(0, 1.5), rand(-3, 3))), rand(2, 3.2), 'fuel'));
    smoulder(w, c, 7, 2.2); return true;
  },
};

// ───────────────────────── price sign ─────────────────────────
const LET = ['G', 'A', 'S'];
const letter = (i: number) => { const x = (i - 1) * 0.95, s = sc(`letter${i}`), st = { bg: '#e3230f', fg: '#fff7c8', border: '#fff7c8' }; return s.box(red, 0.88, 1.15, 0.3, { p: [x, 7.7, 0] }).sign(LET[i]!, 0.82, 1.09, st, { p: [x, 7.7, 0.156] }, true).sign(LET[i]!, 0.82, 1.09, st, { p: [x, 7.7, -0.156], r: [0, Math.PI, 0] }, true).build(); };
const signPanel = (live: boolean) => {
  const s = sc(), W = 2.9;
  for (const x of [-1.18, 1.18]) s.rbox(cream, 0.2, live ? 7.1 : 2.6, 0.24, 0.03, { p: [x, live ? 3.55 : 5.7, 0] });
  s.rbox(cream, W, 1.95, 0.34, 0.06, { p: [0, 5.75, 0] }).box(red, W + 0.05, 0.12, 0.38, { p: [0, 6.77, 0] }).box(red, W + 0.05, 0.12, 0.38, { p: [0, 4.75, 0] });
  if (live) { s.box(['matte', '#9a968c'], 3.2, 0.3, 0.9, { p: [0, 0.15, 0] }).box(['matte', '#b9b4a8'], 3, 0.12, 0.7, { p: [0, 0.36, 0] }); for (const x of [-1.18, 1.18]) for (const y of [1.2, 2.6]) s.box(red, 0.22, 0.12, 0.26, { p: [x, y, 0] }); }
  const rows = (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#0d1420'; g.fillRect(0, 0, w, h); const r: [string, string, string][] = [['REGULAR', '99.99', '#ff4a2a'], ['PREMIUM', 'LOL', '#ffd21a'], ['BOOM', 'FREE', '#5dff9a']]; g.textBaseline = 'middle'; r.forEach((x, i) => { const y = ((i + 0.5) * h) / 3; g.fillStyle = '#fff7e0'; g.textAlign = 'left'; g.font = `900 ${h * 0.12}px Impact,sans-serif`; g.fillText(x[0], w * 0.05, y); g.fillStyle = x[2]; g.textAlign = 'right'; g.font = `900 ${h * 0.22}px "Courier New",monospace`; g.fillText(x[1], w * 0.95, y); g.fillStyle = '#33415a'; if (i) g.fillRect(w * 0.04, (i * h) / 3 - 2, w * 0.92, 4); }); };
  if (live) s.box(['paint', '#ffc414'], 2.3, 0.44, 0.12, { p: [0, 4.2, 0] });
  for (const [z, r] of [[1, 0], [-1, Math.PI]] as const) { if (live) s.sign('NO REFUNDS', 2.1, 0.38, { bg: '#ffc414', fg: '#17120f' }, { p: [0, 4.2, z * 0.064], r: [0, r, 0] }); s.sign('', 2.62, 1.68, { draw: rows, key: 'gasrows' }, { p: [0, 5.75, z * 0.178], r: [0, r, 0] }, true); }
  return s;
};
function dropLetter(p: Prop, w: Parameters<NonNullable<PropDef['onDestroy']>>[2], hard: boolean) {
  const left = LET.map((_, i) => i).filter((i) => p.object?.getObjectByName(`letter${i}`)); if (!left.length) return;
  const i = left[Math.floor(rand(left.length))]!, o = p.object!.getObjectByName(`letter${i}`)!, at = world(p, (i - 1) * 0.95, 7.2, 0);
  const spin = rand(-2, 2); o.removeFromParent();
  toss(p, w, `gasletter${i}`, () => letter(i), { vel: v3(rand(-1, 1), hard ? rand(4, 8) : 0.5, 0).add(v3(0, 0, rand(1, 3)).applyQuaternion(p.quat)), spinV: v3(spin, spin, spin * 0.5), life: 10, mass: 30 });
  w.fx.burst(at, 'sparks', 26, 1.4); w.fx.light(at, 0x9fd8ff, 12, 10, 0.15); w.audio.play('zap', { pos: at, pitch: rand(0.8, 1.2) }); for (let k = 1; k < 5; k++) w.after(k * 0.22, () => w.fx.burst(at, 'sparks', 8, 0.8));
}
const gasSign: PropDef = {
  id: 'gas_sign', name: 'Price Gouger', value: 700, hp: 260, material: 'metal', mass: 900, fixed: true,
  model: () => { const s = signPanel(true); for (let i = 0; i < 3; i++) s.add(letter(i)); return s.build(); },
  colliders: [{ k: 'box', half: [0.12, 3.5, 0.14], p: [-1.18, 3.5, 0] }, { k: 'box', half: [0.12, 3.5, 0.14], p: [1.18, 3.5, 0] }, { k: 'box', half: [1.45, 2.15, 0.18], p: [0, 6.13, 0] }, { k: 'box', half: [1.6, 0.2, 0.45], p: [0, 0.2, 0] }],
  onHit(p, h, w) {
    const l = toLocal(p, h.point); if (h.source === 'bullet' && l.y > 4.7) { w.fx.burst(h.point, 'sparks', 10, 1, h.normal); if (Math.random() < 0.3) w.audio.play('zap', { pos: h.point, gain: 0.6 }); }
    const n = 3 - Math.floor((Math.max(0, p.hp - h.damage) / p.def.hp) * 3.99); while ((p.state.dropped ?? 0) < Math.min(3, n)) { p.state.dropped = (p.state.dropped ?? 0) + 1; dropLetter(p, w, false); }
  },
  onDestroy(p, h, w) {
    while (LET.some((_, i) => p.object?.getObjectByName(`letter${i}`))) dropLetter(p, w, true);
    const f = v3(h.dir.x, 0, h.dir.z); if (f.lengthSq() < 0.01) f.set(rand(-1, 1), 0, rand(-1, 1)); f.normalize();
    // topple about the feet: matching spin and drift so it reads as a fall, not a throw
    toss(p, w, p.state.paid ? 'gas-panel-off' : 'gas-panel', () => (p.state.paid ? dim(signPanel(false).build()) : signPanel(false).build()), { vel: f.clone().multiplyScalar(3.2).setY(0.5), spinV: v3(f.z * 0.55, 0, -f.x * 0.55), life: 12, mass: 400 });
    for (const x of [-1.18, 1.18]) toss(p, w, 'gas-post', () => sc().rbox(cream, 0.2, 4.4, 0.24, 0.03, { p: [0, 2.4, 0] }).build(), { at: [x, 0, 0], vel: f.clone().multiplyScalar(1.6).add(v3(rand(-1, 1), 1, rand(-1, 1))), spinV: v3(f.z * 0.7, rand(-1, 1), -f.x * 0.7), life: 11, mass: 90 });
    const top = world(p, 0, 5.8, 0); w.fx.explosion(top, 'electric', 3); w.audio.play('zap', { pos: top, gain: 1.2 }); w.audio.play('break_metal', { pos: top, pitch: 0.6 });
    w.fx.shatter({ center: top, size: v3(2.8, 1.9, 0.3), quat: p.quat.clone(), material: 'glass', colors: [0xffffff, 0x0d1420, 0xff4a2a], count: 24, power: 1 });
    const land = p.pos.clone().addScaledVector(f, 5); w.after(1.15, () => { w.fx.burst(land, 'dust', 30, 2); w.shake(0.35); w.audio.play('thud', { pos: land, gain: 1.3, pitch: 0.6 }); }); return true;
  },
};

// ───────────────────────── generator ─────────────────────────
const genModel = () => {
  const s = sc(), y: Surf = ['paint', '#ffc414'], fr: Surf = ['paint', '#26282c'];
  for (const z of [-0.29, 0.29]) s.pipe(fr, [[-0.45, 0.12, z], [-0.47, 0.6, z], [-0.4, 0.66, z], [0.4, 0.66, z], [0.47, 0.6, z], [0.45, 0.12, z]], 0.02, 24, 7);
  for (const x of [-0.4, 0, 0.4]) s.cyl(fr, 0.02, 0.02, 0.6, { p: [x, 0.665, 0] }, 'z', 7); s.box(fr, 0.9, 0.04, 0.58, { p: [0, 0.13, 0] });
  s.rbox(y, 0.72, 0.17, 0.5, 0.06, { p: [0.02, 0.56, 0] }).cyl(black, 0.045, 0.045, 0.04, { p: [0.12, 0.66, 0] }, 'y', 12);
  s.rbox(['steel', '#8d9298'], 0.34, 0.3, 0.38, 0.03, { p: [-0.2, 0.3, 0] }); for (let i = 0; i < 6; i++) s.box(['steel', '#6b7077'], 0.37, 0.014, 0.41, { p: [-0.2, 0.2 + i * 0.04, 0] });
  s.cyl(['gunmetal', '#4a4d52'], 0.15, 0.15, 0.34, { p: [0.2, 0.3, 0] }, 'x', 18).cyl(red, 0.13, 0.13, 0.05, { p: [-0.2, 0.32, 0.23] }, 'z', 16).cyl(black, 0.04, 0.04, 0.06, { p: [-0.2, 0.32, 0.25] }, 'z', 8);
  s.rbox(black, 0.4, 0.26, 0.05, 0.01, { p: [0.21, 0.34, 0.27] }).sign('LOUD\nMAX', 0.17, 0.09, { bg: '#ffc414', fg: '#17120f' }, { p: [0.3, 0.42, 0.297] });
  for (const x of [0.09, 0.2]) s.cyl(cream, 0.035, 0.035, 0.01, { p: [x, 0.31, 0.297] }, 'z', 12).box(black, 0.008, 0.02, 0.004, { p: [x - 0.01, 0.315, 0.304] }).box(black, 0.008, 0.02, 0.004, { p: [x + 0.01, 0.315, 0.304] });
  s.cyl(['glow', '#4dff6a'], 0.012, 0.012, 0.012, { p: [0.08, 0.42, 0.297] }, 'z', 8).cyl(red, 0.022, 0.022, 0.02, { p: [0.33, 0.31, 0.3] }, 'z', 10);
  s.cyl(steel, 0.05, 0.05, 0.2, { p: [-0.42, 0.38, -0.2] }, 'x', 12).cyl(black, 0.03, 0.03, 0.02, { p: [-0.525, 0.38, -0.2] }, 'x', 8);
  for (const z of [-0.34, 0.34]) { s.cyl(['rubber', '#1b1b1e'], 0.12, 0.12, 0.07, { p: [0.36, 0.12, z] }, 'z', 16).cyl(y, 0.06, 0.06, 0.08, { p: [0.36, 0.12, z] }, 'z', 10); }
  bolts(s, steel, [[-0.4, 0.05, 0.29], [-0.4, 0.05, -0.29]], 0.03, 'y'); s.box(['rubber', '#1b1b1e'], 0.08, 0.1, 0.62, { p: [-0.4, 0.05, 0] });
  return s.build();
};
const generator: PropDef = {
  id: 'generator', name: 'Neighbour Annoyer 3000', value: 220, hp: 90, material: 'metal', mass: 70, burns: true, model: genModel,
  colliders: [{ k: 'box', half: [0.47, 0.34, 0.33], p: [0, 0.34, 0] }], explosive: { style: 'fuel', radius: 4.5, damage: 130, force: 9 }, shatter: { colors: [0xffc414, 0x26282c, 0x8d9298], count: 12 }, bursts: [['sparks', 25]],
  onHit(p, h, w) { if (h.source === 'bullet') { w.fx.burst(h.point, 'sparks', 9, 1, h.normal); w.audio.play('zap', { pos: h.point, gain: 0.5, pitch: rand(0.9, 1.4) }); p.state.hurt = true; } },
  onUpdate(p, dt, w) { if (every(p, 's', p.state.hurt ? 0.12 : 0.55, dt)) w.fx.smoke(world(p, -0.56, 0.4, -0.2), v3(rand(-0.3, 0.1), 0.8, rand(-0.1, 0.1)), p.state.hurt ? 0.34 : 0.13, p.state.hurt ? 0x1e1c1b : 0x8a8a8a, 1); },
  onDestroy(p, _h, w) {
    w.fx.explosion(p.center, 'electric', 2.2);
    toss(p, w, 'gen', genModel, { up: 9, out: 2, burnt: true, burning: true, trail: 'smoke', life: 9, mass: 40 });
    toss(p, w, 'gen-tank', () => sc().rbox(['paint', '#ffc414'], 0.72, 0.17, 0.5, 0.06, { p: [0, 0.56, 0] }).build(), { up: 14, out: 3, trail: 'fire', life: 6, mass: 8 });
  },
};
export const STATION: PropDef[] = [gasPump, fuelTruck, gasSign, generator];
