import type { GameApi, GameState, HudState, Results, UiApi } from '../core/types';
import { h, isCoarse, setSfx, type Nav, type Screen, type ScreenId } from './dom';
import { createFeed } from './feed';
import { createFight } from './fight';
import { interludeScreen } from './interlude';
import { gunsScreen } from './guns';
import { createHud } from './hud';
import { logo } from './logo';
import { homeScreen, howScreen, levelsScreen } from './menu';
import { pauseScreen, resultsScreen } from './runend';
import { settingsScreen } from './settings';
import { createSoundChip } from './sound';
import { createRack } from './rack';
import { holdThumbs, warmOwned, warmUpcoming } from './thumbs';
import { players } from '../core/profiles';
import { createTouch } from './touch';
import { createWhatsNew } from './whatsnew';
import { whoScreen } from './who';
import './base.css';
import './screens.css';
import './hud.css';

const BASE: Partial<Record<GameState, ScreenId>> = { menu: 'home', paused: 'pause', results: 'results' };

export function createUi(root: HTMLElement, game: GameApi): UiApi {
  setSfx((n) => game.audio.play(n));
  const fight = createFight(() => play), hud = createHud(game), feed = createFeed(game), touch = createTouch(game), rack = createRack(game), news = createWhatsNew(() => game.who), bar = h('i'), lbl = h('p', 'ld-l'), mark = h('div', 'ld-logo'); mark.innerHTML = logo();
  const loading = h('div', 'loading', mark, h('div', 'bar', bar), lbl), menus = h('div', 'menus'), play = h('div', 'play', hud.el, fight.el, touch.el, feed.el, rack.el), el = h('div', 'gg', play, menus, loading, news.el); play.hidden = menus.hidden = loading.hidden = true; root.append(el, createSoundChip(game.audio));
  let stack: ScreenId[] = [], state: GameState = 'loading', cameFrom: ScreenId | null = null, wanted: ScreenId | null = null, wantedArg: string | undefined, stance = '', keys = false, touchOn = false, clicked = false, robots = false, fresh = false, asked = false, turned = -1e9, tap = { t: -1e9, x: 0, y: 0 };

  const nav: Nav & { levels(): void; shop(id?: string): void } = {
    go(id, arg) { const top = stack[stack.length - 1]; if (top) screens[top].hide?.(); stack.push(id); open(id, arg); },
    back() { if (stack.length < 2) return; screens[stack.pop()!].hide?.(); open(stack[stack.length - 1]!); },
    levels() { wanted = 'levels'; game.toMenu(); }, shop(id) { wanted = 'guns'; wantedArg = id; game.toMenu(); },
  };
  const whos = whoScreen(game, nav), screens: Record<ScreenId, Screen> = { who: whos, home: homeScreen(game, nav), levels: levelsScreen(game, nav), guns: gunsScreen(game, nav), settings: settingsScreen(game, nav, touch.measure, news.open), how: howScreen(game, nav), pause: pauseScreen(game, nav, () => stance, () => robots), results: resultsScreen(game, nav), interlude: interludeScreen(game, nav) };
  for (const s of Object.values(screens)) { s.el.hidden = true; menus.append(s.el); }
  function open(id: ScreenId, arg?: unknown) {
    for (const k in screens) screens[k as ScreenId].el.hidden = k !== id; const s = screens[id]; if (menus.dataset.on !== id) turned = performance.now(); s.el.dataset.kb = keys ? '1' : ''; s.show(arg); menus.dataset.on = id;
    if (id === 'home') news.check(game.save.shots > 0 || game.save.career > 0);
    if (keys && !news.isOpen && id !== 'results') (s.el.querySelector<HTMLElement>('[data-auto]') ?? s.el.querySelector<HTMLElement>('button'))?.focus();
  }
  const showTouch = () => { const v = game.input.touch || isCoarse(); if (v !== touchOn) { touchOn = v; play.classList.toggle('touchy', v); if (!v) touch.reset(); } };

  function setState(s: GameState, data?: Results) {
    const top = stack[stack.length - 1]; if (top) screens[top].hide?.(); if (s === 'gunsmith') cameFrom = top ?? null; const was = state; state = s; rack.close(true);
    el.hidden = s === 'gunsmith'; loading.hidden = s !== 'loading'; play.hidden = s !== 'playing'; menus.hidden = !BASE[s]; holdThumbs(s === 'playing' || s === 'gunsmith'); stack = [];
    if (s === 'playing') {
      (document.activeElement as HTMLElement | null)?.blur?.(); if (isCoarse() && !document.pointerLockElement) game.input.touch = true; touch.reset(); touch.measure(); showTouch(); clicked = false; hud.start(); hud.needClick(false); if (was !== 'paused' && was !== 'gunsmith') { feed.clear(); hud.reset(); fight.reset(); robots = false; fresh = true; }
      return;
    }
    touch.reset(); if (s !== 'paused') feed.clear(); const base = BASE[s]; if (!base) return;
    stack.push(base); const extra = s === 'menu' ? (wanted ?? (was === 'gunsmith' && cameFrom === 'guns' ? 'guns' : !asked && players().length > 1 ? 'who' : null)) : null; wanted = null; if (s === 'menu') asked = true; if (extra === 'who' && !isCoarse()) keys = true; /* Enter is enough */ if (extra) stack.push(extra); open(stack[stack.length - 1]!, extra ? wantedArg : data); wantedArg = undefined; if (s !== 'paused') { warmOwned(game.save.builds); warmUpcoming(game.save); }
  }

  // The second half of a double tap is for the button that was there, not for the one that has just turned up under it.
  el.addEventListener('click', (e) => { if (!e.isTrusted || !e.detail) return; const t = performance.now(), twice = t - turned < 400 && t - tap.t < 450 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40; tap = { t, x: e.clientX, y: e.clientY }; if (twice) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // ── keyboard navigation ──
  addEventListener('pointerdown', (e) => { keys = false; if (state === 'playing') clicked = true; if (e.pointerType === 'touch' && state !== 'gunsmith') { game.input.touch = true; } }, true);
  addEventListener('keydown', (e) => {
    if (news.isOpen) { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); news.close(); } return; }
    if (!BASE[state]) return; const id = stack[stack.length - 1]!, s = screens[id], c = e.code; if (e.repeat && (c === 'Enter' || c === 'NumpadEnter')) { e.preventDefault(); return; } /* held down, it would press whatever comes next as well */
    if (c === 'Escape' || (c === 'KeyP' && state === 'paused')) {
      // Stop here: core/input would see the same key press after we resume and pause again.
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; keys = true; if (s.back?.()) return; if (stack.length > 1) { game.audio.play('ui_back'); nav.back(); } else if (state === 'paused') game.resume(); else if (state === 'results') game.toMenu(); return;
    }
    const dir = c === 'ArrowUp' ? 0 : c === 'ArrowRight' ? 1 : c === 'ArrowDown' ? 2 : c === 'ArrowLeft' ? 3 : -1; if (dir < 0) { if (c === 'Tab' || c === 'Enter') keys = true; return; }
    const f = document.activeElement as HTMLElement | null; if (f?.matches('input') && dir % 2) return; e.preventDefault(); keys = true; step(s.el, f, dir);
  }, true);
  function step(scope: HTMLElement, from: HTMLElement | null, dir: number) {
    const all = [...scope.querySelectorAll<HTMLElement>('button,input')].filter((x) => x.offsetParent !== null && !x.closest('[inert]')); if (!all.length) return;
    if (!from || !scope.contains(from)) { (all.find((x) => x.dataset.auto) ?? all[0]!).focus(); return; }
    const a = from.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best: HTMLElement | null = null, bd = 1e9;
    for (const x of all) { if (x === from) continue; const r = x.getBoundingClientRect(), dx = r.x + r.width / 2 - ax, dy = r.y + r.height / 2 - ay, along = dir === 0 ? -dy : dir === 2 ? dy : dir === 1 ? dx : -dx, lap = dir % 2 ? Math.max(0, Math.max(a.top, r.top) - Math.min(a.bottom, r.bottom)) : Math.max(0, Math.max(a.left, r.left) - Math.min(a.right, r.right)); if (along < 6) continue; const d = along + lap * 3 + Math.abs(dir % 2 ? dy : dx) * 0.2; if (d < bd) { bd = d; best = x; } }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); }
  }
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) clicked = false; });
  addEventListener('contextmenu', (e) => { if (el.contains(e.target as Node) && !(e.target as Element).matches('input[type=text]')) e.preventDefault(); });

  let nextCheck = 0;
  return {
    setLoading(p, label) { bar.style.transform = `scaleX(${p})`; lbl.textContent = label; },
    setState,
    hud(s: HudState) { if (fresh) { fresh = false; feed.goals(game.medalLines().filter((m) => m.state === 'open')); } hud.update(s); fight.update(s.fight); robots = !!s.fight; stance = s.stanceName; if (touchOn) touch.update(s); const n = performance.now(); if (n > nextCheck) { nextCheck = n + 200; showTouch(); hud.needClick(!touchOn && !clicked && !document.pointerLockElement); } },
    hit(k) { hud.hit(k); touch.hit(k === 'kill' || k === 'weakkill'); },
    hurt(n) { fight.hurt(); touch.hurt(n); },
    pop(x, y, t, tier) { feed.pop(x, y, t, tier); if (tier === 3) touch.boom(); },
    players(ask) { if (state !== 'menu') return; const top = stack[stack.length - 1]!; if (ask) { screens[top].hide?.(); stack = ['home', 'who']; open('who'); } else if (top !== 'interlude' && !(top === 'who' && whos.busy)) open(top); },
    announce: feed.announce, news: feed.news, rack() { touch.reset(); rack.show(); },
  };
}
