import { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import type { Action } from '../engine/types.ts';
import type { Skin } from '../game/skins.ts';
import { annotate, HUMAN, mustPass, playOut } from '../game/turn.ts';
import type { Turns } from '../game/useGame.ts';
import { begin, quiet, useNext, useShow, type Options, type Show } from '../game/useShow.ts';
import { hiddenIn, receive } from '../game/view.ts';
import { MAX_BEHIND } from '../room/room.ts';
import { isSame, latestOf, named, namesAt, provisional, sessionFrom, stepAt, viewAt, type Feed } from './feed.ts';
import type { Table } from './link.ts';

/** Between two plays that were already there, in ms. */
const GAP = 350;

type Cursor = {
  /** The last play that has been shown, or is being shown. */
  at: number;
  /** The person's own play, shown before the server answers. */
  sent: Action | null;
  /** A bot has played the last turn of the person. */
  late: boolean;
};

/** Follows a game that is played somewhere else, and gives the same as `useGame`. */
export function useOnline({ feed, mates, missed }: Table, play: (turn: number, action: Action) => void, skin: Skin, options: Options): Turns {
  const everybody = namesAt(mates, skin).join('\n');
  const names = useMemo(() => everybody.split('\n'), [everybody]);
  const jump = (to: Feed): Show & Cursor => {
    const at = latestOf(to);
    return { ...quiet(sessionFrom(named(viewAt(to, at), names))), at, sent: null, late: false };
  };
  const { show, setShow, seen } = useShow<Cursor>(() => jump(feed), skin, options);
  const { session, phase, at, sent } = show;
  const { game } = session;
  const latest = latestOf(feed);

  useEffect(() => {
    if (sent) play(at - 1, sent);
  }, [sent]);

  // Puts together what is on screen and what has arrived.
  useLayoutEffect(() => {
    // Too much to see one by one, or another game.
    if (at < feed.turn || latest - at > MAX_BEHIND) return setShow(jump(feed));
    if (!sent || latest < at) return;
    const step = stepAt(feed, at);
    if (!step) return setShow(jump(feed));
    setShow((old) => {
      if (old.sent !== sent) return old;
      // It was too late, and the turn went another way: back to before it, to see what happened instead.
      if (!isSame(step.action, sent)) return { ...quiet(old.before), at: at - 1, sent: null, late: false };
      return { ...old, sent: null, session: { ...old.session, game: named(step.view, names), tossed: hiddenIn(step.view) } };
    });
  }, [feed, at, sent, latest, names]);

  const waiting = phase === 'settled' && game.winner === null;
  const behind = sent ? 0 : Math.max(0, latest - at);
  const gap = show.next || behind > 1 ? 0 : GAP;
  useNext(show, { ready: behind > 0, waiting, covered: options.held || options.stop, gap }, () =>
    setShow((old) => {
      const step = old.phase === 'settled' && !old.sent ? stepAt(feed, old.at + 1) : undefined;
      if (!step) return old;
      const shown = begin(old.session, receive(old.session, { ...step, view: named(step.view, names) }, skin));
      const late = step.players[0] === HUMAN ? step.action.type !== 'pass' && missed === old.at : old.late;
      return { ...shown, at: old.at + 1, sent: null, late };
    }),
  );

  const act = useCallback(
    (action: Action) =>
      setShow((old) => {
        if (old.phase !== 'settled' || old.sent || old.at !== latest || old.session.game.current !== HUMAN) return old;
        const played = playOut(action, old.session.game);
        if (!played) return old;
        const told = annotate(old.session, action, played, skin);
        const before = old.session;
        return { ...begin(before, { ...told, session: provisional(told.session, before.game, told.record.cards) }), at: old.at + 1, sent: action, late: false };
      }),
    [skin, latest, setShow],
  );

  return {
    ...seen,
    act,
    canPlay: waiting && behind === 0 && !sent && game.current === HUMAN && !mustPass(game),
    late: show.late,
    behind,
  };
}
