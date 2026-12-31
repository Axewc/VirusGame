import type { Effect, PlayRecord } from '../../game/record.ts';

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
/** Between one pair and the next in a contagion. */
export const STAGGER = 120;

const longest = (times: number[]) => Math.max(0, ...times);

/** First what goes away, on the table as it was; then what arrives or changes, on the table as it is. */
export function timingOf({ action, cards, effects, players }: PlayRecord): { leave: number; arrive: number } {
  const mine = players[0] === 0;
  return {
    leave: longest([
      ...effects.filter((e) => e.type === 'destroy' || e.type === 'move').map((e) => MOVES[e.type]),
      ...(mine && cards.length > 0 ? [CARD_OUT] : []),
    ]),
    arrive: longest([
      ...effects.filter((e) => e.type !== 'destroy').map((e) => MOVES[e.type] + e.step * STAGGER),
      ...(action === 'forceDiscard' ? [BLACKOUT] : []),
    ]),
  };
}
