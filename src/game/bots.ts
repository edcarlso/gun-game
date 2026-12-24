import * as THREE from 'three';
import type { BotDef, BotState, Prop, WorldApi } from '../core/types';
import { isFungus } from '../core/catalog';
import { clamp, damp, rand, smooth } from '../core/math';
import { isHeavy, Nav } from './nav';
import { post, type Squad } from './squad';
import { rimmed } from '../core/mats';
import { SOLID, type PropImpl, type World } from './world';

/** Room left between a robot and the player: arm's length, so a claw never sits inside the camera. */
const PERSONAL = 0.42, BATCH = 14;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), HOT = new THREE.Color(3.2, 3, 2.8), LOOK = new THREE.Color();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const EYE = [0, 0, 0] as [number, number, number];

export class Bot implements BotState {
  vel = new THREE.Vector3(); eye = new THREE.Vector3(); stun = 0; grounded = true; age = 0; sink = 0; /** On its way through the floor: down, waiting under the lid, or up. */ dig: { way: 'down' | 'under' | 'up'; t: number; len: number; to: THREE.Vector3; warn: number; done?: () => void } | null = null; path = Infinity; yaw = 0; tint = new THREE.Color(1, 1, 1);
  /** This frame's wish. */ want: 0 | 1 | 2 = 0; goal = new THREE.Vector3(); speed = 0; stop = 0; height = 0; look = new THREE.Vector3(); looking = false;
  way = new THREE.Vector3(); wayT = 0; kick = new THREE.Vector3(); vy = 0; stuck = 0; lastX = 0; lastZ = 0; checkT = 1; dodge = 0; hurtSum = 0; flash = 0; seeT = 0; saw = false; ask: Record<'shoot' | 'melee', number> = { shoot: 0, melee: 0 }; rest = 0; stompT = 0;
  /** What the plate still lets through, and what his far-off blasts have had out of it lately. Both by World. */ room: number; roomT = 0; soot = 0; sootT = 0; /** Of the last hit from a hose, the share that got through: it shoves that much. */ give = 1; /** Since when, and when last, a hose was on the soft spot. */ eyed = -9; eyedT = -9; late = 0; /** What the others have told it to do. */ post = post();
  batch: Batch | null = null; slot = -1; nodes: { zone: number; node: THREE.Object3D; rest: THREE.Matrix4 }[] = [];
  constructor(readonly d: BotDef) { this.room = d.plate?.[0] ?? 0; this.stompT = rand(0.12); this.wayT = rand(0.2); }
}
interface Batch { meshes: THREE.InstancedMesh[]; free: number[] }

/** Moves, draws and referees the robots of one level. Their brains are in props/robots. */
export class Mech {
  list: PropImpl[] = []; private batches = new Map<string, Batch>(); private grid: Nav | null = null; private tick = 0;
  /** How many may attack at once. */ tokens = { shoot: 2, melee: 3 }; /** Act two: what they are up to together. */ squad: Squad | null = null; /** The run is over: everybody stands where he is. */ truce = false;
  constructor(private w: World) {}
  get nav() { return (this.grid ??= new Nav(this.w.bounds.min, this.w.bounds.max, this.w.solids.filter((c) => !this.w.lent.has(c)), this.w.props.values(), this.w.climb)); }
  get mapped() { return !!this.grid; }

