import type { Effect } from '../../game/record.ts';
import type { ThemeSound } from '../../sound/cues.ts';
import { timingWith } from '../timing.ts';

/** How long each thing takes to be seen, in ms. */
export const MOVES: Record<Effect['type'], number> = {
  install: 240,
  infect: 300,
  cure: 260,
  protect: 200,
  immunize: 200,
  unprotect: 200,
  destroy: 380,
  move: 210,
};
export const CARD_OUT = 200;
export const BLACKOUT = 400;
/** The train running along the line that won. */
export const LAST_RUN = 1600;
/** All but the time between pairs. */
export const SOUND = {
  effects: { infect: 'shutter', cure: 'shutter', protect: 'bar', immunize: 'bar', unprotect: 'bar', destroy: 'drop' },
  turn: 'turn',
  // The long one goes with a train that runs.
  end: { sound: 'train', at: 0 },
  stillEnd: 'turn',
} as const satisfies Omit<ThemeSound, 'stagger'>;
/** Between one pair and the next in a contagion. */
export const STAGGER = 120;

export const timingOf = timingWith({ moves: MOVES, cardOut: CARD_OUT, forceDiscard: BLACKOUT, stagger: STAGGER });
