import type { Action, Card, GameState } from '../engine/types.ts';
import { HAND_SIZE } from '../engine/game.ts';
import type { PlayRecord } from './record.ts';
import type { Skin } from './skins.ts';
import { annotate, HUMAN, thrownUnseen, type Played, type Session } from './turn.ts';

// A game between people lives in a server, and each one only gets what they could see at the table: the same game, turned
// so that they sit first, with the rest of the cards face down.

/** One play as somebody at the table sees it. */
export type Step = {
  readonly action: Action;
  /** The ones played, face down if they were thrown away by somebody else. */
  readonly cards: readonly Card[];
  /** Whoever played, or everybody in a row who lost their turn. */
  readonly players: readonly number[];
  /** The game afterwards. */
  readonly view: GameState;
};

/** Discarded cards that somebody has not seen, by id. One list for each seat. */
export type Unseen = readonly (readonly number[])[];

/**
 * A card face down. The id of a card tells which one it is, so a hidden one gets another that only tells where it is now:
 * the same place has the same id whatever the card. All of them look alike.
 */
const faceDown = (place: number): Card => ({ id: -1 - place, kind: 'module', color: 'wild' });
export const isHidden = ({ id }: Card): boolean => id < 0;
/** Places, far enough from each other: hands first, then the deck and the pile. */
const DECK = 100;
const PILE = 200;
const inHand = (player: number, slot: number) => faceDown(player * HAND_SIZE + slot);

const turned = (player: number, seat: number, count: number) => (player - seat + count) % count;

/** From the table as it is to how `seat` sees it. */
const actionSeen = (action: Action, seat: number, count: number): Action =>
  action.type === 'swapSystems' ? { ...action, player: turned(action.player, seat, count) } : action;

/** What somebody at `seat` wants to do, said for the table as it is. */
export const actionFrom = (action: Action, seat: number, count: number): Action =>
  action.type === 'swapSystems' ? { ...action, player: (action.player + seat) % count } : action;

/** The game as `seat` sees it. `unseen` are the discarded cards they did not see. */
export function viewOf(state: GameState, seat: number, unseen: readonly number[]): GameState {
  const count = state.players.length;
  const missed = new Set(unseen);
  return {
    players: state.players.map((_, i) => {
      const { name, hand, system } = state.players[(seat + i) % count]!;
      return { name, system, hand: i === HUMAN ? hand : hand.map((_, slot) => inHand(i, slot)) };
    }),
    deck: state.deck.map((_, i) => faceDown(DECK + i)),
    discardPile: state.discardPile.map((card, i) => (missed.has(card.id) ? faceDown(PILE + i) : card)),
    current: turned(state.current, seat, count),
    winner: state.winner === null ? null : turned(state.winner, seat, count),
    // With it anybody could work out the next shuffle.
    random: '0',
  };
}

/** Which discarded cards each one has not seen, after a play. */
export function unseenAfter(unseen: Unseen, action: Action, before: GameState, after: GameState): Unseen {
  const pile = new Set(after.discardPile.map((card) => card.id));
  return unseen.map((ids, seat) => [...ids, ...thrownUnseen(action, before, seat)].filter((id) => pile.has(id)));
}

/** A play as `seat` sees it. `unseen` is theirs, after the play. */
export function stepFor(seat: number, action: Action, before: GameState, { after, players }: Played, unseen: readonly number[]): Step {
  const count = before.players.length;
  const actor = turned(before.current, seat, count);
  const common = { players: players.map((player) => turned(player, seat, count)), view: viewOf(after, seat, unseen) };
  if (action.type === 'discard' && actor !== HUMAN) {
    const cards = action.cards.map((_, slot) => inHand(actor, slot));
    return { ...common, action: { ...action, cards: cards.map((card) => card.id) }, cards };
  }
  const ids: readonly number[] = action.type === 'discard' ? action.cards : 'card' in action ? [action.card] : [];
  const cards = before.players[before.current]!.hand.filter((card) => ids.includes(card.id));
  return { ...common, action: actionSeen(action, seat, count), cards };
}

/** Takes a play that comes from the server, and tells it as if it had been played here. */
export function receive(session: Session, step: Step, skin: Skin): { session: Session; record: PlayRecord } {
  const game = faceUp(session.game, step);
  const told = annotate({ ...session, game }, step.action, { after: step.view, players: step.players }, skin);
  return { ...told, session: { ...told.session, tossed: hiddenIn(step.view) } };
}

/** The discarded cards that are face down. */
export const hiddenIn = ({ discardPile }: GameState): number[] => discardPile.filter(isHidden).map((card) => card.id);

/** Turns up, in the hand of whoever plays, the card they are about to play. */
function faceUp(game: GameState, { cards, players: [actor] }: Step): GameState {
  const hand = game.players[actor!]!.hand;
  const shown = cards.filter((card) => !hand.some(({ id }) => id === card.id));
  if (shown.length === 0) return game;
  const turnedUp = [...shown, ...hand.slice(shown.length)];
  return { ...game, players: game.players.map((player, i) => (i === actor ? { ...player, hand: turnedUp } : player)) };
}
