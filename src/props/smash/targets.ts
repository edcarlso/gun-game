import * as THREE from 'three';
import { deal, FATE, SCALE, SIXES, Song, strike, type Tune, TUNES } from '../../core/tunes';
import type { ColliderSpec, HitInfo, Prop, PropDef, WorldApi } from '../../core/types';
import { dot, fill, line, poly, star, tile, txt } from './atlas';
import { curve, kit, type Pt } from './kit';
import { detach, knock, local, pick, rand, smash, spun, streak, upright } from './util';

const lathe = (p: readonly Pt[], seg: number) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), seg);
const rings = (g: CanvasRenderingContext2D, x: number, y: number, r: number, cs: string[]) => cs.forEach((c, i) => dot(g, x, y, r * (1 - i / cs.length), c));
tile('tgt0', 192, 256, (g, w, h) => { fill(g, w, h, '#fbf6e6'); rings(g, w / 2, h / 2, w * 0.45, ['#1a1a1a', '#f4f4f0', '#1f86e0', '#1f86e0', '#e8202c', '#e8202c', '#ffd21f']); for (let i = 1; i < 7; i++) { g.strokeStyle = '#00000055'; g.lineWidth = 1.5; g.beginPath(); g.arc(w / 2, h / 2, w * 0.45 * (i / 7), 0, 7); g.stroke(); } line(g, '#111', 2, w / 2 - 7, h / 2, w / 2 + 7, h / 2); line(g, '#111', 2, w / 2, h / 2 - 7, w / 2, h / 2 + 7); txt(g, 'AIM HERE-ISH', w / 2, h * 0.93, w * 0.8, 18, '#1a1a1a'); txt(g, 'NO. 9', w / 2, h * 0.07, w * 0.4, 16, '#1a1a1a'); });
tile('tgt1', 192, 256, (g, w, h) => { // a toaster with previous convictions
  fill(g, w, h, '#f2deb0'); txt(g, 'WANTED', w / 2, h * 0.11, w * 0.86, 44, '#4a2a10'); g.fillStyle = '#4a2a10'; g.fillRect(16, h * 0.2, w - 32, 4); poly(g, '#b8792c', w * 0.3, h * 0.3, w * 0.45, h * 0.27, w * 0.45, h * 0.42, w * 0.3, h * 0.42); poly(g, '#b8792c', w * 0.55, h * 0.27, w * 0.7, h * 0.3, w * 0.7, h * 0.42, w * 0.55, h * 0.42);
  g.fillStyle = '#8d99a6'; g.beginPath(); g.roundRect(w * 0.17, h * 0.38, w * 0.66, h * 0.33, 22); g.fill(); g.fillStyle = '#3a424c'; g.fillRect(w * 0.17, h * 0.67, w * 0.66, 12); for (const s of [-1, 1]) { dot(g, w / 2 + s * 24, h * 0.5, 13, '#fff'); dot(g, w / 2 + s * 21, h * 0.51, 6, '#c01020'); line(g, '#1a1a1a', 7, w / 2 + s * 40, h * 0.425, w / 2 + s * 11, h * 0.46); } g.strokeStyle = '#1a1a1a'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * 0.65, 20, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  txt(g, 'FOR BURNING', w / 2, h * 0.81, w * 0.8, 24, '#4a2a10'); txt(g, 'REWARD: $10', w / 2, h * 0.91, w * 0.7, 20, '#a02010');
});
tile('tgt2', 192, 256, (g, w, h) => { fill(g, w, h, '#12203a'); g.strokeStyle = '#35e0ff'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { line(g, '#1d3a5e', 2, i * w / 8, 0, i * w / 8, h); line(g, '#1d3a5e', 2, 0, i * h / 8, w, i * h / 8); } star(g, w / 2, h / 2, w * 0.44, '#ff2f7a', 5, 0.55); star(g, w / 2, h / 2, w * 0.32, '#ffffff', 5, 0.55); star(g, w / 2, h / 2, w * 0.2, '#ff2f7a', 5, 0.6); dot(g, w / 2, h / 2, w * 0.066, '#ffd21f'); txt(g, 'STAR QUALITY', w / 2, h * 0.93, w * 0.8, 18, '#35e0ff'); });
tile('gong', 128, 128, (g, w, h) => { fill(g, w, h, '#ff5a14'); rings(g, w / 2, h / 2, w * 0.5, ['#ff5a14', '#ffffff', '#ff5a14', '#ffffff', '#e01020']); });
tile('spin', 128, 128, (g, w, h) => { fill(g, w, h, '#ffd21f'); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.fillStyle = '#16181e'; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w * 0.5, a, a + 0.52); g.fill(); } dot(g, w / 2, h / 2, w * 0.2, '#e01020'); });
tile('pop0', 128, 192, (g, w, h) => { fill(g, w, h, '#e01f34'); rings(g, w / 2, h * 0.36, w * 0.37, ['#ffffff', '#e01f34', '#ffffff', '#e01f34']); txt(g, 'NOPE', w / 2, h * 0.7, w * 0.62, 30, '#fff'); });
tile('pop1', 128, 192, (g, w, h) => { fill(g, w, h, '#1f8fff'); rings(g, w / 2, h * 0.34, w * 0.37, ['#ffd21f', '#1f8fff', '#ffd21f', '#1f8fff']); txt(g, 'MISSED', w / 2, h * 0.7, w * 0.62, 30, '#ffd21f'); });
tile('pop2', 128, 192, (g, w, h) => { fill(g, w, h, '#22b84e'); rings(g, w / 2, h * 0.34, w * 0.37, ['#ffffff', '#22b84e', '#ffffff', '#22b84e']); txt(g, 'RUDE', w / 2, h * 0.7, w * 0.62, 30, '#fff'); });
tile('hazard', 128, 32, (g, w, h) => { fill(g, w, h, '#ffc800'); for (let i = -1; i < 7; i++) poly(g, '#16181e', i * 24, h, i * 24 + 12, h, i * 24 + 28, 0, i * 24 + 16, 0); });

