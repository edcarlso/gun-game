/** Snow, coal, a carrot and a hat. Shot, it is weather again. Warmed, it takes longer to say goodbye. */
import * as THREE from 'three';
import type { ColliderSpec, Prop, PropDef, WorldApi } from '../../core/types';
import type { Color, Surf } from '../../core/sculpt';
import { clamp, makeRng, rand, smooth } from '../../core/math';
import { fling, world } from '../boom/kit';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FUSED, fuseModel } from '../smash/fuse';
import { kit, type Kit } from '../smash/kit';
import { node } from '../smash/util';

const SNOW: Surf = ['matte', '#eef3fb'], COAL: Surf = ['matte', '#17171a'], WOOD: Surf = ['wood', '#5a3a22'], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Rolled by hand: round enough, with the lumps where somebody gave up. */
function ball(k: Kit, r: number, y: number, seed: number, snow = SNOW) {
  const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position!, n = makeRng(seed), w = Array.from({ length: 7 }, () => [V(n() - 0.5, n() - 0.5, n() - 0.5).normalize(), n() * 0.075 - 0.02] as const), v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().normalize(); let f = 1; for (const [d, a] of w) f += a * Math.max(0, u.dot(d)) ** 6; f += 0.008 * Math.sin(u.x * 23 + seed) * Math.sin(u.y * 19) * Math.sin(u.z * 21); v.multiplyScalar(f); if (v.y < -r * 0.82) v.y = -r * 0.82; p.setXYZ(i, v.x, v.y, v.z); }
  // Smooth normals from the direction, as a lump of snow has no edges.
  g.computeVertexNormals(); const N = g.attributes.normal!; for (let i = 0; i < p.count; i++) { const u = V().fromBufferAttribute(p, i).normalize().multiplyScalar(1.6).add(V().fromBufferAttribute(N, i)).normalize(); N.setXYZ(i, u.x, u.y, u.z); } return k.geo(snow, g, { p: [0, y, 0] });
}
const R = [0.42, 0.31, 0.215], Y = [0.35, 0.9, 1.31];
interface Who { hat: 'top' | 'beanie' | 'bucket' | 'helmet'; scarf: Color; hex: number[]; /** What was lying about when he was made. */ snow?: Surf }
const WHO: readonly Who[] = [{ hat: 'top', scarf: '#c0141e', hex: [0x16161a] }, { hat: 'beanie', scarf: '#1c8a4a', hex: [0x1c8a4a] }, { hat: 'bucket', scarf: '#e88a14', hex: [0x9aa4ad] },
  /* Mars: the local snow is not snow */ { hat: 'helmet', scarf: '#2f6fd0', hex: [0xf2f2ee], snow: ['matte', '#c8683a'] }, { hat: 'bucket', scarf: '#3fae5a', hex: [0x9aa4ad], snow: ['matte', '#b9572e'] }];
