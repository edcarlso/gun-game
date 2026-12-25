/**
 * Shared contracts between modules. Feature modules import types from here and never from each other,
 * except through the registries / factory functions named in ARCHITECTURE.md.
 *
 * Conventions: metres, seconds, radians. Weapon space: barrel points -Z, up +Y, right +X.
 * Prop space: origin at bottom centre, front faces +Z.
 */
import type * as THREE from 'three';
import type { Act, BotId, LevelId, News, PartId, PropId, WeaponId } from './catalog';
import type { Need } from './shop';
import type { ShowOff } from './showoff';
import type { Sculpt, Surf } from './sculpt';

export type V3 = readonly [number, number, number];

// ───────────────────────── Surfaces ─────────────────────────
/** What a thing is made of: picks impact sound, impact particles, debris style. */
export type MaterialKind =
  | 'metal' | 'glass' | 'ceramic' | 'wood' | 'concrete' | 'paper' | 'plastic' | 'rubber' | 'candy' | 'fruit' | 'dirt'
  | 'fabric' | 'electronics' | 'cake' | 'gold' | 'water' | 'fungus' | 'fir' /* needles: a bullet goes on through */;

// ───────────────────────── Guns ─────────────────────────
export type SocketType = 'rail' | 'muzzle' | 'mag' | 'stock' | 'ammo' /* what bullets it is fed: on the left flank of every gun that fires any */;
export type PartKind = 'weapon' | 'optic' | 'laser' | 'muzzle' | 'mag' | 'grip' | 'stock' | 'ammo' | 'mount' | 'bling';

/** Serializable recursive gun: any weapon can sit on any rail of any other weapon. */
export interface GunNode { part: PartId; kids?: Record<string /* socket id */, GunNode> }

export type FinishId =
  | 'stock' | 'gold' | 'chrome' | 'pink' | 'camo' | 'arctic' | 'hazard' | 'cherry' | 'toxic' | 'purple_haze' | 'tiger' | 'bubblegum' | 'midnight';

/** One entry in the player's armoury. */
export interface GunBuild { id: string; name: string; tree: GunNode; finish: FinishId; stance: StanceId | 'auto'; custom?: boolean }

export type ProjectileKind = 'bullet' | 'rocket' | 'grenade' | 'flame' /* the flamethrower: liquid, flown by game/fuel.ts */ | 'tank' /* its empty one, thrown */ | 'firework' /* fireworks props only */ | 'nuke' /* Davy Crockett: slow arc, ends in a mushroom cloud */ | 'nukelet' /* Davy Junior: a football that ends in one 1.5 m high */;
export type ReloadType =
  | 'pistol_mag' | 'rifle_mag' | 'smg_mag' | 'bolt' | 'revolver' | 'shells' | 'break' | 'lever' | 'belt' | 'drum'
  | 'rocket' | 'grenade_cyl' | 'fuel';
export type CasingKind = 'pistol' | 'rifle' | 'shell' | 'big' | 'none';
export type GunSound =
  | 'pistol' | 'plink22' | 'magnum' | 'shotgun' | 'smg' | 'rifle' | 'ak' | 'sniper' | 'fifty' | 'lmg' | 'minigun' | 'rocket' | 'grenade'
  | 'flame' | 'tommy' | 'hmg' | 'mk19' | 'recoilless' | 'davy' /* M29 Davy Crockett launch: huge hollow recoilless THOOM */ | 'davy_jr' /* the same drainpipe, shorter, and then the drum coming round */ | 'gau8' /* silent per shot apart from a transient; the BRRRT is LoopName 'gau8' */;

export interface WeaponStats {
  damage: number;          // per pellet / direct hit. 9mm = 20, beer bottle hp = 1, barrel = 60, car = 400, tank = 2500
  /** For automatics the real gun's cyclic rate; for the rest, how fast a finger may go. */ rpm: number;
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
  /** Tracer rounds: the colour every one of them burns in. See guns/perks.ts. */ glow?: number;
}
/** Attachments modify the weapon they are (transitively) attached to. Multipliers default 1. */
export interface StatMods {
  damage?: number; rpm?: number; spread?: number; recoil?: number; mag?: number; reload?: number;
  loudness?: number; flash?: number; pierce?: number; incendiary?: boolean; suppressed?: boolean; tracer?: boolean;
}

export interface SocketDef {
  id: string; type: SocketType;
  /** Position on the surface where the attachment base touches, in part space. */
  p: V3;
  /** Outward direction for rails and ammunition: 'up' | 'down' | 'left' | 'right'. Muzzle sockets face -Z, stock sockets face +Z. */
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
  /** Ammunition only: the gun it is for, and where on it. */ host?: { def: PartDef; at: SocketDef };
}
export interface PartDef {
  id: PartId; name: string; tagline: string; kind: PartKind;
  /** Which socket types this can plug into. Weapons: ['rail']. */
  fits: SocketType[];
  sockets: SocketDef[];
  build(ctx: PartBuildCtx): BuiltPart;
  weapon?: WeaponStats;
  mods?: StatMods;
  /** What a trinket does for you, in a few words for the shop. The rules themselves live in guns/perks.ts. */ perk?: string;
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
  /** What the workbench says it weighs, passengers and dice included. What that does to him: core/heft.ts. */ kg: number;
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
  stancesFor(gun: Pick<BuiltGun, 'size'>, twoOwned: boolean): StanceId[];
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
   * `loaded(i)` fires at the moment weapon i is full; `done()` at the end. Returns the style name, e.g. "HEAT RELOAD", for the tests and dev pages: it is not shown.
   */
  /** `tossed(i)`: he has just let go of weapon i's empty fuel tank, always before `loaded(i)`, never after a cancel. True means it is out in the world now, so the picture of it in the hands goes. */
  reload(weapons: number[], speed: number, loaded: (i: number) => void, done: () => void, tossed?: (i: number) => boolean): string;
  /** Per-shot work such as racking a pump or bolt between shots is visual only. */
  rack(kind: 'pump' | 'bolt' | 'lever', duration: number): void;
  cancel(): void;
  flourish(): string; // twirl/inspect. returns name
  update(f: ViewFrame): void;
}