// ── paper on a timber stand ──
const AIM = 1.42;
function paper(v: number) {
  const k = kit(), w: [string, string] = ['#b98448', '#94632f']; for (const x of [-1, 1]) k.plain('satin', w[0], new THREE.BoxGeometry(0.045, 1.86, 0.035), { p: [x * 0.31, 0.95, -0.02] }).plain('satin', w[1], new THREE.BoxGeometry(0.06, 0.05, 0.62), { p: [x * 0.31, 0.025, 0] }).plain('satin', w[1], new THREE.BoxGeometry(0.035, 0.5, 0.035), { p: [x * 0.31, 0.22, 0.13], r: [-0.62, 0, 0] });
  k.plain('satin', w[1], new THREE.BoxGeometry(0.72, 0.05, 0.035), { p: [0, 1.87, -0.02] }).plain('satin', w[1], new THREE.BoxGeometry(0.62, 0.045, 0.03), { p: [0, 0.92, -0.02] });
  // Slightly bowed sheet: a dead-flat one looks like a sign.
  const s = new THREE.PlaneGeometry(0.62, 0.84, 6, 1), p = s.attributes.position!; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) * 5) * 0.022); s.computeVertexNormals(); const b = s.clone(); b.rotateY(Math.PI); k.art('matte', `tgt${v}`, s, { p: [0, AIM, 0.002] }).plain('matte', '#e8e0c8', b, { p: [0, AIM, 0.001] }); for (const x of [-1, 1]) k.plain('satin', '#e01f34', new THREE.BoxGeometry(0.03, 0.05, 0.02), { p: [x * 0.24, AIM + 0.41, 0.012] }); return k.build();
}
function score(p: Prop, h: HitInfo, w: WorldApi) {
  if (h.source !== 'bullet') return; const q = local(p, h.point), d = Math.hypot(q.x, q.y - AIM); w.fx.burst(h.point, 'paper', 3, 0.5);
  if (d < 0.052) { w.audio.play('bell', { pos: h.point, gain: 0.9 }); w.bonus(h.point, 'BULLSEYE', 25); if (streak(w, 'bull', 5) === 3) w.bonus(h.point, 'SHOW-OFF', 100); p.hp = Math.min(p.hp, h.damage); }
  else if (d < 0.13) { w.audio.play('ding', { pos: h.point, gain: 0.5 }); w.bonus(h.point, 'NICE', 8); } else if (d < 0.27) w.bonus(h.point, 'ON PAPER', 2); else if (!p.state.m) { p.state.m = 1; w.bonus(h.point, 'WARNING SHOT', 1); }
}

