import type { PartDef } from '../../core/types';
import { AMMO } from './ammo';
import { BLING } from './bling';
import { GRIPS, MAGS, STOCKS } from './furniture';
import { LIGHTS } from './lights';
import { MOUNTS } from './mounts';
import { MUZZLES } from './muzzles';
import { OPTICS } from './optics';
import { PATRIOT } from './patriot';

/** One PartDef per ATTACHMENT_IDS entry. */
export const ATTACHMENTS: PartDef[] = [...OPTICS, ...LIGHTS, ...MUZZLES, ...GRIPS, ...MAGS, ...STOCKS, ...AMMO, ...MOUNTS, ...BLING, ...PATRIOT];
