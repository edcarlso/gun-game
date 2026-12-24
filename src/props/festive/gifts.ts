/** Presents. They go off. Now and then one of them is only a present, which is worse. */
import * as THREE from 'three';
import type { ColliderSpec, Prop, PropDef, V3, WorldApi } from '../../core/types';
import { rand } from '../../core/math';
import { doom, fling, ticking } from '../boom/kit';
import { dot, fill, line, poly, seeded, star, tile } from '../smash/atlas';
import { fuseModel } from '../smash/fuse';
import { kit, type Kit } from '../smash/kit';
import { chance, pick } from '../smash/util';

const P = 128;
tile('gift_stripe', P, P, (g, w, h) => { fill(g, w, h, '#f4efe4'); for (let i = -w; i < w * 2; i += 32) poly(g, '#c8141e', i, 0, i + 16, 0, i + 16 - h, h, i - h, h); });
tile('gift_stars', P, P, (g, w, h) => { fill(g, w, h, '#123a86'); const r = seeded(7); for (let i = 0; i < 26; i++) star(g, r() * w, r() * h, 5 + r() * 6, i % 3 ? '#ffd45a' : '#fff'); });
tile('gift_dots', P, P, (g, w, h) => { fill(g, w, h, '#0e7a46'); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) dot(g, x * 26 + (y % 2 ? 24 : 11), y * 26 + 12, 6.5, (x + y) % 3 ? '#f6f2e6' : '#ff5a4a'); });
tile('gift_trees', P, P, (g, w, h) => { fill(g, w, h, '#b81420'); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const X = x * 43 + (y % 2 ? 32 : 14), Y = y * 43 + 6; for (let k = 0; k < 3; k++) poly(g, '#e9f3e4', X, Y + k * 8, X + 6 + k * 3, Y + 12 + k * 8, X - 6 - k * 3, Y + 12 + k * 8); } });
tile('gift_check', P, P, (g, w, h) => { fill(g, w, h, '#a5121c'); g.globalAlpha = 0.55; for (let i = 0; i < w; i += 32) { g.fillStyle = '#10341d'; g.fillRect(i, 0, 14, h); g.fillRect(0, i, w, 14); } g.globalAlpha = 1; for (let i = 23; i < w; i += 32) { line(g, '#f0d070', 1.6, i, 0, i, h); line(g, '#f0d070', 1.6, 0, i, w, i); } });
tile('gift_flakes', P, P, (g, w, h) => { fill(g, w, h, '#5fb4e6'); const r = seeded(19); for (let i = 0; i < 13; i++) { const x = r() * w, y = r() * h, q = 6 + r() * 8; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; line(g, '#fff', 2, x - Math.cos(a) * q, y - Math.sin(a) * q, x + Math.cos(a) * q, y + Math.sin(a) * q); } } });
tile('gift_zig', P, P, (g, w, h) => { fill(g, w, h, '#f7e3ec'); for (let y = -8, i = 0; y < h + 16; y += 18, i++) { const p: number[] = []; for (let x = 0; x <= w; x += 16) p.push(x, y + ((x / 16) % 2 ? 11 : 0)); line(g, i % 2 ? '#e0207a' : '#12a89a', 7, ...p); } });
/** Somebody ran out of paper. */ tile('gift_news', P, P, (g, w, h) => { fill(g, w, h, '#d9d3c2'); const r = seeded(31); g.fillStyle = '#26241f'; g.font = '900 17px Georgia, serif'; g.textAlign = 'center'; g.fillText('LOCAL SHOP', w / 2, 20); g.fillText('SHOT AGAIN', w / 2, 38); for (let x = 0; x < 3; x++) for (let y = 48; y < h - 4; y += 6) line(g, '#77736a', 2, 6 + x * 41, y, 6 + x * 41 + 22 + r() * 13, y); });