// ── reactive steel ──
tile('splat', 64, 64, (g, w, h) => { // lead splash: a bright star of bare metal round a dark dimple
  for (let i = 0; i < 17; i++) { const a = i * 2.4, l = w * (0.26 + ((i * 7919) % 11) / 11 * 0.2), c = Math.cos(a), q = Math.sin(a); poly(g, i % 3 ? '#8d9298' : '#5d636b', w / 2 - q * 3.4, h / 2 + c * 3.4, w / 2 + c * l, h / 2 + q * l, w / 2 + q * 3.4, h / 2 - c * 3.4); }
  dot(g, w / 2, h / 2, w * 0.2, '#aeb4bb'); dot(g, w / 2, h / 2, w * 0.13, '#3d424a');
});
/**
 * Target sizes, all AR500 plate. 0 stands on its own A-frame; 1-4 hang from a bar and swing; 5 sits on a rack and drops to one hit;
 * 6 is a dueling-tree paddle that flips to the other side of the post. `y` is the plate centre in prop space, `pivot` where it hinges.
 */
interface Plate { r: number; y: number; pivot: number; x?: number; square?: boolean; /** MIDI, the lowest it goes. An octave and it is through. */ low: number; mass: number }
const hung = (r: number, chain: number, low: number, mass: number, square = false): Plate => ({ r, y: r, pivot: r * 2 + chain, low, mass, square });
export const STEEL_PLATES: readonly Plate[] = [{ r: 0.3, y: 0.86, pivot: 1.46, low: 75, mass: 9 }, hung(0.34, 0.17, 74, 11), hung(0.25, 0.17, 78, 6), hung(0.17, 0.2, 83, 3), hung(0.27, 0.12, 77, 5, true), { r: 0.105, y: 0.125, pivot: 0, low: 84, mass: 1.5 }, { r: 0.14, y: 0.14, pivot: 0.14, x: 0.3, low: 80, mass: 2 }];
const THICK = 0.024;
function steel(v: number) {
  const P = STEEL_PLATES[v]!, g = new THREE.Group(), c = kit(), y = P.y - P.pivot, x = P.x ?? 0, seg = P.square ? 4 : 28, R = P.r;
  if (!v) {
    const k = kit(); for (const s of [-1, 1]) { k.plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.018, 0.022, 1.52, 7), { p: [s * 0.42, 0.74, 0.17], r: [-0.23, 0, s * 0.05] }).plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.018, 0.022, 1.52, 7), { p: [s * 0.42, 0.74, -0.17], r: [0.23, 0, s * 0.05] }).plain('satin', '#ffc800', new THREE.SphereGeometry(0.034, 8, 6), { p: [s * 0.385, 1.48, 0] }); }
    g.add(k.plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.02, 0.02, 0.84, 8).rotateZ(Math.PI / 2), { p: [0, 1.47, 0] }).build());
  }
  const turn = P.square ? 0 : Math.PI / 4;
  c.plain('foil', '#6d747d', new THREE.CylinderGeometry(R, R, THICK, seg).rotateX(Math.PI / 2).rotateZ(turn), { p: [x, y, 0] });
  // White paint, red heart, on both faces: it has to read as "shoot this" on a phone at 18 m.
  for (const q of [-1, 1]) for (const [k, col] of [[0.95, '#f6f3ea'], [0.55, '#e8202c'], [0.2, '#f6f3ea']] as const) c.plain('satin', col, new THREE.CircleGeometry(R * k, seg, P.square ? Math.PI / 2 : 0), { p: [x, y, q * (THICK / 2 + 0.0015 + (1 - k) * 0.002)], r: [0, q > 0 ? 0 : Math.PI, 0] });
  if (v < 5) { const top = y + R * (P.square ? 0.94 : 0.9), n = Math.max(2, Math.round(-top / 0.034)); for (const s of P.square ? [0] : [-1, 1]) for (let i = 0; i <= n; i++) c.plain('foil', '#c4cad2', new THREE.TorusGeometry(0.02, 0.0055, 4, 7), { p: [s * R * 0.42, top * (i / n), 0], r: [0, i % 2 ? 1.57 : 0, 0], s: [0.8, 1.25, 1] }); }
  else if (v === 5) c.plain('foil', '#2b2f37', new THREE.BoxGeometry(0.05, 0.03, 0.05), { p: [0, 0.015, 0] });
  else c.plain('foil', '#c4cad2', new THREE.BoxGeometry(0.14, 0.05, 0.018), { p: [0.11, 0, 0] }).plain('foil', '#2b2f37', new THREE.CylinderGeometry(0.042, 0.042, 0.1, 10), { p: [0, 0, 0] });
  const d = c.build(); d.name = 'plate'; d.position.y = P.pivot; g.add(d); return g;
}
const steelCols = (v: number): ColliderSpec[] => {
  const P = STEEL_PLATES[v]!, o: ColliderSpec[] = [P.square ? { k: 'box', half: [P.r * 0.707, P.r * 0.707, 0.025], p: [0, P.y, 0], rz: Math.PI / 4 } : { k: 'cyl', r: P.r, h: 0.05, p: [P.x ?? 0, P.y, 0], axis: 'z' }];
  if (!v) o.push({ k: 'box', half: [0.44, 0.03, 0.03], p: [0, 1.47, 0] }, { k: 'box', half: [0.03, 0.72, 0.2], p: [0.42, 0.72, 0] }, { k: 'box', half: [0.03, 0.72, 0.2], p: [-0.42, 0.72, 0] });
  return o;
};
/** Stick a splash mark on the plate itself so it swings (and eventually leaves) with it. One mesh per plate, eight marks. */
const MARKS = 8;
function mark(p: Prop, h: HitInfo) {
  const P = STEEL_PLATES[p.variant]!, d = spun(p, 'plate'); if (!d) return; const q = local(p, h.point), n = h.normal.clone().applyQuaternion(p.quat.clone().invert()), x = q.x, y = q.y - P.pivot;
  if (Math.hypot(x - (P.x ?? 0), q.y - P.y) > P.r * (P.square ? 0.75 : 0.98) || Math.abs(n.z) < 0.5) return;
  let m = p.state.marks as THREE.Mesh | undefined;
  if (!m) { const g = kit().art('decal', 'splat', new THREE.PlaneGeometry(1, 1)).build().children[0] as THREE.Mesh, one = g.geometry, all = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(one.attributes)) { const src = (a as THREE.BufferAttribute).array, out = new Float32Array(src.length * MARKS); for (let i = 0; i < MARKS; i++) out.set(src, i * src.length); all.setAttribute(k, new THREE.BufferAttribute(k === 'position' ? out.fill(0) : out, (a as THREE.BufferAttribute).itemSize)); } m = p.state.marks = new THREE.Mesh(all, g.material); m!.frustumCulled = false; m!.receiveShadow = true; d.add(m!); }
  const f = n.z > 0 ? 1 : -1, z = f * (THICK / 2 + 0.006), s = Math.min(0.075, P.r * 0.42) * rand(0.85, 1.15), a = rand(6.28), c = Math.cos(a) * s, e = Math.sin(a) * s, pos = m!.geometry.attributes.position!, nor = m!.geometry.attributes.normal!, i0 = ((p.state.mk = (p.state.mk ?? -1) + 1) % MARKS) * 6;
  ([[-1, 1], [-1, -1], [1, 1], [-1, -1], [1, -1], [1, 1]] as const).forEach(([u, w], i) => { pos.setXYZ(i0 + i, x + (u * c - w * e) * f, y + u * e + w * c, z); nor.setXYZ(i0 + i, 0, 0, f); }); pos.needsUpdate = nor.needsUpdate = true;
}
/** The best noise in the game. Carries further than physics says it should, because hearing it is the point. */
function ring(at3: THREE.Vector3, w: WorldApi, midi: number, k = 1, delay = 0) { const t = strike(midi); w.audio.play(t.s, { pos: at3, gain: 1.15 * k * Math.min(2.4, Math.max(1, at3.distanceTo(w.playerPos) / 6)), pitch: t.pitch, delay }); }
/** Everything that has a tune in this level, for good, so that no two neighbours get the same. The rack and each tree have one between them. */
const bands = new WeakMap<WorldApi, { at: THREE.Vector3; tune: Tune; key: string; song: Song }[]>();
function songOf(p: Prop, w: WorldApi): Song {
  let all = bands.get(w); if (!all) bands.set(w, (all = [])); const v = p.variant, key = v === 5 ? 'rack' : v === 6 ? `tree${p.pos.x.toFixed(1)},${p.pos.z.toFixed(1)}` : `${p.uid}`, i = all.findLastIndex((x) => x.key === key), had = all[i]?.song; if (had && !had.done) return had;
  const tune = deal(v === 5 ? SIXES : TUNES, new Set(all.filter((x) => x.at.distanceTo(p.pos) < 6).map((x) => x.tune))), song = new Song(tune); all.push({ at: p.pos.clone(), tune, key, song }); return song;
}
/** Anything heavier than this has no patience for music. */ const LIGHT = 26;
/** Fresh starts a plate that has been paid for puts up with. */ const AGAIN = 2;
/** Seconds one plate may cost the clock, and how long he may be gone in between: that is a new magazine. */ const TREAT = 12, REST = 3;
const WHITE_STEEL = [0xf6f3ea, 0xe8202c, 0x8f98a4];
/** Paid for on the fifth hit whoever he is, and then something light may play the tune out: `encore`. It goes on the last note, or as soon as he is plainly not playing. */
function steelHit(p: Prop, h: HitInfo, w: WorldApi): boolean {
  if (h.source === 'script') return false; if (h.source === 'fire') return true;
  const s = p.state, P = STEEL_PLATES[p.variant]!, v = p.variant, li = h.dir.clone().applyQuaternion(p.quat.clone().invert()), big = h.source === 'blast' || h.damage >= 200, light = h.source === 'bullet' && h.damage <= LIGHT && !h.foe, volley = s.hit === w.time, since = w.time - (s.hit ?? w.time);
  const song = (v === 6 ? songOf(p, w) : (s.song ??= songOf(p, w))) as Song, note = song.hit(w.time, v === 5), k = P.low + Math.floor((12 - Math.max(...song.tune)) / 2);
  s.hit = w.time; s.n = (s.n ?? 0) + (h.damage >= 60 ? 2 : 1); if (h.source === 'bullet') mark(p, h); if (note) ring(h.point, w, k + note.n, song.done ? 1.25 : 1, note.wait);
  w.fx.burst(h.point, 'sparks', song.done ? 26 : 9, 1, h.normal); w.fx.light(h.point.clone().addScaledVector(h.normal, 0.3), 0xfff0c0, 3, 5, 0.09);
  const due = s.n >= 5, first = !s.paid && (due || big || song.done), back = song.i === 1 && !!note; if (back && s.paid) s.again = (s.again ?? 0) + 1; const lost = back && (song.last < 4 || s.again > AGAIN); // at the first note again, and he never got far or never will
  const spent = s.paid && since < REST ? Math.min(since, TREAT - (s.spent ?? 0)) : 0; s.spent = (s.spent ?? 0) + spent; if (due && light && v < 5 && (s.paid || !(song.done || volley || lost))) { w.encore(p, h, spent); if (first) w.bonus(h.point, 'GONG SHOW', 40); s.paid = true; }
  if (v === 5 || big || song.done || (due && (v === 6 || !light || volley || lost))) {
    const o = detach(p, 'plate'); if (o) w.debris(o, { vel: v === 5 && !big ? new THREE.Vector3(h.dir.x * 2, 1.4, h.dir.z * 2) : knock(h, 5, song.done ? 5.5 : 3.4), spin: v === 5 ? new THREE.Vector3(h.dir.z * 9, 0, -h.dir.x * 9) : undefined, mass: P.mass, life: 9 }); s._plate = undefined;
    if (P.r > 0.2 && !song.done) w.audio.play('bell', { pos: h.point, gain: 1, pitch: 0.55 }); const at3 = h.point.clone(); w.after(0.55, () => w.audio.play('clank', { pos: at3, gain: 0.8, pitch: 0.75 + (0.35 - P.r) * 1.5 }));
    if (v === 5) { const n = streak(w, 'rack', 3.5); w.bonus(h.point, n === 6 ? 'CLEAN SWEEP' : 'TING', n === 6 ? 100 : 5 * Math.min(n, 6), n > 1 && n < 6); if (n === 6) w.after(0.5, () => w.audio.play('ui_fanfare', { gain: 0.5 })); }
    else { if (first) w.bonus(h.point, big ? 'STEEL YEETED' : v === 6 ? 'TIMBER' : 'GONG SHOW', 40, song.done); if (song.done) w.bonus(h.point, 'TAKE A BOW', 20); }
    w.destroy(p, h); return true;
  }
  if (!due) w.bonus(h.point, pick(['DING', 'DONG', 'CLANG', 'PING']), 3 + s.n * 2, s.n > 1); // the first one says it, after that he is listening
  if (v === 6) { s.side = s.side ? 0 : 1; s.turn = 1; return true; }
  // Light plates fly, heavy ones sway; an off-centre hit also twists the plate on its chains.
  const kick = Math.min(7.8, (4.2 + h.damage * 0.05) * Math.sqrt(8 / P.mass)) * (light && s.n > 2 ? 0.6 : 1) /* hold still, he is playing */; s.v = Math.max(-7.8, Math.min(7.8, (s.v ?? 0) + (li.z > 0 ? -1 : 1) * kick)); s.tv = (s.tv ?? 0) + (local(p, h.point).x / P.r) * (li.z > 0 ? -1 : 1) * 9; return true;
}
type Posable = Prop & { body: { setRotation(q: THREE.Quaternion, wake: boolean): void }; sync(): void };
const UP = new THREE.Vector3(0, 1, 0);
function swing(p: Prop, dt: number, w: WorldApi) {
  const s = p.state, song = s.song as Song | undefined;
  if (song?.lapse(w.time) && song.last > 1) { w.audio.play('clank', { pos: p.center, gain: 0.4, pitch: 0.42 }); s.v = (s.v ?? 0) * 0.3; s.tv = (s.tv ?? 0) * 0.3; } // oh well
  if (s.turn !== undefined) { // paddle whips round the post, collider and all
    s.ry ??= 2 * Math.atan2(p.quat.y, p.quat.w); s.turn = Math.max(0, s.turn - dt * 4.5); const e = 1 - s.turn ** 2; const q = p as Posable;
    q.quat.setFromAxisAngle(UP, s.ry + Math.PI * (s.side ? e : 1 - e)); q.body.setRotation(q.quat, false); q.sync(); if (!s.turn) s.turn = undefined; return;
  }
  if (!s.v && !s.a && !s.tv && !s.t) return; const d = spun(p, 'plate'); if (!d) return;
  s.v = (s.v ?? 0) - Math.sin(s.a ?? 0) * 38 * dt; s.v *= 1 - 0.75 * dt; s.a = (s.a ?? 0) + s.v * dt; if (Math.abs(s.a) > 2.4) { s.a = Math.sign(s.a) * 2.4; s.v *= -0.4; }
  s.tv = ((s.tv ?? 0) - (s.t ?? 0) * 150 * dt) * (1 - 1.6 * dt); s.t = (s.t ?? 0) + s.tv * dt;
  if (Math.abs(s.a) + Math.abs(s.t) < 0.005 && Math.abs(s.v) + Math.abs(s.tv) < 0.03) s.a = s.v = s.t = s.tv = 0; d.rotation.set(s.a, s.t, 0, 'XYZ');
}

