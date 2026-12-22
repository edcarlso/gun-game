import type * as THREE from 'three';
import type { Prop, PropDef, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { allow, brag, every, fling, puff, sc, strut, toss, v3, world } from '../boom/kit';
import { compact } from '../boom/compact';
import { bang, BEACON, BLACK, brace, BULB, burnJet, counting, DARK, lit, RED, spill, STEEL, YEL } from './refinery-kit';
import { PLANT } from './refinery-plant';
import { TANKS } from './refinery-tanks';
import { TOWERS } from './refinery-towers';

// ───────────────────────── control desk ─────────────────────────
const LAMPS: Surf[] = [['glow', '#ff2e1a'], ['glow', '#ff2e1a'], ['glow', '#ffb21a'], ['glow', '#ff2e1a'], ['glow', '#4dff7a']];
const deskModel = () => {
  const s = sc(), C: Surf = ['paint', '#d8d2be'], T: Surf = ['paint', '#3f7f78']; s.box(T, 2.8, 0.75, 0.8, { p: [0, 0.38, 0] }).box(DARK, 2.84, 0.08, 0.84, { p: [0, 0.04, 0] }).box(C, 2.9, 0.07, 0.75, { p: [0, 0.86, 0.12], r: [0.28, 0, 0] }).box(C, 2.9, 0.85, 0.3, { p: [0, 1.25, -0.35], r: [-0.16, 0, 0] });
  for (let i = 0; i < 44; i++) { const x = -1.32 + (i % 11) * 0.165, r = Math.floor(i / 11), z = 0.36 - r * 0.13; s.cyl(LAMPS[(i * 7 + r) % 5]!, 0.04, 0.045, 0.05, { p: [x, 0.92 - (z - 0.12) * 0.288, z], r: [0.28, 0, 0] }, 'y', 7); }
  s.box(YEL, 0.62, 0.03, 0.56, { p: [0.9, 0.9, 0.12], r: [0.28, 0, 0] }).cyl(DARK, 0.2, 0.22, 0.06, { p: [0.9, 0.94, 0.12], r: [0.28, 0, 0] }, 'y', 14).cyl(['glow', '#ff2412'], 0.16, 0.17, 0.12, { p: [0.9, 1.0, 0.14], r: [0.28, 0, 0] }, 'y', 16); // the one
  const scr = (t: string, x: number, fg: string) => s.sign(t, 0.62, 0.46, { bg: '#06140e', fg, font: '700 {}px "Courier New",monospace' }, { p: [x, 1.3, -0.17], r: [-0.16, 0, 0] }, true); scr('PRESSURE\nYES', -1.02, '#5dff9a'); scr('TEMP\nAMBITIOUS', -0.34, '#ffc21a'); scr('LEAKS\n1..2..9', 0.34, '#5dff9a'); scr('LUNCH\n12:30', 1.02, '#8fd8ff');
  for (const x of [-1.2, 1.2]) s.cyl(DARK, 0.04, 0.04, 0.25, { p: [x, 1.8, -0.42] }, 'y', 6).cyl(BEACON, 0.09, 0.09, 0.14, { p: [x, 1.98, -0.42] }, 'y', 10);
  return s.sign('DO NOT PRESS THE RED ONES', 2.3, 0.3, { bg: '#ffc21a', fg: '#17120f', border: '#17120f' }, { p: [0, 0.5, 0.405] }).sign('WET PAINT', 0.9, 0.3, { bg: '#fff', fg: '#17120f' }, { p: [0, 0.9, -0.52], r: [0, Math.PI, 0] }).build();
};
/** Any hit counts as pressing something. */
function press(p: Prop, w: WorldApi) {
  if (!allow(w, 'rf-btn', 1, 0.45)) return; w.audio.play('ding', { pos: p.center, pitch: rand(0.7, 1.5) });
  const l = w.near(p.center, 42).filter((q) => q.def.id === 'pipe_rack' || q.def.id === 'valve_station' || q.def.id === 'flare_stack' || q.def.id === 'pumpjack'), q = l[Math.floor(rand(l.length))]; if (!q) return;
  if (q.def.id === 'flare_stack') q.state.rage = 4; else if (q.def.id === 'pumpjack') q.state.v = 14; else burnJet(w, q.center.clone(), v3(rand(-1, 1), 0.7, rand(-1, 1)), 2.5, 0.8);
}
const desk: PropDef = {
  id: 'control_desk', name: 'Panel Of Regrets', value: 1200, hp: 200, material: 'electronics', mass: 500, model: deskModel, sound: 'break_electronics',
  colliders: [{ k: 'box', half: [1.42, 0.42, 0.42], p: [0, 0.42, 0] }, { k: 'box', half: [1.42, 0.42, 0.18], p: [0, 1.25, -0.35] }],
  onHit(p, h, w) { if (h.source === 'bullet') { w.fx.burst(h.point, 'sparks', 12, 1.2, h.normal); press(p, w); } },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); bang(w, c, 3.6, 70, 8, 'electric'); w.audio.play('break_electronics', { pos: c, gain: 1.2 }); w.fx.burst(c, 'sparks', 40, 2); for (let i = 0; i < 3; i++) w.after(0.25 + i * 0.7, () => w.audio.play('airhorn', { pos: c, gain: 0.8, pitch: 0.7 }));
    toss(p, w, 'rf-desk', deskModel, { up: 7, out: 2, spin: 4, burnt: true, burning: true, life: 9, mass: 120 }); for (let i = 0; i < 6; i++) toss(p, w, 'rf-knob', () => sc().cyl(['glow', '#ff2412'], 0.09, 0.1, 0.08, { p: [0, 0.9, 0] }, 'y', 10).build(), { up: 9, out: 6, spin: 14, life: 6, mass: 1 });
    // every alarm at once: the whole plant loses its temper
    let n = 0; for (const q of w.near(c, 90)) { if (q.def.id === 'flare_stack') q.state.rage = 7; else if (q.def.id === 'pumpjack') q.state.v = 16; else if (q.def.id === 'pipe_rack' && n < 5) { const at = q.center.clone(); w.after(0.4 + n++ * 0.3, () => burnJet(w, at, v3(rand(-1, 1), 0.8, rand(-1, 1)), 3, 0.9)); } }
    w.after(0.5, () => brag(w, c, 'WRONG BUTTON', 800)); return true;
  },
};

