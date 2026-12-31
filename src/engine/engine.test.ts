import assert from 'node:assert/strict';
import { suite, test } from 'node:test';
import type { Action, Card, Color, GameState, Module, ModuleStatus, Operation } from './types.ts';
import { decide } from './bot.ts';
import { standardDeck } from './deck.ts';
import { newGame, play } from './game.ts';
import { legalMoves } from './moves.ts';
import { IllegalMove, moduleCard, resolve } from './resolve.ts';
import { findWinner, validate, type Violation } from './rules.ts';

const CARD = 0;
const card = (id: number, kind: 'module' | 'malware' | 'defense', color: Color): Card => ({ id, kind, color });
const operation = (name: Operation): Card => ({ id: CARD, kind: 'operation', operation: name });

function mod(id: number, color: Color, status: ModuleStatus = 'healthy', malware: Color = color): Module {
  const defense = (n: number) => card(id + n, 'defense', color);
  const attached = {
    healthy: [],
    infected: [card(id + 100, 'malware', malware)],
    protected: [defense(200)],
    immunized: [defense(200), defense(300)],
  }[status];
  return { id, color, status, attached };
}

/** Player 0 is to move and holds only `playing`. */
function table(playing: Card | null, ...systems: Module[][]): GameState {
  return {
    players: systems.map((system, i) => ({ name: `P${i}`, hand: i === 0 && playing ? [playing] : [], system })),
    deck: [],
    discardPile: [],
    current: 0,
    winner: null,
    random: '0',
  };
}

const allCards = (s: GameState) => [
  ...s.deck,
  ...s.discardPile,
  ...s.players.flatMap((p) => [...p.hand, ...p.system.flatMap((m) => [moduleCard(m), ...m.attached])]),
];

suite('rejected actions', () => {
  const red = card(CARD, 'module', 'red');
  const malware = card(CARD, 'malware', 'red');
  const defense = card(CARD, 'defense', 'red');
  const attack: Action = { type: 'attack', card: CARD, module: 1 };
  const defend: Action = { type: 'defend', card: CARD, module: 1 };
  const steal: Action = { type: 'steal', card: CARD, module: 1 };
  const transplant: Action = { type: 'transplant', card: CARD, first: 1, second: 2 };
  const contagion = (...pairs: [number, number][]): Action => ({
    type: 'contagion',
    card: CARD,
    transfers: pairs.map(([from, to]) => ({ from, to })),
  });
  const twoInfected = table(
    operation('contagion'),
    [mod(1, 'red', 'infected'), mod(2, 'blue', 'infected')],
    [mod(3, 'red'), mod(4, 'blue')],
  );

  const cases: [string, Violation, Action, GameState][] = [
    ['repeated color', 'duplicateColor', { type: 'install', card: CARD }, table(red, [mod(1, 'red', 'infected')], [])],
    ['card not held', 'cardNotInHand', { type: 'install', card: 9 }, table(red, [], [])],
    ['wrong kind', 'wrongCardKind', { type: 'install', card: CARD }, table(malware, [], [])],
    ['wrong operation', 'wrongCardKind', steal, table(operation('transplant'), [], [mod(1, 'red')])],
    ['attack another color', 'colorMismatch', attack, table(malware, [], [mod(1, 'blue')])],
    ['attack an immune module', 'moduleImmunized', attack, table(malware, [], [mod(1, 'red', 'immunized')])],
    ['attack yourself', 'wrongOwner', attack, table(malware, [mod(1, 'red')], [])],
    ['attack nothing', 'moduleNotFound', attack, table(malware, [], [])],
    ['defend another color', 'colorMismatch', defend, table(defense, [mod(1, 'blue')], [])],
    ['defend an immune module', 'moduleImmunized', defend, table(defense, [mod(1, 'red', 'immunized')], [])],
    ['defend an opponent', 'wrongOwner', defend, table(defense, [], [mod(1, 'red')])],
    ['steal a repeated color', 'duplicateColor', steal, table(operation('steal'), [mod(2, 'red')], [mod(1, 'red')])],
    ['steal an immune module', 'moduleImmunized', steal, table(operation('steal'), [], [mod(1, 'red', 'immunized')])],
    ['steal from yourself', 'wrongOwner', steal, table(operation('steal'), [mod(1, 'red')], [])],
    ['transplant into a repeated color', 'duplicateColor', transplant,
      table(operation('transplant'), [mod(1, 'red'), mod(3, 'blue')], [mod(2, 'blue')])],
    ['the same, the other way', 'duplicateColor', transplant,
      table(operation('transplant'), [mod(2, 'blue')], [mod(1, 'red'), mod(3, 'blue')])],
    ['transplant an immune module', 'moduleImmunized', transplant,
      table(operation('transplant'), [mod(1, 'red')], [mod(2, 'blue', 'immunized')])],
    ['transplant within a system', 'wrongOwner', transplant,
      table(operation('transplant'), [mod(1, 'red'), mod(2, 'blue')], [])],
    ['contagion without transfers', 'incompleteContagion', contagion(), twoInfected],
    ['contagion leaving some behind', 'incompleteContagion', contagion([1, 3]), twoInfected],
    ['contagion to another color', 'colorMismatch', contagion([1, 4]), twoInfected],
    ['contagion repeating a module', 'invalidTransfer', contagion([1, 3], [1, 3]), twoInfected],
    ['contagion from a healthy module', 'invalidTransfer', contagion([1, 3]),
      table(operation('contagion'), [mod(1, 'red')], [mod(3, 'red')])],
    ['contagion to a protected module', 'invalidTransfer', contagion([1, 3]),
      table(operation('contagion'), [mod(1, 'red', 'infected')], [mod(3, 'red', 'protected')])],
    ['swap with yourself', 'invalidPlayer', { type: 'swapSystems', card: CARD, player: 0 }, table(operation('swapSystems'), [], [])],
    ['swap with nobody', 'invalidPlayer', { type: 'swapSystems', card: CARD, player: 2 }, table(operation('swapSystems'), [], [])],
    ['discard nothing', 'invalidDiscard', { type: 'discard', cards: [] }, table(red, [], [])],
    ['discard a card twice', 'invalidDiscard', { type: 'discard', cards: [CARD, CARD] }, table(red, [], [])],
    ['discard a card not held', 'cardNotInHand', { type: 'discard', cards: [9] }, table(red, [], [])],
    ['pass holding cards', 'handNotEmpty', { type: 'pass' }, table(red, [], [])],
    ['play after the end', 'gameOver', { type: 'install', card: CARD }, { ...table(red, [], []), winner: 1 }],
  ];
  for (const [name, violation, action, state] of cases) {
    test(name, () => {
      assert.equal(validate(action, state), violation);
      assert.throws(() => resolve(action, state), IllegalMove);
    });
  }
});

