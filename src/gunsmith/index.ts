import type * as THREE from 'three';
import type { FinishId, GameApi, GunBuild, GunNode, GunsmithApi, SocketInstance } from '../core/types';
import { WEAPON_IDS, type PartId } from '../core/catalog';
import { AKIMBO, costOf, ownedOf, shortfall, sizeOf, type Need } from '../core/shop';
import { discover, MOST, percent, shout } from '../core/showoff';
import { getPart } from '../guns';
import { Stage } from './stage';
import { Pins, type PinSpec } from './pins';
import { Thumbs } from './thumbs';
import { CSS } from './style';
import { btn, el, icon, money } from './dom';
import { renderPanel, type View } from './panels';
import { funnyName, stupid, type Preset } from './ideas';
import { blockOf, clone, depthOf, fitTree, gunCount, height, isWeapon, legality, MAX_DEPTH, MAX_GUNS, mirrored, neighbours, nodeAt, parentPath, scales, setAt, tally, twinPath, walk } from './tree';

type Snap = { tree: GunNode; finish: FinishId };
/** What people do when he walks past. */ const LOOKS = ['Nobody looks', 'Somebody looked', 'Heads turn', 'Traffic slows', 'People are filming', 'In the local paper'];
const same = (a: Snap, b: Snap) => a.finish === b.finish && JSON.stringify(a.tree) === JSON.stringify(b.tree);

export class Smith implements GunsmithApi {
  readonly stage: Stage; readonly thumbs = new Thumbs(); readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera; cur!: GunBuild; tab: PartKindTab = 'weapon'; view: View = { k: 'none' }; private opened = false;
  private root = el('div', 'gs'); private surface = el('div', 'gs-stage'); private pins: Pins; private panel = el('aside', 'gs-panel'); private dock = el('nav', 'gs-dock'); private stats = el('div', 'gs-stats'); private title = el('div', 'gs-id'); private toastEl = el('div', 'gs-toast hd'); private cash = el('div', 'gs-cash hd'); private toastT = 0; private bUndo: HTMLButtonElement; private bRedo: HTMLButtonElement; private bBolt: HTMLButtonElement; private tabs: Partial<Record<View['k'], HTMLButtonElement>> = {};
  private undo: Snap[] = []; private redo: Snap[] = []; private dumb = 0; private dumbId = ''; private w = innerWidth; private h = innerHeight; private lastGuns = 0; private nums: HTMLElement[] = []; private meters: { t: HTMLElement; u: HTMLElement }[] = []; private pose: { x: HTMLElement; say: HTMLElement; bars: HTMLElement[] }; /** What it paid when last looked at, and the best of this visit in quarters. */ private paid = -1; private peak = 0; /** Surprises waiting for the toast to be free. */ private finds: string[] = []; private pendingSound: (() => void) | null = null;

