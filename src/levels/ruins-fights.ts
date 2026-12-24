import * as THREE from 'three';
import type { BotId } from '../core/catalog';
import type { Arrival, InvasionDef, LevelBuilder, WaveGroup } from '../core/types';
import { APART, Site, STICK } from './invasion-kit';
import { at, byHand, g as fun, wave, type Growth } from './outbreak-kit';
import { mayanRuins } from './mayanRuins';

const bot = (kind: string, count: number, delay = 0, gap = 1.1, on?: number): WaveGroup => ({ bot: `bot_${kind}` as BotId, count, delay, gap, at: on }), pod = (x: number, z: number): Arrival => ({ p: [x, 0, z], how: 'pod' }), beam = (x: number, z: number, y: number): Arrival => ({ p: [x, y, z], how: 'beam' });

/** Parked across two helipads, of which there is one. When it is over it goes, and takes the evening with it. */
let leave: (() => void) | null = null;
function ship(b: LevelBuilder) {
  const hull = new THREE.Group(); b.statics(hull, []); const s = new Site(Object.create(b, { statics: { value: (o: THREE.Object3D) => { hull.add(o); } } }) as LevelBuilder, 21); s.saucer([20.5, 10.5, 9.4], 6.4, { tilt: [0.1, 0, -0.17], beam: 0.1, spin: 0.22 }); s.done();
  let t = -1; leave = () => { if (t < 0) { t = 0; b.audio.play('pod_fall', { gain: 0.9, pitch: 0.5 }); b.shake(0.4); } };
  b.tick((dt) => { if (t < 0 || t > 6) return; t += dt; const k = Math.max(0, t - 0.6); hull.position.set(k ** 3 * 0.9, k ** 2 * 3.2, -(k ** 3) * 1.4); hull.rotation.z = Math.min(0.3, k * 0.08); if (t > 6) hull.visible = false; });
}

/** Act two. They would like it known that they had nothing to do with it. */
export const INVASION: InvasionDef = {
  hello: 'They say they did not build it. Nobody had asked.',
  waves: [
    wave('GUIDED TOUR', 'They did not wait for the guide.', bot('claw', 5, 0, 1.1), bot('laser', 2, 5, 1.6), bot('claw', 2, 9)),
    wave('HOME GAME', 'Two walls. Bring something that bounces.', bot('saw', 5, 0, 1.3, 1), bot('roller', 4, 6, 1.8, 2), bot('claw', 3, 12)),
    wave('HIGH GROUND', 'It has stairs. They have noticed.', bot('laser', 3, 0, 1.5, 0), bot('claw', 4, 4, 1.1), bot('shield', 1, 10, 1, 4), bot('saw', 3, 14)),
    wave('PEAK SEASON', 'Everybody at once, no booking.', bot('roller', 5, 0, 1.6), bot('shield', 2, 5, 4, 5), bot('laser', 4, 9, 1.4), bot('claw', 4, 16, 1), bot('saw', 5, 17, 1)),
  ],
  arrivals: [beam(0, -9.2, 6), pod(-19.5, -8), pod(-19.5, -17), pod(9.5, 5), pod(8, 12), pod(-8, 5), pod(16.6, -9.6), pod(-12, 22)],
  sky: { top: 0x241a6a, horizon: 0xe08a6a, sunColor: 0xffc890, sunIntensity: 2.6, ambient: 0xccd0f0, ambientIntensity: 1.2, fog: { color: 0xa87a86, near: 55, far: 250 } },
  onWave(n, b) { if (n === 3) b.skyTo({ horizon: 0xe8703c, sunColor: 0xffa468, fog: { color: 0xa8604a, near: 55, far: 240 } }, 6); },
  onWin(b) { leave?.(); const { top, horizon, sunColor, sunIntensity, ambient, ambientIntensity, fog } = mayanRuins.sky; b.skyTo({ top, horizon, sunColor, sunIntensity, ambient, ambientIntensity, fog }, 4); },
  extras(b) {
    ship(b); const s = new Site(b, 13); s.wreck(-25.4, -24, 2.3, 0.9, { ...APART, name: 'Write-Off', mat: 'metal', hp: 300, value: 100, mass: 900, sound: 'gong_tin', pitch: 0.7, bursts: [['sparks', 30]] }); s.breaks({ ...APART, name: 'Return to Sender', mat: 'metal', hp: 130, value: 50, bursts: [['sparks', 24]] }, (s) => s.relic('bot_pod', [7.9, -0.25, 2.2], [0.2, 0.8, -0.24]));
    s.lead([[17.9, 0.7, -12.4], [18.2, 0.08, -10.6], [17.4, 0.08, -4], [18.6, 0.08, 2], [18.4, 0.1, 5.4], [19.4, 3, 7], [20.2, 8.8, 9]], 0.07).ring(20.5, 9.4, 2.7);
    s.post('PLEASE DO NOT CLIMB\nWE HAVE WINGS', 1.8, 0.56, -4.6, 1.9, 0.3, { bg: '#1f8a4a', fg: '#fff', border: '#fff' }, STICK).saucer([-44, 34, -74], 9, { tilt: [0.14, 0, 0.12] }); s.saucer([30, 40, -92], 10, { tilt: [0.12, 0, -0.14] }); s.done();
  },
};

