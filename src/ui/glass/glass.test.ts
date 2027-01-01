import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card, Color, GameState, Module, ModuleStatus, Player } from '../../engine/types.ts';
import { SKINS } from '../../game/skins.ts';
import { agree, describe, moduleLabel, shortfall, whyNotHere } from '../../game/text.ts';
import { DAY, EDGE, INK, NIGHT, onStone, PAINT, PAPER } from './colors.ts';
import { ABOVE, houseIn, layoutOf, SMALLEST_HOUSE } from './layout.ts';
import { promptOf } from './prompt.ts';
import { TALL } from './sizes.ts';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const part = parseInt(hex.slice(i, i + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one: string, other: string) => {
  const [low, high] = [light(one), light(other)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
};

const at = (width: number, height: number, rivals: number, textScale = 1) =>
  layoutOf({ width, height, rivals, textScale });
const ROOMS = [[375, 768], [360, 596], [320, 524], [812, 331], [667, 331], [768, 980], [1280, 756]] as const;

test('houses can always be tapped, and fit in their lot', () => {
  for (const [width, height] of ROOMS) {
    for (const textScale of [1, 1.15, 1.3, 2]) {
      for (let rivals = 1; rivals <= 5; rivals++) {
        const layout = at(width, height, rivals, textScale);
        const side = layout.split ? width / 2 : width;
        assert.ok(layout.rival >= SMALLEST_HOUSE && layout.own >= SMALLEST_HOUSE);
        assert.ok(Math.round(layout.rival * TALL + ABOVE) >= 44);
        assert.ok(layout.columns * layout.lot <= side);
        // The longest name fits beside its stone and count.
        assert.ok(layout.label <= (layout.columns === 2 ? (side - 8) / 2 : side));
        assert.ok(layout.history >= 60);
        for (const count of [4, 5]) {
          const house = houseIn(layout.lot, layout.rival, count);
          assert.ok(house >= 24 && house * count <= layout.lot);
        }
      }
    }
  }
});

test('the table fits without scrolling on a phone, with any number of rivals', () => {
  for (const [width, height] of [[375, 768], [390, 800], [360, 596]] as const) {
    for (let rivals = 1; rivals <= 5; rivals++) {
      const { page, rival, own, strip, actions, columns, hand } = at(width, height, rivals);
      assert.equal(page, false);
      assert.ok(!hand.rows);
      const seat = (house: number) => house * TALL + ABOVE + strip;
      const dock = 52 + 18 + hand.height + actions + 2;
      assert.ok(seat(own) + Math.ceil(rivals / columns) * seat(rival) + dock <= height);
    }
  }
});

test('cards become rows before their names stop fitting', () => {
  assert.equal(at(320, 524, 2).hand.rows, false);
  assert.equal(at(375, 768, 2, 1.3).hand.rows, true);
  assert.equal(at(320, 524, 2, 2).page, true);
});

test('what is read on the sky, the soil and the stones has enough contrast', () => {
  for (const { background, surface, text, muted } of [DAY, NIGHT]) {
    for (const ground of [background, surface]) for (const color of [text, muted]) assert.ok(contrast(color, ground) >= 4.5);
  }
  for (const color of Object.keys(PAINT) as Color[]) assert.ok(contrast(onStone(color), PAINT[color]) >= 4.5, color);
  assert.ok(contrast(EDGE, INK) >= 3 && contrast(PAPER, INK) >= 4.5);
});

test('its states are phrases, which do not change with the gender of the plant', () => {
  const skin = SKINS.glass;
  const label = (status: ModuleStatus) => moduleLabel({ id: 1, color: 'blue', status, attached: [] }, skin);
  assert.equal(label('healthy'), 'Jacinto, con techo');
  assert.equal(label('infected'), 'Jacinto, apedreado');
  assert.equal(label('immunized'), 'Jacinto, con herrería');
  assert.equal(agree(skin.status.infected, skin), 'apedreada');
  assert.equal(agree(skin.status.healthy, skin), 'con techo');
  const stone: Card = { id: 0, kind: 'malware', color: 'blue' };
  const safe = { id: 1, color: 'blue', status: 'immunized', attached: [] } as const;
  const state = { players: [player('Tú'), { ...player('Laja'), system: [safe] }], current: 0 } as unknown as GameState;
  assert.equal(whyNotHere(stone, 1, state, skin), 'Ya tiene herrería');
});

const player = (name: string): Player => ({ name, hand: [], system: [] });
const table = {
  players: [player('Tú'), player('Laja'), player('Risco')],
  notes: ['', '', ''],
  current: 0,
  told: '',
  picking: { picked: [] },
  proposal: '',
  reason: '', aside: '',
  record: null,
};

test('the message asks who gets the stone, and names the plant of a swap', () => {
  const stone: Card = { id: 0, kind: 'malware', color: 'blue' };
  assert.equal(promptOf({ ...table, step: 'target', selectedCard: stone }, SKINS.glass).title, '¿A quién le lanzas la piedra?');
  const swap: Card = { id: 9, kind: 'operation', operation: 'transplant' };
  const plant = { id: 7, color: 'green', status: 'healthy', attached: [] } as const;
  const players = table.players.map((p, i) => (i === 2 ? { ...p, system: [plant] } : p));
  const detail = promptOf({ ...table, players, step: 'second', selectedCard: swap, picking: { picked: ['module:7'] } }, SKINS.glass).detail;
  assert.equal(detail, 'Se cambia por el Nopal de Risco');
});

test('a rebound names every plant it reaches, and what is missing is told in the words of the theme', () => {
  const plant = (id: number, color: Color, status: Module['status'] = 'healthy') =>
    ({ id, color, status, attached: status === 'infected' ? [{ id: id + 50, kind: 'malware', color }] : [] }) as Module;
  const seat = (name: string, ...system: Module[]) => ({ name, hand: [], system });
  const state = {
    players: [seat('Tú', plant(1, 'blue', 'infected'), plant(2, 'green', 'infected')), seat('Laja', plant(3, 'blue')), seat('Risco', plant(4, 'green'))],
    deck: [], discardPile: [], current: 0, winner: null, random: 1n,
  } as unknown as GameState;
  const action = { type: 'contagion', card: 9, transfers: [{ from: 1, to: 3 }, { from: 2, to: 4 }] } as const;
  assert.equal(describe(action, state, 0, SKINS.glass), 'Rebotaste piedras al Jacinto de Laja y al Nopal de Risco');
  assert.match(describe(action, state, 0, SKINS.systems), /^Contagiaste [^ ]+ [^ ]+ de Laja y (el|la) /);
  assert.equal(shortfall([plant(1, 'blue', 'infected')], SKINS.glass), 'Te faltaron 4 plantas con techo');
});
