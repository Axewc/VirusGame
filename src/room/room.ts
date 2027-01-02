import type { Action, GameState } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { MAX_PLAYERS, newGame } from '../engine/game.ts';
import { mustPass, playOut } from '../game/turn.ts';
import { actionFrom, stepFor, unseenAfter, viewOf, type Step, type Unseen } from '../game/view.ts';

// A table with people in different places. The server keeps it and is the only one that sees it whole: everybody else gets
// what `snapshot` gives them. Nothing here knows about the network, the database or the time: they are passed in.

/** Seconds for each turn. 0 is no limit. */
export const LIMITS = [45, 90, 0] as const;
export type Limit = (typeof LIMITS)[number];

/** Without a sign for longer than this, somebody is not there. */
export const SILENCE = 60_000;
/** What somebody who is not there still gets when their turn comes: a tab in the background needs a moment to answer. */
const LAST_CALL = 10_000;
/** To see each play before theirs, and at most. */
const WATCH = 3_000;
const LONGEST_WATCH = 12 * WATCH;
/** For the network. */
const GRACE = 2_000;
/** Turns in a row that somebody can let go by before a bot stops waiting for them. */
const AWAY = 2;
const MIN_PEOPLE = 2;

export type Seat = {
  readonly id: string;
  /** A stand-in is a bot in the place of somebody who left. */
  readonly kind: 'person' | 'bot' | 'standIn';
  /** Who they are, for the server. Only people have it. */
  readonly user: string | null;
  /** Empty for bots: each screen calls them as its theme does, by their number. */
  readonly name: string;
  /** From 1, and the same for everybody. 0 for people. */
  readonly bot: number;
  /** Last sign of them. */
  readonly seen: number;
  /** Turns in a row they let go by while they were there. */
  readonly missed: number;
  /** A bot has played for them since they were last heard. */
  readonly skipped: boolean;
  /** They asked for twice the time. */
  readonly slow: boolean;
  /** They want to play the next game. */
  readonly ready: boolean;
};

export type Room = {
  /** Secret enough for the name of a channel, and never reused. */
  readonly id: string;
  readonly code: string;
  readonly phase: 'lobby' | 'playing' | 'finished' | 'closed';
  readonly host: string;
  readonly limit: Limit;
  readonly seats: readonly Seat[];
  /** People the host took out. */
  readonly out: readonly string[];
  /** Goes up when something changes that somebody can see. */
  readonly revision: number;
  /** Plays since the room was created, whatever the game. */
  readonly turn: number;
  /** `turn` when this game began. */
  readonly start: number;
  readonly game: GameState | null;
  readonly unseen: Unseen;
  /** When the turn got to whoever has it, and the time they get to see what was played before. */
  readonly since: number;
  readonly watch: number;
  /** Whoever has the turn gets twice the time. It is not taken back in the middle of a turn. */
  readonly slow: boolean;
  /** Last time somebody did something, apart from being there. */
  readonly acted: number;
};

export type Command =
  | { readonly type: 'join'; readonly name: string }
  | { readonly type: 'sync' }
  | { readonly type: 'addBot' }
  | { readonly type: 'remove'; readonly seat: string }
  | { readonly type: 'limit'; readonly limit: Limit }
  | { readonly type: 'start' }
  | { readonly type: 'play'; readonly turn: number; readonly action: Action }
  | { readonly type: 'back' }
  | { readonly type: 'slow'; readonly slow: boolean }
  | { readonly type: 'again' }
  | { readonly type: 'leave' };

export type Refusal =
  | 'noRoom'
  | 'started'
  | 'full'
  | 'badName'
  | 'nameTaken'
  | 'removed'
  | 'notHost'
  | 'needPeople'
  | 'notNow'
  | 'stale'
  | 'illegal';

/** A play as each seat sees it, in the order of the seats. */
export type Seen = { readonly turn: number; readonly steps: readonly Step[] };
export type Outcome = { readonly room: Room; readonly seen: readonly Seen[] };

/** Chance, which has to be a good one: whoever can guess it knows the deck. */
export type Dice = { readonly id: () => string; readonly below: (n: number) => number };

const isSilent = (seat: Seat, now: number) => now - seat.seen > SILENCE;
/** There, and playing. */
const isActive = (seat: Seat, now: number) => seat.kind === 'person' && seat.missed < AWAY && !isSilent(seat, now);
const anyActive = (room: Room, now: number) => room.seats.some((seat) => isActive(seat, now));

// Names

