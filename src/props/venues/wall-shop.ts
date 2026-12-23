import * as THREE from 'three';
import type { ColliderSpec, HitInfo, Prop, PropDef, V3, WorldApi } from '../../core/types';
import { signMaterial } from '../../core/mats';
import type { Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { compact } from '../boom/compact';
import { allow, fling, sc, strut, toss, v3, world } from '../boom/kit';
import { smash, streak } from '../smash/util';
import { drive, flatDir, GOLD, IRON, PLASTER, RED, TIMBER, TIMBER2, YEL } from './wall-kit';

/** Everything on the wall that is for sale, for show or for hanging up. */
const box = (x: number, y: number, z: number, px = 0, py = y, pz = 0, rx?: number): ColliderSpec => ({ k: 'box', half: [x, y, z], p: [px, py, pz], ...(rx && { rx }) });

// ───────── teeth ─────────
function merlon() {
  const s = sc(), G: Surf = ['matte', '#a39d8f'], C: Surf = ['matte', '#cfc8b6'], D: Surf = ['matte', '#2b2926']; s.box(G, 0.98, 0.68, 0.44, { p: [0, 0.34, 0] }); 
  s.box(C, 1.08, 0.07, 0.54, { p: [0, 0.7, 0] }); s.profile(C, [[-0.25, 0], [0.25, 0], [0.09, 0.13], [-0.09, 0.13]], 1.02, { p: [0, 0.735, 0] }); // a hundred and ten of them: what is flat stays flat
  for (const [z, r] of [[-0.224, Math.PI], [0.224, 0]] as const) { for (const y of [0.22, 0.46]) s.geo(['matte', '#8b8577'], new THREE.PlaneGeometry(0.98, 0.02), { p: [0, y, z], r: [0, r, 0] }); for (const [w, h] of [[0.1, 0.3], [0.19, 0.08]] as const) s.geo(D, new THREE.PlaneGeometry(w, h), { p: [0, 0.4, z * 1.03], r: [0, r, 0] }); } return s.build();
}
// ───────── lanterns ─────────
const strings = new WeakMap<WorldApi, Map<string, Prop[]>>();
const chainOf = (w: WorldApi, s: string) => { let m = strings.get(w); if (!m) strings.set(w, (m = new Map())); let l = m.get(s); if (!l) m.set(s, (l = [])); return l; };
function lantern(v: number) {
  const s = sc(), c: Surf = v ? ['paint', '#f0b23a'] : ['paint', '#e2301f'], d: Surf = v ? ['paint', '#d3902a'] : ['paint', '#b82316']; s.cyl(['matte', '#3a2a20'], 0.008, 0.008, 0.2, { p: [0, 0.74, 0] }, 'y', 4);
  const P = [[0.11, 0.18], [0.21, 0.25], [0.255, 0.38], [0.21, 0.51], [0.11, 0.58]] as const; for (let i = 0; i < 4; i++) s.lathe(i % 3 ? c : d, [P[i]!, P[i + 1]!], undefined, 8); for (const y of [0.17, 0.59]) s.cyl(GOLD, 0.12, 0.12, 0.05, { p: [0, y, 0] }, 'y', 8); s.sphere(['glow', new THREE.Color(1.7, 1, 0.35) as unknown as string], 0.09, { p: [0, 0.16, 0] }, 6);
  s.cyl(v ? RED : GOLD, 0.014, 0.035, 0.17, { p: [0, 0.075, 0] }, 'y', 5); return s.build();
}
function lightsOut(p: Prop, _h: HitInfo, w: WorldApi) {
  const l = chainOf(w, p.state.s), i = l.indexOf(p), c = p.center.clone(), col = p.variant ? 0xf0b23a : 0xe2301f; w.audio.play('fuel_catch', { pos: c, gain: 0.5, pitch: 1.7 }); w.fx.burst(c, 'embers', 14, 1); w.fx.burst(c, 'paper', 8, 0.8); w.fx.explosion(c, 'small', 0.45);
  if (allow(w, 'lantern', 5, 1)) fling(w, `lantern${p.variant}`, () => lantern(p.variant), p.pos, v3(rand(-0.4, 0.4), 0.3, rand(-0.4, 0.4)), { life: 3, mass: 0.6, burning: true, spin: 2 }); else w.fx.shatter({ center: c, size: v3(0.4, 0.4, 0.4), material: 'paper', colors: [col], count: 6, power: 0.8 });
  if (i < 0) return true; for (const k of [i - 1, i + 1]) w.after(0.22, () => { const q = l[k]; if (q?.alive) w.destroy(q, { source: 'chain', point: q.center }); });
  if (!l.some((q) => q.alive)) w.bonus(c, 'LIGHTS OUT', 150); if (i === l.length - 1) w.after(0.3, () => { for (const q of w.near(c, 4.5)) if (q.def.id.startsWith('firework')) { w.fx.tracer(c, q.center, 0xffb040, 0.6); w.ignite(q); break; } }); return true;
}
// ───────── kites ─────────
const KITE = [['#e2301f', '#f4b81f'], ['#2f7fd0', '#f6f2e8'], ['#f4b81f', '#e2301f'], ['#3aa86a', '#f6f2e8'], ['#e8563a', '#f4b81f']] as const, SPOTS: readonly V3[] = [[-0.72, 1.1, 0.2], [0.02, 1.5, 0.14], [0.76, 1.12, 0.2], [-0.42, 0.52, 0.34], [0.42, 0.5, 0.34]];
/** Diamond, box, two plain birds without a face between them, and a very long one made of discs. */
function kite(i: number, at: V3 = [0, 0, 0], s = sc()) {
  const [a, b] = KITE[i]!.map((c): Surf => ['paint', c]) as [Surf, Surf], tri = (m: Surf, p: number[]) => { const g = new THREE.BufferGeometry(), q = [...p, ...p.slice(0, 3), ...p.slice(6, 9), ...p.slice(3, 6)]; g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); s.geo(m, g, { p: at }); };
  if (i === 0) { tri(a, [-0.36, 0.1, 0, 0, 0.1, 0.05, 0, 0.5, 0]); tri(b, [0, 0.1, 0.05, 0.36, 0.1, 0, 0, 0.5, 0]); tri(b, [-0.36, 0.1, 0, 0, -0.45, 0, 0, 0.1, 0.05]); tri(a, [0, 0.1, 0.05, 0, -0.45, 0, 0.36, 0.1, 0]); for (let k = 0; k < 3; k++) s.box(k % 2 ? a : b, 0.12, 0.05, 0.01, { p: [at[0] + (k % 2 ? 0.04 : -0.03), at[1] - 0.55 - k * 0.1, at[2]] }); }
  else if (i === 1) for (const y of [-0.22, 0.22]) for (let k = 0; k < 4; k++) s.box(k % 2 ? a : b, 0.4, 0.2, 0.012, { p: [at[0] + Math.sin(k * 1.571) * 0.2, at[1] + y, at[2] + Math.cos(k * 1.571) * 0.2], r: [0, k * 1.571, 0] });
  else if (i < 4) { tri(a, [-0.55, 0.22, -0.06, 0, -0.05, 0.05, 0, 0.16, 0.05]); tri(a, [0.55, 0.22, -0.06, 0, 0.16, 0.05, 0, -0.05, 0.05]); tri(b, [-0.15, -0.36, 0, 0.15, -0.36, 0, 0, 0.02, 0.05]); tri(b, [-0.05, 0.14, 0.05, 0.05, 0.14, 0.05, 0, 0.28, 0.05]); }
  else for (let k = 0; k < 9; k++) s.cyl(k % 2 ? a : b, 0.12 - k * 0.006, 0.12 - k * 0.006, 0.015, { p: [at[0] + Math.sin(k * 0.8) * 0.06, at[1] + 0.36 - k * 0.1, at[2] + k * 0.02], r: [0.5, 0, 0] }, 'z', 8); return s;
}
const flying = [0, 1, 2, 3, 4].map((i) => { let o: THREE.Object3D | null = null; return () => (o ??= compact(kite(i).build())).clone(true); });
const frame = () => { const s = sc(); for (const x of [-1.02, 1.02]) { strut(s, TIMBER, [x, 0, 0.5], [x * 0.94, 2, 0], 0.07); strut(s, TIMBER, [x, 0, -0.5], [x * 0.94, 2, 0], 0.07); } for (const [y, z] of [[1.98, 0], [1.2, 0.2], [0.55, 0.37]] as const) s.box(TIMBER2, 2.06, 0.07, 0.07, { p: [0, y, z] }); return s; };
const stand = () => { const s = frame(); SPOTS.forEach((p, i) => kite(i, p, s)); s.sign('KITES\nHOLD ON TO THEM', 1.3, 0.42, { bg: '#f6f2e8', fg: '#b3261c', border: '#b3261c' }, { p: [0, 2.24, 0.02] }).box(TIMBER, 1.36, 0.48, 0.03, { p: [0, 2.24, -0.01] }); return s.build(); };
function letFly(p: Prop, h: HitInfo, w: WorldApi) {
  smash(p, h, w, { colors: [0x8a5d38, 0xf6f2e8, 0xb3261c], count: 14 }); w.audio.play('whoosh', { pos: p.center, gain: 0.8, pitch: 1.3 });
  SPOTS.forEach((at, i) => {
    const o = flying[i]!(), a = world(p, ...at), life = 2.1 + i * 0.35 + rand(0.3), sx = rand(-1, 1), far = v3(a.x + sx * 5 + 3, a.y + 8 + rand(2), a.z - 4 + rand(-3, 3)); o.position.copy(a); o.quaternion.copy(p.quat); w.scene.add(o);
    drive(w, (_dt, t) => { const u = Math.min(1, t / life), e = u * (2 - u); o.position.set(a.x + (far.x - a.x) * e + Math.sin(t * 3 + i) * 0.5 * u, a.y + (far.y - a.y) * e, a.z + (far.z - a.z) * e); o.rotation.set(-0.4, Math.sin(t * 2.3 + i) * 0.5, Math.sin(t * 5 + i) * 0.35); if (u < 1) return true; w.fx.burst(o.position, 'confetti', 14, 1.5); w.audio.play('pop', { pos: o.position, gain: 0.6, pitch: rand(0.9, 1.5) }); o.removeFromParent(); return false; });
  }); if (streak(w, 'kites', 6) === 3) w.bonus(p.center, 'NO STRINGS ATTACHED', 150); return true;
}
// ───────── wall, by the piece ─────────
const BRICKS: Surf[] = [['matte', '#8d8a80'], ['matte', '#a39d8f'], ['matte', '#7d786c']], brick = (v: number) => sc().box(BRICKS[v]!, 0.24, 0.11, 0.13, { p: [0, 0.055, 0] }).build();
function tray() {
  const s = sc(); s.box(TIMBER, 1.5, 0.06, 0.8, { p: [0, 0.8, 0.02], r: [0.2, 0, 0] }); for (const [x, z] of [[-0.68, 0.3], [0.68, 0.3], [-0.68, -0.3], [0.68, -0.3]] as const) s.box(TIMBER2, 0.07, z > 0 ? 0.74 : 0.86, 0.07, { p: [x, z > 0 ? 0.37 : 0.43, z] }); s.box(TIMBER2, 1.54, 0.1, 0.05, { p: [0, 0.76, 0.41], r: [0.2, 0, 0] });
  for (let i = 0; i < 10; i++) { const x = -0.6 + (i % 5) * 0.3, z = i < 5 ? 0.2 : -0.18, y = 0.86 - z * 0.2; s.box(BRICKS[i % 3]!, 0.24, 0.11, 0.14, { p: [x, y + 0.04, z], r: [0.2, Math.sin(i * 7) * 0.25, 0] }); strut(s, ['matte', '#e8e0cc'], [x + 0.05, y + 0.08, z], [x + 0.05, y + 0.27, z - 0.02], 0.012); s.box(['paint', i % 3 ? '#fff6e0' : '#ffd23f'], 0.12, 0.07, 0.01, { p: [x + 0.11, y + 0.24, z - 0.02] }); }
  s.box(['matte', '#b98a5a'], 0.9, 0.42, 0.44, { p: [0, 0.21, -0.02] }).sign('BRICKS, NEW\n1000 PCS', 0.7, 0.28, { bg: '#b98a5a', fg: '#3a2414' }, { p: [0, 0.22, 0.206] }); s.box(TIMBER2, 0.05, 0.75, 0.05, { p: [-0.6, 1.2, -0.36] }).box(TIMBER2, 0.05, 0.75, 0.05, { p: [0.6, 1.2, -0.36] }).box(TIMBER, 1.5, 0.46, 0.03, { p: [0, 1.62, -0.36] }).sign('GENUINE PIECE $9.99\nWHILE STOCKS LAST', 1.42, 0.4, { bg: '#fff6e0', fg: '#b3261c' }, { p: [0, 1.62, -0.342] }); return s.build();
}
// ───────── telescope and turnstile ─────────
const head = () => sc().cyl(['paint', '#2f7a6c'], 0.13, 0.13, 0.5, { p: [0, 1.42, 0.05] }, 'z', 12).cyl(['chrome', '#cfd6da'], 0.17, 0.15, 0.14, { p: [0, 1.42, 0.36] }, 'z', 12).cyl(['matte', '#16202a'], 0.14, 0.14, 0.02, { p: [0, 1.42, 0.43] }, 'z', 12).cyl(['chrome', '#cfd6da'], 0.09, 0.09, 0.14, { p: [0, 1.42, -0.26] }, 'z', 10).box(['paint', '#2f7a6c'], 0.2, 0.3, 0.24, { p: [0, 1.24, 0] }).box(['chrome', '#cfd6da'], 0.08, 0.1, 0.02, { p: [0, 1.24, -0.13] });
const scope = () => { const s = head(); s.cyl(IRON, 0.055, 0.07, 1.05, { p: [0, 0.6, 0] }, 'y', 8).cyl(IRON, 0.22, 0.26, 0.1, { p: [0, 0.05, 0] }, 'y', 10).box(YEL, 0.34, 0.2, 0.02, { p: [0, 0.82, -0.08] }).sign('50c\nTHE VIEW', 0.32, 0.18, { bg: '#f4b81f', fg: '#1b1a1c' }, { p: [0, 0.82, -0.093], r: [0, Math.PI, 0] }); return s.build(); };
let digits: THREE.Texture | null = null;
/** Ten numbers round a drum, and one of them facing you. */
function drum(x: number, name = '') {
  if (!digits) { const c = document.createElement('canvas'); c.width = 32; c.height = 320; const g = c.getContext('2d')!; g.fillStyle = '#17181b'; g.fillRect(0, 0, 32, 320); g.fillStyle = '#fff6e0'; g.font = 'bold 27px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) g.fillText(String(i), 16, 304 - i * 32); digits = new THREE.CanvasTexture(c); digits.colorSpace = THREE.SRGBColorSpace; digits.userData.shared = true; }
  const g = new THREE.CylinderGeometry(0.09, 0.09, 0.07, 20, 1, true), uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, signMaterial(digits)); m.position.set(x, 0, 0); if (name) m.name = name; return m;
}
const arms = () => { const s = sc('arms'); for (let i = 0; i < 3; i++) { const a = i * 2.094; strut(s, ['chrome', '#d8dde2'], [0, 0, 0], [Math.cos(a) * 0.62, Math.sin(a) * 0.62 * 0.7, Math.sin(a) * 0.44], 0.045); s.sphere(RED, 0.045, { p: [Math.cos(a) * 0.62, Math.sin(a) * 0.434, Math.sin(a) * 0.44] }, 8); } return s.build(); };
function gate() {
  const s = sc(); s.rbox(['paint', '#b3261c'], 0.34, 0.92, 0.5, 0.04, { p: [0, 0.46, 0] }).box(['steel', '#a9b0b4'], 0.4, 0.05, 0.56, { p: [0, 0.94, 0] }).box(IRON, 0.42, 0.05, 0.6, { p: [0, 0.025, 0] }).rbox(IRON, 0.34, 0.22, 0.24, 0.03, { p: [0, 1.07, -0.04] }).sign('ONE AT A TIME', 0.3, 0.1, { bg: '#fff6e0', fg: '#b3261c' }, { p: [0, 0.74, 0.252] });
  const g = s.build(), a = arms(); a.position.set(0.24, 0.8, 0); g.add(a); const d = new THREE.Group(); d.position.set(0, 1.07, 0.02); d.add(drum(0.08, 'ones'), drum(0), drum(-0.08)); g.add(d); return g;
}
const visits = new WeakMap<WorldApi, number>();
function visit(p: Prop, h: HitInfo, w: WorldApi) {
  if (h.source === 'fire') return; if (h.source === 'bullet' && w.time - (p.state.t0 ?? -1) < 0.03) return; p.state.t0 = w.time; p.state.v = (p.state.v ?? 0) + 7 + Math.min(12, h.damage * 0.1); p.state.n = (p.state.n ?? 0) + 1; w.audio.play('clank', { pos: p.center, gain: 0.5, pitch: 1.5 }); w.audio.play('tick', { pos: p.center, gain: 0.7 });
  const n = (visits.get(w) ?? 0) + 1; visits.set(w, n); if (n === 10) w.bonus(p.center, 'ATTENDANCE IS UP', 100);
}
// ───────── stalls ─────────
const AW = [['SOUVENIRS', '#d8342b', '#fff3e0'], ['GENUINE BRICKS', '#3b7f74', '#fff3e0'], ['TEAPOTS. MOSTLY WHOLE.', '#e0a02e', '#fff3e0'], ['T-SHIRTS: I PAID TWICE', '#2f6fb0', '#fff3e0'], ['CROCKERY', '#c4452f', '#ffe08a'], ['HEAD OFFICE', '#4a4f5a', '#c9c2b0'], ['TICKETS. NO REFUNDS.', '#d8342b', '#fff3e0']] as const, W = 3.5, SL = Math.hypot(1.7, 0.6), TI = Math.atan2(0.6, 1.7);
function awning(v: number, burnt = false) {
  const [text, a, b] = AW[v]!, s = sc(); for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) { s.box(TIMBER, 0.1, 2.9, 0.1, { p: [x, 1.45, -0.8] }).box(TIMBER, 0.1, 2.3, 0.1, { p: [x, 1.15, 0.75] }); } if (burnt) return s.build(); s.box(TIMBER2, W, 0.08, 0.08, { p: [0, 2.86, -0.8] }).box(TIMBER2, W, 0.08, 0.08, { p: [0, 2.28, 0.75] });
  const n = 10, w = (W + 0.2) / n; for (let i = 0; i < n; i++) { const x = -(W + 0.2) / 2 + (i + 0.5) * w, m: Surf = ['matte', i % 2 ? b : a]; s.box(m, w, 0.035, SL + 0.24, { p: [x, 2.64, 0.02], r: [TI, 0, 0] }); s.geo(m, new THREE.CylinderGeometry(w / 2, w / 2, 0.025, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), { p: [x, 2.26, 0.97] }); s.box(m, w, 0.1, 0.025, { p: [x, 2.29, 0.965] }); }
  s.box(TIMBER, W * 0.86, 0.52, 0.06, { p: [0, 3.08, 0.02] }).sign(text, W * 0.83, 0.46, { bg: a, fg: '#fff6e0', border: '#ffd27a' }, { p: [0, 3.08, 0.055] }); for (const x of [-1.1, 1.1]) s.box(TIMBER2, 0.06, 0.6, 0.06, { p: [x, 2.85, -0.03] }); return s.build();
}
const cloth = (v: number) => () => { const [, a, b] = AW[v]!, s = sc(); for (let i = 0; i < 6; i++) s.box(['matte', i % 2 ? b : a], 0.37, 0.03, 1.8, { p: [-0.92 + i * 0.37, 2.64, 0.02], r: [TI, 0, Math.sin(i) * 0.06] }); return s.build(); };

