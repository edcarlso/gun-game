import * as THREE from 'three';

/** Spilt something. Darker in the middle and a bright lip: the lip is where it starts to hurt. */
export const spillG = (() => {
  const n = 40, v: number[] = [], c: number[] = [], R = (i: number) => 1 + 0.045 * Math.sin(i * 0.9425) + 0.03 * Math.sin(i * 2.042 + 1); const rows: [number, number[]][] = [[0, [0.34, 0.3, 0.42, 0.3]], [0.8, [0.5, 0.45, 0.6, 0.42]], [0.9, [1.25, 1.2, 1.25, 0.95]], [1, [1.5, 1.45, 1.4, 0.9]], [1.06, [1, 1, 1, 0]]];
  for (let i = 0; i < n; i++) for (let k = 0; k < rows.length - 1; k++) { const [r0, c0] = rows[k]!, [r1, c1] = rows[k + 1]!, at = (j: number, r: number) => { const a = (j / n) * 6.28318, q = r * R(j % n); return [Math.sin(a) * q, 0, Math.cos(a) * q]; }, A = at(i, r0), B = at(i, r1), C = at(i + 1, r1), D = at(i + 1, r0); v.push(...A, ...B, ...C); c.push(...c0, ...c1, ...c1); if (r0) { v.push(...A, ...C, ...D); c.push(...c0, ...c1, ...c0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.userData.shared = true; return g;
})();
