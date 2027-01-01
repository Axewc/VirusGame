import type { ReactNode } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';
import type { Color } from '../../engine/types.ts';
import { INK, PAINT, PAPER, POT } from './colors.ts';
import { leaf, line, petals, shape } from './shapes.ts';

// Plants on a 100 × 100 box, painted and outlined. All original.

/** In one color, with `detail` for what shows on it: on a stone, or as a small sign. */
export type Flat = { readonly color: string; readonly detail?: string };

const round = { strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

export function Plant({ of, flat }: { of: Color; flat?: Flat | undefined }) {
  const stem = flat?.color ?? INK;
  const body = { fill: flat?.color ?? PAINT[of], ...(!flat && { stroke: INK, strokeWidth: 5 }), ...round };
  const detail = (normal: string) => (flat ? flat.detail : normal);
  const stalk = (d: string) => <Path d={d} stroke={stem} strokeWidth={9} fill="none" {...round} />;
  const leaves = (...ds: string[]) => ds.map((d) => <Path key={d} d={d} fill={stem} />);
  const marks = (d: string, normal: string) => {
    const color = detail(normal);
    return color && <Path d={d} stroke={color} strokeWidth={4} fill="none" {...round} />;
  };
  const DRAWN: Record<Color, () => ReactNode> = {
    // A hyacinth: a cone of small flowers
    blue: () => (
      <>
        {stalk('M50 100V70')}
        {leaves('M46 100C22 98 12 84 9 64C30 68 44 80 50 100C56 80 70 68 91 64C88 84 78 98 54 100Z')}
        <Path
          d="M50 2C61 2 65 11 62 18C73 21 75 32 69 38C80 43 80 56 72 61C76 72 66 79 50 79C34 79 24 72 28 61C20 56 20 43 31 38C25 32 27 21 38 18C35 11 39 2 50 2Z"
          {...body}
        />
        {marks('M41 22L50 29L59 22M36 42L50 52L64 42M36 63L50 71L64 63', INK)}
      </>
    ),
    // A tulip
    red: () => (
      <>
        {stalk('M50 100V56')}
        {leaves(leaf(50, 100, -40, -42, 0.32), leaf(50, 100, 40, -42, 0.32))}
        <Path d="M22 6L37 20L50 2L63 20L78 6C84 36 76 62 50 62C24 62 16 36 22 6Z" {...body} />
      </>
    ),
    // A prickly pear
    green: () => (
      <>
        {[
          'M40 62C22 64 6 54 5 38C4 25 15 20 23 27C32 35 38 48 44 56Z',
          'M56 46C46 30 48 8 62 3C76 -1 84 12 80 26C77 38 70 46 62 50Z',
          'M68 66C72 52 82 44 91 48C99 52 98 64 91 70C84 76 76 77 70 76Z',
          'M52 100C36 100 30 86 32 70C34 54 42 44 54 44C68 44 75 56 73 72C71 88 66 100 52 100Z',
        ].map((d) => (
          <Path key={d} d={d} {...body} />
        ))}
        {marks('M46 58l5 5M60 56l-3 6M44 74l5 4M62 72l-4 5M52 88l4-4M16 34l4 4M64 14l1 6M66 32l-3 5M86 58l-4 3', PAPER)}
      </>
    ),
    // A sunflower
    yellow: () => (
      <>
        {stalk('M50 100V60')}
        {leaves(leaf(50, 98, 38, -26, 0.34), leaf(50, 98, -38, -26, 0.34))}
        <Path d={petals(50, 36, 24, 38, 10)} {...body} />
        <Circle cx={50} cy={36} r={13} fill={detail(INK) ?? 'none'} />
      </>
    ),
    // A small tree with a bandage, and a bit of each
    wild: () => (
      <>
        {stalk('M50 100V56M50 70L28 44M50 66L74 50')}
        {leaves(leaf(50, 99, -38, -20, 0.34), leaf(50, 99, 38, -20, 0.34))}
        {(
          [
            ['blue', 24, 32, 19],
            ['red', 78, 40, 18],
            ['green', 51, 46, 16],
            ['yellow', 53, 17, 16],
          ] as const
        ).map(([color, cx, cy, r]) => (
          <Circle
            key={color}
            cx={cx}
            cy={cy}
            r={r}
            fill={flat?.color ?? PAINT[color]}
            stroke={flat ? (flat.detail ?? PAPER) : INK}
            strokeWidth={flat ? 3 : 5}
          />
        ))}
        <Rect x={40} y={69} width={20} height={13} fill={flat ? (flat.detail ?? PAPER) : PAPER} stroke={stem} strokeWidth={3.5} />
        <Path d="M40 75.5h20" stroke={stem} strokeWidth={3} />
      </>
    ),
  };
  return DRAWN[of]();
}

/** A plant in the pot they all share, standing on `y`. */
export function Potted({ of, x, y, size, turn = 0 }: { of: Color; x: number; y: number; size: number; turn?: number }) {
  const [w, h] = [size * 0.5, size * 0.3];
  const clay = { fill: POT, stroke: INK, strokeWidth: size * 0.045, ...round };
  return (
    <G transform={`rotate(${turn} ${x} ${y})`}>
      <G transform={`translate(${x - size / 2} ${y - h * 0.8 - size}) scale(${size / 100})`}>
        <Plant of={of} />
      </G>
      <Path d={shape([[x - w * 0.5, y - h], [x + w * 0.5, y - h], [x + w * 0.36, y], [x - w * 0.36, y]])} {...clay} />
      <Path
        d={shape([[x - w * 0.6, y - h], [x + w * 0.6, y - h], [x + w * 0.6, y - h * 0.62], [x - w * 0.6, y - h * 0.62]])}
        {...clay}
      />
    </G>
  );
}

const ROCK = [[-1.06, 0.42], [-0.94, -0.3], [-0.3, -0.92], [0.5, -0.78], [1.08, -0.06], [0.84, 0.66], [0.1, 0.88], [-0.7, 0.82]] as const;

/** The stone that broke a roof. With its plant on it where that is not the one it hit. */
export function Rock({ of, x, y, r, sign = false }: { of: Color; x: number; y: number; r: number; sign?: boolean }) {
  const at = ([a, b]: readonly [number, number]) => [x + a * r, y + b * r] as const;
  const faces = line(([[-0.94, -0.3], [-0.2, -0.14], [0.5, -0.78]] as const).map(at)) + line(([[-0.2, -0.14], [0.22, 0.4], [0.84, 0.66]] as const).map(at));
  const flat = of === 'wild' ? undefined : { color: of === 'yellow' ? INK : PAPER, detail: PAINT[of] };
  return (
    <>
      <Path d={shape(ROCK.map(at))} fill={PAINT[of]} stroke={INK} strokeWidth={r * 0.15} {...round} />
      {sign ? (
        <G transform={`translate(${x - r * 0.6} ${y - r * 0.62}) scale(${r * 0.012})`}>
          <Plant of={of} flat={flat} />
        </G>
      ) : (
        <Path d={faces} stroke={INK} strokeWidth={r * 0.093} fill="none" {...round} />
      )}
    </>
  );
}
