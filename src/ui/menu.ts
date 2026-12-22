import { LEVEL_GOAL, LEVEL_IDS, PRICES } from '../core/catalog';
import { forSale, isOpen, levelBefore } from '../core/shop';
import type { GameApi, GameMode, LevelDef } from '../core/types';
import { icon, iconSvg } from './icons';
import { logo } from './logo';
import { btn, h, isCoarse, money, page, seg, type Nav, type Screen } from './dom';
import { gunImg } from './thumbs';

export const modeRef: { v: GameMode } = { v: 'rampage' };
export const modeSeg = () => seg<GameMode>('Mode', [['rampage', 'RAMPAGE', '90 seconds'], ['free', 'FREE FIRE', 'No clock']], () => modeRef.v, (v) => { modeRef.v = v; });

/** Rank, money to spend and the bar to the cheapest gun it does not cover yet. */
export function careerPanel(game: GameApi) {
  const rank = h('b', 'cr-rank'), cash = h('b', 'cr-cash'), fill = h('i'), next = h('span', 'cr-next');
  const el = h('div', 'career', h('div', 'cr-top', rank, cash), h('div', 'bar', fill), next);
  const sync = () => {
    const c = game.save.cash, shop = forSale(game.save), want = shop.find((id) => PRICES[id] > c), can = shop.filter((id) => PRICES[id] <= c).pop(), name = (id: string) => h('b', '', game.displayName(id));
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
  const mark = h('div', 'home-logo'); mark.innerHTML = logo(); const career = careerPanel(game), mode = modeSeg();
  const only = () => { const l = game.levels.filter((x) => isOpen(game.save, x.id)); return l.length <= 1 ? (l[0] ?? game.levels[0]) : null; };
  const play = btn('PLAY', 'primary play-b', () => { const l = only(); if (l) game.play(l.id, modeRef.v); else nav.go('levels'); }, { icon: 'play', auto: true });
  const gunSlot = h('span', 'guns-pic'), guns = btn('GUN SHOP', 'slab guns-b', () => nav.go('guns')); guns.append(gunSlot); const gunName = h('small'); guns.querySelector('.btn-l')!.append(gunName);
  const foot = h('div', 'home-foot', btn('LEVELS', 'slab', () => nav.go('levels'), { icon: 'map' }), btn('GUNSMITH', 'slab', () => game.openGunsmith(), { icon: 'wrench' }));
  const tiny = h('div', 'home-tiny', btn('SETTINGS', 'ghost', () => nav.go('settings'), { icon: 'gear' }), btn('HOW TO PLAY', 'ghost', () => nav.go('how'), { icon: 'help' }), canFullscreen() && btn('', 'ghost fs', toggleFullscreen, { icon: 'full', aria: 'Toggle fullscreen' }));
  const tip = isIphone() && h('p', 'ios-tip', icon('share'), h('span', '', 'For full screen: Share, then Add to Home Screen.'));
  const el = h('section', 'screen home', h('div', 'home-a', mark, h('p', 'tag', 'Big guns. Loud guns. Guns bolted to other guns.'), career.el), h('div', 'home-b', play, mode.el, guns, foot, tiny, tip));
  return { el, show() {
    career.sync(); mode.sync(); const b = game.save.builds.find((x) => x.id === game.save.equipped) ?? game.save.builds[0]!; gunName.textContent = b.name; gunSlot.replaceChildren(gunImg(b));
  } };
}

export const starRow = (n: number, cls = '') => { const e = h('span', `stars ${cls}`); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n} of 3 stars`); e.innerHTML = [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${iconSvg('star')}</i>`).join(''); return e; };
export function levelsScreen(game: GameApi, nav: Nav): Screen {
  const mode = modeSeg(), grid = h('div', 'lv-grid'), p = page('levels', 'PICK A PLACE TO RUIN', nav, grid); p.head.append(mode.el);
  const card = (l: LevelDef) => {
    const ok = isOpen(game.save, l.id), r = game.save.levels[l.id], before = levelBefore(l.id), art = h('span', 'lv-art'); art.style.background = l.poster;
    const b = h('button', `lv ${ok ? '' : 'locked'}`, art, h('span', 'lv-txt', h('b', 'lv-name', l.name), h('span', 'lv-blurb', l.blurb),
      ok ? h('span', 'lv-rec', starRow(r?.stars ?? 0), h('span', '', r ? `Best ${money(r.best)}` : 'Still intact')) : h('span', 'lv-rec', h('span', 'lv-price', icon('lock'), h('span', '', `3 stars in ${before ? game.displayName(before) : 'the last one'}`, h('small', '', `or earn ${money(Math.max(0, LEVEL_GOAL[l.id] - game.save.career))} more`))))));
    b.type = 'button'; b.style.setProperty('--ac', l.accent);
    b.onclick = () => { if (ok) { game.audio.play('ui_click'); game.play(l.id, modeRef.v); } else { game.audio.play('dry_fire', { gain: 0.6 }); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } };
    if (ok && (l.id === game.save.lastLevel || !game.save.lastLevel)) b.dataset.auto = '1'; if (!ok) b.setAttribute('aria-disabled', 'true'); return b;
  };
  return { el: p.el, show() { mode.sync(); grid.replaceChildren(...[...game.levels].sort((a, b) => LEVEL_IDS.indexOf(a.id) - LEVEL_IDS.indexOf(b.id)).map(card)); p.scroll.scrollTop = 0; } };
}

