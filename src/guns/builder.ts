import * as THREE from 'three';
import type { PartId } from '../core/catalog';
import type { BuiltGun, BuiltPart, GunBuild, GunNode, MountedWeapon, PartBuildCtx, PartDef, SocketDef, SocketInstance } from '../core/types';
import { kilos } from '../core/heft';
import { getPart } from './index';
import { partCtx } from './finishes';
import { glowOf } from './perks';
import { bracket, Field, settle } from './weapons/fit';
import { Motion } from './weapons/motion';
import type { GunMeta } from './weapons/kit';

const MAX_DEPTH = 5, MAX_WEAPONS = 24, IRON_ZOOM = 1.25;
const FACE_Z = { up: 0, left: Math.PI / 2, down: Math.PI, right: -Math.PI / 2 } as const;
const UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

// ── prototypes ──
interface Proto { built: BuiltPart; geos: THREE.BufferGeometry[] }
const protos = new Map<string, Proto>(), MAX_PROTOS = 48;
const geosOf = (o: THREE.Object3D) => { const out: THREE.BufferGeometry[] = []; o.traverse((n) => { if ((n as THREE.Mesh).isMesh) out.push((n as THREE.Mesh).geometry); }); return out; };

/** Deep-copies a part's scene graph and re-points rig, anchors, muzzles and friends at the copies. Geometry stays shared. */
function cloneBuilt(b: BuiltPart): BuiltPart {
  const group = b.group.clone(true), map = new Map<THREE.Object3D, THREE.Object3D>();
  const walk = (a: THREE.Object3D, c: THREE.Object3D) => { map.set(a, c); a.children.forEach((k, i) => walk(k, c.children[i]!)); }; walk(b.group, group);
  const m = <T extends THREE.Object3D | undefined>(o: T) => (o ? (map.get(o) ?? o) : o) as T, rec = <K extends string>(r?: Partial<Record<K, THREE.Object3D>>) => r && (Object.fromEntries(Object.entries(r).map(([k, o]) => [k, m(o as THREE.Object3D)])) as Partial<Record<K, THREE.Object3D>>);
  return { group, rig: rec(b.rig), anchors: rec(b.anchors), muzzles: b.muzzles?.map((o) => m(o)), ejector: m(b.ejector), optic: b.optic && { ...b.optic, eye: m(b.optic.eye) }, laser: b.laser && { ...b.laser, emitter: m(b.laser.emitter) } };
}
/** Parts that animate themselves close over their own objects, so they cannot be cloned and are built fresh. */
const solo = new Set<string>();
function instance(def: PartDef, ctx: PartBuildCtx, owned: THREE.BufferGeometry[]): BuiltPart {
  const key = `${def.id}|${ctx.finish}${ctx.host ? `|${ctx.host.def.id}` : ''}`, hit = protos.get(key);
  if (hit) { protos.delete(key); protos.set(key, hit); return cloneBuilt(hit.built); }
  const built = def.build(ctx);
  // Parts may hand back loose locator frames; give them a parent so they travel with the part.
  for (const o of [...(built.muzzles ?? []), ...Object.values(built.anchors ?? {}), built.ejector, built.optic?.eye, built.laser?.emitter]) if (o && !o.parent) built.group.add(o);
  if (solo.has(def.id) || built.tick) { solo.add(def.id); owned.push(...geosOf(built.group)); return built; }
  protos.set(key, { built, geos: geosOf(built.group) });
  // Disposing a geometry that is still on screen only makes three re-upload it, so eviction is always safe.
  if (protos.size > MAX_PROTOS) { const k = protos.keys().next().value!; for (const g of protos.get(k)!.geos) g.dispose(); protos.delete(k); }
  return cloneBuilt(built);
}

// ── assembly ──
interface Tally { weapons: MountedWeapon[]; metas: GunMeta[]; optics: BuiltGun['optics']; lasers: BuiltGun['lasers']; sockets: SocketInstance[]; moving: THREE.Object3D[]; ticks: { fn: NonNullable<BuiltPart['tick']>; w: number }[]; owned: THREE.BufferGeometry[]; weight: number; kg: number; /** How far a passenger may stick out behind its host. */ reach: number }
const metaOf = (b: BuiltPart): GunMeta => (b.group.userData.gun as GunMeta | undefined) ?? {};

