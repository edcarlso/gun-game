import * as THREE from 'three';
import type { BotId, LevelId } from '../core/catalog';
import type { Arrival, ColliderSpec, InvasionDef, LevelBuilder, V3, Wave, WaveGroup } from '../core/types';
import { getProp } from '../props';
import type { Thing } from '../props/extra';
import { APART, Site, STICK } from './invasion-kit';
import { INVASION as park } from './park-fights';
import { INVASION as ruins } from './ruins-fights';
import { INVASION as wall } from './wall-fights';

/** Theirs, and they are not putting in a claim. */
const WRITE_OFF: Thing = { ...APART, name: 'Write-Off', mat: 'metal', hp: 420, value: 120, mass: 1500, sound: 'gong_tin', pitch: 0.6, bursts: [['sparks', 40], ['dust', 30]] };
/** A pod nobody came back for. Its four sides go four ways. */
const RENTAL: Thing = { name: 'Rental, Unreturned', mat: 'metal', hp: 160, value: 25, sound: 'gong_tin', throws: { shell0: { up: 4.4, spin: 6, sound: 'clank' }, shell1: { out: -1.6, up: 2.8, spin: 5 }, shell2: { out: 2.8, up: 5.2, spin: 8, sound: 'clank' }, shell3: { out: 0.6, up: 3.4, spin: 7 } } };

/**
 * Act two: who turns up in each of the places at home, how, and what they did to the roof. Downtown and mars carry their own `invasion`; the ruins, the wall and the fair have a file each, *-fights.ts.
 * Weights for scale: claw 1, saw 0.7, roller 1.2, laser 1.4, shield 3, fat boss 14. Eight at once on a phone, so a bigger wave is a longer one.
 */
const g = (kind: string, count: number, delay = 0, gap = 1.1, at?: number): WaveGroup => ({ bot: `bot_${kind}` as BotId, count, delay, gap, at });
const wave = (title: string, sub: string, ...groups: WaveGroup[]): Wave => ({ title, sub, groups });
const boss = (title: string, sub: string, ...groups: WaveGroup[]): Wave => ({ title, sub, boss: true, groups });
const pod = (x: number, z: number, y = 0): Arrival => ({ p: [x, y, z], how: 'pod' }), beam = (x: number, z: number, y = 0): Arrival => ({ p: [x, y, z], how: 'beam' }), walk = (x: number, z: number, y = 0): Arrival => ({ p: [x, y, z], how: 'walk' });
/** Out of a hatch in the roof, or up out of a hole in the floor. */
const drop = (x: number, z: number, y: number) => walk(x, z, y), climb = (x: number, z: number) => walk(x, z, -1.3);
/** A boss lands hard. Say where first. */
const heads = (b: LevelBuilder, p: V3) => { b.warn(new THREE.Vector3(p[0], 0.02, p[2]), 3.2, 3); b.audio.play('pod_fall', { gain: 0.8, pitch: 0.7 }); };
/** Boss wave: every lamp goes from "wrong" to "leave". */
const red = (b: LevelBuilder) => { for (const o of b.scene.children) { const l = o as THREE.PointLight; if (l.isPointLight) l.color.lerp(new THREE.Color(0xff5a3a), 0.45); } };

/** Head Office itself, on the horizon, on its way somewhere else. Breakable by nobody: he is for later. */
function passerby(b: LevelBuilder) {
  const m = getProp('bot_boss_big').model(0), ring = new THREE.Vector3(), L = m.getObjectByName('leg_l'), R = m.getObjectByName('leg_r'), s = 8, z = -98; m.scale.setScalar(s); m.position.set(-84, 0, z); m.rotation.y = Math.PI / 2; m.visible = false; b.statics(m, []); let step = 0, on = false;
  b.tick((dt) => {
    if (!on) return; const a = step; step += dt * 0.55; m.position.x += dt * 6; const k = Math.sin(step * Math.PI) * 0.42; if (L) L.rotation.x = k; if (R) R.rotation.x = -k; m.position.y = Math.abs(Math.cos(step * Math.PI)) * 0.5; m.rotation.y = Math.PI / 2 - 0.9 * Math.max(0, 1 - Math.abs(m.position.x + 4) / 22); // he looks in, and is not impressed
    if (Math.floor(a) !== Math.floor(step)) { b.audio.play('bot_stomp', { gain: 0.5, pitch: 0.7 }); b.shake(0.22); }
    if (m.position.x > 84) { on = false; m.visible = false; ring.set(m.position.x, 0, z); b.fx.beam(ring, ring.clone().setY(120), 0x8dff6a, 12, 1.2); b.fx.light(ring.setY(6), 0x8dff6a, 30, 60, 0.8); b.audio.play('zap', { gain: 0.6, pitch: 0.4 }); }
  });
  return () => { on = true; m.visible = true; };
}
let stroll = () => {};

