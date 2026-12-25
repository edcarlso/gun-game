/** Fixed ids for all content, plus the career unlock ladder. Pure data: no imports from feature modules. */

export const WEAPON_IDS = [
  'pistol_9mm', 'rifle_22', 'revolver_357', 'shotgun_pump', 'uzi', 'shotgun_db', 'lever_action', 'smg_mp5',
  'rifle_ar', 'launcher_underbarrel', 'hand_cannon', 'sniper_bolt', 'rifle_ak', 'tommy_gun', 'shotgun_auto', 'elephant_gun', 'lmg_belt', 'launcher_grenade',
  'bazooka', 'sniper_50', 'flamethrower', 'hmg_50', 'minigun', 'mk19', 'recoilless', 'davy_junior' /* the finale again, sawn off: ten in a drum, mushrooms up to the chest */, 'quad_rocket', 'gau8', 'davy_crockett' /* real 1960s M29 nuclear recoilless launcher; the finale */,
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
  // ammunition
  'tracers',
  // stocks
  'stock_tactical', 'stock_wood', 'stock_folding',
  // mounts (these add more sockets)
  'mount_riser', 'mount_y', 'mount_t', 'mount_hydra',
  // trinkets (cosmetic only)
  'fuzzy_dice', 'cup_holder', 'flag', 'rubber_duck', 'eagle', 'flag_usa', 'apple_pie',
] as const;
export type AttachmentId = (typeof ATTACHMENT_IDS)[number];
export type PartId = WeaponId | AttachmentId;

export const LEVEL_IDS = ['backyard', 'china_shop', 'gas_station', 'pinata_shop', 'museum', 'army_depot', 'aquarium', 'mayan_ruins', 'fireworks_factory', 'balloon_factory', 'great_wall', 'everything_store', 'amusement_park', 'oil_refinery', 'downtown', 'mars'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];
/** Put in between after people had been past. Old saves get them opened where they have been further on: openAdded in shop.ts. */
export const ADDED: readonly LevelId[] = ['mayan_ruins', 'great_wall', 'amusement_park'];
/**
 * The campaign. Act one is every place in order with nobody in it; the last one is downtown, where the aliens turn up halfway through.
 * Act two is the same places again with robots in them, then mars. Act three is home again, every place on Earth, with something growing in them; downtown last.
 * Mars only exists in act two, and downtown never does.
 */
