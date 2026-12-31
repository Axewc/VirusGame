import { useColorScheme } from 'react-native';
import type { Color } from '../engine/types.ts';

/** Solid sign colors, after Mexico City's metro lines. `ink` is for the glyph on top. */
export const SIGN: Record<Color | 'operation', { fill: string; ink: string }> = {
  blue: { fill: '#0069B4', ink: '#FFFFFF' },
  red: { fill: '#D0202E', ink: '#FFFFFF' },
  green: { fill: '#00804C', ink: '#FFFFFF' },
  yellow: { fill: '#FFC20E', ink: '#23201C' },
  wild: { fill: '#8A3A95', ink: '#FFFFFF' },
  operation: { fill: '#33383F', ink: '#FFFFFF' },
};

const light = {
  background: '#E9ECEE',
  surface: '#FFFFFF',
  text: '#1C2024',
  muted: '#59626B',
  track: '#C3CACF',
  accent: '#D9400F',
  onAccent: '#FFFFFF',
};

const dark: typeof light = {
  background: '#15181B',
  surface: '#22272B',
  text: '#F1F3F4',
  muted: '#A3ADB5',
  track: '#48515A',
  accent: '#FF6A3D',
  onAccent: '#1C1210',
};

export type Palette = typeof light;

export const usePalette = (): Palette => (useColorScheme() === 'dark' ? dark : light);
