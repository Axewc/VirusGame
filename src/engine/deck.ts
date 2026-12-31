import type { Card, Color, Operation } from './types.ts';

export const REGULAR_COLORS: readonly Color[] = ['blue', 'red', 'green', 'yellow'];

/** The 68 cards of a game, unshuffled. The order matches the Swift version, so ids do too. */
export function standardDeck(): Card[] {
  const deck: Card[] = [];
  const add = (count: number, kind: 'module' | 'malware' | 'defense', color: Color) => {
    for (let i = 0; i < count; i++) deck.push({ id: deck.length, kind, color });
  };
  const addOperation = (count: number, operation: Operation) => {
    for (let i = 0; i < count; i++) deck.push({ id: deck.length, kind: 'operation', operation });
  };
  for (const color of REGULAR_COLORS) {
    add(5, 'module', color);
    add(4, 'malware', color);
    add(4, 'defense', color);
  }
  add(1, 'module', 'wild');
  add(1, 'malware', 'wild');
  add(4, 'defense', 'wild');
  addOperation(3, 'transplant');
  addOperation(3, 'steal');
  addOperation(2, 'contagion');
  addOperation(1, 'forceDiscard');
  addOperation(1, 'swapSystems');
  return deck;
}
