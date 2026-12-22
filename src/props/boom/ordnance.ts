import type * as THREE from 'three';
import type { Prop, PropDef } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { compact } from './compact';
import { boom, brag, doom, every, lob, popcorn, puff, sc, smoulder, strut, ticking, toss, v3, wheel, world } from './kit';

const olive: Surf = ['paint', '#66803a'], olive2: Surf = ['paint', '#4a5e2a'], dark: Surf = ['gunmetal', '#2b2d31'], black: Surf = ['matte', '#121214'], brass: Surf = ['gold', '#d9a441'], red: Surf = ['paint', '#e3230f'], yellow: Surf = ['paint', '#ffc414'], white: Surf = ['paint', '#f4f2ea'], steel: Surf = ['steel', '#a9afb6'];

// ───────────────────────── missile ─────────────────────────
/** Points +Z, centred on origin. */
function missileBody(s: Sculpt, len: number, r: number, p: readonly [number, number, number], fins = true, tip: Surf = red) {
  const [x, y, z] = p, h = len / 2;
  s.lathe(white, [[0, 0], [r * 0.7, 0], [r, r * 0.6], [r, len * 0.72], [r * 0.98, len * 0.76], [0.001, len * 0.76]], { p: [x, y, z - h], r: [Math.PI / 2, 0, 0] }, 18);
  s.lathe(tip, [[r, 0], [r * 0.93, len * 0.07], [r * 0.7, len * 0.15], [r * 0.35, len * 0.215], [0, len * 0.24]], { p: [x, y, z - h + len * 0.76], r: [Math.PI / 2, 0, 0] }, 18);
  for (const k of [0.3, 0.62]) s.cyl(k < 0.5 ? yellow : dark, r * 1.02, r * 1.02, len * 0.03, { p: [x, y, z - h + len * k] }, 'z', 18);
  s.cyl(black, r * 0.55, r * 0.68, 0.05, { p: [x, y, z - h - 0.02] }, 'z', 12);
  if (fins) for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.785, ca = Math.cos(a), sa = Math.sin(a); s.box(red, r * 1.7, 0.02, len * 0.13, { p: [x + ca * r * 1.6, y + sa * r * 1.6, z - h + len * 0.075], r: [0, 0, a] }).box(dark, r * 0.9, 0.018, len * 0.06, { p: [x + ca * r * 1.3, y + sa * r * 1.3, z + len * 0.12], r: [0, 0, a] }); }
}
const MY = 0.92;
const cradle = (s: Sculpt) => {
  for (const z of [-0.75, 0.75]) { for (const k of [1, -1]) strut(s, yellow, [k * 0.42, 0.24, z], [k * 0.12, 0.72, z], 0.06); s.box(yellow, 0.95, 0.07, 0.1, { p: [0, 0.24, z] }).box(['rubber', '#222'], 0.34, 0.06, 0.12, { p: [0, 0.72, z] }); for (const k of [1, -1]) wheel(s, k * 0.5, 0.17, z, 0.17, 0.09, k, yellow, 3); }
  return s.box(yellow, 0.1, 0.08, 1.6, { p: [0, 0.24, 0] }).pipe(dark, [[0, 0.24, 0.8], [0, 0.3, 1.2], [0, 0.6, 1.45]], 0.025, 8, 6).box(dark, 0.3, 0.04, 0.04, { p: [0, 0.62, 1.46] });
};
const missile: PropDef = {
  id: 'missile', name: 'Missile (Unsupervised)', value: 400, hp: 70, material: 'metal', mass: 180,
  model: () => { const s = cradle(sc()), m = sc('missile'); missileBody(m, 3, 0.19, [0, MY, 0]); m.sign('OOPSIE', 0.8, 0.22, { bg: 'transparent', fg: '#17120f' }, { p: [0.193, MY, 0.02], r: [0, Math.PI / 2, 0] }); return s.add(m.build()).build(); },
  colliders: [{ k: 'cyl', r: 0.2, h: 3, p: [0, MY, 0], axis: 'z' }, { k: 'box', half: [0.52, 0.2, 0.95], p: [0, 0.2, 0] }, { k: 'box', half: [0.14, 0.2, 0.8], p: [0, 0.6, 0] }],
  explosive: { style: 'he', radius: 8, damage: 600, force: 15 },
  onHit(p, h, w) {
    if (p.state.doom !== undefined) { if (p.state.doom < 1.25 && h.source === 'impact') { w.destroy(p, { source: 'chain' }); } return h.source !== 'bullet'; }
    if (doom(p, h, 2.4)) { w.audio.play('whoosh', { pos: p.center, gain: 1.2, pitch: 0.7 }); w.audio.play('hiss', { pos: p.center, gain: 1.2, pitch: 0.8 }); return true; }
  },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return;
    const f = v3(0, 0, 1).applyQuaternion(p.quat), run = p.state.doom < 1.8;
    if (!run) { w.shake(0.02); w.push(p, f.clone().multiplyScalar(4 * p.def.mass * dt), world(p, 0, 0.5, 0)); }
    else {
      if (!p.state.free) { // leaves without the trolley
        p.state.free = true; const lift = p.object;
        // the trolley's stand-in collider sits just under ours so the two never fight over the same space
        w.after(0.22, () => { if (!p.alive || !lift) return; for (const c of lift.children) if (c.name !== 'missile') c.visible = false; toss(p, w, 'cradle-live', () => cradle(sc()).build(), { vel: v3(rand(-1, 1), -1, rand(-1, 1)), spin: 1, life: 8, mass: 40, collider: { k: 'box', half: [0.45, 0.05, 0.8], p: [0, -0.07, 0] } }); });
        w.push(p, v3(0, p.def.mass * 3, 0), world(p, 0, 0.57, 0.06));
      }
      // Thrust through the centre of mass, plus a little lift ahead of it while the nose is low.
      w.push(p, f.clone().multiplyScalar(24 * p.def.mass * dt), world(p, rand(-0.03, 0.03), 0.57 + rand(-0.03, 0.03), 0)); w.push(p, v3(0, (f.y < 0.3 ? 11 : 6) * p.def.mass * dt, 0), world(p, 0, 0.57, f.y < 0.2 ? 0.05 : f.y > 0.34 ? -0.14 : 0));
    }
    if (every(p, 'a', 0.025, dt)) { const t = world(p, 0, MY, -1.6); w.fx.flame(t, f.clone().multiplyScalar(-10), run ? 0.55 : 0.35); w.fx.smoke(t, f.multiplyScalar(-4), 0.6, 0xd8d8d8, 1.4); }
    if (every(p, 'b', 0.4, dt)) w.audio.play('hiss', { pos: p.center, gain: 1, pitch: 0.6 });
  },
  onDestroy(p, _h, w) { if (!p.state.free) toss(p, w, 'cradle', () => cradle(sc()).build(), { up: 7, out: 4, burnt: true, life: 8, mass: 40 }); if (p.pos.y > 2) brag(w, p.center, 'UNGUIDED', 200); },
};

