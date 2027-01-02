import type { Effect, PlayRecord } from '../game/record.ts';
import { HUMAN } from '../game/turn.ts';
import type { Phase, Timing } from '../game/useShow.ts';

/** How long each thing takes to be seen in a theme, in ms. */
export type Times = {
  readonly moves: Record<Effect['type'], number>;
  readonly cardOut: number;
  /** Everybody else is left without cards. */
  readonly forceDiscard: number;
  /** Between one pair and the next in a contagion. */
  readonly stagger: number;
};

const longest = (times: number[]) => Math.max(0, ...times);

/** First what goes away, on the table as it was; then what arrives or changes, on the table as it is. */
export const timingWith =
  ({ moves, cardOut, forceDiscard, stagger }: Times): Timing =>
  ({ action, cards, effects, players }) => ({
    leave: longest([
      ...effects.filter((e) => e.type === 'destroy' || e.type === 'move').map((e) => moves[e.type]),
      ...(players[0] === HUMAN && cards.length > 0 ? [cardOut] : []),
    ]),
    arrive: longest([
      ...effects.filter((e) => e.type !== 'destroy').map((e) => moves[e.type] + e.step * stagger),
      ...(action === 'forceDiscard' ? [forceDiscard] : []),
    ]),
  });

/** What is happening to a module right now, if anything. What goes away does it before the rest. */
export function effectNow(motion: Motion | null, module: number): Effect | null {
  const effect = motion?.record.effects.find((e) => e.module === module);
  if (!motion || !effect) return null;
  const goes = effect.type === 'destroy' || effect.type === 'move';
  const now = motion.phase === 'leaving' ? goes : motion.phase === 'arriving' && effect.type !== 'destroy';
  return now ? effect : null;
}

/** A play being shown. */
export type Motion = { readonly record: PlayRecord; readonly phase: Phase };
