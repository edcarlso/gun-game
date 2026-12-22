/**
 * Shared contracts between modules. Feature modules import types from here and never from each other,
 * except through the registries / factory functions named in ARCHITECTURE.md.
 *
 * Conventions: metres, seconds, radians. Weapon space: barrel points -Z, up +Y, right +X.
 * Prop space: origin at bottom centre, front faces +Z.
 */
import type * as THREE from 'three';
import type { LevelId, News, PartId, PropId, WeaponId } from './catalog';
import type { Need } from './shop';
import type { Sculpt, Surf } from './sculpt';

export type V3 = readonly [number, number, number];

// ───────────────────────── Surfaces ─────────────────────────
/** What a thing is made of: picks impact sound, impact particles, debris style. */
export type MaterialKind =
  | 'metal' | 'glass' | 'ceramic' | 'wood' | 'concrete' | 'paper' | 'plastic' | 'rubber' | 'candy' | 'fruit' | 'dirt'
  | 'fabric' | 'electronics' | 'cake' | 'gold' | 'water';

// ───────────────────────── Guns ─────────────────────────
export type SocketType = 'rail' | 'muzzle' | 'mag' | 'stock';
export type PartKind = 'weapon' | 'optic' | 'laser' | 'muzzle' | 'mag' | 'grip' | 'stock' | 'mount' | 'bling';

/** Serializable recursive gun: any weapon can sit on any rail of any other weapon. */
export interface GunNode { part: PartId; kids?: Record<string /* socket id */, GunNode> }

export type FinishId =
  | 'stock' | 'gold' | 'chrome' | 'pink' | 'camo' | 'arctic' | 'hazard' | 'cherry' | 'toxic' | 'purple_haze' | 'tiger' | 'bubblegum' | 'midnight';

/** One entry in the player's armoury. */
export interface GunBuild { id: string; name: string; tree: GunNode; finish: FinishId; stance: StanceId | 'auto'; custom?: boolean }

export type ProjectileKind = 'bullet' | 'rocket' | 'grenade' | 'flame' | 'firework' /* fireworks props only */ | 'nuke' /* Davy Crockett: slow arc, ends in a mushroom cloud */;
export type ReloadType =
  | 'pistol_mag' | 'rifle_mag' | 'smg_mag' | 'bolt' | 'revolver' | 'shells' | 'break' | 'lever' | 'belt' | 'drum'
  | 'rocket' | 'grenade_cyl' | 'fuel';
export type CasingKind = 'pistol' | 'rifle' | 'shell' | 'big' | 'none';
export type GunSound =
  | 'pistol' | 'plink22' | 'magnum' | 'shotgun' | 'smg' | 'rifle' | 'ak' | 'sniper' | 'fifty' | 'lmg' | 'minigun' | 'rocket' | 'grenade'
  | 'flame' | 'tommy' | 'hmg' | 'mk19' | 'recoilless' | 'davy' /* M29 Davy Crockett launch: huge hollow recoilless THOOM */ | 'gau8' /* silent per shot apart from a transient; the BRRRT is LoopName 'gau8' */;

export interface WeaponStats {
  damage: number;          // per pellet / direct hit. 9mm = 20, beer bottle hp = 1, barrel = 60, car = 400, tank = 2500
  rpm: number;
  auto: boolean;
  burst?: number;
  pellets: number;         // projectiles per shot
  spread: number;          // cone half-angle, degrees
  range: number;
  recoil: number;          // 1 = 9mm pistol
  magSize: number;
  reloadTime: number;      // seconds, full reload
  reloadType: ReloadType;
  projectile: ProjectileKind;
  speed?: number;          // projectile launch speed for non-hitscan kinds
  splash?: { radius: number; damage: number; force: number; style: ExplosionStyle };
  pierce?: number;         // extra props a bullet can pass through
  spinup?: number;         // seconds before a minigun fires
  impulse: number;         // physics shove per hit (9mm = 1.5)
  sound: GunSound;
  flash: number;           // muzzle flash size, 1 = 9mm
  casing: CasingKind;
  tracer: number;          // colour
  incendiary?: boolean;
}
/** Attachments modify the weapon they are (transitively) attached to. Multipliers default 1. */
export interface StatMods {
  damage?: number; rpm?: number; spread?: number; recoil?: number; mag?: number; reload?: number;
  loudness?: number; flash?: number; pierce?: number; incendiary?: boolean; suppressed?: boolean;
}

