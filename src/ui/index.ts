import type { GameApi, UiApi } from '../core/types';
export function createUi(root: HTMLElement, game: GameApi): UiApi {
  const n = () => {}; const b = document.createElement('button'); b.textContent = 'PLAY'; b.style.cssText = 'pointer-events:auto;position:absolute;left:45%;top:70%;font-size:32px'; b.onclick = () => game.play('backyard', 'free'); root.append(b);
  return { setLoading: n, setState: (s) => { b.hidden = s === 'playing'; }, hud: n, hit: n, pop: n, announce: n, unlock: n };
}
