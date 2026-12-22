type Kid = Node | string | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e; }
export function btn(cls: string, kids: Kid[], on: (e: MouseEvent) => void, label?: string) { const b = el('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', on); if (label) b.setAttribute('aria-label', label); return b; }
const P = {
  plus: 'M12 4v16M4 12h16', x: 'M5 5l14 14M19 5L5 19', undo: 'M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3', redo: 'M15 5l5 5-5 5M20 10H10a6 6 0 0 0 0 12h3', pen: 'M4 20l1-5L16 4l4 4L9 19z', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', back: 'M14 5l-7 7 7 7', mirror: 'M4 12h16M8 7l-5 5 5 5M16 7l5 5-5 5', fire: 'M12 2v5M12 17v5M2 12h5M17 12h5M12 11v2', stupid: 'M4 7h9l3 3h4v3h-9l-2 6H5l2-6H4zM15 3l2 3 3-3',
};
export function icon(n: keyof typeof P) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${P[n]}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"/>`; return s; }
export const money = (n: number) => '$' + Math.ceil(n).toLocaleString('en-US');
