import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Color, Module, Player } from '../../engine/types.ts';
import type { Effect, PlayRecord } from '../../game/record.ts';
import { SKINS } from '../../game/skins.ts';
import { advance } from '../../game/turn.ts';
import { cuesOf } from '../../sound/cues.ts';
import { waveOf } from '../../sound/waves.ts';
import { curve, settle, shake, thrown, travel, type Frames } from '../curves.ts';
import { closingOf, promptOf } from './prompt.ts';
import { blowOn, endOf, FINALE, leadOf, SOUND, startOf, stopOf, THROW, timingOf } from './timing.ts';
import { EVERY_LINE, lineOf, NOTHING_SAID, voiceOf, type Said } from './voices.ts';

const plant = (id: number, color: Color = 'blue', status: Module['status'] = 'healthy'): Module => ({ id, color, status, attached: [] });
const seat = (name: string, ...system: Module[]): Player => ({ name, hand: [], system });
const effect = (type: Effect['type'], module: number, from: number, to = from, step = 0): Effect => ({ type, module, from, to, step, before: null });
const play = (action: PlayRecord['action'], by: number, effects: Effect[], tense = false): PlayRecord => ({
  action,
  players: [by],
  cards: [{ id: 0, kind: 'malware', color: 'blue' }],
  effects,
  tense,
});

test('every curve moves forward in time and ends where it should', () => {
  const ends: [Frames, number][] = [
    [settle(50, 200, 0.5, 1), 1],
    [travel(20, 300, -40, 0, { arc: 30 }), 0],
    [shake(0, 200, 4), 0],
    [thrown(0, 300, -100, 900), -30 + 40.5],
    [[[0, 1]], 1],
  ];
  for (const [frames, end] of ends) {
    const { inputRange, outputRange } = curve(frames);
    assert.ok(inputRange.length >= 2 && inputRange.length === outputRange.length);
    inputRange.forEach((at, i) => assert.ok(i === 0 || at >= inputRange[i - 1]!));
    assert.ok(Math.abs(outputRange.at(-1)! - end) < 1e-9);
  }
});

test('the table stops longer if the blow is yours, and longest near the end', () => {
  const theirs = play('attack', 1, [effect('infect', 5, 2)]);
  const yours = play('attack', 1, [effect('infect', 5, 0)]);
  const last = play('attack', 1, [effect('infect', 5, 2)], true);
  assert.ok(stopOf(theirs) < stopOf(yours) && stopOf(yours) < stopOf(last));
});

test('no phase ends before what moves in it', () => {
  const plays = [
    play('attack', 0, [effect('destroy', 5, 1)]),
    play('attack', 2, [effect('unprotect', 5, 0)]),
    play('contagion', 0, [effect('cure', 1, 0), effect('infect', 5, 1), effect('cure', 2, 0, 0, 1), effect('infect', 6, 2, 2, 1)]),
    play('swapSystems', 0, [1, 2, 3, 4, 5].map((id) => effect('move', id, id % 2, 1 - (id % 2)))),
    play('discard', 0, []),
  ];
  for (const record of plays) {
    const { leave, arrive } = timingOf(record);
    for (const e of record.effects) assert.ok(endOf(record, e) <= (e.type === 'destroy' ? leave : arrive), `${record.action} ${e.type}`);
    assert.ok(leave >= leadOf(record) && leave + arrive < 1400);
  }
});

test('a stone of yours lands before it breaks anything, and bounces one house after another', () => {
  const squash = play('attack', 0, [effect('destroy', 5, 1)]);
  assert.equal(startOf(squash, squash.effects[0]!), THROW);
  assert.equal(blowOn(squash, 1, true), THROW);
  assert.equal(blowOn(squash, 1, false), null);
  assert.equal(blowOn(squash, 0, true), null);
  const bounce = play('contagion', 0, [effect('infect', 5, 1), effect('infect', 6, 2, 2, 1)]);
  assert.ok(startOf(bounce, bounce.effects[0]!) < startOf(bounce, bounce.effects[1]!));
});

test('each blow is heard when it is seen', () => {
  const squash = play('attack', 0, [effect('destroy', 5, 1)]);
  assert.deepEqual(cuesOf(squash, 'leaving', SOUND), [{ sound: 'crush', at: THROW }, { sound: 'toss', at: 0 }]);
  const grow = play('install', 0, [effect('install', 0, 0)]);
  assert.deepEqual(cuesOf(grow, 'arriving', SOUND), [{ sound: 'sprout', at: 0 }]);
  assert.deepEqual(cuesOf(grow, 'arriving', SOUND, true), []);
  // The last note is written in the wave: the roof has to land with it.
  const wave = waveOf('full', 22050);
  const loud = (from: number, to: number) => {
    const part = wave.slice(Math.round((from / 1600) * wave.length), Math.round((to / 1600) * wave.length));
    return Math.max(...part.map(Math.abs));
  };
  assert.ok(loud(FINALE.lands, FINALE.lands + 60) > 2 * loud(FINALE.lands - 80, FINALE.lands - 10));
});

const names = ['Tú', 'Laja', 'Risco', 'Grava', 'Cascajo', 'Guija'];
const quiet = names.map((name) => seat(name));

test('rivals speak when it is against you, and otherwise only now and then', () => {
  let said: Said = { ...NOTHING_SAID, quiet: 0 };
  const heard = Array.from({ length: 12 }, () => {
    const next = voiceOf(play('install', 1, [effect('install', 3, 1)]), quiet, said);
    said = next.said;
    return next.voice;
  });
  assert.equal(heard.filter(Boolean).length, 3);
  for (let i = 0; i < 4; i++) {
    const next = voiceOf(play('attack', 2, [effect('infect', 3, 0)]), quiet, said);
    said = next.said;
    assert.equal(next.voice?.seat, 2);
  }
  assert.ok(voiceOf(play('forceDiscard', 5, []), quiet, said).voice);
});

