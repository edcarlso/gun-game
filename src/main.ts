import RAPIER from '@dimforge/rapier3d-compat';
import { Game } from './game/game';

const canvas = document.getElementById('game') as HTMLCanvasElement, ui = document.getElementById('ui')!;
(async () => {
  try {
    await RAPIER.init();
    const g = new Game(canvas, ui); g.start(); document.getElementById('boot')?.remove();
    (window as any).__gg = g; // console / smoke-test handle
  } catch (e) {
    console.error(e); const b = document.getElementById('boot'); if (b) b.innerHTML = '<b>COULD NOT START</b><p>This game needs WebGL 2 and WebAssembly. Try a current version of Chrome, Safari, Firefox or Edge.</p>';
  }
})();
