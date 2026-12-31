import type { Card, Operation, Player } from '../../engine/types.ts';
import type { Skin } from '../../game/skins.ts';
import { cardTitle } from '../../game/text.ts';
import { HUMAN, sentence } from '../../game/turn.ts';
import type { Step } from '../table.ts';

type Situation = {
  readonly step: Step;
  readonly players: readonly Player[];
  readonly notes: readonly string[];
  readonly current: number;
  readonly selectedCard: Card | undefined;
  readonly picking: { readonly picked: readonly unknown[] };
  readonly proposal: string;
  readonly reason: string;
  /** The play being shown, if any. */
  readonly told: string;
  readonly record: { readonly players: readonly number[]; readonly action: string } | null;
};

/** The play just before this turn. */
function previousPlay({ players, notes, current }: Situation): string {
  return sentence((current + players.length - 1) % players.length, { players }, notes);
}

/** What a card does, short enough for one line of the sign. The rules have the whole sentences. */
const EFFECTS: Record<'module' | 'malware' | 'defense' | Operation, string> = {
  module: 'Instálalo en tu sistema',
  malware: 'Infecta, desprotege o destruye',
  defense: 'Cura, protege o inmuniza',
  transplant: 'Cambia dos módulos de dueño',
  steal: 'Quédate con un módulo rival',
  contagion: 'Pasa tu malware a módulos sanos',
  forceDiscard: 'Los rivales pierden mano y turno',
  swapSystems: 'Cambian sus sistemas completos',
};

function choice(card: Card): string {
  if (card.kind === 'malware') return 'Elige un módulo rival';
  if (card.kind === 'defense') return 'Elige un módulo tuyo';
  if (card.kind === 'operation' && card.operation === 'steal') return 'Elige un módulo rival';
  if (card.kind === 'operation' && card.operation === 'swapSystems') return 'Elige un rival';
  if (card.kind === 'operation' && card.operation === 'contagion') return 'Elige un módulo infectado';
  return 'Elige un módulo';
}

/** The two lines on the train's sign: whose turn it is and the last play, or what to choose. */
export function promptOf(situation: Situation, skin: Skin): { title: string; detail: string } {
  const { step, players, current, selectedCard } = situation;
  const effect = selectedCard ? EFFECTS[selectedCard.kind === 'operation' ? selectedCard.operation : selectedCard.kind] : '';
  switch (step) {
    case 'over':
      // The turn does not go on after the last play, and it may have completed somebody else's line.
      return { title: 'Línea completa', detail: sentence(current, situation, situation.notes) };
    case 'waiting': {
      const { record, told } = situation;
      if (record?.action === 'pass') return { title: 'Sin cartas', detail: told };
      if (current !== HUMAN) return { title: `Turno de ${players[current]!.name}`, detail: told || previousPlay(situation) };
      return record ? { title: 'Tu jugada', detail: told } : { title: 'Te quedaste sin cartas', detail: '' };
    }
    case 'idle':
      return { title: 'Tu turno', detail: previousPlay(situation) };
    case 'discard':
      return { title: 'Descartar', detail: 'Toca de una a tres cartas' };
    case 'stuck':
      return { title: 'Ahora no sirve', detail: situation.reason };
    case 'ready':
      return { title: cardTitle(selectedCard!, skin).name, detail: situation.proposal };
    case 'second':
      if (selectedCard?.kind === 'operation' && selectedCard.operation === 'contagion') {
        const half = situation.picking.picked.length % 2 === 1;
        return { title: half ? 'Elige a quién pasarlo' : 'Elige otro infectado', detail: effect };
      }
      return { title: 'Elige el otro módulo', detail: effect };
    case 'target':
      return { title: choice(selectedCard!), detail: effect };
  }
}
