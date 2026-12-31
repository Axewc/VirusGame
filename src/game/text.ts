import type { Action, Card, Color, GameState, Module, ModuleStatus } from '../engine/types.ts';
import { locate } from '../engine/rules.ts';

/** What each color stands for. */
export const COLOR_NAME: Record<Color, string> = {
  blue: 'Nube',
  red: 'Procesador',
  green: 'Disco',
  yellow: 'Energía',
  wild: 'Comodín',
};

export const STATUS_NAME: Record<ModuleStatus, string> = {
  healthy: 'sano',
  infected: 'infectado',
  protected: 'protegido',
  immunized: 'inmune',
};

const OPERATIONS = {
  transplant: { name: 'Trasplante', hint: 'Intercambia un módulo entre dos jugadores.' },
  steal: { name: 'Robo', hint: 'Quédate con un módulo rival.' },
  contagion: { name: 'Contagio', hint: 'Pasa tu malware a módulos rivales sanos.' },
  forceDiscard: { name: 'Apagón', hint: 'Los rivales pierden su mano y un turno.' },
  swapSystems: { name: 'Migración', hint: 'Cambia tu sistema completo por el de un rival.' },
};

export function cardTitle(card: Card): { type: string; name: string } {
  switch (card.kind) {
    case 'module':
      return { type: 'Módulo', name: COLOR_NAME[card.color] };
    case 'malware':
      return { type: 'Malware', name: COLOR_NAME[card.color] };
    case 'defense':
      return { type: 'Defensa', name: COLOR_NAME[card.color] };
    case 'operation':
      return { type: 'Operación', name: OPERATIONS[card.operation].name };
  }
}

export function cardHint(card: Card): string {
  switch (card.kind) {
    case 'module':
      return 'Instálalo en tu sistema.';
    case 'malware':
      return 'Infecta, desprotege o destruye un módulo rival.';
    case 'defense':
      return 'Cura, protege o inmuniza un módulo tuyo.';
    case 'operation':
      return OPERATIONS[card.operation].hint;
  }
}

export const moduleLabel = (module: Module) => `${COLOR_NAME[module.color]}, ${STATUS_NAME[module.status]}`;

/** Tells the person at `viewer` what `action`, about to be taken in `state`, does. */
export function describe(action: Action, state: GameState, viewer: number): string {
  const mine = state.current === viewer;
  const say = (you: string, they: string) => (mine ? you : they);
  const status = (id: number) => locate(state, id)?.module.status;
  const name = (id: number) => {
    const found = locate(state, id);
    if (!found) return '';
    const color = COLOR_NAME[found.module.color];
    if (found.player === viewer) return `tu ${color}`;
    if (found.player === state.current) return `su ${color}`;
    return `${color} de ${state.players[found.player]!.name}`;
  };

  switch (action.type) {
    case 'install': {
      const card = state.players[state.current]!.hand.find((c) => c.id === action.card);
      return `${say('Instalaste', 'Instaló')} ${card ? cardTitle(card).name : ''}`;
    }
    case 'attack': {
      const verbs = {
        healthy: say('Infectaste', 'Infectó'),
        infected: say('Destruiste', 'Destruyó'),
        protected: say('Desprotegiste', 'Desprotegió'),
        immunized: '',
      };
      return `${verbs[status(action.module) ?? 'healthy']} ${name(action.module)}`;
    }
    case 'defend': {
      const verbs = {
        healthy: say('Protegiste', 'Protegió'),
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
      return `${say('Cambiaste', 'Cambió')} de sistema ${other}`;
    }
    case 'discard': {
      const count = action.cards.length;
      return `${say('Descartaste', 'Descartó')} ${count} ${count === 1 ? 'carta' : 'cartas'}`;
    }
    case 'pass':
      return say('Perdiste el turno', 'Perdió el turno');
  }
}
