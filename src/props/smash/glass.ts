import * as THREE from 'three';
import type { HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import { dot, fill, grad, line, seeded, star, tile, txt } from './atlas';
import { curve, kit, type Pt } from './kit';
import { chance, pick, rand, smash, upright } from './util';

// ── artwork ──
const BEER = [
  { n: 'OL’\nTREMOR', bg: '#f3e6c4', fg: '#7a1f14', b: '#c8352a', glass: '#7a3608', liquid: '#8a4410', cap: '#d9a441' },
  { n: 'GREEN\nREGRET', bg: '#f5f0dd', fg: '#0d4f2a', b: '#1c8a45', glass: '#137a36', liquid: '#1f7a3a', cap: '#d8322a' },
  { n: 'LITE-ISH', bg: '#1f5fd0', fg: '#ffffff', b: '#ffd23f', glass: '#8fd0e8', liquid: '#f0c24a', cap: '#1f5fd0' },
  { n: 'WIDE\nMOUTH', bg: '#141414', fg: '#ffb01f', b: '#ffb01f', glass: '#c46a10', liquid: '#d9821a', cap: '#222222' },
];
BEER.forEach((b, i) => tile(`beer${i}`, 256, 96, (g, w, h) => {
  fill(g, w, h, b.bg); for (const y of [0, h - 9]) { g.fillStyle = b.b; g.fillRect(0, y, w, 9); }
  for (const x of [0, w]) star(g, x, h / 2, 26, b.b); dot(g, w / 2, h / 2, 74, b.b, 40); dot(g, w / 2, h / 2, 69, b.bg, 36); txt(g, b.n, w / 2, h / 2, 104, 52, b.fg);
}));
const WINE = [
  { n: 'Château\nOops', bg: '#f4ecd8', fg: '#5a1020', glass: '#1c4a22', foil: '#8a1230', juice: 0x8a1030 },
  { n: 'Pinot\nNo-More', bg: '#20242e', fg: '#e5c368', glass: '#2a1a10', foil: '#d9a83a', juice: 0x5a0a28 },
  { n: 'Chardon-\nNay', bg: '#fffaf0', fg: '#3a6b3a', glass: '#9ab83a', foil: '#e8e0c8', juice: 0xe8d870 },
];
WINE.forEach((b, i) => tile(`wine${i}`, 256, 128, (g, w, h) => {
  fill(g, w, h, b.bg); g.strokeStyle = b.fg; g.lineWidth = 3; g.strokeRect(w * 0.27, 8, w * 0.46, h - 16);
  txt(g, b.n, w / 2, h * 0.42, w * 0.4, h * 0.5, b.fg, undefined, 0, 'italic 700 {}px Georgia, serif'); line(g, b.fg, 2, w * 0.36, h * 0.72, w * 0.64, h * 0.72); txt(g, 'a bold finish', w / 2, h * 0.83, w * 0.34, 13, b.fg, undefined, 0, '400 {}px Georgia, serif');
}));
const CANS: { n: string; a: string; b: string; fg: string; burst: 'soda' | 'juice'; col: number[] }[] = [
  { n: 'FIZZ', a: '#e8202c', b: '#ff5a4a', fg: '#ffffff', burst: 'soda', col: [0xe8202c, 0xd8dde2] },
  { n: 'LEMON\nPANIC', a: '#ffd500', b: '#fff07a', fg: '#12793a', burst: 'soda', col: [0xffd500, 0xd8dde2] },
  { n: 'GRAPE\nISH', a: '#6a1fd0', b: '#a65cff', fg: '#ffffff', burst: 'soda', col: [0x7a2be0, 0xd8dde2] },
  { n: 'BEANS', a: '#0f8f86', b: '#f2e3bc', fg: '#8a2412', burst: 'juice', col: [0x0f8f86, 0xb8552a] },
  { n: 'ENERGY\nREGRET', a: '#0c0f14', b: '#1d2530', fg: '#9dff1f', burst: 'soda', col: [0x9dff1f, 0x15191f] },
  { n: 'BLUE\nSTUFF', a: '#0a6fe8', b: '#38c6ff', fg: '#ffffff', burst: 'soda', col: [0x0a6fe8, 0xd8dde2] },
];
CANS.forEach((c, i) => tile(`can${i}`, 256, 128, (g, w, h) => {
  if (i === 3) { fill(g, w, h, c.a); g.fillStyle = c.b; g.fillRect(0, h * 0.2, w, h * 0.6); for (const x of [0, w / 2, w]) dot(g, x, h / 2, 52, c.fg, 34); for (const x of [0, w / 2, w]) txt(g, c.n, x, h / 2, 82, 40, '#fff3d0'); return; }
  grad(g, w, h, c.a, c.b, c.a);
  for (const x of [w * 0.25, w * 0.75]) { g.save(); g.translate(x, h / 2); g.rotate(-0.12); if (i === 0) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-64, 34); g.bezierCurveTo(-20, 10, 20, 60, 64, 22); g.lineTo(64, 34); g.bezierCurveTo(20, 70, -20, 22, -64, 46); g.fill(); } if (i === 5) for (let k = 0; k < 7; k++) dot(g, (k - 3) * 17, 42 - (k % 3) * 9, 5 + (k % 3) * 2, '#bff2ff'); if (i === 4) line(g, c.fg, 6, 18, -58, -14, -8, 10, -2, -20, 56); if (i === 1) dot(g, 0, 0, 58, '#ffffff', 42); txt(g, c.n, 0, i === 0 ? -8 : 0, 104, i === 0 ? 56 : 76, c.fg, i === 4 ? '#0c0f14' : c.a === '#ffd500' ? undefined : c.a, 0.1); g.restore(); }
}));
const JARS = [
  { n: 'PICKLES', bg: '#fff6d8', fg: '#2c6e1f', fillc: '#9cc23a', bits: '#4f8a24', lid: '#e8b923', col: [0x7fb02e, 0x4f8a24, 0xdff0f0] },
  { n: 'NAN’S JAM', bg: '#ffffff', fg: '#b3123a', fillc: '#b3123a', bits: '#7a0a26', lid: '#e23b4e', col: [0xb3123a, 0xd8385a, 0xdff0f0] },
  { n: 'HONEY', bg: '#ffe9a0', fg: '#8a4a00', fillc: '#f0a010', bits: '#ffc93a', lid: '#ffffff', col: [0xf0a010, 0xffc93a, 0xdff0f0] },
  { n: 'MYSTERY', bg: '#1b1b22', fg: '#7dff5a', fillc: '#35c04a', bits: '#c8ff6a', lid: '#3a3a44', col: [0x35c04a, 0xc8ff6a, 0xdff0f0] },
];
JARS.forEach((j, i) => tile(`jar${i}`, 128, 64, (g, w, h) => { fill(g, w, h, j.bg); g.strokeStyle = j.fg; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); txt(g, j.n, w / 2, h / 2, w * 0.8, h * 0.6, j.fg); }));
tile('xxx', 128, 64, (g, w, h) => { fill(g, w, h, '#efe2c0'); g.strokeStyle = '#3a2a18'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); txt(g, 'XXX', w / 2, h / 2, w * 0.8, h * 0.75, '#3a2a18'); });
tile('open', 128, 64, (g, w, h) => { fill(g, w, h, '#d8202a'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); txt(g, 'OPEN', w / 2, h / 2, w * 0.76, h * 0.7, '#fff'); });
tile('pull', 64, 32, (g, w, h) => { fill(g, w, h, '#f4f4f0'); txt(g, 'PULL?', w / 2, h / 2, w * 0.85, h * 0.8, '#222'); });
tile('streak', 128, 256, (g, w, h) => { const R = seeded(5); g.globalAlpha = 1; for (const [x, k] of [[20, 14], [50, 34], [104, 8]] as const) { g.strokeStyle = '#ffffff'; g.lineWidth = k; g.beginPath(); g.moveTo(x - 26, h * (0.7 + R() * 0.1)); g.lineTo(x + 26, h * (0.24 + R() * 0.1)); g.stroke(); } });

