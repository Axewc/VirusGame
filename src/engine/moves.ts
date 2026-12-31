import type { Action, Card, GameState, Transfer } from './types.ts';
import { contagionOptions, validate } from './rules.ts';

/** Every action the current player can take. Empty once the game is over. */
export function legalMoves(state: GameState): Action[] {
  const { hand } = state.players[state.current]!;
  const candidates: Action[] = [
    ...hand.flatMap((card) => candidatePlays(card, state)),
    ...subsets(hand.map((c) => c.id)).map((cards): Action => ({ type: 'discard', cards })),
    { type: 'pass' },
  ];
  return candidates.filter((action) => validate(action, state) === null);
}

/** Some may be illegal. */
function candidatePlays({ id: card, ...face }: Card, state: GameState): Action[] {
  const modules = state.players.flatMap((p) => p.system).map((m) => m.id);
  if (face.kind === 'module') return [{ type: 'install', card }];
  if (face.kind === 'malware') return modules.map((module) => ({ type: 'attack', card, module }));
  if (face.kind !== 'operation') return modules.map((module) => ({ type: 'defend', card, module }));
  switch (face.operation) {
    case 'transplant':
      return modules.flatMap((first, i) =>
        modules.slice(i + 1).map((second): Action => ({ type: 'transplant', card, first, second })),
      );
    case 'steal':
      return modules.map((module) => ({ type: 'steal', card, module }));
    case 'contagion':
      return transferSets(contagionOptions(state)).map((transfers) => ({ type: 'contagion', card, transfers }));
    case 'forceDiscard':
      return [{ type: 'forceDiscard', card }];
    case 'swapSystems':
      return state.players.map((_, player) => ({ type: 'swapSystems', card, player }));
  }
}

/** Every way to combine transfers so that no module is used twice. */
function transferSets(options: readonly Transfer[]): Transfer[][] {
  const source = options[0]?.from;
  if (source === undefined) return [[]];
  const others = options.filter((t) => t.from !== source);
  return [
    ...transferSets(others),
    ...options
      .filter((t) => t.from === source)
      .flatMap((choice) => transferSets(others.filter((t) => t.to !== choice.to)).map((rest) => [choice, ...rest])),
  ];
}

function subsets(ids: readonly number[]): number[][] {
  return ids.reduce<number[][]>((sets, id) => [...sets, ...sets.map((set) => [...set, id])], [[]]);
}
