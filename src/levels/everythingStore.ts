import * as THREE from 'three';
import type { LevelDef, Prop } from '../core/types';
import type { World } from '../game/world';
import { Sculpt, type Surf } from '../core/sculpt';
import { fuseModel } from '../props/smash/fuse';
import type { PropId } from '../core/catalog';
import { panels, propBounds, Stage, tiles, type Frame } from './kit';
import { stockShelf } from './scenery';

type Item = readonly [PropId, number?];
const X = 26, ZF = 21, ZB = -37, H = 9, glow = (c: string, k = 1.4): Surf => ['glow', new THREE.Color(c).multiplyScalar(k).getHex()];
const WHITE: Surf = ['matte', '#f6f1e8'], CHROME: Surf = ['chrome', '#dfe4ea'], DARK: Surf = ['matte', '#2b2735'], RED: Surf = ['paint', '#e8283c'], BLUE: Surf = ['paint', '#2450d8'], YEL: Surf = ['paint', '#ffc81f'];

function shell(st: Stage) {
  const f = st.root, L = ZF - ZB, zc = (ZF + ZB) / 2;
  const wall = (g: Frame, w: number) => {
    g.art((s) => {
      s.box(WHITE, w, H, 0.3, { p: [0, H / 2, -0.15] }); s.box(RED, w, 0.5, 0.06, { p: [0, 4.6, 0.03] }); s.box(YEL, w, 0.14, 0.08, { p: [0, 4.26, 0.03] }); s.box(DARK, w, 0.3, 0.1, { p: [0, 0.15, 0.03] });
      const cols = ['#3fb8c8', '#f08a3a', '#7a5fd8', '#e85a8a', '#6fb84a', '#f0c030'], n = Math.round(w / 6); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); s.box(['matte', cols[i % 6]!], w / n - 0.4, 3.1, 0.04, { p: [x, 6.7, 0.02] }); s.box(WHITE, 0.3, 4.2, 0.34, { p: [x + w / n / 2, 2.1, 0.05] }); s.box(['matte', new THREE.Color(cols[i % 6]!).multiplyScalar(0.8).getHex()], w / n - 0.8, 3.4, 0.03, { p: [x, 2.2, 0.02] }); }
    }); g.solid(w, H, 0.3, 0, 0, -0.15);
  };
  wall(st.at(0, 0, ZB), X * 2); wall(st.at(0, 0, ZF, Math.PI), X * 2); wall(st.at(-X, 0, zc, Math.PI / 2), L); wall(st.at(X, 0, zc, -Math.PI / 2), L);
  f.art((s) => {
    s.box(['matte', '#d8d6dc'], X * 2, 0.2, L, { p: [0, H + 0.1, zc] });
    for (let x = -20; x <= 20; x += 8) s.box(glow('#fff6e4', 1.1), 0.7, 0.05, L - 4, { p: [x, H - 0.03, zc] });
    for (let z = ZB + 4; z < ZF; z += 8) s.box(['matte', '#b9b7c2'], X * 2, 0.3, 0.2, { p: [0, H - 0.15, z] }); for (const x of [-16, 0, 16]) s.cyl(['steel', '#c2c6cc'], 0.32, 0.32, L, { p: [x + 4, H - 0.6, zc] }, 'z', 10);
  }, false);
  for (const x of [-7.2, 7.2]) for (const z of [-4, -15]) { f.art((s) => { s.box(WHITE, 0.8, H, 0.8, { p: [x, H / 2, z] }); s.box(RED, 0.86, 0.5, 0.86, { p: [x, 3.1, z] }); s.box(DARK, 0.86, 0.3, 0.86, { p: [x, 0.15, z] }); }); f.solid(0.86, H, 0.86, x, 0, z); }
}
/** Overhead department sign on two rods, readable from both sides. */
function dept(st: Stage, text: string, x: number, z: number, bg: string, w = 5.4, y = 5.7) {
  const f = st.at(x, 0, z); f.art((s) => { s.box(['paint', bg], w + 0.24, 1.14, 0.14, { p: [0, y, 0] }); for (const k of [-w * 0.4, w * 0.4]) s.cyl(['steel', '#c2c6cc'], 0.025, 0.025, H - y, { p: [k, (H + y) / 2, 0] }, 'y', 5); }, false);
  f.sign(text, w, 0.94, 0, y, 0.08, { bg, fg: '#ffffff' }); f.sign(text, w, 0.94, 0, y, -0.08, { bg, fg: '#ffffff' }, false, Math.PI);
}
/** Coloured floor zone. */
const carpet = (st: Stage, x: number, z: number, w: number, d: number, c: string, edge: string) => st.root.art((s) => { s.box(['matte', edge], w, 0.02, d, { p: [x, 0, z] }); s.box(['matte', c], w - 0.3, 0.026, d - 0.3, { p: [x, 0, z] }); }, false);

/**
 * The bomb is the last act, not the first. It sits in an armoured cage until enough of the shop is rubble; then the cage sinks into
 * the plinth and the casing still needs a serious gun, complaining louder at each stage.
 */
