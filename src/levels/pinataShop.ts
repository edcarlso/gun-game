import type { LevelDef, Prop } from '../core/types';
import type { PropId } from '../core/catalog';
import { getProp } from '../props';
import { deg, speckle, Stage, type Frame } from './kit';
import { papel, ridge, stringLights } from './scenery';

const FIESTA = ['#ff3d7f', '#ffb52e', '#2fd0b0', '#8a5bff', '#ff6a3a', '#4aa8ff', '#b8e04a'];
const BULBS = ['#ffd27a', '#ff6a8a', '#7affd0', '#ffd27a', '#8ab4ff'];

/** Painted colonial shopfront, facing +Z. */
function facade(f: Frame, w: number, h: number, wall: string, trim: string, door: string, name?: string) {
  const { st } = f;
  f.art((s) => {
    s.box(['matte', wall], w, h, 1.2, { p: [0, h / 2, -0.6] }); s.box(['matte', trim], w, 0.8, 0.06, { p: [0, 0.4, 0.02] }); s.box(['matte', trim], w + 0.16, 0.26, 0.36, { p: [0, h, 0] }); s.box(['matte', trim], w * 0.5, 0.5, 0.3, { p: [0, h + 0.3, -0.1] }); s.cyl(['matte', trim], w * 0.14, w * 0.14, 0.3, { p: [0, h + 0.5, -0.1] }, 'z', 18);
    const arch = (x: number, y: number, ww: number, hh: number, col: Parameters<typeof s.box>[0]) => { s.box(['matte', trim], ww + 0.3, hh, 0.1, { p: [x, y + hh / 2, 0.04] }); s.cyl(['matte', trim], ww / 2 + 0.15, ww / 2 + 0.15, 0.1, { p: [x, y + hh, 0.041] }, 'z', 18); s.box(col, ww, hh, 0.1, { p: [x, y + hh / 2, 0.06] }); s.cyl(col, ww / 2, ww / 2, 0.1, { p: [x, y + hh, 0.061] }, 'z', 18); };
    arch(0, 0, 1.4, 2.1, ['wood', door]); s.box(['wood', trim], 0.05, 2.5, 0.05, { p: [0, 1.25, 0.12] }); for (const k of [-1, 1]) s.sphere(['gold', '#e5b84a'], 0.05, { p: [k * 0.13, 1.1, 0.15] }, 7);
    const n = Math.max(2, Math.floor(w / 1.9)); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n), lit = st.rng() < 0.75; if (h > 5) { arch(x, h * 0.6, 0.85, 1, lit ? ['glow', '#ffb84f'] : ['matte', '#3a2a4a']); s.box(['matte', '#2b1b2e'], 1.3, 0.05, 0.4, { p: [x, h * 0.6 - 0.05, 0.2] }); for (let k = 0; k < 7; k++) s.box(['matte', '#2b1b2e'], 0.025, 0.55, 0.025, { p: [x - 0.6 + k * 0.2, h * 0.6 + 0.22, 0.38] }); s.box(['matte', '#2b1b2e'], 1.3, 0.04, 0.04, { p: [x, h * 0.6 + 0.5, 0.38] }); s.box(['matte', '#c4623a'], 0.9, 0.16, 0.2, { p: [x, h * 0.6 + 0.05, 0.28] }); for (let k = 0; k < 5; k++) s.ico(['matte', st.pick(['#ff3d7f', '#ffd23f', '#6fae4a', '#6fae4a'])], 0.12, 0, { p: [x - 0.36 + k * 0.18, h * 0.6 + 0.18, 0.3] }); } if (Math.abs(x) > 1.1) arch(x, 1, 0.85, 1.1, lit ? ['glow', '#ffb84f'] : ['matte', '#3a2a4a']); }
    if (name) s.sign(name, Math.min(w * 0.7, 3.4), 0.6, { bg: door, fg: '#ffe9b0', border: '#ffc84a' }, { p: [0, 3.35, 0.12] });
  });
}

