import type { Action, Card, GameState } from './types.ts';
import { standardDeck } from './deck.ts';
import { shuffle } from './random.ts';
import { resolve } from './resolve.ts';
import { findWinner } from './rules.ts';

export const HAND_SIZE = 3;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

/** Shuffles and deals. The same names and seed always give the same game. */
export function newGame(names: readonly string[], seed: number): GameState {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) {
    throw new RangeError(`A game needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  }
  const [deck, random] = shuffle(standardDeck(), String(seed));
  const empty: GameState = {
    players: names.map((name) => ({ name, hand: [], system: [] })),
    deck,
    discardPile: [],
    current: 0,
    winner: null,
    random,
  };
  return names.reduce((state, _, player) => refillHand(state, player), empty);
}

/** Plays a whole turn: resolves the action, checks for a winner, refills the hand and moves on. */
export function play(action: Action, state: GameState): GameState {
  const resolved = resolve(action, state);
  const winner = findWinner(resolved);
  if (winner !== null) return { ...resolved, winner };
  return { ...refillHand(resolved, state.current), current: (state.current + 1) % state.players.length };
}

function refillHand(state: GameState, player: number): GameState {
  let { random } = state;
  let deck = [...state.deck];
  let discardPile = state.discardPile;
  const hand: Card[] = [...state.players[player]!.hand];
  while (hand.length < HAND_SIZE) {
    if (deck.length === 0) {
      [deck, random] = shuffle(discardPile, random);
      discardPile = [];
    }
    const card = deck.pop();
    if (!card) break;
    hand.push(card);
  }
  const players = state.players.map((p, i) => (i === player ? { ...p, hand } : p));
  return { ...state, players, deck, discardPile, random };
}
