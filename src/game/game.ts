import * as THREE from 'three';
import { Engine } from '../core/engine';
import { DesktopInput, makeInput } from '../core/input';
import { freshSave, isUnlocked, loadSave, writeSave } from '../core/save';
import { ATTACHMENT_IDS, LEVEL_IDS, RANKS, UNLOCKS, WEAPON_IDS, type LevelId, type Unlock } from '../core/catalog';
import type { AudioApi, BuiltGun, FxApi, GameApi, GameMode, GameState, GunBuild, GunNode, GunsmithApi, HitInfo, HudState, InputAction, LevelDef, Results, SaveData, StanceId, UiApi, ViewModelApi } from '../core/types';
import { clamp, damp } from '../core/math';
import { World, type PropImpl } from './world';
import { Player } from './player';
import { Projectiles } from './projectiles';
import { Gunner } from './gunner';
import { createAudio } from '../audio';
import { createFx } from '../fx';
import { buildGun, getPart } from '../guns';
import { createViewModel } from '../hands';
import { LEVELS } from '../levels';
import { createUi } from '../ui';
import { createGunsmith } from '../gunsmith';

const RUN_SECONDS = 90, COMBO_SECONDS = 3, STARS = [0.35, 0.65, 0.9];
const AKIMBO = new Set<StanceId>(['akimbo', 'akimbo_x', 'gangsta_x2']);
/** Guns that make no sense alone ship bolted to a host. */
const STOCK_TREES: Partial<Record<string, GunNode>> = { launcher_underbarrel: { part: 'rifle_ar', kids: { under: { part: 'launcher_underbarrel' } } },
  sniper_bolt: { part: 'sniper_bolt', kids: { top: { part: 'scope_sniper' } } }, sniper_50: { part: 'sniper_50', kids: { top: { part: 'scope_huge' } } } };
const PERKS: Record<string, string> = { perk_akimbo: 'Dual Wield Licence', perk_mount: 'Guns-On-Guns Permit' };