function church(st: Stage) {
  const f = st.at(0, 0, -30), W = ['matte', '#ffe2c4'] as const, T = ['matte', '#f2a65a'] as const, D = ['ceramic', '#e0663a'] as const;
  f.art((s) => {
    s.box(W, 11, 9, 4, { p: [0, 4.5, 0] }); s.box(T, 11.4, 0.4, 4.3, { p: [0, 9, 0] }); s.box(W, 5, 2, 3.4, { p: [0, 10, 0] }); s.cyl(W, 2.5, 2.5, 3.4, { p: [0, 11, 0] }, 'z', 24); s.cyl(['glow', '#ff9ac0'], 1, 1, 0.1, { p: [0, 7, 2.02] }, 'z', 20); for (let i = 0; i < 4; i++) s.box(T, 0.1, 2.1, 0.14, { p: [0, 7, 2.05], r: [0, 0, (i * Math.PI) / 4] }); s.torus(T, 1.05, 0.14, { p: [0, 7, 2.05] }, 6.3, 24);
    s.box(T, 3, 3.4, 0.2, { p: [0, 1.7, 2.02] }); s.cyl(T, 1.5, 1.5, 0.2, { p: [0, 3.4, 2.02] }, 'z', 24); s.box(['wood', '#6a2f2a'], 2.4, 3.4, 0.2, { p: [0, 1.7, 2.08] }); s.cyl(['wood', '#6a2f2a'], 1.2, 1.2, 0.2, { p: [0, 3.4, 2.08] }, 'z', 24);
    for (const x of [-7, 7]) { s.box(W, 3.6, 13, 3.6, { p: [x, 6.5, 0] }); for (const y of [9.4, 13]) s.box(T, 4, 0.4, 4, { p: [x, y, 0] }); s.box(['glow', '#ffb84f'], 1.2, 2, 0.1, { p: [x, 11, 1.8] }); s.cyl(['glow', '#ffb84f'], 0.6, 0.6, 0.1, { p: [x, 12, 1.8] }, 'z', 16); s.cone(['gold', '#d9a040'], 0.45, 0.8, { p: [x, 11.2, 1.95] }, 'y', 12); s.box(W, 2.7, 2, 2.7, { p: [x, 14, 0] }); s.sphere(D, 1.6, { p: [x, 14.9, 0] }, 18); s.cyl(T, 0.12, 0.16, 1.2, { p: [x, 17, 0] }, 'y', 8); s.sphere(['gold', '#ffd870'], 0.2, { p: [x, 17.6, 0] }, 8); }
    s.sphere(D, 3.4, { p: [0, 12, -4] }, 22); s.cyl(T, 0.5, 0.6, 1.6, { p: [0, 15.8, -4] }, 'y', 10);
  }, false);
}

type P3 = [number, number, number];
/** Lights on a wire, or a cord of paper flags, between two points that hold it up. Neither is worth a word to a thumb: there is a piñata behind it. */
function garland(st: Stage, a: P3, b: P3, sag: number, cols: string[], n: number, paper: boolean) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), h = (L / n) * 0.8, q = (t: number): P3 => [a[0] + dx * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + dz * t];
  st.at(0, 0, 0, ry).breaks({ name: paper ? 'Paper Trail' : 'Loose Connection', mat: paper ? 'paper' : 'glass', hp: 10, value: 2, bits: paper ? 6 : 4, soft: true, shy: true, tied: [a, b] }, () => {
    if (paper) papel(st, a, b, sag, cols, n); else stringLights(st, a, b, sag, cols, n);
    for (let i = 0; i < n; i++) { const p = q((i + 0.5) / n); st.collide('paper', paper ? { k: 'box', half: [(L / n) * 0.44, h / 2, 0.02], p: [p[0], p[1] - h / 2, p[2]], ry } : { k: 'ball', r: 0.09, p: [p[0], p[1] - 0.06, p[2]] }); }
  });
}

