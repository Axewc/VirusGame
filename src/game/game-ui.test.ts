import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Action, Card, Color, GameState, Module, ModuleStatus } from '../engine/types.ts';
import { decide } from '../engine/bot.ts';
import { newGame, play } from '../engine/game.ts';
import { legalMoves } from '../engine/moves.ts';
import { SKINS } from './skins.ts';
import { describe as describeIn, effectOf, moduleLabel, shortfall, whyNot } from './text.ts';
import { narrow } from './targeting.ts';
import { advance } from './turn.ts';

test('every theme tells its own story, and briefly', () => {
  const skins = Object.values(SKINS);
  for (const { story, epilogue } of skins) {
    assert.ok(story.split('. ').length <= 4, story);
    assert.ok(story.length <= 200, story);
    assert.ok(epilogue.length <= 42, epilogue);
  }
  assert.equal(new Set(skins.flatMap(({ story, epilogue }) => [story, epilogue])).size, skins.length * 2);
});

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
        const kinds = (all: Iterable<Action>) =>
          new Set([...all].map((a) => (a.type === 'contagion' ? a.transfers.map((t) => `${t.from}>${t.to}`).sort().join() : a)));
        assert.equal(kinds(reached).size, kinds(plays).size);
      }
      state = play(decide(state), state);
    }
  }
});

test('a contagion goes from and to where it was tapped', () => {
  const pairs = (...transfers: [number, number][]): Action => ({
    type: 'contagion',
    card: 0,
    transfers: transfers.map(([from, to]) => ({ from, to })),
  });
  const plays = [pairs([1, 3], [2, 4]), pairs([1, 4], [2, 3]), pairs([2, 3], [1, 4])];
  assert.deepEqual([...narrow(plays, []).options], ['module:1', 'module:2']);
  assert.deepEqual([...narrow(plays, ['module:1']).options], ['module:3', 'module:4']);
  assert.equal(narrow(plays, ['module:1', 'module:4']).action, plays[1]);
  assert.equal(narrow(plays, ['module:1', 'module:3']).action, plays[0]);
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
  assert.equal(describe({ type: 'attack', card: 0, module: 2 }, state, 0), 'Infectaste el Procesador de Kernel');
  const theirs = { ...state, current: 1 };
  assert.equal(describe({ type: 'attack', card: 0, module: 1 }, theirs, 0), 'Infectó tu Nube');
  assert.equal(describe({ type: 'defend', card: 0, module: 2 }, theirs, 0), 'Protegió su Procesador');
  assert.equal(describe({ type: 'swapSystems', card: 0, player: 0 }, theirs, 0), 'Cambió de sistema contigo');
  assert.equal(
    describeIn({ type: 'defend', card: 0, module: 2 }, theirs, 0, SKINS.body),
    'Vacunó su Corazón',
  );
});

test('a module says which malware it has when it is not its own', () => {
  const infected = (color: 'red' | 'wild') =>
    ({ id: 1, color: 'wild', status: 'infected', attached: [{ id: 2, kind: 'malware', color }] }) as const;
  assert.equal(moduleLabel(infected('red'), SKINS.systems), 'Comodín, infectado con malware de Procesador');
  assert.equal(moduleLabel(infected('wild'), SKINS.systems), 'Comodín, infectado');
});

test('every skin has a name for each rival', () => {
  for (const skin of Object.values(SKINS)) assert.equal(new Set(skin.rivals).size, 5);
});

const put = (id: number, color: Color, status: ModuleStatus = 'healthy'): Module => ({
  id,
  color,
  status,
  attached: status === 'infected' ? [{ id: id + 50, kind: 'malware', color }] : [],
});
const seated = (mine: Module[], theirs: Module[], hand: Card[] = []): GameState => ({
  players: [
    { name: 'Tú', hand, system: mine },
    { name: 'Kernel', hand: [], system: theirs },
  ],
  deck: [],
  discardPile: [],
  current: 0,
  winner: null,
  random: '0',
});