export class Game implements GameApi {
  state: GameState = 'loading'; save: SaveData = loadSave(); input = makeInput(); audio: AudioApi; levels = LEVELS as readonly LevelDef[];
  engine: Engine; fx: FxApi; vm: ViewModelApi; ui: UiApi; smith: GunsmithApi; gunner: Gunner; desktop: DesktopInput;
  world: World | null = null; player: Player | null = null; proj: Projectiles | null = null; level: LevelDef | null = null; mode: GameMode = 'rampage';
  right: BuiltGun | null = null; left: BuiltGun | null = null; build: GunBuild;
  score = 0; combo = 0; comboT = 0; timeLeft: number | null = null; topCombo = 0; shots = 0; kills = 0; biggest: Results['biggest'] = null;
  private runUnlocks: Unlock[] = []; private slow = { t: 0, k: 1 }; private last = 0; private time = 0; private endT = -1; private smithFrom: GameState = 'menu'; private zoom = 1; private idle = new THREE.Scene(); private menuT = 0; private hitStop = 0; private lastTick = 0;
  private fxHost: THREE.Scene; private bonusAt = new Map<string, number>(); private bonusAny = -9;
  private hudState: HudState = { gunName: '', stanceName: '', mode: 'free', levelName: '', ammo: [], reloading: false, fireGroup: 'all', score: 0, combo: 0, comboT: 0, timeLeft: null, destruction: 0, career: 0, aim01: 0, overlay: 'none', spread: 0, onTarget: false, fps: 60 };

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.engine = new Engine(canvas); this.fxHost = new THREE.Scene();
    this.audio = createAudio(); this.fx = createFx(this.fxHost, this.engine.vmScene); this.vm = createViewModel(this.audio); this.engine.vmScene.add(this.vm.object);
    this.gunner = new Gunner(this.engine, this.fx, this.audio, this.vm, {
      hit: (k) => { this.ui.hit(k ? 'kill' : 'hit'); this.audio.play('hitmarker', { gain: k ? 0.5 : 0.25, pitch: k ? 0.8 : 1.2 }); },
      shot: () => { this.shots++; this.save.shots++; },
      style: (n) => n && this.ui.announce(n, undefined, 'style'),
    });
    this.syncBuilds(); this.build = this.save.builds.find((b) => b.id === this.save.equipped) ?? this.save.builds[0]!;
    this.ui = createUi(uiRoot, this); this.smith = createGunsmith(uiRoot, this); this.smith.scene.environment ??= this.engine.roomEnv;
    this.engine.onResize = (w, h) => this.smith.resize(w, h); this.smith.resize(this.engine.w, this.engine.h);
    this.desktop = new DesktopInput(canvas, this.input, () => this.state === 'playing', () => { if (!this.input.touch) this.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'playing') this.pause(); this.audio.suspend(true); } else if (this.state !== 'paused') this.audio.suspend(false); });
    const unlock = () => this.audio.unlock(); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, unlock, { passive: true, capture: true });
    this.applySettings(); this.equipBuild(this.build);
  }
  start() { this.setState('menu'); this.showcase(); this.last = performance.now(); this.engine.renderer.setAnimationLoop((t) => this.frame(t)); }

  // ── GameApi ──
  private setState(s: GameState, d?: Results) {
    this.state = s; if (s !== 'playing') { this.desktop.unlock(); this.desktop.reset(); this.input.queue.length = 0; this.input.lookX = this.input.lookY = 0; this.gunner.stopLoops(); }
    this.audio.music(s === 'playing' ? (this.mode === 'rampage' ? 'rampage' : 'play') : s === 'paused' ? 'off' : 'menu'); this.audio.suspend(s === 'paused'); this.ui.setState(s, d);
  }
  unlocked(id: string) { return isUnlocked(this.save, id); }
  nextUnlock() { if (this.save.settings.unlockAll) return null; const i = UNLOCKS.findIndex((u) => u.at > this.save.career); return i < 0 ? null : { unlock: UNLOCKS[i]!, from: UNLOCKS[i - 1]?.at ?? 0 }; }
  displayName(id: string) {
    if (PERKS[id]) return PERKS[id]!; const l = LEVELS.find((x) => x.id === id); if (l) return l.name;
    return ([...WEAPON_IDS, ...ATTACHMENT_IDS] as string[]).includes(id) ? getPart(id as never).name : id;
  }
  rank() { let i = 0; RANKS.forEach((r, k) => { if (this.save.career >= r[0]) i = k; }); return { name: RANKS[i]![1], index: i, next: RANKS[i + 1]?.[0] ?? null }; }
  commit() { writeSave(this.save); }
  resetSave() { const s = freshSave(); s.settings = { ...this.save.settings, unlockAll: false }; Object.assign(this.save, s); delete this.save.lastLevel; this.syncBuilds(); this.equip(this.save.builds[0]!.id); this.commit(); }
  applySettings() {
    const s = this.save.settings; this.audio.setVolume(s.master, s.music); const q = s.quality === 'auto' ? Engine.detect() : s.quality;
    if (q !== this.engine.quality || !this.started) { this.engine.setQuality(q); this.fx.setQuality(q); this.started = true; } if (this.world) this.world.maxDebris = q === 'high' ? 60 : q === 'medium' ? 36 : 20;
    this.syncBuilds(); this.commit();
  }
  private started = false;
  /** Every unlocked gun gets a factory-stock entry in the armoury. */
  private syncBuilds() {
    const stock = (id: string) => `stock:${id}`;
    for (const id of WEAPON_IDS) if (this.unlocked(id) && !this.save.builds.some((b) => b.id === stock(id))) this.save.builds.push({ id: stock(id), name: getPart(id).name, tree: STOCK_TREES[id] ?? { part: id }, finish: 'stock', stance: 'auto' });
    const ok = (n: GunNode): boolean => { try { getPart(n.part); } catch { return false; } return Object.values(n.kids ?? {}).every(ok); };
    this.save.builds = this.save.builds.filter((b) => ok(b.tree) && (b.custom || this.unlocked(b.id.slice(6))));
    const order = (b: GunBuild) => (b.custom ? 1000 : WEAPON_IDS.indexOf(b.id.slice(6) as never)); this.save.builds.sort((a, b) => order(a) - order(b));
    if (!this.save.builds.some((b) => b.id === this.save.equipped)) this.save.equipped = this.save.builds[0]!.id;
  }
  private autoStance(g: BuiltGun): StanceId { return g.size === 'heavy' ? 'commando' : g.size === 'shoulder' ? 'shoulder' : 'classic'; }
  equip(id: string) { const b = this.save.builds.find((x) => x.id === id); if (b) { this.save.equipped = id; this.equipBuild(b); this.commit(); } }
  private equipBuild(b: GunBuild) {
    this.build = b; const old = [this.right, this.left]; this.right = buildGun(b); const ok = this.vm.stancesFor(this.right, this.unlocked('perk_akimbo'));
    const st = b.stance !== 'auto' && ok.includes(b.stance) ? b.stance : ok.includes(this.autoStance(this.right)) ? this.autoStance(this.right) : ok[0]!;
    this.left = AKIMBO.has(st) ? buildGun(b) : null; this.vm.equip(this.right, this.left, st); this.gunner.setGuns(this.right, this.left); for (const g of old) g?.dispose();
  }
  stancesForEquipped() { return this.vm.stancesFor(this.right!, this.unlocked('perk_akimbo')).map((id) => ({ id, name: this.vm.stanceName(id) })); }
  setStance(s: StanceId) {
    if (!this.right || !this.vm.stancesFor(this.right, this.unlocked('perk_akimbo')).includes(s)) return; const need = AKIMBO.has(s), had = !!this.left; this.build.stance = s; this.vm.cancel();
    if (need && !had) this.left = buildGun(this.build); else if (!need && had) { const l = this.left; this.left = null; this.vm.setStance(s, null); l?.dispose(); }
    this.vm.setStance(s, this.left); this.gunner.setGuns(this.right, this.left, true); this.commit();
  }
  play(id: LevelId, mode: GameMode) {
    this.mode = mode; this.loadLevel(id); this.save.lastLevel = id; this.score = this.combo = this.comboT = this.topCombo = this.shots = this.kills = 0; this.biggest = null; this.runUnlocks = []; this.endT = -1; this.timeLeft = mode === 'rampage' ? RUN_SECONDS : null; this.slow.t = 0; this.lastTick = 0;
    this.equipBuild(this.build); this.setState('playing'); this.desktop.lock(); this.ui.announce(this.level!.name, mode === 'rampage' ? 'Wreck everything. 90 seconds.' : 'No clock. No rules.', 'star');
  }
  private loadLevel(id: LevelId) {
    this.unload(); const l = (this.level = LEVELS.find((x) => x.id === id) ?? LEVELS[0]!);
    const w = (this.world = new World(this.fx, this.audio, {
      kill: (p, h) => this.onKill(p, h), armor: () => this.ui.hit('armor'), shake: (a) => { if (this.player) this.player.trauma = Math.min(1.6, this.player.trauma + a * 0.75); },
      slowmo: (t, k) => { if (this.slow.t <= 0) this.slow = { t, k }; }, bonus: (p, label, v) => { this.award(v); const s = this.screen(p), last = this.bonusAt.get(label) ?? -9; if (this.time - this.bonusAny < 0.12 || this.time - last < 0.7) return; this.bonusAny = this.time; this.bonusAt.set(label, this.time); if (s) this.ui.pop(s.x, s.y, `${label} +$${v}`, 2); },
      launch: (k, p, v, s) => this.proj?.add(k, p, v, s),
    }));
    w.scene.add(this.fxHost); this.engine.applySky(w.scene, l.sky, l.space === 'indoor'); this.audio.setSpace(l.space); l.build(w); w.phys.step(); w.ready = true;
    this.player = new Player(w, l); w.playerPos.copy(this.player.pos); this.proj = new Projectiles(w, (k) => { this.ui.hit(k ? 'kill' : 'hit'); });
    this.player.onStep = () => this.audio.play('footstep', { gain: 0.25 }); this.player.onLand = () => this.audio.play('land', { gain: 0.4 });
    w.maxDebris = this.engine.quality === 'high' ? 60 : this.engine.quality === 'medium' ? 36 : 20;
  }
  private unload() { this.proj?.clear(); this.fx.clear(); this.fxHost.removeFromParent(); this.world?.dispose(); this.world = null; this.player = null; this.proj = null; }
  /** Menu background: slow orbit around a level. */
  private showcase() { const id = this.save.lastLevel && this.unlocked(this.save.lastLevel) ? this.save.lastLevel : LEVEL_IDS[0]; this.loadLevel(id); }
  pause() { if (this.state === 'playing') this.setState('paused'); }
  resume() { if (this.state === 'paused') { this.setState('playing'); this.desktop.lock(); } }
  restart() { if (this.level) this.play(this.level.id, this.mode); }
  toMenu() { this.commit(); this.setState('menu'); this.showcase(); }
  finish() {
    if (!this.world || !this.level) return; const pct = this.pct(), stars = STARS.filter((s) => pct >= s).length, r = (this.save.levels[this.level.id] ??= { stars: 0, best: 0, bestPct: 0 }), best = this.score > r.best;
    r.stars = Math.max(r.stars, stars); r.best = Math.max(r.best, this.score); r.bestPct = Math.max(r.bestPct, pct); this.save.biggestCombo = Math.max(this.save.biggestCombo, this.topCombo); this.commit();
    this.setState('results', { level: this.level.id, mode: this.mode, score: this.score, pct, stars, best, destroyed: this.kills, shots: this.shots, topCombo: this.topCombo, biggest: this.biggest, unlocked: this.runUnlocks });
  }
  openGunsmith(id?: string) { this.smithFrom = this.state === 'playing' ? 'paused' : this.state; this.setState('gunsmith'); this.smith.open(this.save.builds.find((b) => b.id === id) ?? this.build); }
  closeGunsmith() {
    this.smith.close(); this.commit(); this.equipBuild(this.save.builds.find((b) => b.id === this.save.equipped) ?? this.save.builds[0]!);
    if (this.smithFrom === 'paused') { this.state = 'paused'; this.setState('playing'); this.desktop.lock(); } else this.setState('menu');
  }

  // ── rules ──
  private pct() { return this.world?.total ? this.world.destroyed / this.world.total : 0; }
  private award(v: number) {
    const before = this.save.career; this.score += v; this.save.career += v; if (this.save.settings.unlockAll) return;
    const got = UNLOCKS.filter((u) => u.at > before && u.at <= this.save.career); if (!got.length) return; this.runUnlocks.push(...got); this.syncBuilds(); this.commit();
    for (const u of got) this.ui.unlock(u); this.audio.play('ui_unlock', { gain: 0.8 });
  }
  private onKill(p: PropImpl, h: HitInfo) {
    if (this.state !== 'playing' || h.damage >= 1e9 && h.source === 'impact') return; this.combo++; this.comboT = 1; this.topCombo = Math.max(this.topCombo, this.combo); this.kills++; this.save.destroyed++;
    const mult = Math.min(10, 1 + Math.floor(this.combo / 5)), v = Math.round(p.def.value * mult); this.award(v); if (!this.biggest || p.def.value > this.biggest.value) this.biggest = { name: p.def.name, value: p.def.value };
    if (this.combo % 5 === 0) this.audio.play('combo_up', { gain: 0.6, pitch: 0.8 + Math.min(1, this.combo / 60) }); const s = this.screen(p.center); if (s) this.ui.pop(s.x, s.y, `$${v.toLocaleString('en-US')}`, p.def.value >= 1000 ? 3 : p.def.value >= 200 ? 2 : p.def.value >= 40 ? 1 : 0);
  }
  private screen(p: THREE.Vector3) { const v = p.clone().project(this.engine.camera); return v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 ? null : { x: ((v.x + 1) / 2) * this.engine.w, y: ((1 - v.y) / 2) * this.engine.h }; }
  private act(a: InputAction) {
    if (typeof a === 'object') { const b = this.save.builds[a.slot]; if (b && b !== this.build) this.equip(b.id); return; }
    const n = this.save.builds.length, i = this.save.builds.indexOf(this.build);
    if (a === 'reload') this.gunner.reload(); else if (a === 'next' || a === 'prev') { if (n > 1) this.equip(this.save.builds[(i + (a === 'next' ? 1 : n - 1)) % n]!.id); } else if (a === 'pause') this.pause(); else if (a === 'gunsmith') this.openGunsmith();
    else if (a === 'stance') { const l = this.stancesForEquipped(), k = l.findIndex((x) => x.id === this.vm.stance), s = l[(k + 1) % l.length]!; if (l.length > 1) { this.setStance(s.id); this.ui.announce(s.name, undefined, 'style'); } }
    else if (a === 'flourish') { if (!this.vm.busy && !this.gunner.reloading) this.ui.announce(this.vm.flourish(), undefined, 'style'); } else if (a === 'firegroup') this.ui.announce({ all: 'ALL GUNS', main: 'MAIN GUN ONLY', mounted: 'MOUNTED GUNS ONLY' }[this.gunner.cycleGroup()], undefined, 'style');
  }
  /** Best target near the crosshair for touch aim-assist. */
  private assist(maxDeg: number) {
    const w = this.world!, cam = this.engine.camera, f = cam.getWorldDirection(new THREE.Vector3()), t = new THREE.Vector3(); let best: { d: THREE.Vector3; a: number; p: PropImpl } | null = null;
    for (const p of w.props.values()) { if (!p.alive || p.def.counts === false) continue; t.copy(p.center).sub(cam.position); const dist = t.length(); if (dist > 60) continue; t.divideScalar(dist); const a = Math.acos(clamp(f.dot(t), -1, 1)) * 57.3 - Math.min(3, (p.size.length() * 14) / dist); if (a < maxDeg && (!best || a < best.a)) best = { d: t.clone(), a, p }; }
    if (!best) return null; const h = w.raycast(cam.position, best.d, 60); return h?.surf.kind === 'prop' && h.surf.prop === best.p ? best.d : null;
  }

  // ── loop ──
  private frame(now: number) { const dt = Math.min(0.05, Math.max(0.0001, (now - this.last) / 1000)); this.engine.adapt((now - this.last) / 1000); this.last = now; this.step(dt, true); }
  /** Advance the whole game. Exposed for tests. */
  step(real: number, draw = true) {
    this.time += real; const e = this.engine;
    if (this.state === 'gunsmith') { this.smith.update(real, this.time); if (draw) e.render(this.smith.scene, this.smith.camera, false, real); return; }
    const w = this.world, p = this.player; if (!w || !p) return;
    if (this.state === 'playing') this.playStep(real, w, p);
    else if (this.state === 'menu') { this.menuT += real; const b = this.level!.bounds, c = this.level!.spawn, a = c.yaw + Math.sin(this.menuT * 0.12) * 0.5; e.zoom = 1; e.applyFov(); e.camera.position.set(clamp(c.p[0] + Math.sin(this.menuT * 0.09) * 1.5, b.min[0] + 0.5, b.max[0] - 0.5), c.p[1] + 1.7 + Math.sin(this.menuT * 0.2) * 0.15, c.p[2]); e.camera.rotation.set(-0.04, a, 0, 'YXZ'); e.camera.updateMatrixWorld(); e.follow(e.camera.position, a); w.update(real); this.fx.update(real, e.camera); }
    else if (this.state === 'results') { w.update(real * 0.6); this.proj?.update(real * 0.6); this.fx.update(real * 0.6, e.camera); }
    e.hideVm = this.vm.aim01 > 0.85 && this.hudState.overlay !== 'none'; if (draw) e.render(w.scene, e.camera, this.state === 'playing' || this.state === 'paused', real);
  }
  private playStep(real: number, w: World, p: Player) {
    const e = this.engine, i = this.input, s = this.save.settings; if (this.slow.t > 0) this.slow.t -= real; const dt = real * (this.slow.t > 0 ? this.slow.k : 1);
    const lx = i.lookX, ly = i.lookY; i.lookX = i.lookY = 0; const k = s.sens / (1 + (this.zoom - 1) * 0.7); p.look(lx * k, ly * k * (s.invertY ? -1 : 1));
    let target: THREE.Vector3 | null = null; if (i.touch && s.aimAssist) { target = this.assist(6); if (target && (Math.abs(lx) + Math.abs(ly) > 0.0005 || i.fire)) { const ty = Math.atan2(-target.x, -target.z), tp = Math.asin(clamp(target.y, -1, 1)); let dy = ty - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const a = 1 - Math.exp(-3.2 * dt); p.yaw += dy * a; p.pitch += (tp - p.pitch) * a; } }
    const g = this.right!, opt = g.optics[0]; const aiming = i.aim && !this.gunner.reloading, want = aiming && opt ? opt.zoom : 1; this.zoom = damp(this.zoom, want, 16, real); e.zoom = this.zoom; e.applyFov();
    p.update(dt, i, this.vm.aim01, e.camera, s.shake); w.playerPos.copy(p.pos); e.follow(p.pos, p.yaw); this.audio.setListener(p.eye, e.camera.getWorldDirection(new THREE.Vector3()));
    const cd = e.camera.getWorldDirection(new THREE.Vector3()), cr = w.raycast(p.eye, cd, 80), onT = cr?.surf.kind === 'prop' && cr.surf.prop.def.counts !== false; this.gunner.magnet = !onT && i.touch && s.aimAssist ? this.assist(2.2) : null;
    const auto = i.touch && s.autoFire && (onT || !!this.gunner.magnet), fire = i.fire || auto;
    this.vm.update({ dt, time: this.time, aim: aiming, sprint: i.sprint && i.moveY > 0.3 && !fire, grounded: p.grounded, firing: fire, speed01: p.speed01, lookDX: lx, lookDY: ly, velY: p.vel.y, aspect: e.w / e.h }); e.vmScene.updateMatrixWorld();
    this.gunner.update(dt, fire, i.alt, auto || (i.touch && i.fire), w, p, this.proj!, this.vm.aim01); g.update(dt, this.time); this.left?.update(dt, this.time); this.lasers(w, p); this.proj!.update(dt); w.update(dt); this.fx.update(dt, e.camera);
    for (const a of i.queue.splice(0)) { this.act(a); if (this.state !== 'playing') return; }

    if (this.combo) { this.comboT -= dt / COMBO_SECONDS; if (this.comboT <= 0) { this.combo = 0; this.comboT = 0; } } this.audio.setIntensity(clamp(this.combo / 25 + this.gunner.heat * 0.3));
    if (this.timeLeft !== null && this.endT < 0) { this.timeLeft -= real; const sec = Math.ceil(this.timeLeft); if (sec <= 10 && sec !== this.lastTick && sec > 0) { this.lastTick = sec; this.audio.play('tick', { gain: 0.6, pitch: sec <= 3 ? 1.4 : 1 }); } if (this.timeLeft <= 0) { this.timeLeft = 0; this.endT = 1.6; this.slow = { t: 1.6, k: 0.25 }; this.ui.announce("TIME'S UP", undefined, 'warn'); this.audio.play('airhorn', { gain: 0.6 }); } }
    if (this.endT < 0 && w.total > 0 && w.destroyed >= w.total) { this.endT = 3; this.ui.announce('TOTAL DESTRUCTION', 'Nothing left. Beautiful.', 'star'); this.audio.play('ui_fanfare'); if (this.timeLeft) this.award(Math.round(this.timeLeft) * 25); }
    if (this.endT > 0) { this.endT -= real; if (this.endT <= 0) { this.finish(); return; } }
    const h = this.hudState, merged = g.weapons.map((mw, k2) => { const sl = this.gunner.slots.filter((x) => x.i === k2); return { name: mw.def.name, cur: sl.reduce((a, x) => a + x.ammo, 0), max: sl.length * mw.stats.magSize, alt: !!mw.def.underslung }; });
    Object.assign(h, { gunName: this.build.name, stanceName: this.vm.stanceName(this.vm.stance), mode: this.mode, levelName: this.level!.name, ammo: merged, reloading: this.gunner.reloading, fireGroup: this.gunner.group, score: this.score, combo: this.combo, comboT: Math.max(0, this.comboT), timeLeft: this.timeLeft, destruction: this.pct(), career: this.save.career, aim01: this.vm.aim01, overlay: opt?.overlay && this.vm.aim01 > 0.85 ? opt.overlay : 'none', spread: (g.weapons[0]!.stats.spread * 5 + this.gunner.heat * 18 + p.speed01 * 8) * (1 - this.vm.aim01 * 0.6), onTarget: onT || !!this.gunner.magnet, fps: e.fps } satisfies HudState);
    this.ui.hud(h);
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
