import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Target } from '../game/targeting.ts';
import { clipped, dropAt, stepFrom, targetAt, type Rect } from './hit.ts';

const box = (x: number, y = 0, width = 50, height = 40): Rect => ({ x, y, width, height });
const places = new Map<Target, Rect>([
  ['player:0', box(0, 200, 300, 60)],
  ['player:1', box(0, 0, 300, 60)],
  ['module:0', box(0)],
  ['module:1', box(50)],
  ['module:2', box(200)],
]);
const at = (x: number, y: number, ...options: Target[]) => targetAt({ x, y }, places, new Set(options));

test('what is touched wins over the neighbor that could be chosen', () => {
  assert.deepEqual(at(49, 20, 'module:1'), { target: 'module:0', allowed: false });
  assert.deepEqual(at(51, 20, 'module:1'), { target: 'module:1', allowed: true });
});

test('over empty ground a card goes to what can be chosen, if it is close', () => {
  assert.deepEqual(at(110, 20, 'module:1'), { target: 'module:1', allowed: true });
  assert.equal(at(150, 20, 'module:1', 'module:2'), null);
  // Not to the closest one, if that one is no use.
  assert.deepEqual(at(35, 50, 'module:1'), { target: 'module:1', allowed: true });
  assert.equal(at(-20, 20, 'module:1'), null);
});

test('a card for a whole player lands anywhere on their seat', () => {
  assert.deepEqual(at(25, 20, 'player:1'), { target: 'player:1', allowed: true });
  assert.deepEqual(at(25, 220, 'player:1'), { target: 'player:0', allowed: false });
});

test('with nothing to choose, only what is touched counts', () => {
  assert.equal(at(120, 20), null);
  assert.deepEqual(at(10, 10), { target: 'module:0', allowed: false });
});

test('what is scrolled out of sight cannot be hit', () => {
  const window = box(0, 0, 300, 100);
  assert.deepEqual(clipped(box(10, 80), window), box(10, 80, 50, 20));
  assert.equal(clipped(box(10, 100), window), null);
  assert.equal(clipped(box(10, 300), window), null);
});

test('a card let go at the hand is not played, however close a seat is', () => {
  const hand = [box(0, 270, 90, 100), box(100, 270, 90, 100)];
  const drop = (x: number, y: number, from = { x: 150, y: 360 }) => dropAt({ x, y }, from, hand, places, new Set<Target>(['player:0']));
  // Over another card, at its top edge, and between the two.
  assert.equal(drop(40, 272), null);
  assert.equal(drop(95, 272), null);
  // Hardly moved, even if that is enough to reach the seat.
  assert.equal(drop(150, 258, { x: 150, y: 275 }), null);
  assert.deepEqual(drop(150, 230), { target: 'player:0', allowed: true });
  assert.deepEqual(drop(150, 266), { target: 'player:0', allowed: true });
});

test('the arrows go from one thing to the next, around the ends, and only from one of them', () => {
  assert.equal(stepFrom(0, 3, 'ArrowRight'), 1);
  assert.equal(stepFrom(2, 3, 'ArrowDown'), 0);
  assert.equal(stepFrom(0, 3, 'ArrowLeft'), 2);
  assert.equal(stepFrom(0, 1, 'ArrowUp'), 0);
  assert.equal(stepFrom(-1, 3, 'ArrowRight'), null);
  assert.equal(stepFrom(1, 3, 'a'), null);
});