// ───────────────────────── FX ─────────────────────────
export type ExplosionStyle = 'fuel' | 'propane' | 'he' | 'electric' | 'confetti' | 'firework' | 'toxic' | 'water' | 'nuke' | 'nukelet' /* one you can look over the top of */ | 'small' | 'candy' | 'rocket' /* somebody else's, near you: all bang, and the smoke is gone before the next one */ | 'spore' /* a puffball going off: wet pop, dust ring, no fire */ | 'powder' /* a snowman: big, soft, white, and gone */;
export type BurstKind =
  | 'sparks' | 'confetti' | 'candy' | 'feathers' | 'coins' | 'cash' | 'bubbles' | 'water' | 'foam' | 'popcorn' | 'gumballs' | 'juice' | 'paint'
  | 'cake' | 'paper' | 'dust' | 'steam' | 'embers' | 'toast' | 'soda' | 'spores' /* glowing dust that hangs about */ | 'goo' /* wet, violet and ochre */ | 'soil' /* clods coming up out of the ground */ | 'snow' /* powder and lumps */ | 'needles' /* off a fir */ | 'cane' /* lengths of candy cane, as thick as the cane */;
export interface FxHandle { stop(): void; move?(p: THREE.Vector3): void }
/** `r` metres, on fire or only wet, and how much time it has left: 1 fresh, 0 gone. */
export interface PuddleFx { set(r: number, lit: boolean, left: number): void; stop(): void }
export interface ShatterOpts {
  center: THREE.Vector3; size: THREE.Vector3; quat?: THREE.Quaternion;
  material: MaterialKind; colors: number[]; count?: number;
  /** Blast origin; pieces fly away from it. */
  from?: THREE.Vector3; power?: number;
}
export interface FxApi {
  /** space 'view' = coordinates in the viewmodel scene; 'world' otherwise. */
  muzzleFlash(p: THREE.Vector3, dir: THREE.Vector3, size: number, color: number, space: 'view' | 'world', /** Party colours: every piece of the flash takes the next one, and the main part takes `color`. */ kit?: readonly number[]): void;
  tracer(from: THREE.Vector3, to: THREE.Vector3, color: number, width?: number, /** Solid colour, no white-hot core. */ pure?: boolean): void;
  /** Tracer rounds: fat, slow enough to follow, and they leave a line. Gives back the seconds until it is there. `late`: it is a ricochet that starts then, and burns out on the way. */ glow(from: THREE.Vector3, to: THREE.Vector3, color: number, width?: number, late?: number): number;
  beam(from: THREE.Vector3, to: THREE.Vector3, color: number, width: number, life: number): void; // straight glowing line
  casing(p: THREE.Vector3, vel: THREE.Vector3, kind: CasingKind): void;
  impact(p: THREE.Vector3, n: THREE.Vector3, m: MaterialKind, power: number): void; // particles + bullet hole decal
  explosion(p: THREE.Vector3, style: ExplosionStyle, radius: number): void;
  shatter(o: ShatterOpts): void;
  burst(p: THREE.Vector3, kind: BurstKind, count: number, power?: number, dir?: THREE.Vector3): void;
  flame(p: THREE.Vector3, vel: THREE.Vector3, size: number): void;        // one flamethrower/fire puff
  smoke(p: THREE.Vector3, vel: THREE.Vector3, size: number, color?: number, life?: number): void;
  fire(p: THREE.Vector3, size: number, o?: { clean?: boolean /* no black smoke: burning fuel, in front of his nose */ }): FxHandle; // looping fire
  jet(p: THREE.Vector3, dir: THREE.Vector3, kind: 'water' | 'gas' | 'foam' | 'sparks', duration: number): FxHandle;
  // The flamethrower. `lit` false is the same liquid without the fire: dark, glossy, never glowing.
  /** One joint of the rope, from `a` (nearer the nozzle) to `b`, which has flown `out` metres. Call it for every joint every frame, before update; nothing is kept. `load`: 1 one gun, 2 as much as two. */
  rope(a: THREE.Vector3, b: THREE.Vector3, out: number, lit: boolean, load: number): void;
  /** The igniter and the light it throws. Every frame the trigger is held; `p` and `dir` in the viewmodel scene, as for muzzleFlash. */ nozzle(p: THREE.Vector3, dir: THREE.Vector3, lit: boolean): void;
  /** A glob lands. */ splat(p: THREE.Vector3, n: THREE.Vector3, lit: boolean): void;
  /** What it leaves on the floor. Not WorldApi.puddle, which is the fungus's and bites. */ puddle(p: THREE.Vector3, r: number, lit: boolean, /** Which way the floor faces, if not straight up. */ up?: THREE.Vector3): PuddleFx;
  /** Persistent laser line; call every frame per slot. */
  laser(slot: number, from: THREE.Vector3, to: THREE.Vector3, color: number, on: boolean): void;
  /** Scene light flash (pooled). */
  light(p: THREE.Vector3, color: number, intensity: number, distance: number, life: number): void;
  /** Height of what is solid under a point, null when there is nothing or the point is inside something. The world that is on puts it there. */ ground?: (x: number, y: number, z: number) => number | null;
  /** Where a mushroom cloud from there had better stand, if not under it: in the middle of the house that is about to go, not in front of it. */ foot?: (x: number, y: number, z: number) => { x: number; z: number } | null;
  /** Marks on something that is not there any more. */ wipe(p: THREE.Vector3, r: number): void; /** Marks on something that moves: `f` gets where each one within `r` is, and which way its two sides go, may change all three, and says if it did. */ carry(p: THREE.Vector3, r: number, f: (p: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3) => boolean): void;
  update(dt: number, camera: THREE.Camera): void;
  setQuality(q: Quality): void;
  clear(): void;
}

