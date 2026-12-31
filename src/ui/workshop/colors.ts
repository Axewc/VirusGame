import { useColorScheme } from 'react-native';
import type { Color } from '../../engine/types.ts';

/** Outlines, words on paper, and what does not count. The same in light and dark mode. */
export const INK = '#1B1D22';
/** Only for warranties: seals and their cards. Too light on paper to go without an outline. */
export const PINK = '#FF5C9E';
/** What is left of a broken seal. */
export const TORN_SEAL = '#9AA39E';
/** The dashes of an empty place. */
export const FAINT = '#5C625F';

/** Always outlined: yellow alone does not show on paper. */
export const PAINT: Record<Exclude<Color, 'wild'>, string> = {
  blue: '#2C6BD1',
  red: '#D2362A',
  green: '#23894A',
  yellow: '#F4B91E',
};

/** `off` is for what cannot be chosen. */
export type Paper = { readonly on: string; readonly off: string };

const PAPER: Record<'light' | 'dark', Paper> = {
  light: { on: '#F7F8F3', off: '#C4D0CA' },
  dark: { on: '#DDDFD7', off: '#A9B3AD' },
};

export const usePaper = (): Paper => PAPER[useColorScheme() === 'dark' ? 'dark' : 'light'];
