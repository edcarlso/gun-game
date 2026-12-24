declare const __VERSION__: string;
import RAPIER from '@dimforge/rapier3d-compat';
import { badKey, saveKey, seated, sit } from './core/profiles';
import { Game } from './game/game';

const canvas = document.getElementById('game') as HTMLCanvasElement, ui = document.getElementById('ui')!;
// Before anything can fail, so a screenshot of a broken start says which build it was too.
const ver = document.createElement('div'); ver.id = 'ver'; ver.textContent = `v${__VERSION__}`; document.body.append(ver);
/** The save the game is about to start with. A reload has to come back to the same one, so the tab writes down whose it is. */
const who = seated(); sit(who);
const KEY = saveKey(who), BAD = badKey(who), STEP = 'gun-game-bad-save';
const box = (f: () => void) => { try { f(); } catch { /* storage blocked */ } };
let step = ''; box(() => { step = sessionStorage.getItem(STEP) ?? ''; });
// Two starts failed with a save in place (once may be a hiccup: '0'): set that save aside (kept, not deleted) and try once with a fresh one.
if (step === '1') box(() => { const bad = localStorage.getItem(KEY); if (bad) localStorage.setItem(BAD, bad); localStorage.removeItem(KEY); sessionStorage.setItem(STEP, (step = '2')); });
(async () => {
  let loaded = false;
  try {
    await RAPIER.init(); loaded = !!document.createElement('canvas').getContext('webgl2');
    const g = new Game(canvas, ui); g.start(); document.getElementById('boot')?.remove(); box(() => sessionStorage.removeItem(STEP));
    (window as any).__gg = g; // console / smoke-test handle
  } catch (e) {
    console.error(e); let again = false;
    if (loaded && (!step || step === '0')) box(() => { if (localStorage.getItem(KEY)) { sessionStorage.setItem(STEP, step ? '1' : '0'); again = true; } });
    if (again) { location.reload(); return; }
    if (step === '2') box(() => { const old = localStorage.getItem(BAD); if (old) localStorage.setItem(KEY, old); }); // not the save's fault
    const b = document.getElementById('boot'); if (b) b.innerHTML = '<b>COULD NOT START</b><p>This game needs WebGL 2 and WebAssembly. Try a current version of Chrome, Safari, Firefox or Edge.</p>';
  }
})();