/** As it will be shown, or null if it cannot be. No emoji or invisible characters: they can imitate somebody else. */
export function nameFrom(text: string): string | null {
  const name = text.normalize('NFC').trim().replace(/ +/g, ' ');
  const length = [...name].length;
  const readable = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._'-]*$/u.test(name) && !/\p{Default_Ignorable_Code_Point}/u.test(name);
  return length >= 2 && length <= 12 && readable ? name : null;
}
const fold = (name: string) => name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
/** What the game calls whoever looks, and the mark of a bot. */
const RESERVED = ['tu', 'bot'];

const person = (user: string, name: string, now: number, dice: Dice): Seat => ({
  id: dice.id(),
  kind: 'person',
  user,
  name,
  bot: 0,
  seen: now,
  missed: 0,
  skipped: false,
  slow: false,
  ready: true,
});

export function newRoom(user: string, name: string, code: string, now: number, dice: Dice): Room | Refusal {
  const shown = nameFrom(name);
  if (!shown || RESERVED.includes(fold(shown))) return 'badName';
  return {
    id: dice.id(),
    code,
    phase: 'lobby',
    host: user,
    limit: 45,
    seats: [person(user, shown, now, dice)],
    out: [],
    revision: 1,
    turn: 0,
    start: 0,
    game: null,
    unseen: [],
    since: now,
    watch: 0,
    slow: false,
    acted: now,
  };
}

/** Does what `user` asks, and then everything that does not wait for anybody. */
export function apply(room: Room, user: string, command: Command, now: number, dice: Dice): Outcome | Refusal {
  const heard = command.type === 'join' ? room : woken(room, hear(room, user, now), now);
  const done = act(heard, user, command, now, dice);
  if (typeof done === 'string') return done;
  const hosted = withHost(woken(heard, done.room, now), now);
  const { room: settled, seen } = settle(hosted, now, done.seen);
  const shown = seen.length > 0 || JSON.stringify(face(settled)) !== JSON.stringify(face(room));
  const acted = shown && (seen.length > 0 || command.type !== 'sync') ? now : room.acted;
  return { room: { ...settled, acted, revision: room.revision + (shown ? 1 : 0) }, seen };
}

function act(room: Room, user: string, command: Command, now: number, dice: Dice): Outcome | Refusal {
  const only = (next: Room): Outcome => ({ room: next, seen: [] });
  const mine = room.seats.findIndex((seat) => seat.user === user);
  const edit = (change: Partial<Seat>) => only(withSeat(room, mine, change));

  if (command.type === 'join') return join(room, user, command.name, now, dice);
  if (mine < 0) return 'noRoom';

  switch (command.type) {
    case 'sync':
      return only(room);
    case 'slow':
      return only({
        ...withSeat(room, mine, { slow: command.slow }),
        slow: room.slow || (command.slow && room.game?.current === mine),
      });
    case 'back':
      return edit({ missed: 0 });
    case 'leave':
      return only(leave(room, user));
    case 'again':
      if (room.phase === 'playing') return 'notNow';
      return only(withSeat(room.phase === 'finished' ? toLobby(room) : room, toLobbyIndex(room, user), { ready: true }));
    case 'play': {
      if (room.phase !== 'playing' || !room.game) return 'notNow';
      if (command.turn !== room.turn || room.game.current !== mine) return 'stale';
      // Too late: the turn is lost like any other that runs out, and the answer brings what was played instead.
      if (room.seats[mine]!.missed < AWAY && now > dueAt(room, room.seats[mine]!, now)) return only(room);
      const action = actionFrom(command.action, mine, room.seats.length);
      return move(withSeat(room, mine, { missed: 0 }), action, now, []) ?? 'illegal';
    }
  }

  // The rest is for whoever runs the room, and between games.
  if (room.host !== user) return 'notHost';
  if (room.phase !== 'lobby') return 'notNow';
  switch (command.type) {
    case 'limit':
      return only({ ...room, limit: command.limit });
    case 'addBot': {
      if (room.seats.length >= MAX_PLAYERS) return 'full';
      const taken = room.seats.map((seat) => seat.bot);
      const bot = [1, 2, 3, 4, 5].find((n) => !taken.includes(n))!;
      const seat: Seat = { ...person('', '', now, dice), kind: 'bot', user: null, bot };
      return only({ ...room, seats: [...room.seats, seat] });
    }
    case 'remove': {
      const gone = room.seats.find((seat) => seat.id === command.seat);
      if (!gone || gone.user === user) return 'notNow';
      // Whoever has not said they want another game only loses the place.
      const out = gone.user && gone.ready ? [...room.out, gone.user] : room.out;
      return only({ ...room, out, seats: room.seats.filter((seat) => seat !== gone) });
    }
    case 'start':
      return start(withSeat(room, mine, { ready: true }), now, dice);
  }
}

