import * as THREE from 'three';
import type { LevelBuilder, LevelDef } from '../core/types';
import type { Surf } from '../core/sculpt';
import type { World } from '../game/world';
import type { Thing } from '../props/extra';
import { mats } from '../core/mats';
import { cracks, deg, speckle, Stage, type Frame } from './kit';
import { grass, ridge, rock, tableTop } from './scenery';
import { pace, rehearse } from '../props/venues/refinery-kit';
import { REFINERY } from '../props/venues/refinery';

const CONC: Surf = ['matte', '#8f8a86'], DARK: Surf = ['gunmetal', '#34373d'], IRON: Surf = ['matte', '#4a4d58'], YEL: Surf = ['paint', '#ffc21a'], BLK: Surf = ['matte', '#17171b'], PIPE: Surf = ['steel', '#aeb6bd'], LIT: Surf = ['glow', '#ffe0a0'], COOL: Surf = ['glow', '#bfe8ff'], RED: Surf = ['glow', '#ff3a22'];
const WARN = { bg: '#ffc21a', fg: '#17120f', border: '#17120f' }, NAVY = '#2c2a44', HAZE = '#3d3654';

/** Any lamp a round is enough for. */
const BULB: Thing = { name: 'Dimmer', mat: 'glass', hp: 10, value: 5, throws: { bulb: { shards: 12 } }, bursts: [['sparks', 10]] };
/** Raised steel walkway along x with lamps, standing on its own legs. Those stay; what lies on them comes down a span at a time. */
function catwalk(f: Frame, w: number, y: number, step = 6) {
  const n = Math.round(w / step), l = w / n, leg = (i: number) => -w / 2 + 0.1 + (i * (w - 0.2)) / n;
  f.art((s) => { for (let i = 0; i <= n; i++) { const x = leg(i); for (const z of [-0.5, 0.5]) s.box(IRON, 0.16, y, 0.16, { p: [x, y / 2, z] }); s.box(IRON, 0.07, y * 0.62, 0.05, { p: [x, y * 0.5, 0], r: [0.42, 0, 0] }); } }); for (let i = 0; i <= n; i++) f.solid(0.18, y, 1.18, leg(i), 0, 0, 'metal');
  for (let k = 0; k < n; k++) f.breaks({ name: 'Short Walk', mat: 'metal', hp: 160, value: 45, bits: 6, mass: 200, pitch: 0.7, bursts: [['sparks', 14], ['dust', 10]] }, (f) => {
    const c = (k + 0.5) * l - w / 2, m = k === n - 1 ? n * 3 : k * 3 + 2; f.art((s) => {
      for (const q of [-0.25, 0.25]) s.box(DARK, l / 2, 0.08, 1.2, { p: [c + q * l, y, 0] }); for (const z of [-0.58, 0.58]) { s.bit(z < 0 ? 'rail' : 'other'); for (const q of [0.5, 1]) s.box(YEL, l, 0.04, 0.04, { p: [c, y + q, z] }); for (let i = k * 3; i <= m; i++) s.box(YEL, 0.04, 1, 0.04, { p: [-w / 2 + (i * w) / (n * 3), y + 0.5, z] }); s.bit('').box(IRON, l, 0.22, 0.08, { p: [c, y - 0.12, z] }); }
      for (let i = k; i <= (k === n - 1 ? n : k); i++) s.box(LIT, 0.14, 0.14, 0.14, { p: [leg(i), y + 1.15, 0.58] }).box(COOL, 0.5, 0.05, 0.12, { p: [leg(i), y - 0.27, 0] });
    }); f.block(l, 0.3, 1.2, c, y - 0.22, 0, 'metal'); for (const z of [-0.58, 0.58]) for (const q of [0.5, 1]) f.block(l, 0.07, 0.07, c, y + q - 0.035, z, 'metal');
  });
}
/** Far plant: dark shapes, lots of little lights. Never reachable, so it is cheap. */
function farColumn(f: Frame, h: number, r: number, c: string) {
  const { st } = f; f.art((s) => {
    s.cyl(['matte', c], r, r, h, { p: [0, h / 2, 0] }, 'y', 9); s.sphere(['matte', c], r, { p: [0, h, 0], s: [1, 0.5, 1] }, 8); s.box(['matte', c], 0.1, 3, 0.1, { p: [0, h + 1.6, 0] }); s.box(RED, 0.5, 0.5, 0.5, { p: [0, h + 3.2, 0] });
    for (let y = h * 0.22; y < h; y += h * 0.25) { s.cyl(['matte', c], r + 0.9, r + 0.9, 0.2, { p: [0, y, 0] }, 'y', 9); for (let i = 0; i < 5; i++) { const a = i * 1.257 + y; s.box(st.rng() < 0.8 ? LIT : COOL, 0.3, 0.3, 0.3, { p: [Math.cos(a) * (r + 0.9), y + 0.9, Math.sin(a) * (r + 0.9)] }); } }
  }, false);
}
function farFrame(f: Frame, w: number, h: number, c: string) {
  const { st } = f; f.art((s) => {
    for (let x = -w / 2; x <= w / 2 + 0.1; x += w / 4) s.box(['matte', c], 0.5, h, 0.5, { p: [x, h / 2, 0] }); for (let y = h * 0.25; y <= h + 0.1; y += h * 0.25) { s.box(['matte', c], w + 0.6, 0.4, 2.4, { p: [0, y, 0] }); for (let i = 0; i < w / 3; i++) if (st.rng() < 0.75) s.box(st.rng() < 0.85 ? LIT : COOL, 0.34, 0.3, 0.3, { p: [st.r(-w / 2, w / 2), y + 0.9, 1.3] }); }
    for (let i = 0; i < 3; i++) s.cyl(['matte', c], st.r(0.7, 1.4), 1.2, h * st.r(0.3, 0.6), { p: [st.r(-w / 2, w / 2), h * st.r(0.4, 0.9), 0] }, 'y', 8);
  }, false);
}
const farTank = (f: Frame, r: number, h: number, c: string) => f.art((s) => { s.cyl(['matte', c], r, r, h, { p: [0, h / 2, 0] }, 'y', 14); s.cone(['matte', c], r, r * 0.18, { p: [0, h + r * 0.09, 0] }, 'y', 14); for (let i = 0; i < 6; i++) s.box(LIT, 0.34, 0.3, 0.34, { p: [Math.cos(i * 1.05) * r, h + 0.4, Math.sin(i * 1.05) * r] }); }, false);

