import { Sculpt, type Surf } from '../core/sculpt';
import type { FinishId, PartBuildCtx } from '../core/types';

export const FINISHES: Record<FinishId, { name: string; swatch: string; body: Surf; accent: Surf; furniture: Surf; dark: Surf }> = {
  stock: { name: 'Factory', swatch: '#33363b', body: ['gunmetal', '#4a4e55'], accent: ['steel', '#8d9299'], furniture: ['polymer', '#2a2c30'], dark: ['gunmetal', '#1c1e22'] },
  gold: { name: 'Dictator Gold', swatch: '#ffc83d', body: ['gold', '#ffc64a'], accent: ['gold', '#fff0b0'], furniture: ['ceramic', '#f7f2e6'], dark: ['gold', '#b07a18'] },
  chrome: { name: 'Mirror Chrome', swatch: '#dfe6ee', body: ['chrome', '#e8eef5'], accent: ['chrome', '#ffffff'], furniture: ['polymer', '#15161a'], dark: ['chrome', '#8a93a0'] },
  pink: { name: 'Hot Pink', swatch: '#ff3d9a', body: ['paint', '#ff3d9a'], accent: ['chrome', '#ffd6ea'], furniture: ['polymer', '#fff0f7'], dark: ['paint', '#a31460'] },
  camo: { name: 'Woodland', swatch: '#5b6a3a', body: ['matte', '#5b6a3a'], accent: ['matte', '#8a7a4c'], furniture: ['matte', '#3a4528'], dark: ['matte', '#25291b'] },
  arctic: { name: 'Arctic', swatch: '#e9f0f5', body: ['paint', '#e9f0f5'], accent: ['steel', '#9fb2c2'], furniture: ['polymer', '#c7d3dc'], dark: ['gunmetal', '#55616c'] },
  hazard: { name: 'Hazard', swatch: '#ffc400', body: ['paint', '#ffc400'], accent: ['paint', '#17181a'], furniture: ['polymer', '#17181a'], dark: ['paint', '#c08a00'] },
  cherry: { name: 'Cherry Bomb', swatch: '#d3122a', body: ['paint', '#d3122a'], accent: ['chrome', '#ffffff'], furniture: ['wood', '#4a1712'], dark: ['paint', '#5e0612'] },
  toxic: { name: 'Toxic', swatch: '#7dff2a', body: ['paint', '#68e01e'], accent: ['paint', '#23102f'], furniture: ['polymer', '#2b1240'], dark: ['paint', '#2c6b08'] },
  purple_haze: { name: 'Purple Haze', swatch: '#7a2cf0', body: ['paint', '#6d28d9'], accent: ['gold', '#ffd76a'], furniture: ['polymer', '#1b0b33'], dark: ['paint', '#35106e'] },
  tiger: { name: 'Tiger', swatch: '#ff7a1a', body: ['paint', '#ff7a1a'], accent: ['paint', '#1a120c'], furniture: ['polymer', '#1a120c'], dark: ['paint', '#a3400a'] },
  bubblegum: { name: 'Bubblegum', swatch: '#7fe3ff', body: ['paint', '#7fe3ff'], accent: ['paint', '#ff8fd0'], furniture: ['polymer', '#ff8fd0'], dark: ['paint', '#3a9cc4'] },
  midnight: { name: 'Midnight', swatch: '#141a33', body: ['chrome', '#26305c'], accent: ['glow', '#3fd0ff'], furniture: ['polymer', '#0d1020'], dark: ['gunmetal', '#0a0d1a'] },
};
export const partCtx = (finish: FinishId): PartBuildCtx => { const f = FINISHES[finish] ?? FINISHES.stock; return { finish, body: f.body, accent: f.accent, furniture: f.furniture, dark: f.dark, sculpt: (n) => new Sculpt(n) }; };
