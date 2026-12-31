import { useCallback, useEffect, useRef, useState } from 'react';
import type { Action, GameState } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import type { PlayRecord } from './record.ts';
import type { Skin } from './skins.ts';
import { saveSession } from './storage.ts';
import { advance, HUMAN, mustPass, tell, type Session } from './turn.ts';

/**
 * How a play is shown: what goes away, what arrives, a pause to read it, and then the next turn.
 * The game itself is always one play ahead of what is on screen, at most.
 */
export type Phase = 'leaving' | 'arriving' | 'reading' | 'settled';

/** How long each theme takes to show a play, in ms, before the pause. */
export type Timing = (record: PlayRecord) => { leave: number; arrive: number };

type Options = {
  timing: Timing;
  reducedMotion: boolean;
  /** Nobody starts another play: the person is reading the rules. */
  held: boolean;
  /** At least this long to read each play, for whoever needs more time. */
  reading?: number;
};

type Show = { session: Session; before: Session; record: PlayRecord | null; phase: Phase };

/** Before the first rival moves, so that the table can be seen. */
const FIRST = 600;
const OWN_PLAY = 400;
/** Every play stays at least this long: the second tap of a double tap is not for it. */
const UNSKIPPABLE = 300;

function pauseFor(record: PlayRecord, rivals: number, reducedMotion: boolean): number {
  if (record.players[0] === HUMAN && record.action !== 'pass') return OWN_PLAY;
  if (reducedMotion) return rivals >= 3 ? 1200 : 1500;
  return rivals >= 3 ? 900 : 1200;
}

/** Runs a game: the bots play by themselves and every turn is saved as soon as it is played. */
export function useGame(initial: Session, skin: Skin, { timing, reducedMotion, held, reading = 0 }: Options) {
  const [show, setShow] = useState<Show>({ session: initial, before: initial, record: null, phase: 'settled' });
  const { session, before, record, phase } = show;
  const { game } = session;

  const act = useCallback(
    (action: Action) =>
      setShow((old) => {
        const next = old.phase === 'settled' ? advance(old.session, action, skin) : null;
        return next ? { ...next, before: old.session, phase: 'leaving' } : old;
      }),
    [skin],
  );

  useEffect(() => {
    void saveSession(game.winner === null ? session : null);
  }, [session, game.winner]);

  // The end waits until the person can see it.
  const waits = held && phase === 'reading' && game.winner !== null;

  // One step at a time. Leaving the game cancels whatever was coming.
  useEffect(() => {
    if (!record || phase === 'settled' || waits) return;
    const { leave, arrive } = reducedMotion ? { leave: 0, arrive: 0 } : timing(record);
    const [next, wait] = (
      {
        leaving: ['arriving', leave],
        arriving: ['reading', arrive],
        reading: ['settled', Math.max(reading, pauseFor(record, game.players.length - 1, reducedMotion))],
      } as const
    )[phase];
    const timer = setTimeout(() => setShow((old) => (old.record === record ? { ...old, phase: next } : old)), wait);
    return () => clearTimeout(timer);
  }, [record, phase, waits, timing, reducedMotion, reading, game.players.length]);

  const waiting = phase === 'settled' && game.winner === null;
  const pass = mustPass(game);
  const isHumanTurn = game.current === HUMAN;
  const wasHeld = useRef(false);
  useEffect(() => {
    if (held) wasHeld.current = true;
    if (!waiting || held || (isHumanTurn && !pass)) return;
    // One play follows another, but whatever covered the table needs time to go away.
    const wait = record && !wasHeld.current ? 0 : FIRST;
    const timer = setTimeout(() => {
      wasHeld.current = false;
      act(decide(game));
    }, wait);
    return () => clearTimeout(timer);
  }, [waiting, held, isHumanTurn, pass, game, record, act]);

  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, [record]);
  /** Straight to the next turn, if that play is still the one being shown. */
  const skip = useCallback((play: PlayRecord) => {
    if (Date.now() - startedAt.current < UNSKIPPABLE) return;
    setShow((old) => (old.record === play ? { ...old, phase: 'settled' } : old));
  }, []);

  // While a play is shown it is still the turn of whoever played it, and nobody has won yet.
  const table = phase === 'leaving' ? before.game : game;
  // What a rival changes is marked once it has been seen to change.
  const moving = phase === 'leaving' || phase === 'arriving';
  const marked = moving && record!.players[0] !== HUMAN ? before : session;
  const visible: GameState = phase === 'settled' ? game : { ...table, current: record!.players[0]!, winner: null };
  return {
    game: visible,
    notes: session.notes,
    changed: marked.changed ?? [],
    /** Its remains are part of how it breaks, so they are there from the start. */
    broken: (phase === 'leaving' ? before : session).broken ?? [],
    record: phase === 'settled' ? null : record,
    phase,
    /** The play being shown, as a sentence. */
    told: record && phase !== 'settled' ? tell(record, session) : '',
    act,
    skip,
    canPlay: waiting && isHumanTurn && !pass,
  };
}
