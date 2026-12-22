import * as THREE from 'three';
import type { Xf } from '../../core/sculpt';
import type { HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import './party-art';
import { art } from './atlas';
import { curve, fringe, kit, Kit, type Pt } from './kit';
import { at, detach, knock, rand, repeat, rvel, smash, spun, stages, streak, upright } from './util';

const lathe = (p: readonly Pt[], seg: number) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), seg);
const FIESTA = ['#ff2f7a', '#ffd21f', '#18b8f0', '#2fcf4a', '#ff7a14', '#8f35f0'], FHEX = FIESTA.map((c) => parseInt(c.slice(1), 16));

// ── pinatas ──
/** Tiers of cut crepe around a limb; colours cycle from `o`. */
function tiers(k: Kit, rx: number, rz: number, y0: number, y1: number, n: number, o: number, t?: Xf, strips = 18, cols = FIESTA, taper = 1) {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const f = 1 - (1 - taper) * (i / Math.max(1, n - 1)); k.art('matte', 'white', fringe(rx * f, rz * f, y0 + (i + 1) * h, h * 1.45, Math.min(rx, rz) * 0.16, strips, cols[(o + i) % cols.length]!), t); }
}
function burro(o: number, rows = 1) {
  const k = kit(), n = (x: number) => Math.round(x * rows);
  k.plain('matte', '#7a1f9a', new THREE.BoxGeometry(0.27, 0.27, 0.6), { p: [0, 0.47, -0.02] }); tiers(k, 0.15, 0.33, 0.33, 0.62, n(4), o, { p: [0, 0, -0.02] }, 30 * Math.ceil(rows));
  for (const x of [-0.095, 0.095]) for (const z of [-0.23, 0.2]) { k.plain('matte', '#5a1a7a', new THREE.BoxGeometry(0.075, 0.34, 0.075), { p: [x, 0.17, z] }); tiers(k, 0.047, 0.047, 0.03, 0.36, n(4), o + (z > 0 ? 1 : 3), { p: [x, 0, z] }, 10); k.plain('matte', '#2a2230', new THREE.BoxGeometry(0.1, 0.045, 0.1), { p: [x, 0.022, z] }); }
  const neck: Xf = { p: [0, 0.55, 0.24], r: [0.5, 0, 0] }; k.plain('matte', '#7a1f9a', new THREE.BoxGeometry(0.13, 0.3, 0.14), { p: [0, 0.66, 0.3], r: [0.5, 0, 0] }); tiers(k, 0.078, 0.085, -0.02, 0.3, n(4), o + 2, neck, 16);
  const head: Xf = { p: [0, 0.85, 0.36], r: [1.95, 0, 0] }; k.plain('matte', FIESTA[(o + 1) % 6]!, new THREE.BoxGeometry(0.135, 0.3, 0.14), { p: [0, 0.83, 0.44], r: [1.95, 0, 0] }); tiers(k, 0.08, 0.08, -0.08, 0.2, n(3), o + 4, head, 16);
  k.plain('matte', '#fff4e0', new THREE.BoxGeometry(0.14, 0.1, 0.13), { p: [0, 0.765, 0.585], r: [1.95, 0, 0] }); for (const s of [-1, 1]) { k.plain('matte', '#30202c', new THREE.BoxGeometry(0.026, 0.02, 0.02), { p: [s * 0.036, 0.775, 0.638] }); k.plain('satin', '#ffffff', new THREE.CylinderGeometry(0.036, 0.036, 0.02, 12).rotateZ(Math.PI / 2), { p: [s * 0.088, 0.865, 0.44] }).plain('satin', '#14101a', new THREE.CylinderGeometry(0.02, 0.02, 0.026, 10).rotateZ(Math.PI / 2), { p: [s * 0.09, 0.86, 0.452] });
    k.plain('matte', FIESTA[(o + 3) % 6]!, new THREE.ConeGeometry(0.04, 0.21, 5), { p: [s * 0.055, 1.0, 0.33], r: [-0.15, 0, -s * 0.28] }).plain('matte', '#fff4e0', new THREE.ConeGeometry(0.022, 0.15, 4), { p: [s * 0.057, 0.99, 0.352], r: [-0.12, 0, -s * 0.28] }); }
  for (let i = 0; i < 7; i++) k.plain('matte', i % 2 ? '#ffd21f' : '#14101a', new THREE.BoxGeometry(0.035, 0.11, 0.05), { p: [0, 0.93 - i * 0.052, 0.27 - i * 0.03 + (i < 2 ? 0.03 : 0)], r: [0.5 + (i % 2) * 0.3, 0, 0] });
  k.crate('matte', 'serape', 0.335, 0.02, 0.26, { p: [0, 0.632, -0.03] }); for (const s of [-1, 1]) { k.panel('matte', 'serape', 0.26, 0.2, { p: [s * 0.182, 0.54, -0.03], r: [0, s * Math.PI / 2, 0] }); k.art('matte', 'white', fringe(0.001, 0.13, 0.44, 0.06, 0.004, 14, '#fff4e0'), { p: [s * 0.183, 0, -0.03] }); }
  k.plain('matte', '#5a1a7a', new THREE.CylinderGeometry(0.014, 0.014, 0.17, 5), { p: [0, 0.55, -0.39], r: [0.6, 0, 0] }); tiers(k, 0.02, 0.02, 0.32, 0.5, n(2), o, { p: [0, 0, -0.44] }, 8);
  k.plain('satin', '#d8c08a', new THREE.TorusGeometry(0.03, 0.007, 5, 10), { p: [0, 0.665, 0] }).plain('satin', '#b9a27a', new THREE.CylinderGeometry(0.009, 0.009, 0.44, 5), { p: [0, 0.89, 0] }); return k;
}
function sombrero(k: Kit, p: readonly [number, number, number], s: number, c = '#ffd21f', c2 = '#e8202c', tilt = 0.15) { k.plain('matte', c, lathe([[0, 0], [0.24, 0], [0.3, 0.05], [0.31, 0.055], [0.23, 0.02], [0.105, 0.02], [0.1, 0.1], [0.07, 0.19], [0, 0.2]], 20), { p, s, r: [0, 0, tilt] }).plain('matte', c2, lathe([[0.107, 0.02], [0.105, 0.055], [0.1, 0.055]], 16), { p, s: s * 1.02, r: [0, 0, tilt] }).plain('matte', c2, lathe([[0.3, 0.048], [0.318, 0.056], [0.3, 0.06]], 20), { p, s, r: [0, 0, tilt] }); }
function starPinata() {
  const k = kit(), c = 0.62; k.plain('matte', '#ff2f7a', new THREE.IcosahedronGeometry(0.2, 2), { p: [0, c, 0] });
  const P: Xf[] = []; for (let i = 0; i < 5; i++) P.push({ p: [0, c, 0], r: [0, 0, (i / 5) * Math.PI * 2] }); P.push({ p: [0, c, 0], r: [Math.PI / 2, 0, 0] }, { p: [0, c, 0], r: [-Math.PI / 2, 0, 0] });
  P.forEach((t, i) => { const short = i > 4 ? 0.7 : 1; for (let b = 0; b < 5; b++) { const r0 = 0.125 * (1 - b / 5), r1 = 0.125 * (1 - (b + 1) / 5), y = 0.15 + b * 0.072 * short; k.plain('foil', FIESTA[(i + b) % 6]!, new THREE.CylinderGeometry(r1, r0, 0.072 * short, 10, 1), offset(t, y + 0.036 * short)); if (b < 4) k.art('matte', 'white', fringe(r0 * 1.02, r0 * 1.02, y + 0.05 * short, -0.045, 0.012, 14, FIESTA[(i + b + 2) % 6]!), t); }
    const end = 0.15 + 0.36 * short; k.art('matte', 'white', fringe(0.008, 0.008, end - 0.005, -0.12, 0.035, 9, FIESTA[(i + 4) % 6]!), t); });
  tiers(k, 0.2, 0.2, c - 0.09, c + 0.1, 3, 1, undefined, 22, ['#ffd21f', '#ff2f7a', '#18b8f0']); k.plain('satin', '#d8c08a', new THREE.TorusGeometry(0.025, 0.006, 5, 10), { p: [0, c + 0.66, 0] }); return k.build();
}
/** Slide along a rotated axis from the same centre. */
function offset(t: Xf, y: number): Xf { const v = new THREE.Vector3(0, y, 0).applyEuler(new THREE.Euler(...t.r as [number, number, number])).add(new THREE.Vector3(...t.p as [number, number, number])); return { p: [v.x, v.y, v.z], r: t.r }; }
function cactusPinata() {
  const G = ['#1fae4a', '#38d060', '#149a3e'], k = kit(); k.plain('matte', '#0f7a30', lathe(curve([[0.12, 0.08], [0.16, 0.2], [0.17, 0.6], [0.14, 0.82], [0.0, 0.94]], 10), 14)); tiers(k, 0.165, 0.165, 0.12, 0.8, 9, 0, undefined, 22, G); tiers(k, 0.13, 0.13, 0.8, 0.9, 1, 1, undefined, 18, G, 0.6);
  for (const s of [-1, 1]) { const y = s > 0 ? 0.36 : 0.46; k.plain('matte', '#0f7a30', new THREE.CapsuleGeometry(0.06, 0.12, 4, 9), { p: [s * 0.22, y, 0], r: [0, 0, Math.PI / 2] }).plain('matte', '#0f7a30', new THREE.CapsuleGeometry(0.06, 0.2, 4, 9), { p: [s * 0.3, y + 0.12, 0] }); tiers(k, 0.066, 0.066, y - 0.03, y + 0.26, 4, 1, { p: [s * 0.3, 0, 0] }, 12, G); for (let i = 0; i < 3; i++) k.plain('matte', FIESTA[i % 2 ? 1 : 0]!, new THREE.OctahedronGeometry(0.032), { p: [s * 0.3 + (i - 1) * 0.032, y + 0.31, (i % 2) * 0.03] }); }
  k.plain('matte', '#c8582a', lathe([[0, 0], [0.13, 0], [0.17, 0.11], [0.185, 0.11], [0.185, 0.15], [0, 0.14]], 14)); for (let i = 0; i < 8; i++) { const a = i * 0.785; k.plain('matte', '#ffd21f', new THREE.OctahedronGeometry(0.022), { p: [Math.cos(a) * 0.157, 0.065, Math.sin(a) * 0.157] }); }
  for (const s of [-1, 1]) k.plain('gloss', '#101018', new THREE.CylinderGeometry(0.055, 0.055, 0.02, 14).rotateX(Math.PI / 2), { p: [s * 0.063, 0.66, 0.195] }); k.plain('gloss', '#101018', new THREE.BoxGeometry(0.3, 0.016, 0.016), { p: [0, 0.69, 0.19] }); k.plain('matte', '#3a1208', new THREE.CapsuleGeometry(0.018, 0.1, 3, 7), { p: [-0.05, 0.565, 0.2], r: [0, 0, 1.3] }).plain('matte', '#3a1208', new THREE.CapsuleGeometry(0.018, 0.1, 3, 7), { p: [0.05, 0.565, 0.2], r: [0, 0, -1.3] });
  sombrero(k, [0, 0.89, 0], 1); k.plain('satin', '#d8c08a', new THREE.TorusGeometry(0.025, 0.006, 5, 10), { p: [-0.02, 1.11, 0] }); return k.build();
}
function giantPinata() { const k = burro(0, 2); sombrero(k, [0, 0.95, 0.36], 0.8, '#ffd21f', '#e8202c', 0.18); const g = k.build(), o = new THREE.Group(); g.scale.setScalar(2.68); g.name = 'burro'; o.add(g); return o; }
const LINES = ['SWEET', 'SUGAR RUSH', 'SPILL IT', 'CANDY CRIME'];
function pinataHit(p: Prop, h: HitInfo, w: WorldApi) {
  const big = p.def.id === 'pinata_giant'; if (h.source === 'fire') return; w.fx.burst(h.point, 'candy', big ? 10 : 6, 0.9, h.dir.clone().negate()); w.fx.burst(h.point, 'paper', 5, 0.7); w.audio.play('hit_candy', { pos: h.point, gain: 0.7, pitch: rand(0.9, 1.3) });
  stages(p, h, big ? [0.85, 0.7, 0.55, 0.4, 0.25, 0.1] : [0.66, 0.33], (i) => { w.fx.burst(h.point, 'candy', big ? 34 : 16, 1.3); w.fx.burst(p.center, 'confetti', big ? 24 : 10, 1); w.audio.play('pop', { pos: h.point, pitch: 0.8 + i * 0.1 }); w.audio.play('break_candy', { pos: h.point, gain: 0.7 }); if (big) { w.audio.play('party_horn', { pos: p.center, gain: 0.6, pitch: 0.8 + i * 0.12 }); w.bonus(h.point, LINES[i % 4]!, 50 * (i + 1)); w.shake(0.12); } });
}
function pinataDie(p: Prop, h: HitInfo, w: WorldApi) {
  const c = p.center.clone(), big = p.def.id === 'pinata_giant'; w.fx.explosion(c, 'candy', big ? 6 : 2); w.audio.play('party_horn', { pos: c, gain: 0.9, pitch: big ? 0.7 : rand(0.95, 1.25) }); w.audio.play('pop', { pos: c, pitch: 0.7 }); smash(p, h, w, { colors: p.def.id === 'pinata_cactus' ? [0x1fae4a, 0x38d060, 0xffd21f, 0xe8202c] : FHEX, count: big ? 44 : 18, power: big ? 1.7 : 1.3, bursts: [['candy', big ? 90 : 40], ['confetti', big ? 70 : 24]] });
  if (!big) { if (streak(w, 'pinata', 2.2) === 3) w.bonus(c, 'SUGAR HIGH', 300); return true; }
  w.slowmo(0.6, 0.3); w.shake(0.7); repeat(w, 7, 0.22, (i) => { const q = c.clone().add(rvel(1.2, 0.8)); w.fx.burst(q, 'candy', 45, 1.5); w.fx.burst(q, i % 2 ? 'confetti' : 'gumballs', 20, 1.2); w.audio.play(i === 6 ? 'party_horn' : 'pop', { pos: q, pitch: 0.7 + i * 0.1 }); }); w.bonus(c, 'DIABETES', 1000); return true;
}

