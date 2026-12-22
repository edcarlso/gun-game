import * as THREE from 'three';
import type { HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import { dot, fill, line, poly, star, tile, txt } from './atlas';
import { curve, kit, type Pt } from './kit';
import { detach, knock, local, pick, rand, smash, spun, streak, upright } from './util';

const lathe = (p: readonly Pt[], seg: number) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), seg);
const rings = (g: CanvasRenderingContext2D, x: number, y: number, r: number, cs: string[]) => cs.forEach((c, i) => dot(g, x, y, r * (1 - i / cs.length), c));
tile('tgt0', 192, 256, (g, w, h) => { fill(g, w, h, '#fbf6e6'); rings(g, w / 2, h / 2, w * 0.45, ['#1a1a1a', '#f4f4f0', '#1f86e0', '#1f86e0', '#e8202c', '#e8202c', '#ffd21f']); for (let i = 1; i < 7; i++) { g.strokeStyle = '#00000055'; g.lineWidth = 1.5; g.beginPath(); g.arc(w / 2, h / 2, w * 0.45 * (i / 7), 0, 7); g.stroke(); } line(g, '#111', 2, w / 2 - 7, h / 2, w / 2 + 7, h / 2); line(g, '#111', 2, w / 2, h / 2 - 7, w / 2, h / 2 + 7); txt(g, 'AIM HERE-ISH', w / 2, h * 0.93, w * 0.8, 18, '#1a1a1a'); txt(g, 'NO. 9', w / 2, h * 0.07, w * 0.4, 16, '#1a1a1a'); });
tile('tgt1', 192, 256, (g, w, h) => { // a toaster with previous convictions
  fill(g, w, h, '#f2deb0'); txt(g, 'WANTED', w / 2, h * 0.11, w * 0.86, 44, '#4a2a10'); g.fillStyle = '#4a2a10'; g.fillRect(16, h * 0.2, w - 32, 4); poly(g, '#b8792c', w * 0.3, h * 0.3, w * 0.45, h * 0.27, w * 0.45, h * 0.42, w * 0.3, h * 0.42); poly(g, '#b8792c', w * 0.55, h * 0.27, w * 0.7, h * 0.3, w * 0.7, h * 0.42, w * 0.55, h * 0.42);
  g.fillStyle = '#8d99a6'; g.beginPath(); g.roundRect(w * 0.17, h * 0.38, w * 0.66, h * 0.33, 22); g.fill(); g.fillStyle = '#3a424c'; g.fillRect(w * 0.17, h * 0.67, w * 0.66, 12); for (const s of [-1, 1]) { dot(g, w / 2 + s * 24, h * 0.5, 13, '#fff'); dot(g, w / 2 + s * 21, h * 0.51, 6, '#c01020'); line(g, '#1a1a1a', 7, w / 2 + s * 40, h * 0.425, w / 2 + s * 11, h * 0.46); } g.strokeStyle = '#1a1a1a'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * 0.65, 20, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  txt(g, 'FOR BURNING', w / 2, h * 0.81, w * 0.8, 24, '#4a2a10'); txt(g, 'REWARD: $10', w / 2, h * 0.91, w * 0.7, 20, '#a02010');
});
tile('tgt2', 192, 256, (g, w, h) => { fill(g, w, h, '#12203a'); g.strokeStyle = '#35e0ff'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { line(g, '#1d3a5e', 2, i * w / 8, 0, i * w / 8, h); line(g, '#1d3a5e', 2, 0, i * h / 8, w, i * h / 8); } star(g, w / 2, h / 2, w * 0.44, '#ff2f7a', 5, 0.55); star(g, w / 2, h / 2, w * 0.32, '#ffffff', 5, 0.55); star(g, w / 2, h / 2, w * 0.2, '#ff2f7a', 5, 0.6); dot(g, w / 2, h / 2, w * 0.066, '#ffd21f'); txt(g, 'STAR QUALITY', w / 2, h * 0.93, w * 0.8, 18, '#35e0ff'); });
tile('gong', 128, 128, (g, w, h) => { fill(g, w, h, '#ff5a14'); rings(g, w / 2, h / 2, w * 0.5, ['#ff5a14', '#ffffff', '#ff5a14', '#ffffff', '#e01020']); });
tile('spin', 128, 128, (g, w, h) => { fill(g, w, h, '#ffd21f'); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.fillStyle = '#16181e'; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w * 0.5, a, a + 0.52); g.fill(); } dot(g, w / 2, h / 2, w * 0.2, '#e01020'); });
tile('pop0', 128, 192, (g, w, h) => { fill(g, w, h, '#e01f34'); rings(g, w / 2, h * 0.36, w * 0.37, ['#ffffff', '#e01f34', '#ffffff', '#e01f34']); txt(g, 'NOPE', w / 2, h * 0.7, w * 0.62, 30, '#fff'); });
tile('pop1', 128, 192, (g, w, h) => { fill(g, w, h, '#1f8fff'); rings(g, w / 2, h * 0.34, w * 0.37, ['#ffd21f', '#1f8fff', '#ffd21f', '#1f8fff']); txt(g, 'MISSED', w / 2, h * 0.7, w * 0.62, 30, '#ffd21f'); });
tile('pop2', 128, 192, (g, w, h) => { fill(g, w, h, '#22b84e'); rings(g, w / 2, h * 0.34, w * 0.37, ['#ffffff', '#22b84e', '#ffffff', '#22b84e']); txt(g, 'RUDE', w / 2, h * 0.7, w * 0.62, 30, '#fff'); });
tile('hazard', 128, 32, (g, w, h) => { fill(g, w, h, '#ffc800'); for (let i = -1; i < 7; i++) poly(g, '#16181e', i * 24, h, i * 24 + 12, h, i * 24 + 28, 0, i * 24 + 16, 0); });

