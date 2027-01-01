import { createContext, useContext } from 'react';
import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import type { SkinId } from '../game/skins.ts';
import { useSkin } from './skin.ts';
import { NIGHT, DAY } from './glass/colors.ts';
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
  // A dark cutting mat in both modes. Paper is for the orders: see src/ui/workshop/colors.ts.
  workshop: {
    light: {
      background: '#1D4B45',
      surface: '#12322E',
      text: '#F7F8F3',
      muted: '#B9CFCA',
      track: '#B9CFCA',
      accent: '#F7F8F3',
      onAccent: '#1B1D22',
      edge: '#B9CFCA',
      chosen: '#F7F8F3',
    },
    dark: {
      background: '#0E2421',
      surface: '#081614',
      text: '#F7F8F3',
      muted: '#9DB3AE',
      track: '#9DB3AE',
      accent: '#F7F8F3',
      onAccent: '#1B1D22',
      edge: '#9DB3AE',
      chosen: '#F7F8F3',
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
  // The sky. What is on the soil has colors of its own: see src/ui/glass/colors.ts.
  glass: { light: DAY, dark: NIGHT },
};

/** For a part of the screen with a ground of its own. */
export const PaletteContext = createContext<Palette | null>(null);

export function usePalette(): Palette {
  const dark = useColorScheme() === 'dark';
  const own = PALETTES[useSkin().id][dark ? 'dark' : 'light'];
  return useContext(PaletteContext) ?? own;
}

/** How wide the header can get. */
export const HEADER_WIDTH: Record<SkinId, number | '100%'> = { systems: '100%', workshop: '100%', body: 1040, glass: '100%' };

/** Themes with a dark ground in both modes need light icons in the status bar. */
export const ALWAYS_DARK: Record<SkinId, boolean> = { systems: false, workshop: true, body: false, glass: false };

/** Themes with light and dark grounds at once need a focus ring that shows on both. */
export const DOUBLE_RING: Record<SkinId, boolean> = { systems: false, workshop: true, body: false, glass: true };

/** How buttons are cut. */
export const BUTTON: Record<SkinId, { radius: number; outlined: boolean }> = {
  systems: { radius: 4, outlined: true },
  workshop: { radius: 0, outlined: false },
  body: { radius: 14, outlined: false },
  glass: { radius: 5, outlined: true },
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

/** Letters for a form. What runs on is in Archivo. */
const NARROW = { fontFamily: 'ArchivoNarrow-Bold', fontWeight: 'normal' } as const;

const JOST_BOLD = { fontFamily: 'Jost-Bold', fontWeight: 'normal' } as const;
const JOST_MEDIUM = { fontFamily: 'Jost-Medium', fontWeight: 'normal' } as const;
const JOST: Type = { title: JOST_BOLD, strong: JOST_BOLD, medium: JOST_MEDIUM, regular: JOST_MEDIUM };

export type Fonts = { readonly archivo: boolean; readonly narrow: boolean; readonly jost: boolean };

/** Which letters have loaded. Until they do, and if they never do, the system's are used. */
export const FontsContext = createContext<Fonts>({ archivo: false, narrow: false, jost: false });

const LETTERS: Record<SkinId, (fonts: Fonts) => Type> = {
  systems: ({ archivo }) => (archivo ? ARCHIVO : SYSTEM_TYPE),
  workshop: ({ archivo, narrow }) => ({
    ...(narrow ? { title: NARROW, strong: NARROW, medium: NARROW } : SYSTEM_TYPE),
    regular: archivo ? ARCHIVO.regular : SYSTEM_TYPE.regular,
  }),
  body: () => SYSTEM_TYPE,
  glass: ({ jost }) => (jost ? JOST : SYSTEM_TYPE),
};

/** What a theme waits for before it is first drawn. */
export const READY: Record<SkinId, (fonts: Fonts) => boolean> = {
  systems: ({ archivo }) => archivo,
  workshop: ({ archivo, narrow }) => archivo && narrow,
  body: () => true,
  glass: ({ jost }) => jost,
};

export function useType(): Type {
  const fonts = useContext(FontsContext);
  return LETTERS[useSkin().id](fonts);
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

/** For what may have a frame around it: the focus ring goes outside of the frame. */
export const framed = Platform.OS === 'web' ? { dataSet: { framed: '' } } : {};

/** Marks what can be focused on a dark ground in both modes. See public/index.html. */
export const onDark = Platform.OS === 'web' ? { dataSet: { onDark: '' } } : {};

/** Marks a view whose colors are information, so that high contrast modes keep them. See public/index.html. */
export const keepColors = Platform.OS === 'web' ? { dataSet: { keepColors: '' } } : {};
