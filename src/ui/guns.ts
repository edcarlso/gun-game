import { UNLOCKS, type WeaponId } from '../core/catalog';
import type { GameApi, GunBuild } from '../core/types';
import { icon } from './icons';
import { btn, clamp01, h, money, page, type Nav, type Screen } from './dom';
import { gunImg, portrait, stockBuild, taglineOf, type GunStats } from './thumbs';

const log = (v: number, lo: number, hi: number) => clamp01(Math.log(Math.max(v, lo) / lo) / Math.log(hi / lo) * 0.94 + 0.06);
const BARS: [string, (s: GunStats) => number, (s: GunStats) => string][] = [
  ['Hurt', (s) => log(s.hurt, 10, 6000), (s) => Math.round(s.hurt).toLocaleString('en-US')],
  ['Hurry', (s) => log(s.speed, 30, 9000), (s) => `${Math.round(s.speed).toLocaleString('en-US')}/min`],
  ['Rounds', (s) => log(s.mag, 1, 2000), (s) => s.mag.toLocaleString('en-US')],
  ['Kick', (s) => log(s.kick, 0.3, 60), (s) => (s.kick < 1.2 ? 'polite' : s.kick < 3 ? 'firm' : s.kick < 8 ? 'rude' : s.kick < 20 ? 'chiropractic' : 'see a doctor')],
];
/** The armoury: everything owned, then the ladder of what is coming. */
export function gunsScreen(game: GameApi, nav: Nav): Screen {
  const pic = h('div', 'gd-pic'), name = h('h3', 'gd-name'), tag = h('p', 'gd-tag'), note = h('span', 'gd-note');
  const bars = BARS.map(([n]) => { const f = h('i'), v = h('span', 'st-v'); return { el: h('div', 'st', h('span', 'st-n', n), h('div', 'bar', f), v), f, v }; });
  let shown: GunBuild | null = null;
  const custom = btn('CUSTOMISE', 'primary', () => { if (shown) game.openGunsmith(shown.id); }, { icon: 'wrench' });
  const detail = h('aside', 'gd', pic, h('div', 'gd-info', name, tag, h('div', 'gd-stats', ...bars.map((b) => b.el)), h('div', 'gd-act', custom, note))), grid = h('div', 'gn-grid'), p = page('guns', 'GUNS', nav, grid); p.el.insertBefore(detail, p.scroll);
  const show = (b: GunBuild) => {
    shown = b; name.textContent = b.name; tag.textContent = b.custom ? 'Your own work. No warranty, expressed or implied.' : taglineOf(b.id.slice(6)); pic.replaceChildren(gunImg(b));
    portrait(b, (c) => { if (shown !== b) return; BARS.forEach(([, f, v], i) => { bars[i]!.f.style.transform = `scaleX(${f(c.stats)})`; bars[i]!.v.textContent = v(c.stats); }); note.textContent = c.stats.barrels > 1 ? `${c.stats.barrels} guns in one gun` : ''; });
  };
  const sync = () => { for (const c of grid.querySelectorAll<HTMLElement>('.gn[data-id]')) { const on = c.dataset.id === game.save.equipped; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); } };
  const own = (b: GunBuild) => {
    const c = h('button', `gn ${b.custom ? 'custom' : ''}`, h('span', 'gn-pic', gunImg(b)), h('span', 'gn-name', b.name), h('span', 'gn-eq', icon('check'), 'IN HAND')); c.type = 'button'; c.dataset.id = b.id;
    c.onclick = () => { if (game.save.equipped !== b.id) { game.equip(b.id); game.audio.play('slide_release', { gain: 0.7 }); } else game.audio.play('ui_click'); show(b); sync(); }; if (b.id === game.save.equipped) c.dataset.auto = '1'; return c;
  };
  return { el: p.el, show() {
    const locked = UNLOCKS.filter((u) => u.type === 'weapon' && !game.unlocked(u.id));
    grid.replaceChildren(...game.save.builds.map(own), ...(locked.length ? [h('h3', 'gn-sep', 'NOT YOURS YET')] : []),
      ...locked.map((u, i) => h('div', `gn locked ${i === 0 ? 'next' : ''}`, h('span', 'gn-pic', gunImg(stockBuild(u.id as WeaponId), 'sil')), h('span', 'gn-name', i === 0 ? game.displayName(u.id) : '???'), h('span', 'gn-eq', icon('lock'), money(u.at)))));
    const b = game.save.builds.find((x) => x.id === game.save.equipped) ?? game.save.builds[0]!; show(b); sync(); grid.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  } };
}
