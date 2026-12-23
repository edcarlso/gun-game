import { ACT_THREE, ACT_TWO, type Act, type LevelId } from '../core/catalog';
import type { GameApi, GameMode } from '../core/types';
import { words } from '../core/words';
import { btn, h, type Nav, type Screen } from './dom';
import { boot, patch } from './outbreak';

interface Letter { places: readonly LevelId[]; stamp(id: LevelId): string; go: string; re: string; dear: string; points: [string, string][]; sign: string }
const LETTERS: Record<2 | 3, Letter> = {
  2: { places: ACT_TWO, stamp: (id) => (id === 'mars' ? 'THEIRS' : 'OCCUPIED'), go: "FINE. I'LL DO IT AGAIN", re: 'Re: your recent visit to everywhere', dear: 'Dear policyholder. The robots you met downtown have moved into every place you ever wrecked. We had just finished tidying.', sign: 'Yours, on hold, The Insurance Company',
    points: [['They shoot back. ', 'Slowly. Step aside.'], ['They are plated. ', 'Except where it glows amber.'], ['You dent. ', 'Go four seconds without a hit and you mend.'], ['You keep the money. ', 'Even if you get scrapped. We checked.']] },
  3: { places: ACT_THREE, stamp: () => 'DAMP', go: 'GO HOME', re: 'Re: your boots', dear: 'Dear policyholder. Welcome back to Earth. It is lovely and quiet here. However, you did not wipe your feet, and something from Mars came home on your boots. It likes the lawn.', sign: 'Yours, in gloves, The Insurance Company',
    points: [['Aim for the caps. ', 'The rest soaks up bullets, however large and expensive.'], ['Keep moving. ', 'Cracks, dust and puddles all have an edge. Be on the other side of it.'], ['Pick the right one first. ', 'If one of them is mending the others, that one.']] },
};
/** One page of bad news between the acts. Shown once each, gone in one tap. */
export function interludeScreen(game: GameApi, nav: Nav): Screen {
  let to: { id: LevelId; mode: GameMode; act: Act } = { id: 'backyard', mode: 'rampage', act: 2 }; const el = h('section', 'screen interlude');
  const item = (n: string, t: string) => h('li', '', h('b', '', n), t);
  function paint(act: 2 | 3) {
    const x = LETTERS[act], say = words(act), strip = h('div', 'il-strip', ...x.places.map((id, i) => { const l = game.levels.find((q) => q.id === id), e = h('span', 'il-p', h('b', '', x.stamp(id))); e.style.background = l?.poster ?? '#25160e'; e.style.setProperty('--i', String(i)); return e; })); strip.setAttribute('aria-hidden', 'true');
    const go = btn(x.go, 'primary', () => { (act === 3 ? game.save.outbreak : game.save.invasion).met = true; game.commit(); game.play(to.id, to.mode === 'invasion' ? 'rampage' : to.mode, to.act); }, { icon: 'play', auto: true }); el.classList.toggle('fun', act === 3);
    el.replaceChildren(h('div', 'il-box scroll', h('p', 'il-act', say.act), h('h2', 'il-t', say.tag), strip, act === 3 && patch(), h('div', 'il-letter', act === 3 && boot(), h('p', 'il-re', x.re), h('p', '', x.dear), h('ol', '', ...x.points.map(([a, b]) => item(a, b))), h('p', 'il-sig', x.sign))), h('footer', 'il-f', go, btn('NOT NOW', 'slab', () => nav.back(), { sfx: 'ui_back' })));
  }
  return { el, show(arg) { if (arg) to = arg as typeof to; const act = to.act === 3 ? 3 : 2; paint(act); game.audio.play(words(act).alarm, { gain: 0.5 }); } };
}