// ───────────────────────── Audio ─────────────────────────
export type SfxName =
  // impacts & breakage
  | 'hit_metal' | 'hit_glass' | 'hit_ceramic' | 'hit_wood' | 'hit_concrete' | 'hit_paper' | 'hit_plastic' | 'hit_rubber' | 'hit_candy' | 'hit_fruit' | 'hit_dirt' | 'hit_fabric' | 'hit_electronics' | 'hit_cake' | 'hit_gold' | 'hit_water' | 'hit_fungus'
  | 'break_metal' | 'break_glass' | 'break_ceramic' | 'break_wood' | 'break_concrete' | 'break_paper' | 'break_plastic' | 'break_rubber' | 'break_candy' | 'break_fruit' | 'break_dirt' | 'break_fabric' | 'break_electronics' | 'break_cake' | 'break_gold' | 'break_water' | 'break_fungus'
  | 'ding' | 'bell' | 'ricochet' | 'pop' | 'splash' | 'zap' | 'piano_crash' | 'car_alarm' | 'jackpot' | 'glass_rain' | 'squeak' | 'party_horn' | 'arcade_death' | 'quack' | 'airhorn' | 'clank' | 'thud' | 'firework_whistle' | 'firework_crackle' | 'fuse' | 'hiss'
  // the places in between
  | 'gong_tin' /* a large thin sheet of metal comes off something */ | 'drum_far' /* one big drum, a long way off */ | 'wood_creak' /* timber about to have an opinion */ | 'groan' /* a house, the same */ | 'collapse' /* a house, afterwards */
  // steel targets, in tune: pitch 1 is STEEL_ROOT in core/tunes.ts
  | 'steel_lo' | 'steel_hi'
  // explosions
  | 'boom_small' | 'boom_big' | 'boom_huge' | 'boom_nuke' | 'boom_nukelet'
  // robots
  | 'laser' /* a robot's pistol */ | 'laser_big' /* boss gun or shotgun spread */ | 'bot_talk' /* bleepy "there he is" */ | 'bot_step' /* small metal foot */ | 'bot_stomp' /* huge metal foot */ | 'bot_hurt' /* servo yelp */ | 'bot_die' /* powering down */ | 'bot_swipe' /* claws through air */ | 'bot_beep' /* roller about to go */ | 'bot_arm' /* charging up, telegraph for anything big */ | 'rocket_warn' /* lock-on tone */ | 'pod_fall' | 'pod_land' | 'invasion_siren' | 'player_hurt' | 'heartbeat' | 'scrapped'
  // fungus
  | 'fun_talk' /* wet gurgle: "there he is" */ | 'fun_hurt' | 'fun_die' /* deflating */ | 'fun_step' /* squelch */ | 'fun_pop' /* scenery, soft */ | 'fun_swipe' /* wet whoosh, telegraph for a slap */ | 'fun_rise' /* ground cracking under something that is coming up, 1.5 s */ | 'fun_out' /* it is out: earth and a pop */ | 'fun_sink' | 'fun_swell' /* about to burst, 1 s, rising */ | 'fun_burst' | 'fun_spit' /* lobbed something */ | 'fun_splat' /* it landed */ | 'fun_heal' /* mycelium pumping */ | 'fun_roar' /* boss */ | 'fun_leap' /* wound up and gone: a wet spring */ | 'fun_rumble' /* the boss is about to do something, 2 s, rising */ | 'fun_bulb' /* the big glowing bulb gives out: pop, then a long wheeze */ | 'weak_hit' /* bullet in the soft spot */ | 'weak_kill' /* and that was that */
  // flamethrower
  | 'flame_start' /* igniter tick, fwoomp */ | 'flame_stop' /* gulp, drip */ | 'fuel_catch' /* something wet goes up: soft deep whump, pitch by size */ | 'tank_off' /* thread, gas sigh */ | 'short_out' /* a robot too hot to think */
  // the festive season
  | 'hit_fir' | 'break_fir' | 'bauble' /* one glass ball: pitch by size */ | 'bulb_out' /* a fairy light, for good */ | 'fir_blaze' /* a dry tree catches */ | 'fir_crackle' | 'gift_bang' | 'snow_puff' | 'sleigh_bells' | 'sproing'
  // gun foley
  | 'mag_out' | 'mag_in' | 'mag_drop' | 'slide_back' | 'slide_release' | 'bolt_open' | 'bolt_close' | 'bolt22_open' | 'bolt22_close' | 'pump' | 'shell_in' | 'cylinder_open' | 'cylinder_close' | 'cylinder_spin' | 'break_open' | 'break_close' | 'lever_cock' | 'belt_rattle' | 'cover_open' | 'cover_slam' | 'rocket_in' | 'charge_up' | 'dry_fire' | 'whoosh' | 'slap' | 'casing' | 'toast_pop' | 'twirl' | 'servo'
  // ui
  | 'ui_click' | 'ui_back' | 'ui_attach' | 'ui_detach' | 'ui_unlock' | 'ui_star' | 'ui_fanfare' | 'hitmarker' | 'cash' | 'combo_up' | 'tick' | 'footstep' | 'land';
export type LoopName = 'fire' | 'flame' | 'fuel_wet' /* the same hose, unlit: hiss, no roar */ | 'minigun_spin' | 'chainsaw' | 'hum' | 'rocket_fly' | 'gas_leak' | 'saw' /* bot_saw's blade */ | 'stone_roll' /* a boulder on its way: pitch by speed */ | 'ride_clatter' /* wheels over rail joints: pitch by speed */ | 'fun_hum' /* the mother breathing through her mask */ | 'gau8' /* the BRRRT itself: ripping ~65 Hz growl. stop() releases into a long rolling echo tail */;
export interface PlayOpts { pos?: THREE.Vector3; gain?: number; pitch?: number; delay?: number; /** Struck steel: the second note of two at once. */ under?: boolean }
export interface LoopHandle { set(o: { gain?: number; pitch?: number; pos?: THREE.Vector3 }): void; stop(): void }
export interface AudioApi {
  unlock(): void;                       // call inside a user gesture
  setVolume(master: number, music: number): void;
  setListener(p: THREE.Vector3, forward: THREE.Vector3): void;
  setSpace(s: 'outdoor' | 'indoor'): void; // reverb tail
  gun(s: GunSound, o?: PlayOpts & { suppressed?: boolean; loudness?: number }): void;
  play(n: SfxName, o?: PlayOpts): void;
  loop(n: LoopName, o?: PlayOpts): LoopHandle;
  /** Each level has its own song (audio/scores). 'play', 'rampage' and 'invasion' are ways of playing it; 'boss' is the boss's theme, in and out at a barline. */
  /** 'outbreak' and 'rotboss' are act three's: the same two, gone off. */
  music(mode: 'menu' | 'play' | 'rampage' | 'invasion' | 'boss' | 'outbreak' | 'rotboss' | 'off', level?: string): void;
  setBoss(on: boolean): void;           // what 'boss' uses. Call with false when a new run begins, so songs start from the top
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
  /** Name of the hit zone (PropDef.parts) that was struck. Undefined = the body, or a blast. */
  part?: string;
  /** Went through an open weak spot. Set by the core. */ weak?: boolean;
  /** A robot did this, not the player: breaking crockery this way pays nothing. Killing a robot always pays. */
  foe?: boolean;
  /** A blast out of the player's own gun. */ gun?: boolean;
  /** Build id, if it came out of something that flies: he may be holding another one by the time it lands. */ build?: string;
  /** It was up in the air already when the shot came, and not because of him. Asked before the shot shoves it, see World.airborne. */ air?: boolean;
  /** Where the crosshair was when something that sprays fired this. A round that finds a plated thing's soft spot by luck counts as a hit on the plate. Left out: every hit counts for what it hit. `hose`: a minigun or worse, which also has to stay on it for a moment. */ aim?: { from: THREE.Vector3; dir: THREE.Vector3; hose?: boolean };
  /** One ordinary gun, one round per pull or small ones only: plate has no quarrel with it. Set by Gunner. */ plain?: boolean;
  /** Out of the flamethrower: a glob arriving, or what has stuck (coat, puddle, a wet thing catching). Source stays 'fire'. Never with `plain`, which would get it past plate. */ fuel?: 'jet' | 'burn';
  /** The thing itself, and it is about to go off: plate leaves the sums to the blast. */ shell?: boolean;
  /** A blast of his that went off too far away to finish anything plated. Set by World.explode. */ far?: boolean;
}
/**
 * Makes a prop a robot: a kinematic body the core moves for it. `onUpdate` is the brain and only states wishes (w.walk, w.fly, w.face); see "How to write a robot" in ARCHITECTURE.md.
 * Robots are drawn in batches, one draw call per named moving part per robot TYPE however many are about, so animate the nodes in p.object freely but never swap their
 * materials or geometry. Their colliders are only for being shot at: robots pass through loose debris and never push anything by themselves.
 */
