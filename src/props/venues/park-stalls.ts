import * as THREE from 'three';
import type { ColliderSpec, PropDef, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { clamp, rand } from '../../core/math';
import { every, sc, strut, toss, v3 } from '../boom/kit';
import { detach, smash } from '../smash/util';
import { AMBER, angry, BLACK, BOARD, BRASS, bulb, CORAL, CREAM, DARK, dust, HAZARD, HOT, ICE, leave, linger, NIGHT, piece, PINK, PLANK, PLANK2, PLUM, squash, STEEL, sturdy, TEAL, throwPiece, tip, twinkle, WARM, YEL } from './park-kit';

// ───────────────────────── the striker ─────────────────────────
const GRADES = ['SQUIRT', 'LETTER OPENER', 'FIREARM', 'OBJECTION', 'ORDNANCE'], SY = (i: number) => 1.55 + i * 0.98;
const strikerModel = () => {
  const s = sc(), A = sc('litA'), B = sc('litB'); s.box(PLANK2, 1.5, 0.12, 1.5, { p: [0, 0.06, 0] }).box(CORAL, 0.86, 5.6, 0.16, { p: [0, 3.5, -0.42] }).box(CREAM, 0.7, 5.4, 0.04, { p: [0, 3.5, -0.33] }).box(DARK, 0.07, 5.2, 0.05, { p: [0, 3.5, -0.3] }); for (const k of [-1, 1]) strut(s, PLANK2, [k * 0.6, 0.1, -0.68], [k * 0.2, 4.4, -0.5], 0.1);
  s.cyl(BRASS, 0.34, 0.42, 0.3, { p: [0, 6.56, -0.36] }, 'y', 12).sphere(BRASS, 0.34, { p: [0, 6.7, -0.36], s: [1, 0.8, 1] }, 12).box(DARK, 1.0, 0.1, 0.3, { p: [0, 6.36, -0.42] }); GRADES.forEach((t, i) => s.sign(t, 0.6, 0.16, { bg: ['#fff0d2', '#ffe08a', '#ffc42a', '#ff8a3a', '#ff4f63'][i], fg: '#1a1420' }, { p: [0, SY(i) + 0.36, -0.26] }));
  for (let i = 0; i < 26; i++) { const x = i % 2 ? 0.46 : -0.46; bulb(Math.floor(i / 2) % 2 ? A : B, Math.floor(i / 2) % 2 ? WARM : PINK, x, 0.95 + Math.floor(i / 2) * 0.43, -0.32, 0.07); }
  const pad = sc('pad'); pad.cyl(BLACK, 0.5, 0.54, 0.1, { p: [0, 0.18, 0.16] }, 'y', 18).rbox(DARK, 0.96, 0.96, 0.12, 0.05, { p: [0, 0.74, 0.02], r: [-0.42, 0, 0] }, 1).cyl(HOT, 0.4, 0.4, 0.05, { p: [0, 0.76, 0.1], r: [-0.42, 0, 0] }, 'z', 18).cyl(CREAM, 0.27, 0.27, 0.05, { p: [0, 0.765, 0.112], r: [-0.42, 0, 0] }, 'z', 16).cyl(HOT, 0.13, 0.13, 0.05, { p: [0, 0.77, 0.124], r: [-0.42, 0, 0] }, 'z', 12);
  const puck = sc('puck'); puck.rbox(AMBER, 0.34, 0.16, 0.12, 0.04, { p: [0, 1.2, -0.22] }, 1); return s.sign('TEST YOUR CALIBRE', 1.6, 0.34, BOARD, { p: [0, 1.28, -0.24] }).add(pad.build()).add(puck.build()).add(A.build()).add(B.build()).build();
};
piece('pk-tower', () => sc().box(CORAL, 0.86, 2.6, 0.16).box(CREAM, 0.7, 2.6, 0.04, { p: [0, 0, 0.09] }).build()); piece('pk-bell', () => sc().sphere(BRASS, 0.34, { s: [1, 0.8, 1] }, 12).cyl(BRASS, 0.34, 0.42, 0.3, { p: [0, -0.14, 0] }, 'y', 12).build());
const striker: PropDef = {
  id: 'high_striker', name: 'Test Your Calibre', value: 900, hp: 380, material: 'metal', mass: 700, fixed: true, model: strikerModel, colliders: [{ k: 'box', half: [0.75, 0.06, 0.75], p: [0, 0.06, 0] }, { k: 'box', half: [0.43, 2.8, 0.12], p: [0, 3.5, -0.42] }, { k: 'cyl', r: 0.4, h: 0.6, p: [0, 6.6, -0.36] }],
  parts: [{ name: 'pad', hp: 1e7, mult: 0, colliders: [{ k: 'box', half: [0.48, 0.5, 0.16], p: [0, 0.72, 0.06] }] }],
  onHit(p, h, w) { // hitting the pad is not hitting the machine. The machine is very clear about this
    if (h.part !== 'pad') return; const k = clamp(Math.pow(h.damage / 120, 0.6)), s = p.state; w.audio.play('thud', { pos: h.point, gain: 0.8, pitch: 1.5 - k * 0.6 }); w.fx.burst(h.point, 'sparks', 5, 0.8, h.normal); if ((s.pow = (s.pow ?? 0) * (s.up > 0 ? 0.75 : 0) + k) > 1) s.pow = 1; s.up = 0.0001; s.say = false; return true;
  },
  onUpdate(p, dt, w) {
    twinkle(p, w); const s = p.state; if (!(s.up > 0)) return; const o = (s.pk ??= p.object?.getObjectByName('puck')) as THREE.Object3D | undefined; s.up += dt; const T = 0.45, top = (s.pow as number) * 5.1, y = s.up < T ? top * Math.sin((s.up / T) * 1.571) : top * Math.max(0, 1 - ((s.up - T - 0.25) / 0.6) ** 2 * (s.up > T + 0.25 ? 1 : 0)); if (o) o.position.y = y;
    if (s.up >= T && !s.say) { s.say = true; const g = Math.min(4, Math.floor(s.pow * 4.999)), at = v3(p.pos.x, 1.2 + top, p.pos.z + 0.2); if (s.pow >= 1) { w.audio.play('bell', { pos: at, gain: 1.3 }); w.fx.burst(at, 'confetti', 30, 1.6); if ((s.rings = (s.rings ?? 0) + 1) <= 3) { w.fx.burst(at, 'coins', 14, 1.2); w.bonus(at, 'ORDNANCE', 100); } if (s.rings > 2) { w.after(0.35, () => w.destroy(p, { source: 'chain', dir: v3(0, 1, 0) })); /* it has been tested */ } } else { w.audio.play('ding', { pos: at, gain: 0.6, pitch: 0.7 + g * 0.15 }); if (s.seen !== g && g > 0) { s.seen = g; w.bonus(at, GRADES[g]!, g * 10); } } } if (s.up > T + 0.85) { s.up = 0; s.pow = 0; if (o) o.position.y = 0; }
  },
  onDestroy(p, h, w) { const at = v3(p.pos.x, 0, p.pos.z), f = v3(h.dir.x, 0, h.dir.z); for (const y of [2.2, 4.8]) throwPiece(w, 'pk-tower', at.clone().setY(y), v3(f.x * y, 1.5, f.z * y), { spinV: v3(f.z * 1.6, 0, -f.x * 1.6), mass: 26 }); throwPiece(w, 'pk-bell', at.clone().setY(6.6), v3(f.x * 5, 8, f.z * 5), { spin: 5, mass: 18 }); w.audio.play('bell', { pos: p.center, gain: 1.2, pitch: 0.7 }); w.fx.burst(p.center, 'coins', 24, 1.6); return smash(p, h, w, { count: 24, material: 'wood', colors: [0xff4f63, 0xfff0d2, 0xffc42a] }); },
};

// ───────────────────────── the house ─────────────────────────
/** Holes in the front: [x, y, half width, half height]. The upstairs one in the middle is where a sensible person would stand. */
const HOLES: readonly (readonly [number, number, number, number])[] = [[0, 1.12, 0.8, 1.12], [0, 4.1, 0.86, 0.86], [-2.7, 4.0, 0.72, 0.8], [2.7, 4.0, 0.72, 0.8], [-2.7, 1.6, 0.72, 0.76], [2.7, 1.6, 0.72, 0.76]];
const HW = 4.4, HOUSE_TOP = (x: number) => 5.3 + (Math.abs(x) < 1.6 ? 1.35 - Math.abs(x) * 0.5 : Math.abs(Math.abs(x) - 3) < 1.2 ? 0.9 - Math.abs(Math.abs(x) - 3) * 0.6 : 0);
const WALL1: Surf = ['wood', '#6f4a9a'], WALL2: Surf = ['wood', '#604089'], WALL3: Surf = ['wood', '#7c57a6'], MOSS: Surf = ['wood', '#ffb43a'];
function frontModel(s: Sculpt) {
  const n = 24, w = (HW * 2) / n; for (let i = 0; i < n; i++) { const x = -HW + (i + 0.5) * w; let cuts: [number, number][] = [[0, HOUSE_TOP(x)]]; for (const [hx, hy, hw, hh] of HOLES) if (Math.abs(x - hx) < hw) cuts = cuts.flatMap(([a, b]): [number, number][] => (hy + hh <= a || hy - hh >= b ? [[a, b]] : ([[a, hy - hh], [hy + hh, b]] as [number, number][]).filter(([p, q]) => q - p > 0.05))); for (const [a, b] of cuts) s.box([WALL1, WALL2, WALL3][(i * 7) % 3]!, w - 0.012, b - a, 0.07, { p: [x, (a + b) / 2, 0], r: [0, 0, (i % 5 - 2) * 0.003] }); }
  for (const [x, y, w0, h] of HOLES) { const k = y < 1.3 ? 0 : ((x * 1.3 + y) % 0.2) - 0.1; for (const q of [-1, 1]) s.box(MOSS, 0.14, h * 2 + 0.2, 0.12, { p: [x + q * (w0 + 0.03), y, 0.05], r: [0, 0, k] }); s.box(MOSS, w0 * 2 + 0.34, 0.16, 0.16, { p: [x, y + h + 0.04, 0.06], r: [0, 0, k * 1.5] }); if (y > 1.3) s.box(MOSS, w0 * 2 + 0.4, 0.12, 0.26, { p: [x, y - h - 0.03, 0.1], r: [0, 0, k] }); }
  for (const x of [-3, 3]) s.cone(PLUM, 1.35, 1.3, { p: [x, 6.55, -0.3], s: [1, 1, 0.35] }, 'y', 4); s.box(MOSS, 9, 0.18, 0.2, { p: [0, 2.95, 0.06] }); for (let i = 0; i < 18; i++) s.box(i % 2 ? CREAM : PLUM, 0.5, 0.3, 0.06, { p: [-4.25 + i * 0.5, 2.72, 0.12], r: [0, 0, i % 2 ? 0.06 : -0.05] });
}
const sheet = (s: Sculpt) => s.lathe(['matte', '#f4f1ea'], [[0.34, -1.05], [0.3, -0.5], [0.24, -0.1], [0.14, 0.12], [0, 0.17]], { s: [1.25, 1, 0.6] }, 9).pipe(STEEL, [[-0.3, -0.02, 0], [0, 0.2, 0], [0.3, -0.02, 0]], 0.02, 6, 4).pipe(STEEL, [[0, 0.2, 0], [0.02, 0.36, 0], [0.09, 0.36, 0]], 0.018, 5, 4);
const houseModel = () => {
  const s = sc(), front = sc('front'), A = sc('litA'), B = sc('litB'); frontModel(front); for (const [x, y, w, h] of HOLES) for (let i = 0; i < 4; i++) bulb(i % 2 ? A : B, i % 2 ? AMBER : ['glow', '#a8ff6a'], x + (i < 2 ? -1 : 1) * (w + 0.06), y + (i % 2 ? 0.7 : -0.5) * h, 0.16, 0.09); for (let i = 0; i < 22; i++) bulb(i % 2 ? A : B, i % 2 ? WARM : ['glow', '#c79bff'], -4.2 + i * 0.4, 3.12, 0.2, 0.08);
  front.sign('HAUNTED HOUSE', 5.4, 0.72, { bg: '#1a1420', fg: '#a8ff6a', border: '#a8ff6a' }, { p: [0, 5.36, 0.16], r: [0, 0, 0.02] }).box(BLACK, 5.5, 0.82, 0.08, { p: [0, 5.36, 0.1], r: [0, 0, 0.02] }).sign('(NEEDS WORK)', 1.7, 0.34, HAZARD, { p: [2.2, 4.94, 0.2], r: [0, 0, -0.09] }).sign('FULL OF CHARACTER\nONE BATHROOM', 1.5, 0.6, BOARD, { p: [1.75, 1.05, 0.3], r: [0, 0, 0.05] }).box(PLANK, 0.08, 1.3, 0.05, { p: [1.75, 0.65, 0.24] }).box(PLANK2, 0.7, 2.1, 0.06, { p: [-1.35, 1.06, 0.36], r: [0, 0.75, -0.06] });
  front.add(A.build()).add(B.build()); s.add(front.build()); for (const x of [-3.8, -1.4, 1.4, 3.8]) { strut(s, PLANK, [x, 4.6, -0.1], [x, 0, -0.95], 0.12); s.box(PLANK2, 0.4, 0.1, 0.5, { p: [x, 0.05, -0.95] }); }
  const ghost = sc('sheet'); sheet(ghost); s.add(ghost.build(), { p: [-2.7, 4.25, -0.24] }); return s.cyl(BLACK, 0.012, 0.012, 8, { p: [0, 4.62, -0.24] }, 'x', 4).build();
};
piece('pk-prop', () => sc().box(PLANK, 0.12, 4, 0.12).build()); piece('pk-hplank', () => sc().box(WALL1, 0.36, 2, 0.07).box(MOSS, 0.4, 0.12, 0.1, { p: [0, 0.4, 0] }).build());
piece('pk-sheet', () => { const s = sc(); sheet(s); return s.build(); });
const house: PropDef = {
  id: 'spook_house', name: 'Haunted House (Needs Work)', value: 2400, hp: 420, material: 'wood', mass: 1500, fixed: true, model: houseModel,
  colliders: [...[[-3.92, 0, 0.98, 5.4], [3.92, 0, 0.98, 5.4], [-1.4, 0, 1.2, 5.4], [1.4, 0, 1.2, 5.4]].map(([x, y, w, h]): ColliderSpec => ({ k: 'box', half: [w! / 2, h! / 2, 0.08], p: [x!, y! + h! / 2, 0] })), { k: 'box', half: [HW, 0.36, 0.08], p: [0, 2.72, 0] }, { k: 'box', half: [HW, 0.42, 0.1], p: [0, 5.34, 0.02] }, { k: 'box', half: [HW, 0.3, 0.05], p: [0, 0.3, -0.5] }],
  onHit(p, h, w) { const was = p.state.doom, on = sturdy(p, h, 1.7); if (was === undefined && p.state.doom !== undefined) { w.audio.play('wood_creak', { pos: p.center, gain: 1.2, pitch: 0.7 }); const f = v3(0, 0, 1).applyQuaternion(p.quat); for (const k of [2, 5]) w.warn(p.pos.clone().addScaledVector(f, k).setY(0.03), 3, 2.6); } return on; },
  onUpdate(p, dt, w) {
    const k = angry(p, dt, w), g = (p.state.g ??= p.object?.getObjectByName('sheet')) as THREE.Object3D | undefined, fr = (p.state.fr ??= p.object?.getObjectByName('front')) as THREE.Object3D | undefined; if (!p.alive) return; twinkle(p, w, 0.6); if (g) { const t = w.time * 0.32, u = Math.abs(((t % 2) + 2) % 2 - 1); g.position.x = -2.9 + u * 5.8; g.rotation.z = Math.sin(w.time * 2.3) * 0.12; g.rotation.y = Math.sin(w.time * 1.1) * 0.3; }
    if (k >= 0) { if (fr) fr.rotation.x = Math.max(0, k - 0.3) * 0.05 + Math.sin(w.time * 40) * 0.003; if (every(p, 'n', 0.38, dt)) { const i = (p.state.n0 = (p.state.n0 ?? -1) + 1), x = [-3.8, 1.4, -1.4, 3.8][i % 4]!, at = v3(x, 2.4, -0.6).applyQuaternion(p.quat).add(p.pos); w.audio.play('break_wood', { pos: at, gain: 0.7, pitch: 1.4 }); w.fx.burst(at, 'dust', 8, 1); w.audio.play('wood_creak', { pos: at, gain: 0.8, pitch: 0.6 + k * 0.4 }); } }
  },
  onDestroy(p, _h, w) { // one of the windows is always open
    const front = detach(p, 'front'), f = v3(0, 0, 1).applyQuaternion(p.quat), side = v3(1, 0, 0).applyQuaternion(p.quat), foot = p.pos.clone(); leave(w, 'house', 2.6, p.center); for (const x of [-3.8, -1.4, 1.4, 3.8]) throwPiece(w, 'pk-prop', foot.clone().addScaledVector(side, x).addScaledVector(f, -0.5).setY(2.2), v3(rand(-1, 1) - f.x * 2, 2, rand(-1, 1) - f.z * 2), { spin: 3, mass: 12 }); if (!front) return true;
    /** The nearest hole to where he is standing, and how far the whole thing has to come over for him to be in it. */
    const off = v3(), safe = { hit: false }, goal = () => { const d = w.playerPos.clone().sub(foot), u = d.dot(side), y = d.dot(f); safe.hit = false; if (Math.abs(u) > HW + 1 || y < -0.4 || y > 7) { off.multiplyScalar(0.9); return; } let b = 99, bx = 0, by = 0; for (const [hx, hy] of HOLES) { const dx = u - hx, dy = y - hy, l = Math.hypot(dx, dy); if (l < b) { b = l; bx = dx; by = dy; } } bx = clamp(bx, -1.7, 1.7); by = clamp(by, -1.5, 1.5); off.copy(side).multiplyScalar(bx).addScaledVector(f, by); safe.hit = b < 2.5; };
    const slid = v3(); w.audio.play('wood_creak', { pos: p.center, gain: 1.4, pitch: 0.45 }); w.audio.play('whoosh', { pos: p.center, gain: 0.8, pitch: 0.4 });
    tip(w, front, foot, f, 1.55, () => {
      const c = foot.clone().addScaledVector(f, 3).setY(0.3), seen = new Set<number>(); front.position.y += 0.05; w.audio.play('boom_big', { pos: c, gain: 0.6, pitch: 0.6 }); w.audio.play('break_wood', { pos: c, gain: 1.4, pitch: 0.55 }); w.audio.play('thud', { pos: c, gain: 1.4, pitch: 0.5 }); w.shake(0.9); w.slowmo(0.45, 0.35); for (let i = 0; i < 9; i++) dust(w, c.clone().addScaledVector(side, -4.4 + i * 1.1).addScaledVector(f, i % 2 ? 3 : -1.5), 8, 0.8);
      for (let x = -3; x <= 3; x += 2) for (const y of [1.5, 4.5]) for (const q of w.near(foot.clone().addScaledVector(side, x).addScaledVector(f, y).setY(0.8), 1.5)) { const d = q.center.clone().sub(foot).sub(slid), u = d.dot(side), v = d.dot(f); if (v > 0 && v < 6.8 && Math.abs(u) < HW && !HOLES.some(([hx, hy, hw, hh]) => Math.abs(u - hx) < hw - 0.2 && Math.abs(v - hy) < hh - 0.2)) squash(w, q, 340, c, seen); }
      if (safe.hit) w.bonus(w.playerPos.clone().setY(1.6).addScaledVector(f, 1.4), 'MIND THE HOUSE', 750); for (let i = 0; i < 5; i++) throwPiece(w, 'pk-hplank', foot.clone().addScaledVector(side, -4 + i * 2).addScaledVector(f, 6.4).setY(0.4), v3(f.x * rand(3, 6), rand(3, 6), f.z * rand(3, 6)), { spin: 5, mass: 8, life: 7 }); linger(w, front, 9);
      let y = 4.3; const g = PIECE_SHEET(w), at = foot.clone().addScaledVector(side, 0.6).addScaledVector(f, 0.3); g.position.copy(at).setY(y); const t0 = w.time, fall = () => { y -= 0.013; g.position.set(at.x + Math.sin((w.time - t0) * 1.7) * 0.7, y, at.z + Math.cos((w.time - t0) * 1.3) * 0.5); g.rotation.set(Math.sin(w.time * 1.9) * 0.35, w.time * 0.5, Math.cos(w.time * 1.5) * 0.35); if (y > 1.05) w.after(0.016, fall); else w.after(3, () => g.removeFromParent()); }; fall();
    }, (k, out) => { if (k < 0.75) goal(); slid.lerp(off, 0.12); out.copy(slid); }); return true;
  },
};
let bed: THREE.Object3D | null = null; const PIECE_SHEET = (w: WorldApi) => { if (!bed) { const s = sc(); sheet(s); bed = s.build(); } const o = bed.clone(true); w.scene.add(o); return o; };

// ───────────────────────── stalls ─────────────────────────
const STALLS: readonly (readonly [string, string, string])[] = [['PRIZES', '#ff4f63', '#fff0d2'], ['BALLOONS', '#1fb5a8', '#fff0d2'], ['SWEET REGRETS', '#ff8ab8', '#fff7ea'], ['NO WINNERS', '#ffc42a', '#fff0d2'], ['LAST CHANCE', '#3f6fe0', '#fff0d2']];
const cloth = (v: number) => (s: Sculpt, a = 0, b = 10) => { const [, c1, c2] = STALLS[v]!; for (let i = a; i < b; i++) { const c: Surf = ['matte', i % 2 ? c2 : c1], x = -1.26 + i * 0.28; s.box(c, 0.28, 0.03, 1.9, { p: [x, 2.52, 0.05], r: [0.2, 0, 0] }).cyl(c, 0.14, 0.14, 0.03, { p: [x, 2.31, 0.99] }, 'z', 8).box(c, 0.28, 0.16, 0.03, { p: [x, 2.38, 0.99] }); } return s; };
const awning: PropDef = {
  id: 'park_awning', name: 'Nobody Wins', value: 90, hp: 80, material: 'wood', mass: 40, fixed: true, burns: true, variants: STALLS.length,
  model: (v) => { const s = sc(); cloth(v)(s); for (const x of [-1.26, 1.26]) { s.box(CREAM, 0.09, 2.34, 0.09, { p: [x, 1.17, 0.86] }).box(CREAM, 0.09, 2.7, 0.09, { p: [x, 1.35, -0.76] }); } s.box(DARK, 2.3, 0.52, 0.06, { p: [0, 2.96, 0.3] }).sign(STALLS[v]![0], 2.22, 0.44, { bg: '#1a1420', fg: STALLS[v]![1], border: STALLS[v]![1] }, { p: [0, 2.96, 0.35] }).box(PLANK2, 0.07, 0.4, 0.07, { p: [-0.8, 2.62, 0.3] }).box(PLANK2, 0.07, 0.4, 0.07, { p: [0.8, 2.62, 0.3] }); for (let i = 0; i < 10; i++) bulb(s, i % 2 ? WARM : ICE, -1.1 + i * 0.245, 2.24, 1.02, 0.055); return s.build(); },
  colliders: [{ k: 'box', half: [1.4, 0.08, 0.95], p: [0, 2.52, 0.05], rx: 0.2 }, ...[-1.26, 1.26].flatMap((x): ColliderSpec[] => [{ k: 'box', half: [0.06, 1.17, 0.06], p: [x, 1.17, 0.86] }, { k: 'box', half: [0.06, 1.3, 0.06], p: [x, 1.3, -0.76] }]), { k: 'box', half: [1.15, 0.26, 0.05], p: [0, 2.96, 0.3] }],
  onDestroy(p, h, w) { const v = p.variant, k = h.source === 'blast' ? 2 : 1; for (const s of [-1, 1]) toss(p, w, `pk-cloth-${v}-${s}`, () => cloth(v)(sc(), s < 0 ? 0 : 5, s < 0 ? 5 : 10).build(), { vel: v3(h.dir.x * 2 * k + s, 2.4 * k, h.dir.z * 2 * k), spin: 2, mass: 9, life: 7 }); return smash(p, h, w, { material: 'fabric', center: v3(p.pos.x, 2.3, p.pos.z), size: v3(2.4, 0.5, 1.6), count: 16, colors: [new THREE.Color(STALLS[v]![1]).getHex(), 0xfff0d2, 0xb57f4c] }); },
};
/** A counter with a game in it that cannot be won: rings, all of them a little smaller than what they have to go over. */
const stall: PropDef = {
  id: 'park_stall', name: 'Rigged Game', value: 120, hp: 90, material: 'wood', mass: 60, fixed: true, burns: true, variants: 3,
  model: (v) => { const s = sc(); for (let i = 0; i < 9; i++) s.box(i % 2 ? CREAM : ([CORAL, TEAL, YEL] as const)[v]!, 0.27, 0.82, 0.05, { p: [-1.08 + i * 0.27, 0.41, 0.42] }); s.box(PLANK, 2.5, 0.07, 0.92, { p: [0, 0.86, 0] }).box(PLANK2, 0.06, 0.82, 0.8, { p: [-1.18, 0.41, 0] }).box(PLANK2, 0.06, 0.82, 0.8, { p: [1.18, 0.41, 0] }); for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38; s.cyl(CREAM, 0.05, 0.06, 0.26, { p: [x, 1.02, -0.1 - (i % 2) * 0.16] }, 'y', 7).torus([CORAL, YEL, TEAL][i % 3]!, 0.055, 0.016, { p: [x + 0.12, 0.91, 0.2], r: [1.57, 0, 0] }, 6.3, 9); } s.sign(['3 TRIES: $5\n1 HOPE: FREE', 'EVERYONE LOSES\nEQUALLY', 'PRIZES ON DISPLAY\nPRIZES STAY ON DISPLAY'][v]!, 1.5, 0.42, NIGHT, { p: [0, 0.44, 0.455] }); return s.build(); },
  colliders: [{ k: 'box', half: [1.25, 0.45, 0.46], p: [0, 0.45, 0] }], shatter: { colors: [0xb57f4c, 0xfff0d2, 0xff4f63], count: 22, power: 1.3 },
};
export const STALLWARE: PropDef[] = [striker, house, awning, stall];