/** Perimeter: concrete barrier, mesh, lamps. The mesh goes a bay at a time. */
function fence(st: Stage, x0: number, z0: number, x1: number, z1: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), f = st.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.round(L / 4.4);
  f.art((s) => {
    s.box(CONC, L, 1.05, 0.36, { p: [0, 0.52, 0] }); for (let i = 0; i < L / 1.1; i++) s.box(i % 2 ? YEL : BLK, L / Math.ceil(L / 1.1), 0.16, 0.4, { p: [-L / 2 + ((i + 0.5) * L) / Math.ceil(L / 1.1), 0.92, 0] });
    }, false);
  const l = L / n; for (let k = 0; k < n; k++) f.breaks({ name: 'Security Theatre', mat: 'metal', hp: 40, value: 8, bits: 4, shy: true }, (f) => { const c = (k + 0.5) * l - L / 2; f.art((s) => {
    for (let i = k; i <= (k === n - 1 ? n : k); i++) { const x = i * l - L / 2; s.bit('post').box(IRON, 0.12, 2.1, 0.12, { p: [x, 2.05, 0] }).box(i % 2 ? LIT : RED, 0.16, 0.16, 0.16, { p: [x, 3.16, 0] }).bit(''); } for (let y = 1.3; y < 3.1; y += 0.34) s.box(PIPE, l, 0.02, 0.02, { p: [c, y, 0] }); for (let i = k * 5; i < k * 5 + 5; i++) s.box(PIPE, 0.016, 1.9, 0.016, { p: [-L / 2 + ((i + 0.5) * L) / (n * 5), 2.05, 0] });
  }, false); });
}
function mast(f: Frame, h = 11) {
  f.box(CONC, 1, 0.6, 1, 0, 0, 0); f.breaks({ name: 'Lighthouse', mat: 'metal', hp: 180, value: 60, bits: 3, mass: 300, sound: 'gong_tin', bursts: [['sparks', 30], ['dust', 10]], throws: { head: { up: 2.5, spin: 1.6, sound: 'clank' } } }, (f) => f.art((s) => { for (let i = 0; i < 3; i++) { const r = (y: number) => 0.2 - (0.1 * y) / h; s.cyl(IRON, r(((i + 1) * h) / 3), r((i * h) / 3), h / 3, { p: [0, ((i + 0.5) * h) / 3, 0] }, 'y', 8); } s.bit('head').box(IRON, 2.6, 0.14, 0.4, { p: [0, h, 0] }); for (const x of [-1, -0.33, 0.33, 1]) s.box(DARK, 0.5, 0.5, 0.3, { p: [x, h + 0.35, 0.05], r: [0.4, 0, 0] }).box(['glow', '#fff2cf'], 0.4, 0.4, 0.05, { p: [x, h + 0.29, 0.22], r: [0.4, 0, 0] }); }).solidCyl(0.18, h, 0, 0, 0, 'metal').block(2.6, 0.7, 0.4, 0, h - 0.07, 0.05, 'metal')); }
