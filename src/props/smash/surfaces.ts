/**
 * Heights (metres above the prop's base) you can stand things on. Levels: spawn small props at base.y + SURFACES.x (+0.005).
 *  shelf          1.6 w x 0.4 d, four boards           china_cabinet  1.3 w x 0.42 d, flat top
 *  table          1.4 w x 0.8 d                        fence_section  2 m wide, flat 0.12 deep top rail
 *  crate_wood     0.6 cube     cardboard_box  0.5 w x 0.4 d     pallet  1.2 x 1.0     safe  0.7 x 0.65
 */
export const SURFACES = {
  shelf: [0.1, 0.6, 1.1, 1.6],
  table: 0.75,
  fence_section: 1.2,
  china_cabinet: 2.0,
  crate_wood: 0.6,
  cardboard_box: 0.4,
  pallet: 0.15,
  safe: 0.9,
} as const;
