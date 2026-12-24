import * as THREE from 'three';
import type { LevelDef } from '../core/types';
import type { Surf } from '../core/sculpt';
import type { PropId } from '../core/catalog';
import { beamMat, fade, Stage, tiles, type Frame, type PutOpts } from './kit';
import { stockShelf } from './scenery';

type Item = readonly [PropId, number?];
const X = 13, ZB = -15, ZF = 13, H = 8.6, PI = Math.PI;
const NAVY: Surf = ['matte', '#12355c'], NAVY2: Surf = ['matte', '#0c2646'], TEAL: Surf = ['matte', '#1a7f9c'], BRASS: Surf = ['gold', '#d9a441'], DARK: Surf = ['gunmetal', '#28303e'], STEEL: Surf = ['steel', '#a9b2bc'], CYAN: Surf = ['glow', '#4fe6ff'], CORAL: Surf = ['paint', '#ff6a3c'], YEL: Surf = ['paint', '#ffc81f'], CREAM: Surf = ['ceramic', '#f3f7fa'];

/** Vertex-coloured shape for wave bands and glowing portholes: bottom colour to top colour. */
function gradient(g: THREE.BufferGeometry, lo: string, hi: string) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeBoundingBox(); const p = g.attributes.position!, { min, max } = g.boundingBox!, a = new THREE.Color(lo), b = new THREE.Color(hi), c = new THREE.Color(), o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.lerpColors(a, b, (p.getY(i) - min.y) / (max.y - min.y)).toArray(o, i * 3); g.setAttribute('color', new THREE.BufferAttribute(o, 3)); return g; }
const swell = (w: number, y: number, amp: number, len: number, ph: number, h: number) => { const s = new THREE.Shape(), n = Math.round(w / 0.25); s.moveTo(-w / 2, y - h); for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w; s.lineTo(x, y + Math.sin((x / len) * PI * 2 + ph) * amp); } s.lineTo(w / 2, y - h); return new THREE.ShapeGeometry(s); };