export interface BotDef {
  /** Share of the progress bar, 1 = one bot_claw. */ weight: number;
  /** Body circle and height in metres. r keeps robots apart and at arm's length from the player. */ r: number; h: number;
  /** Metres per second. The player walks at 4.7 and runs at 7.4. */ speed: number;
  /** Turn rate, radians per second. Default 6. */ turn?: number;
  /** Hover height above the floor. Makes it a flyer: use w.fly. */ fly?: number;
  /** Where it looks and is seen from, model space. Default [0, h * 0.85, 0]. */ eye?: V3;
  /** Tramples loose props with up to this many hp and shoves the rest aside. Default 40. */ crush?: number;
  /** Bosses: walks through anything but scenery, breaking it, and keeps to wide routes. */ big?: boolean;
  /** Damage within half a second that makes it stagger. Default 40% of hp. Infinity = never. */ stagger?: number;
  /** Scales how far bullets and blasts throw it. Default 1, bosses 0. */ knock?: number;
  /**
   * Plate, for bullets and fire that miss the soft spot: the most one big round does, and how much a second gets through however many there are. The first 20 of any hit always count in full,
   * and so do limbs, doors and soft spots. `hit` is also what a burst may take before the rate bites; for fungus, whose own `soak` sees to single rounds, it is only that. Having plate switches on the aim rule and the rule for his own far-off blasts as well. Not for bosses: they do their own sums. */ plate?: [hit: number, rate: number];
  /** Name on the boss health bar. */ boss?: string;
  /** Never moves and is not in the fight itself: a drop pod. */ still?: boolean;
  /** Fights from one spot: nothing shoves it and it is never fetched while it is a boss. Gets about with w.burrow, if at all. */ rooted?: boolean;
}
/** Live robot state, on prop.bot. Brains may read all of it and write `tint` and `aimY`. */
export interface BotState {
  /** Actual velocity after walls and separation. */ readonly vel: THREE.Vector3;
  /** World position of its eye. */ readonly eye: THREE.Vector3;
  /** Seconds of stagger left. While > 0 the core holds it still; stop attacking and flail. */ readonly stun: number;
  /** On the floor (always false for flyers). */ readonly grounded: boolean;
  /** Seconds since it arrived. */ readonly age: number;
  /** Walking distance to the player in metres, round obstacles; Infinity when there is no way through. */ readonly path: number;
  /** How far it is under the floor: 0 out, 1 gone. The core does this for arrivals and w.burrow; do not attack while > 0.2 (w.mayAttack says no). */ readonly sink: number;
  /** Facing, radians. 0 looks down +Z. Set by w.walk / w.face. */ readonly yaw: number;
  /** Multiplies its colour, above 1 glows. Use it for telegraphs; put it back to 1,1,1. Hits flash white on their own. */ readonly tint: THREE.Color;
  /** Act two: add this to a wind-up. More than 0 when it starts where he is not looking. Set by w.mayAttack. */ readonly late: number;
}
/** A hit zone with its own hp: a shield, an arm gun, a rocket rack, a weak spot. */
export interface PartZone {
  name: string; hp: number /* Infinity = cannot be shot off */; colliders: ColliderSpec[]; /** What it sounds and splashes like. Default the prop's. */ material?: MaterialKind;
  /** Named group in the model. It falls off as debris when the part is destroyed, and the colliders follow it when `follow` is set. */ node?: string;
  follow?: boolean;
  /** How much of the damage also reaches the body: 0 a shield, 1 plain, 2.5 a weak spot. Default 1. */ mult?: number;
  /** Less damage than this is ignored, as PropDef.armor. */ armor?: number;
  /** Share 0..1 of a blast from the front that it soaks up instead of the body. Shields. */ cover?: number;
  /** Money and words when it comes off: "DISARMED". */ value?: number; label?: string;
  /**
   * The soft spot, and what to shout when the killing shot goes through it: "CAPPED". Hits here look and sound different, and a kill through it pays half the thing's value again,
   * more for several in a row. Put the pain in `mult` (3 to 6). */ weak?: string;
  /** Starts closed: everything bounces off until w.open(p, name). For soft spots that only show at certain moments. */ shut?: boolean;
  /**
   * Can be shot and blown up, but not touched: the player and everything loose go through it. For what moves on a ride (`w.pose`), so that it never carries or crushes anybody.
   * A blast counts by the distance to this zone and not to the prop, so one rocket takes the nearest gondola and not all ten. Robots' own bolts pass through it. */ ghost?: boolean;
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
  /** Holiday stuff, always with `counts: false`: pays its plain value and can be aimed at like anything else, but no percentage, combo or medal ever hears of it. */ festive?: boolean;
  /** A piece of the scenery that breaks (props/extra.ts, made by Frame.breaks): `counts: false`, but a hit is a hit, and it pays, feeds the combo and is ruined like anything else. */ extra?: boolean;
  /** Behind everything else, like a fence: no help for thumbs, no auto-fire, and a round that stops in it is neither hit nor miss until it breaks. */ shy?: boolean;
  /** Bullets and blasts find it, nobody bumps into it: laundry, hedges. */ soft?: boolean;
  /** The level draws it, so there is no model: this big, and this far from where it stands. */ drawn?: { size: V3; center: V3 };
  /** Points in the level it is tied to. When the scenery at any of them goes, so does this: strings of lights, a beam on two poles. */ tied?: readonly V3[];
  /** Where the thumb is helped to, if not the middle: written into `out`. Asked every frame, `f` is where he looks. False: leave it alone. */ aim?(p: Prop, from: THREE.Vector3, f: THREE.Vector3, out: THREE.Vector3): boolean;
  onSpawn?(p: Prop, w: WorldApi): void;
  /** Return true to skip default damage handling. */
  onHit?(p: Prop, h: HitInfo, w: WorldApi): boolean | void;
  /** Runs before default destruction. Return true to skip default debris/explosion (score is always awarded). */
  onDestroy?(p: Prop, h: HitInfo, w: WorldApi): boolean | void;
  /** Called every frame while alive. Only define when needed. */
  onUpdate?(p: Prop, dt: number, w: WorldApi): void;
  /** Robots only. */
  bot?: BotDef;
  /** Extra hit zones. Works on any prop, robots or not. `colliders` stays the body. */
  parts?: PartZone[];
  /** A part was just shot off (its node is already debris). */
  onPart?(p: Prop, part: string, h: HitInfo, w: WorldApi): void;
}
export interface Prop {
  readonly uid: number; readonly def: PropDef; readonly variant: number;
  hp: number; alive: boolean; burning: boolean;
  /** Live transform (base centre). Read-only; move props with body impulses. A fixed one stays where it is: move its nodes, and its zones with w.pose. */
  readonly pos: THREE.Vector3; readonly quat: THREE.Quaternion;
  readonly center: THREE.Vector3;         // world centre of bounds
  readonly size: THREE.Vector3;           // unrotated bounds size, scale included
  readonly scale: number;                 // spawn scale; model space * scale = world size
  object: THREE.Object3D | null;          // null when instanced
  state: Record<string, any>;             // free scratch space for behaviours
  readonly bot: BotState | null;          // null unless def.bot
  readonly parts: Readonly<Record<string, { hp: number; alive: boolean; shut: boolean }>>; // by PartZone.name
}
export interface DebrisOpts {
  vel?: THREE.Vector3; spin?: THREE.Vector3; mass?: number; life?: number; // life seconds, default 12
  collider?: ColliderSpec; material?: MaterialKind;
  burning?: boolean; trail?: 'smoke' | 'fire';
  /** Goes through everything for so many seconds: it was screwed to something and starts out inside it. */ slip?: number;
  /** The show depends on it: goes only when there is nothing else left to clear away. At most 6 at once, the oldest becomes ordinary. */ keep?: boolean;
  onUpdate?(o: THREE.Object3D, dt: number): void;
}
export interface SpawnOpts { ry?: number; /** Leaning over sideways, after `ry`. */ rz?: number; variant?: number; scale?: number; asleep?: boolean; state?: Record<string, any> }
export interface WorldApi {
  readonly scene: THREE.Scene; readonly time: number;
  readonly fx: FxApi; readonly audio: AudioApi;
  readonly playerPos: THREE.Vector3;      // feet
  /** Where the player looks from, and how fast they are moving. Lead shots with it, but not perfectly. */
  readonly playerEye: THREE.Vector3; readonly playerVel: THREE.Vector3;
  spawn(id: PropId, p: V3 | THREE.Vector3, o?: SpawnOpts): Prop;
  damage(p: Prop, h: Partial<HitInfo> & { damage: number }): void;
  /** Destroy regardless of hp. */
  destroy(p: Prop, h?: Partial<HitInfo>): void;
  /** Pays for it and counts it now, once, though it stays up for a few more hits. Call it again on each of those with the seconds it took: he gets them back on the clock, and the combo waits. -1: he gets nothing back, and nobody waits. */
  encore(p: Prop, h?: Partial<HitInfo>, spent?: number): void;
  ignite(p: Prop): void;
  /** Hurts/shoves props in radius, does fx + sound + camera shake. */
  explode(p: THREE.Vector3, o: BlastOpts): void;
  push(p: Prop, impulse: THREE.Vector3, at?: THREE.Vector3): void;
  /** Detached physical chunk (tank turret, car door, wheel). The object is re-parented into the scene at its current world transform. */
  debris(o: THREE.Object3D, d?: DebrisOpts): void;
  /** Fire an actual game projectile from script (missiles cooking off, fireworks). */
  launch(kind: ProjectileKind, p: THREE.Vector3, vel: THREE.Vector3, splash?: WeaponStats['splash']): void;
  after(seconds: number, fn: () => void): void; // cancelled when the level ends
  /** Hand over anything that must not outlive the level (audio loops, private geometry). Stopped/disposed on unload. Returns it. */
  own<T extends { dispose(): void } | { stop(): void }>(h: T): T;
  near(p: THREE.Vector3, r: number): Prop[];
  /**
   * Moves the colliders of one hit zone (PropDef.parts) of a prop that is no robot. `m`: where the zone is now compared with where it was built, in the prop's own space and before its scale;
   * identity puts it back. Draw the thing yourself. Twenty times a second is plenty. Nothing happens once the zone has been shot off. */
  pose(p: Prop, part: string, m: THREE.Matrix4): void;
  shake(amount: number): void; // 0.1 tap .. 2 nuke
  slowmo(seconds: number, scale?: number): void;
  bonus(p: THREE.Vector3, label: string, value: number, /** Pays and says nothing. */ quiet?: boolean): void; // extra $ with a floating label, e.g. "BULLSEYE"

