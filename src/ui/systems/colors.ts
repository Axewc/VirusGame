import type { Color } from '../../engine/types.ts';

/** Dark drawings, dark plates and whatever goes on orange. The same in light and dark mode. */
export const INK = '#1A1C1D';
/** Light plates, light drawings, bars and shutters. */
export const PLATE = '#F3F5F3';
export const PIT = '#121415';

/** `ink` is for the pictogram on top. */
export const PAINT: Record<Color, { fill: string; ink: string }> = {
  blue: { fill: '#1F5FA8', ink: PLATE },
  red: { fill: '#B3262E', ink: PLATE },
  green: { fill: '#1E7348', ink: PLATE },
  yellow: { fill: '#F2B81F', ink: INK },
  wild: { fill: INK, ink: PLATE },
};

/** A wild card is all four at once. */
export const STRIPES = [PAINT.blue.fill, PAINT.red.fill, PAINT.green.fill, PAINT.yellow.fill];

type TrainLook = { shape: 'wedge' | 'round'; fill: string; ink: string };

const TRAINS: Record<'a' | 'b', TrainLook> = {
  a: { shape: 'wedge', fill: '#E85D1A', ink: INK },
  // In case people take the orange one for a real network's. See the design, stage 1.
  b: { shape: 'round', fill: '#7B4BA0', ink: PLATE },
};

/** Build with EXPO_PUBLIC_TRAIN=b to try the other train. */
export const TRAIN = TRAINS[process.env.EXPO_PUBLIC_TRAIN === 'b' ? 'b' : 'a'];
