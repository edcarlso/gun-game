import { CLAW } from './small-claw';
import type { RobotDef } from './core';
import { LASER } from './small-laser';
import { POD } from './small-pod';
import { ROLLER } from './small-roller';
import { SAW } from './small-saw';
import { SHIELD } from './small-shield';

/** The rank and file, one file each, all built from kit.ts. */
export const SMALL: RobotDef[] = [CLAW, LASER, SAW, ROLLER, SHIELD, POD];
