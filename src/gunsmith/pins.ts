import type { SocketInstance } from '../core/types';
import { damp } from '../core/math';
import type { Pin, Stage } from './stage';
import { btn, el, icon } from './dom';

export interface PinSpec { s: SocketInstance; label: string; full: boolean; minor: boolean; ghost?: boolean }
interface P extends PinSpec { b: HTMLButtonElement; line: HTMLElement; pin: Pin; ox: number; oy: number; x: number; y: number; r: number; lx: number; ly: number; o: number; show: boolean }

/** Floating socket buttons: follow the model, shove each other apart, dim when their rail faces away. */
export class Pins {
  readonly root = el('div', 'gs-pins'); private list: P[] = []; private area = { x: 0, y: 0, w: 1, h: 1 };
  constructor(private stage: Stage, private pick: (path: string) => void) {}
  setArea(x: number, y: number, w: number, h: number) { this.area = { x, y, w, h }; }
  set(specs: PinSpec[], sel: string | null) {
    const small = innerHeight <= 520 || innerWidth <= 820, old = new Map(this.list.map((p) => [p.s.path, p]));
    this.list = specs.map((sp) => {
      const was = old.get(sp.s.path); let b = was?.b, line = was?.line; old.delete(sp.s.path);
      if (!b || !line) { line = el('i'); const path = sp.s.path; b = btn('gs-pin', [line, el('s', '', icon('plus')), el('em')], () => this.pick(path)); b.style.opacity = '0'; this.root.append(b); }
      b.className = `gs-pin${sp.full ? ' full' : ''}${sp.minor ? ' minor' : ''}${sp.ghost ? ' ghost' : ''}${sel === sp.s.path ? ' sel' : ''}`; b.setAttribute('aria-label', sp.full ? `${sp.s.def.label}: ${sp.label}` : `${sp.s.def.label}: empty`); b.querySelector('em')!.textContent = sp.full ? sp.label : sp.s.def.label;
      return { ...sp, b, line, pin: was?.pin ?? { x: 0, y: 0, facing: 1, ok: false }, ox: was?.ox ?? 0, oy: was?.oy ?? 0, x: 0, y: 0, r: (sp.minor ? 15 : 22) * (small ? 0.78 : 1), lx: 1e9, ly: 1e9, o: -1, show: true };
    });
    for (const p of old.values()) p.b.remove();
  }
  update(dt: number) {
    const L = this.list, a = this.area, hide = this.stage.busy;
    for (const p of L) { this.stage.pin(p.s, p.pin); p.x = p.pin.x; p.y = p.pin.y; }
    // A few relaxation passes: overlapping buttons push each other along the line between them.
    for (let k = 0; k < 6; k++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const p = L[i]!, q = L[j]!; let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); const min = p.r + q.r; if (d >= min) continue; if (d < 0.5) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; }
      const m = ((min - d) / d) * 0.5; p.x -= dx * m; p.y -= dy * m; q.x += dx * m; q.y += dy * m;
    }
    for (const p of L) {
      const cx = Math.min(a.x + a.w - 24, Math.max(a.x + 24, p.x)), cy = Math.min(a.y + a.h - 24, Math.max(a.y + 24, p.y)); p.ox = damp(p.ox, cx - p.pin.x, 14, dt); p.oy = damp(p.oy, cy - p.pin.y, 14, dt);
      const x = p.pin.x + p.ox, y = p.pin.y + p.oy, sel = p.b.classList.contains('sel'), o = hide || !p.pin.ok ? 0 : sel || p.ghost ? 1 : p.pin.facing < -0.25 ? 0.38 : p.minor ? 0.85 : 1;
      if (Math.abs(x - p.lx) + Math.abs(y - p.ly) > 0.2) { p.lx = x; p.ly = y; p.b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; const len = Math.hypot(p.ox, p.oy); p.line.style.transform = len > 9 ? `rotate(${Math.atan2(-p.oy, -p.ox).toFixed(3)}rad) scaleX(${len.toFixed(1)})` : 'scaleX(0)'; }
      if (o !== p.o) { p.o = o; p.b.style.opacity = String(o); p.b.style.pointerEvents = o ? '' : 'none'; }
    }
  }
}
