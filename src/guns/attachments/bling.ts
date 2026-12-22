import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { signTexture } from '../../core/mats';
import { Spring, TAU, clamp as clamp01, damp } from '../../core/math';
import type { Surf } from '../../core/sculpt';
import type { PartDef } from '../../core/types';
import { BRASS, CHROME, Pendulum, STEEL, clamp, helix, shotWatcher } from './kit';

const PI = Math.PI;

function fluffyDie(size: number, surf: Surf) {
  const g = new RoundedBoxGeometry(size, size, size, 3, size * 0.2), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 913 + v.y * 1571 + v.z * 733) * Math.cos(v.x * 1277 - v.z * 1999); v.multiplyScalar(1 + n * 0.05); p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('normal'); g.computeVertexNormals(); return [surf, g] as const;
}
const PIPS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };

let flagMat: THREE.Material | null = null;
const flagMaterial = () => {
  if (!flagMat) { flagMat = new THREE.MeshStandardMaterial({ map: signTexture('BANG!', { w: 512, h: 320, bg: '#ff5a1f', fg: '#fff3d6', key: 'gunflag', draw(g, w, h) { g.fillStyle = '#ffd21f'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = i % 2 ? h * 0.36 : h * 0.62; g.lineTo(w / 2 + Math.cos(a) * r * 1.5, h / 2 + Math.sin(a) * r * 0.86); } g.fill(); g.fillStyle = '#e5172f'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = i % 2 ? h * 0.3 : h * 0.52; g.lineTo(w / 2 + Math.cos(a) * r * 1.5, h / 2 + Math.sin(a) * r * 0.86); } g.fill(); } }), side: THREE.DoubleSide, roughness: 0.8 }); flagMat.userData.shared = true; }
  return flagMat;
};