function join(room: Room, user: string, text: string, now: number, dice: Dice): Outcome | Refusal {
  // Somebody who is already in comes back through the same link.
  const mine = room.seats.findIndex((seat) => seat.user === user);
  if (mine >= 0) return { room: withSeat(hear(room, user, now), mine, room.phase === 'lobby' ? { ready: true } : {}), seen: [] };
  if (room.out.includes(user)) return 'removed';
  if (room.phase !== 'lobby') return 'started';
  if (room.seats.length >= MAX_PLAYERS) return 'full';
  const name = nameFrom(text);
  if (!name || RESERVED.includes(fold(name))) return 'badName';
  if (room.seats.some((seat) => fold(seat.name) === fold(name))) return 'nameTaken';
  return { room: { ...room, seats: [...room.seats, person(user, name, now, dice)] }, seen: [] };
}

function start(room: Room, now: number, dice: Dice): Outcome | Refusal {
  // Whoever did not say they wanted another game is not in it.
  const seats = room.seats.filter((seat) => seat.kind !== 'person' || seat.ready);
  if (seats.filter((seat) => isActive(seat, now)).length < MIN_PEOPLE) return 'needPeople';
  const dealt = newGame(seats.map((seat) => seat.name), dice.below(Number.MAX_SAFE_INTEGER));
  // Whoever created the room does not always begin.
  const game = { ...dealt, current: dice.below(seats.length) };
  // The deal has a number of its own, so nobody takes it for the end of the last game.
  const turn = room.turn + 1;
  const slow = seats[game.current]!.slow;
  return {
    room: { ...room, phase: 'playing', seats, game, turn, start: turn, unseen: seats.map(() => []), since: now, watch: 0, slow },
    seen: [],
  };
}

function leave(room: Room, user: string): Room {
  const seats =
    room.phase === 'lobby'
      ? room.seats.filter((seat) => seat.user !== user)
      : room.seats.map((seat) => (seat.user === user ? { ...seat, kind: 'standIn' as const, user: null } : seat));
  return { ...room, seats, phase: seats.some((seat) => seat.user) ? room.phase : 'closed' };
}

/** After a game: people stay until the next one begins, but only play it if they say so. */
const toLobby = (room: Room): Room => ({
  ...room,
  phase: 'lobby',
  game: null,
  unseen: [],
  start: room.turn,
  seats: staying(room).map((seat) => ({ ...seat, missed: 0, skipped: false, ready: seat.kind === 'bot' })),
});
const staying = (room: Room) => room.seats.filter((seat) => seat.kind !== 'standIn');
const toLobbyIndex = (room: Room, user: string) => staying(room).findIndex((seat) => seat.user === user);

const withSeat = (room: Room, index: number, change: Partial<Seat>): Room => ({
  ...room,
  seats: room.seats.map((seat, i) => (i === index ? { ...seat, ...change } : seat)),
});

const hear = (room: Room, user: string, now: number): Room => {
  const mine = room.seats.findIndex((seat) => seat.user === user);
  return mine < 0 ? room : withSeat(room, mine, { seen: now, skipped: false });
};

/** Nobody loses the time in which they were not there, if nobody else was waiting, or if the turn is theirs. */
function woken(before: Room, after: Room, now: number): Room {
  if (before.phase !== 'playing' || after.phase !== 'playing' || after.turn !== before.turn) return after;
  const current = after.game!.current;
  const returned = isSilent(before.seats[current]!, now) && !isSilent(after.seats[current]!, now);
  const resumed = !anyActive(before, now) && anyActive(after, now);
  return returned || resumed ? { ...after, since: now, watch: 0, slow: after.seats[current]!.slow } : after;
}

/** The room is never in the hands of somebody who is not there, if somebody else is. */
function withHost(room: Room, now: number): Room {
  const people = room.seats.filter((seat) => seat.kind === 'person');
  const host = people.find((seat) => seat.user === room.host);
  if (host && !isSilent(host, now)) return room;
  const there = people.filter((seat) => !isSilent(seat, now));
  // After a game, better somebody who wants another one.
  const next = there.find((seat) => seat.ready) ?? there[0] ?? host ?? people[0];
  return next ? { ...room, host: next.user! } : room;
}