export interface SocketDef {
  id: string; type: SocketType;
  /** Position on the surface where the attachment base touches, in part space. */
  p: V3;
  /** Outward direction for rails: 'up' | 'down' | 'left' | 'right'. Muzzle sockets face -Z, stock sockets face +Z. */
  face?: 'up' | 'down' | 'left' | 'right';
  label: string;
  /** Usable length along Z for this rail; purely informational. */
  len?: number;
}

/** Named moving pieces a weapon may expose. All are Object3Ds inside the weapon group whose rest pose is their built pose. */
export type RigNode =
  | 'slide' | 'bolt' | 'charging' | 'mag' | 'trigger' | 'hammer' | 'pump' | 'lever' | 'cylinder' /* spins on Z */ | 'crane' /* swings cylinder out; parent of cylinder */
  | 'break' /* hinged barrels, rotate X */ | 'barrels' /* spin on Z */ | 'cover' /* feed tray, rotate X */ | 'belt' | 'round' /* loaded rocket or shell */ | 'fan' /* any free-spinning thing */;
/** Hand anchor frames. Object3D whose origin = palm centre, -Z = direction the fingers' knuckles point (forward), +Y = thumb side/up. */
export type HandAnchor = 'grip' | 'support' | 'charge' /* where a hand grabs the slide/bolt/charging handle */ | 'magwell' /* mag insertion point; mag axis is local -Y */;

export interface BuiltPart {
  group: THREE.Group;
  rig?: Partial<Record<RigNode, THREE.Object3D>>;
  anchors?: Partial<Record<HandAnchor, THREE.Object3D>>;
  muzzles?: THREE.Object3D[];      // local -Z = fire direction
  ejector?: THREE.Object3D;        // local +X = eject direction
  optic?: { eye: THREE.Object3D /* where the eye goes, looking down -Z */; zoom: number; overlay?: 'scope' | 'telescope' };
  laser?: { emitter: THREE.Object3D; color: number; kind: 'laser' | 'flashlight' };
  /** Optional per-frame animation (swinging dice, waving flag). `fired` is time since the parent gun last fired. */
  tick?: (dt: number, time: number, fired: number) => void;
}
export interface PartBuildCtx {
  finish: FinishId;
  /** Finish-aware surfaces. Use these for the main body so finishes work; use explicit Surf for details. */
  body: Surf; accent: Surf; furniture: Surf; dark: Surf;
  sculpt: (name?: string) => Sculpt;
}
export interface PartDef {
  id: PartId; name: string; tagline: string; kind: PartKind;
  /** Which socket types this can plug into. Weapons: ['rail']. */
  fits: SocketType[];
  sockets: SocketDef[];
  build(ctx: PartBuildCtx): BuiltPart;
  weapon?: WeaponStats;
  mods?: StatMods;
  /** Relative heft 0.2 (dice) .. 10 (minigun). Drives sway, stance choice. 9mm = 1. */
  weight: number;
  /** 'handgun' fits one hand. 'longarm' two hands. 'heavy' hip-carried (minigun, LMG). 'shoulder' tube on the shoulder. */
  size?: 'handgun' | 'longarm' | 'heavy' | 'shoulder';
  /** Purpose-built to hang under a barrel (grenade launcher): mounts without the Guns-On-Guns Permit and fires on ALT fire only, never with the main trigger. */
  underslung?: boolean;
}

export interface MountedWeapon {
  /** Socket path from the root, '' for the root weapon, e.g. 'top/right'. */
  path: string; def: PartDef; stats: WeaponStats; built: BuiltPart; group: THREE.Group;
  suppressed: boolean; loudness: number;
  /** Set true by the hands module while it is hand-animating this weapon's rig, so cycling animation leaves it alone. */
  busy: boolean;
}
export interface SocketInstance { path: string; def: SocketDef; owner: PartId; object: THREE.Object3D; part?: PartId; depth: number }
export interface BuiltGun {
  /** Origin = palm of the root weapon's grip. */
  root: THREE.Group;
  build: GunBuild;
  weapons: MountedWeapon[];        // [0] is the root weapon
  optics: { path: string; eye: THREE.Object3D; zoom: number; overlay?: 'scope' | 'telescope' }[]; // best (highest zoom) first; always at least iron sights
  lasers: { emitter: THREE.Object3D; color: number; kind: 'laser' | 'flashlight' }[];
  sockets: SocketInstance[];
  bounds: THREE.Box3;              // in root space
  weight: number;
  size: 'handgun' | 'longarm' | 'heavy' | 'shoulder';
  /** Play the fire cycle (slide kick, bolt, cylinder step, pump etc.) for weapon i. */
  cycle(i: number): void;
  /** Spin state for miniguns 0..1. */
  setSpin(i: number, s: number): void;
  setAmmo(i: number, rounds: number): void; // show/hide loaded rocket, belt, lock slide back on empty
  update(dt: number, time: number): void;
  dispose(): void;
}