  // ── drawing ──
  /** Make the draw batch for a robot type before it is needed, so its shaders compile with the level. */
  prime(id: string, variant: number, proto: THREE.Object3D): Batch {
    const key = `${id}:${variant}`; let b = this.batches.get(key); if (b) return b; const meshes: THREE.InstancedMesh[] = [], rim = isFungus(id) && id !== 'fun_boss'; /* nobody has trouble finding him */
    proto.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.userData.slot = meshes.length; const im = new THREE.InstancedMesh(m.geometry, rim ? rimmed(m.material as THREE.Material) : m.material, BATCH); im.frustumCulled = false; im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.renderOrder = m.renderOrder; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < BATCH; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, LOOK.setRGB(1, 1, 1)); } im.count = 0; this.w.scene.add(im); this.w.own(im); meshes.push(im); });
    this.batches.set(key, (b = { meshes, free: Array.from({ length: BATCH }, (_, i) => BATCH - 1 - i) })); return b;
  }
  add(p: PropImpl, proto: THREE.Object3D) {
    const b = p.bot!, ba = this.prime(p.def.id, p.variant, proto); b.yaw = new THREE.Euler().setFromQuaternion(p.quat, 'YXZ').y; b.lastX = p.pos.x; b.lastZ = p.pos.z; p.object = proto.clone(true); p.object.scale.setScalar(p.scale); p.object.position.copy(p.pos); p.object.quaternion.copy(p.quat); if (ba.free.length) { b.batch = ba; b.slot = ba.free.pop()!; } else this.w.scene.add(p.object); // more of one kind than anybody planned: drawn one by one
    p.def.parts?.forEach((z, i) => { const n = z.follow && z.node ? p.object!.getObjectByName(z.node) : null; if (n) { p.object!.updateMatrixWorld(true); b.nodes.push({ zone: i, node: n, rest: p.object!.matrixWorld.clone().invert().multiply(n.matrixWorld).invert() }); } });
    if (p.def.id !== 'bot_rocket') this.list.push(p); this.draw(p); if (b.d.still && this.grid) this.grid.add(p);
  }
  drop(p: PropImpl) {
    const b = p.bot!, i = this.list.indexOf(p); if (i >= 0) this.list.splice(i, 1); if (b.batch) { for (const m of b.batch.meshes) { m.setMatrixAt(b.slot, ZERO); m.instanceMatrix.needsUpdate = true; } const ba = b.batch; ba.free.push(b.slot); b.batch = null; let n = ba.meshes[0]?.count ?? 0; while (n > 0 && ba.free.includes(n - 1)) n--; for (const m of ba.meshes) m.count = n; }
  }
  /** Copy the animated skeleton into the batch. Rockets are not on the list, so whoever moves them calls this. */
  draw(p: PropImpl) {
    const b = p.bot!, ba = b.batch; if (!ba) return; const o = p.object!; o.updateMatrixWorld(true); for (const m of ba.meshes) m.setMatrixAt(b.slot, ZERO);
    const c = b.flash > 0 ? HOT : p.coat && b.tint.r === 1 && b.tint.g === 1 && b.tint.b === 1 ? this.stain(p) : b.tint, walk = (n: THREE.Object3D) => { if (!n.visible) return; const m = n as THREE.Mesh; if (m.isMesh) { const im = ba.meshes[m.userData.slot as number]; if (im) { im.setMatrixAt(b.slot, m.matrixWorld); im.setColorAt(b.slot, c); } } for (const k of n.children) walk(k); }; walk(o);
    for (const m of ba.meshes) { if (m.count <= b.slot) m.count = b.slot + 1; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  }

  /** Hot metal goes dull red, never amber: amber means shoot here. Hot mushroom goes crisp, wet anything goes dark. A wind-up or a hit is worth more than any of it. */
  private stain(p: PropImpl) { const { heat: h, lit, fuel } = p.coat!, wet = lit ? 0 : Math.min(1, fuel); if (wet > h) return LOOK.setRGB(1 - wet * 0.42, 1 - wet * 0.48, 1 - wet * 0.54); return isFungus(p.def.id) ? LOOK.setRGB(1 - h * 0.55, 1 - h * 0.62, 1 - h * 0.66) : LOOK.setRGB(1, 1 - h * 0.4, 1 - h * 0.46); }

  // ── wishes ──
  walk(p: Prop, to = this.w.playerPos, o: Parameters<WorldApi['walk']>[2] = {}) { const b = (p as PropImpl).bot!; b.want = 1; b.goal.copy(to); b.speed = o.speed ?? b.d.speed; b.stop = o.stop ?? 0; b.looking = !!o.face; if (o.face) b.look.copy(o.face); if (this.squad && b.post.on !== 'off' && Math.hypot(to.x - this.w.playerPos.x, to.z - this.w.playerPos.z) < 1.6) this.squad.steer(p as PropImpl); return Math.hypot(to.x - p.pos.x, to.z - p.pos.z); }
  fly(p: Prop, to = this.w.playerPos, o: Parameters<WorldApi['fly']>[2] = {}) { const b = (p as PropImpl).bot!; b.want = 2; b.goal.copy(to); b.speed = o.speed ?? b.d.speed; b.height = o.height ?? b.d.fly ?? 2; b.looking = !!o.face; if (o.face) b.look.copy(o.face); return Math.hypot(to.x - p.pos.x, this.nav.floorAt(to.x, to.z) + b.height - p.pos.y, to.z - p.pos.z); }
  face(p: Prop, at = this.w.playerPos) { const b = (p as PropImpl).bot!; b.looking = true; b.look.copy(at); return Math.abs(wrap(Math.atan2(at.x - p.pos.x, at.z - p.pos.z) - b.yaw)); }
  sees(q: Prop) {
    const p = q as PropImpl, b = p.bot!; if (b.seeT > 0) return b.saw; b.seeT = 0.15; _a.copy(this.w.playerEye).sub(b.eye); const d = _a.length(); return (b.saw = d < 0.5 || !this.w.raycast(b.eye, _a.divideScalar(d), d - 0.3, undefined, SOLID));
  }
  mayAttack(q: Prop, kind: 'shoot' | 'melee', hold = 1.6) {
    const p = q as PropImpl, b = p.bot!; if (!p.alive || b.stun > 0 || b.sink > 0.2 || this.truce) return false; if (b.d.boss) { b.ask[kind] = hold; return true; } if (b.ask[kind] <= 0) { if (b.rest > 0) return false; let n = 0; for (const x of this.list) if (x.bot!.ask[kind] > 0 && !x.bot!.d.boss) n++; if (n >= this.tokens[kind]) return false; this.tell(p); } b.ask[kind] = hold; return true;
  }
  /** Whatever starts where he is not looking starts a little later, and says so. */
  private tell(p: PropImpl) { const b = p.bot!; b.late = 0; if (!this.squad || this.w.offView(p.pos.x, p.pos.z) < 0.75) return; b.late = 0.25; this.w.audio.play('bot_beep', { pos: p.center, gain: 0.8, pitch: 0.75 }); }
  spot(q: Prop, dist: number) {
    const p = q as PropImpl, c = this.w.playerPos, a0 = Math.atan2(p.pos.x - c.x, p.pos.z - c.z) + (this.squad?.fan(p) ?? 0), eye = this.w.playerEye; let rays = 0;
    for (let k = 0; k < 14; k++) { const a = a0 + rand(-1, 1) * (0.3 + k * 0.14), r = dist * rand(0.8, 1.2), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (!this.nav.reachable(x, z)) continue; if (rays++ > 4) break; _a.set(x, this.nav.floorAt(x, z) + (p.bot!.d.eye?.[1] ?? p.bot!.d.h * 0.85), z); _b.copy(eye).sub(_a); const d = _b.length(); if (!this.w.raycast(_a, _b.divideScalar(d), d - 0.3, undefined, SOLID)) return new THREE.Vector3(x, _a.y, z); }
    return null;
  }
  /** A step or two away and out of his sight, if they are in the mood for tactics. */
  cover(q: Prop) {
    if (!this.squad?.ducks()) return null; const p = q as PropImpl, eye = this.w.playerEye, h = p.bot!.d.h * 0.8, a0 = rand(6.28); let rays = 0;
    for (let k = 0; k < 40 && rays < 4; k++) { const a = a0 + k * 2.4, r = 1 + k * 0.085, x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r; if (!this.nav.reachable(x, z) || Math.hypot(x - eye.x, z - eye.z) < 5 || this.nav.clear(eye.x, eye.z, x, z) /* open floor hides nobody, and asking the map is free */ || !this.nav.clear(p.pos.x, p.pos.z, x, z)) continue; rays++; _a.set(x, this.nav.floorAt(x, z) + h, z).sub(eye); const d = _a.length(); if (this.w.raycast(eye, _a.divideScalar(d), d - 0.3, undefined, SOLID)) { this.squad.log.duck++; return new THREE.Vector3(x, this.nav.floorAt(x, z), z); } }
    return null;
  }
  /** Thrown by a hit. `v` in m/s. */
  toss(p: PropImpl, v: THREE.Vector3) { const b = p.bot!, k = b.d.knock ?? (b.d.boss || b.d.still || b.d.rooted ? 0 : 1); if (!k) return; b.kick.x = clamp(b.kick.x + v.x * k, -8, 8); b.kick.z = clamp(b.kick.z + v.z * k, -8, 8); if (v.y * k > 1.2) { b.vy = Math.min(6, b.vy + v.y * k); b.grounded = false; } }
  /** `quiet`: something that goes on for seconds, so no flash. */
  pain(p: PropImpl, dmg: number, quiet = false) {
    const b = p.bot!; if (!quiet) b.flash = 0.07; if (b.d.still) return; b.hurtSum += dmg; if (b.stun > 0 || b.hurtSum < (b.d.stagger ?? p.def.hp * 0.4) || !(p.hp > 0)) return; b.hurtSum = 0; b.stun = b.d.boss ? 1.1 : 0.55; b.ask.shoot = b.ask.melee = 0; this.w.audio.play(isFungus(p.def.id) ? 'fun_hurt' : 'bot_hurt', { pos: p.center, gain: 0.6, pitch: clamp(1.5 - b.d.h * 0.3, 0.5, 1.4) * rand(0.9, 1.1) });
  }
  arrivals(n: number, minDist: number) { this.nav.update(9, this.w.playerPos); return this.nav.arrivals(n, minDist, this.w.props.values()); }

  // ── every frame ──
  update(dt: number) {
    if (!this.truce) this.squad?.update(dt, this.list); if (!this.list.length) return; const w = this.w, nav = this.nav, me = w.playerPos; this.tick++; nav.update(dt, me);
    for (const p of [...this.list]) if (p.alive) { this.move(p, dt, nav, me); if (!p.alive) continue; w.place(p); this.zones(p); this.draw(p); const b = p.bot!, e = b.d.eye ?? ((EYE[1] = b.d.h * 0.85), EYE); b.eye.set(e[0], e[1], e[2]).multiplyScalar(p.scale).applyQuaternion(p.quat).add(p.pos); b.want = 0; b.looking = false; }
  }
  private zones(p: PropImpl) { for (const n of p.bot!.nodes) { const z = p.zones[n.zone]!; if (!z.alive) continue; _m1.multiplyMatrices(_m2.copy(p.object!.matrixWorld).invert(), n.node.matrixWorld).multiply(n.rest); this.w.poseZone(z, _m1); } }
  private move(p: PropImpl, dt: number, nav: Nav, me: THREE.Vector3) {
    const b = p.bot!, d = b.d, fly = d.fly !== undefined; b.age += dt; b.stun = Math.max(0, b.stun - dt); b.flash -= dt; b.seeT -= dt; b.rest -= dt; b.hurtSum = Math.max(0, b.hurtSum - (d.stagger === undefined ? p.def.hp * 0.4 : Number.isFinite(d.stagger) ? d.stagger : 0) * 2 * dt);
    if (b.dig) { this.digging(p, b.dig, dt, nav); return; }
    for (const k of ['shoot', 'melee'] as const) if (b.ask[k] > 0 && (b.ask[k] -= dt) <= 0) b.rest = rand(0.5, 1.2);
    if (d.still) { this.settleDown(p, dt, nav); return; } if ((b.wayT -= dt) <= 0) b.path = nav.path(p.pos.x, p.pos.z, d.big);
    let gx = 0, gz = 0, far = 0; const go = b.want && b.stun <= 0 && !this.truce;
    if (go) {
      far = Math.hypot(b.goal.x - p.pos.x, b.goal.z - p.pos.z); if (b.wayT <= 0) {
        b.wayT = rand(0.15, 0.25); const his = Math.hypot(b.goal.x - me.x, b.goal.z - me.z) < 1.5;
        if (b.dodge > 0) { /* keep the detour */ } else if (fly ? this.sees(p) || !his : nav.clear(p.pos.x, p.pos.z, b.goal.x, b.goal.z, d.big)) b.way.copy(b.goal); else if ((!his && b.stuck < 1) || !nav.next(p.pos.x, p.pos.z, !!d.big, b.way)) b.way.copy(b.goal);
      }
      b.dodge -= dt; if (far > b.stop) { _w.set(b.way.x - p.pos.x, 0, b.way.z - p.pos.z); const l = _w.length(); if (l > 0.05) { const s = b.speed * Math.min(1, b.way.distanceToSquared(b.goal) < 0.01 ? Math.max(0.15, (far - b.stop) * 2.5) : 1); gx = (_w.x / l) * s; gz = (_w.z / l) * s; } }
    }
    const air = b.grounded || fly ? 9 : 1.2; b.vel.x = damp(b.vel.x, gx, air, dt); b.vel.z = damp(b.vel.z, gz, air, dt); const drag = Math.exp(-(b.grounded ? 6 : fly ? 3 : 0.8) * dt); b.kick.x *= drag; b.kick.z *= drag;
    let mx = b.vel.x + b.kick.x, mz = b.vel.z + b.kick.z;
    // Elbow room, from each other and from him.
    for (const o of this.list) { if (o === p || !o.alive || o.bot!.sink > 0.6 || Math.abs(o.pos.y - p.pos.y) > Math.max(d.h, o.bot!.d.h)) continue; const x = p.pos.x - o.pos.x, z = p.pos.z - o.pos.z, r = d.r + o.bot!.d.r, q = x * x + z * z; if (q >= r * r) continue; if (o.bot!.d.still && b.age < 1.5) continue; const l = Math.sqrt(q) || 0.01, share = o.bot!.d.still ? 1 : o.bot!.d.weight / (o.bot!.d.weight + d.weight), k = Math.min(4, (r - l) * 9) * share; mx += (x / l) * k; mz += (z / l) * k; }
    { const x = p.pos.x - me.x, z = p.pos.z - me.z, r = d.r + PERSONAL, q = x * x + z * z; if (q < (r + 0.5) ** 2 && p.pos.y < me.y + 1.8 && p.pos.y + d.h > me.y) { const l = Math.sqrt(q) || 0.01, nx = x / l, nz = z / l, v = mx * nx + mz * nz; if (v < 0 && l < r + 0.06) { mx -= nx * v; mz -= nz * v; } if (l < r && !d.big) { const k = Math.min(5, (r - l) * 10); mx += nx * k; mz += nz * k; } } }
    const x0 = p.pos.x, z0 = p.pos.z; if (d.rooted) mx = mz = 0;
    if (fly) this.glide(p, mx, mz, dt, nav, me); else { nav.slide(p.pos, mx * dt, mz * dt, !!d.big); this.settleDown(p, dt, nav); }
    if (dt > 0) { b.vel.x += clamp((p.pos.x - x0) / dt - b.kick.x - b.vel.x, -20, 20) * 0.25; b.vel.z += clamp((p.pos.z - z0) / dt - b.kick.z - b.vel.z, -20, 20) * 0.25; }
    // Turning
    const lx = b.looking ? b.look.x - p.pos.x : gx, lz = b.looking ? b.look.z - p.pos.z : gz; if (b.stun <= 0 && lx * lx + lz * lz > 0.01) { const t = wrap(Math.atan2(lx, lz) - b.yaw), m = (d.turn ?? 6) * dt; b.yaw = wrap(b.yaw + clamp(t, -m, m)); } p.quat.setFromAxisAngle(UP, b.yaw);
    if ((b.stompT -= dt) <= 0) { b.stompT = 0.12; if (d.big || Math.abs(mx) + Math.abs(mz) > 0.5) this.trample(p, mx, mz); if (!p.alive) return; }
    // Never stuck for ever: a sidestep first, and if that does not help it turns up somewhere better.
    if ((b.checkT -= dt) <= 0) {
      b.checkT = 1; const moved = Math.hypot(p.pos.x - b.lastX, p.pos.z - b.lastZ); b.lastX = p.pos.x; b.lastZ = p.pos.z; const pressed = Math.hypot(p.pos.x - me.x, p.pos.z - me.z) < d.r + 1.4;
      if (go && far > b.stop + 0.6 && moved < 0.35 && !pressed) { b.stuck++; if (b.stuck >= 2) { const a = rand(6.28); b.way.set(p.pos.x + Math.sin(a) * 2, p.pos.y, p.pos.z + Math.cos(a) * 2); b.dodge = 0.7; } } else b.stuck = Math.max(0, b.stuck - 1);
      if (d.rooted) b.stuck = 0; else if (!fly && b.path === Infinity && b.age > 6) b.stuck += 2; if (b.stuck >= 7 && !(this.sees(p) && b.path < 12)) this.relocate(p, nav);
    }
  }
  /** Beams it to open floor near the player, with `shown` somewhere he can see from where he stands. */
  relocate(p: PropImpl, nav = this.nav, shown = false) {
    if (p.bot!.dig || (p.bot!.d.rooted && p.bot!.d.boss)) return; const b = p.bot!, all = nav.arrivals(shown ? 12 : 1, 7, this.w.props.values()), eye = this.w.playerEye, open = (q: THREE.Vector3) => { _a.copy(q).setY(q.y + b.d.h * 0.7).sub(eye); const l = _a.length(); return !this.w.raycast(eye, _a.divideScalar(l), l - 0.3, undefined, SOLID); }, to = (shown ? all.filter(open).sort((x, y) => x.distanceToSquared(eye) - y.distanceToSquared(eye))[0] : null) ?? all[0]!; b.stuck = 0; if (isFungus(p.def.id)) { this.burrow(p, to); return; } this.beam(p.pos, p.def.bot!.h); p.pos.copy(to); if (b.d.fly !== undefined) p.pos.y += b.d.fly; b.vy = 0; b.kick.set(0, 0, 0); b.lastX = to.x; b.lastZ = to.z; this.beam(to, b.d.h); }
  /** A flash of alien light: how robots come and go indoors. */
  beam(at: THREE.Vector3, h = 2) { const fx = this.w.fx, top = at.clone(); top.y += Math.max(4, h + 2); fx.beam(at, top, 0x8dff6a, 0.9, 0.45); fx.beam(at, top, 0xffffff, 0.3, 0.3); fx.light(top.setY(at.y + 1), 0x8dff6a, 9, 12, 0.35); fx.burst(top, 'sparks', 14, 1); this.w.audio.play('zap', { pos: at, gain: 0.7, pitch: 0.6 }); }
  /** Under the floor from now until the ground has opened for it. */
  sprout(p: PropImpl, seconds: number, done?: () => void) { const b = p.bot!; b.sink = 1; b.dig = { way: 'under', t: 0, len: 0, to: p.pos.clone(), warn: seconds, done }; this.w.place(p); this.lid(p); this.draw(p); }
  burrow(p: PropImpl, to: THREE.Vector3, o: { down?: number; warn?: number; done?(): void } = {}) {
    const b = p.bot!; if (b.dig || !p.alive) return false; const at = to.clone(); at.y = this.nav.floorAt(to.x, to.z); b.ask.shoot = b.ask.melee = 0; b.stun = 0; b.dig = { way: 'down', t: 0, len: o.down ?? 0.6, to: at, warn: o.warn ?? 1.3, done: o.done ? () => o.done!() : undefined };
    this.w.audio.play('fun_sink', { pos: p.pos, gain: 0.8 }); this.w.fx.burst(p.pos, 'soil', 14, 0.9); this.w.fx.burst(p.pos, 'spores', 14, 0.9); return true;
  }
  /** The floor over somebody who is about to come up. */
  private lid(p: PropImpl) { const b = p.bot!, g = b.dig!; this.w.sprout(p.pos, b.d.r, g.warn, () => { if (b.dig !== g || !p.alive) return; g.way = 'up'; g.t = 0; g.len = 0.42 + b.d.h * 0.13; if (isFungus(p.def.id)) this.w.audio.play(b.d.boss ? 'fun_roar' : 'fun_talk', { pos: p.pos, gain: 0.7, pitch: b.d.boss ? 1 : clamp(1.5 - b.d.h * 0.3, 0.5, 1.5) * rand(0.9, 1.1) }); }); }
  private digging(p: PropImpl, g: NonNullable<Bot['dig']>, dt: number, nav: Nav) {
    const b = p.bot!, me = this.w.playerPos, s = p.scale; g.t += dt; b.vel.set(0, 0, 0); b.kick.set(0, 0, 0); b.vy = 0; b.grounded = true; b.stuck = 0; b.lastX = p.pos.x; b.lastZ = p.pos.z;
    if (g.way === 'down') { b.sink = smooth(g.t / g.len) ** 0.8; if (g.t >= g.len) { b.sink = 1; g.way = 'under'; p.pos.copy(g.to); this.lid(p); } }
    else if (g.way === 'up') {
      const k = clamp(g.t / g.len), wob = Math.sin(k * 7.5) * (1 - k); b.sink = (1 - k) ** 2.4; p.object!.scale.set(s * (1 - wob * 0.13), s * (1 + wob * 0.2), s * (1 - wob * 0.13)); // out like a cork, then it remembers its size
      if (k >= 1) { b.sink = 0; b.dig = null; b.path = nav.path(p.pos.x, p.pos.z, b.d.big); p.object!.scale.setScalar(s); g.done?.(); }
    }
    b.yaw = Math.atan2(me.x - p.pos.x, me.z - p.pos.z); p.quat.setFromAxisAngle(UP, b.yaw);
  }
  private settleDown(p: PropImpl, dt: number, nav: Nav) {
    const b = p.bot!, f = nav.floorAt(p.pos.x, p.pos.z), gap = p.pos.y - f; if (b.grounded && gap > 0.45) { b.grounded = false; b.vy = 0; }
    if (b.grounded) { p.pos.y = damp(p.pos.y, f, 14, dt); b.vy = 0; } else { b.vy -= 14 * dt; p.pos.y += b.vy * dt; if (p.pos.y <= f) { p.pos.y = f; b.grounded = true; if (b.vy < -7) this.land(p, -b.vy); b.vy = 0; } } b.vel.y = b.vy;
  }
  /** Came down hard: a pod, or a boss who does not use the stairs. */
  private land(p: PropImpl, v: number) {
    const b = p.bot!, w = this.w, r = b.d.r + (b.d.big ? 1.6 : 0.9); w.fx.burst(p.pos, 'dust', b.d.weight > 3 || b.d.still ? 26 : 8, 1.6); w.audio.play(b.d.still || b.d.boss ? 'pod_land' : 'bot_step', { pos: p.pos, gain: 1 }); if (!b.d.still && !b.d.boss) return; w.shake(clamp((v / 14) * (18 / (6 + p.pos.distanceTo(w.playerPos))), 0, 1.4));
    for (const q of w.near(p.pos, r)) if (q !== p && !q.def.bot) { if (q.def.fixed || q.def.hp <= 200) w.damage(q, { damage: 200, source: 'impact', point: p.pos, foe: true }); else { w.blame(q as PropImpl); w.push(q, _a.copy(q.center).sub(p.pos).setY(1).normalize().multiplyScalar(q.mass * 4)); } }
    if (p.pos.distanceTo(w.playerPos) < r + 0.3) w.hurt(22, p.pos.clone(), { knock: 5 });
  }
  private glide(p: PropImpl, mx: number, mz: number, dt: number, nav: Nav, me: THREE.Vector3) {
    const b = p.bot!, d = b.d, floor = nav.bare(p.pos.x, p.pos.z) ? nav.floorAt(me.x, me.z) /* over the edge: as high as he is, or it dips */ : nav.floorAt(p.pos.x, p.pos.z), h = b.want === 2 ? b.height : b.stun > 0 ? 0.5 : d.fly!; b.grounded = false; const want = clamp(Math.max(floor, b.want === 2 ? nav.floorAt(me.x, me.z) : floor) + h - p.pos.y, -1, 1) * (b.stun > 0 ? 3 : 5); b.vy = damp(b.vy, want, 5, dt); b.vel.y = b.vy;
    _a.set(mx, b.vy, mz); const s = _a.length(); if (s > 0.05) {
      _a.divideScalar(s); _b.copy(p.pos); _b.y += d.h * 0.5; const hit = this.w.raycast(_b, _a, d.r + 0.15 + s * dt, undefined, SOLID);
      if (hit) { const n = hit.normal, v = mx * n.x + b.vy * n.y + mz * n.z; if (v < 0) { mx -= n.x * v; mz -= n.z * v; b.vy -= n.y * v; b.kick.multiplyScalar(0.5); if (hit.surf.kind === 'prop' && Math.abs(n.y) < 0.6) b.vy = Math.max(b.vy, 2.4); } }
    }
    const { min, max } = this.w.bounds; p.pos.x = clamp(p.pos.x + mx * dt, min[0] + d.r, max[0] - d.r); p.pos.z = clamp(p.pos.z + mz * dt, min[2] + d.r, max[2] - d.r); p.pos.y = clamp(p.pos.y + b.vy * dt, floor + 0.3, Math.max(floor + 1, max[1] - d.h));
  }
  /** Robots do not go round your furniture. */
  private trample(p: PropImpl, mx: number, mz: number) {
    const b = p.bot!, d = b.d, w = this.w, crush = d.crush ?? (d.big ? 400 : 40), y0 = p.pos.y + 0.12, y1 = p.pos.y + d.h, l = Math.hypot(mx, mz) || 1; let n = 0;
    for (const q of w.props.values()) {
      if (q.def.bot || !q.alive) continue; const rx = q.size.x * 0.5 + d.r, rz = q.size.z * 0.5 + d.r, x = q.center.x - p.pos.x, z = q.center.z - p.pos.z; if (Math.abs(x) > rx || Math.abs(z) > rz || q.center.y + q.size.y / 2 < y0 || q.center.y - q.size.y / 2 > y1) continue; if (!d.big && (isHeavy(q) || (x * mx + z * mz < 0 && !q.def.fixed))) continue;
      if (++n > 4) break; const boom = !!q.def.explosive; _a.set(mx / l + clamp(x, -1, 1) * 0.6, 0.35, mz / l + clamp(z, -1, 1) * 0.6).normalize();
      if (q.def.hp <= crush && !boom) w.damage(q, { damage: 1e5, source: 'impact', dir: _a.clone(), point: _b.copy(p.pos).setY(q.center.y).clone(), foe: true }); else if (!q.def.fixed) { w.blame(q); w.push(q, _a.multiplyScalar(Math.min(q.mass, d.big ? 1500 : 80) * 2.2)); } else if (d.big) w.damage(q, { damage: 90, source: 'impact', dir: _a.clone(), foe: true });
      if (!p.alive) return;
    }
  }
}
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
