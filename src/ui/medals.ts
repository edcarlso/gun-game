import type { Act, LevelId } from '../core/catalog';
import { RUNG } from '../core/catalog';
import { medalPay, medalsFor } from '../core/medals';
import { recordOf } from '../core/shop';
import type { GameApi, MedalLine } from '../core/types';
import { h, money } from './dom';
import { icon } from './icons';
import './medals.css';

/** What there is to win at a place, outside a run. */
export function medalsAt(game: GameApi, act: Act, id: LevelId): MedalLine[] {
  const got = recordOf(game.save, id, act)?.medals, pay = medalPay(act, RUNG[id]); return medalsFor(act, id, !!game.save.invasion.seen).map((d) => ({ key: d.key, text: d.text, now: '', state: got?.includes(d.key) ? 'won' : 'open', pay }));
}
const SAYS: Record<MedalLine['state'], string> = { won: 'won', new: 'just won', lost: 'not this time', open: 'not yet' };
/** One line each. `where` decides what stands on the right: the price on a card, the state of affairs in a pause, what happened in the results. */
export function medalList(l: readonly MedalLine[], where: 'card' | 'pause' | 'end') {
  const lost = l.filter((m) => m.state === 'lost'), same = lost.length > 1 && lost[0]!.now.length > 12 && lost.every((m) => m.now === lost[0]!.now) ? lost[0]!.now : ''; // one reason for all of them is said once
  return h('span', `mds mds-${where}`, ...l.map((m) => { const e = h('span', `md md-${m.state}`, icon('medal'), h('span', 'md-t', h('b', '', m.text), where !== 'card' && h('span', 'md-n', m.state === 'won' ? 'Already yours' : same && m.state === 'lost' ? '' : m.now)), m.state === 'new' ? h('em', '', `+${money(m.pay)}`) : m.state === 'open' && where !== 'end' && h('em', '', money(m.pay))); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `Medal: ${m.text}, ${SAYS[m.state]}${m.now && m.state !== 'won' ? `, ${m.now}` : ''}`); return e; }), same && h('span', 'md-why', `${same[0]!.toUpperCase()}${same.slice(1)}.`));
}
