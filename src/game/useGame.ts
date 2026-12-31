import { useCallback, useEffect, useState } from 'react';
import type { Action, GameState } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { newGame, play } from '../engine/game.ts';
import { validate } from '../engine/rules.ts';
import { saveSession } from './storage.ts';
import type { Skin } from './skins.ts';
import { describe } from './text.ts';

/** The person always sits first. */
export const HUMAN = 0;
export const MAX_BOTS = 5;

export type Session = {
  readonly game: GameState;
  /** What each player last did. */
  readonly notes: readonly string[];
};

export function newSession(bots: number, skin: Skin): Session {
  const names = ['Tú', ...skin.rivals.slice(0, bots)];
  return { game: newGame(names, Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)), notes: names.map(() => '') };
}

/** The same game dressed in another skin: rivals change their names, and forget what they said in the old one. */
export function dress(session: Session, skin: Skin): Session {
  const { players } = session.game;
  if (players.every((player, i) => i === HUMAN || player.name === skin.rivals[i - 1])) return session;
  const renamed = players.map((player, i) => (i === HUMAN ? player : { ...player, name: skin.rivals[i - 1]! }));
  return { game: { ...session.game, players: renamed }, notes: session.notes.map(() => '') };
}

function advance(session: Session, action: Action, skin: Skin): Session {
  const { game, notes } = session;
  // A quick double tap can repeat an action whose turn has passed.
  if (validate(action, game) !== null) return session;
  const note = describe(action, game, HUMAN, skin);
  return { game: play(action, game), notes: notes.map((old, player) => (player === game.current ? note : old)) };
}

/** Runs a game: the bots play by themselves and every turn is saved. */
export function useGame(initial: Session, skin: Skin) {
  const [session, setSession] = useState(initial);
  const { game } = session;

  const act = useCallback((action: Action) => setSession((current) => advance(current, action, skin)), [skin]);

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