export const pinataShop: LevelDef = {
  id: 'pinata_shop', name: 'Piñata Plaza', blurb: 'They have been hanging there, smug and full of sweets, all day.', space: 'outdoor', accent: '#ff4d8d',
  poster: 'radial-gradient(circle at 20% 24%, #ffd27a 0 1.4%, transparent 2.4%), radial-gradient(circle at 35% 30%, #ff6a8a 0 1.4%, transparent 2.4%), radial-gradient(circle at 50% 32%, #7affd0 0 1.4%, transparent 2.4%), radial-gradient(circle at 65% 30%, #ffd27a 0 1.4%, transparent 2.4%), radial-gradient(circle at 80% 24%, #8ab4ff 0 1.4%, transparent 2.4%), repeating-linear-gradient(90deg, #ff3d7f 0 8%, #ffb52e 8% 16%, #2fd0b0 16% 24%, #8a5bff 24% 32%) 0 44%/100% 10% no-repeat, radial-gradient(ellipse 40% 24% at 50% 82%, #ffb84f99, transparent), linear-gradient(#2a2068 0%, #a8408c 48%, #ff7d62 74%, #6a3048 75%)',
  sky: { top: 0x141a5a, horizon: 0xc45c86, ground: 0x5a3a48, sun: [-0.62, 0.4, 0.42], sunColor: 0xffa27a, sunIntensity: 1.5, ambient: 0xb4b0ff, ambientIntensity: 1.25, fog: { color: 0x8f4a72, near: 45, far: 230 } },
  spawn: { p: [0, 0, 11.5], yaw: 0 }, bounds: { min: [-13.6, 0, -23], max: [13.6, 20, 14.4] },
  build(b) {
    const st = new Stage(b, 44), f = st.root;
    // ── the square ──
    const fronts: [number, string, string, string, string?][] = [[6.6, '#ff8fa8', '#fff0dc', '#2f7f86', 'DULCES'], [7.4, '#ffc24a', '#fff0dc', '#a8324a', 'PIÑATAS'], [6, '#3fc4b0', '#fff0dc', '#7a3f8a'], [7.8, '#9a7bf0', '#fff0dc', '#c4502a', 'FIESTA'], [6.4, '#ff8a52', '#fff0dc', '#2a5f9a']];
    fronts.forEach(([h, a, t, d, n], i) => { facade(st.at(-15, 0, 10.6 - i * 8, Math.PI / 2), 7.8, h, a, t, d, n); const [h2, a2, t2, d2, n2] = fronts[(i + 3) % 5]!; facade(st.at(15, 0, 10.6 - i * 8, -Math.PI / 2), 7.8, h2 + 0.4, a2, t2, d2, i === 1 ? 'TACOS' : i === 3 ? 'BOTAS' : n2 && undefined); });
    for (const sd of [-1, 1]) { f.solid(1.2, 8, 42, sd * 15.6, 0, -5); facade(st.at(sd * 9.8, 0, -24.4), 7.6, 6.4 + sd * 0.5, sd < 0 ? '#4aa8e0' : '#ff7d9c', '#fff0dc', sd < 0 ? '#c4502a' : '#2f7f86'); facade(st.at(sd * 8, 0, 16.4, Math.PI), 8, 7 + sd * 0.4, sd < 0 ? '#ffb347' : '#6fc48a', '#fff0dc', '#7a3f8a', sd > 0 ? 'CANTINA' : undefined); }
    f.art((s) => {
      // Town gate behind the spawn.
      for (const sd of [-1, 1]) s.box(['matte', '#ffe2c4'], 1.5, 5.6, 1.2, { p: [sd * 3.2, 2.8, 16.6] }); s.box(['matte', '#ffe2c4'], 8, 1.6, 1.2, { p: [0, 6, 16.6] }); s.torus(['matte', '#f2a65a'], 2.4, 0.22, { p: [0, 5.1, 15.98] }, Math.PI, 20); s.box(['matte', '#f2a65a'], 8.3, 0.26, 1.5, { p: [0, 6.9, 16.6] }); s.box(['wood', '#6a2f2a'], 5, 5.2, 0.3, { p: [0, 2.6, 16.8] }); for (const x of [-1.6, 1.6]) for (let k = 0; k < 4; k++) s.sphere(['gold', '#e5b84a'], 0.09, { p: [x, 0.8 + k * 1.1, 16.62] }, 6);
    });
    f.sign('BIENVENIDOS', 4.6, 0.8, 0, 6.05, 15.96, { dull: true, bg: '#7a3f8a', fg: '#ffe9b0', border: '#ffc84a' }, false, Math.PI);
    ridge(st, 150, -3.2, 3.2, 16, 40, '#3a2a62', 56, 0.45);
    f.solid(40, 8, 1, 0, 0, -25); f.solid(40, 8, 1, 0, 0, 16.8); church(st);

    // ── bunting, bulbs, and rows of doomed piñatas ──
    const poles: [number, number][] = [[-6.4, 6], [6.4, 6], [-6.4, -1.4], [6.4, -1.4], [-6.4, -9], [6.4, -9]], TOP = 5;
    // A pole has a job until the last piñata of its row is down. So has the beam.
    const hung: Record<number, Prop[]> = { 6: [], [-1.4]: [], [-9]: [] };
    for (const [x, z] of poles) st.at(x, 0, z).breaks({ name: 'Festival Season', hp: 110, value: 12, bits: 6, until: hung[z] }, (p) => { p.art((s) => { s.cyl(['wood', '#8c5a36'], 0.075, 0.1, TOP + 0.2, { p: [0, TOP / 2, 0] }, 'y', 8); for (let i = 0; i < 7; i++) s.torus(['matte', FIESTA[i % 7]!], 0.098, 0.03, { p: [0, 0.5 + i * 0.62, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 8); s.sphere(['glow', '#ffd98a'], 0.17, { p: [0, TOP + 0.25, 0] }, 10); s.cyl(['ceramic', '#c4623a'], 0.36, 0.26, 0.42, { p: [0, 0.21, 0] }, 'y', 12); }); p.solidCyl(0.34, 0.42, 0, 0, 0, 'ceramic').solidCyl(0.1, TOP, 0, 0, 0, 'wood'); });
    const kinds: (readonly [PropId, number])[] = [['pinata_star', 0], ['pinata_burro', 0], ['pinata_cactus', 0], ['pinata_star', 1], ['pinata_burro', 1], ['pinata_star', 2], ['pinata_cactus', 0]];
    [[6, 6], [-1.4, 6], [-9, 7]].forEach(([z, n], r) => {
      f.breaks({ name: 'High Bar', hp: 65, value: 6, bits: 3, until: hung[z!], tied: [[-6.4, TOP - 0.08, z!], [6.4, TOP - 0.08, z!]] }, (f) => f.art((s) => { for (const e of [-1, 0, 1]) s.cyl(['wood', '#8c5a36'], 0.06, 0.06, 4.3, { p: [e * 4.3, TOP - 0.08, z!] }, 'x', 7); }));
      for (let i = 0; i < n!; i++) { const x = -5.1 + (10.2 * i) / (n! - 1), k = kinds[(i * 2 + r * 3) % 7]!; if (r === 1 && Math.abs(x) < 1.5) continue; hung[z!]!.push(f.put(k[0], x, TOP - 0.12, z!, { v: k[1], ry: st.r(-0.7, 0.7) })); }
      garland(st, [-6.4, TOP + 0.1, z! + 0.15], [6.4, TOP + 0.1, z! + 0.15], 0.34, FIESTA.slice(r).concat(FIESTA), 18, true);
    });
    for (const [a, c] of [[[-14.9, 6.2, 12], [-6.4, TOP, 6]], [[14.9, 6.2, 12], [6.4, TOP, 6]], [[-14.9, 6.4, -2], [-6.4, TOP, -1.4]], [[14.9, 6.4, -2], [6.4, TOP, -1.4]], [[-6.4, TOP, 6], [6.4, TOP, -1.4]], [[6.4, TOP, 6], [-6.4, TOP, -1.4]], [[-6.4, TOP, -1.4], [6.4, TOP, -9]], [[6.4, TOP, -1.4], [-6.4, TOP, -9]], [[-6.4, TOP, -9], [-7, 6.5, -23.8]], [[6.4, TOP, -9], [7, 6.5, -23.8]]] as const) garland(st, [...a] as P3, [...c] as P3, 0.7, BULBS, 13, false);
    for (const [a, c] of [[[-14.8, 5.6, -8], [-6.4, TOP, -9]], [[14.8, 5.6, -8], [6.4, TOP, -9]], [[-14.8, 5.6, 5], [-6.4, TOP, 6]], [[14.8, 5.6, 5], [6.4, TOP, 6]]] as const) garland(st, [...a] as P3, [...c] as P3, 0.5, FIESTA, 12, true);

    // ── centrepiece ──
    const m = st.at(0, 0, -4.6), giantHangs = getProp('pinata_giant').hang !== undefined;
    m.art((s) => { for (const [r, h, c] of [[2.5, 0.18, '#d9683f'], [2.1, 0.36, '#2fb8a4'], [1.7, 0.54, '#ffc24a']] as const) { s.cyl(['ceramic', c], r, r, 0.18, { p: [0, h - 0.09, 0] }, 'y', 8); } });
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283; m.breaks({ name: 'Party Hat, Unattended', mat: 'paper', hp: 10, value: 3, bits: 1, soft: true, bursts: [['confetti', 14]] }, (m) => m.art((s) => s.cone(['matte', FIESTA[i % 7]!], 0.13, 0.34, { p: [Math.cos(a) * 1.95, 0.53, Math.sin(a) * 1.95] }, 'y', 8))); }
    m.solidCyl(2.4, 0.18, 0, 0, 0, 'ceramic').solidCyl(2, 0.18, 0, 0.18, 0, 'ceramic').solidCyl(1.6, 0.18, 0, 0.36, 0, 'ceramic');
    if (giantHangs) { m.put('pinata_frame', 0, 0, 0); m.put('pinata_giant', 0, 6.2, 0, { ry: 0.5 }); } else m.put('pinata_giant', 0, 0.54, 0, { ry: deg(38) });

    // ── stalls ──
    const stalls = [[-9.6, 4.4, 74], [-9.9, -2.4, 86], [-9.6, -9.4, 98], [9.6, 4.4, -74], [9.9, -2.4, -86], [9.6, -9.4, -98]] as const; // colours and names: STALLS in props/landmarks.ts, same order as the goods
    const goods: (readonly (readonly [PropId, number?])[])[] = [[['candy_jar', 0], ['candy_jar', 1], ['jar', 0], ['candy_jar', 0]], [['watermelon'], ['jug_glass'], ['pumpkin'], ['jar', 1]], [['vase_small', 0], ['teapot', 0], ['vase_small', 1], ['plate', 1], ['lucky_cat'], ['vase_small', 2]], [['bottle_beer', 0], ['can', 0], ['can', 1], ['bottle_beer', 1], ['can', 2]], [['bottle_wine', 0], ['jug_glass'], ['bottle_beer', 0], ['bottle_wine', 1], ['bottle_beer', 1]], [['lava_lamp', 0], ['vase_small', 1], ['lucky_cat', 0], ['garden_gnome', 0]]];
    for (const [i, [x, z, r]] of stalls.entries()) {
      const s = st.at(x, 0, z, deg(r)); s.put('stall_counter', 0, 0, 0); s.put('stall_awning', 0, 0, 0, { v: i }); s.fill(goods[i]!, 3.5, 0.9, 0.12, { max: 11, clear: 0.6, depth: 0.7, pad: 0.1 });
      if (i === 1) { s.put('fruit_crate', -1.2, 0, 1.15); s.put('fruit_crate', -0.4, 0, 1.2, { v: 1 }); s.put('fruit_crate', 0.5, 0, 1.15); s.put('watermelon', 1.4, 0, 1.2); }
      if (i === 0) { s.put('gumball_machine', -1.55, 0, 1.15); s.put('gumball_machine', 1.55, 0, 1.15, { v: 1 }); } if (i === 3) { s.put('popcorn_machine', -1.3, 0, 1.3); s.put('gumball_machine', 1.5, 0, 1.15); } if (i === 5) s.put('cardboard_box', 1.2, 0, 1.2); if (i === 4) { s.put('crate_wood', -1.4, 0, 1.25); s.put('crate_wood', 1.3, 0, 1.25); s.put('jug_glass', 1.3, 0.606, 1.25); }
    }
    // ── tables near the front: easy sweets for small guns ──
    for (const sd of [-1, 1]) { const t = st.at(sd * 4, 0, 6.2, sd * -0.3); t.put('table', 0, 0, 0, { v: sd > 0 ? 1 : 0 }); t.put('candy_jar', -0.45, 0.753, 0.05, { v: 0 }); t.put('candy_jar', 0.45, 0.753, 0.05, { v: 1 }); t.put('bottle_beer', -0.15, 0.753, 0.2); t.put('bottle_beer', 0.12, 0.753, 0.2, { v: 1 }); t.put('plate', 0, 0.753, -0.1); }

    const jars = 0.95; f.put('plank_rail', 0, 0, 3.6);
    f.row([['vase_small', 0], ['candy_jar', 0], ['bottle_beer', 2], ['vase_small', 1], ['jar', 1], ['candy_jar', 0], ['can', 3], ['vase_small', 2], ['bottle_beer', 1], ['candy_jar', 0], ['vase_small', 4]], 11, -2.35, 2.35, jars, 3.6, { jit: 0.03, spin: 0.6 });

    // ── bandstand ──
    const g = st.at(0, 0, -17.2);
    g.art((s) => {
      s.box(['wood', '#b5793f'], 9, 0.5, 4.6, { p: [0, 0.25, 0] }); for (let i = 0; i < 18; i++) s.box(['matte', FIESTA[i % 7]!], 0.5, 0.42, 0.04, { p: [-4.25 + i * 0.5, 0.25, 2.31] }); s.box(['wood', '#8c5a36'], 9.1, 0.06, 4.7, { p: [0, 0.48, 0] }); s.box(['wood', '#8c5a36'], 2, 0.25, 0.5, { p: [0, 0.125, 2.6] });
      for (const x of [-4.2, 4.2]) for (const z of [-2, 2]) s.cyl(['wood', '#fff0dc'], 0.08, 0.08, 3.5, { p: [x, 2.2, z] }, 'y', 8); for (let i = 0; i < 18; i++) s.box(['matte', i % 2 ? '#fff3e0' : '#ff3d7f'], 9.6 / 18, 0.06, 5, { p: [-4.8 + (i + 0.5) * (9.6 / 18), 4.05, 0], r: [0.06, 0, 0] });
    });
    g.breaks({ name: 'Fiesta, Actual Size', hp: 40, value: 12, bits: 1, bursts: [['confetti', 30]] }, (g) => { g.sign('¡ FIESTA GRANDE !', 5.6, 0.85, 0, 4.75, 2.3, { dull: true, bg: '#2a1140', fg: '#ffd84a', border: '#ff3d7f' }, true); });
    g.solid(9.1, 0.51, 4.7, 0, 0, 0, 'wood').solid(2, 0.25, 0.5, 0, 0, 2.6, 'wood'); for (const x of [-4.2, 4.2]) for (const z of [-2, 2]) g.solid(0.16, 3.5, 0.16, x, 0.5, z, 'wood');
    g.put('jukebox', -2.7, 0.51, -0.5, { ry: 0.25 }); g.put('piano', 2.5, 0.51, -0.5, { ry: -0.25 }); g.put('table', 0, 0.51, 0.3, { v: 0 }); g.put('wedding_cake', 0, 1.263, 0.3); g.put('disco_ball', 0, 3.95, 0.4);
    for (const x of [-3.7, -1.5, 1.2, 3.8]) g.put('balloon', x, 0.51, 1.7, { v: Math.round(Math.abs(x)) }); for (const sd of [-1, 1]) { f.put('tube_guy', sd * 6.6, 0, -14, { v: sd > 0 ? 1 : 0, ry: sd * -0.3 }); f.put('tube_guy', sd * 7.4, 0, 7.4, { v: sd > 0 ? 0 : 1, ry: sd * -0.4 }); }
    // ── the corner nobody is worried about ──
    const w = st.at(10.6, 0, -18.4, deg(-34)); w.row([['firework_crate']], 2, -0.62, 0.62, 0, 0); w.grid('firework_box', 3, 1, 0.8, 0.6, 0.1, 0, 1.4, { vs: [0, 1], spin: 0.5 }); w.put('firework_box', 0.1, 0, 2.3, { ry: 0.4 }); w.put('fireworks_sign', -2.2, 0, 0); w.put('firework_rocket', -1.6, 0, 0.7); w.put('firework_rocket', -1.2, 0, 1);
    const w2 = st.at(-10.8, 0, -18.4, deg(34)); for (const [x, y, v] of [[-0.53, 0, 0], [0, 0, 1], [0.53, 0, 2], [-0.27, 0.284, 1], [0.27, 0.284, 0]] as const) w2.put('fruit_crate', x, y, 0, { v }); w2.put('watermelon', -1.6, 0, 0.8); w2.put('pumpkin', -1, 0, 1.2); w2.put('pinata_burro', 1.8, 3.2, 0.2); w2.put('pinata_post', 2.6, 0, 0.2);
    for (const [x, z, v] of [[-7.8, 1, 0], [-7.6, 1.5, 1], [7.8, 1, 2], [7.7, 1.6, 0], [-3, -10.8, 1], [3, -10.8, 2]] as const) f.put('balloon', x, 0, z, { v });

    b.lamp([0, 4.4, 5.5], 0xffb45c, 26, 16); b.lamp([-8, 3.2, -4], 0xff9a5c, 18, 13); b.lamp([8, 3.2, -4], 0xffa86c, 18, 13); b.lamp([0, 2.7, -14.2], 0xff8ac8, 16, 13);
    st.outer(500, '#8a5a50');
    st.ground(46, '#b87f66', 'concrete', (g2, px, mm, rng) => {
      // Hand-laid setts in fanned rows around the centrepiece.
      const cx = px / 2, cz = px / 2 - 4.6 * mm; g2.fillStyle = '#5f4040'; g2.fillRect(0, 0, px, px);
      for (let r = 2.6; r < 34; r += 0.42) { const n = Math.floor((r * 6.283) / 0.46), off = rng(); for (let i = 0; i < n; i++) { const a = ((i + off) / n) * 6.283, l = 58 + rng() * 14 + (Math.floor(r / 2.1) % 2 ? 0 : 7); g2.save(); g2.translate(cx + Math.cos(a) * r * mm, cz + Math.sin(a) * r * mm); g2.rotate(a); g2.fillStyle = `hsl(${12 + rng() * 14} ${20 + rng() * 12}% ${l - 14}%)`; g2.beginPath(); g2.roundRect(-0.185 * mm, -0.2 * mm, 0.37 * mm, 0.4 * mm, 0.07 * mm); g2.fill(); g2.restore(); } }
      speckle(g2, px, mm, rng, FIESTA, 900, 0.02, 0.05, 0.9);
    });
    st.finish();
  },
};
