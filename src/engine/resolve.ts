import type { Action, Card, GameState, Module, ModuleStatus, Player } from './types.ts';
import { locate, validate, type Violation } from './rules.ts';

export class IllegalMove extends Error {
  readonly violation: Violation;

  constructor(violation: Violation) {
    super(`Illegal move: ${violation}`);
    this.violation = violation;
  }
}

/** Applies an action's effect without ending the turn (see `play`). Throws `IllegalMove`. */
export function resolve(action: Action, state: GameState): GameState {
  const violation = validate(action, state);
  if (violation) throw new IllegalMove(violation);

  const players: Player[] = [...state.players];
  const discarded: Card[] = [];
  const me = state.current;

  /** Validation guarantees that the card is in hand. */
  const take = (id: number): Card => {
    const { hand } = players[me]!;
    players[me] = { ...players[me]!, hand: hand.filter((c) => c.id !== id) };
    return hand.find((c) => c.id === id)!;
  };
  const at = (id: number) => locate({ ...state, players }, id)!;
  const setSystem = (player: number, system: readonly Module[]) => {
    players[player] = { ...players[player]!, system };
  };
  const replace = (id: number, replacement: Module | null) => {
    const { player } = at(id);
    setSystem(player, players[player]!.system.flatMap((m) => (m.id !== id ? [m] : replacement ? [replacement] : [])));
  };
  const setStatus = (module: Module, status: ModuleStatus, attached: readonly Card[] = []) =>
    replace(module.id, { ...module, status, attached });

  switch (action.type) {
    case 'install': {
      const card = take(action.card);
      if (card.kind === 'module') {
        const module: Module = { id: card.id, color: card.color, status: 'healthy', attached: [] };
        setSystem(me, [...players[me]!.system, module]);
      }
      break;
    }

    case 'attack': {
      const malware = take(action.card);
      const { module } = at(action.module);
      if (module.status === 'healthy') {
        setStatus(module, 'infected', [malware]);
      } else if (module.status === 'protected') {
        setStatus(module, 'healthy');
        discarded.push(malware, ...module.attached);
      } else {
        replace(module.id, null);
        discarded.push(malware, moduleCard(module), ...module.attached);
      }
      break;
    }

    case 'defend': {
      const defense = take(action.card);
      const { module } = at(action.module);
      if (module.status === 'healthy') {
        setStatus(module, 'protected', [defense]);
      } else if (module.status === 'protected') {
        setStatus(module, 'immunized', [...module.attached, defense]);
      } else {
        setStatus(module, 'healthy');
        discarded.push(defense, ...module.attached);
      }
      break;
    }

    case 'transplant': {
      discarded.push(take(action.card));
      const first = at(action.first);
      const second = at(action.second);
      const swapIn = (player: number, slot: number, module: Module) =>
        setSystem(player, players[player]!.system.map((m, i) => (i === slot ? module : m)));
      swapIn(first.player, first.slot, second.module);
      swapIn(second.player, second.slot, first.module);
      break;
    }

    case 'steal': {
      discarded.push(take(action.card));
      const { module } = at(action.module);
      replace(module.id, null);
      setSystem(me, [...players[me]!.system, module]);
      break;
    }

    case 'contagion':
      discarded.push(take(action.card));
      for (const { from, to } of action.transfers) {
        const source = at(from).module;
        setStatus(source, 'healthy');
        setStatus(at(to).module, 'infected', source.attached);
      }
      break;

    case 'forceDiscard':
      discarded.push(take(action.card));
      for (const [index, player] of players.entries()) {
        if (index === me) continue;
        discarded.push(...player.hand);
        players[index] = { ...player, hand: [] };
      }
      break;

    case 'swapSystems': {
      discarded.push(take(action.card));
      const mine = players[me]!.system;
      setSystem(me, players[action.player]!.system);
      setSystem(action.player, mine);
      break;
    }

    case 'discard':
      discarded.push(...action.cards.map(take));
      break;

    case 'pass':
      break;
  }
  return { ...state, players, discardPile: [...state.discardPile, ...discarded] };
}

export const moduleCard = (module: Module): Card => ({ id: module.id, kind: 'module', color: module.color });
