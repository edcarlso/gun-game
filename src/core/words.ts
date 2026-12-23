/** Who is in the way, by act. Every sentence that has to name them gets it here, so nobody ever scraps a mushroom. */
import type { Act } from './catalog';

export interface Words {
  /** Name of the act, and what it says under it. */ act: string; tag: string; /** What playing for keeps is called here, and the top of the level list. */ mode: string; pick: string;
  /** "Robots scrapped: 14". */ foes: string; killed: string;
  /** Under the level name at the start, playing for keeps and playing for fun. */ hello: string; helloFree: string;
  /** Going on from a checkpoint. */ again: string;
  /** You lost. */ dead: string; deadSub: string;
  /** You won: a title, and what is left of them. */ won: string; wonSub: string;
  /** Pause menu, under the level name. */ paused: string; count: string;
  /** Results, by stars. */ grades: readonly [string, string, string, string]; /** Results: died; and the last place of the act won. */ lost: string; left: string;
  /** Level card: beaten, open, never tried. */ taken: string; fresh: string; blurb: string;
  /** A place of this act has opened. */ news: string;
  /** Sounds: the peace ends, a wave starts, it is over for you. */ alarm: 'invasion_siren' | 'fun_roar'; wave: 'airhorn' | 'fun_talk';
}
const ROBOTS: Words = {
  act: 'ACT TWO', tag: 'THEY CAME BACK', mode: 'Invasion', pick: 'PICK A PLACE TO TAKE BACK', foes: 'robots', killed: 'Robots scrapped', hello: 'They are back. Every wave of them.', helloFree: 'They are back. You cannot die.', again: 'Checkpoint. He is still here.',
  dead: 'YOU GOT SCRAPPED', deadSub: 'The money is still yours.', won: 'INVASION CANCELLED', wonSub: 'Every last robot.', paused: 'is full of robots holding very still.', count: 'Count the robots',
  grades: ['MOSTLY OUTNUMBERED', 'WELL RUSTED', 'SPARE PARTS EVERYWHERE', 'ROBOT PROBLEM SOLVED'], lost: 'YOU GOT SCRAPPED', left: 'THEY WANT TO GO HOME', taken: 'Taken back', fresh: 'Occupied', blurb: 'Same place. New tenants.', news: 'Under new management', alarm: 'invasion_siren', wave: 'airhorn',
};
const FUNGUS: Words = {
  act: 'ACT THREE', tag: 'IT GROWS ON YOU', mode: 'Outbreak', pick: 'PICK A PLACE TO WEED', foes: 'fungus', killed: 'Fungus put down', hello: 'It followed you home. Go for the caps.', helloFree: 'It followed you home. You cannot die.', again: 'Checkpoint. It has not moved. It cannot.',
  dead: 'YOU GOT COMPOSTED', deadSub: 'The money is still yours. The boots are not.', won: 'WEEDED', wonSub: 'Every last spore.', paused: 'is full of mushrooms holding very still.', count: 'Count the mushrooms',
  grades: ['MOSTLY MULCH', 'LIGHTLY SAUTEED', 'CREAM OF EVERYTHING', 'NOT SO FUN GUY NOW'], lost: 'YOU GOT COMPOSTED', left: 'ROOT AND BRANCH', taken: 'Weeded', fresh: 'Overgrown', blurb: 'Same place. It has been watered.', news: 'Something is growing', alarm: 'fun_roar', wave: 'fun_talk',
};
/** Act one gets the robots' words: downtown is full of them by the end. */
export const words = (act: Act | undefined): Words => (act === 3 ? FUNGUS : ROBOTS);