function warn(f: Frame, text: string, w = 1.9, h = 0.8, y = 1.35, style: object = WARN) { f.breaks({ name: 'Fair Warning', mat: 'metal', hp: 65, value: 10, bits: 3 }, (f) => { f.art((s) => { for (const x of [-w * 0.36, w * 0.36]) s.box(DARK, 0.07, y + h / 2, 0.07, { p: [x, (y + h / 2) / 2, -0.05] }); s.box(DARK, w + 0.06, h + 0.06, 0.04, { p: [0, y, -0.005] }); }); f.solid(w * 0.8, y + h / 2, 0.1, 0, 0, -0.05, 'metal').sign(text, w, h, 0, y, 0.022, style); }); }

/** The safety board. It keeps count, and starts again every time something is destroyed. */
function board(st: Stage) {
  const { b } = st, f = st.at(0, 0, 0.5), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 768; c.height = 112;
  f.art((s) => {
    for (const x of [-5.6, 5.6]) { s.box(IRON, 0.36, 6.7, 0.36, { p: [x, 3.35, 0] }); s.box(CONC, 1, 0.5, 1, { p: [x, 0.25, 0] }); s.box(YEL, 0.4, 1.1, 0.4, { p: [x, 1.05, 0] }); }
    for (const y of [4.75, 6.6]) s.box(IRON, 11.4, 0.2, 0.24, { p: [0, y, 0] }); s.box(DARK, 9, 1.7, 0.14, { p: [0, 5.68, 0] });
  });
  for (let i = 0; i < 10; i++) f.breaks(BULB, (f) => f.art((s) => s.bit('bulb').box(LIT, 0.16, 0.12, 0.16, { p: [-4.05 + i * 0.9, 6.78, 0] }))); for (const x of [-5.6, 5.6]) f.breaks(BULB, (f) => f.art((s) => s.bit('bulb').box(RED, 0.2, 0.2, 0.2, { p: [x, 6.82, 0] })));
  for (const x of [-5.6, 5.6]) f.solid(0.5, 6.7, 0.5, x, 0, 0, 'metal'); f.solid(11, 2, 0.26, 0, 4.65, 0, 'metal');
  f.sign('BOOMCO REFINERY No. 9', 8.6, 0.72, 0, 6.12, 0.08, { bg: '#e02d18', fg: '#fff0cc' }); f.sign('THANK YOU FOR NOT NOTICING', 8.6, 1.1, 0, 5.68, -0.08, WARN, false, Math.PI);
  const tex = b.own(new THREE.CanvasTexture(c)), mat = b.own(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })), m = new THREE.Mesh(b.own(new THREE.PlaneGeometry(8.6, 0.8)), mat); m.position.set(0, 5.3, 0.58); tex.colorSpace = THREE.SRGBColorSpace; b.statics(m, []);
  let t = 0, last = -1, seen = 0;
  const draw = (n: number) => { g.fillStyle = '#0b0d10'; g.fillRect(0, 0, 768, 112); g.fillStyle = n ? '#5dff9a' : '#ff4a2a'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '900 88px Impact,"Arial Black",sans-serif'; g.fillText(String(n).padStart(3, '0'), 100, 60); g.fillStyle = '#ffe0a0'; g.textAlign = 'left'; g.font = '900 47px Impact,"Arial Black",sans-serif'; g.fillText('SECONDS WITHOUT INCIDENT', 200, 60, 545); tex.needsUpdate = true; };
  b.tick((dt) => { const d = (b as Partial<World>).destroyed ?? 0; t += dt; if (d !== seen) { seen = d; t = 0; } const n = Math.min(999, Math.floor(t)); if (n !== last) draw((last = n)); });
}
/** Burn-off on the horizon: one flame shape per stack, flickering. */
function horizonFlares(b: LevelBuilder, at: readonly (readonly [number, number, number, number])[]) {
  const geo = b.own(new THREE.LatheGeometry([[0, 0], [0.5, 0.25], [0.75, 0.9], [0.5, 1.8], [0.2, 2.6], [0, 3.2]].map((p) => new THREE.Vector2(p[0], p[1])), 7).toNonIndexed()), p = geo.attributes.position!, col = new Float32Array(p.count * 3); geo.deleteAttribute('uv');
  for (let i = 0; i < p.count; i++) col.set([1.5, 0.95 - p.getY(i) * 0.27, Math.max(0, 0.3 - p.getY(i) * 0.16)], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = at.map(([x, y, z, s]) => { const o = new THREE.Mesh(geo, mats.glow); o.position.set(x, y, z); o.scale.setScalar(s); b.scene.add(o); return o; });
  b.tick((_dt, t) => { for (let i = 0; i < m.length; i++) { const o = m[i]!, s = at[i]![3], q = t * 7 + i * 2; o.scale.set(s * (1 + Math.sin(q * 1.7) * 0.12), s * (1.1 + Math.sin(q) * 0.2 + Math.sin(q * 2.3) * 0.12), s); o.rotation.z = -0.25 + Math.sin(q * 0.6) * 0.12; } });
}

export const oilRefinery: LevelDef = {
  id: 'oil_refinery', name: 'Boomco Refinery No. 9', blurb: 'Everything is flammable. Some of it is also a rocket. Please sign in at the gate.', space: 'outdoor', accent: '#ffa52e',
  poster: 'radial-gradient(ellipse 5% 15% at 80% 17%, #fff6c0 0 25%, #ffb02e 55%, #ff5a1a 82%, transparent), radial-gradient(circle at 80% 18%, rgba(255,140,40,.7), transparent 26%), linear-gradient(#17162a, #17162a) 80.5% 100%/2% 74% no-repeat, linear-gradient(90deg, #17162a, #6b5a78 40%, #17162a) 46% 100%/8% 78% no-repeat, linear-gradient(90deg, #17162a, #7a6274 40%, #17162a) 33% 100%/6% 62% no-repeat, linear-gradient(90deg, #17162a, #7a6274 40%, #17162a) 60% 100%/6% 56% no-repeat, radial-gradient(circle at 13% 76%, #f4e6d4 0 6%, #a8808a 13%, transparent 13.5%), radial-gradient(circle at 13% 76%, #e02d18 0 14%, transparent 14.4%), linear-gradient(90deg, #f0dcc8, #8a6a80) 96% 100%/22% 26% no-repeat, radial-gradient(circle, #ffe6a0 0 14%, transparent 22%) 0 40%/6% 9%, linear-gradient(#1c1b3a 0%, #6a3a62 34%, #ff8a3a 66%, #ffc35a 74%, #2a2234 75%, #1a1724 100%)',
  sky: { top: 0x0f1a63, horizon: 0xff9a58, ground: 0x4a3f48, sun: [-0.62, 0.3, 0.28], sunColor: 0xffb067, sunIntensity: 3.1, ambient: 0xd8c4ec, ambientIntensity: 1.25, fog: { color: 0xc4733f, near: 60, far: 330 } },
  spawn: { p: [0, 0, 19], yaw: 0 }, bounds: { min: [-32.5, 0, -44], max: [32.5, 40, 26] },
  build(b) {
    const st = new Stage(b, 99), f = st.root; st.shadowMin = 0.5; pace(b); rehearse(REFINERY);
    // ── the way in ──
    f.art((s) => {
      s.box(['matte', '#4c4a50'], 7.4, 0.03, 40, { p: [0, 0, 7] }); s.box(['matte', '#4c4a50'], 44, 0.028, 5.4, { p: [-1, 0, -9.4] }); for (const x of [-3.5, 3.5]) s.box(['matte', '#ffc21a'], 0.14, 0.034, 32, { p: [x, 0, 10.5] }); for (let i = 0; i < 8; i++) s.box(['matte', '#e8e0cc'], 0.16, 0.034, 1.7, { p: [0, 0, 23 - i * 3.6] });
      for (let i = 0; i < 12; i++) s.box(['matte', i % 2 ? '#ffc21a' : '#1a1a1e'], 0.6, 0.036, 0.6, { p: [-3.3 + i * 0.6, 0, -5.2] });
    }, false);
    board(st);
    // pipe bridge over the road: seven segments, plumbed together
    for (let i = 0; i < 7; i++) f.put('pipe_rack', (i - 3) * 4.14, 0, -5.4, { v: i === 3 ? 2 : i % 2 });
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) f.put('pipe_rack', sd * 15.6, 0, -17.2 - i * 4.14, { ry: Math.PI / 2, v: i === 1 ? 1 : 0 });

    // ── control room: a roof, a desk, forty-four buttons ──
    const k = st.at(-9.2, 0, 9.6, deg(38));
    k.art((s) => { s.box(CONC, 6, 0.12, 4.4, { p: [0, 0.06, 0] }); for (const x of [-2.8, 2.8]) for (const z of [-2, 2]) s.box(YEL, 0.16, 3.1, 0.16, { p: [x, 1.65, z] }); s.box(['paint', '#3f7f78'], 6.6, 0.22, 5, { p: [0, 3.3, 0] }); s.box(YEL, 6.64, 0.08, 5.04, { p: [0, 3.2, 0] }); s.box(DARK, 5, 0.66, 0.1, { p: [0, 3.76, 2.3] }); });
    for (const x of [-2.8, 2.8]) for (const z of [-2, 2]) k.solid(0.2, 3.1, 0.2, x, 0.1, z, 'metal'); k.solid(6, 0.12, 4.4, 0, 0, 0).solid(6.6, 0.3, 5, 0, 3.16, 0, 'metal').sign('CONTROL ROOM (NO CONTROL)', 4.9, 0.58, 0, 3.76, 2.36, WARN).breaks(BULB, (k) => k.art((s) => s.bit('bulb').box(COOL, 3, 0.04, 0.24, { p: [0, 3.17, 0.4] })));
    k.put('control_desk', 0, 0.12, 0.5); k.put('server_rack', -1.9, 0.12, -1.5); k.put('server_rack', -1.1, 0.12, -1.5); k.put('fire_extinguisher', 2.3, 0.12, -1.4); k.put('vending_machine', 1.4, 0.12, -1.5);

    // ── small bangs near the gate ──
    const y1 = st.at(8.2, 0, 11.4, deg(-24)); y1.stack('barrel_fuel', 4, 0, 0, 0, { spread: 1.08, levels: 2 }); y1.put('barrel_fuel', 1.9, 0, 0.5); y1.put('jerry_can', -1.7, 0, 0.5, { ry: 0.5 }); y1.put('jerry_can', -2.1, 0, 0.3, { ry: 1.1, v: 1 });
    const y2 = st.at(12.6, 0, 7.6, deg(-34)); y2.stack('chem_tote', 3, 0, 0, 0, { vs: [0, 1, 0, 1, 0, 1], spread: 1.05 }); y2.put('chem_tote', -2.6, 0, 0.5, { v: 1, ry: 0.3 });
    const y3 = st.at(-6.4, 0, 16.6, deg(26)); for (const x of [-0.79, 0.79]) { y3.put('pallet', x, 0, 0); y3.row([['propane_tank', 0], ['propane_tank', 1], ['propane_tank', 2]], 3, x - 0.38, x + 0.38, 0.153, 0.05); }
    f.put('forklift', 5.9, 0, 6.2, { ry: deg(-150) }); f.put('forklift', -5.4, 0, 2.7, { ry: deg(62) }); f.put('gas_rack', 5.6, 0, 15.2, { ry: deg(-40) }); f.put('gas_rack', -11.6, 0, 15.6, { ry: deg(46) }); f.put('gas_rack', 11.8, 0, 15, { ry: deg(-36) });
    f.put('fuel_truck', 1.8, 0, 4.4, { ry: deg(9) });
    f.put('valve_station', 8.2, 0, -1.4, { ry: deg(-16) }); f.put('valve_station', -8.4, 0, -1.4, { ry: deg(16) });
    for (const [x, z, r] of [[4.6, 9.4, 0.7], [-4.9, 11.6, -0.6], [-12.8, 5, 1.6], [16.8, 12.4, -0.8], [7, -8.2, 2.6], [-6.6, -8.4, 2], [-19.4, -15.8, 1.1], [12.2, -25.6, 0.4], [-1.6, -21.4, 1.4], [3.6, -36.6, 2.9]] as const) f.put('crude_puddle_drum', x, 0, z, { ry: r });

    // ── the big wobbly things ──
    f.put('pumpjack', -15.2, 0, 1.4, { ry: deg(48) }); f.put('pumpjack', 14.4, 0, 1.4, { ry: deg(-48) }); f.put('pumpjack', 1.5, 0, -39.6, { ry: deg(-80) }); f.put('pumpjack', -13.4, 0, -39.4, { ry: deg(70) });
    f.put('sphere_tank', -10, 0, -15, { ry: deg(8) }); f.put('sphere_tank', 10, 0, -15, { ry: deg(-8) }); f.put('sphere_tank', -20.4, 0, -33.4, { ry: deg(30) });
    f.put('distill_tower', -6.2, 0, -26.4, { v: 0, ry: deg(-20) }); f.put('distill_tower', 0.4, 0, -29.6, { v: 1, ry: deg(8) }); f.put('distill_tower', 6.8, 0, -26.4, { v: 0, ry: deg(24) }); f.put('distill_tower', -12.2, 0, -31, { v: 1, ry: deg(30) });
    f.put('flare_stack', 13.6, 0, -36.4, { ry: deg(-14) }); f.put('flare_stack', -20.4, 0, -21.4, { ry: deg(24) });
    for (const [x, z] of [[-3, -14.4], [0, -15.6], [3, -14.4]] as const) f.put('boiler', x, 0, z, { ry: x * -0.06 });
    f.put('heat_exchanger', -4.4, 0, -20.4, { ry: deg(6) }); f.put('heat_exchanger', 4.4, 0, -20.4, { ry: deg(-6) }); f.put('heat_exchanger', 5.6, 0, -33.4, { ry: deg(14) }); f.put('heat_exchanger', -8.2, 0, -36.2, { ry: deg(-10) }); f.put('heat_exchanger', 20.6, 0, -34.6, { ry: deg(80) });
    f.put('valve_station', -15.2, 0, -12.4, { ry: deg(20) }); f.put('valve_station', 15.6, 0, -12, { ry: deg(-20) }); f.put('valve_station', 11.2, 0, -31.4, { ry: deg(-10) });

    // ── tank farm ──
    const farm = [[21.6, 9.4, 0], [28.6, 9.4, 1], [21.6, 2.4, 1], [28.6, 2.4, 2], [21.6, -4.6, 2], [28.6, -4.6, 0], [21.6, -11.6, 1], [28.6, -11.6, 0], [21.6, -18.6, 0], [28.6, -18.6, 2]] as const;
    for (const [x, z, v] of farm) f.put('storage_tank', x, 0, z, { v, ry: deg(-40 + (x > 25 ? 8 : 0)) });
    f.art((s) => { for (let i = 0; i < 38; i++) s.box(i % 2 ? YEL : BLK, 0.24, 0.2, 0.92, { p: [18.2, 0.1, 13 - i * 0.92] }); });
    f.solid(0.24, 0.2, 35, 18.2, 0, -4.5); for (const [x, z] of [[21.6, 5.9], [28.6, 5.9], [21.6, -1.1], [28.6, -1.1], [21.6, -8.1], [28.6, -8.1], [28.6, -15.1]] as const) f.breaks({ name: 'Pipe Down', mat: 'metal', hp: 90, value: 25, bits: 4, bursts: [['steam', 14]] }, (f) => { f.art((s) => { for (const q of [-0.6, 0, 0.6]) s.cyl(PIPE, 0.12, 0.12, 0.6, { p: [x + 1.9, 0.5, z + q] }, 'z', 8); s.box(DARK, 0.2, 0.4, 0.2, { p: [x + 1.9, 0.2, z] }); }); f.solid(0.26, 0.64, 1.4, x + 1.9, 0, z, 'metal'); });
     warn(st.at(17.2, 0, 14.6, deg(-24)), 'TANK FARM\nDO NOT WATER', 2.2, 0.9);
    for (const [x, z] of [[25.1, 13.6], [25.1, -15.1]] as const) { f.put('barrel_fuel', x, 0, z); f.put('barrel_fuel', x + 0.05, 0, z - 0.66); f.put('barrel_fuel', x - 0.62, 0, z - 0.3); }

    // ── railway ──
    const rail = st.at(-27.4, 0, 0);
    rail.art((s) => { s.box(['matte', '#5a524e'], 3.4, 0.09, 230, { p: [0, 0.045, -30] }); for (const x of [-0.74, 0.74]) s.box(['steel', '#a89c90'], 0.1, 0.1, 230, { p: [x, 0.13, -30] }); for (let i = 0; i < 62; i++) s.box(['wood', '#4a3a30'], 2.5, 0.05, 0.26, { p: [0, 0.1, 18 - i * 1.1] }); }, false); rail.solid(3.2, 0.1, 71, 0, 0, -9);
    for (let i = 0; i < 5; i++) rail.put('rail_tanker', 0, 0.18, 14.6 - i * 9.05, { v: [0, 1, 0, 2, 1][i] });
    rail.breaks({ name: 'End of the Line', mat: 'metal', hp: 140, value: 40, bits: 4, mass: 300, sound: 'gong_tin' }, (rail) => rail.art((s) => { for (const x of [-1, 1]) s.box(['paint', '#e02d18'], 0.3, 1.1, 0.3, { p: [x, 0.55, -31.6] }); for (const x of [-0.7, 0.7]) s.box(['paint', '#e02d18'], 1.4, 0.4, 0.3, { p: [x, 1.1, -31.4] }); }).solid(2.8, 1.3, 0.4, 0, 0, -31.5, 'metal'));
    catwalk(st.at(-23.3, 0, -4, Math.PI / 2), 30, 4.3, 7.5); warn(st.at(-22.2, 0, 13.4, deg(30)), 'MIND THE GAP\nMIND THE REST TOO', 2.3, 0.9); { const q = st.at(-19.7, 0, -5.2, deg(87)); for (const [x, y, z, v] of [[-2.6, 0, 0, 0], [-1.3, 0, 0, 1], [-1.95, 1.12, 0, 0], [1.4, 0, 0, 1], [2.7, 0, 0, 0]] as const) q.put('chem_tote', x, y, z, { v }); }
    f.put('propane_big', -18, 0, 9.6, { ry: deg(66) }); f.put('propane_big', 14.6, 0, -40.6, { ry: deg(4) });

    // ── more of what the rest of it is made of ──
    const nest = (x: number, z: number, r: number) => { const q = st.at(x, 0, z, r); q.stack('barrel_fuel', 2, 0, 0, 0, { spread: 1.08, levels: 1 }); q.put('chem_tote', 1.75, 0, 0.1, { ry: 0.2, v: x > 0 ? 1 : 0 }); q.stack('crate_wood', 2, -1.8, 0, 0.1, { spread: 1.05 }); };
    nest(-12.6, -8.8, 0.3); nest(12.8, -8.8, -0.3); nest(-10.6, -23, 0.5); nest(10.6, -22, -0.2); nest(-3.4, -35.4, 0.2); nest(19.2, -27.6, 0.9);
    for (const [x, z, r] of [[18.8, -23.4, 0.4], [-18, -27.6, 1.4], [-7.4, -40.6, 0.2], [6.4, -40.6, 2.9], [-20.8, 4.2, 1.5]] as const) { const q = st.at(x, 0, z, r); q.put('chem_tote', -0.65, 0, 0); q.put('chem_tote', 0.65, 0, 0, { v: 1 }); q.put('chem_tote', 0, 1.0988, 0, { v: r > 1 ? 1 : 0, ry: 0.08 }); }
    for (const [x, z, r] of [[16.4, -29.6, -0.5], [-16.4, -36.4, 0.6], [1.8, -23.6, 0.1], [25.2, -30, -0.7], [-20.4, -12.6, 1.57]] as const) f.put('gas_rack', x, 0, z, { ry: r });
    f.put('forklift', 8.8, 0, -36.6, { ry: deg(-150) }); f.put('transformer', 27.6, 0, -34.4, { ry: deg(-40) }); f.put('generator', -8.4, 0, 19.6, { ry: 0.7 }); f.put('porta_potty', 29.4, 0, 16.6, { ry: deg(-130) }); f.put('porta_potty', 27.9, 0, 18.1, { ry: deg(-140) });
    for (const [x, z, r] of [[9.8, 19.4, -0.4], [-13.4, 20.6, 0.5], [23.4, 16.6, -0.8]] as const) { const q = st.at(x, 0, z, r); q.stack('crate_wood', 3, 0, 0, 0, { spread: 1.05, levels: 2 }); q.put('paint_can', -0.31, 1.2072, 0); q.put('jerry_can', 0.31, 1.2072, 0, { ry: 0.3 }); }
    for (const [x, z] of [[4.4, 3.6], [-4.4, -8], [4.4, -11.4], [-14, -17.4], [17.2, -8.6]] as const) f.put('fire_extinguisher', x, 0, z, { ry: x });
    for (const [x, z, n] of [[4.5, 14.8, 2], [-4.4, 7.2, 2], [-13.4, -20.6, 2], [7.4, -31, 2]] as const) for (let i = 0; i < n; i++) f.put('propane_tank', x + (i % 2) * 0.42, 0, z - i * 0.36, { v: i, ry: i });

    // staff canteen: the only things here that are not flammable, next to everything that is
    const caf = st.at(-10.4, 0, 20, deg(28)); for (const x of [-1.6, 0.2, 2]) { caf.put('table', x, 0, 0); caf.at(x, 0, 0).fill([['can', 0], ['bottle_beer', 0], ['can', 1], ['jar', 0], ['bottle_beer', 1]], 1.2, tableTop(), 0.02, { max: 5, pad: 0.12 }); }
    for (const [x, z, r] of [[9.8, 3.6, 0.2], [-19.4, 12.8, 0.4], [13.8, -19.8, 0.3], [1.2, -34.4, 0.1], [-14.6, 10.4, 1], [16.6, 6.6, 1.5], [25.2, -24, 0.1], [-22, 20.6, 0.7]] as const) { const q = st.at(x, 0, z, r); q.stack('crate_wood', 3, 0, 0, 0, { spread: 1.05 }); q.put('cardboard_box', -1.5, 0, 0.1, { ry: 0.3 }); q.put('cardboard_box', -1.48, 0.4006, 0.1, { ry: 0.1 }); q.put('paint_can', 1.35, 0, 0.1); }

    // ── signs nobody read ──
    warn(st.at(-4.5, 0, 9.1, deg(14)), 'NO SMOKING\nNO SPARKS\nNO SUDDEN IDEAS', 1.7, 1.1); warn(st.at(7.4, 0, 3.4, deg(-20)), 'ASSEMBLY POINT\n(FORMER)', 1.8, 0.8, 1.3, { bg: '#1f8a4a', fg: '#fff', border: '#fff' }); warn(st.at(-17.6, 0, -19.4, deg(30)), 'HARD HATS\nWILL NOT HELP', 1.9, 0.8); warn(st.at(9.8, 0, -29, deg(-16)), 'QUIET PLEASE\nTALL THINGS', 1.8, 0.8); warn(st.at(19.4, 0, 19.4, deg(-40)), 'EMPLOYEE OF THE MONTH\nVACANT', 2.3, 0.8, 1.35, { bg: '#f3f1ea', fg: '#17120f', border: '#e02d18' });

    // ── scenery ──
    catwalk(st.at(0, 0, -43.1), 60, 5.2, 7.5); for (const [x, z, r] of [[-31.4, 24.6, 140], [31.4, 24.6, -140], [31.2, -42, -40], [-31.4, -41.4, 40]] as const) mast(st.at(x, 0, z, deg(r)));
    fence(st, 32.9, 26.4, -32.9, 26.4); fence(st, -32.9, 26.4, -32.9, -44.4); fence(st, 32.9, -44.4, 32.9, 26.4); fence(st, -32.9, -44.4, 32.9, -44.4);
    const col = [NAVY, HAZE, '#4d4160', '#5f4c66'];
    for (let i = 0; i < 40; i++) { const a = -Math.PI + ((i + st.r(0.1, 0.9)) / 40) * Math.PI * 2, front = Math.abs(a) < 1.1, r = st.r(front ? 66 : 60, front ? 135 : 110), c = col[Math.min(3, Math.floor((r - 55) / 22))]!, q = st.at(Math.sin(a) * -r, -0.1, -Math.cos(a) * r - 8, a); const t = i % 4; if (t === 0) farFrame(q, st.r(14, 24), st.r(9, 18), c); else if (t === 3) farTank(q, st.r(6, 10), st.r(6, 10), c); else { farColumn(q, st.r(18, 40), st.r(1.6, 3), c); if (st.rng() < 0.6) farColumn(q.at(6, 0, 2), st.r(14, 26), st.r(1.4, 2.4), c); } }
    const burn = [[-34, 46, -92, 3.4], [58, 52, -104, 4], [16, 60, -150, 4.6], [-96, 48, -40, 4], [70, 44, 60, 3.6], [-50, 46, 84, 3.6]] as const; f.art((s) => { for (const [x, y, z] of burn) { s.cyl(['matte', NAVY], 0.7, 1.1, y, { p: [x, y / 2, z] }, 'y', 7); for (let k = 1; k < 6; k++) s.box(k % 2 ? RED : LIT, 0.7, 0.4, 0.7, { p: [x, (y * k) / 6, z + 0.8] }); } }, false); horizonFlares(b, burn);
    ridge(st, 240, -3.15, 3.15, 14, 40, '#6e4658', 70, 0.5); for (const [x, z, r] of [[-24, 22.8, 0.8], [27, 23.4, 0.6], [-30.6, -36, 0.9]] as const) rock(st.at(x, 0, z), r, '#5d5358', '#a88f88'); grass(st, 200, -58, 58, -66, 50, ['#8a7048', '#6d5a40', '#a58550'], 0.35, (x, z) => Math.abs(x) > 34 || z > 28 || z < -46);
    b.lamp([-9.2, 2.9, 9.6], 0xcfeaff, 14, 10); b.lamp([0, 5, -24], 0xffd08a, 40, 22); b.lamp([-23.3, 3.8, -4], 0xffd08a, 26, 18); b.lamp([21, 6, -1], 0xffd08a, 26, 20);
    st.outer(700, '#5e4c48');
    st.ground(92, '#77706c', 'concrete', (g, px, m, rng) => {
      g.fillStyle = '#6a5a50'; g.fillRect(0, 0, px, px); speckle(g, px, m, rng, ['#5c4c44', '#7c6a5a', '#54463f'], 600, 0.4, 3, 0.35);
      const x0 = px / 2 - 33 * m, z0 = px / 2 - 44.5 * m, s = 4.4 * m; for (let i = 0; i < 15; i++) for (let j = 0; j < 17; j++) { g.fillStyle = `hsl(${24 + rng() * 20} ${4 + rng() * 5}% ${40 + rng() * 7}%)`; g.fillRect(x0 + i * s + 1, z0 + j * s * 0.95 + 1, s - 1.5, s * 0.95 - 1.5); }
      speckle(g, px, m, rng, ['#15121a', '#221c22'], 90, 0.3, 1.8, 0.3); speckle(g, px, m, rng, ['#2f2a2c', '#a89c90'], 500, 0.1, 1.2, 0.14); speckle(g, px, m, rng, ['#8a4a26'], 60, 0.3, 1.2, 0.18); cracks(g, px, rng, 70, 'rgba(24,18,22,0.5)', 15);
    });
    st.finish();
  },
};
