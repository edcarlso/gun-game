import { favourite, whereabouts } from '../core/board';
import { rankAt, RANKS } from '../core/catalog';
import { addPlayer, anyFace, editPlayer, FACES, LONGEST, letters, MOST, playerOf, players, removePlayer, saveKey, seated, sillyName, type FaceId, type Player } from '../core/profiles';
import { peekSave } from '../core/save';
import { forgetful } from '../core/store';
import type { GameApi, SaveData } from '../core/types';
import { attrs, btn, h, isCoarse, money, page, type Nav, type Screen } from './dom';
import { face } from './faces';
import { icon } from './icons';
import { gunImg } from './thumbs';
import './who.css';

/** A name, with room above and below for letters that need more of it than ours. */
const say = (e: HTMLElement, name: string) => { e.textContent = name; e.classList.toggle('pl-x', /[^\0-\u024f\u2000-\u206f]/.test(name)); return e; };
/** As many as the front page has room for. */ const ROOM = 3;
/** More of them than that, and somebody has to ask who is there. */ export const crowded = () => players().length > ROOM;
/** Home: everybody, if there are not too many. Tap one and it is theirs; tap yourself for the scoreboard and the pencils. With a crowd: whoever is playing, the best of the rest, and a way to the others. */
export function whoList(game: GameApi, nav: Nav, /** Somebody else is playing: everything on the page is about them. */ changed: () => void) {
  const go = () => { game.audio.play('ui_click'); nav.go('who'); }, el = attrs(h('div', 'pl-home'), { role: 'group', 'aria-label': 'Players' });
  const row = (x: Player, s: SaveData) => {
    const on = x.id === game.who, rank = RANKS[rankAt(s.career)]![1], b = h('button', `btn pl-chip ${on ? 'on' : 'pl-not'}`, h('span', 'pl-slot', face(x.icon)), h('span', 'pl-t', say(h('b', 'pl-n'), x.name), h('span', 'pl-r', h('b', 'cr-cash', money(s.cash)), h('small', 'cr-rank', rank)))); b.type = 'button'; b.dataset.id = x.id;
    b.setAttribute('aria-label', `${x.name}, ${rank}. ${on ? 'Playing now. Scores and names' : 'Play as them'}`); if (on) b.setAttribute('aria-current', 'true'); b.onclick = on ? go : () => { game.audio.play('ui_click'); const kb = b.matches(':focus-visible'); if (game.become(x.id)) changed(); else sync(); if (kb) el.querySelector<HTMLElement>('.on')?.focus(); }; return b;
  };
  function sync() {
    const all = players().map((x) => ({ x, s: x.id === game.who ? game.save : peekSave(x.id) })), top = [...all].sort((a, b) => +(b.x.id === game.who) - +(a.x.id === game.who) || b.s.career - a.s.career).slice(0, ROOM), left = all.length - top.length;
    const more = h('button', 'btn pl-more', icon(left ? 'swap' : 'plus'), h('span', '', left ? `MORE (${left})` : 'ADD OR EDIT')); more.type = 'button'; more.onclick = go;
    el.replaceChildren(...all.filter((a) => top.includes(a)).map(({ x, s }) => row(x, s)), more); el.dataset.n = String(top.length);
  }
  addEventListener('storage', (e) => { if (e.key?.startsWith('gun-game') && el.offsetParent && !el.contains(document.activeElement)) sync(); }); // somebody at it in another tab
  return { el, sync };
}
/** For whoever is ahead. From the burger place. */
const crown = () => { const e = h('span', 'pl-crown'); e.innerHTML = '<svg viewBox="0 0 40 30" aria-hidden="true" stroke="#1b0f0a" stroke-width="2.6" stroke-linejoin="round"><path d="M3 27L1 8l9 7L15 3l5 9 6-10 4 12 9-7-2 20Q20 23 3 27Z" fill="#ffd21f"/><path d="M5 26.500l-.6-5Q20 17 36.600 21l-.6 5.500Q20 22.500 5 26.500Z" fill="#e5172f" stroke-width="1.6"/></svg>'; return e; };
/** Smaller until it fits, all of them at once: reading and writing in turns costs a layout each. */
function squeeze(all: readonly HTMLElement[]) {
  for (const e of all) { e.style.fontSize = ''; e.classList.remove('pl-cut'); } let l = [...all];
  for (let i = 0; i < 18 && l.length; i++) { const px = (l = l.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)).map((e) => parseFloat(getComputedStyle(e).fontSize)); l.forEach((e, k) => { if (px[k]! > 10) e.style.fontSize = `${Math.max(10, px[k]! * 0.92)}px`; else e.classList.add('pl-cut'); }); }
}
const ruins = (n: number) => { const e = h('span', 'pl-c', h('b'), h('small', '', ' ruined')); e.dataset.n = String(Math.floor(n)); tell(e, false); return e; };
/** The number in full, or 12.3M and not a word where there is no room for more. */
function tell(e: HTMLElement, short: boolean) { const n = +e.dataset.n!; e.classList.toggle('bare', short); e.firstElementChild!.textContent = short && n >= 1e6 ? `${(Math.floor(n / 1e5) / 10).toFixed(1)}M` : n.toLocaleString('en-US'); }
/** WHO IS SHOOTING? A scoreboard: whoever has earned most is on top, whoever played last is lit. Behind the pencil: name, icon, and the way out. */
export function whoScreen(game: GameApi, nav: Nav): Screen & { /** Somebody is in the middle of typing a name. */ readonly busy: boolean } {
  let at: 'list' | 'edit' | 'sure' = 'list', who: Player | null = null, pick: FaceId = 'hotdog', dflt = '';
  const back = () => { if (at === 'sure') { turn('edit'); return true; } if (at === 'edit') { list(true); return true; } return false; };
  const cards = h('div', 'pl-list'), note = h('p', 'pl-note', 'This browser will not remember anybody. Once the tab is closed, so is the case.');
  const me = h('span', 'pl-slot pl-me'), name = attrs(h('input', 'pl-in'), { type: 'text', 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', maxlength: '160' }), dice = btn('', 'icon-b pl-dice', () => { dflt = sillyName([dflt, name.value]); name.value = dflt; }, { icon: 'dice', aria: 'Another name', sfx: 'slap' });
  const wall = attrs(h('div', 'pl-wall'), { role: 'radiogroup', 'aria-label': 'Icon' }), ok = btn(' ', 'primary pl-ok', () => done()), away = btn('DELETE', 'slab danger', () => turn('sure'), { icon: 'bin' }), foot = h('div', 'pl-foot', ok, away);
  const doom = h('h3', 'pl-doom'), no = btn('KEEP THEM', 'slab', () => turn('edit'), { sfx: 'ui_back' }), yes = btn('DELETE', 'danger-hot', () => remove(), { sfx: 'break_glass', icon: 'bin' }), sure = h('div', 'pl-sure', doom, h('p', '', 'Every gun, every star, every dollar. There is no undo, and no funeral.'), h('div', 'rs-b', no, yes));
  const edit = h('div', 'pl-edit', h('div', 'pl-row', me, name, dice), wall, foot), p = page('who', '', { ...nav, back: () => { if (!back()) nav.back(); } }, cards, note, edit, sure), title = p.head.querySelector('.pg-title')!;

  /** `n`: his place, 0 if there is nobody to be ahead of. */
  const card = (x: Player, s: SaveData, n: number) => {
    const on = x.id === game.who, gun = favourite(s), b = h('button', `pl ${on ? 'on' : ''} ${n && n < 4 ? `pl-${n}` : ''}`, n > 0 && h('span', 'pl-no', String(n)), h('span', 'pl-face', face(x.icon), n === 1 && crown()), h('span', 'pl-t', say(h('b', 'pl-n'), x.name), h('small', 'pl-k', RANKS[rankAt(s.career)]![1])),
      h('span', 'pl-g', gunImg(gun), say(h('small'), gun.name)), h('span', 'pl-z', h('small', 'pl-at', whereabouts(s, game.save, (id) => game.displayName(id))), ruins(s.destroyed))); b.type = 'button'; if (on) b.dataset.auto = '1';
    b.onclick = () => { game.audio.play('ui_click'); if (game.become(x.id)) nav.back(); else list(); };
    const e = h('button', 'pl-e', icon('pen')); e.type = 'button'; e.setAttribute('aria-label', `Edit ${x.name}`); e.onclick = () => { game.audio.play('ui_click'); open(x); }; const w = h('div', 'pl-w', b, e); w.dataset.id = x.id; return w;
  };
  /** `from`: back from the editor, so the keyboard goes on where it left. */
  function list(from = false) {
    leave(); at = 'list'; const all = players().map((x) => ({ x, s: x.id === game.who ? game.save : peekSave(x.id) })).sort((a, b) => b.s.career - a.s.career); title.textContent = 'WHO IS SHOOTING?';
    const add = h('button', 'pl pl-add', h('span', 'pl-face', h('span', 'face', icon('plus'))), h('span', 'pl-t', h('b', 'pl-n', 'SOMEBODY NEW'))); add.type = 'button'; add.onclick = () => { game.audio.play('ui_click'); open(null); };
    cards.replaceChildren(...all.map(({ x, s }, i) => card(x, s, all.length > 1 ? i + 1 : 0)), ...(all.length < MOST ? [h('div', 'pl-w', add)] : [])); cards.classList.toggle('pl-alone', all.length < 2); note.hidden = !forgetful(); show(); lay();
    cards.querySelector('.pl.on')?.scrollIntoView({ block: 'nearest' }); if (from && !isCoarse()) (cards.querySelector<HTMLElement>(who ? `[data-id=${who.id}] .pl-e` : '.pl-add') ?? cards.querySelector<HTMLElement>('[data-auto]'))?.focus();
  }
  /** Rows as high as there is room for, within reason, and everything in them to that measure. */
  function lay() {
    const W = p.scroll.clientWidth, H = p.scroll.clientHeight; if (at !== 'list' || !W || !H) return; const n = cards.children.length, wide = W >= 560 && (n < 5 || H > 480), cols = !wide && W >= 560 ? 2 : 1, rows = Math.ceil(n / cols), gap = wide && H > 480 ? 8 : 5, css = getComputedStyle(p.scroll);
    const each = Math.floor((H - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - (note.hidden ? 0 : note.offsetHeight) - gap * (rows - 1)) / rows), tall = cols === 1 && !wide && each >= 112, high = Math.max(wide ? 54 : 60, Math.min(tall || wide ? 120 : 84, each));
    cards.classList.toggle('pl-wide', wide); cards.classList.toggle('pl-tall', tall); cards.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; cards.style.gap = `${gap}px`; cards.style.setProperty('--h', `${high}px`); cards.style.setProperty('--u', `${Math.min(high, tall ? 84 : 1e4, (W - gap * (cols - 1)) / cols / (wide ? 9 : tall ? 4.1 : 4.9)).toFixed(1)}px`);
    for (const c of cards.querySelectorAll<HTMLElement>('.pl-c')) tell(c, false); squeeze([...cards.querySelectorAll<HTMLElement>('.pl-n,.pl-k,.pl-g small,.pl-at')]);
    const tight = [...cards.querySelectorAll<HTMLElement>('.pl-at.pl-cut')]; if (!tight.length || wide) return; for (const e of tight) tell(e.nextElementSibling as HTMLElement, true); squeeze(tight); // a long place and a long number: the number gives
  }
  new ResizeObserver(lay).observe(p.scroll);
  // Somebody else is playing in another tab. What the one here did there is for Game to hear.
  addEventListener('storage', (e) => { if (at !== 'list' || !e.key || !p.el.offsetParent || !players().some((x) => x.id !== game.who && saveKey(x.id) === e.key)) return; const f = document.activeElement, id = f?.closest<HTMLElement>('.pl-w')?.dataset.id, pen = f?.matches('.pl-e'), add = f?.matches('.pl-add'), y = p.scroll.scrollTop; list(); p.scroll.scrollTop = y; if (id || add) cards.querySelector<HTMLElement>(add ? '.pl-add' : `[data-id=${id}] ${pen ? '.pl-e' : '.pl'}`)?.focus(); });
  const show = () => { cards.hidden = at !== 'list'; edit.hidden = at !== 'edit'; sure.hidden = at !== 'sure'; if (at !== 'list') note.hidden = true; p.scroll.scrollTop = 0; };
  function turn(to: 'edit' | 'sure') { at = to; doom.textContent = `DELETE ${who?.name ?? ''}?`; show(); if (p.el.dataset.kb) (to === 'sure' ? no : away).focus(); }
  function open(x: Player | null) {
    who = x; pick = x?.icon ?? anyFace(); name.value = dflt = x?.name ?? sillyName(); title.textContent = x ? 'WHO IS THIS?' : 'SOMEBODY NEW'; ok.querySelector('.btn-l')!.textContent = x ? 'SAVE' : "THAT'S ME"; away.hidden = !x || players().length < 2; at = 'edit'; paint(); show();
    if (!isCoarse()) { name.focus(); name.select(); }
  }
  function paint() {
    name.placeholder = dflt; me.replaceChildren(face(pick)); const all = players().filter((x) => x.id !== who?.id);
    wall.replaceChildren(...FACES.map((f) => {
      const by = all.find((x) => x.icon === f), b = h('button', `pl-f ${by ? 'taken' : ''}`, face(f)); b.type = 'button'; b.dataset.f = f; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(f === pick)); b.setAttribute('aria-label', by ? `${f}, taken by ${by.name}` : f); if (by) b.setAttribute('aria-disabled', 'true');
      b.onclick = () => { if (by) { game.audio.play('dry_fire', { gain: 0.6 }); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; } game.audio.play('ui_click'); pick = f; me.replaceChildren(face(f)); for (const q of wall.children) q.setAttribute('aria-checked', String(q === b)); }; return b;
    }));
  }
  function done() {
    const n = name.value.trim() ? name.value : dflt; if (who) { editPlayer(who.id, n, pick); list(true); return; }
    const id = addPlayer(n, pick); if (id && game.become(id)) { leave(); nav.back(); } else list();
  }
  function remove() { const id = who?.id; if (!id || !removePlayer(id)) { list(); return; } if (id === game.who) game.become(seated()); list(true); }

  // ── the name ──
  let mixing = false; name.addEventListener('compositionstart', () => { mixing = true; }); name.addEventListener('compositionend', () => { mixing = false; trim(); }); name.addEventListener('input', () => { if (!mixing) trim(); });
  const trim = () => { const l = letters(name.value); if (l.length > LONGEST) name.value = l.slice(0, LONGEST).join(''); };
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (isCoarse()) name.blur(); else done(); } });
  // The phone's keyboard lies over the page without telling the page: only the visual viewport knows what is left. The screen shrinks to that.
  const vv = window.visualViewport; let all = innerHeight, wide = innerWidth; // some shrink the window instead: then it is less than it was before he began
  const fit = () => { const left = Math.min(innerHeight, vv?.height ?? innerHeight), typing = document.activeElement === name && isCoarse(); if (!typing || innerWidth !== wide) { all = innerHeight; wide = innerWidth; } const on = typing && (all - left > 90 || left < 260); p.el.classList.toggle('typing', on); p.el.classList.toggle('tight', on && left < 330); p.el.style.top = on ? `${vv?.offsetTop ?? 0}px` : ''; p.el.style.height = on ? `${left}px` : ''; };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); addEventListener('resize', fit); name.addEventListener('focus', fit); name.addEventListener('blur', () => { fit(); scrollTo(0, 0); });
  for (const b of [ok, dice]) b.addEventListener('mousedown', (e) => e.preventDefault()); // or the keyboard goes away under the finger, and the button with it
  const leave = () => { if (document.activeElement === name) name.blur(); };
  return { el: p.el, get busy() { return at !== 'list'; }, show: () => list(), hide: leave, back };
}