// ── models ──
const beerProf: Pt[] = [[0, 0], [0.028, 0], [0.032, 0.006], [0.032, 0.135], [0.026, 0.165], [0.0135, 0.19], [0.0135, 0.228], [0, 0.228]];
function beer(v: number) {
  const b = BEER[v]!; return kit()
    .geo(['glass', b.glass], new THREE.LatheGeometry(beerProf.map((p) => new THREE.Vector2(p[0], p[1])), 10))
    .plain('satin', b.liquid, new THREE.CylinderGeometry(0.0285, 0.0285, 0.128, 8, 1), { p: [0, 0.07, 0] })
    .plain('satin', b.cap, new THREE.CylinderGeometry(0.0145, 0.017, 0.012, 9), { p: [0, 0.23, 0] })
    .art('satin', `beer${v}`, new THREE.CylinderGeometry(0.0335, 0.0335, 0.07, 10, 1, true, Math.PI), { p: [0, 0.078, 0] })
    .plain('satin', b.b, new THREE.CylinderGeometry(0.0145, 0.0148, 0.02, 8, 1, true), { p: [0, 0.203, 0] }).build();
}
function wine(v: number) {
  const b = WINE[v]!; return kit()
    .lathe(['glass', b.glass], [[0, 0], [0.034, 0], [0.038, 0.007], [0.038, 0.185], [0.03, 0.215], [0.0145, 0.238], [0.0145, 0.3], [0, 0.3]], undefined, 10)
    .plain('satin', b.glass, new THREE.CylinderGeometry(0.034, 0.034, 0.178, 8, 1), { p: [0, 0.096, 0] })
    .art('satin', `wine${v}`, new THREE.CylinderGeometry(0.0395, 0.0395, 0.09, 12, 1, true, Math.PI), { p: [0, 0.095, 0] })
    .plain('satin', b.foil, new THREE.CylinderGeometry(0.0155, 0.0165, 0.062, 9), { p: [0, 0.275, 0] }).plain('satin', b.foil, new THREE.CylinderGeometry(0.018, 0.018, 0.008, 9), { p: [0, 0.298, 0] }).build();
}
const jug = () => kit()
  .lathe(['glass', '#b8703a'], curve([[0, 0], [0.085, 0.002], [0.1, 0.03], [0.1, 0.14], [0.08, 0.19], [0.028, 0.22], [0.026, 0.255]], 12), undefined, 12)
  .plain('satin', '#d9e4e0', new THREE.CylinderGeometry(0.09, 0.09, 0.13, 10), { p: [0, 0.075, 0] })
  .plain('satin', '#9a6b3c', new THREE.CylinderGeometry(0.02, 0.017, 0.045, 8), { p: [0, 0.265, 0] })
  .plain('satin', '#a8622c', new THREE.TorusGeometry(0.03, 0.009, 5, 9, Math.PI * 1.25), { p: [0.052, 0.212, 0], r: [0, 0, -1.3] })
  .art('satin', 'xxx', new THREE.CylinderGeometry(0.103, 0.103, 0.075, 8, 1, true, -0.75, 1.5), { p: [0, 0.09, 0] }).build();