/** Hull-plated wall with painted swell and lit portholes, facing +Z. */
function wall(f: Frame, w: number, ports: readonly number[], py = 3.7) {
  f.art((s) => {
    s.box(NAVY, w, H, 0.3, { p: [0, H / 2, -0.15] }).box(DARK, w, 0.34, 0.08, { p: [0, 0.17, 0.02] }).box(BRASS, w, 0.05, 0.1, { p: [0, 0.36, 0.02] }).box(CYAN, w, 0.03, 0.04, { p: [0, 0.42, 0.02] }); s.box(NAVY2, w, 1.6, 0.06, { p: [0, H - 0.8, 0.02] }).box(BRASS, w, 0.06, 0.1, { p: [0, H - 1.6, 0.03] }).cyl(['gold', '#c8743a'], 0.11, 0.11, w, { p: [0, H - 0.75, 0.22] }, 'x', 8).cyl(STEEL, 0.07, 0.07, w, { p: [0, H - 1.1, 0.18] }, 'x', 8);
    const n = Math.round(w / 3.7); for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w; s.box(['matte', '#184a78'], 0.28, H, 0.16, { p: [x, H / 2, 0.03] }); for (let y = 0.7; y < H - 1.7; y += 0.62) s.geo(BRASS, new THREE.OctahedronGeometry(0.045), { p: [x, y, 0.11] }); }
  });
  f.geo('matte', gradient(swell(w, 2.5, 0.16, 2.6, 0, 2.08), '#0f5f86', '#1f9fb8').translate(0, 0, 0.012), false); f.geo('matte', gradient(swell(w, 1.75, 0.14, 1.9, 2, 1.33), '#0a3f66', '#157a9c').translate(0, 0, 0.024), false);
  for (const x of ports) f.breaks({ name: 'Sea View', mat: 'glass', hp: 30, value: 12, bits: 3, bursts: [['water', 16]], throws: { pane: { shards: 26 }, ring: { out: -1.6, up: 1.6, spin: 4, mass: 5, sound: 'clank' } } }, (f) => { f.art((s) => { s.bit('ring'); s.geo(BRASS, new THREE.TorusGeometry(0.78, 0.1, 4, 20), { p: [x, py, 0.08] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; s.geo(['chrome', '#dfe6ee'], new THREE.OctahedronGeometry(0.05), { p: [x + Math.sin(a) * 0.79, py + Math.cos(a) * 0.79, 0.18] }); } s.bit('pane'); for (let i = 0; i < 4; i++) for (let q = 0; q < 5; q++) s.geo(['matte', '#0a4470'], new THREE.PlaneGeometry(0.09, 0.2), { p: [x - 0.42 + i * 0.27 + Math.sin(q + i) * 0.03, py - 0.6 + q * 0.17 - (i % 2) * 0.1, 0.06], r: [0, 0, Math.sin(q * 1.3 + i) * 0.4] }); }); const g = gradient(new THREE.CircleGeometry(0.78, 26), '#0c5a9c', '#8feaff').translate(x, py, 0.05); g.userData.bit = 'pane'; f.geo('glow', g, false); });
  f.solid(w, H, 0.3, 0, 0, -0.15, 'metal');
}
/** Caustics: one tiling net of light, drifting over the floor and the ceiling. */
function caustics(st: Stage) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; const n = 6, P = Array.from({ length: n * n }, () => [st.r(-0.38, 0.38), st.r(-0.38, 0.38)] as const), at = (i: number, j: number) => { const q = P[((j + n) % n) * n + ((i + n) % n)]!; return [((i + 0.5 + q[0]) * 256) / n, ((j + 0.5 + q[1]) * 256) / n] as const; };
  for (const [lw, a] of [[9, 0.16], [4, 0.35], [1.6, 0.8]] as const) { g.strokeStyle = `rgba(170,235,255,${a})`; g.lineWidth = lw; for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 9] as const, k = [(p[0] + r[0]) / 2 - 9, (p[1] + r[1]) / 2] as const; g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...m, ...q); g.moveTo(...p); g.quadraticCurveTo(...k, ...r); g.stroke(); } }
  const t = st.b.own(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, color: 0x1f5a74 });
  const W = X * 2, L = ZF - ZB, zc = (ZF + ZB) / 2, plane = (y: number, s: number, down: boolean) => { const p = new THREE.PlaneGeometry(W, L).rotateX(down ? PI / 2 : -PI / 2).translate(0, y, zc), uv = p.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * W) / s, (uv.getY(i) * L) / s); return p; };
  st.push(m, plane(0.022, 4.2, false), false); st.push(m, plane(H - 0.42, 6, true), false); st.b.tick((_dt, T) => t.offset.set(T * 0.021 + Math.sin(T * 0.7) * 0.02, T * 0.013 + Math.cos(T * 0.55) * 0.024));
}
/** Stepped display stand facing +Z; rows front to back, each a little higher. */
function bleachers(f: Frame, w: number, rows: readonly (readonly Item[])[], o: PutOpts & { trim?: Surf; max?: number; rise?: number } = {}) { const { trim = CORAL, max = 5, rise = 0.42, ...put } = o; rows.forEach((items, i) => { const h = 0.42 + i * rise, z = -i * 0.46; f.breaks({ name: 'Standing Room', hp: 130, value: 40, bits: 5 }, (f) => { f.boards(4, NAVY2, w, h, 0.46, 0, 0, z, { mat: 'wood' }); f.art((s) => s.box(trim, w + 0.02, 0.06, 0.03, { p: [0, h - 0.04, z + 0.235] }).box(CYAN, w - 0.1, 0.016, 0.02, { p: [0, h - 0.085, z + 0.24] }), false); }); f.fill(items, w - 0.1, h, z, { max, pad: 0.1, ...put }); }); }
/** Free-standing billboard on two posts, facing +Z. */
function billboard(f: Frame, text: string, w: number, h: number, y: number, bg: string, fg: string, back: string) { f.breaks({ name: 'Word of Mouth', mat: 'metal', hp: 90, value: 25, bits: 5, sound: 'gong_tin' }, (f) => { f.art((s) => { for (const k of [-1, 1]) s.cyl(BRASS, 0.05, 0.05, y + h / 2, { p: [k * w * 0.38, (y + h / 2) / 2, -0.09] }, 'y', 8).cyl(DARK, 0.2, 0.24, 0.08, { p: [k * w * 0.38, 0.04, -0.09] }, 'y', 12); s.box(BRASS, w + 0.14, h + 0.14, 0.08, { p: [0, y, -0.05] }); s.box(DARK, w + 0.02, h + 0.02, 0.05, { p: [0, y, -0.1] }); }); f.sign(text, w, h, 0, y, 0, { bg, fg, border: fg }); f.sign(back, w, h, 0, y, -0.13, { bg, fg, border: fg }, false, PI); for (const k of [-1, 1]) f.solid(0.12, y + h / 2, 0.12, k * w * 0.38, 0, -0.09, 'metal'); f.solid(w + 0.14, h + 0.14, 0.05, 0, y - h / 2 - 0.07, -0.065, 'metal'); }); }