// ── sweets ──
const CANDY = ['#ff2f4a', '#ffd21f', '#2fcf4a', '#18a8f0', '#ff7a14', '#c03af0', '#ffffff'];
function balls(k: Kit, n: number, r: number, R: number, y0: number, h: number, geo: () => THREE.BufferGeometry, prof?: (t: number) => number) { for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996, rr = (prof ? prof(t) : 1) * R; k.plain('gloss', CANDY[(i * 5) % 7]!, geo(), { p: [Math.cos(a) * rr, y0 + t * h, Math.sin(a) * rr], r: [i, i * 2, 0], s: r }); } }
function candyJar() {
  const k = kit().lathe(['glass', '#e6f7fa'], curve([[0, 0], [0.075, 0.002], [0.098, 0.05], [0.09, 0.14], [0.062, 0.18], [0.066, 0.196]], 8), undefined, 11); k.plain('gloss', '#e03a86', lathe([[0, 0.012], [0.07, 0.012], [0.082, 0.05], [0.078, 0.125], [0, 0.15]], 9)); balls(k, 30, 0.017, 0.074, 0.028, 0.115, () => new THREE.OctahedronGeometry(1), (t) => 0.88 + 0.14 * Math.sin(t * 3.1));
  return k.plain('gloss', '#d21f3c', lathe([[0.072, 0.196], [0.072, 0.212], [0.02, 0.232], [0, 0.232]], 11)).plain('gloss', '#ffd23f', new THREE.OctahedronGeometry(0.018, 1), { p: [0, 0.247, 0] }).art('satin', 'candy', new THREE.CylinderGeometry(0.099, 0.099, 0.06, 7, 1, true, -0.8, 1.6), { p: [0, 0.075, 0] }).build();
}
function gumball() {
  const k = kit(), red = '#e01a2a'; k.plain('foil', '#3a3d44', lathe([[0, 0], [0.19, 0], [0.18, 0.03], [0.05, 0.055], [0.035, 0.07]], 18)).plain('foil', '#c9ced6', new THREE.CylinderGeometry(0.03, 0.035, 0.5, 10), { p: [0, 0.31, 0] });
  k.plain('gloss', red, lathe([[0.03, 0.55], [0.1, 0.56], [0.16, 0.6], [0.15, 0.63], [0.115, 0.66], [0.115, 0.82], [0.15, 0.85], [0.15, 0.87], [0, 0.87]], 20)); k.plain('gloss', red, new THREE.BoxGeometry(0.15, 0.17, 0.12), { p: [0, 0.74, 0.08] }).panel('satin', 'gum', 0.13, 0.065, { p: [0, 0.795, 0.142] }).plain('foil', '#e6eaf0', new THREE.CylinderGeometry(0.032, 0.032, 0.015, 12).rotateX(Math.PI / 2), { p: [0, 0.725, 0.146] }).plain('foil', '#e6eaf0', new THREE.BoxGeometry(0.055, 0.014, 0.022), { p: [0, 0.725, 0.16], r: [0, 0, 0.5] }).plain('foil', '#aab0ba', new THREE.BoxGeometry(0.06, 0.035, 0.05), { p: [0, 0.675, 0.15], r: [0.4, 0, 0] });
  k.sphere(['glass', '#dff4fa'], 0.2, { p: [0, 1.05, 0] }, 20); k.plain('gloss', '#b8306a', new THREE.SphereGeometry(0.165, 12, 8), { p: [0, 1.02, 0] }); for (let i = 0; i < 95; i++) { const y = 1 - (i / 94) * 1.72, r = Math.sqrt(1 - y * y), a = i * 2.39996; k.plain('gloss', CANDY[(i * 5 + (i % 3)) % 7]!, new THREE.IcosahedronGeometry(0.0235, 0), { p: [Math.cos(a) * r * 0.168, 1.045 - y * 0.168, Math.sin(a) * r * 0.168], r: [i, 0, i] }); }
  return k.plain('gloss', red, lathe([[0.12, 1.215], [0.115, 1.24], [0.05, 1.27], [0.03, 1.275], [0.028, 1.295], [0, 1.31]], 18)).build();
}
function gumballDie(p: Prop, h: HitInfo, w: WorldApi) {
  const c = at(p, 0, 1.05, 0); smash(p, h, w, { material: 'glass', colors: [0xdff4fa, 0xe01a2a, 0xffffff], count: 22, bursts: [['gumballs', 70]], center: c, size: new THREE.Vector3(0.4, 0.4, 0.4) }); w.fx.shatter({ center: p.center.clone(), size: p.size, material: 'metal', colors: [0xe01a2a, 0xc9ced6, 0x3a3d44], count: 9 });
  repeat(w, 6, 0.13, (i) => { w.fx.burst(c.clone().setY(c.y - 0.25 - i * 0.09), 'gumballs', 32, 0.8 + i * 0.08); w.audio.play('hit_candy', { pos: c, pitch: 0.8 + i * 0.12 }); }); w.audio.play('cash', { pos: c, gain: 0.5 }); w.bonus(c, 'KEEP THE CHANGE', 25); return true;
}

