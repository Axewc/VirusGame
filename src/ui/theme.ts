import { Platform, useColorScheme, useWindowDimensions } from 'react-native';
import type { Color } from '../engine/types.ts';
import type { SkinId } from '../game/skins.ts';
import { useSkin } from './skin.ts';

/** Solid sign colors, after Mexico City's metro lines. `ink` is for the glyph on top. */
export const SIGN: Record<Color | 'operation', { fill: string; ink: string }> = {
  blue: { fill: '#0069B4', ink: '#FFFFFF' },
  red: { fill: '#D0202E', ink: '#FFFFFF' },
  green: { fill: '#00804C', ink: '#FFFFFF' },
  yellow: { fill: '#FFC20E', ink: '#23201C' },
  wild: { fill: '#8A3A95', ink: '#FFFFFF' },
  operation: { fill: '#33383F', ink: '#FFFFFF' },
};

export type Palette = {
  background: string;
  surface: string;
  text: string;
  muted: string;
  /** Lines, empty stations and borders: at least 3:1 on both backgrounds. */
  track: string;
  accent: string;
  onAccent: string;
};

const PALETTES: Record<SkinId, { light: Palette; dark: Palette }> = {
  systems: {
    light: {
      background: '#E9ECEE',
      surface: '#FFFFFF',
      text: '#1C2024',
      muted: '#535C65',
      track: '#7A848D',
      accent: '#BF360C',
      onAccent: '#FFFFFF',
    },
    dark: {
      background: '#15181B',
      surface: '#22272B',
      text: '#F1F3F4',
      muted: '#A3ADB5',
      track: '#77828C',
      accent: '#FF6A3D',
      onAccent: '#1C1210',
    },
  },
  body: {
    light: {
      background: '#DDEBE9',
      surface: '#FFFFFF',
      text: '#14272A',
      muted: '#47595B',
      track: '#6B8280',
      accent: '#006A71',
      onAccent: '#FFFFFF',
    },
    dark: {
      background: '#0F1B1C',
      surface: '#1B2B2D',
      text: '#EDF5F4',
      muted: '#A0B4B3',
      track: '#728B8A',
      accent: '#4FD0CB',
      onAccent: '#06201F',
    },
  },
};

export function usePalette(): Palette {
  const dark = useColorScheme() === 'dark';
  return PALETTES[useSkin().id][dark ? 'dark' : 'light'];
}

/** How round signs are, as a fraction of their size: square stations or round organs. */
export const ROUNDNESS: Record<SkinId, number> = { systems: 0.24, body: 0.5 };

/**
 * A text size that follows the person's settings. Native text already scales by itself; on the web
 * that takes rem units, which React Native's types do not know about.
 */
export const rem = (size: number): number =>
  Platform.OS === 'web' ? (`${size / 16}rem` as unknown as number) : size;

/** How much larger than usual the person reads. */
export function useTextScale(): number {
  const { fontScale } = useWindowDimensions();
  if (Platform.OS !== 'web') return fontScale;
  return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
}

/** Marks a view whose colors are information, so that high contrast modes keep them. See public/index.html. */
export const keepColors = Platform.OS === 'web' ? { dataSet: { keepColors: '' } } : {};