// ── paper on a timber stand ──
const AIM = 1.42;
function paper(v: number) {
  const k = kit(), w: [string, string] = ['#b98448', '#94632f']; for (const x of [-1, 1]) k.plain('satin', w[0], new THREE.BoxGeometry(0.045, 1.86, 0.035), { p: [x * 0.31, 0.95, -0.02] }).plain('satin', w[1], new THREE.BoxGeometry(0.06, 0.05, 0.62), { p: [x * 0.31, 0.025, 0] }).plain('satin', w[1], new THREE.BoxGeometry(0.035, 0.5, 0.035), { p: [x * 0.31, 0.22, 0.13], r: [-0.62, 0, 0] });
  k.plain('satin', w[1], new THREE.BoxGeometry(0.72, 0.05, 0.035), { p: [0, 1.87, -0.02] }).plain('satin', w[1], new THREE.BoxGeometry(0.62, 0.045, 0.03), { p: [0, 0.92, -0.02] });
  // Slightly bowed sheet: a dead-flat one looks like a sign.
  const s = new THREE.PlaneGeometry(0.62, 0.84, 6, 1), p = s.attributes.position!; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) * 5) * 0.022); s.computeVertexNormals(); const b = s.clone(); b.rotateY(Math.PI); k.art('matte', `tgt${v}`, s, { p: [0, AIM, 0.002] }).plain('matte', '#e8e0c8', b, { p: [0, AIM, 0.001] }); for (const x of [-1, 1]) k.plain('satin', '#e01f34', new THREE.BoxGeometry(0.03, 0.05, 0.02), { p: [x * 0.24, AIM + 0.41, 0.012] }); return k.build();
}
function score(p: Prop, h: HitInfo, w: WorldApi) {
  if (h.source !== 'bullet') return; const q = local(p, h.point), d = Math.hypot(q.x, q.y - AIM); w.fx.burst(h.point, 'paper', 3, 0.5);
  if (d < 0.052) { w.audio.play('bell', { pos: h.point, gain: 0.9 }); w.bonus(h.point, 'BULLSEYE', 25); if (streak(w, 'bull', 5) === 3) w.bonus(h.point, 'SHOW-OFF', 100); p.hp = Math.min(p.hp, h.damage); }
  else if (d < 0.13) { w.audio.play('ding', { pos: h.point, gain: 0.5 }); w.bonus(h.point, 'NICE', 8); } else if (d < 0.27) w.bonus(h.point, 'ON PAPER', 2); else if (!p.state.m) { p.state.m = 1; w.bonus(h.point, 'WARNING SHOT', 1); }
}