// ───────────────────────── Hands / viewmodel ─────────────────────────
export type StanceId =
  | 'classic'     // thumbs-forward isosceles / normal shouldered rifle
  | 'gangsta'     // sideways one-hander
  | 'car'         // Center Axis Relock: gun canted, tucked close
  | 'teacup'      // support hand cupping the butt
  | 'commando'    // Arnold: hip-fire, one hand per giant gun
  | 'akimbo'      // dual wield
  | 'akimbo_x'    // dual wield, forearms crossed
  | 'gangsta_x2'  // dual wield, both sideways
  | 'c_clamp'     // thumb over bore, arm fully extended
  | 'upside_down' // inverted grip, trigger pulled with the pinky
  | 'shoulder'    // bazooka on the shoulder
  | 'one_hand_long' // rifle held like a pistol at arm's length
  | 'overhead';   // blind-fire hail mary

export interface ViewFrame {
  dt: number; time: number;
  aim: boolean; sprint: boolean; grounded: boolean; firing: boolean;
  speed01: number; lookDX: number; lookDY: number; velY: number;
  aspect: number;   // viewport w/h; portrait phones need the gun nearer the centre
}
export interface ViewModelApi {
  /** Lives in its own scene: camera sits at origin looking down -Z. */
  object: THREE.Object3D;
  /** Swap guns with a draw animation. left is set for akimbo stances. */
  equip(right: BuiltGun, left: BuiltGun | null, stance: StanceId): void;
  setStance(s: StanceId, left: BuiltGun | null): void;
  readonly stance: StanceId;
  stancesFor(gun: BuiltGun, twoOwned: boolean): StanceId[];
  stanceName(s: StanceId): string;
  /** Eased 0..1 aim amount and whether the vm should be hidden for a scope overlay. */
  readonly aim01: number;
  /** Guns-on-guns too big to look along: aiming keeps the crosshair and tucks the gun away. */
  readonly peek: boolean;
  /** Size on screen, 1 or less for contraptions. Muzzle flashes follow it. */
  readonly shrink: number;
  /** Recoil for one shot from the given hand. */
  kick(hand: 'right' | 'left', strength: number): void;
  readonly busy: boolean; // reloading, drawing or flourishing
  /**
   * Run a crazy reload over `weapons` (indices into gun.weapons that need ammo). In akimbo both guns reload together.
   * `loaded(i)` fires at the moment weapon i is full; `done()` at the end. Returns the style name to announce, e.g. "HEAT RELOAD".
   */
  reload(weapons: number[], speed: number, loaded: (i: number) => void, done: () => void): string;
  /** Per-shot work such as racking a pump or bolt between shots is visual only. */
  rack(kind: 'pump' | 'bolt' | 'lever', duration: number): void;
  cancel(): void;
  flourish(): string; // twirl/inspect. returns name
  update(f: ViewFrame): void;
}

// ───────────────────────── FX ─────────────────────────
export type ExplosionStyle = 'fuel' | 'propane' | 'he' | 'electric' | 'confetti' | 'firework' | 'toxic' | 'water' | 'nuke' | 'small' | 'candy';
export type BurstKind =
  | 'sparks' | 'confetti' | 'candy' | 'feathers' | 'coins' | 'cash' | 'bubbles' | 'water' | 'foam' | 'popcorn' | 'gumballs' | 'juice' | 'paint'
  | 'cake' | 'paper' | 'dust' | 'steam' | 'embers' | 'toast' | 'soda';