  // ── robots ── (p must have def.bot)
  /** Living robots, pods included. Do not keep the array. */
  readonly bots: readonly Prop[]; /** How many may be about at once on this machine: whoever calls for help asks first. */ readonly crowd: number;
  /**
   * Wish for this frame: go to `to` (default: the player), round scenery, turning on the way. Call it every frame you want to move; stop calling and it stops.
   * Returns the straight horizontal distance left. The core does gravity, steps, walls, keeping apart, trampling light props and getting unstuck.
   */
  walk(p: Prop, to?: THREE.Vector3, o?: { speed?: number /* default bot.speed */; stop?: number /* stay this far off */; face?: THREE.Vector3 | null /* look here while walking: strafe, back off */ }): number;
  /** Same for flyers. `height` above the floor, default bot.fly. Goes over furniture, slides along walls. Returns the 3D distance left. */
  fly(p: Prop, to?: THREE.Vector3, o?: { speed?: number; height?: number; face?: THREE.Vector3 | null }): number;
  /** Turn towards a point without moving. Returns how far off it still is, radians. */
  face(p: Prop, at?: THREE.Vector3): number;
  /** A point `dist` metres from the player it could stand on and see him from, near where it is now, or null. For shooters looking for a spot. Cheap, but not every frame. */
  spot(p: Prop, dist: number): THREE.Vector3 | null;
  /** Act two: somewhere to wait behind something, a step or two away, or null. Once a volley, not every frame. */ cover(p: Prop): THREE.Vector3 | null;
  /** How long he has been standing in one spot, 0 on his feet .. 1 furniture. Always 0 outside act two. */ readonly stood: number;
  /** Nothing solid between its eye and the player's (small stuff does not count). Cached for 0.15 s. */
  sees(p: Prop): boolean;
  /**
   * May it attack now? Only 2 or 3 robots at a time get a yes; it lasts `hold` seconds from the last ask, then somebody else's turn. Ask before the wind-up, not before the shot.
   * Bosses never need it.
   */
  mayAttack(p: Prop, kind: 'shoot' | 'melee', hold?: number): boolean;
  /** Hurt the player directly: claws, saws, stomps. `from` turns the damage arrow. The player has 100; a claw is about 10. Returns false when it was shrugged off (dead, or too much at once). */
  hurt(amount: number, from: THREE.Vector3, o?: { knock?: number /* shove, m/s */ }): boolean;
  /** Glowing hostile laser bolt. Sidestep-able below about 18 m/s. Hurts the player, breaks light props, flies past robots. */
  bolt(from: THREE.Vector3, dir: THREE.Vector3, o?: { speed?: number /* 15 */; damage?: number /* 8 */; color?: number; size?: number /* 1 = pistol */ }): void;
  /** Slow smoking rocket that can be shot down (it is a bot_rocket prop). Direct hits and its blast hurt the player. */
  missile(from: THREE.Vector3, dir: THREE.Vector3, o?: { speed?: number /* 9 */; damage?: number /* 26 at the centre */; radius?: number /* 3.6 */; homing?: number /* rad/s, 0.7 */; by?: Prop }): Prop;
  /** Red ring on the floor that fills up over `seconds`: something is about to land here. */
  warn(at: THREE.Vector3, radius: number, seconds: number, color?: number): void;
  /** Up to `n` open, reachable places away from the player, none of them inside anything. Works on every map. */
  arrivals(n: number, minDist?: number): THREE.Vector3[];
  /** Drop a robot in at once, outside the waves (a boss calling for help). It counts for nothing on the progress bar. Fungus grows out of the floor instead, which takes a second and a half; the prop is there at once, but under it. */
  summon(id: BotId, at: THREE.Vector3): Prop;

