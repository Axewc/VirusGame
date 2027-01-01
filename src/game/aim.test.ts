import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card, GameState, ModuleStatus } from '../engine/types.ts';
import { aimOf, type Effect } from './record.ts';
import { SKINS } from './skins.ts';
import { announce, whyNotHere } from './text.ts';

const effect = (type: Effect['type'], module: number, from: number, to = from, step = 0): Effect => ({ type, module, from, to, before: null, step });
const record = (action: Parameters<typeof aimOf>[0]['action'], ...effects: Effect[]) => ({ players: [1], action, cards: [], effects });

test('a play points at what it is going to change', () => {
  assert.equal(aimOf(record('attack', effect('infect', 5, 0))), 'module:5');
  assert.equal(aimOf(record('defend', effect('protect', 6, 1))), 'module:6');
  assert.equal(aimOf(record('steal', effect('move', 7, 2, 1))), 'module:7');
  assert.equal(aimOf(record('install', effect('install', 8, 1))), 'empty:1');
  assert.equal(aimOf(record('contagion', effect('cure', 3, 1), effect('infect', 4, 0))), 'module:4');
  // The one that is not theirs, if there is one.
  assert.equal(aimOf(record('transplant', effect('move', 2, 1, 0), effect('move', 9, 0, 1))), 'module:9');
  assert.equal(aimOf(record('swapSystems', effect('move', 2, 1, 3), effect('move', 9, 3, 1))), 'seat:3');
  assert.equal(aimOf(record('swapSystems', effect('move', 2, 1, 3))), 'seat:3');
});

test('some plays point nowhere', () => {
  for (const action of ['discard', 'forceDiscard', 'pass'] as const) assert.equal(aimOf(record(action)), null);
  assert.equal(aimOf(record('swapSystems')), null);
});

const state = (...systems: [color: 'blue' | 'red', status: ModuleStatus][][]): GameState => ({
  players: systems.map((system, i) => ({
    name: ['Tú', 'Bacilo', 'Fiebre'][i]!,
    hand: [],
    system: system.map(([color, status], j) => ({ id: i * 10 + j, color, status, attached: [] })),
  })),
  deck: [],
  discardPile: [],
  current: 0,
  winner: null,
  random: '1',
});
const virus: Card = { id: 90, kind: 'malware', color: 'blue' };
const cure: Card = { id: 91, kind: 'defense', color: 'blue' };
const steal: Card = { id: 92, kind: 'operation', operation: 'steal' };

test('touching what is no use says why, in words that agree', () => {
  const table = state([['blue', 'healthy']], [['red', 'healthy'], ['blue', 'immunized']]);
  const why = (card: Card, id: number, skin: keyof typeof SKINS = 'body') => whyNotHere(card, id, table, SKINS[skin]);
  assert.equal(why(virus, 0), 'Tiene que ser de un rival');
  assert.equal(why(steal, 0), 'Tiene que ser de un rival');
  assert.equal(why(virus, 10), 'No combina con Pulmones');
  // The id of the first card is 0, and the module of somebody else is not theirs to cure.
  assert.equal(why(cure, 10), 'Tiene que ser tuyo');
  assert.equal(why(cure, 10, 'workshop'), 'Tiene que ser tuya');
  assert.equal(why(virus, 11), 'Ya están inmunes');
  assert.equal(why(virus, 11, 'workshop'), 'Ya está garantizada');
  assert.equal(why(virus, 99), '');
});

test('the card of a rival is announced without telling what they throw away', () => {
  const table = state([['blue', 'healthy']], [], []);
  const say = (action: Parameters<typeof record>[0], cards: Card[], ...effects: Effect[]) =>
    announce({ ...record(action, ...effects), cards }, table, SKINS.body);
  assert.equal(say('attack', [virus], effect('infect', 20, 2)), 'Bacilo juega Virus de Pulmones');
  assert.equal(say('attack', [virus], effect('infect', 0, 0)), '¡Va contra ti! Virus de Pulmones');
  assert.equal(say('discard', [virus, cure]), 'Bacilo descarta 2 cartas');
  assert.equal(say('discard', [virus]), 'Bacilo descarta 1 carta');
  assert.equal(say('pass', []), '');
});
