import type { Prop, PropDef, WorldApi } from '../core/types';
import type { Sculpt, Surf } from '../core/sculpt';
import * as THREE from 'three';
import { rand } from '../core/math';
import { boom, brag, fling, hull, puff, sc, smoulder, strut, toss, v3, world } from './boom/kit';
import { CARS } from './boom/cars';
import { City, city } from './city-art';
import { stages } from './smash/util';

type P2 = readonly [number, number];
const YEL: Surf = ['paint', '#f7b512'], BLK: Surf = ['matte', '#15161a'], CHR: Surf = ['chrome', '#dfe4e8'], RUB: Surf = ['rubber', '#1b1b1e'], GLS: Surf = ['glass', '#5d93b8'], DARK: Surf = ['polymer', '#22252c'], LAMP: Surf = ['glow', '#fff1c8'], RED: Surf = ['glow', '#e8261a'];
/** A hundred triangles of wheel. Round enough from standing height. */
export function tyre(s: Sculpt, x: number, y: number, z: number, r: number, w: number, out: number, rim: Surf = CHR) { s.cyl(RUB, r, r, w, { p: [x, y, z] }, 'x', 14).cyl(rim, r * 0.56, r * 0.62, 0.05, { p: [x + out * w * 0.5, y, z] }, 'x', 10).cyl(BLK, r * 0.18, r * 0.2, 0.06, { p: [x + out * (w * 0.5 + 0.02), y, z] }, 'x', 6); }
const arch = (z: number, y: number, R: number, sill: number): P2[] => [[z - R, sill], ...[...Array(7)].map((_, i): P2 => { const a = Math.PI - (i / 6) * Math.PI; return [z + Math.cos(a) * R, y + Math.sin(a) * R]; }), [z + R, sill]];

// ───────────────────────── taxi ─────────────────────────
/** An old fat checker cab. Shares its insides, and its manner of exploding, with the sedan. */
function taxi() {
  const s = city(), W = 1.86;
  hull(s, YEL, [[-2.26, 0.27], ...arch(-1.38, 0.34, 0.42, 0.24), ...arch(1.45, 0.34, 0.42, 0.24), [2.26, 0.27], [2.34, 0.5], [2.3, 0.78], [2.05, 0.94], [1.1, 1.0], [-1.72, 1.02], [-2.2, 0.98], [-2.34, 0.78], [-2.32, 0.42]], W, 0.05, (v) => { const k = Math.abs(v.z) / 2.35; v.x *= 1 - 0.09 * k ** 4 - Math.max(0, v.y - 0.7) * 0.1; });
  const roof = (v: THREE.Vector3) => { v.x *= 1 - Math.max(0, v.y - 0.98) * 0.42; };
  hull(s, GLS, [[0.98, 0.98], [0.42, 1.5], [-1.2, 1.5], [-1.74, 1.0]], W * 0.88, 0, roof); hull(s, YEL, [[0.48, 1.47], [0.3, 1.56], [-1.1, 1.56], [-1.26, 1.47]], W * 0.9, 0.012, roof);
  for (const k of [1, -1]) {
    strut(s, YEL, [k * 0.8, 0.98, 0.96], [k * 0.64, 1.5, 0.42], 0.07); strut(s, YEL, [k * 0.8, 1, -1.72], [k * 0.64, 1.5, -1.2], 0.07, 0.16); strut(s, YEL, [k * 0.81, 0.98, -0.34], [k * 0.65, 1.5, -0.36], 0.06, 0.1);
    s.box(BLK, 0.02, 0.62, 0.02, { p: [k * 0.915, 0.62, 0.86] }).box(BLK, 0.02, 0.62, 0.02, { p: [k * 0.915, 0.62, -0.34] }).box(CHR, 0.04, 0.03, 0.16, { p: [k * 0.92, 0.88, -0.16] }).box(CHR, 0.04, 0.03, 0.16, { p: [k * 0.92, 0.88, -1.1] }).box(CHR, 0.03, 0.05, 1.5, { p: [k * 0.93, 0.32, 0.03] }).box(YEL, 0.18, 0.12, 0.1, { p: [k * 0.99, 1.06, 0.7] });
    s.pic('checks', 2.4, 0.2, { p: [k * 0.937, 0.7, -0.03], r: [0, (k * Math.PI) / 2, 0] }); for (const z of [1.45, -1.38]) tyre(s, k * 0.8, 0.34, z, 0.34, 0.22, k);
    s.cyl(LAMP, 0.11, 0.12, 0.06, { p: [k * 0.68, 0.7, 2.3] }, 'z', 10).box(RED, 0.2, 0.16, 0.05, { p: [k * 0.7, 0.74, -2.31] }).box(['glow', '#ff9a2a'], 0.12, 0.05, 0.05, { p: [k * 0.68, 0.5, 2.3] });
  }
  s.box(BLK, W - 0.5, 0.42, 3.6, { p: [0, 0.5, 0] }).box(['matte', '#3a2c26'], 1.3, 0.5, 0.18, { p: [0, 1.05, -0.32] }).box(['matte', '#3a2c26'], 1.3, 0.5, 0.18, { p: [0, 1.05, -1.3] });
  s.box(CHR, 1.8, 0.15, 0.14, { p: [0, 0.38, 2.36] }).box(CHR, 1.8, 0.15, 0.14, { p: [0, 0.38, -2.36] }).box(BLK, 0.92, 0.22, 0.04, { p: [0, 0.68, 2.31] }); for (const y of [0.61, 0.68, 0.75]) s.box(CHR, 0.92, 0.02, 0.03, { p: [0, y, 2.335] });
  s.box(BLK, 0.7, 0.04, 0.34, { p: [0, 1.58, -0.36] }).box(['paint', '#fff2c4'], 0.66, 0.2, 0.22, { p: [0, 1.7, -0.36] }).both('cab', 0.62, 0.16, 0, 1.7, -0.36, 0.114, true).pic('plate', 0.4, 0.13, { p: [0, 0.56, -2.345], r: [0, Math.PI, 0] });
  return s.build();
}
const SEDAN = CARS.find((c) => c.id === 'car_sedan')!;
export const TAXI: PropDef = { ...SEDAN, id: 'taxi', name: 'Off Duty', value: 700, variants: 1, model: taxi };

