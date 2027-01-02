import type { Dice } from './room.ts';

const WORD = 2n ** 64n;

/** Chance that nobody can guess. */
export const SECURE: Dice = {
  id: () => crypto.randomUUID(),
  below: (n) => {
    // What is left over would make the first numbers come up more.
    const fair = WORD - (WORD % BigInt(n));
    for (;;) {
      const [value] = crypto.getRandomValues(new BigUint64Array(1));
      if (value! < fair) return Number(value! % BigInt(n));
    }
  },
};
