/** Fixed ids for all content, plus the career unlock ladder. Pure data: no imports from feature modules. */

export const WEAPON_IDS = [
  'pistol_9mm', 'rifle_22', 'revolver_357', 'shotgun_pump', 'uzi', 'shotgun_db', 'lever_action', 'smg_mp5',
  'rifle_ar', 'launcher_underbarrel', 'hand_cannon', 'sniper_bolt', 'rifle_ak', 'tommy_gun', 'shotgun_auto', 'elephant_gun', 'lmg_belt', 'launcher_grenade',
  'bazooka', 'sniper_50', 'flamethrower', 'hmg_50', 'minigun', 'mk19', 'recoilless', 'quad_rocket', 'gau8', 'davy_crockett' /* real 1960s M29 nuclear recoilless launcher; the finale */,
] as const;
export type WeaponId = (typeof WEAPON_IDS)[number];

export const ATTACHMENT_IDS = [
  // optics
  'red_dot', 'holo', 'acog', 'scope_sniper', 'scope_huge', 'scope_thermal',
  // lasers & lights
  'laser_red', 'laser_green', 'flashlight',
  // muzzle
  'suppressor', 'brake', 'duckbill', 'dragon_breath', 'bayonet',
  // grips
  'grip_vertical', 'grip_angled', 'bipod',
  // mags
  'mag_extended', 'mag_drum', 'mag_double_drum', 'mag_belt_box',
  // stocks
  'stock_tactical', 'stock_wood', 'stock_folding',
  // mounts (these add more sockets)
  'mount_riser', 'mount_y', 'mount_t', 'mount_hydra',
  // trinkets (cosmetic only)
  'fuzzy_dice', 'cup_holder', 'flag', 'rubber_duck',
] as const;
export type AttachmentId = (typeof ATTACHMENT_IDS)[number];
export type PartId = WeaponId | AttachmentId;