test('sentences agree with each name', () => {
  const { systems, body } = SKINS;
  const state = seated([put(1, 'blue')], [put(2, 'blue', 'protected'), put(3, 'red', 'protected')]);
  assert.equal(describeIn({ type: 'attack', card: 0, module: 2 }, state, 0, systems), 'Desprotegiste la Nube de Kernel');
  assert.equal(describeIn({ type: 'attack', card: 0, module: 2 }, state, 0, body), 'Anulaste la vacuna de los Pulmones de Kernel');
  assert.equal(describeIn({ type: 'attack', card: 0, module: 3 }, state, 0, body), 'Anulaste la vacuna del Corazón de Kernel');
  assert.equal(describeIn({ type: 'defend', card: 0, module: 1 }, state, 0, body), 'Vacunaste tus Pulmones');
  assert.equal(describeIn({ type: 'attack', card: 0, module: 3 }, state, 0, systems, true), 'Desproteger el Procesador de Kernel');
  assert.equal(effectOf({ type: 'attack', card: 0, module: 3 }, state, body), 'Anular la vacuna');
  assert.equal(effectOf({ type: 'defend', card: 0, module: 1 }, state, systems), 'Proteger');
  assert.equal(moduleLabel(put(1, 'blue', 'infected'), systems), 'Nube, infectada');
  assert.equal(moduleLabel(put(1, 'blue', 'immunized'), body), 'Pulmones, inmunes');
});

test('a card that cannot be played says the one reason', () => {
  const why = (face: object, mine: Module[], theirs: Module[]) => {
    const card = { id: 9, ...face } as Card;
    const state = seated(mine, theirs, [card]);
    assert.equal(legalMoves(state).some((m) => 'card' in m && m.card === 9), false);
    return whyNot(card, state, SKINS.systems);
  };
  const op = (operation: string) => ({ kind: 'operation', operation });
  assert.equal(why({ kind: 'module', color: 'blue' }, [put(1, 'blue')], []), 'Ya tienes la Nube');
  assert.equal(why({ kind: 'malware', color: 'blue' }, [], [put(1, 'red')]), 'Ningún rival tiene Nube ni Comodín');
  assert.equal(why({ kind: 'malware', color: 'wild' }, [], []), 'Ningún rival tiene módulos');
  assert.equal(why({ kind: 'malware', color: 'red' }, [], [put(1, 'red', 'immunized')]), 'Solo quedan módulos inmunes');
  const mixed = [put(1, 'red', 'immunized'), put(2, 'blue')];
  assert.equal(why({ kind: 'malware', color: 'red' }, [], mixed), 'Lo que puede infectar ya es inmune');
  assert.equal(why({ kind: 'defense', color: 'red' }, [put(1, 'blue')], []), 'No tienes Procesador ni Comodín');
  assert.equal(why({ kind: 'defense', color: 'red' }, [put(1, 'red', 'immunized')], []), 'Lo que puede defender ya es inmune');
  assert.equal(why(op('steal'), [put(1, 'red')], [put(2, 'red')]), 'Ya tienes los que podrías robar');
  assert.equal(why(op('contagion'), [put(1, 'red')], [put(2, 'red')]), 'No tienes malware que pasar');
  assert.equal(why(op('contagion'), [put(1, 'red', 'infected')], [put(2, 'blue')]), 'Ningún rival lo puede recibir');
  assert.equal(why(op('transplant'), [], [put(2, 'blue')]), 'No hay módulos que se puedan cambiar');
});

test('a defeat tells what was really missing', () => {
  const left = (...system: Module[]) => shortfall(system, SKINS.systems);
  const three = [put(1, 'red'), put(2, 'green'), put(3, 'yellow')];
  assert.equal(left(...three, put(4, 'blue', 'infected')), 'Te faltó curar tu Nube');
  assert.equal(left(...three), 'Te faltó un módulo');
  assert.equal(left(...three.slice(1)), 'Te faltaron 2 módulos');
  assert.equal(left(...three.slice(1), put(4, 'blue', 'infected')), 'Te faltaron 2 módulos sanos');
  assert.equal(left(...three, put(4, 'blue', 'infected'), put(5, 'wild', 'infected')), 'Te faltó curar un módulo');
  assert.equal(shortfall([...three, put(4, 'blue', 'infected')], SKINS.body), 'Te faltó curar tus Pulmones');
});

