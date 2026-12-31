import type { Action, Card, Color, GameState, Module, Operation, Transfer } from './types.ts';

/** Why an action is not allowed. */
export type Violation =
  | 'gameOver'
  | 'cardNotInHand'
  | 'wrongCardKind'
  | 'moduleNotFound'
  | 'wrongOwner'
  | 'colorMismatch'
  | 'duplicateColor'
  | 'moduleImmunized'
  | 'invalidTransfer'
  | 'incompleteContagion'
  | 'invalidPlayer'
  | 'invalidDiscard'
  | 'handNotEmpty';

export const MODULES_TO_WIN = 4;

export const matches = (a: Color, b: Color) => a === b || a === 'wild' || b === 'wild';

export const healthyCount = (system: readonly Module[]) => system.filter((m) => m.status !== 'infected').length;

export type Location = { player: number; slot: number; module: Module };

export function locate(state: Pick<GameState, 'players'>, id: number): Location | null {
  for (const [player, { system }] of state.players.entries()) {
    const slot = system.findIndex((m) => m.id === id);
    if (slot >= 0) return { player, slot, module: system[slot]! };
  }
  return null;
}

/** The winning player, or null. If a move completes two systems, the player who moved wins. */
export function findWinner(state: GameState): number | null {
  const count = state.players.length;
  for (let offset = 0; offset < count; offset++) {
    const player = (state.current + offset) % count;
    // A system never repeats a color, so counting is enough.
    if (healthyCount(state.players[player]!.system) >= MODULES_TO_WIN) return player;
  }
  return null;
}

/** Why the current player cannot take `action`, or null if they can. */
export function validate(action: Action, state: GameState): Violation | null {
  if (state.winner !== null) return 'gameOver';
  const me = state.players[state.current]!;

  if (action.type === 'pass') return me.hand.length === 0 ? null : 'handNotEmpty';

  if (action.type === 'discard') {
    const { cards } = action;
    if (cards.length < 1 || cards.length > 3 || new Set(cards).size !== cards.length) return 'invalidDiscard';
    return cards.every((id) => me.hand.some((c) => c.id === id)) ? null : 'cardNotInHand';
  }

  const card = me.hand.find((c) => c.id === action.card);
  if (!card) return 'cardNotInHand';
  const isOperation = (operation: Operation) => card.kind === 'operation' && card.operation === operation;

  switch (action.type) {
    case 'install':
      if (card.kind !== 'module') return 'wrongCardKind';
      return hasColor(me.system, card.color) ? 'duplicateColor' : null;

    case 'attack':
    case 'defend': {
      if (card.kind !== (action.type === 'attack' ? 'malware' : 'defense')) return 'wrongCardKind';
      const target = locate(state, action.module);
      if (!target) return 'moduleNotFound';
      if ((target.player === state.current) !== (action.type === 'defend')) return 'wrongOwner';
      if (target.module.status === 'immunized') return 'moduleImmunized';
      return matches(card.color, target.module.color) ? null : 'colorMismatch';
    }

    case 'transplant': {
      if (!isOperation('transplant')) return 'wrongCardKind';
      const first = locate(state, action.first);
      const second = locate(state, action.second);
      if (!first || !second) return 'moduleNotFound';
      if (first.player === second.player) return 'wrongOwner';
      if (first.module.status === 'immunized' || second.module.status === 'immunized') return 'moduleImmunized';
      const repeats =
        hasColor(state.players[first.player]!.system, second.module.color, first.module.id) ||
        hasColor(state.players[second.player]!.system, first.module.color, second.module.id);
      return repeats ? 'duplicateColor' : null;
    }

    case 'steal': {
      if (!isOperation('steal')) return 'wrongCardKind';
      const target = locate(state, action.module);
      if (!target) return 'moduleNotFound';
      if (target.player === state.current) return 'wrongOwner';
      if (target.module.status === 'immunized') return 'moduleImmunized';
      return hasColor(me.system, target.module.color) ? 'duplicateColor' : null;
    }

    case 'contagion':
      return isOperation('contagion') ? validateContagion(action.transfers, state) : 'wrongCardKind';

    case 'forceDiscard':
      return isOperation('forceDiscard') ? null : 'wrongCardKind';

    case 'swapSystems':
      if (!isOperation('swapSystems')) return 'wrongCardKind';
      return action.player !== state.current && state.players[action.player] ? null : 'invalidPlayer';
  }
}

function hasColor(system: readonly Module[], color: Color, ignoredId?: number): boolean {
  return system.some((m) => m.color === color && m.id !== ignoredId);
}

/** The color of the malware infecting a module, or null. */
function malwareColor(module: Module): Color | null {
  const card: Card | undefined = module.status === 'infected' ? module.attached[0] : undefined;
  return card?.kind === 'malware' ? card.color : null;
}

/** Every single transfer the current player could make with contagion. */
export function contagionOptions(state: GameState): Transfer[] {
  const targets = state.players
    .filter((_, player) => player !== state.current)
    .flatMap((p) => p.system)
    .filter((m) => m.status === 'healthy');
  return state.players[state.current]!.system.flatMap((source) => {
    const color = malwareColor(source);
    if (!color) return [];
    return targets.filter((t) => matches(color, t.color)).map((t) => ({ from: source.id, to: t.id }));
  });
}

function validateContagion(transfers: readonly Transfer[], state: GameState): Violation | null {
  const used = new Set(transfers.flatMap((t) => [t.from, t.to]));
  if (used.size !== transfers.length * 2) return 'invalidTransfer';

  for (const { from, to } of transfers) {
    const source = locate(state, from);
    const target = locate(state, to);
    if (!source || !target) return 'moduleNotFound';
    if (source.player !== state.current || target.player === state.current) return 'wrongOwner';
    const color = malwareColor(source.module);
    if (!color || target.module.status !== 'healthy') return 'invalidTransfer';
    if (!matches(color, target.module.color)) return 'colorMismatch';
  }

  const canMoveMore = contagionOptions(state).some((t) => !used.has(t.from) && !used.has(t.to));
  return transfers.length === 0 || canMoveMore ? 'incompleteContagion' : null;
}