// ── balloon: sways in the vertex shader so hundreds cost nothing ──
const clock = { value: 0 };
/** Copies an atlas material and bends vertices above the base; `waves` = true gives the full air-dancer flail. */
function swaying(base: THREE.MeshStandardMaterial, waves: boolean) {
  const m = base.clone(); m.name = waves ? 'smash_dancer' : 'smash_sway'; m.userData.shared = true; if (waves) m.side = THREE.DoubleSide;
  m.onBeforeRender = () => { clock.value = performance.now() / 1000; };
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock; const body = waves
      ? 'float k=smoothstep(.55,3.2,q.y); float t=uT*3.1+ph; q.x+=sin(t+q.y*1.5)*k*.52+sin(t*.53)*k*.45; q.z+=cos(t*.83+q.y*1.8)*k*.4; q.y-=k*(.12+.26*pow(.5+.5*sin(t*.71),3.)); float arm=smoothstep(.24,.8,abs(position.x)); q.y+=arm*(sin(t*2.3+sign(position.x)*1.2+position.x*3.)*.55+.12); q.z+=arm*cos(t*1.9+position.x*4.)*.3;'
      : 'float k=q.y*q.y*.06; q.x+=sin(uT*1.1+ph)*k; q.z+=cos(uT*.8+ph*1.7)*k;';
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 q=transformed;\n #ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*2.7+instanceMatrix[3].z*3.9;\n #else\n float ph=modelMatrix[3].x*2.7+modelMatrix[3].z*3.9;\n #endif\n ${body}\n transformed=q;`);
  };
  m.customProgramCacheKey = () => m.name; return m;
}
let sway: THREE.MeshStandardMaterial | null = null, dancer: THREE.MeshStandardMaterial | null = null;
const swap = (g: THREE.Object3D, from: string, m: THREE.Material) => { g.traverse((o) => { if (o.name === `art_${from}`) (o as THREE.Mesh).material = m; }); return g; };
const BALLOON = ['#ff1f3d', '#1f8fff', '#ffd000', '#22c94e', '#ff4fb0', '#9a3cff'];
function balloon(v: number) {
  const k = kit(), c = BALLOON[v]!, y = 1.55; k.plain('gloss', c, lathe(curve([[0.004, -0.165], [0.05, -0.12], [0.125, 0], [0.105, 0.1], [0, 0.155]], 9), 14), { p: [0, y, 0], s: 1.25 }).plain('gloss', c, new THREE.ConeGeometry(0.024, 0.034, 6), { p: [0, y - 0.215, 0] }).plain('gloss', '#ffffff', new THREE.SphereGeometry(0.02, 6, 4), { p: [-0.062, y + 0.068, 0.116], s: [1, 1.8, 0.5], r: [0, 0, 0.5] });
  k.plain('gloss', '#f4f0e4', new THREE.CylinderGeometry(0.0035, 0.0035, y - 0.24, 3, 5, true), { p: [0, (y - 0.21) / 2 + 0.02, 0] }).plain('gloss', c, new THREE.CylinderGeometry(0.03, 0.045, 0.04, 7), { p: [0, 0.02, 0] });
  const g = k.build(); sway ??= swaying(art.gloss, false); return swap(g, 'gloss', sway);
}