// ───────────────────────── bus ─────────────────────────
const BLU: Surf = ['paint', '#1f6fc4'], CRM: Surf = ['paint', '#efe8d6'], SEAT: Surf = ['matte', '#d0672a'], L = 10.4, BW = 2.46;
const win = (s: Sculpt, m: Surf) => { for (const k of [1, -1]) for (let i = 0; i < 6; i++) if (k < 0 || (i !== 0 && i !== 3)) s.box(m, 0.03, 0.92, 1.36, { p: [k * 1.2, 1.98, 3.86 - i * 1.55] }); s.box(m, 2.14, 1.25, 0.03, { p: [0, 1.86, L / 2 - 0.02] }).box(m, 1.7, 0.7, 0.03, { p: [0, 2.05, -L / 2 + 0.02] }); };
/** `whole`: windows and wheels in. Otherwise the shell that is left when they are not. */
function busShell(s: City, whole: boolean) {
  s.box(CRM, BW, 0.78, L, { p: [0, 0.98, 0] }).box(BLU, BW + 0.02, 0.36, L + 0.02, { p: [0, 0.6, 0] }).box(BLU, BW + 0.02, 0.1, L + 0.02, { p: [0, 1.42, 0] }).rbox(CRM, BW, 0.42, L, 0.16, { p: [0, 2.66, 0] }, 1).box(BLU, BW + 0.01, 0.12, L - 0.3, { p: [0, 2.5, 0] });
  for (const k of [1, -1]) for (let i = 0; i <= 6; i++) s.box(CRM, 0.07, 1.06, i === 0 || i === 6 ? 0.36 : 0.17, { p: [k * (BW / 2 - 0.035), 1.96, i === 0 ? L / 2 - 0.18 : i === 6 ? -L / 2 + 0.3 : 4.64 - i * 1.55] });
  s.box(CRM, BW, 1.06, 0.06, { p: [0, 1.96, -L / 2 + 0.06], s: [1, 0.3, 1] }).box(BLK, BW - 0.2, 0.06, L - 0.2, { p: [0, 0.9, 0] }); for (let i = 0; i < 6; i++) for (const k of [1, -1]) s.box(SEAT, 0.8, 0.62, 0.12, { p: [k * 0.72, 1.58, 3.2 - i * 1.4] });
  for (const z of [3.1, -3]) for (const k of [1, -1]) { s.box(BLK, 0.06, 0.62, 1.24, { p: [k * 1.215, 0.6, z] }); if (whole) tyre(s, k * 1.1, 0.5, z, 0.5, 0.28, k, ['steel', '#9aa2a8']); }
  if (!whole) return; s.pic('dest', 1.7, 0.28, { p: [0, 2.66, L / 2 + 0.012] }, true).pic('dest', 1.7, 0.28, { p: [0, 2.66, -L / 2 - 0.012], r: [0, Math.PI, 0] }, true);
  for (const k of [1, -1]) s.pic('busad', 5.4, 0.66, { p: [k * (BW / 2 + 0.014), 1.04, -0.2], r: [0, (k * Math.PI) / 2, 0] }).box(LAMP, 0.3, 0.2, 0.05, { p: [k * 0.92, 0.94, L / 2 + 0.01] }).box(RED, 0.2, 0.34, 0.05, { p: [k * 1.02, 1.1, -L / 2 - 0.01] }).pipe(BLK, [[k * 1.15, 2.4, 5.1], [k * 1.42, 2.3, 5.4], [k * 1.42, 2.05, 5.4]], 0.025, 5, 4).box(BLK, 0.2, 0.4, 0.07, { p: [k * 1.42, 1.94, 5.4] });
  for (const i of [0, 3]) { const z = 3.86 - i * 1.55; s.box(['ceramic', '#2c4354'], 0.04, 1.9, 1.2, { p: [1.225, 1.44, z] }).box(BLK, 0.05, 1.9, 0.05, { p: [1.235, 1.44, z] }).box(CHR, 0.05, 0.5, 0.04, { p: [1.26, 1.3, z + 0.12] }); }
  s.box(BLK, BW + 0.04, 0.2, 0.16, { p: [0, 0.5, L / 2 + 0.05] }).box(BLK, BW + 0.04, 0.2, 0.16, { p: [0, 0.5, -L / 2 - 0.05] }).box(DARK, 1.5, 0.3, 2.4, { p: [0, 3, -2.6] }).box(DARK, 1.1, 0.16, 1.1, { p: [0, 2.93, 1.8] }).pic('busback', 1.1, 0.62, { p: [0, 1.16, -L / 2 - 0.014], r: [0, Math.PI, 0] }).box(BLK, 1.5, 0.16, 0.04, { p: [0, 0.98, L / 2 + 0.01] });
}
const bus = () => { const s = city(); busShell(s, true); const p = city('panes'); win(p, ['ceramic', '#3d5b70']); const g = p.build(); g.name = 'panes'; return s.add(g).build(); };
const rain = (p: Prop, w: WorldApi, n: string, at: [number, number, number], size: [number, number, number], from?: THREE.Vector3) => { const o = p.object?.getObjectByName(n); if (!o?.visible) return; o.visible = false; w.fx.shatter({ center: world(p, ...at), size: v3(...size), quat: p.quat.clone(), material: 'glass', colors: [0x9fd0e8, 0x5d8aa4, 0xdff4fc], count: 60, from, power: 1.2 }); w.audio.play('glass_rain', { pos: p.center }); w.audio.play('break_glass', { pos: p.center, pitch: 0.8 }); };
const BUS: PropDef = {
  id: 'city_bus', name: 'Number 13 Bus', value: 2600, hp: 1500, material: 'metal', mass: 9000, fixed: true, burns: true, model: bus, explosive: { style: 'fuel', radius: 9, damage: 500, force: 16 },
  colliders: [{ k: 'box', half: [1.23, 1.24, 5.2], p: [0, 1.66, 0] }, { k: 'box', half: [1.1, 0.25, 4.9], p: [0, 0.25, 0] }],
  onHit(p, h, w) { stages(p, h, [0.92, 0.6, 0.3], (i) => { if (!i) rain(p, w, 'panes', [0, 1.98, 0], [2.4, 0.9, 9.6], h.point); else { puff(w, world(p, rand(-0.8, 0.8), i > 1 ? 2.8 : 1, i > 1 ? -2.6 : 4), 2, 'fuel'); if (i === 1) toss(p, w, 'bus-door', () => sc().box(BLU, 0.06, 1.9, 1.2, { p: [1.3, 1.44, 3.86] }).box(['ceramic', '#2c4354'], 0.08, 1.2, 0.9, { p: [1.3, 1.6, 3.86] }).build(), { out: 7, up: 4, mass: 40 }); } }); },
  onDestroy(p, _h, w) {
    rain(p, w, 'panes', [0, 1.98, 0], [2.4, 0.9, 9.6]); const at = (z: number, y = 1.4) => world(p, 0, y, z); boom(w, at(0), 9, 500, 16); w.after(0.16, () => boom(w, at(3.6), 5, 200, 10)); w.after(0.34, () => boom(w, at(-3.6), 6, 260, 12)); w.slowmo(0.5, 0.35); w.audio.play('break_metal', { pos: p.center, gain: 1.3, pitch: 0.5 });
    toss(p, w, 'bus-husk', () => { const s = city(); busShell(s, false); return s.build(); }, { vel: v3(rand(-1, 1), 6.5, rand(-1, 1)), spinV: v3(rand(-0.5, 0.5), rand(-0.6, 0.6), rand(0.6, 1.1) * (Math.random() < 0.5 ? -1 : 1)), burnt: true, burning: true, life: 16, mass: 3000 });
    for (const z of [3.1, -3]) for (const x of [1.1, -1.1]) toss(p, w, 'bus-wheel', () => { const s = sc(); tyre(s, 0, 0, 0, 0.5, 0.28, 1); return s.build(); }, { at: [x, 0.5, z], out: 6, up: 7, mass: 60, trail: 'fire' });
    toss(p, w, 'bus-ac', () => sc().box(DARK, 1.5, 0.3, 2.4, { p: [0, 3, -2.6] }).build(), { up: 14, out: 2, mass: 80, trail: 'smoke' }); smoulder(w, p.center, 7, 1.6); brag(w, p.center, 'END OF THE LINE', 400); return true;
  },
};

