import { standardDeck } from '../engine/deck.ts';
import type { Card, Color, Operation } from '../engine/types.ts';
import { HUMAN, tossedOf, type Session } from './turn.ts';

/** All the copies of one card. */
export type CensusRow = {
  readonly card: Card;
  /** How many there are in a game. */
  readonly total: number;
  /** How many the person has not seen since the last shuffle. */
  readonly left: number;
};

export type Census = {
  readonly rows: readonly CensusRow[];
  /** Where the unseen ones are. Nobody knows which are where. */
  readonly deck: number;
  readonly hands: number;
  /** Thrown away by rivals without showing them. */
  readonly tossed: number;
};

const keyOf = (card: Card): `${string} ${Color | Operation}` =>
  `${card.kind} ${card.kind === 'operation' ? card.operation : card.color}`;

/**
 * What can still come out, counted as a person at the table could: all the cards there are, minus the ones in sight.
 * It never looks at which cards are in the deck or in other hands, only at how many.
 */
export function censusOf(session: Session): Census {
  const { players, deck, discardPile } = session.game;
  const tossed = new Set(tossedOf(session));
  const seen = new Map<string, number>();
  const see = (card: Card) => seen.set(keyOf(card), (seen.get(keyOf(card)) ?? 0) + 1);

  players[HUMAN]!.hand.forEach(see);
  for (const module of players.flatMap((player) => player.system)) {
    see({ id: module.id, kind: 'module', color: module.color });
    module.attached.forEach(see);
  }
  discardPile.filter((card) => !tossed.has(card.id)).forEach(see);

  const rows = new Map<string, { card: Card; total: number }>();
  for (const card of standardDeck()) {
    const row = rows.get(keyOf(card));
    if (row) row.total++;
    else rows.set(keyOf(card), { card, total: 1 });
  }
  return {
    rows: [...rows].map(([key, { card, total }]) => ({ card, total, left: total - (seen.get(key) ?? 0) })),
    deck: deck.length,
    hands: players.reduce((sum, player, i) => (i === HUMAN ? sum : sum + player.hand.length), 0),
    tossed: tossed.size,
  };
}
