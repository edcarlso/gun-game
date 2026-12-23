import { ACT_ONE, ACT_THREE, ACT_TWO, clockOf, LEVEL_GOAL, PRICES, type Act, type LevelId } from '../core/catalog';
import { actIsOpen, actOf, actTwoOpen, beaten, forSale, isLate, isOpen, lastActOpen, nextUp, recordOf, stepBefore, type Step } from '../core/shop';
import type { GameApi, GameMode, LevelDef } from '../core/types';
import { words } from '../core/words';
import { icon, iconSvg } from './icons';
import { logo } from './logo';
import { btn, h, isCoarse, money, page, seg, type Nav, type Screen } from './dom';
import { medalList, medalsAt } from './medals';
import { DAMP } from './outbreak';
import { gunImg } from './thumbs';

export const modeRef: { v: GameMode } = { v: 'rampage' };
/** The two ways to play a place. Which words they wear depends on whether something there shoots back. */
export function modeSeg(about: () => Step | Act | null) {
  const s = seg<GameMode>('Mode', [['rampage', 'RAMPAGE', ' '], ['free', 'FREE FIRE', 'No clock']], () => modeRef.v, (v) => { modeRef.v = v; }), txt = [...s.el.querySelectorAll('.btn-l')];
  const say = (i: number, a: string, b: string) => txt[i]!.replaceChildren(a, h('small', '', b));
  return { el: s.el, sync() { const x = about(), act = typeof x === 'number' ? x : x?.act ?? 1, id = typeof x === 'number' ? null : x?.id; if (act > 1) { say(0, words(act).mode.toUpperCase(), 'You can die'); say(1, 'FREE FIRE', 'You cannot'); } else { say(0, 'RAMPAGE', !id ? 'On the clock' : clockOf(id) ? `${clockOf(id)} seconds` : 'Take your time'); say(1, 'FREE FIRE', 'No clock'); } s.sync(); } };
}
/** Start a place. The first time act two or three comes up, the news goes first. */
export function launch(game: GameApi, nav: Nav, id: LevelId, mode: GameMode, act: Act = 1) {
  act = actOf(id, act); if ((act === 2 && !game.save.invasion.met) || (act === 3 && !game.save.outbreak.met)) nav.go('interlude', { id, mode, act }); else game.play(id, mode === 'invasion' ? 'rampage' : mode, act);
}

export const ACTS: Record<Act, { name: string; sub: () => string }> = { 1: { name: 'ACT ONE', sub: () => 'WRECK IT' }, 2: { name: words(2).act, sub: () => words(2).tag }, 3: { name: words(3).act, sub: () => words(3).tag } }, PLACES: Record<Act, readonly LevelId[]> = { 1: ACT_ONE, 2: ACT_TWO, 3: ACT_THREE };
/** Rank, money to spend and the bar to the cheapest gun it does not cover yet. */
export function careerPanel(game: GameApi) {
  const rank = h('b', 'cr-rank'), cash = h('b', 'cr-cash'), fill = h('i'), next = h('span', 'cr-next'), tour = h('span', 'cr-next cr-act');
  const el = h('div', 'career', h('div', 'cr-top', rank, cash), h('div', 'bar', fill), next, tour);
  const sync = () => {
    const c = game.save.cash, shop = forSale(game.save), want = shop.find((id) => PRICES[id] > c), can = shop.filter((id) => PRICES[id] <= c).pop(), name = (id: string) => h('b', '', game.displayName(id));
    const act = lastActOpen(game.save), all = PLACES[act], n = all.filter((id) => beaten(game.save, id, act)).length; tour.textContent = `${ACTS[act].name}: ${n} of ${all.length} ${act > 1 ? words(act).taken.toLowerCase() : 'condemned'}`;
    rank.textContent = game.rank().name; cash.textContent = money(c); fill.style.transform = `scaleX(${want ? Math.max(0.02, c / PRICES[want]) : 1})`;
    next.replaceChildren(...(game.save.settings.unlockAll ? ['Everything unlocked. We saw nothing.'] : !shop.length ? ['You own one of everything. Now buy the second ones.'] : [...(can ? ['You can afford: ', name(can), '. '] : []), ...(want ? [can ? 'Then: ' : 'Next: ', name(want), ` in ${money(PRICES[want] - c)}`] : [])]));
  };
  return { el, sync };
}