export const SHOP: PropDef[] = [
  { id: 'wall_merlon', name: 'Merlon, Plaster', value: 40, hp: 45, material: 'concrete', mass: 40, fixed: true, instanced: true, model: merlon, colliders: [box(0.5, 0.4, 0.23)], onDestroy: (p, h, w) => { if (streak(w, 'merlon', 4) === 10) w.bonus(p.center, 'PRE-RUINED', 200); return smash(p, h, w, { colors: [Number(PLASTER.replace('#', '0x')), 0xf6f2e8, 0xa39d8f], count: 11, power: 1.4, bursts: [['dust', 12]] }); } },
  { id: 'wall_lantern', name: 'Paper Lantern', value: 45, hp: 4, material: 'paper', mass: 0.6, fixed: true, instanced: true, variants: 2, model: lantern, colliders: [{ k: 'cyl', r: 0.27, h: 0.62, p: [0, 0.36, 0] }], onSpawn: (p, w) => { if (p.state.s) chainOf(w, p.state.s).push(p); }, onDestroy: lightsOut },
  { id: 'wall_kites', name: 'Kite Stand', value: 600, hp: 60, material: 'wood', mass: 40, fixed: true, model: stand, colliders: [box(1.05, 1.02, 0.12, 0, 1.02, 0.12, -0.18), box(0.7, 0.26, 0.05, 0, 2.22)], onDestroy: letFly },
  { id: 'wall_chunks', name: 'Pieces of Wall, Genuine', value: 400, hp: 50, material: 'wood', mass: 45, fixed: true, model: tray, colliders: [box(0.78, 0.5, 0.42), box(0.76, 0.26, 0.05, 0, 1.6, -0.36)], onDestroy: (p, h, w) => {
    const d = flatDir(h); for (let i = 0; i < 6; i++) toss(p, w, `brick${i % 3}`, () => brick(i % 3), { at: [-0.55 + i * 0.22, 0.9, 0], vel: v3(d.x * 3 + rand(-1.6, 1.6), rand(3, 5.5), d.z * 3 + rand(-1.6, 1.6)), life: 6, mass: 3 }); toss(p, w, 'bricks-new', () => sc().box(['matte', '#b98a5a'], 0.9, 0.42, 0.44, { p: [0, 0.21, 0] }).sign('BRICKS, NEW\n1000 PCS', 0.7, 0.28, { bg: '#b98a5a', fg: '#3a2414' }, { p: [0, 0.22, 0.222] }).build(), { vel: v3(d.x * 1.4, 3.4, d.z * 1.4), spinV: v3(rand(-1, 1), rand(-2, 2), 0), life: 11, mass: 20, collider: { k: 'box', half: [0.45, 0.21, 0.22], p: [0, 0.21, 0] } });
    w.audio.play('break_concrete', { pos: p.center, gain: 0.8, pitch: 1.2 }); if (streak(w, 'chunks', 30) === 3) w.bonus(p.center, 'PROVENANCE: UNCLEAR', 200); return smash(p, h, w, { colors: [0x8a5d38, 0x8d8a80, 0xfff6e0], count: 14, bursts: [['dust', 14]] }); } },
  { id: 'wall_scope', name: 'Coin Telescope', value: 480, hp: 90, material: 'metal', mass: 90, fixed: true, instanced: true, model: scope, colliders: [box(0.18, 0.62, 0.18), box(0.2, 0.24, 0.36, 0, 1.38, 0.06)], onHit: (_p, h, w) => { if (h.source === 'bullet') w.fx.burst(h.point, 'coins', 2, 0.8); }, onDestroy: (p, h, w) => {
    toss(p, w, 'scope-head', () => head().build(), { vel: v3(h.dir.x * 5 + rand(-1, 1), 7, h.dir.z * 5), spinV: v3(rand(-4, 4), 16, rand(-4, 4)), mass: 14, life: 7, collider: { k: 'box', half: [0.14, 0.16, 0.36], p: [0, 1.36, 0.06] } }); w.fx.burst(p.center, 'coins', 40, 1.8); w.audio.play('ding', { pos: p.center, pitch: 1.1 }); w.audio.play('cash', { pos: p.center, gain: 0.7 }); return smash(p, h, w, { colors: [0x3b3c42, 0x2f7a6c], count: 9, bursts: [['sparks', 14]] }); } },
  { id: 'wall_turnstile', name: 'Turnstile', value: 420, hp: 140, material: 'metal', mass: 160, fixed: true, model: gate, colliders: [box(0.21, 0.6, 0.3)], onHit: visit, onUpdate: (p, dt) => { const v: number = p.state.v ?? 0, n: number = p.state.n ?? 0, s: number = p.state.s ?? 0; if (v < 0.05 && Math.abs(n - s) < 0.01) return; p.state.v = v * Math.exp(-dt * 1.6); p.state.s = s + (n - s) * Math.min(1, dt * 9); const a = (p.state.arms ??= p.object?.getObjectByName('arms')) as THREE.Object3D | undefined, o = (p.state.ones ??= p.object?.getObjectByName('ones')) as THREE.Object3D | undefined; if (a) a.rotation.x += v * dt; if (o) o.rotation.x = p.state.s * 0.6283; },
    onDestroy: (p, h, w) => { toss(p, w, 'gate-arms', () => { const g = arms(); g.name = ''; return g; }, { at: [0.24, 0.8, 0], vel: v3(h.dir.x * 5, 6, h.dir.z * 5 + rand(-1, 1)), spin: 14, life: 7, mass: 9 }); w.fx.burst(p.center, 'coins', 18, 1.5); return smash(p, h, w, { colors: [0xb3261c, 0xa9b0b4, 0x3b3c42], count: 14, bursts: [['sparks', 20]] }); } },
  { id: 'wall_awning', name: 'Awning With Opinions', value: 90, hp: 70, material: 'wood', mass: 40, fixed: true, burns: true, variants: AW.length, model: awning, colliders: [box(W / 2, 0.05, SL / 2, 0, 2.64, 0, TI), box(W * 0.43, 0.27, 0.05, 0, 3.08, 0.02), ...[-1, 1].flatMap((k) => [box(0.06, 1.45, 0.06, k * (W / 2 - 0.06), 1.45, -0.8), box(0.06, 1.15, 0.06, k * (W / 2 - 0.06), 1.15, 0.75)])], onDestroy: (p, h, w) => {
    const d = flatDir(h); for (const k of [-1, 1]) toss(p, w, `cloth${p.variant}`, cloth(p.variant), { at: [k * 0.9, 0, 0], vel: v3(d.x * 2 + k * 0.8, 3.4, d.z * 2), spinV: v3(rand(-1.6, 1.6), rand(-1, 1), k * 1.5), life: 6, mass: 6, burning: p.burning }); toss(p, w, 'aw-posts', () => awning(0, true), { vel: v3(d.x * 1.4, 0.8, d.z * 1.4), spinV: v3(d.z * 1.7, 0, -d.x * 1.7), life: 7, mass: 24 }); w.audio.play('wood_creak', { pos: p.center, gain: 0.6, pitch: 1.3 }); return smash(p, h, w, { colors: [Number(AW[p.variant]![1].replace('#', '0x')), 0xfff3e0, 0x8a5d38], count: 12 }); } },
];