export interface FxHandle { stop(): void; move?(p: THREE.Vector3): void }
export interface ShatterOpts {
  center: THREE.Vector3; size: THREE.Vector3; quat?: THREE.Quaternion;
  material: MaterialKind; colors: number[]; count?: number;
  /** Blast origin; pieces fly away from it. */
  from?: THREE.Vector3; power?: number;
}
export interface FxApi {
  /** space 'view' = coordinates in the viewmodel scene; 'world' otherwise. */
  muzzleFlash(p: THREE.Vector3, dir: THREE.Vector3, size: number, color: number, space: 'view' | 'world'): void;
  tracer(from: THREE.Vector3, to: THREE.Vector3, color: number, width?: number): void;
  beam(from: THREE.Vector3, to: THREE.Vector3, color: number, width: number, life: number): void; // straight glowing line
  casing(p: THREE.Vector3, vel: THREE.Vector3, kind: CasingKind): void;
  impact(p: THREE.Vector3, n: THREE.Vector3, m: MaterialKind, power: number): void; // particles + bullet hole decal
  explosion(p: THREE.Vector3, style: ExplosionStyle, radius: number): void;
  shatter(o: ShatterOpts): void;
  burst(p: THREE.Vector3, kind: BurstKind, count: number, power?: number, dir?: THREE.Vector3): void;
  flame(p: THREE.Vector3, vel: THREE.Vector3, size: number): void;        // one flamethrower/fire puff
  smoke(p: THREE.Vector3, vel: THREE.Vector3, size: number, color?: number, life?: number): void;
  fire(p: THREE.Vector3, size: number): FxHandle;                          // looping fire
  jet(p: THREE.Vector3, dir: THREE.Vector3, kind: 'water' | 'gas' | 'foam' | 'sparks', duration: number): FxHandle;
  /** Persistent laser line; call every frame per slot. */
  laser(slot: number, from: THREE.Vector3, to: THREE.Vector3, color: number, on: boolean): void;
  /** Scene light flash (pooled). */
  light(p: THREE.Vector3, color: number, intensity: number, distance: number, life: number): void;
  update(dt: number, camera: THREE.Camera): void;
  setQuality(q: Quality): void;
  clear(): void;
}

// ───────────────────────── Audio ─────────────────────────
export type SfxName =
  // impacts & breakage
  | 'hit_metal' | 'hit_glass' | 'hit_ceramic' | 'hit_wood' | 'hit_concrete' | 'hit_paper' | 'hit_plastic' | 'hit_rubber' | 'hit_candy' | 'hit_fruit' | 'hit_dirt' | 'hit_fabric' | 'hit_electronics' | 'hit_cake' | 'hit_gold' | 'hit_water'
  | 'break_metal' | 'break_glass' | 'break_ceramic' | 'break_wood' | 'break_concrete' | 'break_paper' | 'break_plastic' | 'break_rubber' | 'break_candy' | 'break_fruit' | 'break_dirt' | 'break_fabric' | 'break_electronics' | 'break_cake' | 'break_gold' | 'break_water'
  | 'ding' | 'bell' | 'ricochet' | 'pop' | 'splash' | 'zap' | 'piano_crash' | 'car_alarm' | 'jackpot' | 'glass_rain' | 'squeak' | 'party_horn' | 'arcade_death' | 'quack' | 'airhorn' | 'clank' | 'thud' | 'firework_whistle' | 'firework_crackle' | 'fuse' | 'hiss'
  // explosions
  | 'boom_small' | 'boom_big' | 'boom_huge' | 'boom_nuke'
  // gun foley
  | 'mag_out' | 'mag_in' | 'mag_drop' | 'slide_back' | 'slide_release' | 'bolt_open' | 'bolt_close' | 'bolt22_open' | 'bolt22_close' | 'pump' | 'shell_in' | 'cylinder_open' | 'cylinder_close' | 'cylinder_spin' | 'break_open' | 'break_close' | 'lever_cock' | 'belt_rattle' | 'cover_open' | 'cover_slam' | 'rocket_in' | 'charge_up' | 'dry_fire' | 'whoosh' | 'slap' | 'casing' | 'toast_pop' | 'twirl' | 'servo'
  // ui
  | 'ui_click' | 'ui_back' | 'ui_attach' | 'ui_detach' | 'ui_unlock' | 'ui_star' | 'ui_fanfare' | 'hitmarker' | 'cash' | 'combo_up' | 'tick' | 'footstep' | 'land';
