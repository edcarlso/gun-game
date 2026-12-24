/** UI harness: a mock GameApi. Drive it from the console: __ui.menu(), __ui.play({combo: 23}), __ui.results(3) ... */
import { PRICES, RANKS, WEAPON_IDS, type News } from '../src/core/catalog';
import { makeInput } from '../src/core/input';
import { freshSave } from '../src/core/save';
import { costOf, openLevels, ownedOf, type Need } from '../src/core/shop';
import type { GameApi, GameState, GunBuild, HudState, LevelDef, Results, StanceId } from '../src/core/types';
import { getPart } from '../src/guns';
import { LEVELS } from '../src/levels';
import { createUi } from '../src/ui';

const log: string[] = [], save = freshSave(), input = makeInput();
const NAMES: Record<string, [string, string]> = { pinata_shop: ['Piñata Emporium', 'Forty burros. No survivors.'], army_depot: ['Army Surplus Depot', 'Property of the government, briefly.'], fireworks_factory: ['Fireworks Factory', 'Safety record: spotless until today.'], everything_store: ['The Everything Store', 'If it exists, it can be broken here.'] };
const levels = [...LEVELS, ...Object.entries(NAMES).filter(([id]) => !LEVELS.some((l) => l.id === id)).map(([id, [name, blurb]]) => ({ ...LEVELS[0]!, id, name, blurb } as LevelDef))];
const audio = new Proxy({}, { get: (_t, k) => (...a: unknown[]) => { if (k === 'play') log.push(`sfx:${a[0]}`); } }) as GameApi['audio'];
const STANCES: [StanceId, string][] = [['classic', 'Textbook'], ['gangsta', 'Sideways'], ['car', 'Tucked In'], ['teacup', 'Tea Time'], ['akimbo', 'One Each'], ['akimbo_x', 'Crossed Arms'], ['upside_down', 'Upside Down'], ['overhead', 'Hail Mary']];
const sync = () => { for (const id of WEAPON_IDS) if (ownedOf(save, id) && !save.builds.some((b) => b.id === `stock:${id}`)) save.builds.push({ id: `stock:${id}`, name: getPart(id).name, tree: { part: id }, finish: 'stock', stance: 'auto' }); };
const mock = {
  state: 'menu' as GameState, save, input, audio, levels,
  play(l: string, m: string) { log.push(`play:${l}:${m}`); set('playing'); }, resume() { log.push('resume'); set('playing'); }, pause() { set('paused'); }, restart() { log.push('restart'); set('playing'); }, finish() { log.push('finish'); }, toMenu() { log.push('toMenu'); set('menu'); },
  openGunsmith(id?: string) { log.push(`smith:${id ?? ''}`); set('gunsmith'); }, closeGunsmith() { set('menu'); }, equip(id: string) { save.equipped = id; log.push(`equip:${id}`); }, commit() {}, applySettings() { sync(); log.push('apply'); }, resetSave() { log.push('reset'); },
  buy(need: Need) { if (costOf(need) > save.cash) return false; save.cash -= costOf(need); for (const [id, n] of need) save.owned[id] = (save.owned[id] ?? 0) + n; sync(); log.push(`buy:${[...need.keys()]}`); return true; }, pairNeed: () => null,
  displayName: (id: string) => levels.find((l) => l.id === id)?.name ?? getPart(id as never).name,
  rank() { let i = 0; RANKS.forEach((r, k) => { if (save.career >= r[0]) i = k; }); return { name: RANKS[i]![1], index: i, next: RANKS[i + 1]?.[0] ?? null }; },
  stancesForEquipped: () => STANCES.map(([id, name]) => ({ id, name })), setStance(s: StanceId) { log.push(`stance:${s}`); },
};
const ui = createUi(document.getElementById('ui')!, mock as unknown as GameApi);
const set = (s: GameState, d?: Results) => { mock.state = s; ui.setState(s, d); };
const base: HudState = { gunName: 'Grandad\u2019s 9mm', stanceName: 'Textbook', mode: 'rampage', levelName: 'The Backyard', ammo: [{ name: '9mm', cur: 11, max: 15, alt: false }], reloading: false, fireGroup: 'all', score: 1240, combo: 0, comboT: 0, timeLeft: 71.3, destruction: 0.41, cash: 0, showOff: 0, aim01: 0, overlay: 'none', spread: 8, onTarget: false, fps: 60 };
const gun = (part: string, name: string, kids?: GunBuild['tree']['kids']) => { const b: GunBuild = { id: `c:${part}`, name, tree: { part: part as never, kids }, finish: 'stock', stance: 'auto', custom: true }; save.builds.push(b); return b; };
const api = {
  ui, log, input, save, mock,
  /** Someone who earned n in all and spent about half of it, cheapest guns first. */
  career(n: number) { save.career = n; save.cash = n; save.owned = { pistol_9mm: 1 }; for (const id of [...WEAPON_IDS].sort((a, b) => PRICES[a] - PRICES[b])) if (id !== 'pistol_9mm' && PRICES[id] <= save.cash - n / 2) { save.owned[id] = 1; save.cash -= PRICES[id]; } save.opened = ['backyard']; openLevels(save); save.builds.length = 1; sync(); }, gun, set,
  play(o: Partial<HudState> = {}) { if (mock.state !== 'playing') set('playing'); save.seen = ['hint:basics', 'hint:swap', 'hint:alt']; const h = { ...base, cash: save.cash, ...o }; ui.hud(h); return h; },
  results(stars: number, news: News[] = ([{ id: 'china_shop', type: 'level' }, { id: 'uzi', type: 'weapon' }, { id: 'smg_mp5', type: 'weapon' }] as News[]).slice(0, stars)) { set('results', { level: 'backyard', mode: 'rampage', score: 4218 * (stars + 1), pct: [0.2, 0.44, 0.71, 0.96][stars]!, stars, best: stars > 1, destroyed: 87, shots: 312, topCombo: 34, biggest: stars ? { name: 'Porcelain Bull', value: 1800 } : null, news }); },
  bench(n = 2000) { const h = { ...base, cash: 900 }; const t = performance.now(); for (let i = 0; i < n; i++) { h.score += 7; h.spread = i % 40; h.combo = i % 60; h.comboT = 1 - (i % 30) / 30; h.timeLeft! -= 0.016; ui.hud(h); } return (performance.now() - t) / n; },
};
(window as unknown as { __ui: typeof api }).__ui = api; set('menu');
