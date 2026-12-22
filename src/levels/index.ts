import type { LevelDef } from '../core/types';
export const LEVELS: LevelDef[] = [{
  id: 'backyard', name: 'The Backyard', blurb: 'stub', space: 'outdoor', poster: '#fa0', accent: '#fa0',
  sky: { top: 0x3b7fd4, horizon: 0xffd9a0, ground: 0x7a6a4a, sun: [0.5, 0.7, 0.4], sunColor: 0xfff0d0, sunIntensity: 3, ambient: 0xbfd8ff, ambientIntensity: 1 },
  spawn: { p: [0, 0, 6], yaw: 0 }, bounds: { min: [-20, 0, -30], max: [20, 20, 12] },
  build(b) { b.ground(80, ['matte', '#7f9a4a']); for (let i = 0; i < 8; i++) b.spawn('crate_wood', [i * 0.8 - 3, 0, -4]); for (let i = 0; i < 8; i++) b.spawn('barrel_fuel', [i * 0.8 - 3, 0.41, -4]); },
}];