// ───────────────────────── chemical tote ─────────────────────────
const GOO: Surf[] = [['glow', '#58d818'], ['glow', '#e03fb8']], HEX = [0x7fe81e, 0xff4fc8];
const toteModel = (v: number) => {
  const s = sc(), g = GOO[v]!, b: Surf = ['steel', '#c3c9cf']; for (const x of [-0.5, 0, 0.5]) s.box(BLACK, 0.12, 0.12, 0.98, { p: [x, 0.06, 0] }); s.box(DARK, 1.16, 0.04, 0.98, { p: [0, 0.14, 0] }).box(g, 1.06, 0.72, 0.88, { p: [0, 0.52, 0] }).box(['polymer', '#e8ecdf'], 1.02, 0.2, 0.84, { p: [0, 0.96, 0] }).cyl(BLACK, 0.12, 0.12, 0.07, { p: [0, 1.08, 0] }, 'y', 8);
  for (const y of [0.3, 0.62, 0.94]) { for (const z of [-0.47, 0.47]) s.box(b, 1.16, 0.028, 0.028, { p: [0, y, z] }); for (const x of [-0.57, 0.57]) s.box(b, 0.028, 0.028, 0.96, { p: [x, y, 0] }); } for (let i = 0; i < 5; i++) { const t = i / 4 - 0.5; for (const k of [-1, 1]) { s.box(b, 0.028, 0.92, 0.028, { p: [t * 1.14, 0.62, k * 0.475] }); s.box(b, 0.028, 0.92, 0.028, { p: [k * 0.575, 0.62, t * 0.94] }); } }
  for (const x of [-0.4, 0.4]) s.box(b, 0.05, 0.03, 0.98, { p: [x, 1.09, 0] }); s.cyl(RED, 0.05, 0.05, 0.12, { p: [-0.3, 0.24, 0.48] }, 'z', 8);
  for (const k of [1, -1]) s.sign(v ? 'NOT\nPUNCH' : 'NOT\nLIME', 0.5, 0.36, { bg: '#f6f5ef', fg: '#17120f', border: v ? '#d0309a' : '#4aa312' }, { p: [0.14, 0.64, k * 0.495], r: [0, k > 0 ? 0 : Math.PI, 0] }); return s.build();
};
const tote: PropDef = {
  id: 'chem_tote', name: 'Forbidden Limeade', value: 130, hp: 45, material: 'plastic', mass: 320, instanced: true, variants: 2, model: toteModel, colliders: [{ k: 'box', half: [0.58, 0.55, 0.49], p: [0, 0.55, 0] }], sound: 'splash',
  onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) { w.fx.burst(h.point, 'soda', 8, 1, h.normal); w.fx.smoke(h.point, h.normal, 0.4, HEX[p.variant], 1); } },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), v = p.variant; bang(w, c, 3.2, 60, 8, 'toxic'); w.fx.shatter({ center: c, size: p.size, material: 'plastic', colors: [HEX[v]!, 0xe8ecdf, 0xc3c9cf], count: 9, power: 1.2 });
    if (allow(w, 'rf-goo', 6, 1.5)) for (let i = 0; i < 6; i++) w.after(0.12 + i * 0.16, () => w.fx.smoke(v3(c.x + rand(-1.4, 1.4), 0.4, c.z + rand(-1.4, 1.4)), v3(rand(-0.5, 0.5), 0.9, rand(-0.5, 0.5)), 1.6, HEX[v], 2.4));
    if (allow(w, 'rf-cage', 3, 0.6)) toss(p, w, 'rf-cage', () => { const s = sc(), b: Surf = ['steel', '#c3c9cf']; for (const y of [0.3, 0.94]) for (const z of [-0.47, 0.47]) s.box(b, 1.16, 0.03, 0.03, { p: [0, y, z] }); for (const x of [-0.57, 0, 0.57]) for (const z of [-0.47, 0.47]) s.box(b, 0.03, 0.92, 0.03, { p: [x, 0.62, z] }); return s.build(); }, { up: 8, out: 4, spin: 8, trail: 'smoke', life: 6, mass: 20 }); return true;
  },
};

