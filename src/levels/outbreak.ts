import * as THREE from 'three';
import type { LevelId } from '../core/catalog';
import { Sculpt, type Surf } from '../core/sculpt';
import type { InvasionDef, LevelBuilder, Prop, SkyDef } from '../core/types';
import type { PropImpl, World } from '../game/world';
import { shroom } from '../game/shrooms';
import { overgrownSky } from '../game/sky';
import { AMBER_GLOW, FLESH, FLESH2, GILL_GLOW } from '../props/fungus/kit';
import { backyard } from './backyard';
import { OUTBREAKS_B } from './outbreak-b';
import { Growth, at, byHand, g, sooner, wave } from './outbreak-kit';
import { OUTBREAK as park } from './park-fights';
import { OUTBREAK as ruins } from './ruins-fights';
import { OUTBREAK as wall } from './wall-fights';

/**
 * Act three: the places at home, with something growing in them. This is the first half, up to the depot; the rest is in outbreak-b.ts, and the ruins, the wall and the fair have a file each, *-fights.ts.
 * One new face per place: shambler and runner in the yard, puffer among the china, spitter at the pumps, husk at the party, mother in the museum, and the depot has the lot.
 * Everything arrives as 'sprout'. The `at` in a group is an index into `arrivals`; two kinds on one index come up as company, which is what a puffer is for.
 */

/** What this run's scenery still has up its sleeve: see Growth.later. */
let wild: Growth | null = null;

