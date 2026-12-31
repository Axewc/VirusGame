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

/** Narrows the legal plays of one card down by the targets picked so far, in order. */
export function narrow(plays: readonly Action[], picked: readonly Target[]): Targeting {
  const matching = plays.filter((play) => fits(play, picked));
  const left = (targets: readonly Target[]) => targets.filter((target) => !picked.includes(target));
  // The same contagion can come with its pairs in another order.
  if (matching.length > 0 && new Set(matching.map(keyOf)).size === 1) {
    return { action: matching[0]!, options: new Set(left(targetsOf(matching[0]!))) };
  }
  return { action: null, options: new Set(matching.flatMap((play) => left(nextOf(play, picked)))) };
}

type Pair = readonly [from: Target, to: Target];
const pairsOf = (play: Action & { type: 'contagion' }): Pair[] =>
  play.transfers.map((t): Pair => [`module:${t.from}`, `module:${t.to}`]);

const keyOf = (play: Action) =>
  play.type === 'contagion' ? pairsOf(play).map(String).sort().join(' ') : JSON.stringify(play);

/** In a contagion what is picked goes in pairs: who gives the malware, and who gets it. */
function fits(play: Action, picked: readonly Target[]): boolean {
  if (play.type !== 'contagion') return picked.every((target) => targetsOf(play).includes(target));
  const pairs = pairsOf(play);
  return picked.every((target, i) => {
    const partner = picked[i % 2 === 0 ? i + 1 : i - 1];
    return pairs.some((pair) => pair.includes(target) && (!partner || (pair.includes(partner) && partner !== target)));
  });
}

function nextOf(play: Action, picked: readonly Target[]): readonly Target[] {
  if (play.type !== 'contagion') return targetsOf(play);
  const pairs = pairsOf(play);
  if (picked.length % 2 === 0) return pairs.map(([from]) => from);
  return pairs.find((pair) => pair.includes(picked.at(-1)!)) ?? [];
}
