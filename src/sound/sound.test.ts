import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Effect, PlayRecord } from '../game/record.ts';
import { cuesOf, isAttack } from './cues.ts';
import { SOUND as SYSTEMS, STAGGER } from '../ui/systems/timing.ts';
import { SOUND as WORKSHOP } from '../ui/workshop/timing.ts';
import { SOUNDS, waveOf } from './waves.ts';

const ANDEN = { ...SYSTEMS, stagger: STAGGER };

const effect = (type: Effect['type'], more: Partial<Effect> = {}): Effect => ({ type, module: 1, from: 0, to: 0, before: null, step: 0, ...more });
const record = (effects: Effect[], more: Partial<PlayRecord> = {}): PlayRecord => ({
  players: [1],
  action: 'attack' as PlayRecord['action'],
  cards: [],
  effects,
  ...more,
});

test('every sound is short, audible, never too loud, and starts and ends in silence', () => {
  for (const sound of SOUNDS) {
    const wave = waveOf(sound, 44100);
    const loudest = Math.max(...wave.map(Math.abs));
    assert.ok(loudest > 0.3 && loudest <= 0.8, `${sound}: ${loudest}`);
    assert.ok(wave.length <= 1.6 * 44100, sound);
    assert.ok(Math.abs(wave[0]!) < 0.1 && Math.abs(wave.at(-1)!) < 0.001, sound);
    assert.deepEqual(waveOf(sound, 44100), wave);
  }
});

test('what falls is heard as it leaves, and the rest as it arrives', () => {
  const play = record([effect('destroy'), effect('protect', { module: 2 })]);
  assert.deepEqual(cuesOf(play, 'leaving', ANDEN), [{ sound: 'drop', at: 0 }]);
  assert.deepEqual(cuesOf(play, 'arriving', ANDEN), [{ sound: 'bar', at: 0 }]);
  assert.deepEqual(cuesOf(play, 'reading', ANDEN), []);
  assert.deepEqual(cuesOf(record([effect('install'), effect('move')]), 'arriving', ANDEN), []);
});

test('each pair of a contagion is heard once, one after another', () => {
  const pairs = record([effect('cure'), effect('infect', { module: 2 }), effect('cure', { module: 3, step: 1 }), effect('infect', { module: 4, step: 1 })], { action: 'contagion' });
  assert.deepEqual(cuesOf(pairs, 'arriving', ANDEN), [{ sound: 'shutter', at: 0 }, { sound: 'shutter', at: 120 }]);
  assert.equal(cuesOf(pairs, 'arriving', ANDEN, true).length, 1);
});

test('only what a rival does to the person is an attack', () => {
  assert.ok(isAttack(record([effect('infect')])));
  assert.ok(isAttack(record([effect('move', { to: 2 })])));
  assert.ok(isAttack(record([], { action: 'forceDiscard' })));
  assert.ok(!isAttack(record([effect('infect', { from: 2, to: 2 })])));
  assert.ok(!isAttack(record([effect('cure')], { players: [0] })));
});

test('the workshop hears legs where malware arrives, and the bell when everything closes', () => {
  const moves = record([effect('cure'), effect('infect', { module: 2 })], { action: 'contagion' });
  assert.deepEqual(cuesOf(moves, 'arriving', WORKSHOP), [{ sound: 'legs', at: 0 }]);
  assert.deepEqual(cuesOf(record([effect('cure')]), 'arriving', WORKSHOP), [{ sound: 'stamp', at: 0 }]);
  const closed = record([], { action: 'forceDiscard' });
  assert.deepEqual(cuesOf(closed, 'arriving', WORKSHOP), [{ sound: 'bell', at: 0 }]);
  assert.deepEqual(cuesOf(closed, 'arriving', ANDEN), []);
});