export type Act = 1 | 2 | 3;
export const ACT_ONE: readonly LevelId[] = LEVEL_IDS.slice(0, -1);
export const ACT_TWO: readonly LevelId[] = LEVEL_IDS.filter((id) => id !== 'downtown');
export const ACT_THREE: readonly LevelId[] = ACT_ONE;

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
/** props/venues owns these, one line per level and file */
export const VENUE_PROP_IDS = [
  // museum
  'dino_skeleton', 'triceratops_skull', 'painting', 'marble_statue', 'amphora', 'knight_armor', 'sarcophagus', 'stone_head', 'display_case', 'crown_jewel', 'meteorite', 'space_capsule', 'velvet_rope', 'modern_art', 'biplane', 'globe',
  // aquarium
  'fish_tank', 'tank_giant', 'robot_fish', 'robo_shark', 'whale_model', 'jelly_lamp', 'mini_sub', 'treasure_chest', 'diving_suit', 'giant_clam', 'plush_bin', 'touch_pool', 'water_pump', 'fish_food_drum', 'ticket_kiosk', 'coral_display',
  // balloon
  'balloon_bunch', 'balloon_dog', 'balloon_giant', 'balloon_letter', 'balloon_arch', 'helium_tank', 'inflator', 'latex_vat', 'bouncy_castle', 'hot_air_balloon', 'blimp', 'water_balloon_crate', 'party_popper_box', 'static_ball', 'balloon_press',
  // refinery
  'storage_tank', 'sphere_tank', 'distill_tower', 'flare_stack', 'pumpjack', 'rail_tanker', 'pipe_rack', 'heat_exchanger', 'control_desk', 'chem_tote', 'forklift', 'gas_rack', 'boiler', 'crude_puddle_drum', 'valve_station',
] as const;
/** props/landmarks.ts owns these: stands, signs and tyres that used to be scenery */
export const LANDMARK_PROP_IDS = ['boot_sign', 'tyre_stack', 'tyre', 'stall_awning', 'stall_counter', 'plank_rail', 'pinata_frame', 'pinata_post', 'fireworks_sign'] as const;
/** props/venues/ruins*.ts owns these */
export const RUINS_PROP_IDS = ['ruin_ball', 'ruin_ball_big', 'ruin_casing', 'ruin_comb', 'ruin_stela', 'ruin_calendar', 'ruin_ring', 'ruin_rubber', 'ruin_plug', 'ruin_pot', 'ruin_panel', 'ruin_tent', 'ruin_lights', 'ruin_sieve', 'ruin_turnstile', 'ruin_photo', 'ruin_awning'] as const;
/** props/venues/wall*.ts owns these */
export const WALL_PROP_IDS = ['wall_merlon', 'wall_lantern', 'wall_beacon', 'wall_cover', 'wall_rockets', 'wall_treb', 'wall_cannon', 'wall_cabin', 'wall_wheel', 'wall_kites', 'wall_chunks', 'wall_scope', 'wall_turnstile', 'wall_awning', 'wall_balloon'] as const;
/** props/venues/park*.ts owns these */
export const PARK_PROP_IDS = ['ferris_wheel', 'coaster_span', 'coaster_train', 'coaster_station', 'carousel', 'swing_ride', 'bumper_roof', 'bumper_car', 'high_striker', 'spook_house', 'firework_shed', 'park_gondola', 'swing_chair', 'carousel_mount', 'park_stall', 'park_awning'] as const;
/** props/city.ts owns these */
export const CITY_PROP_IDS = ['taxi', 'city_bus', 'hotdog_cart', 'newsstand', 'city_hydrant', 'traffic_light', 'mail_dropbox', 'phone_booth', 'city_lamp', 'billboard', 'cafe_table', 'roof_tank', 'parking_meter', 'trash_can', 'food_truck', 'shop_sign', 'blade_sign', 'shop_awning', 'city_window', 'street_tree', 'city_bench', 'barricade', 'dumpster', 'donut', 'planter', 'traffic_cone', 'street_sign', 'window_ac', 'city_banner', 'roof_unit'] as const;
/** props/mars.ts owns these */
export const MARS_PROP_IDS = ['mars_rover', 'habitat_dome', 'solar_panel', 'oxygen_tank', 'antenna_dish', 'lander', 'crystal_cluster', 'potato_planter', 'mars_flag', 'supply_crate', 'mars_barrel', 'golf_cart', 'space_toilet', 'mars_pane', 'mars_frame', 'mars_sign', 'xeno_belt', 'xeno_shell', 'xeno_press', 'xeno_forge', 'xeno_arm', 'xeno_vat', 'xeno_pylon', 'xeno_bin'] as const;
/** props/festive owns these. All `festive`: what they are worth is money and nothing else. */
export const FESTIVE_PROP_IDS = ['xmas_tree_s', 'xmas_tree', 'xmas_tree_l', 'xmas_gift', 'xmas_fruitcake', 'xmas_snowman', 'xmas_wreath', 'xmas_sleigh', 'xmas_lights', 'xmas_cane'] as const;
/** props/robots owns these. Only machines: metal, bolts, wires, glowing eyes. bot_rocket is what the big boss fires; it is a prop so that it can be shot down. */
export const ROBOT_PROP_IDS = ['bot_claw', 'bot_laser', 'bot_saw', 'bot_roller', 'bot_shield', 'bot_boss_fat', 'bot_boss_big', 'bot_pod', 'bot_rocket'] as const;
/** What came back on your boots. The same machinery as the robots moves them. */
export const FUNGUS_PROP_IDS = ['fun_shambler', 'fun_runner', 'fun_puffer', 'fun_spitter', 'fun_husk', 'fun_mother', 'fun_boss'] as const;
export type FungusId = (typeof FUNGUS_PROP_IDS)[number];
export const isFungus = (id: string) => id.startsWith('fun_');
/** Anything that can be in a wave. */
export type BotId = Exclude<(typeof ROBOT_PROP_IDS)[number], 'bot_pod' | 'bot_rocket'> | FungusId;
export type PropId = (typeof CITY_PROP_IDS)[number] | (typeof FESTIVE_PROP_IDS)[number] | (typeof MARS_PROP_IDS)[number] | (typeof ROBOT_PROP_IDS)[number] | FungusId | (typeof LANDMARK_PROP_IDS)[number] | (typeof RUINS_PROP_IDS)[number] | (typeof WALL_PROP_IDS)[number] | (typeof PARK_PROP_IDS)[number] | (typeof BOOM_PROP_IDS)[number] | (typeof VENUE_PROP_IDS)[number] | (typeof SMASH_PROP_IDS)[number] | 'extra' /* scenery that breaks, props/extra.ts: many things, one id, and not in the registry */;