// ── spinner ──
const HUB = 1.15;
function spinner() {
  const k = kit(); k.plain('foil', '#3a3f49', new THREE.BoxGeometry(0.5, 0.03, 0.4), { p: [0, 0.015, 0] }).crate('satin', 'hazard', 0.51, 0.02, 0.41, { p: [0, 0.018, 0] }); for (const s of [-1, 1]) k.plain('foil', '#5a616d', new THREE.BoxGeometry(0.035, 1.16, 0.05), { p: [s * 0.19, 0.6, 0] }).plain('foil', '#5a616d', new THREE.BoxGeometry(0.03, 0.4, 0.03), { p: [s * 0.19, 0.17, 0.09], r: [-0.5, 0, 0] }); k.plain('foil', '#d8dde4', new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8).rotateZ(Math.PI / 2), { p: [0, HUB, 0] }); const g = k.build(), a = kit();
  a.plain('foil', '#c4cad2', new THREE.BoxGeometry(0.03, 0.66, 0.022)).plain('foil', '#22252c', new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10).rotateZ(Math.PI / 2)); for (const [y, r] of [[0.33, 0.13], [-0.3, 0.095]] as const) for (const q of [-1, 1]) a.disc('foil', 'spin', r, { p: [0, y, q * 0.013], r: [0, q > 0 ? 0 : Math.PI, 0] }, 20).plain('foil', '#8f98a4', new THREE.CylinderGeometry(r, r, 0.024, 20, 1, true).rotateX(Math.PI / 2), q > 0 ? { p: [0, y, 0] } : { p: [0, y, 0], s: 0.99 }); const s = a.build(); s.name = 'spin'; s.position.y = HUB; g.add(s); return g;
}
function spinHit(p: Prop, h: HitInfo, w: WorldApi): boolean {
  if (h.source === 'script') return false; if (h.source === 'fire') return true; const s = p.state, q = local(p, h.point), top = q.y > HUB ? 1 : -1; s.n = (s.n ?? 0) + 1; s.w = (s.w ?? 0) + (h.source === 'blast' ? 40 : top * Math.min(18, 7 + h.damage * 0.12) * (s.w && Math.sign(s.w) !== top ? -0.8 : 1) * (h.dir.z * new THREE.Vector3(0, 0, 1).applyQuaternion(p.quat).z > 0 ? 1 : -1));
  const off = Math.abs(s.w) > 34 || s.n >= 6; ring(h.point, w, 84 + SCALE[off ? 7 : s.n - 1]!, 0.8); w.fx.burst(h.point, 'sparks', 5, 0.8);
  if (off) { w.bonus(h.point, 'DIZZY', 50); const o = detach(p, 'spin'); if (o) w.debris(o, { vel: knock(h, 4, 9), spin: new THREE.Vector3(s.w, 0, 0), mass: 4 }); w.audio.play('whoosh', { pos: h.point }); w.destroy(p, h); } else w.bonus(h.point, 'WHEEE', s.n * 3); return true;
}

