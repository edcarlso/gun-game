import { PRICES, type WeaponId } from '../core/catalog';
import { forSale, ownedOf } from '../core/shop';
import type { GameApi, GunBuild } from '../core/types';
import { scales } from '../gunsmith/tree';
import { icon } from './icons';
import { btn, clamp01, h, money, page, type Nav, type Screen } from './dom';
import { gunImg, portrait, stockBuild, taglineOf, type GunStats } from './thumbs';

const log = (v: number, lo: number, hi: number) => clamp01(Math.log(Math.max(v, lo) / lo) / Math.log(hi / lo) * 0.94 + 0.06);
const BARS: [string, (s: GunStats) => number, (s: GunStats) => string][] = [
  ['Hurt', (s) => log(s.hurt, 10, 6000), (s) => Math.round(s.hurt).toLocaleString('en-US')],
  ['Hurry', (s) => log(s.speed, 30, 9000), (s) => `${Math.round(s.speed).toLocaleString('en-US')}/min`],
  ['Rounds', (s) => log(s.mag, 1, 2000), (s) => s.mag.toLocaleString('en-US')],
  ['Kick', (s) => log(s.kick, 0.3, 60), (s) => (s.kick < 1.2 ? 'polite' : s.kick < 3 ? 'firm' : s.kick < 8 ? 'rude' : s.kick < 20 ? 'chiropractic' : 'see a doctor')],
  ['Heft', (s) => 0.03 + scales(s.kg).load * 0.97, (s) => { const w = scales(s.kg); return `${s.kg < 10 ? s.kg.toFixed(1) : Math.round(s.kg)} kg${w.slow ? `, ${w.slow}% slower` : ''}`; }],
];
/** The gun shop: everything owned, then everything for sale. Each purchase is one copy. */
export function gunsScreen(game: GameApi, nav: Nav): Screen {
  const pic = h('div', 'gd-pic'), name = h('h3', 'gd-name'), tag = h('p', 'gd-tag'), note = h('span', 'gd-note'), cash = h('b', 'cr-cash gn-cash');
  const bars = BARS.map(([n]) => { const f = h('i'), v = h('span', 'st-v'); return { el: h('div', 'st', h('span', 'st-n', n), h('div', 'bar', f), v), f, v }; });
  let shown: GunBuild | null = null;
  const custom = btn('CUSTOMISE', 'primary', () => { if (shown) game.openGunsmith(shown.id); }, { icon: 'wrench' }), buy = btn('BUY', '', () => purchase(), { sfx: null }), buyL = buy.querySelector('.btn-l')!;
  const detail = h('aside', 'gd', pic, h('div', 'gd-info', name, tag, h('div', 'gd-stats', ...bars.map((b) => b.el)), h('div', 'gd-act', custom, buy), note)), grid = h('div', 'gn-grid'), p = page('guns', 'GUN SHOP', nav, grid); p.el.insertBefore(detail, p.scroll); p.head.append(cash);
  /** The factory gun on show, or null for a contraption. */
  const model = () => (shown && !shown.custom ? (shown.id.slice(6) as WeaponId) : null);
  const show = (b: GunBuild) => {
    shown = b; name.textContent = b.name; tag.textContent = b.custom ? 'Your own work. No warranty, expressed or implied.' : taglineOf(b.id.slice(6)); pic.replaceChildren(gunImg(b));
    const id = model(), have = id ? ownedOf(game.save, id) : 0, price = id ? PRICES[id] : 0, short = price - game.save.cash;
    custom.hidden = !!id && !have; buy.hidden = !id || have === Infinity; buy.className = `btn ${have ? 'slab' : 'primary'}${short > 0 ? ' poor' : ''}`; buyL.replaceChildren(have ? 'BUY ANOTHER' : 'BUY IT', h('small', '', short > 0 ? `${money(price)}, you need ${money(short)} more` : money(price)));
    const own = !have || have === Infinity ? '' : have === 1 ? 'You own one. A second one lets you hold a pair or bolt it on.' : `You own ${have}.`; note.textContent = own;
    portrait(b, (c) => { if (shown !== b) return; BARS.forEach(([, f, v], i) => { bars[i]!.f.style.transform = `scaleX(${f(c.stats)})`; bars[i]!.v.textContent = v(c.stats); }); if (c.stats.barrels > 1 && b.custom) note.textContent = `${c.stats.barrels} guns in one gun`; });
  };
  function purchase() {
    const id = model(); if (!id) return; if (PRICES[id] > game.save.cash) { game.audio.play('dry_fire', { gain: 0.6 }); buy.classList.remove('nope'); void buy.offsetWidth; buy.classList.add('nope'); return; }
    const first = !ownedOf(game.save, id); if (!game.buy(new Map([[id, 1]]))) return; if (first) { game.equip(`stock:${id}`); game.audio.play('slide_release', { gain: 0.7 }); } paint(`stock:${id}`, first);
  }
  const sync = () => { for (const c of grid.querySelectorAll<HTMLElement>('.gn[data-id]')) { const on = c.dataset.id === game.save.equipped; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); c.classList.toggle('look', c.dataset.id === shown?.id); } };
  const own = (b: GunBuild) => {
    const n = b.custom ? 0 : ownedOf(game.save, b.id.slice(6) as WeaponId), c = h('button', `gn ${b.custom ? 'custom' : ''}`, h('span', 'gn-pic', gunImg(b)), h('span', 'gn-name', b.name, n > 1 && n < Infinity && h('small', '', ` ×${n}`)), h('span', 'gn-eq', icon('check'), 'IN HAND')); c.type = 'button'; c.dataset.id = b.id;
    c.onclick = () => { if (game.save.equipped !== b.id) { game.equip(b.id); game.audio.play('slide_release', { gain: 0.7 }); } else game.audio.play('ui_click'); show(b); sync(); }; if (b.id === game.save.equipped) c.dataset.auto = '1'; return c;
  };
  const sale = (id: WeaponId) => {
    const b = { ...stockBuild(id), name: game.displayName(id) }, poor = PRICES[id] > game.save.cash, c = h('button', `gn sale ${poor ? 'poor' : ''}`, h('span', 'gn-pic', gunImg(b)), h('span', 'gn-name', b.name), h('span', 'gn-price', money(PRICES[id]))); c.type = 'button'; c.dataset.id = b.id;
    c.onclick = () => { game.audio.play('ui_click'); show(b); sync(); }; return c;
  };
  function paint(id = game.save.equipped, scroll = true) {
    const left = forSale(game.save), top = p.scroll.scrollTop; cash.textContent = game.save.settings.unlockAll ? 'ON THE HOUSE' : money(game.save.cash);
    grid.replaceChildren(...game.save.builds.map(own), ...(left.length ? [h('h3', 'gn-sep', 'FOR SALE')] : []), ...left.map(sale), h('p', 'gn-tip', 'Scopes, mounts and other parts are sold at the Gunsmith, where they get fitted.'));
    const b = game.save.builds.find((x) => x.id === id) ?? (left.includes(id.slice(6) as WeaponId) ? { ...stockBuild(id.slice(6) as WeaponId), name: game.displayName(id.slice(6)) } : game.save.builds[0]!); show(b); sync();
    if (scroll) grid.querySelector('.look')?.scrollIntoView({ block: 'nearest' }); else p.scroll.scrollTop = top;
  }
  return { el: p.el, show(arg) { paint(typeof arg === 'string' ? `stock:${arg}` : undefined); } };
}
