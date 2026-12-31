import type { Effect } from '../../game/record.ts';
import type { ThemeSound } from '../../sound/cues.ts';
import { timingWith } from '../timing.ts';

/** How long each thing takes to be seen, in ms. */
export const MOVES: Record<Effect['type'], number> = {
  install: 200,
  infect: 300,
  cure: 260,
  protect: 180,
  immunize: 180,
  unprotect: 260,
  destroy: 380,
  move: 210,
};
export const CARD_OUT = 200;
/** The tag of the sign turning to "Cerrado". */
export const FLIP = 400;
/** The last stamp: it hangs, and falls. */
export const STAMPED = 700;
/** One bug after another. */
export const STAGGER = 300;

export const timingOf = timingWith({ moves: MOVES, cardOut: CARD_OUT, forceDiscard: FLIP, stagger: STAGGER });

export const SOUND: ThemeSound = {
  effects: { infect: 'legs', cure: 'stamp', protect: 'stamp', immunize: 'stamp', unprotect: 'rip', destroy: 'rip' },
  forceDiscard: 'bell',
  turn: 'bell',
  // As the stamp lands.
  end: { sound: 'thud', at: STAMPED - 20 },
  stillEnd: 'thud',
  stagger: STAGGER,
};