const OPENS = 0.3, CASING = 1700;
function finale(st: Stage, n: Frame, nuke: Prop) {
  const b = st.b, w = b as World, R = 1.28, top = 2.62, s = new Sculpt(), known = new Set<number>(), steel: Surf = ['gunmetal', '#565c66'];
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = Math.cos(a), q = Math.sin(a), at = (x: number, y: number, z: number): [number, number, number] => [x * c + z * q, y, z * c - x * q];
    for (let k = 0; k < 7; k++) s.cyl(steel, 0.028, 0.028, top, { p: at(-R + (k * 2 * R) / 7, top / 2, R) }, 'y', 7);
    for (const y of [0.05, top * 0.36, top]) s.box(steel, 2 * R + 0.12, 0.09, 0.09, { p: at(0, y, R), r: [0, a, 0] });
    for (let k = 0; k < 10; k++) s.box(k % 2 ? YEL : DARK, (2 * R) / 10, 0.13, 0.1, { p: at(-R + ((k + 0.5) * 2 * R) / 10, top - 0.1, R + 0.012), r: [0, a, 0] });
    s.box(['glass', '#bfe6ff'], 2 * R, top, 0.02, { p: at(0, top / 2, R - 0.04), r: [0, a, 0] }); }
  for (const z of [1, -1]) s.sign(`GRAND FINALE\nOPENS AT ${OPENS * 100}% DESTROYED`, 2.3, 0.52, { bg: '#e8283c', fg: '#ffffff', border: '#ffc81f' }, { p: [0, top - 0.5, z * (R + 0.07)], r: [0, z > 0 ? 0 : Math.PI, 0] });
  const cage = fuseModel(s.build()), p = n.w(0, 0.4, 0); cage.position.set(...p);
  w.phys.colliders.forEach((c) => known.add(c.handle)); b.statics(cage, [0, 1, 2, 3].map((i) => { const x = [0, 1, 0, -1][i]! * R, z = [1, 0, -1, 0][i]! * R; return { k: 'box', half: [x ? 0.05 : R + 0.05, top / 2, x ? R + 0.05 : 0.05], p: [p[0] + x, p[1] + top / 2, p[2] + z] } as const; }), 'glass');
  const wall = w.phys.colliders.getAll().filter((c) => !known.has(c.handle)), stages = [['CASING DENTED', 250], ['CASING CRACKED', 500], ['ARE YOU SURE?', 1000]] as const; let open = 0, k = 0, beep = 0;
  nuke.hp = 1e9;
  b.tick((dt) => {
    if (!open) {
      if (nuke.alive) nuke.hp = 1e9; if (!w.ready || w.destroyed < w.total * OPENS) return;
      open = 1e-6; nuke.hp = CASING; for (const c of wall) w.phys.removeCollider(c, true); b.audio.play('airhorn', { gain: 0.7 }); b.audio.play('servo', { pos: cage.position, gain: 1, pitch: 0.5 }); b.shake(0.4); b.bonus(nuke.center.clone().setY(3.2), 'GRAND FINALE OPEN', 500);
    }
    if (open < 1) { open = Math.min(1, open + dt / 1.6); cage.position.y = p[1] - open * open * (top + 0.5); if (open === 1) { cage.visible = false; b.audio.play('clank', { pos: nuke.center, gain: 1.2, pitch: 0.5 }); } }
    if (!nuke.alive || nuke.state.doom !== undefined) return;
    while (k < 3 && nuke.hp < CASING * (0.75 - k * 0.25)) { const [label, v] = stages[k++]!; b.bonus(nuke.center.clone().setY(3), label, v); b.audio.play('car_alarm', { pos: nuke.center, gain: 0.5, pitch: 0.7 + k * 0.15 }); b.fx.explosion(nuke.center.clone(), 'electric', 1.4); b.fx.burst(nuke.center, 'sparks', 30, 1.6); b.shake(0.2 * k); }
    if ((beep -= dt) < 0) { beep = 1.6 - k * 0.4; b.audio.play('tick', { pos: nuke.center, gain: 1.2, pitch: 0.8 + k * 0.2 }); b.fx.light(nuke.center.clone().setY(2.7), 0xff2010, 9, 9, 0.35); }
  });
}

