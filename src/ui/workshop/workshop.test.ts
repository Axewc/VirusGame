import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card, Player } from '../../engine/types.ts';
import { SKINS } from '../../game/skins.ts';
import { layoutOf, SMALLEST_ORDER } from './layout.ts';
import { promptOf } from './prompt.ts';

const at = (width: number, height: number, rivals: number, textScale = 1) =>
  layoutOf({ width, height, rivals, textScale });

test('orders can always be tapped, and cards fit side by side or become rows', () => {
  for (const [width, height] of [[375, 768], [360, 596], [320, 524], [812, 331], [768, 980], [1280, 756]] as const) {
    for (const textScale of [1, 1.2, 1.25, 1.3, 2]) {
      for (let rivals = 1; rivals <= 5; rivals++) {
        const layout = at(width, height, rivals, textScale);
        assert.ok(layout.rival >= SMALLEST_ORDER && layout.own >= SMALLEST_ORDER);
        // Its name and count fit beside the shortest order.
        if (!layout.above) assert.ok(layout.rival >= 36 * textScale + 4);
        assert.ok(layout.history >= 60);
        // Five parts in one order still leave 44 px for each, or almost with slightly larger text.
        const stub = layout.above ? 0 : layout.stub + 7;
        assert.ok((layout.orderWidth - 20 - stub) / 5 >= (textScale > 1 && !layout.above ? 40 : 44));
        assert.ok(layout.hand.height >= 44);
        if (!layout.hand.rows) assert.ok(layout.hand.width >= 102 * textScale);
      }
    }
  }
});

test('stubs stay at the left however many rivals there are, and go above only with large text', () => {
  for (let rivals = 1; rivals <= 5; rivals++) assert.equal(at(375, 768, rivals).above, false);
  assert.equal(at(375, 768, 2, 2).above, true);
  assert.ok(at(375, 768, 1).rival >= at(375, 768, 5).rival);
});

test('the hand stays in place unless it would take most of the screen', () => {
  assert.equal(at(375, 768, 5).page, false);
  assert.equal(at(320, 524, 5).page, false);
  assert.equal(at(320, 524, 2, 2).page, true);
  assert.equal(at(320, 524, 2, 2).loose, true);
  assert.equal(at(812, 331, 5).loose, false);
});

const player = (name: string): Player => ({ name, hand: [], system: [] });
const table = {
  players: [player('Tú'), player('Tuerca'), player('Fusible')],
  notes: ['Reparaste tu Batería', '', 'Montó el Ventilador'],
  selectedCard: undefined,
  told: '',
  picking: { picked: [] },
  proposal: '',
  reason: '', aside: '',
  record: null,
};

test('the sign tells the play, then whose turn it is', () => {
  const skin = SKINS.workshop;
  assert.deepEqual(promptOf({ ...table, step: 'idle', current: 0 }, skin), {
    title: 'Tu turno',
    detail: 'Fusible montó el Ventilador',
  });
  assert.deepEqual(promptOf({ ...table, step: 'waiting', current: 1 }, skin), {
    title: 'Juega Tuerca',
    detail: 'Reparaste tu Batería',
  });
  const told = 'Tuerca infestó tu Pantalla';
  const record = { players: [1], action: 'attack' };
  assert.equal(promptOf({ ...table, step: 'waiting', current: 1, told, record }, skin).title, told);
  const pass = { players: [1, 2], action: 'pass' };
  assert.equal(promptOf({ ...table, step: 'waiting', current: 1, told, record: pass }, skin).title, 'Sin cartas');
});

test('the second step of a swap names the part already chosen', () => {
  const selectedCard: Card = { id: 9, kind: 'operation', operation: 'transplant' };
  const part = { id: 7, color: 'green', status: 'healthy', attached: [] } as const;
  const detail = (seat: number) =>
    promptOf(
      {
        ...table,
        players: table.players.map((p, i) => (i === seat ? { ...p, system: [part] } : p)),
        step: 'second',
        current: 0,
        selectedCard,
        picking: { picked: ['module:7'] },
      },
      SKINS.workshop,
    ).detail;
  assert.equal(detail(2), 'Se cambia por el Ventilador de Fusible');
  assert.equal(detail(0), 'Se cambia por tu Ventilador');
});

test('the sign says what to choose in its own words', () => {
  const title = (card: Card) => promptOf({ ...table, step: 'target', current: 0, selectedCard: card }, SKINS.workshop).title;
  assert.equal(title({ id: 1, kind: 'malware', color: 'blue' }), 'Elige una pieza rival');
  assert.equal(title({ id: 1, kind: 'defense', color: 'blue' }), 'Elige una pieza tuya');
  assert.equal(title({ id: 1, kind: 'operation', operation: 'swapSystems' }), 'Elige la orden de un rival');
});