// ───────────────────────── missile rack ─────────────────────────
const TILT = -0.42, POD = 1.45, TUBES = [0, 1, 2, 3, 4, 5].map((i) => [((i % 3) - 1) * 0.5, (i > 2 ? 0.25 : -0.25)] as const);
const rackBase = (s: Sculpt) => {
  s.rbox(olive, 1.7, 0.26, 2.7, 0.04, { p: [0, 0.62, 0] }).cyl(olive2, 0.55, 0.62, 0.3, { p: [0, 0.88, 0] }, 'y', 20).cyl(dark, 0.4, 0.4, 0.2, { p: [0, 1.08, 0] }, 'y', 16);
  for (const k of [1, -1]) { for (const z of [-0.45, 0.45]) wheel(s, k * 0.92, 0.4, z, 0.4, 0.24, k, olive, 5); s.box(olive2, 0.34, 0.05, 1.9, { p: [k * 0.92, 0.86, 0] }); for (const z of [1.2, -1.2]) { s.box(yellow, 0.1, 0.12, 0.12, { p: [k * 0.9, 0.62, z] }).cyl(steel, 0.04, 0.04, 0.55, { p: [k * 1.0, 0.33, z] }, 'y', 8).cyl(dark, 0.16, 0.18, 0.05, { p: [k * 1.0, 0.03, z] }, 'y', 10); } }
  for (const x of [-0.2, 0.2]) strut(s, dark, [x, 0.6, -1.3], [0, 0.45, -2.1], 0.07); s.torus(dark, 0.08, 0.025, { p: [0, 0.45, -2.16], r: [1.57, 0, 0] });
  return s.rbox(dark, 0.5, 0.35, 0.4, 0.03, { p: [0.5, 0.93, -1.05] }).box(['glow', '#5dff9a'], 0.2, 0.1, 0.01, { p: [0.5, 1.0, -1.255] });
};
/** `live` keeps the missiles separate so they can leave one by one; until it is armed they are part of the pod and cost nothing extra. */
const pod = (live = false) => {
  const s = sc('pod'); for (const k of [1, -1]) s.box(olive2, 0.1, 0.7, 0.5, { p: [k * 0.86, 0.0, -0.1] }).cyl(dark, 0.14, 0.14, 0.14, { p: [k * 0.9, 0.1, -0.1] }, 'x', 12);
  const body = sc(); body.box(olive, 1.56, 0.06, 2, { p: [0, 0.52, 0] }).box(olive, 1.56, 0.06, 2, { p: [0, -0.52, 0] }); for (const k of [1, -1]) body.box(olive, 0.06, 1.1, 2, { p: [k * 0.77, 0, 0] }); body.box(yellow, 1.6, 0.05, 0.12, { p: [0, 0.55, 0.92] }).box(yellow, 1.6, 0.05, 0.12, { p: [0, -0.55, 0.92] }).box(black, 1.5, 1.02, 0.05, { p: [0, 0, 0.2] });
  for (const [x, y] of TUBES) body.tube(olive2, 0.235, 0.205, 1.9, { p: [x, y, 0.08] }, 'z', 16);
  for (const k of [1, -1]) body.sign('THIS WAY UP \u2192', 1.5, 0.34, { bg: 'transparent', fg: '#ffc414' }, { p: [k * 0.805, 0.2, 0], r: [0, (k * Math.PI) / 2, 0] });
  TUBES.forEach(([x, y], i) => { const m = sc(live ? `m${i}` : ''); missileBody(m, 1.7, 0.15, [x, y, 0.42], false); body.add(m.build()); });
  const t = body.build(); t.rotation.x = TILT; t.position.y = 0.42; t.name = 'tilt'; return s.add(t).build();
};
let armed: THREE.Object3D | null = null;
function arm(p: Prop) { const o = p.object?.getObjectByName('pod'); if (!o) return; armed ??= compact(pod(true)); const l = armed.clone(true); l.position.copy(o.position); l.rotation.copy(o.rotation); o.removeFromParent(); p.object!.add(l); }
const rack: PropDef = {
  id: 'missile_rack', name: 'Six Bad Decisions', value: 1800, hp: 260, armor: 15, material: 'metal', mass: 1600,
  model: () => rackBase(sc()).add(pod(), { p: [0, POD, 0] }).build(),
  colliders: [{ k: 'box', half: [1.0, 0.4, 1.35], p: [0, 0.4, 0] }, { k: 'box', half: [0.82, 0.55, 1.05], p: [0, POD + 0.42, 0], rx: TILT }],
  explosive: { style: 'he', radius: 8, damage: 450, force: 14 },
  onHit(p, h, w) { if (p.state.doom !== undefined) return true; if (doom(p, h, 2.1)) { arm(p); p.state.next = 0; p.state.aim = rand(6.28); w.audio.play('servo', { pos: p.center, gain: 1.2 }); w.audio.play('zap', { pos: p.center }); return true; } },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return;
    const o = p.object?.getObjectByName('pod'), tilt = p.object?.getObjectByName('tilt'); if (!o || !tilt) return;
    o.rotation.y += dt * 7 * Math.sin(p.state.doom * 3.1 + p.state.aim); tilt.rotation.x = TILT - 0.25 + Math.sin(p.state.doom * 9) * 0.3;
    if (every(p, 'sp', 0.06, dt)) w.fx.burst(world(p, 0, POD, 0), 'sparks', 3, 1.1);
    if (p.state.next < 6 && p.state.doom < p.state.doomLen - 0.25 - p.state.next * 0.28) {
      const i = p.state.next++, m = p.object!.getObjectByName(`m${i}`); if (!m) return; m.removeFromParent(); tilt.updateWorldMatrix(true, false);
      const [x, y] = TUBES[i]!, at = v3(x, y, 1.75).applyMatrix4(tilt.matrixWorld), back = v3(x, y, -1.2).applyMatrix4(tilt.matrixWorld), d = at.clone().sub(back).normalize(); d.x += rand(-0.25, 0.25); d.y += rand(-0.22, 0.12); d.z += rand(-0.25, 0.25);
      lob(w, 'rocket', at, d.normalize().multiplyScalar(17)); w.audio.play('whoosh', { pos: at, gain: 1.2, pitch: 0.8 }); w.fx.light(at, 0xffa040, 12, 12, 0.15); w.shake(0.15);
      for (let k = 0; k < 6; k++) w.fx.smoke(back, d.clone().multiplyScalar(-rand(2, 7)), rand(0.5, 1), 0xdddddd, 1.3);
    }
  },
  onDestroy(p, _h, w) {
    toss(p, w, 'rack-pod', podShell, { at: [0, POD, 0], up: 15, out: 2, spin: 6, burnt: true, trail: 'fire', life: 11, mass: 300 });
    toss(p, w, 'rack-base', () => rackBase(sc()).build(), { vel: v3(rand(-1, 1), 5, rand(-1, 1)), spin: 2, burnt: true, burning: true, life: 13, mass: 700 }); boom(w, p.center, 8, 450, 14); w.audio.play('break_metal', { pos: p.center, pitch: 0.6 });
    toss(p, w, 'rack-wheel', () => { const s = sc(); wheel(s, 0, 0, 0, 0.4, 0.24, 1, olive, 5); return s.build(); }, { at: [1, 0.4, 0.4], up: 8, out: 7, trail: 'smoke', mass: 40 }); smoulder(w, p.center, 5, 1.2); return true;
  },
};
const podShell = () => { const o = pod(true); for (let i = 0; i < 6; i++) o.getObjectByName(`m${i}`)?.removeFromParent(); return o; };

