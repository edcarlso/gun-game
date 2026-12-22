import type { InputState } from './types';

export const makeInput = (): InputState => ({ moveX: 0, moveY: 0, lookX: 0, lookY: 0, fire: false, alt: false, aim: false, jump: false, sprint: false, queue: [], touch: false });

/** Keyboard + mouse. Touch lives in ui/. `active` gates gameplay input so menus stay clickable. */
export class DesktopInput {
  private keys = new Set<string>();
  constructor(private el: HTMLElement, private s: InputState, private active: () => boolean, private onUnlockPointer: () => void) {
    addEventListener('keydown', this.key); addEventListener('keyup', this.key);
    addEventListener('blur', () => this.reset());
    document.addEventListener('pointerlockchange', () => { if (!this.locked && this.active()) this.onUnlockPointer(); });
    addEventListener('mousemove', (e) => {
      if (!this.active() || !(this.locked || this.dragging)) return;
      // Some browsers emit a huge bogus delta right after locking.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      s.lookX += e.movementX * 0.0022; s.lookY += e.movementY * 0.0022;
    });
    el.addEventListener('mousedown', (e) => {
      if (!this.active()) return;
      s.touch = false; e.preventDefault();
      if (!this.locked) { this.lock(); this.dragging = true; }
      if (e.button === 0) s.fire = true; else if (e.button === 2) s.aim = true; else if (e.button === 1) s.alt = true;
    });
    addEventListener('mouseup', (e) => { this.dragging = false; if (e.button === 0) s.fire = false; if (e.button === 1) s.alt = false; if (e.button === 2) s.aim = false; });
    addEventListener('contextmenu', (e) => { if (this.active()) e.preventDefault(); });
    el.addEventListener('wheel', (e) => { if (this.active()) { e.preventDefault(); this.wheel(e.deltaY); } }, { passive: false });
  }
  private dragging = false; private lastWheel = 0;
  private wheel(d: number) {
    const now = performance.now(); if (now - this.lastWheel < 120 || !d) return;
    this.lastWheel = now; this.s.queue.push(d > 0 ? 'next' : 'prev');
  }
  get locked() { return document.pointerLockElement === this.el; }
  lock() {
    if (matchMedia('(pointer: coarse)').matches && this.s.touch) return;
    try { const p = this.el.requestPointerLock?.() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* unsupported: drag-look still works */ }
  }
  unlock() { if (this.locked) document.exitPointerLock(); }
  reset() { this.keys.clear(); const s = this.s; s.moveX = s.moveY = 0; s.fire = s.alt = s.aim = s.jump = s.sprint = false; this.dragging = false; }
  private key = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    const down = e.type === 'keydown', c = e.code;
    if (!this.active()) return;
    if (/^(Space|Arrow|Tab)/.test(c)) e.preventDefault();
    if (down && !e.repeat) {
      const q = this.s.queue;
      if (c === 'KeyR') q.push('reload'); else if (c === 'KeyQ') q.push('prev'); else if (c === 'KeyE') q.push('next');
      else if (c === 'KeyV' || c === 'KeyC') q.push('stance'); else if (c === 'KeyF') q.push('flourish'); else if (c === 'KeyX') q.push('firegroup');
      else if (c === 'KeyP' || c === 'Escape') q.push('pause'); else if (c === 'KeyG' || c === 'Tab') q.push('gunsmith');
      else if (/^Digit[1-9]$/.test(c)) q.push({ slot: +c[5]! - 1 });
    }
    down ? this.keys.add(c) : this.keys.delete(c);
    const k = (...n: string[]) => (n.some((x) => this.keys.has(x)) ? 1 : 0), s = this.s;
    s.moveX = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); s.moveY = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
    s.jump = !!k('Space'); if (c === 'KeyT') s.alt = down; s.sprint = !!k('ShiftLeft', 'ShiftRight');
    if (down) s.touch = false;
  };
}