const fsEl = () => document.fullscreenElement ?? (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement;
const rootEl = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
export const canFullscreen = () => !!((document.fullscreenEnabled || (document as unknown as { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled) && (rootEl.requestFullscreen || rootEl.webkitRequestFullscreen));
export function toggleFullscreen() {
  try {
    if (fsEl()) void (document.exitFullscreen?.() as Promise<void> | undefined)?.catch(() => {});
    else if (rootEl.requestFullscreen) void rootEl.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {})).catch(() => {});
    else rootEl.webkitRequestFullscreen?.();
  } catch { /* embedded page without permission */ }
}
const isIphone = () => /iPhone|iPod/.test(navigator.userAgent) && !(navigator as unknown as { standalone?: boolean }).standalone;

export function homeScreen(game: GameApi, nav: Nav): Screen {
  const mark = h('div', 'home-logo'); mark.innerHTML = logo(); const career = careerPanel(game), up = () => nextUp(game.save), mode = modeSeg(up), where = h('small', 'play-w');
  const play = btn('PLAY', 'primary play-b', () => { const n = up(); if (n) launch(game, nav, n.id, modeRef.v, n.act); else nav.go('levels'); }, { icon: 'play', auto: true, sub: ' ' }); play.querySelector('small')!.replaceWith(where);
  const gunSlot = h('span', 'guns-pic'), guns = btn('GUN SHOP', 'slab guns-b', () => nav.go('guns')); guns.append(gunSlot); const gunName = h('small'); guns.querySelector('.btn-l')!.append(gunName);
  const foot = h('div', 'home-foot', btn('LEVELS', 'slab', () => nav.go('levels'), { icon: 'map' }), btn('GUNSMITH', 'slab', () => game.openGunsmith(), { icon: 'wrench' }));
  const tiny = h('div', 'home-tiny', btn('SETTINGS', 'ghost', () => nav.go('settings'), { icon: 'gear' }), btn('HOW TO PLAY', 'ghost', () => nav.go('how'), { icon: 'help' }), canFullscreen() && btn('', 'ghost fs', toggleFullscreen, { icon: 'full', aria: 'Toggle fullscreen' }));
  const tip = isIphone() && h('p', 'ios-tip', icon('share'), h('span', '', 'For full screen: Share, then Add to Home Screen.'));
  const el = h('section', 'screen home', h('div', 'home-a', mark, h('p', 'tag', 'Big guns. Loud guns. Guns bolted to other guns.'), career.el), h('div', 'home-b', play, mode.el, guns, foot, tiny, tip));
  return { el, show() {
    career.sync(); mode.sync(); const n = up(); where.textContent = n ? `${n.act > 1 ? `Act ${n.act === 2 ? 'two' : 'three'}: ` : ''}${game.displayName(n.id)}` : 'Pick a place. Any place'; const b = game.save.builds.find((x) => x.id === game.save.equipped) ?? game.save.builds[0]!; gunName.textContent = b.name; gunSlot.replaceChildren(gunImg(b));
  } };
}

export const starRow = (n: number, cls = '') => { const e = h('span', `stars ${cls}`); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n} of 3 stars`); e.innerHTML = [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${iconSvg('star')}</i>`).join(''); return e; };
export function levelsScreen(game: GameApi, nav: Nav): Screen {
  let act: Act = 1; const mode = modeSeg(() => act), grid = h('div', 'lv-grid'), tabs = h('div', 'lv-tabs'), p = page('levels', 'PICK A PLACE TO RUIN', nav, tabs, grid), title = p.head.querySelector('.pg-title')!; p.head.append(mode.el); tabs.setAttribute('role', 'tablist');
  const nope = (b: HTMLElement) => { game.audio.play('dry_fire', { gain: 0.6 }); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); };
  const card = (l: LevelDef) => {
    const ok = isOpen(game.save, l.id, act), r = recordOf(game.save, l.id, act), before = stepBefore(l.id, act), art = h('span', 'lv-art'), name = before ? game.displayName(before.id) : 'the last one'; art.style.background = l.poster;
    const b = h('button', `lv ${ok ? '' : 'locked'} ${act > 1 ? 'inv' : ''} ${act === 3 ? 'fun' : ''} ${r?.cleared ? 'clear' : ''}`, art, h('span', 'lv-txt', h('b', 'lv-name', l.name), h('span', 'lv-blurb', act > 1 && l.id !== 'mars' ? (act === 3 && DAMP[l.id]) || words(act).blurb : l.blurb), ok && medalList(medalsAt(game, act, l.id), 'card'),
      ok ? h('span', 'lv-rec', starRow(r?.stars ?? 0), h('span', '', act > 1 && game.checkpoint(l.id, 'invasion', act) ? 'Checkpoint: the final boss' : r ? `Best ${money(r.best)}` : act > 1 ? words(act).fresh : l.id === 'downtown' ? 'Still intact. No clock' : isLate(game.save, { id: l.id, act }) ? 'New. Still intact' : 'Still intact')) : h('span', 'lv-rec', h('span', 'lv-price', icon('lock'), act > 1 ? h('span', '', `Clear ${name}`, h('small', '', `or 90% of the ${words(act).foes} in it. Not for sale`)) : h('span', '', `3 stars in ${name}`, h('small', '', `or earn ${money(Math.max(0, LEVEL_GOAL[l.id] - game.save.career))} more`))))));
    b.type = 'button'; b.style.setProperty('--ac', l.accent); b.onclick = () => { if (ok) { game.audio.play('ui_click'); launch(game, nav, l.id, modeRef.v, act); } else nope(b); };
    if (ok && l.id === game.save.lastLevel) b.dataset.auto = '1'; if (!ok) b.setAttribute('aria-disabled', 'true'); return b;
  };
  /** Before downtown falls nobody hears what act two is. */
  const teaser = () => { const b = h('button', 'lv-tease', h('b', '', 'ACT TWO: ???'), h('span', '', `Finish ${game.displayName('downtown')} first. Ignore the humming.`)); b.type = 'button'; b.onclick = () => nope(b); return b; };
  const paint = () => {
    const two = actTwoOpen(game.save); if (!actIsOpen(game.save, act)) act = 1; mode.sync(); title.textContent = act > 1 ? words(act).pick : 'PICK A PLACE TO RUIN';
    tabs.replaceChildren(...([1, 2, 3] as const).map((a) => { const shut = !actIsOpen(game.save, a), all = PLACES[a], got = all.reduce((n, id) => n + (recordOf(game.save, id, a)?.stars ?? 0), 0), b = btn(ACTS[a].name, `lv-tab ${shut ? 'shut' : ''}`, () => { if (shut) { nope(b); return; } act = a; paint(); p.scroll.scrollTop = 0; }, { sub: shut ? '???' : h('span', '', h('span', 'lv-tag', `${ACTS[a].sub()} `), h('span', 'lv-got', icon('star'), `${got}/${all.length * 3}`)), icon: shut ? 'lock' : undefined, sfx: shut ? null : 'ui_click' }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(a === act)); return b; }));
    grid.replaceChildren(...PLACES[act].map((id) => card(game.levels.find((l) => l.id === id)!)), ...(two ? [] : [teaser()]));
    if (!grid.querySelector('[data-auto]')) grid.querySelector<HTMLElement>('.lv:not(.locked)')!.dataset.auto = '1';
  };
  return { el: p.el, show() { const last = game.save.lastAct ?? 1, up = nextUp(game.save), late = Math.max(last, up && up.act > last && !!game.save.levels.downtown ? up.act : 1) as Act; act = actIsOpen(game.save, late) ? late : 1; paint(); p.scroll.scrollTop = 0; } };
}

