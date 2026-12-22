import * as THREE from 'three';
import { signTexture } from '../../core/mats';
import { Spring, TAU, clamp as clamp01, damp, rand } from '../../core/math';
import type { Surf } from '../../core/sculpt';
import type { PartBuildCtx, PartDef } from '../../core/types';
import { BRASS, STEEL, clamp, shotWatcher } from './kit';

const PI = Math.PI, GILT: Surf = ['gold', '#f0b43c'], BRONZE: Surf = ['gold', '#8a5a26'], BROWN: Surf = ['ceramic', '#3f2414'], BROWN2: Surf = ['ceramic', '#54311b'], WHITE: Surf = ['ceramic', '#fbf7ec'], NAVY: Surf = ['ceramic', '#1f2f6b'], RED: Surf = ['ceramic', '#c01c30'];

// ── eagle ──
/** One pressed-metal feather: root at the origin, tip along +X, flat in XY. Twenty triangles. */
function feather(len: number, w: number, t = 0.0022) {
  const s = new THREE.Shape(); s.moveTo(0, -w * 0.3); s.lineTo(len * 0.55, -w * 0.5); s.lineTo(len * 0.9, -w * 0.28); s.lineTo(len, 0.0); s.lineTo(len * 0.8, w * 0.42); s.lineTo(0, w * 0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return g;
}
/** Right wing, spread, shoulder at the origin. Reaches 0.1 out and never above the head near the middle, because people aim over this. */
function wing(c: PartBuildCtx) {
  const s = c.sculpt(); s.pipe(GILT, [[0, 0, 0], [0.022, 0.012, 0], [0.043, 0.022, 0], [0.06, 0.017, 0]], 0.0042, 9, 6);
  for (let i = 0; i < 7; i++) { const k = i / 6, a = 0.12 - k * 1.5; s.geo(i % 2 ? BROWN : BROWN2, feather(0.052 + 0.012 * Math.sin(k * PI), 0.0145), { p: [0.056 - k * 0.012, 0.016 + k * 0.003, i % 2 ? 0.0013 : -0.0013], r: [0, 0, a] }); }
  for (let i = 0; i < 5; i++) { const k = i / 4; s.geo(i % 2 ? BROWN2 : BROWN, feather(0.05 - k * 0.004, 0.014), { p: [0.04 - k * 0.034, 0.016 - k * 0.013, i % 2 ? 0.0013 : -0.0013], r: [0, 0, -1.42 - k * 0.12] }); }
  for (const z of [-0.0042, 0.0042]) {
    for (let i = 0; i < 6; i++) { const k = i / 5; s.geo(BRONZE, feather(0.027, 0.0155, 0.0018), { p: [0.057 - k * 0.05, 0.016 - Math.max(0, k - 0.25) * 0.014, z], r: [0, 0, -0.35 - Math.min(1, k * 2.2) * 1.12] }); }
    for (let i = 0; i < 5; i++) { const k = i / 4; s.geo(GILT, feather(0.0145, 0.0135, 0.0018), { p: [0.055 - k * 0.047, 0.017 - Math.max(0, k - 0.25) * 0.014, z * 1.35], r: [0, 0, -0.5 - Math.min(1, k * 2.2) * 1] }); }
  }
  return s;
}

// ── flag ──
const FW = 0.3, FH = FW / 1.9;
let glory: THREE.Material | null = null;
/** By the book (Executive Order 10834): 13 stripes, canton 7 stripes deep and 0.76 hoists long, 50 stars in rows of 6 and 5. */
const gloryMaterial = () => {
  if (!glory) {
    glory = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.82, map: signTexture('', { w: 912, h: 480, bg: '#f6f3ea', key: 'usa50', draw(g, w, h) {
      g.fillStyle = '#b8142c'; for (let i = 0; i < 13; i += 2) g.fillRect(0, (i * h) / 13, w, h / 13);
      g.fillStyle = '#1d2f66'; g.fillRect(0, 0, h * 0.76, (h * 7) / 13); g.fillStyle = '#ffffff';
      for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) {
        const x = h * 0.063 * (r % 2 ? 2 + k * 2 : 1 + k * 2), y = h * 0.0538 * (r + 1), R = h * 0.0325; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - PI / 2, q = i % 2 ? R * 0.382 : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
      }
    } }) });
    glory.userData.shared = true;
  }
  return glory;
};