export const BLING: PartDef[] = [
  {
    id: 'fuzzy_dice', name: 'Fuzzy Dice', tagline: 'Adds nothing. Mandatory.', kind: 'bling', fits: ['rail'], weight: 0.2, sockets: [],
    build(c) {
      const s = c.sculpt('fuzzy_dice'), pink: Surf = ['matte', '#ff3d9a'], white: Surf = ['matte', '#fff7ef']; clamp(s, c, 0.03);
      s.pipe(CHROME, [[0, 0.01, 0], [0, 0.06, 0], [0.004, 0.105, 0], [0.03, 0.124, 0], [0.056, 0.118, 0]], 0.0032, 20, 7); s.sphere(CHROME, 0.006, { p: [0.057, 0.118, 0] }, 10);
      const mk = (len: number, rot: number, z: number, faces: number[], col: Surf, pip: Surf) => {
        const d = c.sculpt().cyl(['matte', '#ffffff'], 0.0011, 0.0011, len, { p: [0, -len / 2, 0] }, 'y', 5), S = 0.046, [sf, g] = fluffyDie(S, col); const dy = -len - S / 2; d.geo(sf, g, { p: [0, dy, 0], r: [0, rot, 0] });
        const H = S / 2 + 0.0008, q = S * 0.26; faces.forEach((f, i) => { for (const [u, v] of PIPS[f]!) { const t = new THREE.Matrix4().makeRotationY(rot), a = u * q, b = v * q, pos = i === 0 ? [H, a, b] : i === 1 ? [-H, a, b] : i === 2 ? [a, b, H] : i === 3 ? [a, b, -H] : i === 4 ? [a, H, b] : [a, -H, b], w = new THREE.Vector3(pos[0], pos[1], pos[2]).applyMatrix4(t); d.sphere(pip, 0.0046, { p: [w.x, w.y + dy, w.z] }, 6); } });
        const pv = d.build(); s.add(pv, { p: [0.057, 0.117, z] }); return new Pendulum(pv, len + S / 2, 1.1);
      };
      const a = mk(0.03, 0.4, 0.012, [6, 1, 5, 2, 3, 4], pink, white), b = mk(0.075, -0.5, -0.012, [1, 6, 3, 4, 5, 2], white, ['matte', '#17181c']), shot = shotWatcher(), g = s.build();
      return { group: g, tick(dt, _t, fired) { if (shot(fired)) { a.kick(0.05, 0.03, 0.12); b.kick(-0.06, 0.03, 0.1); } a.update(dt); b.update(dt); } };
    },
  },
  {
    id: 'cup_holder', name: 'Cup Holder', tagline: 'Recoil is temporary. Coffee is forever.', kind: 'bling', fits: ['rail'], weight: 0.4, sockets: [],
    build(c) {
      const s = c.sculpt('cup_holder'), x = 0.062, paper: Surf = ['matte', '#fff4e0']; clamp(s, c, 0.05); s.pipe(c.body, [[0.005, 0.014, 0], [0.02, 0.03, 0], [0.028, 0.035, 0]], 0.0055, 8, 7);
      s.torus(c.body, 0.0355, 0.0045, { p: [x, 0.036, 0], r: [PI / 2, 0, 0] }, TAU, 28); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; s.box(c.body, 0.004, 0.045, 0.007, { p: [x + Math.cos(a) * 0.033, 0.014, Math.sin(a) * 0.033], r: [0, -a, 0] }); } s.cyl(c.body, 0.035, 0.035, 0.004, { p: [x, -0.009, 0] }, 'y', 24);
      s.lathe(paper, [[0.0, 0], [0.0245, 0], [0.0345, 0.098], [0.0365, 0.1], [0.0345, 0.103], [0.0325, 0.1], [0.0235, 0.004]], { p: [x, -0.006, 0] }, 26); s.lathe(['matte', '#8a4a22'], [[0.0288, 0.036], [0.0328, 0.076]], { p: [x, -0.006, 0] }, 26); s.sign('HOT\nLEAD', 0.034, 0.028, { bg: 'transparent', fg: '#fff4e0' }, { p: [x + 0.0318, 0.05, 0], r: [0, PI / 2, 0], s: 1 });
      const liquid = c.sculpt().cyl(['ceramic', '#4a2410'], 0.0322, 0.0305, 0.006, undefined, 'y', 22).torus(['matte', '#d9a56a'], 0.029, 0.0024, { p: [0, 0.003, 0], r: [PI / 2, 0, 0] }, TAU, 22).build(); s.add(liquid, { p: [x, 0.082, 0] });
      const tx = new Spring(90, 3.2), tz = new Spring(90, 3.2), lift = new Spring(160, 6), shot = shotWatcher(), prev = new THREE.Vector3(), now = new THREE.Vector3(), g = s.build(); let init = false;
      return { group: g, tick(dt, _t, fired) { now.setFromMatrixPosition(liquid.matrixWorld); if (init && now.distanceToSquared(prev) < 0.25) { tz.kick((now.x - prev.x) * 40); tx.kick((now.z - prev.z) * -40); } prev.copy(now); init = true; if (shot(fired)) { tx.kick(4.5); tz.kick((Math.random() - 0.5) * 4); lift.kick(0.12); } tx.update(dt); tz.update(dt); lift.update(dt); liquid.rotation.set(clamp01(tx.value, -0.3, 0.3), 0, clamp01(tz.value, -0.3, 0.3)); liquid.position.y = 0.082 + clamp01(lift.value, -0.004, 0.012); } };
    },
  },
  {
    id: 'flag', name: 'Little Flag', tagline: 'Technically a warning label.', kind: 'bling', fits: ['rail'], weight: 0.2, sockets: [],
    build(c) {
      const s = c.sculpt('flag'); clamp(s, c, 0.03); s.cyl(c.dark, 0.007, 0.009, 0.02, { p: [0, 0.02, 0] }, 'y', 12); s.cyl(CHROME, 0.0028, 0.0034, 0.32, { p: [0, 0.18, 0] }, 'y', 8); s.sphere(BRASS, 0.008, { p: [0, 0.344, 0] }, 12);
      const W = 0.2, H = 0.12, geo = new THREE.PlaneGeometry(W, H, 12, 3); geo.translate(W / 2, 0, 0); geo.rotateY(-PI / 2); const m = new THREE.Mesh(geo, flagMaterial()); m.castShadow = true; s.add(m, { p: [0, 0.275, 0.003] });
      const pos = geo.attributes.position as THREE.BufferAttribute, rest = (pos.array as Float32Array).slice(), shot = shotWatcher(); let gust = 1, ph = 0;
      const wave = (dt: number, fired: number) => { if (shot(fired)) gust = 3.2; gust = damp(gust, 1, 2, dt); ph += dt * (4 + gust * 3); for (let i = 0; i < pos.count; i++) { const z = rest[i * 3 + 2]!, k = z / W; pos.setX(i, Math.sin(ph - k * 7) * 0.02 * k * Math.min(1.8, gust)); pos.setY(i, rest[i * 3 + 1]! - k * k * 0.014 + Math.sin(ph * 0.7 - k * 5) * 0.004 * k); } pos.needsUpdate = true; geo.computeVertexNormals(); }; wave(0.01, 99);
      return { group: s.build(), tick(dt, _t, fired) { wave(dt, fired); } };
    },
  },
  {
    id: 'rubber_duck', name: 'Rubber Duck', tagline: 'Stares at you while you work. Judging.', kind: 'bling', fits: ['rail'], weight: 0.2, sockets: [],
    build(c) {
      const s = c.sculpt('rubber_duck'), yel: Surf = ['ceramic', '#ffcf1a']; clamp(s, c, 0.035); s.cyl(c.dark, 0.014, 0.018, 0.005, { p: [0, 0.0145, 0] }, 'y', 16); const coil = c.sculpt().pipe(STEEL, helix(0.009, 0.014, 3, 8), 0.0018, 40, 5).build(); coil.rotation.x = -PI / 2; coil.position.y = 0.016; s.add(coil, { p: [0, 0.016, 0], r: [-PI / 2, 0, 0] });
      // Faces +Z, i.e. straight at the player.
      const d = c.sculpt(); d.sphere(yel, 0.032, { p: [0, 0.026, -0.004], s: [0.92, 0.78, 1.18] }, 20); d.sphere(yel, 0.0225, { p: [0, 0.062, 0.016] }, 18); d.cone(yel, 0.014, 0.034, { p: [0, 0.046, -0.041], r: [-0.85, 0, 0], s: [1.25, 1, 0.7] }, 'y', 12);
      for (const x of [-1, 1]) { d.sphere(yel, 0.017, { p: [x * 0.0275, 0.03, -0.008], s: [0.45, 0.72, 1.2], r: [0.25, 0, 0] }, 12); d.sphere(['ceramic', '#101010'], 0.0036, { p: [x * 0.0125, 0.068, 0.0335] }, 8); d.sphere(['glow', '#ffffff'], 0.0011, { p: [x * 0.0118, 0.0695, 0.0368] }, 6); d.box(['paint', '#6b3a00'], 0.009, 0.0022, 0.003, { p: [x * 0.0125, 0.0745, 0.0345], r: [0, 0, x * 0.42] }); }
      d.sphere(['paint', '#ff6a14'], 0.0095, { p: [0, 0.0595, 0.039], s: [1.25, 0.36, 1.15] }, 14); d.sphere(['paint', '#e2540a'], 0.0085, { p: [0, 0.0565, 0.037], s: [1.1, 0.3, 1] }, 12);
      const duck = d.build(); s.add(duck, { p: [0, 0.026, 0] }); const rx = new Spring(230, 4.5), rz = new Spring(170, 4), sq = new Spring(300, 9), shot = shotWatcher();
      return { group: s.build(), tick(dt, t, fired) { if (shot(fired)) { rx.kick(-6); rz.kick((Math.random() - 0.5) * 9); sq.kick(-4); } rx.update(dt); rz.update(dt); sq.update(dt); const k = clamp01(sq.value, -0.3, 0.3); duck.rotation.set(rx.value, 0, rz.value + Math.sin(t * 1.7) * 0.03); duck.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); coil.scale.z = 1 + k; } };
    },
  },
];