  constructor(host: HTMLElement, readonly game: GameApi) {
    if (!document.getElementById('gs-css')) { const st = el('style'); st.id = 'gs-css'; st.textContent = CSS; document.head.append(st); }
    this.stage = new Stage(game.audio); this.scene = this.stage.scene; this.camera = this.stage.camera; this.pins = new Pins(this.stage, (p) => this.tapPin(p)); this.stage.onLand = () => { this.game.audio.play('ui_attach'); this.pendingSound?.(); this.pendingSound = null; };
    this.bUndo = btn('gs-ib', [icon('undo')], () => this.step(this.undo, this.redo), 'Undo'); this.bRedo = btn('gs-ib', [icon('redo')], () => this.step(this.redo, this.undo), 'Redo');
    const top = el('header', 'gs-top', this.title, el('div', 'gs-sp'), this.cash, this.bUndo, this.bRedo, btn('gs-done hd', ['Done'], () => this.done()));
    const tabBtn = (k: 'presets' | 'armoury' | 'finish' | 'stance', name: string, cls: string) => (this.tabs[k] = btn(`gs-b hd opt ${cls}`, [name], () => { this.click(); this.go(this.view.k === k ? { k: 'none' } : { k }); }));
    this.bBolt = btn('gs-b hd pri', [icon('plus'), 'Bolt on a gun'], () => this.boltOn(this.view.k === 'part' ? this.view.path : undefined)); const fire = btn('gs-b hd fire', [icon('fire'), 'Fire'], (e) => { if (e.detail === 0) { this.stage.fire(true); setTimeout(() => this.stage.fire(false), 60); } });
    fire.addEventListener('pointerdown', (e) => { fire.setPointerCapture(e.pointerId); this.game.audio.unlock(); this.stage.fire(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) fire.addEventListener(t, () => this.stage.fire(false));
    this.dock.append(this.bBolt, btn('gs-b hd dumb opt half', ['Make it stupid'], () => this.makeStupid()), tabBtn('presets', 'Blueprints', 'half'), tabBtn('armoury', 'Armoury', ''), tabBtn('finish', 'Paint', ''), tabBtn('stance', 'Stance', ''), fire);
    this.pose = this.buildPose(); this.buildStats(); this.root.append(this.surface, el('div', 'gs-vig'), this.pins.root, this.stats, this.dock, this.panel, top, this.toastEl); this.toastEl.setAttribute('role', 'status'); host.append(this.root); this.gestures();
    // The panel slides under the header buttons, so clicks on its padding must not reach the stage.
    addEventListener('keydown', (e) => this.key(e));
  }

  // ── GunsmithApi ──
  open(b: GunBuild) {
    this.opened = true; this.root.classList.add('on'); this.undo.length = this.redo.length = 0; this.dumb = 0; this.dumbId = ''; this.cur = b; this.view = { k: 'none' }; this.paid = -1; this.peak = 0; this.finds.length = 0; this.stage.show(b, { intro: true }); this.stage.intro(); this.refresh(); this.layout();
  }
  close() { if (!this.opened) return; this.opened = false; (document.activeElement as HTMLElement | null)?.blur?.(); this.root.classList.remove('on', 'open'); this.pins.set([], null); this.panel.replaceChildren(); this.thumbs.stop(); this.stage.close(); }
  update(dt: number, time: number) { if (!this.opened) return; this.stage.update(dt, time); this.pins.update(dt); if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toastEl.classList.remove('on'); if (this.toastT <= 0 && this.finds.length) this.fanfare(this.finds.shift()!); }
  resize(w: number, h: number) { this.w = w; this.h = h; this.stage.resize(w, h); if (this.opened) this.layout(); }
  /** closeGunsmith() re-equips whatever is marked equipped, so calling equip() first would build the contraption twice. */
  private done() { this.game.save.equipped = this.cur.id; this.click(); this.game.closeGunsmith(); }

  // ── buying ──
  /** What is still missing for a tree, on top of what you own. */
  quote(t: GunNode): Need { return shortfall(this.game.save, t); }
  /** Copies you own that are not on this gun yet. */
  spare(id: PartId) { let n = ownedOf(this.game.save, id); walk(this.cur.tree, (x) => { if (x.part === id) n--; }); return Math.max(0, n); }
  /** The purchase waiting for its second tap. */
  armed = '';
  /** Do it at once when every part is yours. Otherwise the first tap names the price and the second one pays. */
  pay(need: Need, key: string, go: () => void) {
    if (!need.size) { this.armed = ''; go(); return; } const cost = costOf(need), short = cost - this.game.save.cash;
    if (short > 0) { this.armed = ''; this.game.audio.play('dry_fire', { gain: 0.5 }); this.toast(`${money(short)} short. Go and break things.`); return; }
    if (this.armed !== key) { this.armed = key; this.click(); this.refresh(); this.toast(`Tap again to pay ${money(cost)}`); return; }
    this.armed = ''; if (this.game.buy(need)) go();
  }

  // ── editing ──
  /** Factory builds are read-only: the first change forks a personal copy. */
  private own() {
    if (this.cur.custom) return; const b: GunBuild = { id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, name: this.newName(), tree: clone(this.cur.tree), finish: this.cur.finish, stance: this.cur.stance, custom: true };
    this.game.save.builds.push(b); this.cur = b; this.toast(`Your own copy: ${b.name}`);
  }
  private newName() { return funnyName(this.game.save.builds.map((b) => b.name)); }
  private edit(fn: (t: GunNode) => GunNode | void, o: { arrive?: string[]; leave?: string[]; view?: View; finish?: FinishId } = {}) {
    const before: Snap = { tree: clone(this.cur.tree), finish: this.cur.finish }; this.own(); const t = clone(this.cur.tree), next = fn(t) ?? t, after: Snap = { tree: next, finish: o.finish ?? this.cur.finish };
    if (!same(before, after)) { this.undo.push(before); if (this.undo.length > 60) this.undo.shift(); this.redo.length = 0; }
    this.cur.tree = next; this.cur.finish = after.finish; this.game.commit(); this.stage.show(this.cur, o); if (o.view) this.view = o.view; this.refresh(); this.layout();
  }
  private step(from: Snap[], to: Snap[]) {
    const s = from.pop(); if (!s) return; this.own(); to.push({ tree: clone(this.cur.tree), finish: this.cur.finish }); this.cur.tree = s.tree; this.cur.finish = s.finish; this.game.commit(); this.click(); this.stage.show(this.cur);
    if ('path' in this.view && !nodeAt(s.tree, this.view.k === 'fit' ? parentPath(this.view.path) : this.view.path)) this.view = { k: 'none' }; this.refresh(); this.layout();
  }
  /** The gun with this part on that socket. What sat there comes off; its own attachments move over when they fit. */
  withPart(path: string, id: PartId) { const t = clone(this.cur.tree), old = nodeAt(t, path); setAt(t, path, fitTree({ part: id, ...(old?.kids && isWeapon(old.part) === isWeapon(id) ? { kids: old.kids } : null) }, depthOf(path))); return t; }
  attach(path: string, id: PartId) {
    const d = getPart(id); if (blockOf(this.cur.tree, d, path)) return; const old = nodeAt(this.cur.tree, path), next = this.withPart(path, id);
    this.pay(this.quote(next), `fit|${path}|${id}`, () => {
      this.game.audio.play('whoosh', { gain: 0.5 }); this.pendingSound = d.weapon ? () => { this.game.audio.play('clank', { gain: 0.7, pitch: 0.8 }); } : null; this.edit(() => next, { arrive: [path], leave: old ? [path] : undefined, view: { k: 'part', path } });
    });
  }
  detach(path: string) { this.game.audio.play('ui_detach'); this.edit((t) => { setAt(t, path, null); }, { leave: [path], view: { k: 'none' } }); }
  canMirror(path: string) {
    const tw = twinPath(path), n = nodeAt(this.cur.tree, path); if (!tw || !n || nodeAt(this.cur.tree, tw) || gunCount(this.cur.tree) + gunCount(n) > MAX_GUNS) return false; const host = nodeAt(this.cur.tree, parentPath(tw)); return !!host && getPart(host.part).sockets.some((s) => s.id === tw.split('/').pop() && getPart(n.part).fits.includes(s.type));
  }
  withMirror(path: string) { const t = clone(this.cur.tree); setAt(t, twinPath(path)!, mirrored(nodeAt(t, path)!)); return t; }
  mirror(path: string) { const tw = twinPath(path)!, next = this.withMirror(path); this.pay(this.quote(next), `twin|${path}`, () => { this.game.audio.play('whoosh', { gain: 0.5 }); this.edit(() => next, { arrive: [tw] }); this.toast('A matching pair'); }); }
  moveTargets(path: string): SocketInstance[] {
    const n = nodeAt(this.cur.tree, path); if (!n) return []; const d = getPart(n.part), tall = height(n); return this.sockets().filter((s) => !s.part && s.path !== path && !s.path.startsWith(path + '/') && d.fits.includes(s.def.type) && depthOf(s.path) + tall <= MAX_DEPTH);
  }
  move(from: string, to: string) { this.game.audio.play('whoosh', { gain: 0.5 }); this.edit((t) => { const n = nodeAt(t, from)!; setAt(t, from, null); setAt(t, to, n); }, { arrive: [to], view: { k: 'part', path: to } }); }
  withBase(id: PartId) { return fitTree({ part: id, kids: clone(this.cur.tree).kids }); }
  swapBase(id: PartId) { const next = this.withBase(id); this.pay(this.quote(next), `base|${id}`, () => { this.game.audio.play('ui_attach'); this.edit(() => next, { view: { k: 'part', path: '' } }); this.stage.home(); }); }
  setFinish(f: FinishId) { this.game.audio.play('hiss', { gain: 0.4 }); this.edit(() => {}, { finish: f }); }
  stances() {
    const sig = this.cur.id + JSON.stringify(this.cur.tree); if (this.held !== sig || this.game.save.equipped !== this.cur.id) { this.held = sig; this.game.equip(this.cur.id); } return this.game.stancesForEquipped();
  }
  /** The second gun for the other hand. */
  buyPair() { this.stances(); const need = this.game.pairNeed(); if (need) this.pay(need, 'pair', () => { this.held = ''; this.stances(); this.toast('One for each hand'); this.refresh(); }); }
  private held = '';
  setStance(s: GunBuild['stance']) { this.click(); if (s === 'auto') { this.cur.stance = 'auto'; this.game.equip(this.cur.id); } else { this.stances(); this.game.setStance(s); this.cur.stance = s; } this.game.commit(); this.refresh(); }

  // ── armoury ──
  load(b: GunBuild) { this.click(); this.game.commit(); this.cur = b; this.paid = -1; this.undo.length = this.redo.length = 0; this.stage.show(b, { intro: true }); this.stage.home(); this.refresh(); this.layout(); }
  private add(name: string, tree: GunNode, finish: FinishId, stance: GunBuild['stance'] = 'auto') { const b: GunBuild = { id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, name, tree, finish, stance, custom: true }; this.game.save.builds.push(b); return b; }
  duplicate() { const b = this.add(this.newName(), clone(this.cur.tree), this.cur.finish, this.cur.stance); this.load(b); this.toast(`Duplicated as ${b.name}`); }
  scrap() { const l = this.game.save.builds, i = l.indexOf(this.cur); if (!this.cur.custom || i < 0) return; const name = this.cur.name, was = this.cur.id; l.splice(i, 1); const next = l.find((b) => b.id === this.game.save.equipped) ?? l[0]!; if (this.game.save.equipped === was) this.game.equip(next.id); this.game.audio.play('ui_detach'); this.load(next); this.toast(`${name} is now spare parts`); }
  rename() {
    this.own(); const i = el('input', 'hd'); i.value = this.cur.name; i.maxLength = 28; i.setAttribute('aria-label', 'Gun name'); i.enterKeyHint = 'done'; i.autocomplete = 'off'; i.spellcheck = false; let live = true; const save = (keep: boolean) => { if (!live) return; live = false; const v = i.value.trim(); if (keep && v) this.cur.name = v; this.game.commit(); this.refresh(); };
    i.addEventListener('blur', () => save(true)); i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') save(true); else if (e.key === 'Escape') save(false); }); this.title.replaceChildren(el('div', 'gs-name', i)); i.focus(); i.select();
  }
  preset(p: Preset) { return fitTree(clone(p.tree)); }
  usePreset(p: Preset) { this.pay(this.quote(this.preset(p)), `set|${p.id}`, () => this.takePreset(p)); }
  private takePreset(p: Preset) { const taken = this.game.save.builds.some((b) => b.name === p.name), b = this.add(taken ? `${p.name} II` : p.name, this.preset(p), p.finish); this.view = { k: 'none' }; this.load(b); this.fanfare(p.name); }
  private makeStupid() {
    if (this.dumb >= 7 || this.dumbId !== this.cur.id) this.dumb = 0; this.dumb++; const t = fitTree(stupid(this.dumb, (id) => ownedOf(this.game.save, id))); let next = this.cur;
    if (this.dumbId !== this.cur.id) { next = this.add(this.newName(), t, this.cur.finish); this.undo.length = this.redo.length = 0; this.cur = next; this.dumbId = next.id; this.view = { k: 'none' }; const first = this.rootSockets(t); this.stage.show(next, { arrive: first, intro: true }); this.game.commit(); this.refresh(); this.layout(); }
    else this.edit(() => t, { arrive: this.rootSockets(t), view: { k: 'none' } });
    this.stage.home(); this.game.audio.play('servo', { gain: 0.6 }); this.pendingSound = () => { this.game.audio.play('clank', { pitch: 0.7 }); }; const g = gunCount(t), all = WEAPON_IDS.reduce((a, id) => a + ownedOf(this.game.save, id), 0);
    this.toast(all < 2 ? 'You own one gun. Buy another and try again' : g < 2 ? 'As stupid as your parts allow' : g >= all ? `That is all ${g} guns you own. Buy more` : this.dumb >= 7 ? `${g} guns. That is the limit.` : ['', 'A bit stupid', 'Quite stupid', 'Very stupid', 'Remarkably stupid', 'Medically stupid', 'Award-winning stupid'][this.dumb] ?? 'Stupid');
  }
  private rootSockets = (t: GunNode) => Object.keys(t.kids ?? {});
  private fanfare(name: string) { this.game.audio.play('ui_fanfare', { gain: 0.6 }); this.toast(name); }

  // ── navigation ──
  private sockets() { return (this.stage.gun?.sockets ?? []).filter((s) => depthOf(s.path) <= MAX_DEPTH); }
  /** Best empty rail on `path` (or the weapon under it), up first, then sides. */
  freeRail(path = ''): SocketInstance | null {
    const rank = { up: 0, left: 1, right: 2, down: 3 } as const, l = this.sockets().filter((s) => s.def.type === 'rail' && !s.part && (path ? s.path.startsWith(path + '/') : true)); const cost = (s: SocketInstance) => depthOf(s.path) * 4 + rank[s.def.face ?? 'up'] + (getPart(s.owner).weapon || getPart(s.owner).kind === 'mount' ? 0 : 9);
    return l.length ? l.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : null;
  }
  boltOn(path?: string) { const s = this.freeRail(path) ?? this.freeRail(); this.click(); if (!s) { this.toast('No rails left. Swap something for a mount.'); return; } this.tab = 'weapon'; this.go({ k: 'fit', path: s.path }); }
  /** Somewhere to put something that is not a gun. */
  dressUp() { const l = this.sockets().filter((s) => !s.part), s = l.filter((x) => x.def.type !== 'rail').sort((a, b) => depthOf(a.path) - depthOf(b.path))[0] ?? this.freeRail(); if (!s) { this.boltOn(); return; } this.click(); if (s.def.type === 'rail') this.tab = 'bling'; this.go({ k: 'fit', path: s.path }); }
  private tapPin(path: string) { this.click(); if (this.view.k === 'move') { if (this.moveTargets(this.view.path).some((s) => s.path === path)) this.move(this.view.path, path); return; } const s = this.sockets().find((x) => x.path === path); if (!s) return; if (!s.part && s.def.type === 'rail') this.tab = 'weapon'; this.go({ k: s.part ? 'part' : 'fit', path }); }
  go(v: View) {
    this.view = v; if (this.armed) { this.armed = ''; this.toastT = 0; this.toastEl.classList.remove('on'); } if ('path' in v && v.path && v.k !== 'move') { const s = this.sockets().find((x) => x.path === v.path); if (s) this.stage.present(s); } this.refresh(); this.layout();
  }
  /** Nearest weapon at or above a path: its sockets are the ones on show. */
  private scope(path: string): string { for (let p = path; p; p = parentPath(p)) { const n = nodeAt(this.cur.tree, p); if (n && isWeapon(n.part)) return p; } return ''; }
  private pinSpecs(): PinSpec[] {
    const v = this.view, all = this.sockets(); if (v.k === 'move') return this.moveTargets(v.path).map((s) => ({ s, label: '', full: false, minor: false, ghost: true }));
    const at = 'path' in v ? v.path : '', focus = v.k === 'fit' ? this.scope(parentPath(at)) : this.scope(at), out: PinSpec[] = [];
    for (const s of all) {
      const par = parentPath(s.path), sc = this.scope(par), own = sc === focus, k = getPart(s.owner), hw = !k.weapon && k.kind !== 'mount'; if (!own && !(s.part && sc === (focus ? this.scope(parentPath(focus)) : '')) && s.path !== focus && !(focus === '' && s.def.type === 'rail' && depthOf(sc) === 1 && all.length < 24)) continue;
      out.push({ s, label: s.part ? getPart(s.part).name : '', full: !!s.part, minor: s.path !== at && (!own || hw) });
    }
    return out.length > 30 ? out.filter((p) => !p.minor || p.s.path === at) : out;
  }

  // ── rendering ──
  private refresh() {
    const v = this.view, at = 'path' in v ? v.path : null; this.pins.set(this.pinSpecs(), at); this.bUndo.disabled = !this.undo.length; this.bRedo.disabled = !this.redo.length; for (const [k, b] of Object.entries(this.tabs)) b.classList.toggle('sel', v.k === k);
    const open = v.k !== 'none'; if (open) { const old = this.panel.querySelector('.gs-body'), keep = this.panel.dataset.k === JSON.stringify(v) ? (old?.scrollTop ?? 0) : 0, [top, body] = renderPanel(this, v); if (this.view !== v) return; this.panel.dataset.k = JSON.stringify(v); this.panel.replaceChildren(...top, body); body.scrollTop = keep; } this.root.classList.toggle('open', open);
    this.drawTitle(); this.drawStats(); this.cash.textContent = this.game.save.settings.unlockAll ? '' : money(this.game.save.cash);
  }
  private drawTitle() {
    const name = btn('gs-name', [el('span', 'hd', this.cur.name), icon('pen')], () => this.rename(), `Rename ${this.cur.name}`), c = el('div', 'gs-crumb'), at = 'path' in this.view ? this.view.path : ''; const segs = at ? at.split('/') : []; const crumb = (p: string) => btn('', [getPart(nodeAt(this.cur.tree, p)!.part).name], () => { this.click(); this.go({ k: 'part', path: p }); });
    c.append(crumb('')); let p = ''; for (const s of segs) { p = p ? `${p}/${s}` : s; const n = nodeAt(this.cur.tree, p); c.append('/', p === at ? el('b', '', n ? getPart(n.part).name : 'empty rail') : n ? crumb(p) : ''); } if (!this.cur.custom && !segs.length) c.append(el('span', '', 'factory spec')); this.title.replaceChildren(name, c);
  }
  /** What this gun would pay on top with that done to it, against now. Surprises are left out: it is not for a price tag to give them away. */
  gain(o: Partial<Pick<GunBuild, 'tree' | 'finish' | 'stance'>>) { const sum = (b: GunBuild) => { const s = this.game.showOff(b); return s.paint + s.adds + s.guns + s.grip; }; return Math.round((sum({ ...this.cur, ...o }) - sum(this.cur)) * 100) / 100; }
  private buildPose() {
    const x = el('b', 'hd'), say = el('em'), bars: HTMLElement[] = [], fb = el('span', 'gs-fb'); for (const n of ['Paint', 'Parts', 'Guns', 'Grip']) { const u = el('u'), i = el('i', '', n, el('s', '', u)); bars.push(i); fb.append(i); }
    this.stats.append(btn('gs-fl', [el('span', 'gs-fx', x, el('span', '', 'show-off pay', say)), fb], () => { this.click(); this.go(this.view.k === 'flair' ? { k: 'none' } : { k: 'flair' }); })); return { x, say, bars };
  }
  private drawPose() {
    const s = this.game.showOff(this.cur), p = this.pose, v = Math.round(s.extra * 100), q = Math.floor(s.extra * 4 + 1e-9); p.x.textContent = percent(s.extra); p.say.textContent = LOOKS[Math.min(LOOKS.length - 1, Math.ceil(s.extra * 5))]!; [s.paint / MOST.paint, s.adds / MOST.adds, s.guns / MOST.guns, s.grip / MOST.grip].forEach((k, i) => { p.bars[i]!.classList.toggle('no', !k); (p.bars[i]!.lastElementChild!.firstElementChild as HTMLElement).style.transform = `scaleX(${k && Math.max(0.12, k)})`; });
    if (this.paid >= 0 && v > this.paid) { p.x.classList.remove('up'); void p.x.offsetWidth; p.x.classList.add('up'); if (q > this.peak) this.game.audio.play('ui_star', { gain: 0.6, pitch: 0.9 + q * 0.12 }); } this.paid = v; this.peak = Math.max(this.peak, q); // once a visit, or undo and redo are a slot machine
    const l = discover(this.game.save, s.odd); if (l.length) { this.finds.push(...l.map((x) => shout(x.name, s))); this.game.commit(); }
  }
  private buildStats() {
    const n = el('div', 'gs-nums'), m = el('div', 'gs-mets'); for (const l of ['guns', 'shots a second', 'damage per trigger pull', 'kilograms']) { const b = el('b', 'hd'); this.nums.push(b); n.append(el('div', 'gs-num', b, el('span', '', l))); }
    m.style.display = 'grid'; m.style.gap = '12px'; for (const l of ['Weight', 'Legality', 'Neighbours']) { const t = el('b'), u = el('u'); this.meters.push({ t, u }); m.append(el('div', 'gs-met', el('i', '', l), t, el('div', 'gs-bar', u))); } this.stats.append(n, m);
  }
  private drawStats() {
    this.drawPose(); const g = this.stage.gun; if (!g) return; const t = tally(this.cur, g.weapons), big = (v: number) => (v >= 1e4 ? `${(v / 1000).toFixed(v >= 1e5 ? 0 : 1)}k` : v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace('.0', '')); [String(t.guns), big(t.sps), big(t.dmg), big(t.kg)].forEach((x, i) => { this.nums[i]!.textContent = x; });
    this.nums[0]!.nextElementSibling!.textContent = t.guns === 1 ? 'gun' : 'guns'; const row = this.nums[0]!.parentElement!; if (t.guns > this.lastGuns && this.lastGuns) { row.classList.remove('up'); void row.offsetWidth; row.classList.add('up'); } this.lastGuns = t.guns;
    const pair = AKIMBO.has(this.cur.stance), w = scales(pair ? t.kg * 2 : t.kg); this.nums[3]!.nextElementSibling!.textContent = pair ? 'kilograms, twice' : 'kilograms';
    [[w.slow ? `${w.joke}. ${w.slow}% slower` : w.joke, w.load], [legality(t.legal), t.legal], [neighbours(t.noise), t.noise]].forEach(([s, v], i) => { this.meters[i]!.t.textContent = s as string; this.meters[i]!.u.style.clipPath = `inset(0 ${(100 - Math.max(4, (v as number) * 100)).toFixed(0)}% 0 0)`; });
  }
  toast(s: string) { this.toastEl.textContent = s; this.toastEl.classList.add('on'); this.toastT = 1.8; }
  private click() { this.game.audio.play('ui_click', { gain: 0.5 }); }
  /** Work out which part of the screen the panels leave for the gun. */
  private layout() {
    const open = this.view.k !== 'none', port = this.h > this.w && this.w <= 820, short = this.h <= 520 && !port, strip = (this.stats.firstElementChild as HTMLElement).offsetHeight, sx = this.stats.offsetWidth + this.stats.offsetLeft; let x = 0, y = 0, w = this.w, h = this.h;
    if (port) { y = this.stats.offsetTop + (open ? strip + 6 : this.stats.offsetHeight + 4); h = (open ? this.h - this.panel.offsetHeight + 14 : this.dock.offsetTop) - y; }
    else { y = short ? (open ? this.stats.offsetTop + strip : 56) : 66; h = this.dock.offsetTop - y + (short ? 4 : 0); x = open && (short || this.w < 1100) ? 10 : sx * (short ? 0.9 : 0.95); w = this.w - x - (open ? this.panel.offsetWidth : short ? 10 : 40); }
    this.toastEl.style.left = `${x + w / 2}px`; this.toastEl.style.maxWidth = `${Math.min(w - 16, 560)}px`; this.toastEl.style.top = port || (short && open) ? `${y + 8}px` : ''; this.stage.setFree(x, y, w, h); const left = port ? 0 : open && short ? 4 : sx * 0.98, tip = port ? 28 : 12; this.pins.setArea(left, y + tip, port ? w : this.w - left - (open ? this.panel.offsetWidth : 0), h - tip);
  }

  // ── input ──
  private gestures() {
    const s = this.surface, pts = new Map<number, { x: number; y: number }>(); let moved = 0, t0 = 0, last = 0, span = 0, lastTap = 0;
    const down = (e: PointerEvent, own: boolean) => { if (own) s.setPointerCapture(e.pointerId); else if (e.pointerType === 'mouse') return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; t0 = last = e.timeStamp; this.stage.dragging = true; } else moved = 99; span = 0; if (own) (document.activeElement as HTMLElement | null)?.blur?.(); };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 1) { if (moved > 6) this.stage.drag(dx, dy, (e.timeStamp - last) / 1000); last = e.timeStamp; } else { const [a, b] = [...pts.values()]; const d = Math.hypot(a!.x - b!.x, a!.y - b!.y); if (span) this.stage.pinch(d / span); span = d; }
    };
    const end = (e: PointerEvent, own: boolean) => {
      if (!pts.delete(e.pointerId)) return; span = 0; if (pts.size) return; this.stage.dragging = false; if (!own || e.type !== 'pointerup' || moved > 8 || e.timeStamp - t0 > 400) return;
      if (e.timeStamp - lastTap < 300) { this.stage.home(); lastTap = 0; return; } lastTap = e.timeStamp; const hit = this.stage.pick(e.clientX, e.clientY); if (this.view.k === 'move') return; if (hit === null) { if (this.view.k !== 'none') this.go({ k: 'none' }); } else { this.click(); this.go({ k: 'part', path: hit }); }
    };
    // Fingers that land on a socket button still count: the gun is mostly socket buttons, and a pinch has to work anywhere.
    for (const [n, own] of [[s, true], [this.pins.root, false]] as const) { n.addEventListener('pointerdown', (e) => down(e, own)); n.addEventListener('pointermove', move); n.addEventListener('pointerup', (e) => end(e, own)); n.addEventListener('pointercancel', (e) => end(e, own)); }
    this.pins.root.addEventListener('click', (e) => { if (e.detail && moved > 12) { e.stopPropagation(); moved = 0; } }, true);
    this.root.addEventListener('wheel', (e) => { if (!(e.target as HTMLElement).closest('.gs-panel')) { e.preventDefault(); this.stage.pinch(Math.exp(-e.deltaY * 0.0013)); } }, { passive: false }); this.root.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private key(e: KeyboardEvent) {
    if (!this.opened || (e.target as HTMLElement)?.tagName === 'INPUT') return; const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z';
    if (z) { e.preventDefault(); if (e.shiftKey) this.step(this.redo, this.undo); else this.step(this.undo, this.redo); } else if (e.key === 'Escape') { if (this.view.k !== 'none') this.go({ k: 'none' }); else this.done(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.view.k === 'part' && this.view.path) this.detach(this.view.path);
  }
}
type PartKindTab = import('../core/types').PartKind;
export const createGunsmith = (root: HTMLElement, game: GameApi): GunsmithApi => new Smith(root, game);