  // ── fungus ── (all of it works for robots too)
  /**
   * Something hanging in the air that hurts while you stand in it. Visible edge, thin in the middle, swells to full size in `grow` seconds and only hurts once it is there.
   * Several on one spot hurt like the worst of them, not like the sum. */
  cloud(at: THREE.Vector3, o?: SpillOpts): SpillHandle;
  /** Same, but flat on the floor. */ puddle(at: THREE.Vector3, o?: SpillOpts): SpillHandle;
  /** Throws a slow blob in an arc, with a ring where it will land for as long as it flies. Splashes for `damage`, leaves a puddle, never explodes. Bullets pop it in the air. */
  lob(from: THREE.Vector3, to: THREE.Vector3, o?: { time?: number /* seconds in the air, 1.5 */; damage?: number /* 12 */; radius?: number /* 1.5 */; size?: number; color?: number; /** What stays behind. Default r 1.3 for 4 s. */ puddle?: SpillOpts | false; land?(at: THREE.Vector3): void }): void;
  /** Sinks into the floor and grows out of it at `to` with the usual warning there. Two seconds or so in all; it cannot be hurt while it is gone. False when it is already on its way. */
  burrow(p: Prop, to: THREE.Vector3, o?: { down?: number /* 0.6 */; warn?: number /* 1.3 */; done?(): void }): boolean;
  /** The act's signature without anything coming out: floor cracks and lifts for `seconds`, then bursts. `r` is about the body that is meant to fit through. */
  sprout(at: THREE.Vector3, r: number, seconds: number, out?: () => void): void;
  /** Gives hp back, never above the full amount, with a pulse of light from `by`. Returns how much that was. */
  heal(p: Prop, hp: number, by?: Prop): number;
  /** Opens or closes a weak spot made with `shut`. */ open(p: Prop, part: string, on?: boolean): void;
}
export interface SpillOpts { r?: number /* 2 */; seconds?: number /* 4 */; dps?: number /* 14 */; grow?: number /* 0.5 */; color?: number }
export interface SpillHandle { stop(): void; move(p: THREE.Vector3): void; readonly alive: boolean }
export interface BlastOpts {
  style: ExplosionStyle; radius: number; damage: number; force: number;
  /** A robot's explosion: this much damage to the player at the centre, less further out. Leave it out for everything else: the player's own bangs never hurt him. */
  hurt?: number;
  /** Not damaged by it (the boss that fired). */ by?: Prop;
  /** Out of the player's own gun, not off the scenery. */ gun?: boolean; /** As in HitInfo. A barrel it sets off passes it on. */ build?: string;
  /** Share of the radius inside which it does its worst to anything plated. Further out it hurts, tears limbs off and staggers, but does not finish what was healthy. 0: plate ignores it. Left out (barrels, cars, everything in the level): no difference. */ core?: number;
}

