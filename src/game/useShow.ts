import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameState } from '../engine/types.ts';
import { HURRY, paceOf } from './pace.ts';
import type { PlayRecord } from './record.ts';
import type { Skin } from './skins.ts';
import { announce } from './text.ts';
import { HUMAN, roundOf, tell, type Session } from './turn.ts';

/**
 * How a play is shown: the card of a rival, what goes away, what arrives, a moment to take it in, and then the next turn.
 * The game itself is always one play ahead of what is on screen, at most.
 */
export type Phase = 'showing' | 'leaving' | 'arriving' | 'reading' | 'settled';

/** How long each theme takes to move what a play changes, in ms. */
export type Timing = (record: PlayRecord) => { leave: number; arrive: number };

export type Options = {
  timing: Timing;
  reducedMotion: boolean;
  /** Nobody starts another play: something covers the table. */
  held: boolean;
  /** The person asked for something that needs the table still: nobody starts, but what is being shown goes on. */
  stop: boolean;
  /** What each rival waits before playing, in seconds. */
  pause: number;
  /** Everything goes faster until it is the person's turn. */
  hurried: boolean;
  /** At least this long to read each play, for whoever needs more time. */
  reading?: number;
};

export type Show = {
  session: Session;
  before: Session;
  record: PlayRecord | null;
  phase: Phase;
  /** The person wants the next play now, without the pause. */
  next?: boolean;
};

/** Before the first rival moves, so that the table can be seen. */
const FIRST = 600;
/** Every play stays at least this long: the second tap of a double tap is not for it. */
const UNSKIPPABLE = 300;

export const quiet = (session: Session): Show => ({ session, before: session, record: null, phase: 'settled' });

/** A play that has just been made, about to be seen. */
export const begin = (before: Session, played: { session: Session; record: PlayRecord }): Show => ({
  ...played,
  before,
  phase: played.record.players[0] === HUMAN ? 'leaving' : 'showing',
});

/** Shows plays one at a time, wherever they come from. `More` is what whoever brings them has to remember along with them. */
export function useShow<More extends object>(start: () => Show & More, skin: Skin, { timing, reducedMotion, held, hurried, reading = 0 }: Options) {
  const [show, setShow] = useState(start);
  const { session, before, record, phase } = show;
  const { game } = session;
  const speed = hurried ? HURRY : 1;

  // The end waits until the person can see it.
  const waits = held && phase === 'reading' && game.winner !== null;
  const rivals = game.players.length - 1;

  // When this step began, and how fast it was going.
  const began = useRef({ at: 0, speed: 1 });
  useLayoutEffect(() => {
    began.current = { at: Date.now(), speed };
  }, [record, phase]);

  // One step at a time. Leaving the game cancels whatever was coming.
  useEffect(() => {
    if (!record || phase === 'settled' || waits) return;
    const { show: seen, leave, arrive, read } = paceOf(record, timing(record), { rivals, reducedMotion });
    const [after, wait] = (
      {
        showing: ['leaving', seen],
        leaving: ['arriving', leave],
        arriving: ['reading', arrive],
        reading: ['settled', Math.max(reading, read)],
      } as const
    )[phase];
    // What is already moving ends at the speed it started.
    const rate = phase === 'reading' ? speed : began.current.speed;
    const left = Math.max(0, wait / rate - (Date.now() - began.current.at));
    const timer = setTimeout(() => setShow((old) => (old.record === record ? { ...old, phase: after } : old)), left);
    return () => clearTimeout(timer);
  }, [record, phase, waits, timing, reducedMotion, reading, rivals, speed]);

  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, [record]);
  /** Straight to the next turn: past what is being shown, or past the pause before a rival. */
  const skip = useCallback(() => {
    if (Date.now() - startedAt.current < UNSKIPPABLE) return;
    setShow((old) => (!old.next ? { ...old, phase: 'settled', next: true } : old));
  }, []);

  // While a play is shown it is still the turn of whoever played it, and nobody has won yet.
  const old = phase === 'showing' || phase === 'leaving';
  const table = old ? before.game : game;
  // What a rival changes is marked once it has been seen to change.
  const marked = (old || phase === 'arriving') && record!.players[0] !== HUMAN ? before : session;
  const visible: GameState = phase === 'settled' ? game : { ...table, current: record!.players[0]!, winner: null };
  return {
    show,
    setShow,
    /** What the screen needs to draw it. */
    seen: {
      game: visible,
      /** The game as the person knows it. Only whole when no play is being shown. */
      session,
      notes: (old ? before : session).notes,
      changed: marked.changed ?? [],
      /** Its remains are part of how it breaks, so they are there from the start. */
      broken: (old ? before : session).broken ?? [],
      round: roundOf(old ? before : session),
      record: phase === 'settled' ? null : record,
      /** The same, also once it is over. */
      last: record,
      phase,
      /** The play being shown, as a sentence. Until it happens, only which card it is. */
      told: !record || phase === 'settled' ? '' : phase === 'showing' ? announce(record, before.game, skin) : tell(record, session),
      skip,
    },
  };
}

type Next = {
  /** There is a play to start, as far as the game goes. */
  ready: boolean;
  /** Nobody is being shown, and the game goes on. */
  waiting: boolean;
  covered: boolean;
  /** At least this long since the last one, in ms. */
  gap: number;
};

/** Starts the next play when its time comes. */
export function useNext({ session: { game }, record }: Show, { ready, waiting, covered, gap }: Next, go: () => void) {
  const wasCovered = useRef(covered);
  // When the wait for the next play began, and the least it can take.
  const since = useRef({ at: 0, least: FIRST });
  useLayoutEffect(() => {
    // Whatever covered the table needs time to go away.
    const uncovered = wasCovered.current && !covered;
    wasCovered.current = covered;
    since.current = { at: Date.now(), least: record && !uncovered ? 0 : FIRST };
  }, [waiting, game, record, covered]);
  const latest = useRef(go);
  useLayoutEffect(() => {
    latest.current = go;
  });
  useEffect(() => {
    if (!waiting || !ready || covered) return;
    const left = Math.max(since.current.least, gap) - (Date.now() - since.current.at);
    const timer = setTimeout(() => latest.current(), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [waiting, ready, covered, game, gap]);
}