export type LoopName = 'fire' | 'flame' | 'minigun_spin' | 'chainsaw' | 'hum' | 'rocket_fly' | 'gas_leak' | 'gau8' /* the BRRRT itself: ripping ~65 Hz growl. stop() releases into a long rolling echo tail */;
export interface PlayOpts { pos?: THREE.Vector3; gain?: number; pitch?: number; delay?: number }
export interface LoopHandle { set(o: { gain?: number; pitch?: number; pos?: THREE.Vector3 }): void; stop(): void }
export interface AudioApi {
  unlock(): void;                       // call inside a user gesture
  setVolume(master: number, music: number): void;
  setListener(p: THREE.Vector3, forward: THREE.Vector3): void;
  setSpace(s: 'outdoor' | 'indoor'): void; // reverb tail
  gun(s: GunSound, o?: PlayOpts & { suppressed?: boolean; loudness?: number }): void;
  play(n: SfxName, o?: PlayOpts): void;
  loop(n: LoopName, o?: PlayOpts): LoopHandle;
  music(mode: 'menu' | 'play' | 'rampage' | 'off', level?: string): void; // each level id has its own song; play and rampage are two ways of playing it
  setBoss(on: boolean): void;           // the robot theme takes over at the next barline, and hands back the same way. Ends by itself with the level
  setIntensity(v: number): void;        // 0..1 combo heat, layers the music
  suspend(b: boolean): void;            // pause
}

// ───────────────────────── World & props ─────────────────────────
export type ColliderSpec =
  | { k: 'box'; half: V3; p?: V3; ry?: number; rx?: number; rz?: number }
  | { k: 'cyl'; r: number; h: number; p?: V3; axis?: 'x' | 'y' | 'z' }
  | { k: 'ball'; r: number; p?: V3 };

export interface HitInfo {
  point: THREE.Vector3; normal: THREE.Vector3; dir: THREE.Vector3;
  damage: number; impulse: number;
  source: 'bullet' | 'blast' | 'fire' | 'impact' | 'chain' | 'script';
  incendiary?: boolean;
}
export interface PropDef {
  id: PropId; name: string;
  value: number;                 // $ awarded
  hp: number;                    // 1 = anything breaks it
  armor?: number;                // damage below this is ignored (tanks shrug off pistols, still spark)
  material: MaterialKind;
  mass: number;                  // kg; ignored when fixed
  fixed?: boolean;               // immovable until destroyed
  variants?: number;             // model(v) for v in 0..variants-1
  /** Pure function of variant. Result is cached and cloned: never mutate shared geometry/materials. */
  model(variant: number): THREE.Object3D;
  /** Draw through InstancedMesh. Use for small props that appear in dozens (bottles, plates). Object3D access is then unavailable. */
  instanced?: boolean;
  colliders?: ColliderSpec[] | ((variant: number) => ColliderSpec[]); // default: box from bounds
  /** Spawn position is a ceiling anchor; the prop dangles from a rope of this length and swings. Bullets can hit it. */
  hang?: number;
  /** Goes up in flames below 45% hp or from incendiary hits, then burns down (chain reactions!). */
  burns?: boolean;
  explosive?: { style: ExplosionStyle; radius: number; damage: number; force: number };
  /** Debris when destroyed. Default derived from material + bounds. */
  shatter?: { colors: number[]; count?: number; power?: number } | false;
  /** Extra confetti/candy/etc thrown on destruction. */
  bursts?: [BurstKind, number][];
  sound?: SfxName;               // destruction sound; default break_<material>
  /** Counts toward the level's destruction %. Default true. Set false for structure. */
  counts?: boolean;
  onSpawn?(p: Prop, w: WorldApi): void;
  /** Return true to skip default damage handling. */
  onHit?(p: Prop, h: HitInfo, w: WorldApi): boolean | void;
  /** Runs before default destruction. Return true to skip default debris/explosion (score is always awarded). */
  onDestroy?(p: Prop, h: HitInfo, w: WorldApi): boolean | void;
  /** Called every frame while alive. Only define when needed. */
  onUpdate?(p: Prop, dt: number, w: WorldApi): void;
}
export interface Prop {
  readonly uid: number; readonly def: PropDef; readonly variant: number;
  hp: number; alive: boolean; burning: boolean;
  /** Live transform (base centre). Read-only; move props with body impulses or w.move for fixed ones. */
  readonly pos: THREE.Vector3; readonly quat: THREE.Quaternion;
  readonly center: THREE.Vector3;         // world centre of bounds
  readonly size: THREE.Vector3;           // unrotated bounds size, scale included
  readonly scale: number;                 // spawn scale; model space * scale = world size
  object: THREE.Object3D | null;          // null when instanced
  state: Record<string, any>;             // free scratch space for behaviours
}
export interface DebrisOpts {
  vel?: THREE.Vector3; spin?: THREE.Vector3; mass?: number; life?: number; // life seconds, default 12
  collider?: ColliderSpec; material?: MaterialKind;
  burning?: boolean; trail?: 'smoke' | 'fire';
  onUpdate?(o: THREE.Object3D, dt: number): void;
}
export interface SpawnOpts { ry?: number; variant?: number; scale?: number; asleep?: boolean; state?: Record<string, any> }
export interface WorldApi {
  readonly scene: THREE.Scene; readonly time: number;
  readonly fx: FxApi; readonly audio: AudioApi;
  readonly playerPos: THREE.Vector3;
  spawn(id: PropId, p: V3 | THREE.Vector3, o?: SpawnOpts): Prop;
  damage(p: Prop, h: Partial<HitInfo> & { damage: number }): void;
  /** Destroy regardless of hp. */
  destroy(p: Prop, h?: Partial<HitInfo>): void;
  ignite(p: Prop): void;
  /** Hurts/shoves props in radius, does fx + sound + camera shake. */
  explode(p: THREE.Vector3, o: { style: ExplosionStyle; radius: number; damage: number; force: number }): void;
  push(p: Prop, impulse: THREE.Vector3, at?: THREE.Vector3): void;
  /** Detached physical chunk (tank turret, car door, wheel). The object is re-parented into the scene at its current world transform. */
  debris(o: THREE.Object3D, d?: DebrisOpts): void;
  /** Fire an actual game projectile from script (missiles cooking off, fireworks). */
  launch(kind: ProjectileKind, p: THREE.Vector3, vel: THREE.Vector3, splash?: WeaponStats['splash']): void;
  after(seconds: number, fn: () => void): void; // cancelled when the level ends
  /** Hand over anything that must not outlive the level (audio loops, private geometry). Stopped/disposed on unload. Returns it. */
  own<T extends { dispose(): void } | { stop(): void }>(h: T): T;
  near(p: THREE.Vector3, r: number): Prop[];
  shake(amount: number): void; // 0.1 tap .. 2 nuke
  slowmo(seconds: number, scale?: number): void;
  bonus(p: THREE.Vector3, label: string, value: number): void; // extra $ with a floating label, e.g. "BULLSEYE"
}

