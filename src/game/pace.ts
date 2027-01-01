import { hits, type PlayRecord } from './record.ts';

/** The person always sits first. Same as in turn.ts, which needs `record.ts` too. */
const HUMAN = 0;

/** What each rival waits before playing, in seconds. The person chooses it. */
export const PAUSE = { min: 0, max: 3, step: 0.25, initial: 1.25 } as const;

/** A saved pause, or the usual one if it makes no sense. */
export function pauseFrom(saved: string | null): number {
  const seconds = saved ? Number(saved) : NaN;
  if (!(seconds >= PAUSE.min && seconds <= PAUSE.max)) return PAUSE.initial;
  return Math.round(seconds / PAUSE.step) * PAUSE.step;
}

/** How many times faster everything goes while the person hurries their rivals. */
export const HURRY = 3;

/** The steps of a play, in ms: its card is seen, things go away, things arrive, and a moment to take it in. */
export type Pace = { readonly show: number; readonly leave: number; readonly arrive: number; readonly read: number };

type Options = { readonly rivals: number; readonly reducedMotion: boolean };

/** What is done to the person takes longer, and what is not goes by fast. The pause between turns is apart. */
export function paceOf(record: PlayRecord, moves: { leave: number; arrive: number }, { rivals, reducedMotion }: Options): Pace {
  const { leave, arrive } = reducedMotion ? { leave: 0, arrive: 0 } : moves;
  const steps = (show: number, read: number) => ({ show, leave, arrive, read });
  const own = record.players[0] === HUMAN;
  // A lost turn has nothing to see, only to read.
  if (record.action === 'pass') return steps(0, record.players.includes(HUMAN) ? 1100 : 600);
  if (own) return steps(0, reducedMotion ? 400 : 100);
  const many = rivals >= 3;
  if (hits(record, HUMAN)) return reducedMotion ? steps(1000, 500) : steps(many ? 640 : 760, many ? 120 : 200);
  if (reducedMotion) return steps(650, 250);
  if (record.action === 'discard') return steps(many ? 280 : 340, 40);
  return steps(many ? 340 : 520, many ? 40 : 80);
}
