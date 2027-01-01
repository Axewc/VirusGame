import { useColorScheme } from 'react-native';
import type { Palette } from '../theme.ts';
import { INK, PAPER } from './colors.ts';

/** What is on the soil: the message, the hand and the buttons. */
const onSoil = (soil: string): Palette => ({
  background: soil,
  surface: soil,
  text: PAPER,
  muted: '#E3C7D2',
  track: '#E3C7D2',
  accent: PAPER,
  onAccent: INK,
  edge: PAPER,
  chosen: PAPER,
});

const GROUND = {
  day: { glass: '#EAF8F1', outline: INK, soil: onSoil('#3A2136'), lit: '#FFD9C4' },
  night: { glass: '#FFE9B0', outline: PAPER, soil: onSoil('#160D1C'), lit: '#5A3C78' },
};

/** What changes with the time of day. `outline` shows on the sky, and `lit` is behind what can be chosen. */
export const useGround = () => GROUND[useColorScheme() === 'dark' ? 'night' : 'day'];