export const aquarium: LevelDef = {
  id: 'aquarium', name: 'Robo-Aquarium', blurb: 'The real fish retired to the sea. These ones take AA batteries. The water is real.', space: 'indoor', accent: '#4fe0ff',
  poster: 'radial-gradient(circle at 63% 48%, #14202c 0 2%, #ffe27a 2.2% 4.4%, #dfe6ee 4.6% 5.6%, transparent 5.9%), radial-gradient(ellipse 2.6% 17% at 57% 54%, #fff8ea 97%, transparent), radial-gradient(ellipse 3% 18% at 46% 54%, #fff8ea 97%, transparent), radial-gradient(ellipse 22% 23% at 51% 54%, #ff6a10 98%, transparent), conic-gradient(from 238deg at 100% 50%, #ff6a10 0 64deg, transparent 64.5deg) 26% 56%/18% 46% no-repeat, linear-gradient(#d9a441, #d9a441) 50% 26%/2% 14% no-repeat, radial-gradient(circle at 46.5% 17%, transparent 0 3%, #d9a441 3.3% 5.2%, transparent 5.5%), radial-gradient(circle at 53.5% 17%, transparent 0 3%, #d9a441 3.3% 5.2%, transparent 5.5%), radial-gradient(circle at 80% 34%, #c8f4ff 0 2%, transparent 2.3%), radial-gradient(circle at 85% 18%, #c8f4ff 0 1.3%, transparent 1.6%), linear-gradient(#e8c890, #b99258) 50% 100%/100% 12% no-repeat, linear-gradient(#6fe4ff, #1a86cc 45%, #0a3870)',
  sky: { top: 0x2a6fa8, horizon: 0x5fb8e0, ground: 0x123a5c, sun: [0.28, 0.86, 0.42], sunColor: 0xd8f2ff, sunIntensity: 1.7, ambient: 0x9fd4ff, ambientIntensity: 1.15, fog: { color: 0x0f4a78, near: 14, far: 62 } },
  spawn: { p: [0, 0, 10.6], yaw: 0 }, bounds: { min: [-X + 0.1, 0, ZB + 0.1], max: [X - 0.1, 8, ZF - 0.15] },
  build(b) {
    const st = new Stage(b, 41), f = st.root, L = ZF - ZB, zc = (ZF + ZB) / 2; st.shadowMin = 0.75;

    // ── hull ──
    wall(st.at(0, 0, ZB), X * 2, [-9.2, 9.2], 4.6); wall(st.at(0, 0, ZF, PI), X * 2, [-9.2, -5.5, 5.5, 9.2]); wall(st.at(-X, 0, zc, PI / 2), L, [-9.2, -5.5, -1.8, 1.8, 5.5, 9.2], 4.2); wall(st.at(X, 0, zc, -PI / 2), L, [-9.2, -5.5, -1.8, 1.8, 5.5, 9.2], 4.2);
    f.art((s) => {
      s.box(['matte', '#0a2440'], X * 2, 0.2, L, { p: [0, H + 0.1, zc] }); for (let z = ZB + 2; z < ZF; z += 4) s.box(DARK, X * 2, 0.32, 0.22, { p: [0, H - 0.16, z] }); for (const x of [-9.4, 9.4]) s.cyl(STEEL, 0.34, 0.34, L, { p: [x, H - 0.7, zc] }, 'z', 12);
      // Shark rails and whale cables stay behind when their cargo leaves.
      for (const x of [-8.2, 8.1]) { s.box(YEL, 0.16, 0.2, 17, { p: [x, 5.72, -1] }); for (const z of [-9, -3.5, 2, 7]) s.cyl(STEEL, 0.02, 0.02, H - 5.8, { p: [x, (H + 5.8) / 2, z] }, 'y', 5); for (let i = 0; i < 14; i++) s.box(DARK, 0.165, 0.205, 0.3, { p: [x, 5.7, -9 + i * 1.2] }); }
      for (const [x, z, y] of [[-2.6, -1.8, 6.8], [2.5, -3.2, 6.8], [-0.3, -2.45, 7.0]] as const) { s.cyl(STEEL, 0.03, 0.03, H - y, { p: [x, (H + y) / 2, z] }, 'y', 6); s.torus(BRASS, 0.1, 0.03, { p: [x, y, z] }, PI * 2, 10); }
    }, false);
    for (const x of [-4.6, 4.6]) for (let i = 0; i < 6; i++) { const l = (L - 3) / 6; f.breaks({ name: 'Dimmer', mat: 'glass', hp: 14, value: 6, bits: 2 }, (f) => f.art((s) => { for (const q of [-0.25, 0.25]) s.box(['glow', '#9fe8ff'], 0.5, 0.05, l / 2, { p: [x, H - 0.34, zc + (i - 2.5 + q) * l] }); }, false)); }
    { const m = beamMat(0x6fd8ff, 0.055); for (const [x, z, w, k] of [[-5.2, 2.5, 1.1, 1.5], [4.6, -0.5, 1.4, -1.2], [-3.4, -6.5, 1.2, 1], [6.4, 6, 1, -1.4], [0.6, -8.8, 1.6, 0.8]] as const) for (const r of [0, PI / 2]) st.push(m, fade(new THREE.BufferGeometry().setFromPoints([[-w * 0.4, H, 0], [k - w, 0, 0], [k + w, 0, 0], [-w * 0.4, H, 0], [k + w, 0, 0], [w * 0.4, H, 0]].map((q) => new THREE.Vector3(...(q as [number, number, number])))), (_x, y) => (y / H) ** 1.5).rotateY(r + 0.4).translate(x, 0, z), false); }
    caustics(st);

    // Way in, shut for the duration.
    st.at(0, 0, ZF, PI).art((s) => { s.box(BRASS, 5, 3.7, 0.16, { p: [0, 1.85, 0.06] }).box(DARK, 4.6, 3.45, 0.1, { p: [0, 1.73, 0.12] }); });
    for (const k of [-1, 1]) st.at(0, 0, ZF, PI).breaks({ name: 'Other Door', mat: 'metal', hp: 160, value: 60, bits: 4, sound: 'gong_tin', throws: { light: { shards: 20 } } }, (f) => f.art((s) => { for (const y of [0.4425, 1.2675, 2.0925, 2.9175]) s.box(TEAL, 2.2, 0.825, 0.08, { p: [k * 1.12, y, 0.18] }); s.geo(BRASS, new THREE.TorusGeometry(0.55, 0.08, 6, 24), { p: [k * 1.12, 2.3, 0.23] }).bit('light').cyl(['glow', '#7fdcff'], 0.52, 0.52, 0.02, { p: [k * 1.12, 2.3, 0.225] }, 'z', 24).bit('').cyl(BRASS, 0.035, 0.035, 0.9, { p: [k * 0.2, 1.15, 0.3] }, 'y', 8); for (const y of [0.25, 0.95, 1.55, 3.15]) s.box(BRASS, 2.2, 0.05, 0.03, { p: [k * 1.12, y, 0.23] }); })); f.solid(5, 3.7, 0.24, 0, 0, ZF - 0.12, 'metal'); f.sign('FISH, PLEASE USE OTHER DOOR', 4.6, 0.55, 0, 4.2, ZF - 0.14, { bg: '#ffc81f', fg: '#12304c', border: '#12304c' }, false, PI);

    // ── straight ahead: the reason for the building code ──
    f.put('tank_giant', 0, 0, -13.62, { v: 0 }); f.sign('YOU TAPPED\nON THE GLASS', 6, 2.3, 0, 2.9, ZB + 0.1, { bg: '#ffc81f', fg: '#12304c', border: '#12304c' });
    for (const sd of [-1, 1]) { f.put('water_pump', sd * 7.5, 0, -13.9); for (const [x, z] of [[9.2, -14.2], [9.85, -14.1]] as const) f.put('fish_food_drum', sd * x, 0, z, { ry: x * 7 }); f.put('fish_food_drum', sd * 6.35, 0, -12.4, { ry: sd }); }
    f.put('whale_model', 0, 4.55, -2.5, { ry: -1.25 });
    const isle = st.at(0, 0, -6.6); isle.art((s) => { for (const [r, h] of [[1.75, 0.18], [1.4, 0.36]] as const) s.cyl(NAVY2, r, r, 0.18, { p: [0, h - 0.09, 0] }, 'y', 30).torus(BRASS, r, 0.03, { p: [0, h - 0.02, 0], r: [PI / 2, 0, 0] }, PI * 2, 34).torus(CYAN, r + 0.005, 0.014, { p: [0, h - 0.09, 0], r: [PI / 2, 0, 0] }, PI * 2, 34); }); isle.solidCyl(1.75, 0.18, 0, 0, 0, 'metal').solidCyl(1.4, 0.18, 0, 0.18, 0, 'metal').put('mini_sub', 0, 0.36, 0, { ry: 0.75 });
    for (const sd of [-1, 1]) [3.4, -0.6, -4.6].forEach((z, i) => f.put('jelly_lamp', sd * 3.4, 0, z, { v: i + (sd > 0 ? 1 : 0), ry: i }));

    // ── left: things you may touch, then the ones you may not ──
    for (const [z, r] of [[0.6, 0.3], [-5.4, 1.1]] as const) f.put('touch_pool', -8.2, 0, z, { ry: r }); f.put('robo_shark', -8.2, 5.56, 0.9, { ry: 0.75 }); f.put('robo_shark', -8.2, 5.56, -4.9, { ry: 0.5 });
    const ledge = st.at(-12.1, 0, -3.6, PI / 2); ledge.box(NAVY2, 14.6, 0.22, 1.5, 0, 0, 0, { mat: 'wood' }).art((s) => { s.box(BRASS, 14.64, 0.05, 0.04, { p: [0, 0.2, 0.75] }).box(CYAN, 14.4, 0.025, 0.03, { p: [0, 0.13, 0.76] }); }, false);
    ([['diving_suit', 0.25], ['giant_clam', 0], ['coral_display', 0], ['treasure_chest', 0.2], ['diving_suit', -0.2], ['coral_display', 1], ['giant_clam', 0], ['treasure_chest', -0.2], ['coral_display', 1]] as const).forEach(([id, r], i) => ledge.put(id, -6.5 + i * 1.62, 0.22, 0.02, { ry: r, v: i % 2 }));
    ledge.sign('HALL OF THINGS WITH NOBODY INSIDE', 6.4, 0.56, 0, 5.6, -0.72, { bg: '#0c2646', fg: '#ffe7a0', border: '#d9a441' });

    // ── right: under the sea, for legal purposes ──
    for (const z of [-2.6, -6.3]) f.put('tank_giant', 8.1, 0, z, { v: 1 }); f.put('robo_shark', 8.1, 5.56, 4.7, { ry: -0.75 }); f.put('coral_display', 5.6, 0, 0.2, { v: 0, ry: 2 }); f.put('coral_display', 10.6, 0, 0.2, { v: 1 });
    for (let i = 0; i < 4; i++) stockShelf(st.at(12.72, 0, -0.5 - i * 1.85, -PI / 2), [[['fish_tank', i % 3]], [['can', 5], ['fish_tank', (i + 1) % 3], ['can', 5]], [['fish_tank', 3], ['jar', 0]], i % 2 ? [['robot_fish', i % 4], ['can', 5], ['jar', 3]] : [['can', 5], ['jar', 0]]], { max: 3, pad: 0.03 });
    st.at(12.98, 0, -3.3, -PI / 2).sign('CHEAP SEATS', 3, 0.5, 0, 2.95, 0.12, { bg: '#ff6a3c', fg: '#ffffff' });

    // ── back corners: whoever keeps winding them ──
    for (const sd of [-1, 1]) { const o = st.at(sd * 12.5, 0, -12.3, sd * -PI / 2); for (const x of [-0.4, 0.4]) o.put('server_rack', x, 0, 0.02); }
    { const d = st.at(-10.2, 0, -11.6, 0); d.put('table', -0.2, 0, 0); d.put('tv_old', -0.52, 0.752, 0, { v: 0 }); d.put('tv_old', 0.16, 0.752, 0, { v: 1 }); }
    { const d = st.at(10.2, 0, -11.6, 0); d.put('table', 0.2, 0, 0); d.put('tv_old', 0.5, 0.752, 0, { v: 2 }); d.put('printer', -0.16, 0.752, 0); }

    // ── front left: gift shop. Front right: tickets and lunch ──
    const g = st.at(-5.3, 0, 4.9, 0.32); bleachers(g, 2.8, [[['fish_tank', 0], ['fish_tank', 1]], [['fish_tank', 2], ['fish_tank', 0]], [['fish_tank', 3], ['fish_tank', 1]]], { max: 4 });
    const h = st.at(5.3, 0, 4.9, -0.32); bleachers(h, 2.8, [[['robot_fish', 0], ['robot_fish', 1]], [['robot_fish', 3], ['robot_fish', 2]], [['robot_fish', 1], ['robot_fish', 0]]], { max: 5, trim: YEL, ry: PI });
    billboard(st.at(-6.5, 0, 2.9, 0.42), 'THE REAL FISH HAVE\nRETIRED TO THE SEA.', 3.2, 1.1, 3.2, '#0c2646', '#ffe7a0', 'THEY SEND\nPOSTCARDS.'); billboard(st.at(6.5, 0, 2.9, -0.42), 'THESE ARE ROBOTS.\nWE WIND THEM UP AT 9.', 3.2, 1.1, 3.2, '#0c2646', '#7df0ff', 'THIS IS THE BACK\nOF THE SIGN.');
    f.art((s) => { s.box(BRASS, 5, 1.9, 0.1, { p: [0, 6.6, 2.42] }).box(DARK, 4.9, 1.8, 0.1, { p: [0, 6.6, 2.38] }); for (const x of [-2, 2]) s.cyl(STEEL, 0.03, 0.03, H - 7.5, { p: [x, (H + 7.5) / 2, 2.4] }, 'y', 6); }, false); f.sign('ROBO-AQUARIUM\nNO LIVE FISH\nNO REFUNDS', 4.8, 1.7, 0, 6.6, 2.48, { bg: '#0c2646', fg: '#7df0ff', border: '#d9a441' }, true); f.sign('EXIT THROUGH THE SEA', 4.8, 0.7, 0, 6.6, 2.32, { bg: '#0c2646', fg: '#ffe7a0' }, false, PI);
    for (const [x, z, r] of [[-3.9, 7.7, 0.5], [-5.4, 8.5, 0.6], [-7.4, 7.3, 0.4], [-9, 8.2, 0.5]] as const) f.put('plush_bin', x, 0, z, { ry: r });
    for (let i = 0; i < 3; i++) stockShelf(st.at(-12.72, 0, 11.4 - i * 1.9, PI / 2), [[['fish_tank', i]], [['robot_fish', i], ['robot_fish', i + 1]], [['fish_tank', 3], ['robot_fish', (i + 2) % 4]], [['can', 5], ['robot_fish', (i + 3) % 4], ['jar', 0], ['can', 5]]], { max: 7 });
    for (let i = 0; i < 3; i++) stockShelf(st.at(-10.4 + i * 1.9, 0, ZF - 0.28, PI), [[['fish_tank', (i + 1) % 3]], [['can', 5], ['robot_fish', (i + 2) % 4], ['jar', 0]], [['lava_lamp', i + 1], ['can', 5], ['can', 5]], [['jar', 0], ['can', 5], ['jar', 3]]], { max: 6 });
    { const t = st.at(-7.3, 0, 10.1, 0.3); t.put('table', 0, 0, 0); t.row([['lava_lamp', 0], ['jar', 3], ['lava_lamp', 1], ['jar', 0], ['lava_lamp', 2]], 5, -0.56, 0.56, 0.752, -0.1); t.row([['bottle_beer', 2], ['jar', 0], ['bottle_beer', 2]], 3, -0.4, 0.4, 0.752, 0.2); }
    st.at(-4.7, 0, 11.6, 0.7).stack('cardboard_box', 3, 0, 0, 0, { spread: 1.05 }); st.at(5.2, 0, 10.4, -0.5).stack('cardboard_box', 2, 0, 0, 0, { spread: 1.05 }); for (const [x, z, v] of [[-6.2, 7.2, 1], [-10.2, 6.5, 0], [-3, 9.4, 1], [5.6, 7.2, 1], [8.6, 7.2, 0], [3.2, 9.5, 0]] as const) f.put('balloon', x, 0, z, { v });
    for (const sd of [-1, 1]) st.at(sd * 5.3, 0, -9.4, sd * -0.3).stack('crate_wood', 2, 0, 0, 0, { spread: 1.05 });
    f.sign('GIFT SHOP: WATERPROOF UNTIL OPENED', 5.6, 0.56, -8.5, 5.4, ZF - 0.18, { bg: '#ff6a3c', fg: '#ffffff' }, false, PI); f.sign('REAL FISH: 40 MILES THAT WAY', 5.2, 0.56, 8.5, 5.4, ZF - 0.18, { bg: '#1f8a4a', fg: '#ffffff' }, false, PI);
    f.put('ticket_kiosk', 7.1, 0, 9, { ry: -0.95 }); f.put('ticket_kiosk', 10.2, 0, 8.2, { ry: -0.7 }); f.put('popcorn_machine', 4.2, 0, 8.2, { ry: -0.7 }); f.row([['vending_machine', 1], ['vending_machine', 0], ['vending_machine', 1]], 3, 5.2, 7.6, 0, ZF - 0.5, { ry: PI }); f.put('atm', 9, 0, ZF - 0.45, { ry: PI }); for (const [x, v] of [[10.2, 0], [11.1, 2], [12, 3]] as const) f.put('arcade', x, 0, ZF - 0.5, { ry: PI, v });
    for (const [x, z] of [[11.4, 5], [11.4, 2.9]] as const) { const t = st.at(x, 0, z, 0.2); t.put('table', 0, 0, 0); for (const k of [-0.45, 0, 0.45]) t.put('fish_tank', k, 0.752, 0.06, { v: 3, ry: k * 4 }); for (const [k, v] of [[-0.24, 2], [0.2, 2], [0.6, 2]] as const) t.put('bottle_beer', k, 0.752, -0.22, { v }); }
    for (const [x, z] of [[-12.3, 5.1], [-11.65, 5.3], [12.3, 6.9], [11.7, 7]] as const) f.put('fish_food_drum', x, 0, z, { ry: x });

    b.lamp([0, 3.2, -9.6], 0x3fc8ff, 26, 14); b.lamp([-7.4, 3.8, 9.4], 0xffc890, 14, 10); b.lamp([7.6, 3.8, 10], 0xffb088, 14, 10); b.lamp([-8.4, 2.9, -2.4], 0x9f7dff, 18, 11);
    // ── floor: dark wet tile, with everything bright smeared across it ──
    st.ground(40, '#14456c', 'ceramic', (c, px, m, rng) => {
      tiles(c, px, m, 0.8, ['#17507a', '#123f64'], 'rgba(8,30,54,0.7)', rng, 0.1); const at = (x: number, z: number) => [(x + 20) * m, (z + 20) * m] as const;
      const path = (w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * m; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 40; i++) { const z = 13 - (i / 40) * 25, q = at(Math.sin(z * 1.15) * 0.16, z); i ? c.lineTo(...q) : c.moveTo(...q); } c.stroke(); }; path(3.5, 'rgba(217,164,65,0.9)'); path(3.34, '#155f86'); path(2.9, '#12547a');
      c.globalCompositeOperation = 'lighter'; const smear = (x: number, z: number, w: number, l: number, col: string) => { const [a, y] = at(x, z), g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(a, y); c.scale(w * m, l * m); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); };
      smear(0, -10.6, 6.4, 4.4, 'rgba(70,190,255,0.6)'); for (let i = 0; i < 9; i++) smear(-4.4 + i * 1.1, -9.8, 0.22, 3.4, 'rgba(130,225,255,0.35)'); for (const sd of [-1, 1]) [3.4, -0.6, -4.6].forEach((z, i) => smear(sd * 3.4, z + 1.2, 0.5, 2, ['rgba(255,106,208,0.5)', 'rgba(90,168,255,0.5)', 'rgba(154,106,255,0.5)'][(i + (sd > 0 ? 1 : 0)) % 3]!)); smear(8.1, -4.4, 3.4, 4.6, 'rgba(60,170,230,0.4)');
      c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const [a, y] = at((i % 2 ? 0.5 : -0.5), 8 - i * 1.7); c.save(); c.translate(a, y); c.scale(m, m); c.rotate(-PI / 2); c.fillStyle = 'rgba(200,244,255,0.5)'; c.beginPath(); c.moveTo(0.34, 0); c.quadraticCurveTo(0.1, -0.24, -0.2, -0.03); c.lineTo(-0.4, -0.17); c.lineTo(-0.32, 0); c.lineTo(-0.4, 0.17); c.lineTo(-0.2, 0.03); c.quadraticCurveTo(0.1, 0.24, 0.34, 0); c.fill(); c.fillStyle = '#12547a'; c.beginPath(); c.arc(0.19, -0.03, 0.026, 0, 7); c.fill(); c.fillRect(-0.02, -0.11, 0.035, 0.22); c.restore(); } // follow the fish
    });
    st.finish();
  },
};
