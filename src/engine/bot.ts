import type { Action, Card, GameState, Module } from './types.ts';
import { legalMoves } from './moves.ts';
import { resolve } from './resolve.ts';
import { findWinner, healthyCount, matches, MODULES_TO_WIN } from './rules.ts';

/** How a bot values what it can see: every system on the table and its own hand. */
const MODULE_VALUE = { healthy: 10, infected: 3, protected: 13, immunized: 18 };
/** Multiplied by the square of the healthy count, so that systems close to winning matter most. */
const PROGRESS = 3;
const UNKNOWN_CARD = 4;
/** Making an opponent lose their hand, and with it a turn. */
const EMPTIED_HAND = 4;
const EMPTIED_HAND_NEAR_WIN = 15;

/** Picks the legal action that leaves the best table. Deterministic, and blind to hidden cards. */
export function decide(state: GameState): Action {
  let best: { action: Action; score: number } | null = null;
  for (const action of legalMoves(state)) {
    const score = scoreOf(action, state);
    if (!best || score > best.score) best = { action, score };
  }
  if (!best) throw new Error('The game is over');
  return best.action;
}

function scoreOf(action: Action, state: GameState): number {
  const me = state.current;
  const next = resolve(action, state);

  const winner = findWinner(next);
  if (winner !== null) return winner === me ? 1_000_000 : -1_000_000;

  let score = 0;
  next.players.forEach(({ system }, player) => {
    score += player === me ? systemValue(system) : -systemValue(system);
  });

  // Cards that leave the hand are replaced by unknown ones.
  const { hand, system } = state.players[me]!;
  const kept = new Set(next.players[me]!.hand.map((c) => c.id));
  for (const card of hand) {
    if (!kept.has(card.id)) score += UNKNOWN_CARD - cardValue(card, system);
  }

  if (action.type === 'forceDiscard') {
    next.players.forEach((player, index) => {
      if (index === me) return;
      score += healthyCount(player.system) === MODULES_TO_WIN - 1 ? EMPTIED_HAND_NEAR_WIN : EMPTIED_HAND;
    });
  }
  return score;
}

function systemValue(system: readonly Module[]): number {
  const healthy = healthyCount(system);
  return system.reduce((sum, m) => sum + MODULE_VALUE[m.status], 0) + PROGRESS * healthy * healthy;
}

/** How much a card is worth keeping in hand. */
function cardValue(card: Card, system: readonly Module[]): number {
  switch (card.kind) {
    case 'module':
      return system.some((m) => m.color === card.color) ? 0 : 8;
    case 'defense':
      return system.some((m) => m.status !== 'immunized' && matches(card.color, m.color)) ? 6 : 3;
    case 'malware':
      return 4;
    case 'operation':
      return 5;
  }
}
