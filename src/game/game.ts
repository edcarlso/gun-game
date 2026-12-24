import * as THREE from 'three';
import { Engine } from '../core/engine';
import { DesktopInput, makeInput } from '../core/input';
import { playedLast, REGISTRY, saveKey, seated, sit, wasDeleted } from '../core/profiles';
import { get, tab } from '../core/store';
import { freshSave, loadSave, outdated, writeSave } from '../core/save';
import { credit } from '../core/board';
import { actOf, AKIMBO, costOf, FACTORY, forSale, isOpen, openInvasion, openLevels, openOutbreak, ownedOf, recordOf, sectionOf, shortfall, starsToBeat, type Need } from '../core/shop';
import { ATTACHMENT_IDS, clockOf, INVASION_PAY, isFungus, LEVEL_IDS, LEVEL_PAY, OUTBREAK_PAY, PRICES, rankAt, RANKS, RUNG, WEAPON_IDS, type Act, type LevelId, type News, type PropId, type WeaponId } from '../core/catalog';
import type { AudioApi, BuiltGun, Checkpoint, FightHud, FxApi, GameApi, GameMode, GameState, GunBuild, GunNode, GunsmithApi, HitInfo, HudState, InputAction, InvasionDef, LevelDef, MedalKey, MedalLine, PartZone, PropDef, Quality, Results, SaveData, StanceId, UiApi, ViewModelApi } from '../core/types';
import { heft } from '../core/heft';
import { byTheBook, discover, percent, shout, showOff, type ShowOff } from '../core/showoff';
import { altOf } from '../core/jet';
import { clamp, damp } from '../core/math';
import { WINDOW } from '../core/tunes';
import { accuracyOf, judge, medalPay, medalsFor } from '../core/medals';
import { words } from '../core/words';
import { mats } from '../core/mats';
import { Squad, wits } from './squad';
import { World, type PropImpl } from './world';
import { Player } from './player';
import { Projectiles } from './projectiles';
import { Gunner } from './gunner';
import { bearing, Health } from './health';
import { overgrownSky, SkyShift, wrongSky } from './sky';
import { Invasion } from './waves';
import { createAudio } from '../audio';
import { createFx } from '../fx';
import { buildGun, getPart } from '../guns';
import { carries, PIE } from '../guns/perks';
import { createViewModel } from '../hands';
import { LEVELS } from '../levels';
import { festoon } from '../levels/festive';
import { INVASIONS } from '../levels/invasion';
import { OUTBREAKS } from '../levels/outbreak';
import { createUi } from '../ui';
import { createGunsmith } from '../gunsmith';

/** An encore costs him the seconds and the rounds, and those have to be loaded again: this much per second of the .22, and no more for a slower hand. */ const RELOAD = 0.35, PACE = 0.65;
const COMBO_SECONDS = 3, STARS = [0.35, 0.65, 0.9], MAX_DEBRIS: Record<Quality, number> = { high: 60, medium: 36, low: 20 };
/** The combo counts how long you keep it up, not how many plates were on the shelf: a burst of kills adds at most this many, refilled per second. */
const COMBO_BURST = 3, COMBO_RATE = 3.5;
/** Each multiplier step is worth the item's price up to this much: ten times a teacup is a streak, ten times a tank is the whole career ladder. */
const COMBO_CAP = 120;
/** Robots about at once, and how many of them may shoot at once. */
const BOTS: Record<Quality, [cap: number, guns: number]> = { high: [12, 3], medium: [10, 3], low: [8, 2] };
/** Clearing a wave, and the lot. Before the level's own rate of pay. */
const WAVE_BONUS = 400, WIN_BONUS = 4000;
/** Killing something through its soft spot: this much of its price again, up to three times that for keeping it up, each within so many seconds of the last. */
const SHARP = 0.5, SHARP_MAX = 6, SHARP_TIME = 5, /** Of a robot's price only this much counts, or one core in the head office pays for the street. */ SHARP_CAP = 1000;
/** Once something shoots back, plain kills stop feeding the combo here (x3). Soft spots and things in mid-air go on. */
const PLAIN = 14;
/** Shot out of the air: this much of the price again, within limits. */
const SKEET = 0.5, SKEET_MIN = 20, SKEET_MAX = 120;
/** A wave without a scratch pays this much of its bonus again. */
const UNTOUCHED = 0.5;
/** What good aim adds to what this run earned, best first. */
const AIM_BONUS: readonly (readonly [aim: number, share: number])[] = [[0.85, 0.1], [0.65, 0.05]];
/** Of what a heavy gun climbs extra, a thumb gets this much: nobody pulls a phone down. */
const THUMB = 0.3;
/** The phone does not pull the trigger on anything the jet will not reach. */
const SQUIRT = 24;
/** Guns kept built after being put away, so swapping back is instant. */
const GUN_CACHE = 8;
/** What nobody pulled a trigger for himself (a fire, a wall) pays show-off money by the plainest gun fired in the last so many seconds, or he would burn the shop with one and pose with another. */
const BLAME = 6;
/** Degrees a bauble has to be nearer to the crosshair than something that counts before the thumb is helped towards it, and how big one ball counts as. */ const GLITTER = 2, BALL = 1.5;
/** Is there anything in it for him? What the crosshair, the thumb and auto-fire go by. */ const worth = (d: PropDef) => d.counts !== false || (d.value > 0 && (!!d.festive || (!!d.extra && !d.shy && !d.armor)));
const _f = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
/** One speck of every shared surface, loose and instanced. Compiled with each scene so nothing that appears later (wreckage, casings, the next gun) stalls a frame. */
function probes() {
  const g = new THREE.Group(), geo = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]] as const) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k));
  for (const m of Object.values(mats)) for (const shade of [true, false]) { const a = new THREE.Mesh(geo, m); a.receiveShadow = shade; const b = new THREE.InstancedMesh(geo, m, 1); b.receiveShadow = shade; g.add(a, b); }
  return g;
}