// ── pie ──
/** Flat strip of pastry that follows y = f(u) between -half and half, along X. */
function strip(half: number, w: number, t: number, f: (u: number) => number, n = 10) {
  const g = new THREE.BoxGeometry(half * 2, t, w, n, 1, 1), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + f(p.getX(i)));
  g.computeVertexNormals(); return g;
}
/** Pinched crust edge. */
function crimp(r: number, tube: number, n: number) {
  const g = new THREE.TorusGeometry(r, tube, 5, n * 4); g.rotateX(PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = Math.cos(Math.atan2(z, x) * n), d = 1 + k * 0.022; p.setXYZ(i, x * d, p.getY(i) * (1 + k * 0.22) + k * 0.0009, z * d); }
  g.computeVertexNormals(); return g;
}
let puff: THREE.PointsMaterial | null = null;
const steamMaterial = () => {
  if (!puff) { puff = new THREE.PointsMaterial({ size: 0.03, vertexColors: true, transparent: true, depthWrite: false, map: signTexture('', { w: 64, h: 64, bg: 'transparent', key: 'piesteam', draw(g) { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } }) }); puff.userData.shared = true; }
  return puff;
};
const _v = new THREE.Vector3();

export const PATRIOT: PartDef[] = [
  {
    id: 'eagle', name: 'Hood Eagle', tagline: 'Off a 1959 land yacht. Does not approve of your grouping.', kind: 'bling', fits: ['rail'], weight: 0.6, sockets: [],
    build(c) {
      const s = c.sculpt('eagle'); clamp(s, c, 0.036);
      s.cyl(GILT, 0.019, 0.022, 0.004, { p: [0, 0.014, 0] }, 'y', 20).cyl(NAVY, 0.0175, 0.0185, 0.006, { p: [0, 0.019, 0] }, 'y', 20).cyl(GILT, 0.0165, 0.0185, 0.0025, { p: [0, 0.0232, 0] }, 'y', 20);
      // The seal has arrows. This has a rifle round.
      s.cyl(BRASS, 0.0046, 0.0046, 0.036, { p: [-0.004, 0.029, -0.004] }, 'x', 10).cyl(['gold', '#c8743c'], 0.0008, 0.0036, 0.015, { p: [0.0215, 0.029, -0.004] }, 'x', 10).cyl(BRASS, 0.0053, 0.0053, 0.002, { p: [-0.0225, 0.029, -0.004] }, 'x', 10);
      for (const x of [-0.0095, 0.0095]) { s.cyl(GILT, 0.0036, 0.0028, 0.012, { p: [x, 0.038, -0.001] }, 'y', 8).cone(BROWN2, 0.0085, 0.02, { p: [x, 0.046, 0.001], r: [PI, 0, 0] }, 'y', 8); for (const t of [-0.0042, 0, 0.0042]) s.pipe(GILT, [[x + t * 0.5, 0.034, -0.002], [x + t, 0.0355, -0.009], [x + t, 0.028, -0.0112]], 0.0016, 5, 5); s.pipe(GILT, [[x, 0.034, 0], [x, 0.034, 0.005], [x, 0.027, 0.003]], 0.0015, 4, 5); }
      // Chest out, leaning into it.
      s.sphere(BROWN, 0.024, { p: [0, 0.068, 0], s: [0.86, 1.3, 0.88], r: [-0.3, 0, 0] }, 16);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const a = (i - 2 + (r % 2) * 0.5) * 0.42, y = 0.089 - r * 0.012, R = 0.0195 + r * 0.0022; s.geo(r % 2 ? BROWN2 : BRONZE, feather(0.0165, 0.012, 0.0016), { p: [Math.sin(a) * R * 0.9, y, 0.0035 + r * 0.0028 + Math.cos(a) * R * 0.86], r: [0.32, a, -PI / 2] }); }
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.2; s.geo(i % 2 ? ['ceramic', '#e9e2cf'] : WHITE, feather(0.044, 0.0145), { p: [a * 0.02, 0.051, 0.0165 + Math.abs(i - 2) * 0.0008], r: [-0.62, 0, -PI / 2 + a] }); }
      const sh: Surf[] = [RED, WHITE, RED, WHITE, RED]; sh.forEach((q, i) => s.box(q, 0.0036, i === 2 ? 0.019 : i % 2 ? 0.0175 : 0.014, 0.002, { p: [(i - 2) * 0.0036, 0.0635 + (i === 2 ? 0 : i % 2 ? 0.0007 : 0.0025), -0.0222], r: [-0.18, 0, 0] })); s.box(NAVY, 0.0196, 0.0072, 0.0026, { p: [0, 0.0752, -0.0244], r: [-0.18, 0, 0] }).box(GILT, 0.0212, 0.0016, 0.0034, { p: [0, 0.0795, -0.0253], r: [-0.18, 0, 0] });
      const wings = [1, -1].map((k) => { const w = wing(c).build(); w.position.set(k * 0.0165, 0.082, 0.002); const flip = new THREE.Group(); flip.scale.x = k; flip.add(w); w.position.x = 0.0165; s.add(flip); return w; });
      // Head: nothing on it is soft.
      const h = c.sculpt(); h.sphere(WHITE, 0.0135, { p: [0, 0.011, -0.003], s: [0.9, 0.92, 1.12] }, 14).cyl(WHITE, 0.0105, 0.016, 0.014, { p: [0, 0.001, 0] }, 'y', 12);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; h.geo(WHITE, feather(0.016, 0.0105, 0.0018), { p: [Math.sin(a) * 0.0135, -0.001, Math.cos(a) * 0.0135], r: [-0.38, a, -PI / 2, ] }); }
      for (const k of [-1, 0, 1]) h.geo(WHITE, feather(0.012, 0.007, 0.002), { p: [k * 0.004, 0.017 - Math.abs(k) * 0.002, 0.007], r: [0, PI / 2 + PI, -0.5], });
      h.profile(GILT, [[-0.013, 0.0165], [-0.021, 0.0165], [-0.0275, 0.0125], [-0.029, 0.0035], [-0.0265, 0.0065], [-0.022, 0.0075], [-0.013, 0.0065]], 0.0078, undefined, 0.0014); h.box(['ceramic', '#1a1210'], 0.0084, 0.0008, 0.011, { p: [0, 0.0087, -0.0165] });
      for (const x of [-1, 1]) { h.sphere(['ceramic', '#ffc21a'], 0.0034, { p: [x * 0.0098, 0.0128, -0.0105] }, 8).sphere(['ceramic', '#0a0a0a'], 0.0021, { p: [x * 0.0116, 0.0128, -0.0125] }, 6).box(WHITE, 0.0052, 0.0034, 0.012, { p: [x * 0.0082, 0.0169, -0.0112], r: [-0.4, x * -0.42, x * -0.3] }).box(BROWN, 0.0046, 0.0012, 0.0112, { p: [x * 0.0088, 0.0151, -0.0115], r: [-0.4, x * -0.42, x * -0.3] }); }
      const head = h.build(); s.add(head, { p: [0, 0.1, -0.007] });
      const OPEN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.12, 0.1)), SHUT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, -1.25, -1.02, 'YXZ')), wg = new Spring(150, 7), nod = new Spring(260, 9), turn = new Spring(60, 9), shot = shotWatcher(); let hold = 0.5, quiet = 0, side = 1; wg.value = 1;
      const pose = () => { const k = clamp01(wg.value, -0.08, 1.22); for (const w of wings) { w.quaternion.slerpQuaternions(SHUT, OPEN, k); w.scale.set(0.82 + 0.18 * Math.min(1, Math.max(0, k)), 1, 1); } head.rotation.set(nod.value, turn.value, 0, 'YXZ'); }; pose();
      return { group: s.build(), tick(dt, t, fired) {
        if (shot(fired)) { wg.kick(9); nod.kick(-3); hold = 0.22; quiet = 0; } hold -= dt; quiet += dt;
        // Left alone for a while it looks round at whoever is holding it.
        if (quiet < 2.2) turn.target = 0; else { if (turn.target === 0) side = Math.sin(t * 91) < 0 ? -1 : 1; turn.target = quiet % 9 < 6.5 ? side * 2.75 : 0.0001; }
        wg.target = hold > 0 ? 1 : 0.06 + Math.sin(t * 1.3) * 0.015; wg.update(dt); nod.update(dt); turn.update(dt); pose();
      } };
    },
  },
  {
    id: 'flag_usa', name: 'Old Glory', tagline: 'Thirteen stripes, fifty stars, one trigger.', perk: 'Red, white and blue fire', kind: 'bling', fits: ['rail'], weight: 0.4, sockets: [],
    build(c) {
      const s = c.sculpt('flag_usa'), wood: Surf = ['wood', '#6b3a1a'], X = 0.055, tilt = -0.03; clamp(s, c, 0.044);
      // Outrigger: the pole stands beside the sights, not in them.
      s.box(c.dark, 0.052, 0.009, 0.02, { p: [0.032, 0.0065, 0] }).cyl(BRASS, 0.0088, 0.0105, 0.034, { p: [X + 0.001, 0.014, 0], r: [0, 0, tilt] }, 'y', 14).torus(BRASS, 0.0088, 0.0018, { p: [X + 0.0034, 0.031, 0], r: [PI / 2, tilt, 0] }, TAU, 14); s.cyl(STEEL, 0.004, 0.004, 0.006, { p: [X + 0.012, 0.012, 0] }, 'x', 6);
      const mast = c.sculpt(), L = 0.285; mast.cyl(wood, 0.0036, 0.0046, L, { p: [0, L / 2, 0] }, 'y', 10).sphere(BRASS, 0.0075, { p: [0, L + 0.004, 0] }, 12).cyl(BRASS, 0.0052, 0.0052, 0.012, { p: [0, L - 0.006, 0] }, 'y', 10).cone(BRASS, 0.0062, 0.032, { p: [0, L + 0.025, 0], s: [1, 1, 0.45] }, 'y', 8);
      for (const y of [L - 0.02, L - 0.02 - FH + 0.012]) mast.torus(BRASS, 0.0062, 0.0014, { p: [0.001, y, 0], r: [PI / 2, 0, 0] }, TAU, 10);
      const pole = mast.build(); pole.position.set(X, 0.012, 0); pole.rotation.z = tilt; s.add(pole);
      const NX = 18, NY = 4, geo = new THREE.PlaneGeometry(FW, FH, NX, NY); geo.translate(FW / 2, 0, 0); const cloth = new THREE.Mesh(geo, gloryMaterial()); cloth.castShadow = true; cloth.position.set(0.004, L - 0.014 - FH / 2, 0); cloth.rotation.y = 0.24; pole.add(cloth);
      const pos = geo.attributes.position as THREE.BufferAttribute, rest = (pos.array as Float32Array).slice(), shot = shotWatcher(), bend = new Spring(120, 5); let gust = 1, ph = 0;
      const wave = (dt: number, fired: number) => {
        if (shot(fired)) { gust = Math.min(4, gust + 1.6); bend.kick(1.3); } gust = damp(gust, 1, 1.6, dt); bend.update(dt); ph += dt * (3.4 + gust * 3.2); const amp = Math.min(2, 0.7 + gust * 0.38), lift = clamp01((gust - 1) * 0.35, 0, 1);
        // Two waves run out along the cloth; it stays pinned at the hoist and gives up the length the ripples eat.
        for (let i = 0; i < pos.count; i++) { const x = rest[i * 3]!, y = rest[i * 3 + 1]!, k = x / FW, e = k * (1.35 - 0.35 * k), a = ph - k * 7.2 + y * 7; pos.setXYZ(i, x * (1 - 0.05 * amp * k), y - e * k * 0.022 * (1 - lift) + Math.sin(ph * 0.62 - k * 4) * 0.006 * k * amp, (Math.sin(a) * 0.017 + Math.sin(a * 1.9 + 1.3) * 0.005) * e * amp); }
        pos.needsUpdate = true; geo.computeVertexNormals(); pole.rotation.set(-clamp01(bend.value, -0.16, 0.16), 0, tilt);
      }; ph = 1.7; wave(0.001, 99);
      return { group: s.build(), tick(dt, _t, fired) { wave(dt, fired); } };
    },
  },
  {
    id: 'apple_pie', name: 'Apple Pie', tagline: 'Rest on scope until golden. Serves eight, or one.', perk: 'Damage taken −5%', kind: 'bling', fits: ['rail'], weight: 0.4, sockets: [],
    build(c) {
      const s = c.sculpt('apple_pie'), R = 0.0405, CANT = 0.24, SEAT = 0.0222; /* tipped toward the shooter, who would otherwise only ever see tin */ clamp(s, c, 0.036); s.cyl(c.dark, 0.009, 0.012, 0.01, { p: [0, 0.0155, 0] }, 'y', 14).cyl(c.dark, 0.0175, 0.015, 0.003, { p: [0, 0.0208, 0], r: [CANT, 0, 0] }, 'y', 16);
      const p = c.sculpt(), tin: Surf = ['steel', '#cfd5db'], gold: Surf[] = [['matte', '#cf8431'], ['matte', '#b96f22']], dome = (r: number) => 0.0195 - (r / R) ** 2 * 0.0045;
      p.lathe(tin, [[0, 0], [0.03, 0], [0.0315, 0.0012], [0.0395, 0.0132], [0.0445, 0.0142], [0.0448, 0.0152], [0.039, 0.0148], [0.0305, 0.002]], undefined, 24);
      p.lathe(['ceramic', '#5e2208'], [[0.0385, 0.0128], [0.028, 0.0152], [0.014, 0.0168], [0, 0.0172]], undefined, 22);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.008 + i * 0.0029; p.sphere(['ceramic', i % 2 ? '#a85a16' : '#8a3e10'], 0.0052, { p: [Math.cos(a) * r, 0.0145 - (r / R) ** 2 * 0.003, Math.sin(a) * r], s: [1.3, 0.75, 0.9], r: [0, a, 0] }, 7); }
      // A real weave: each strip goes over one and under the next.
      const N = 5, gap = 0.0142; for (const d of [0, 1]) for (let i = 0; i < N; i++) { const o = (i - (N - 1) / 2) * gap, half = Math.sqrt(R * R - o * o) - 0.001; p.geo(gold[(i + d) % 2]!, strip(half, 0.0076, 0.0022, (u) => dome(Math.hypot(u, o)) + Math.cos((u / gap) * PI) * ((i + d) % 2 ? 1 : -1) * 0.0013), { p: d ? [o, 0, 0] : [0, 0, o], r: d ? [0, PI / 2, 0] : [0, 0, 0] }); }
      p.geo(['matte', '#b0661f'], crimp(R, 0.0044, 20), { p: [0, 0.0168, 0] });
      const pie = p.build(); s.add(pie, { p: [0, SEAT, 0], r: [CANT, 0, 0] });
      const M = 9, steam = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(M * 3), 3), sc = new THREE.BufferAttribute(new Float32Array(M * 4).fill(1), 4), age = Array.from({ length: M }, (_, i) => i / M); steam.setAttribute('position', sp); steam.setAttribute('color', sc); const cloud = new THREE.Points(steam, steamMaterial()); cloud.position.y = SEAT + 0.021; cloud.frustumCulled = false; cloud.renderOrder = 3; s.add(cloud);
      // Crumbs share one small mesh, off until somebody shoots.
      const K = 7, cg = new THREE.TetrahedronGeometry(0.0022), one = cg.attributes.position!.array as Float32Array, V = one.length / 3, ct = c.sculpt(); for (let i = 0; i < K; i++) ct.geo(gold[i % 2]!, cg.clone()); const crumbs = ct.build(), cm = crumbs.children[0] as THREE.Mesh, cp = cm.geometry.attributes.position as THREE.BufferAttribute, cs = Array.from({ length: K }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), l: 0 })); let next = 0; cm.castShadow = false; cm.frustumCulled = false; crumbs.visible = false; s.add(crumbs);
      const rx = new Spring(260, 5), rz = new Spring(220, 5), sq = new Spring(420, 9), shot = shotWatcher(), g = s.build(); let hot = 0, clear = 1;
      const vent = (dt: number) => {
        // In the hand the view runs down -Z, so a pie dead ahead and just below the eye is being aimed over: hold the steam back.
        _v.setFromMatrixPosition(g.matrixWorld); clear = damp(clear, Math.abs(_v.x) < 0.02 && _v.y < 0 && _v.z < -0.06 ? 0.12 : 1, 12, dt);
        for (let i = 0; i < M; i++) { let a = age[i]! + dt * (0.42 + hot * 0.9); if (a > 1) a -= 1; age[i] = a; const w = i * 2.4 + a * 3.2; sp.setXYZ(i, Math.cos(i * 2.4) * 0.016 * (1 - a * 0.5) + Math.sin(w) * 0.007 * a, a * (0.052 + hot * 0.02), Math.sin(i * 2.4) * 0.016 * (1 - a * 0.5) + Math.cos(w * 0.8) * 0.006 * a); sc.setW(i, Math.sin(Math.min(1, a * 1.15) * PI) * (0.2 + hot * 0.3) * clear); } sp.needsUpdate = sc.needsUpdate = true;
      }; vent(0.001);
      return { group: g, tick(dt, _t, fired) {
        if (shot(fired)) { rx.kick(-4.5); rz.kick(rand(-3.5, 3.5)); sq.kick(-4); hot = Math.min(1, hot + 0.45); for (let k = 0; k < 2; k++) { const b = cs[next++ % K]!, a = rand(0, TAU); b.p.set(Math.cos(a) * R, SEAT + 0.02 - Math.sin(a) * 0.01, Math.sin(a) * R); b.v.set(Math.cos(a) * rand(0.1, 0.35), rand(0.25, 0.6), Math.sin(a) * rand(0.1, 0.3)); b.l = 0.55; } crumbs.visible = true; }
        hot = damp(hot, 0, 1.3, dt); rx.update(dt); rz.update(dt); sq.update(dt); const k = clamp01(sq.value, -0.22, 0.22); pie.rotation.set(CANT + clamp01(rx.value, -0.24, 0.24), 0, clamp01(rz.value, -0.24, 0.24)); pie.scale.set(1 - k * 0.4, 1 + k, 1 - k * 0.4); pie.position.y = SEAT + Math.abs(rx.value) * 0.012; vent(dt);
        if (crumbs.visible) { let live = false; cs.forEach((b, i) => { b.l -= dt; const on = b.l > 0; live ||= on; if (on) { b.v.y -= 3.6 * dt; b.p.addScaledVector(b.v, dt); } for (let j = 0; j < V; j++) cp.setXYZ(i * V + j, on ? b.p.x + one[j * 3]! : 0, on ? b.p.y + one[j * 3 + 1]! : 0, on ? b.p.z + one[j * 3 + 2]! : 0); }); cp.needsUpdate = true; crumbs.visible = live; }
      } };
    },
  },
];