export const LEVEL_IDS = ['backyard', 'china_shop', 'gas_station', 'pinata_shop', 'army_depot', 'fireworks_factory', 'everything_store'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

/** props/boom owns these */
export const BOOM_PROP_IDS = [
  'barrel_fuel', 'barrel_toxic', 'jerry_can', 'propane_tank', 'propane_big', 'gas_pump', 'fuel_truck', 'car_sedan', 'car_sports', 'pickup',
  'army_tank', 'missile_rack', 'missile', 'ammo_crate', 'tnt_crate', 'jeep', 'helicopter', 'radar_dish', 'water_tower', 'transformer',
  'firework_box', 'firework_crate', 'firework_rocket', 'generator', 'porta_potty', 'fire_extinguisher', 'sea_mine', 'mini_nuke', 'gas_sign', 'ice_machine',
] as const;
/** props/smash owns these */
export const SMASH_PROP_IDS = [
  // glass & cans
  'bottle_beer', 'bottle_wine', 'jug_glass', 'can', 'jar', 'glass_pane', 'glass_door',
  // china shop
  'plate', 'teacup', 'teapot', 'vase_small', 'vase_ming', 'vase_giant', 'china_cabinet', 'chandelier', 'porcelain_bull', 'lucky_cat',
  // pinata & party
  'pinata_star', 'pinata_burro', 'pinata_cactus', 'pinata_giant', 'candy_jar', 'gumball_machine', 'balloon', 'wedding_cake', 'disco_ball', 'tube_guy',
  // range targets
  'target_paper', 'target_steel', 'target_spinner', 'target_popup', 'bowling_pin',
  // food & garden
  'watermelon', 'pumpkin', 'fruit_crate', 'garden_gnome', 'flamingo', 'hydrant', 'mailbox',
  // machines & junk
  'tv_old', 'tv_flat', 'arcade', 'vending_machine', 'slot_machine', 'atm', 'jukebox', 'piano', 'popcorn_machine', 'server_rack', 'printer',
  'toilet', 'lava_lamp', 'pillow', 'paint_can', 'safe',
  // structure
  'crate_wood', 'cardboard_box', 'pallet', 'fence_section', 'shelf', 'table', 'drywall', 'street_lamp',
] as const;
export type PropId = (typeof BOOM_PROP_IDS)[number] | (typeof SMASH_PROP_IDS)[number];

/**
 * What each level pays per dollar of damage. Evens out how much there is to break, so a round pays about $3k in the backyard, then
 * 12k, 20k, 22k, 31k, 40k and up to 100k. Without this the china shop pays nine backyards and the early ladder falls over at once.
 */
export const LEVEL_PAY: Record<LevelId, number> = { backyard: 1, china_shop: 0.45, gas_station: 0.75, pinata_shop: 1.3, army_depot: 0.75, fireworks_factory: 0.85, everything_store: 1 };

/**
 * Career ladder. `at` is lifetime destruction value ($). One thing per step, never a bundle, priced so a normal round is worth about one
 * new toy and a great one two or three.
 * Each row is [price of every step in it, ...ids].
 * Start: plain 9mm in the backyard. Then a .22. Then it gets out of hand.
 * 'perk_mount' is the licence that lets whole weapons be bolted onto other weapons.
 */
export interface Unlock { id: PartId | LevelId | 'perk_akimbo' | 'perk_mount'; type: 'weapon' | 'attachment' | 'level' | 'perk'; at: number }
const LADDER: [number, ...Unlock['id'][]][] = [
  [800, 'rifle_22'],
  [2200, 'red_dot', 'revolver_357', 'laser_red', 'shotgun_pump', 'china_shop'],
  [8500, 'stock_wood', 'perk_akimbo', 'mag_extended', 'uzi', 'suppressor', 'shotgun_db'],
  [8500, 'perk_mount', 'mount_riser', 'lever_action', 'fuzzy_dice', 'gas_station'],
  [14000, 'flashlight', 'smg_mp5', 'holo', 'scope_sniper', 'rifle_ar', 'grip_vertical', 'launcher_underbarrel', 'brake', 'pinata_shop'],
  [14000, 'acog', 'hand_cannon', 'mount_y', 'sniper_bolt', 'rubber_duck', 'rifle_ak', 'mag_drum', 'army_depot'],
  [22000, 'bayonet', 'tommy_gun', 'bipod', 'shotgun_auto', 'dragon_breath', 'elephant_gun', 'stock_tactical', 'lmg_belt', 'mount_t', 'launcher_grenade', 'laser_green', 'fireworks_factory'],
  [28000, 'scope_huge', 'bazooka', 'mag_belt_box', 'grip_angled', 'sniper_50', 'cup_holder', 'flamethrower', 'mag_double_drum', 'everything_store'],
  [50000, 'scope_thermal', 'hmg_50', 'stock_folding', 'minigun', 'duckbill', 'mk19', 'mount_hydra', 'recoilless', 'flag', 'quad_rocket'],
  [90000, 'gau8'],
  [180000, 'davy_crockett'],
];
const has = (l: readonly string[], id: string) => l.includes(id);
const kind = (id: string): Unlock['type'] => (has(WEAPON_IDS, id) ? 'weapon' : has(ATTACHMENT_IDS, id) ? 'attachment' : has(LEVEL_IDS, id) ? 'level' : 'perk');
let total = 0;
export const UNLOCKS: Unlock[] = [
  { id: 'pistol_9mm', type: 'weapon', at: 0 }, { id: 'backyard', type: 'level', at: 0 },
  ...LADDER.flatMap(([price, ...ids]) => ids.map((id): Unlock => ({ id, type: kind(id), at: (total += price) }))),
];

/** What the first public build charged. Only used to carry old saves over without taking anybody's toys away. */
export const LADDER_V1: readonly (readonly [Unlock['id'], number])[] = [
  ['rifle_22', 150], ['red_dot', 300], ['revolver_357', 450], ['laser_red', 650], ['stock_wood', 650], ['shotgun_pump', 900], ['china_shop', 1200], ['perk_akimbo', 1600], ['uzi', 2000], ['suppressor', 2500], ['mag_extended', 2500], ['flashlight', 2500], ['shotgun_db', 3200], ['fuzzy_dice', 3600], ['grip_vertical', 3600], ['scope_sniper', 3600], ['gas_station', 4200], ['lever_action', 5200], ['smg_mp5', 6500], ['holo', 7200], ['brake', 7200], ['bayonet', 7200], ['rubber_duck', 7200], ['perk_mount', 8500], ['mount_riser', 8500], ['rifle_ar', 10000], ['launcher_underbarrel', 11000], ['pinata_shop', 12000], ['acog', 12500], ['mag_drum', 12500], ['grip_angled', 12500], ['stock_tactical', 12500], ['hand_cannon', 15000], ['mount_y', 17000], ['laser_green', 17000], ['cup_holder', 17000], ['sniper_bolt', 20000], ['rifle_ak', 25000], ['bipod', 28000], ['duckbill', 28000], ['flag', 28000], ['army_depot', 32000], ['tommy_gun', 36000], ['shotgun_auto', 42000], ['mount_t', 46000], ['scope_huge', 46000], ['elephant_gun', 50000], ['lmg_belt', 57000], ['launcher_grenade', 68000], ['dragon_breath', 75000], ['stock_folding', 75000], ['fireworks_factory', 85000], ['bazooka', 100000], ['mag_double_drum', 115000], ['mag_belt_box', 115000], ['sniper_50', 130000], ['flamethrower', 155000], ['scope_thermal', 170000], ['everything_store', 190000], ['hmg_50', 220000], ['minigun', 260000], ['mount_hydra', 290000], ['mk19', 330000], ['recoilless', 400000], ['quad_rocket', 500000], ['gau8', 666000], ['davy_crockett', 1000000],
];

export const RANKS: [number, string][] = [
  [0, 'Tin Can Enthusiast'], [9600, 'Bottle Bully'], [45800, 'Bull In A China Shop'], [133300, 'Noise Complaint'], [259300, 'Licensed Menace'],
  [431300, 'Demolition Dad'], [607300, 'Warranty Voider'], [959300, 'Act Of God'], [1449300, 'BRRRRRT'], [1629300, 'THE GUN GAME'],
];
