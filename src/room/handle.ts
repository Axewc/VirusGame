import type { Step } from '../game/view.ts';
import { ALPHABET, CODE_LENGTH, requestFrom } from './request.ts';
import { apply, canFollow, newRoom, snapshot, type Dice, type Outcome, type Refusal, type Room, type Seen, type Snapshot } from './room.ts';

/** Where rooms are kept. `stamp` changes with each save, so that two at once cannot both count. */
export type Store = {
  readonly load: (code: string) => Promise<{ room: Room; stamp: number } | null>;
  /** False if there is already a room with that code. */
  readonly create: (room: Room) => Promise<boolean>;
  /** Everything or nothing, and tells the people in the room. False if somebody else saved first. */
  readonly save: (room: Room, stamp: number, seen: readonly Seen[], tell: boolean) => Promise<boolean>;
  /** What a seat saw after play number `from` and until `to`, in order. */
  readonly steps: (room: string, seat: number, from: number, to: number) => Promise<readonly Step[]>;
  /** Writes down one more try, of theirs and of their network. False if there have been too many. */
  readonly allow: (user: string, what: 'create' | 'join' | 'other' | 'often') => Promise<boolean>;
};

export type Reply =
  | { readonly ok: true; readonly room: Snapshot | null }
  | { readonly ok: false; readonly why: Refusal | 'badRequest' | 'outdated' | 'tooMany' | 'busy'; readonly room: Snapshot | null };

const TRIES = 8;
/** Being there is written down now and then: each call would be one more save for nothing. */
const SIGN = 25_000;

const refuse = (why: Extract<Reply, { ok: false }>['why'], room: Snapshot | null = null): Reply => ({ ok: false, why, room });

/** `user` is who the server knows they are, never who they say. */
export async function handle(store: Store, user: string, body: unknown, clock: () => number, dice: Dice): Promise<Reply> {
  const request = requestFrom(body);
  if (request === null) return refuse('badRequest');
  if (request === 'outdated') return refuse('outdated');
  const { command, from } = request;

  if (command.type === 'create') {
    if (!(await store.allow(user, 'create'))) return refuse('tooMany');
    for (let i = 0; i < TRIES; i++) {
      const now = clock();
      const code = Array.from({ length: CODE_LENGTH }, () => ALPHABET[dice.below(ALPHABET.length)]!).join('');
      const room = newRoom(user, command.name, code, now, dice);
      if (typeof room === 'string') return refuse(room);
      if (await store.create(room)) return { ok: true, room: snapshot(room, user, null, now) };
    }
    return refuse('busy');
  }

  const { code } = request as Extract<typeof request, { code: string }>;
  // Only who tries to come in learns whether a code exists. What is asked all the time has a limit of its own, far from any game.
  const often = command.type === 'sync' || command.type === 'play';
  if (!(await store.allow(user, often ? 'often' : command.type === 'join' ? 'join' : 'other'))) return refuse('tooMany');
  const seenBy = async (room: Room, now: number) => {
    const seat = room.seats.findIndex((one) => one.user === user);
    const steps = seat >= 0 && canFollow(room, from) ? await store.steps(room.id, seat, from, room.turn) : null;
    // One missing, and the rest make no sense.
    return snapshot(room, user, steps && steps.length === room.turn - from! ? steps : null, now);
  };

  for (let i = 0; i < TRIES; i++) {
    const loaded = await store.load(code);
    if (!loaded) return refuse('noRoom');
    const now = clock();
    const outcome = apply(loaded.room, user, command, now, dice);
    if (typeof outcome === 'string') return refuse(outcome, await seenBy(loaded.room, now));
    const silence = now - (loaded.room.seats.find((seat) => seat.user === user)?.seen ?? now);
    const same = isSame(loaded.room, outcome, user);
    if (same && silence < SIGN) return { ok: true, room: await seenBy(outcome.room, now) };
    const tell = outcome.room.revision !== loaded.room.revision;
    const saved = await store.save(outcome.room, loaded.stamp, outcome.seen, tell);
    // That they are there can be written down the next time, while there is one before they are given up for gone.
    if (saved || (same && silence < 2 * SIGN)) return { ok: true, room: await seenBy(outcome.room, now) };
    // Whoever was first will not be in the way again.
    await new Promise((done) => setTimeout(done, Math.random() * 20 * (i + 1)));
  }
  return refuse('busy');
}

/** Nothing new but that they are there. */
function isSame(before: Room, { room, seen }: Outcome, user: string): boolean {
  const still = (one: Room) => JSON.stringify({ ...one, seats: one.seats.map((seat) => (seat.user === user ? { ...seat, seen: 0 } : seat)) });
  return seen.length === 0 && still(before) === still(room);
}
