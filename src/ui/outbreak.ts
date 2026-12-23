/** What only act three needs of the menus. Nothing in here may be shown before act three is open. */
import type { LevelId } from '../core/catalog';
import { h } from './dom';

/** The same places, after rain. */
export const DAMP: Partial<Record<LevelId, string>> = {
  mayan_ruins: 'The jungle has been trying this for centuries. It got help.', great_wall: 'It goes on for miles. So does what is growing on it.',
  amusement_park: 'Closed for the season. The season disagreed. Please keep hands, feet and spores inside the ride.',
  backyard: 'Home. Quiet. The lawn has never looked healthier, which is new.', china_shop: 'You break it, you bought it. It grew it, it can keep it.', gas_station: 'Unleaded, diesel, and something that came up through pump three.', pinata_shop: 'Stuffed again. Not with sweets, and not by anyone.',
  museum: 'Free admission. The permanent collection has become more permanent.', army_depot: 'Sold as seen. Then it was not seen for a while, and now this.', aquarium: 'The filters gave up. Whatever is in the tanks did not.', fireworks_factory: '0 days since the last accident. Keep your powder dry. Theirs is damp.',
  balloon_factory: 'Some of these are inflating by themselves. Do not hold the string.', everything_store: 'Fresh produce, all aisles. It has started doing its own shopping.', oil_refinery: 'It drinks crude. It is in a crude mood. Please sign out at the gate.', downtown: 'Prime location. The new landlord has already put down roots.',
};
const CAPS = ['#8d5bb0', '#d9a53a', '#c9752c', '#a9b84a', '#6d4690'];
/** x along the edge, height, cap width, colour, all in the picture's own units. The big ones come up last. */
const PATCH: readonly (readonly [number, number, number, number])[] = [[14, 17, 15, 2], [30, 31, 26, 0], [52, 13, 11, 1], [92, 12, 12, 3], [107, 22, 18, 4], [186, 10, 9, 2], [222, 15, 14, 0], [240, 26, 20, 3], [283, 13, 12, 2], [304, 40, 34, 1], [331, 24, 21, 0], [349, 12, 11, 2]];
/** Mushrooms standing on whatever is under them. They grow in while you read. */
export function patch() {
  const e = h('div', 'patch'); e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="0 0 360 46">${PATCH.map(([x, t, w, c]) => { const r = w / 2, y = 46 - t, s = w * 0.13, d = r * 1.05; return `<g style="animation-delay:${(0.35 + t * 0.03).toFixed(2)}s"><path d="M${x - s} ${y}Q${x - s * 0.6} ${46 - t * 0.4} ${x - s * 1.7} 46H${x + s * 1.7}Q${x + s * 0.6} ${46 - t * 0.4} ${x + s} ${y}Z" fill="#e9d9ae"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.94}" ry="${r * 0.2}" fill="#5a3a22"/><path d="M${x - r} ${y}C${x - r} ${y - d} ${x + r} ${y - d} ${x + r} ${y}Q${x} ${y + r * 0.22} ${x - r} ${y}Z" fill="${CAPS[c]}"/><g fill="#f4ffb0"><circle cx="${x - r * 0.42}" cy="${y - d * 0.36}" r="${r * 0.13}"/><circle cx="${x + r * 0.12}" cy="${y - d * 0.55}" r="${r * 0.17}"/><circle cx="${x + r * 0.55}" cy="${y - d * 0.25}" r="${r * 0.1}"/></g></g>`; }).join('')}</svg>`.repeat(3); /* wide screens get more of it: screens.css */ return e;
}
/** Evidence. */
export function boot() {
  const e = h('span', 'boot'), bar = (y: number, a: number, b: number) => `<path d="M${a} ${y}L${(a + b) / 2} ${y - 5}L${b} ${y}V${y + 5}L${(a + b) / 2} ${y}L${a} ${y + 5}Z"/>`; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="0 0 60 130" fill="currentColor">${[[16, 17, 41], [27, 11, 47], [38, 9, 49], [49, 9, 49], [60, 11, 48], [71, 14, 45], [94, 17, 43], [105, 16, 44], [116, 18, 42]].map(([y, a, b]) => bar(y!, a!, b!)).join('')}<path d="M30 2C12 2 4 20 5 42C6 58 12 68 12 84C11 104 13 128 30 128C47 128 49 104 48 84C48 68 54 58 55 42C56 20 48 2 30 2Z" fill="none" stroke="currentColor" stroke-width="3"/></svg>`; return e;
}