// ── the backyard: home, for ten seconds ──
const BOOTS = [-1.05, 3.5] as const, SOLE: Surf = ['matte', '#33251f'], HIDE: Surf = ['matte', '#94603a'], CUFF: Surf = ['matte', '#d8b98a'], MARS: Surf = ['matte', '#c9512a'];
let boots: THREE.Object3D[] = [];
/** One boot, toe towards +Z, not cleaned. */
function boot(b: LevelBuilder, x: number, z: number, ry: number, roll = 0) {
  const s = new Sculpt(); s.box(SOLE, 0.13, 0.035, 0.33, { p: [0, 0.018, 0.04] }).box(SOLE, 0.12, 0.05, 0.1, { p: [0, 0.03, -0.08] }).box(HIDE, 0.115, 0.1, 0.2, { p: [0, 0.085, 0] }).sphere(HIDE, 0.075, { p: [0, 0.075, 0.125], s: [0.84, 0.8, 1.15] }, 10).lathe(HIDE, [[0.066, 0.1], [0.06, 0.2], [0.075, 0.33], [0.06, 0.33], [0.05, 0.2]], { p: [0, 0, -0.045] }, 10).torus(CUFF, 0.071, 0.014, { p: [0, 0.325, -0.045], r: [Math.PI / 2, 0, 0] }, 6.3, 10);
  for (let i = 0; i < 4; i++) s.box(CUFF, 0.07, 0.01, 0.012, { p: [0, 0.15 + i * 0.04, 0.02 - i * 0.004], r: [0.5, 0, i % 2 ? 0.3 : -0.3] }); for (let i = 0; i < 9; i++) { const a = i * 0.7; s.ico(MARS, 0.022 + (i % 3) * 0.008, 0, { p: [Math.sin(a) * 0.066, 0.03 + (i % 2) * 0.02, 0.04 + Math.cos(a) * 0.16], s: [1, 0.7, 1] }); }
  const o = s.build(); o.scale.setScalar(1.5); o.position.set(x, 0.02, z); o.rotation.set(0, ry, roll); b.statics(o, []); boots.push(o); return o;
}
/** Everything as you left it, plus one pair of boots, plus what is growing in the left one. */
function homecoming(b: LevelBuilder, s: Growth) {
  const [x, z] = BOOTS; boots = []; boot(b, x - 0.17, z, 0.5); boot(b, x + 0.22, z - 0.1, 0.15);
  s.art((q) => { q.box(['matte', '#8a6a44'], 1.25, 0.03, 0.75, { p: [0, 0.03, 0] }).box(['matte', '#5a4028'], 1.29, 0.024, 0.79, { p: [0, 0.028, 0] }).sign('WIPE YOUR FEET', 1.1, 0.34, { bg: '#8a6a44', fg: '#2f1f14', border: '#8a6a44' }, { p: [0, 0.05, 0.12], r: [-Math.PI / 2, 0, 0] }); }, { p: [x + 0.02, 0, z + 0.02], r: [0, 0.32, 0] }, false);
  // He walked here from the gate, and it shows.
  s.art((q) => { for (let i = 0; i < 9; i++) { const k = i / 8, px = 1.2 + (x + 0.3 - 1.2) * k, pz = 11 + (z + 0.7 - 11) * k, a = Math.atan2(x + 0.3 - 1.2, z + 0.7 - 11), sd = i % 2 ? 0.13 : -0.13; for (const [d, l] of [[0.05, 0.1], [-0.12, 0.055]] as const) q.cyl(MARS, 0.5, 0.5, 0.012, { p: [px + Math.cos(a) * sd + Math.sin(a) * d, 0.012, pz - Math.sin(a) * sd + Math.cos(a) * d], r: [0, a, 0], s: [0.13, 1, l * 2] }, 'y', 9); } }, undefined, false).post('WELCOME HOME', 1.5, 0.4, -3.75, 2.95, 0.45, { bg: '#fff6e0', fg: '#b8402e', border: '#b8402e' });
  const bud = new Sculpt().cyl(FLESH, 0.012, 0.02, 0.16, { p: [0, 0.08, 0] }, 'y', 6).lathe(AMBER_GLOW, [[0, 0.15], [0.07, 0.14], [0.06, 0.18], [0.03, 0.205], [0, 0.21]], undefined, 9).cyl(FLESH2, 0.008, 0.012, 0.1, { p: [0.03, 0.05, 0.02], r: [0, 0, -0.4] }, 'y', 5).sphere(GILL_GLOW, 0.022, { p: [0.052, 0.1, 0.02] }, 7).build(); bud.position.set(0, 0.24, -0.045); bud.scale.setScalar(0.001); boots[0]!.add(bud); let t = 0; const left = boots[0]!; (b as unknown as World).shrooms.plant([shroom({ r: 0.2, colors: [0xffb52e, 0xe9dcba], follow: (at) => (bud.scale.x > 0.4 && bud.visible && left.parent ? (bud.getWorldPosition(at).setY(at.y + 0.18), 0.2) : 0), hide: () => { bud.visible = false; } })]);
  b.tick((dt) => { if (t > 9) return; t += dt; const k = Math.max(0, Math.min(1, (t - 3.5) / 5)); bud.scale.setScalar(Math.max(0.001, k * k * 1.25)); boots[0]!.rotation.z = t > 6 && t < 9 ? Math.sin(t * 30) * 0.035 * Math.max(0, Math.sin(t * 2.4)) : 0; });
}
/** Up through the lawn a few steps in front of him: where the boots are, if he is still standing about near them. */
function patientZero(b: LevelBuilder) {
  const w = b as unknown as World, me = b.playerPos, spot = new THREE.Vector3(BOOTS[0], 0, BOOTS[1]), look = new THREE.Vector3(), d = Math.hypot(spot.x - me.x, spot.z - me.z); b.arrivals(1); const nav = w.mech.nav, home = me.z > spot.z + 2 && d > 2.9 && d < 9;
  if (!home) { const to = Math.atan2(-me.x, (me.z > -6 ? -9 : 2) - me.z); let ok = false; for (const r of [5.5, 4.5, 7, 8.5]) { for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.4, -1.4]) { spot.set(me.x + Math.sin(to + a) * r, 0, me.z + Math.cos(to + a) * r); if (nav.reachable(spot.x, spot.z) && !w.raycast(b.playerEye, look.set(spot.x, 1.75, spot.z).sub(b.playerEye).normalize(), r) && !b.near(spot, 0.9).some((q) => q.def.hp > 20)) { ok = true; break; } } if (ok) break; } if (!ok) spot.copy(b.arrivals(1, 5)[0]!); }
  spot.y = nav.floorAt(spot.x, spot.z); const p = b.spawn('fun_shambler', spot, { ry: Math.atan2(me.x - spot.x, me.z - spot.z) }) as Prop as PropImpl; w.mech.sprout(p, RISE); return spot;
}
const RISE = 3.3, SUNNY: Partial<SkyDef> = backyard.sky, WILD: Partial<SkyDef> = { ...overgrownSky(backyard.sky, false), top: 0x6a4a86, horizon: 0xe6bf62, sunIntensity: 4 };

/** Mushroom, cloud. Quantity: one. Drawn round 0, 0. */
function bigCloud(s: Growth, h: number) {
  s.giant(0, 0, h, { skin: 'olive', solid: false, seg: 22, lean: 0 }).join(() => s.art((q) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, k = i % 3, r = h * (0.2 + k * 0.07); q.ico(['matte', k ? '#8b9858' : '#7c8a4e'], h * (0.13 - k * 0.012), 1, { p: [Math.sin(a) * r, h * (0.93 - k * 0.055), Math.cos(a) * r], s: [1, 0.72, 1] }); } q.torus(['matte', '#b7b184'], h * 0.13, h * 0.035, { p: [0, h * 0.4, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.7] }, 6.3, 16); q.torus(AMBER_GLOW, h * 0.31, h * 0.008, { p: [0, h * 0.735, 0], r: [Math.PI / 2, 0, 0] }, 6.3, 22); }, undefined, false));
}

