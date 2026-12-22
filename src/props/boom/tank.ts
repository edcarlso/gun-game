import type { Prop, PropDef, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { clamp, rand } from '../../core/math';
import { bolts, boom, brag, detach, doom, every, hull, popcorn, puff, sc, smoulder, ticking, toss, v3, world } from './kit';

const G: Surf = ['paint', '#5d8a34'], G2: Surf = ['paint', '#426626'], tan: Surf = ['paint', '#d9b765'], dark: Surf = ['gunmetal', '#2b2d31'], black: Surf = ['matte', '#121214'], tread: Surf = ['rubber', '#26262a'];
const WHEELS = [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0], TX = 1.38;

function track(s: Sculpt, k: number) {
  // loop of links round sprocket, idler and road wheels
  const pts: [number, number][] = [], R = 0.36, top = 0.98, zf = 2.75, zr = -2.75, lift = 0.62;
  const seg = (a: [number, number], b: [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.2)); for (let i = 0; i < n; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
  const arcP = (z: number, a: number): [number, number] => [z + Math.sin(a) * R, lift + Math.cos(a) * R];
  seg([2.15, 0.04], [-2.15, 0.04]); seg([-2.15, 0.04], arcP(zr, -2.4)); for (let a = -2.4; a < 0; a += 0.5) pts.push(arcP(zr, a)); seg([zr, top], [zf, top]); for (let a = 0; a < 2.4; a += 0.5) pts.push(arcP(zf, a)); seg(arcP(zf, 2.4), [2.15, 0.04]);
  pts.forEach((p, i) => { const n = pts[(i + 1) % pts.length]!, a = Math.atan2(n[1] - p[1], n[0] - p[0]), l = Math.hypot(n[0] - p[0], n[1] - p[1]); s.box(i % 2 ? tread : dark, 0.52, i % 2 ? 0.07 : 0.1, l * 1.02, { p: [k * TX, (p[1] + n[1]) / 2, (p[0] + n[0]) / 2], r: [-a, 0, 0] }); });
}
function runningGear(s: Sculpt, k: number) {
  for (const z of WHEELS) s.cyl(tread, 0.37, 0.37, 0.36, { p: [k * TX, 0.42, z] }, 'x', 18).cyl(G, 0.27, 0.27, 0.42, { p: [k * TX, 0.42, z] }, 'x', 14).cyl(dark, 0.09, 0.09, 0.48, { p: [k * TX, 0.42, z] }, 'x', 8);
  for (const z of [2.75, -2.75]) { s.cyl(G2, 0.3, 0.3, 0.4, { p: [k * TX, 0.62, z] }, 'x', 12).cyl(dark, 0.12, 0.12, 0.5, { p: [k * TX, 0.62, z] }, 'x', 8); }
}
function hullPart(s: Sculpt) {
  hull(s, G, [[-3.05, 0.65], [-2.7, 0.42], [2.5, 0.42], [3.1, 0.85], [2.95, 1.08], [1.65, 1.42], [-2.9, 1.42], [-3.12, 1.05]], 2.22, 0.04);
  for (const k of [1, -1]) {
    hull(s, G2, [[-3.15, 1.04], [2.9, 1.04], [3.2, 0.78], [3.25, 0.84], [2.98, 1.12], [2.3, 1.36], [-3.05, 1.36], [-3.2, 1.2]], 0.62, 0.02, undefined, { p: [k * 1.4, 0, 0] });
    s.box(tan, 0.02, 0.1, 5.2, { p: [k * 1.715, 1.24, -0.3] });
    for (const z of [-2.3, -1.4, 0.9]) s.rbox(z === 0.9 ? tan : G, 0.44, 0.2, z === 0.9 ? 0.8 : 0.7, 0.03, { p: [k * 1.42, 1.46, z] });
    s.cyl(['glow', '#fff3cf'], 0.1, 0.1, 0.06, { p: [k * 0.82, 1.27, 2.52] }, 'z', 12).cyl(dark, 0.12, 0.12, 0.14, { p: [k * 0.82, 1.27, 2.44] }, 'z', 12);
    s.pipe(dark, [[k * 0.7, 0.8, 3.08], [k * 0.75, 0.75, 3.28], [k * 0.88, 0.72, 3.3], [k * 0.95, 0.75, 3.1]], 0.035, 10, 6);
    s.cyl(dark, 0.13, 0.13, 0.7, { p: [k * 0.72, 1.32, -3.1] }, 'x', 12).cyl(black, 0.1, 0.1, 0.04, { p: [k * 1.08, 1.32, -3.1] }, 'x', 10);
  }
  for (let i = 0; i < 7; i++) s.box(black, 1.5, 0.02, 0.09, { p: [0, 1.43, -1.75 - i * 0.16] });
  s.box(G2, 0.72, 0.06, 0.42, { p: [0.45, 1.35, 1.75], r: [0.25, 0, 0] }).box(black, 0.3, 0.05, 0.03, { p: [0.45, 1.42, 1.96] });
  for (let i = 0; i < 4; i++) s.box(tread, 0.4, 0.09, 0.17, { p: [-0.65 + i * 0.44, 1.0, 2.86 + 0.02], r: [0.95, 0, 0] });
  bolts(s, G2, [[-0.95, 1.43, 1.4], [0.95, 1.43, 1.4], [-0.95, 1.43, -1.4], [0.95, 1.43, -1.4]], 0.05, 'y');
}
/** Origin at the turret ring. */
function turret() {
  const s = sc('turret');
  s.cyl(dark, 0.98, 1.02, 0.12, { p: [0, 0.03, 0] }, 'y', 24);
  hull(s, G, [[-1.45, 0.14], [1.05, 0.1], [1.42, 0.34], [1.05, 0.68], [-0.9, 0.8], [-1.5, 0.66]], 2.2, 0.06, (v) => { v.x *= 1 - Math.max(0, v.z - 0.2) * 0.32 - Math.max(0, v.y - 0.3) * 0.42; });
  s.rbox(G2, 0.78, 0.5, 0.42, 0.08, { p: [0, 0.4, 1.32] }).cyl(G, 0.17, 0.2, 0.5, { p: [0, 0.42, 1.68] }, 'z', 16).cyl(G, 0.105, 0.125, 2.5, { p: [0, 0.42, 3.0] }, 'z', 16).cyl(G2, 0.165, 0.165, 0.5, { p: [0, 0.42, 2.9] }, 'z', 16);
  s.tube(dark, 0.19, 0.09, 0.42, { p: [0, 0.42, 4.4] }, 'z', 16).box(black, 0.4, 0.13, 0.1, { p: [0, 0.42, 4.4] }).cyl(black, 0.09, 0.09, 0.4, { p: [0, 0.42, 4.38] }, 'z', 12);
  for (const z of [3.55, 3.7, 3.85]) s.cyl(['paint', '#fff2d6'], 0.112, 0.112, 0.07, { p: [0, 0.42, z] }, 'z', 14);
  // cupola, machine gun, hatch, aerials, stowage
  s.cyl(G2, 0.36, 0.42, 0.2, { p: [0.38, 0.88, -0.35] }, 'y', 18).cyl(G, 0.31, 0.31, 0.05, { p: [0.38, 1.0, -0.35] }, 'y', 18); for (let i = 0; i < 6; i++) s.box(['glass', '#7fc6d6'], 0.14, 0.09, 0.02, { p: [0.38 + Math.sin(i * 1.047) * 0.4, 0.9, -0.35 + Math.cos(i * 1.047) * 0.4], r: [0, i * 1.047, 0] });
  s.box(dark, 0.09, 0.12, 0.6, { p: [0.38, 1.2, 0.05] }).cyl(dark, 0.022, 0.022, 0.75, { p: [0.38, 1.22, 0.65] }, 'z', 8).box(dark, 0.05, 0.18, 0.05, { p: [0.38, 1.08, 0.02] }).box(['gold', '#d9a441'], 0.16, 0.1, 0.14, { p: [0.51, 1.18, 0.05] });
  s.cyl(G2, 0.28, 0.3, 0.07, { p: [-0.42, 0.8, -0.2] }, 'y', 16); for (const k of [1, -1]) { for (let i = 0; i < 3; i++) s.cyl(dark, 0.05, 0.05, 0.22, { p: [k * 0.98, 0.5, 0.35 - i * 0.14], r: [0.5, 0, -k * 0.6] }, 'y', 8); }
  s.box(G2, 1.6, 0.4, 0.32, { p: [0, 0.42, -1.62] }).rbox(tan, 0.6, 0.26, 0.3, 0.06, { p: [-0.42, 0.72, -1.62] }).capsule(['matte', '#8f8353'], 0.13, 0.6, { p: [0.4, 0.74, -1.62] }, 'x').cyl(red, 0.09, 0.09, 0.26, { p: [0.0, 0.76, -1.6] }, 'y', 10);
  s.pipe(dark, [[-0.75, 0.6, -1.3], [-0.78, 1.5, -1.4], [-0.84, 2.3, -1.62]], 0.012, 8, 5).pipe(['paint', '#ff7a1a'], [[-0.83, 2.2, -1.6], [-0.86, 2.4, -1.66]], 0.03, 2, 5);
  for (const k of [1, -1]) s.sign('07', 0.62, 0.42, { bg: 'transparent', fg: '#fff2d6' }, { p: [k * 1.045, 0.46, -0.55], r: [-0.4, (k * Math.PI) / 2, 0, ] });
  return s.build();
}
const red: Surf = ['paint', '#e3230f'];
const RING = 1.44;
const model = () => { const s = sc(); hullPart(s); for (const k of [1, -1]) { track(s, k); runningGear(s, k); } const t = turret(); s.add(t, { p: [0, RING, 0.15] }); return s.build(); };

function shed(p: Prop, w: WorldApi, k: number) { // a track unrolls and falls off
  if ((p.state.shed ??= {})[k]) return; p.state.shed[k] = true; const at = world(p, k * TX, 0.5, 0);
  puff(w, at, 1.6); w.audio.play('clank', { pos: at, gain: 1.2, pitch: 0.6 }); w.fx.burst(at, 'sparks', 24, 1.5);
  toss(p, w, 'tank-links', () => { const s = sc(); for (let i = 0; i < 9; i++) s.box(i % 2 ? tread : dark, 0.52, 0.08, 0.19, { p: [0, 0.04 + Math.sin(i * 0.7) * 0.05, (i - 4) * 0.2] }); return s.build(); }, { at: [k * 1.7, 0.3, 0.6], up: 4, out: 4, spin: 3, life: 14, mass: 60 });
  toss(p, w, 'tank-wheel', () => sc().cyl(tread, 0.37, 0.37, 0.36, undefined, 'x', 18).cyl(G, 0.27, 0.27, 0.42, undefined, 'x', 14).cyl(dark, 0.09, 0.09, 0.48, undefined, 'x', 8).build(), { at: [k * 1.7, 0.45, -1.2], up: 6, out: 5, life: 12, mass: 60 });
}
export const TANK: PropDef = {
  id: 'army_tank', name: 'Actual Tank', value: 5000, hp: 2500, armor: 60, material: 'metal', mass: 30000, model,
  colliders: [{ k: 'box', half: [1.68, 0.5, 2.95], p: [0, 0.52, 0] }, { k: 'box', half: [1.68, 0.2, 3.0], p: [0, 1.2, -0.1] }, { k: 'box', half: [1.0, 0.36, 1.45], p: [0, RING + 0.42, 0.05] }, { k: 'cyl', r: 0.14, h: 2.9, p: [0, RING + 0.42, 3.2], axis: 'z' }],
  explosive: { style: 'he', radius: 10, damage: 900, force: 17 },
  onHit(p, h, w) {
    if (p.state.doom !== undefined) return true;
    // Nearby bangs are how small guns get through: blasts find the vents.
    if (h.source === 'blast' && h.damage > 25 && h.damage < 450) h.damage = Math.max(h.damage * 2.4, 62);
    if (h.source === 'chain' && h.damage < 60) return true;
    if (h.damage < 60 && h.source !== 'script') { if (h.source === 'bullet') { w.fx.burst(h.point, 'sparks', 7, 1.3, h.normal); w.audio.play('ding', { pos: h.point, gain: 0.6, pitch: rand(0.6, 0.9) }); if (Math.random() < 0.4) w.audio.play('ricochet', { pos: h.point, gain: 0.5 }); } return; }
    if (doom(p, h, 2.2)) { p.state.hot = true; popcorn(w, world(p, 0, 2.1, 0), 16, 2.1, 30); w.audio.play('hiss', { pos: p.center, gain: 1.2, pitch: 0.6 }); shed(p, w, 1); return true; }
    const left = (p.hp - h.damage) / p.def.hp; if (left < 0.6) shed(p, w, h.point.clone().sub(p.pos).dot(v3(1, 0, 0).applyQuaternion(p.quat)) > 0 ? 1 : -1); if (left < 0.3) { shed(p, w, 1); shed(p, w, -1); }
    w.audio.play('clank', { pos: h.point, gain: 1, pitch: 0.5 });
  },
  onUpdate(p, dt, w) {
    const t = p.object?.getObjectByName('turret'); if (!t) return;
    const doomed = p.state.doom !== undefined, hp = p.hp / p.def.hp;
    if (doomed) { t.rotation.y += Math.sin(p.state.doom * 23) * dt * 5; t.position.y = RING + Math.abs(Math.sin(p.state.doom * 31)) * 0.09; }
    else { // it watches you. it has no crew. do not think about it
      const dx = w.playerPos.x - p.pos.x, dz = w.playerPos.z - p.pos.z, f = 2 * Math.atan2(p.quat.y, p.quat.w); let a = Math.atan2(dx, dz) - f - t.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); t.rotation.y += clamp(a, -0.35 * dt, 0.35 * dt) * (hp > 0.3 ? 1 : 0);
    }
    if (hp < 0.66 && every(p, 'smk', doomed ? 0.06 : hp < 0.33 ? 0.14 : 0.3, dt)) w.fx.smoke(world(p, rand(-0.6, 0.6), 1.5, -2.2), v3(rand(-0.3, 0.3), 1.8, rand(-0.3, 0.3)), hp < 0.33 ? 1 : 0.6, hp < 0.33 ? 0x1b1918 : 0x6a6764, 2.2);
    if (hp < 0.33 && every(p, 'fl', doomed ? 0.05 : 0.16, dt)) { const at = world(p, doomed ? 0.38 : rand(-0.5, 0.5), doomed ? 2.45 : 1.5, doomed ? -0.2 : -2.2); w.fx.flame(at, v3(rand(-0.8, 0.8), doomed ? 11 : 2.5, rand(-0.8, 0.8)), doomed ? 0.8 : 0.55); }
    if (doomed) { if (every(p, 'sh', 0.2, dt)) w.shake(0.12); ticking(p, dt, w); }
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), top = world(p, 0, 1.8, 0);
    boom(w, top, 10, 900, 17); w.slowmo(1.1, 0.28); w.audio.play('break_metal', { pos: c, gain: 1.3, pitch: 0.5 });
    // 12 m/s² gravity: 19 m/s straight up is about 15 m of turret
    detach(p, w, 'turret', { vel: v3(rand(-1.5, 1.5), 19, rand(-1.5, 1.5)), spinV: v3(rand(2, 4), rand(5, 8), rand(-2, 2)), burning: true, trail: 'fire', life: 16, mass: 4000, collider: { k: 'box', half: [0.95, 0.4, 1.5], p: [0, 0.45, 0] } });
    w.after(0.6, () => brag(w, top.clone().setY(top.y + 6), 'TURRET TOSS', 1000));
    shed(p, w, 1); shed(p, w, -1);
    toss(p, w, 'tank-husk', () => { const s = sc(); hullPart(s); for (const k of [1, -1]) { runningGear(s, k); s.box(tread, 0.5, 0.1, 5.4, { p: [k * TX, 0.99, 0] }); } s.cyl(black, 0.95, 0.95, 0.1, { p: [0, 1.42, 0.15] }, 'y', 20); return s.build(); }, { vel: v3(0, 2.2, 0), spin: 0.25, burnt: true, burning: true, life: 18, mass: 12000 });
    popcorn(w, top, 14, 2.6, 20); for (let i = 0; i < 26; i++) w.after(0.1 + i * 0.05, () => w.fx.flame(top, v3(rand(-1, 1), rand(10, 15) * (1 - i / 34), rand(-1, 1)), rand(0.8, 1.3)));
    w.after(1.5, () => puff(w, top, 3, 'he')); smoulder(w, top, 8, 1.8); return true;
  },
};