// ── steel gong ──
function steel() {
  const k = kit(); for (const s of [-1, 1]) { k.plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.018, 0.022, 1.52, 7), { p: [s * 0.42, 0.74, 0.17], r: [-0.23, 0, s * 0.05] }).plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.018, 0.022, 1.52, 7), { p: [s * 0.42, 0.74, -0.17], r: [0.23, 0, s * 0.05] }).plain('satin', '#ffc800', new THREE.SphereGeometry(0.034, 8, 6), { p: [s * 0.385, 1.48, 0] }); }
  k.plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.02, 0.02, 0.84, 8).rotateZ(Math.PI / 2), { p: [0, 1.47, 0] }); const g = k.build(), c = kit(); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) c.plain('foil', '#c4cad2', new THREE.TorusGeometry(0.018, 0.0045, 4, 7), { p: [s * 0.11, -0.03 - i * 0.03, 0], r: [0, i % 2 ? 1.57 : 0, 0], s: [0.8, 1.2, 1] });
  c.plain('foil', '#8f98a4', new THREE.CylinderGeometry(0.25, 0.25, 0.022, 26).rotateX(Math.PI / 2), { p: [0, -0.4, 0] }).disc('foil', 'gong', 0.24, { p: [0, -0.4, 0.0125] }, 24).disc('foil', 'gong', 0.24, { p: [0, -0.4, -0.0125], r: [0, Math.PI, 0] }, 24); const d = c.build(); d.name = 'plate'; d.position.y = 1.46; g.add(d); return g;
}
function steelHit(p: Prop, h: HitInfo, w: WorldApi): boolean {
  if (h.source === 'script') return false; if (h.source === 'fire') return true;
  const s = p.state, n = (s.n = (s.n ?? 0) + 1), f = h.dir.clone().applyQuaternion(p.quat.clone().invert()).z; s.v = (s.v ?? 0) + (f > 0 ? -1 : 1) * Math.min(11, 5 + h.damage * 0.05); w.audio.play('ding', { pos: h.point, gain: 1, pitch: 0.9 + n * 0.12 }); w.fx.burst(h.point, 'sparks', 6, 0.8);
  if (h.source === 'blast' || h.damage >= 200 || n >= 5) { w.bonus(h.point, n >= 5 ? 'GONG SHOW' : 'STEEL YEETED', 40); const o = detach(p, 'plate'); if (o) w.debris(o, { vel: knock(h, 6, 4), mass: 6 }); w.audio.play('bell', { pos: h.point, pitch: 0.6 }); w.destroy(p, h); } else w.bonus(h.point, pick(['DING', 'DONG', 'CLANG', 'TINK']), n * 3); return true;
}
function swing(p: Prop, dt: number) { const s = p.state; if (!s.v && !s.a) return; const d = spun(p, 'plate'); if (!d) return; s.v = (s.v ?? 0) - (s.a ?? 0) * 34 * dt; s.v *= 1 - 0.9 * dt; s.a = (s.a ?? 0) + s.v * dt; if (Math.abs(s.a) > 2.6) { s.a = Math.sign(s.a) * 2.6; s.v *= -0.4; } if (Math.abs(s.a) < 0.004 && Math.abs(s.v) < 0.02) s.a = s.v = 0; d.rotation.x = s.a; }

// ── spinner ──
const HUB = 1.15;
function spinner() {
  const k = kit(); k.plain('foil', '#3a3f49', new THREE.BoxGeometry(0.5, 0.03, 0.4), { p: [0, 0.015, 0] }).crate('satin', 'hazard', 0.51, 0.02, 0.41, { p: [0, 0.018, 0] }); for (const s of [-1, 1]) k.plain('foil', '#5a616d', new THREE.BoxGeometry(0.035, 1.16, 0.05), { p: [s * 0.19, 0.6, 0] }).plain('foil', '#5a616d', new THREE.BoxGeometry(0.03, 0.4, 0.03), { p: [s * 0.19, 0.17, 0.09], r: [-0.5, 0, 0] }); k.plain('foil', '#d8dde4', new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8).rotateZ(Math.PI / 2), { p: [0, HUB, 0] }); const g = k.build(), a = kit();
  a.plain('foil', '#c4cad2', new THREE.BoxGeometry(0.03, 0.66, 0.022)).plain('foil', '#22252c', new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10).rotateZ(Math.PI / 2)); for (const [y, r] of [[0.33, 0.13], [-0.3, 0.095]] as const) for (const q of [-1, 1]) a.disc('foil', 'spin', r, { p: [0, y, q * 0.013], r: [0, q > 0 ? 0 : Math.PI, 0] }, 20).plain('foil', '#8f98a4', new THREE.CylinderGeometry(r, r, 0.024, 20, 1, true).rotateX(Math.PI / 2), q > 0 ? { p: [0, y, 0] } : { p: [0, y, 0], s: 0.99 }); const s = a.build(); s.name = 'spin'; s.position.y = HUB; g.add(s); return g;
}
function spinHit(p: Prop, h: HitInfo, w: WorldApi): boolean {
  if (h.source === 'script') return false; if (h.source === 'fire') return true; const s = p.state, q = local(p, h.point), top = q.y > HUB ? 1 : -1; s.n = (s.n ?? 0) + 1; s.w = (s.w ?? 0) + (h.source === 'blast' ? 40 : top * Math.min(18, 7 + h.damage * 0.12) * (s.w && Math.sign(s.w) !== top ? -0.8 : 1) * (h.dir.z * new THREE.Vector3(0, 0, 1).applyQuaternion(p.quat).z > 0 ? 1 : -1));
  w.audio.play('ding', { pos: h.point, pitch: rand(1.1, 1.5) }); w.fx.burst(h.point, 'sparks', 5, 0.8);
  if (Math.abs(s.w) > 34 || s.n >= 6) { w.bonus(h.point, 'DIZZY', 50); const o = detach(p, 'spin'); if (o) w.debris(o, { vel: knock(h, 4, 9), spin: new THREE.Vector3(s.w, 0, 0), mass: 4 }); w.audio.play('whoosh', { pos: h.point }); w.destroy(p, h); } else w.bonus(h.point, 'WHEEE', s.n * 3); return true;
}

