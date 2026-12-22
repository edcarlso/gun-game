import type * as THREE from 'three';
import type { ColliderSpec, PropDef } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { rand } from '../../core/math';
import { allow, brag, every, sc, smoulder, strut, toss, v3, world, wrapSign } from '../boom/kit';
import { ballSign, bang, BLACK, brace, BULB, BEACON, burnJet, CONC, counting, DARK, deck, flange, lit, mushroom, PIPE, puff, RED, spill, STEEL, torch, wheelV, whine, WHITE, YEL } from './refinery-kit';

// ───────────────────────── storage tank ─────────────────────────
const R = 2.2, H = 3.5, TRIM = ['#e8622a', '#1f8f9a', '#d3230f'], TXT = ['BIG\nDRINK', 'DO NOT\nBARBECUE', 'EXTRA\nREGULAR'];
const roof = (v: number) => () => {
  const s = sc(), c: Surf = ['paint', TRIM[v]!]; s.cone(WHITE, R + 0.06, 0.5, { p: [0, H + 0.25, 0] }, 'y', 26).cyl(c, R + 0.07, R + 0.07, 0.12, { p: [0, H - 0.03, 0] }, 'y', 26).cyl(DARK, 0.2, 0.2, 0.34, { p: [0.5, H + 0.5, 0.3] }, 'y', 10).cyl(RED, 0.27, 0.27, 0.07, { p: [0.5, H + 0.68, 0.3] }, 'y', 10).cyl(PIPE, 0.05, 0.05, 1, { p: [-0.6, H + 0.8, 0] }, 'y', 6).box(BEACON, 0.12, 0.12, 0.12, { p: [-0.6, H + 1.34, 0] });
  s.tube(YEL, R + 0.05, R + 0.01, 0.04, { p: [0, H + 0.75, 0] }, 'y', 24); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; s.box(YEL, 0.035, 0.75, 0.035, { p: [Math.cos(a) * (R + 0.03), H + 0.38, Math.sin(a) * (R + 0.03)] }); }
  return s.build();
};
const tankModel = (v: number) => {
  const s = sc(), c: Surf = ['paint', TRIM[v]!]; s.cyl(CONC, R + 0.3, R + 0.38, 0.16, { p: [0, 0.08, 0] }, 'y', 26).cyl(WHITE, R, R, H - 0.1, { p: [0, H / 2 + 0.05, 0] }, 'y', 26, true).cyl(c, R + 0.012, R + 0.012, 0.34, { p: [0, 0.4, 0] }, 'y', 26, true);
  for (const y of [1.15, 2.05, 2.95]) s.cyl(['paint', '#d6d3c8'], R + 0.02, R + 0.02, 0.06, { p: [0, y, 0] }, 'y', 26, true);
  s.add(roof(v)()); // stair winds up the back
  for (let i = 0; i < 17; i++) { const a = 1.9 + i * 0.155, y = 0.3 + i * 0.195, x = Math.sin(a), z = Math.cos(a); s.box(DARK, 0.5, 0.04, 0.3, { p: [x * (R + 0.26), y, z * (R + 0.26)], r: [0, a - Math.PI / 2, 0] }).box(YEL, 0.03, 0.85, 0.03, { p: [x * (R + 0.5), y + 0.42, z * (R + 0.5)] }).box(YEL, 0.05, 0.035, 0.42, { p: [x * (R + 0.5), y + 0.86, z * (R + 0.5)], r: [-0.52, a, 0] }); }
  s.cyl(PIPE, 0.13, 0.13, 0.8, { p: [0.9, 0.5, R + 0.15] }, 'z', 10); flange(s, STEEL, 0.13, [0.9, 0.5, R + 0.52], 'z'); wheelV(s, 0.9, 0.86, R + 0.3, 0.17); s.cyl(DARK, 0.03, 0.03, 0.3, { p: [0.9, 0.7, R + 0.25] }, 'y', 6).cyl(DARK, 0.42, 0.42, 0.08, { p: [-1.05, 0.75, R - 0.22], r: [0, -0.5, 0] }, 'z', 14);
  for (const a of [0.7, 2.8, 4.9]) s.box(BULB, 0.1, 0.08, 0.1, { p: [Math.sin(a) * (R + 0.08), H - 0.22, Math.cos(a) * (R + 0.08)] });
  const st = { bg: 'transparent', fg: TRIM[v] }; for (const a of [0, 2.094, 4.189]) s.add(wrapSign(TXT[v]!, R + 0.03, 1.55, 1.15, 1.98, st, a));
  return s.build();
};
const stave = (v: number) => () => { const s = sc(); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.24, k = 1 + (i % 2) * 0.03; s.box(i === 2 ? ['paint', TRIM[v]!] : WHITE, 0.54, 2.5 - (i % 3) * 0.35, 0.05, { p: [Math.sin(a) * R * k, 1.7 + (i % 2) * 0.15, Math.cos(a) * R * k], r: [0, a, 0] }); } return s.build(); };
const stump = () => { const s = sc(); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, h = 0.5 + ((i * 37) % 11) * 0.09; s.box(WHITE, 0.66, h, 0.06, { p: [Math.sin(a) * R, h / 2, Math.cos(a) * R], r: [((i * 7) % 5) * 0.05, a, 0] }); } return s.cyl(BLACK, R, R, 0.1, { p: [0, 0.06, 0] }, 'y', 20).build(); };
const storage: PropDef = {
  id: 'storage_tank', name: 'Tank Full Of Consequences', value: 1500, hp: 1900, armor: 24, material: 'metal', mass: 9000, fixed: true, burns: true, variants: 3, model: tankModel,
  colliders: [{ k: 'cyl', r: R, h: H, p: [0, H / 2, 0] }, { k: 'cyl', r: R * 0.6, h: 0.3, p: [0, H + 0.15, 0] }],
  onHit(p, h, w) {
    torch(p, h, w); brace(h); if (h.source === 'bullet' && h.damage >= 24 && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 6) spill(w, h.point, h.normal, 10);
    if (lit(p, h, 2.3)) { w.ignite(p); return true; }
  },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 2.3); if (k < 0) { if (p.burning && every(p, 'f', 0.12, dt)) w.fx.flame(world(p, rand(-1.4, 1.4), H + 0.4, rand(-1.4, 1.4)), v3(0, 5, 0), 0.9); return; }
    const o = p.object; if (o) o.position.y = p.pos.y + Math.abs(Math.sin(p.state.doom * 34)) * 0.07 * k; // the lid is thinking about it
    whine(p, w, k, dt); if (every(p, 'f', 0.05, dt)) { const a = rand(6.28); w.fx.flame(world(p, Math.cos(a) * R, H, Math.sin(a) * R), v3(Math.cos(a) * 5, 3 + k * 5, Math.sin(a) * 5), 0.5 + k * 0.6); }
  },
  onDestroy(p, _h, w) {
    const v = p.variant, top = world(p, 0, H * 0.7, 0); bang(w, top, 7, 250, 15); mushroom(w, top, 6); w.audio.play('break_metal', { pos: top, gain: 1.3, pitch: 0.5 });
    toss(p, w, `rf-roof${v}`, roof(v), { vel: v3(rand(-3, 3), rand(17, 21), rand(-3, 3)), spin: 2.6, burning: true, trail: 'fire', life: 12, mass: 900 });
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rand(1); toss(p, w, `rf-stave${v}`, stave(v), { vel: v3(Math.sin(a) * 8, rand(6, 10), Math.cos(a) * 8), spin: 3, trail: 'smoke', life: 7, mass: 150 }); }
    toss(p, w, 'rf-stump', stump, { vel: v3(), spinV: v3(), burnt: true, burning: allow(w, 'rf-pool', 5, 6), life: 22, mass: 9000, collider: { k: 'cyl', r: R, h: 0.6, p: [0, 0.3, 0] } });
    if (allow(w, 'rf-smoulder', 5, 5)) smoulder(w, top, 6, 2.2); // Half the time it hands the fire to one neighbour, so a farm goes in runs of two or three.
    const q = Math.random() < 0.45 ? w.near(top, 5.6).find((o) => o !== p && o.def.id === 'storage_tank' && !o.burning) : null; if (q) w.after(0.7, () => { w.ignite(q); q.hp = Math.min(q.hp, q.def.hp * 0.62); });
    w.after(0.8, () => brag(w, top.clone().setY(8), 'RAISED THE ROOF', 500)); return true;
  },
};

