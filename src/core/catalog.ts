/** Fixed ids for all content, plus the career unlock ladder. Pure data: no imports from feature modules. */

export const WEAPON_IDS = [
  'pistol_9mm', 'rifle_22', 'revolver_357', 'shotgun_pump', 'uzi', 'shotgun_db', 'lever_action', 'smg_mp5',
  'rifle_ar', 'launcher_underbarrel', 'hand_cannon', 'sniper_bolt', 'rifle_ak', 'toaster', 'shotgun_auto', 'elephant_gun', 'lmg_belt', 'launcher_grenade',
  'bazooka', 'sniper_50', 'flamethrower', 'firework_launcher', 'minigun', 'bowling_mortar', 'quad_rocket', 'railgun', 'doomsday',
] as const;
export type WeaponId = (typeof WEAPON_IDS)[number];

export const ATTACHMENT_IDS = [
  // optics
  'red_dot', 'holo', 'acog', 'scope_sniper', 'scope_huge', 'telescope',
  // lasers & lights
  'laser_red', 'laser_green', 'laser_disco', 'flashlight',
  // muzzle
  'suppressor', 'suppressor_giant', 'brake', 'megaphone', 'dragon_breath', 'bayonet', 'chainsaw_bayonet',
  // grips
  'grip_vertical', 'grip_angled', 'bipod',
  // mags
  'mag_extended', 'mag_drum', 'mag_double_drum',
  // stocks
  'stock_tactical', 'stock_wood', 'stock_spring',
  // mounts (these add more sockets)
  'mount_riser', 'mount_y', 'mount_t', 'mount_hydra', 'mount_lazy_susan',
  // bling
  'fuzzy_dice', 'boombox', 'disco_ball_mini', 'cup_holder', 'flag', 'rubber_duck', 'neon_kit', 'exhaust', 'nitro_bottle', 'spoiler',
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
 * Career ladder. `at` is lifetime destruction value ($). Start: plain 9mm in the backyard. Then a .22. Then it gets out of hand.
 * 'perk_mount' is the licence that lets whole weapons be bolted onto other weapons.
 */
export interface Unlock { id: PartId | LevelId | 'perk_akimbo' | 'perk_mount'; type: 'weapon' | 'attachment' | 'level' | 'perk'; at: number }
const W = (id: WeaponId, at: number): Unlock => ({ id, type: 'weapon', at });
const A = (at: number, ...ids: AttachmentId[]): Unlock[] => ids.map((id) => ({ id, type: 'attachment', at }));
const L = (id: LevelId, at: number): Unlock => ({ id, type: 'level', at });

export const UNLOCKS: Unlock[] = [
  W('pistol_9mm', 0), L('backyard', 0),
  W('rifle_22', 150),
  ...A(300, 'red_dot'),
  W('revolver_357', 450),
  ...A(650, 'laser_red', 'stock_wood'),
  W('shotgun_pump', 900), L('china_shop', 1200),
  { id: 'perk_akimbo', type: 'perk', at: 1600 },
  W('uzi', 2000), ...A(2500, 'suppressor', 'mag_extended', 'flashlight'),
  W('shotgun_db', 3200), ...A(3600, 'fuzzy_dice', 'grip_vertical', 'scope_sniper'),
  L('gas_station', 4200), W('lever_action', 5200),
  W('smg_mp5', 6500), ...A(7200, 'holo', 'brake', 'bayonet', 'rubber_duck'),
  { id: 'perk_mount', type: 'perk', at: 8500 }, ...A(8500, 'mount_riser'),
  W('rifle_ar', 10000), W('launcher_underbarrel', 11000), L('pinata_shop', 12000), ...A(12500, 'acog', 'mag_drum', 'grip_angled', 'stock_tactical'),
  W('hand_cannon', 15000), ...A(17000, 'mount_y', 'laser_green', 'cup_holder'),
  W('sniper_bolt', 20000), W('rifle_ak', 25000), ...A(28000, 'bipod', 'megaphone', 'flag'),
  L('army_depot', 32000), W('toaster', 36000), W('shotgun_auto', 42000), ...A(46000, 'mount_t', 'scope_huge', 'boombox'),
  W('elephant_gun', 50000), W('lmg_belt', 57000), W('launcher_grenade', 68000), ...A(75000, 'dragon_breath', 'laser_disco', 'neon_kit', 'stock_spring'),
  L('fireworks_factory', 85000), W('bazooka', 100000), ...A(115000, 'mag_double_drum', 'disco_ball_mini', 'suppressor_giant'),
  W('sniper_50', 130000), W('flamethrower', 155000), ...A(170000, 'chainsaw_bayonet', 'exhaust', 'mount_lazy_susan'),
  L('everything_store', 190000), W('firework_launcher', 220000), W('minigun', 260000), ...A(290000, 'mount_hydra', 'telescope', 'nitro_bottle', 'spoiler'),
  W('bowling_mortar', 330000), W('quad_rocket', 400000), W('railgun', 500000), W('doomsday', 666000),
];

export const RANKS: [number, string][] = [
  [0, 'Tin Can Enthusiast'], [900, 'Bottle Bully'], [4200, 'Bull In A China Shop'], [12000, 'Noise Complaint'], [32000, 'Licensed Menace'],
  [85000, 'Demolition Dad'], [190000, 'Warranty Voider'], [400000, 'Act Of God'], [666000, 'THE GUN GAME'],
];
