import * as THREE from 'three';
import type { ColliderSpec, Prop, PropDef, WorldApi } from '../../core/types';
import type { Sculpt, Surf } from '../../core/sculpt';
import { clamp, rand } from '../../core/math';
import { allow, brag, detach, doom, every, sc, smoulder, strut, toss, v3, world, wrapSign } from '../boom/kit';
import { bang, BEACON, BLACK, brace, BULB, burnJet, CONC, counting, DARK, deck, fell, flange, heading, ladder, lit, mushroom, PIPE, RED, spill, STEEL, whine, YEL } from './refinery-kit';

const _ax = v3(), _q = new THREE.Quaternion();
/** Tilt a fixed prop's model about its feet. */
function lean(p: Prop, f: THREE.Vector3, a: number) { if (p.object) p.object.quaternion.setFromAxisAngle(_ax.set(f.z, 0, -f.x), a).multiply(p.quat); }

// ───────────────────────── distillation column ─────────────────────────
const COL = [{ h: 17, r: 1.2, name: 'NOT A\nROCKET' }, { h: 12.6, r: 1.65, name: 'BIG\nKETTLE' }] as const, CUTS = 4;
/** One quarter of the column, in place. */
const colPart = (s: Sculpt, v: number, i: number) => {
  const { h, r } = COL[v]!, L = (h - 1.2) / CUTS, y0 = 1.2 + i * L, y1 = y0 + L, skin: Surf = v ? ['steel', '#d8c9a8'] : STEEL, rr = r * (v && i > 1 ? 0.82 : 1);
  if (!i) { s.cyl(CONC, r + 0.5, r + 0.6, 0.3, { p: [0, 0.15, 0] }, 'y', 12).cyl(DARK, r, r + 0.25, 0.95, { p: [0, 0.75, 0] }, 'y', 18); for (let k = 0; k < 8; k++) { const a = k * 0.785; s.box(PIPE, 0.1, 0.2, 0.1, { p: [Math.cos(a) * (r + 0.36), 0.38, Math.sin(a) * (r + 0.36)] }); } }
  s.cyl(skin, rr, rr, L, { p: [0, y0 + L / 2, 0] }, 'y', 18, true); for (const k of [0.02, 0.5]) s.cyl(k < 0.1 ? DARK : PIPE, rr + 0.04, rr + 0.04, 0.09, { p: [0, y0 + L * k + 0.05, 0] }, 'y', 18, true);
  if (v ? i === 1 : i % 2) s.cyl(RED, rr + 0.015, rr + 0.015, 0.5, { p: [0, y0 + L * 0.75, 0] }, 'y', 18, true);
  if (i < 3) deck(s, y1 - 0.12, rr * 0.9, rr + 0.75, 8); else { s.sphere(skin, rr, { p: [0, y1, 0], s: [1, 0.55, 1] }, 14).cyl(PIPE, 0.22, 0.22, 0.5, { p: [0, y1 + rr * 0.55 + 0.1, 0] }, 'y', 10); deck(s, y1 - 0.5, rr * 0.9, rr + 0.6, 8); s.box(DARK, 0.06, 1.7, 0.06, { p: [-rr * 0.6, y1 + 0.9, 0] }).box(BEACON, 0.2, 0.2, 0.2, { p: [-rr * 0.6, y1 + 1.8, 0] }); }
  ladder(s, y0 + 0.2, y1, rr, i ? 2.4 + i * 0.5 : -1.2); // overhead line down one side, feed nozzles on the other
  s.cyl(PIPE, 0.17, 0.17, L, { p: [r + 0.42, y0 + L / 2, 0] }, 'y', 10); if (i === 3) s.pipe(PIPE, [[0, y1 + rr * 0.55 + 0.3, 0], [0.3, y1 + rr * 0.55 + 0.55, 0], [r + 0.2, y1 + 0.5, 0], [r + 0.42, y1 - 0.1, 0]], 0.17, 12, 8); if (!i) s.pipe(PIPE, [[r + 0.42, 1.25, 0], [r + 0.42, 0.7, 0], [r + 0.42, 0.5, 0.35], [r + 0.42, 0.5, 1.2]], 0.17, 10, 8);
  s.cyl(PIPE, 0.12, 0.12, 0.4, { p: [-rr - 0.15, y0 + L * 0.4, 0] }, 'x', 8); flange(s, DARK, 0.12, [-rr - 0.34, y0 + L * 0.4, 0], 'x');
  for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; s.box(k % 5 ? BULB : ['glow', '#8fe8ff'], 0.13, 0.11, 0.13, { p: [Math.cos(a) * (rr + (i < 3 ? 0.72 : 0.57)), y1 + (i < 3 ? 0.8 : 0.4), Math.sin(a) * (rr + (i < 3 ? 0.72 : 0.57))] }); }
  return s;
};
const colModel = (v: number) => { const s = sc(); for (let i = 0; i < CUTS; i++) colPart(s, v, i); const { h, r, name } = COL[v]!; for (const a of [0, 3.14]) s.add(wrapSign(name, r + 0.03, 1.6, 1.7, 1.2 + (h - 1.2) * 0.135, { bg: '#ffc21a', fg: '#17120f', border: '#17120f' }, a)); return s.build(); };
const tower: PropDef = {
  id: 'distill_tower', name: 'Very Tall Kettle', value: 5000, hp: 3800, armor: 30, material: 'metal', mass: 40000, fixed: true, variants: 2, model: colModel,
  colliders: (v) => [{ k: 'cyl', r: COL[v]!.r + 0.05, h: COL[v]!.h, p: [0, COL[v]!.h / 2, 0] }, { k: 'cyl', r: COL[v]!.r + 0.5, h: 0.3, p: [0, 0.15, 0] }],
  onHit(p, h, w) {
    brace(h); if (h.source === 'bullet' && h.damage >= 40 && (p.state.leaks = (p.state.leaks ?? 0) + 1) < 4) burnJet(w, h.point, h.normal, 3, 0.5);
    if (p.state.doom !== undefined) return h.source !== 'script';
    if (doom(p, h, 2.1)) { p.state.fall = heading(h); w.audio.play('break_metal', { pos: p.pos, gain: 1.4, pitch: 0.4 }); const at = world(p, 0, 1, 0); bang(w, at, 4, 60, 6); return true; }
  },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 2.1); if (k < 0) return; const f = p.state.fall as THREE.Vector3, y = rand(0.6, 2.4);
    lean(p, f, k ** 3 * 0.5 + Math.sin(k * 50) * 0.006); // timber
    if (every(p, 'c', 0.17, dt)) { const at = world(p, rand(-1.2, 1.2), y, rand(-1.2, 1.2)); w.audio.play('clank', { pos: at, gain: 1, pitch: rand(0.35, 0.6) }); w.fx.burst(at, 'sparks', 9, 1.4); w.shake(0.1 + k * 0.25); }
    if (every(p, 'f', 0.05, dt)) w.fx.flame(world(p, rand(-1, 1), 0.9, rand(-1, 1)), v3(rand(-4, 4), rand(1, 5), rand(-4, 4)), 0.9);
  },
  onDestroy(p, h, w) {
    const v = p.variant, { h: H, r } = COL[v]!, f = (p.state.fall as THREE.Vector3 | undefined) ?? heading(h), L = (H - 1.2) / CUTS, base = p.pos.clone();
    bang(w, v3(base.x, 1.6, base.z), 5, 160, 10); smoulder(w, v3(base.x, 0.8, base.z), 7, 1.8);
    fell(p, w, f, 0.5, 0.95, Array.from({ length: CUTS }, (_, i) => { const y = 1.2 + (i + 0.5) * L; return { key: `rf-col${v}${i}`, build: () => colPart(sc(), v, i).build(), y, mass: 3000, collider: { k: 'cyl', r, h: L, p: [0, y, 0] } as ColliderSpec }; }), (y, at) => {
      bang(w, at, y < 4 ? 3.2 : 5, y < 4 ? 100 : 420, 14); w.fx.burst(at, 'dust', 26, 2); w.shake(0.7); w.audio.play('thud', { pos: at, gain: 1.4, pitch: 0.5 }); if (y > 6) mushroom(w, at, 4.5, 2);
    });
    w.after(1.1, () => brag(w, base.clone().addScaledVector(f, 5).setY(4), 'TIMBER (IT WAS STEEL)', 1500)); w.slowmo(0.5, 0.4); return true;
  },
};