// ── pop-up ──
function popup(v: number) {
  const k = kit(); k.plain('satin', '#30343d', new THREE.BoxGeometry(0.56, 0.16, 0.3), { p: [0, 0.08, -0.02] }).panel('satin', 'hazard', 0.56, 0.12, { p: [0, 0.08, 0.131] }).plain('foil', '#c4cad2', new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateZ(Math.PI / 2), { p: [0, 0.17, 0] }).plain('satin', '#ff3020', new THREE.SphereGeometry(0.024, 8, 6), { p: [0.23, 0.175, 0.08] });
  const g = k.build(), a = kit(), pts: [number, number][] = [[-0.08, 0], [0.08, 0], [0.08, 0.12], [0.2, 0.26], [0.24, 0.5], [0.2, 0.74], [0.1, 0.86], [-0.1, 0.86], [-0.2, 0.74], [-0.24, 0.5], [-0.2, 0.26], [-0.08, 0.12]], sh = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])));
  const geo = (flip: boolean) => { const s = new THREE.ShapeGeometry(sh), p = s.attributes.position!, uv = s.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.48 + 0.5, p.getY(i) / 0.86); if (flip) s.rotateY(Math.PI); return s; };
  a.art('satin', `pop${v}`, geo(false), { p: [0, 0, 0.012] }).plain('satin', '#4a505c', geo(true), { p: [0, 0, -0.012] }).plain('satin', '#ffffff', new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }), { p: [0, 0, -0.0115] }); const s = a.build(); s.name = 'flap'; s.position.y = 0.17; g.add(s); return g;
}
/** Collider toggling is not in the Prop contract, but shooting an invisible flap is worse. */
const solid = (p: Prop, on: boolean) => { (p as unknown as { body?: { collider(i: number): { setEnabled(b: boolean): void } } }).body?.collider(0).setEnabled(on); };
function popHit(p: Prop, h: HitInfo, w: WorldApi): boolean {
  if (h.source === 'script') return false; if (h.source === 'fire') return true; if (p.state.down && h.source === 'bullet') return true; const s = p.state; s.n = (s.n ?? 0) + 1; const note = (s.song ??= new Song(FATE)).hit(w.time); w.audio.play('clank', { pos: h.point, gain: 0.45, pitch: 0.9 + s.n * 0.15 }); if (note) ring(h.point, w, 79 + note.n); w.fx.burst(h.point, 'sparks', 5, 0.7);
  if (h.source === 'blast' || h.damage >= 200 || s.n >= 4) { w.bonus(h.point, 'STAY DOWN', 40); const o = detach(p, 'flap'); if (o) w.debris(o, { vel: knock(h, 5, 6), mass: 5 }); w.destroy(p, h); return true; }
  w.bonus(h.point, ['TIMBER', 'AGAIN', 'STUBBORN'][s.n - 1]!, s.n * 5); s.down = true; s.vf = 9; solid(p, false); w.after(rand(1.1, 2), () => { if (!p.alive) return; s.down = false; w.audio.play('servo', { pos: p.center, gain: 0.6 }); w.audio.play('squeak', { pos: p.center, gain: 0.4, pitch: 1.6 }); w.after(0.18, () => { if (p.alive) { solid(p, true); s.song.at = w.time; } }); }); /* his clock starts when there is something to shoot at */ return true;
}
function popAnim(p: Prop, dt: number) { const s = p.state, f = spun(p, 'flap'); if (!f || (s.a === undefined && !s.down)) return; s.a ??= 0; if (s.down) { s.vf = (s.vf ?? 0) + 30 * dt; s.a += s.vf * dt; if (s.a > 1.5) { s.a = 1.5; s.vf *= -0.35; } } else { s.vf = ((s.vf ?? 0) - s.a * 420 * dt) * (1 - 14 * dt); s.a += s.vf * dt; } f.rotation.x = -s.a; }

