import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Action, Card, GameState, Module, ModuleStatus } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { newGame, play } from '../engine/game.ts';
import { timingOf } from '../ui/systems/timing.ts';
import { recordOf } from './record.ts';
import { SKINS } from './skins.ts';
import { advance, HUMAN, tell, type Session } from './turn.ts';

const skin = SKINS.systems;
const module = (id: number, color: Module['color'], status: ModuleStatus = 'healthy'): Module => ({
  id,
  color,
  status,
  attached: status === 'healthy' ? [] : [{ id: id + 50, kind: status === 'infected' ? 'malware' : 'defense', color }],
});
const card = (id: number, face: object) => ({ id, ...face }) as Card;
const filler = [90, 91, 92, 93, 94, 95, 96, 97, 98].map((id) => card(id, { kind: 'malware', color: 'red' }));

function table(hand: Card[], mine: Module[], theirs: Module[], current = 0): GameState {
  const seats = [
    { name: 'Tú', hand: [] as Card[], system: mine },
    { name: 'Kernel', hand: [] as Card[], system: theirs },
  ];
  seats[current]!.hand = hand;
  return { players: seats, deck: filler, discardPile: [], current, winner: null, random: '1' };
}
const effectsOf = (action: Action, state: GameState) =>
  recordOf(action, state, play(action, state)).effects.map((e) => [e.type, e.module, e.from, e.to, e.step]);

test('a record tells what each play did', () => {
  const malware = card(70, { kind: 'malware', color: 'blue' });
  const defense = card(71, { kind: 'defense', color: 'blue' });
  const attack: Action = { type: 'attack', card: 70, module: 1 };
  const defend: Action = { type: 'defend', card: 71, module: 1 };
  assert.deepEqual(effectsOf(attack, table([malware], [], [module(1, 'blue')])), [['infect', 1, 1, 1, 0]]);
  assert.deepEqual(effectsOf(attack, table([malware], [], [module(1, 'blue', 'protected')])), [['unprotect', 1, 1, 1, 0]]);
  assert.deepEqual(effectsOf(attack, table([malware], [], [module(1, 'blue', 'infected')])), [['destroy', 1, 1, 1, 0]]);
  assert.deepEqual(effectsOf(defend, table([defense], [module(1, 'blue')], [])), [['protect', 1, 0, 0, 0]]);
  assert.deepEqual(effectsOf(defend, table([defense], [module(1, 'blue', 'protected')], [])), [['immunize', 1, 0, 0, 0]]);
  assert.deepEqual(effectsOf(defend, table([defense], [module(1, 'blue', 'infected')], [])), [['cure', 1, 0, 0, 0]]);
  const op = (operation: string) => card(72, { kind: 'operation', operation });
  assert.deepEqual(
    effectsOf({ type: 'swapSystems', card: 72, player: 1 }, table([op('swapSystems')], [module(1, 'blue')], [module(2, 'red')])),
    [['move', 1, 0, 1, 0], ['move', 2, 1, 0, 0]],
  );
  const spread = table(
    [op('contagion')],
    [module(1, 'blue', 'infected'), module(2, 'red', 'infected')],
    [module(3, 'blue'), module(4, 'red')],
  );
  const contagion: Action = { type: 'contagion', card: 72, transfers: [{ from: 2, to: 4 }, { from: 1, to: 3 }] };
  assert.deepEqual(effectsOf(contagion, spread), [
    ['cure', 2, 0, 0, 0],
    ['infect', 4, 1, 1, 0],
    ['cure', 1, 0, 0, 1],
    ['infect', 3, 1, 1, 1],
  ]);
});

test('records account for every change in whole games', () => {
  for (let seed = 0; seed < 80; seed++) {
    let state = newGame(['Tú', 'B', 'C', 'D'], seed);
    while (state.winner === null) {
      const action = decide(state);
      const after = play(action, state);
      const { effects, cards } = recordOf(action, state, after);
      const seen = new Map(effects.map((e) => [e.module, e]));
      assert.equal(seen.size, effects.length, 'one effect per module');
      assert.equal(cards.length, 'cards' in action ? action.cards.length : action.type === 'pass' ? 0 : 1);
      const before = new Map(state.players.flatMap((p, i) => p.system.map((m) => [m.id, `${i} ${m.status}`])));
      const now = new Map(after.players.flatMap((p, i) => p.system.map((m) => [m.id, `${i} ${m.status}`])));
      for (const id of new Set([...before.keys(), ...now.keys()])) {
        assert.equal(before.get(id) !== now.get(id), seen.has(id), `module ${id}`);
      }
      state = after;
    }
  }
});

const session = (game: GameState): Session => ({ game, notes: game.players.map(() => '') });

test('lost turns in a row are one play', () => {
  const state = table([], [], [], 1);
  const three: GameState = {
    ...state,
    players: [
      { name: 'Tú', hand: [filler[0]!], system: [] },
      { name: 'Kernel', hand: [], system: [] },
      { name: 'Pixel', hand: [], system: [] },
    ],
  };
  const lost = advance(session(three), { type: 'pass' }, skin)!;
  assert.deepEqual(lost.record.players, [1, 2]);
  assert.equal(lost.session.game.current, HUMAN);
  assert.equal(tell(lost.record, lost.session), 'Kernel y Pixel perdieron el turno');

  const withMe = { ...three, players: three.players.map((p, i) => ({ ...p, hand: i === 1 ? [filler[0]!] : [] })), current: 2 };
  const both = advance(session(withMe), { type: 'pass' }, skin)!;
  assert.equal(tell(both.record, both.session), 'Pixel y tú perdieron el turno');
  assert.equal(both.session.game.current, 1);
});

test('remembers what rivals changed since your last play', () => {
  const attack: Action = { type: 'attack', card: 70, module: 1 };
  const theirs = table([card(70, { kind: 'malware', color: 'blue' })], [module(1, 'blue')], [], 1);
  const hit = advance(session(theirs), attack, skin)!.session;
  assert.deepEqual(hit.changed, [1]);
  assert.equal(tell(advance(session(theirs), attack, skin)!.record, hit), 'Kernel infectó tu Nube');
  const mine = hit.game.players[0]!.hand;
  const back = { ...hit, game: { ...hit.game, players: hit.game.players.map((p, i) => (i ? p : { ...p, hand: filler.slice(6) })) } };
  assert.equal(mine.length, 0);
  assert.deepEqual(advance(back, { type: 'discard', cards: [96] }, skin)!.session.changed, []);
  assert.equal(advance(hit, attack, skin), null, 'a repeated tap does nothing');
});

test('there is time for everything that moves', () => {
  const swap = table([card(72, { kind: 'operation', operation: 'swapSystems' })], [module(1, 'blue')], [], 1);
  const action: Action = { type: 'swapSystems', card: 72, player: 0 };
  assert.deepEqual(timingOf(recordOf(action, swap, play(action, swap))), { leave: 210, arrive: 210 });
  const pass: Action = { type: 'pass' };
  const empty = table([], [], [], 1);
  assert.deepEqual(timingOf(recordOf(pass, empty, play(pass, empty))), { leave: 0, arrive: 0 });
});
