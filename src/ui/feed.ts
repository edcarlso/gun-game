import type { WeaponId, Unlock } from '../core/catalog';
import type { GameApi } from '../core/types';
import { icon } from './icons';
import { calm, h } from './dom';
import { gunImg, peek, stockBuild } from './thumbs';

type Kind = 'combo' | 'style' | 'warn' | 'star';
type Item = { t: 'say'; title: string; sub?: string; kind: Kind } | { t: 'got'; list: Unlock[] };
const POOL = 24, POP_MS = [620, 760, 950, 1300];

/** Things that appear, shout and leave: money pops, banners, unlock toasts. */
export function createFeed(game: GameApi) {
  const pops = Array.from({ length: POOL }, () => {
    const e = h('span', 'pop'), t = document.createTextNode(''); e.append(t); e.style.opacity = '0'; let tier = -1;
    // One compiled animation per element, replayed for ever: nothing is allocated while money rains.
    const a = e.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%,-70%) scale(1.25)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%,-90%) scale(1)', offset: 0.3 }, { opacity: 1, transform: 'translate(-50%,-150%) scale(1)', offset: 0.72 }, { opacity: 0, transform: 'translate(-50%,-210%) scale(.92)' }], { duration: 700, easing: 'ease-out' }); a.cancel();
    return { e, end: 0, show(x: number, y: number, s: string, k: number, now: number) { t.data = s; if (k !== tier) { tier = k; e.className = `pop p${k}`; a.effect!.updateTiming({ duration: POP_MS[k]! }); } e.style.translate = `${x | 0}px ${y | 0}px`; a.currentTime = 0; a.play(); this.end = now + POP_MS[k]! * 0.6; } };
  });
  const layer = h('div', 'pops', ...pops.map((p) => p.e)), big = h('div', 'banner'), style = h('div', 'stylish'), el = h('div', 'feed', layer, big, style);
  big.setAttribute('role', 'status'); big.hidden = style.hidden = true;
  let at = 0, jit = 0, q: Item[] = [], busy = 0, t1 = 0, t2 = 0;

  function pop(x: number, y: number, text: string, tier: 0 | 1 | 2 | 3) {
    const now = performance.now(); let k = at; for (let i = 0; i < POOL; i++) { const j = (at + i) % POOL; if (pops[j]!.end < now) { k = j; break; } } at = (k + 1) % POOL; jit = (jit + 1) % 5;
    const m = 24 + text.length * 4; pops[k]!.show(Math.min(innerWidth - m, Math.max(m, x + (jit - 2) * 9)), Math.min(innerHeight - 40, Math.max(70, y - ((jit * 3) % 5) * 7)), text, tier, now);
  }
  function announce(title: string, sub?: string, kind: Kind = 'star') {
    if (kind === 'style') { style.textContent = title; style.hidden = false; slam(style, 1.7); clearTimeout(t2); t2 = window.setTimeout(() => { style.hidden = true; }, 1150); return; }
    const it: Item = { t: 'say', title, sub, kind }; if (kind === 'warn') q.unshift(it); else q.push(it); if (q.length > 5) q.splice(1, q.length - 5); pump(kind === 'warn');
  }
  function unlock(u: Unlock) {
    // Several small parts often land together: they share one toast.
    const last = q[q.length - 1]; if (u.type === 'attachment' && last?.t === 'got' && last.list[0]!.type === 'attachment') last.list.push(u); else q.push({ t: 'got', list: [u] }); setTimeout(() => pump(), 0);
  }
  const slam = (e: HTMLElement, s: number) => { if (!calm()) e.animate([{ transform: `scale(${s}) skewX(-14deg)`, opacity: 0 }, { transform: 'scale(.94) skewX(3deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: 'ease-out' }); };
  function pump(cut = false) {
    if (busy && !cut) return; clearTimeout(t1); const it = q.shift(); if (!it) { busy = 0; big.hidden = true; return; }
    busy = 1; let ms = 1700;
    if (it.t === 'say') { big.className = `banner b-${it.kind}`; big.replaceChildren(h('b', it.title.length > 16 ? 'long' : '', it.title), ...(it.sub ? [h('span', '', it.sub)] : [])); if (q.length) ms = 1000; }
    else {
      const u = it.list[0]!, gun = u.type === 'weapon', many = it.list.length > 1, pic = h('span', 'un-pic'); big.className = `banner b-got g-${u.type}`; ms = gun ? 2900 : 2000; if (q.length > 1) ms *= 0.6;
      if (gun && peek(stockBuild(u.id as WeaponId))) pic.append(gunImg(stockBuild(u.id as WeaponId))); else pic.append(icon(gun ? 'gun' : u.type === 'level' ? 'map' : u.type === 'perk' ? 'perk' : 'part'));
      const slot = game.save.builds.findIndex((b) => b.id === `stock:${u.id}`), how = gun ? (game.input.touch ? 'Hold SWAP to grab it' : slot >= 0 && slot < 9 ? `Press ${slot + 1} to grab it` : 'Press E to swap') : u.type === 'level' ? 'Now accepting visitors' : u.type === 'perk' ? (u.id === 'perk_mount' ? 'Guns may now be attached to guns' : 'One for each hand') : 'Fit at the Gunsmith';
      big.replaceChildren(pic, h('span', 'un-t', h('small', '', gun ? 'NEW GUN' : u.type === 'level' ? 'NEW LEVEL' : u.type === 'perk' ? 'NEW LICENCE' : many ? 'NEW PARTS' : 'NEW PART'), h('b', '', it.list.map((x) => game.displayName(x.id)).join(', ')), h('span', '', how)));
    }
    big.hidden = false; slam(big, 1.9); t1 = window.setTimeout(() => { busy = 0; pump(); }, ms);
  }
  return { el, pop, announce, unlock, clear() { q = []; busy = 0; clearTimeout(t1); clearTimeout(t2); big.hidden = style.hidden = true; for (const p of pops) p.end = 0; } };
}
