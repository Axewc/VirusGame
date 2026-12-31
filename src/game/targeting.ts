import type { Action } from '../engine/types.ts';

/** Something on the table a person can tap: a module, or a whole player. */
export type Target = `module:${number}` | `player:${number}`;

/** What a play needs you to point at. */
export function targetsOf(action: Action): Target[] {
  switch (action.type) {
    case 'attack':
    case 'defend':
    case 'steal':
      return [`module:${action.module}`];
    case 'transplant':
      return [`module:${action.first}`, `module:${action.second}`];
    case 'contagion':
      return action.transfers.flatMap((t): Target[] => [`module:${t.from}`, `module:${t.to}`]);
    case 'swapSystems':
      return [`player:${action.player}`];
    default:
      return [];
  }
}

export type Targeting = {
  /** The play, once what has been picked leaves no doubt. */
  readonly action: Action | null;
  /** What can be tapped next. */
  readonly options: ReadonlySet<Target>;
};

/** Narrows the legal plays of one card down by the targets picked so far. */
export function narrow(plays: readonly Action[], picked: readonly Target[]): Targeting {
  const matching = plays.filter((play) => picked.every((target) => targetsOf(play).includes(target)));
  const options = new Set(matching.flatMap(targetsOf).filter((target) => !picked.includes(target)));
  // Plays left with nothing to tell them apart use the same modules, so any of them will do.
  const decided = matching.length === 1 || (matching.length > 1 && options.size === 0);
  return { action: decided ? matching[0]! : null, options };
}