// ───────────────────────── propane sphere ─────────────────────────
const SR = 2.5, SY = 4.15, legXZ = (i: number) => [Math.sin(i * 1.047 + 0.52) * SR * 0.93, Math.cos(i * 1.047 + 0.52) * SR * 0.93] as const;
const half = (up: boolean) => () => { const s = sc(), g = sc().sphere(WHITE, SR, undefined, 24).build().children[0] as THREE.Mesh, geo = g.geometry, a = geo.attributes.position!; for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (up ? y < -0.1 : y > 0.1) a.setY(i, up ? -0.1 : 0.1); } return s.geo(WHITE, geo).cyl(RED, SR + 0.02, SR + 0.02, 0.2, { p: [0, up ? 0.05 : -0.05, 0] }, 'y', 24).build(); };
const sphereLegs = (s: Sculpt) => { for (let i = 0; i < 6; i++) { const [x, z] = legXZ(i), [x2, z2] = legXZ(i + 1); s.cyl(STEEL, 0.11, 0.13, SY, { p: [x, SY / 2, z] }, 'y', 8).box(CONC, 0.55, 0.2, 0.55, { p: [x, 0.1, z] }); strut(s, PIPE, [x, 0.5, z], [x2, 3.3, z2], 0.045); strut(s, PIPE, [x2, 0.5, z2], [x, 3.3, z], 0.045); } return s; };
const ball = () => {
  const s = sc('ball'); s.sphere(WHITE, SR, undefined, 28).cyl(RED, SR + 0.015, SR + 0.015, 0.16, undefined, 'y', 28, true).cyl(['paint', '#d6d3c8'], SR * 0.62 + 0.03, SR * 0.62 + 0.03, 0.05, { p: [0, SR * 0.785, 0] }, 'y', 20);
  s.cyl(DARK, 0.34, 0.4, 0.3, { p: [0, SR + 0.05, 0] }, 'y', 12).cyl(RED, 0.1, 0.12, 0.55, { p: [0, SR + 0.4, 0] }, 'y', 10).cone(YEL, 0.18, 0.16, { p: [0, SR + 0.74, 0] }, 'y', 10).box(BEACON, 0.12, 0.12, 0.12, { p: [0.32, SR + 0.4, 0] });
  for (let i = 0; i < 6; i++) { const [x, z] = legXZ(i); s.box(BULB, 0.09, 0.09, 0.09, { p: [x * 1.09, 0.22, z * 1.09] }); }
  for (const r of [0, 2.094, 4.189]) s.add(ballSign(r ? 'LIQUID\nDRAMA' : 'PLEASE\nDO NOT', SR + 0.02, 1.15, 0.6, { bg: 'transparent', fg: '#c81d0d' }, r, 0.42)); return s.build();
};
const sphere: PropDef = {
  id: 'sphere_tank', name: 'Sphere Of Influence', value: 3500, hp: 3000, armor: 30, material: 'metal', mass: 12000, fixed: true, burns: true,
  model: () => { const s = sphereLegs(sc()); s.pipe(PIPE, [[0, SY - SR, 0], [0, 0.7, 0], [0.5, 0.45, 0.5], [1.2, 0.45, 2.7]], 0.12, 14, 7); wheelV(s, 0, 0.95, 0.24, 0.2); return s.add(ball(), { p: [0, SY, 0] }).build(); },
  // The bracing is solid at the bottom: anyone who squeezed in under the ball got wedged between it and the floor.
  colliders: [{ k: 'ball', r: SR, p: [0, SY, 0] }, ...Array.from({ length: 6 }, (_, i): ColliderSpec[] => { const [x, z] = legXZ(i), [x2, z2] = legXZ(i + 1); return [{ k: 'cyl', r: 0.14, h: 3, p: [x, 1.5, z] }, { k: 'box', half: [Math.hypot(x2 - x, z2 - z) / 2, 0.6, 0.05], p: [(x + x2) / 2, 0.6, (z + z2) / 2], ry: Math.atan2(z - z2, x2 - x) }]; }).flat()],
  onHit(p, h, w) {
    torch(p, h, w); brace(h); if (h.source === 'bullet' && h.damage >= 30 && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 4) burnJet(w, h.point, h.normal, 2.6, 0.55);
    if (lit(p, h, 2.9)) { w.ignite(p); return true; }
  },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 2.9); if (k < 0) return; const b = p.object?.getObjectByName('ball'); if (b) b.scale.setScalar(1 + k * k * 0.17 + Math.sin(p.state.doom * 40) * 0.012 * k);
    whine(p, w, k, dt); if (every(p, 'f', 0.035, dt)) w.fx.flame(world(p, 0, SY + SR + 0.75, 0), v3(rand(-1.5, 1.5), 9 + k * 12, rand(-1.5, 1.5)), 0.6 + k * 0.9);
    if (every(p, 's', 0.25, dt)) { w.shake(0.05 + k * 0.2); w.fx.light(p.center, 0xff6a20, 8 + k * 16, 14, 0.3); }
  },
  onDestroy(p, _h, w) {
    const c = world(p, 0, SY, 0); bang(w, c, 11.5, 640, 20, 'propane'); w.after(0.1, () => w.fx.explosion(c.clone().setY(6), 'fuel', 10)); mushroom(w, c.clone().setY(6), 9, 4); w.slowmo(0.7, 0.3); w.shake(1.2);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + rand(0.4), d = 4 + i * 0.7; w.after(0.25 + i * 0.17, () => puff(w, v3(c.x + Math.sin(a) * d, 1.2, c.z + Math.cos(a) * d), 3.6, 'fuel')); }
    toss(p, w, 'rf-half-up', half(true), { at: [0, SY, 0], vel: v3(rand(-3, 3), 22, rand(-3, 3)), spin: 3, burnt: true, burning: true, trail: 'fire', life: 12, mass: 1500 });
    toss(p, w, 'rf-half-dn', half(false), { at: [0, SY, 0], vel: v3(rand(-9, 9), 9, rand(-9, 9)), spin: 4, burnt: true, trail: 'fire', life: 12, mass: 1500 });
    for (let i = 0; i < 4; i++) toss(p, w, `rf-leg${i}`, () => { const [x, z] = legXZ(i * 1.5); return sc().cyl(STEEL, 0.11, 0.13, SY, { p: [x, SY / 2, z] }, 'y', 8).build(); }, { up: 9, out: 11, burnt: true, trail: 'smoke', life: 8, mass: 80 });
    smoulder(w, c, 7, 2.6); w.after(0.9, () => brag(w, c.clone().setY(7), 'IT WAS UNDER PRESSURE', 1500)); return true;
  },
};