// ── cake ──
const TIERS = [[0.3, 0.2], [0.225, 0.17], [0.155, 0.15], [0.095, 0.12]] as const, TABLE = 0.74;
function cake() {
  const g = new THREE.Group(), base = kit(); base.plain('matte', '#fffdf8', lathe([[0.36, 0.02], [0.33, 0.3], [0.37, TABLE - 0.05], [0.4, TABLE - 0.012], [0.4, TABLE], [0, TABLE]], 24)); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; base.plain('matte', '#ffd6e6', new THREE.TorusGeometry(0.095, 0.014, 4, 7, Math.PI), { p: [Math.cos(a) * 0.392, TABLE - 0.02, Math.sin(a) * 0.392], r: [0, Math.PI / 2 - a, Math.PI] }); }
  base.plain('gloss', '#f0f3f6', lathe([[0, TABLE], [0.34, TABLE], [0.36, TABLE + 0.015], [0, TABLE + 0.02]], 24)); const b = base.build(); b.name = 'table'; g.add(b);
  let y = TABLE + 0.02; TIERS.forEach(([r, h], i) => {
    const k = kit(); k.art('satin', 'icing', new THREE.CylinderGeometry(r, r, h, 24, 1, true), { p: [0, h / 2, 0] }).plain('satin', '#fffaf2', new THREE.CylinderGeometry(r * 0.99, r, 0.012, 24), { p: [0, h, 0] }).plain('satin', '#ffb8d2', new THREE.TorusGeometry(r, 0.016, 5, 24), { p: [0, 0.012, 0], r: [Math.PI / 2, 0, 0] }).plain('satin', '#ffffff', new THREE.TorusGeometry(r - 0.006, 0.013, 5, 24), { p: [0, h, 0], r: [Math.PI / 2, 0, 0] });
    const n = 7 - i; for (let q = 0; q < n; q++) { const a = (q / n) * 6.283 + i; k.plain('satin', q % 2 ? '#ff4f7e' : '#e0203c', new THREE.IcosahedronGeometry(0.022, 1), { p: [Math.cos(a) * (r - 0.03), h + 0.018, Math.sin(a) * (r - 0.03)] }); }
    if (i === 3) { // The happy couple: two bullets.
      for (const s of [-1, 1]) { k.plain('foil', '#e8b23a', new THREE.CylinderGeometry(0.018, 0.018, 0.055, 10), { p: [s * 0.024, h + 0.034, 0] }).plain('foil', '#c8703a', lathe([[0.017, 0], [0.015, 0.02], [0.006, 0.036], [0, 0.038]], 10), { p: [s * 0.024, h + 0.061, 0] }); } k.plain('satin', '#15151c', new THREE.CylinderGeometry(0.019, 0.019, 0.03, 10), { p: [-0.024, h + 0.024, 0] }).plain('satin', '#15151c', lathe([[0.026, 0], [0.026, 0.004], [0.014, 0.005], [0.014, 0.028], [0, 0.028]], 10), { p: [-0.024, h + 0.088, 0] }).plain('satin', '#ffffff', lathe([[0.034, 0], [0.02, 0.05], [0.012, 0.075], [0, 0.082]], 10), { p: [0.027, h + 0.025, -0.006] }).plain('satin', '#e0203c', new THREE.OctahedronGeometry(0.008), { p: [-0.024, h + 0.045, 0.02] }); }
    const t = k.build(); t.name = `tier${i}`; t.position.y = y; g.add(t); y += h;
  });
  return g;
}
const CAKE = [0xfffaf2, 0xffb8d2, 0xff8ab5, 0xf2d49a];
function cakeHit(p: Prop, h: HitInfo, w: WorldApi) {
  if (h.source === 'fire') return; w.fx.burst(h.point, 'cake', 10, 1); w.audio.play('hit_cake', { pos: h.point });
  stages(p, h, [0.8, 0.55, 0.3], (i) => { const o = detach(p, `tier${3 - i}`); if (!o) return; w.fx.burst(o.position, 'cake', 14, 1.1); w.debris(o, { vel: knock(h, 3.5, 6), mass: 3, life: 8 }); w.audio.play('whoosh', { pos: h.point }); if (i === 0) w.bonus(h.point, 'SPEAK NOW', 30); });
}
function cakeDie(p: Prop, h: HitInfo, w: WorldApi) { for (let i = 0; i < 4; i++) { const o = detach(p, `tier${i}`); if (o) w.debris(o, { vel: knock(h, 3, 4 + i * 1.5), mass: 3, life: 8 }); } w.audio.play('party_horn', { pos: p.center, gain: 0.6, pitch: 0.75 }); w.bonus(p.center, 'I OBJECT', 60); return smash(p, h, w, { colors: CAKE, count: 22, power: 1.2, bursts: [['cake', 50], ['confetti', 16]] }); }

