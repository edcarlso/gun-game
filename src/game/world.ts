import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type {
  AudioApi, BlastOpts, ColliderSpec, DebrisOpts, ExplosionStyle, FxApi, FxHandle, HitInfo, LevelBuilder, LevelDef, LoopHandle, MaterialKind, PartZone, ProjectileKind, Prop, PropDef, SfxName, SkyDef, SpawnOpts, SpillOpts, V3, WeaponStats, WorldApi,
} from '../core/types';
import { isFungus, type Act, type BotId, type PropId } from '../core/catalog';
import type { Surf } from '../core/sculpt';
import { Sculpt } from '../core/sculpt';
import { clamp, DEG, rand } from '../core/math';
import { getProp } from '../props';
import { bell, type Bell, SLAM } from '../props/steel';
import { facing, price, Sheet, toll } from '../props/sheet';
import { hollow } from '../props/extra';
import { Bot, Mech } from './bots';
import { Hostile } from './hostile';
import { type Coat, Fuel } from './fuel';
import { type Prune, Shrooms } from './shrooms';
import { Spores } from './spores';
import { isHeavy, type Slope } from './nav';
import { Squad } from './squad';
import { Tinder } from './tinder';

type Body = RAPIER.RigidBody;
/** What one big round does to plate. The first 20 always count in full: a pistol never notices there is any. */
const dent = (d: number, hit: number) => (d <= WHOLE ? d : WHOLE + (hit - WHOLE) * (1 - Math.exp((WHOLE - d) / (hit - WHOLE))));
const WHOLE = 20, /** Under this share of what it should have done, it says clang. */ CLANG = 0.35;
/** The aim rule: this far past the edge of a soft spot is still on it, in degrees; and never less than so many metres or this share of its size, for things that wobble in front of his nose. */
const NEAR_ENOUGH = Math.tan(1 * DEG), CLOSE = 0.1, ROOMY = 0.35;
/** A hose has to stay on a soft spot this long before it counts, and may be off it this long without starting again: what sweeps past or climbs past was not aimed. What it does to plate hardly staggers anybody. Seconds, seconds, share. */
const HOLD = 0.13, LAPSE = 0.12, HOSED = 0.3;
/** Fire out of the flamethrower goes this many things further, and never has more than so many burning at once: a match is not to win a shop. */
/** So long after the last tracer round it has gone out again, seconds: longer than any gun takes to reload two. */ const COLD = 5, DRY: ReadonlySet<string> = new Set(['paper', 'fabric', 'fir']);
const HOPS = 2, LIT = 12, /** What grows burns better. After plate, or plate would eat it. */ DRY_ROT = 1.6;
/** His own far-off blasts take this much of a healthy plated thing at most, and as much again every so many seconds. What is soft has been let off already (muffle), so there one shell is always one shell, and only a stream of them runs dry. */
const FAR = 0.65, FAR_REFILL = 1, SHELL = 84;
/** Metres from a wall that a nuke may be and still have hit the house: props/city-fall.ts. */ export const BESIDE = 4.5;
export type Surface = { kind: 'prop'; prop: PropImpl; part?: string } | { kind: 'debris'; d: Debris } | { kind: 'static'; material: MaterialKind; /** A sign that plays. */ bell?: Bell; spec?: ColliderSpec; /** Scenery, but not for ever: hits on it are hits on this. */ of?: PropImpl };
export interface RayHit { point: THREE.Vector3; normal: THREE.Vector3; dist: number; surf: Surface; body: Body | null }
interface Model { proto: THREE.Object3D; size: THREE.Vector3; center: THREE.Vector3; colliders: ColliderSpec[] }
export interface Debris { o: THREE.Object3D; body: Body; life: number; max: number; opts: DebrisOpts; fire: FxHandle | null; trailT: number; base: THREE.Vector3; offset: THREE.Vector3; gone?: boolean; keep: boolean }
interface Pool { meshes: THREE.InstancedMesh[]; locals: THREE.Matrix4[]; cap: number; used: number; free: number[]; mats: THREE.Matrix4[]; dirty: boolean }

/** One hit zone of one prop, alive. */
export interface Zone { def: PartZone; hp: number; alive: boolean; /** A soft spot that is not showing. */ shut: boolean; cols: { col: RAPIER.Collider; spec: ColliderSpec }[] }
/** Collision groups. Everything still touches everything except robots, which only bullets and queries can feel. */
export const GROUP = { STATIC: 1, HEAVY: 2, LIGHT: 4, DEBRIS: 8, BOT: 16 };
/** What stops a robot or its view: scenery and heavy props. */
export const SOLID = GROUP.STATIC | GROUP.HEAVY;
const member = (g: number) => ((g << 16) | (g === GROUP.BOT ? 0 : 0xffff)) >>> 0, seek = (g: number) => ((0xffff << 16) | g) >>> 0;
/** For the player's own legs: he walks up to robots, not into them. */
export const NOT_BOTS = seek(0xffff & ~GROUP.BOT);

const models = new Map<string, Model>(), NOTHING = new THREE.Object3D();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
/** Their numbers start here, so nobody else's change. */ const EXTRA = 1e6;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), /** Pieces of debris that may ask to be left till last. */ KEPT = 6;
const volume = (c: ColliderSpec) => (c.k === 'box' ? 8 * c.half[0] * c.half[1] * c.half[2] : c.k === 'cyl' ? Math.PI * c.r * c.r * c.h : (4 / 3) * Math.PI * c.r ** 3);
/** World-owned geometry and one-off materials. Anything flagged shared outlives the level. */
function freeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.geometry) return; if (!m.geometry.userData.shared) m.geometry.dispose();
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x && !x.userData.shared) x.dispose();
  });
}

function model(def: PropDef, variant: number): Model {
  if (def.drawn) return { proto: NOTHING, size: new THREE.Vector3(...def.drawn.size), center: new THREE.Vector3(...def.drawn.center), colliders: def.colliders as ColliderSpec[] };
  const key = `${def.id}:${variant}`;
  let m = models.get(key);
  if (!m) {
    const proto = def.model(variant); proto.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(proto, true), size = b.getSize(new THREE.Vector3()), center = b.getCenter(new THREE.Vector3());
    const c = typeof def.colliders === 'function' ? def.colliders(variant) : def.colliders;
    const colliders: ColliderSpec[] = c ?? [{ k: 'box', half: [Math.max(0.01, size.x / 2), Math.max(0.01, size.y / 2), Math.max(0.01, size.z / 2)], p: [center.x, center.y, center.z] }];
    models.set(key, (m = { proto, size, center, colliders }));
  }
  return m;
}

export class PropImpl implements Prop {
  alive = true; burning = false; state: Record<string, any> = {}; object: THREE.Object3D | null = null;
  pos = new THREE.Vector3(); quat = new THREE.Quaternion(); center = new THREE.Vector3(); size = new THREE.Vector3();
  /** Too big to be a ball. */ hull?: THREE.Box3; body!: Body; scale = 1; lively = false; slot = -1; pool: Pool | null = null; fire: FxHandle | null = null; counted = false; /** Counted and paid already, by `encore`. */ paid = false; localCenter = new THREE.Vector3(); spreadT = 0; pv = new THREE.Vector3(); /** Until when a fall is a robot's fault, not the player's. */ mess = 0; /** When he last hit it, and whether it was in the air just before. */ hitAt = -9; up = false; bot: Bot | null = null; /** What the flamethrower left on it: Fuel's. */ coat: Coat | null = null; /** Lit by fuel, and how many things away from it. Other fire has none. */ hops?: number; zones: Zone[] = []; solids: ColliderSpec[] = []; parts: Record<string, Zone> = {};
  constructor(readonly uid: number, readonly def: PropDef, readonly variant: number, public hp: number) {}
  get mass() { return this.def.mass * this.scale ** 3; }
  /** Metres below where it says it is: things that come out of the floor. */ get under() { return this.bot ? this.bot.sink * (this.size.y + 0.25) : 0; }
  sync() {
    this.center.copy(this.localCenter).applyQuaternion(this.quat).add(this.pos); const under = this.under; this.center.y -= under;
    if (this.object) { this.object.position.copy(this.pos); this.object.position.y -= under; this.object.quaternion.copy(this.quat); }
    else if (this.pool) {
      _m.compose(this.pos, this.quat, _v2.setScalar(this.scale)); this.pool.mats[this.slot]!.copy(_m); this.pool.dirty = true;
      this.pool.meshes.forEach((im, i) => im.setMatrixAt(this.slot, _m2.multiplyMatrices(_m, this.pool!.locals[i]!)));
    }
  }
}
const _m2 = new THREE.Matrix4();

export interface WorldHooks {
  /** A hit on something that has been paid for and still stands, and the seconds it took. */ encore?(spent: number): void;
  kill(p: PropImpl, h: HitInfo): void; /** A mushroom of the scenery, for the book and nothing else. `build`: if not what he is holding. */ weed?(build?: string): void; armor(p: PropImpl): void; shake(a: number): void; slowmo(s: number, k: number): void;
  bonus(p: THREE.Vector3, label: string, v: number, quiet?: boolean): void; launch(k: ProjectileKind, p: THREE.Vector3, v: THREE.Vector3, s?: WeaponStats['splash']): void;
  /** Only where there are robots. */ hurt?(amount: number, from: THREE.Vector3, knock: number): boolean; part?(p: PropImpl, z: PartZone, /** Where, if that is not where the prop is. */ at?: THREE.Vector3): void; /** A bullet in an open soft spot; `kill` once more when that finished it. */ weak?(p: PropImpl, z: PartZone, kill: boolean): void; gone?(p: PropImpl): void; shove?(x: number, z: number, to?: THREE.Vector3): void; sky?(d: Partial<SkyDef>, seconds: number): void;
}