// ───────────────────────── forklift ─────────────────────────
const liftModel = () => {
  const s = sc(), O: Surf = ['paint', '#ff8a1a']; s.rbox(O, 1.05, 0.6, 1.5, 0.08, { p: [0, 0.6, -0.15] }, 1).rbox(O, 1.05, 0.55, 0.5, 0.12, { p: [0, 0.95, -0.8] }, 1).box(DARK, 0.95, 0.2, 1.7, { p: [0, 0.32, -0.1] }).rbox(BLACK, 0.5, 0.12, 0.5, 0.05, { p: [0, 0.98, -0.2] }, 1).rbox(BLACK, 0.5, 0.5, 0.12, 0.05, { p: [0, 1.25, -0.46], r: [-0.12, 0, 0] }, 1);
  for (const x of [-0.46, 0.46]) { strut(s, DARK, [x, 0.9, 0.45], [x, 2.1, 0.2], 0.06); strut(s, DARK, [x, 1.1, -0.85], [x, 2.1, -0.65], 0.06); } s.box(DARK, 1, 0.06, 0.95, { p: [0, 2.12, -0.22] }).cyl(BEACON, 0.07, 0.09, 0.13, { p: [0.3, 2.21, -0.4] }, 'y', 10);
  for (const x of [-0.3, 0.3]) s.box(DARK, 0.09, 2.2, 0.14, { p: [x, 1.2, 0.72] }).box(STEEL, 0.12, 0.05, 1.1, { p: [x, 0.13, 1.35] }).box(STEEL, 0.12, 0.6, 0.06, { p: [x, 0.42, 0.83] }); s.box(DARK, 0.8, 0.08, 0.1, { p: [0, 2.28, 0.72] }).box(DARK, 0.8, 0.08, 0.08, { p: [0, 0.55, 0.83] }).box(DARK, 0.8, 0.08, 0.08, { p: [0, 1.05, 0.83] });
  s.torus(BLACK, 0.14, 0.02, { p: [0, 1.16, 0.28], r: [0.9, 0, 0] }, 6.283, 12).cyl(DARK, 0.025, 0.025, 0.4, { p: [0, 1.02, 0.36], r: [-0.6, 0, 0] }, 'y', 6).capsule(['paint', '#f3f1ea'], 0.17, 0.5, { p: [0, 1.4, -0.85] }, 'x').box(YEL, 0.05, 0.36, 0.36, { p: [0.12, 1.4, -0.85] });
  for (const k of [-1, 1]) { for (const [z, r] of [[0.45, 0.32], [-0.75, 0.26]] as const) s.cyl(BLACK, r, r, 0.22, { p: [k * 0.45, r, z] }, 'x', 14).cyl(YEL, r * 0.6, r * 0.6, 0.24, { p: [k * 0.45, r, z] }, 'x', 10).cyl(DARK, r * 0.25, r * 0.25, 0.27, { p: [k * 0.45, r, z] }, 'x', 6); s.cyl(BULB, 0.07, 0.07, 0.04, { p: [k * 0.4, 1.0, 0.62] }, 'z', 8); s.sign('NOT CERTIFIED', 0.9, 0.2, { bg: '#17120f', fg: '#ffc21a' }, { p: [k * 0.53, 0.68, -0.15], r: [0, (k * Math.PI) / 2, 0] }); }
  return s.build();
};
const forklift: PropDef = {
  id: 'forklift', name: 'Uncertified Forklift', value: 750, hp: 300, material: 'metal', mass: 1500, burns: true, model: liftModel,
  colliders: [{ k: 'box', half: [0.52, 0.5, 0.85], p: [0, 0.68, -0.15] }, { k: 'box', half: [0.5, 0.5, 0.45], p: [0, 1.65, -0.35] }, { k: 'box', half: [0.4, 1.1, 0.08], p: [0, 1.15, 0.72] }, { k: 'box', half: [0.4, 0.05, 0.5], p: [0, 0.14, 1.35] }, ...[-0.45, 0.45].flatMap((x) => [{ k: 'cyl', r: 0.26, h: 0.2, p: [x, 0.26, -0.75], axis: 'x' }, { k: 'cyl', r: 0.32, h: 0.2, p: [x, 0.32, 0.45], axis: 'x' }] as const)],
  onHit(p, h, w) { brace(h); if (h.source === 'bullet') w.fx.burst(h.point, 'sparks', 6, 1, h.normal); if (lit(p, h, 2.8)) { w.ignite(p); return true; } },
  onUpdate(p, dt, w) { // nobody is driving. it leaves anyway
    const k = counting(p, dt, w, 2.8); if (k < 0) return; const up = v3(0, 1, 0).applyQuaternion(p.quat).y; if (up > 0.5) { const s = Math.sin(p.state.doom * 3 + p.uid) * 0.7; w.push(p, v3(s, 0.12, 1).applyQuaternion(p.quat).multiplyScalar(p.def.mass * 19 * Math.min(dt, 0.033)), world(p, 0, 0.35, 0.9)); }
    if (every(p, 'b', 0.26, dt)) { w.audio.play('party_horn', { pos: p.center, gain: 0.7, pitch: 1.5 }); w.fx.light(p.center, 0xff7a20, 8, 7, 0.15); } if (every(p, 'f', 0.05, dt)) w.fx.flame(world(p, 0, 1.4, -0.95), v3(rand(-1, 1), 3, -6).applyQuaternion(p.quat), 0.5);
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); bang(w, c, 5, 170, 12, 'propane'); toss(p, w, 'rf-lift', liftModel, { up: 10, out: 2, spin: 5, burnt: true, burning: true, trail: 'fire', life: 11, mass: 500 });
    toss(p, w, 'rf-mast', () => { const s = sc(); for (const x of [-0.3, 0.3]) s.box(DARK, 0.09, 2.2, 0.14, { p: [x, 1.2, 0.72] }).box(STEEL, 0.12, 0.05, 1.1, { p: [x, 0.13, 1.35] }); return s.box(DARK, 0.8, 0.08, 0.1, { p: [0, 2.28, 0.72] }).build(); }, { up: 13, out: 5, spin: 9, trail: 'smoke', life: 8, mass: 80 }); w.after(0.3, () => brag(w, c, 'FORKLIFT CERTIFIED', 400)); return true;
  },
};