suite('turns', () => {
  test('the deck has 68 different cards', () => {
    assert.equal(new Set(standardDeck().map((c) => c.id)).size, 68);
  });

  test('needs two to six players', () => {
    for (const count of [0, 1, 7]) assert.throws(() => newGame(Array(count).fill('P'), 1), RangeError);
  });

  test('reshuffles the discard pile when the deck runs out', () => {
    const state = {
      ...table(card(CARD, 'malware', 'red'), [], []),
      deck: [card(1, 'malware', 'blue')],
      discardPile: [card(2, 'malware', 'green'), card(3, 'malware', 'yellow')],
    };
    const next = play({ type: 'discard', cards: [CARD] }, state);
    assert.equal(next.players[0]!.hand[0]!.id, 1);
    assert.equal(next.players[0]!.hand.length, 3);
    assert.equal(next.deck.length + next.discardPile.length, 1);
  });

  test('an infected module does not count, a fifth infected one does not hurt', () => {
    const three = [mod(1, 'blue'), mod(2, 'red'), mod(3, 'green', 'protected')];
    assert.equal(findWinner(table(null, [...three, mod(4, 'yellow', 'infected')], [])), null);
    assert.equal(findWinner(table(null, [...three, mod(4, 'wild'), mod(5, 'yellow', 'infected')], [])), 0);
  });

  test('whoever moved wins a tie, and an opponent can win from your move', () => {
    const full = (n: number) => [mod(n, 'blue'), mod(n + 1, 'red'), mod(n + 2, 'green'), mod(n + 3, 'yellow')];
    assert.equal(findWinner({ ...table(null, full(1), full(11)), current: 1 }), 1);
    const swapped = play({ type: 'swapSystems', card: CARD, player: 1 }, table(operation('swapSystems'), full(1), []));
    assert.equal(swapped.winner, 1);
  });

  test('a saved game continues identically and never changes the original', () => {
    let state = newGame(['A', 'B', 'C'], 9);
    let restored: GameState = JSON.parse(JSON.stringify(state));
    for (let i = 0; i < 200 && state.winner === null; i++) {
      const before = JSON.stringify(state);
      const next = play(decide(state), state);
      assert.equal(JSON.stringify(state), before);
      state = next;
      restored = play(decide(restored), restored);
    }
    assert.deepEqual(restored, state);
  });
});

test('bot games keep all cards, never repeat a color and finish', () => {
  for (let players = 2; players <= 6; players++) {
    for (let seed = 100; seed < 110; seed++) {
      let state = newGame(Array(players).fill('P'), seed);
      for (let turn = 0; state.winner === null; turn++) {
        assert.ok(turn < 2000, `seed ${seed} did not finish`);
        assert.ok(legalMoves(state).length > 0);
        state = play(decide(state), state);
        assert.equal(new Set(allCards(state).map((c) => c.id)).size, 68);
        assert.equal(allCards(state).length, 68);
        for (const { system } of state.players) assert.equal(new Set(system.map((m) => m.color)).size, system.length);
      }
    }
  }
});

test('the bot does not look at hidden cards', () => {
  for (let seed = 0; seed < 20; seed++) {
    let state = newGame(['A', 'B', 'C'], seed);
    for (let turn = 0; turn < 12 && state.winner === null; turn++) {
      const hidden: GameState = {
        ...state,
        deck: [...state.deck].reverse(),
        discardPile: [],
        players: state.players.map((p, i) => (i === state.current ? p : { ...p, hand: [] })),
      };
      const move = decide(state);
      assert.deepEqual(decide(hidden), move);
      state = play(move, state);
    }
  }
});