// ───────────────────────── taco truck ─────────────────────────
const ORG: Surf = ['paint', '#e8622a'], TEAL: Surf = ['paint', '#1f9c94'], SHELL: Surf = ['matte', '#e0a63a'];
export const bigTaco = () => { const s = sc(), half = (z: number, r: number) => s.geo(SHELL, new THREE.CylinderGeometry(0.95, 0.95, 0.09, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), { p: [0, 0.05, z], r: [r, 0, 0] }); half(0.24, 0.26); half(-0.24, -0.26); for (let i = 0; i < 13; i++) { const a = 0.18 + (i / 12) * 2.78, c = (['#4fae3a', '#d8281e', '#ffd84a', '#6b3a1e'] as const)[i % 4]!; s.ico(['matte', c], 0.2, 0, { p: [Math.cos(a) * 0.8, 0.1 + Math.sin(a) * 0.86, (i % 3 - 1) * 0.12], r: [i, i * 2, 0] }); } return s.build(); };
function truck() {
  const s = city();
  s.box(ORG, 2.2, 1.9, 4, { p: [0, 1.62, -0.7] }).box(TEAL, 2.22, 0.34, 4.02, { p: [0, 0.82, -0.7] }).box(CRM, 2.26, 0.1, 4.06, { p: [0, 2.6, -0.7] }); hull(s, ORG, [[1.2, 0.56], [2.72, 0.56], [2.76, 1.05], [2.5, 1.28], [1.95, 2.24], [1.2, 2.3]], 2.06, 0.04); s.box(['ceramic', '#33505f'], 1.8, 0.92, 0.04, { p: [0, 1.76, 2.26], r: [-0.52, 0, 0] });
  for (const k of [1, -1]) { s.box(['ceramic', '#33505f'], 0.03, 0.62, 0.72, { p: [k * 1.035, 1.76, 1.68] }).box(LAMP, 0.3, 0.2, 0.05, { p: [k * 0.76, 0.92, 2.76] }).box(RED, 0.16, 0.3, 0.05, { p: [k * 0.96, 1, -2.71] }); for (const z of [1.86, -1.7]) tyre(s, k * 0.95, 0.42, z, 0.42, 0.26, k); }
  s.box(CHR, 2.1, 0.2, 0.14, { p: [0, 0.52, 2.8] }).box(BLK, 1, 0.26, 0.04, { p: [0, 0.92, 2.75] }).box(BLK, 1.9, 0.3, 4.9, { p: [0, 0.5, 0] });
  // serving hatch, on the right
  s.box(['matte', '#241a16'], 0.06, 0.92, 2.2, { p: [1.09, 1.98, -0.5] }).box(['glow', '#ffcf7a'], 0.02, 0.06, 1.9, { p: [1.13, 2.36, -0.5] }).box(CHR, 0.42, 0.05, 2.3, { p: [1.3, 1.5, -0.5] }); for (let i = 0; i < 8; i++) s.box(i % 2 ? CRM : TEAL, 1.0, 0.04, 0.29, { p: [1.56, 2.66, -1.52 + i * 0.29], r: [0, 0, 0.24] }); for (const [i, c] of ['#d8281e', '#ffd21f', '#3f8f3a'].entries()) s.cyl(['paint', c], 0.02, 0.05, 0.24, { p: [1.36, 1.64, -1.2 + i * 0.14] }, 'y', 7);
  s.pic('menu', 0.66, 0.92, { p: [1.105, 1.96, -2.12], r: [0, Math.PI / 2, 0] }).pic('taco', 3.3, 0.93, { p: [-1.105, 1.86, -0.7], r: [0, -Math.PI / 2, 0] }).pic('taco', 1.9, 0.54, { p: [0, 1.96, -2.705], r: [0, Math.PI, 0] }).cyl(CHR, 0.12, 0.12, 0.4, { p: [-0.6, 2.8, -2.2] }, 'y', 8);
  const t = bigTaco(); t.name = 'taco'; t.position.set(0, 2.66, -0.7); t.rotation.y = Math.PI / 2; t.scale.setScalar(1.15); return s.add(t).build();
}
const TRUCK: PropDef = {
  id: 'food_truck', name: 'Taco Truck', value: 1800, hp: 700, material: 'metal', mass: 3200, fixed: true, burns: true, model: truck, explosive: { style: 'propane', radius: 7, damage: 420, force: 13 },
  colliders: [{ k: 'box', half: [1.12, 1.06, 2.02], p: [0, 1.6, -0.7] }, { k: 'box', half: [1.03, 0.86, 0.78], p: [0, 1.4, 1.95] }, { k: 'box', half: [0.95, 0.27, 2.5], p: [0, 0.27, 0] }, { k: 'box', half: [0.4, 0.55, 1.05], p: [0, 3.2, -0.7] }],
  onHit(p, h, w) { stages(p, h, [0.75, 0.4], (i) => { const c = world(p, 1.3, 1.9, -0.5); if (!i) { w.fx.burst(c, 'juice', 30, 1.4); w.audio.play('ding', { pos: c }); brag(w, c, 'ORDER UP', 40); } else { w.fx.jet(world(p, 0, 1.2, -2.7), v3(0, 0, -1).applyQuaternion(p.quat), 'gas', 2.5); w.audio.play('hiss', { pos: c }); } }); },
  onDestroy(p, _h, w) {
    const c = p.center.clone(); boom(w, c, 7, 420, 13, 'propane'); w.after(0.2, () => puff(w, c.clone().setY(c.y + 1), 3, 'fuel')); w.audio.play('break_metal', { pos: c, gain: 1.2, pitch: 0.65 }); for (const k of ['juice', 'popcorn', 'paper'] as const) w.fx.burst(c.clone().setY(c.y + 1), k, 40, 2.2);
    fling(w, 'big-taco', bigTaco, world(p, 0, 2.8, -0.7), v3(rand(-3, 3), 13, rand(-3, 3)), { spin: 4, life: 12, mass: 60, yaw: rand(6) });
    toss(p, w, 'truck-box', () => sc().box(ORG, 2.2, 0.12, 4, { p: [0, 0.8, -0.7] }).box(ORG, 0.1, 1.7, 4, { p: [-1.05, 1.6, -0.7] }).box(ORG, 2.2, 1.7, 0.1, { p: [0, 1.6, -2.65] }).box(ORG, 2.06, 1.3, 1.4, { p: [0, 1.2, 1.9] }).build(), { vel: v3(rand(-1, 1), 6, rand(-1, 1)), spin: 1.4, burnt: true, burning: true, life: 14, mass: 900 });
    toss(p, w, 'truck-roof', () => sc().box(CRM, 2.26, 0.08, 4.06, { p: [0, 2.6, -0.7] }).build(), { up: 14, out: 2, spin: 5, mass: 90 }); for (const z of [1.86, -1.7]) toss(p, w, 'truck-wheel', () => { const s = sc(); tyre(s, 0, 0, 0, 0.42, 0.26, 1); return s.build(); }, { at: [0.95, 0.42, z], out: 6, mass: 30, trail: 'fire' });
    smoulder(w, c, 5, 1.2); brag(w, c, 'EXTRA HOT', 250); return true;
  },
};
export const CITY_CARS: PropDef[] = [TAXI, BUS, TRUCK];
/** Marks a parked car's alarm as wanting to go off without anybody having touched it. */
export function setOff(p: Prop, w: WorldApi, quiet = false) { if (!p.alive || !p.object) return; if (!quiet) w.audio.play('car_alarm', { pos: p.center, gain: 0.8, pitch: rand(0.9, 1.1) }); for (let i = 0; i < 12; i++) w.after(i * 0.4, () => { if (p.alive) w.fx.light(world(p, 0, 1.2, i % 2 ? 2.6 : -2.6), 0xffa020, 6, 6, 0.2); }); }

