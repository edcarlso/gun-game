import { SPR } from './atlas';
import { style, type RGB } from './sprites';

const W: RGB = [1, 1, 1];
/** Every particle look in the game. Sizes are half extents; most are multiplied by a per-particle size. */
const crackle = style({ spr: SPR.star, s0: 0.5, s1: 1.4, c0: [2.4, 2.4, 2.4], add: 1, fout: 0.3 });
const twinkleTrail = style({ spr: SPR.dot, s0: 0.75, s1: 0.15, c0: [1.3, 1.3, 1.3], c1: [0.8, 0.8, 0.8], add: 0.7, a: 0.9, twinkle: 0.7, g: -1.4, fout: 0.2 });
const smokeTrail = style({ n: 3, spr: SPR.puff, s0: 1.1, s1: 2.9, grow: 0.6, heat: -1, a: 0.6, fout: 0.1, dis: 0.5, spin: 1, drag: 1 });
const fireTrail = style({ n: 3, spr: SPR.puff, s0: 1, s1: 2.4, grow: 0.6, c0: [0.09, 0.085, 0.08], a: 0.8, add: 0.3, heat: 0.95, cool: 0.45, dis: 0.6, fout: 0.4, spin: 2, drag: 1, g: 1 });

export const ST = {
  // muzzle
  mzStar: style({ spr: SPR.flash, s0: 0.85, s1: 1.15, c0: [2.3, 2, 1.7], c1: [1.8, 1.1, 0.5], add: 0.4, fout: 0.5 }),
  mzPlume: style({ spr: SPR.plume, s0: 0.5, s1: 0.62, c0: [2.2, 1.7, 1.2], c1: [1.7, 0.9, 0.4], add: 0.4, fout: 0.5, stretch: 1, rot: 0 }),
  mzGlow: style({ spr: SPR.glow, c0: [1.5, 0.85, 0.36], add: 0.45, fout: 0.2 }),
  mzSmoke: style({ n: 3, spr: SPR.puff, s0: 0.35, s1: 1.5, grow: 0.5, heat: -1, a: 0.32, fin: 0.08, fout: 0.1, dis: 0.55, spin: 2, drag: 4, g: 0.35 }),
  mzSpark: style({ spr: SPR.streak, c0: [3, 2, 0.8], c1: [2.4, 0.8, 0.2], add: 1, stretch: 0.012, drag: 5, fout: 0.5, rot: 0 }),
  // the same in any colour you like, not just hot metal
  tzStar: style({ heat: -1, spr: SPR.flash, s0: 0.85, s1: 1.15, c0: [1.15, 1.15, 1.15], add: 0, fout: 0.6 }),
  tzPlume: style({ heat: -1, spr: SPR.plume, s0: 0.5, s1: 0.62, c0: [1.15, 1.15, 1.15], add: 0, fout: 0.6, stretch: 1, rot: 0 }),
  tzGlow: style({ spr: SPR.glow, c0: [0.7, 0.7, 0.7], add: 0.15, a: 0.7, fout: 0.2 }),
  tzSpark: style({ heat: -1, spr: SPR.streak, c0: [1.6, 1.6, 1.6], add: 0.2, stretch: 0.014, drag: 5, fout: 0.6, rot: 0 }),
  // sparks and embers
  spark: style({ spr: SPR.streak, c0: [3.2, 1.9, 0.55], c1: [2.6, 0.6, 0.06], add: 0.6, stretch: 0.018, g: -13, drag: 0.8, floor: 1, fout: 0.55, rot: 0 }),
  sparkBig: style({ spr: SPR.streak, c0: [3.4, 2, 0.6], c1: [2.6, 0.6, 0.06], add: 0.6, stretch: 0.03, g: -9, drag: 1.2, floor: 1, fout: 0.5, rot: 0 }),
  sparkBlue: style({ spr: SPR.streak, c0: [0.8, 2.2, 4], c1: [0.2, 0.8, 3], add: 0.6, stretch: 0.022, g: -12, drag: 0.8, floor: 1, fout: 0.5, rot: 0 }),
  ember: style({ spr: SPR.dot, s0: 1, s1: 0.4, c0: [3, 1.5, 0.35], c1: [2, 0.35, 0.05], add: 1, g: 0.9, drag: 1.3, turb: 5, twinkle: 0.5, fout: 0.6 }),
  streakSmoke: style({ spr: SPR.dot, s0: 0.5, s1: 0.2, c0: [3, 1.6, 0.4], c1: [0.5, 0.2, 0.1], add: 1, a: 0.9, g: -11, drag: 0.25, trail: smokeTrail, every: 0.013, trailSize: 1.2, trailLife: 1, floor: 2 }),
  streakFire: style({ spr: SPR.dot, s0: 0.8, s1: 0.4, c0: [3, 1.5, 0.35], c1: [2, 0.6, 0.1], add: 0.6, g: -10, drag: 0.3, trail: fireTrail, every: 0.014, trailSize: 1.1, trailLife: 0.6, floor: 2 }),
  // glows, rings
  glow: style({ spr: SPR.glow, c0: [0.75, 0.75, 0.75], c1: [0.3, 0.25, 0.2], add: 0.85, fout: 0.05, s0: 0.8, s1: 1.15 }),
  flashStar: style({ spr: SPR.flash, s0: 0.7, s1: 1.25, c0: [1.9, 1.9, 1.9], c1: [1.5, 1.2, 0.9], add: 0.35, fout: 0.3 }),
  glint: style({ spr: SPR.star, s0: 0.3, s1: 1, c0: [2.2, 2.2, 2.2], add: 1, fout: 0.3 }),
  glintFall: style({ spr: SPR.star, s0: 1, s1: 0.4, c0: [1.9, 1.9, 1.9], add: 1, fout: 0.4, twinkle: 0.9, g: -10, floor: 1, spin: 3 }),
  ring: style({ spr: SPR.ring, s0: 0.15, s1: 1, grow: 0.5, c0: [0.9, 0.9, 0.9], c1: [0.6, 0.6, 0.6], add: 0.5, a: 0.55, fout: 0 }),
  ringFlat: style({ spr: SPR.ring, s0: 0.12, s1: 1, grow: 0.55, c0: [0.9, 0.9, 0.9], c1: [0.5, 0.5, 0.5], add: 0.5, a: 0.6, fout: 0, flat: true }),
  // fire
  fireball: style({ n: 3, spr: SPR.puff, s0: 0.45, s1: 1.25, grow: 0.35, c0: [0.075, 0.07, 0.068], c1: [0.16, 0.155, 0.15], a: 0.97, add: 0.14, heat: 1.13, cool: 0.62, dis: 0.42, fout: 0.6, drag: 2.4, g: 1.9, spin: 1.1 }),
  fireFast: style({ n: 3, spr: SPR.puff, s0: 0.5, s1: 1.25, grow: 0.35, c0: [0.3, 0.28, 0.26], a: 0.92, add: 0.24, heat: 1.2, cool: 0.85, dis: 0.7, fout: 0.45, drag: 3.2, g: 4, spin: 1.8 }),
  flamePuff: style({ n: 3, spr: SPR.puff, s0: 0.45, s1: 1.35, grow: 0.7, c0: [0.12, 0.11, 0.1], a: 0.85, add: 0.22, heat: 1.02, cool: 0.95, dis: 0.75, fout: 0.35, drag: 1.4, g: 2.2, spin: 3 }),
  tongue: style({ spr: SPR.flame, s0: 0.75, s1: 0.5, a: 0.9, add: 0.35, heat: 0.98, cool: 1.5, fin: 0.12, fout: 0.4, rot: 0.06, g: 1.5, drag: 1 }),
  // smoke
  smoke: style({ n: 3, spr: SPR.puff, s0: 0.5, s1: 1.6, grow: 0.55, heat: -1, a: 0.8, fin: 0.06, fout: 0.2, dis: 0.5, drag: 1.1, g: 0.5, spin: 0.8 }),
  darkSmoke: style({ n: 3, spr: SPR.puff, s0: 0.5, s1: 1.7, grow: 0.5, c0: [0.07, 0.066, 0.064], c1: [0.17, 0.165, 0.16], a: 0.8, fin: 0.12, fout: 0.3, dis: 0.5, drag: 1.1, g: 0.6, spin: 0.7 }),
  dust: style({ n: 3, spr: SPR.puff, s0: 0.35, s1: 1.3, grow: 0.45, heat: -1, a: 0.75, fout: 0.1, dis: 0.6, drag: 3.2, g: -0.25, spin: 1 }),
  dirt: style({ n: 3, spr: SPR.puff, s0: 0.6, s1: 1.9, grow: 0.6, heat: -1, a: 1, fout: 0.3, dis: 0.55, drag: 2.2, g: -6, spin: 1.5 }),
  gas: style({ n: 3, spr: SPR.puff, s0: 0.4, s1: 1.5, grow: 0.7, c0: [0.85, 0.95, 1.05], heat: -1, a: 0.8, fin: 0.05, fout: 0.1, dis: 0.5, drag: 1.8, spin: 2 }),
  steam: style({ n: 3, spr: SPR.puff, s0: 0.4, s1: 1.7, grow: 0.6, heat: -1, a: 0.6, fin: 0.1, fout: 0.15, dis: 0.5, drag: 1.6, g: 1.6, spin: 1 }),
  toxic: style({ n: 3, spr: SPR.puff, s0: 0.45, s1: 1.4, grow: 0.4, c0: [0.17, 0.72, 0.02], c1: [0.1, 0.48, 0.02], a: 0.82, add: 0.05, fin: 0.03, fout: 0.3, dis: 0.5, drag: 2, g: 0.35, spin: 0.9, turb: 0.6 }),
  // what a mushroom cloud sheds (its body is a mesh: nuke.ts)
  nukeRing: style({ spr: SPR.ring, s0: 0.06, s1: 1, grow: 0.5, c0: [1.1, 1.1, 1.1], c1: [0.5, 0.5, 0.5], add: 0.6, a: 0.75, fout: 0, flat: true }),
  nukeWall: style({ n: 3, spr: SPR.puff, s0: 0.45, s1: 1.7, grow: 0.5, heat: -1, a: 0.9, fout: 0.15, dis: 0.5, drag: 1.7, spin: 0.7 }),
  nukeBase: style({ n: 3, spr: SPR.puff, s0: 0.55, s1: 1.3, grow: 0.6, heat: -1, a: 0.85, fin: 0.18, fout: 0.4, dis: 0.45, drag: 0.35, spin: 0.5 }),
  nukeWisp: style({ n: 3, spr: SPR.puff, s0: 0.6, s1: 1.4, grow: 0.7, heat: -1, a: 0.5, fin: 0.3, fout: 0.4, dis: 0.5, drag: 0.3, spin: 0.5 }),
  nukeWispHot: style({ n: 3, spr: SPR.puff, s0: 0.6, s1: 1.3, grow: 0.7, c0: [0.2, 0.15, 0.12], c1: [0.36, 0.3, 0.26], a: 0.7, add: 0.2, heat: 0.85, cool: 0.8, fin: 0.25, fout: 0.4, dis: 0.6, drag: 0.3, spin: 0.6 }),
  nukeSuck: style({ n: 3, spr: SPR.puff, s0: 0.9, s1: 1, heat: -1, a: 0.6, fin: 0.3, fout: 0.5, dis: 0.4, g: 2.6, drag: 0.4, spin: 1.2 }),
  nukeEmber: style({ spr: SPR.dot, s0: 1, s1: 0.5, c0: [3.2, 1.7, 0.45], c1: [2.2, 0.4, 0.05], add: 1, g: -1.7, drag: 0.55, turb: 7, twinkle: 0.5, fin: 0.05, fout: 0.7, floor: 1 }),
  nukeAsh: style({ spr: SPR.chip, a: 0.9, g: -0.5, drag: 0.7, turb: 2.4, floor: 1, spin: 4, fin: 0.12, fout: 0.8 }),
  // snow, off a snowman: a cloud that stays white in the shade, and flakes
  powder: style({ n: 3, spr: SPR.puff, s0: 0.4, s1: 1.55, grow: 0.42, heat: -1, a: 0.92, fout: 0.25, dis: 0.55, drag: 2.7, g: -0.35, spin: 0.8 }),
  flake: style({ spr: SPR.dot, s0: 1, s1: 0.6, a: 0.95, g: -1.6, drag: 1.9, turb: 2.2, fout: 0.6 }),
  // spores: a speck of light that cannot be bothered to land
  mote: style({ spr: SPR.dot, s0: 1, s1: 0.5, c0: [1.5, 1.5, 1.5], add: 0.55, g: 0.12, drag: 1.7, turb: 3.2, twinkle: 0.45, fin: 0.08, fout: 0.55 }),
  // liquids and goo
  drop: style({ spr: SPR.drop, s0: 1, s1: 0.75, a: 0.95, g: -12, drag: 0.4, stretch: 0.011, floor: 2, fout: 0.8, die: style({ spr: SPR.ring, s0: 0.5, s1: 2.6, grow: 0.6, a: 0.4, flat: true, fout: 0 }) }),
  splash: style({ spr: SPR.splash, s0: 0.4, s1: 1.15, grow: 0.45, a: 0.8, fout: 0.25, g: -2 }),
  waterJet: style({ spr: SPR.drop, s0: 0.5, s1: 0.2, a: 0.8, g: -13, drag: 0.2, trail: style({ n: 3, spr: SPR.puff, s0: 0.9, s1: 2, grow: 0.7, heat: -1, a: 1, fout: 0.2, dis: 0.4, g: -4, drag: 1, spin: 2 }), every: 0.013, trailSize: 1.2, trailLife: 0.42, floor: 2, die: style({ spr: SPR.splash, s0: 0.8, s1: 2.4, a: 0.6, fout: 0 }) }),
  mist: style({ n: 3, spr: SPR.puff, s0: 0.5, s1: 1.4, grow: 0.5, heat: -1, a: 0.75, fout: 0.1, dis: 0.6, drag: 2.5, g: -1.2, spin: 1 }),
  foam: style({ spr: SPR.foam, s0: 0.6, s1: 1.1, grow: 0.5, a: 0.97, g: -7, drag: 1.6, floor: 1, fout: 0.75, spin: 1 }),
  bubble: style({ spr: SPR.bubble, s0: 0.6, s1: 1, grow: 0.3, a: 0.85, add: 0.45, g: 0.7, drag: 1.5, turb: 2.2, rot: 0.05, fout: 0.97, die: style({ spr: SPR.splash, s0: 0.8, s1: 1.7, a: 0.7, add: 0.6, fout: 0 }) }),
  crumb: style({ spr: SPR.chip, a: 1, g: -11, drag: 1, floor: 1, spin: 9, fout: 0.85 }),
  chips: style({ spr: SPR.chip, s0: 1, s1: 0.7, a: 0.9, g: -11, drag: 0.7, floor: 1, spin: 14, fout: 0.8 }),
  pixel: style({ spr: SPR.plus, c0: [1.6, 1.6, 1.6], add: 1, g: -8, drag: 0.6, floor: 1, spin: 6, fout: 0.6, twinkle: 0.4 }),
  // electric
  bolt: style({ spr: SPR.bolt, n: 2, s0: 0.22, s1: 0.26, c0: [0.5, 1.5, 4], c1: [0.2, 0.8, 3.2], add: 0.55, stretch: 1, twinkle: 0.7, fout: 0.6, rot: 0 }),
  // fireworks
  shell: style({ spr: SPR.dot, s0: 1, s1: 0.6, c0: [1.35, 1.35, 1.35], c1: [1, 1, 1], add: 0.6, g: -1.5, drag: 1.9, fout: 0.65, trail: twinkleTrail, every: 0.035, trailSize: 0.8, trailLife: 0.45, twinkle: 0.2 }),
  shellCrackle: style({ spr: SPR.dot, s0: 1, s1: 0.6, c0: [1.35, 1.35, 1.35], c1: [1, 1, 1], add: 0.6, g: -1.5, drag: 1.9, fout: 0.8, trail: twinkleTrail, every: 0.045, trailSize: 0.7, trailLife: 0.4, die: crackle, dieN: 2 }),
  willow: style({ spr: SPR.dot, s0: 0.8, s1: 0.5, c0: [2.2, 1.4, 0.5], c1: [1.7, 0.7, 0.14], add: 0.7, g: -3.4, drag: 1.3, fout: 0.75, trail: twinkleTrail, every: 0.026, trailSize: 0.9, trailLife: 0.9 }),
  drawn: style({ spr: SPR.dot, s0: 1, s1: 0.75, c0: [1.4, 1.4, 1.4], c1: [1.1, 1.1, 1.1], add: 0.6, g: -0.35, drag: 2.6, fout: 0.75, twinkle: 0.25, die: crackle, trail: twinkleTrail, every: 0.09, trailSize: 0.5, trailLife: 0.3 }),
  helix: style({ spr: SPR.dot, s0: 1, s1: 0.3, c0: [2, 2, 2], c1: [0.9, 0.9, 0.9], add: 1, drag: 1.5, fout: 0.3 }),
  solid: style({ spr: SPR.dot, c0: W }),
} as const;
export const TRAIL = { smoke: smokeTrail, fire: fireTrail };