/** Builds a part and everything hanging off it. `quat` is the part's orientation relative to the gun root. */
function assemble(node: GunNode, def: PartDef, path: string, depth: number, owner: number, quat: THREE.Quaternion, ctx: PartBuildCtx, t: Tally): BuiltPart {
  const built = instance(def, ctx, t.owned), meta = metaOf(built), g = built.group; t.weight += def.weight; t.kg += kilos([def.weight]);
  let own = owner;
  if (def.weapon) {
    own = t.weapons.length; t.metas.push(meta);
    t.weapons.push({ path, def, stats: { ...def.weapon, splash: def.weapon.splash && { ...def.weapon.splash } }, built, group: g, suppressed: false, loudness: 1, busy: false });
  } else if (def.mods && t.weapons[own]) {
    const w = t.weapons[own]!, s = w.stats, m = def.mods;
    s.damage *= m.damage ?? 1; if (s.splash) { s.splash.damage *= m.damage ?? 1; } s.rpm *= m.rpm ?? 1; s.spread *= m.spread ?? 1; s.recoil *= m.recoil ?? 1; s.magSize = Math.max(1, Math.round(s.magSize * (m.mag ?? 1))); s.reloadTime *= m.reload ?? 1; s.flash *= m.flash ?? 1;
    if (m.pierce) s.pierce = (s.pierce ?? 0) + m.pierce; if (m.incendiary) s.incendiary = true; if (m.tracer && s.projectile === 'bullet') s.glow = glowOf(s.tracer); if (m.suppressed) w.suppressed = true; w.loudness *= m.loudness ?? 1;
  }
  if (built.optic) t.optics.push({ path, eye: built.optic.eye, zoom: built.optic.zoom, overlay: built.optic.overlay });
  if (built.laser) t.lasers.push(built.laser);
  if (built.tick) { t.ticks.push({ fn: built.tick, w: own }); t.moving.push(g); }

  // Up and down first, then sides, so flankers settle around whatever is on top.
  const order = [...def.sockets].sort((a, b) => rank(a) - rank(b));
  for (const sd of order) {
    const sp = path ? `${path}/${sd.id}` : sd.id, mount = new THREE.Group(); mount.name = `#${sp}`; mount.position.set(...(sd.p as [number, number, number]));
    if (sd.type === 'rail' || sd.type === 'ammo') mount.rotation.z = FACE_Z[sd.face ?? 'up'];
    const rider = meta.ride?.[sd.id], host = rider ? built.rig?.[rider] : undefined;
    g.add(mount); if (host) { g.updateWorldMatrix(true, true); host.attach(mount); }
    const marker = new THREE.Object3D(); if (sd.type === 'muzzle') marker.rotation.x = -Math.PI / 2; else if (sd.type === 'stock') marker.rotation.x = Math.PI / 2; else if (sd.type === 'mag') marker.rotation.x = Math.PI; mount.add(marker);
    const inst: SocketInstance = { path: sp, def: sd, owner: def.id, object: marker, depth }; t.sockets.push(inst);
    const kid = node.kids?.[sd.id]; if (!kid) continue;
    let kd: PartDef; try { kd = getPart(kid.part); } catch { continue; }
    if (!kd.fits.includes(sd.type)) continue;
    if (depth + 1 > MAX_DEPTH || (kd.weapon && t.weapons.length >= MAX_WEAPONS)) continue;
    inst.part = kd.id as PartId;
    const q = quat.clone(); if (sd.type === 'rail' || sd.type === 'ammo') q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, FACE_Z[sd.face ?? 'up']));
    if (kd.weapon) mountWeapon(kid, kd, sp, depth + 1, own, q, ctx, t, mount, g, kd.underslung && sd.face === 'down');
    else {
      const sights = t.optics.length, b = assemble(kid, kd, sp, depth + 1, own, q, kd.kind === 'ammo' ? { ...ctx, host: { def, at: sd } } : ctx, t);
      if (sd.face === 'up' && def.weapon && t.optics.length > sights) { const r = g.children.find((c) => c.name === 'irons0'); if (r) r.visible = false; }
      if (sd.type === 'mag' && built.rig?.mag) { const mag = built.rig.mag; for (const c of [...mag.children]) if (!c.name.startsWith('@')) c.visible = false; mag.add(b.group); }
      else { mount.add(b.group); if (sd.type === 'stock') { const st = g.children.find((c) => c.name === 'stock0'); if (st) st.visible = false; } }
      if (sd.type === 'muzzle') extendMuzzles(built, b, mount);
    }
  }
  return built;
}
const rank = (s: SocketDef) => (s.type === 'rail' ? (s.face === 'left' || s.face === 'right' ? 3 : s.face === 'up' ? 2 : 1) : 0);