/** One loaded level: scene graph, rigid bodies, props, debris and destruction rules. */
export class World implements LevelBuilder {
  scene = new THREE.Scene(); time = 0; playerPos = new THREE.Vector3(); playerEye = new THREE.Vector3(0, 1.66, 0); playerVel = new THREE.Vector3(); playerYaw = 0;
  /** How far a point is from the middle of his view, seen from above, radians. */ offView(x: number, z: number) { const a = Math.atan2(this.playerPos.x - x, this.playerPos.z - z) - this.playerYaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); }
  /** Set before build. */ act: Act = 1; climb: LevelDef['climb'];
  /** Where the player may go; set before build. */ bounds: { min: V3; max: V3 } = { min: [-40, 0, -40], max: [40, 20, 40] }; readonly solids: ColliderSpec[] = []; private _mech: Mech | null = null; private _foe: Hostile | null = null; private _spores: Spores | null = null; private _shrooms: Shrooms | null = null; private _fuel: Fuel | null = null;
  phys = new RAPIER.World({ x: 0, y: -12, z: 0 });
  /** LevelDef.fuse. */ fuse?: number;
  props = new Map<number, PropImpl>(); total = 0; destroyed = 0; ready = false;
  private uid = 1; private uids = 0; private surf = new Map<number, Surface>(); private pools = new Map<string, Pool>();
  private debrisList: Debris[] = []; private timers: { t: number; fn: () => void }[] = []; private ticks: ((dt: number, t: number) => void)[] = [];
  private updaters = new Set<PropImpl>(); /** Have hit zones nobody can touch. */ private haunted = new Set<PropImpl>(); private burningSet = new Set<PropImpl>(); private fireLoop: LoopHandle | null = null;
  private anchor = this.phys.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  private ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  maxDebris = 40; crowd = 8;
  private owned: ({ dispose(): void } | { stop(): void })[] = []; private roots: THREE.Object3D[] = [];

  constructor(readonly fx: FxApi, readonly audio: AudioApi, private hooks: WorldHooks) { fx.ground = (x, y, z) => this.under(x, y, z); fx.foot = (x, y, z) => { for (const p of this.claims) if (p.alive && p.hull!.distanceToPoint(_v.set(x, y, z)) < BESIDE) return p.pos; return null; }; }
  /** The ground there: fx.ground. What can be brought down does not count, it will be gone when it matters. */
  private under(x: number, y: number, z: number) { Object.assign(this.ray.origin, { x, y, z }); Object.assign(this.ray.dir, { x: 0, y: -1, z: 0 }); const h = this.phys.castRay(this.ray, 120, true, undefined, seek(GROUP.STATIC), undefined, undefined, (c) => { const s = this.surf.get(c.handle); return s?.kind === 'static' && !s.of; }); return h && h.timeOfImpact > 1e-3 ? y - h.timeOfImpact : null; }

  // ── building ──
  private colliderDesc(c: ColliderSpec, s = 1): RAPIER.ColliderDesc {
    let d: RAPIER.ColliderDesc; const min = 0.004;
    if (c.k === 'box') {
      d = RAPIER.ColliderDesc.cuboid(Math.max(min, c.half[0] * s), Math.max(min, c.half[1] * s), Math.max(min, c.half[2] * s));
      if (c.rx || c.ry || c.rz) d.setRotation(_q.setFromEuler(new THREE.Euler(c.rx ?? 0, c.ry ?? 0, c.rz ?? 0)));
    } else if (c.k === 'cyl') {
      d = RAPIER.ColliderDesc.cylinder(Math.max(min, (c.h / 2) * s), Math.max(min, c.r * s));
      if (c.axis === 'x') d.setRotation(_q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))); else if (c.axis === 'z') d.setRotation(_q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
    } else d = RAPIER.ColliderDesc.ball(Math.max(min, c.r * s));
    if (c.p) d.setTranslation(c.p[0] * s, c.p[1] * s, c.p[2] * s);
    return d;
  }
  statics(o: THREE.Object3D, colliders: ColliderSpec[], material: MaterialKind = 'concrete') {
    this.scene.add(o); this.roots.push(o);
    for (const c of colliders) { this.solids.push(c); if (this.lent.has(c)) continue; const col = this.phys.createCollider(this.colliderDesc(c).setFriction(0.8).setCollisionGroups(member(GROUP.STATIC)), this.anchor); this.walls.set(c, col); this.surf.set(col.handle, { kind: 'static', material, spec: c }); }
  }
  /** Belong to scenery that breaks: on the floor plan with the rest, but the collider is the prop's. */ readonly lent = new Set<ColliderSpec>(); private late: PropImpl[] = [];
  /** Not in `props` before settle(): whoever dresses the place after it is built must find the same room as if this were still plain scenery. */
  stand(def: PropDef, at: V3, ry: number, specs: readonly ColliderSpec[], plates: readonly ColliderSpec[] = []) { for (const c of specs) this.lent.add(c); const p = this.raise(def, at, { ry, variant: 0 }); for (const f of this.faces) if (plates.includes(f.of)) f.bell.on = p; return p; }
  /** What robots walk on and round. Scenery that breaks has its own say there. */ get plan() { return this.solids.filter((c) => !this.lent.has(c)); }
  /** Which collider is whose. */ private readonly walls = new Map<ColliderSpec, RAPIER.Collider>();
  /** This piece of scenery is a stem: sounds like one, and may go. */ soften(c: ColliderSpec) { const h = this.walls.get(c); if (h) this.surf.set(h.handle, { ...(this.surf.get(h.handle) as Surface & { kind: 'static' }), material: 'fungus' }); }
  /** A stem goes. Whoever leant on it, walked round it or hid behind it finds out. */
  uproot(c: ColliderSpec) {
    const h = this.walls.get(c), i = this.solids.indexOf(c); if (i >= 0) this.solids.splice(i, 1); if (!h) return; this.walls.delete(c); this.surf.delete(h.handle); this.phys.removeCollider(h, false); if (this._mech?.mapped) this._mech.nav.reopen(c, this.plan);
    const [x, y, z] = c.p ?? [0, 0, 0], r = c.k === 'cyl' ? Math.max(c.r, c.h / 2) : 1; for (const q of this.props.values()) if (!q.def.fixed && !q.bot && Math.hypot(q.center.x - x, q.center.y - y, q.center.z - z) < r + 0.6 + q.size.length() / 2) q.body.wakeUp();
  }
  /** Everything solid that stands inside `box` belongs to `p` from now on, and `p` is as big as `box`: props/city-fall.ts. It stays scenery for whoever walks or looks. */
  private claims: PropImpl[] = []; claim(p: PropImpl, box: THREE.Box3) { p.hull = box; this.claims.push(p); const all = box.clone().expandByScalar(1.3); for (const s of this.surf.values()) if (s.kind === 'static' && s.spec && all.containsPoint(_v.set(...((s.spec.p ?? [0, -9, 0]) as [number, number, number]))) && (s.spec.k !== 'box' || Math.max(s.spec.half[0], s.spec.half[2]) < 7)) s.of = p; }
  /** Takes what is left of that away again, from `y` up. */
  raze(p: PropImpl, y: number) {
    for (const [h, s] of [...this.surf]) if (s.kind === 'static' && s.of === p && s.spec!.p![1] >= y) { this.surf.delete(h); this.walls.delete(s.spec!); const c = this.phys.getCollider(h), i = this.solids.indexOf(s.spec!); if (c) this.phys.removeCollider(c, true); if (i >= 0) this.solids.splice(i, 1); }
    const b = p.hull!, on = (q: { x: number; y: number; z: number }) => q.x > b.min.x - 1.5 && q.x < b.max.x + 1.5 && q.z > b.min.z - 1.5 && q.z < b.max.z + 1.5; for (const q of this.props.values()) if (!q.def.fixed && !q.bot && on(q.pos)) q.body.wakeUp(); for (const d of this.debrisList) if (on(d.body.translation())) d.body.wakeUp();
  }
  /** What grows on it goes with it. */ bury(over: (x: number, z: number) => boolean, build?: string, foe?: boolean) { this._shrooms?.bury(over, { damage: 0, build, foe }); }
  /** Scenery that is gone, and what act three had grown on it. */ readonly bared: PropImpl[] = []; bare(p: PropImpl, h: Partial<HitInfo>) { this.bared.push(p); this._shrooms?.shed(p, { damage: 1e6, fire: h.source === 'fire', build: h.build, foe: !!h.foe || this.theirs }, h.dir); }
  /** The floor plan of one corner, once more. */ replan(b: THREE.Box3) { if (this._mech?.mapped) this._mech.nav.redo(b, this.plan); }
  /** Out of the way, please: a push, or a place to stand. */ shove(x: number, z: number, to?: THREE.Vector3) { this.hooks.shove?.(x, z, to); }
  /** Ways in that are not there any more, and what to use instead. */ detour?: (p: V3) => { p: V3; how?: 'pod' } | null;
  /** Signs that are scenery, and each side they can be shot from. */ readonly bells: Bell[] = []; readonly faces: { bell: Bell; at: THREE.Vector3; n: THREE.Vector3; w: number; h: number; of: ColliderSpec; col: RAPIER.Collider }[] = [];
  chime(c: Extract<ColliderSpec, { k: 'box' }>, dull?: 'wood' | 'paper', bare = false) {
    const at = new THREE.Vector3(...((c.p ?? [0, 0, 0]) as [number, number, number])), a = c.ry ?? 0, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), back = this.faces.find((q) => q.at.distanceTo(at) < 0.4 && q.n.dot(n) < -0.9), w = 2 * c.half[0], h = 2 * c.half[1], b = back?.bell ?? bell(at, w * h, new Sheet(this, { at: facing(at.x, at.y, at.z, a), w, h, takes: toll(w * h, !!dull), dull, bare })); /* the other side of the same one, and one health */ if (!back) this.bells.push(b); else b.sheet.back = Math.max(b.sheet.back, 0.02, -b.at.clone().sub(at).dot(n));
    const col = this.phys.createCollider(this.colliderDesc(c).setCollisionGroups(member(GROUP.BOT)), this.anchor); this.faces.push({ bell: b, at, n, w: c.half[0], h: c.half[1], of: c, col }); this.surf.set(col.handle, { kind: 'static', material: dull ?? 'metal', bell: b });
  }
  /** What it was screwed to is gone. */
  unscrew(c: ColliderSpec) { const i = this.faces.findIndex((f) => f.of === c), f = this.faces[i]; if (!f) return; this.faces.splice(i, 1); if (!this.faces.some((q) => q.bell === f.bell)) { this.bells.splice(this.bells.indexOf(f.bell), 1); f.bell.sheet.gone = true; f.bell.sheet.sweep(); this.loose.delete(f.bell.sheet); } this.surf.delete(f.col.handle); this.phys.removeCollider(f.col, true); }
  /** Those that burn. */ readonly tinder = new Tinder(this);
  /** Hanging by one bolt, and swinging. */ readonly loose = new Set<Sheet>(); /** Two a frame: a rocket in the car park gets all of them, and each has to be cut out. */ private due: [Bell, Partial<HitInfo>][] = [];
  /** A sign that counts comes apart by its own rules, but from where it hangs. */ private askew: Sheet | null = null;
  topple(b: Bell, h: Partial<HitInfo>) { if (!this.due.some((q) => q[0] === b)) this.due.push([b, h]); }
  /** Meshes of the scenery, for whoever wants something out of them. */
  *drawn(): Iterable<THREE.Mesh> { for (const o of this.roots) { const l: THREE.Mesh[] = []; o.traverseVisible((c) => { const m = c as THREE.InstancedMesh; if (m.isMesh && !m.isInstancedMesh && (m.material as THREE.Material).blending !== THREE.AdditiveBlending) l.push(m); }); yield* l; } }
  /** Whose corners those are, if they are a mushroom's. */ grown(m: THREE.Mesh): (i: number) => boolean { return this._shrooms?.owns(m) ?? (() => false); }
  /** They have put a newer sign over an older one: from when the newer one moves, both are one sheet, and nobody rings the older. */
  over(s: Sheet) { if (s.o.prop) return; const inv = s.place(new THREE.Matrix4()).invert(); for (const f of [...this.faces]) { const q = f.bell.sheet; if (q === s || q.o.w > s.o.w || q.o.h > s.o.h) continue; _v.copy(f.at).applyMatrix4(inv); if (Math.abs(_v.x) < s.o.w / 2 && Math.abs(_v.y) < s.o.h / 2 && _v.z < 0 && _v.z > -s.back - 0.3) this.unscrew(f.of); } }
  /** What only the sign needed: the solid of its own board. From when it hangs, or he is shooting at where it was. */
  slacken(s: Sheet) {
    if (s.o.prop) return; const b = this.bells.find((q) => q.sheet === s), inv = s.place(new THREE.Matrix4()).invert(), { w, h } = s.o, on = b?.on as PropImpl | undefined, at = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), c = new THREE.Vector3();
    const within = (half: V3) => { M.compose(at, q, ONE).premultiply(inv); for (let i = 0; i < 8; i++) { c.set((i & 1 ? 1 : -1) * half[0], (i & 2 ? 1 : -1) * half[1], (i & 4 ? 1 : -1) * half[2]).applyMatrix4(M); if (Math.abs(c.x) > w / 2 + 0.3 || Math.abs(c.y) > h / 2 + 0.3 || c.z > 0.35 || c.z < -s.back - 0.45) return false; } return true; };
    for (const [c] of [...this.walls]) if (c.k === 'box') { at.set(...((c.p ?? [0, 0, 0]) as [number, number, number])); q.setFromEuler(new THREE.Euler(c.rx ?? 0, c.ry ?? 0, c.rz ?? 0)); if (within(c.half)) this.uproot(c); }
    if (on?.alive) { const l = Array.from({ length: on.body.numColliders() }, (_, i) => on.body.collider(i)), own = l.filter((k) => { const e = k.halfExtents() as { x: number; y: number; z: number } | null; if (!e) return false; at.copy(k.translation() as THREE.Vector3); q.copy(k.rotation() as THREE.Quaternion); return within([e.x, e.y, e.z]); }); if (own.length < l.length) for (const k of own) { this.surf.delete(k.handle); this.phys.removeCollider(k, false); } }
    this._shrooms?.shed(this.token(s), { damage: 1e6, foe: true }, undefined, false);
  }
  /** Its faces go where it goes, as long as it swings. */
  private trail(s: Sheet) {
    if (s.o.prop || s.gone || s.stage < 2) return; const { x, y, a } = s.hang, inv = s.place(new THREE.Matrix4()).invert(), C = Math.cos(a), S = Math.sin(a), at = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const f of this.faces) if (f.bell.sheet === s) { at.copy(f.at).applyMatrix4(inv); at.set(x + at.x * C - at.y * S, y + at.x * S + at.y * C, at.z).applyMatrix4(s.place(_m)); f.col.setTranslation(at); f.col.setRotation(q.setFromAxisAngle(_v.set(Math.sin(s.yaw), 0, Math.cos(s.yaw)), a).multiply(_q.setFromAxisAngle(_v2.set(0, 1, 0), Math.atan2(f.n.x, f.n.z)))); }
  }
  /** Something with a price on it, for the minute it takes to pay. Screwed to something with a price of its own, it comes out of that. */
  private token(s: Sheet, on?: Prop) { const m = s.place(new THREE.Matrix4()), k = m.getMaxScaleOnAxis(), { w, h, dull } = s.o, p = new PropImpl(EXTRA + this.uids++, { id: 'extra', extra: true, counts: false, fixed: true, name: dull ? 'Handwritten' : 'Final Notice', value: price(w * h * k * k), hp: 1, material: dull ?? 'metal', mass: 10, model: () => NOTHING }, 0, 0); if (on?.def.extra) { p.def.value = Math.max(1, Math.min(p.def.value, on.def.value - 1)); on.def.value = Math.max(1, on.def.value - p.def.value); } p.alive = false; p.size.set(w, h, 0.16).multiplyScalar(k); p.quat.setFromRotationMatrix(_m.extractRotation(m)); p.center.copy(s.middle); p.pos.copy(p.center).add(_v.set(0, (-h / 2) * k, 0).applyQuaternion(p.quat)); return p; }
  /** Down comes a sign: face, frame, solid, bell and both sides. What it was screwed to stays, unless there is nothing left of that but the air where the sign was. */
  fell(b: Bell, hit: Partial<HitInfo>) {
    const s = b.sheet; if (s.gone) return; const on = b.on as PropImpl | undefined, t = this.token(s, on), h = this.fill(t, hit), m = s.place(new THREE.Matrix4()); s.fall(h); this.slacken(s); this.loose.delete(s); const inv = m.clone().invert();
    this.over(s); for (const f of [...this.faces]) if (f.bell === b) this.unscrew(f.of);
    const { w, h: high } = s.o, next = { damage: 1, source: 'chain', dir: h.dir.clone(), foe: h.foe, gun: h.gun, build: h.build } as const, bare = on?.alive && hollow(on, inv, w, high, s.back, (a, d, l) => { const r = this.raycast(_v.copy(a).applyMatrix4(m).clone(), _v2.copy(d).transformDirection(m).clone(), l); return r?.surf.kind === 'prop' && r.surf.prop === on; });
    if (bare) this.destroy(on, h); else if (!h.foe) this.hooks.kill(t, h); if (s.o.prop) return; this.bare(t, h);
    for (const q of this.near(t.center, t.size.length() / 2 + 0.5)) { if (q === on || q.bot) continue; if (!q.def.fixed && q.def.hang === undefined) { q.body.wakeUp(); continue; } const l = q.center.clone().applyMatrix4(inv); if (Math.abs(l.x) < w / 2 + 0.05 && Math.abs(l.y) < high / 2 + 0.2 && Math.abs(l.z + s.back / 2) < 0.3 + s.back / 2 && q.size.length() < t.size.length()) this.after(rand(0.03, 0.16), () => { if (q.alive) this.destroy(q, next); }); }
  }
  /** The sign a bullet found, when all it hit was the thick box round the frame the sign is in. */
  bellAt(p: THREE.Vector3, d: THREE.Vector3): Bell | undefined {
    for (const f of this.faces) { const k = d.dot(f.n); if (k > -0.12) continue; const x = f.at.x - p.x, y = f.at.y - p.y, z = f.at.z - p.z, t = (x * f.n.x + z * f.n.z) / k; if (t < -0.1 || t > 0.5) continue; if (f.bell.sheet.stage === 2) { _v.copy(d).multiplyScalar(t).add(p).applyMatrix4(f.bell.sheet.place(_m).invert()); if (f.bell.sheet.holds(_v.x, _v.y)) return f.bell; continue; } if (Math.abs(d.y * t - y) < f.h && Math.abs((d.x * t - x) * f.n.z - (d.z * t - z) * f.n.x) < f.w) return f.bell; } return undefined;
  }
  block(surf: Surf, w: number, h: number, d: number, p: V3, ry = 0, material: MaterialKind = 'concrete') {
    const o = new Sculpt().box(surf, w, h, d).build(); o.position.set(p[0], p[1] + h / 2, p[2]); o.rotation.y = ry;
    this.statics(o, [{ k: 'box', half: [w / 2, h / 2, d / 2], p: [p[0], p[1] + h / 2, p[2]], ry }], material);
  }
  ground(size: number, surf: Surf, material: MaterialKind = 'dirt', draw?: (g: CanvasRenderingContext2D, px: number) => void) {
    const geo = new THREE.PlaneGeometry(size, size); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: draw ? 0xffffff : new THREE.Color(surf[1] as THREE.ColorRepresentation), roughness: 0.95, metalness: 0 });
    if (draw) {
      const c = document.createElement('canvas'), px = 1024; c.width = c.height = px; const g = c.getContext('2d')!;
      g.fillStyle = typeof surf[1] === 'number' ? `#${surf[1].toString(16).padStart(6, '0')}` : surf[1]; g.fillRect(0, 0, px, px); draw(g, px);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.map = t; this.owned.push(t);
    }
    this.owned.push(geo, mat);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
    this.statics(m, [{ k: 'box', half: [size / 2, 1, size / 2], p: [0, -1, 0] }], material);
  }
  lamp(p: V3, color: number, intensity: number, distance: number) { const l = new THREE.PointLight(color, intensity, distance, 1.6); l.position.set(...(p as [number, number, number])); this.scene.add(l); }
  tick(fn: (dt: number, time: number) => void) { this.ticks.push(fn); }
  own<T extends { dispose(): void } | { stop(): void }>(h: T): T { this.owned.push(h); return h; }
  /**
   * Call once the level is built. Rapier only finds contacts during a step, so on a normal first one every stack free-falls a hair and
   * then pops apart. One weightless step registers the contacts; after that everything sleeps until something hits it.
   */
  settle() {
    for (const p of this.late) if (p.alive) { this.props.set(p.uid, p); if (this._mech?.mapped) this._mech.nav.add(p); } this.late = [];
    const g = this.phys.gravity; this.phys.gravity = { x: 0, y: 0, z: 0 }; this.phys.step(); this.phys.gravity = g;
    for (const p of this.props.values()) if (!p.def.fixed && !p.lively && !p.bot) { p.body.setLinvel({ x: 0, y: 0, z: 0 }, false); p.body.setAngvel({ x: 0, y: 0, z: 0 }, false); if (p.def.hang === undefined) p.body.sleep(); }
    this.ready = true;
  }

  private pool(key: string, m: Model): Pool {
    let p = this.pools.get(key);
    if (!p) this.pools.set(key, (p = { meshes: [], locals: [], cap: 0, used: 0, free: [], mats: [], dirty: false }));
    if (p.used >= p.cap && !p.free.length) {
      const cap = p.cap ? p.cap * 2 : 16; const old = p.meshes; p.meshes = []; p.locals = [];
      m.proto.updateMatrixWorld(true);
      m.proto.traverse((o) => {
        const me = o as THREE.Mesh; if (!me.isMesh) return;
        const im = new THREE.InstancedMesh(me.geometry, me.material, cap); im.castShadow = me.castShadow; im.receiveShadow = me.receiveShadow; im.renderOrder = me.renderOrder; im.frustumCulled = false;
        for (let i = 0; i < cap; i++) im.setMatrixAt(i, i < p!.used ? _m2.multiplyMatrices(p!.mats[i]!, me.matrixWorld) : ZERO);
        im.count = p!.used; p!.meshes.push(im); p!.locals.push(me.matrixWorld.clone()); this.scene.add(im);
      });
      for (const o of old) { this.scene.remove(o); o.dispose(); }
      p.cap = cap; p.dirty = true;
    }
    return p;
  }
  /** Out of the crowd, with a model of its own: for something that is about to look different from the rest. */
  single(prop: Prop) { const p = prop as PropImpl; if (!p.pool || p.object) return; this.unpool(p); p.object = model(p.def, p.variant).proto.clone(true); p.object.scale.setScalar(p.scale); this.scene.add(p.object); p.sync(); p.object.updateMatrixWorld(true); }
  private unpool(p: PropImpl) { if (!p.pool) return; p.pool.meshes.forEach((m) => m.setMatrixAt(p.slot, ZERO)); p.pool.mats[p.slot]!.copy(ZERO); p.pool.dirty = true; p.pool.free.push(p.slot); p.pool = null; }
  spawn(id: PropId, at: V3 | THREE.Vector3, o: SpawnOpts = {}): Prop { return this.raise(getProp(id), at, o); }
  private raise(def: PropDef, at: V3 | THREE.Vector3, o: SpawnOpts): Prop {
    const variant = o.variant ?? Math.floor(Math.random() * (def.variants ?? 1)), m = model(def, variant), s = o.scale ?? 1;
    const p = new PropImpl(def.extra ? EXTRA + this.uids++ : this.uid++, def, variant, def.hp); p.scale = s; if (o.state) Object.assign(p.state, o.state);
    if (Array.isArray(at)) p.pos.set(at[0]!, at[1]!, at[2]!); else p.pos.copy(at as THREE.Vector3);
    p.size.copy(m.size).multiplyScalar(s); p.localCenter.copy(m.center).multiplyScalar(s); p.quat.setFromAxisAngle(_v.set(0, 1, 0), o.ry ?? 0); if (o.rz) p.quat.multiply(new THREE.Quaternion().setFromAxisAngle(_v.set(0, 0, 1), o.rz));
    const top = (m.center.y + m.size.y / 2) * s, anchor = p.pos.clone();
    if (def.hang !== undefined) p.pos.y -= top + def.hang;
    if (def.bot) p.bot = new Bot(def.bot);
    const bd = def.bot ? RAPIER.RigidBodyDesc.kinematicPositionBased() : def.fixed ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.05).setAngularDamping(def.hang !== undefined ? 0.6 : 0.4);
    bd.setTranslation(p.pos.x, p.pos.y, p.pos.z).setRotation(p.quat); if (def.mass < 3 && !def.fixed) bd.setCcdEnabled(false);
    p.body = this.phys.createRigidBody(bd);
    p.solids = m.colliders; const group = member(def.bot || def.soft ? GROUP.BOT : isHeavy(p) ? GROUP.HEAVY : GROUP.LIGHT);
    p.lively = o.asleep === false; const vol = m.colliders.reduce((a, c) => a + volume(c), 0) || 1;
    for (const c of m.colliders) {
      const col = this.phys.createCollider(this.colliderDesc(c, s).setMass(Math.max(1e-4, (p.mass * volume(c)) / vol)).setFriction(0.7).setRestitution(def.material === 'rubber' ? 0.6 : 0.12).setCollisionGroups(group), p.body);
      this.surf.set(col.handle, { kind: 'prop', prop: p });
    }
    for (const z of def.parts ?? []) {
      const zone: Zone = { def: z, hp: z.hp, alive: true, shut: !!z.shut, cols: [] }; p.zones.push(zone); p.parts[z.name] = zone;
      for (const c of z.colliders) { const col = this.phys.createCollider(this.colliderDesc(c, s).setMass(1e-4).setFriction(0.7).setCollisionGroups(z.ghost ? member(GROUP.BOT) : group), p.body); this.surf.set(col.handle, { kind: 'prop', prop: p, part: z.name }); zone.cols.push({ col, spec: c }); }
      if (z.ghost) this.haunted.add(p);
    }
    if (p.bot) this.mech.add(p, m.proto);
    else if (def.instanced && def.hang === undefined) {
      const pool = this.pool(`${def.id}:${variant}`, m); p.pool = pool; p.slot = pool.free.pop() ?? pool.used++; pool.mats[p.slot] ??= new THREE.Matrix4(); for (const im of pool.meshes) im.count = pool.used;
    } else if (!def.drawn) { p.object = m.proto.clone(true); p.object.scale.setScalar(s); this.scene.add(p.object); }
    if (def.hang !== undefined) {
      this.phys.createImpulseJoint(RAPIER.JointData.spherical({ x: anchor.x, y: anchor.y, z: anchor.z }, { x: 0, y: top + def.hang, z: 0 }), this.anchor, p.body, true);
      if (def.hang > 0.02) { const rope = new Sculpt().cyl(['matte', '#b9a27a'], 0.012, 0.012, def.hang / s, { p: [0, (top + def.hang / 2) / s, 0] }, 'y', 5).build(); rope.name = 'rope'; rope.traverse((c) => { const g = (c as THREE.Mesh).geometry; if (g) this.owned.push(g); }); p.object!.add(rope); }
    } else if (!def.fixed && !p.bot && o.asleep !== false) p.body.sleep();
    p.sync(); if (def.extra && !this.ready) this.late.push(p); else this.props.set(p.uid, p);
    if (def.onUpdate) this.updaters.add(p);
    if (def.counts !== false && !this.ready && !p.bot) { p.counted = true; this.total++; } if (this.ready && this._mech?.mapped) this._mech.nav.add(p);
    def.onSpawn?.(p, this); if (p.bot && this._mech?.truce) p.state.loop?.stop(); // late for a party that is over
    return p;
  }

  // ── robots ──
  get mech() { return (this._mech ??= new Mech(this)); } private get foe() { return (this._foe ??= new Hostile(this)); } get spores() { return (this._spores ??= new Spores(this)); } /** Only act three has any: Growth asks first. */ get shrooms() { return (this._shrooms ??= new Shrooms(this, (build) => this.hooks.weed?.(build))); } get fuel() { return (this._fuel ??= new Fuel(this)); }
  /** Get models, draw batches and the floor plan ready while the level is loading. */
  arm(ids: Iterable<PropId>, tokens: number) { const all = [...ids]; if (all.some(isFungus)) void this.spores; for (const id of new Set<PropId>([...all, 'bot_rocket', 'bot_pod'])) { const d = getProp(id); if (d.bot) for (let v = 0; v < (d.variants ?? 1); v++) this.mech.prime(id, v, model(d, v).proto); } this.mech.tokens.shoot = tokens; void this.foe; void this.mech.nav; if (this.mech.squad) for (const id of Squad.needs) model(getProp(id), 0); }
  get bots(): readonly PropImpl[] { return this._mech?.list ?? []; }
  walk: WorldApi['walk'] = (p, to, o) => this.mech.walk(p, to, o); fly: WorldApi['fly'] = (p, to, o) => this.mech.fly(p, to, o); face: WorldApi['face'] = (p, at) => this.mech.face(p, at); spot: WorldApi['spot'] = (p, d) => this.mech.spot(p, d); cover: WorldApi['cover'] = (p) => this.mech.cover(p); get stood() { return this._mech?.squad?.stood ?? 0; }
  sees(p: Prop) { return this.mech.sees(p); } mayAttack: WorldApi['mayAttack'] = (p, k, hold) => this.mech.mayAttack(p, k, hold);
  hurt(n: number, from: THREE.Vector3, o: { knock?: number } = {}) { return this.hooks.hurt?.(n, from, o.knock ?? 0) ?? false; }
  bolt: WorldApi['bolt'] = (a, d, o) => this.foe.bolt(a, d, o); missile: WorldApi['missile'] = (a, d, o) => this.foe.missile(a, d, o); warn(at: THREE.Vector3, r: number, s: number, c?: number) { this.foe.warn(at, r, s, c); }
  /** Bolts and rockets in the air go away. */ ceasefire() { this._mech?.squad?.off(); this._foe?.clear(); this._spores?.clear(); }
  /** The run is over but the place stays on screen: robots stop where they are. */ truce() { this.ceasefire(); if (this._mech) this._mech.truce = true; for (const p of this.bots) p.state.loop?.stop(); }
  /** Robots' own noises, and whatever is on fire, until the next frame. For when the picture stands still but the sound does not. */ hush() { for (const p of this.bots) p.state.loop?.set({ gain: 0 }); this._foe?.hush(); this.fireLoop?.stop(); this.fireLoop = null; /* update lights it again */ }
  arrivals(n: number, min = 9) { return this.mech.arrivals(n, min); }
  summon(id: BotId, at: THREE.Vector3) { if (isFungus(id)) { const p = this.spawn(id, at) as PropImpl; this.mech.sprout(p, 1.4); return p; } this.mech.beam(at, getProp(id).bot?.h); const p = this.spawn(id, at); p.bot && ((p.bot as Bot).stun = 0.5); return p; }
  // ── fungus ──
  cloud(at: THREE.Vector3, o?: SpillOpts) { return this.spores.spillAt(at, true, o); } puddle(at: THREE.Vector3, o?: SpillOpts) { return this.spores.spillAt(at, false, o); }
  lob: WorldApi['lob'] = (a, b, o) => this.spores.lob(a, b, o); sprout(at: THREE.Vector3, r: number, s: number, out?: () => void) { this.spores.sprout(at, r, s, out); }
  burrow: WorldApi['burrow'] = (p, to, o) => this.mech.burrow(p as PropImpl, to, o);
  /** The path of a bullet, for whatever is soft and in the air. */ shoot(o: THREE.Vector3, d: THREE.Vector3, len: number) { this._fuel?.shoot(o, d, len); return this.swat(o, d, len); }
  /** The same for what is no spark. */ swat(o: THREE.Vector3, d: THREE.Vector3, len: number) { return this._spores?.shoot(o, d, len) ?? false; }
  /** The path of something of his, for what grows and stops nothing. True if there was any: no hit, and no miss either. */ prune(o: THREE.Vector3, d: THREE.Vector3, len: number, by: Prune) { return this._shrooms?.prune(o, d, len, by) ?? false; }
  /** Fire here for `dt` seconds, as far as what grows is concerned. */ blaze(p: THREE.Vector3, r: number, dt: number) { this._shrooms?.blaze(p, r, dt); }
  /** Something hot landed here: fuel nobody has lit yet takes that as an invitation. */ spark(at: THREE.Vector3, r: number) { this._fuel?.light(at, r); }
  /** Props on fire. */ get alight(): ReadonlySet<PropImpl> { return this.burningSet; }
  /** Did he just burn himself? */ get stoodIn() { return !!this._fuel && this.time - this._fuel.stung < 0.05; }
  heal(p: Prop, hp: number, by?: Prop) { if (!p.alive) return 0; const n = Math.min(hp, p.def.hp - p.hp); if (!(n > 0)) return 0; p.hp += n; if (by) this.fx.beam(by.center, p.center, 0xd9ff5a, 0.1, 0.35); this.fx.burst(p.center, 'spores', 8, 0.8); this.audio.play('fun_heal', { pos: p.center, gain: 0.45, pitch: rand(0.92, 1.1) }); return n; }
  open(p: Prop, part: string, on = true) { const z = (p as PropImpl).parts[part]; if (z) z.shut = !on; }
  skyTo(d: Partial<SkyDef>, seconds: number) { this.hooks.sky?.(d, seconds); }
  /** Put a kinematic body where p.pos and p.quat say. */
  place(p: PropImpl) { p.body.setTranslation(p.under ? _v.copy(p.pos).setY(p.pos.y - p.under) : p.pos, false); p.body.setRotation(p.quat, false); p.sync(); }
  /** Take a prop away without anybody having destroyed it. */
  vanish(p: PropImpl) { if (p.alive) this.remove(p); }
  /** Colliders of a moving part follow its node. `m` = where it is relative to where it was built, in prop space. */
  poseZone(z: Zone, m: THREE.Matrix4, s = 1) { for (const { col, spec } of z.cols) { const c = spec.p ?? [0, 0, 0]; _m.makeTranslation(c[0], c[1], c[2]); if (spec.k === 'box' && (spec.rx || spec.ry || spec.rz)) _m.multiply(_m2.makeRotationFromEuler(new THREE.Euler(spec.rx ?? 0, spec.ry ?? 0, spec.rz ?? 0))); else if (spec.k === 'cyl' && spec.axis && spec.axis !== 'y') _m.multiply(_m2.makeRotationFromEuler(spec.axis === 'x' ? new THREE.Euler(0, 0, Math.PI / 2) : new THREE.Euler(Math.PI / 2, 0, 0))); _m.premultiply(m).decompose(_v, _q, _v2); col.setTranslationWrtParent(_v.multiplyScalar(s)); col.setRotationWrtParent(_q); } }

  pose(p: Prop, part: string, m: THREE.Matrix4) { const q = p as PropImpl, z = q.parts[part]; if (z?.alive) this.poseZone(z, m, q.scale); }
  /** The ramp under a point, for whatever is drawn on the floor. Null on the level, and in every place without `climb`. */
  slope(p: THREE.Vector3): Slope | null { return this.climb === undefined ? null : this.mech.nav.slope(p.x, p.z); }

  // ── queries ──
  near(c: THREE.Vector3, r: number): PropImpl[] {
    const out: PropImpl[] = [];
    for (const p of this.props.values()) if (p.alive && this.distTo(p, c) <= r) out.push(p);
    return out;
  }
  private distTo(p: PropImpl, c: THREE.Vector3) { return p.hull ? p.hull.distanceToPoint(c) : Math.max(0, p.center.distanceTo(c) - Math.min(p.size.length() * 0.5, Math.max(p.size.x, p.size.y, p.size.z) * 0.5)); }
  raycast(o: THREE.Vector3, d: THREE.Vector3, max: number, skip?: Set<PropImpl | Debris>, groups?: number, /** Written into and handed back, for whoever asks forty times a second and has no time for debris. Robots cannot be felt through `groups`. */ out?: RayHit): RayHit | null {
    Object.assign(this.ray.origin, { x: o.x, y: o.y, z: o.z }); Object.assign(this.ray.dir, { x: d.x, y: d.y, z: d.z });
    const h = this.phys.castRayAndGetNormal(this.ray, max, true, undefined, groups && seek(groups), undefined, undefined, (c) => {
      const s = this.surf.get(c.handle); return !!s && !(s.kind === 'prop' ? !s.prop.alive || skip?.has(s.prop) : s.kind === 'debris' && (!!out || skip?.has(s.d)));
    });
    if (!h) return null;
    const surf = this.surf.get(h.collider.handle)!;
    if (out) { out.point.copy(d).multiplyScalar(h.timeOfImpact).add(o); out.normal.set(h.normal.x, h.normal.y, h.normal.z); out.dist = h.timeOfImpact; out.surf = surf; out.body = h.collider.parent(); return out; }
    return { point: new THREE.Vector3().copy(d).multiplyScalar(h.timeOfImpact).add(o), normal: new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z), dist: h.timeOfImpact, surf, body: h.collider.parent() };
  }

  // ── damage ──
  private fill(p: PropImpl, h: Partial<HitInfo>): HitInfo {
    return { point: h.point ?? p.center.clone(), normal: h.normal ?? new THREE.Vector3(0, 1, 0), dir: h.dir ?? new THREE.Vector3(0, 1, 0), damage: h.damage ?? 1e9, impulse: h.impulse ?? 0, source: h.source ?? 'script', incendiary: h.incendiary, part: h.part, weak: h.weak, foe: h.foe, gun: h.gun, build: h.build, air: h.air, aim: h.aim, plain: h.plain, fuel: h.fuel, shell: h.shell, far: h.far };
  }
  /** Returns false when armour shrugged the hit off. */
  damage(prop: Prop, hit: Partial<HitInfo> & { damage: number }): boolean { if (hit.fuel && this.hop === undefined) { this.hop = 0; try { return this.damage(prop, hit); } finally { this.hop = undefined; } } return hit.foe && !this.theirs ? this.asTheirs(true, () => this.wound(prop, hit)) : this.wound(prop, hit); }
  /** Fuel is doing this: whatever gets lit along the way counts as lit by it. */ private hop: number | undefined;
  private wound(prop: Prop, hit: Partial<HitInfo> & { damage: number }): boolean {
    const p = prop as PropImpl; if (!p.alive || !(hit.damage >= 0)) return true; if (p.bot && p.bot.sink > 0.9 && hit.source !== 'script') return false; // there is a floor in between
    const h = this.fill(p, hit), d = p.def, burn = h.fuel === 'burn'; if (h.fuel && d.armor && h.damage < d.armor) return false; /* Fuel decides when that has had enough */ if (h.foe) p.mess = this.time + 4; else if (h.source !== 'impact') p.mess = 0;
    if (!h.foe && (h.source === 'bullet' || h.source === 'fire' || h.gun) && !burn /* or nothing on fire is ever in the air */ && p.hitAt !== this.time) { p.hitAt = this.time; p.up = !!h.air; }
    const plate = p.bot?.d.plate, soft = plate && isFungus(d.id), raw = h.damage; if (h.far && plate && !soft) h.damage = this.scorch(p, raw); // before onHit: it may be flattened in there
    if (plate && h.aim) { const a = h.aim, open = (z?: Zone) => !!z?.alive && !!z.def.weak && !z.shut, held = !a.hose || (p.zones.some((z) => open(z) && this.aimed(z, a)) && this.held(p.bot!)) /* any round of his keeps that clock going: a hose shakes too much for each to find the spot */, z = h.part ? p.parts[h.part] : undefined; if (open(z) && !(held && this.aimed(z!, a))) h.part = undefined; }
    if (d.onHit?.(p, h, this) || !p.alive) return true;
    if (p.zones.length) {
      const z = h.part ? p.parts[h.part] : undefined; if (z?.alive) { if (z.shut && h.source !== 'script') { if (h.source === 'bullet') this.hooks.armor(p); return false; } if (z.def.weak && !h.foe) { h.weak = true; this.hooks.weak?.(p, z.def, false); } if (z.def.armor && h.damage < z.def.armor && h.source !== 'script') { if (h.source === 'bullet') this.hooks.armor(p); return false; } const n = h.damage, m = z.def.mult ?? 1; h.damage *= h.fuel && z.def.weak ? 1 + (m - 1) / 2 /* a hose finds an eye without trying */ : m; this.chip(p, z, n, h); if (h.damage <= 0) { if (p.bot) this._mech?.pain(p, 0); return true; } }
      else if (h.source === 'blast') { _v.set(0, 0, 1).applyQuaternion(p.quat); const ahead = _v.x * (h.point.x - p.pos.x) + _v.z * (h.point.z - p.pos.z) > 0; const n = h.far && plate && !soft ? raw : h.damage; for (const q of p.zones) if (q.alive && !q.shut && !q.def.ghost /* those by their own distance: explode */) { if (q.def.cover && ahead) h.damage *= 1 - q.def.cover; this.chip(p, q, n * 0.55, h); } }
      if (!p.alive) return true;
    }
    if (d.armor && h.damage < d.armor && h.source !== 'script') { if (h.source === 'bullet') this.hooks.armor(p); return false; }
    let clang = false, hosed = false;
    if (plate) {
      if (h.far && soft) h.damage = this.scorch(p, h.damage);
      else if (!h.weak && !h.foe && (!h.shell || (h.aim && !soft)) && (!h.plain || h.fuel) && (h.source === 'bullet' || h.source === 'fire')) {
        const b = p.bot!, [hit, rate] = plate, want = soft ? h.damage /* soaked up already, once is enough */ : dent(h.damage, hit); b.room = Math.min(hit, b.room + (this.time - b.roomT) * rate); b.roomT = this.time;
        h.damage = Math.min(b.room, want); b.room -= h.damage; if (h.aim?.hose) { b.give = Math.max(0.05, h.damage / raw); hosed = true; } clang = h.source === 'bullet' && h.damage < want * CLANG;
      }
    }
    if (h.fuel && soft) h.damage *= DRY_ROT; p.hp -= h.damage; if (p.bot) this.mech.pain(p, h.damage * (hosed ? HOSED : burn ? 0.5 : 1), burn);
    if (p.hp <= 0) { this.destroy(p, h); return true; }
    if (clang) { this.hooks.armor(p); return false; }
    if (d.burns && !(h.fuel && this.act === 1) /* Fuel decides, or one sweep from the door lights the whole shop */ && (h.incendiary || h.source === 'fire' || p.hp < d.hp * 0.45)) this.ignite(p);
    return true;
  }
  private held(b: Bot) { if (this.time - b.eyedT > LAPSE) b.eyed = this.time; b.eyedT = this.time; return this.time - b.eyed >= HOLD; }
  /** What a far-off blast of his still does to something plated. */
  private scorch(p: PropImpl, n: number) { const b = p.bot!, most = Math.max(p.def.hp * FAR, isFungus(p.def.id) ? SHELL : 0); b.soot = Math.max(0, b.soot - ((this.time - b.sootT) * most) / FAR_REFILL); b.sootT = this.time; n = Math.min(n, most - b.soot); b.soot += n; return n; }
  /** Was he pointing at it, or as good as? */
  private aimed(z: Zone, a: NonNullable<HitInfo['aim']>) {
    for (const { col, spec } of z.cols) {
      let c: { x: number; y: number; z: number } = col.translation(), t = 0, gap = 0; // nearest point of the line to the nearest point of the shape, twice round is plenty
      for (let k = 0; k < 3; k++) { t = Math.max(0, (c.x - a.from.x) * a.dir.x + (c.y - a.from.y) * a.dir.y + (c.z - a.from.z) * a.dir.z); _v.copy(a.from).addScaledVector(a.dir, t); const q = col.projectPoint(_v, true); if (!q) return true; if (q.isInside) return true; c = q.point; gap = _v.distanceTo(_v2.set(c.x, c.y, c.z)); }
      if (gap <= Math.max(t * NEAR_ENOUGH, CLOSE, ROOMY * (spec.k === 'box' ? Math.min(...spec.half) : spec.r))) return true;
    }
    return false;
  }
  /** Off the ground, and not because he has just shot it: throwing things in the air with one bullet and hitting them with the next is no trick. Ask before the shot shoves it. Saws do not count, they live up there. */
  airborne(p: PropImpl) {
    if (p.hitAt === this.time) return p.up; const b = p.bot, late = this.time - p.hitAt > 0.4;
    return b ? p.state.leap > 0 || (late && !b.grounded && b.d.fly === undefined && b.sink < 0.05) : late && !p.def.fixed && p.def.hang === undefined && Math.abs(p.body.linvel().y) > 1.5;
  }
  private middle(z: Zone) { const t = z.cols[0]?.col.translation(); return t ? _v.set(t.x, t.y, t.z) : _v.set(0, 0, 0); }
  /** Damage to one hit zone. */
  private chip(p: PropImpl, z: Zone, n: number, h: HitInfo) {
    z.hp -= n; if (z.hp > 0) return; z.alive = false; z.hp = 0; const ghost = z.def.ghost ? this.middle(z).clone() : null; for (const { col } of z.cols) { this.surf.delete(col.handle); this.phys.removeCollider(col, false); } z.cols = [];
    const o = z.def.node ? p.object?.getObjectByName(z.def.node) : null, at = o ? o.getWorldPosition(new THREE.Vector3()) : ghost ?? h.point.clone(); const soft = isFungus(p.def.id) && (!!z.def.weak || p.def.material === 'fungus'); this.fx.burst(at, soft ? 'goo' : 'sparks', 16, 1.2); if (soft) this.fx.burst(at, 'spores', 18, 1.2); const mat = soft ? 'fungus' : (ghost && z.def.material) || 'metal'; this.audio.play(`break_${mat}`, { pos: at, pitch: soft ? 1.15 : 0.85 });
    if (o) this.debris(o, { vel: h.dir.clone().multiplyScalar(3).add(_v.set(rand(-1.5, 1.5), 3.5, rand(-1.5, 1.5))), material: mat, trail: soft ? undefined : 'smoke' }); if (!ghost) this.hooks.part?.(p, z.def); else if (!this.theirs) this.hooks.part?.(p, z.def, ghost); p.def.onPart?.(p, z.def.name, h, this);
  }
  /** So many things are burning because of fuel. */ private get matches() { let n = 0; for (const q of this.burningSet) if (q.hops !== undefined && !q.def.extra /* his furniture does not use up the matches */) n++; return n; }
  /** Room for one more sign on fire. They have matches of their own: they light nothing, and nobody holds a jet on a board because a shelf is burning. */ get spare() { return this.tinder.lit < LIT; }
  /** And for more flames on the screen. */ get drawable() { return this.burningSet.size + this.tinder.drawn < 14; }
  /**
   * A tracer round in something that burns, out of a gun that fires `rpm`. Three hits light it, two if it is paper, cloth or fir; anything faster than a machine gun
   * needs as many as it fires in a tenth of a second, or a minigun would be a flamethrower. The choke lights it with one, whatever it is.
   */
  singe(on: PropImpl | Bell, at: THREE.Vector3, rpm: number) {
    const p = on instanceof PropImpl ? on : null, m = p ? p.def.material : (on as Bell).sheet.o.dull; if (p ? !p.alive || p.burning || !p.def.burns || p.def.material === 'metal' : !this.tinder.burns(on as Bell)) return;
    const x = this.warmth.get(on), n = (x && this.time - x.at < COLD ? x.n : 0) + 1 / Math.max(DRY.has(m!) ? 2 : 3, rpm / 600); if (n < 1 - 1e-6) { this.warmth.set(on, { n, at: this.time }); return; }
    this.warmth.delete(on); if (p) this.ignite(p); else this.tinder.kindle(on as Bell, at);
  }
  private warmth = new WeakMap<object, { n: number; at: number }>();
  /** `hops`: fuel did it, that many things away. */
  ignite(prop: Prop, hops = this.hop) {
    const p = prop as PropImpl; if (!p.alive || p.burning) return; if (hops !== undefined && (hops > HOPS || this.matches >= LIT)) return; if (p.def.festive) hops = Math.max(hops ?? 0, 1); /* a Christmas tree lights its neighbours and theirs, not the level */
    p.burning = true; p.hops = hops; p.spreadT = rand(0.4, 1.2); this.burningSet.add(p);
    if (this.burningSet.size + this.tinder.drawn > 14) this.tinder.yield(); if (this.burningSet.size <= 14) p.fire = this.fx.fire(p.center, clamp(Math.max(p.size.x, p.size.y, p.size.z) * 0.6, 0.25, 2.5)); this._fuel?.caught(p);
  }
  /** A robot did this: whatever falls over next to it in the coming seconds is its fault too, and pays nobody. */
  blame(p: PropImpl) { if (p.alive && p.mess > this.time + 3) return; p.mess = this.time + 4; const r = Math.max(p.size.x, p.size.z) * 0.5 + 0.7; for (const q of this.near(p.center, r)) if (q !== p && !q.def.bot) (q as PropImpl).mess = this.time + 4; }
  destroy(prop: Prop, hit: Partial<HitInfo> = {}) { if (hit.foe && !this.theirs) this.asTheirs(true, () => this.wreck(prop, hit)); else this.wreck(prop, hit); }
  encore(prop: Prop, hit: Partial<HitInfo> = {}, spent = 0) {
    const p = prop as PropImpl; if (!p.alive || this.theirs) return; if (!p.paid) { p.paid = true; if (p.counted) this.destroyed++; this.hooks.kill(p, this.fill(p, hit)); } if (spent >= 0) this.hooks.encore?.(spent);
  }
  private wreck(prop: Prop, hit: Partial<HitInfo>) {
    const p = prop as PropImpl; if (!p.alive) return;
    const h = this.fill(p, hit), d = p.def; p.alive = false; p.hp = 0;
    if (p.counted && !p.paid) this.destroyed++;
    if (h.foe && !p.bot) this.blame(p);
    if (!p.paid) this.hooks.kill(p, h); if (h.weak && h.part && p.parts[h.part]) this.hooks.weak?.(p, p.parts[h.part]!.def, true);
    if (d.fixed && !d.bot && !p.hull) this.bare(p, h);
    const { sheet } = p.state as { sheet?: Sheet | null }; this.askew = sheet?.stage === 2 ? sheet : null;
    if (!d.onDestroy?.(p, h, this)) {
      if (d.explosive) this.explode(p.center, h.build ? { ...d.explosive, build: h.build } : d.explosive);
      const sm = clamp(Math.cbrt(p.size.x * p.size.y * p.size.z), 0.05, 2);
      this.audio.play(d.sound ?? (`break_${d.material}` as SfxName), { pos: p.center, pitch: clamp(1.25 - sm * 0.35, 0.6, 1.25) * rand(0.92, 1.08), gain: clamp(0.5 + sm, 0.5, 1.2) });
      if (d.shatter !== false) this.fx.shatter({
        center: p.center.clone(), size: p.size, quat: p.quat, material: d.material, colors: d.shatter?.colors ?? [0xcccccc], count: d.shatter?.count,
        from: h.source === 'blast' ? h.point : _v.copy(h.point).addScaledVector(h.dir, -0.3).clone(), power: (d.shatter?.power ?? 1) * (h.source === 'blast' ? 2 : 1),
      });
      for (const [k, n] of d.bursts ?? []) this.fx.burst(p.center, k, n, 1);
    }
    this.askew = null; this.remove(p);
  }
  private remove(p: PropImpl) {
    p.alive = false; if (p.coat) this._fuel?.drop(p); if (this._mech) { if (p.bot) this._mech.drop(p); if (this._mech.mapped) this._mech.nav.drop(p); } if (p.bot) this.hooks.gone?.(p); p.fire?.stop(); p.fire = null; this.burningSet.delete(p); this.updaters.delete(p); this.haunted.delete(p); this.props.delete(p.uid);
    if (p.object) { p.object.removeFromParent(); }
    this.unpool(p);
    for (let i = 0; i < p.body.numColliders(); i++) this.surf.delete(p.body.collider(i).handle);
    this.phys.removeRigidBody(p.body);
    // Whatever was resting on it needs to notice.
    const r = Math.max(p.size.x, p.size.y, p.size.z) * 0.5 + 0.6;
    for (const q of this.props.values()) if (!q.def.fixed && q.center.distanceToSquared(p.center) < (r + q.size.y) ** 2) q.body.wakeUp();
  }
  /** True if it got a mushroom of the scenery. */
  explode(at: THREE.Vector3, o: BlastOpts): boolean {
    const p = at.clone(), near = o.hurt ? clamp(p.distanceTo(this.playerEye) / 5, 0.3, 1) : 1; this.fx.explosion(p, o.style, o.radius * near); /* theirs go off in his face, where full size is a white screen */
    const big = o.style === 'nuke' ? 'boom_nuke' : o.style === 'nukelet' ? 'boom_nukelet' : o.radius > 9 ? 'boom_huge' : o.radius > 4 ? 'boom_big' : 'boom_small';
    this.audio.play(big, { pos: p, pitch: rand(0.9, 1.12), gain: 1 });
    const pd = p.distanceTo(this.playerPos); this.hooks.shake(clamp((o.radius * 0.16) / (1 + pd * 0.12), 0, 2.2));
    if (o.radius > 11) this.hooks.slowmo(0.35, 0.35);
    if (o.hurt) { const c = _v2.copy(this.playerPos).setY(clamp(p.y, this.playerPos.y + 0.2, this.playerPos.y + 1.6)), l = c.distanceTo(p); if (l < o.radius) { const wall = l > 0.6 && this.raycast(p, _v.copy(c).sub(p).divideScalar(l).clone(), l - 0.3, undefined, GROUP.STATIC); this.hurt(o.hurt * (1 - (l / o.radius) ** 1.4) * (wall ? 0.25 : 1), p, { knock: 4 * (1 - l / o.radius) }); } }
    this._fuel?.light(p, o.radius);
    for (const q of this.near(p, o.radius)) {
      if (q === o.by) continue;
      const d = this.distTo(q, p), f = 1 - (d / o.radius) ** 1.6;
      // Slight ripple outward so chains read as chains.
      this.after(0.015 + d / 55 + rand(0.03), () => {
        if (!q.alive) return;
        const dir = q.center.clone().sub(p); dir.y += 0.35 * o.radius * 0.3; dir.normalize();
        const far = o.core !== undefined && !!q.bot?.d.plate && d >= o.radius * o.core; if (far && !o.core) return; // splinters
        if (!q.def.fixed) this.push(q, dir.clone().multiplyScalar(o.force * f * clamp(Math.sqrt(10 / Math.max(0.1, q.mass)), 0.06, 1.5) * q.mass));
        // Dented, and above the 45% where it would catch fire and go off by itself after all.
        const held = this.fuse !== undefined && !o.gun && !o.hurt && !!q.def.explosive && d > this.fuse, hurts = held ? Math.min(o.damage * f, Math.max(0, q.hp - q.def.hp * 0.5)) : o.damage * f; if (held && !hurts) return;
        this.damage(q, { damage: hurts, source: 'blast', point: p, dir, impulse: 0, incendiary: !held && (o.style === 'fuel' || o.style === 'nuke'), foe: !!o.hurt && !q.bot, gun: o.gun, build: o.build, far });
      });
    }
    if (!o.hurt) for (const b of [...this.bells]) {
      const { sheet: s } = b, d = s.gap(p); if (d >= o.radius) continue; const n = o.damage * (1 - (d / o.radius) ** 1.6), flat = n >= SLAM && d < o.radius * 0.5 && o.core !== 0;
      this.after(0.015 + d / 55 + rand(0.03), () => { if (s.gone) return; const at = s.middle, h = { damage: flat ? s.o.takes : n, source: 'blast', point: p, dir: at.clone().sub(p).normalize(), foe: this.theirs, gun: o.gun, build: o.build } as const; if (s.take({ ...h, point: at })) this.topple(b, h); else if (o.style === 'fuel' || o.style === 'nuke') this.tinder.kindle(b, p, this.theirs); });
    }
    for (const q of this.haunted) if (q !== o.by) for (const z of q.zones) if (z.def.ghost && z.alive && !z.shut) {
      let d = Infinity; for (const { col } of z.cols) { const c = col.projectPoint(p, true); if (c) d = Math.min(d, c.isInside ? 0 : p.distanceTo(_v.copy(c.point as THREE.Vector3))); } if (d >= o.radius) continue;
      const hit = () => { if (q.alive && z.alive && !z.shut) this.chip(q, z, o.damage * (1 - (d / o.radius) ** 1.6) * 0.55, this.fill(q, { source: 'blast', point: p, part: z.def.name, foe: !!o.hurt, gun: o.gun, build: o.build, dir: _v2.copy(this.middle(z)).sub(p).setY(1).normalize().clone() })); }; this.after(0.015 + d / 55, () => (o.hurt && !this.theirs ? this.asTheirs(true, hit) : hit()));
    }
    for (const d of this.debrisList) {
      const t = d.body.translation(), dir = _v.set(t.x - p.x, t.y - p.y + 0.8, t.z - p.z), l = dir.length();
      if (l < o.radius) { dir.multiplyScalar((o.force * 0.8 * (1 - l / o.radius) * d.body.mass()) / Math.max(l, 0.3)); d.body.applyImpulse(dir, true); }
    }
    return this._shrooms?.blast(p, o.radius, o.damage, { build: o.build, foe: !!o.hurt || this.theirs }) ?? false;
  }
  push(prop: Prop, i: THREE.Vector3, at?: THREE.Vector3) {
    const p = prop as PropImpl; if (!p.alive || p.def.fixed) return; if (p.bot) { this.mech.toss(p, _v.copy(i).multiplyScalar((at ? 8 : 1.4) / p.mass)); return; }
    if (at) p.body.applyImpulseAtPoint(i, at, true);
    else { p.body.applyImpulse(i, true); const s = i.length() * 0.06 * Math.min(p.size.x, p.size.y, p.size.z); p.body.applyTorqueImpulse({ x: rand(-s, s), y: rand(-s, s), z: rand(-s, s) }, true); }
  }
  debris(o: THREE.Object3D, opts: DebrisOpts = {}) {
    while (this.debrisList.length >= this.maxDebris) this.dropDebris(this.debrisList.find((d) => !d.keep) ?? this.debrisList[0]!);
    if (opts.keep) { const kept = this.debrisList.filter((d) => d.keep); if (kept.length >= KEPT) kept[0]!.keep = false; }
    o.updateWorldMatrix(true, true); const mw = o.matrixWorld.clone(); this.scene.add(o); mw.decompose(o.position, o.quaternion, o.scale); o.updateMatrixWorld(true);
    // bounds in the object's own (scaled, unrotated) frame
    const inv = new THREE.Matrix4().compose(o.position, o.quaternion, ONE).invert(), b = new THREE.Box3(), tb = new THREE.Box3();
    o.traverse((c) => { const me = c as THREE.Mesh; if (!me.isMesh) return; me.geometry.boundingBox ?? me.geometry.computeBoundingBox(); b.union(tb.copy(me.geometry.boundingBox!).applyMatrix4(_m.multiplyMatrices(inv, me.matrixWorld))); });
    if (b.isEmpty()) b.set(new THREE.Vector3(-0.1, -0.1, -0.1), new THREE.Vector3(0.1, 0.1, 0.1));
    const size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    this.askew?.askew(c.clone().applyQuaternion(o.quaternion).add(o.position), o);
    const body = this.phys.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(o.position.x, o.position.y, o.position.z).setRotation(o.quaternion).setAngularDamping(0.3).setLinearDamping(0.05));
    const spec = opts.collider ?? { k: 'box', half: [Math.max(0.02, size.x * 0.46), Math.max(0.02, size.y * 0.46), Math.max(0.02, size.z * 0.46)], p: [c.x, c.y, c.z] } satisfies ColliderSpec;
    const col = this.phys.createCollider(this.colliderDesc(spec).setMass(opts.mass ?? clamp(size.x * size.y * size.z * 300, 0.3, 800)).setFriction(0.7).setRestitution(0.25).setCollisionGroups(opts.slip ? (GROUP.DEBRIS << 16) >>> 0 : member(GROUP.DEBRIS)), body);
    if (opts.vel) body.setLinvel(opts.vel, true);
    body.setAngvel(opts.spin ?? { x: rand(-5, 5), y: rand(-5, 5), z: rand(-5, 5) }, true);
    const d: Debris = { o, body, life: opts.life ?? 12, max: opts.life ?? 12, opts, fire: opts.burning ? this.fx.fire(o.position, clamp(size.length() * 0.35, 0.2, 1.6)) : null, trailT: 0, base: o.scale.clone(), offset: c, keep: !!opts.keep }; if (opts.slip) this.after(opts.slip, () => { if (!d.gone) col.setCollisionGroups(member(GROUP.DEBRIS)); });
    this.surf.set(col.handle, { kind: 'debris', d }); this.debrisList.push(d);
  }
  private dropDebris(d: Debris) {
    const i = this.debrisList.indexOf(d); if (i < 0) return; this.debrisList.splice(i, 1); d.gone = true;
    d.fire?.stop(); d.o.removeFromParent(); for (let k = 0; k < d.body.numColliders(); k++) this.surf.delete(d.body.collider(k).handle); this.phys.removeRigidBody(d.body);
  }
  launch(k: ProjectileKind, p: THREE.Vector3, v: THREE.Vector3, s?: WeaponStats['splash']) { this.hooks.launch(k, p, v, s); }
  after(s: number, fn: () => void) { this.timers.push({ t: this.time + s, fn: this.theirs ? () => this.asTheirs(true, fn) : fn }); }
  shake(a: number) { this.hooks.shake(a); }
  slowmo(s: number, k = 0.3) { this.hooks.slowmo(s, k); }
  bonus(p: THREE.Vector3, label: string, v: number, quiet = false) { if (!this.theirs) this.hooks.bonus(p, label, v, quiet); }
  /** Inside something a robot did, delayed effects included: trick bonuses are off. */ private theirs = false;
  private asTheirs<T>(on: boolean, fn: () => T): T { const was = this.theirs; this.theirs = on; try { return fn(); } finally { this.theirs = was; } }

  // ── frame ──
  update(dt: number) {
    this.time += dt;
    if (this.timers.length) { const due = this.timers.filter((t) => t.t <= this.time); if (due.length) { this.timers = this.timers.filter((t) => t.t > this.time); for (const t of due) t.fn(); } }
    for (const f of this.ticks) f(dt, this.time);
    for (const p of [...this.updaters]) if (p.alive) p.def.onUpdate!(p, dt, this);
    this.tinder.update(dt); for (const s of this.loose) { if (!s.update(dt)) this.loose.delete(s); this.trail(s); } for (const [b, h] of this.due.splice(0, 2)) this.fell(b, h);
    this._mech?.update(dt); this._foe?.update(dt); this._spores?.update(dt); this._fuel?.update(dt); this._shrooms?.update(dt);

    const awake: PropImpl[] = [];
    for (const p of this.props.values()) if (!p.def.fixed && !p.bot && !p.body.isSleeping()) { const v = p.body.linvel(); p.pv.set(v.x, v.y, v.z); awake.push(p); }
    this.phys.timestep = clamp(dt, 1 / 1000, 1 / 30); this.phys.step();
    const broken: [PropImpl, number][] = [];
    for (const p of awake) {
      const t = p.body.translation(), r = p.body.rotation(), v = p.body.linvel();
      if (!Number.isFinite(t.x + t.y + t.z + r.w) || t.y < -15) { broken.push([p, 1e9]); continue; } // solver blew up, or it left the world
      p.pos.set(t.x, t.y, t.z); p.quat.set(r.x, r.y, r.z, r.w); p.sync();
      const dv = _v.set(v.x, v.y, v.z).sub(p.pv).length();
      if (p.def.hang === undefined && dv > 2.6) broken.push([p, p.def.hp <= 5 ? 6 : Math.max(0, dv - 4) * 6]);
    }
    for (const [p, dmg] of broken) if (p.alive && dmg > 0) dmg >= 1e9 ? this.destroy(p, { damage: 1e9, source: 'impact' }) : this.damage(p, { damage: dmg, source: 'impact', foe: p.mess > this.time });

    for (const p of [...this.burningSet]) {
      p.fire?.move?.(p.center); p.spreadT -= dt;
      if (p.spreadT <= 0) { p.spreadT = rand(0.5, 1.3); this.blaze(p.center, 0.5 + p.size.length() * 0.35, 0.9); if (!p.def.extra) /* a chair is no fuse */ for (const q of this.near(p.center, 1.2 + p.size.length() * 0.35)) if (q !== p && q.def.burns && !q.def.extra && !q.burning && Math.random() < 0.6) this.ignite(q, p.hops === undefined ? undefined : p.hops + 1); if (!p.def.extra && (p.hops ?? 0) < HOPS) this.tinder.spread(p.center, 1.2 + p.size.length() * 0.35, 0.6); }
      p.hp -= p.def.hp * 0.17 * dt; if (p.hp <= 0) this.destroy(p, { source: 'fire' });
    }
    const hot = this.burningSet.size || this.tinder.lit || this._fuel?.lit; if (hot && !this.fireLoop) this.fireLoop = this.audio.loop('fire', { gain: 0.5 });
    if (!hot && this.fireLoop) { this.fireLoop.stop(); this.fireLoop = null; }

    for (const d of [...this.debrisList]) {
      if (d.gone) continue; // evicted by something an earlier piece landed on; its body no longer exists
      const t = d.body.translation(), r = d.body.rotation(); if (!Number.isFinite(t.x + t.y + t.z + r.w)) { this.dropDebris(d); continue; }
      d.o.position.set(t.x, t.y, t.z); d.o.quaternion.set(r.x, r.y, r.z, r.w);
      d.life -= dt; if (d.life < 0.5) d.o.scale.copy(d.base).multiplyScalar(Math.max(0.001, d.life * 2));
      const mid = _v.copy(d.offset).applyQuaternion(d.o.quaternion).add(d.o.position);
      d.fire?.move?.(mid); if (d.fire && d.life < d.max * 0.4) { d.fire.stop(); d.fire = null; }
      if (d.opts.trail && (d.trailT -= dt) < 0) {
        const v = d.body.linvel(); d.trailT = 0.04;
        if (v.x * v.x + v.y * v.y + v.z * v.z > 6) d.opts.trail === 'fire' ? this.fx.flame(mid, _v2.set(0, 0.5, 0), 0.3) : this.fx.smoke(mid, _v2.set(0, 0.6, 0), 0.4, 0x444444, 1);
      }
      d.opts.onUpdate?.(d.o, dt); if (d.gone) continue; if (d.life <= 0 || t.y < -15) this.dropDebris(d);
    }
    for (const p of this.pools.values()) if (p.dirty) { p.dirty = false; for (const m of p.meshes) m.instanceMatrix.needsUpdate = true; }
  }
  dispose() {
    this.fireLoop?.stop(); this._fuel?.clear(); this.tinder.clear(); this.ceasefire(); this._mech = null; this._foe = null; this._shrooms?.dispose(); this._spores = this._fuel = this._shrooms = null; for (const p of this.props.values()) p.fire?.stop(); for (const d of this.debrisList) d.fire?.stop();
    this.timers = []; this.due = []; this.loose.clear(); this.props.clear(); this.debrisList = []; for (const p of this.pools.values()) p.meshes.forEach((m) => m.dispose());
    for (const o of this.owned) 'stop' in o ? o.stop() : o.dispose(); for (const o of this.roots) freeTree(o);
    this.fx.ground = this.fx.foot = undefined; this.owned = []; this.roots = []; this.bared.length = 0; this.pools.clear(); this.ticks = []; this.updaters.clear(); this.haunted.clear(); this.burningSet.clear(); this.surf.clear(); this.scene.clear(); this.phys.free();
  }
}
