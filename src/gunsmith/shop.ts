import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Sculpt, type Surf } from '../core/sculpt';
import { makeRng, TAU } from '../core/math';

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const steel: Surf = ['steel', '#aab1ba'], dark: Surf = ['gunmetal', '#3a3e46'], red: Surf = ['paint', '#c8221f'], orange: Surf = ['paint', '#ff5a1f'], yellow: Surf = ['paint', '#ffc21a'], wood: Surf = ['wood', '#a8632c'], brass: Surf = ['gold', '#dca23a'];
export const TABLE_Y = -0.62;

/** Set dressing behind the turntable. Static, merged, no shadows cast. */
export function buildShop(): THREE.Group {
  const g = new THREE.Group(), W = 9, H = 3.6, zw = -1.9, rng = makeRng(7);
  const peg = canvasTex(128, 128, (c) => {
    c.fillStyle = '#3d2718'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rng() > 0.5 ? '255,190,120' : '20,8,0'},${rng() * 0.08})`; c.fillRect(rng() * 128, rng() * 128, 6 + rng() * 14, 1); }
    for (const x of [32, 96]) for (const y of [32, 96]) { c.fillStyle = '#6a4730'; c.beginPath(); c.arc(x, y + 1.6, 7, 0, TAU); c.fill(); c.fillStyle = '#0a0502'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
  });
  peg.wrapS = peg.wrapT = THREE.RepeatWrapping; peg.repeat.set(W / 0.16, H / 0.16);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: peg, roughness: 0.85 })); wall.position.set(0, TABLE_Y + H / 2 - 0.1, zw); wall.receiveShadow = true; g.add(wall);

  const top = canvasTex(512, 256, (c) => {
    c.fillStyle = '#4a2b17'; c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 8; i++) { c.fillStyle = `hsl(${20 + rng() * 8},${42 + rng() * 10}%,${17 + rng() * 7}%)`; c.fillRect(0, i * 32, 512, 31); for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(0,0,0,${rng() * 0.16})`; c.fillRect(rng() * 512, i * 32 + rng() * 30, 30 + rng() * 120, 1); } }
    for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(8,4,2,${0.12 + rng() * 0.2})`; c.beginPath(); c.ellipse(rng() * 512, rng() * 256, 6 + rng() * 26, 4 + rng() * 14, rng() * 3, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,200,140,.12)'; for (let i = 0; i < 40; i++) { const x = rng() * 512, y = rng() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rng() * 60 - 30, y + rng() * 20 - 10); c.stroke(); }
  });
  top.wrapS = THREE.RepeatWrapping; top.repeat.set(2, 1);
  const bench = new THREE.Mesh(new THREE.PlaneGeometry(W, 3.6), new THREE.MeshStandardMaterial({ map: top, roughness: 0.62 })); bench.rotation.x = -Math.PI / 2; bench.position.set(0, TABLE_Y, -0.1); bench.receiveShadow = true; g.add(bench);

  const s = new Sculpt('shop'), z = zw + 0.05, hook = (x: number, y: number) => s.cyl(steel, 0.008, 0.008, 0.07, { p: [x, y, z] }, 'z', 6);
  s.box(['wood', '#2e180c'], W, 0.07, 0.05, { p: [0, TABLE_Y + 0.035, zw + 0.03] });
  // Spanners in descending order, the one place in this shop with discipline.
  for (let i = 0; i < 6; i++) { const L = 0.5 - i * 0.055, x = -2.15 + i * 0.13, y = 0.95 - L / 2; hook(x, 0.95); s.rbox(steel, 0.03, L, 0.014, 0.006, { p: [x, y, z] }); s.tube(steel, 0.036, 0.018, 0.016, { p: [x, y + L / 2, z] }, 'z', 12); s.torus(steel, 0.03, 0.012, { p: [x, y - L / 2 - 0.015, z], r: [0, 0, 2.4] }, 4.6, 12); }
  // Hammer, sledge, saw, bolt cutters.
  s.cyl(wood, 0.018, 0.022, 0.46, { p: [-1.25, 0.66, z] }, 'y', 10).rbox(dark, 0.17, 0.062, 0.06, 0.01, { p: [-1.25, 0.9, z] }).cyl(orange, 0.024, 0.024, 0.13, { p: [-1.25, 0.5, z] }, 'y', 10);
  s.cyl(yellow, 0.02, 0.024, 0.78, { p: [-1.02, 0.52, z] }, 'y', 10).rbox(red, 0.24, 0.11, 0.1, 0.012, { p: [-1.02, 0.93, z] });
  s.geo(steel, new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.62, 0.04], [0.62, 0.15], [0, 0.2]].map((p) => new THREE.Vector2(p[0], p[1])))), { p: [1.05, 0.68, z + 0.01] }).rbox(red, 0.13, 0.17, 0.028, 0.03, { p: [1.03, 0.78, z + 0.01], r: [0, 0, 0.1] });
  for (const k of [-1, 1]) s.pipe(red, [[2 + k * 0.01, 0.72, z], [2 + k * 0.07, 0.5, z], [2 + k * 0.06, 0.24, z]], 0.018, 10, 7).cyl(dark, 0.022, 0.022, 0.12, { p: [2 + k * 0.061, 0.24, z] }, 'y', 8).box(dark, 0.034, 0.12, 0.02, { p: [2 + k * 0.022, 0.77, z], r: [0, 0, k * 0.2] });
  // Screwdriver row and coil of cable.
  (['#e5172f', '#ffc21a', '#2f7fe0', '#38b24a', '#ff5a1f'] as const).forEach((c, i) => { const x = 1.08 + i * 0.12; s.capsule(['paint', c], 0.021, 0.09, { p: [x, 0.5, z] }, 'y').cyl(steel, 0.006, 0.006, 0.17, { p: [x, 0.36, z] }, 'y', 6); });
  for (let i = 0; i < 5; i++) s.torus(['rubber', i % 2 ? '#d9541c' : '#ff7a2a'], 0.16 + i * 0.004, 0.012, { p: [2.45, 0.72 + (i % 2) * 0.01, z + i * 0.012] }, TAU, 24);
  // Shelf of ammo tins, shells and paint.
  const sy = 1.22; s.box(['wood', '#5a3218'], 5.2, 0.05, 0.3, { p: [0, sy, zw + 0.16] }); for (const x of [-2.3, -0.8, 0.8, 2.3]) s.profile(dark, [[0, 0], [0.24, 0], [0, -0.22]], 0.03, { p: [x, sy - 0.025, zw + 0.02] });
  for (let i = 0; i < 7; i++) { const x = -2.35 + i * 0.27; if (i === 3) continue; const c = (['#5a6340', '#6d3b22', '#5a6340', '#3d4656', '#5a6340', '#8c2a1e', '#5a6340'] as const)[i]!, h = 0.17 + (i % 3) * 0.03; s.rbox(['paint', c], 0.22, h, 0.15, 0.008, { p: [x, sy + 0.025 + h / 2, zw + 0.17] }).rbox(['paint', c], 0.232, 0.03, 0.16, 0.006, { p: [x, sy + 0.02 + h, zw + 0.17] }).pipe(steel, [[x - 0.05, sy + h + 0.035, zw + 0.17], [x, sy + h + 0.075, zw + 0.17], [x + 0.05, sy + h + 0.035, zw + 0.17]], 0.007, 8, 5).box(yellow, 0.12, 0.03, 0.002, { p: [x, sy + 0.1, zw + 0.247] }); }
  for (let i = 0; i < 9; i++) { const x = 0.75 + i * 0.09, r = 0.032, h = 0.2 + (i % 2) * 0.05; s.cyl(brass, r, r, h, { p: [x, sy + 0.025 + h / 2, zw + 0.17] }, 'y', 12).cone(i % 3 ? ['gold', '#c8703c'] : red, r * 0.96, h * 0.55, { p: [x, sy + 0.025 + h * 1.27, zw + 0.17] }, 'y', 12); }
  for (const [x, c] of [[1.75, '#ff2f92'], [1.95, '#62dc1a'], [2.16, '#ffc400'], [2.37, '#74ddff']] as const) s.cyl(steel, 0.085, 0.085, 0.19, { p: [x, sy + 0.12, zw + 0.17] }, 'y', 16).cyl(['paint', c], 0.0865, 0.0865, 0.1, { p: [x, sy + 0.12, zw + 0.17] }, 'y', 16).cyl(['paint', c], 0.075, 0.075, 0.01, { p: [x, sy + 0.217, zw + 0.17] }, 'y', 16);
  // Bench clutter: vise, coffee tin of brass, oil can.
  s.rbox(['paint', '#2a5ea8'], 0.2, 0.12, 0.26, 0.02, { p: [-1.75, TABLE_Y + 0.12, -1.25] }).rbox(['paint', '#2a5ea8'], 0.26, 0.13, 0.07, 0.01, { p: [-1.75, TABLE_Y + 0.22, -1.17] }).rbox(['paint', '#2a5ea8'], 0.26, 0.13, 0.07, 0.01, { p: [-1.75, TABLE_Y + 0.22, -1.02] }).cyl(steel, 0.02, 0.02, 0.32, { p: [-1.75, TABLE_Y + 0.13, -0.94] }, 'z', 10).cyl(steel, 0.01, 0.01, 0.26, { p: [-1.75, TABLE_Y + 0.13, -0.8], r: [0, 0, 0.5] }, 'x', 8).cyl(dark, 0.12, 0.14, 0.05, { p: [-1.75, TABLE_Y + 0.025, -1.2] }, 'y', 16);
  s.cyl(red, 0.09, 0.09, 0.2, { p: [1.55, TABLE_Y + 0.1, -1.2] }, 'y', 18).torus(steel, 0.09, 0.006, { p: [1.55, TABLE_Y + 0.2, -1.2], r: [Math.PI / 2, 0, 0] }, TAU, 18); for (let i = 0; i < 16; i++) { const a = rng() * TAU, r = rng() * 0.065; s.cyl(brass, 0.012, 0.012, 0.08, { p: [1.55 + Math.cos(a) * r, TABLE_Y + 0.2, -1.2 + Math.sin(a) * r], r: [rng() - 0.5, 0, rng() - 0.5] }, 'y', 7); }
  for (let i = 0; i < 14; i++) s.cyl(brass, 0.011, 0.011, 0.05, { p: [1.15 + rng() * 0.9, TABLE_Y + 0.011, -1.05 + rng() * 0.7], r: [0, rng() * TAU, 0] }, 'x', 7);
  s.cone(['paint', '#38b24a'], 0.08, 0.13, { p: [1.95, TABLE_Y + 0.15, -1.3] }, 'y', 16).cyl(['paint', '#38b24a'], 0.08, 0.08, 0.09, { p: [1.95, TABLE_Y + 0.045, -1.3] }, 'y', 16).pipe(steel, [[1.95, TABLE_Y + 0.2, -1.3], [1.92, TABLE_Y + 0.3, -1.28], [1.82, TABLE_Y + 0.36, -1.24]], 0.009, 8, 6);
  s.sign('MEASURE NEVER\nBOLT TWICE', 0.62, 0.36, { bg: '#ffd21f', fg: '#140c08', border: '#140c08', w: 512, h: 296 }, { p: [-0.42, 0.72, z - 0.03], r: [0, 0, -0.03] });
  s.sign('', 0.62, 0.44, { bg: '#123a6b', w: 512, h: 364, key: 'smith-blueprint', draw(c, w, h) {
    c.strokeStyle = 'rgba(190,220,255,.18)'; c.lineWidth = 1; for (let i = 0; i < w; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i < h; i += 24) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    c.strokeStyle = '#cfe4ff'; c.lineWidth = 3; const gun = (x: number, y: number, k: number) => { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.moveTo(0, 0); c.lineTo(120, 0); c.lineTo(120, -8); c.lineTo(190, -8); c.lineTo(190, 6); c.lineTo(230, 10); c.lineTo(230, 42); c.lineTo(185, 26); c.lineTo(165, 26); c.lineTo(158, 58); c.lineTo(138, 58); c.lineTo(142, 24); c.lineTo(80, 24); c.lineTo(80, 10); c.lineTo(0, 10); c.closePath(); c.stroke(); c.restore(); };
    gun(60, 230, 1.7); gun(150, 150, 1.1); gun(215, 92, 0.7); gun(262, 52, 0.42); c.fillStyle = '#cfe4ff'; c.font = '700 20px system-ui'; c.fillText('FIG. 1: ADD ANOTHER ONE', 34, h - 18);
  } }, { p: [0.42, 0.72, z - 0.03], r: [0, 0, 0.025] });
  const set = s.build(); set.traverse((o) => { o.castShadow = false; });
  // Neon over the shelf.
  const neon = new Sculpt().sign('BIGGER IS BETTER', 1.7, 0.3, { bg: 'transparent', fg: '#ffb27a', font: 'italic 900 {}px Impact, sans-serif', w: 1024, h: 180, key: 'smith-neon', draw(c) { c.shadowColor = '#ff4a10'; c.shadowBlur = 26; } }, { p: [-0.02, 1.62, z] }, true).build();
  // Drawn at comfortable numbers, then shrunk toward the bench so the shelf lands in frame.
  const k = 0.7; for (const o of [set, neon]) { o.scale.setScalar(k); o.position.set(0, TABLE_Y * (1 - k), zw * (1 - k)); g.add(o); }
  return g;
}

/** Lit disc the gun turns on. Rotates with the gun. */
export function buildTurntable() {
  const s = new Sculpt('turntable'), y = TABLE_Y, R = 0.82;
  s.cyl(['gunmetal', '#23262c'], R, R + 0.05, 0.05, { p: [0, y + 0.03, 0] }, 'y', 56).cyl(['gunmetal', '#4a505a'], R - 0.07, R - 0.07, 0.012, { p: [0, y + 0.058, 0] }, 'y', 56).torus(['glow', '#ff5a1f'], R - 0.045, 0.007, { p: [0, y + 0.057, 0], r: [Math.PI / 2, 0, 0] }, TAU, 72).torus(steel, 0.42, 0.004, { p: [0, y + 0.064, 0], r: [Math.PI / 2, 0, 0] }, TAU, 48);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, L = i % 9 === 0 ? 0.09 : i % 3 === 0 ? 0.05 : 0.025; s.box(i % 9 === 0 ? orange : steel, 0.006, 0.003, L, { p: [Math.sin(a) * (0.72 - L / 2), y + 0.0645, Math.cos(a) * (0.72 - L / 2)], r: [0, a, 0] }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.cyl(brass, 0.011, 0.011, 0.01, { p: [Math.sin(a) * (R - 0.02), y + 0.057, Math.cos(a) * (R - 0.02)] }, 'y', 6); }
  const g = s.build(); g.traverse((o) => { o.castShadow = false; }); return g;
}

/** Tiny additive particle pool: weld sparks, brass, puffs. One draw call. */
export class Sparks {
  readonly points: THREE.Points; private readonly n = 140; private readonly v = new Float32Array(this.n * 3); private readonly life = new Float32Array(this.n); private readonly pos = new Float32Array(this.n * 3); private readonly col = new Float32Array(this.n * 3); private readonly base = new Float32Array(this.n * 3); private i = 0; private alive = false;
  constructor() {
    const g = new THREE.BufferGeometry(); this.pos.fill(99); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.026, vertexColors: true, map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.points.frustumCulled = false; this.points.visible = false;
  }
  burst(p: THREE.Vector3, n: number, speed: number, color: number, dir?: THREE.Vector3) {
    const c = new THREE.Color(color); this.alive = true;
    for (let k = 0; k < n; k++) { const i = (this.i = (this.i + 1) % this.n), j = i * 3, a = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = speed * (0.3 + Math.random()); this.pos.set([p.x, p.y, p.z], j); this.v.set([Math.cos(a) * q * s + (dir?.x ?? 0), u * s + 0.4 * speed + (dir?.y ?? 0), Math.sin(a) * q * s + (dir?.z ?? 0)], j); this.base.set([c.r * 1.6, c.g * 1.6, c.b * 1.6], j); this.life[i] = 0.35 + Math.random() * 0.45; }
  }
  update(dt: number) {
    if (!this.alive) return; let any = false;
    for (let i = 0; i < this.n; i++) { if (this.life[i]! <= 0) continue; any = true; const j = i * 3; this.life[i]! -= dt; if (this.life[i]! <= 0) { this.pos[j + 1] = 99; continue; } this.v[j + 1]! -= 4.5 * dt; for (let k = 0; k < 3; k++) { this.pos[j + k]! += this.v[j + k]! * dt; this.col[j + k] = this.base[j + k]! * Math.min(1, this.life[i]! * 4); } if (this.pos[j + 1]! < TABLE_Y + 0.06 && Math.hypot(this.pos[j]!, this.pos[j + 2]!) < 0.85) { this.pos[j + 1] = TABLE_Y + 0.06; this.v[j + 1]! *= -0.4; } }
    this.points.visible = this.alive = any; this.points.geometry.attributes.position!.needsUpdate = true; this.points.geometry.attributes.color!.needsUpdate = true;
  }
}
let glow: THREE.CanvasTexture | null = null;
export const glowTex = () => (glow ??= canvasTex(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }));

/** Pooled muzzle flashes that live under the muzzle they came from. */
export class Flashes {
  private pool: { g: THREE.Group; t: number; s: number; /** How drawn out. */ l: number }[] = []; private hot: THREE.Material[]; private tint = new Map<number, THREE.Material[]>();
  constructor(n = 10) {
    const star = canvasTex(128, 128, (c) => { c.translate(64, 64); for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); const g = c.createLinearGradient(0, 0, 60, 0); g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.4, 'rgba(255,150,40,.8)'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; const L = i % 2 ? 60 : 40; c.beginPath(); c.moveTo(0, -9); c.lineTo(L, 0); c.lineTo(0, 9); c.fill(); } });
    const m = new THREE.MeshBasicMaterial({ map: star, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), jet = m.clone(); jet.map = glowTex(); jet.color.setRGB(3.2, 1.5, 0.5); this.hot = [m, jet];
    const a = new THREE.PlaneGeometry(1, 1), b = new THREE.PlaneGeometry(0.6, 1.9); b.rotateX(-Math.PI / 2); b.translate(0, 0, -0.62);
    for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(a, m)); for (let k = 0; k < 3; k++) { const j = new THREE.Mesh(b, jet); j.rotation.z = (k * Math.PI) / 3; g.add(j); } g.traverse((o) => { o.renderOrder = 5; }); this.pool.push({ g, t: 0, s: 1, l: 1 }); }
  }
  /** Star and jet in one plain colour. */
  private in_(c: number) { let q = this.tint.get(c); if (!q) { const mk = (map: THREE.Texture, k: number) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); m.color.set(c).multiplyScalar(k); return m; }; this.tint.set(c, (q = [mk(glowTex(), 3), mk(glowTex(), 3)])); } return q; }
  fire(muzzle: THREE.Object3D, size: number, kit?: readonly number[], hose = false) { const f = this.pool.reduce((a, b) => (b.t < a.t ? b : a)); f.t = hose ? 0.09 : 0.055; f.l = hose ? 2.6 + Math.random() : 1; f.s = hose ? 0.12 + Math.random() * 0.06 : 0.075 + Math.sqrt(size) * 0.075; f.g.children[0]!.visible = !hose; f.g.children.forEach((o, i) => { (o as THREE.Mesh).material = kit ? this.in_(kit[i % kit.length]!)[i ? 1 : 0]! : this.hot[i ? 1 : 0]!; }); muzzle.add(f.g); f.g.rotation.z = Math.random() * TAU; f.g.scale.set(f.s, f.s, f.s * f.l); }
  update(dt: number) { for (const f of this.pool) if (f.t > 0) { f.t -= dt; if (f.t <= 0) f.g.removeFromParent(); else f.g.scale.setScalar(f.s * (0.7 + f.t * 8)).z *= f.l; } }
  clear() { for (const f of this.pool) { f.t = 0; f.g.removeFromParent(); } }
}

/** Tracer rounds on the bench: a bar of light goes out over the edge of the table. The wall can take it. */
export class Streaks {
  readonly group = new THREE.Group(); private readonly pool: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = []; private readonly tint = new Map<number, THREE.Material>();
  constructor(n = 24) { const g = new THREE.PlaneGeometry(0.075, 0.42); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.12); const h = g.clone().rotateZ(Math.PI / 2), thin = (q: THREE.BufferGeometry) => q.clone().scale(0.35, 0.35, 0.95), both = mergeGeometries([g, h, thin(g), thin(h), thin(g), thin(h)])! /* the hot wire is laid on twice */; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(both); m.visible = false; m.renderOrder = 6; this.group.add(m); this.pool.push({ m, v: new THREE.Vector3(), t: 0 }); } }
  private in_(c: number) { let m = this.tint.get(c); if (!m) { const x = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); x.color.set(c).multiplyScalar(2.2).addScalar(0.05); this.tint.set(c, (m = x)); } return m; }
  fire(p: THREE.Vector3, d: THREE.Vector3, color: number, pellets: number) { for (let k = Math.min(5, pellets); k--;) { const f = this.pool.reduce((a, b) => (b.t < a.t ? b : a)); f.t = 0.3; f.m.material = this.in_(color); f.m.visible = true; f.v.copy(d); if (pellets > 1) f.v.add(_s.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.22)).normalize(); f.m.position.copy(p); f.m.quaternion.setFromUnitVectors(_s.set(0, 0, -1), f.v); f.v.multiplyScalar(1.3); } }
  update(dt: number) { for (const f of this.pool) if (f.t > 0) { f.t -= dt; f.m.position.addScaledVector(f.v, dt); if (f.t <= 0) f.m.visible = false; } }
  clear() { for (const f of this.pool) { f.t = 0; f.m.visible = false; } }
}
const _s = new THREE.Vector3();