let wild: Growth | null = null;
/** Act three. It took thirteen centuries last time. How it is written: outbreak-kit.ts */
export const OUTBREAK: InvasionDef = {
  hello: 'Gardening was not in the restoration budget.',
  waves: [
    wave('LOW SEASON', 'Quiet. Damp. Moving.', fun('shambler', 4, 0, 0.9, 0), fun('runner', 3, 3, 1.2, 1), fun('shambler', 4, 8, 0.8, 6)),
    wave('EXTRA TIME', 'Both ends of the court.', fun('runner', 3, 0, 1, 3), fun('runner', 3, 1, 1, 4), fun('puffer', 2, 5, 1.5, 3), fun('shambler', 4, 8, 0.7, 4), fun('husk', 1, 13, 1, 0)),
    wave('NEW MANAGEMENT', 'She has taken the summit. Break the bulb first.', fun('mother', 1, 0, 1, 2), fun('husk', 1, 2, 1, 1), fun('shambler', 4, 5, 0.8, 0), fun('runner', 3, 11, 1), fun('husk', 1, 15, 1, 6)),
    wave('OVERGROWN', 'By about thirteen centuries.', fun('runner', 4, 0, 0.9), fun('spitter', 3, 4, 2, 2), fun('puffer', 3, 7, 1, 0), fun('mother', 1, 10, 1, 5), fun('husk', 2, 13, 2, 1), fun('shambler', 5, 18, 0.6, 6), fun('runner', 4, 23, 0.9)),
  ],
  arrivals: [at(0, 3.5), at(8.5, 6), at(0, -9.2, 6), at(-19.5, -4.6), at(-19.5, -20.6), at(17, -8.2), at(-8, 6), at(9, 21), at(-13, 21)],
  sky: { top: 0x3d6a72, horizon: 0xe2d27a, sunColor: 0xffe0a0, sunIntensity: 2.7, ambient: 0xd8e4c0, ambientIntensity: 1.25, fog: { color: 0xb8c07c, near: 45, far: 210 } },
  onWave(n) { if (n === 1) wild?.wake(1); if (n === 2) wild?.wake(0); if (n === 3) wild?.wake(2); },
  extras: byHand(307, [0, 0, 24], (s) => {
    wild = s; s.skins = ['teal', 'ochre', 'rose', 'cream', 'ochre']; const art = s.art.bind(s);
    for (const [x, z, h, skin] of [[-44, -40, 24, 'rose'], [42, -52, 28, 'ochre'], [58, 2, 20, 'teal'], [-60, -4, 22, 'teal'], [-24, -66, 30, 'cream'], [46, 44, 18, 'rose']] as const) s.giant(x, z, h, { solid: false, skin, seg: 13 });
    s.plant([[-12, 3.4, 5, 'rose'], [11.6, 1.4, 5.4, 'ochre'], [-6.2, 21.6, 4.4, 'teal'], [6.4, 13.4, 4.2, 'rose'], [-23.6, 18.4, 5, 'ochre'], [26.4, 14, 5.6, 'teal'], [-12.2, -25, 5.8, 'teal'], [10, -24.6, 5.4, 'rose'], [23.8, -24.8, 6, 'ochre'], [-27, 2, 5.6, 'rose']]); s.art = (f, t) => art(f, t, false); // only the tall ones throw a shadow worth drawing twice
    s.notice('KEEP TO THE PATH\nWHILE THERE IS ONE', 1.8, 0.56, 3.5, 14.6, -0.2);
    // The hill, tier by tier. The house on top is not touched: nothing grows on it, and nobody knows why.
    for (const [x, y, z, a, k] of [[-6.4, 0.2, -1.98, 0, 1.6], [7.2, 0.2, -1.98, 0, 1.5], [-4.2, 1.7, -3.78, 0, 1.4], [6.6, 1.7, -3.78, 0, 1.4], [-3.9, 3.2, -5.58, 0, 1.3], [4.3, 3.2, -5.58, 0, 1.3], [-10.02, 0.2, -11, -Math.PI / 2, 1.5], [-8.22, 1.7, -14, -Math.PI / 2, 1.4], [10.02, 0.2, -6, Math.PI / 2, 1.5], [8.22, 1.7, -7.4, Math.PI / 2, 1.3]] as const) s.shelf(x, y, z, a, 3, 1.1, { k: k * 1.15 });
    for (const [x, y, z, n] of [[-7.4, 1.5, -2.9, 6], [8.8, 1.5, -2.7, 7], [-6.8, 3, -4.7, 7], [6.6, 3, -4.6, 6], [-4.6, 4.5, -6.5, 6], [5, 4.5, -6.4, 6], [-9.1, 1.5, -9, 6], [-7.3, 3, -14, 7], [-5.5, 4.5, -11, 6], [9.1, 1.5, -5.4, 6], [-4.2, 6, -16, 5], [4, 6, -16, 5]] as const) s.cluster(x, z, n - 3, 0.45, { y, k: 2.1 });
    for (const [x, z] of [[-3.8, 1.2], [3.7, 1], [-1.4, 7.6], [1.8, 13], [-9, 9.8], [-15, 6.4], [13.2, 8], [-19.5, -1.8], [-13.6, 16.8], [15, -3]] as const) s.cluster(x, z, 4, 0.7, { k: 2.2 }).veins(x, z, 2.6, 6); s.veins(-1.4, -9.4, 1.6, 6, 6.01).veins(2.2, -8.8, 1.4, 5, 6.01);
    s.later(-29.5, -14, (q) => q.giant(0, 0, 13, { solid: false, skin: 'ochre', seg: 14 }), { when: 1, size: 1 }).later(2, -25.6, (q) => q.giant(0, 0, 12, { solid: false, skin: 'rose', seg: 14 }), { when: 0, delay: 0.5, size: 1 }).later(-52, -30, (q) => q.giant(0, 0, 34, { solid: false, skin: 'teal', seg: 14 }), { when: 2, delay: 0.8, size: 1 }).later(31.5, -16, (q) => q.giant(0, 0, 15, { solid: false, skin: 'cream', seg: 14 }), { when: 2, delay: 1.6, size: 1 });
  }, { clusters: 4, about: 5, climb: 4 }),
};
