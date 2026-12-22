import type * as THREE from 'three';
import type { Prop, PropDef, WorldApi } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { boom, brag, char, doom, every, puff, sc, smoulder, thrust, ticking, toLocal, toss, v3, world, wrapSign } from './kit';

const dark: Surf = ['gunmetal', '#2d2f33'], brass: Surf = ['gold', '#d9a441'], steel: Surf = ['steel', '#a9afb6'];

// ── drums ──
function drum(body: string, band: string) {
  const s = sc(), P: Surf = ['paint', body];
  s.lathe(P, [[0, 0.02], [0.27, 0.02], [0.29, 0], [0.292, 0.03], [0.282, 0.05], [0.282, 0.27], [0.296, 0.29], [0.296, 0.31], [0.282, 0.33], [0.282, 0.56], [0.296, 0.58], [0.296, 0.6], [0.282, 0.62], [0.282, 0.83], [0.294, 0.85], [0.292, 0.88], [0.27, 0.87], [0.262, 0.85]], undefined, 22);
  s.lathe(['paint', band], [[0.2835, 0.335], [0.2835, 0.555]], undefined, 22);
  return s;
}
const lid = (body: string) => () => sc().cyl(['paint', body], 0.27, 0.27, 0.025, { p: [0, 0.862, 0] }, 'y', 22).torus(['paint', body], 0.272, 0.014, { p: [0, 0.868, 0], r: [Math.PI / 2, 0, 0] })
  .cyl(steel, 0.036, 0.036, 0.022, { p: [0.14, 0.885, 0.05] }, 'y', 10).cyl(steel, 0.02, 0.02, 0.02, { p: [-0.15, 0.885, -0.06] }, 'y', 8).build();
