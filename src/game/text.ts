import type { Action, Card, GameState, Module } from '../engine/types.ts';
import { locate } from '../engine/rules.ts';
import type { Skin } from './skins.ts';

export function cardTitle(card: Card, skin: Skin): { type: string; name: string } {
  const name = card.kind === 'operation' ? skin.operations[card.operation].name : skin.colors[card.color];
  return { type: skin.kinds[card.kind], name };
}

export const cardHint = (card: Card, skin: Skin): string =>
  card.kind === 'operation' ? skin.operations[card.operation].hint : skin.hints[card.kind];

export const moduleLabel = (module: Module, skin: Skin) =>
  `${skin.colors[module.color]}, ${skin.status[module.status]}`;

/** Tells the person at `viewer` what `action`, about to be taken in `state`, does. */
export function describe(action: Action, state: GameState, viewer: number, skin: Skin): string {
  const mine = state.current === viewer;
  const say = (you: string, they: string) => (mine ? you : they);
  const status = (id: number) => locate(state, id)?.module.status;
  const name = (id: number) => {
    const found = locate(state, id);
    if (!found) return '';
    const color = skin.colors[found.module.color];
    if (found.player === viewer) return `tu ${color}`;
    if (found.player === state.current) return `su ${color}`;
    return `${color} de ${state.players[found.player]!.name}`;
  };

  switch (action.type) {
    case 'install': {
      const card = state.players[state.current]!.hand.find((c) => c.id === action.card);
      return `${say(...skin.verbs.install)} ${card ? cardTitle(card, skin).name : ''}`;
    }
    case 'attack': {
      const verbs = {
        healthy: say('Infectaste', 'Infectó'),
        infected: say('Destruiste', 'Destruyó'),
        protected: say(...skin.verbs.unprotect),
        immunized: '',
      };
      return `${verbs[status(action.module) ?? 'healthy']} ${name(action.module)}`;
    }
    case 'defend': {
      const verbs = {
        healthy: say(...skin.verbs.protect),
        infected: say('Curaste', 'Curó'),
        protected: say('Inmunizaste', 'Inmunizó'),
        immunized: '',
      };
      return `${verbs[status(action.module) ?? 'healthy']} ${name(action.module)}`;
    }
    case 'transplant':
      return `${say('Cambiaste', 'Cambió')} ${name(action.first)} por ${name(action.second)}`;
    case 'steal':
      return `${say('Robaste', 'Robó')} ${name(action.module)}`;
    case 'contagion':
      return `${say('Contagiaste', 'Contagió')} ${action.transfers.map((t) => name(t.to)).join(' y ')}`;
    case 'forceDiscard':
      return say('Dejaste a todos sin cartas', 'Dejó a todos sin cartas');
    case 'swapSystems': {
      const other = action.player === viewer ? 'contigo' : `con ${state.players[action.player]!.name}`;
      return `${say('Cambiaste', 'Cambió')} de ${skin.id === 'body' ? 'cuerpo' : 'sistema'} ${other}`;
    }
    case 'discard': {
      const count = action.cards.length;
      return `${say('Descartaste', 'Descartó')} ${count} ${count === 1 ? 'carta' : 'cartas'}`;
    }
    case 'pass':
      return say('Perdiste el turno', 'Perdió el turno');
  }
}
