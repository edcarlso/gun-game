import { words } from '../core/words';
import { PRICES, type News, type WeaponId } from '../core/catalog';
import type { GameApi, MedalLine } from '../core/types';
import { icon } from './icons';
import { calm, h, money } from './dom';
import { gunImg, peek, stockBuild } from './thumbs';

type Kind = 'combo' | 'style' | 'warn' | 'star' | 'end';
type Item = { t: 'say'; title: string; sub?: string; kind: Kind } | { t: 'got'; n: News };
const POOL = 14, POP_MS = [620, 760, 950, 1300], ROWS = 5;
/** Font px per tier on a desktop and on a phone. */
const SIZE = [[18, 24, 34, 56], [15, 19, 25, 36]] as const;
const cash = (n: number) => '$' + n.toLocaleString('en-US'), sum = (s: string) => +s.replace(/[^\d.]/g, '') || 0;

/** Things that appear, shout and leave: money pops, bonus list, banners, unlock toasts. */
export function createFeed(game: GameApi) {
  const pops = Array.from({ length: POOL }, () => {
    const e = h('span', 'pop'), t = document.createTextNode(''); e.append(t); e.style.opacity = '0'; let look = -1;
    // One compiled animation per element, replayed for ever: nothing is allocated while money rains.
    const a = e.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%,-70%) scale(1.25)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%,-90%) scale(1)', offset: 0.3 }, { opacity: 1, transform: 'translate(-50%,-150%) scale(1)', offset: 0.72 }, { opacity: 0, transform: 'translate(-50%,-210%) scale(.92)' }], { duration: 700, easing: 'ease-out' }); a.cancel();
    return {
      e, end: 0, born: -1e9, x: 0, y: 0, w: 0, fs: 0, v: 0,
      show(x: number, y: number, s: string, k: number, fs: number, now: number) { t.data = s; if (k * 100 + fs !== look) { look = k * 100 + fs; e.className = `pop p${k}`; e.style.fontSize = `${fs}px`; a.effect!.updateTiming({ duration: POP_MS[k]! }); } e.style.translate = `${x | 0}px ${y | 0}px`; a.currentTime = 0; a.play(); this.end = now + POP_MS[k]! * 0.85; this.born = now; this.x = x; this.y = y; this.fs = fs; this.v = sum(s); this.w = s.length * fs * 0.3; },
      more(v: number) { this.v += v; t.data = cash(this.v); this.w = t.data.length * this.fs * 0.3; },
    };
  });
  type Pop = (typeof pops)[number];
  const rows = Array.from({ length: ROWS }, () => { const what = h('b'), n = h('i'), v = h('span'), e = h('div', 'bn', what, n, v); e.hidden = true; return { e, what, n, v, label: '', count: 0, total: 0, until: 0 }; }), bonuses = h('div', 'bonuses', ...rows.map((r) => r.e)); let sweep = 0, listR = 0, listT = 0, listB = 0;
  const layer = h('div', 'pops', ...pops.map((p) => p.e)), big = h('div', 'banner'), style = h('div', 'stylish'), el = h('div', 'feed', layer, bonuses, big, style);
  big.setAttribute('role', 'status'); big.hidden = style.hidden = true;
  let side = 1, q: Item[] = [], busy = 0, t1 = 0, t2 = 0, t3 = 0;

  /** Money floats up from whatever broke, but never through the crosshair, and a burst of breakage adds up instead of piling up. */
  function pop(x: number, y: number, text: string, tier: 0 | 1 | 2 | 3) {
    const m = /^(.+?) \+\$([\d,.]+)$/.exec(text); if (m) { bonus(m[1]!, sum(m[2]!)); return; }
    const now = performance.now(), W = innerWidth, H = innerHeight, phone = Math.min(W, H) < 500, fs = SIZE[phone ? 1 : 0]![tier], half = text.length * fs * 0.3, keep = phone ? 36 : 54, cx = W / 2, cy = H / 2, up = fs * 2.6;
    y = Math.min(H - 40, Math.max(70 + up, y));
    if (Math.abs(x - cx) < half + keep && y - up < cy + keep && y + fs > cy - keep) { side = Math.abs(x - cx) > 6 ? Math.sign(x - cx) : -side; x = cx + side * (half + keep + 4); }
    if (sweep && x - half < listR && y - up < listB && y > listT) x = listR + half + 6;
    x = Math.min(W - half - 8, Math.max(half + 8, x));
    let free: Pop | undefined, near: Pop | undefined, hit: Pop | undefined, live = 0, best = 1e9;
    for (const p of pops) {
      if (p.end < now) { free ??= p; continue; } live++; const dx = Math.abs(p.x - x), dy = p.y - y; if (dx + Math.abs(dy) * 2 < best) { best = dx + Math.abs(dy) * 2; near = p; }
      if (now - p.born < 480 && dx < p.w + half && dy < p.fs * 2.2 + fs * 0.5 && dy > -fs * 1.4) hit = p; // it would be written on top of this one
    }
    const into = hit ?? (live >= (phone ? 7 : POOL) || !free ? near : undefined); if (into) into.more(sum(text)); else free!.show(x, y, text, tier, fs, now);
  }
  /** Named bonuses go in one short list at the side; repeats bump the line they already have. */
  function bonus(label: string, v: number) {
    const now = performance.now(); let r = rows.find((x) => x.until > now && x.label === label);
    if (!r) { r = rows.reduce((a, b) => (b.until < a.until ? b : a)); r.label = label; r.count = r.total = 0; r.e.className = 'bn'; r.what.textContent = label; bonuses.append(r.e); }
    r.count++; r.total += v; r.until = now + 2200; r.n.textContent = r.count > 1 ? `x${r.count}` : ''; r.v.textContent = `+${cash(r.total)}`; r.e.hidden = false;
    if (!calm()) r.v.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); if (!sweep) sweep = window.setInterval(tidy, 200);
    const b = bonuses.getBoundingClientRect(); listR = b.right; listT = b.top; listB = b.bottom;
  }
  /** What there is to win here, for the first few seconds. Real money pushes it off the list. */
  function goals(l: readonly MedalLine[]) { clearTimeout(t3); t3 = window.setTimeout(() => hang(l), 1750); } // the name of the place goes first
  function hang(l: readonly MedalLine[]) {
    const now = performance.now(); if (!l.length) return; const free = rows.filter((r) => r.until <= now); l.slice(0, 3).forEach((m, i) => { const r = free[i]; if (!r) return; r.label = ''; r.count = r.total = 0; r.until = now + 5200; r.e.className = 'bn goal'; r.what.replaceChildren(icon('medal'), m.text); r.n.textContent = ''; r.v.textContent = cash(m.pay); r.e.hidden = false; bonuses.append(r.e); }); if (!sweep) sweep = window.setInterval(tidy, 200);
    const b = bonuses.getBoundingClientRect(); listR = b.right; listT = b.top; listB = b.bottom;
  }
  function tidy() { const now = performance.now(); let any = false; for (const r of rows) if (r.until > now) any = true; else if (!r.e.hidden) { r.e.hidden = true; bonuses.prepend(r.e); } if (!any) { clearInterval(sweep); sweep = 0; } }
  function announce(title: string, sub?: string, kind: Kind = 'star') {
    if (kind === 'style') { style.textContent = title; style.hidden = false; slam(style, 1.7); clearTimeout(t2); t2 = window.setTimeout(() => { style.hidden = true; }, 1150); return; }
    const it: Item = { t: 'say', title, sub, kind }; if (kind === 'end') { q = [it]; it.kind = 'warn'; } else if (kind === 'warn') q.unshift(it); else q.push(it); if (q.length > 5) q.splice(1, q.length - 5); pump(it.kind === 'warn');
  }
  function news(n: News) { q.push({ t: 'got', n }); setTimeout(() => pump(), 0); }
  const slam = (e: HTMLElement, s: number) => { if (!calm()) e.animate([{ transform: `scale(${s}) skewX(-14deg)`, opacity: 0 }, { transform: 'scale(.94) skewX(3deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: 'ease-out' }); };
  function pump(cut = false) {
    if (busy && !cut) return; clearTimeout(t1); const it = q.shift(); if (!it) { busy = 0; big.hidden = true; return; }
    busy = 1; let ms = 1700;
    if (it.t === 'say') { big.className = `banner b-${it.kind}`; big.replaceChildren(h('b', it.title.length > 15 ? 'long' : '', it.title), ...(it.sub ? [h('span', '', it.sub)] : [])); if (q.length) ms = 1000; }
    else {
      const n = it.n, gun = n.type === 'weapon', pic = h('span', 'un-pic'); big.className = `banner b-got g-${n.type} ${n.act === 3 ? 'fun' : ''}`; ms = gun ? 2400 : 2900; if (q.length > 1) ms *= 0.6;
      if (gun && peek(stockBuild(n.id as WeaponId))) pic.append(gunImg(stockBuild(n.id as WeaponId))); else pic.append(icon(gun ? 'gun' : 'map'));
      big.replaceChildren(pic, h('span', 'un-t', h('small', '', gun ? 'YOU CAN AFFORD' : n.act && n.act > 1 ? words(n.act).act : 'NEW LEVEL'), h('b', '', game.displayName(n.id)), h('span', '', gun ? `${money(PRICES[n.id as WeaponId])} in the gun shop` : n.act && n.act > 1 ? words(n.act).news : 'Now accepting visitors')));
    }
    big.hidden = false; slam(big, 1.9); t1 = window.setTimeout(() => { busy = 0; pump(); }, ms);
  }
  return { el, pop, goals, announce, news, clear() { q = []; busy = 0; clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); big.hidden = style.hidden = true; for (const p of pops) p.end = 0; for (const r of rows) r.until = 0; tidy(); } };
}