/**
 * What each level pays per dollar of damage. Evens out how much there is to break, so a round pays about $3k in the backyard, then
 * 12k, 20k, 22k, 31k, 40k and up to 100k. Without this the china shop pays nine backyards and the early ladder falls over at once.
 */
export const LEVEL_PAY: Record<LevelId, number> = { backyard: 1, china_shop: 0.45, gas_station: 0.75, pinata_shop: 1.3, army_depot: 0.75, fireworks_factory: 0.85, everything_store: 1, museum: 0.65, aquarium: 0.48, balloon_factory: 0.6, oil_refinery: 0.55, downtown: 0.7, mars: 1, mayan_ruins: 0.68, great_wall: 0.6, amusement_park: 0.78 };
/** How far along a place is, for acts two and three and for medals. The old ones have the number they always had: a place put in between gets a half, and nobody's pay moves. */
export const RUNG: Record<LevelId, number> = { backyard: 1, china_shop: 2, gas_station: 3, pinata_shop: 4, museum: 5, army_depot: 6, aquarium: 7, mayan_ruins: 7.5, fireworks_factory: 8, balloon_factory: 9, great_wall: 9.5, everything_store: 10, amusement_park: 10.5, oil_refinery: 11, downtown: 12, mars: 12 };
/** Act two pays by how far along it is: robots are worth more than teacups, and by now you are shopping for the expensive end of the rack. */
export const INVASION_PAY = (id: LevelId) => (id === 'downtown' ? LEVEL_PAY.downtown : 1.5 + (RUNG[id] - 1) * 0.18);
/** Act three goes on from where mars left off. */
export const OUTBREAK_PAY = (id: LevelId) => 3.6 + (RUNG[id] - 1) * 0.12;

/**
 * What one copy costs. You start with a 9mm and every other gun is bought, one copy at a time: two Uzis on one gun means paying for two Uzis.
 * Priced against LEVEL_PAY so an ordinary round buys about one thing worth having.
 */
export const PRICES: Record<PartId, number> = {
  pistol_9mm: 400, rifle_22: 600, revolver_357: 1800, shotgun_pump: 3200, uzi: 5000, shotgun_db: 5500, lever_action: 6500, smg_mp5: 9000, rifle_ar: 12000,
  hand_cannon: 14000, launcher_underbarrel: 16000, rifle_ak: 17000, sniper_bolt: 18000, tommy_gun: 20000, shotgun_auto: 26000, elephant_gun: 30000, lmg_belt: 34000, launcher_grenade: 38000,
  bazooka: 45000, sniper_50: 50000, flamethrower: 55000, hmg_50: 70000, minigun: 90000, mk19: 100000, recoilless: 110000, davy_junior: 120000, quad_rocket: 140000, gau8: 200000, davy_crockett: 300000,
  red_dot: 500, holo: 1500, scope_sniper: 2000, acog: 2500, scope_huge: 8000, scope_thermal: 12000, laser_red: 400, flashlight: 800, laser_green: 3000,
  suppressor: 2000, brake: 2000, bayonet: 1500, duckbill: 4000, dragon_breath: 8000, grip_vertical: 1000, grip_angled: 1500, bipod: 2500,
  tracers: 1800, mag_extended: 1500, mag_drum: 5000, mag_double_drum: 12000, mag_belt_box: 15000, stock_wood: 800, stock_folding: 2000, stock_tactical: 3000,
  mount_riser: 1000, mount_y: 4000, mount_t: 8000, mount_hydra: 25000, fuzzy_dice: 300, rubber_duck: 500, cup_holder: 700, flag: 1000, eagle: 1776, flag_usa: 1776, apple_pie: 700,
};
/** Places are never bought. The next one opens the moment you three-star the one before it, or once you have earned this much in all, spent or not. */
export const LEVEL_GOAL: Record<LevelId, number> = {
  backyard: 0, china_shop: 6000, gas_station: 28000, pinata_shop: 65000, museum: 110000, army_depot: 160000, aquarium: 220000, mayan_ruins: 250000, fireworks_factory: 290000, balloon_factory: 380000, great_wall: 430000, everything_store: 490000, amusement_park: 580000, oil_refinery: 680000, downtown: 900000,
  mars: Infinity, // act two is never bought, see openInvasion in shop.ts
};
/** Seconds to wreck a place in. The first two are for learning; after that he owns something faster than a pistol, and the clock knows. */
const CLOCK = 90, CLOCK_SHORT = 80, CLOCKS: Partial<Record<LevelId, number>> = { backyard: CLOCK, china_shop: CLOCK, everything_store: CLOCK /* the biggest: at 80 s only the dearest rockets got it all */ };
/** The one place that decides it, for the clock and for every text that mentions it. Null where nobody is counting: downtown, and anywhere in acts two and three. */
export const clockOf = (id: LevelId, act: Act = 1): number | null => (act !== 1 || id === 'downtown' || id === 'mars' ? null : CLOCKS[id] ?? CLOCK_SHORT);
/** Something to tell the player: a gun they can now afford, or a place that opened. */
export interface News { id: WeaponId | LevelId; type: 'weapon' | 'level'; act?: Act }