const canGeo = (v: number) => kit()
  .wrap('foil', `can${v}`, v === 3 ? [[0.0345, 0.008], [0.0335, 0.04], [0.0345, 0.05], [0.0335, 0.062], [0.0345, 0.074], [0.0335, 0.085], [0.0345, 0.115]] : [[0.0325, 0.01], [0.0332, 0.014], [0.0332, 0.108]], undefined, 12)
  .plain('foil', '#dfe5ea', new THREE.LatheGeometry((v === 3 ? [[0, 0.002], [0.034, 0], [0.036, 0.004], [0.0345, 0.008]] : [[0, 0.003], [0.026, 0], [0.0325, 0.01]]).map((p) => new THREE.Vector2(p[0], p[1])), 12))
  .plain('foil', '#eef2f5', new THREE.LatheGeometry((v === 3 ? [[0.0345, 0.115], [0.036, 0.119], [0.034, 0.121], [0, 0.117]] : [[0.0332, 0.108], [0.0275, 0.119], [0.0275, 0.122], [0.025, 0.119], [0, 0.119]]).map((p) => new THREE.Vector2(p[0], p[1])), 12))
  .plain('foil', '#aab4bd', new THREE.BoxGeometry(0.012, 0.002, 0.022), { p: [0, 0.1205, 0.003] }).build();