// ── pop-up ──
function popup(v: number) {
  const k = kit(); k.plain('satin', '#30343d', new THREE.BoxGeometry(0.56, 0.16, 0.3), { p: [0, 0.08, -0.02] }).panel('satin', 'hazard', 0.56, 0.12, { p: [0, 0.08, 0.131] }).plain('foil', '#c4cad2', new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateZ(Math.PI / 2), { p: [0, 0.17, 0] }).plain('satin', '#ff3020', new THREE.SphereGeometry(0.024, 8, 6), { p: [0.23, 0.175, 0.08] });
  const g = k.build(), a = kit(), pts: [number, number][] = [[-0.08, 0], [0.08, 0], [0.08, 0.12], [0.2, 0.26], [0.24, 0.5], [0.2, 0.74], [0.1, 0.86], [-0.1, 0.86], [-0.2, 0.74], [-0.24, 0.5], [-0.2, 0.26], [-0.08, 0.12]], sh = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])));
  const geo = (flip: boolean) => { const s = new THREE.ShapeGeometry(sh), p = s.attributes.position!, uv = s.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.48 + 0.5, p.getY(i) / 0.86); if (flip) s.rotateY(Math.PI); return s; };
  a.art('satin', `pop${v}`, geo(false), { p: [0, 0, 0.012] }).plain('satin', '#4a505c', geo(true), { p: [0, 0, -0.012] }).plain('satin', '#ffffff', new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }), { p: [0, 0, -0.0115] }); const s = a.build(); s.name = 'flap'; s.position.y = 0.17; g.add(s); return g;
}
/** Collider toggling is not in the Prop contract, but shooting an invisible flap is worse. */
const solid = (p: Prop, on: boolean) => { (p as unknown as { body?: { collider(i: number): { setEnabled(b: boolean): void } } }).body?.collider(0).setEnabled(on); };
function popHit(p: Prop, h: HitInfo, w: WorldApi): boolean {
  if (h.source === 'script') return false; if (h.source === 'fire') return true; if (p.state.down && h.source === 'bullet') return true; const s = p.state; s.n = (s.n ?? 0) + 1; w.audio.play('clank', { pos: h.point, pitch: 0.9 + s.n * 0.15 }); w.fx.burst(h.point, 'sparks', 5, 0.7);
  if (h.source === 'blast' || h.damage >= 200 || s.n >= 4) { w.bonus(h.point, 'STAY DOWN', 40); const o = detach(p, 'flap'); if (o) w.debris(o, { vel: knock(h, 5, 6), mass: 5 }); w.destroy(p, h); return true; }
  w.bonus(h.point, ['TIMBER', 'AGAIN', 'STUBBORN'][s.n - 1]!, s.n * 5); s.down = true; s.vf = 9; solid(p, false); w.after(rand(1.1, 2), () => { if (!p.alive) return; s.down = false; w.audio.play('servo', { pos: p.center, gain: 0.6 }); w.audio.play('squeak', { pos: p.center, gain: 0.4, pitch: 1.6 }); w.after(0.18, () => { if (p.alive) solid(p, true); }); }); return true;
}
function popAnim(p: Prop, dt: number) { const s = p.state, f = spun(p, 'flap'); if (!f || (s.a === undefined && !s.down)) return; s.a ??= 0; if (s.down) { s.vf = (s.vf ?? 0) + 30 * dt; s.a += s.vf * dt; if (s.a > 1.5) { s.a = 1.5; s.vf *= -0.35; } } else { s.vf = ((s.vf ?? 0) - s.a * 420 * dt) * (1 - 14 * dt); s.a += s.vf * dt; } f.rotation.x = -s.a; }