// ───────────────────────── flare stack ─────────────────────────
const FH = 11.5, fleg = (i: number, y: number) => { const a = i * 2.094 + 0.52, r = 0.95 - (y / FH) * 0.6; return [Math.sin(a) * r, y, Math.cos(a) * r] as const; };
const flarePart = (s: Sculpt, y0: number, y1: number) => {
  const n = Math.round((y1 - y0) / 1.45), d = (y1 - y0) / n; for (let i = 0; i < 3; i++) { strut(s, i % 2 ? RED : ['paint', '#f3f1ea'], fleg(i, y0), fleg(i, y1), 0.1); for (let k = 0; k < n; k++) { const a = y0 + k * d; strut(s, (k % 2) ? RED : ['paint', '#f3f1ea'], fleg(i, a), fleg(i + 1, a + d), 0.045); strut(s, PIPE, fleg(i, a + d), fleg(i + 1, a + d), 0.045); } }
  return s.cyl(PIPE, 0.19, 0.19, y1 - y0, { p: [0, (y0 + y1) / 2, 0] }, 'y', 10);
};
const flareTop = (s: Sculpt) => { s.cyl(DARK, 0.42, 0.24, 0.9, { p: [0, FH + 0.4, 0] }, 'y', 12, true).cyl(DARK, 0.4, 0.4, 0.08, { p: [0, FH + 0.1, 0] }, 'y', 12).cyl(['glow', '#ff9a2e'], 0.3, 0.2, 0.1, { p: [0, FH + 0.68, 0] }, 'y', 10); deck(s, FH - 0.6, 0.3, 0.95, 8, 0.7); for (let i = 0; i < 4; i++) s.box(i % 2 ? BEACON : BULB, 0.13, 0.13, 0.13, { p: [Math.cos(i * 1.57) * 0.95, FH + 0.15, Math.sin(i * 1.57) * 0.95] }); return s; };
const flareModel = () => {
  const s = sc(); s.box(CONC, 2.5, 0.24, 2.5, { p: [0, 0.12, 0] }); flarePart(s, 0.2, FH); flareTop(s); s.cyl(['paint', '#1f8f9a'], 0.5, 0.5, 1.5, { p: [0, 0.95, 0] }, 'y', 14).sphere(['paint', '#1f8f9a'], 0.5, { p: [0, 1.7, 0], s: [1, 0.4, 1] }, 12);
  return s.box(DARK, 1.5, 0.75, 0.05, { p: [0, 2.35, 0.95] }).sign('PILOT LIGHT.\nPLEASE DO NOT BLOW OUT', 1.42, 0.68, { bg: '#ffc21a', fg: '#17120f', border: '#17120f' }, { p: [0, 2.35, 0.98] }).build();
};
const flare: PropDef = {
  id: 'flare_stack', name: 'Birthday Candle', value: 2400, hp: 900, armor: 24, material: 'metal', mass: 4000, fixed: true, model: flareModel,
  colliders: [{ k: 'cyl', r: 0.6, h: 5, p: [0, 2.5, 0] }, { k: 'cyl', r: 0.42, h: FH - 5, p: [0, 5 + (FH - 5) / 2, 0] }, { k: 'cyl', r: 0.9, h: 0.8, p: [0, FH - 0.2, 0] }, { k: 'box', half: [1.25, 0.12, 1.25], p: [0, 0.12, 0] }],
  onHit(p, h, w) { brace(h); p.state.rage = Math.max(p.state.rage ?? 0, 2.2); if (lit(p, h, 3.4)) { if (!p.state.fall) { p.state.fall = heading(h); w.audio.play('whoosh', { pos: p.center, gain: 1.4, pitch: 0.4 }); w.audio.play('boom_big', { pos: p.center, pitch: 0.6 }); } return true; } },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 3.4), r = (p.state.rage = Math.max(0, (p.state.rage ?? 0) - dt)); if (!p.alive) return; const mad = k >= 0 ? 1 + k * 1.4 : clamp(r * 0.6, 0, 1);
    if (every(p, 'f', mad ? 0.03 : 0.06, dt)) { const t = w.time * 5 + p.uid, sw = k >= 0 ? 7 * k : 0.6; w.fx.flame(world(p, 0, FH + 0.8, 0, _tip), _fl.set(Math.sin(t) * sw + 0.7, 4.5 + mad * 13, Math.cos(t * 0.8) * sw), 0.85 + mad * 0.8); }
    if (k < 0) return; const f = p.state.fall ?? (p.state.fall = v3(1, 0, 0)); lean(p, f, k > 0.55 ? ((k - 0.55) / 0.45) ** 3 * 0.55 + Math.sin(k * 60) * 0.01 : Math.sin(k * 60) * 0.01);
    if (every(p, 'b', 0.3, dt)) { // spitting burning bits over the fence
      const at = world(p, 0, FH + 0.8, 0), a = rand(6.28), d = rand(3, 11), to = v3(p.pos.x + Math.cos(a) * d, 0.5, p.pos.z + Math.sin(a) * d); w.fx.burst(at, 'embers', 18, 2.2); w.audio.play('whoosh', { pos: at, gain: 1, pitch: rand(0.4, 0.8) }); w.shake(0.12);
      for (let i = 0; i < 9; i++) w.after(i * 0.07, () => { const u = i / 8; w.fx.flame(v3(at.x + (to.x - at.x) * u, at.y + (to.y - at.y) * u + Math.sin(u * 3.14) * 4, at.z + (to.z - at.z) * u), v3(0, 0.5, 0), 0.55); }); w.after(0.66, () => bang(w, to, 2.8, 45, 6, 'propane'));
    }
  },
  onDestroy(p, h, w) {
    const f = (p.state.fall as THREE.Vector3 | undefined) ?? heading(h), tip = v3(p.pos.x + f.x * FH * 0.5, FH * 0.85, p.pos.z + f.z * FH * 0.5); bang(w, tip, 7, 160, 11); bang(w, v3(p.pos.x, 1.4, p.pos.z), 5, 160, 9);
    fell(p, w, f, 0.55, 1.1, [[0.2, 4], [4, 8], [8, FH]].map(([a, b], i) => ({ key: `rf-flare${i}`, build: () => { const s = flarePart(sc(), a!, b!); if (i === 2) flareTop(s); return s.build(); }, y: (a! + b!) / 2, mass: 500 })), (y, at) => { bang(w, at, y > 8 ? 7 : 4, y > 8 ? 320 : 120, 11); w.fx.burst(at, 'dust', 14, 1.6); });
    burnJet(w, v3(p.pos.x, 1.2, p.pos.z), v3(0, 1, 0), 4.5, 1.3); w.after(1.2, () => brag(w, v3(p.pos.x + f.x * 4, 4, p.pos.z + f.z * 4), 'MAKE A WISH', 800)); return true;
  },
};
const _tip = v3(), _fl = v3();

