import { ACT_TWO, type Act, type LevelId } from '../core/catalog';
import type { GameApi, GameMode } from '../core/types';
import { btn, h, type Nav, type Screen } from './dom';

/** One page of bad news between the acts. Shown once, gone in one tap. */
export function interludeScreen(game: GameApi, nav: Nav): Screen {
  let to: { id: LevelId; mode: GameMode; act: Act } = { id: 'backyard', mode: 'rampage', act: 2 };
  const strip = h('div', 'il-strip', ...ACT_TWO.map((id, i) => { const l = game.levels.find((x) => x.id === id), e = h('span', 'il-p', h('b', '', id === 'mars' ? 'THEIRS' : 'OCCUPIED')); e.style.background = l?.poster ?? '#25160e'; e.style.setProperty('--i', String(i)); return e; })); strip.setAttribute('aria-hidden', 'true');
  const go = btn("FINE. I'LL DO IT AGAIN", 'primary', () => { game.save.invasion.met = true; game.commit(); game.play(to.id, to.mode === 'invasion' ? 'rampage' : to.mode, to.act); }, { icon: 'play', auto: true });
  const item = (n: string, t: string) => h('li', '', h('b', '', n), t);
  const el = h('section', 'screen interlude', h('div', 'il-box scroll', h('p', 'il-act', 'ACT TWO'), h('h2', 'il-t', 'THEY CAME BACK'), strip,
    h('div', 'il-letter', h('p', 'il-re', 'Re: your recent visit to everywhere'), h('p', '', 'Dear policyholder. The robots you met downtown have moved into every place you ever wrecked. We had just finished tidying.'), h('ol', '', item('They shoot back. ', 'Glowing things are slow. Step aside.'), item('You dent. ', 'Go four seconds without a hit and you mend.'), item('You keep the money. ', 'Even if you get scrapped. We checked. Twice.')), h('p', 'il-sig', 'Yours, on hold, The Insurance Company'))), h('footer', 'il-f', go, btn('NOT NOW', 'slab', () => nav.back(), { sfx: 'ui_back' })));
  return { el, show(arg) { if (arg) to = arg as typeof to; game.audio.play('invasion_siren', { gain: 0.5 }); } };
}
