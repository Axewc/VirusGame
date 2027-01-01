import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card, Player } from '../../engine/types.ts';
import { SKINS } from '../../game/skins.ts';
import { layoutOf, SMALLEST_BAND } from './layout.ts';
import { promptOf } from './prompt.ts';

const screens = [
  [375, 768],
  [360, 596],
  [320, 524],
  [812, 331],
  [768, 980],
  [1280, 756],
] as const;

test('bands can always be tapped, and cards fit side by side or become rows', () => {
  for (const [width, height] of screens) {
    for (const textScale of [1, 1.3, 2]) {
      for (let rivals = 1; rivals <= 5; rivals++) {
        const layout = layoutOf({ width, height, rivals, textScale });
        assert.ok(layout.rival >= SMALLEST_BAND && layout.own >= SMALLEST_BAND);
        if (!layout.hand.rows) assert.ok(layout.hand.width >= 100 * textScale);
        if (textScale >= 1.3) assert.equal(layout.compact, false);
      }
    }
  }
});

test('three rivals or more put their names beside the bands', () => {
  const at = (rivals: number) => layoutOf({ width: 375, height: 768, rivals, textScale: 1 });
  assert.equal(at(2).compact, false);
  assert.equal(at(3).compact, true);
  assert.ok(at(1).rival > at(5).rival);
});

test('the train goes by the hand only when something has to scroll', () => {
  const at = (width: number, height: number, rivals: number, textScale = 1) =>
    layoutOf({ width, height, rivals, textScale });
  assert.equal(at(375, 768, 5).trainByHand, false);
  assert.equal(at(360, 596, 5).trainByHand, false);
  assert.equal(at(320, 524, 5).trainByHand, true);
  assert.equal(at(320, 524, 5).page, false);
  assert.equal(at(320, 524, 2, 2).trainByHand, true);
  assert.equal(at(320, 524, 2, 2).page, true);
});

test('small phones and large text get the hand as rows', () => {
  assert.equal(layoutOf({ width: 320, height: 524, rivals: 2, textScale: 1 }).hand.rows, true);
  assert.equal(layoutOf({ width: 375, height: 768, rivals: 2, textScale: 2 }).hand.rows, true);
  assert.equal(layoutOf({ width: 360, height: 596, rivals: 5, textScale: 1 }).hand.rows, false);
});

const player = (name: string): Player => ({ name, hand: [], system: [] });
const table = {
  players: [player('Tú'), player('Kernel'), player('Pixel')],
  notes: ['Curaste tu Disco', '', 'Instaló Disco'],
  selectedCard: undefined,
  told: '',
  picking: { picked: [] },
  proposal: '',
  reason: '', aside: '',
  record: null,
};

test('the train says whose turn it is and what just happened', () => {
  const skin = SKINS.systems;
  assert.deepEqual(promptOf({ ...table, step: 'idle', current: 0 }, skin), {
    title: 'Tu turno',
    detail: 'Pixel instaló Disco',
  });
  assert.deepEqual(promptOf({ ...table, step: 'waiting', current: 1 }, skin), {
    title: 'Turno de Kernel',
    detail: 'Curaste tu Disco',
  });
  assert.equal(promptOf({ ...table, step: 'waiting', current: 2 }, skin).detail, '');
  const told = 'Pixel infectó tu Nube';
  const record = { players: [2], action: 'attack' };
  assert.deepEqual(promptOf({ ...table, step: 'waiting', current: 2, told, record }, skin), {
    title: 'Turno de Pixel',
    detail: told,
  });
  assert.equal(promptOf({ ...table, step: 'waiting', current: 0, told, record }, skin).title, 'Tu jugada');
  assert.equal(promptOf({ ...table, step: 'waiting', current: 1, told, record: { players: [1, 2], action: 'pass' } }, skin).title, 'Sin cartas');
});

test('the train says what to choose', () => {
  const at = (card: Card) => promptOf({ ...table, step: 'target', current: 0, selectedCard: card }, SKINS.systems).title;
  assert.equal(at({ id: 1, kind: 'malware', color: 'blue' }), 'Elige un módulo rival');
  assert.equal(at({ id: 1, kind: 'defense', color: 'blue' }), 'Elige un módulo tuyo');
  assert.equal(at({ id: 1, kind: 'operation', operation: 'swapSystems' }), 'Elige un rival');
});

test('the train explains a card that cannot be played, and tells the last play at the end', () => {
  const skin = SKINS.systems;
  const selectedCard: Card = { id: 1, kind: 'module', color: 'blue' };
  const reason = 'Ya tienes la Nube';
  assert.equal(promptOf({ ...table, step: 'stuck', current: 0, selectedCard, reason }, skin).detail, reason);
  const proposal = 'Instalar la Nube';
  assert.deepEqual(promptOf({ ...table, step: 'ready', current: 0, selectedCard, proposal }, skin), {
    title: 'Nube',
    detail: proposal,
  });
  assert.deepEqual(promptOf({ ...table, step: 'over', current: 2 }, skin), {
    title: 'Línea completa',
    detail: 'Pixel instaló Disco',
  });
});