const hats: Record<Who['hat'], () => THREE.Object3D> = {
  top: () => fuseModel(kit().cyl(['matte', '#141417'], 0.145, 0.135, 0.22, { p: [0, 0.12, 0] }, 'y', 14).cyl(['matte', '#141417'], 0.235, 0.235, 0.018, { p: [0, 0.01, 0] }, 'y', 16).cyl(['polymer', '#b01019'], 0.139, 0.139, 0.045, { p: [0, 0.045, 0] }, 'y', 14, true).build()),
  beanie: () => fuseModel(kit().geo(['matte', '#1c8a4a'], new THREE.SphereGeometry(0.2, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), { s: [1, 0.95, 1] }).geo(['matte', '#f2efe4'], new THREE.TorusGeometry(0.198, 0.034, 5, 14), { p: [0, 0.01, 0], r: [Math.PI / 2, 0, 0] }).ico(['matte', '#f2efe4'], 0.06, 1, { p: [0, 0.22, 0] }).build()),
  bucket: () => fuseModel(kit().cyl(['steel', '#a9b3bc'], 0.13, 0.195, 0.26, { p: [0, 0.12, 0] }, 'y', 14).torus(['steel', '#c6ced6'], 0.196, 0.009, { p: [0, -0.008, 0], r: [Math.PI / 2, 0, 0] }).torus(['steel', '#7d878f'], 0.17, 0.006, { p: [0, 0.03, 0.02], r: [0.5, 0, 0] }, Math.PI).build()),
  helmet: () => { const shell = (r: number) => { const g = [new THREE.SphereGeometry(r, 16, 8, Math.PI / 2 + 0.92, Math.PI * 2 - 1.84, 0.62, 1.75), new THREE.SphereGeometry(r, 16, 3, 0, Math.PI * 2, 0, 0.62)]; return g; }, k = kit(), W: Surf = ['polymer', '#f2f2ee']; for (const g of shell(0.31)) k.geo(W, g); for (const g of shell(0.296)) k.geo(['polymer', '#7c8088'], g.scale(-1, 1, 1)); /* seen from inside */ k.torus(['steel', '#aab2ba'], 0.235, 0.032, { p: [0, -0.21, 0], r: [Math.PI / 2, 0, 0] }).box(['polymer', '#d8402a'], 0.04, 0.012, 0.3, { p: [0, 0.307, 0] }).cyl(['steel', '#aab2ba'], 0.006, 0.006, 0.2, { p: [0.2, 0.32, -0.06] }, 'y', 5).ico(['polymer', '#d8402a'], 0.022, 1, { p: [0.2, 0.43, -0.06] }); return fuseModel(k.build()); },
};
const HATY = { top: 1.49, beanie: 1.36, bucket: 1.47, helmet: 1.33 };
const carrot = () => fuseModel(kit().cone(['polymer', '#f07818'], 0.034, 0.26, { p: [0, 0, 0.12], r: [Math.PI / 2, 0, 0] }, 'y', 9).build());
const stick = (s: number) => () => fuseModel(kit().cyl(WOOD, 0.009, 0.015, 0.46, { p: [s * 0.2, 0.1, 0], r: [0, 0, -s * 1.08] }, 'y', 5).cyl(WOOD, 0.005, 0.008, 0.13, { p: [s * 0.36, 0.23, 0.02], r: [0.3, 0, -s * 0.4] }, 'y', 4).cyl(WOOD, 0.005, 0.008, 0.12, { p: [s * 0.39, 0.16, -0.02], r: [-0.3, 0, -s * 1.7] }, 'y', 4).build());
const broom = () => fuseModel(kit().cyl(['wood', '#a77642'], 0.013, 0.013, 1.3, { p: [0, 0.75, 0] }, 'y', 7).cyl(['matte', '#c9a24a'], 0.035, 0.11, 0.3, { p: [0, 0.14, 0] }, 'y', 10).cyl(['matte', '#a5121c'], 0.045, 0.05, 0.03, { p: [0, 0.27, 0] }, 'y', 10).build());
const scarf = (c: Color) => () => fuseModel(kit().geo(['matte', c], new THREE.TorusGeometry(0.2, 0.043, 5, 14), { r: [Math.PI / 2 + 0.08, 0, 0], s: [1, 1, 1.15] }).box(['matte', c], 0.09, 0.32, 0.028, { p: [0.13, -0.15, 0.225], r: [-0.12, 0, 0.12] }).box(['matte', '#f2efe4'], 0.092, 0.03, 0.03, { p: [0.147, -0.27, 0.24], r: [-0.12, 0, 0.12] }).build());
const named = (n: string, o: THREE.Object3D, x: number, y: number, z: number) => { o.name = n; o.position.set(x, y, z); return o; };
function model(v: number) {
  const w = WHO[v % WHO.length]!, g = new THREE.Group(), low = ball(kit(), R[0]!, 0, 3 + v, w.snow), mid = ball(kit(), R[1]!, 0, 13 + v, w.snow), top = ball(kit(), R[2]!, 0, 23 + v, w.snow);
  for (const y of [0.13, 0.01, -0.12]) mid.ico(COAL, 0.026, 1, { p: [0, y, Math.sqrt(R[1]! ** 2 - y * y) + 0.004] });
  if (w.hat === 'bucket') { top.box(['polymer', '#0b0b0d'], 0.12, 0.062, 0.02, { p: [-0.075, 0.05, 0.2], r: [0, -0.3, 0] }).box(['polymer', '#0b0b0d'], 0.12, 0.062, 0.02, { p: [0.075, 0.05, 0.2], r: [0, 0.3, 0] }).box(['polymer', '#0b0b0d'], 0.05, 0.014, 0.02, { p: [0, 0.066, 0.216] }); } else for (const x of [-0.075, 0.075]) top.ico(COAL, 0.026, 1, { p: [x, 0.055, 0.2] });
  for (let i = -2; i <= 2; i++) top.ico(COAL, 0.014, 1, { p: [i * 0.036, -0.09 + (v === 1 ? 0 : 0.009 * i * i), 0.188 - Math.abs(i) * 0.006] });
  // `n0` to `n2`: what melts. `hat` and `carrot` only come down with it.
  const parts = [low, mid, top].map((k, i) => { const o = new THREE.Group(); o.name = `n${i}`; o.position.y = Y[i]!; o.add(fuseModel(k.build())); return o; }); g.add(...parts);
  g.add(named('carrot', carrot(), 0, Y[2]! - 0.005, 0.19), named('hat', hats[w.hat](), 0, HATY[w.hat], 0), named('scarf', scarf(w.scarf)(), 0, 1.13, 0), named('armL', stick(-1)(), -0.24, 0.93, 0), named('armR', stick(1)(), 0.24, 0.93, 0)); if (w.hat === 'beanie') g.add(named('broom', broom(), 0.62, 0, 0.14));
  // In one piece until he is warm: `whole` is drawn, `parts` waits. Eight draw calls are a lot of snowman.
  g.name = 'parts'; g.updateMatrixWorld(true); const geos: THREE.BufferGeometry[] = []; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) geos.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); });
  const whole = new THREE.Mesh(mergeGeometries(geos)!, FUSED), all = new THREE.Group(); whole.name = 'whole'; whole.castShadow = whole.receiveShadow = true; g.visible = false; all.add(whole, g); return all;
}
const COLS: ColliderSpec[] = [{ k: 'ball', r: 0.41, p: [0, 0.36, 0] }, { k: 'ball', r: 0.31, p: [0, 0.9, 0] }, { k: 'ball', r: 0.215, p: [0, 1.31, 0] }, { k: 'cyl', r: 0.17, h: 0.24, p: [0, 1.6, 0] }];