const canCache = new Map<number, THREE.Object3D>();
/** Shot cans leap and tumble instead of vanishing: plinking is all about the leap. */
function plink(p: Prop, h: HitInfo, w: WorldApi) {
  const c = CANS[p.variant]!; w.fx.burst(p.center, c.burst, 10, 0.9);
  if (h.source === 'blast' || h.source === 'fire' || (h.source === 'script' && chance(0.6))) return smash(p, h, w, { colors: c.col, count: 5, sound: 'break_metal', gain: 0.5, bursts: [] });
  let m = canCache.get(p.variant); if (!m) canCache.set(p.variant, (m = canGeo(p.variant)));
  const o = m.clone(); o.position.copy(p.pos); o.quaternion.copy(p.quat); o.scale.set(1.08, 0.82, 0.72);
  w.debris(o, { vel: new THREE.Vector3(h.dir.x * 4 + rand(-1.4, 1.4), rand(3.4, 5.4), h.dir.z * 4 + rand(-1.4, 1.4)), spin: new THREE.Vector3(rand(-26, 26), rand(-10, 10), rand(-26, 26)), mass: 0.15, life: 4, collider: { k: 'cyl', r: 0.033, h: 0.1, p: [0, 0.06, 0] } });
  w.audio.play('ding', { pos: p.center, gain: 0.45, pitch: rand(1.3, 1.9) }); w.audio.play('break_metal', { pos: p.center, gain: 0.35, pitch: 1.5 }); return true;
}
function jar(v: number) {
  const j = JARS[v]!, k = kit().lathe(['glass', '#d8f0f4'], [[0, 0], [0.042, 0], [0.047, 0.006], [0.047, 0.1], [0.038, 0.118], [0.038, 0.126]], undefined, 10)
    .plain('satin', j.fillc, new THREE.CylinderGeometry(0.0425, 0.0425, 0.092, 9), { p: [0, 0.051, 0] })
    .plain('satin', j.lid, new THREE.CylinderGeometry(0.041, 0.042, 0.02, 10), { p: [0, 0.13, 0] })
    .art('satin', `jar${v}`, new THREE.CylinderGeometry(0.0485, 0.0485, 0.05, 8, 1, true, -1.1, 2.2), { p: [0, 0.052, 0] });
  for (let i = 0; i < 7; i++) { const a = i * 2.1; k.plain('satin', j.bits, new THREE.OctahedronGeometry(0.0075), { p: [Math.cos(a) * 0.0385, 0.018 + (i * 0.0131) % 0.075, Math.sin(a) * 0.0385], s: v === 0 ? [1, 2.2, 1] : 1 }); }
  return k.build();
}
const PANES = [[1, 2], [2, 2.4], [0.6, 0.6]] as const;
function pane(v: number) {
  const [w, h] = PANES[v]!, t = 0.018, e = v === 1 ? 0.03 : 0.022;
  const k = kit().box(['glass', '#a9dcec'], w - 0.01, h - 0.01, 0.012, { p: [0, h / 2, 0] });
  for (const x of [-1, 1]) k.plain('satin', '#e9eef0', new THREE.BoxGeometry(e, h, t + 0.012), { p: [x * (w / 2 - e / 2), h / 2, 0] });
  for (const y of [e / 2, h - e / 2]) k.plain('satin', '#e9eef0', new THREE.BoxGeometry(w, e, t + 0.012), { p: [0, y, 0] });
  const s = Math.min(w, h) * 0.3; for (const q of [-1, 1]) k.art('decal', 'streak', new THREE.PlaneGeometry(s, s * 1.5), { p: [w * 0.27, h * 0.68, 0.008 * q], r: [0, q > 0 ? 0 : Math.PI, 0] }, '#dff4fb');
  return k.build();
}
function door() {
  const k = kit().box(['glass', '#a9dcec'], 0.94, 2.1, 0.014, { p: [0, 1.1, 0] });
  for (const x of [-1, 1]) { k.plain('satin', '#c8252f', new THREE.BoxGeometry(0.06, 2.2, 0.045), { p: [x * 0.47, 1.1, 0] }); k.art('satin', 'pull', new THREE.PlaneGeometry(0.13, 0.065), { p: [0.32, 1.3, 0.012 * x], r: [0, x > 0 ? 0 : Math.PI, 0] }); k.plain('satin', '#f2f2f2', new THREE.CylinderGeometry(0.014, 0.014, 0.42, 7), { p: [0.37, 1.02, 0.055 * x] }); for (const y of [0.85, 1.19]) k.plain('satin', '#f2f2f2', new THREE.BoxGeometry(0.02, 0.02, 0.05), { p: [0.37, y, 0.03 * x] }); }
  for (const [y, h] of [[0.09, 0.18], [2.17, 0.06]] as const) k.plain('satin', '#c8252f', new THREE.BoxGeometry(0.9, h, 0.045), { p: [0, y, 0] });
  k.crate('satin', 'open', 0.34, 0.17, 0.016, { p: [-0.05, 1.62, 0.01], r: [0, 0, 0.05] }); return k.build();
}

