import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide } from '../engine/bot.ts';
import { newGame } from '../engine/game.ts';
import { shuffle } from '../engine/random.ts';
import type { Card, GameState } from '../engine/types.ts';
import { censusOf } from './census.ts';
import { SKINS } from './skins.ts';
import { advance, HUMAN, type Session } from './turn.ts';

const skin = SKINS.systems;
const start = (players: number, seed: number): Session => {
  const names = ['Tú', 'B', 'C', 'D', 'E', 'F'].slice(0, players);
  return { game: newGame(names, seed), notes: names.map(() => '') };
};

/** The same table for the person, with everything they cannot see dealt again. */
function dealAgain({ game, ...rest }: Session, seed: string): Session {
  const tossed = new Set(rest.tossed ?? []);
  const isHidden = (card: Card) => tossed.has(card.id);
  const hidden = [
    ...game.deck,
    ...game.players.flatMap((p, i) => (i === HUMAN ? [] : p.hand)),
    ...game.discardPile.filter(isHidden),
  ];
  const [cards] = shuffle(hidden, seed);
  const take = (count: number) => cards.splice(0, count);
  const deck = take(game.deck.length);
  const players = game.players.map((p, i) => (i === HUMAN ? p : { ...p, hand: take(p.hand.length) }));
  const swapped: number[] = [];
  const discardPile = game.discardPile.map((card) => {
    if (!isHidden(card)) return card;
    const [other] = take(1);
    swapped.push(other!.id);
    return other!;
  });
  return { ...rest, tossed: swapped, game: { ...game, deck, players, discardPile } as GameState };
}

test('the count only uses what the person has seen', () => {
  let reshuffles = 0;
  let checked = 0;
  let thrown = 0;
  for (let seed = 0; seed < 40; seed++) {
    let session = start(2 + (seed % 5), seed);
    while (session.game.winner === null) {
      const census = censusOf(session);
      assert.deepEqual(censusOf(dealAgain(session, String(seed * 1000 + checked))), census);
      const left = census.rows.reduce((sum, row) => sum + row.left, 0);
      assert.equal(left, census.deck + census.hands + census.tossed);
      assert.equal(census.rows.reduce((sum, row) => sum + row.total, 0), 68);
      for (const row of census.rows) assert.ok(row.left >= 0 && row.left <= row.total);
      checked++;
      thrown = Math.max(thrown, census.tossed);
      const deck = session.game.deck.length;
      session = advance(session, decide(session.game), skin)!.session;
      if (session.game.deck.length > deck) reshuffles++;
    }
  }
  assert.ok(reshuffles > 5 && thrown > 3, `${reshuffles} reshuffles, ${thrown} thrown at most`);
});

test('what a rival throws away stays unseen, and what the person throws away does not', () => {
  const first = start(2, 7);
  const mine = first.game.players[HUMAN]!.hand.map((card) => card.id);
  const after = advance(first, { type: 'discard', cards: mine.slice(0, 2) }, skin)!.session;
  assert.deepEqual(after.tossed, []);
  const theirs = after.game.players[1]!.hand.map((card) => card.id);
  const then = advance(after, { type: 'discard', cards: theirs }, skin)!.session;
  assert.deepEqual([...then.tossed!].sort(), [...theirs].sort());
  assert.equal(censusOf(then).tossed, 3);
});

test('a game saved before this existed counts its whole discard pile as unseen', () => {
  const session = start(3, 3);
  const discardPile = session.game.deck.slice(0, 5);
  const old = { ...session, game: { ...session.game, deck: session.game.deck.slice(5), discardPile } };
  assert.equal(censusOf(old).tossed, 5);
  const next = advance(old, { type: 'discard', cards: [old.game.players[HUMAN]!.hand[0]!.id] }, skin)!.session;
  assert.equal(next.tossed!.length, 5);
});