export const everythingStore: LevelDef = {
  id: 'everything_store', name: 'MEGA EVERYTHING', blurb: 'Everything must go. Management did not say where.', space: 'indoor', accent: '#ffd21f',
  poster: 'linear-gradient(#ffc81f, #ffc81f) 50% 15%/66% 2% no-repeat, linear-gradient(#e8283c, #c01c30) 50% 5%/62% 15% no-repeat, radial-gradient(ellipse 6% 17% at 50% 54%, #7a8a4a 0 40%, #4f5e30 78%, #ffc81f 80% 92%, transparent 94%), linear-gradient(#ffffff, #cfcad8) 50% 82%/20% 16% no-repeat, linear-gradient(100deg, transparent 42%, #e03a4a 42.5% 57.5%, transparent 58%) 50% 100%/60% 24% no-repeat, repeating-linear-gradient(90deg, #3fb8c8 0 9%, #f6f1e8 9% 11%, #f08a3a 11% 20%, #f6f1e8 20% 22%, #7a5fd8 22% 31%, #f6f1e8 31% 33%, #e85a8a 33% 42%, #f6f1e8 42% 44%) 0 44%/100% 40% no-repeat, linear-gradient(#5a5670 0%, #8d88a8 28%, #cfc9dc 64%, #a49cbc 100%)',
  sky: { top: 0xcfe4ff, horizon: 0xffffff, ground: 0x8c7f86, sun: [0.3, 0.9, 0.36], sunColor: 0xfff4e0, sunIntensity: 1.15, ambient: 0xf4f0ff, ambientIntensity: 0.95 },
  spawn: { p: [0, 0, 18.5], yaw: 0 }, bounds: { min: [-X + 0.1, 0, ZB + 0.1], max: [X - 0.1, 9, ZF - 0.1] },
  build(b) {
    const st = new Stage(b, 77), f = st.root; st.shadowMin = 0.9; shell(st);
    f.sign('MEGA EVERYTHING', 13, 1.7, 0, 6.9, 10.3, { bg: '#e8283c', fg: '#ffffff', border: '#ffc81f' }); f.art((s) => { s.box(YEL, 13.3, 2, 0.2, { p: [0, 6.9, 10.18] }); for (const x of [-5, 5]) s.cyl(['steel', '#c2c6cc'], 0.04, 0.04, 1.4, { p: [x, 8.4, 10.18] }, 'y', 6); }, false); f.sign('THANK YOU, COME AGAIN (WITH SOMETHING BIGGER)', 12, 0.7, 0, 6.9, 10.06, { bg: '#ffc81f', fg: '#e8283c' }, false, Math.PI);
    carpet(st, 0, 7.5, 4, 22, '#b81f34', '#e8a81f');

    // ── dead centre: one (1) mini nuke, display model ──
    const n = st.at(0, 0, 0.8);
    n.art((s) => { for (const [r, h] of [[3, 0.2], [2.4, 0.4]] as const) { s.cyl(WHITE, r, r, 0.2, { p: [0, h - 0.1, 0] }, 'y', 32); s.torus(glow('#ffc81f', 1.3), r + 0.01, 0.03, { p: [0, h - 0.05, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 40); } s.cyl(DARK, 0.85, 1, 0.7, { p: [0, 0.75, 0] }, 'y', 20); s.cyl(YEL, 0.95, 0.95, 0.06, { p: [0, 1.12, 0] }, 'y', 20); for (const x of [-1.02, 1.02]) for (const z of [-1.02, 1.02]) s.box(CHROME, 0.06, 2.5, 0.06, { p: [x, 1.65, z] }); s.box(CHROME, 2.12, 0.06, 2.12, { p: [0, 2.92, 0] }); });
    n.solidCyl(3, 0.2, 0, 0, 0).solidCyl(2.4, 0.2, 0, 0.2, 0).solidCyl(0.95, 0.755, 0, 0.4, 0, 'metal').solid(2.12, 0.06, 2.12, 0, 2.89, 0, 'metal'); 
    finale(st, n, n.put('mini_nuke', 0, 1.155, 0, { ry: Math.PI / 2 }));
    for (let i = 0; i < 4; i++) { const g = n.at(0, 0.4, 0, (i * Math.PI) / 2); g.put('glass_pane', -0.5, 0.01, 1.02, { v: 0 }); g.put('glass_pane', 0.5, 0.01, 1.02, { v: 0 }); }
    n.sign('MINI NUKE   $9.99', 2.3, 0.44, 0, 3.24, 1.1, { bg: '#ffc81f', fg: '#2b2735', border: '#2b2735' }); n.sign('DISPLAY MODEL\nFULLY FUNCTIONAL', 1.5, 0.46, 0, 0.72, 1.16, { dull: true, bg: '#f6f1e8', fg: '#e8283c' });
    for (const [x, z] of [[-3.6, 3.6], [3.6, 3.6], [-3.6, -3.6], [3.6, -3.6]] as const) n.put('balloon', x, 0, z, { v: x > 0 ? 1 : 0 });
    // aisle-end promotions, funnelling the eye to the bomb
    for (const sd of [-1, 1]) { const g = st.at(sd * 3.1, 0, 10.6); g.breaks({ name: 'Hard Sell', mat: 'metal', hp: 110, value: 40, bits: 5 }, (g) => g.art((s) => panels(s, YEL, 1.5, 0.5, 0.7, 0, 0, 0)).solid(1.5, 0.5, 0.7, 0, 0, 0, 'metal').sign(sd < 0 ? 'BUY 1 BREAK 1' : 'ALL MUST GO', 1.4, 0.34, 0, 0.25, 0.36, { bg: '#e8283c', fg: '#fff' })); if (sd < 0) for (const q of [-0.12, 0.12]) g.ziggurat('can', q > 0 ? 11 : 13, 0, 0.5, q, { vs: [0, 1, 2], max: 4 }); else for (const q of [-0.1, 0.1]) g.ziggurat('paint_can', 7, 0, 0.5, q, { vs: [0, 1, 2] }); }

    // ── grocery (front left) ──
    carpet(st, -16.5, 9.5, 17, 13, '#dff0c8', '#5fa83a'); dept(st, 'FOOD (PROBABLY)', -15.5, 5, '#5fa83a', 6);
    { // A stepped stand: every melon has its own ledge, so the mountain stands until you object to it.
      st.at(-5.6, 0, 6.2).breaks({ name: 'Food Pyramid', hp: 130, value: 70, bits: 9 }, (w) => { const dx = 0.37, dz = 0.33;
      [6, 4, 2].forEach((n, l) => {
        const y = 0.3 + l * 0.24, W = dx * n + 0.06, D = dz * n + 0.06; const H = l ? 0.24 : 0.3; w.art((s) => panels(s, ['wood', l % 2 ? '#8c5a36' : '#b5793f'], W, H, D, 0, l ? y - 0.24 : 0, 0)).solid(W, H, D, 0, l ? y - 0.24 : 0, 0, 'wood');
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (n === 2 || i === 0 || j === 0 || i === n - 1 || j === n - 1) w.put('watermelon', (i - (n - 1) / 2) * dx, y, (j - (n - 1) / 2) * dz, { v: (i + j) % 2 });
      });
      w.sign('MELONS', 1.5, 0.28, 0, 0.15, dz * 3 + 0.04, { dull: true, bg: '#5fa83a', fg: '#fff' }); });
    }
    for (let r = 0; r < 2; r++) { const g = st.at(-15.2, 0, 12.6 - r * 3.4); g.breaks({ name: 'Five a Day', hp: 140, value: 70, bits: 8 }, (g) => g.art((s) => { panels(panels(s, ['wood', '#b5793f'], 4.4, 0.4, 1.5, 0, 0, 0), ['wood', '#c98d4e'], 4.4, 0.8, 0.75, 0, 0, -0.37); }).solid(4.4, 0.4, 1.5, 0, 0, 0, 'wood').solid(4.4, 0.8, 0.75, 0, 0, -0.37, 'wood')); g.fill([['fruit_crate', 0], ['fruit_crate', 1]], 4.3, 0.4, 0.38, { depth: 0.72, max: 6 }); g.fill([['fruit_crate', 1], ['fruit_crate', 0]], 4.3, 0.8, -0.37, { depth: 0.72, max: 6 }); }
    const food: Item[][] = [[['can', 0], ['can', 1], ['can', 2]], [['jar', 0], ['jar', 1]], [['bottle_wine', 0], ['bottle_beer', 0], ['bottle_wine', 1], ['bottle_beer', 1]], [['jug_glass'], ['can', 0]]];
    for (let i = 0; i < 3; i++) stockShelf(st.at(-23.4, 0, 13.4 - i * 2.4, Math.PI / 2), [food[(i + 3) % 4]!, food[i % 4]!, food[(i + 1) % 4]!, food[(i + 2) % 4]!], { max: 5, pad: 0.12 });
    f.row([['pumpkin']], 4, -20.6, -18.2, 0, 6.2, { spin: 2 }); f.put('popcorn_machine', -10.2, 0.014, 12.6, { ry: 0.5 }); f.put('candy_jar', -11.4, 0.014, 7.2); st.at(-10.6, 0.014, 9.2, 0.4).tower([['table', 0], ['wedding_cake', 0]], 0, 0, 0);

    // ── garden (front right): gnomes, in formation ──
    carpet(st, 16.5, 9.5, 17, 13, '#8fbf5a', '#3f7a3a'); dept(st, 'GARDEN & GNOMES', 15.5, 5, '#2f8a4a', 6);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) f.put('garden_gnome', 3.5 + c * 0.86, 0.014, 8.4 - r * 1.05, { ry: -0.12, v: (r + c) % 3 }); f.breaks({ name: 'Upper Management', hp: 90, value: 40 }, (f) => f.art((s) => panels(s, ['wood', '#b5793f'], 1, 0.5, 1, 5.65, 0, 3.7)).solid(1, 0.5, 1, 5.65, 0, 3.7, 'wood')); f.put('garden_gnome', 5.65, 0.5, 3.7, { ry: -0.12, s: 1.6 });
    for (let i = 0; i < 6; i++) f.put('flamingo', 18.6 + (i % 3) * 1.1, 0.014, 14.4 - Math.floor(i / 3) * 1.2, { ry: -0.6 + i }); for (let i = 0; i < 3; i++) f.put('fence_section', 19 + i * 2.05, 0.014, 11); f.row([['vase_small', 0], ['jar', 0], ['vase_small', 1], ['can', 1], ['vase_small', 2], ['pumpkin']], 6, 18.4, 23.6, 1.216, 11); f.put('mailbox', 24, 0.014, 8.6, { ry: -1.4 }); f.put('hydrant', 22.6, 0.014, 8.4); f.put('hydrant', 21.6, 0.014, 8.4); f.row([['pumpkin']], 4, 17, 19.8, 0.014, 7.2, { spin: 2 }); st.at(11.4, 0.014, 11.6, -0.3).grid('watermelon', 3, 2, 0.6, 0.6, 0, 0, 0, { spin: 2 }); f.stack('crate_wood', 3, 14.6, 0.014, 11.4, { spread: 1.05 }); f.put('barrel_fuel', 11, 0.014, 8.2); f.put('barrel_fuel', 11.8, 0.014, 7.9); f.put('jerry_can', 12.6, 0.014, 8); f.put('propane_tank', 15.2, 0.014, 7); f.put('propane_tank', 14.6, 0.014, 7.1);

    // ── electronics (mid left): the wall ──
    carpet(st, -16.8, -4.4, 16.5, 12, '#2c3556', '#25b8ff'); dept(st, 'SCREENS', -15.5, 0.6, '#2450d8', 4.4);
    { const t = propBounds('tv_flat').size, cols = 5, gx = t.x + 0.22, gy = t.y + 0.28, e = st.at(-16.6, 0, -9.4); // A column of screens at a time.
      for (let c = 0; c < cols; c++) e.breaks({ name: 'Prime Time', hp: 160, value: 60, burns: false, bits: 8 }, (e) => { const out = c ? (c < cols - 1 ? 0 : 1) : -1, X = (o: number) => [gx + (out ? o : 0), (c - (cols - 1) / 2) * gx + (out * o) / 2] as const, [w3, x3] = X(0.3), [w4, x4] = X(0.35), [w2, x2] = X(0.2), h = gy * 3 + 1.1;
        e.art((s) => { for (const i of [0, 1, 2]) s.box(DARK, w3, h / 3, 0.3, { p: [x3, ((i + 0.5) * h) / 3, -0.42] }); s.box(glow('#25b8ff'), w4, 0.06, 0.1, { p: [x4, h, -0.26] }); for (let r = 0; r < 3; r++) s.box(BLUE, w2, 0.06, 0.6, { p: [x2, 0.57 + r * gy, 0] }); s.box(DARK, w2, 0.54, 0.5, { p: [x2, 0.27, 0] }); }).block(w3, h, 0.3, x3, 0, -0.42).block(w2, 0.6, 0.6, x2, 0, 0); for (const r of [1, 2]) e.block(w2, 0.06, 0.6, x2, 0.54 + r * gy, 0); }); e.shade(gx * cols + 0.6, 0.3, 0, -0.42).shade(gx * cols + 0.4, 0.6, 0, 0);
      for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) e.put('tv_flat', (c - (cols - 1) / 2) * gx, 0.603 + r * gy, 0, { v: (r * 2 + c) % 3 }); }
    for (let i = 0; i < 4; i++) { const g = st.at(-22.4 + i * 3.4, 0, -3.4); g.breaks({ name: 'Low Resolution', mat: 'metal', hp: 90, value: 30 }, (g) => g.art((s) => panels(s, DARK, 1.2, 0.7, 0.8, 0, 0, 0)).solid(1.2, 0.7, 0.8, 0, 0, 0, 'metal').art((s) => s.box(glow('#25b8ff'), 1.24, 0.04, 0.84, { p: [0, 0.66, 0] }))); g.put(i % 2 ? 'tv_old' : 'printer', 0, 0.7, 0, { ry: (i - 1.5) * 0.15 }); } for (let i = 0; i < 3; i++) f.put('server_rack', -24.9, 0.014, -7.6 + i * 1.1, { ry: Math.PI / 2 });

    // ── bathrooms & china (mid right) ──
    carpet(st, 16.8, -4.4, 16.5, 12, '#d8f0f4', '#2fb0b8'); dept(st, 'THRONES', 12.6, 0.6, '#1f9aa8', 4.4); dept(st, 'BREAKABLES', 20.6, 0.6, '#7a3f9a', 4.6);
    for (let r = 0; r < 3; r++) { const y = 0.3 * (r + 1), z = -4.4 - r * 1.35; f.box(['ceramic', r % 2 ? '#bfe6ea' : '#eefafa'], 6.6, y, 1.35, 12.6, 0, z, { mat: 'ceramic' }); for (let c = 0; c < 5; c++) f.put('toilet', 10.1 + c * 1.25, y, z, {}); } f.breaks({ name: 'Line of Succession', mat: 'ceramic', hp: 150, value: 60, bits: 6, throws: { post: { shards: 22 } } }, (f) => f.art((s) => s.bit('post').box(['ceramic', '#eefafa'], 1.2, 1.5, 1.2, { p: [12.6, 0.75, -8.8] })).solid(1.2, 1.5, 1.2, 12.6, 0, -8.8, 'ceramic').art((s) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; s.box(glow('#ffd84a', 1.2), 0.07, 0.7, 0.04, { p: [12.6 + Math.sin(a) * 1.25, 2.35 + Math.cos(a) * 1.25, -9.3], r: [0, 0, -a] }); } }, false)); f.put('toilet', 12.6, 1.5, -8.8, { s: 1.2 });
    const china: Item[][] = [[['plate', 0], ['plate', 1], ['plate', 2]], [['teapot', 0], ['teacup', 0], ['teapot', 1], ['teacup', 1]], [['vase_small', 0], ['vase_small', 1], ['vase_small', 2]], [['vase_small', 3], ['teacup', 2]]];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) stockShelf(st.at(18.9 + c * 1.72, 0.014, -3.4 - r * 3.4), [china[(r + c) % 4]!, china[(r + c + 1) % 4]!, china[(r + c + 2) % 4]!, china[(r + c + 3) % 4]!], { max: 4, pad: 0.08 }); for (const x of [18.7, 24.4]) f.put('vase_giant', x, 0.014, -9.4, { v: x > 20 ? 1 : 0 }); f.put('vase_ming', 20.6, 0.014, -9.4); f.row([['lucky_cat', 0], ['lucky_cat', 1], ['lucky_cat', 2]], 3, 22, 22.8, 2.014, -9.6); f.put('china_cabinet', 22.4, 0.014, -9.6);

    // ── arcade & slots (back left) ──
    carpet(st, -16.8, -21.5, 16.5, 15, '#34205a', '#ff3fae'); dept(st, 'ARCADE', -15.5, -14.2, '#c81f8a', 4.4);
    for (let i = 0; i < 5; i++) { f.put('arcade', -21.8 + i * 1.7, 0.014, -20.6, { v: i % 3 }); f.put('arcade', -21.8 + i * 1.7, 0.014, -22.2, { v: (i + 1) % 3, ry: Math.PI }); } for (let i = 0; i < 5; i++) f.put('slot_machine', -24.9, 0.014, -16 - i * 1.5, { ry: Math.PI / 2, v: i % 2 }); f.put('jukebox', -11.4, 0.014, -20.4, { ry: 0.2 }); f.put('gumball_machine', -11.2, 0.014, -22.4); f.put('gumball_machine', -10.4, 0.014, -22.4, { v: 1 }); f.put('vending_machine', -10.4, 0.014, -26.4, { ry: 0.3 }); f.put('vending_machine', -11.7, 0.014, -26.6, { ry: 0.15, v: 1 });
    // bowling
    dept(st, 'BOWLING', -17.4, -28.6, '#e8702a', 4.4, 5); for (let l = 0; l < 3; l++) { const g = st.at(-22 + l * 3.4, 0, -31.4); g.art((s) => { s.box(['wood', '#e0b070'], 1.5, 0.06, 8.4, { p: [0, 0.03, 0] }); for (let i = 0; i < 5; i++) s.box(['wood', '#c8924e'], 0.02, 0.064, 8.4, { p: [-0.6 + i * 0.3, 0.031, 0] }); for (const sd of [-1, 1]) s.box(DARK, 0.3, 0.1, 8.4, { p: [sd * 0.92, 0.05, 0] }); s.box(glow(['#ff3fae', '#25e0ff', '#ffd21f'][l]!), 1.5, 0.05, 0.05, { p: [0, 0.085, 1.5] }); }).solid(1.5, 0.06, 8.4, 0, 0, 0, 'wood'); for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) g.put('bowling_pin', (c - r / 2) * 0.32, 0.06, -2 - r * 0.28); }

    // ── bank, pianos, disco (back right) ──
    carpet(st, 16.8, -21.5, 16.5, 15, '#4a1f6a', '#ffc81f'); dept(st, 'PIANOS & DISCO', 15.5, -14.2, '#7a2fd0', 5.6);
    for (const [x, z, r] of [[10.6, -17.4, 0.3], [14.4, -17.8, 0], [18.2, -17.4, -0.3]] as const) f.put('piano', x, 0.014, z, { ry: r });
    f.art((s) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) s.box((i + j) % 2 ? glow(['#ff3fae', '#25e0ff', '#ffd21f', '#8aff5a'][(i * 3 + j) % 4]!, 0.8) : DARK, 1.08, 0.05, 1.08, { p: [11.5 + i * 1.12, 0.02, -22.2 - j * 1.12] }); }); f.breaks({ name: 'Night Fever', mat: 'metal', hp: 90, value: 60 }, (f) => { f.art((s) => { s.box(CHROME, 7.6, 0.14, 0.14, { p: [14.3, 5, -24.4] }); for (const x of [10.6, 18]) s.box(CHROME, 0.14, 5, 0.14, { p: [x, 2.5, -24.4] }); }); for (const x of [10.6, 18]) f.solid(0.14, 5, 0.14, x, 0, -24.4, 'metal'); st.collide('metal', { k: 'box', half: [3.8, 0.07, 0.07], p: [14.3, 5, -24.4] }); }); f.solid(6.72, 0.045, 5.6, 14.3, 0, -24.44, 'glass'); for (const x of [12.2, 14.3, 16.4]) f.put('disco_ball', x, 4.92, -24.4); for (let i = 0; i < 5; i++) f.put('lava_lamp', 11.4 + i * 1.45, 0.045, -27.4, { v: i % 3 }); f.put('jukebox', 18.9, 0.014, -26.4, { ry: -0.6 });
    dept(st, 'MONEY', 21.6, -28.6, '#2f7a3a', 3.2, 5); for (let i = 0; i < 4; i++) f.put('atm', 24.9, 0, -18 - i * 1.5, { ry: -Math.PI / 2 }); st.at(20.4, 0, -32).stack('safe', 3, 0, 0, 0, { spread: 1.1, levels: 2 }); f.put('safe', 24, 0, -33.6, { ry: -0.6 });

    // ── back centre: cars on podiums, escalators to nowhere ──
    for (const [x, z, r, v] of [[0, -20.5, 0.6, 0], [-6.1, -26.4, 0.9, 1], [6.1, -26.4, -0.9, 2]] as const) { const g = st.at(x, 0, z); g.art((s) => { s.cyl(DARK, 2.9, 3.1, 0.3, { p: [0, 0.15, 0] }, 'y', 32); s.cyl(CHROME, 2.8, 2.8, 0.02, { p: [0, 0.305, 0] }, 'y', 32); s.torus(glow('#ff5a2f'), 3.02, 0.035, { p: [0, 0.2, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 40); }).solidCyl(2.9, 0.316, 0, 0, 0, 'metal'); g.put('car_sports', 0, 0.316, 0, { ry: r, v }); }
    dept(st, 'IMPULSE BUYS', 0, -16.6, '#e8702a', 5);
    f.art((s) => { s.box(WHITE, 20, 0.5, 4, { p: [0, 4.4, ZB + 2] }); s.box(RED, 20.1, 0.24, 0.1, { p: [0, 4.4, ZB + 4.02] }); for (let i = 0; i <= 20; i++) s.box(CHROME, 0.05, 1, 0.05, { p: [-10 + i, 5.1, ZB + 3.9] }); s.box(CHROME, 20, 0.07, 0.07, { p: [0, 5.6, ZB + 3.9] }); for (const x of [-1.2, 1.2]) { s.profile(DARK, [[4.4, 0], [5.2, 0], [-1.2, 4.6], [-2, 4.6]], 1.7, { p: [x, 0, ZB + 5.2] }); for (let i = 0; i < 15; i++) s.box(['steel', '#aab0ba'], 1.3, 0.12, 0.3, { p: [x, 0.35 + i * 0.29, ZB + 9.8 - i * 0.415] }); for (const sd of [-1, 1]) s.pipe(['rubber', '#1b1b20'], [[x + sd * 0.8, 1, ZB + 10.6], [x + sd * 0.8, 1.2, ZB + 9.4], [x + sd * 0.8, 5.3, ZB + 3.6], [x + sd * 0.8, 5.4, ZB + 2.8]], 0.05, 10, 5); } for (let i = 0; i < 4; i++) { const xx = -8 + i * 5.33; s.box(glow(['#ff8ac0', '#8ae0ff', '#ffd88a', '#b0ff9a'][i]!, 0.9), 3.6, 2.4, 0.1, { p: [xx, 6, ZB + 0.1] }); } });
    f.solid(4.4, 3, 8, 0, 0, ZB + 5.6, 'metal'); f.solid(20, 0.5, 4, 0, 4.15, ZB + 2);
    f.sign('CUSTOMER SERVICE  (CLOSED)', 7, 0.6, 0, 7.7, ZB + 0.2, { bg: '#2450d8', fg: '#fff' });

    // ── fill: stock that did not get a department ──
    const boxes = (x: number, z: number, r: number, n: number) => { const g = st.at(x, 0.014, z, r); g.put('pallet', 0, 0, 0); g.stack('cardboard_box', n, 0, 0.153, 0, { spread: 1.02, s: n > 2 ? 0.72 : 1 }); };
    boxes(-22.6, -0.6, 0.2, 2); boxes(-10.6, -7.4, -0.5, 3); boxes(-20.6, -16.4, 0.3, 2); boxes(9.6, 1, 0.4, 3); boxes(22.6, -14.8, -0.2, 2); boxes(20.4, -20.6, 0.5, 3);
    st.at(-11.6, 0.014, -1.6, 0.35).stack('tv_old', 3, 0, 0, 0, { vs: [0, 1, 2], levels: 1, spread: 1.05 }); f.row([['printer'], ['lava_lamp', 1], ['printer']], 3, -18.8, -15.4, 0.014, -0.6, { spin: 0.6 });
    const bed = (x: number, z: number, r: number, c: string) => { const g = st.at(x, 0, z, r); g.breaks({ name: 'Rude Awakening', mat: 'fabric', hp: 110, value: 110, bits: 6, bursts: [['feathers', 40]], throws: { mattress: { up: 3.4, spin: 1.6, mass: 25 }, cover: { up: 5, spin: 3, mass: 6 } } }, (g) => g.art((s) => { s.bit('mattress').rbox(['matte', '#f4f0f6'], 1.8, 0.34, 2.2, 0.12, { p: [0, 0.42, 0] }); s.bit('cover').rbox(['matte', c], 1.86, 0.3, 1.3, 0.12, { p: [0, 0.46, 0.5] }); panels(s.bit(''), ['wood', '#8c5a36'], 1.9, 0.26, 2.3, 0, 0, 0); s.rbox(['wood', '#8c5a36'], 1.96, 1.2, 0.12, 0.05, { p: [0, 0.6, -1.15] }); }).solid(1.86, 0.6, 2.25, 0, 0, 0, 'fabric').solid(1.96, 1.2, 0.12, 0, 0, -1.15, 'wood')); g.tower([['pillow', 0], ['pillow', 1], ['pillow', 2], ['pillow', 0]], -0.45, 0.6, -0.72); g.tower([['pillow', 2], ['pillow', 0], ['pillow', 1]], 0.45, 0.6, -0.72); };
    bed(11, -13, 0.3, '#3fb8c8'); bed(14.4, -12.6, 0, '#e85a8a'); bed(17.8, -13, -0.3, '#7a5fd8');
    const tub = (x: number, z: number, r: number) => { st.at(x, 0.014, z, r).breaks({ name: 'Sinking Feeling', mat: 'ceramic', hp: 90, value: 90, bits: 6, bursts: [['water', 50], ['bubbles', 20]], throws: { bowl: { shards: 26 }, duck: { out: 1.2, up: 6.5, spin: 5, mass: 0.4, life: 12 } }, also: (p, _h, w) => { w.audio.play('splash', { pos: p.center }); w.audio.play('squeak', { pos: p.center, gain: 0.8 }); } }, (g) => g.art((s) => { s.bit('bowl').rbox(['ceramic', '#ffffff'], 1.7, 0.42, 0.8, 0.18, { p: [0, 0.36, 0] }, 3); s.torus(['ceramic', '#ffffff'], 0.4, 0.05, { p: [0, 0.58, 0], r: [Math.PI / 2, 0, 0], s: [2.05, 1, 1] }, 6.3, 26); s.cyl(['ceramic', '#8fdcf0'], 0.38, 0.38, 0.02, { p: [0, 0.572, 0], s: [2.05, 1, 1] }, 'y', 24); s.bit(''); for (const a of [-0.6, 0.6]) for (const c of [-0.25, 0.25]) s.sphere(['gold', '#e5b84a'], 0.08, { p: [a, 0.08, c] }, 8); s.pipe(['gold', '#e5b84a'], [[0.95, 0, 0], [0.95, 0.9, 0], [0.75, 0.95, 0], [0.7, 0.8, 0]], 0.025, 10, 6); s.bit('duck').sphere(['polymer', '#ffd21f'], 0.13, { p: [-0.2, 0.64, 0.05], s: [1.2, 0.8, 1] }, 10); s.sphere(['polymer', '#ffd21f'], 0.08, { p: [-0.31, 0.78, 0.05] }, 10); s.cone(['polymer', '#ff7a1f'], 0.035, 0.07, { p: [-0.41, 0.77, 0.05], r: [0, 0, 1.57] }, 'y', 6); }).solid(1.7, 0.6, 0.8, 0, 0, 0, 'ceramic')); }; tub(10.4, -1.4, 0.2); tub(13.2, -1.1, -0.15);
    // posters: four textures, twenty walls
    ([['SALE', '#e8283c', '#ffffff'], ['NO\nREFUNDS', '#ffc81f', '#2b2735'], ['50% OFF\nGRAVITY', '#2450d8', '#ffffff'], ['BIGGER\nIS BETTER', '#2b2735', '#ff5ac0']] as const).forEach(([t, bg, fg], i) => {
      for (const [q, sd] of [[0, -1], [1, 1], [2, -1], [3, 1], [0, 1], [2, 1]] as const) { const z = 15.5 - ((q * 4 + i) * 3.6 + (sd > 0 ? 1.8 : 0)); if (z > ZB + 2) st.at(sd * (X - 0.07), 0, z, sd * -Math.PI / 2).sign(t, 2.3, 1.7, 0, 6.7, 0, { dull: 'paper', bg, fg, border: fg }); }
      f.sign(t, 2.3, 1.7, (i < 2 ? -1 : 1) * (13 + (i % 2) * 7), 6.7, ZB + 0.07, { dull: 'paper', bg, fg, border: fg });
    });

    // ── checkouts either side of spawn ──
    for (const x of [-4.1, 4.1]) { const g = st.at(x, 0, 14.6); g.breaks({ name: 'Unexpected Item', mat: 'metal', hp: 160, value: 90, bits: 6, also: (p, _h, w) => { for (let i = 0; i < 3; i++) w.after(0.1 + i * 0.16, () => w.audio.play('ding', { pos: p.center, gain: 0.6, pitch: x < 0 ? 1 + i * 0.12 : 0.8 })); } }, (g) => g.art((s) => panels(s, BLUE, 1, 0.9, 3, 0, 0, 0)).solid(1, 0.9, 3, 0, 0, 0, 'metal').box(['rubber', '#26242e'], 0.8, 0.03, 2.9, 0, 0.9, 0, { mat: 'rubber' }).art((s) => { s.box(CHROME, 0.06, 1.8, 0.06, { p: [0.4, 1.7, -1.3] }); s.box(glow(x < 0 ? '#3cff8a' : '#ff3d5a'), 0.5, 0.34, 0.12, { p: [0.4, 2.7, -1.3] }); })); ([['can', 0], ['teapot', 0], ['lava_lamp', 0], ['jar', 0], ['bottle_wine', 0], ['vase_small', 0]] as const).forEach(([id, v], i) => g.put(id, st.r(-0.15, 0.15), 0.93, 1.1 - i * 0.44, { v })); }

    b.lamp([0, 6, 1], 0xffe0b0, 30, 16); b.lamp([-16, 5, -21], 0xff5ac0, 50, 18); b.lamp([15, 5, -23], 0x9a6aff, 50, 18); b.lamp([0, 5, 12], 0xffe8c8, 12, 14);
    st.ground(90, '#f4f0ea', 'ceramic', (g, px, m, rng) => tiles(g, px, m, 1, ['#cfcad0', '#a59fb8'], 'rgba(90,80,110,0.3)', rng, 0.05));
    st.finish();
  },
};
