import { useCallback, useEffect, useState } from 'react';
import type { Action, GameState } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { newGame, play } from '../engine/game.ts';
import { validate } from '../engine/rules.ts';
import { saveSession } from './storage.ts';
import { describe } from './text.ts';

/** The person always sits first. */
export const HUMAN = 0;
const BOT_NAMES = ['Kernel', 'Pixel', 'Nodo', 'Proxy', 'Búfer'];
export const MAX_BOTS = BOT_NAMES.length;

export type Session = {
  readonly game: GameState;
  /** What each player last did. */
  readonly notes: readonly string[];
};

export function newSession(bots: number): Session {
  const names = ['Tú', ...BOT_NAMES.slice(0, bots)];
  return { game: newGame(names, Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)), notes: names.map(() => '') };
}

function advance(session: Session, action: Action): Session {
  const { game, notes } = session;
  // A quick double tap can repeat an action whose turn has passed.
  if (validate(action, game) !== null) return session;
  const note = describe(action, game, HUMAN);
  return { game: play(action, game), notes: notes.map((old, player) => (player === game.current ? note : old)) };
}

/** Runs a game: the bots play by themselves and every turn is saved. */
export function useGame(initial: Session) {
  const [session, setSession] = useState(initial);
  const { game } = session;

  const act = useCallback((action: Action) => setSession((current) => advance(current, action)), []);

  useEffect(() => {
    void saveSession(game.winner === null ? session : null);
  }, [session, game.winner]);

  const isHumanTurn = game.current === HUMAN;
  const mustPass = isHumanTurn && game.players[HUMAN]!.hand.length === 0;
  useEffect(() => {
    if (game.winner !== null || (isHumanTurn && !mustPass)) return;
    // Slow enough to follow, but not tedious with many bots.
    const delay = game.players.length > 3 ? 850 : 1150;
    const timer = setTimeout(() => act(decide(game)), delay);
    return () => clearTimeout(timer);
  }, [game, isHumanTurn, mustPass, act]);

  return { session, act, canPlay: isHumanTurn && !mustPass && game.winner === null };
}
