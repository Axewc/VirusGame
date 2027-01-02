import type { Action } from '../engine/types.ts';
import type { Reply } from '../room/handle.ts';
import type { Command, Snapshot } from '../room/room.ts';
import { HUMAN } from '../game/turn.ts';
import { follow, gameNow, latestOf, matesOf, type Feed, type Mate } from './feed.ts';

// Keeps one room up to date. Notices only say that there is something new, and may not arrive: it also asks now and then.

export type Ask = Command | { readonly type: 'create'; readonly name: string };
/** Why something could not be done. `offline`: nobody answered. `signIn`: the server does not know who it is. */
export type Trouble = Extract<Reply, { ok: false }>['why'] | 'signIn' | 'offline';
export type Answer = { readonly ok: true; readonly room: Snapshot | null } | { readonly ok: false; readonly why: Trouble; readonly room: Snapshot | null };

/** The way to the server. */
export type Wire = {
  readonly ask: (command: Ask, code: string | null, from: number | null) => Promise<Answer>;
  /** Calls `onNews` when there is something to ask about. Returns how to stop. */
  readonly listen: (room: string, onNews: (revision: number | null) => void) => () => void;
};

export type Table = {
  readonly feed: Feed;
  readonly mates: readonly Mate[];
  /** The last turn of the person that ran out. Their plays can also come from another tab. */
  readonly missed: number | null;
};

export type RoomState = {
  readonly room: Snapshot;
  /** When the time of whoever has the turn is over, by the clock of this device. */
  readonly deadline: number | null;
  /** The game, also once the room has gone back to waiting: the person may still be looking at how it ended. */
  readonly table: Table | null;
  /** Nobody answers. It keeps trying. */
  readonly lost: boolean;
  /** There is nothing to go back to. */
  readonly gone: Trouble | null;
};

export type Link = {
  readonly get: () => RoomState;
  readonly subscribe: (listener: () => void) => () => void;
  /** Null if it was done. */
  readonly ask: (command: Command) => Promise<Trouble | null>;
  /** Sent again until somebody answers. */
  readonly play: (turn: number, action: Action) => void;
  /** Asks at once: the device has just come back. */
  readonly wake: () => void;
  readonly close: () => void;
};

/** Less than half of what the server takes for silence, while something can happen. In ms. */
const POLL = 20_000;
const IDLE_POLL = 28_000;
/** After the time is over, for the server to let it go by; and not everybody at once. */
const LATE = 2_300;
const SPREAD = 1_200;
export const RETRIES = [1_000, 2_000, 4_000, 8_000, 15_000] as const;
/** After this long without news the server lets a bot play, also where there is no limit. In ms. */
const SILENT = 60_000;
/** There is no way back from these. */
const FINAL: readonly Trouble[] = ['noRoom', 'removed', 'outdated', 'signIn'];

/** Nobody answered, or whoever did could not do anything. */
const isUnheard = (answer: Answer) => !answer.ok && (answer.why === 'offline' || answer.why === 'busy');
/** It says nothing about the room, and the same can be asked again later. Giving up would lose a play, or somebody's place. */
export const isPassing = (why: Trouble) => why === 'offline' || why === 'busy' || why === 'tooMany';
const isForLater = (answer: Answer) => !answer.ok && isPassing(answer.why);