export const GLASS: PropDef[] = [
  { id: 'bottle_beer', name: 'Beer Bottle', value: 5, hp: 1, material: 'glass', mass: 0.6, variants: 4, instanced: true, model: beer, colliders: [...upright(0.031, 0.236, 0.022)], onDestroy: (p, h, w) => { const b = BEER[p.variant]!; return smash(p, h, w, { colors: [b.glass, b.glass, b.liquid, b.bg].map((c) => parseInt(c.slice(1), 16)), count: 9, bursts: [['foam', 5]] }); } },
  { id: 'bottle_wine', name: 'Fine-ish Wine', value: 12, hp: 1, material: 'glass', mass: 1, variants: 3, instanced: true, model: wine, colliders: [...upright(0.037, 0.302, 0.025)], onDestroy: (p, h, w) => { const b = WINE[p.variant]!; return smash(p, h, w, { colors: [parseInt(b.glass.slice(1), 16), b.juice, parseInt(b.foil.slice(1), 16)], count: 10, bursts: [['juice', 7]] }); } },
  { id: 'jug_glass', name: 'Moonshine Jug', value: 15, hp: 1, material: 'glass', mass: 2, instanced: true, burns: true, model: jug, colliders: [...upright(0.1, 0.285)], shatter: { colors: [0xb8703a, 0xd9e4e0, 0x8a4a1c], count: 12 }, bursts: [['water', 8]], sound: 'break_glass' },
  { id: 'can', name: 'Tin Can', value: 3, hp: 1, material: 'metal', mass: 0.3, variants: 6, instanced: true, model: canGeo, colliders: [...upright(0.034, 0.121)], onDestroy: plink },
  { id: 'jar', name: 'Pantry Jar', value: 6, hp: 1, material: 'glass', mass: 0.8, variants: 4, instanced: true, model: jar, colliders: [...upright(0.047, 0.14)], onDestroy: (p, h, w) => smash(p, h, w, { colors: JARS[p.variant]!.col, count: 9, bursts: [['juice', 6]] }) },
  { id: 'glass_pane', name: 'Perfectly Good Window', value: 15, hp: 1, material: 'glass', mass: 20, fixed: true, variants: 3, instanced: true, model: pane, colliders: (v) => { const [w, h] = PANES[v]!; return [{ k: 'box', half: [w / 2, h / 2, 0.012], p: [0, h / 2, 0] }]; }, shatter: { colors: [0xbfe8f4, 0xdff6fc, 0x9ccfe0] }, onDestroy: (p, h, w) => { if (p.variant === 1) w.audio.play('glass_rain', { pos: p.center, gain: 0.8 }); return smash(p, h, w, { count: [22, 34, 10][p.variant], pitch: [1, 0.8, 1.25][p.variant] }); } },
  { id: 'glass_door', name: 'Closed Door Policy', value: 40, hp: 1, material: 'glass', mass: 40, fixed: true, instanced: true, model: door, colliders: [{ k: 'box', half: [0.5, 1.1, 0.02], p: [0, 1.1, 0] }], shatter: { colors: [0xbfe8f4, 0xdff6fc, 0xc8252f], count: 26 }, onDestroy: (p, _h, w) => { w.audio.play('bell', { pos: p.center, gain: 0.6, pitch: pick([1.2, 1.4]) }); } },
];