export const INVASIONS: Partial<Record<LevelId, InvasionDef>> = {
  // ── 1. gentle: one new face at a time, all of them in front ──
  backyard: {
    hello: 'They landed on the lawn. The lawn.',
    waves: [
      wave('GNOME INSPECTION', 'They thought the gnomes were in charge.', g('claw', 2, 0, 2.5, 0), g('claw', 3, 5, 1.1)),
      wave('OVER THE FENCE', 'They are not here for their ball.', g('laser', 3, 0, 2), g('claw', 3, 6, 2)),
      wave('GARDEN POWER TOOLS', 'Borrowed. Not returned.', g('saw', 3, 0, 2), g('claw', 3, 6, 1.5)),
      wave('NEIGHBOURHOOD WATCH', 'The porta-potty was occupied after all.', g('claw', 3, 0, 1.5, 5), g('laser', 2, 3, 2), g('saw', 2, 9, 2), g('roller', 2, 14, 2), g('claw', 2, 18)),
    ],
    arrivals: [climb(-3.2, -14.2), pod(5.2, -14.6), pod(-12.2, -5), pod(12.4, 1.5), pod(-7.4, -21.6), walk(-11.6, -17.6)],
    sky: { top: 0x0e5a6a, horizon: 0xb8f07a, sunColor: 0xffd07a, sunIntensity: 3.4, ambient: 0xc4b8ff, ambientIntensity: 1, fog: { color: 0xb4e07c, near: 40, far: 240 } },
    extras(b) {
      const s = new Site(b, 1); s.saucer([-3.2, 19, -15.2], 6.5, { beam: 0.1, tilt: [0.1, 0, 0.06] }); s.saucer([26, 34, -64], 9, { tilt: [0.16, 0, -0.1] });
      const gnome = getProp('garden_gnome').model(1), up = new THREE.Group(); up.add(gnome); gnome.position.y = -0.3; up.scale.setScalar(1.5); b.statics(up, []); b.tick((_dt, t) => { up.position.set(-3.2 + Math.sin(t * 0.6) * 0.3, 6.5 + Math.sin(t * 0.45) * 3.4, -15.2); up.rotation.set(t * 0.5, t * 0.9, 0.4); }); // promoted
      s.ring(-3.2, -15.2, 2.7).breaks({ ...RENTAL, value: 4 }, (s) => s.relic('bot_pod', [12.8, -0.25, -8.6], [0.16, 2.4, 0.28])).lead([[12.4, 0.5, -8.4], [11, 0.06, -9.6], [8.4, 0.06, -9.4], [6.6, 0.5, -10]], 0.05).post('WE COME IN PIECES', 1.5, 0.42, -7.6, -13.4, 0.35, {}, STICK);
      s.door(-3.2, -14.2, 1.8, (p) => { b.fx.burst(p.pos.clone().setY(0.3), 'water', 30, 1.6); b.audio.play('splash', { pos: p.pos }); }).door(-11.6, -17.6, 1.8, (p) => { b.audio.play('thud', { pos: p.pos }); b.fx.burst(p.pos.clone().setY(1), 'paper', 8, 1); }).done();
    },
  },
  // ── 2. one hatch in the roof and a good deal of porcelain ──
  china_shop: {
    hello: 'They are very careful. They are also very wide.',
    waves: [
      wave('JUST BROWSING', 'No thank you, they do not need any help.', g('claw', 2, 0, 1.4, 0), g('claw', 3, 4)),
      wave('YOU BREAK IT', 'They have. They are looking for the till.', g('laser', 2, 0, 2.5, 0), g('claw', 3, 5)),
      wave('PLATE SPINNERS', 'They spin. The plates do not survive.', g('saw', 3, 0, 1.6, 0), g('claw', 2, 6), g('saw', 2, 12)),
      wave('MYSTERY SHOPPERS', 'Four hundred years. One star.', g('shield', 1), g('laser', 2, 4, 2, 0), g('claw', 3, 9), g('saw', 2, 14, 1.5, 0)),
    ],
    arrivals: [drop(-0.2, -7, 3.4), beam(-6.7, -7), beam(6.7, -7), beam(-6.8, 0.2), beam(6.8, 0.2), beam(6.6, 6.6)],
    sky: { sunColor: 0xd8f0b0, sunIntensity: 1.9, ambient: 0xdcefc8, ambientIntensity: 1.5 },
    extras(b) { const s = new Site(b, 2); s.breach(-0.2, 4.68, -7, 2.3, ['matte', '#efe2c6'], { tilt: [0.14, 0.4, -0.1] }).lamps(0.55, 1.05).cable([[-2, 4.55, -6.4], [-4.6, 3.9, -6.9], [-7.4, 4.3, -7], [-8.8, 2.9, -7.2]], 0.045).sign('CEILING\nALSO BROKEN', 1.5, 0.52, [0, 2.1, -7.72 - 3.9], 0, {}).done(); },
  },
  // ── 3. the ones that explode, in the place that explodes ──
  gas_station: {
    hello: 'They only stopped for fuel.',
    waves: [
      wave('FILL HER UP', 'Premium. They will not be paying.', g('claw', 3, 0, 1.4), g('claw', 3, 5)),
      wave('NO NAKED FLAMES', 'They are the naked flames.', g('roller', 5, 0, 2.6), g('laser', 3, 6, 2)),
      wave('FREE AIR', 'This is what it looks like.', g('saw', 5, 0, 1.5), g('claw', 4, 6)),
      wave('ROAD TRIP', 'Somebody had to use the bathroom.', g('laser', 3, 0, 1.5), g('claw', 3, 5, 1.5, 5), g('roller', 4, 10, 2.4), g('saw', 4, 16)),
    ],
    arrivals: [pod(-17.6, -1.5), pod(12.4, -15), pod(-6, -14.6), pod(-15.4, 7), pod(14.4, 6.5), walk(-1.2, -18.8, 0.11)],
    sky: { top: 0x2c1684, horizon: 0xf07cb4, sunColor: 0xffb09a, sunIntensity: 2.7, ambient: 0xd8c8ff, ambientIntensity: 1.1, fog: { color: 0xd87ab0, near: 65, far: 400 } },
    extras(b) {
      const s = new Site(b, 3); s.saucer([6.4, 15, -23], 7, { tilt: [0.14, 0, 0.08], beam: 0.1 }); s.saucer([-52, 40, -120], 14, { tilt: [0.2, 0, 0.1] });
      s.cable([[5, 13.9, -21.6], [3, 9, -14], [-0.6, 6.4, -9], [-2, 5.62, -6.4], [-3.4, 5.6, -4]], 0.13).ring(6.4, -23, 2.9).breaks(RENTAL, (s) => s.relic('bot_pod', [-19.4, -0.2, 3.4], [0.1, 1.2, -0.3])).post('PUMP 5: OURS NOW', 1.6, 0.4, -9.4, 2.6, 0.4, {}, STICK).lamps(0.5).done();
    },
  },
  // ── 4. a party, and the first doorman ──
  pinata_shop: {
    hello: 'It is their first fiesta. They brought claws.',
    waves: [
      wave('SURPRISE GUESTS', 'So that is what was in it.', g('claw', 3, 0, 1.6, 0), g('claw', 3, 6)),
      wave('LIVE ENTERTAINMENT', 'They only know one song. It is lasers.', g('laser', 3, 0, 1.5, 1), g('saw', 3, 6, 1.5)),
      wave('HIT IT WITH A STICK', 'Not that one. Not that one either.', g('roller', 5, 0, 2.2), g('claw', 3, 7)),
      wave('THE BOUNCER', 'You are not on the list. He is the list.', g('shield', 1), g('laser', 2, 4, 2), g('claw', 3, 8, 1.6, 0), g('shield', 1, 18), g('saw', 2, 23, 2)),
    ],
    arrivals: [drop(0, -4.6, 4.2), beam(0.2, -14.2), pod(-5.4, -13), pod(5.2, -12.6), pod(-11.6, -14), pod(11.4, -14.4), pod(-4, 0.6), pod(4.2, 0.4)],
    sky: { top: 0x2a1488, horizon: 0x86d66a, sunColor: 0xd8ffb0, sunIntensity: 1.4, ambient: 0xb0b8ff, ambientIntensity: 1.3, fog: { color: 0x62a066, near: 45, far: 220 } },
    extras(b) {
      const s = new Site(b, 4); s.saucer([0, 21, -29], 8.5, { tilt: [0.24, 0, 0.05] }); s.saucer([-24, 30, -60], 7, { tilt: [0.1, 0, 0.2] });
      const line: V3[] = [[-6.4, 5.2, -9], [-2.6, 4.1, -9.4], [2.6, 4.1, -9.4], [6.4, 5.2, -9]]; s.breaks({ name: 'Loose Connection', mat: 'metal', hp: 20, value: 4, bits: 5, soft: true, shy: true, tied: [line[0]!, line[3]!] }, (s) => s.cable(line, 0.05).solid(...[-5, -3.6, -2.2, -0.8, 0.8, 2.2, 3.6, 5].map((x): ColliderSpec => ({ k: 'ball', r: 0.16, p: [x, Math.abs(x) > 2.8 ? 4.1 + (Math.abs(x) - 2.8) * 0.3 : 4, -9.35] })))).breaks(RENTAL, (s) => s.relic('bot_pod', [11.6, -0.2, 9.4], [0.12, -1.6, 0.26])).post('NO ALIENS\nAFTER 9 PM', 1.2, 0.5, -5, 1.4, 0.4, { bg: '#7a3f8a', fg: '#ffe9b0', border: '#ffc84a' }, STICK).lamps(0.4);
      s.door(0, -4.6, 2.4, (p) => { b.fx.burst(p.pos, 'candy', 26, 1.6); b.fx.burst(p.pos, 'confetti', 26, 1.6); b.audio.play('party_horn', { pos: p.pos, gain: 0.8 }); }).done();
    },
  },
  // ── 5. Big Kevin, on loan ──
  museum: {
    hello: 'They would like some of this back.',
    waves: [
      wave('LATE ADMISSIONS', 'They are members.', g('claw', 3, 0, 1.4, 0), g('claw', 3, 5)),
      wave('GUIDED TOUR', 'Please keep behind the rope. Please.', g('laser', 3, 0, 2), g('saw', 4, 7, 1.4, 0)),
      wave('THINGS WITH SOMEBODY INSIDE', 'The capsule was not a replica.', g('roller', 3, 0, 2.4, 3), g('shield', 1, 4, 1, 2), g('claw', 4, 8)),
      boss('BIG KEVIN', 'On loan. Please do touch the exhibit.', g('boss_fat', 1, 2.6, 1, 0), g('claw', 3, 18, 8), g('saw', 2, 48, 4)),
    ],
    arrivals: [drop(0, -14.6, 8.6), walk(-13, -7), walk(12.6, -21), climb(12.4, -4.5), beam(-13, -24.6), beam(-13.4, 8.6), beam(10.6, 9.6)],
    sky: { sunColor: 0xd6f0b4, sunIntensity: 1.45, ambient: 0xcdeabc, ambientIntensity: 0.98 },
    onWave(n, b) { if (n === 3) { heads(b, [0, 0, -14.6]); red(b); } },
    extras(b) {
      const s = new Site(b, 5); s.breach(0, 10.3, -14.6, 4.2, ['matte', '#c4b596'], { tilt: [0.12, 0.2, 0.09] }).drain(12.4, -4.5).lamps(0.5);
      s.cable([[-3.6, 10, -14], [-6.4, 7.6, -13.4], [-6.9, 5.6, -11.2], [-6.6, 4.9, -8]], 0.06).cable([[3.6, 10, -15], [6.6, 8, -15.4], [9.6, 7, -16.4], [13, 9, -17]], 0.06).sign('NEW ACQUISITION\nROOF, THIS MORNING', 1.5, 0.5, [0, 0.34, -10.4], 0, { bg: '#1f4a44', fg: '#ffe9b0', border: '#d8a848' });
      s.door(-13, -7, 1.6, (p) => { b.audio.play('thud', { pos: p.pos, pitch: 0.7 }); b.fx.burst(p.pos, 'dust', 14, 1.2); }).door(12.6, -21, 1.6, (p) => { b.audio.play('hiss', { pos: p.pos }); b.fx.burst(p.pos, 'steam', 12, 1.2); }).done();
    },
  },
  // ── 6. a lot of open ground and nobody on it to hide behind ──
  army_depot: {
    hello: 'They read the sign. They would like the surplus.',
    waves: [
      wave('INSPECTION', 'Stand by your barrels.', g('claw', 4, 0, 1.2), g('laser', 2, 5, 1.5), g('claw', 2, 9)),
      wave('AIR SUPERIORITY', 'Theirs. For now.', g('saw', 6, 0, 1.4), g('laser', 3, 7, 1.5)),
      wave('ROLL CALL', 'Beep. Present. Beep.', g('roller', 6, 0, 1.8), g('claw', 4, 8)),
      wave('SURPLUS TO REQUIREMENTS', 'Everything they own, in no order.', g('claw', 5, 0, 1), g('saw', 4, 7, 1.4), g('laser', 3, 13, 1.5)),
      wave('HOSTILE TAKEOVER', 'Sold as seen. They have seen it.', g('shield', 2, 0, 4), g('laser', 3, 5, 1.5), g('roller', 3, 13, 2), g('saw', 3, 18), g('claw', 2, 22)),
    ],
    arrivals: [pod(-10, 9.4), pod(10.4, 9), pod(-3.6, 1.6), pod(5.4, 0.4), pod(-16.6, 15.4), pod(16, 14.6), walk(-24.6, 21)],
    sky: { top: 0x124a48, horizon: 0xb4e080, sunColor: 0xe4ffb8, sunIntensity: 2.3, ambient: 0xd0d0ff, ambientIntensity: 1.2, fog: { color: 0xb8dc8c, near: 45, far: 230 } },
    extras(b) {
      const s = new Site(b, 6); s.saucer([0, 20, -31], 9, { tilt: [0.16, 0, 0.05], beam: 4 }); s.saucer([-38, 30, -78], 9, { tilt: [0.1, 0, 0.15] }); s.saucer([44, 36, -92], 11, { tilt: [0.12, 0, -0.12] });
      s.wreck(-28, 21, 4.4, 1.2, WRITE_OFF).lead([[-25.2, 1.2, 20], [-22.6, 0.07, 18.6], [-19, 0.07, 20.6], [-15.4, 0.07, 19.6]], 0.08).post('PARKED BADLY', 1.5, 0.42, -22.4, 23.6, 0.6, {}, STICK).breaks(RENTAL, (s) => s.relic('bot_pod', [20.6, -0.2, 21.6], [0.14, -0.8, 0.24]));
      s.door(-24.6, 21, 1.8, (p) => { b.audio.play('clank', { pos: p.pos }); b.fx.burst(p.pos, 'steam', 14, 1.3); }).done();
    },
  },
  // ── 7. robot fish, meet robots ──
  aquarium: {
    hello: 'The fish are robots too. It did not help.',
    waves: [
      wave('FEEDING TIME', 'Please do not feed them anything you like.', g('claw', 4, 0, 1.3, 1), g('claw', 3, 6)),
      wave('FLYING FISH', 'Evolution got bored.', g('saw', 5, 0, 1.3, 0), g('laser', 3, 7, 1.6)),
      wave('PUFFERFISH', 'Do not startle them.', g('roller', 5, 0, 2), g('claw', 3, 6), g('laser', 2, 11)),
      wave('HIGH TIDE', 'It is just more of them.', g('claw', 5, 0, 1.2, 1), g('laser', 3, 7, 1.6), g('saw', 4, 13, 1.4, 0)),
      wave('SHARK CAGE', 'They brought their own.', g('shield', 2, 0, 11), g('laser', 2, 4, 1.8, 0), g('saw', 2, 14), g('claw', 3, 16, 1.2, 1)),
    ],
    arrivals: [drop(4.6, -10.2, 6.6), climb(-4.6, -9.8), beam(-10.4, -9.4), beam(3.4, -1.4), beam(-4.6, -1.2), beam(-10, 4.4), beam(10.4, 1.4)],
    sky: { top: 0x1c4a6a, horizon: 0x5fc890, sunColor: 0xd0ffc8, sunIntensity: 1.5, ambient: 0x9fe8c8, ambientIntensity: 1.15, fog: { color: 0x125048, near: 14, far: 62 } },
    extras(b) {
      const s = new Site(b, 7); s.breach(4.6, 7.96, -10.2, 3.2, ['matte', '#0a2440'], { tilt: [-0.1, 0.3, 0.12] }).drain(-4.6, -9.8).lamps(0.42, 1.05).cable([[2, 7.7, -10], [-1.4, 6.7, -10.2], [-4.6, 7.4, -10.6], [-9.6, 5, -11.6], [-12.4, 2.4, -12]], 0.05);
      s.sign('WET FLOOR\nWET CEILING', 1.5, 0.52, [0, 0.42, -3.2], 0, { bg: '#ffc81f', fg: '#12304c', border: '#12304c' }).door(-4.6, -9.8, 1.8, (p) => { b.fx.burst(p.pos.clone().setY(0.3), 'water', 26, 1.6); b.audio.play('splash', { pos: p.pos }); }).done();
    },
  },
  // ── 8. Big Kevin, indoors, with fireworks ──
  fireworks_factory: {
    hello: 'Management asks everybody to remain flammable.',
    waves: [
      wave('NIGHT SHIFT', 'They are not getting paid either.', g('claw', 4, 0, 1.2), g('laser', 2, 5, 1.6), g('claw', 2, 9)),
      wave('QUALITY CONTROL', 'If it goes bang, it passes. It all passes.', g('saw', 5, 0, 1.3, 0), g('laser', 3, 6, 1.6)),
      wave('SHORT FUSES', 'One second, to be exact.', g('roller', 7, 0, 1.8), g('claw', 3, 10)),
      boss('BIG KEVIN', 'He asked where to sit. We said the crates.', g('boss_fat', 1, 0.5, 1, 1), g('roller', 2, 18, 12), g('claw', 2, 42, 8), g('saw', 2, 75, 6)),
    ],
    arrivals: [drop(1.6, -14.4, 6.4), pod(0, -22.6), pod(-7.6, -20.4), pod(8, -26), beam(-10.4, -6.6), beam(10.4, 2.2), beam(10.6, -11), beam(-10.4, 6.6)],
    sky: { top: 0x0a1c26, horizon: 0x3f7a4e, sunColor: 0xb0ffb8, sunIntensity: 0.9, ambient: 0x94a8dc, ambientIntensity: 0.68, fog: { color: 0x1f4a3c, near: 60, far: 250 } },
    onWave(n, b) { if (n === 3) red(b); },
    extras(b) {
      const s = new Site(b, 8); s.breach(1.6, 7.9, -14.4, 2.6, ['matte', '#3d4566'], { tilt: [0.1, 0.3, -0.12] }); s.saucer([-6, 17, -40], 7, { tilt: [0.2, 0, 0.1], beam: 0.1 }); s.lamps(0.6, 1.05);
      s.sign('DAYS SINCE LAST INVASION\n0', 3.6, 1.3, [-9.8, 3.4, -16.66], 0, { bg: '#f3efe0', fg: '#c8283c', border: '#c8283c' }).cable([[-0.6, 7.6, -14.2], [-3.6, 6.6, -13.6], [-6.6, 7.2, -13], [-11, 5.2, -12.4]], 0.06).breaks(RENTAL, (s) => s.relic('bot_pod', [11.4, -0.2, -19.6], [0.2, -0.6, 0.2])).done();
    },
  },
  // ── 9. several thousand balloons versus the only pointed aliens in the galaxy ──
  balloon_factory: {
    hello: 'They are entirely made of sharp objects.',
    waves: [
      wave('POPPING IN', 'Sorry. They have been working on that one.', g('claw', 4, 0, 1.2, 0), g('claw', 4, 6)),
      wave('SHARP OBJECTS', 'And sharp remarks, in beeps.', g('saw', 6, 0, 1.4), g('laser', 3, 8, 1.6)),
      wave('IF IT IS NOT ROUND', 'It is not finished. These are finished.', g('roller', 6, 0, 1.8), g('laser', 3, 7, 1.6, 0)),
      wave('PARTY SIZE', 'Serves one.', g('claw', 6, 0, 1.1), g('saw', 4, 8, 1.4), g('laser', 3, 14, 1.6)),
      wave('PRESSURE GROUP', 'They have demands. The demands are you.', g('shield', 2, 0, 11), g('laser', 2, 4, 2), g('claw', 4, 10), g('saw', 3, 16), g('roller', 2, 20)),
    ],
    arrivals: [drop(3, -13.2, 8.2), beam(9.6, -17.6), beam(-8, -17.4), beam(3.6, -4.4), beam(-3.6, -4.2), beam(10.8, -6.8), beam(-10.8, -10.4), beam(4, 2.8)],
    sky: { top: 0x4a3f9a, horizon: 0xc4ecb0, sunColor: 0xe4ffcc, sunIntensity: 1, ambient: 0xe4f2e0, ambientIntensity: 0.76 },
    extras(b) {
      const s = new Site(b, 9); s.breach(3, 9.8, -13.2, 3.4, ['matte', '#e8d8d0'], { tilt: [0.12, 0.5, -0.1] }).lamps(0.42, 1).cable([[0.2, 9.6, -13], [-3, 8.4, -12.6], [-6.6, 9.2, -12.2], [-9.6, 7.4, -11.6], [-13.8, 5, -11]], 0.06);
      s.sign('HOLE: APPROVED\nIT IS ROUND', 1.7, 0.56, [0, 2.86, -9.7], 0, { bg: '#17a99b', fg: '#fff3dc', border: '#ffc526' }).done();
    },
  },
  // ── 10. Big Kevin, branch manager ──
  everything_store: {
    hello: 'Everything must go. They have come to help.',
    waves: [
      wave('DOORBUSTERS', 'And wall busters. And you busters.', g('claw', 5, 0, 1.1), g('laser', 2, 5, 1.6), g('claw', 3, 9)),
      wave('TEN ITEMS OR FEWER', 'There are eleven. Nobody ever checks.', g('saw', 6, 0, 1.3), g('laser', 3, 7, 1.6), g('claw', 2, 13)),
      wave('CLEARANCE', 'Everything within three metres.', g('roller', 7, 0, 1.8), g('shield', 1, 6), g('claw', 3, 12)),
      boss('BIG KEVIN', 'You asked to speak to the manager.', g('boss_fat', 1, 2.6, 1, 0), g('claw', 4, 14, 5), g('saw', 3, 28, 3), g('laser', 2, 40, 3)),
    ],
    arrivals: [drop(0, -9.8, 7), beam(-7, -13), beam(7.4, -13), beam(-10.8, 1.6), beam(11.6, 3), beam(-8, 12), beam(9.4, 15.4), beam(0, -15.4)],
    sky: { sunColor: 0xe8ffc8, sunIntensity: 1, ambient: 0xe0f2d8, ambientIntensity: 0.95 },
    onWave(n, b) { if (n === 3) { heads(b, [0, 0, -9.8]); red(b); } },
    extras(b) { const s = new Site(b, 10); s.breach(0, 8.9, -9.8, 3.8, ['matte', '#d8d6dc'], { tilt: [0.13, 0.2, 0.08] }).lamps(0.42, 1).cable([[-3, 8.6, -9.6], [-7.6, 7.2, -9.4], [-12, 8.4, -9.8], [-16, 6, -9.2]], 0.07).sign('SPACESHIP\nWAS $9 BN  NOW $9.99', 2.4, 0.62, [0, 0.5, -6.3], 0, { bg: '#ffc81f', fg: '#e8283c', border: '#e8283c' }).done(); },
  },
  // ── 11. the last shift: both Kevins, and somebody bigger going past the window ──
  oil_refinery: {
    hello: 'Please sign in at the gate. They did not.',
    waves: [
      wave('SHIFT CHANGE', 'The new staff are very hands on.', g('claw', 5, 0, 1.1), g('laser', 3, 5, 1.5), g('claw', 3, 10)),
      wave('HOT WORK PERMIT', 'Expired.', g('saw', 6, 0, 1.3), g('roller', 4, 7, 2), g('laser', 2, 13)),
      wave('HARD HATS', 'Will not help.', g('shield', 2, 0, 4), g('laser', 3, 4, 1.8), g('roller', 4, 12, 2), g('claw', 3, 18)),
      wave('SOMEBODY IMPORTANT', 'Far end, over the fence. Do not wave.', g('claw', 6, 3, 1.2), g('saw', 5, 9, 1.5), g('shield', 1, 14)),
      boss('BIG KEVIN', 'And his brother, who is also called Kevin.', g('boss_fat', 1, 0.5, 1, 0), g('claw', 2, 14, 8), g('boss_fat', 1, 75, 1, 1), g('saw', 2, 100, 6)),
    ],
    arrivals: [pod(0, -10.2), pod(-1, 0), pod(-12.4, -2.6), pod(12, 4), pod(-15.6, 13.6), pod(15.6, 17.6), pod(4.4, -1.4), pod(-8.6, 3.4)],
    sky: { top: 0x1c1068, horizon: 0xd868b0, sunColor: 0xffc880, sunIntensity: 2.7, ambient: 0xcfc4f4, ambientIntensity: 1.25, fog: { color: 0xa8508c, near: 60, far: 330 } },
    onWave(n, b) { if (n === 3) stroll(); if (n === 4) b.skyTo({ horizon: 0xe06a3a, sunColor: 0xff9a60, fog: { color: 0xa85a38, near: 60, far: 310 } }, 6); },
    extras(b) {
      const s = new Site(b, 11); s.saucer([-3, 31, -50], 11, { tilt: [0.18, 0, 0.06], beam: 0.1 }); s.saucer([34, 40, -86], 10, { tilt: [0.12, 0, -0.14] }); s.saucer([-52, 38, -84], 9, { tilt: [0.1, 0, 0.16] });
      s.breaks(RENTAL, (s) => s.relic('bot_pod', [-6.8, -0.2, 13.4], [0.14, 0.6, 0.26])).breaks({ name: 'Loose Connection', mat: 'metal', hp: 20, value: 4, bits: 5, soft: true, shy: true, tied: [[-6.6, 0.8, 13]] }, (s) => s.cable([[-6.6, 0.8, 13], [-5, 0.07, 11.8], [-4.8, 0.07, 9.6], [-6.8, 0.5, 9.8]], 0.06).solid(...[[-5.6, 0.3, 12.3], [-5, 0.1, 11.8], [-4.6, 0.1, 10.8], [-4.8, 0.1, 9.6], [-5.8, 0.25, 9.5]].map((p): ColliderSpec => ({ k: 'ball', r: 0.16, p: p as [number, number, number] })))).post('VISITORS\nPLEASE EXPLODE HERE', 1.8, 0.56, 4.9, 12.4, -0.35, { bg: '#1f8a4a', fg: '#fff', border: '#fff' }, STICK).lamps(0.42).done(); stroll = passerby(b);
    },
  },
  mayan_ruins: ruins, great_wall: wall, amusement_park: park,
};