let puddleGeo: THREE.BufferGeometry | null = null; const PUDDLE = new THREE.MeshStandardMaterial({ color: 0x9fb8cc, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); PUDDLE.name = 'meltwater'; PUDDLE.userData.shared = true;
function puddle(p: Prop, w: WorldApi) { if (!puddleGeo) { const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, r = 0.72 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } puddleGeo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); puddleGeo.userData.shared = true; } const m = new THREE.Mesh(puddleGeo, PUDDLE); m.position.copy(p.pos); m.position.y += 0.008; m.rotation.y = p.uid; m.scale.setScalar(0.01); w.scene.add(m); return m; }

/** 0 as built, 1 a puddle with a hat in it. */
function sag(p: Prop, m: number) {
  const k = [0, 1, 2].map((i) => { const u = smooth(clamp((m * 1.25 - (2 - i) * 0.06) * (1 - i * 0.04))); return { h: 1 - u * 0.93, w: 1 + Math.sin(u * 2.4) * 0.3 - u * 0.35 }; }); let y = 0; const top: number[] = [];
  [0, 1, 2].forEach((i) => { const o = node(p, `n${i}`)!, a = k[i]!, r = R[i]!; const c = i === 0 ? Y[0]! * a.h : y + (Y[i]! - Y[i - 1]! - R[i - 1]! * 0.9 + 0.02) * a.h; o.position.y = i === 0 ? c : Math.max(c, 0.02); o.scale.set(a.w, a.h, a.w); y = o.position.y + r * 0.9 * a.h; top.push(y); });
  const t2 = node(p, 'n2')!, W = WHO[p.variant % WHO.length]!, u = clamp(m), hat = node(p, 'hat')!; hat.position.y = Math.max(0.03, t2.position.y + (HATY[W.hat] - Y[2]!) * k[2]!.h); hat.rotation.z = u * 0.45; hat.rotation.x = u * 0.2;
  const c = node(p, 'carrot')!; c.position.y = Math.max(0.03, t2.position.y - 0.005); c.rotation.x = u * 0.9; c.position.z = 0.19 + u * 0.08; node(p, 'scarf')!.position.y = Math.max(0.05, top[1]! - 0.05 * k[1]!.h); for (const [n, s] of [['armL', -1], ['armR', 1]] as const) { const a = node(p, n)!; a.position.y = Math.max(0.03, node(p, 'n1')!.position.y + 0.03); a.rotation.z = -s * u * 0.95; }
}
const bits = (p: Prop, w: WorldApi, dir: THREE.Vector3, k: number, melted: boolean) => {
  const W = WHO[p.variant % WHO.length]!, yaw = 2 * Math.atan2(p.quat.y, p.quat.w), spot = (n: string) => node(p, n)?.getWorldPosition(V()) ?? p.center.clone(); if (melted) k = 0.12;
  let rung = false; fling(w, `xm_hat_${W.hat}`, hats[W.hat], spot('hat'), V(dir.x * 1.2 * k + rand(-0.4, 0.4), melted ? 0 : rand(6.2, 7.6), dir.z * 1.2 * k + rand(-0.4, 0.4)), { yaw, life: 14, mass: 0.6, spinV: melted ? V() : V(rand(-1.5, 1.5), rand(12, 18), rand(-1.5, 1.5)), onUpdate: (o) => { if (!rung && !melted && o.position.y < p.pos.y + 0.35 && w.time > (p.state.goneAt as number) + 0.6) { rung = true; w.audio.play(W.hat === 'bucket' ? 'hit_metal' : 'hit_fabric', { pos: o.position, gain: 0.8 }); } } });
  fling(w, 'xm_carrot', carrot, spot('carrot'), V(0, 0, melted ? 0 : 4.5).applyQuaternion(p.quat).add(V(dir.x * 3 * k, melted ? 0 : 3, dir.z * 3 * k)), { yaw, life: 12, mass: 0.15 }); fling(w, `xm_scarf${W.scarf}`, scarf(W.scarf), spot('scarf'), V(dir.x * 2.5 * k, melted ? 0 : 3.4, dir.z * 2.5 * k), { yaw, life: 10, mass: 0.3, spin: 3 * k });
  for (const [n, s] of [['armL', -1], ['armR', 1]] as const) fling(w, `xm_${n}`, stick(s), spot(n), V(s * 2.2 * k + dir.x * 2 * k, 3.6 * k, dir.z * 2 * k), { yaw, life: 8, mass: 0.2, spin: 8 * k }); if (W.hat === 'beanie') fling(w, 'xm_broom', broom, world(p, 0.62, 0, 0.14), V(dir.x * 1.5 * k, 1.5 * k, dir.z * 1.5 * k), { yaw, life: 10, mass: 1, spin: 2 });
};
export const SNOWMAN: PropDef = {
  id: 'xmas_snowman', name: 'Snowman', value: 20, hp: 5, material: 'paper', mass: 120, fixed: true, variants: WHO.length, counts: false, festive: true, sound: 'snow_puff', shatter: false, model, colliders: COLS,
  onHit(p, h) { if (h.source !== 'fire') return h.source === 'impact' || (h.source === 'bullet' && h.damage < 1) || undefined; p.state.heat = Math.min(1.2, (p.state.heat ?? 0) + clamp(h.damage / 30, 0.04, 0.4)); return true; },
  onUpdate(p, dt, w) {
    if (!p.state.heat || !p.object) return; if (!p.state.melt) { node(p, 'whole')!.visible = false; node(p, 'parts')!.visible = true; } const m = (p.state.melt = (p.state.melt ?? 0) + dt * (0.09 + 0.22 * Math.min(1, p.state.heat))); p.state.heat = Math.max(0.05, p.state.heat - dt * 0.35); sag(p, m); const q = (p.state.pool ??= puddle(p, w)) as THREE.Mesh; q.scale.setScalar(0.35 + 0.85 * smooth(m));
    if ((p.state.drip = (p.state.drip ?? 0) - dt) <= 0) { p.state.drip = rand(0.12, 0.3); const a = rand(6.28), y = 1.3 * (1 - m); w.fx.burst(world(p, Math.cos(a) * 0.35, 0.1 + y * rand(0.3, 1), Math.sin(a) * 0.35), 'water', 2, 0.35, V(0, -1, 0)); if (m < 0.7) w.fx.burst(world(p, 0, y, 0), 'steam', 1, 0.5); if (rand() < 0.4) w.audio.play('splash', { pos: p.pos, gain: 0.16, pitch: rand(1.6, 2.1) }); }
    if (m >= 1) { p.state.melted = true; w.destroy(p, { source: 'fire' }); }
  },
  onDestroy(p, h, w) {
    const c = p.center.clone(); p.state.goneAt = w.time; const melt = p.state.melted as boolean | undefined, d = V(h.dir.x, 0, h.dir.z); if (d.lengthSq() > 1e-6) d.normalize(); bits(p, w, d, h.source === 'blast' ? 2 : 1, !!melt);
    if (melt) { w.audio.play('splash', { pos: c, gain: 0.5, pitch: 1.2 }); if (!h.foe) w.bonus(c, 'GLOBAL WARMING', 5); return true; }
    c.y = p.pos.y + 0.75; w.audio.play('snow_puff', { pos: c, pitch: rand(0.92, 1.08) }); if (WHO[p.variant % WHO.length]!.snow) { w.fx.burst(c, 'dust', 26, 1.5); w.fx.burst(c, 'soil', 22, 1.2); } else { w.fx.explosion(c, 'powder', 2.3); w.fx.burst(c, 'snow', 16, 1.2); } return true;
  },
};
