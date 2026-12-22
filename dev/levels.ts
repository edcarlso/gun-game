/** Level harness: window.L.load(id), .view(x,y,z,yaw,pitch), .settle(seconds), .overlaps(). */
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Engine } from '../src/core/engine';
import { World, type PropImpl } from '../src/game/world';
import { LEVELS } from '../src/levels';
import type { AudioApi, FxApi, LevelDef, Quality } from '../src/core/types';

const nop = () => {}, h = () => ({ stop: nop, move: nop });
const fx = { muzzleFlash: nop, tracer: nop, beam: nop, casing: nop, impact: nop, explosion: nop, shatter: nop, burst: nop, flame: nop, smoke: nop, fire: h, jet: h, laser: nop, light: nop, update: nop, setQuality: nop, clear: nop } as unknown as FxApi;

const audio = { unlock: nop, setVolume: nop, setListener: nop, setSpace: nop, gun: nop, play: nop, loop: () => ({ set: nop, stop: nop }), music: nop, setBoss: nop, setIntensity: nop, suspend: nop } as unknown as AudioApi;
await RAPIER.init();
const e = new Engine(document.getElementById('c') as HTMLCanvasElement); e.setQuality('medium');
let w: World | null = null, lv: LevelDef | null = null, dead: string[] = [];
const L = {
  e, THREE, get w() { return w; },
  quality(q: Quality) { e.setQuality(q); },
  load(id: string) {
    w?.dispose(); dead = []; lv = LEVELS.find((l) => l.id === id)!; if (!lv) throw new Error('no level ' + id);
    w = new World(fx, audio, { kill: (p, hit) => dead.push(`${p.def.id}@${p.center.toArray().map((v) => v.toFixed(1))} ${hit.source}`), armor: nop, shake: nop, slowmo: nop, bonus: nop, launch: nop });
    const t = performance.now(); e.applySky(w.scene, lv.sky, lv.space === 'indoor'); lv.build(w); w.phys.step(); w.ready = true; const ms = Math.round(performance.now() - t);
    const s = lv.spawn; return { ms, ...L.view(s.p[0], s.p[1] + 1.7, s.p[2], s.yaw, -0.04) };
  },
  view(x: number, y: number, z: number, yaw = 0, pitch = 0) {
    e.camera.position.set(x, y, z); e.camera.rotation.set(pitch, yaw, 0, 'YXZ'); e.camera.updateMatrixWorld(); e.applyFov(); e.follow(e.camera.position, yaw); w!.update(1 / 60); e.render(w!.scene, e.camera, false, 0.016);
    const i = e.renderer.info; return { calls: i.render.calls, tris: i.render.triangles, props: w!.props.size, total: w!.total };
  },
  /** Draw calls and triangles per prop id (and scenery), ignoring culling and shadows. */
  cost(top = 14) {
    const seen = new Map<string, { calls: number; tris: number; n: number; sh: number }>(), add = (k: string, calls: number, tris: number, n: number, sh: number) => { const e = seen.get(k) ?? { calls: 0, tris: 0, n: 0, sh: 0 }; e.calls += calls; e.tris += tris; e.n += n; e.sh += sh; seen.set(k, e); };
    const tri = (m: THREE.Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position!.count) / 3;
    const pools = new Set<unknown>(); for (const p of w!.props.values()) {
      if (p.object) { let c = 0, t = 0, sh = 0; p.object.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { c++; t += tri(m); if (m.castShadow) sh++; } }); add(p.def.id, c, t, 1, sh); }
      else if (p.pool) { if (!pools.has(p.pool)) { pools.add(p.pool); add(p.def.id, p.pool.meshes.length, p.pool.meshes.reduce((a, m) => a + tri(m) * m.count, 0), 0, p.pool.meshes.filter((m) => m.castShadow).length); } add(p.def.id, 0, 0, 1, 0); }
    }
    w!.scene.getObjectByName('scenery')?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) add('scenery', 1, tri(m), 0, +m.castShadow); });
    const all = [...seen], f = (l: typeof all) => l.map(([k, e]) => `${k} x${e.n}: ${e.calls}c/${e.sh}s ${Math.round(e.tris / 1000)}k`).join(' | ');
    return { calls: f([...all].sort((a, b) => b[1].calls + b[1].sh - a[1].calls - a[1].sh).slice(0, top)), tris: f([...all].sort((a, b) => b[1].tris - a[1].tris).slice(0, top)) };
  },
  /** Wake every body, step, and report whatever moved, tipped or broke by itself. */
  settle(sec = 3, limit = 0.05) {
    const at = new Map<PropImpl, THREE.Vector3>(); for (const p of w!.props.values()) at.set(p, p.center.clone()); dead = [];
    for (let i = 0; i < sec * 60; i++) { if (i % 30 === 0) for (const p of w!.props.values()) if (!p.def.fixed) p.body.wakeUp(); w!.update(1 / 60); }
    const moved: string[] = []; for (const [p, c] of at) if (p.alive && p.def.hang === undefined) { const d = p.center.distanceTo(c); if (d > limit) moved.push(`${p.def.id} ${d.toFixed(2)}m from ${c.toArray().map((v) => v.toFixed(1))}`); }
    const awake = [...w!.props.values()].filter((p) => !p.def.fixed && !p.body.isSleeping()).length;
    return { dead: dead.length, deadList: dead.slice(0, 25), moved: moved.length, movedList: moved.slice(0, 25), awake };
  },
  /** Props whose colliders already penetrate something at spawn. */
  overlaps() {
    const out: string[] = [], p2 = new Map<number, PropImpl>(); for (const p of w!.props.values()) for (let i = 0; i < p.body.numColliders(); i++) p2.set(p.body.collider(i).handle, p);
    for (const p of w!.props.values()) for (let i = 0; i < p.body.numColliders(); i++) {
      const c = p.body.collider(i); w!.phys.intersectionsWithShape(c.translation(), c.rotation(), c.shape, (o) => { const q = p2.get(o.handle); if (q === p) return true; if (p.def.fixed && (!q || q.def.fixed)) return true; const ct = c.contactCollider(o, 0); if (ct && ct.distance < -0.004) out.push(`${p.def.id}@${p.pos.toArray().map((v) => v.toFixed(2))} into ${q ? q.def.id : 'static'} ${ct.distance.toFixed(3)}`); return true; });
    }
    return { n: out.length, list: out.slice(0, 25) };
  },
};
(window as any).L = L;
const id = new URLSearchParams(location.search).get('l'); if (id) console.info(JSON.stringify(L.load(id)));