export class Game implements GameApi {
  state: GameState = 'loading'; who = seated(); save: SaveData = loadSave(this.who); input = makeInput(); audio: AudioApi; levels = LEVELS as readonly LevelDef[];
  engine: Engine; fx: FxApi; vm: ViewModelApi; ui: UiApi; smith: GunsmithApi; gunner: Gunner; desktop: DesktopInput;
  world: World | null = null; player: Player | null = null; proj: Projectiles | null = null; level: LevelDef | null = null; mode: GameMode = 'rampage'; act: Act = 1; /** Set where there are robots, now or later. */ fight: Invasion | null = null; health: Health | null = null; private sky: SkyShift | null = null; private builtAct: Act = 1; private builtFestive = true;
  private fightHud: FightHud = { hp: 1, immortal: false, wave: 1, waves: 1, title: '', left: 0, breather: null, boss: null, threats: Array.from({ length: 8 }, () => ({ a: 0, hot: false })), threatN: 0, drop: { what: '', t: 0 }, hits: Array.from({ length: 4 }, () => ({ a: 0, t: 0 })) };
  right: BuiltGun | null = null; left: BuiltGun | null = null; build: GunBuild;
  score = 0; combo = 0; comboT = 0; timeLeft: number | null = null; topCombo = 0; shots = 0; kills = 0; biggest: Results['biggest'] = null;
  /** What he is carrying does this to him. */ private load = heft(0); /** No damage in this wave so far. */ private clean = true; /** He has been told what the combo wants. */ private hinted = false; /** On the clock when the third star came. */ private threeAt: number | null = null; /** What a checkpoint brought along: paid for already. */ private carried = 0; /** The aim bonus has been seen to. */ private settled = true; /** Medals won in this run. */ private gongs: MedalKey[] = []; /** From a checkpoint that nobody kept count at: no medals. */ private uncounted = false;
  private runNews: News[] = []; private slow = { t: 0, k: 1 }; private last = 0; private time = 0; private endT = -1; private smithFrom: GameState = 'menu'; private zoom = 1; private menuT = 0; private lastTick = 0; private comboRoom = 0; /** Best score here before this run. */ private bar = 0;
  private guns = new Map<string, BuiltGun>(); private fresh = false; /** Shaders still compiling: hold the clock and the picture. */ private warming = 0; private tierCap: Quality | null = null; private onTarget = false; private lostT = 0;
  private fxHost: THREE.Scene; private bonusAt = new Map<string, { paid: number; shown: number }>(); private bonusAny = -9;
  private hudState: HudState = { gunName: '', stanceName: '', mode: 'free', levelName: '', ammo: [], reloading: false, fireGroup: 'all', score: 0, combo: 0, comboT: 0, timeLeft: null, destruction: 0, cash: 0, showOff: 0, aim01: 0, overlay: 'none', spread: 0, onTarget: false, fps: 60, fight: null };

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.engine = new Engine(canvas); this.fxHost = new THREE.Scene();
    this.audio = createAudio(); this.fx = createFx(this.fxHost, this.engine.vmScene); this.vm = createViewModel(this.audio); this.engine.vmScene.add(this.vm.object);
    this.gunner = new Gunner(this.engine, this.fx, this.audio, this.vm, {
      hit: (k) => { if (this.mark(k)) return; this.audio.play('hitmarker', { gain: k ? 0.5 : 0.25, pitch: k ? 0.8 : 1.2 }); },
      shot: () => { this.shots++; this.save.shots++; const id = this.build.id, x = this.show.extra; let a = this.worn.get(id); if (!a) this.worn.set(id, (a = { x, t: 0 })); a.x = x; a.t = this.time; this.fired = a; },
    });
    this.syncBuilds(); this.build = this.save.builds.find((b) => b.id === this.save.equipped) ?? this.save.builds[0]!;
    this.ui = createUi(uiRoot, this); this.smith = createGunsmith(uiRoot, this); this.smith.scene.environment ??= this.engine.roomEnv;
    this.engine.onResize = (w, h) => this.smith.resize(w, h); this.smith.resize(this.engine.w, this.engine.h);
    this.desktop = new DesktopInput(canvas, this.input, () => this.state === 'playing' && !this.choosing, () => { if (!this.input.touch) this.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'playing') this.pause(); this.commit(); this.audio.suspend(true); return; } if (this.state !== 'paused') this.audio.suspend(false); this.heard(''); /* phones do not wake a sleeping tab for news */ });
    const unlock = () => this.audio.unlock(); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, unlock, { passive: true, capture: true });
    addEventListener('pagehide', () => this.commit()); addEventListener('storage', (e) => this.heard(e.key));
    this.engine.onLost = () => { this.pause(); this.commit(); this.lostT = performance.now(); setTimeout(() => this.stillLost(), 4000); };
    this.engine.onRestored = () => { this.lostT = 0; this.smith.scene.environment = this.engine.roomEnv; document.getElementById('lost')?.remove(); if (this.world) this.warm(); };
    this.engine.onStruggle = () => { const q = this.engine.quality; if (this.save.settings.quality !== 'auto' || q === 'low') return; this.tierCap = q === 'high' ? 'medium' : 'low'; if (this.state !== 'playing' || (this.engine.fps < 18 && !this.choosing)) this.applyQuality(); };
    this.applySettings(); this.equipBuild(this.build);
  }
  /** Some phones never hand the GPU back. Progress is saved, so offer the one thing that works. */
  private stillLost() {
    if (!this.lostT || document.getElementById('lost')) return; const b = document.createElement('div'); b.id = 'lost'; b.innerHTML = '<b>GRAPHICS FELL OVER</b><p>Your progress is saved. Tap to reload.</p>'; b.onclick = () => location.reload(); document.body.append(b);
  }
  start() { sit(this.who); this.setState('menu'); this.showcase(); playedLast(this.who); this.last = performance.now(); this.engine.renderer.setAnimationLoop((t) => this.frame(t)); }

  // ── GameApi ──
  private setState(s: GameState, d?: Results) {
    this.state = s; this.choosing = false; if (s !== 'playing') { this.desktop.unlock(); this.desktop.reset(); this.input.queue.length = 0; this.input.lookX = this.input.lookY = 0; this.gunner.stopLoops(); }
    if (s !== 'playing' && s !== 'paused') { for (let k = 0; k < this.laserMax; k++) this.fx.laser(k, _w, _w, 0, false); this.laserMax = 0; if (this.tierCap && this.tierCap !== this.engine.quality) this.applyQuality(); }
    this.audio.music(s === 'playing' ? this.tune() : s === 'paused' ? 'off' : 'menu', s === 'playing' ? this.level?.id : undefined); this.audio.suspend(s === 'paused'); this.ui.setState(s, d);
  }
  private tune() { const f = this.fight; return !f || f.calm ? (this.mode === 'rampage' ? 'rampage' : 'play') : f.phase === 'fight' && this.fightHud.boss ? (this.act === 3 ? 'rotboss' : 'boss') : this.act === 3 ? 'outbreak' : 'invasion'; }
  buy(need: Need) {
    const s = this.save, cost = costOf(need); if (!need.size || cost > s.cash) return false; s.cash -= cost; for (const [id, n] of need) s.owned[id] = (s.owned[id] ?? 0) + n;
    if (need.has('launcher_underbarrel')) s.owned.rifle_ar ??= 1; // it is no use without something to hang under
    this.syncBuilds(); this.commit(); this.audio.play('cash'); return true;
  }
  pairNeed() { const both = this.vm.stancesFor(this.right!, true), need = shortfall(this.save, this.build.tree, 2); return need.size && both.some((x) => AKIMBO.has(x)) ? need : null; }
  displayName(id: string) {
    const l = LEVELS.find((x) => x.id === id); if (l) return l.name;
    return ([...WEAPON_IDS, ...ATTACHMENT_IDS] as string[]).includes(id) ? getPart(id as never).name : id;
  }
  rank() { const i = rankAt(this.save.career); return { name: RANKS[i]![1], index: i, next: RANKS[i + 1]?.[0] ?? null }; }
  commit(sure = false) { if (!wasDeleted(this.who)) writeSave(this.save, this.who, sure); }
  become(id: string) {
    if (this.state !== 'menu' || wasDeleted(id)) return false; if (id === this.who) { sit(id); playedLast(id); return true; } this.commit(); const was = [this.who, this.save] as const;
    const wear = (who: string, save: SaveData) => { this.who = who; this.save = save; this.gunner.group = 'all'; this.applySettings(); this.showcase(); };
    try { wear(id, loadSave(id)); sit(id); playedLast(id); return true; }
    catch (e) { // Same as a start that fails: main.ts tries again, then sets the save aside, if this tab can remember whose it was.
      console.error(e); [this.who, this.save] = was; if (get(saveKey(id)) && sit(id) && tab.set('gun-game-bad-save', '0')) location.reload(); else wear(...was); return false;
    }
  }
  /** The same player got further in another tab, and this one has nothing new: go on from there. */
  private catchUp() { if (wasDeleted(this.who) || !outdated(this.save, this.who)) return false; this.save = loadSave(this.who); this.applySettings(); return true; }
  /** Another tab may have changed something. In a round it waits until he is back in the menu. */
  private heard(key: string | null) {
    const smith = this.state === 'gunsmith' && this.smithFrom !== 'paused'; if (!smith && this.state !== 'menu' && this.state !== 'results') return;
    if (wasDeleted(this.who)) { if (smith) this.closeGunsmith(); else if (this.state === 'menu') this.evict(); return; }
    if (this.catchUp()) { if (smith) this.smith.open(this.build); else this.ui.players(false); } else if (key === REGISTRY || key === null) this.ui.players(false);
  }
  /** Deleted from another tab. Somebody else has the menu now, and nobody plays on in their save without being asked. */
  private evict() { this.become(seated()); this.ui.players(true); }
  resetSave() { const s = freshSave(); s.settings = { ...this.save.settings, unlockAll: false }; Object.assign(this.save, s); delete this.save.lastLevel; delete this.save.ruined; this.syncBuilds(); this.equip(this.save.builds[0]!.id); this.commit(true); }
  applySettings() {
    const s = this.save.settings; this.audio.setVolume(s.master, s.music); if (s.quality !== 'auto') this.tierCap = null; this.applyQuality(); this.syncBuilds();
    if (this.right && !this.save.builds.includes(this.build)) this.equipBuild(this.save.builds.find((b) => b.id === this.save.equipped)!); // "unlock everything" was switched off
    if (this.state === 'menu' && this.world && this.builtFestive !== s.festive) this.showcase();
    this.commit();
  }
  private applyQuality() {
    const s = this.save.settings, q = s.quality === 'auto' ? this.tierCap ?? Engine.detect() : s.quality; if (q === this.engine.quality && this.started) return;
    this.started = true; this.engine.setQuality(q); this.fx.setQuality(q); if (this.world) { this.world.maxDebris = MAX_DEBRIS[q]; if (this.fight) { this.fight.cap = this.world.crowd = BOTS[q][0]; this.world.mech.tokens.shoot = BOTS[q][1]; } this.warm(); if (this.warming && this.state === 'playing') { this.ui.setState('loading'); this.ui.setLoading(0.8, 'TURNING DOWN THE FANCY BITS'); this.onWarm = () => { if (this.state === 'playing') this.ui.setState('playing'); }; } }
  }
  private started = false;
  /** Every gun owned gets a factory-stock entry in the armoury. Builds that need parts you do not have wait on the shelf until you do. */
  private syncBuilds() {
    const stock = (id: string) => `stock:${id}`;
    // Broken entries go first, so a damaged save still gets its factory guns back below.
    const ok = (n?: GunNode): boolean => { if (!n) return false; try { getPart(n.part); } catch { return false; } return Object.values(n.kids ?? {}).every(ok); };
    const all = [...this.save.builds, ...(this.save.shelved ?? [])].filter((b) => b && typeof b.id === 'string' && ok(b.tree) && !!getPart(b.tree.part).weapon), usable = (b: GunBuild) => (b.custom ? !shortfall(this.save, b.tree).size : ownedOf(this.save, b.id.slice(6) as WeaponId) > 0);
    this.save.builds = all.filter(usable); const shelf = all.filter((b) => b.custom && !usable(b)); if (shelf.length) this.save.shelved = shelf; else delete this.save.shelved;
    for (const id of WEAPON_IDS) if (ownedOf(this.save, id) && !this.save.builds.some((b) => b.id === stock(id))) this.save.builds.push({ id: stock(id), name: getPart(id).name, tree: FACTORY[id] ?? { part: id }, finish: 'stock', stance: 'auto' });
    const order = (b: GunBuild) => (b.custom ? 1000 : WEAPON_IDS.indexOf(b.id.slice(6) as never)); this.save.builds.sort((a, b) => order(a) - order(b));
    if (!this.save.builds.some((b) => b.id === this.save.equipped)) this.save.equipped = this.save.builds[0]!.id;
  }
  /** How a build ends up in his hands: the way he asked for, if it can be done and he has two of everything it takes. */
  private holdOf(b: GunBuild): StanceId { const size = getPart(b.tree.part).size ?? 'longarm', ok = this.vm.stancesFor({ size }, !shortfall(this.save, b.tree, 2).size), book = byTheBook(size); return b.stance !== 'auto' && ok.includes(b.stance) ? b.stance : ok.includes(book) ? book : ok[0]!; }
  showOff(b: GunBuild) { return showOff(b.tree, b.finish, this.holdOf(b), getPart); } holdName(b: GunBuild) { return this.vm.stanceName(this.holdOf(b)); }
  /** Freeze the run while the rack is open: picking a gun should not cost seconds. */
  chooseGun(open: boolean) {
    if (this.state !== 'playing' || open === this.choosing) return; this.choosing = open; this.input.queue.length = 0; this.desktop.reset(); this.input.lookX = this.input.lookY = 0;
    if (open) { this.gunner.stopLoops(); this.world?.hush(); this.desktop.unlock(); } else this.desktop.lock();
  }
  private choosing = false;
  equip(id: string) { const b = this.save.builds.find((x) => x.id === id); if (b) { const r = this.save.recent ?? this.save.builds.map((x) => x.id); this.save.recent = [id, ...(id === this.save.equipped ? [] : [this.save.equipped]), ...r.filter((x) => x !== id && x !== this.save.equipped)]; this.save.equipped = id; this.equipBuild(b); this.commit(); } }
  /** Built guns are kept for a while, newest last. */
  private gun(b: GunBuild, hand: 'R' | 'L'): BuiltGun {
    const key = `${hand}|${b.id}|${b.finish}|${JSON.stringify(b.tree)}`; let g = this.guns.get(key); if (g) this.guns.delete(key); else g = buildGun(b); this.guns.set(key, g); g.build = b; return g;
  }
  private trimGuns() { for (const [k, g] of this.guns) { if (this.guns.size <= GUN_CACHE) return; if (g !== this.right && g !== this.left) { this.guns.delete(k); g.dispose(); } } }
  private equipBuild(b: GunBuild) {
    this.build = b; this.right = this.gun(b, 'R'); const st = this.holdOf(b); this.show = this.showOff(b);
    this.left = AKIMBO.has(st) ? this.gun(b, 'L') : null; this.vm.equip(this.right, this.left, st); this.gunner.setGuns(this.right, this.left); this.weigh(); this.trimGuns();
  }
  private weigh() { this.load = heft((this.right?.kg ?? 0) + (this.left?.kg ?? 0)); }
  /** One in each hand takes two of every part. */
  private pair() { return !shortfall(this.save, this.build.tree, 2).size; }
  stancesForEquipped() { return this.vm.stancesFor(this.right!, this.pair()).map((id) => ({ id, name: this.vm.stanceName(id) })); }
  setStance(s: StanceId) {
    if (!this.right || !this.vm.stancesFor(this.right, this.pair()).includes(s)) return; this.build.stance = s; this.show = this.showOff(this.build); this.vm.cancel();
    this.left = AKIMBO.has(s) ? this.left ?? this.gun(this.build, 'L') : null; this.vm.setStance(s, this.left); this.gunner.setGuns(this.right, this.left); this.weigh(); this.trimGuns(); this.commit();
  }
  play(id: LevelId, mode: GameMode, act: Act = 1, over = false) {
    act = actOf(id, act); const inv = this.robots(id, act); if (inv ? mode === 'rampage' : mode === 'invasion') mode = inv ? 'invasion' : 'rampage';
    this.mode = mode; this.act = act; if (!this.world || !this.fresh || this.level?.id !== id || this.builtAct !== act || this.builtFestive !== this.save.settings.festive) this.loadLevel(id, act); this.fresh = false; this.owed = this.bow = 0; this.save.lastLevel = id; this.save.lastAct = act; if (over && mode === 'invasion') this.forget(id, act); const from = this.checkAt(id, mode, act); this.sharp = this.soft = 0; this.enlist(inv, from); this.bar = recordOf(this.save, id, act)?.best ?? 0; this.comboRoom = COMBO_BURST; this.bonusAt.clear(); this.score = this.combo = this.comboT = this.topCombo = this.shots = this.kills = 0; this.score = this.carried = from?.score ?? 0; this.gunner.beats.load(from?.tally); this.uncounted = !!from && !from.tally; this.gongs = []; this.settled = false; this.threeAt = null; this.hinted = false; this.clean = true; this.biggest = null; this.runNews = []; this.endT = -1; this.timeLeft = mode === 'rampage' ? clockOf(id, act) : null; this.slow.t = 0; this.lastTick = 0;
    this.worn.clear(); this.fired = null; this.poseCash = this.poseBase = this.poseRest = 0; this.audio.setBoss(false); this.gunner.refill(); this.equipBuild(this.build); this.setState('playing'); this.desktop.lock(); this.prebuild();
    const hello = () => this.ui.announce(this.level!.name, from ? words(act).again : mode === 'rampage' ? `Wreck everything. ${Math.ceil(this.timeLeft!)} seconds.` : inv && !inv.calm ? inv.hello ?? (mode === 'free' ? words(act).helloFree : words(act).hello) : inv ? (act === 3 && inv.hello) || 'Wreck everything. Take your time.' : 'No clock. No rules.', 'star');
    if (this.warming) { this.ui.setState('loading'); this.ui.setLoading(0.8, 'LOADING AMMO'); this.onWarm = () => { if (this.state === 'playing') { this.ui.setState('playing'); hello(); } }; } else hello();
  }
  /** Who turns up here, if anybody. */
  private robots(id: LevelId, act: Act): InvasionDef | null { return act === 3 ? OUTBREAKS[id] ?? null : LEVELS.find((x) => x.id === id)?.invasion ?? (act === 2 ? INVASIONS[id] ?? null : null); }
  /** Acts two and three keep one checkpoint each. */ private checks(act: Act) { return act === 3 ? this.save.outbreak : this.save.invasion; }
  /** Only a run that can be lost has checkpoints. */
  private checkAt(id: LevelId, mode: GameMode, act: Act) { const c = this.checks(act).check; return c?.level === id && mode !== 'free' && this.robots(id, act)?.waves[c.wave]?.checkpoint ? c : null; }
  checkpoint(id: LevelId, mode: GameMode, act: Act = 2) { return !!this.checkAt(id, mode, actOf(id, act)); }
  /** 'free' has no clock and no death, so nothing to be proud of. */
  private medals() { return this.level && this.mode !== 'free' ? medalsFor(this.act, this.level.id, !!this.save.invasion.seen) : []; }
  private gongPay() { return medalPay(this.act, RUNG[this.level!.id]); }
  private standing(over: boolean) { return { stars: this.stars(), cleared: !!this.fight?.cleared, timeLeft: this.threeAt ?? this.timeLeft, over }; }
  medalLines(): MedalLine[] {
    const all = this.medals(); if (!all.length) return []; const has = recordOf(this.save, this.level!.id, this.act)?.medals ?? [], tally = this.gunner.beats.save(), run = this.standing(this.state === 'results'), pay = this.gongPay(), out = this.uncounted;
    return all.map((m) => { const v = judge(m, tally, run), k = m.key; return { key: k, text: m.text, now: out ? 'needs a start from wave one' : v.now, state: this.gongs.includes(k) ? 'new' : has.includes(k) ? 'won' : out || v.lost ? 'lost' : 'open', pay }; });
  }
  /** Hand out what he has earned. Each once, for ever, in cash: a best score has to stay comparable. */
  private decorate() {
    if (this.uncounted) return; const r = this.record(), tally = this.gunner.beats.save(), run = this.standing(true);
    for (const m of this.medals()) if (!r.medals?.includes(m.key) && judge(m, tally, run).won) { (r.medals ??= []).push(m.key); this.gongs.push(m.key); this.award(this.gongPay(), false); }
  }
  private forget(id: LevelId, act: Act) { const s = this.checks(act); if (s.check?.level === id) s.check = undefined; }
  private enlist(inv: InvasionDef | null, from: Checkpoint | null) {
    this.fight = this.health = null; this.died = false; this.fightHud.boss = null; this.fightHud.threatN = 0; if (!inv) return; const w = this.world!, [cap] = BOTS[this.engine.quality], ui = () => this.ui, say = words(this.act), keep = this.checks(this.act);
    this.health = new Health(this.mode === 'free', {
      hurt: (n) => { this.fight?.stir(); this.clean = false; this.gunner.beats.hurt += n; ui().hurt(n); this.audio.play('player_hurt', { gain: clamp(0.4 + n / 40, 0.4, 1) }); this.player!.trauma = Math.min(1.3, this.player!.trauma + 0.18 + n * 0.018); this.player!.recoilPitch.kick(-clamp(n * 0.03, 0.1, 1)); },
      dead: () => { const own = w.stoodIn; this.died = true; this.endT = 2.6; this.slow = { t: 2.6, k: 0.22 }; this.gunner.stopLoops(); ui().announce(say.dead, own ? 'Stood in it.' : say.deadSub, 'end'); this.audio.play('scrapped'); },
      beat: (k) => this.audio.play('heartbeat', { gain: 0.5 + k * 0.5 }),
    });
    this.fight = new Invasion(w, inv, { cap, indoor: this.level!.space === 'indoor', ...(this.act === 3 ? { how: 'sprout' as const } : {}), ...(from ? { from } : {}), hooks: {
      alarm: () => { keep.seen = true; this.commit(); this.audio.music(this.tune(), this.level!.id); this.audio.play(say.alarm); if (inv.cry) w.after(2.1, () => ui().announce(inv.cry![0], inv.cry![1], 'warn')); },
      wave: (n, x) => { this.clean = true; ui().announce(x.boss ? `WARNING: ${x.title}` : `WAVE ${n + 1}: ${x.title}`, x.sub, x.boss ? 'warn' : 'star'); this.audio.play(x.boss ? say.alarm : say.wave, { gain: x.boss || say.wave === 'airhorn' ? 0.5 : 0.9 }); this.commit(); },
      cleared: (n) => { const v = this.pay(WAVE_BONUS * (n + 1), true), u = this.untouched(n); this.award(v + u); const at = this.mode === 'invasion' && !!inv.waves[n + 1]?.checkpoint; if (at) { keep.check = { level: this.level!.id, wave: n + 1, score: this.score, kills: this.fight!.kills, tally: this.gunner.beats.save() }; this.commit(); } ui().announce(at ? 'CHECKPOINT' : 'WAVE CLEARED', `+$${v.toLocaleString('en-US')}. ${u ? `Untouched: +$${u.toLocaleString('en-US')}. ` : ''}${at ? 'Lose from here and you start from here.' : u ? '' : 'Breathe.'}`.trim(), 'star'); this.audio.play('ui_fanfare', { gain: 0.7 }); },
      won: () => { if (this.died) return; const v = this.pay(WIN_BONUS, true), u = this.untouched(inv.waves.length - 1); this.award(v); if (u) { this.award(u); ui().pop(this.engine.w / 2, this.engine.h / 2, `UNTOUCHED +$${u.toLocaleString('en-US')}`, 2); } /* a row in the list: no banner over a falling boss */ const r = this.record(); Object.assign(r, { stars: 3, best: Math.max(r.best, this.score), bestPct: 1, cleared: true }); this.decorate(); if (this.mode === 'invasion') this.forget(this.level!.id, this.act); this.commit(); /* it counts even if he quits during the fireworks */ const boss = !!inv.waves.at(-1)!.boss; this.endT = inv.coda ?? (boss ? 7.5 : 5); /* a boss takes four seconds to fall over and no banner may cover it, then it rains */ this.slow = { t: 1.2, k: 0.3 }; w.after(boss ? 3.9 : 0.01, () => { ui().announce(say.won, `${say.wonSub} +$${v.toLocaleString('en-US')}`, 'star'); this.audio.play('ui_fanfare'); }); },
    } });
  }
  private died = false;
  private untouched(n: number) { return this.clean ? this.pay(WAVE_BONUS * UNTOUCHED * (n + 1), true) : 0; }
  /** The next gun either way in the rack is the likeliest first swap; build it while the shaders compile anyway. */
  private prebuild() { const l = this.save.builds, i = l.indexOf(this.build), n = l.length; if (n > 1) for (const k of new Set([(i + 1) % n, (i + n - 1) % n])) this.gun(l[k]!, 'R'); this.trimGuns(); }
  private onWarm: (() => void) | null = null;
  private warm() {
    const n = ++this.warming, w = this.world!, kit = probes(); w.scene.add(kit); const vm = probes(); this.engine.vmScene.add(vm);
    const job = this.engine.warm(w.scene); kit.removeFromParent(); vm.removeFromParent();
    void job.catch((e) => console.warn('warm-up', e)).then(() => { if (n !== this.warming) return; this.warming = 0; const f = this.onWarm; this.onWarm = null; f?.(); });
  }
  private loadLevel(id: LevelId, act: Act = 1) {
    this.unload(); const l = (this.level = LEVELS.find((x) => x.id === id) ?? LEVELS[0]!), inv = this.robots(l.id, act), indoor = l.space === 'indoor', sky = act === 3 && inv ? { ...l.sky, ...overgrownSky(l.sky, indoor), ...inv.sky } : act === 2 && inv && !l.invasion ? { ...l.sky, ...wrongSky(l.sky, indoor), ...inv.sky } : l.sky; this.builtAct = act; this.builtFestive = this.save.settings.festive;
    const w = (this.world = new World(this.fx, this.audio, {
      kill: (p, h) => this.onKill(p, h), weed: (build) => { if (this.state === 'playing') credit(this.save, build ?? this.build.id); }, armor: () => this.ui.hit('armor'), shake: (a) => { if (this.player && this.state === 'playing') this.player.trauma = Math.min(1.6, this.player.trauma + a * 0.75); },
      slowmo: (t, k) => { if (this.slow.t <= 0) this.slow = { t, k }; }, bonus: (p, label, v, quiet) => this.onBonus(p, label, v, false, quiet),
      encore: (s) => { if (this.state !== 'playing') return; this.bow = WINDOW; s = Math.min(s, this.time - this.owedAt); /* two at once are one while, and so is one with something else falling over in between: onKill */ this.owed += s + Math.min(s, PACE) * RELOAD; this.owedAt = this.time; if (s && this.combo) this.comboT = 1; },
      launch: (k, p, v, s) => this.proj?.add(k, p, v, s),
      hurt: (n, from, knock) => { const p = this.player, h = this.health; if (this.state !== 'playing' || !p || !h || this.endT >= 0) return false; h.guard = carries(this.build.tree, 'apple_pie') ? PIE : 1; if (!h.hurt(n, from)) return false; if (knock) { const x = p.pos.x - from.x, z = p.pos.z - from.z, q = Math.hypot(x, z) || 1; p.nudge((x / q) * knock, (z / q) * knock); } return true; },
      part: (p, z, at) => this.onPart(p, z, at), weak: (p, z, k) => this.onWeak(p, z, k), gone: (p) => this.fight?.gone(p), shove: (x, z, to) => { const p = this.player; if (to) p?.put(to); p?.nudge(x, z); }, sky: (d, s) => this.sky?.shift(d, s),
    })); w.bounds = l.bounds; w.climb = l.climb; w.fuse = l.fuse; w.act = act;
    w.scene.add(this.fxHost); this.engine.applySky(w.scene, sky, indoor); this.sky = new SkyShift(w.scene, sky); this.audio.setSpace(l.space); l.build(w); if (act !== 1 && inv) inv.extras?.(w); if (this.builtFestive) festoon(w, l); if (act === 3) w.spores.soil.set(inv?.soil ?? (indoor ? 0xa89c8a : 0x6b4b31)); w.settle();
    this.player = new Player(w, l); w.playerPos.copy(this.player.pos); this.proj = new Projectiles(w, (k) => { this.mark(k); }, this.gunner.beats, () => this.build.id);
    this.player.onStep = () => this.audio.play('footstep', { gain: 0.25 }); this.player.onLand = () => this.audio.play('land', { gain: 0.4 });
    w.maxDebris = MAX_DEBRIS[this.engine.quality]; w.crowd = BOTS[this.engine.quality][0]; this.fresh = true;
    const plan = act === 2 && inv ? wits(id) : null; if (plan) w.mech.squad = new Squad(w, plan);
    if (inv) w.arm(new Set<PropId>(inv.waves.flatMap((x) => x.groups.map((g) => g.bot))), BOTS[this.engine.quality][1]); this.warm();
  }
  private unload() { this.gunner.leave(); this.fight = this.health = this.sky = null; this.proj?.clear(); this.fx.clear(); this.fxHost.removeFromParent(); this.world?.dispose(); this.world = null; this.player = null; this.proj = null; }
  /** Menu background: slow orbit around a level. */
  private showcase() { const { lastLevel: l, lastAct: a = 1 } = this.save, ok = !!l && isOpen(this.save, l, a); this.loadLevel(ok ? l : LEVEL_IDS[0], ok ? actOf(l, a) : 1); }
  pause() { if (this.state === 'playing') this.setState('paused'); }
  resume() { if (this.state === 'paused') { this.setState('playing'); this.desktop.lock(); } }
  restart(over = false) { if (wasDeleted(this.who)) { this.toMenu(); return; } this.walkOff(); if (this.level) this.play(this.level.id, this.mode, this.act, over); }
  toMenu() { this.walkOff(); this.commit(); this.catchUp(); this.setState('menu'); if (wasDeleted(this.who)) this.evict(); else this.showcase(); }
  /** What good aim adds to what this run earned. Once a run. */
  private tip() {
    if (this.settled) return 0; this.settled = true; const a = accuracyOf(this.gunner.beats) ?? 0, v = Math.round((this.score - this.carried) * (AIM_BONUS.find(([n]) => a >= n)?.[1] ?? 0)); if (v) this.award(v, false); return v;
  }
  /** Gone before the fireworks were over: won is won, so that is paid as well. */
  private walkOff() { if (this.world && this.fight?.cleared) this.tip(); }
  private record() { return (sectionOf(this.save, this.act).levels[this.level!.id] ??= { stars: 0, best: 0, bestPct: 0 }); }
  finish() {
    if (!this.world || !this.level) return; const f = this.fight, early = this.early, pct = early ? this.razed() : this.pct(), stars = this.stars(), r = this.record(), best = this.score > this.bar; if (f?.cleared) r.cleared = true;
    r.stars = Math.max(r.stars, stars); r.best = Math.max(r.best, this.score); r.bestPct = Math.max(r.bestPct, pct); const accuracy = accuracyOf(this.gunner.beats) ?? undefined, aimBonus = this.tip(); this.decorate(); this.save.biggestCombo = Math.max(this.save.biggestCombo, this.topCombo); this.commit(); this.world.truce();
    this.state = 'results'; /* the medals are to say how it went, not how it is going */ this.setState('results', { level: this.level.id, act: this.act, ...(f && !early ? { fight: { killed: f.kills, waves: f.hudWaves, beaten: f.beaten, cleared: f.cleared, died: this.died } } : {}), mode: this.mode, score: this.score, pct, stars, best, destroyed: this.kills, shots: this.shots, topCombo: this.topCombo, biggest: this.biggest, accuracy, aimBonus, showOff: { cash: this.poseCash, extra: this.poseBase ? this.poseCash / this.poseBase : 0 }, medals: this.medalLines(), news: this.runNews.filter((n) => n.type === 'level' || (!ownedOf(this.save, n.id as WeaponId) && PRICES[n.id as WeaponId] <= this.save.cash)) });
  }
  openGunsmith(id?: string) { this.smithFrom = this.state === 'playing' ? 'paused' : this.state; this.world?.hush(); this.setState('gunsmith'); this.smith.open(this.save.builds.find((b) => b.id === id) ?? this.build); }
  closeGunsmith() {
    this.smith.close(); this.commit(); this.equipBuild(this.save.builds.find((b) => b.id === this.save.equipped) ?? this.save.builds[0]!);
    if (this.smithFrom === 'paused') { this.state = 'paused'; this.setState('playing'); this.desktop.lock(); return; } this.catchUp(); this.setState('menu'); if (wasDeleted(this.who)) this.evict();
  }

  // ── rules ──
  private get early() { const f = this.fight; return !!f && (f.calm || f.eve); }
  /** Leaving before the aliens come is worth a star, not the campaign. */
  private stars() { const n = this.early ? this.razed() : this.pct(); return Math.min(this.early ? 1 : 3, STARS.filter((s) => n >= s).length); }
  private pct() { return this.fight ? this.fight.pct : this.razed(); }
  /** How much of the place is gone, robots or no robots. */
  private razed() { return this.world?.total ? this.world.destroyed / this.world.total : 0; }
  // ── showing off ──  What things pay when they break pays more out of a silly gun. Waves, medals, aim and the clock do not.
  /** What is in his hands now. */ private show!: ShowOff; /** The one the screen knows about. */ private shown: ShowOff | null = null; /** By build: how silly it was when it last fired, and when. */ private worn = new Map<string, { x: number; t: number }>(); private fired: { x: number; t: number } | null = null;
  /** Paid for it in this run, for how much damage, and the cents still owed: teacups are $1 each. */ private poseCash = 0; private poseBase = 0; private poseRest = 0;
  /** The share on top for this hit. It goes by the gun that did it, as it was then: nothing he picks up, paints or turns over afterwards counts. */
  private pose(h?: HitInfo) {
    if (h?.foe) return 0; const w = h?.build ? this.worn.get(h.build) : undefined, last = this.fired ?? { x: this.show.extra }; if (w) return w.x; if (!h || h.source === 'bullet') return last.x;
    let x = Infinity; for (const a of this.worn.values()) if (this.time - a.t < BLAME) x = Math.min(x, a.x); return x < Infinity ? x : last.x;
  }
  /** Pay for something broken. `x` on top is cash and nothing else. */
  private earn(v: number, x: number) { const c = v * x + this.poseRest, e = Math.floor(c + 1e-9); this.poseRest = c - e; this.poseBase += v; this.poseCash += e; this.award(v, true, e); }
  /** Money. Without `score` it is a settling up afterwards: no part of the run, and nobody shouts about it. `extra` is only for spending. */
  private award(v: number, score = true, extra = 0) {
    const s = this.save, had = s.cash; if (score) this.score += v; s.career += v; s.cash += v + extra; if (s.settings.unlockAll) return;
    const id = this.level!.id, act = this.act, pct = this.pct(), beat = id === 'mars' ? !!this.fight?.cleared : pct >= STARS[starsToBeat(id, act) - 1]!;
    const news: News[] = openLevels(s, beat && act === 1 ? id : undefined).map((x) => ({ id: x, type: 'level' })); if (beat) news.push(...openInvasion(s, { id, act }).map((x): News => ({ id: x, type: 'level', act: 2 })), ...openOutbreak(s, { id, act }).map((x): News => ({ id: x, type: 'level', act: 3 })));
    // A gun he can now pay for is for the results. Nobody wants a catalogue in the middle of it.
    for (const id of forSale(s)) if (PRICES[id] > had && PRICES[id] <= s.cash && !this.runNews.some((n) => n.id === id)) news.push({ id, type: 'weapon' });
    if (!news.length) return; this.runNews.push(...news); this.commit(); if (!score) return; const now = news.filter((n) => n.type === 'level'); /* shopping can wait: the results mention the guns */ if (!now.length) return; for (const n of now) this.ui.news(n); this.audio.play('ui_unlock', { gain: 0.8 });
  }
  private onKill(p: PropImpl, h: HitInfo) {
    if (this.state !== 'playing' || h.damage >= 1e9 && h.source === 'impact' || h.foe && (!p.bot || h.source === 'script')) return; // robots pay for their own mess, and nobody pays for a robot that blew itself up
    if (p.def.festive) { this.treat(p, h); return; } this.owedAt = this.time; const T = this.gunner.beats, style = !!h.weak || !!h.air, stuck = !style && !!this.fight && !this.early && this.combo >= PLAIN; if (h.weak) T.soft++; if (h.air) T.air++; if (stuck && !this.hinted) { this.hinted = true; this.ui.announce('AIM FOR x4', undefined, 'style'); }
    if (!stuck && (this.comboRoom >= 1 || !this.combo)) { this.combo++; this.comboRoom = Math.max(0, this.comboRoom - 1); } this.comboT = 1; this.topCombo = Math.max(this.topCombo, this.combo); T.combo = Math.max(T.combo, this.combo); this.kills++; credit(this.save, h.build ?? this.build.id);
    const mult = Math.min(5, 1 + Math.floor(this.combo / 5)), v = this.pay(p.def.value + (mult - 1) * Math.min(p.def.value, COMBO_CAP), !!p.bot), x = this.pose(h); this.earn(v, x); if (!this.biggest || p.def.value > this.biggest.value) this.biggest = { name: p.def.name, value: p.def.value };
    if (this.combo % 5 === 0 && this.combo !== this.lastChime) { this.lastChime = this.combo; this.audio.play('combo_up', { gain: 0.6, pitch: 0.8 + Math.min(1, this.combo / 60) }); } const s = this.screen(p.center); if (s) this.ui.pop(s.x, s.y, `$${v.toLocaleString('en-US')}`, p.def.value >= 1000 ? 3 : p.def.value >= 200 ? 2 : p.def.value >= 40 ? 1 : 0);
    if (h.air) this.onBonus(p.center, 'SKEET', clamp(p.def.value * SKEET, SKEET_MIN, SKEET_MAX), !!p.bot, false, x);
  }
  /** Put holiday stuff where there is none yet. For the tests and dev pages. */ dress(f: Parameters<typeof festoon>[2]) { if (this.world && this.level) festoon(this.world, this.level, f); }
  /** Holiday stuff: the plain price, and nothing that a medal or a multiplier could tell apart from a day in June. */
  private treat(p: PropImpl, h: HitInfo) { if (!(p.def.value > 0)) return; const v = this.pay(p.def.value), s = this.screen(p.center); this.earn(v, this.pose(h)); credit(this.save, h.build ?? this.build.id); if (s) this.ui.pop(s.x, s.y, `$${v.toLocaleString('en-US')}`, p.def.value >= 40 ? 1 : 0); }
  /** Things pay what the place pays. In acts two and three robots, and anything to do with them, pay better. */
  private pay(v: number, bots = false) { const id = this.level!.id; return Math.max(1, Math.round(v * (!bots || this.act === 1 ? LEVEL_PAY[id] : this.act === 3 ? OUTBREAK_PAY(id) : INVASION_PAY(id)))); }
  private lastChime = 0;
  /** Seconds the clock waits for him: what it took to shoot at something that had been paid for. */ private owed = 0; private owedAt = 0; /** How long the last thing standing may still have an audience. */ private bow = 0;
  /** What the shot now being fired did to a soft spot: nothing, hit it, finished it off. */ private soft = 0; /** Soft kills in a row, and when the last one was. */ private sharp = 0; private sharpAt = -9;
  private onWeak(p: PropImpl, z: PartZone, kill: boolean) {
    if (this.state !== 'playing') return; this.soft = Math.max(this.soft, kill ? 2 : 1); if (!kill) return;
    this.sharp = this.time - this.sharpAt < SHARP_TIME ? Math.min(SHARP_MAX, this.sharp + 1) : 1; this.sharpAt = this.time; const grown = isFungus(p.def.id); this.world!.fx.burst(p.center, grown ? 'spores' : 'sparks', 22, 1.4); this.onBonus(p.center, this.sharp > 1 ? `${z.weak} x${this.sharp}` : z.weak!, (grown ? p.def.value : Math.min(p.def.value, SHARP_CAP)) * Math.min(SHARP * 3, SHARP * (0.75 + this.sharp * 0.25)), true);
  }
  /** The mark on the crosshair. True when it was a soft spot and that has its own noise. */
  private mark(kill: boolean) { const s = this.soft; this.soft = 0; this.ui.hit(s === 2 ? 'weakkill' : kill ? 'kill' : s ? 'weak' : 'hit'); if (s) this.audio.play(s === 2 ? 'weak_kill' : 'weak_hit', { gain: s === 2 ? 0.75 : 0.5, pitch: s === 2 ? Math.min(1.6, 0.94 + this.sharp * 0.06) : 1 }); return s > 0; }
  /** Something came off a robot. */
  private onPart(p: PropImpl, z: PartZone, at = p.center) { if (this.state !== 'playing') return; this.ui.hit('kill'); if (z.value) this.onBonus(at, z.label ?? 'PART OFF', z.value, !!p.bot); }
  /** Trick bonus. Nine pellets in one bullseye are one bullseye. */
  private onBonus(p: THREE.Vector3, label: string, v: number, bots = false, quiet = false, x = this.pose()) {
    if (this.state !== 'playing' || !(v > 0)) return; let b = this.bonusAt.get(label); if (!b) this.bonusAt.set(label, (b = { paid: -9, shown: -9 })); if (this.time - b.paid < 0.35) return; b.paid = this.time; v = this.pay(v, bots); this.earn(v, x); if (quiet) return;
    if (this.time - this.bonusAny < 0.12 || this.time - b.shown < 0.7) return; this.bonusAny = b.shown = this.time; const s = this.screen(p); if (s) this.ui.pop(s.x, s.y, `${label} +$${v}`, 2);
  }
  private screen(p: THREE.Vector3) { const v = p.clone().project(this.engine.camera); return v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 ? null : { x: ((v.x + 1) / 2) * this.engine.w, y: ((1 - v.y) / 2) * this.engine.h }; }
  private press(a: InputAction) {
    if (this.died && a !== 'pause') return;
    if (typeof a === 'object') { const b = this.save.builds[a.slot]; if (b && b !== this.build) this.equip(b.id); return; }
    const n = this.save.builds.length, i = this.save.builds.indexOf(this.build);
    if (a === 'reload') this.gunner.reload(); else if (a === 'next' || a === 'prev') { if (n > 1) this.equip(this.save.builds[(i + (a === 'next' ? 1 : n - 1)) % n]!.id); } else if (a === 'guns') { if (n > 1) this.ui.rack(); } else if (a === 'last') { const id = this.save.recent?.find((x) => x !== this.save.equipped && this.save.builds.some((b) => b.id === x)); if (id) this.equip(id); } else if (a === 'pause') this.pause(); else if (a === 'gunsmith') this.openGunsmith();
    else if (a === 'stance') { const l = this.stancesForEquipped(), k = l.findIndex((x) => x.id === this.vm.stance), s = l[(k + 1) % l.length]!; if (l.length > 1) { this.setStance(s.id); this.ui.announce(this.show.grip ? `${s.name}, ${percent(this.show.grip)} CASH` : s.name, undefined, 'style'); } }
    else if (a === 'flourish') { if (!this.vm.busy && !this.gunner.reloading) this.ui.announce(this.vm.flourish(), undefined, 'style'); } else if (a === 'firegroup') this.ui.announce({ all: 'ALL GUNS', main: 'MAIN GUN ONLY', mounted: 'MOUNTED GUNS ONLY' }[this.gunner.cycleGroup()], undefined, 'style');
  }
  /** Which bit of it to lean towards: the middle, or its open soft spot once he is aiming nearer to that. The thumb still has to go and find it. */
  private focus(p: PropImpl, from: THREE.Vector3, f: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 | null { if (p.def.aim) return p.def.aim(p, from, f, out) ? out : null; out.copy(p.center); let k = _u.copy(out).sub(from).normalize().dot(f); for (const z of p.zones) if (z.def.weak && z.alive && !z.shut && z.cols[0]) { const t = z.cols[0].col.translation(), q = _u.set(t.x, t.y, t.z).sub(from).normalize().dot(f); if (q > k) { k = q; out.set(t.x, t.y, t.z); } } return out; }
  /** Nearest visible target to the crosshair within a cone. `a` is degrees off, less the target's own apparent size. */
  private assist(maxDeg: number): { d: THREE.Vector3; a: number; far: number; p: PropImpl } | null {
    const w = this.world!, cam = this.engine.camera, f = cam.getWorldDirection(_f), top: { p: PropImpl; a: number }[] = [];
    for (const p of w.props.values()) {
      if (!p.alive || !worth(p.def) || (p.paid && w.time - (p.state.hit ?? 0) > WINDOW)) continue; /* what has been paid for only while it is being played */ if (!this.focus(p, cam.position, f, _t)) continue; _t.sub(cam.position); const dist = _t.length(); if (dist > 60 || dist < 0.05) continue;
      const a = Math.acos(clamp(f.dot(_t) / dist, -1, 1)) * 57.3 - (p.def.aim ? BALL : Math.min(3, (p.size.length() * 14) / dist)) - (p.bot && !(p.bot.d.still && p.state.open) ? 2.5 : 0) + (p.def.festive || p.def.extra ? GLITTER : 0); if (a >= maxDeg) continue; // robots before crockery and empty pods, and what counts before what merely glitters
      let k = top.length; while (k > 0 && top[k - 1]!.a > a) k--; if (k < 3) { top.splice(k, 0, { p, a }); top.length = Math.min(3, top.length); }
    }
    for (const c of top) { const d = this.focus(c.p, cam.position, f, new THREE.Vector3())!.sub(cam.position).normalize(), h = w.raycast(cam.position, d, 60); if (h?.surf.kind === 'prop' && h.surf.prop === c.p) return { d, a: c.a, far: h.dist, p: c.p }; }
    return null;
  }

  // ── loop ──
  private frame(now: number) { if (this.warming || this.lostT) { this.last = now; this.input.lookX = this.input.lookY = 0; return; } const dt = Math.min(0.05, Math.max(0.0001, (now - this.last) / 1000)); this.engine.adapt((now - this.last) / 1000); this.last = now; this.step(dt, true); }
  /** Advance the whole game. Exposed for tests. */
  step(real: number, draw = true) {
    this.time += real; const e = this.engine;
    if (this.state === 'gunsmith') { this.smith.update(real, this.time); if (draw) e.render(this.smith.scene, this.smith.camera, false, real); return; }
    const w = this.world, p = this.player; if (!w || !p) return;
    if (this.state === 'playing') { if (!this.choosing) this.playStep(real, w, p); }
    else if (this.state === 'menu') { this.menuT += real; const b = this.level!.bounds, c = this.level!.spawn, a = c.yaw + Math.sin(this.menuT * 0.12) * 0.5; e.zoom = 1; e.applyFov(); e.camera.position.set(clamp(c.p[0] + Math.sin(this.menuT * 0.09) * 1.5, b.min[0] + 0.5, b.max[0] - 0.5), c.p[1] + 1.7 + Math.sin(this.menuT * 0.2) * 0.15, c.p[2]); e.camera.rotation.set(-0.04, a, 0, 'YXZ'); e.camera.updateMatrixWorld(); e.follow(e.camera.position, a); w.update(real); this.fx.update(real, e.camera); }
    else if (this.state === 'results') { w.update(real * 0.6); this.proj?.update(real * 0.6); this.fx.update(real * 0.6, e.camera); }
    e.hideVm = this.vm.aim01 > 0.85 && this.hudState.overlay !== 'none'; if (draw) e.render(w.scene, e.camera, this.state === 'playing' || this.state === 'paused', real);
  }
  private playStep(real: number, w: World, p: Player) {
    const e = this.engine, i = this.input, s = this.save.settings; if (this.slow.t > 0) this.slow.t -= real; const dt = real * (this.slow.t > 0 ? this.slow.k : 1);
    for (const a of i.queue.splice(0)) { this.press(a); if (this.state !== 'playing' || this.choosing) return; }
    if (this.died) { i.fire = i.alt = i.aim = i.sprint = false; i.moveX = i.moveY = i.lookX = i.lookY = 0; }
    // Touch aim: the view drags a little on a target, leans gently toward one nearby, and never fights a thumb that is leaving.
    const help = i.touch && s.aimAssist && !this.died, near = help ? this.assist(6 / this.zoom) : null, k = (s.sens / (1 + (this.zoom - 1) * 0.7)) * (help && this.onTarget ? 0.7 : 1), lx = i.lookX * k, ly = i.lookY * k * (s.invertY ? -1 : 1); i.lookX = i.lookY = 0; p.look(lx, ly);
    if (near) {
      const turning = Math.abs(lx) + Math.abs(ly) > 0.0005; if (turning || i.fire || Math.abs(i.moveX) + Math.abs(i.moveY) > 0.2) {
        const y = Math.atan2(-near.d.x, -near.d.z) - p.yaw, dy = Math.atan2(Math.sin(y), Math.cos(y)), dp = Math.asin(clamp(near.d.y, -1, 1)) - p.pitch, leaving = turning && -lx * dy - ly * dp < 0;
        const a = 1 - Math.exp(-(leaving ? 0.4 : i.fire || turning ? 3.2 : 1.2) * (this.onTarget ? 0.5 : 1) * dt); p.yaw += dy * a; p.pitch += dp * a;
      }
    }
    const g = this.right!, opt = g.optics[0]; const aiming = i.aim && !this.gunner.reloading, want = aiming ? (this.vm.peek ? Math.max(1.6, opt?.zoom ?? 1) : opt?.zoom ?? 1) : 1; this.zoom = damp(this.zoom, want, 16 / this.load.aim, real); e.zoom = this.zoom; e.applyFov();
    p.pace = this.load.pace; this.gunner.heft = 1 + (this.load.kick - 1) * (i.touch ? THUMB : 1); p.update(dt, i, this.vm.aim01, e.camera, s.shake); w.playerPos.copy(p.pos); w.playerYaw = p.yaw; w.playerEye.copy(p.eye); w.playerVel.copy(p.vel); e.follow(p.pos, p.yaw); const cd = e.camera.getWorldDirection(_w); this.audio.setListener(p.eye, cd);
    const cr = w.raycast(p.eye, cd, 80), onT = cr?.surf.kind === 'prop' && (!!cr.surf.prop.bot || worth(cr.surf.prop.def)); this.onTarget = onT; this.gunner.magnet = near && near.a < 2.2 && (!onT || (cr!.surf.kind === 'prop' && cr!.surf.prop.def.extra && !near.p.def.extra) /* the bottle, not the hay behind it */ || (near.p.def.aim && cr!.surf.kind === 'prop' && cr!.surf.prop === near.p)) /* on the tree is not on the ball */ ? near.d : null;
    const wet = altOf(g.weapons.map((mw) => mw.def)) === 'wet', short = g.weapons[0]!.stats.projectile === 'flame' && (onT ? cr!.dist : near?.far ?? 0) > SQUIRT, auto = i.touch && s.autoFire && !this.died && !(wet && i.alt) /* he is laying it out, not lighting it */ && !short && (onT || !!this.gunner.magnet), fire = i.fire || auto;
    this.vm.update({ dt, time: this.time, aim: aiming, sprint: i.sprint && i.moveY > 0.3 && !fire, grounded: p.grounded, firing: fire, speed01: p.speed01, lookDX: lx, lookDY: ly, velY: p.vel.y, aspect: e.w / e.h }); e.vmScene.updateMatrixWorld();
    { const b = this.gunner.beats, f = this.fight; b.rule = !f ? 'all' : f.phase === 'fight' ? 'foes' : 'off'; b.auto = auto && !i.fire; }
    this.gunner.update(dt, fire, i.alt, auto || (i.touch && i.fire), w, p, this.proj!, this.vm.aim01); g.update(dt, this.time); this.left?.update(dt, this.time); this.lasers(w, p); this.proj!.update(dt); w.update(dt); this.sky?.update(dt); this.fx.update(dt, e.camera); if (this.fight) this.war(dt, p, w); if (this.state !== 'playing') return;

    this.comboRoom = Math.min(COMBO_BURST, this.comboRoom + dt * COMBO_RATE);
    if (this.combo) { this.comboT -= dt / COMBO_SECONDS; if (this.comboT <= 0) { this.combo = this.comboT = this.lastChime = 0; } } this.audio.setIntensity(clamp(this.combo / 25 + this.gunner.heat * 0.3));
    if (this.timeLeft !== null && this.threeAt === null && this.stars() > 2) this.threeAt = this.timeLeft;
    this.bow -= dt; const wait = Math.min(this.owed, real); this.owed -= wait;
    if (this.timeLeft !== null && this.endT < 0) { this.timeLeft -= real - wait; const sec = Math.ceil(this.timeLeft); if (sec <= 10 && sec !== this.lastTick && sec > 0) { this.lastTick = sec; this.audio.play('tick', { gain: 0.6, pitch: sec <= 3 ? 1.4 : 1 }); } if (this.timeLeft <= 0) { this.timeLeft = 0; this.endT = 1.6; this.slow = { t: 1.6, k: 0.25 }; this.ui.announce("TIME'S UP", undefined, 'warn'); this.audio.play('airhorn', { gain: 0.6 }); } }
    if (this.endT < 0 && !this.fight && w.total > 0 && w.destroyed >= w.total && this.bow <= 0) { this.endT = 3; this.ui.announce('TOTAL DESTRUCTION', 'Nothing left. Beautiful.', 'star'); this.audio.play('ui_fanfare'); if (this.timeLeft) this.award(Math.round(this.timeLeft) * 25); }
    if (this.endT > 0) { this.endT -= real; if (this.endT <= 0) { this.finish(); return; } }
    const h = this.hudState, merged = g.weapons.map((mw, k2): HudState['ammo'][number] => { const sl = this.gunner.slots.filter((x) => x.i === k2); return { name: mw.def.name, cur: sl.reduce((a, x) => a + x.ammo, 0), max: sl.length * mw.stats.magSize, alt: k2 > 0 && !!mw.def.underslung, altKind: k2 > 0 && mw.def.underslung ? 'boom' : wet && mw.stats.projectile === 'flame' ? 'wet' : undefined }; });
    Object.assign(h, { gunName: this.build.name, stanceName: this.vm.stanceName(this.vm.stance), mode: this.mode, levelName: this.level!.name, ammo: merged, reloading: this.gunner.reloading, fireGroup: this.gunner.group, score: this.score, combo: this.combo, comboT: Math.max(0, this.comboT), timeLeft: this.timeLeft, destruction: this.fight?.calm || this.fight?.eve ? this.razed() : this.pct(), cash: this.save.cash, showOff: this.show.extra, aim01: this.vm.peek ? 0 : this.vm.aim01, overlay: opt?.overlay && this.vm.aim01 > 0.85 ? opt.overlay : 'none', spread: g.weapons[0]!.stats.pellets > 1 ? (Math.tan(this.gunner.cone(g.weapons[0]!.stats.spread, this.vm.aim01)) / Math.tan((e.camera.fov * Math.PI) / 360)) * e.h * 0.5 : (g.weapons[0]!.stats.spread * 5 + this.gunner.heat * 18 + p.speed01 * 8) * (1 - this.vm.aim01 * 0.6), onTarget: onT || !!this.gunner.magnet, fps: e.fps, fight: this.fight && !this.fight.calm && !this.fight.eve ? this.fightHud : null } satisfies HudState);
    if (this.shown !== this.show) { this.shown = this.show; const n = discover(this.save, this.show.odd)[0]; if (n) { this.ui.announce(shout(n.name, this.show), undefined, 'style'); this.audio.play('ui_fanfare', { gain: 0.5 }); this.commit(); } }
    this.ui.hud(h);
  }
  private bossWas = false;
  /** Waves, health and who is where. */
  private war(dt: number, p: Player, w: World) {
    const f = this.fight!, h = this.fightHud; if (!this.died) f.update(dt); this.health!.update(dt, f.resting, p.pos, p.yaw, h); f.hud(h); const sq = w.mech.squad; if (sq) { sq.dry = this.gunner.reloading; sq.over(p.pos, h.drop); } else h.drop.what = ''; if (f.calm) return;
    if (!!h.boss !== this.bossWas) { this.bossWas = !!h.boss; this.audio.music(this.tune(), this.level!.id); }
    const half = (Math.atan(Math.tan((this.engine.camera.fov * Math.PI) / 360) * this.engine.camera.aspect)) * 0.92; let n = 0;
    for (const b of w.bots) {
      const d = b.def.bot!, x = p.pos.x - b.pos.x, z = p.pos.z - b.pos.z, l = Math.hypot(x, z) || 0.01, r = d.r + 0.4;
      // Bosses and pods are solid. Pushing through the velocity leaves the walls to the character controller.
      if ((d.big || d.still || d.rooted) && b.bot!.sink < 0.5 && l < r && p.pos.y < b.pos.y + d.h && p.pos.y + 1.7 > b.pos.y) { const out = Math.min(7, (r - l) * 12) - (p.vel.x * x + p.vel.z * z) / l; if (out > 0) p.nudge((x / l) * out, (z / l) * out); } if (d.still) continue;
      if (n < h.threats.length) { const a = bearing(b.pos, p.pos, p.yaw); if (Math.abs(a) > half || (f.left < 4 && !w.sees(b))) { /* off the screen, or one of the last few and behind something */ const t = h.threats[n++]!; t.a = a; t.hot = b.bot!.sink > 0 || b.bot!.ask.shoot > 0 || b.bot!.ask.melee > 0; } }
    } h.threatN = n;
  }
  private laserMax = 0;
  private lasers(w: World, p: Player) {
    let slot = 0; const q = new THREE.Quaternion();
    for (const g of [this.right!, this.left]) for (const l of g?.lasers ?? []) {
      if (slot >= 12) break; l.emitter.updateWorldMatrix(true, false); const from = this.engine.viewToWorld(l.emitter.getWorldPosition(new THREE.Vector3())), d = this.engine.viewDirToWorld(new THREE.Vector3(0, 0, -1).applyQuaternion(l.emitter.getWorldQuaternion(q)));
      const show = this.vm.aim01 < 0.85 || this.hudState.overlay === 'none';
      if (l.kind === 'flashlight') { const h = w.raycast(from, d, 25); if (Math.random() < 0.5) this.fx.light(h ? h.point.addScaledVector(h.normal, 0.8) : from.clone().addScaledVector(d, 10), 0xfff2d0, 5, 9, 0.05); continue; }
      const h = w.raycast(from, d, 80); this.fx.laser(slot++, from, h ? h.point : from.clone().addScaledVector(d, 80), l.color, show);
    }
    for (let k = slot; k < this.laserMax; k++) this.fx.laser(k, p.eye, p.eye, 0, false); this.laserMax = slot;
  }
}
