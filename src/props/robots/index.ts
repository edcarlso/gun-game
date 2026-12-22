import { BOSSES } from './bosses';
import { ROCKET, type RobotDef } from './core';
import { SMALL } from './small';

export const ROBOTS: RobotDef[] = [...BOSSES, ...SMALL, ROCKET];
