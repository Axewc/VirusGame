import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide } from '../engine/bot.ts';
import { newGame } from '../engine/game.ts';
import { legalMoves } from '../engine/moves.ts';
import type { Action, Card, GameState } from '../engine/types.ts';
import { censusOf } from './census.ts';
import { SKINS, type SkinId } from './skins.ts';
import { announce } from './text.ts';
import { advance, annotate, mustPass, playOut, tell, type Session } from './turn.ts';
import { actionFrom, hiddenIn, isHidden, receive, stepFor, unseenAfter, viewOf, type Unseen } from './view.ts';

const names = (count: number) => Array.from({ length: count }, (_, i) => `P${i}`);
const turn = (state: GameState, seat: number): GameState => {
  const count = state.players.length;
  const place = (i: number) => (i - seat + count) % count;
  return {
    ...state,
    players: state.players.map((_, i) => state.players[(seat + i) % count]!),
    current: place(state.current),
    winner: state.winner === null ? null : place(state.winner),
  };
};
const turnAction = (action: Action, seat: number, count: number): Action =>
  action.type === 'swapSystems' ? { ...action, player: (action.player - seat + count) % count } : action;

/** Bots play well, but hardly ever throw cards away or freeze anybody: now and then, any legal play. */
function choose(state: GameState, n: number): Action {
  if (n % 3 !== 0) return decide(state);
  const moves = legalMoves(state);
  return moves[(n * 7919) % moves.length]!;
}

type Turn = { state: GameState; unseen: Unseen; action: Action; n: number };
/** Plays a whole game, telling each turn before it happens. */
function run(count: number, seed: number, each: (turn: Turn) => void): GameState {
  let state = newGame(names(count), seed);
  let unseen: Unseen = state.players.map(() => []);
  for (let n = 1; state.winner === null && n < 600; n++) {
    const action = choose(state, n);
    each({ state, unseen, action, n });
    const { after } = playOut(action, state)!;
    unseen = unseenAfter(unseen, action, state, after);
    state = after;
  }
  return state;
}
const GAMES = [2, 3, 4, 6].flatMap((count) => Array.from({ length: 12 }, (_, i) => [count, i + 1] as const));

test('what arrives from the server is told like the same play made here, from every seat', () => {
  const skins = Object.keys(SKINS) as SkinId[];
  const seen = new Set<string>();
  for (const [count, seed] of GAMES) {
    const skin = SKINS[skins[seed % skins.length]!];
    const first = newGame(names(count), seed);
    const fresh = (game: GameState): Session => ({ game, notes: names(count).map(() => ''), pelted: 0, tossed: [] });
    const here = first.players.map((_, seat) => fresh(turn(first, seat)));
    const there = first.players.map((_, seat) => fresh(viewOf(first, seat, [])));
    run(count, seed, ({ state, unseen, action }) => {
      const played = playOut(action, state)!;
      const next = unseenAfter(unseen, action, state, played.after);
      seen.add(action.type).add(`${played.players.length > 1}`);
      first.players.forEach((_, seat) => {
        // Not played again from there: turned, the cards of a freeze fall in another order, and the next shuffle is another one.
        const turned = { after: turn(played.after, seat), players: played.players.map((player) => (player - seat + count) % count) };
        const local = annotate(here[seat]!, turnAction(action, seat, count), turned, skin);
        if (seat === 0) assert.deepEqual(local, advance(here[0]!, action, skin));
        const remote = receive(there[seat]!, JSON.parse(JSON.stringify(stepFor(seat, action, state, played, next[seat]!))), skin);
        for (const key of ['notes', 'changed', 'broken', 'pelted', 'round'] as const) {
          assert.deepEqual(remote.session[key], local.session[key], `${key} ${count} ${seed} ${action.type}`);
        }
        const faces = ({ cards, ...rest }: typeof local.record) => ({ ...rest, cards: cards.map((c) => (action.type === 'discard' && rest.players[0] !== 0 ? 0 : c)) });
        assert.deepEqual(faces(remote.record), faces(local.record));
        assert.equal(tell(remote.record, remote.session), tell(local.record, local.session));
        assert.equal(announce(remote.record, there[seat]!.game, skin), announce(local.record, here[seat]!.game, skin));
        assert.deepEqual(censusOf(remote.session), censusOf(local.session));
        here[seat] = local.session;
        there[seat] = remote.session;
      });
    });
  }
  for (const type of ['install', 'attack', 'defend', 'transplant', 'steal', 'contagion', 'forceDiscard', 'swapSystems', 'discard', 'pass']) {
    assert.ok(seen.has(type), `no game had ${type}`);
  }
  assert.ok(seen.has('true'), 'nobody lost the turn together');
});