const flame = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#ffc21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#17120f'; for (let i = -1; i < 9; i++) for (const y of [0, h - h * 0.13]) { g.beginPath(); g.moveTo(i * 70, y + h * 0.13); g.lineTo(i * 70 + 35, y + h * 0.13); g.lineTo(i * 70 + 65, y); g.lineTo(i * 70 + 30, y); g.fill(); }
  const c = w / 2; g.fillStyle = '#d6210f'; g.beginPath(); g.moveTo(c, h * 0.17); g.bezierCurveTo(c + 80, h * 0.42, c + 95, h * 0.84, c, h * 0.85); g.bezierCurveTo(c - 95, h * 0.84, c - 70, h * 0.5, c - 32, h * 0.42); g.bezierCurveTo(c - 26, h * 0.52, c - 6, h * 0.4, c, h * 0.17); g.fill();
  g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(c + 4, h * 0.5); g.bezierCurveTo(c + 48, h * 0.66, c + 40, h * 0.82, c, h * 0.82); g.bezierCurveTo(c - 44, h * 0.82, c - 30, h * 0.64, c + 4, h * 0.5); g.fill();
};
const trefoil = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#17170f'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8ff2a'; const c = w / 2, m = h / 2, R = h * 0.42;
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3; g.beginPath(); g.arc(c, m, R, a - 0.52, a + 0.52); g.arc(c, m, R * 0.34, a + 0.52, a - 0.52, true); g.fill(); }
  g.beginPath(); g.arc(c, m, R * 0.2, 0, 7); g.fill(); g.font = `900 ${h * 0.2}px Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DO NOT', w * 0.17, m - h * 0.12); g.fillText('SIP', w * 0.17, m + h * 0.13); g.fillText('SERIOUSLY', w * 0.83, m);
};
const split = (body: string) => () => {
  const s = sc(); for (const a of [0, 2.1, 4.2]) for (let i = 0; i < 4; i++) { const t = a + i * 0.42, k = 0.28 + i * 0.05; s.box(['paint', body], 0.14, 0.78 - i * 0.13, 0.012, { p: [Math.sin(t) * k, 0.4 - i * 0.05, Math.cos(t) * k], r: [0.12 * i, t, 0] }); }
  return s.cyl(dark, 0.27, 0.28, 0.05, { p: [0, 0.03, 0] }).build();
};
function drumDef(o: Pick<PropDef, 'id' | 'name' | 'value' | 'explosive' | 'burns'> & { body: string; band: string; toxic?: boolean }): PropDef {
  const { body, band, toxic, ...d } = o;
  return {
    ...d, hp: 60, material: 'metal', mass: 45, instanced: true, sound: 'break_metal', shatter: { colors: [parseInt(body.slice(1), 16), 0x2d2f33], count: 9 },
    colliders: [{ k: 'cyl', r: 0.29, h: 0.88, p: [0, 0.44, 0] }],
    model: () => {
      const s = drum(body, band); s.add(lid(body)());
      for (const ry of [0, Math.PI]) s.add(wrapSign('', 0.2845, 0.215, 2.3, 0.445, { draw: toxic ? trefoil : flame, key: `drum-${d.id}` }, ry));
      if (toxic) { // it is already leaking, of course
        const g: Surf = ['glow', '#9dff1e']; s.cyl(g, 0.1, 0.13, 0.012, { p: [-0.12, 0.885, 0.1] }, 'y', 12);
        for (const [a, l] of [[-0.6, 0.3], [-0.35, 0.16], [-0.85, 0.12], [-0.1, 0.2]] as const) s.capsule(g, 0.018, l, { p: [Math.sin(a) * 0.29, 0.86 - l / 2, Math.cos(a) * 0.29] }).sphere(g, 0.028, { p: [Math.sin(a) * 0.292, 0.85 - l, Math.cos(a) * 0.292] }, 8);
      }
      return s.build();
    },
    onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) { const n = h.normal; toxic ? w.fx.burst(h.point, 'soda', 8, 0.8, n) : w.fx.jet(h.point, n, 'gas', 0.7); } },
    onDestroy(p, _h, w) {
      toss(p, w, `lid-${d.id}`, lid(body), { up: 13, out: 1.5, spin: 16, trail: toxic ? 'smoke' : 'fire', life: 6, mass: 3 });
      toss(p, w, `split-${d.id}`, split(body), { up: 5, out: 3, burnt: true, burning: !toxic && Math.random() < 0.4, life: 7, mass: 12 });
      if (toxic) { const c = p.center.clone(); for (let i = 0; i < 7; i++) w.after(0.15 + i * 0.16, () => w.fx.smoke(c.clone().add(v3(rand(-1.4, 1.4), rand(0.6), rand(-1.4, 1.4))), v3(rand(-0.4, 0.4), 0.7, rand(-0.4, 0.4)), 1.5, 0x8ee02a, 2.6)); }
    },
  };
}
const barrelFuel = drumDef({ id: 'barrel_fuel', name: 'Barrel, Obviously Explosive', value: 60, burns: true, body: '#e3230f', band: '#ffc21a', explosive: { style: 'fuel', radius: 5, damage: 120, force: 10 } });
const barrelToxic = drumDef({ id: 'barrel_toxic', name: 'Secret Ingredient', value: 75, body: '#6fc21c', band: '#17170f', toxic: true, explosive: { style: 'toxic', radius: 5, damage: 110, force: 9 } });

// ── jerry can ──
const CANS = ['#d3230f', '#4d6b2b', '#f0a30f'];
const canModel = (v: number) => {
  const c: Surf = ['paint', CANS[v]!], s = sc().rbox(c, 0.34, 0.4, 0.16, 0.035, { p: [0, 0.205, 0] });
  for (const z of [0.082, -0.082]) for (const r of [0.86, -0.86]) s.box(c, 0.035, 0.36, 0.014, { p: [0, 0.2, z], r: [0, 0, r] });
  s.box(c, 0.34, 0.012, 0.172, { p: [0, 0.2, 0] });
  for (const z of [-0.05, 0, 0.05]) s.pipe(c, [[-0.13, 0.4, z], [-0.11, 0.455, z], [0.03, 0.46, z], [0.05, 0.4, z]], 0.012, 10, 6);
  return s.cyl(['steel', '#8d9298'], 0.032, 0.036, 0.06, { p: [0.12, 0.43, 0], r: [0, 0, -0.5] }, 'y', 12).cyl(['paint', '#ffd21a'], 0.036, 0.036, 0.022, { p: [0.14, 0.463, 0], r: [0, 0, -0.5] }, 'y', 12).build();
};
const jerry: PropDef = {
  id: 'jerry_can', name: 'Jerry Can', value: 35, hp: 25, material: 'metal', mass: 12, instanced: true, burns: true, variants: 3,
  model: canModel, colliders: [{ k: 'box', half: [0.17, 0.215, 0.085], p: [0, 0.215, 0] }],
  explosive: { style: 'fuel', radius: 3.4, damage: 90, force: 7 }, shatter: { colors: [0xd3230f, 0x333333], count: 7 },
  onDestroy(p, _h, w) { toss(p, w, `can-${p.variant}`, () => canModel(p.variant), { up: 9, out: 3, burnt: true, trail: 'fire', life: 5, mass: 4 }); },
};

// ── propane bottle: one hole turns it into a very bad firework ──
const TANKS = ['#f4f5f2', '#2f7fe0', '#f28a1c'];
const tankModel = (v: number) => {
  const c: Surf = ['paint', TANKS[v]!], s = sc();
  s.lathe(c, [[0, 0.05], [0.1, 0.055], [0.145, 0.09], [0.155, 0.13], [0.155, 0.38], [0.145, 0.42], [0.1, 0.46], [0.05, 0.478], [0, 0.48]], undefined, 20);
  s.tube(c, 0.115, 0.105, 0.06, { p: [0, 0.03, 0] }, 'y', 18).lathe(['paint', v ? '#ffffff' : '#ff6a13'], [[0.1565, 0.185], [0.1565, 0.33]], undefined, 20);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.5; s.box(c, 0.1, 0.12, 0.012, { p: [Math.sin(a) * 0.1, 0.5, Math.cos(a) * 0.1], r: [0, a, 0] }); }
  s.torus(c, 0.105, 0.013, { p: [0, 0.565, 0], r: [Math.PI / 2, 0, 0] });
  s.cyl(brass, 0.02, 0.026, 0.06, { p: [0, 0.505, 0] }, 'y', 10).cyl(brass, 0.013, 0.013, 0.06, { p: [0, 0.515, 0.03] }, 'z', 8).cyl(['polymer', '#e0261b'], 0.032, 0.032, 0.014, { p: [0, 0.545, 0] }, 'y', 8);
  s.add(wrapSign('PROPANE', 0.1575, 0.12, 1.9, 0.258, { bg: v ? '#fff' : '#ff6a13', fg: v ? '#d3230f' : '#fff' })).add(wrapSign('NO SMOKING\nNO SHOOTING', 0.1575, 0.12, 1.7, 0.258, { bg: v ? '#fff' : '#ff6a13', fg: '#1a1512' }, Math.PI));
  return s.build();
};
function lightFuse(p: Prop, at: THREE.Vector3 | null, w: WorldApi) {
  const ex = at ? toLocal(p, at).setY(0).normalize() : v3(rand(-1, 1), 0, rand(-1, 1)).normalize(); ex.y = rand(-0.9, 0.2); ex.normalize();
  p.state.doom = rand(1.6, 2.4); p.state.ex = ex; p.state.hole = ex.clone().multiplyScalar(0.16).setY(0.3); p.state.wob = rand(-0.05, 0.05);
  w.audio.play('hiss', { pos: p.center, pitch: 1.2 });
}
const propane: PropDef = {
  id: 'propane_tank', name: 'Propane (Airborne)', value: 80, hp: 45, material: 'metal', mass: 16, instanced: true, variants: 3, model: tankModel,
  colliders: [{ k: 'cyl', r: 0.155, h: 0.56, p: [0, 0.28, 0] }],
  explosive: { style: 'propane', radius: 6, damage: 160, force: 11 }, shatter: { colors: [0xf4f5f2, 0xff6a13], count: 10 },
  onHit(p, h, w) {
    if (p.state.doom !== undefined) return h.source === 'impact' || h.source === 'fire';
    if (h.source === 'script' || h.source === 'impact') return;
    if (h.damage < p.hp || (h.source === 'bullet' && h.damage < 70)) { if (h.source !== 'blast' || h.damage > 12) lightFuse(p, h.source === 'bullet' ? h.point : null, w); return true; }
  },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return;
    const e = thrust(p, dt, w, p.state.ex, 34, 9, p.state.wob);
    if (every(p, 'puffT', 0.035, dt)) { const at = world(p, p.state.hole.x, p.state.hole.y, p.state.hole.z); w.fx.flame(at, v3(e.x * 7, e.y * 7, e.z * 7), 0.42); }
    if (every(p, 'hissT', 0.45, dt)) w.audio.play('hiss', { pos: p.center, gain: 0.8, pitch: rand(1.1, 1.7) });
  },
  onDestroy(p, h, w) {
    if (p.state.doom > 0 && h.source === 'bullet' && p.pos.y > 1.2) brag(w, p.center, 'SKEET', 150);
    toss(p, w, 'tank-ring', () => sc().tube(['paint', '#f4f5f2'], 0.15, 0.13, 0.2, { p: [0, 0.4, 0] }, 'y', 14).torus(['paint', '#f4f5f2'], 0.105, 0.013, { p: [0, 0.55, 0], r: [1.57, 0, 0] }).build(), { up: 9, out: 5, burnt: true, trail: 'fire', life: 5 });
  },
};

// ── the 500 gallon one ──
const pigModel = () => {
  const s = sc(), W: Surf = ['paint', '#f3f1ea'], c: Surf = ['matte', '#a8a49a'];
  s.capsule(W, 0.62, 2.7, { p: [0, 1.02, 0] }, 'x');
  for (const x of [-0.95, 0.95]) s.box(c, 0.34, 0.42, 1.15, { p: [x, 0.21, 0] }).box(c, 0.5, 0.1, 1.3, { p: [x, 0.05, 0] }).cyl(['paint', '#d3230f'], 0.628, 0.628, 0.13, { p: [x, 1.02, 0] }, 'x', 28);
  s.cyl(['paint', '#d3230f'], 0.17, 0.19, 0.2, { p: [0, 1.68, 0] }).sphere(['paint', '#d3230f'], 0.17, { p: [0, 1.77, 0], s: [1, 0.5, 1] });
  s.pipe(brass, [[0.18, 1.66, 0], [0.45, 1.76, 0], [0.55, 1.6, 0.2], [0.58, 1.1, 0.66], [0.58, 0.4, 0.7], [0.58, 0.04, 0.7]], 0.022, 26, 7);
  s.cyl(steel, 0.09, 0.09, 0.04, { p: [-0.5, 1.7, 0] }).cyl(['ceramic', '#fafafa'], 0.1, 0.1, 0.05, { p: [0.58, 1.02, 0.72] }, 'z', 16).torus(['paint', '#d3230f'], 0.1, 0.013, { p: [0.58, 1.02, 0.745] });
  s.box(['paint', '#d3230f'], 0.012, 0.075, 0.01, { p: [0.6, 1.04, 0.75], r: [0, 0, -0.7] });
  for (const x of [-0.6, 0.6]) s.torus(steel, 0.07, 0.014, { p: [x, 1.66, 0] });
  const lab = { bg: 'transparent', fg: '#c81d0d' };
  s.sign('PROPANE', 1.35, 0.42, lab, { p: [-0.14, 1.06, 0.635] }).sign('BIG PROPANE', 1.6, 0.42, lab, { p: [0, 1.06, -0.635], r: [0, Math.PI, 0] });
  return s.build();
};
const endCap = () => { const s = sc(); s.sphere(['paint', '#f3f1ea'], 0.62, { p: [1.35, 1.02, 0], s: [1, 1, 1] }, 18).cyl(dark, 0.6, 0.5, 0.35, { p: [1.2, 1.02, 0] }, 'x', 18); return s.build(); };
const propaneBig: PropDef = {
  id: 'propane_big', name: '500 Gallons Of Regret', value: 900, hp: 160, material: 'metal', mass: 900, burns: true,
  model: pigModel, colliders: [{ k: 'cyl', r: 0.62, h: 3.9, p: [0, 1.02, 0], axis: 'x' }, { k: 'box', half: [1.2, 0.2, 0.6], p: [0, 0.2, 0] }],
  explosive: { style: 'propane', radius: 14, damage: 650, force: 20 },
  onHit(p, h, w) {
    if (h.source === 'bullet' && p.state.doom === undefined && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 5) w.fx.jet(h.point, h.normal, 'gas', 2.5);
    if (p.state.doom !== undefined) { if (h.source === 'bullet') p.state.doom -= 0.15; return true; }
    if (doom(p, h, h.source === 'blast' ? 1.1 : 2.6)) { p.state.jet = h.source === 'bullet' ? toLocal(p, h.point) : v3(0, 1.75, 0); w.audio.play('hiss', { pos: p.center, gain: 1.3, pitch: 0.7 }); return true; }
  },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return;
    const k = 1 - p.state.doom / p.state.doomLen, j = p.state.jet as THREE.Vector3;
    if (every(p, 'a', 0.04, dt)) { const at = world(p, j.x, j.y, j.z), d = at.clone().sub(p.center).setX(0).normalize(); w.fx.flame(at, d.multiplyScalar(8 + k * 6).add(v3(rand(-1, 1), 2, rand(-1, 1))), 0.5 + k * 0.7); }
    if (every(p, 'b', 0.3, dt)) { w.audio.play('hiss', { pos: p.center, gain: 1 + k * 0.5, pitch: 0.7 + k * 1.1 }); w.shake(0.06 + k * 0.12); w.push(p, v3(rand(-1, 1), rand(0.6, 1.6), rand(-1, 1)).multiplyScalar(p.def.mass * k)); }
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone();
    toss(p, w, 'pig-cap', endCap, { up: 9, out: 13, burnt: true, burning: true, trail: 'fire', spin: 9, mass: 60 });
    toss(p, w, 'pig-cap2', () => char(endCap().rotateY(Math.PI)), { up: 14, out: 9, burnt: true, trail: 'fire', spin: 9, mass: 60 });
    toss(p, w, 'pig-dome', () => sc().cyl(['paint', '#d3230f'], 0.17, 0.19, 0.2, { p: [0, 1.68, 0] }).sphere(['paint', '#d3230f'], 0.17, { p: [0, 1.77, 0], s: [1, 0.5, 1] }).build(), { up: 21, out: 2, trail: 'fire' });
    w.after(0.18, () => boom(w, c.clone().add(v3(0, 1.5, 0)), 5, 60, 6, 'fuel')); smoulder(w, c, 4, 1.6);
  },
};

// ── extinguisher ──
const extModel = () => {
  const s = sc(), r: Surf = ['paint', '#e3170c'];
  s.lathe(r, [[0, 0], [0.078, 0], [0.085, 0.015], [0.085, 0.36], [0.075, 0.4], [0.035, 0.43], [0.028, 0.45]], undefined, 18).cyl(brass, 0.026, 0.03, 0.035, { p: [0, 0.46, 0] }, 'y', 10);
  s.box(dark, 0.024, 0.016, 0.15, { p: [0, 0.485, 0.03] }).box(dark, 0.024, 0.014, 0.15, { p: [0, 0.525, 0.035], r: [-0.22, 0, 0] }).cyl(['ceramic', '#fff'], 0.022, 0.022, 0.014, { p: [0.03, 0.465, 0] }, 'x', 10);
  s.pipe(['rubber', '#1c1c1f'], [[0, 0.46, -0.03], [0, 0.47, -0.11], [0.03, 0.36, -0.13], [0.05, 0.16, -0.11]], 0.012, 16, 6).cone(['polymer', '#18181a'], 0.035, 0.12, { p: [0.052, 0.12, -0.11] }, 'y', 12).torus(['polymer', '#ffd21a'], 0.018, 0.004, { p: [-0.03, 0.5, 0.02], r: [0, 1.57, 0] });
  return s.add(wrapSign('FOAM\nPARTY', 0.087, 0.17, 2, 0.21, { bg: '#fff', fg: '#e3170c' })).build();
};
const extinguisher: PropDef = {
  id: 'fire_extinguisher', name: 'Fire Extinguisher', value: 45, hp: 30, material: 'metal', mass: 7, instanced: true, model: extModel,
  colliders: [{ k: 'cyl', r: 0.09, h: 0.54, p: [0, 0.27, 0] }], bursts: [['foam', 40], ['steam', 10]], shatter: { colors: [0xe3170c, 0x222222], count: 6 }, sound: 'pop',
  onHit(p, h, w) {
    if (p.state.doom !== undefined) return h.source !== 'script';
    if (h.source === 'script' || h.source === 'impact') return;
    p.state.doom = rand(2.2, 3); p.state.ex = v3(rand(-0.4, 0.4), 1, rand(-0.5, 0.1)).normalize(); p.state.wob = rand(0.02, 0.05) * (Math.random() < 0.5 ? -1 : 1); w.audio.play('hiss', { pos: p.center, pitch: 1.5 }); return true;
  },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return;
    const e = thrust(p, dt, w, p.state.ex, 26, 12, p.state.wob);
    if (every(p, 'a', 0.045, dt)) { const at = world(p, 0, 0.48, 0), d = v3(e.x, e.y, e.z); w.fx.burst(at, 'foam', 3, 1.3, d); w.fx.smoke(at, d.multiplyScalar(5), 0.3, 0xffffff, 0.9); }
    if (every(p, 'b', 0.45, dt)) w.audio.play('hiss', { pos: p.center, gain: 0.7, pitch: rand(1.3, 1.9) });
  },
  onDestroy(p, _h, w) { puff(w, p.center, 0.9, 'water'); toss(p, w, 'ext', extModel, { up: 6, out: 3, life: 5 }); },
};

export const BARRELS: PropDef[] = [barrelFuel, barrelToxic, jerry, propane, propaneBig, extinguisher];