export const OUTBREAKS: Partial<Record<LevelId, InvasionDef>> = {
  // ── 1. home. Nothing wrong with it for ten seconds ──
  backyard: {
    calm: 10, soil: 0x767c3a, sky: SUNNY, hello: 'Home. Take your boots off.', cry: ['IT WAS ON YOUR BOOTS', 'It has roots now. Go for the cap.'],
    alarm(b) {
      const spot = patientZero(b); b.shake(0.35); b.after(1.1, () => b.shake(0.25)); b.after(2.2, () => b.shake(0.45)); b.skyTo({ ...WILD }, RISE + 5);
      b.after(RISE, () => { b.shake(0.8); wild?.wake(0); if (Math.hypot(spot.x - BOOTS[0], spot.z - BOOTS[1]) < 0.1) boots.forEach((o, i) => b.debris(o, { vel: new THREE.Vector3(i ? 2.6 : -2.2, 7.5 + i, i ? 0.5 : 2), material: 'fabric', life: 14 })); });
      return RISE + 4.6;
    },
    waves: [
      wave('LAWN ORDER', 'The cap is the soft part. Aim for the hat.', g('shambler', 3, 0, 2, 0), g('shambler', 3, 8, 2, 1)),
      wave('NO MOW MAY', 'It is not May. It has got out of hand.', g('shambler', 3, 0, 1.4, 2), g('shambler', 3, 6, 1.4, 3), g('shambler', 3, 12, 1.2, 0)),
      wave('RUNNER BEANS', 'The quick ones crouch before they jump.', g('runner', 2, 0, 3, 4), g('shambler', 4, 5, 1.2, 5), g('runner', 3, 11, 1.8), g('shambler', 3, 16, 1.2, 1)),
      wave('COMPOST HAPPENS', 'All of it. At once.', g('shambler', 4, 0, 0.7, 6), g('runner', 3, 2, 1.1, 7), g('shambler', 4, 7, 0.7, 2), g('runner', 3, 9, 1), g('shambler', 3, 14, 0.7), g('runner', 3, 15, 0.9)),
    ],
    arrivals: [at(-3.2, -2), at(4.2, -1.2), at(-4, -6.2), at(8.6, 0.8), at(6.8, -8.4), at(-9, -4.4), at(0.5, -9.6), at(-7.6, 3.2)],
    onWave(n) { if (n === 2) wild?.wake(1); if (n === 3) wild?.wake(2); },
    extras: outsideLater(301, (s, b) => {
      homecoming(b, s);
      // Every one of these waits under the lawn until it is time. Nearest first.
      s.later(0, 0, (q) => { q.veins(BOOTS[0], BOOTS[1], 4.2, 14); for (const [x, z] of [[-3.2, 4.6], [0.3, 2.9], [-4.4, 3.1], [1.9, 3.9]] as const) q.cluster(x, z, 6, 0.5, { k: 1.5 }); }, { delay: 0.05, size: 0 });
      s.later(0, 0, (q) => { for (const [x, z, n, k] of [[-5.9, 0.9, 7, 1.7], [5.8, 1, 7, 1.7], [-8.4, -5.6, 6, 1.9], [7.3, -4.2, 7, 1.8], [2.9, -6.2, 5, 1.6], [-2.4, -7.8, 6, 1.7], [9.2, -2, 5, 1.6], [-11.6, 1.6, 6, 2], [12, 4.4, 7, 2.1], [-13, 6.8, 6, 2.2]] as const) q.cluster(x, z, n, 0.6, { k }); for (const [x, z, r] of [[-6, 1, 2.6], [5.6, 0.8, 2.6], [7.4, -4.4, 2.8], [-11.4, 1.8, 3], [12, 4.4, 3.2]] as const) q.veins(x, z, r, 7); }, { delay: 0.6, size: 0 });
      s.later(0, 0, (q) => { for (const [x, z, n, k] of [[-5.5, -13, 7, 1.8], [-0.8, -12.8, 6, 1.8], [4.6, -15.4, 7, 2], [8.9, -17.4, 7, 2.2], [-9, -15.6, 6, 2], [-12.2, -21.6, 7, 2.2], [1.4, -22.4, 7, 2]] as const) q.cluster(x, z, n, 0.7, { k }); for (const [x, z, a] of [[-10, -25.7, 0], [-4, -25.7, 0], [6.5, -25.7, 0], [12, -25.7, 0], [-16.7, -8, 1.57], [-16.7, 1, 1.57], [16.7, -10, -1.57], [16.7, -2, -1.57], [16.7, 7.5, -1.57]] as const) q.shelf(x, 0.15, z, a, 7, 1.7, { k: 1.3 }); for (const [x, z, r] of [[-3, -14, 3], [8.8, -17, 3.2], [-12, -21, 3]] as const) q.veins(x, z, r, 8); q.motes(170); }, { delay: 1.2, size: 0 });
      s.later(-11.5, -9.5, (q) => q.giant(0, 0, 7.2, { solid: false, skin: 'violet', lean: 0.05, seg: 18 }), { delay: 0.7, size: 1 }); // the shed had it coming
      s.later(-9.6, -0.4, (q) => q.giant(0, 0, 2.7, { solid: false, skin: 'rust', seg: 16 }).cluster(0.6, 0.3, 4, 0.3), { delay: 0.35, size: 0.4 }); // medium rare
      for (const [i, [x, z, h, skin]] of ([[-6, -30, 12, 'ochre'], [9.6, -31, 14, 'rose'], [19.6, -11, 9.5, 'violet'], [-20, -3, 10, 'rust'], [21.5, 5, 8.5, 'ochre'], [-23, -25, 14, 'rose'], [-20, 11, 9, 'cream']] as const).entries()) s.later(x, z, (q) => q.giant(0, 0, h, { solid: false, skin }), { delay: 1 + i * 0.32, size: 1 });
      s.later(1, -52, (q) => q.giant(0, 0, 27, { solid: false, skin: 'rust', seg: 20 }), { when: 1, size: 1 }).later(25, -34, (q) => q.giant(0, 0, 20, { solid: false, skin: 'violet', seg: 18 }), { when: 1, delay: 0.8, size: 1 });
      s.later(-27, -38, (q) => q.giant(0, 0, 21, { solid: false, skin: 'ochre', seg: 18 }), { when: 2, size: 1 }).later(-4.6, 6.8, (q) => q.notice('KEEP OFF THE GRASS\nIT MEANS IT', 1.5, 0.52, 0, 0, 0.45), { when: 2, delay: 1.4, size: 0.4 });
    }),
  },
  // ── 2. porcelain, and something that goes off ──
  china_shop: {
    hello: 'Four hundred years of dust. It finally amounted to something.',
    waves: [
      wave('BONE CHINA', 'Now without the bones.', g('shambler', 3, 0, 1.8, 0), g('runner', 1, 7, 1, 1), g('shambler', 3, 11, 1.6, 5), g('runner', 2, 18, 2, 2)),
      wave('STORM IN A TEACUP', 'The round one swells up. Be first, or be elsewhere.', g('puffer', 1, 0, 1, 0), g('shambler', 4, 2.5, 0.9, 1), g('puffer', 2, 6, 2.5, 2), g('shambler', 4, 8, 0.8, 6)),
      wave('DISH CULTURE', 'Burst a round one next to its friends.', g('shambler', 3, 0, 0.5, 3), g('puffer', 1, 1, 1, 3), g('shambler', 3, 4, 0.5, 4), g('puffer', 1, 5, 1, 4), g('runner', 3, 8, 1.1), g('shambler', 3, 12, 0.5, 7), g('puffer', 1, 13, 1, 7)),
      wave('FULL TEA SERVICE', 'Milk, sugar, spores.', g('runner', 3, 0, 1.2), g('shambler', 4, 4, 0.8, 0), g('puffer', 1, 6, 1, 0), g('shambler', 4, 12, 0.8, 6), g('puffer', 2, 13.5, 2, 5), g('runner', 3, 19, 1.2), g('puffer', 2, 23, 2)),
    ],
    arrivals: [at(0, -7.6), at(-7, 0.2), at(7, 0.2), at(-6.9, -7), at(6.9, -7), at(3.8, -3.6), at(-3.8, 2.95), at(3.8, 2.95)],
    onWave(n) { if (n === 2) wild?.wake(0); if (n === 3) wild?.wake(1); },
    extras: byHand(302, [0, 0, 9], (s) => {
      wild = s; s.skins = ['china', 'china', 'cream', 'violet']; s.plant([[-7.7, -5.4, 3.7, 'china'], [7.7, -5.6, 3.9, 'china'], [-7.6, 5.6, 3.5, 'violet'], [7.7, 5.2, 3.6, 'china'], [-3, -7.4, 3.4, 'cream']]).notice('CULTURE\nNOT FOR SALE', 1.1, 0.46, -2.15, 5.7, 0.35);
      for (const [x, z] of [[-1.5, 7.4], [1.5, 0.9], [-2.05, -0.2], [2, -1.4], [1.6, 6.2]] as const) s.cluster(x, z, 6, 0.45, { k: 1.4 }); s.veins(0, 1.7, 3, 10, 0.02);
      for (const [x, z] of [[-3.4, -8.8], [3.4, -8.8]] as const) s.later(x, z, (q) => q.giant(0, 0, 4, { skin: 'china', solid: false }).veins(0, 0, 2, 8), { when: x < 0 ? 0 : 1, size: 0.8 });
    }, { ceil: 4.62, hang: 5, climb: 9 }),
  },
  // ── 3. artillery ──
  gas_station: {
    hello: 'It runs on anything. It has found the premium.',
    waves: [
      wave('SELF SERVICE', 'It has already started.', g('shambler', 4, 0, 0.9, 0), g('runner', 3, 3, 1.4, 1), g('shambler', 4, 7, 0.8, 6)),
      wave('LONG-DISTANCE CALL', 'The tall one lobs. Watch the ring, step out, answer.', g('spitter', 1, 0, 1, 2), g('shambler', 4, 4, 0.9, 0), g('spitter', 1, 7, 1, 3), g('runner', 3, 9, 1.2), g('shambler', 3, 13, 0.8, 1)),
      wave('FREE AIR', 'You can shoot it out of that, too.', g('spitter', 2, 0, 1.5, 4), g('runner', 4, 2, 1.2), g('spitter', 1, 7, 1, 5), g('shambler', 5, 8, 0.7, 6), g('runner', 3, 14, 1)),
      wave('PUMP AND DUMP', 'Mind where you burst them.', g('shambler', 4, 0, 0.5, 0), g('puffer', 1, 1, 1, 0), g('spitter', 2, 3, 2, 2), g('runner', 4, 6, 1), g('puffer', 2, 10, 1.5, 1), g('shambler', 4, 10, 0.6, 1), g('spitter', 1, 13, 1, 3), g('runner', 3, 17, 0.9), g('shambler', 3, 18, 0.7, 0)),
    ],
    arrivals: [at(4.8, -1.6), at(-7.6, 2.6), at(0.2, -12.8), at(12.4, 5.2), at(-9.6, -13.2), at(13.6, -1.6), at(-0.9, 1), at(-12.6, 6)],
    sky: { top: 0x5a3f94, horizon: 0xf0a452, sunColor: 0xffbe72, sunIntensity: 3.2, ambient: 0xf0d8d0, ambientIntensity: 1.12, fog: { color: 0xe0a058, near: 70, far: 420 } },
    onWave(n) { if (n === 1) wild?.wake(0); if (n === 3) wild?.wake(1); },
    extras: byHand(303, [1.5, 0, 9.5], (s) => {
      wild = s; s.skins = ['rust', 'ochre', 'cream', 'violet'];
      for (const [x, z, h, skin] of [[-62, -118, 46, 'rust'], [22, -150, 58, 'ochre'], [74, -84, 38, 'violet'], [-104, -52, 40, 'cream'], [-22, -96, 27, 'violet'], [44, -62, 21, 'rust'], [-46, 34, 24, 'ochre'], [52, 26, 26, 'rose'], [6, 66, 30, 'violet'], [-34, 74, 38, 'rust']] as const) s.giant(x, z, h, { solid: false, skin, seg: 18 });
      s.giant(-8.4, -5.8, 5.4, { y: 5.4, solid: false, skin: 'ochre', seg: 18 }).giant(-8.2, -21.4, 8.6, { y: 3.8, solid: false, skin: 'violet', seg: 18 }).giant(-6.1, -20.6, 4.4, { y: 3.8, solid: false, skin: 'cream' }).giant(-19.5, -24.5, 5.5, { y: 0, solid: false, skin: 'rust' }); for (const [x, z] of [[-7, -0.1], [0.2, -0.3], [2.6, -2.4]] as const) s.hang(x, 4.68, z, 4, 0.7, 1.1);
      s.plant([[9.4, 3.4, 4.6, 'rust'], [-5.6, 8.2, 3.7, 'ochre'], [-15.6, 0.4, 5.2, 'violet'], [6, -12.4, 4.2, 'cream'], [-1.4, 14.6, 4.6, 'rose']]).notice('ORGANIC PUMP\nSELF SERVICE', 1.5, 0.5, 4.5, 4.6, -0.3); for (const [x, z] of [[-2.8, 5.6], [6.9, 1.8], [-0.4, -1.4], [5.3, -0.6], [1.6, -8.4], [-6.8, 0.4]] as const) s.cluster(x, z, 7, 0.6, { k: 1.7 }).veins(x, z, 2.1, 7);
      s.later(0.4, -4, (q) => q.giant(0, 0, 5.2, { solid: false, skin: 'rust', seg: 18 }).cluster(1.2, 0.8, 6, 0.6, { k: 2 }), { when: 0, delay: 0.6, y: 5.4, size: 1 }).later(1, -21, (q) => q.giant(0, 0, 10, { solid: false, skin: 'rose', seg: 20 }), { when: 1, delay: 0.5, y: 3.8, size: 1 });
    }),
  },
  // ── 4. a party, and the doorman from last time ──
  pinata_shop: {
    hello: 'The piñatas are still full. So is everything else.',
    waves: [
      wave('PARTY CRASHERS', 'They grew here. Technically that is you.', g('runner', 3, 0, 1.1, 0), g('shambler', 4, 2.5, 0.9, 1), g('runner', 4, 6, 1), g('shambler', 3, 9, 0.8, 2)),
      wave('THE BOUNCER, AGAIN', 'Scrapped last act. Somebody is wearing him. Try the back.', g('husk', 1, 0, 1, 0), g('shambler', 3, 4, 1, 2), g('husk', 1, 8, 1, 3), g('runner', 3, 11, 1.2)),
      wave('NOT A PIÑATA', 'Do not hit it up close. Hit it next to him.', g('husk', 1, 0, 1, 4), g('puffer', 2, 1, 1, 4), g('runner', 4, 5, 1.1), g('shambler', 4, 9, 0.5, 1), g('puffer', 2, 10, 1, 1), g('husk', 1, 14, 1, 2)),
      wave('FIESTA DE HONGOS', 'Bring your own exit.', g('spitter', 2, 0, 1.6, 5), g('husk', 1, 2, 1, 0), g('runner', 4, 5, 1), g('husk', 1, 9, 1, 3), g('puffer', 2, 10.5, 1, 3), g('shambler', 4, 14, 0.6, 1), g('runner', 4, 18, 0.9), g('spitter', 1, 19, 1, 7)),
    ],
    arrivals: [at(0, 0.7), at(-4.6, 1.2), at(4.6, 1.2), at(-4.7, -9.9), at(4.8, -9.8), at(0, -11.5), at(-11.8, -14.6), at(11.8, -14.6)],
    sky: { top: 0x2c1c6e, horizon: 0xd88a4a, sunColor: 0xffb878, sunIntensity: 1.6, ambient: 0xc8b0f0, ambientIntensity: 1.28, fog: { color: 0x9a6458, near: 45, far: 230 } },
    onWave(n) { if (n === 1) wild?.wake(0); if (n === 3) wild?.wake(1); },
    extras: byHand(304, [0, 0, 11.5], (s) => {
      wild = s; s.skins = ['fiesta', 'teal', 'rose', 'ochre', 'fiesta']; for (const [x, y, z, h, skin] of [[-7, 15.6, -30, 7, 'rose'], [7, 15.6, -30, 7.6, 'teal'], [-34, 0, -34, 24, 'violet'], [33, 0, -40, 28, 'ochre'], [-30, 0, 4, 17, 'teal'], [29, 0, 0, 19, 'rose'], [-13.4, 0, -29, 14, 'ochre'], [15, 0, -30, 13, 'violet']] as const) s.giant(x, z, h, { y, solid: false, skin, seg: 18 });
      s.plant([[-5.9, -19.9, 5.4, 'fiesta'], [5.9, -20.2, 4.9, 'fiesta'], [-12.4, 9.6, 4.4, 'fiesta'], [12.3, 9.2, 4.8, 'teal'], [-12.3, -6, 4.6, 'rose'], [12.5, -6.2, 4.2, 'fiesta'], [-3, -13.4, 3.6, 'ochre']]).notice('DO NOT HIT\nTHE ROUND ONES', 1.4, 0.5, -2.5, 7.9, 0.3, { bg: '#7a3f8a', fg: '#ffe9b0', border: '#ffc84a' });
      for (const [x, z] of [[2.9, 8.8], [-2.7, 2.5], [2.9, 2.4], [-2.9, -3], [2.9, -6.4], [0, -8]] as const) s.cluster(x, z, 7, 0.55, { k: 1.5 }); s.veins(0, -4.6, 5, 14, 0.01).veins(3, 8.8, 2.4, 7);
      s.later(0, -34, (q) => q.giant(0, 0, 17, { solid: false, skin: 'fiesta', seg: 22 }), { when: 0, delay: 0.6, y: 14.6, size: 1 }).later(0, -21.6, (q) => q.giant(0, 0, 7.6, { solid: false, skin: 'fiesta', seg: 20 }), { when: 1, delay: 0.4, size: 1 });
    }),
  },
  // ── 5. she has always wanted to be in a museum ──
  museum: {
    hello: 'Some of it is on loan. Some of it is on the ceiling.',
    waves: [
      wave('NATURAL HISTORY', 'Catching up.', g('shambler', 4, 0, 0.9, 0), g('runner', 3, 3, 1.3, 1), g('shambler', 4, 7, 0.8, 2), g('runner', 2, 10, 1)),
      wave('ON LOAN', 'From last act. Please handle from behind.', g('husk', 1, 0, 1, 3), g('spitter', 1, 2, 1, 5), g('shambler', 3, 5, 0.9, 0), g('husk', 1, 7, 1, 1), g('runner', 4, 10, 1.1, 2)),
      wave('THE NEW WING', 'She keeps opening it. Break the bulb first.', g('mother', 1, 0, 1, 5), g('shambler', 3, 3, 0.9, 1), g('shambler', 3, 7, 0.9, 2), g('spitter', 1, 9, 1, 4), g('runner', 3, 13, 1.1)),
      wave('PERMANENT COLLECTION', 'Until now.', g('husk', 1, 0, 1, 3), g('puffer', 2, 1, 1.2, 3), g('mother', 1, 4, 1, 5), g('spitter', 2, 7, 2, 4), g('runner', 4, 10, 1), g('husk', 1, 14, 1, 1), g('shambler', 4, 16, 0.6, 0), g('puffer', 2, 20, 1.2)),
    ],
    arrivals: [at(0, 3.4), at(-9.6, 4.5), at(9.4, 3), at(0, -9), at(9.4, -11.2), at(0, -14.6), at(-9, -11.6), at(-8.9, 0.4), at(8.9, 0.8)],
    sky: { sunColor: 0xffe2b0, sunIntensity: 1.75, ambient: 0xf2e6c4, ambientIntensity: 0.98 },
    onWave(n) { if (n === 2) wild?.wake(0); if (n === 3) wild?.wake(1); },
    extras: byHand(305, [0, 0, 12.6], (s) => {
      wild = s; s.plant([[-5, -17, 7.4, 'violet'], [5.3, -17.6, 8.6, 'ochre'], [-5.6, 13.3, 5.4, 'rust'], [5.7, 13.2, 6, 'cream'], [-3.4, -9.4, 5, 'rose'], [-13.4, -5.9, 3.9, 'ochre'], [13.2, -5, 3.8, 'rust'], [-13, -12.4, 3.8, 'violet'], [14.8, 5.2, 3.6, 'rose'], [11.6, -21.6, 7.8, 'violet']]).notice('NEW ACQUISITION\nIT WALKED IN', 1.4, 0.5, 2.5, 8.5, -0.25, { bg: '#1f4a44', fg: '#ffe9b0', border: '#d8a848' });
      for (const [x, z] of [[-2.5, 7.2], [2.4, 3.6], [-3, -0.6], [3.4, -1.2], [-1.6, -7.8], [2.6, -10.4]] as const) s.cluster(x, z, 7, 0.55, { k: 1.6 }); s.veins(0, -4, 6.4, 16, 0.012).veins(-2.4, 7.2, 2.6, 8, 0.012); for (const [x, z] of [[-3.4, -13.4], [3.6, 2], [0.4, -8.6]] as const) s.hang(x, 10.3, z, 6, 1.1, 3.4);
      s.later(0, -24.6, (q) => q.giant(0, 0, 8.6, { solid: false, skin: 'rose', seg: 22 }).veins(0, 0, 4, 10).cluster(1.7, 0.8, 8, 0.9, { k: 2 }).cluster(-1.7, 0.6, 8, 0.9, { k: 2 }), { when: 0, delay: 0.8, size: 1 }).later(-4.4, -20.4, (q) => q.giant(0, 0, 6.4, { solid: false, skin: 'cream' }), { when: 1, size: 0.8 }).later(4.3, -20.2, (q) => q.giant(0, 0, 5.8, { solid: false, skin: 'rust' }), { when: 1, delay: 0.5, size: 0.8 });
    }, { ceil: 4.66, climb: 16, about: 12 }),
  },
  // ── 6. the lot ──
  army_depot: {
    hello: 'Sold as seen. It has been seen growing.',
    waves: [
      wave('SURPLUS', 'Previously owned. Currently worn.', g('shambler', 4, 0, 0.9, 0), g('husk', 2, 2.5, 2.5, 1), g('runner', 4, 7, 1.1), g('shambler', 3, 11, 0.8, 2)),
      wave('INDIRECT FIRE', 'Look up. Then step left.', g('spitter', 2, 0, 1.5, 4), g('runner', 4, 2, 1.1), g('spitter', 2, 7, 1.5, 5), g('shambler', 5, 9, 0.7, 0), g('runner', 3, 14, 1)),
      wave('CHAIN OF COMMAND', 'It goes off from the top.', g('shambler', 4, 0, 0.4, 1), g('puffer', 2, 1, 0.6, 1), g('shambler', 4, 5, 0.4, 2), g('puffer', 2, 6, 0.6, 2), g('runner', 4, 10, 1), g('husk', 2, 12, 2, 0), g('puffer', 2, 16, 0.8)),
      wave('ISSUED BY MOTHER', 'She is patching them up. Start with her.', g('husk', 1, 0, 1, 1), g('mother', 1, 1, 1, 3), g('husk', 1, 3, 1, 2), g('shambler', 4, 6, 0.8, 0), g('spitter', 2, 10, 1.5, 5), g('runner', 4, 14, 1)),
      wave('MUSHROOM, CLOUD', 'Quantity: one. Delivery: now.', g('runner', 4, 2, 0.9), g('spitter', 2, 4, 2, 4), g('puffer', 2, 6, 1, 0), g('mother', 1, 9, 1, 6), g('husk', 2, 11, 2, 1), g('shambler', 4, 15, 0.6, 2), g('runner', 4, 19, 0.9), g('spitter', 1, 21, 1, 5), g('shambler', 4, 24, 0.6, 0)),
    ],
    arrivals: [at(0, 14.4), at(-7, 17.4), at(7.4, 17.3), at(-3.6, 1.8), at(-10, 9.4), at(10.4, 9), at(5.4, 0.6), at(-12.6, 18.1), at(13, 18.1)],
    sky: { top: 0x55468a, horizon: 0xdcd074, sunColor: 0xffe2a4, sunIntensity: 2.6, ambient: 0xe0dcc8, ambientIntensity: 1.25, fog: { color: 0xccc67c, near: 45, far: 230 } },
    onWave(n) { if (n === 2) wild?.wake(0); if (n === 4) wild?.wake(1); },
    extras: byHand(306, [0, 0, 28], (s) => {
      wild = s; s.skins = ['olive', 'ochre', 'olive', 'cream', 'violet']; for (const [x, y, z, h, skin] of [[-24, 5.6, -41, 10, 'olive'], [23, 5.6, -44, 11, 'ochre'], [-5, 3.8, -30, 6.5, 'violet'], [-32.5, 9.4, 24, 3.2, 'olive'], [32.5, 9.4, 25, 3.4, 'olive'], [-58, 0, -50, 25, 'olive'], [54, 0, -60, 30, 'violet'], [52, 0, -14, 19, 'olive'], [-52, 0, 2, 18, 'ochre'], [-26, 0, -78, 30, 'cream']] as const) s.giant(x, z, h, { y, solid: false, skin, seg: 17 });
      s.plant([[-13.6, 13, 5.2, 'olive'], [13.4, 11.6, 5.6, 'ochre'], [-6.4, 6.6, 4.4, 'olive'], [6, 5.2, 4.8, 'violet'], [-12.4, -5.4, 5.8, 'olive'], [12, -7, 6.4, 'olive'], [-9.6, 25.4, 4.2, 'ochre'], [10, 26.4, 4.4, 'olive'], [-24.6, 1.8, 6.6, 'violet'], [24.4, 1.4, 6, 'olive'], [3.4, -13, 5, 'ochre'], [-8, -12.6, 5.4, 'cream']]).notice('MUSHROOM, CLOUD\nQTY: 1. BACKORDER', 1.8, 0.56, 3.4, 22.9, -0.3, { bg: '#59633f', fg: '#ffe9b0', border: '#f2b81f' });
      for (const [x, z] of [[-3, 22.6], [1.4, 17.4], [-1, 9.4], [8.6, 13], [-9, 14.2], [3.2, 9.6], [-5.6, -1.6]] as const) s.cluster(x, z, 8, 0.8, { k: 2 }).veins(x, z, 2.8, 8);
      s.later(18.6, -30, (q) => q.giant(0, 0, 13, { solid: false, skin: 'violet', seg: 18 }), { when: 0, size: 1 }).later(-14, -33, (q) => q.giant(0, 0, 11, { solid: false, skin: 'ochre', seg: 18 }), { when: 0, delay: 0.7, size: 1 }).later(4, -72, (q) => bigCloud(q, 60), { when: 1, delay: 0.8, size: 1 });
    }),
  },
  ...OUTBREAKS_B, mayan_ruins: sooner(ruins), great_wall: sooner(wall), amusement_park: sooner(park),
};
/** The yard waits: all its growth is `later`, and nothing is dressed by itself. */
function outsideLater(seed: number, more: (s: Growth, b: LevelBuilder) => void) { return (b: LevelBuilder) => { const s = new Growth(b, seed); wild = s; more(s, b); s.done(); }; }