// ── bowling pin ──
const pinProf = curve([[0.026, 0], [0.034, 0.02], [0.058, 0.11], [0.052, 0.17], [0.024, 0.25], [0.032, 0.325], [0.024, 0.365], [0, 0.38]], 13);
function bowling() { const k = kit(); k.plain('gloss', '#fdfbf4', lathe(pinProf, 11)); for (const y of [0.232, 0.262]) k.plain('gloss', '#e01020', new THREE.CylinderGeometry(0.0285, 0.0295, 0.013, 11, 1, true), { p: [0, y, 0] }); return k.plain('gloss', '#e01020', new THREE.CylinderGeometry(0.029, 0.03, 0.008, 10), { p: [0, 0.004, 0] }).build(); }

const STEEL = { colors: [0x2b2f37, 0xffc800, 0xc4cad2], count: 9 };
export const TARGETS: PropDef[] = [
  { id: 'target_paper', name: 'Paper Target', value: 15, hp: 60, material: 'paper', mass: 8, fixed: true, instanced: true, variants: 3, burns: true, model: paper, colliders: [{ k: 'box', half: [0.32, 0.43, 0.02], p: [0, AIM, 0] }, { k: 'box', half: [0.32, 0.47, 0.02], p: [0, 0.47, -0.02] }], onHit: score, shatter: { colors: [0xfbf6e6, 0xe8202c, 0xb98448, 0xffd21f], count: 14 }, bursts: [['paper', 12]] },
  { id: 'target_steel', name: 'Steel Gong', value: 40, hp: 100, material: 'metal', mass: 20, fixed: true, variants: STEEL_PLATES.length, model: steel, colliders: steelCols, onHit: steelHit, onUpdate: swing, shatter: STEEL, onDestroy: (p, h, w) => (p.variant ? smash(p, h, w, { colors: WHITE_STEEL, count: 4, sound: 'clank', gain: 0.6 }) : undefined) },
  { id: 'target_spinner', name: 'Dizzy Lizzy', value: 60, hp: 100, material: 'metal', mass: 20, fixed: true, model: spinner, colliders: [{ k: 'cyl', r: 0.13, h: 0.05, p: [0, HUB + 0.33, 0], axis: 'z' }, { k: 'cyl', r: 0.11, h: 0.05, p: [0, HUB - 0.3, 0], axis: 'z' }, { k: 'box', half: [0.21, 0.2, 0.03], p: [0, HUB, 0] }, { k: 'box', half: [0.2, 0.36, 0.1], p: [0, 0.36, 0] }], onHit: spinHit, onUpdate: (p, dt) => { const s = p.state; if (!s.w) return; const o = spun(p, 'spin'); if (o) o.rotation.x += s.w * dt; s.w *= 1 - 0.55 * dt; if (Math.abs(s.w) < 0.15) s.w = 0; }, shatter: STEEL },
  { id: 'target_popup', name: 'Mister Persistent', value: 60, hp: 100, material: 'metal', mass: 20, fixed: true, variants: 3, model: popup, colliders: [{ k: 'box', half: [0.22, 0.42, 0.015], p: [0, 0.6, 0] }, { k: 'box', half: [0.28, 0.08, 0.15], p: [0, 0.08, -0.02] }], onHit: popHit, onUpdate: popAnim, shatter: STEEL },
  { id: 'bowling_pin', name: 'Bowling Pin', value: 10, hp: 14, material: 'wood', mass: 1.5, instanced: true, model: bowling, colliders: [...upright(0.045, 0.38, 0.034)], onDestroy: (p, h, w) => { const n = streak(w, 'pins', 1.2); if (n === 6) { w.bonus(p.center, 'STRIKE', 150); w.audio.play('ui_fanfare', { gain: 0.5 }); } w.audio.play('clank', { pos: p.center, gain: 0.7, pitch: rand(1.3, 1.7) }); return smash(p, h, w, { colors: [0xfdfbf4, 0xfdfbf4, 0xe01020, 0xe0b878], count: 7, power: 1.2 }); } },
];