type Bow = readonly [number, boolean /* the ribbon goes both ways */];
const GOLD = '#f2b830', RED = '#d01822', WHITE = '#f6f3ec', GREEN = '#0f7f45', PINK = '#ff4fa0';
/** Width, height, depth. `r`: a hat box. */
export const GIFTS: readonly { size: V3; art: string; ribbon: string; r?: boolean; colors: number[]; bow: Bow }[] = [
  { size: [0.34, 0.3, 0.34], art: 'gift_stripe', ribbon: GREEN, colors: [0xc8141e, 0xf4efe4, 0x0f7f45], bow: [1, true] },
  { size: [0.4, 0.14, 0.3], art: 'gift_stars', ribbon: GOLD, colors: [0x123a86, 0xffd45a, 0x123a86], bow: [0.85, true] },
  { size: [0.24, 0.42, 0.24], art: 'gift_dots', ribbon: RED, colors: [0x0e7a46, 0xf6f2e6, 0xff5a4a], bow: [0.95, true] },
  { size: [0.5, 0.32, 0.36], art: 'gift_trees', ribbon: WHITE, colors: [0xb81420, 0xe9f3e4, 0xb81420], bow: [1.15, true] },
  { size: [0.36, 0.22, 0.36], art: 'gift_check', ribbon: GOLD, r: true, colors: [0xa5121c, 0x10341d, 0xf0d070], bow: [1, true] },
  { size: [0.22, 0.2, 0.22], art: 'gift_flakes', ribbon: WHITE, colors: [0x5fb4e6, 0xffffff, 0x5fb4e6], bow: [0.75, true] },
  { size: [0.62, 0.12, 0.2], art: 'gift_zig', ribbon: PINK, colors: [0xe0207a, 0x12a89a, 0xf7e3ec], bow: [0.8, false] },
  { size: [0.3, 0.26, 0.24], art: 'gift_news', ribbon: '#b98a4a', colors: [0xd9d3c2, 0x77736a, 0xd9d3c2], bow: [0.7, true] },
];
const LOOP = (() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2; p.push(new THREE.Vector2(0.05 - 0.05 * Math.cos(a), 0.026 * Math.sin(a) * (1 - 0.35 * Math.cos(a)))); } return p; })();
/** Loops, a knot and two tails. Low enough to put the next box on top of it. */
export function bow(k: Kit, colour: string, x: number, y: number, z: number, s = 1, flat = true) {
  for (const a of [0.45, Math.PI - 0.45, Math.PI + 0.45, -0.45]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(LOOP), { depth: 0.034, bevelEnabled: false }).translate(0, 0.012, -0.017); k.geo(['matte', colour], g, flat ? { p: [x, y, z], r: [0, a, 0.32], s } : { p: [x, y, z], r: [0, 0, a], s }); }
  k.geo(['matte', colour], new THREE.SphereGeometry(0.02, 7, 5), { p: flat ? [x, y + 0.018 * s, z] : [x, y, z + 0.012 * s], s });
  for (const q of [1, -1]) k.box(['matte', colour], 0.026 * s, 0.004, 0.1 * s, flat ? { p: [x + q * 0.03 * s, y + 0.004, z + 0.055 * s], r: [0, q * 0.5, 0] } : { p: [x + q * 0.035 * s, y - 0.06 * s, z + 0.006], r: [Math.PI / 2, q * 0.5, 0] });
}
export function giftBox(k: Kit, v: number, p: V3 = [0, 0, 0], ry = 0) {
  const G = GIFTS[v % GIFTS.length]!, [w, h, d] = G.size, t = new THREE.Matrix4().makeRotationY(ry), at = (x: number, y: number, z: number): V3 => { const q = new THREE.Vector3(x, y, z).applyMatrix4(t); return [q.x + p[0], q.y + p[1], q.z + p[2]]; }, B = 0.034 * (0.7 + w);
  if (G.r) { k.art('satin', G.art, new THREE.CylinderGeometry(w / 2 - 0.01, w / 2 - 0.01, h * 0.78, 18), { p: at(0, h * 0.39, 0) }).art('satin', G.art, new THREE.CylinderGeometry(w / 2, w / 2, h * 0.26, 18), { p: at(0, h * 0.87, 0), r: [0, ry, 0] }); k.cyl(['matte', G.ribbon], w / 2 + 0.003, w / 2 + 0.003, 0.03, { p: at(0, h * 0.8, 0) }, 'y', 18, true); }
  else k.crate('satin', G.art, w, h, d, { p: at(0, h / 2, 0), r: [0, ry, 0] });
  const e = 0.004; k.box(['matte', G.ribbon], B, h + (G.r ? 0 : e), d + e * 2, { p: at(0, h / 2 + e / 2, 0), r: [0, ry, 0] }); if (G.bow[1]) k.box(['matte', G.ribbon], w + e * 2, h + (G.r ? 0 : e), B, { p: at(0, h / 2 + e / 2, 0), r: [0, ry, 0] });
  const c = at(0, h + e, 0); bow(k, G.ribbon, c[0], c[1], c[2], G.bow[0]); return k;
}

