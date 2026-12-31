import type { Color } from '../../engine/types.ts';

/** Solid sign colors. `ink` is for the glyph on top. */
export const SIGN: Record<Color | 'operation', { fill: string; ink: string }> = {
  blue: { fill: '#0069B4', ink: '#FFFFFF' },
  red: { fill: '#D0202E', ink: '#FFFFFF' },
  green: { fill: '#00804C', ink: '#FFFFFF' },
  yellow: { fill: '#FFC20E', ink: '#23201C' },
  wild: { fill: '#8A3A95', ink: '#FFFFFF' },
  operation: { fill: '#33383F', ink: '#FFFFFF' },
};