// ───────────────────────── Levels ─────────────────────────
export interface SkyDef {
  top: number; horizon: number; ground: number;
  sun: V3; sunColor: number; sunIntensity: number;   // direction toward the sun
  ambient: number; ambientIntensity: number;
  fog?: { color: number; near: number; far: number };
}
export interface LevelBuilder extends WorldApi {
  /** Which act this is being built for. Act three wants none of act one's or two's set pieces. */ readonly act: Act;
  /** Indestructible scenery with colliders in world space. */
  statics(o: THREE.Object3D, colliders: ColliderSpec[], material?: MaterialKind): void;
  /** A sign of the scenery's own: a thin box where its face is. Nobody walks into it, every bullet gets a note out of it, and after twenty or thirty of the smallest it comes down (props/sheet.ts). `dull`: it is made of that, does not ring, and lasts a quarter as long. */
  chime(c: Extract<ColliderSpec, { k: 'box' }>, dull?: 'wood' | 'paper', /** Only letters, no board: does not burn. */ bare?: boolean): void;
  /** Scenery that breaks: `def` has no model, the level draws it. `specs` are its colliders in level space, for whoever goes by the floor plan. Frame.breaks does all this. */
  stand(def: PropDef, at: V3, ry: number, specs: readonly ColliderSpec[], /** Its signs, as given to `chime`. */ plates?: readonly ColliderSpec[]): Prop;
  /** Shorthand: solid box, base-centred at p. */
  block(surf: Surf, w: number, h: number, d: number, p: V3, ry?: number, material?: MaterialKind): void;
  ground(size: number, surf: Surf, material?: MaterialKind, draw?: (g: CanvasRenderingContext2D, px: number) => void): void;
  /** Non-shadowed ambience light. Max ~4 per level. */
  lamp(p: V3, color: number, intensity: number, distance: number): void;
  tick(fn: (dt: number, time: number) => void): void;
  /** Change the sky, fog and light over a few seconds. Only what you name changes. */
  skyTo(d: Partial<SkyDef>, seconds: number): void;
}
// ── Invasions ──
export interface WaveGroup {
  bot: BotId; count: number;
  /** Seconds after the wave starts. */ delay?: number;
  /** Seconds between robots of this group. Default 1.1. */ gap?: number;
  /** Index into `arrivals`. Default: anywhere sensible. */ at?: number;
}
export interface Wave { title: string; sub?: string; groups: WaveGroup[]; /** Boss music, and the title gets a warning. */ boss?: boolean; /** Reach this wave and dying brings you back to it, not to the first one. */ checkpoint?: boolean }
export interface Arrival { p: V3; /** 'pod' falls out of the sky, 'beam' is a flash of light (indoors), 'walk' is just there (a hatch, a doorway), 'sprout' cracks the floor and grows out of it. Default pod outdoors, beam indoors, sprout in act three. */ how?: 'pod' | 'beam' | 'walk' | 'sprout' }
export interface InvasionDef {
  waves: Wave[];
  /** Hand-placed ways in. Without them the core finds open floor by itself. */ arrivals?: Arrival[];
  /** Acts two and three: extra scenery and props on top of the level's own, before it settles. */ extras?(b: LevelBuilder): void;
  /** Sky for acts two and three, over the level's own. Default: the usual one gone wrong, or overgrown. */ sky?: Partial<SkyDef>;
  /** What comes up when the floor breaks: colour of the slabs. Default earth outdoors, plaster indoors. */ soil?: number;
  /** Seconds of ordinary peaceful wrecking before anything happens. No health bar, no hint. Default 0. */ calm?: number;
  /** The moment the peace ends. Do the big surprise here. Returns seconds until the first wave (default 3). */ alarm?(b: LevelBuilder): number | void;
  /** Called as each wave starts (n from 0) and when the last one is beaten. */ onWave?(n: number, b: LevelBuilder): void; onWin?(b: LevelBuilder): void;
  /** Seconds between the last kill and the results. Default 7.5 after a boss, 5 otherwise. */ coda?: number;
  /** Banner under the level name at the start. */ hello?: string;
  /** Shouted two seconds into the alarm, for anybody looking the other way: title, small print. */ cry?: readonly [string, string];
}
export interface LevelDef {
  id: LevelId; name: string; blurb: string;
  space: 'outdoor' | 'indoor';
  sky: SkyDef;
  spawn: { p: V3; yaw: number };         // yaw 0 looks down -Z
  bounds: { min: V3; max: V3 };          // player is kept inside
  /**
   * Highest floor robots may use, metres above bounds.min.y. A function: at that point; -Infinity = nobody walks here. Default 2.2. One floor per half metre: nothing walkable under anything walkable.
   * With it, rings, holes and puddles also lie along the ramps. */ climb?: number | ((x: number, z: number) => number);
  /** Where the player may be, if that is less than the bounds: rectangles seen from above, and he keeps his whole width on them. Ones that touch are one floor. */ decks?: readonly { x: readonly [number, number]; z: readonly [number, number] }[];
  /** CSS background for the menu card. */
  poster: string; accent: string;
  build(b: LevelBuilder): void;
  /** Metres between two explosive things over which one no longer sets off the other: it is only dented. Left out: everything in the blast goes. The player's own bangs are never held back. */ fuse?: number;
  /** Downtown (act one) and mars carry their own. Every other place gets its robots from levels/invasion.ts in act two; act three is all in levels/outbreak.ts. */
  invasion?: InvasionDef;
}

// ───────────────────────── Game ⇄ UI ─────────────────────────
export type Quality = 'low' | 'medium' | 'high';
export type GameState = 'loading' | 'menu' | 'playing' | 'paused' | 'results' | 'gunsmith';
export type GameMode = 'rampage' /* 90 s score attack */ | 'free' /* no clock, no dying: for the tests and dev pages, there is no button for it */ | 'invasion' /* waves of robots, no clock, you can die */;
export type FireGroup = 'all' | 'main' | 'mounted';

export interface Settings { master: number; music: number; sens: number; invertY: boolean; quality: Quality | 'auto'; aimAssist: boolean; autoFire: boolean; leftHanded: boolean; shake: number; unlockAll: boolean; /** Holiday stuff. Goes by the next time a place is loaded. */ festive: boolean }
/** Where to go on from in a long invasion: `wave` counts from 0, with what the run had earned and scrapped by then. */
export interface Checkpoint { level: LevelId; wave: number; score: number; kills: number; /** How he had done so far. Older ones have none: no medals that run. */ tally?: Tally }
export interface LevelRecord { stars: number; best: number; bestPct: number; /** Every wave beaten. */ cleared?: boolean; /** By key, never by number, so thresholds can move. */ medals?: MedalKey[] }
export type MedalKey = 'gun' | 'cheap' | 'many' | 'aim' | 'soft' | 'air' | 'hurt' | 'clock' | 'combo';
/** What medals are judged by: quarter seconds of shooting and how many of them touched something, kills through a soft spot and in mid-air, damage taken, best combo, weapons fired and the fewest on one gun. */
export interface Tally { beats: number; good: number; soft: number; air: number; hurt: number; combo: number; fired: string[] /* WeaponId */; fewest: number /* 0 = nothing fired yet */ }
/** One medal as the screens show it. `now` is how it stands or what happened: "78%". */
export interface MedalLine { key: MedalKey; text: string; now: string; state: 'open' | 'won' /* before this run */ | 'new' | 'lost' /* for this run */; pay: number }
export interface SaveData {
  v: 1; ladder?: 2 | 3 /* 3 = guns are bought, see core/shop.ts */; career: number /* earned in all */; cash: number /* left to spend */; owned: Partial<Record<PartId, number>> /* copies */; opened: LevelId[]; shots: number; destroyed: number;
  builds: GunBuild[]; shelved?: GunBuild[] /* builds from "unlock everything" that need parts you have not bought */; equipped: string; /** Things ruined by build id, at most KEPT of them: core/board.ts. Older saves have none. */ ruined?: Record<string, number>; settings: Settings;
  levels: Partial<Record<LevelId, LevelRecord>>; /** Act two. Downtown counts as act one. */ invasion: { opened: LevelId[]; levels: Partial<Record<LevelId, LevelRecord>>; /** The interlude has been shown. */ met?: boolean; /** The aliens have turned up downtown. Until then no menu says so. */ seen?: boolean; check?: Checkpoint };
  /** Act three, same idea. `met`: its letter has been read. `seen`: something has come out of the ground. */ outbreak: SaveData['invasion']; seen: string[]; biggestCombo: number; recent?: string[] /* build ids, latest in hand first */; lastLevel?: LevelId; lastAct?: Act;
}