// ───────────────────────── Levels ─────────────────────────
export interface SkyDef {
  top: number; horizon: number; ground: number;
  sun: V3; sunColor: number; sunIntensity: number;   // direction toward the sun
  ambient: number; ambientIntensity: number;
  fog?: { color: number; near: number; far: number };
}
export interface LevelBuilder extends WorldApi {
  /** Indestructible scenery with colliders in world space. */
  statics(o: THREE.Object3D, colliders: ColliderSpec[], material?: MaterialKind): void;
  /** Shorthand: solid box, base-centred at p. */
  block(surf: Surf, w: number, h: number, d: number, p: V3, ry?: number, material?: MaterialKind): void;
  ground(size: number, surf: Surf, material?: MaterialKind, draw?: (g: CanvasRenderingContext2D, px: number) => void): void;
  /** Non-shadowed ambience light. Max ~4 per level. */
  lamp(p: V3, color: number, intensity: number, distance: number): void;
  tick(fn: (dt: number, time: number) => void): void;
}
export interface LevelDef {
  id: LevelId; name: string; blurb: string;
  space: 'outdoor' | 'indoor';
  sky: SkyDef;
  spawn: { p: V3; yaw: number };         // yaw 0 looks down -Z
  bounds: { min: V3; max: V3 };          // player is kept inside
  /** CSS background for the menu card. */
  poster: string; accent: string;
  build(b: LevelBuilder): void;
}

// ───────────────────────── Game ⇄ UI ─────────────────────────
export type Quality = 'low' | 'medium' | 'high';
export type GameState = 'loading' | 'menu' | 'playing' | 'paused' | 'results' | 'gunsmith';
export type GameMode = 'rampage' /* 90 s score attack */ | 'free' /* no clock */;
export type FireGroup = 'all' | 'main' | 'mounted';

