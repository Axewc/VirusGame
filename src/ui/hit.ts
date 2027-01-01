import type { Target } from '../game/targeting.ts';

export type Point = { readonly x: number; readonly y: number };
export type Rect = Point & { readonly width: number; readonly height: number };

/** How far from what can be chosen a card still goes to it, in px. Only over empty ground. */
export const REACH = 28;

const gap = (value: number, from: number, size: number) => Math.max(from - value, 0, value - from - size);

/** From a point to the edge of a rectangle. 0 inside. */
const distance = (point: Point, { x, y, width, height }: Rect) => Math.hypot(gap(point.x, x, width), gap(point.y, y, height));

export const contains = (rect: Rect, point: Point) => distance(point, rect) === 0;

/** The part of a rectangle that is inside another one. Null if there is none. */
export function clipped(rect: Rect, window: Rect): Rect | null {
  const x = Math.max(rect.x, window.x);
  const y = Math.max(rect.y, window.y);
  const width = Math.min(rect.x + rect.width, window.x + window.width) - x;
  const height = Math.min(rect.y + rect.height, window.y + window.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

/** The smallest rectangle around all of them. */
export function around(rects: Iterable<Rect>): Rect | null {
  const all = [...rects];
  if (all.length === 0) return null;
  const x = Math.min(...all.map((rect) => rect.x));
  const y = Math.min(...all.map((rect) => rect.y));
  return {
    x,
    y,
    width: Math.max(...all.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...all.map((rect) => rect.y + rect.height)) - y,
  };
}

/** Where a card that was lifted at `from` is being dropped. Nowhere while it is still at the hand, or has hardly moved. */
export function dropAt(
  point: Point,
  from: Point,
  hand: Iterable<Rect>,
  places: ReadonlyMap<Target, Rect>,
  options: ReadonlySet<Target>,
): ReturnType<typeof targetAt> {
  const home = around(hand);
  if (Math.hypot(point.x - from.x, point.y - from.y) < REACH || (home && contains(home, point))) return null;
  return targetAt(point, places, options);
}

/**
 * What is meant by pointing there. What is under the finger always wins, even when it cannot be chosen:
 * a card never goes to the neighbor of what was touched.
 */
export function targetAt(
  point: Point,
  places: ReadonlyMap<Target, Rect>,
  options: ReadonlySet<Target>,
): { target: Target; allowed: boolean } | null {
  // A card for a whole player lands anywhere on their seat, modules included.
  const whole = [...options].some((option) => option.startsWith('player:'));
  const near = [...places]
    .filter(([target]) => target.startsWith(whole ? 'player:' : 'module:'))
    .map(([target, rect]) => ({ target, allowed: options.has(target), away: distance(point, rect) }))
    .sort((a, b) => a.away - b.away);
  const touched = near.find(({ away }) => away === 0);
  const found = touched ?? near.find(({ allowed, away }) => allowed && away <= REACH);
  return found ? { target: found.target, allowed: found.allowed } : null;
}

/** Where an arrow key goes from one of several things in a row, or null if it goes nowhere. It wraps around. */
export function stepFrom(index: number, count: number, key: string): number | null {
  const step = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
  return step === 0 || index < 0 || count === 0 ? null : (index + step + count) % count;
}