// ── disco ball ──
function disco() {
  const k = kit(), R = 0.32, g = new THREE.Group(), rows = 12, c = new THREE.Color();
  for (let i = 0; i < rows; i++) { const a0 = (i / rows) * Math.PI, m = (a0 + Math.PI / rows / 2), n = Math.max(5, Math.round(24 * Math.sin(m))); for (let j = 0; j < n; j++) { const a = (j / n) * 6.283 + i * 0.2, q = new THREE.PlaneGeometry((2 * Math.PI * R * Math.sin(m)) / n * 0.93, (Math.PI * R) / rows * 0.93), nrm = new THREE.Vector3(Math.sin(m) * Math.cos(a), Math.cos(m), Math.sin(m) * Math.sin(a)), o = new THREE.Object3D(); const jit = ((i * 13 + j * 7) % 11) / 11 - 0.5; o.position.copy(nrm).multiplyScalar(R); o.lookAt(nrm.clone().multiplyScalar(2)); o.rotateX(jit * 0.1); o.updateMatrix(); q.applyMatrix4(o.matrix); const v = (i * 31 + j * 17) % 9; v === 0 ? c.set('#ff8ad8') : v === 1 ? c.set('#8ae0ff') : v === 2 ? c.set('#ffe9a0') : c.setScalar(0.78 + ((i * 3 + j * 5) % 7) / 28); k.geo(['chrome', `#${c.getHexString()}`], q); } }
  k.sphere(['gunmetal', '#22252c'], R * 0.965, undefined, 16); const b = k.build(); b.name = 'ball'; b.position.y = R; g.add(b); g.add(kit().cyl(['steel', '#aab'], 0.03, 0.05, 0.05, { p: [0, R * 2 + 0.015, 0] }, 'y', 10).build()); return g;
}

