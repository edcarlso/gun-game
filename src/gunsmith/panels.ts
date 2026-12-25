import { PRICES, WEAPON_IDS, type PartId } from '../core/catalog';
import { altOf, bite } from '../core/jet';
import { kilos, loadOf } from '../core/heft';
import { costOf, sizeOf, type Need } from '../core/shop';
import { found, MOST, ODD, ODDS, percent, SURPRISES } from '../core/showoff';
import type { FinishId, GunBuild, GunNode, PartDef, PartKind, SocketDef } from '../core/types';
import { allParts, getPart } from '../guns';
import { FINISHES } from '../guns/finishes';
import type { Smith } from './index';
import { btn, el, icon, money } from './dom';
import { PRESETS } from './ideas';
import { blockOf, gunCount, isWeapon, MAX_DEPTH, depthOf, nodeAt, twinPath, walk } from './tree';

export type View = { k: 'none' } | { k: 'fit' | 'part' | 'move'; path: string } | { k: 'base' | 'armoury' | 'finish' | 'stance' | 'presets' | 'flair' };
export const TABS: [PartKind, string][] = [['weapon', 'Guns'], ['mount', 'Mounts'], ['optic', 'Optics'], ['laser', 'Lasers'], ['muzzle', 'Muzzle'], ['mag', 'Mags'], ['grip', 'Grips'], ['stock', 'Stocks'], ['ammo', 'Ammo'], ['bling', 'Trinkets']];
const pct = (m: number) => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`;

function chips(d: PartDef, s: Smith) {
  const c = el('div', 'gs-chips'), add = (t: string, cls = '') => c.append(el('span', cls, t)), w = d.weapon, m = d.mods, rails = d.sockets.filter((s) => s.type === 'rail').length, kg = kilos([d.weight]);
  if (w?.projectile === 'flame') { const all: PartDef[] = [d]; walk(s.cur.tree, (n) => { all.push(getPart(n.part)); }); add(`${Math.round(bite(w))} damage a second`); add(`${w.range} m`); if (kg >= 1) add(`${Math.round(kg)} kg`, loadOf(kg) ? 'r' : ''); add('Sticks', 'w'); add(altOf(all) === 'boom' ? 'ALT: taken' : 'ALT: unlit', altOf(all) === 'boom' ? 'r' : 'g'); if (rails) add(rails === 1 ? '1 rail' : `${rails} rails`, 'g'); }
  else if (w) { add(w.pellets > 1 ? `${Math.round(w.damage)}×${w.pellets} damage` : `${Math.round(w.damage + (w.splash?.damage ?? 0)).toLocaleString('en-US')} damage`); add(`${Math.round(w.rpm).toLocaleString('en-US')} rpm`); if (kg >= 1) add(`${Math.round(kg)} kg`, loadOf(kg) ? 'r' : ''); if (w.splash) add('Explosive', 'w'); if (w.incendiary) add('Incendiary', 'w'); if (rails) add(rails === 1 ? '1 rail' : `${rails} rails`, 'g'); }
  if (d.kind === 'mount') add(rails === 1 ? '1 raised rail' : `Turns 1 rail into ${rails}`, 'g');
  if (m) {
    const r = (v: number | undefined, name: string, lowGood: boolean) => { if (v && Math.abs(v - 1) > 0.015) add(`${name} ${pct(v)}`, v < 1 === lowGood ? 'g' : 'r'); };
    if (m.suppressed) add('Suppressed', 'g'); if (m.incendiary) add('Sets fires', 'w'); if (m.tracer) { add('Every round glows', 'g'); add('Lights wood in a few hits', 'w'); } if (m.mag) add(`Ammo ×${m.mag}`, 'g'); if (m.spread) add(`Accuracy ${m.spread < 1 ? '+' : '−'}${Math.round(Math.abs(1 / m.spread - 1) * 100)}%`, m.spread < 1 ? 'g' : 'r');
    r(m.recoil, 'Recoil', true); r(m.damage, 'Damage', false); r(m.rpm, 'Fire rate', false); r(m.reload, 'Reload time', true); if (m.loudness && m.loudness > 1.1) add('Louder', 'w');
  }
  if (d.perk) add(d.id === 'apple_pie' && !s.game.save.invasion.seen ? 'Good for your health' /* nothing has hurt him yet, and nobody is to say so */ : d.perk, 'g'); else if (d.kind === 'bling') add('Purely decorative'); return c;
}
/** Price tag of a purchase: what it costs, whether you have it, and whether the first tap has happened. */
function tag(s: Smith, need: Need, key: string) {
  const cost = costOf(need), short = cost - s.game.save.cash, n = sizeOf(need), what = n > 1 ? `${n} parts, ${money(cost)}` : money(cost);
  return s.armed === key ? el('div', 'lk go', `Tap again to pay ${money(cost)}`) : el('div', `lk${short > 0 ? ' poor' : ''}`, short > 0 ? icon('lock') : null, short > 0 ? `${what}. ${money(short)} short` : `Buy: ${what}`);
}
/** What it does to the show-off pay. */ const pays = (v: number) => el('span', 'p', `${percent(v)} show-off`);
function card(s: Smith, d: PartDef, o: { path?: string; on?: boolean; click: () => void }) {
  const why = o.path === undefined ? null : blockOf(s.cur.tree, d, o.path), img = el('img'); img.alt = ''; img.draggable = false; s.thumbs.part(img, d.id as PartId);
  const need = why || o.on ? (new Map() as Need) : s.quote(o.path === undefined ? s.withBase(d.id as PartId) : s.withPart(o.path, d.id as PartId)), poor = costOf(need) > s.game.save.cash, spare = s.spare(d.id as PartId), c = chips(d, s), foot = el('div', '', c), gain = why || o.on ? 0 : s.gain({ tree: o.path === undefined ? s.withBase(d.id as PartId) : s.withPart(o.path, d.id as PartId) }); if (gain) c.prepend(pays(gain));
  if (why) foot.append(el('div', 'lk', icon('lock'), why.why === 'count' ? 'Twenty-four guns is plenty' : 'Too far out on a limb')); else if (need.size) foot.append(tag(s, need, o.path === undefined ? `base|${d.id}` : `fit|${o.path}|${d.id}`)); else if (spare && spare < Infinity) foot.append(el('div', 'lk own', spare === 1 ? 'You have one spare' : `You have ${spare} spare`));
  const b = btn(`gs-card${why || poor ? ' lock' : ''}${o.on ? ' on' : ''}`, [img, el('div', '', el('h3', 'hd', d.name), el('p', '', d.tagline), foot)], () => { if (why) { s.game.audio.play('dry_fire', { gain: 0.5 }); s.toast('Enough. Even here.'); } else o.click(); });
  if (why || poor) b.setAttribute('aria-disabled', 'true'); return b;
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
  else if (v.k === 'finish') { top.push(head(s, 'Paint booth', `One coat covers every gun on the gun.${s.cur.finish === 'stock' ? ` Any coat pays ${percent(MOST.paint)}.` : ''}`)); const g = el('div', 'gs-sw'); for (const [id, f] of Object.entries(FINISHES)) { const i = el('i', `f-${id}`); i.style.setProperty('--c', f.swatch); const b = btn(s.cur.finish === id ? 'sel' : '', [i, f.name], () => s.setFinish(id as FinishId)); b.setAttribute('aria-pressed', String(s.cur.finish === id)); g.append(b); } body.append(g); }
  else if (v.k === 'stance') {
    top.push(head(s, 'How you hold it', 'Form is a suggestion.')); const list = s.stances();
    const paid = (stance: GunBuild['stance']) => { const v = s.game.showOff({ ...s.cur, stance }).grip; return v ? pays(v) : null; };
    const row = (id: GunBuild['stance'], name: string, note: string) => { const b = btn(`gs-row${s.cur.stance === id ? ' on gs-card' : ''}`, [el('b', '', name), el('span', '', s.cur.stance === id ? 'Holding it like this' : note), paid(id)], () => s.setStance(id)); if (s.cur.stance === id) b.className = 'gs-row sel'; return b; };
    body.append(row('auto', 'Sensible', 'Let the gun decide'), ...list.map((x) => row(x.id, x.name, '')));
    const pair = s.game.pairNeed(); if (pair) { const b = btn('gs-row', [el('b', '', 'One in each hand'), el('span', '', 'Takes two of everything on it'), tag(s, pair, 'pair')], () => s.buyPair()); body.append(b); }
  } else if (v.k === 'flair') flair(s, top, body);
  else if (v.k === 'presets') {
    top.push(head(s, 'Blueprints', 'Pre-approved bad ideas. Buy what is missing and it is yours, assembled.'));
    for (const p of PRESETS) {
      const t = s.preset(p), need = s.quote(t), poor = costOf(need) > s.game.save.cash, img = el('img'); img.alt = ''; s.thumbs.gun(img, { id: p.id, name: p.name, tree: t, finish: p.finish, stance: 'auto' });
      body.append(btn(`gs-card wide${poor ? ' lock' : ''}`, [img, el('div', '', el('h3', 'hd', p.name), el('p', '', p.tagline), el('div', 'gs-chips', el('span', 'w', `${gunCount(t)} guns`), need.size ? null : el('span', 'g', 'Ready to build')), need.size ? tag(s, need, `set|${p.id}`) : null)], () => s.usePreset(p)));
    }
  }
  return [top, body];
}
/** Parts you can fit for nothing first, then by price. */
const sorted = (s: Smith, l: PartDef[]) => [...l].sort((a, b) => (s.spare(a.id as PartId) ? 0 : 1) - (s.spare(b.id as PartId) ? 0 : 1) || PRICES[a.id as PartId] - PRICES[b.id as PartId]);

/** The sum, a row each. A row leads to where something can be done about it. */
function flair(s: Smith, top: HTMLElement[], body: HTMLElement) {
  const x = s.game.showOff(s.cur), n = (k: number, one: string, more: string) => (k === 1 ? one : `${k} ${more}`), had = found(s.game.save), here = had.filter((o) => x.odd.includes(o.id)); top.push(head(s, 'Show-off pay', 'Extra cash for everything this gun breaks. Cash only: the score is for shooting.'));
  const row = (name: string, now: string, v: number, most: number, on: () => void) => body.append(btn(`gs-row${v ? '' : ' empty'}`, [el('b', '', name), el('span', '', now), el('span', 'p', v ? `${percent(v)}` : `up to ${percent(most)}`)], on));
  row('Paint', x.paint ? FINISHES[s.cur.finish].name : 'Factory grey', x.paint, MOST.paint, () => s.go({ k: 'finish' })); row('Parts', x.n.adds ? n(x.n.adds, 'One fitted', 'fitted') : 'Bare rails', x.adds, MOST.adds, () => s.dressUp());
  row('Guns', x.n.guns ? n(x.n.guns, 'One passenger', 'passengers') : 'Just the one', x.guns, MOST.guns, () => s.boltOn()); row('Grip', x.grip ? s.game.holdName(s.cur) : 'By the manual', x.grip, MOST.grip, () => s.go({ k: 'stance' }));
  body.append(el('p', 'gs-tip', 'The first of anything pays best. More of the same pays less each time.'), el('div', 'hd gs-sub', 'Surprises'), el('p', '', `${had.length} of ${SURPRISES.length} found. ${percent(ODD)} each, two at a time. Nobody will tell you what they are.`));
  for (const o of had) body.append(el('div', 'gs-odd', el('b', 'hd', o.name), here.includes(o) ? el('span', 'p', here.indexOf(o) < ODDS ? `On this gun, ${percent(ODD)}` : 'On this gun') : null));
}

function fit(s: Smith, path: string, top: HTMLElement[], body: HTMLElement) {
  const sd = socketDef(s, path); if (!sd) { s.go({ k: 'none' }); return; } const cur = nodeAt(s.cur.tree, path), all = allParts().filter((d) => d.fits.includes(sd.type)), tabs = TABS.filter(([k]) => all.some((d) => d.kind === k));
  let tab = tabs.some(([k]) => k === s.tab) ? s.tab : tabs[0]![0]; top.push(head(s, cur ? 'Swap it' : sd.label, cur ? `${getPart(cur.part).name} comes off, something better goes on.` : `On ${nameAt(s, up(path))}`, cur ? () => s.go({ k: 'part', path }) : undefined));
  const fill = () => {
    body.replaceChildren(); body.scrollTop = 0;
    const l = sorted(s, all.filter((d) => d.kind === tab)), low = sd.face === 'down' ? l.filter((d) => d.underslung && (s.spare(d.id as PartId) || PRICES[d.id as PartId] <= s.game.save.cash)) : [];
    for (const d of [...low, ...l.filter((d) => !low.includes(d))]) body.append(card(s, d, { path, on: cur?.part === d.id, click: () => s.attach(path, d.id) }));
  };
  if (tabs.length > 1) { const row = el('div', 'gs-tabs'); row.setAttribute('role', 'tablist'); for (const [k, name] of tabs) { const b = btn(`gs-tab hd${k === 'weapon' || k === 'mount' ? ' big' : ''}${k === tab ? ' sel' : ''}`, [name], () => { tab = s.tab = k; for (const x of row.children) x.classList.toggle('sel', x === b); s.game.audio.play('ui_click', { gain: 0.4 }); fill(); }); b.setAttribute('role', 'tab'); row.append(b); } top.push(row); }
  fill();
}

function part(s: Smith, path: string, top: HTMLElement[], body: HTMLElement) {
  const node = nodeAt(s.cur.tree, path); if (!node) { s.go({ k: 'none' }); return; } const d = getPart(node.part), sd = path ? socketDef(s, path) : undefined, img = el('img'); img.alt = ''; s.thumbs.part(img, d.id);
  top.push(head(s, d.name, path ? `${sd?.label ?? ''} of ${nameAt(s, up(path))}` : d.tagline, path ? () => s.go(up(path) ? { k: 'part', path: up(path) } : { k: 'none' }) : undefined)); const acts = el('div', 'gs-acts'), act = (cls: string, text: string, on: () => void, ic?: Parameters<typeof icon>[0]) => { const b = btn(`gs-b hd ${cls}`, [ic ? icon(ic) : null, text], on); acts.append(b); return b; };
  const twin = path ? twinPath(path) : null, twinFree = twin && s.canMirror(path), rail = s.freeRail(path);
  const twinCost = twinFree ? costOf(s.quote(s.withMirror(path))) : 0;
  if (twinFree) act('span hot', s.armed === `twin|${path}` ? `Tap again to pay ${money(twinCost)}` : `Mirror to ${/left[^/]*$/.test(path) ? 'right' : /right[^/]*$/.test(path) ? 'left' : 'other'} side${twinCost ? `, ${money(twinCost)}` : ''}`, () => s.mirror(path), 'mirror');
  if (rail && (d.weapon || d.kind === 'mount')) act(`span ${twinFree ? 'acid' : 'hot'}`, d.weapon ? 'Bolt a gun onto this' : 'Put a gun on it', () => s.boltOn(path), 'plus');
  if (path) { act('', 'Swap', () => { s.tab = d.kind; s.go({ k: 'fit', path }); }); act('', 'Move', () => s.go({ k: 'move', path })); act('bad span', 'Take it off', () => s.detach(path)); } else act('span', 'Change base gun', () => s.go({ k: 'base' }));
  body.append(el('div', 'gs-hero', img), chips(d, s)); if (path) body.append(el('p', '', d.tagline)); body.append(acts);
  const socks = depthOf(path) < MAX_DEPTH ? d.sockets : []; if (socks.length) body.append(el('div', 'hd gs-sub', 'Its own sockets'));
  for (const k of socks) { const p = path ? `${path}/${k.id}` : k.id, c = node.kids?.[k.id]; body.append(btn(`gs-row${c ? '' : ' empty'}`, [el('b', '', k.label), el('span', '', c ? getPart(c.part).name : 'Empty')], () => { if (!c && k.type === 'rail') s.tab = 'weapon'; s.go({ k: c ? 'part' : 'fit', path: p }); })); }
}

function armoury(s: Smith, top: HTMLElement[], body: HTMLElement) {
  top.push(head(s, 'Armoury', 'Saved builds. They share your parts, so one Uzi can be in all of them.')); const bs = s.game.save.builds, mine = bs.filter((b) => b.custom), stock = bs.filter((b) => !b.custom), acts = el('div', 'gs-acts'), b1 = (t: string, on: () => void, cls = '') => { const b = btn(`gs-b hd ${cls}`, [t], on); acts.append(b); return b; };
  b1('Duplicate', () => s.duplicate()); if (s.cur.custom) { b1('Rename', () => s.rename()); let sure = false; const del = b1('Scrap this gun', () => { if (sure) s.scrap(); else { sure = true; del.textContent = 'Really scrap it?'; } }, 'bad span'); } body.append(acts);
  const row = (b: GunBuild) => { const img = el('img'), n = gunCount(b.tree); img.alt = ''; s.thumbs.gun(img, b); return btn(`gs-card${b === s.cur ? ' on' : ''}`, [img, el('div', '', el('h3', 'hd', b.name), el('p', '', b.custom ? `${n === 1 ? '1 gun' : `${n} guns`}, ${parts(b.tree) - n} attachments` : getPart(b.tree.part).tagline), b.id === s.game.save.equipped ? el('div', 'gs-chips', el('span', 'w', 'Equipped')) : null)], () => s.load(b)); };
  if (mine.length) body.append(el('div', 'hd gs-sub', 'Your contraptions'), ...mine.map(row)); body.append(el('div', 'hd gs-sub', 'Factory guns'), ...stock.map(row));
}
const parts = (n: GunNode): number => 1 + Object.values(n.kids ?? {}).reduce((a, k) => a + parts(k), 0);
export type { PartId }; export { isWeapon };
