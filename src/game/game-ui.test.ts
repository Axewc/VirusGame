import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Action, GameState } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { newGame, play } from '../engine/game.ts';
import { legalMoves } from '../engine/moves.ts';
import { SKINS } from './skins.ts';
import { describe as describeIn } from './text.ts';
import { narrow } from './targeting.ts';

test('one tap decides an attack', () => {
  const plays: Action[] = [
    { type: 'attack', card: 0, module: 1 },
    { type: 'attack', card: 0, module: 2 },
  ];
  assert.deepEqual([...narrow(plays, []).options], ['module:1', 'module:2']);
  assert.equal(narrow(plays, []).action, null);
  assert.equal(narrow(plays, ['module:2']).action, plays[1]);
});

test('a transplant takes two taps, in either order', () => {
  const plays: Action[] = [
    { type: 'transplant', card: 0, first: 1, second: 2 },
    { type: 'transplant', card: 0, first: 1, second: 3 },
    { type: 'transplant', card: 0, first: 4, second: 2 },
  ];
  assert.deepEqual([...narrow(plays, ['module:2']).options], ['module:1', 'module:4']);
  assert.equal(narrow(plays, ['module:2', 'module:4']).action, plays[2]);
});

test('every legal play can be reached by tapping', () => {
  for (let seed = 0; seed < 60; seed++) {
    let state = newGame(['Tú', 'B', 'C', 'D'], seed);
    while (state.winner === null) {
      for (const card of state.players[state.current]!.hand) {
        const plays = legalMoves(state).filter((m) => 'card' in m && m.card === card.id);
        if (plays.length === 0) continue;
        const pending = [[]] as Parameters<typeof narrow>[1][];
        const reached = new Set<Action>();
        while (pending.length > 0) {
          const picked = pending.pop()!;
          const { action, options } = narrow(plays, picked);
          assert.ok(action || options.size > 0, 'stuck without a play or anything to tap');
          if (action) reached.add(action);
          else if (picked.length < 6) for (const option of options) pending.push([...picked, option]);
        }
        const types = new Set([...reached].map((a) => a.type));
        assert.equal(types.size, 1);
        if (plays[0]!.type !== 'contagion') assert.equal(reached.size, plays.length);
      }
      state = play(decide(state), state);
    }
  }
});

test('describes moves from where you sit', () => {
  const describe = (action: Action, state: GameState, viewer: number) =>
    describeIn(action, state, viewer, SKINS.systems);
  const module = (id: number, color: 'blue' | 'red') => ({ id, color, status: 'healthy', attached: [] }) as const;
  const state: GameState = {
    players: [
      { name: 'Tú', hand: [], system: [module(1, 'blue')] },
      { name: 'Kernel', hand: [], system: [module(2, 'red')] },
    ],
    deck: [],
    discardPile: [],
    current: 0,
    winner: null,
    random: '0',
  };
  assert.equal(describe({ type: 'attack', card: 0, module: 2 }, state, 0), 'Infectaste Procesador de Kernel');
  const theirs = { ...state, current: 1 };
  assert.equal(describe({ type: 'attack', card: 0, module: 1 }, theirs, 0), 'Infectó tu Nube');
  assert.equal(describe({ type: 'defend', card: 0, module: 2 }, theirs, 0), 'Protegió su Procesador');
  assert.equal(describe({ type: 'swapSystems', card: 0, player: 0 }, theirs, 0), 'Cambió de sistema contigo');
  assert.equal(
    describeIn({ type: 'defend', card: 0, module: 2 }, theirs, 0, SKINS.body),
    'Vacunó su Corazón',
  );
});

test('every skin has a name for each rival', () => {
  for (const skin of Object.values(SKINS)) assert.equal(new Set(skin.rivals).size, 5);
});