/** When a bot plays for whoever has the turn. */
function dueAt(room: Room, seat: Seat, now: number): number {
  const late = clockOf(room);
  return isSilent(seat, now) ? Math.min(late, Math.max(room.since + LAST_CALL, seat.seen + SILENCE)) : late + GRACE;
}
const clockOf = ({ since, watch, limit, slow }: Room) => (limit === 0 ? Infinity : since + watch + limit * 1000 * (slow ? 2 : 1));

/** Plays every turn that does not wait for somebody: lost ones, those of bots, and those that ran out of time. */
function settle(start: Room, now: number, before: readonly Seen[]): Outcome {
  let room = start;
  let seen = before;
  while (room.phase === 'playing') {
    const { game, seats } = room;
    const index = game!.current;
    const seat = seats[index]!;
    let change: Partial<Seat> = {};
    if (!mustPass(game!)) {
      // With nobody there, the table waits.
      if (!anyActive(room, now)) break;
      const silent = isSilent(seat, now);
      const waits = seat.kind === 'person' && seat.missed < AWAY && !(silent && seat.skipped);
      if (waits) {
        if (now <= dueAt(room, seat, now)) break;
        change = silent ? { skipped: true } : { missed: seat.missed + 1 };
      }
    }
    const moved = move(withSeat(room, index, change), mustPass(game!) ? { type: 'pass' } : decide(game!), now, seen);
    if (!moved) throw new Error('A bot played something illegal');
    ({ room, seen } = moved);
  }
  return { room, seen };
}

/** One play. Null if it is not legal. */
function move(room: Room, action: Action, now: number, before: readonly Seen[]): Outcome | null {
  const game = room.game!;
  const played = playOut(action, game);
  if (!played) return null;
  const unseen = unseenAfter(room.unseen, action, game, played.after);
  const turn = room.turn + 1;
  const steps = room.seats.map((_, seat) => stepFor(seat, action, game, played, unseen[seat]!));
  const seen = [...before, { turn, steps }];
  const phase = played.after.winner === null ? 'playing' : 'finished';
  // What was still to be seen is not lost because somebody played fast.
  const watch = Math.min(LONGEST_WATCH, Math.max(0, room.since + room.watch - now) + WATCH);
  const slow = room.seats[played.after.current]!.slow;
  return { room: { ...room, phase, game: played.after, unseen, turn, since: now, watch, slow }, seen };
}

// What people get

export type PublicSeat = Pick<Seat, 'id' | 'kind' | 'name' | 'bot' | 'ready'> & { readonly away: boolean };

/** What everybody in the room can see of it, whenever they look. */
const face = ({ phase, host, limit, seats, turn }: Room) => ({
  phase,
  limit,
  turn,
  host: seats.findIndex((seat) => seat.user === host),
  seats: seats.map(({ id, kind, name, bot, ready, missed }): PublicSeat => ({ id, kind, name, bot, ready, away: missed >= AWAY })),
});

export type Snapshot = ReturnType<typeof face> & {
  readonly id: string;
  readonly code: string;
  readonly revision: number;
  /** Which seat is theirs. The games they get are turned so that it is the first one. */
  readonly you: number;
  /** Who gives no sign, by seat. */
  readonly silent: readonly boolean[];
  readonly slow: boolean;
  /** Milliseconds left for whoever has the turn. Null without a limit. */
  readonly left: number | null;
  /** The whole table, for somebody who does not have it or missed too much. */
  readonly view: GameState | null;
  /** Or what happened since the last time. */
  readonly steps: readonly Step[];
};

/** More than this and it is better to see the table as it is. */
export const MAX_BEHIND = 12;

/** If somebody who last saw play number `from` can follow from there. */
export const canFollow = ({ game, start, turn }: Room, from: number | null): from is number =>
  game !== null && from !== null && from >= start && from <= turn && turn - from <= MAX_BEHIND;

/** What `user` gets. `steps` are theirs since the last time, or null to send them the whole table. Null if they are not in. */
export function snapshot(room: Room, user: string, steps: readonly Step[] | null, now: number): Snapshot | null {
  const you = room.seats.findIndex((seat) => seat.user === user);
  if (you < 0) return null;
  const { game } = room;
  const clock = room.phase === 'playing' ? clockOf(room) : Infinity;
  return {
    ...face(room),
    id: room.id,
    code: room.code,
    revision: room.revision,
    you,
    silent: room.seats.map((seat) => seat.kind === 'person' && isSilent(seat, now)),
    slow: room.seats[you]!.slow,
    left: clock === Infinity ? null : Math.max(0, clock - now),
    view: game && !steps ? viewOf(game, you, room.unseen[you]!) : null,
    steps: steps ?? [],
  };
}