// ── inflatable dancer ──
const TUBE = ['#ff1f2d', '#1f7fff', '#ffc800'];
function tube(v: number) {
  const k = kit(), c = TUBE[v]!, acc = ['#ffd21f', '#ffffff', '#ff2f7a'][v]!, H = 3.3; k.plain('satin', '#2a2d34', new THREE.BoxGeometry(0.62, 0.44, 0.62), { p: [0, 0.24, 0] }).plain('satin', '#ffd21f', new THREE.BoxGeometry(0.66, 0.05, 0.66), { p: [0, 0.46, 0] }).plain('satin', '#ffd21f', new THREE.BoxGeometry(0.66, 0.05, 0.66), { p: [0, 0.04, 0] });
  for (const a of [0, 1, 2, 3]) { const r = a * Math.PI / 2; k.plain('satin', '#0d0e12', new THREE.CircleGeometry(0.17, 14), { p: [Math.sin(r) * 0.313, 0.25, Math.cos(r) * 0.313], r: [0, r, 0] }); for (let b = 0; b < 3; b++) k.plain('satin', '#9aa2ae', new THREE.BoxGeometry(0.33, 0.016, 0.01), { p: [Math.sin(r) * 0.32, 0.25, Math.cos(r) * 0.32], r: [0, r, b * 1.047] }); }
  k.art('matte', 'white', new THREE.CylinderGeometry(0.2, 0.24, H - 1.35, 16, 12, true), { p: [0, 0.48 + (H - 1.35) / 2, 0] }, c); k.art('matte', 'tubeband', new THREE.CylinderGeometry(0.222, 0.236, 1.1, 5, 6, true, -0.42, 0.84), { p: [0, 1.32, 0] }, acc);
  k.art('matte', 'tubeface', new THREE.CylinderGeometry(0.205, 0.2, 0.5, 18, 4, true, Math.PI), { p: [0, 2.68, 0] }, c).art('matte', 'white', new THREE.CylinderGeometry(0.17, 0.205, 0.08, 16, 1, true), { p: [0, 2.97, 0] }, acc);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.art('matte', 'white', new THREE.PlaneGeometry(0.075, 0.34, 1, 4), { p: [Math.cos(a) * 0.17, 3.15, Math.sin(a) * 0.17], r: [Math.sin(a) * 0.3, Math.PI / 2 - a, -Math.cos(a) * 0.3] }, i % 2 ? acc : c); }
  for (const s of [-1, 1]) { k.art('matte', 'white', new THREE.CylinderGeometry(0.075, 0.1, 0.95, 9, 7, true).rotateZ(-s * Math.PI / 2), { p: [s * 0.62, 2.25, 0] }, c); for (let i = 0; i < 4; i++) k.art('matte', 'white', new THREE.PlaneGeometry(0.28, 0.05, 3, 1), { p: [s * 1.2, 2.25 + (i - 1.5) * 0.045, (i % 2) * 0.05], r: [0, 0, (i - 1.5) * 0.14 * s] }, acc); }
  dancer ??= swaying(art.matte, true); return swap(k.build(), 'matte', dancer);
}
/** Loses pressure like a balloon you let go of. Loudly. */
function deflate(p: Prop, h: HitInfo, w: WorldApi) {
  const o = detach(p); w.audio.play('squeak', { pos: p.center, gain: 1.2, pitch: 0.8 }); w.audio.play('hiss', { pos: p.center }); repeat(w, 5, 0.22, (i) => w.audio.play('squeak', { pos: p.center, gain: 0.9 - i * 0.12, pitch: 1.5 - i * 0.2 }));
  smash(p, h, w, { material: 'plastic', colors: [0x2a2d34, 0xffd21f, parseInt(TUBE[p.variant]!.slice(1), 16)], count: 12, center: at(p, 0, 0.3, 0), size: new THREE.Vector3(0.6, 0.5, 0.6), bursts: [] }); w.audio.play('zap', { pos: p.pos, gain: 0.5 });
  if (o) { let t = 0; for (const q of o.children) q.visible = q.name === 'art_matte'; w.debris(o, { vel: new THREE.Vector3(h.dir.x * 3 + rand(-2, 2), 9, h.dir.z * 3 + rand(-2, 2)), spin: new THREE.Vector3(rand(-4, 4), rand(8, 12), rand(-4, 4)), mass: 2, life: 5, trail: 'smoke', collider: { k: 'box', half: [0.2, 0.3, 0.2], p: [0, 1.8, 0] }, onUpdate: (d, dt) => { t += dt; const a = Math.max(0.16, 1 - t * 0.55); for (const q of d.children) { q.scale.set(a * (1 + Math.sin(t * 31) * 0.14), Math.max(0.3, 1 - t * 0.35), a); q.position.y = 1.8 * (1 - q.scale.y); } } }); }
  w.bonus(p.center, 'DEFLATED', 40); return true;
}