test('whoever has the turn can do the same with their view as with the whole game', () => {
  for (const [count, seed] of GAMES) {
    run(count, seed, ({ state, unseen }) => {
      const seat = state.current;
      const view = viewOf(state, seat, unseen[seat]!);
      assert.equal(view.current, 0);
      assert.equal(mustPass(view), mustPass(state));
      // A trade is the same from either end.
      const key = (action: Action) =>
        JSON.stringify(action.type === 'transplant' ? { ...action, first: Math.min(action.first, action.second), second: Math.max(action.first, action.second) } : action);
      assert.deepEqual(new Set(legalMoves(view).map((a) => key(actionFrom(a, seat, count)))), new Set(legalMoves(state).map(key)));
    });
  }
});

/** The same table for `seat`, with everything they cannot see dealt in another way. */
function redeal({ state, unseen, action }: Turn, seat: number): { state: GameState; unseen: Unseen; action: Action } {
  const known = 'card' in action ? [action.card] : [];
  const missed = new Set(unseen[seat]);
  const hidden = [
    ...state.deck,
    ...state.players.flatMap((player, i) => (i === seat ? [] : player.hand)),
    ...state.discardPile.filter((card) => missed.has(card.id)),
  ].filter((card) => !known.includes(card.id));
  const other = new Map(hidden.map((card, i) => [card.id, hidden[(i + 1 + (hidden.length >> 1)) % hidden.length]!]));
  const swap = (card: Card) => other.get(card.id) ?? card;
  const id = (old: number) => other.get(old)?.id ?? old;
  return {
    state: {
      ...state,
      deck: state.deck.map(swap),
      players: state.players.map((player, i) => (i === seat ? player : { ...player, hand: player.hand.map(swap) })),
      discardPile: state.discardPile.map((card) => (missed.has(card.id) ? swap(card) : card)),
      random: '99',
    },
    unseen: unseen.map((ids, i) => (i === seat ? ids.map(id) : ids)),
    action: action.type === 'discard' ? { ...action, cards: action.cards.map(id) } : action,
  };
}

test('nothing that somebody receives depends on the cards they cannot see', () => {
  let compared = 0;
  for (const [count, seed] of GAMES) {
    run(count, seed, (now) => {
      for (let seat = 0; seat < count; seat++) {
        const then = now.state.current === seat ? redeal({ ...now, action: { type: 'pass' } }, seat) : redeal(now, seat);
        assert.deepEqual(viewOf(then.state, seat, then.unseen[seat]!), viewOf(now.state, seat, now.unseen[seat]!));
        if (now.state.current === seat) continue;
        const seen = ({ state, unseen, action }: typeof then) => {
          const played = playOut(action, state)!;
          return stepFor(seat, action, state, played, unseenAfter(unseen, action, state, played.after)[seat]!);
        };
        const step = seen(now);
        // Whoever gets new cards does see them.
        if (step.players.includes(0)) continue;
        assert.deepEqual(step, seen(then), `${now.action.type} ${count} ${seed} ${now.n}`);
        compared++;
      }
    });
  }
  assert.ok(compared > 5000, `${compared}`);
});

test('a view has every card in its place, and no id twice', () => {
  for (const [count, seed] of GAMES) {
    run(count, seed, ({ state, unseen }) => {
      const view = viewOf(state, 0, unseen[0]!);
      const cards = [...view.deck, ...view.discardPile, ...view.players.flatMap((p) => p.hand)];
      assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
      assert.ok(view.deck.every(isHidden) && view.players.slice(1).every((p) => p.hand.every(isHidden)) && !view.players[0]!.hand.some(isHidden));
      assert.equal(hiddenIn(view).length, unseen[0]!.length);
      assert.equal(view.random, '0');
    });
  }
});
