import { WEAPON_IDS } from '../../core/catalog';
import type { PartDef } from '../../core/types';
import { davy_crockett } from './davy';
import { davy_junior } from './junior';
import { HEAVIES } from './heavies';
import { LAUNCHERS } from './launchers';
import { PISTOLS } from './pistols';
import { RIFLES } from './rifles';
import { ROTARY } from './rotary';
import { SHOTGUNS } from './shotguns';
import { SMGS } from './smgs';
import { SNIPERS } from './snipers';

const order = WEAPON_IDS as readonly string[];
/** Every weapon, in career order. */
export const WEAPONS: PartDef[] = [...PISTOLS, ...SMGS, ...RIFLES, ...SNIPERS, ...SHOTGUNS, ...LAUNCHERS, ...HEAVIES, ...ROTARY, davy_junior, davy_crockett].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