// ── bowling pin ──
const pinProf = curve([[0.026, 0], [0.034, 0.02], [0.058, 0.11], [0.052, 0.17], [0.024, 0.25], [0.032, 0.325], [0.024, 0.365], [0, 0.38]], 13);
function bowling() { const k = kit(); k.plain('gloss', '#fdfbf4', lathe(pinProf, 11)); for (const y of [0.232, 0.262]) k.plain('gloss', '#e01020', new THREE.CylinderGeometry(0.0285, 0.0295, 0.013, 11, 1, true), { p: [0, y, 0] }); return k.plain('gloss', '#e01020', new THREE.CylinderGeometry(0.029, 0.03, 0.008, 10), { p: [0, 0.004, 0] }).build(); }

const STEEL = { colors: [0x2b2f37, 0xffc800, 0xc4cad2], count: 9 };
export const TARGETS: PropDef[] = [
  { id: 'target_paper', name: 'Paper Target', value: 15, hp: 60, material: 'paper', mass: 8, fixed: true, instanced: true, variants: 3, burns: true, model: paper, colliders: [{ k: 'box', half: [0.32, 0.43, 0.02], p: [0, AIM, 0] }, { k: 'box', half: [0.32, 0.47, 0.02], p: [0, 0.47, -0.02] }], onHit: score, shatter: { colors: [0xfbf6e6, 0xe8202c, 0xb98448, 0xffd21f], count: 14 }, bursts: [['paper', 12]] },
  { id: 'target_steel', name: 'Steel Gong', value: 60, hp: 100, material: 'metal', mass: 20, fixed: true, model: steel, colliders: [{ k: 'cyl', r: 0.255, h: 0.05, p: [0, 1.06, 0], axis: 'z' }, { k: 'box', half: [0.44, 0.03, 0.03], p: [0, 1.47, 0] }, { k: 'box', half: [0.03, 0.72, 0.2], p: [0.42, 0.72, 0] }, { k: 'box', half: [0.03, 0.72, 0.2], p: [-0.42, 0.72, 0] }], onHit: steelHit, onUpdate: swing, shatter: STEEL },
  { id: 'target_spinner', name: 'Dizzy Lizzy', value: 60, hp: 100, material: 'metal', mass: 20, fixed: true, model: spinner, colliders: [{ k: 'cyl', r: 0.13, h: 0.05, p: [0, HUB + 0.33, 0], axis: 'z' }, { k: 'cyl', r: 0.11, h: 0.05, p: [0, HUB - 0.3, 0], axis: 'z' }, { k: 'box', half: [0.21, 0.2, 0.03], p: [0, HUB, 0] }, { k: 'box', half: [0.2, 0.36, 0.1], p: [0, 0.36, 0] }], onHit: spinHit, onUpdate: (p, dt) => { const s = p.state; if (!s.w) return; const o = spun(p, 'spin'); if (o) o.rotation.x += s.w * dt; s.w *= 1 - 0.55 * dt; if (Math.abs(s.w) < 0.15) s.w = 0; }, shatter: STEEL },
  { id: 'target_popup', name: 'Mister Persistent', value: 60, hp: 100, material: 'metal', mass: 20, fixed: true, variants: 3, model: popup, colliders: [{ k: 'box', half: [0.22, 0.42, 0.015], p: [0, 0.6, 0] }, { k: 'box', half: [0.28, 0.08, 0.15], p: [0, 0.08, -0.02] }], onHit: popHit, onUpdate: popAnim, shatter: STEEL },
  { id: 'bowling_pin', name: 'Bowling Pin', value: 10, hp: 14, material: 'wood', mass: 1.5, instanced: true, model: bowling, colliders: [...upright(0.045, 0.38, 0.034)], onDestroy: (p, h, w) => { const n = streak(w, 'pins', 1.2); if (n === 6) { w.bonus(p.center, 'STRIKE', 150); w.audio.play('ui_fanfare', { gain: 0.5 }); } w.audio.play('clank', { pos: p.center, gain: 0.7, pitch: rand(1.3, 1.7) }); return smash(p, h, w, { colors: [0xfdfbf4, 0xfdfbf4, 0xe01020, 0xe0b878], count: 7, power: 1.2 }); } },
];
