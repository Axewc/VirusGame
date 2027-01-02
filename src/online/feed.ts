import type { Action, Card, GameState } from '../engine/types.ts';
import type { Skin } from '../game/skins.ts';
import { HUMAN, type Session } from '../game/turn.ts';
import { hiddenIn, type Step } from '../game/view.ts';
import type { PublicSeat, Snapshot } from '../room/room.ts';

// What arrives from the room, put in order. Nothing here knows about the network.

/** A game as it has arrived: the whole table at some point, and every play since then. */
export type Feed = {
  readonly turn: number;
  readonly view: GameState;
  /** The first one is play number `turn` + 1. */
  readonly steps: readonly Step[];
};

/** Plays to remember. Whoever is further behind than this sees the table as it is. */
const KEPT = 40;

export const latestOf = ({ turn, steps }: Feed): number => turn + steps.length;
export const gameNow = ({ view, steps }: Feed): GameState => steps.at(-1)?.view ?? view;
/** The table after play number `turn`, which has to be one of those that arrived. */
export const viewAt = (feed: Feed, turn: number): GameState => (turn === feed.turn ? feed.view : feed.steps[turn - feed.turn - 1]!.view);
export const stepAt = (feed: Feed, turn: number): Step | undefined => feed.steps[turn - feed.turn - 1];

/** Adds what a snapshot brings. Answers can be late, or bring again what was already here. Null if a play is missing. */
export function follow(feed: Feed | null, { turn, view, steps }: Pick<Snapshot, 'turn' | 'view' | 'steps'>): Feed | null {
  if (view) return feed && turn <= latestOf(feed) ? feed : { turn, view, steps: [] };
  if (!feed) return null;
  const missing = turn - latestOf(feed);
  if (missing <= 0) return feed;
  if (missing > steps.length) return null;
  const all = [...feed.steps, ...steps.slice(steps.length - missing)];
  const old = all.length - KEPT;
  if (old <= 0) return { ...feed, steps: all };
  return { turn: feed.turn + old, view: all[old - 1]!.view, steps: all.slice(old) };
}

/** A seat of the game, for the person who looks. */
export type Mate = PublicSeat & { readonly silent: boolean };

/** Everybody at the table, in the order of turns, with the person first: the same order as in the view. */
export const matesOf = ({ seats, silent, you }: Pick<Snapshot, 'seats' | 'silent' | 'you'>): Mate[] =>
  seats.map((_, i) => {
    const at = (you + i) % seats.length;
    return { ...seats[at]!, silent: silent[at]! };
  });

const fold = (name: string) => name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** What to call each one. Bots are named by the theme, and a person may have chosen that same name. */
export function namesOf(seats: readonly Pick<PublicSeat, 'kind' | 'name' | 'bot'>[], skin: Skin): string[] {
  const people = new Set(seats.filter(({ kind }) => kind !== 'bot').map(({ name }) => fold(name)));
  return seats.map(({ kind, name, bot }) => {
    if (kind !== 'bot') return name;
    const own = skin.rivals[bot - 1] ?? 'Bot';
    return people.has(fold(own)) ? `${own} (bot)` : own;
  });
}

/** Who is who at the table: the person is always «Tú». */
export const namesAt = (mates: readonly Mate[], skin: Skin): string[] => namesOf(mates, skin).map((name, i) => (i === HUMAN ? 'Tú' : name));

/** The server does not know what bots are called, nor that the person is «Tú». */
export const named = (view: GameState, names: readonly string[]): GameState => ({
  ...view,
  players: view.players.map((player, i) => ({ ...player, name: names[i]! })),
});

/** To start looking at a game from some point of it. From its beginning, nobody has hit anybody yet. */
export const sessionFrom = (game: GameState): Session => ({
  game,
  notes: game.players.map(() => ''),
  tossed: hiddenIn(game),
  ...(game.discardPile.length === 0 && game.players.every(({ system }) => system.length === 0) && { pelted: 0 }),
});

/** What is known of the person's own play before the server answers: not the cards they get. */
export function provisional(session: Session, before: GameState, played: readonly Card[]): Session {
  const gone = new Set(played.map(({ id }) => id));
  const hand = before.players[HUMAN]!.hand.filter(({ id }) => !gone.has(id));
  const players = session.game.players.map((player, i) => (i === HUMAN ? { ...player, hand } : player));
  return { ...session, game: { ...session.game, players } };
}

const written = (value: unknown): string =>
  JSON.stringify(value, (_, part: unknown) =>
    typeof part === 'object' && part !== null && !Array.isArray(part) ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1))) : part,
  );
/** Whether the play that counted is the one that was sent, whatever the order its parts came in. */
export const isSame = (one: Action, other: Action): boolean => written(one) === written(other);