export interface Settings { master: number; music: number; sens: number; invertY: boolean; quality: Quality | 'auto'; aimAssist: boolean; autoFire: boolean; leftHanded: boolean; shake: number; unlockAll: boolean }
export interface LevelRecord { stars: number; best: number; bestPct: number }
export interface SaveData {
  v: 1; ladder?: 2 | 3 /* 3 = guns are bought, see core/shop.ts */; career: number /* earned in all */; cash: number /* left to spend */; owned: Partial<Record<PartId, number>> /* copies */; opened: LevelId[]; shots: number; destroyed: number;
  builds: GunBuild[]; shelved?: GunBuild[] /* builds from "unlock everything" that need parts you have not bought */; equipped: string; settings: Settings;
  levels: Partial<Record<LevelId, LevelRecord>>; seen: string[]; biggestCombo: number; recent?: string[] /* build ids, latest in hand first */; lastLevel?: LevelId;
}

/** Filled in by keyboard/mouse (core/input.ts) and by touch controls (ui/). Look deltas are accumulated radians, consumed by the game each frame. */
export interface InputState {
  moveX: number; moveY: number;          // -1..1, +y = forward
  lookX: number; lookY: number;          // radians since last consume
  fire: boolean; alt: boolean /* under-barrel launcher */; aim: boolean; sprint: boolean;
  /** Edge-triggered actions, drained each frame. */
  queue: InputAction[];
  touch: boolean;                        // last used input was touch
}
export type InputAction = 'reload' | 'next' | 'prev' | 'stance' | 'flourish' | 'firegroup' | 'pause' | 'gunsmith' | 'guns' /* open the rack */ | 'last' /* back to the previous gun */ | { slot: number };

export interface HudState {
  gunName: string; stanceName: string; mode: GameMode; levelName: string;
  ammo: { name: string; cur: number; max: number; alt: boolean /* fires on ALT */ }[];  // one per mounted weapon (akimbo merged)
  reloading: boolean; fireGroup: FireGroup;
  score: number; combo: number; comboT: number;        // comboT 1..0 time left
  timeLeft: number | null;                              // seconds, null in free mode
  destruction: number;                                  // 0..1
  cash: number; aim01: number; overlay: 'none' | 'scope' | 'telescope';
  spread: number;                                       // crosshair gap, px-ish 0..60
  onTarget: boolean;
  fps: number;
}
export interface Results { level: LevelId; mode: GameMode; score: number; pct: number; stars: number; best: boolean; destroyed: number; shots: number; topCombo: number; biggest: { name: string; value: number } | null; news: News[] }

/** What UI modules can ask the game to do. */
export interface GameApi {
  readonly state: GameState; readonly save: SaveData; readonly input: InputState; readonly audio: AudioApi;
  readonly levels: readonly LevelDef[];
  play(level: LevelId, mode: GameMode): void;
  resume(): void; pause(): void; restart(): void; finish(): void /* end run → results */; toMenu(): void;
  openGunsmith(buildId?: string): void; closeGunsmith(): void;
  equip(buildId: string): void;
  /** Freeze the run while the gun rack is open. */
  chooseGun(open: boolean): void;
  /** Persist save data after mutating it. */
  commit(): void; applySettings(): void; resetSave(): void;
  /** Pay for everything on the list, or nothing at all. */
  buy(need: Need): boolean;
  /** What a second copy of the gun in hand would take, or null when it is already paid for or too big for one hand. */
  pairNeed(): Need | null;
  displayName(id: string): string;
  rank(): { name: string; index: number; next: number | null };
  stancesForEquipped(): { id: StanceId; name: string }[];
  setStance(s: StanceId): void;
}
export interface UiApi {
  setLoading(p: number, label: string): void;
  setState(s: GameState, data?: Results): void;
  hud(h: HudState): void;                               // every frame while playing; must be cheap
  hit(kind: 'hit' | 'kill' | 'armor'): void;            // hitmarker
  pop(x: number, y: number, text: string, tier: 0 | 1 | 2 | 3): void; // floating $ at screen px
  announce(title: string, sub?: string, kind?: 'combo' | 'style' | 'warn' | 'star'): void;
  news(n: News): void;                                  // toast during play
  rack(): void;                                         // open the gun picker
}
export interface GunsmithApi {
  readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera;
  open(build: GunBuild): void;
  close(): void;
  update(dt: number, time: number): void;
  resize(w: number, h: number): void;
}
export type { WeaponId };