test('nobody speaks for you, nor over the end', () => {
  const said = { ...NOTHING_SAID, quiet: 9 };
  assert.equal(voiceOf(play('install', 0, [effect('install', 3, 0)]), quiet, said).voice, null);
  assert.equal(voiceOf(play('pass', 1, []), quiet, said).voice, null);
  assert.equal(voiceOf(play('attack', 0, [effect('infect', 3, 4)]), quiet, said).voice?.seat, 4);
  const full = quiet.map((p, i) => (i === 1 ? seat('Laja', ...[1, 2, 3, 4].map((id) => plant(id))) : p));
  assert.equal(voiceOf(play('install', 1, [effect('install', 4, 1)]), full, said).voice, null);
});

test('each rival warns once that one plant is missing', () => {
  const close = quiet.map((p, i) => (i === 2 ? seat('Risco', plant(1), plant(2), plant(3)) : p));
  const grow = play('install', 2, [effect('install', 3, 2)]);
  const first = voiceOf(grow, close, { ...NOTHING_SAID, quiet: 0 });
  assert.equal(first.voice?.text, 'Falta poco.');
  assert.equal(voiceOf(grow, close, first.said).voice, null);
});

test('lines are short, different from one time to the next, and never tell what a card does', () => {
  for (const line of EVERY_LINE) {
    assert.ok(line.length <= 31, line);
    assert.doesNotMatch(line, /módulo|malware|infect|virus|órgano|vacun/i);
  }
  for (const rival of [1, 2, 3, 4, 5]) for (const mood of ['hit', 'hurt', 'grow', 'trick'] as const) assert.notEqual(lineOf(rival, mood, 0), lineOf(rival, mood, 1));
});

test('the message counts the stones of the round and of the game', () => {
  const at = { players: quiet, notes: names.map(() => ''), current: 0, told: '', picking: { picked: [] }, proposal: '', reason: '', aside: '', record: null, selectedCard: undefined, step: 'idle' } as const;
  const detail = (stones: number, roofs: number) => promptOf({ ...at, round: { stones, roofs } }, SKINS.glass).detail;
  assert.equal(detail(1, 2), '');
  assert.equal(detail(2, 1), 'Van 2 contra ti. Te queda 1 techo');
  assert.equal(detail(3, 0), 'Van 3 contra ti. No te queda ningún techo');
  assert.equal(closingOf(undefined), '');
  assert.match(closingOf(0), /^Nadie/);
  assert.match(closingOf(1), /una pedrada$/);
  assert.match(closingOf(3), /3 pedradas$/);
});

test('stones against the person are counted, and not in games that were not', () => {
  const deck = [1, 2, 3, 4].map((n) => ({ id: 100 + n, kind: 'defense', color: 'blue' }) as const);
  const stone = { id: 0, kind: 'malware', color: 'blue' } as const;
  const players = [seat('Tú', plant(5)), { ...seat('Laja'), hand: [stone] }];
  const game = { players, deck, discardPile: [], current: 1, winner: null, random: 5n } as never;
  const attack = { type: 'attack', card: 0, module: 5 } as const;
  assert.equal(advance({ game, notes: ['', ''], pelted: 2 }, attack, SKINS.glass)!.session.pelted, 3);
  assert.equal(advance({ game, notes: ['', ''] }, attack, SKINS.glass)!.session.pelted, undefined);
});

test('the round remembers stones and stolen plants until your next play, also through a lost turn', () => {
  const deck = Array.from({ length: 9 }, (_, n) => ({ id: 100 + n, kind: 'defense', color: 'red' }) as const);
  const steal = { id: 0, kind: 'operation', operation: 'steal' } as const;
  const swap = { id: 1, kind: 'operation', operation: 'transplant' } as const;
  const spare = { id: 2, kind: 'module', color: 'yellow' } as const;
  const start = (hand: Player['hand'], current: number, mine: Player['hand'] = [spare]) =>
    ({ players: [{ ...seat('Tú', plant(5), plant(6, 'green')), hand: mine }, { ...seat('Laja', plant(7, 'red')), hand }], deck, discardPile: [], current, winner: null, random: 5n }) as never;
  const session = { game: start([steal], 1), notes: ['', ''], round: { stones: 2, lost: 0 } };
  const robbed = advance(session, { type: 'steal', card: 0, module: 5 }, SKINS.glass)!.session;
  assert.deepEqual(robbed.round, { stones: 2, lost: 1 });
  assert.deepEqual(advance(robbed, { type: 'install', card: 2 }, SKINS.glass)!.session.round, { stones: 0, lost: 0 });
  const even = advance({ ...session, game: start([swap], 1) }, { type: 'transplant', card: 1, first: 5, second: 7 }, SKINS.glass);
  assert.deepEqual(even!.session.round, { stones: 2, lost: 0 });
  const idle = advance({ ...session, game: start([steal], 0, []) }, { type: 'pass' }, SKINS.glass);
  assert.deepEqual(idle!.session.round, { stones: 2, lost: 0 });
});

test('the ironwork is heard when it lands', () => {
  const iron = play('defend', 0, [effect('immunize', 5, 0)]);
  assert.deepEqual(cuesOf(iron, 'arriving', SOUND), [{ sound: 'iron', at: 150 }]);
});