// ───────────────────────── cylinder rack ─────────────────────────
const GAS = ['#d3230f', '#2f7fe0', '#2f9d4a', '#ffc21a'], bottle = (s: ReturnType<typeof sc>, x: number, z: number, c: string) => s.lathe(['paint', c], [[0.14, 0.04], [0.14, 1.16], [0.11, 1.28], [0.045, 1.34], [0.045, 1.42]], { p: [x, 0.08, z] }, 8).cyl(['paint', '#f3f1ea'], 0.143, 0.143, 0.16, { p: [x, 1.05, z] }, 'y', 8, true).cyl(['gold', '#d9a441'], 0.035, 0.035, 0.12, { p: [x, 1.54, z] }, 'y', 5).box(DARK, 0.11, 0.03, 0.11, { p: [x, 1.61, z] });
const gasRack: PropDef = {
  id: 'gas_rack', name: 'Tall Boys', value: 340, hp: 70, material: 'metal', mass: 420, instanced: true, colliders: [{ k: 'box', half: [0.66, 0.82, 0.36], p: [0, 0.82, 0] }],
  model: () => { const s = sc(); s.box(DARK, 1.36, 0.08, 0.74, { p: [0, 0.04, 0] }); for (let i = 0; i < 8; i++) bottle(s, -0.48 + (i % 4) * 0.32, i < 4 ? -0.17 : 0.17, GAS[(i * 3) % 4]!); for (const x of [-0.65, 0.65]) for (const z of [-0.34, 0.34]) s.box(YEL, 0.05, 1.5, 0.05, { p: [x, 0.78, z] }); for (const y of [0.55, 1.12]) for (const z of [-0.35, 0.35]) s.box(YEL, 1.34, 0.04, 0.03, { p: [0, y, z] }); return s.sign('THIS WAY UP. AND UP.', 1.2, 0.22, { bg: '#f6f5ef', fg: '#d3230f', border: '#d3230f' }, { p: [0, 0.55, 0.372] }).build(); },
  onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) w.fx.jet(h.point, h.normal, 'gas', 1.2); },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); bang(w, c, 3.6, 80, 9, 'propane'); w.audio.play('break_metal', { pos: c, pitch: 1.1 });
    for (let i = 0; i < 6; i++) { if (!allow(w, 'rf-cyl', 14, 2)) break; const a = i * 1.05 + rand(0.7), col = GAS[i % 4]!; let ob: THREE.Object3D | null = null; const t = rand(0.9, 1.9); // each one leaves on its own schedule
      w.after(i * 0.09, () => { fling(w, `rf-cyl${i % 4}`, () => bottle(sc(), 0, 0, col).build(), c, v3(Math.sin(a) * rand(4, 9), rand(10, 16), Math.cos(a) * rand(4, 9)), { spin: 8, trail: 'fire', life: t + 0.3, mass: 40, onUpdate: (q) => { ob = q; } }); w.audio.play('firework_whistle', { pos: c, gain: 0.6, pitch: rand(0.6, 1.1) }); w.after(t, () => { if (ob) { bang(w, ob.position, 3, 40, 8, 'propane'); ob.visible = false; } }); });
    } return true;
  },
};