// ───────────────────────── crates ─────────────────────────
function crate(s: Sculpt, w: number, h: number, d: number, c: string, edge: string) {
  const W: Surf = ['wood', c], E: Surf = ['wood', edge], n = Math.max(2, Math.round(h / 0.16));
  for (let i = 0; i < n; i++) s.box(i % 2 ? W : E, w - 0.03, h / n - 0.012, d - 0.03, { p: [0, (i + 0.5) * (h / n), 0] }); s.box(['matte', '#2a1c10'], w - 0.05, h - 0.02, d - 0.05, { p: [0, h / 2, 0] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(E, 0.07, h, 0.07, { p: [x * (w / 2 - 0.03), h / 2, z * (d / 2 - 0.03)] }); for (const y of [0.035, h - 0.035]) { for (const z of [-1, 1]) s.box(E, w, 0.07, 0.03, { p: [0, y, z * (d / 2 - 0.005)] }); for (const x of [-1, 1]) s.box(E, 0.03, 0.07, d, { p: [x * (w / 2 - 0.005), y, 0] }); }
  return s;
}
const plank = (c: string) => () => sc().box(['wood', c], 0.62, 0.14, 0.025, { p: [0, 0.3, 0.3] }).build();
const ammoLid = () => sc().box(['wood', '#5d6b34'], 0.92, 0.04, 0.5, { p: [0, 0.02, 0] }).box(['wood', '#4a552a'], 0.07, 0.03, 0.5, { p: [-0.3, 0.05, 0] }).box(['wood', '#4a552a'], 0.07, 0.03, 0.5, { p: [0.3, 0.05, 0] }).build();
const ammo: PropDef = {
  id: 'ammo_crate', name: 'Loose Ammunition', value: 180, hp: 45, material: 'wood', mass: 40, burns: true,
  model: () => {
    const s = crate(sc(), 0.9, 0.42, 0.48, '#66753a', '#525f2e'); s.box(black, 0.8, 0.02, 0.4, { p: [0, 0.425, 0] });
    for (let i = 0; i < 13; i++) for (const z of [-0.1, 0.09]) s.cyl(brass, 0.022, 0.022, 0.14, { p: [-0.36 + i * 0.06, 0.45, z] }, 'z', 7).cone(['gold', '#c4622d'], 0.02, 0.06, { p: [-0.36 + i * 0.06, 0.45, z + 0.1], r: [Math.PI / 2, 0, 0] }, 'y', 7);
    for (let i = 0; i < 9; i++) { const a = i / 8; s.cyl(brass, 0.02, 0.02, 0.15, { p: [0.22 + Math.sin(a * 3) * 0.05, 0.46 - a * a * 0.34, 0.2 + a * 0.09 + (a > 0.4 ? 0.02 : 0)] }, 'x', 7).box(dark, 0.05, 0.012, 0.04, { p: [0.22 + Math.sin(a * 3) * 0.05, 0.45 - a * a * 0.34, 0.225 + a * 0.09] }); }
    const l = ammoLid(); s.add(l, { p: [0.05, 0.3, -0.36], r: [-1.15, 0.05, 0] }); for (const k of [1, -1]) s.pipe(['matte', '#c9ae7a'], [[k * 0.46, 0.27, -0.12], [k * 0.52, 0.2, -0.05], [k * 0.52, 0.2, 0.05], [k * 0.46, 0.27, 0.12]], 0.014, 10, 5);
    return s.sign('AMMO', 0.5, 0.2, { bg: 'transparent', fg: '#ffd21a' }, { p: [-0.12, 0.21, 0.247] }).sign('SNACKS', 0.6, 0.2, { bg: 'transparent', fg: '#ffd21a' }, { p: [0, 0.21, -0.247], r: [0, Math.PI, 0] }).build();
  },
  colliders: [{ k: 'box', half: [0.45, 0.24, 0.25], p: [0, 0.24, 0] }], explosive: { style: 'he', radius: 4, damage: 120, force: 9 }, shatter: { colors: [0x66753a, 0x525f2e], count: 14 },
  onHit(p, h, w) { if (p.state.doom !== undefined) return h.damage < 200; if (doom(p, h, 2)) { popcorn(w, p.center.clone().setY(p.center.y + 0.25), 26, 1.95, 16); w.ignite(p); return true; } },
  onUpdate(p, dt, w) { if (ticking(p, dt, w) && every(p, 'j', 0.17, dt)) { w.push(p, v3(rand(-1, 1), rand(1, 2.4), rand(-1, 1)).multiplyScalar(p.def.mass * 0.9)); } },
  onDestroy(p, _h, w) { popcorn(w, p.center, 8, 0.7, 16); toss(p, w, 'ammo-lid', ammoLid, { up: 12, out: 3, spin: 12, trail: 'smoke', life: 6, mass: 4 }); for (let i = 0; i < 3; i++) toss(p, w, 'ammo-plank', plank('#66753a'), { at: [0, 0, i ? -0.55 : 0], up: 6, out: 5, burning: i === 0, life: 6, mass: 3 }); for (let i = 0; i < 10; i++) w.after(i * 0.05, () => w.fx.casing(p.center, v3(rand(-3, 3), rand(3, 6), rand(-3, 3)), 'rifle')); },
};
const sticks = (s: Sculpt, y: number) => { for (let i = 0; i < 9; i++) { const x = ((i % 3) - 1) * 0.15, z = (Math.floor(i / 3) - 1) * 0.15, t = (i * 37) % 5; s.cyl(red, 0.055, 0.055, 0.4, { p: [x, y + t * 0.015, z], r: [(t - 2) * 0.03, 0, (t - 2) * 0.03] }, 'y', 10).cyl(['paint', '#fff2d6'], 0.057, 0.057, 0.05, { p: [x, y + 0.12 + t * 0.015, z], r: [(t - 2) * 0.03, 0, (t - 2) * 0.03] }, 'y', 10); s.pipe(['matte', '#e8dcc0'], [[x, y + 0.19 + t * 0.015, z], [x * 0.8 + 0.02, y + 0.27, z * 0.8], [0, y + 0.31, 0]], 0.008, 6, 4); } return s; };
const stick = () => sc().cyl(red, 0.055, 0.055, 0.38, undefined, 'y', 10).cyl(['paint', '#fff2d6'], 0.057, 0.057, 0.05, { p: [0, 0.1, 0] }, 'y', 10).build();
const tnt: PropDef = {
  id: 'tnt_crate', name: 'TNT', value: 120, hp: 30, material: 'wood', mass: 35, instanced: true, burns: true,
  model: () => { const s = crate(sc(), 0.7, 0.6, 0.7, '#dc9a4a', '#b87632'); sticks(s, 0.56); s.pipe(['matte', '#e8dcc0'], [[0, 0.87, 0], [0.05, 0.97, 0.03], [0.14, 0.95, 0.1], [0.18, 1.02, 0.12]], 0.012, 12, 5).sphere(['glow', '#ffb52e'], 0.026, { p: [0.18, 1.03, 0.12] }, 7); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; s.sign('TNT', 0.56, 0.32, { bg: '#e3230f', fg: '#fff7e0', border: '#fff7e0' }, { p: [Math.sin(a) * 0.356, 0.3, Math.cos(a) * 0.356], r: [0, a, 0] }); } return s.build(); },
  colliders: [{ k: 'box', half: [0.35, 0.3, 0.35], p: [0, 0.3, 0] }, { k: 'box', half: [0.2, 0.09, 0.2], p: [0, 0.69, 0] }],
  explosive: { style: 'he', radius: 6.5, damage: 220, force: 13 }, shatter: { colors: [0xdc9a4a, 0xb87632, 0xe3230f], count: 18, power: 1.6 },
  onHit(p, h, w) { if (h.source === 'bullet' && h.damage < p.hp) w.audio.play('fuse', { pos: p.center }); },
  onDestroy(p, _h, w) { // a few sticks get out before their turn
    for (let i = 0; i < 2; i++) toss(p, w, 'tnt-plank', plank('#dc9a4a'), { at: [0, 0, i ? -0.6 : 0], up: 8, out: 7, burning: i === 0, life: 6, mass: 3 });
    for (let i = 0; i < 3; i++) { let done = false, t = rand(0.7, 1.3); toss(p, w, 'tnt-stick', stick, { at: [rand(-0.15, 0.15), 0.6, rand(-0.15, 0.15)], up: 10, out: 5, spin: 14, trail: 'fire', life: 1.5, mass: 1, onUpdate(o, dt) { if (!done && (t -= dt) < 0) { done = true; boom(w, o.position, 2.6, 60, 6, 'small'); o.visible = false; } } }); }
  },
};

// ───────────────────────── sea mine & nuke ─────────────────────────
const seaMine: PropDef = {
  id: 'sea_mine', name: 'Pointy Sea Ball', value: 300, hp: 90, material: 'metal', mass: 160,
  model: () => {
    const s = sc(), c: Surf = ['paint', '#33424f']; s.sphere(c, 0.52, { p: [0, 0.78, 0] }, 24).torus(['paint', '#ff6a13'], 0.524, 0.022, { p: [0, 0.78, 0], r: [1.57, 0, 0] }, 6.283, 28);
    const dirs = [[0, 1, 0], [1, 0.45, 0], [-1, 0.45, 0], [0, 0.45, 1], [0, 0.45, -1], [0.7, 1.3, 0.7], [-0.7, 1.3, 0.7], [0.7, 1.3, -0.7], [-0.7, 1.3, -0.7], [0.75, -0.35, 0.75], [-0.75, -0.35, 0.75], [0.75, -0.35, -0.75], [-0.75, -0.35, -0.75]];
    for (const d of dirs) { const v = v3(...(d as [number, number, number])).normalize(), at = (k: number) => [v.x * k, 0.78 + v.y * k, v.z * k] as const; strut(s, dark, at(0.5), at(0.6), 0.13); strut(s, steel, at(0.58), at(0.7), 0.055); s.sphere(['paint', '#ff3322'], 0.055, { p: at(0.72) }, 10); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; s.sphere(steel, 0.022, { p: [Math.cos(a) * 0.52, 0.86, Math.sin(a) * 0.52] }, 6).sphere(steel, 0.022, { p: [Math.cos(a) * 0.52, 0.7, Math.sin(a) * 0.52] }, 6); }
    s.tube(dark, 0.36, 0.28, 0.14, { p: [0, 0.07, 0] }, 'y', 20); for (let i = 0; i < 3; i++) { const a = i * 2.094; strut(s, dark, [Math.cos(a) * 0.32, 0.1, Math.sin(a) * 0.32], [Math.cos(a) * 0.26, 0.36, Math.sin(a) * 0.26], 0.07); }
    for (let i = 0; i < 7; i++) s.torus(steel, 0.045, 0.014, { p: [0.34 + i * 0.065, 0.03 + (i % 2) * 0.012, 0.2 + Math.sin(i) * 0.04], r: [i % 2 ? 1.57 : 0.6, 0, 0.3] }, 6.283, 8);
    return s.build();
  },
  colliders: [{ k: 'ball', r: 0.6, p: [0, 0.78, 0] }, { k: 'cyl', r: 0.36, h: 0.4, p: [0, 0.2, 0] }], explosive: { style: 'he', radius: 9, damage: 480, force: 17 }, shatter: { colors: [0x33424f, 0x2b2d31, 0xff3322], count: 22, power: 1.8 },
  onHit(_p, h, w) { if (h.source === 'bullet') w.audio.play('bell', { pos: h.point, gain: 0.8, pitch: rand(0.45, 0.6) }); },
  onDestroy(p, _h, w) { const c = p.center.clone(); w.fx.burst(c, 'water', 50, 2.4); w.after(0.05, () => w.fx.explosion(c, 'water', 5)); for (let i = 0; i < 3; i++) toss(p, w, 'mine-shell', () => { const s = sc(); for (let k = 0; k < 4; k++) s.box(['paint', '#33424f'], 0.3, 0.3, 0.03, { p: [Math.sin(k * 0.5 - 0.7) * 0.5, 0.8, Math.cos(k * 0.5 - 0.7) * 0.5], r: [0, k * 0.5 - 0.7, 0] }); return s.build(); }, { at: i ? [0, 0, -1] : undefined, up: 12, out: 10, spin: 12, burnt: true, trail: 'fire', life: 7, mass: 20 }); },
};
const NY = 0.66;
const nuke: PropDef = {
  id: 'mini_nuke', name: 'Do Not', value: 4000, hp: 150, material: 'metal', mass: 260,
  model: () => {
    const s = sc(), c: Surf = ['paint', '#f2c316'];
    s.lathe(c, [[0, 0], [0.13, 0.02], [0.2, 0.28], [0.32, 0.55], [0.36, 0.85], [0.34, 1.12], [0.25, 1.34], [0.12, 1.45], [0, 1.47]], { p: [0, NY, -0.8], r: [Math.PI / 2, 0, 0] }, 24);
    s.cyl(black, 0.366, 0.366, 0.07, { p: [0, NY, 0.05] }, 'z', 24).cyl(black, 0.325, 0.345, 0.07, { p: [0, NY, 0.33] }, 'z', 24).sphere(red, 0.09, { p: [0, NY, 0.66] }, 12);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; s.box(black, 0.34, 0.025, 0.34, { p: [Math.cos(a) * 0.22, NY + Math.sin(a) * 0.22, -0.78], r: [0, 0, a] }); }
    s.tube(c, 0.36, 0.335, 0.2, { p: [0, NY, -0.86] }, 'z', 20);
    s.rbox(dark, 0.24, 0.1, 0.3, 0.02, { p: [0, NY + 0.37, 0.05] }).sign('00:01', 0.2, 0.08, { bg: '#210505', fg: '#ff3a1e', font: '900 {}px "Courier New",monospace' }, { p: [0, NY + 0.422, 0.05], r: [-1.571, 0, 0] }, true).sphere(['glow', '#ff2a1a'], 0.025, { p: [0.08, NY + 0.43, 0.16] }, 8);
    for (const z of [-0.35, 0.35]) { s.box(red, 0.8, 0.07, 0.09, { p: [0, 0.2, z] }); for (const k of [1, -1]) { strut(s, red, [k * 0.36, 0.22, z], [k * 0.24, NY - 0.16, z], 0.07); wheel(s, k * 0.44, 0.13, z, 0.13, 0.08, k, red, 3); } } s.box(red, 0.08, 0.07, 0.8, { p: [0, 0.2, 0] }).pipe(red, [[0, 0.22, 0.4], [0, 0.4, 0.8], [0, 0.72, 0.95]], 0.025, 8, 6).box(black, 0.26, 0.04, 0.04, { p: [0, 0.73, 0.95] });
    for (const k of [1, -1]) s.sign('HUG ME', 0.62, 0.17, { bg: '#17120f', fg: '#f2c316' }, { p: [k * 0.372, NY, -0.16], r: [0, (k * Math.PI) / 2, 0] });
    return s.build();
  },
  colliders: [{ k: 'cyl', r: 0.36, h: 1.6, p: [0, NY, -0.12], axis: 'z' }, { k: 'box', half: [0.46, 0.15, 0.5], p: [0, 0.15, 0] }],
  explosive: { style: 'nuke', radius: 26, damage: 4000, force: 26 },
  onHit(p, h, w) { if (h.source === 'bullet') w.audio.play('ding', { pos: h.point, pitch: 0.5 }); if (p.state.doom !== undefined) return true; if (doom(p, h, 2.4)) { p.state.beep = 0; return true; } },
  onUpdate(p, dt, w) {
    if (!ticking(p, dt, w)) return; const k = 1 - p.state.doom / p.state.doomLen; p.state.beep -= dt;
    if (p.state.beep <= 0) { p.state.beep = 0.42 * (1 - k * 0.85); w.audio.play('tick', { pos: p.center, gain: 1.4, pitch: 1 + k * 1.4 }); w.fx.light(p.center.clone().setY(p.center.y + 0.6), 0xff1a10, 16, 9, 0.1); w.push(p, v3(0, p.def.mass * (0.5 + k * 1.4), 0)); w.shake(k * 0.12); }
  },
  onDestroy(p, _h, w) { const c = p.center.clone(); w.slowmo(1.2, 0.25); w.shake(2); w.after(0.35, () => { for (let i = 0; i < 5; i++) { const a = i * 1.257; puff(w, c.clone().add(v3(Math.cos(a) * 9, 0.5, Math.sin(a) * 9)), 4, 'fuel'); } }); smoulder(w, c, 8, 3); },
};
export const ORDNANCE: PropDef[] = [missile, rack, ammo, tnt, seaMine, nuke];
