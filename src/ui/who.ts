import { rankAt, RANKS } from '../core/catalog';
import { addPlayer, anyFace, editPlayer, FACES, LONGEST, letters, MOST, playerOf, players, removePlayer, seated, sillyName, type FaceId, type Player } from '../core/profiles';
import { peekSave } from '../core/save';
import { forgetful } from '../core/store';
import type { GameApi } from '../core/types';
import { attrs, btn, h, isCoarse, money, page, type Nav, type Screen } from './dom';
import { face } from './faces';
import { icon } from './icons';
import './who.css';

/** A name, with room above and below for letters that need more of it than ours. */
const say = (e: HTMLElement, name: string) => { e.textContent = name; e.classList.toggle('pl-x', /[^\0-\u024f\u2000-\u206f]/.test(name)); return e; };
/** Home: who is playing, and what they have made of themselves. The way in to everything below. */
export function whoChip(game: GameApi, nav: Nav) {
  const slot = h('span', 'pl-slot'), name = h('b', 'pl-n'), rank = h('small', 'cr-rank'), cash = h('b', 'cr-cash'), el = h('button', 'btn pl-chip', slot, h('span', 'pl-t', name, h('span', 'pl-r', cash, rank)), icon('swap')); el.type = 'button'; el.onclick = () => { game.audio.play('ui_click'); nav.go('who'); };
  return { el, sync() { const p = playerOf(game.who); slot.replaceChildren(face(p.icon)); say(name, p.name); rank.textContent = game.rank().name; cash.textContent = money(game.save.cash); el.setAttribute('aria-label', `${p.name}, ${rank.textContent}. Change player`); } };
}
/** WHO IS SHOOTING? A card each, the one who played last first. Behind the pencil: name, icon, and the way out. */
export function whoScreen(game: GameApi, nav: Nav): Screen & { /** Somebody is in the middle of typing a name. */ readonly busy: boolean } {
  let at: 'list' | 'edit' | 'sure' = 'list', who: Player | null = null, pick: FaceId = 'hotdog', dflt = '';
  const back = () => { if (at === 'sure') { turn('edit'); return true; } if (at === 'edit') { list(true); return true; } return false; };
  const cards = h('div', 'pl-list'), note = h('p', 'pl-note', 'This browser will not remember anybody. Once the tab is closed, so is the case.');
  const me = h('span', 'pl-slot pl-me'), name = attrs(h('input', 'pl-in'), { type: 'text', 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', maxlength: '160' }), dice = btn('', 'icon-b pl-dice', () => { dflt = sillyName([dflt, name.value]); name.value = dflt; }, { icon: 'dice', aria: 'Another name', sfx: 'slap' });
  const wall = attrs(h('div', 'pl-wall'), { role: 'radiogroup', 'aria-label': 'Icon' }), ok = btn(' ', 'primary pl-ok', () => done()), away = btn('DELETE', 'slab danger', () => turn('sure'), { icon: 'bin' }), foot = h('div', 'pl-foot', ok, away);
  const doom = h('h3', 'pl-doom'), no = btn('KEEP THEM', 'slab', () => turn('edit'), { sfx: 'ui_back' }), yes = btn('DELETE', 'danger-hot', () => remove(), { sfx: 'break_glass', icon: 'bin' }), sure = h('div', 'pl-sure', doom, h('p', '', 'Every gun, every star, every dollar. There is no undo, and no funeral.'), h('div', 'rs-b', no, yes));
  const edit = h('div', 'pl-edit', h('div', 'pl-row', me, name, dice), wall, foot), p = page('who', '', { ...nav, back: () => { if (!back()) nav.back(); } }, cards, note, edit, sure), title = p.head.querySelector('.pg-title')!;

  const card = (x: Player) => {
    const on = x.id === game.who, s = on ? game.save : peekSave(x.id), b = h('button', `pl ${on ? 'on' : ''}`, face(x.icon), h('span', 'pl-t', say(h('b', 'pl-n'), x.name), h('small', '', RANKS[rankAt(s.career)]![1]), h('small', 'pl-c', money(s.cash)))); b.type = 'button'; if (on) b.dataset.auto = '1';
    b.onclick = () => { game.audio.play('ui_click'); if (game.become(x.id)) nav.back(); else list(); };
    const e = h('button', 'pl-e', icon('pen')); e.type = 'button'; e.setAttribute('aria-label', `Edit ${x.name}`); e.onclick = () => { game.audio.play('ui_click'); open(x); }; const w = h('div', 'pl-w', b, e); w.dataset.id = x.id; return w;
  };
  /** `from`: back from the editor, so the keyboard goes on where it left. */
  function list(from = false) {
    leave(); at = 'list'; const all = players(), first = all.filter((x) => x.id === game.who), rest = all.filter((x) => x.id !== game.who); title.textContent = 'WHO IS SHOOTING?';
    const add = h('button', 'pl pl-add', h('span', 'face', icon('plus')), h('span', 'pl-t', h('b', 'pl-n', 'SOMEBODY NEW'))); add.type = 'button'; add.onclick = () => { game.audio.play('ui_click'); open(null); };
    cards.replaceChildren(...[...first, ...rest].map(card), ...(all.length < MOST ? [h('div', 'pl-w', add)] : [])); note.hidden = !forgetful(); show();
    if (from && !isCoarse()) (cards.querySelector<HTMLElement>(who ? `[data-id=${who.id}] .pl-e` : '.pl-add') ?? cards.querySelector<HTMLElement>('[data-auto]'))?.focus();
  }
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