/** Filled in by keyboard/mouse (core/input.ts) and by touch controls (ui/). Look deltas are accumulated radians, consumed by the game each frame. */
export interface InputState {
  moveX: number; moveY: number;          // -1..1, +y = forward
  lookX: number; lookY: number;          // radians since last consume
  fire: boolean; alt: boolean /* under-barrel launcher, or fuel without the fire: see AltKind */; aim: boolean; sprint: boolean;
  /** Edge-triggered actions, drained each frame. */
  queue: InputAction[];
  touch: boolean;                        // last used input was touch
}
export type InputAction = 'reload' | 'next' | 'prev' | 'stance' | 'flourish' | 'firegroup' | 'pause' | 'gunsmith' | 'guns' /* open the rack */ | 'last' /* back to the previous gun */ | { slot: number };

/** What ALT does: the launcher under the barrel, or the flamethrower unlit. Who gets it: altOf in core/jet.ts. */
export type AltKind = 'boom' | 'wet';
export interface HudState {
  gunName: string; stanceName: string; mode: GameMode; levelName: string;
  ammo: { name: string; cur: number; max: number; alt: boolean /* fires on ALT and on nothing else */; altKind?: AltKind /* what ALT does with it, if anything. 'wet' fires on the main trigger too, so `alt` stays false */ }[];  // one per mounted weapon (akimbo merged)
  reloading: boolean; fireGroup: FireGroup;
  score: number; combo: number; comboT: number;        // comboT 1..0 time left
  timeLeft: number | null;                              // seconds, null in free mode
  destruction: number;                                  // 0..1
  cash: number; /** Show-off pay: this share on top, 0 to 1. */ showOff: number; aim01: number; overlay: 'none' | 'scope' | 'telescope';
  spread: number;                                       // crosshair gap, px-ish 0..60; for a shotgun the radius of its pattern, in real px
  onTarget: boolean;
  fps: number;
  /** Null unless robots are about. In downtown it stays null until they are. */
  fight?: FightHud | null;
}
export interface FightHud {
  hp: number /* 0..1 */; immortal: boolean;
  wave: number /* from 1 */; waves: number; title: string; left: number /* robots still to kill in this wave */;
  /** Seconds until the next wave, or null during one. */ breather: number | null;
  boss: { name: string; hp: number /* 0..1 */ } | null;
  /** Robots out of view: angle clockwise from straight ahead, radians, and whether it is about to attack. Reused array, `threatN` are valid. */ threats: { a: number; hot: boolean }[]; threatN: number;
  /** A delivery on its way to where he is standing: what it is ('' for none), and 1 just ordered .. 0 here. */ drop: { what: string; t: number };
  /** Recent damage: where from, and 1 fresh .. 0 gone. Fixed length. */ hits: { a: number; t: number }[];
}
export interface Results { level: LevelId; act?: Act; mode: GameMode; /** Set when there were robots. */ fight?: { killed: number; waves: number; beaten: number; cleared: boolean; died: boolean }; score: number; pct: number; stars: number; best: boolean; destroyed: number; shots: number; topCombo: number; biggest: { name: string; value: number } | null; news: News[]; /** 0..1, when he fired enough to say. */ accuracy?: number; /** Money for it, already paid. */ aimBonus?: number; /** Paid on top of the score for showing off, and what share of it that came to. */ showOff?: { cash: number; extra: number }; medals?: MedalLine[] }

/** What UI modules can ask the game to do. */
export interface GameApi {
  /** Id of the player in this tab: core/profiles.ts. */ readonly who: string;
  /** Hand the game to somebody else: everything in `save`, the place behind the menu, sound and picture. Only from the menu; false if it could not be done. */ become(id: string): boolean;
  readonly state: GameState; readonly save: SaveData; readonly input: InputState; readonly audio: AudioApi;
  readonly levels: readonly LevelDef[];
  /** Act two = with robots, act three = with fungus. Mars knows its own act. 'rampage' where there are waves means 'invasion'. */
  play(level: LevelId, mode: GameMode, act?: Act, /** Forget the checkpoint and start from the first wave. */ over?: boolean): void;
  /** The next go at this place starts at a checkpoint. */ checkpoint(level: LevelId, mode: GameMode, /** Default two. */ act?: Act): boolean;
  /** What is being played now. */
  readonly act: Act; readonly mode: GameMode;
  /** The medals of this place and act, as they stand in this run. Empty where there are none to be had. */ medalLines(): MedalLine[];
  resume(): void; pause(): void; restart(over?: boolean): void; finish(): void /* end run → results */; toMenu(): void;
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
  /** What a build earns on top for being ridiculous, held the way he would hold it: core/showoff.ts. */ showOff(b: GunBuild): ShowOff; /** The name of that hold. */ holdName(b: GunBuild): string;
  displayName(id: string): string;
  rank(): { name: string; index: number; next: number | null };
  stancesForEquipped(): { id: StanceId; name: string }[];
  setStance(s: StanceId): void;
}
export interface UiApi {
  setLoading(p: number, label: string): void;
  setState(s: GameState, data?: Results): void;
  hud(h: HudState): void;                               // every frame while playing; must be cheap
  hit(kind: 'hit' | 'kill' | 'armor' | 'weak' /* soft spot */ | 'weakkill'): void;            // hitmarker
  hurt(amount: number): void;                           // red flash, phone buzz
  pop(x: number, y: number, text: string, tier: 0 | 1 | 2 | 3): void; // floating $ at screen px
  announce(title: string, sub?: string, kind?: 'combo' | 'style' | 'warn' | 'star' | 'end' /* warn, and nothing that was queued follows it */): void;
  news(n: News): void;                                  // toast during play
  rack(): void;                                         // open the gun picker
  players(ask: boolean): void;                          // another tab changed who there is, or `ask`: the one who was playing here is gone
}
export interface GunsmithApi {
  readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera;
  open(build: GunBuild): void;
  close(): void;
  update(dt: number, time: number): void;
  resize(w: number, h: number): void;
}
export type { Act, BotId, WeaponId };