function extendMuzzles(host: BuiltPart, att: BuiltPart, mount: THREE.Object3D) {
  if (!host.muzzles?.length) return;
  let z = 0; if (!att.muzzles?.length) { const b = new THREE.Box3().setFromObject(att.group); mount.updateWorldMatrix(true, false); z = Math.min(0, b.min.z - mount.getWorldPosition(new THREE.Vector3()).z); }
  const next = att.muzzles?.length ? att.muzzles : host.muzzles.map(() => { const o = new THREE.Object3D(); o.name = '@muzzle'; o.position.z = z; mount.add(o); return o; });
  host.muzzles.length = 0; host.muzzles.push(...next);
}

function mountWeapon(node: GunNode, def: PartDef, path: string, depth: number, owner: number, q: THREE.Quaternion, ctx: PartBuildCtx, t: Tally, mount: THREE.Object3D, hostGroup: THREE.Group, snug?: boolean) {
  const built = assemble(node, def, path, depth, owner, new THREE.Quaternion(), ctx, t), meta = metaOf(built);
  // Counter-rotate so the weapon is upright whatever it hangs from.
  const hold = new THREE.Group(); hold.quaternion.copy(q).invert(); hold.add(built.group);
  const out = UP.clone().applyQuaternion(q), side = Math.abs(out.x) > 0.7, rail = def.sockets.find((s) => s.type === 'rail' && s.id === 'under') ?? def.sockets.find((s) => s.type === 'rail');
  const flank = def.sockets.find((s) => s.id === 'left'), bore = built.muzzles?.[0], ref = new THREE.Vector3(0, 0, rail?.p[2] ?? -0.05);
  if (bore) { built.group.updateWorldMatrix(true, true); ref.y = side ? (flank?.p[1] ?? built.group.worldToLocal(bore.getWorldPosition(new THREE.Vector3())).y) : 0; }
  if (snug && meta.mount) ref.set(0, meta.mount[1], meta.mount[2]);
  hold.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().makeTranslation(ref.clone().negate().applyQuaternion(hold.quaternion)), child = new Field(-1).add(hold, inv);
  hostGroup.updateWorldMatrix(true, true); mount.updateWorldMatrix(true, false);
  const mInv = mount.matrixWorld.clone().invert(), host = new Field(1).add(hostGroup, mInv).dilate();
  // Keep the tail of a long passenger from poking the shooter in the eye.
  const cb = new THREE.Box3().setFromObject(built.group), hb = new THREE.Box3().setFromObject(hostGroup), socketZ = mount.getWorldPosition(new THREE.Vector3()).z, tail = socketZ + cb.max.z - ref.z, limit = Math.max(hb.max.z, 0.12) + t.reach, push = Math.min(0, limit - tail);
  if (snug) {
    let dz = 0, lift = 0; for (let k = 0; k <= 16; k++) { const f = settle(host, child, -k * 0.02, -k * 0.02, 0, 0); if (k === 0 || f.lift < lift - 0.004) { lift = f.lift; dz = f.dz; } if (f.lift < 0.03) break; }
    if (lift < 0.03) lift = 0;
    hold.position.copy(ref).negate().applyQuaternion(hold.quaternion); hold.position.y += lift; hold.position.z += dz;
    mount.add(hold); if (lift > 0) mount.add(own(bracket(ctx, host, child, { lift, dz }, depth), 0, t));
    return;
  }
  const fit = settle(host, child, push - 0.2, push + (side ? 0.04 : 0.16), 0.016, side ? 0.6 : 0.3);
  hold.position.copy(ref).negate().applyQuaternion(hold.quaternion); hold.position.y += fit.lift; hold.position.z += fit.dz;
  mount.add(hold, own(bracket(ctx, host, child, fit, depth), 0, t));
}
const own = (g: THREE.Group, z: number, t: Tally) => { g.position.z = z; t.owned.push(...geosOf(g)); return g; };

const BAKE_ABOVE = 48, DRAW_BUDGET = 64;
/** What a passenger gun may lose first when a contraption is over budget: parts nobody can see moving among a dozen others. */
const FROZEN_FIRST = [['trigger', 'hammer'], ['lever', 'crane', 'cover', 'break', 'charging'], ['bolt', 'slide', 'pump'], ['mag']] as const;
/**
 * Contraptions with many guns would cost hundreds of draw calls. Everything that never moves is merged per material into the
 * root; the originals stay in the graph for bounds queries but are taken off the render layer.
 */