const key = (...k: string[]) => h('span', 'keys', ...k.map((x) => h('kbd', '', x)));
export function howScreen(_game: GameApi, nav: Nav): Screen {
  const rows = (list: [Node, string][], cls = '') => h('dl', `how-l ${cls}`, ...list.flatMap(([a, b]) => [h('dt', '', a), h('dd', '', b)]));
  const t = (s: 'fire' | 'aim' | 'reload' | 'swap' | 'hand' | 'spin' | 'grenade' | 'group') => h('span', 'keys', h('kbd', 'kb-i', icon(s)));
  const rules = h('div', 'how-c', h('h3', '', 'THE JOB'), h('p', '', 'Everything here is an object. Destroy the objects.'), h('p', '', 'Keep the combo alive: something new every three seconds. Every five kills adds another multiplier, up to five.'), h('p', '', 'Wreck 35%, 65% and 90% of a place for its three stars. Three stars open the next place at once. All damage is money for the gun shop.'), h('p', '', 'At the Gunsmith, guns fit on guns. Those guns also have rails. You need one of your own for every gun you bolt on, and a second one to hold a pair.'));
  const desk = h('div', 'how-c', h('h3', '', 'KEYBOARD AND MOUSE'), rows([[key('W', 'A', 'S', 'D'), 'Walk. Shift runs'], [key('LMB'), 'Fire'], [key('RMB'), 'Aim'], [key('T', 'MMB'), 'Under-barrel launcher'], [key('R'), 'Reload, theatrically'], [key('Tab'), 'All your guns'], [key('Q', 'E', '1-9'), 'Swap guns'], [key('V'), 'Change your grip'], [key('F'), 'Show off'], [key('X'), 'Choose which guns fire'], [key('G'), 'Gunsmith'], [key('P', 'Esc'), 'Pause']]));
  const touch = h('div', 'how-c', h('h3', '', 'TOUCH'), rows([[key('LEFT'), 'Drag to walk. Push to the edge to run'], [key('RIGHT'), 'Drag to look'], [t('fire'), 'Fire. Drag it to aim while firing'], [t('aim'), 'Aim, on and off'], [t('grenade'), 'Under-barrel launcher'], [t('reload'), 'Reload'], [t('swap'), 'All your guns. Hold for the last one'], [t('hand'), 'Change your grip'], [t('spin'), 'Show off'], [t('group'), 'Choose which guns fire']], 'how-t'));
  const p = page('how', 'HOW TO PLAY', nav, h('div', 'how-g', rules, ...(isCoarse() ? [touch, desk] : [desk, touch]))); return { el: p.el, show() { p.scroll.scrollTop = 0; } };
}
