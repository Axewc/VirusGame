import Svg, { Path } from 'react-native-svg';
import { HUMAN } from '../../game/turn.ts';
import { INK, PAPER } from './colors.ts';
import { shape } from './shapes.ts';

type Outline = readonly (readonly [number, number])[];

const SLAB: Outline = [[-1.5, 0.3], [-1.1, -0.25], [0.2, -0.42], [1.45, -0.12], [1.3, 0.42], [-0.6, 0.55]];
const CRAG: Outline = [[-0.9, 0.9], [-1.02, -0.1], [-0.4, -1.15], [0.3, -0.86], [0.95, 0.1], [0.9, 0.9]];
const RUBBLE: Outline = [[-1, 0.7], [-0.8, -0.6], [-0.15, -0.35], [0.25, -0.95], [1, -0.3], [0.85, 0.75]];
const PEBBLE: Outline = [[-0.7, 0.35], [-0.62, -0.35], [0, -0.7], [0.62, -0.35], [0.7, 0.35], [0, 0.7]];

const at = (outline: Outline, x = 0, y = 0, scale = 1) =>
  shape(outline.map(([a, b]) => [50 + x + a * 30 * scale, 50 + y + b * 30 * scale] as const));

/** In the order of the rivals. The third one is several. */
const RIVALS = [[at(SLAB)], [at(CRAG)], [at(PEBBLE, -19, 16, 0.85), at(RUBBLE, 20, 15, 0.78), at(CRAG, 0, -16, 0.7)], [at(RUBBLE)], [at(PEBBLE)]];

/** Each rival is a stone with an outline of its own. */
export function Stone({ seat, size }: { seat: number; size: number }) {
  if (seat === HUMAN) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {RIVALS[(seat - 1) % RIVALS.length]!.map((d) => (
        <Path key={d} d={d} fill={PAPER} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
