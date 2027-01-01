import type { Color } from '../../engine/types.ts';
import type { Palette } from '../theme.ts';

export const INK = '#22162B';
export const PAPER = '#FFF8EF';
/** The edge of a pane. It does not show on glass nor on the sky: it always has ink around it. */
export const EDGE = '#4FB79E';
export const POT = '#B4552F';

/** What each plant is painted with, and the stone that hits it. */
export const PAINT: Record<Color, string> = {
  blue: '#5B43BF',
  red: '#CC2B36',
  green: '#1F8048',
  yellow: '#F6BE22',
  wild: '#DCCDBC',
};

/** What shows on each stone. */
export const onStone = (color: Color) => (color === 'yellow' || color === 'wild' ? INK : PAPER);

/** The sky, by day. */
export const DAY: Palette = {
  background: '#F3AE8E',
  surface: PAPER,
  text: INK,
  muted: '#4A2B45',
  track: '#6B4257',
  accent: '#3A2136',
  onAccent: PAPER,
  edge: INK,
  chosen: INK,
};

/** And by night, with the lights on inside. */
export const NIGHT: Palette = {
  background: '#33204A',
  surface: '#21142F',
  text: PAPER,
  muted: '#DCC9E4',
  track: '#B49CC4',
  accent: PAPER,
  onAccent: INK,
  edge: PAPER,
  chosen: PAPER,
};