function bake(root: THREE.Group, t: Tally) {
  let draws = 0; root.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) draws++; }); if (draws < BAKE_ABOVE) return;
  const moving = new Set<THREE.Object3D>(t.moving), byMat = new Map<THREE.Material, THREE.Mesh[]>(); for (const w of t.weapons) for (const o of Object.values(w.built.rig ?? {})) moving.add(o);
  const inMotion = (o: THREE.Object3D, live: boolean): number => { if (!o.visible) return 0; live ||= moving.has(o); let n = live && (o as THREE.Mesh).isMesh ? 1 : 0; for (const c of o.children) n += inMotion(c, live); return n; };
  for (const tier of FROZEN_FIRST) { if (inMotion(root, false) <= DRAW_BUDGET - 14) break; for (const w of t.weapons.slice(1)) for (const n of tier) { const o = w.built.rig?.[n]; if (o) moving.delete(o); } }
  const walk = (o: THREE.Object3D) => { if (!o.visible || moving.has(o) || o.name === 'pilot') return; const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !m.geometry.index && m.geometry.attributes.color && !Array.isArray(m.material)) { const l = byMat.get(m.material); if (l) l.push(m); else byMat.set(m.material, [m]); } for (const c of o.children) walk(c); }; walk(root);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [mat, list] of byMat) {
    if (list.length < 2) continue; const n = list.reduce((a, m) => a + m.geometry.attributes.position!.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let k = 0;
    for (const m of list) {
      const g = m.geometry.attributes, p = g.position as THREE.BufferAttribute, q = g.normal as THREE.BufferAttribute; nm.getNormalMatrix(m.matrixWorld); C.set(g.color!.array as Float32Array, k * 3);
      for (let i = 0; i < p.count; i++, k++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, k * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, k * 3); }
      m.layers.disableAll();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); t.owned.push(g);
    const out = new THREE.Mesh(g, mat); out.name = 'baked'; out.castShadow = list[0]!.castShadow; out.receiveShadow = list[0]!.receiveShadow; out.renderOrder = list[0]!.renderOrder; root.add(out);
  }
}

export function buildGun(b: GunBuild): BuiltGun {
  const ctx = partCtx(b.finish), def = getPart(b.tree.part), root = new THREE.Group(); root.name = 'gun';
  const t: Tally = { weapons: [], metas: [], optics: [], lasers: [], sockets: [], moving: [], ticks: [], owned: [], weight: 0, kg: 0, reach: def.size === 'handgun' ? 0.2 : 0.09 };
  const built = assemble(b.tree, def, '', 0, 0, new THREE.Quaternion(), ctx, t); root.add(built.group); root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root), meta = metaOf(built);

  // Iron sights, raised over the heap if something is parked in front of them.
  const eye = new THREE.Object3D(); eye.name = '@irons'; let [sy, sz] = meta.sight ?? [bounds.max.y + 0.01, 0];
  const kids = Object.values(b.tree.kids ?? {});
  if (kids.length && !t.optics.length) {
    let top = -Infinity; const hf = new Field(1); for (const s of t.sockets) if (s.depth === 0 && s.part && s.def.type === 'rail') hf.add(s.object.parent!, new THREE.Matrix4());
    for (let z = Math.max(bounds.min.z, -2); z < sz + 0.05; z += 0.02) { const y = hf.at(z, 1); if (y > top) top = y; }
    if (top > sy - 0.004) sy = top + 0.025;
  }
  eye.position.set(0, sy, sz + (meta.eyeBack ?? 0.2)); root.add(eye); t.optics.push({ path: '', eye, zoom: IRON_ZOOM });
  t.optics.sort((a, c) => c.zoom - a.zoom);

  root.updateMatrixWorld(true); bake(root, t);
  const motion = t.weapons.map((w, i) => new Motion(w, t.metas[i]!, i === 0)), fired = t.weapons.map(() => 99);
  return {
    root, build: b, weapons: t.weapons, optics: t.optics, lasers: t.lasers, sockets: t.sockets, bounds, weight: t.weight, kg: t.kg, size: def.size ?? 'longarm',
    cycle: (i) => { motion[i]?.fire(); fired[i] = 0; },
    setSpin: (i, s) => motion[i]?.setSpin(s),
    setAmmo: (i, n) => motion[i]?.setAmmo(n),
    update: (dt, time) => { for (let i = 0; i < motion.length; i++) { fired[i]! += dt; motion[i]!.update(dt, time); } for (const k of t.ticks) k.fn(dt, time, fired[k.w] ?? 99); },
    dispose: () => { for (const g of t.owned) g.dispose(); root.removeFromParent(); },
  };
}