export function openLink(wire: Wire, first: Snapshot, now: () => number = Date.now): Link {
  const listeners = new Set<() => void>();
  let closed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let busy = false;
  let again = false;
  let outbox: { turn: number; action: Action } | null = null;
  // Answers can arrive in another order: one that was asked for before the last one says nothing new about the clock.
  let asked = 0;
  let heard = 0;
  /** A play is missing: the next answer has to bring the whole table. */
  let hole = false;
  /** When the last answer came. */
  let news = now();
  /** The turn that has already been asked about for being over: if nobody is there, its time stays over. */
  let nudged = -1;

  const deadlineOf = ({ left }: Snapshot) => (left === null ? null : now() + left);
  const tableOf = (room: Snapshot, old: Table | null, missed: number | null): Table | null => {
    if (room.phase !== 'playing' && room.phase !== 'finished') return old;
    const feed = follow(old?.feed ?? null, room);
    return feed && { feed, mates: matesOf(room), missed };
  };
  let state: RoomState = { room: first, deadline: deadlineOf(first), table: tableOf(first, null, null), lost: false, gone: null };

  const set = (next: Partial<RoomState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };

  const from = () => (state.table && !hole && state.room.phase !== 'lobby' ? latestOf(state.table.feed) : null);

  const take = (room: Snapshot, order: number) => {
    if (room.revision < state.room.revision || (room.revision === state.room.revision && order < heard)) return;
    heard = order;
    const { deadline, room: last } = state;
    const late = (deadline !== null && now() >= deadline) || now() - news > SILENT;
    const ranOut = late && state.table !== null && gameNow(state.table.feed).current === HUMAN && room.turn > last.turn;
    const table = tableOf(room, state.table, ranOut ? last.turn : (state.table?.missed ?? null));
    hole = !table && state.table !== null;
    if (hole) again = true;
    // Meanwhile, what there was can still be looked at.
    set({ room, deadline: deadlineOf(room), table: table ?? state.table });
  };

  const plan = (wait?: number) => {
    clearTimeout(timer);
    if (closed || state.gone) return;
    const { room, deadline } = state;
    const usual = room.phase === 'playing' ? POLL : IDLE_POLL;
    const due = deadline === null || (deadline <= now() && nudged === room.turn) ? Infinity : Math.max(500, deadline - now() + LATE + Math.random() * SPREAD);
    timer = setTimeout(() => void sync(), wait ?? Math.min(usual, due));
  };

  const send = async (command: Command): Promise<Answer> => {
    const order = ++asked;
    const answer = await wire.ask(command, state.room.code, from());
    if (closed) return answer;
    if (command.type === 'sync' || command.type === 'play' ? isForLater(answer) : isUnheard(answer)) {
      failures++;
      // One that is lost on the way is nothing to worry anybody about.
      if (failures > 1 || command.type !== 'sync') set({ lost: true });
      return answer;
    }
    failures = 0;
    if (state.lost) set({ lost: false });
    if (answer.room) take(answer.room, order);
    news = now();
    if (!answer.ok && FINAL.includes(answer.why)) set({ gone: answer.why });
    return answer;
  };

  const next = (answer: Answer, unheard = isUnheard(answer)) => {
    if (unheard) plan(RETRIES[Math.min(failures, RETRIES.length) - 1]);
    else if (again || outbox) void sync();
    else plan();
  };

  /** One question at a time. What comes up meanwhile is asked afterwards. */
  const sync = async () => {
    if (closed || state.gone) return;
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    again = false;
    // Before that the server may still be waiting for a late play, and the question would be of no use.
    if (state.deadline !== null && state.deadline + LATE <= now()) nudged = state.room.turn;
    const sending = outbox;
    const answer = await send(sending ? { type: 'play', ...sending } : { type: 'sync' });
    busy = false;
    if (closed) return;
    if (!isForLater(answer) && outbox === sending) outbox = null;
    next(answer, isForLater(answer));
  };

  let stop = wire.listen(first.id, (revision) => {
    if (revision === null || revision > state.room.revision) void sync();
  });
  plan();

  return {
    get: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    ask: async (command) => {
      const answer = await send(command);
      next(answer);
      return answer.ok ? null : answer.why;
    },
    play: (turn, action) => {
      outbox = { turn, action };
      void sync();
    },
    wake: () => void sync(),
    close: () => {
      closed = true;
      clearTimeout(timer);
      listeners.clear();
      stop();
      stop = () => {};
    },
  };
}