// ── Old saves only ──
// Up to v1.4 everything unlocked by itself at a career total. These lists say what a save had earned, so nobody loses a toy.
const STEPS: [number, ...string[]][] = [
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
let total = 0;
export const LADDER_V2: readonly (readonly [string, number])[] = STEPS.flatMap(([price, ...ids]) => ids.map((id) => [id, (total += price)] as const));
/** The first public build. */
export const LADDER_V1: readonly (readonly [string, number])[] = [
  ['rifle_22', 150], ['red_dot', 300], ['revolver_357', 450], ['laser_red', 650], ['stock_wood', 650], ['shotgun_pump', 900], ['china_shop', 1200], ['perk_akimbo', 1600], ['uzi', 2000], ['suppressor', 2500], ['mag_extended', 2500], ['flashlight', 2500], ['shotgun_db', 3200], ['fuzzy_dice', 3600], ['grip_vertical', 3600], ['scope_sniper', 3600], ['gas_station', 4200], ['lever_action', 5200], ['smg_mp5', 6500], ['holo', 7200], ['brake', 7200], ['bayonet', 7200], ['rubber_duck', 7200], ['perk_mount', 8500], ['mount_riser', 8500], ['rifle_ar', 10000], ['launcher_underbarrel', 11000], ['pinata_shop', 12000], ['acog', 12500], ['mag_drum', 12500], ['grip_angled', 12500], ['stock_tactical', 12500], ['hand_cannon', 15000], ['mount_y', 17000], ['laser_green', 17000], ['cup_holder', 17000], ['sniper_bolt', 20000], ['rifle_ak', 25000], ['bipod', 28000], ['duckbill', 28000], ['flag', 28000], ['army_depot', 32000], ['tommy_gun', 36000], ['shotgun_auto', 42000], ['mount_t', 46000], ['scope_huge', 46000], ['elephant_gun', 50000], ['lmg_belt', 57000], ['launcher_grenade', 68000], ['dragon_breath', 75000], ['stock_folding', 75000], ['fireworks_factory', 85000], ['bazooka', 100000], ['mag_double_drum', 115000], ['mag_belt_box', 115000], ['sniper_50', 130000], ['flamethrower', 155000], ['scope_thermal', 170000], ['everything_store', 190000], ['hmg_50', 220000], ['minigun', 260000], ['mount_hydra', 290000], ['mk19', 330000], ['recoilless', 400000], ['quad_rocket', 500000], ['gau8', 666000], ['davy_crockett', 1000000],
];

export const RANKS: [number, string][] = [
  [0, 'Tin Can Enthusiast'], [9600, 'Bottle Bully'], [45800, 'Bull In A China Shop'], [133300, 'Noise Complaint'], [259300, 'Licensed Menace'],
  [431300, 'Demolition Dad'], [607300, 'Warranty Voider'], [959300, 'Act Of God'], [1449300, 'BRRRRRT'], [1629300, 'THE GUN GAME'],
];
export const rankAt = (career: number) => { let i = 0; RANKS.forEach((r, k) => { if (career >= r[0]) i = k; }); return i; };