// ───────────────────────── tipped drum ─────────────────────────
const CRUDE: Surf = ['ceramic', '#0f0c10'];
const drumOnly = () => sc().cyl(['paint', '#23252b'], 0.285, 0.285, 0.86, { p: [0, 0.3, -0.25] }, 'z', 14).cyl(YEL, 0.29, 0.29, 0.16, { p: [0, 0.3, -0.25] }, 'z', 18, true).cyl(DARK, 0.3, 0.3, 0.03, { p: [0, 0.3, -0.5] }, 'z', 18).cyl(DARK, 0.3, 0.3, 0.03, { p: [0, 0.3, 0] }, 'z', 18).cyl(BLACK, 0.24, 0.24, 0.02, { p: [0, 0.3, 0.18] }, 'z', 16).build();
const spillDrum: PropDef = {
  id: 'crude_puddle_drum', name: "Yesterday's Spill", value: 90, hp: 30, material: 'metal', mass: 60, fixed: true, instanced: true, burns: true, colliders: [{ k: 'cyl', r: 0.29, h: 0.88, p: [0, 0.3, -0.25], axis: 'z' }],
  model: () => { const s = sc(); s.add(drumOnly()); for (const [x, z, r] of [[0, 0.75, 0.62], [0.5, 1.05, 0.38], [-0.48, 0.6, 0.4], [0.1, 1.4, 0.33], [-0.3, 1.2, 0.3]] as const) s.cyl(CRUDE, r, r * 1.03, 0.014, { p: [x, 0.008, z], s: [1, 1, 0.85] }, 'y', 14); return s.cyl(CRUDE, 0.05, 0.12, 0.2, { p: [0, 0.12, 0.24], r: [0.4, 0, 0] }, 'y', 7).build(); },
  onHit(p, h, w) { if (h.source === 'bullet') spill(w, h.point, h.normal, 8); },
  onDestroy(p, _h, w) {
    const at = world(p, 0, 0.1, 0.9); bang(w, world(p, 0, 0.4, 0), 3, 50, 8); toss(p, w, 'rf-drum', drumOnly, { up: 11, out: 3, spin: 9, burnt: true, trail: 'fire', life: 6, mass: 15 });
    if (allow(w, 'rf-puddle', 6, 5)) { const f = w.fx.fire(at, 1.1); w.after(5, () => f.stop()); for (let t = 0.5; t < 4.6; t += 0.8) w.after(t, () => { for (const q of w.near(at, 0.9)) w.damage(q, { damage: 9, source: 'fire', point: at, incendiary: true }); }); } else puff(w, at, 1.4, 'fuel'); return true;
  },
};

/** Things to wreck in the refinery level. Ids: the `refinery` line of VENUE_PROP_IDS in core/catalog.ts. */
export const REFINERY: PropDef[] = [...TANKS, ...TOWERS, ...PLANT, desk, tote, forklift, gasRack, spillDrum].map((d) => ({ ...d, model: (v: number) => compact(d.model(v)) }));
