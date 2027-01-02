import { createContext, useContext } from 'react';
import type { Mate } from '../online/feed.ts';

// Who is behind each seat. Against the machine everybody else is a rival of the theme, in order.

export type Role = {
  /** Which rival of the theme it is, from 1. 0 for a person, or the bot that took their place: nobody puts words in their mouth. */
  readonly bot: number;
  /** Which drawing it gets, for themes that give one to each rival. No two alike. */
  readonly stone: number;
  /** What else there is to know, in a word or two. */
  readonly mark: string;
};

export const CastContext = createContext<readonly Role[] | null>(null);
export const useCast = () => useContext(CastContext);
export const useRole = (seat: number): Role => useCast()?.[seat] ?? { bot: seat, stone: seat, mark: '' };

const markOf = ({ kind, away, silent }: Mate): string =>
  kind !== 'person' ? 'bot' : away ? 'ausente' : silent ? 'sin señal' : '';

/** `mates` have the person first. Bots keep their drawing, and people get the ones that are left. */
export function castOf(mates: readonly Mate[]): Role[] {
  const taken = new Set(mates.map(({ bot }) => bot));
  const free = [1, 2, 3, 4, 5].filter((n) => !taken.has(n));
  return mates.map((mate, seat) => {
    const bot = mate.kind === 'bot' ? mate.bot : 0;
    return { bot, stone: seat === 0 ? 0 : bot || free.shift()!, mark: markOf(mate) };
  });
}