// ───────────────────────── rail tanker ─────────────────────────
const TL = 7.6, TR = 1.22, TY = 2.3, SKIN = ['#26282e', '#efeee6', '#8f2418'], TAG = ['CRUDE\n(RUDE)', 'MILK\n(PROBABLY)', 'NOT\nYOUR GRAVY'];
const bogie = (s: Sculpt, z: number) => { s.box(DARK, 1.7, 0.24, 1.1, { p: [0, 0.78, z] }); for (const k of [-1, 1]) { s.box(['gunmetal', '#4a3f38'], 0.12, 0.34, 2, { p: [k * 0.92, 0.55, z] }); for (const q of [-0.6, 0.6]) s.cyl(['steel', '#8d8782'], 0.42, 0.42, 0.14, { p: [k * 0.74, 0.42, z + q] }, 'x', 12).cyl(DARK, 0.14, 0.14, 0.1, { p: [k * 0.98, 0.42, z + q] }, 'x', 8); } for (const q of [-0.6, 0.6]) s.cyl(DARK, 0.08, 0.08, 1.5, { p: [0, 0.42, z + q] }, 'x', 8); return s; };
const barrel = (s: Sculpt, v: number, burnt = false) => {
  const c: Surf = ['paint', SKIN[v]!], t: Surf = v === 1 ? ['paint', '#2f7fc0'] : YEL; s.cyl(c, TR, TR, TL - 0.7, { p: [0, TY, 0] }, 'z', 20, true); for (const k of [-1, 1]) s.sphere(c, TR, { p: [0, TY, k * (TL / 2 - 0.35)], s: [1, 1, 0.32] }, 20);
  for (const z of [-2.6, 2.6]) s.cyl(t, TR + 0.012, TR + 0.012, 0.2, { p: [0, TY, z] }, 'z', 20, true); if (burnt) return s;
  s.cyl(c, 0.42, 0.46, 0.45, { p: [0, TY + TR + 0.1, 0] }, 'y', 14).cyl(DARK, 0.46, 0.46, 0.06, { p: [0, TY + TR + 0.35, 0] }, 'y', 14).box(DARK, 1, 0.05, 2.4, { p: [0, TY + TR + 0.02, 0] }); for (const k of [-1, 1]) { s.box(YEL, 0.035, 0.035, 2.4, { p: [k * 0.5, TY + TR + 0.62, 0] }); for (const z of [-1.15, 0, 1.15]) s.box(YEL, 0.035, 0.6, 0.035, { p: [k * 0.5, TY + TR + 0.32, z] }); for (const z of [-0.2, 0.2]) s.box(YEL, 0.035, 2.5, 0.035, { p: [k * (TR + 0.1), TY + 0.1, z] }); for (let y = 1.2; y < 3.5; y += 0.36) s.box(YEL, 0.03, 0.03, 0.4, { p: [k * (TR + 0.1), y, 0] }); }
  return s;
};
const tanker = (v: number) => {
  const s = sc(); for (const z of [-2.55, 2.55]) bogie(s, z); barrel(s, v);
  for (const k of [-1, 1]) { s.box(DARK, 0.16, 0.26, TL + 0.5, { p: [k * 0.4, 1.02, 0] }).box(DARK, 1.9, 0.22, 0.16, { p: [0, 1.02, k * (TL / 2 + 0.2)] }).box(DARK, 0.22, 0.2, 0.44, { p: [0, 0.92, k * (TL / 2 + 0.42)] }).box(BEACON, 0.09, 0.09, 0.05, { p: [0.8, 1.2, k * (TL / 2 + 0.25)] }); for (const z of [-2.5, 2.5]) s.box(DARK, 0.9, 0.36, 0.5, { p: [k * 0.42, 1.2, z] }); for (const z of [-1.55, 1.7]) s.sign(z > 0 ? 'STAND\nBACK. BACK.' : TAG[v]!, 2.1, 1.25, { bg: 'transparent', fg: v === 1 ? '#1f5f9a' : '#ffe9b8' }, { p: [k * (TR + 0.03), TY, z], r: [0, (k * Math.PI) / 2, 0] }); }
  return s.build();
};
const railTanker: PropDef = {
  id: 'rail_tanker', name: 'Replacement Bus Service', value: 2200, hp: 1500, armor: 24, material: 'metal', mass: 20000, fixed: true, burns: true, variants: 3, model: tanker,
  colliders: [{ k: 'cyl', r: TR, h: TL, p: [0, TY, 0], axis: 'z' }, { k: 'box', half: [1.15, 0.55, TL / 2 + 0.2], p: [0, 0.58, 0] }],
  onHit(p, h, w) { torch(p, h, w); brace(h); if (h.source === 'bullet' && h.damage >= 24 && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 5) spill(w, h.point, h.normal, 10); if (lit(p, h, 1.8)) { w.ignite(p); return true; } },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 1.8); if (k < 0) return; if (p.object) { p.object.position.y = p.pos.y + Math.abs(Math.sin(p.state.doom * 27)) * 0.12 * k; p.object.rotation.z = Math.sin(p.state.doom * 19) * 0.035 * k; }
    whine(p, w, k, dt); if (every(p, 'f', 0.045, dt)) w.fx.flame(world(p, 0, TY + TR + 0.5, 0), v3(rand(-2, 2), 8 + k * 6, rand(-2, 2)), 0.6 + k * 0.6);
  },
  onDestroy(p, _h, w) {
    const v = p.variant, c = world(p, 0, TY, 0), n = (p.state.train ?? 0) + 1; bang(w, c, 7, 250, 14); mushroom(w, c, 5.5, 2); w.audio.play('break_metal', { pos: c, gain: 1.3, pitch: 0.5 });
    for (const z of [-2.4, 2.4]) w.after(rand(0.15, 0.4), () => puff(w, world(p, 0, 1.6, z), 4, 'fuel'));
    toss(p, w, `rf-barrel${v}`, () => barrel(sc(), v, true).build(), { vel: v3(rand(-2.5, 2.5), 12, rand(-2.5, 2.5)), spin: 2, burnt: true, burning: true, trail: 'fire', life: 13, mass: 3000, collider: { k: 'cyl', r: TR, h: TL, p: [0, TY, 0], axis: 'z' } });
    for (const z of [-2.55, 2.55]) toss(p, w, `rf-bogie${z}`, () => bogie(sc(), z).build(), { vel: v3(rand(-3, 3), rand(3, 6), 0), spin: 2, burnt: true, life: 12, mass: 900 });
    // the fire runs down the train, one car at a time
    const next = w.near(c, 6.6).filter((q) => q !== p && q.def.id === 'rail_tanker'); if (allow(w, 'rf-smoulder', 5, 5)) smoulder(w, c, 5, 2);
    if (!next.length && n > 2) w.after(0.6, () => brag(w, c.clone().setY(6), 'ALL CHANGE PLEASE', 1200));
    for (const q of next) w.after(0.5, () => { if (!q.alive) return; q.state.train = n; if (q.state.doom === undefined || q.state.doom > 0.7) q.state.doom = q.state.doomLen = 0.7; w.ignite(q); w.audio.play('hiss', { pos: q.center, gain: 1.2, pitch: 1.1 }); });
    return true;
  },
};
export const TANKS: PropDef[] = [storage, sphere, railTanker];
