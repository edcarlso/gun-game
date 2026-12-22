import type { LevelDef } from '../core/types';
import { backyard } from './backyard';
import { chinaShop } from './chinaShop';
import { gasStation } from './gasStation';
import { pinataShop } from './pinataShop';
import { armyDepot } from './armyDepot';
import { fireworksFactory } from './fireworksFactory';
import { everythingStore } from './everythingStore';

/** In LEVEL_IDS order. */
export const LEVELS: LevelDef[] = [backyard, chinaShop, gasStation, pinataShop, armyDepot, fireworksFactory, everythingStore];
