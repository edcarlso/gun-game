import { UNLOCKS, WEAPON_IDS, type PartId } from '../core/catalog';
import type { FinishId, GunBuild, GunNode, PartDef, PartKind, SocketDef } from '../core/types';
import { allParts, getPart } from '../guns';
import { FINISHES } from '../guns/finishes';
import type { Smith } from './index';
import { btn, el, icon, money } from './dom';
import { PRESETS } from './ideas';
import { blockOf, gunCount, isWeapon, MAX_DEPTH, depthOf, missing, nodeAt, twinPath, needsPermit } from './tree';

export type View = { k: 'none' } | { k: 'fit' | 'part' | 'move'; path: string } | { k: 'base' | 'armoury' | 'finish' | 'stance' | 'presets' };
export const TABS: [PartKind, string][] = [['weapon', 'Guns'], ['mount', 'Mounts'], ['optic', 'Optics'], ['laser', 'Lasers'], ['muzzle', 'Muzzle'], ['mag', 'Mags'], ['grip', 'Grips'], ['stock', 'Stocks'], ['bling', 'Trinkets']];
const priceOf = (id: string) => UNLOCKS.find((u) => u.id === id)?.at ?? 0;
const pct = (m: number) => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`;

function chips(d: PartDef) {
  const c = el('div', 'gs-chips'), add = (t: string, cls = '') => c.append(el('span', cls, t)), w = d.weapon, m = d.mods, rails = d.sockets.filter((s) => s.type === 'rail').length;
  if (w) { add(w.pellets > 1 ? `${Math.round(w.damage)}×${w.pellets} damage` : `${Math.round(w.damage + (w.splash?.damage ?? 0)).toLocaleString('en-US')} damage`); add(`${Math.round(w.rpm).toLocaleString('en-US')} rpm`); if (w.splash) add('Explosive', 'w'); if (w.incendiary || w.projectile === 'flame') add('Incendiary', 'w'); if (rails) add(rails === 1 ? '1 rail' : `${rails} rails`, 'g'); }
  if (d.kind === 'mount') add(rails === 1 ? '1 raised rail' : `Turns 1 rail into ${rails}`, 'g');
  if (m) {
    const r = (v: number | undefined, name: string, lowGood: boolean) => { if (v && Math.abs(v - 1) > 0.015) add(`${name} ${pct(v)}`, v < 1 === lowGood ? 'g' : 'r'); };
    if (m.suppressed) add('Suppressed', 'g'); if (m.incendiary) add('Sets fires', 'w'); if (m.mag) add(`Ammo ×${m.mag}`, 'g'); if (m.spread) add(`Accuracy ${m.spread < 1 ? '+' : '−'}${Math.round(Math.abs(1 / m.spread - 1) * 100)}%`, m.spread < 1 ? 'g' : 'r');
    r(m.recoil, 'Recoil', true); r(m.damage, 'Damage', false); r(m.rpm, 'Fire rate', false); r(m.reload, 'Reload time', true); if (m.loudness && m.loudness > 1.1) add('Louder', 'w');
  }
  if (d.kind === 'bling') add('Purely decorative'); return c;
}
const lockLine = (s: Smith, id: string) => { const at = priceOf(id), left = at - s.game.save.career; return el('div', 'lk', icon('lock'), `${money(at)} career. ${money(Math.max(0, left))} to go`); };

function card(s: Smith, d: PartDef, o: { path?: string; on?: boolean; click: () => void }) {
  const why = o.path === undefined ? (s.game.unlocked(d.id) ? null : ({ why: 'locked', id: d.id } as const)) : blockOf(s.game, s.cur.tree, d, o.path), img = el('img'); img.alt = ''; img.draggable = false; s.thumbs.part(img, d.id);
  const foot = !why ? chips(d) : why.why === 'locked' ? lockLine(s, d.id) : el('div', 'lk', icon('lock'), why.why === 'permit' ? 'Permit needed' : why.why === 'count' ? 'Twenty-four guns is plenty' : 'Too far out on a limb');
  const b = btn(`gs-card${why ? ' lock' : ''}${o.on ? ' on' : ''}`, [img, el('div', '', el('h3', 'hd', d.name), el('p', '', d.tagline), foot)], () => { if (why) { s.game.audio.play('dry_fire', { gain: 0.5 }); s.toast(why.why === 'locked' ? 'Not yet. Go and break things.' : why.why === 'permit' ? 'You need a permit for that' : 'Enough. Even here.'); } else o.click(); });
  if (why) b.setAttribute('aria-disabled', 'true'); return b;
}
function permitNote(s: Smith) {
  const at = priceOf('perk_mount'), have = s.game.save.career, bar = el('u'); bar.style.clipPath = `inset(0 ${100 - Math.min(100, (have / at) * 100)}% 0 0)`;
  return el('div', 'gs-note', el('b', 'hd gs-sub', 'Guns-On-Guns Permit'), el('p', '', 'Guns can carry other guns, once you have the paperwork. Smash things in any level: every dollar of damage counts, and nothing gets spent.'), el('div', 'gs-bar', bar), el('p', '', `${money(have)} of ${money(at)}. `, el('b', '', `${money(Math.max(0, at - have))} to go.`)));
}
function head(s: Smith, title: string, sub: string, back?: () => void) {
  return el('div', 'gs-ph', back ? btn('gs-ib', [icon('back')], back, 'Back') : null, el('div', '', el('h2', 'hd', title), sub ? el('p', '', sub) : null), btn('gs-ib', [icon('x')], () => s.go({ k: 'none' }), 'Close panel'));
}
const nameAt = (s: Smith, path: string) => { const n = nodeAt(s.cur.tree, path); return n ? getPart(n.part).name : ''; };
const up = (path: string) => path.split('/').slice(0, -1).join('/');
const socketDef = (s: Smith, path: string): SocketDef | undefined => getPart(nodeAt(s.cur.tree, up(path))!.part).sockets.find((x) => x.id === path.split('/').pop());

/** Returns [fixed header parts, scrolling body]. */
export function renderPanel(s: Smith, v: View): [HTMLElement[], HTMLElement] {
  const body = el('div', 'gs-body'), top: HTMLElement[] = [];
  if (v.k === 'fit') fit(s, v.path, top, body); else if (v.k === 'part') part(s, v.path, top, body);
  else if (v.k === 'move') { top.push(head(s, 'Move it where?', 'Pick a green socket on the gun, or one from this list.', () => s.go({ k: 'part', path: v.path }))); for (const t of s.moveTargets(v.path)) body.append(btn('gs-row', [el('b', '', t.def.label), el('span', '', `on ${getPart(t.owner).name}`)], () => s.move(v.path, t.path))); if (!body.childElementCount) body.append(el('p', '', 'Nowhere else fits it. Add a mount first.')); }
  else if (v.k === 'base') { top.push(head(s, 'Base gun', 'Everything else gets bolted to this one. Attachments that fit come along.', () => s.go({ k: 'part', path: '' }))); const ds = WEAPON_IDS.map(getPart).filter((d) => !d.underslung); for (const d of sorted(s, ds)) body.append(card(s, d, { on: d.id === s.cur.tree.part, click: () => s.swapBase(d.id) })); }
  else if (v.k === 'armoury') armoury(s, top, body);
  else if (v.k === 'finish') { top.push(head(s, 'Paint booth', 'One coat covers every gun on the gun.')); const g = el('div', 'gs-sw'); for (const [id, f] of Object.entries(FINISHES)) { const i = el('i', `f-${id}`); i.style.setProperty('--c', f.swatch); const b = btn(s.cur.finish === id ? 'sel' : '', [i, f.name], () => s.setFinish(id as FinishId)); b.setAttribute('aria-pressed', String(s.cur.finish === id)); g.append(b); } body.append(g); }
  else if (v.k === 'stance') {
    top.push(head(s, 'How you hold it', 'Form is a suggestion.')); const list = s.stances();
    const row = (id: GunBuild['stance'], name: string, note: string) => { const b = btn(`gs-row${s.cur.stance === id ? ' on gs-card' : ''}`, [el('b', '', name), el('span', '', s.cur.stance === id ? 'Holding it like this' : note)], () => s.setStance(id)); if (s.cur.stance === id) b.className = 'gs-row sel'; return b; };
    body.append(row('auto', 'Sensible', 'Let the gun decide'), ...list.map((x) => row(x.id, x.name, '')));
    if (!s.game.unlocked('perk_akimbo')) body.append(el('div', 'gs-note', el('b', 'hd gs-sub', 'One in each hand'), `The Dual Wield Licence arrives at ${money(priceOf('perk_akimbo'))} career.`));
  } else if (v.k === 'presets') {
    top.push(head(s, 'Blueprints', 'Pre-approved bad ideas. Each one becomes your own copy.'));
    for (const p of PRESETS) {
      const t = s.preset(p), need = missing(s.game, t), img = el('img'); img.alt = ''; s.thumbs.gun(img, { id: p.id, name: p.name, tree: t, finish: p.finish, stance: 'auto' });
      const info = need.length ? el('div', 'lk', icon('lock'), `Missing: ${need.slice(0, 3).map((i) => s.game.displayName(i)).join(', ')}${need.length > 3 ? ` and ${need.length - 3} more` : ''}`) : el('div', 'gs-chips', el('span', 'w', `${gunCount(t)} guns`), el('span', 'g', 'Ready to build'));
      const b = btn(`gs-card wide${need.length ? ' lock' : ''}`, [img, el('div', '', el('h3', 'hd', p.name), el('p', '', p.tagline), info)], () => (need.length ? (s.game.audio.play('dry_fire', { gain: 0.5 }), s.toast(`Short ${need.length === 1 ? 'one part' : `${need.length} parts`}. Keep breaking things.`)) : s.usePreset(p))); body.append(b);
    }
  }
  return [top, body];
}
const sorted = (s: Smith, l: PartDef[]) => [...l].sort((a, b) => (s.game.unlocked(a.id) ? 0 : 1) - (s.game.unlocked(b.id) ? 0 : 1) || priceOf(a.id) - priceOf(b.id));

function fit(s: Smith, path: string, top: HTMLElement[], body: HTMLElement) {
  const sd = socketDef(s, path); if (!sd) { s.go({ k: 'none' }); return; } const cur = nodeAt(s.cur.tree, path), all = allParts().filter((d) => d.fits.includes(sd.type)), tabs = TABS.filter(([k]) => all.some((d) => d.kind === k));
  let tab = tabs.some(([k]) => k === s.tab) ? s.tab : tabs[0]![0]; top.push(head(s, cur ? 'Swap it' : sd.label, cur ? `${getPart(cur.part).name} comes off, something better goes on.` : `On ${nameAt(s, up(path))}`, cur ? () => s.go({ k: 'part', path }) : undefined));
  const fill = () => {
    body.replaceChildren(); body.scrollTop = 0; if (tab === 'weapon' && !s.game.unlocked('perk_mount')) body.append(permitNote(s));
    let l = sorted(s, all.filter((d) => d.kind === tab)); if (tab === 'weapon') { const f = (d: PartDef) => (d.underslung && sd.face === 'down' ? 0 : needsPermit(d) || d.underslung ? 1 : 2); l = l.sort((a, b) => (blockOf(s.game, s.cur.tree, a, path) ? 1 : 0) - (blockOf(s.game, s.cur.tree, b, path) ? 1 : 0) || f(a) - f(b)); }
    for (const d of l) body.append(card(s, d, { path, on: cur?.part === d.id, click: () => s.attach(path, d.id) }));
  };
  if (tabs.length > 1) { const row = el('div', 'gs-tabs'); row.setAttribute('role', 'tablist'); for (const [k, name] of tabs) { const b = btn(`gs-tab hd${k === 'weapon' || k === 'mount' ? ' big' : ''}${k === tab ? ' sel' : ''}`, [name], () => { tab = s.tab = k; for (const x of row.children) x.classList.toggle('sel', x === b); s.game.audio.play('ui_click', { gain: 0.4 }); fill(); }); b.setAttribute('role', 'tab'); row.append(b); } top.push(row); }
  fill();
}

function part(s: Smith, path: string, top: HTMLElement[], body: HTMLElement) {
  const node = nodeAt(s.cur.tree, path); if (!node) { s.go({ k: 'none' }); return; } const d = getPart(node.part), sd = path ? socketDef(s, path) : undefined, img = el('img'); img.alt = ''; s.thumbs.part(img, d.id);
  top.push(head(s, d.name, path ? `${sd?.label ?? ''} of ${nameAt(s, up(path))}` : d.tagline, path ? () => s.go(up(path) ? { k: 'part', path: up(path) } : { k: 'none' }) : undefined)); const acts = el('div', 'gs-acts'), act = (cls: string, text: string, on: () => void, ic?: Parameters<typeof icon>[0]) => { const b = btn(`gs-b hd ${cls}`, [ic ? icon(ic) : null, text], on); acts.append(b); return b; };
  const twin = path ? twinPath(path) : null, twinFree = twin && s.canMirror(path), rail = s.freeRail(path);
  if (twinFree) act('span hot', `Mirror to ${/left[^/]*$/.test(path) ? 'right' : /right[^/]*$/.test(path) ? 'left' : 'other'} side`, () => s.mirror(path), 'mirror');
  if (rail && (d.weapon || d.kind === 'mount')) act(`span ${twinFree ? 'acid' : 'hot'}`, d.weapon ? 'Bolt a gun onto this' : 'Put a gun on it', () => s.boltOn(path), 'plus');
  if (path) { act('', 'Swap', () => { s.tab = d.kind; s.go({ k: 'fit', path }); }); act('', 'Move', () => s.go({ k: 'move', path })); act('bad span', 'Take it off', () => s.detach(path)); } else act('span', 'Change base gun', () => s.go({ k: 'base' }));
  body.append(el('div', 'gs-hero', img), chips(d)); if (path) body.append(el('p', '', d.tagline)); body.append(acts);
  const socks = depthOf(path) < MAX_DEPTH ? d.sockets : []; if (socks.length) body.append(el('div', 'hd gs-sub', 'Its own sockets'));
  for (const k of socks) { const p = path ? `${path}/${k.id}` : k.id, c = node.kids?.[k.id]; body.append(btn(`gs-row${c ? '' : ' empty'}`, [el('b', '', k.label), el('span', '', c ? getPart(c.part).name : 'Empty')], () => { if (!c && k.type === 'rail') s.tab = s.railTab(); s.go({ k: c ? 'part' : 'fit', path: p }); })); }
}

function armoury(s: Smith, top: HTMLElement[], body: HTMLElement) {
  top.push(head(s, 'Armoury', 'Factory guns stay factory. Change one and you get your own copy.')); const bs = s.game.save.builds, mine = bs.filter((b) => b.custom), stock = bs.filter((b) => !b.custom), acts = el('div', 'gs-acts'), b1 = (t: string, on: () => void, cls = '') => { const b = btn(`gs-b hd ${cls}`, [t], on); acts.append(b); return b; };
  b1('Duplicate', () => s.duplicate()); if (s.cur.custom) { b1('Rename', () => s.rename()); let sure = false; const del = b1('Scrap this gun', () => { if (sure) s.scrap(); else { sure = true; del.textContent = 'Really scrap it?'; } }, 'bad span'); } body.append(acts);
  const row = (b: GunBuild) => { const img = el('img'), n = gunCount(b.tree); img.alt = ''; s.thumbs.gun(img, b); return btn(`gs-card${b === s.cur ? ' on' : ''}`, [img, el('div', '', el('h3', 'hd', b.name), el('p', '', b.custom ? `${n === 1 ? '1 gun' : `${n} guns`}, ${parts(b.tree) - n} attachments` : getPart(b.tree.part).tagline), b.id === s.game.save.equipped ? el('div', 'gs-chips', el('span', 'w', 'Equipped')) : null)], () => s.load(b)); };
  if (mine.length) body.append(el('div', 'hd gs-sub', 'Your contraptions'), ...mine.map(row)); body.append(el('div', 'hd gs-sub', 'Factory guns'), ...stock.map(row));
}
const parts = (n: GunNode): number => 1 + Object.values(n.kids ?? {}).reduce((a, k) => a + parts(k), 0);
export type { PartId }; export { isWeapon };