// ───────────────────────── pumpjack ─────────────────────────
const BY = 3.25, CR = 0.5, CY = 1.35, CZ = -1.95, TAIL = 2.0;
const HEAD: Surf = ['paint', '#1f8f9a'];
const beam = () => {
  const s = sc('beam'); s.box(YEL, 0.3, 0.34, 4.5, { p: [0, 0.1, 0.1] }).box(DARK, 0.5, 0.3, 0.4, { p: [0, -0.05, 0] }).box(DARK, 0.7, 0.16, 0.2, { p: [0, -0.05, -TAIL] });
  s.profile(HEAD, [[2.1, 0.55], [2.5, 0.5], [2.72, 0.1], [2.78, -0.4], [2.7, -0.9], [2.5, -1], [2.35, -0.5], [2.1, -0.2]], 0.42); for (const k of [-1, 1]) { s.cyl(['ceramic', '#fff'], 0.1, 0.1, 0.03, { p: [k * 0.22, 0.22, 2.42] }, 'x', 12).cyl(BLACK, 0.045, 0.045, 0.04, { p: [k * 0.225, 0.2, 2.45] }, 'x', 8); strut(s, YEL, [k * 0.13, 0.25, -1.9], [k * 0.13, 0.55, 0], 0.06); strut(s, YEL, [k * 0.13, 0.55, 0], [k * 0.13, 0.3, 2], 0.06); }
  return s.box(BULB, 0.14, 0.1, 0.14, { p: [0, 0.66, 0] }).build();
};
const crank = () => { const s = sc('crank'); for (const k of [-1, 1]) s.box(DARK, 0.1, 1.5, 0.3, { p: [k * 0.42, -0.25, 0] }).profile(RED, [[-0.55, -0.3], [0.55, -0.3], [0.42, -1.05], [0, -1.25], [-0.42, -1.05]], 0.2, { p: [k * 0.44, 0, 0] }); return s.cyl(PIPE, 0.09, 0.09, 1.1, undefined, 'x', 8).cyl(PIPE, 0.06, 0.06, 1, { p: [0, CR, 0] }, 'x', 6).build(); };
const rods = () => { const s = sc('rod'); for (const k of [-1, 1]) s.box(YEL, 0.07, 1, 0.09, { p: [k * 0.33, 0.5, 0] }); return s.build(); };
const jackBase = (s: Sculpt) => {
  s.box(CONC, 1.5, 0.2, 5.2, { p: [0, 0.1, -0.35] }).box(DARK, 1.2, 0.14, 4.6, { p: [0, 0.27, -0.5] }); for (const k of [-1, 1]) { strut(s, YEL, [k * 0.55, 0.3, 0.75], [k * 0.16, BY - 0.1, 0.02], 0.13); strut(s, YEL, [k * 0.55, 0.3, -0.75], [k * 0.16, BY - 0.1, -0.02], 0.13); strut(s, YEL, [k * 0.42, 1.2, 0.5], [k * 0.42, 1.2, -0.5], 0.07); } s.box(YEL, 0.9, 0.07, 0.07, { p: [0, 1.2, 0.5] });
  s.rbox(HEAD, 0.6, 0.95, 0.8, 0.05, { p: [0, 0.85, CZ] }, 1).rbox(['paint', '#e8622a'], 0.7, 0.6, 0.8, 0.06, { p: [0, 0.66, CZ - 0.9] }, 1).cyl(DARK, 0.32, 0.32, 0.12, { p: [0.42, 0.8, CZ - 0.9] }, 'x', 14); // well head
  return s.cyl(DARK, 0.3, 0.34, 0.24, { p: [0, 0.3, 2.62] }, 'y', 12).cyl(RED, 0.15, 0.15, 0.8, { p: [0, 0.75, 2.62] }, 'y', 10).cyl(PIPE, 0.09, 0.09, 1, { p: [0.45, 0.8, 2.62] }, 'x', 8).box(CONC, 0.9, 0.2, 0.9, { p: [0, 0.1, 2.62] });
};
const jackModel = () => { const s = jackBase(sc()); for (const k of [-1, 1]) s.sign('NODDING IS\nCONSENT', 1.2, 0.42, { bg: '#ffc21a', fg: '#17120f' }, { p: [k * 0.36, 0.95, CZ], r: [0, (k * Math.PI) / 2, 0], s: 0.6 }); return s.add(beam(), { p: [0, BY, 0] }).add(crank(), { p: [0, CY, CZ] }).add(rods(), { p: [0, CY, CZ] }).add(sc('line').cyl(PIPE, 0.025, 0.025, 1, { p: [0, 0.5, 0] }, 'y', 5).build(), { p: [0, 1.1, 2.62] }).build(); };
/** Four-bar linkage, near enough: crank pin sets the beam, the rods stretch to fit. */
function nod(p: Prop, t: number) {
  const st = p.state, o = p.object; if (!o) return; const m = (st.rig ??= { b: o.getObjectByName('beam'), c: o.getObjectByName('crank'), r: o.getObjectByName('rod'), l: o.getObjectByName('line') }) as Record<'b' | 'c' | 'r' | 'l', THREE.Object3D | undefined>; if (!m.b || !m.c || !m.r || !m.l) return;
  const py = CY + Math.cos(t) * CR, pz = CZ + Math.sin(t) * CR, a = Math.asin((Math.cos(t) * CR) / TAIL), ty = BY + Math.sin(a) * TAIL, tz = -Math.cos(a) * TAIL, dy = ty - py, dz = tz - pz;
  m.b.rotation.x = a; m.c.rotation.x = t; m.r.position.y = py; m.r.position.z = pz; m.r.rotation.x = Math.atan2(dz, dy); m.r.scale.y = Math.hypot(dy, dz); m.l.scale.y = Math.max(0.1, BY - Math.sin(a) * 2.65 - 0.9 - 1.1);
}
const jack: PropDef = {
  id: 'pumpjack', name: 'Enthusiastic Nodder', value: 1600, hp: 700, armor: 24, material: 'metal', mass: 5000, fixed: true, model: jackModel,
  colliders: [{ k: 'box', half: [0.6, 0.55, 2.4], p: [0, 0.55, -0.6] }, { k: 'box', half: [0.35, 1.15, 0.5], p: [0, 2.2, 0] }, { k: 'box', half: [0.22, 0.3, 2.6], p: [0, BY + 0.05, 0.2] }, { k: 'cyl', r: 0.3, h: 1.2, p: [0, 0.6, 2.62] }],
  onSpawn(p) { p.state.t = p.uid * 1.7; p.state.v = 1.5; nod(p, p.state.t); },
  onHit(p, h, w) { brace(h); p.state.v = Math.min(16, p.state.v + 1.5 + Math.min(4, h.damage / 60)); w.audio.play('squeak', { pos: p.center, gain: 0.7, pitch: 0.6 + p.state.v * 0.05 }); if (lit(p, h, 1.8)) return true; },
  onUpdate(p, dt, w) {
    const k = counting(p, dt, w, 1.8); if (!p.alive) return; if (k >= 0) { p.state.v = 14 + k * 22; if (every(p, 'q', 0.14, dt)) { w.audio.play('squeak', { pos: p.center, gain: 1, pitch: 0.8 + k }); w.fx.burst(world(p, 0, BY, 0), 'sparks', 8, 1.3); w.fx.smoke(world(p, 0, 1.2, CZ), v3(0, 2, 0), 0.8, 0x1c1a19, 1.4); } } else p.state.v += (1.5 - p.state.v) * Math.min(1, dt * 0.35);
    p.state.t += p.state.v * dt; nod(p, p.state.t);
  },
  onDestroy(p, _h, w) {
    const c = p.center.clone(), well = world(p, 0, 0.7, 2.62); bang(w, c, 5.5, 200, 11); w.audio.play('break_metal', { pos: c, gain: 1.2, pitch: 0.6 });
    detach(p, w, 'beam', { vel: v3(rand(-2, 2), 14, rand(2, 5)).applyQuaternion(p.quat), spinV: v3(rand(3, 5), 0, 1).applyQuaternion(p.quat), burning: true, trail: 'fire', life: 11, mass: 700 }); detach(p, w, 'crank', { up: 9, out: 6, spin: 9, trail: 'smoke', life: 9, mass: 400 });
    toss(p, w, 'rf-jack', () => jackBase(sc()).build(), { vel: v3(rand(-1, 1), 3, rand(-1, 1)), spin: 0.6, burnt: true, burning: true, life: 13, mass: 2000 }); gusher(w, well); return true;
  },
};
/** Black gold, then briefly orange gold. */
function gusher(w: WorldApi, at: THREE.Vector3) {
  if (!allow(w, 'rf-gush', 3, 4)) return; const c = at.clone(); w.audio.play('splash', { pos: c, gain: 1.4, pitch: 0.4 }); w.shake(0.5);
  for (let i = 0; i < 34; i++) w.after(i * 0.055, () => { const u = v3(rand(-1.3, 1.3), rand(11, 15), rand(-1.3, 1.3)); w.fx.smoke(c, u, 0.7, 0x0b0908, 1.3); if (i % 2) spill(w, c, u.normalize(), 7); });
  w.after(1.9, () => { bang(w, c.clone().setY(3.5), 5, 140, 10); burnJet(w, c, v3(0, 1, 0), 3.6, 1.5); brag(w, c.clone().setY(5), 'STRUCK OIL', 700); });
}
export const TOWERS: PropDef[] = [tower, flare, jack];