test('the workshop speaks of its parts in the feminine', () => {
  const { workshop } = SKINS;
  const state = seated(
    [put(1, 'blue', 'infected')],
    [put(2, 'blue', 'protected'), put(3, 'green'), put(4, 'red', 'infected')],
  );
  const say = (action: Action, proposing = false) => describeIn(action, state, 0, workshop, proposing);
  assert.equal(say({ type: 'attack', card: 0, module: 2 }), 'Rompiste el sello de la Pantalla de Kernel');
  assert.equal(say({ type: 'attack', card: 0, module: 3 }), 'Infestaste el Ventilador de Kernel');
  assert.equal(say({ type: 'attack', card: 0, module: 3 }, true), 'Infestar el Ventilador de Kernel');
  assert.equal(say({ type: 'attack', card: 0, module: 4 }), 'Destruiste la Batería de Kernel');
  assert.equal(say({ type: 'defend', card: 0, module: 1 }), 'Reparaste tu Pantalla');
  assert.equal(say({ type: 'steal', card: 0, module: 3 }), 'Embargaste el Ventilador de Kernel');
  assert.equal(say({ type: 'swapSystems', card: 0, player: 1 }), 'Cambiaste tu orden con Kernel');
  assert.equal(effectOf({ type: 'attack', card: 0, module: 2 }, state, workshop), 'Romper el sello');
  assert.equal(moduleLabel(put(1, 'blue', 'infected'), workshop), 'Pantalla, infestada');
  assert.equal(moduleLabel(put(1, 'green', 'immunized'), workshop), 'Ventilador, garantizado');
  const three = [put(1, 'red'), put(2, 'green'), put(3, 'yellow')];
  const left = (...system: Module[]) => shortfall(system, workshop);
  assert.equal(left(...three, put(4, 'blue', 'infected')), 'Te faltó reparar tu Pantalla');
  assert.equal(left(...three), 'Te faltó una pieza');
  assert.equal(left(...three.slice(1), put(4, 'blue', 'infected')), 'Te faltaron 2 piezas sanas');
  assert.equal(left(...three, put(4, 'blue', 'infected'), put(5, 'wild', 'infected')), 'Te faltó reparar una pieza');
});

test('the workshop never says a word of another theme', () => {
  const { workshop } = SKINS;
  const said = new Set<string>();
  const values = (item: unknown): void => {
    if (typeof item === 'string') said.add(item);
    else if (item && typeof item === 'object') Object.values(item).forEach(values);
  };
  values({ ...workshop, id: '' });
  for (let seed = 0; seed < 40; seed++) {
    let state = newGame(['Tú', ...workshop.rivals.slice(0, 3)], seed);
    while (state.winner === null) {
      const legal = legalMoves(state);
      for (const card of state.players[state.current]!.hand) {
        if (!legal.some((m) => 'card' in m && m.card === card.id)) said.add(whyNot(card, state, workshop));
      }
      const action = decide(state);
      for (const viewer of [state.current, (state.current + 1) % 4]) said.add(describeIn(action, state, viewer, workshop));
      said.add(effectOf(action, state, workshop));
      state = play(action, state);
    }
    for (const player of state.players) said.add(shortfall(player.system, workshop));
  }
  assert.ok(said.size > 200);
  for (const text of said) {
    assert.doesNotMatch(text, /módulo|sistema|malware|infect|vacun|órgano|undefined/i);
    assert.doesNotMatch(text, /\b(un|los|ningún) (pieza|plaga|orden)|piezas \w+os\b/i);
  }
});

test('a seal that a rival breaks leaves its remains until your next play', () => {
  const card: Card = { id: 90, kind: 'malware', color: 'red' };
  const sealed: Module = { ...put(1, 'red', 'protected'), attached: [{ id: 51, kind: 'defense', color: 'red' }] };
  const spare: Card = { id: 91, kind: 'module', color: 'green' };
  const deck: Card[] = [1, 2, 3, 4].map((n) => ({ id: 100 + n, kind: 'defense', color: 'blue' }));
  const start = seated([sealed], [put(2, 'blue')], [spare]);
  const game = { ...start, deck, current: 1, players: [start.players[0]!, { ...start.players[1]!, hand: [card] }] };
  const broke = advance({ game, notes: ['', ''] }, { type: 'attack', card: 90, module: 1 }, SKINS.workshop)!;
  assert.deepEqual(broke.session.broken, [1]);
  const after = advance(broke.session, { type: 'install', card: 91 }, SKINS.workshop)!;
  assert.deepEqual(after.session.broken, []);
});