const glove = () => { const k = kit(); let y = 0; const pts: THREE.Vector3[] = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2 * 7; pts.push(new THREE.Vector3(Math.cos(a) * 0.05, (y = (i / 60) * 0.5), Math.sin(a) * 0.05)); } k.geo(['steel', '#c9ced4'], new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, 0.007, 5)); k.cyl(['matte', WHITE], 0.055, 0.06, 0.07, { p: [0, y + 0.02, 0] }).sphere(['rubber', '#c8141e'], 0.095, { p: [0, y + 0.13, 0], s: [1, 1.1, 0.85] }).sphere(['rubber', '#b01019'], 0.042, { p: [0.085, y + 0.1, 0.02], s: [0.9, 1.4, 0.9] }); return fuseModel(k.build()); };
const sock = (c: string) => () => { const k = kit(); k.cyl(['matte', c], 0.036, 0.034, 0.15, { p: [0, 0.12, 0] }, 'y', 10).cyl(['matte', '#f0ece0'], 0.039, 0.039, 0.035, { p: [0, 0.195, 0] }, 'y', 10).capsule(['matte', c], 0.034, 0.09, { p: [0, 0.035, 0.05] }, 'z').sphere(['matte', '#f0ece0'], 0.035, { p: [0, 0.035, 0.105] }, 8); return fuseModel(k.build()); };
const SOCKS = [sock('#7a7f86'), sock('#7a7f86'), sock('#8a5a34'), sock('#33507a')];
const scrap = (c: string) => () => { const k = kit(); const g = new THREE.PlaneGeometry(0.03, 0.5, 1, 12), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) + Math.cos(y * 22) * 0.05, y, Math.sin(y * 22) * 0.05); } g.computeVertexNormals(); k.geo(['matte', c], g.clone()); const b = g.toNonIndexed(), q = b.attributes.position!.array as Float32Array; for (let i = 0; i < q.length; i += 9) for (let n = 0; n < 3; n++) { const x = q[i + 3 + n]!; q[i + 3 + n] = q[i + 6 + n]!; q[i + 6 + n] = x; } b.computeVertexNormals(); k.geo(['matte', c], b); return fuseModel(k.build()); };

