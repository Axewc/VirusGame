import { useCallback, useEffect } from 'react';
import type { Action } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { HURRY } from './pace.ts';
import type { Skin } from './skins.ts';
import { saveSession } from './storage.ts';
import { advance, HUMAN, mustPass, type Session } from './turn.ts';
import { begin, quiet, useNext, useShow, type Options } from './useShow.ts';

/** What a game gives to the screen, wherever it is played. */
export type Turns = ReturnType<typeof useShow>['seen'] & {
  act: (action: Action) => void;
  canPlay: boolean;
  /** With other people: a bot has played the last turn of the person, because they took too long. */
  late?: boolean;
  /** With other people: plays that have already happened, and are still to be seen. */
  behind?: number;
};

/** Runs a game: the bots play by themselves and every turn is saved as soon as it is played. */
export function useGame(initial: Session, skin: Skin, options: Options): Turns {
  const { held, stop, pause, hurried } = options;
  const { show, setShow, seen } = useShow(() => quiet(initial), skin, options);
  const { session, phase, next = false } = show;
  const { game } = session;

  const act = useCallback(
    (action: Action) =>
      setShow((old) => {
        const played = old.phase === 'settled' ? advance(old.session, action, skin) : null;
        return played ? begin(old.session, played) : old;
      }),
    [skin, setShow],
  );

  useEffect(() => {
    void saveSession(game.winner === null ? session : null);
  }, [session, game.winner]);

  const waiting = phase === 'settled' && game.winner === null;
  const pass = mustPass(game);
  const isHumanTurn = game.current === HUMAN;
  const gap = isHumanTurn || next ? 0 : (pause * 1000) / (hurried ? HURRY : 1);
  useNext(show, { ready: !isHumanTurn || pass, waiting, covered: held || stop, gap }, () => act(decide(game)));

  return { ...seen, act, canPlay: waiting && isHumanTurn && !pass };
}
