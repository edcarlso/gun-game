import type { WeaponId } from '../core/catalog';
import type { GameApi, GunBuild } from '../core/types';
import { attrs, btn, h } from './dom';
import { gunImg, holdThumbs } from './thumbs';

type Shelf = 'recent' | 'builds' | 'small' | 'rifles' | 'shotguns' | 'mg' | 'boom';
const SHELVES: [Shelf, string, string][] = [['recent', 'LAST USED', ''], ['builds', 'YOUR BUILDS', 'BUILDS'], ['small', 'PISTOLS AND SMGS', 'PISTOLS'], ['rifles', 'RIFLES', 'RIFLES'], ['shotguns', 'SHOTGUNS', 'SHOTGUNS'], ['mg', 'MACHINE GUNS', 'MACHINE'], ['boom', 'BOOM AND FIRE', 'BOOM']];
const SHELF: Record<WeaponId, Shelf> = {
  pistol_9mm: 'small', revolver_357: 'small', hand_cannon: 'small', uzi: 'small', smg_mp5: 'small', tommy_gun: 'small',
  rifle_22: 'rifles', lever_action: 'rifles', rifle_ar: 'rifles', rifle_ak: 'rifles', sniper_bolt: 'rifles', sniper_50: 'rifles', elephant_gun: 'rifles',
  shotgun_pump: 'shotguns', shotgun_db: 'shotguns', shotgun_auto: 'shotguns', lmg_belt: 'mg', hmg_50: 'mg', minigun: 'mg', gau8: 'mg',
  launcher_underbarrel: 'boom', launcher_grenade: 'boom', bazooka: 'boom', mk19: 'boom', recoilless: 'boom', quad_rocket: 'boom', flamethrower: 'boom', davy_junior: 'boom', davy_crockett: 'boom',
};
const shelfOf = (b: GunBuild): Shelf => (b.id.startsWith('stock:') ? SHELF[b.id.slice(6) as WeaponId] ?? 'boom' : 'builds');
/** Below this the whole rack fits on a phone, so filters and headings would only be in the way. */
const FEW = 9;

/** Every gun you own as pictures, one tap away. The run is frozen while it is open. */
export function createRack(game: GameApi) {
  const chips = h('div', 'rk-chips'), body = h('div', 'rk-body scroll'), el = attrs(h('div', 'rack', h('div', 'rk-top', chips, btn('', 'icon-b rk-x', () => close(), { icon: 'x', aria: 'Close', sfx: 'ui_back' })), body), { role: 'dialog', 'aria-label': 'Pick a gun' });
  let open = false, only: Shelf | null = null; el.hidden = true;

  function tile(b: GunBuild) {
    const on = b.id === game.save.equipped, fresh = !game.save.recent?.includes(b.id), t = h('button', `rk-t ${on ? 'on' : ''}`, gunImg(b), h('span', '', b.name), fresh && h('i', 'rk-new', 'NEW')); t.type = 'button'; t.dataset.id = b.id; if (on) t.dataset.auto = '1';
    t.onclick = () => { if (!on) game.equip(b.id); else game.audio.play('ui_back'); close(); }; return t;
  }
  function paint() {
    const all = game.save.builds, by = new Map<Shelf, GunBuild[]>(); for (const b of all) { const s = shelfOf(b), l = by.get(s); if (l) l.push(b); else by.set(s, [b]); } by.get('builds')?.reverse();
    const few = all.length <= FEW; chips.hidden = few; body.scrollTop = 0; if (only && !by.has(only)) only = null;
    if (few) { body.replaceChildren(h('div', 'rk-g', ...all.map(tile))); return; }
    // New guns lead, then what was in hand before this one.
    const seen = game.save.recent ?? [], recent = [...all.filter((b) => !seen.includes(b.id)).reverse(), ...seen.filter((id) => id !== game.save.equipped).map((id) => all.find((b) => b.id === id)).filter((b): b is GunBuild => !!b)].slice(0, 5); by.set('recent', recent);
    chips.replaceChildren(...[null, ...SHELVES.filter(([s]) => s !== 'recent' && by.has(s)).map(([s]) => s)].map((s) => { const c = btn(s ? SHELVES.find((x) => x[0] === s)![2] : 'ALL', 'rk-c', () => { only = s; paint(); }); c.setAttribute('aria-pressed', String(only === s)); return c; }));
    body.replaceChildren(...SHELVES.filter(([s]) => by.get(s)?.length && (!only || s === only)).flatMap(([s, name]): HTMLElement[] => { const g = h('div', `rk-g ${s}`, ...by.get(s)!.map(tile)); return only ? [g] : [h('h4', 'rk-h', name), g]; }));
  }
  function show() { if (open) return; open = true; only = null; el.hidden = false; game.chooseGun(true); paint(); holdThumbs(false); game.audio.play('ui_click'); }
  /** `quiet`: the game is already leaving the run, so don't hand control back. */
  function close(quiet = false) { if (!open) return; open = false; el.hidden = true; body.replaceChildren(); holdThumbs(true); if (!quiet) game.chooseGun(false); }
  el.addEventListener('pointerdown', (e) => { if (e.target === body || (e.target as Element).classList.contains('rk-g')) { e.preventDefault(); } });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (!open) return; const c = e.code; if (c === 'Tab' || c === 'Escape' || c === 'KeyB') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); }
    else if (/^Digit[1-9]$/.test(c)) { const b = game.save.builds[+c[5]! - 1]; if (b) { if (b.id !== game.save.equipped) game.equip(b.id); close(); } }
  }, true);
  return { el, show, close, get open() { return open; } };
}
