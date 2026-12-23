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
import { downtown } from './downtown';
import { mars } from './mars';
import { mayanRuins } from './mayanRuins';
import { greatWall } from './greatWall';
import { amusementPark } from './amusementPark';

/** In LEVEL_IDS order. */
export const LEVELS: LevelDef[] = [backyard, chinaShop, gasStation, pinataShop, museum, armyDepot, aquarium, mayanRuins, fireworksFactory, balloonFactory, greatWall, everythingStore, amusementPark, oilRefinery, downtown, mars];
