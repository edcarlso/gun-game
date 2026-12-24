import { playerOf } from '../core/profiles';
import type { GameApi, Quality, Settings } from '../core/types';
import { attrs, btn, h, isCoarse, page, seg, type Nav, type Screen } from './dom';
import { canFullscreen, toggleFullscreen } from './menu';

type NumKey = 'master' | 'music' | 'sens' | 'shake'; type BoolKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
export function settingsScreen(game: GameApi, nav: Nav, onLayout: () => void, news: () => void): Screen {
  const s = () => game.save.settings, syncs: (() => void)[] = []; let n = 0;
  const row = (label: string, note: string, ctl: Node, id?: string) => { const l = h('label', 'set-l', h('b', '', label), note && h('small', '', note)); if (id) l.htmlFor = id; return h('div', 'set', l, ctl); };
  const slider = (k: NumKey, label: string, note: string, min: number, max: number, fmt: (v: number) => string) => {
    const id = `gg-s${n++}`, i = attrs(h('input', 'rng'), { type: 'range', min: String(min), max: String(max), step: '0.05', id }), out = h('output', 'rng-v'); let t = 0;
    const paint = () => { out.textContent = fmt(+i.value); i.style.setProperty('--p', String((+i.value - min) / (max - min))); };
    i.oninput = () => { s()[k] = +i.value; paint(); clearTimeout(t); t = window.setTimeout(() => { game.applySettings(); if (k === 'master') game.audio.play('ui_click'); }, 60); };
    syncs.push(() => { i.value = String(s()[k]); paint(); }); return row(label, note, h('div', 'rng-w', i, out), id);
  };
  const toggle = (k: BoolKey, label: string, note: string) => {
    const id = `gg-s${n++}`, b = attrs(btn('', 'tog', () => { s()[k] = !s()[k]; game.applySettings(); paint(); onLayout(); }), { role: 'switch', id }); b.append(h('i'));
    const paint = () => b.setAttribute('aria-checked', String(s()[k])); syncs.push(paint); b.setAttribute('aria-label', label); return row(label, note, b, id);
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const q = seg<Quality | 'auto'>('Graphics quality', [['auto', 'AUTO'], ['low', 'LOW'], ['medium', 'MED'], ['high', 'HIGH']], () => s().quality, (v) => { s().quality = v; game.applySettings(); }); syncs.push(q.sync);
  const ask = btn('RESET PROGRESS', 'slab danger', () => { box.classList.add('sure'); no.focus(); }, { icon: 'bin' }), no = btn('KEEP IT', 'slab', () => { box.classList.remove('sure'); ask.focus(); }, { sfx: 'ui_back' });
  const yes = btn('BURN IT ALL', 'danger-hot', () => { game.resetSave(); game.applySettings(); box.classList.remove('sure'); done.textContent = 'Gone. Here is a 9mm. Good luck.'; for (const f of syncs) f(); onLayout(); }, { sfx: 'break_glass' }), done = h('span', 'rs-done');
  const whose = h('p'), box = h('div', 'reset', h('div', 'rs-ask', ask, done), h('div', 'rs-sure', whose, h('div', 'rs-b', no, yes)));
  const touch = [toggle('aimAssist', 'Aim assist', 'Thumbs are not triggers.'), toggle('autoFire', 'Auto-fire', 'Shoots when you look at things.'), toggle('leftHanded', 'Left-handed layout', 'Fire on the left, walk on the right.')];
  const col = (t: string, ...k: Node[]) => h('div', 'set-c', h('h3', '', t), ...k);
  const loud = col('NOISE', slider('master', 'Volume', '', 0, 1, pct), slider('music', 'Music', '', 0, 1, pct), row('Test sound', isCoarse() ? 'Silence? Turn up the volume buttons.' : '', btn('BANG', 'slab', () => game.audio.gun('shotgun')))), look = col('AIMING', slider('sens', 'Look sensitivity', '', 0.2, 3, (v) => `${v.toFixed(2)}x`), toggle('invertY', 'Brett mode', 'Reverses the Y axis. Drag up to look down.')), thumbs = col('TOUCH', ...touch);
  const gfx = col('PICTURE', row('Quality', 'Auto adapts.', q.el), slider('shake', 'Screen shake', '', 0, 1.5, pct), ...(canFullscreen() ? [row('Fullscreen', '', btn('TOGGLE', 'slab', toggleFullscreen, { icon: 'full' }))] : []));
  const odd = col('PAPERWORK', toggle('festive', 'Holiday stuff', 'Trees, presents, snowmen. All of it breaks.'), toggle('unlockAll', 'Unlock everything', 'We were never here.'), row("What's new", 'Every update, in writing.', btn('READ', 'slab', news)), box);
  const p = page('settings', 'SETTINGS', nav, h('div', 'set-g', loud, ...(isCoarse() ? [thumbs, look] : [look]), gfx, ...(isCoarse() ? [] : [thumbs]), odd));
  return { el: p.el, show() { done.textContent = ''; whose.textContent = `Only what ${playerOf(game.who).name} has: every gun, every star, every dollar. You keep the memories.`; box.classList.remove('sure'); for (const f of syncs) f(); p.scroll.scrollTop = 0; }, back() { if (!box.classList.contains('sure')) return false; box.classList.remove('sure'); return true; } };
}
