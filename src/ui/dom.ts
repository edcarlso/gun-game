import type { SfxName } from '../core/types';
import { icon, type IconName } from './icons';

export type Kid = Node | string | number | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; add(e, ...kids); return e;
}
export const add = (e: Element, ...kids: Kid[]) => { for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(typeof k === 'number' ? String(k) : k); };
export const attrs = <T extends Element>(e: T, o: Record<string, string>): T => { for (const k in o) e.setAttribute(k, o[k]!); return e; };
export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => reduced.matches;
export const isCoarse = () => matchMedia('(pointer: coarse)').matches;

let playSfx: (n: SfxName) => void = () => {};
/** Every button clicks through this, so sound stays in one place. */
export const setSfx = (f: typeof playSfx) => { playSfx = f; };

export interface BtnOpts { icon?: IconName; sfx?: SfxName | null; aria?: string; sub?: Kid; auto?: boolean }
export function btn(label: string, cls: string, on: () => void, o: BtnOpts = {}): HTMLButtonElement {
  const b = h('button', `btn ${cls}`, o.icon && icon(o.icon), label && h('span', 'btn-l', label, o.sub && h('small', '', o.sub)));
  b.type = 'button'; if (o.aria) b.setAttribute('aria-label', o.aria); if (o.auto) b.dataset.auto = '1';
  b.addEventListener('click', () => { if (o.sfx !== null) playSfx(o.sfx ?? 'ui_click'); on(); }); return b;
}
/** Segmented control: one of a few choices. */
export function seg<T extends string>(label: string, opts: [T, string, string?][], get: () => T, set: (v: T) => void) {
  const el = attrs(h('div', 'seg'), { role: 'radiogroup', 'aria-label': label });
  const bs = opts.map(([v, name, sub]) => { const b = btn(name, 'seg-b', () => { set(v); sync(); }, { sub }); b.setAttribute('role', 'radio'); el.append(b); return [v, b] as const; });
  const sync = () => { for (const [v, b] of bs) b.setAttribute('aria-checked', String(v === get())); };
  sync(); return { el, sync };
}
export interface Screen { el: HTMLElement; show(arg?: unknown): void; hide?(): void; /** Return true when Escape was used up inside the screen. */ back?(): boolean }
export type ScreenId = 'home' | 'levels' | 'guns' | 'settings' | 'how' | 'pause' | 'results' | 'interlude' | 'who';
export interface Nav { go(id: ScreenId, arg?: unknown): void; back(): void }

/** Title bar + scrolling body used by every sub-screen. */
export function page(cls: string, title: string, nav: Nav, ...body: Kid[]) {
  const head = h('header', 'pg-head', btn('', 'icon-b back', () => nav.back(), { icon: 'back', aria: 'Back', sfx: 'ui_back' }), h('h2', 'pg-title', title)), scroll = h('div', 'pg-body scroll', ...body);
  return { el: h('section', `screen page ${cls}`, head, scroll), head, scroll };
}