type Odd = 'jack' | 'cake' | 'socks';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function odd(p: Prop, w: WorldApi, what: Odd, G: (typeof GIFTS)[number], paid: boolean) {
  const c = p.center.clone(); w.fx.shatter({ center: c, size: p.size, quat: p.quat, material: 'paper', colors: G.colors, count: 14, power: 0.9 }); w.fx.burst(c, 'paper', 8, 0.8);
  if (what === 'jack') { const t0 = w.time; w.audio.play('sproing', { pos: c, gain: 1 }); fling(w, 'xm_glove', glove, p.pos.clone().setY(p.pos.y + 0.05), V(rand(-1, 1), 6.5, rand(-1, 1)), { life: 7, spin: 2.5, mass: 1, onUpdate: (o) => { const t = w.time - t0; o.scale.y = 1 + 0.75 * Math.cos(t * 26) * Math.exp(-t * 1.6); } }); if (paid) w.bonus(c, 'IT WAS A TRAP', 5); }
  else if (what === 'cake') { w.audio.play('hit_wood', { pos: c, gain: 1, pitch: 0.7 }); w.push(w.spawn('xmas_fruitcake', p.pos, { asleep: false, variant: 0 }), V(rand(-1, 1), 2.4, rand(-1, 1)).multiplyScalar(4)); if (paid) w.bonus(c, 'FRUITCAKE', 1); }
  else { w.audio.play('break_paper', { pos: c, gain: 0.9 }); const n = pick([0, 2, 3]); for (let i = 0; i < 6; i++) fling(w, `xm_sock${(i % 2) + n % 3}`, SOCKS[(i % 2) + n % 3]!, c, V(rand(-2.4, 2.4), rand(3, 5.5), rand(-2.4, 2.4)), { life: 8, mass: 0.1 }); if (paid) w.bonus(c, 'SOCKS', 2); }
}
const box = (v: number): ColliderSpec[] => { const G = GIFTS[v % GIFTS.length]!, [w, h, d] = G.size; return [G.r ? { k: 'cyl', r: w / 2, h, p: [0, h / 2, 0] } : { k: 'box', half: [w / 2, h / 2, d / 2], p: [0, h / 2, 0] }]; };
export const GIFT_DEFS: PropDef[] = [{
  id: 'xmas_gift', name: 'Present', value: 4, hp: 7, material: 'paper', mass: 2.2, variants: GIFTS.length, instanced: true, counts: false, festive: true, burns: true, sound: 'gift_bang', shatter: false, model: (v) => fuseModel(giftBox(kit(), v).build()), colliders: box,
  explosive: { style: 'confetti', radius: 1.5, damage: 17, force: 3 },
  // One after the other. A heap that goes off all at once is only one present.
  onHit(p, h) { if (p.state.foe && h.source !== 'bullet') h.foe = true; if (h.source === 'blast' || h.source === 'chain') { if (p.state.doom === undefined) p.state.foe = h.foe; return doom(p, h, rand(0.15, 0.5)) || undefined; } },
  /* Thrown far it goes off on the way, or the heap would carry its own fuse across the shop. */ onUpdate(p, dt, w) { if (p.state.doom === undefined) return; if (!p.state.thrown && ((p.state.from ??= p.pos.clone()) as THREE.Vector3).distanceTo(p.pos) > 1.1) p.state.doom = 0; if (p.state.foe && p.state.doom <= dt) w.destroy(p, { source: 'chain', foe: true }); else ticking(p, dt, w); },
  onDestroy(p, h, w) {
    const G = GIFTS[p.variant % GIFTS.length]!, r = p.state.odd as Odd | 'none' | undefined, what: Odd | undefined = r === 'none' ? undefined : r ?? (chance(0.085) ? pick(['jack', 'cake', 'socks'] as const) : undefined); if (what) { odd(p, w, what, G, !h.foe); return true; }
    w.fx.shatter({ center: p.center.clone(), size: p.size, quat: p.quat, material: 'paper', colors: G.colors, count: 10, power: 1.6 }); for (let i = 0; i < 2; i++) fling(w, `xm_ribbon${G.ribbon}`, scrap(G.ribbon), p.center, V(rand(-2.5, 2.5), rand(3, 6), rand(-2.5, 2.5)), { life: 4, mass: 0.05 });
  },
}, {
  id: 'xmas_fruitcake', name: 'Fruitcake', value: 0, hp: 1e6, material: 'wood', mass: 4, variants: 1, counts: false, festive: true, model: () => { const k = kit(), r = seeded(5); k.rbox(['matte', '#4a2612'], 0.3, 0.12, 0.16, 0.025, { p: [0, 0.06, 0] }).rbox(['polymer', '#f1e6d2'], 0.27, 0.02, 0.13, 0.01, { p: [0, 0.124, 0] }); for (let i = 0; i < 26; i++) { const f = i % 3, x = (r() - 0.5) * 0.26, z = (r() - 0.5) * 0.12; k.ico(['polymer', ['#c8141e', '#1c8a3a', '#e8a020'][i % 4 % 3]!], 0.011, 1, f ? { p: [x, 0.035 + r() * 0.06, f === 1 ? 0.08 : -0.08] } : { p: [x, 0.136, z] }); } return fuseModel(k.build()); },
  // It has been through worse. It has been through forty Christmases.
  onHit(p, h, w) { if (h.source === 'script') return; if (h.source === 'bullet' && p.state.t !== w.time) { p.state.t = w.time; w.audio.play('ricochet', { pos: p.center, gain: 0.5, pitch: 0.8 }); w.fx.burst(h.point, 'sparks', 4, 0.6); } return true; },
}];
