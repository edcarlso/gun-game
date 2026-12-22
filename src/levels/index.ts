import type { LevelDef } from '../core/types';
import { backyard } from './backyard';
import { chinaShop } from './chinaShop';
import { gasStation } from './gasStation';
import { pinataShop } from './pinataShop';
import { armyDepot } from './armyDepot';
import { fireworksFactory } from './fireworksFactory';
import { everythingStore } from './everythingStore';
import { museum } from './museum';
import { aquarium } from './aquarium';
import { balloonFactory } from './balloonFactory';
import { oilRefinery } from './oilRefinery';

/** In LEVEL_IDS order. */
export const LEVELS: LevelDef[] = [backyard, chinaShop, gasStation, pinataShop, museum, armyDepot, aquarium, fireworksFactory, balloonFactory, everythingStore, oilRefinery];