const cy = (r: number, h: number, y = h / 2) => ({ k: 'cyl', r, h, p: [0, y, 0] }) as const;
const pin = (id: 'pinata_burro' | 'pinata_star' | 'pinata_cactus', name: string, value: number, model: PropDef['model'], colliders: PropDef['colliders'], variants = 1): PropDef => ({ id, name, value, hp: 60, material: 'paper', mass: 6, hang: 0.9, burns: true, variants, model, colliders, onHit: pinataHit, onDestroy: pinataDie, shatter: { colors: FHEX } });
export const PARTY: PropDef[] = [
  pin('pinata_star', 'Starry Piñata', 150, starPinata, [{ k: 'ball', r: 0.24, p: [0, 0.62, 0] }, { k: 'box', half: [0.42, 0.42, 0.1], p: [0, 0.62, 0] }]),
  pin('pinata_burro', 'Burro Piñata', 200, (v) => burro(v * 2).build(), [{ k: 'box', half: [0.16, 0.15, 0.34], p: [0, 0.48, -0.02] }, { k: 'box', half: [0.09, 0.2, 0.17], p: [0, 0.83, 0.4] }, { k: 'box', half: [0.14, 0.17, 0.27], p: [0, 0.17, 0] }], 3),
  pin('pinata_cactus', 'Señor Spiky', 300, cactusPinata, [cy(0.17, 0.95), { k: 'box', half: [0.36, 0.2, 0.07], p: [0, 0.52, 0] }]),
  { id: 'pinata_giant', name: 'Burro Grande', value: 4000, hp: 400, material: 'paper', mass: 90, hang: 0.6, burns: true, model: giantPinata, colliders: [{ k: 'box', half: [0.43, 0.4, 0.9], p: [0, 1.29, -0.05] }, { k: 'box', half: [0.25, 0.5, 0.48], p: [0, 2.2, 1.1] }, { k: 'box', half: [0.38, 0.45, 0.72], p: [0, 0.45, 0] }], onHit: pinataHit, onDestroy: pinataDie, shatter: { colors: FHEX } },
  { id: 'candy_jar', name: 'Tooth Ruin Jar', value: 12, hp: 1, material: 'glass', mass: 1.5, instanced: true, model: candyJar, colliders: [...upright(0.082, 0.255)], shatter: { colors: [0xe6f7fa, 0xffffff, 0xd21f3c], count: 9 }, bursts: [['candy', 22]] },
  { id: 'gumball_machine', name: 'Gumball Machine', value: 120, hp: 25, material: 'glass', mass: 18, model: gumball, colliders: [cy(0.19, 0.06), { k: 'cyl', r: 0.05, h: 0.5, p: [0, 0.31, 0] }, cy(0.15, 0.32, 0.71), { k: 'ball', r: 0.21, p: [0, 1.05, 0] }], onHit: (_p, h, w) => { w.fx.burst(h.point, 'gumballs', 9, 0.9); }, onDestroy: gumballDie },
  { id: 'balloon', name: 'Balloon', value: 4, hp: 1, material: 'rubber', mass: 0.1, fixed: true, variants: 6, instanced: true, burns: true, model: balloon, colliders: [{ k: 'ball', r: 0.185, p: [0, 1.55, 0] }], onDestroy: (p, _h, w) => { const c = at(p, 0, 1.55, 0); w.audio.play('pop', { pos: c, pitch: rand(0.85, 1.35) }); w.fx.shatter({ center: c, size: new THREE.Vector3(0.24, 0.28, 0.24), material: 'rubber', colors: [parseInt(BALLOON[p.variant]!.slice(1), 16)], count: 7, power: 1.2 }); w.fx.burst(c, 'confetti', 6, 0.7); if (streak(w, 'balloon', 1) === 6) w.bonus(c, 'PARTY POOPER', 60); return true; } },
  { id: 'wedding_cake', name: 'The Wedding Cake', value: 350, hp: 80, material: 'cake', mass: 40, fixed: true, model: cake, colliders: [cy(0.38, TABLE), cy(0.3, 0.2, TABLE + 0.12), cy(0.225, 0.17, TABLE + 0.3), cy(0.14, 0.33, TABLE + 0.55)], onHit: cakeHit, onDestroy: cakeDie },
  { id: 'disco_ball', name: 'Disco Ball', value: 180, hp: 20, material: 'glass', mass: 8, hang: 0.5, model: disco, colliders: [{ k: 'ball', r: 0.32, p: [0, 0.32, 0] }], onHit: (p, h, w) => { p.state.w = 14; w.audio.play('ding', { pos: h.point, pitch: 1.7, gain: 0.6 }); w.fx.burst(h.point, 'sparks', 8, 0.8); }, onUpdate: (p, dt) => { const b = spun(p, 'ball'); if (b) { p.state.w = Math.max(0.6, (p.state.w ?? 0.6) * (1 - dt)); b.rotation.y += p.state.w * dt; } }, onDestroy: (p, h, w) => { w.audio.play('glass_rain', { pos: p.center }); w.fx.light(p.center, 0xff8ad8, 6, 9, 0.35); w.bonus(p.center, 'DISCO IS DEAD', 79); return smash(p, h, w, { colors: [0xffffff, 0xdfe8f2, 0xff8ad8, 0x8ae0ff, 0xffe9a0], count: 34, power: 1.5, bursts: [['sparks', 20], ['confetti', 14]] }); } },
  { id: 'tube_guy', name: 'Wacky Tube Fella', value: 160, hp: 45, material: 'fabric', mass: 20, fixed: true, variants: 3, model: tube, colliders: [{ k: 'box', half: [0.33, 0.24, 0.33], p: [0, 0.24, 0] }, { k: 'box', half: [0.34, 1.2, 0.3], p: [0, 1.7, 0] }], onHit: (_p, h, w) => { if (h.source === 'bullet') { w.audio.play('squeak', { pos: h.point, gain: 0.7, pitch: rand(0.9, 1.5) }); w.fx.burst(h.point, 'steam', 3, 0.6); } }, onDestroy: deflate },
];
