import { createContext, useContext } from 'react';
import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import type { SkinId } from '../game/skins.ts';
import { useSkin } from './skin.ts';
import { TRAIN } from './systems/colors.ts';

export type Palette = {
  background: string;
  surface: string;
  text: string;
  muted: string;
  /** Lines, empty stations and borders: at least 3:1 on both backgrounds. */
  track: string;
  accent: string;
  onAccent: string;
  /** The border of a secondary button. */
  edge: string;
  /** Around the option already chosen. */
  chosen: string;
};

const PALETTES: Record<SkinId, { light: Palette; dark: Palette }> = {
  // Orange belongs to the train and the main button, and to nothing else.
  systems: {
    light: {
      background: '#CDD2CF',
      surface: '#F3F5F3',
      text: '#1A1C1D',
      muted: '#4A5052',
      track: '#4A5052',
      accent: TRAIN.fill,
      onAccent: TRAIN.ink,
      edge: '#1A1C1D',
      chosen: '#1A1C1D',
    },
    dark: {
      background: '#24282A',
      surface: '#121415',
      text: '#F3F5F3',
      muted: '#A9B1B0',
      track: '#A9B1B0',
      accent: TRAIN.fill,
      onAccent: TRAIN.ink,
      edge: '#F3F5F3',
      chosen: '#F3F5F3',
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
      edge: '#6B8280',
      chosen: '#006A71',
    },
    dark: {
      background: '#0F1B1C',
      surface: '#1B2B2D',
      text: '#EDF5F4',
      muted: '#A0B4B3',
      track: '#728B8A',
      accent: '#4FD0CB',
      onAccent: '#06201F',
      edge: '#728B8A',
      chosen: '#4FD0CB',
    },
  },
};

export function usePalette(): Palette {
  const dark = useColorScheme() === 'dark';
  return PALETTES[useSkin().id][dark ? 'dark' : 'light'];
}

/** How wide the header can get. */
export const HEADER_WIDTH: Record<SkinId, number | '100%'> = { systems: '100%', body: 1040 };

/** How buttons are cut. */
export const BUTTON: Record<SkinId, { radius: number; outlined: boolean }> = {
  systems: { radius: 4, outlined: true },
  body: { radius: 14, outlined: false },
};

type Type = Record<'title' | 'strong' | 'medium' | 'regular', Pick<TextStyle, 'fontFamily' | 'fontWeight'>>;

const SYSTEM_TYPE: Type = {
  title: { fontWeight: '800' },
  strong: { fontWeight: '700' },
  medium: { fontWeight: '600' },
  regular: { fontWeight: '400' },
};

// Each cut is a family of its own: asking for a weight on top would make the system fake it.
const ARCHIVO: Type = {
  title: { fontFamily: 'ArchivoSemiExpanded-ExtraBold', fontWeight: 'normal' },
  strong: { fontFamily: 'Archivo-SemiBold', fontWeight: 'normal' },
  medium: { fontFamily: 'Archivo-SemiBold', fontWeight: 'normal' },
  regular: { fontFamily: 'Archivo-Regular', fontWeight: 'normal' },
};

/** Whether Archivo has loaded. Until then, and if it never does, the system's letters are used. */
export const FontsContext = createContext(false);

export function useType(): Type {
  const loaded = useContext(FontsContext);
  return useSkin().id === 'systems' && loaded ? ARCHIVO : SYSTEM_TYPE;
}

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

/** Marks what can be focused on a dark ground in both modes. See public/index.html. */
export const onDark = Platform.OS === 'web' ? { dataSet: { onDark: '' } } : {};

/** Marks a view whose colors are information, so that high contrast modes keep them. See public/index.html. */
export const keepColors = Platform.OS === 'web' ? { dataSet: { keepColors: '' } } : {};
