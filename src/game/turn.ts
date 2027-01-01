import type { Action, GameState } from '../engine/types.ts';
import { newGame, play } from '../engine/game.ts';
import { locate, validate } from '../engine/rules.ts';
import { recordOf, type PlayRecord } from './record.ts';
import type { Skin } from './skins.ts';
import { describe, list } from './text.ts';

/** The person always sits first. */
export const HUMAN = 0;
export const MAX_BOTS = 5;

export type Session = {
  readonly game: GameState;
  /** What each player last did. */
  readonly notes: readonly string[];
  /** Modules that rivals changed since the person last played. Older saved games do not have it. */
  readonly changed?: readonly number[];
  /** Modules of the person that lost their protection to a rival since then, and have not changed again. */
  readonly broken?: readonly number[];
  /** Discarded cards the person never saw: rivals throw them away face down. Older saved games do not have it. */
  readonly tossed?: readonly number[];
  /** Times a rival has hit a module of the person. Older saved games do not have it, and then nobody knows. */
  readonly pelted?: number;
  /** What rivals did to the person since they last played. */
  readonly round?: Round;
};

/** Blows, and modules that were destroyed or stolen. */
export type Round = { readonly stones: number; readonly lost: number };
const QUIET: Round = { stones: 0, lost: 0 };

export const roundOf = ({ round = QUIET }: Session): Round => round;

/** In a game saved without it nobody knows what was shown, so the whole pile counts until it is shuffled. */
export const tossedOf = ({ tossed, game }: Session): readonly number[] => tossed ?? game.discardPile.map((card) => card.id);

export function newSession(bots: number, skin: Skin): Session {
  const names = ['Tú', ...skin.rivals.slice(0, bots)];
  return { game: newGame(names, Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)), notes: names.map(() => ''), pelted: 0 };
}

/** The same game dressed in another skin: rivals change their names, and forget what they said in the old one. */
export function dress(session: Session, skin: Skin): Session {
  const { players } = session.game;
  if (players.every((player, i) => i === HUMAN || player.name === skin.rivals[i - 1])) return session;
  const renamed = players.map((player, i) => (i === HUMAN ? player : { ...player, name: skin.rivals[i - 1]! }));
  return { ...session, game: { ...session.game, players: renamed }, notes: session.notes.map(() => '') };
}

/** Whoever has no cards loses the turn. */
export const mustPass = ({ winner, players, current }: GameState) =>
  winner === null && players[current]!.hand.length === 0;

/** Plays a turn. Lost turns in a row count as one play. Null if the action is not legal, like a late second tap. */
export function advance(session: Session, action: Action, skin: Skin): { session: Session; record: PlayRecord } | null {
  const { game } = session;
  if (validate(action, game) !== null) return null;
  let after = play(action, game);
  let record = recordOf(action, game, after);
  let notes = withNote(session.notes, game.current, describe(action, game, HUMAN, skin));

  while (action.type === 'pass' && mustPass(after) && !record.players.includes(after.current)) {
    record = { ...record, players: [...record.players, after.current] };
    notes = withNote(notes, after.current, describe(action, after, HUMAN, skin));
    after = play(action, after);
  }

  const own = game.current === HUMAN && action.type !== 'pass';
  const old = own ? [] : (session.changed ?? []);
  const touched = game.current === HUMAN ? [] : record.effects.map((effect) => effect.module);
  const changed = [...new Set([...old, ...touched])].filter((id) => locate(after, id));
  const lost = record.effects.filter((effect) => effect.type === 'unprotect' && effect.from === HUMAN && game.current !== HUMAN);
  const broken = [...new Set([...(own ? [] : (session.broken ?? [])), ...lost.map((effect) => effect.module)])].filter((id) => {
    const place = locate(after, id);
    return place?.player === HUMAN && place.module.status === 'healthy';
  });
  const pile = new Set(after.discardPile.map((card) => card.id));
  const tossed = [...tossedOf(session), ...thrownUnseen(action, game)].filter((id) => pile.has(id));
  const blows = record.effects.filter((e) => e.from === HUMAN && game.current !== HUMAN && (e.type === 'infect' || e.type === 'unprotect' || e.type === 'destroy'));
  const pelted = session.pelted === undefined ? {} : { pelted: session.pelted + blows.length };
  // What is swapped is not missing: something came back for it.
  const gone = record.effects.filter((e) => e.from === HUMAN && game.current !== HUMAN && (e.type === 'destroy' || (e.type === 'move' && action.type === 'steal')));
  const past = roundOf(session);
  const round = own ? QUIET : { stones: past.stones + blows.length, lost: past.lost + gone.length };
  return { session: { game: after, notes, changed, broken, tossed, ...pelted, round }, record };
}

/** What `action` sends to the discard pile without the person seeing it. */
function thrownUnseen(action: Action, { players, current }: GameState): number[] {
  if (action.type === 'discard') return current === HUMAN ? [] : [...action.cards];
  if (action.type !== 'forceDiscard') return [];
  return players.flatMap((player, i) => (i === HUMAN || i === current ? [] : player.hand.map((card) => card.id)));
}

const withNote = (notes: readonly string[], player: number, note: string) =>
  notes.map((old, i) => (i === player ? note : old));

/** The play as one sentence: "Kernel infectó tu Nube", "Kernel y Pixel perdieron el turno". */
export function tell({ players: who }: PlayRecord, { game, notes }: Session): string {
  if (who.length === 1) return sentence(who[0]!, game, notes);
  const names = who.filter((i) => i !== HUMAN).map((i) => game.players[i]!.name);
  if (who.includes(HUMAN)) names.push('tú');
  return `${list(names)} perdieron el turno`;
}

/** What a player last did, as a sentence of its own. Empty if nothing yet. */
export function sentence(player: number, { players }: Pick<GameState, 'players'>, notes: readonly string[]): string {
  const note = notes[player];
  if (!note) return '';
  return player === HUMAN ? note : `${players[player]!.name} ${note[0]!.toLowerCase()}${note.slice(1)}`;
}
