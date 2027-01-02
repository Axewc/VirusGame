import type { Card, Operation, Player } from '../engine/types.ts';
import type { Skin } from '../game/skins.ts';
import type { Target } from '../game/targeting.ts';
import { cardTitle } from '../game/text.ts';
import { HUMAN, sentence } from '../game/turn.ts';
import type { Step } from './table.ts';

export type Situation = {
  readonly step: Step;
  readonly players: readonly Player[];
  readonly notes: readonly string[];
  readonly current: number;
  readonly selectedCard: Card | undefined;
  readonly picking: { readonly picked: readonly Target[] };
  readonly proposal: string;
  readonly reason: string;
  /** Goes instead of what the card does: about what is being pointed at. */
  readonly aside: string;
  /** The play being shown, if any. */
  readonly told: string;
  readonly record: { readonly players: readonly number[]; readonly action: string } | null;
};

/** The play just before this turn. */
function previousPlay({ players, notes, current }: Situation): string {
  return sentence((current + players.length - 1) % players.length, { players }, notes);
}

/** The words of a theme's sign. What a card does has to fit in one line: the rules have the whole sentences. */
export type SignWords = {
  readonly effects: Record<'module' | 'malware' | 'defense' | Operation, string>;
  readonly choose: Record<'theirs' | 'mine' | 'any' | 'infected' | 'rival' | 'other' | 'receiver' | 'nextInfected', string>;
  readonly over: string;
};

function choice(card: Card, { choose }: SignWords): string {
  if (card.kind === 'malware') return choose.theirs;
  if (card.kind === 'defense') return choose.mine;
  if (card.kind !== 'operation') return choose.any;
  switch (card.operation) {
    case 'steal':
      return choose.theirs;
    case 'swapSystems':
      return choose.rival;
    case 'contagion':
      return choose.infected;
    default:
      return choose.any;
  }
}

/** The two lines on the sign: whose turn it is and the last play, or what to choose. */
export function promptWith(words: SignWords, situation: Situation, skin: Skin): { title: string; detail: string } {
  const { step, players, current, selectedCard, aside } = situation;
  const effect = selectedCard ? words.effects[selectedCard.kind === 'operation' ? selectedCard.operation : selectedCard.kind] : '';
  switch (step) {
    case 'over':
      // The turn does not go on after the last play, and it may have completed somebody else's line.
      return { title: words.over, detail: sentence(current, situation, situation.notes) };
    case 'waiting': {
      const { record, told } = situation;
      if (record?.action === 'pass') return { title: 'Sin cartas', detail: told };
      if (current !== HUMAN) return { title: `Turno de ${players[current]!.name}`, detail: told || previousPlay(situation) };
      if (record) return { title: 'Tu jugada', detail: told };
      // With other people, their turn may have gone by already, and is about to be seen.
      return { title: players[HUMAN]!.hand.length > 0 ? 'Tu turno' : 'Te quedaste sin cartas', detail: '' };
    }
    case 'idle':
      return { title: 'Tu turno', detail: previousPlay(situation) };
    case 'discard':
      return { title: 'Descartar', detail: 'Toca de una a tres cartas' };
    case 'stuck':
      return { title: 'Ahora no sirve', detail: situation.reason };
    case 'ready':
      return { title: cardTitle(selectedCard!, skin).name, detail: aside || situation.proposal };
    case 'second':
      if (selectedCard?.kind === 'operation' && selectedCard.operation === 'contagion') {
        const half = situation.picking.picked.length % 2 === 1;
        return { title: half ? words.choose.receiver : words.choose.nextInfected, detail: aside || effect };
      }
      return { title: words.choose.other, detail: aside || effect };
    case 'target':
      return { title: choice(selectedCard!, words), detail: aside || effect };
  }
}