const key = (...k: string[]) => h('span', 'keys', ...k.map((x) => h('kbd', '', x)));
export function howScreen(game: GameApi, nav: Nav): Screen {
  const rows = (list: [Node, string][], cls = '') => h('dl', `how-l ${cls}`, ...list.flatMap(([a, b]) => [h('dt', '', a), h('dd', '', b)]));
  const t = (s: 'fire' | 'aim' | 'reload' | 'swap' | 'hand' | 'spin' | 'grenade' | 'drop' | 'group') => h('span', 'keys', h('kbd', 'kb-i', icon(s)));
  const back = h('p', '', 'If anything shoots back: keep moving, and stop getting hit for four seconds. You mend. They do not.'), grows = h('div', 'how-c how-g3', h('h3', '', 'IF IT GROWS'), rows([[h('b', '', 'AIM'), 'Shoot the bright, soft part. The rest is padding. Soft kills close together pay up to three times as much.'], [h('b', '', 'MOVE'), 'Cracked floor, dust and puddles all have an edge. Stand on the other side of it.'], [h('b', '', 'CHOOSE'), 'Something at the back is mending the others and planting more. That one first.'], [h('b', '', 'TIME IT'), 'Leapers go flat if you hit them in the air. Lobbed things can be shot down. Round things burst: let them do it near their friends.']])), rules = h('div', 'how-c', h('h3', '', 'THE JOB'), h('p', '', 'Everything here is an object. Destroy the objects.'), h('p', '', 'Keep the combo alive: something new every three seconds. Every five kills adds another multiplier, up to five.'), h('p', '', 'Wreck 35%, 65% and 90% of a place for its three stars. Three stars open the next place at once. All damage is money for the gun shop.'), h('p', '', 'The clock gives you 90 seconds at first and 80 later on. Free Fire has no clock, and no medals.'), back, h('p', '', 'At the Gunsmith, guns fit on guns. Those guns also have rails. You need one of your own for every gun you bolt on, and a second one to hold a pair.'));
  const b = (x: string) => h('b', '', x), aimed = h('div', 'how-c how-g3', h('h3', '', 'AIM, THEN SHOOT'), rows([[b('HITS'), 'Accuracy counts quarter seconds, not bullets: hit something and it was a good one. 65% pays 5% extra at the end, 85% pays 10%.'], [b('SKEET'), 'Break something in mid-air and it pays half as much again. Making it fly yourself does not count.'], [b('MEDALS'), 'Three per place, each paid once. Win them one at a time if you like.'], [b('WEIGHT'), 'Over 8 kilos, a gun makes you walk, aim and swap slower. It hits exactly as hard.']]));
  const amber = h('div', 'how-c how-g3', h('h3', '', 'IF IT SHOOTS BACK'), rows([[b('AMBER'), 'Shoot whatever glows amber. That does three times the damage. Everywhere else is plated, and hosing it down hardly helps.'], [b('COMBO'), 'In a fight, plain kills stop at x3. Weak spots and mid-air kills go on to x5.'], [b('UNTOUCHED'), 'A wave without a scratch pays half as much again.']]));
  const desk = h('div', 'how-c', h('h3', '', 'KEYBOARD AND MOUSE'), rows([[key('W', 'A', 'S', 'D'), 'Walk. Shift runs'], [key('LMB'), 'Fire'], [key('RMB'), 'Aim'], [key('T', 'MMB'), 'Under-barrel launcher, or fuel without the fire'], [key('R'), 'Reload, theatrically'], [key('Tab'), 'All your guns'], [key('Q', 'E', '1-9'), 'Swap guns'], [key('V'), 'Change your grip'], [key('F'), 'Show off'], [key('X'), 'Choose which guns fire'], [key('G'), 'Gunsmith'], [key('P', 'Esc'), 'Pause']]));
  const touch = h('div', 'how-c', h('h3', '', 'TOUCH'), rows([[key('LEFT'), 'Drag to walk. Push to the edge to run'], [key('RIGHT'), 'Drag to look'], [t('fire'), 'Fire. Drag it to aim while firing'], [t('aim'), 'Aim, on and off'], [t('grenade'), 'Under-barrel launcher'], [t('drop'), 'Fuel without the fire'], [t('reload'), 'Reload'], [t('swap'), 'All your guns. Hold for the last one'], [t('hand'), 'Change your grip'], [t('spin'), 'Show off'], [t('group'), 'Choose which guns fire']], 'how-t'));
  const p = page('how', 'HOW TO PLAY', nav, h('div', 'how-g', rules, aimed, amber, grows, ...(isCoarse() ? [touch, desk] : [desk, touch]))); return { el: p.el, show() { back.hidden = amber.hidden = !game.save.invasion.seen && !actTwoOpen(game.save); grows.hidden = !game.save.outbreak.seen; p.scroll.scrollTop = 0; } };
}
