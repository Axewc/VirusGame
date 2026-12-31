import { memo, type ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { Color, Operation } from '../../engine/types.ts';

// Solid shapes on a 48 × 48 grid, with straight cuts and gaps of at least 5 units, so that they read
// at 20 px and in gray. All original: none may come to look like a real transport network's.

export type Drawing = Color | Operation | 'malware';

/** `ink` draws, `gap` is what shows through. */
type Inks = { ink: string; gap: string };

const CLOUD = 'M9 41a9 9 0 0 1-3-17.4A10.5 10.5 0 0 1 19 11a12 12 0 0 1 21.6 9.6A10.6 10.6 0 0 1 39 41Z';

const DRAWINGS: Record<Drawing, (inks: Inks) => ReactNode> = {
  // A cloud
  blue: ({ ink }) => <Path fill={ink} d={CLOUD} />,
  // A processor
  red: ({ ink, gap }) => (
    <>
      <Path stroke={ink} strokeWidth={5} d="M16 3v42M32 3v42M3 16h42M3 32h42" />
      <Path fill={ink} d="M9 9h30v30H9z" />
      <Path fill={gap} d="M14.5 14.5h19v19h-19z" />
      <Path fill={ink} d="M19.5 19.5h9v9h-9z" />
    </>
  ),
  // A disk, with the cut its arm travels along
  green: ({ ink, gap }) => (
    <>
      <Circle cx={24} cy={24} r={21} fill={ink} />
      <Circle cx={24} cy={24} r={8} fill={gap} />
      <Path stroke={gap} strokeWidth={6} d="M24 24 46 2" />
    </>
  ),
  // Power
  yellow: ({ ink }) => <Path fill={ink} d="M28 1 7 28h14l-5 19 25-29H27l9-17Z" />,
  // Fits anywhere
  wild: ({ ink }) => (
    <>
      <Circle cx={24} cy={24} r={12.5} fill="none" stroke={ink} strokeWidth={7} />
      <Path stroke={ink} strokeWidth={7} d="m15 15-9-9M33 15l9-9M15 33l-9 9M33 33l9 9" />
    </>
  ),
  // A rat: a long nose, a round ear apart from the back, short legs and a straight tail
  malware: ({ ink, gap }) => (
    <>
      <Path fill={ink} d="M0 37C6 30 9 13 26 12c11 0 15 10 15 21v4Z" />
      <Circle cx={13.5} cy={15} r={7} fill={ink} stroke={gap} strokeWidth={2.5} />
      <Path fill={ink} d="M12 36h6v7h-6zM32 36h6v7h-6zM40 31h8v4.500h-8z" />
      <Circle cx={8} cy={31} r={2} fill={gap} />
    </>
  ),
  // Two pieces cross over
  transplant: ({ ink, gap }) => (
    <>
      <Path fill="none" stroke={ink} strokeWidth={6} d="M10 12h6l16 24h6M10 36h6l16-24h6" />
      <Path fill={ink} d="M0 4h15v15H0zM33 29h15v15H33z" />
      <Path fill={gap} stroke={ink} strokeWidth={4.5} d="M2.250 31.250h10.500v10.500H2.250zM35.250 6.250h10.500v10.500H35.250z" />
    </>
  ),
  // A crane lifts a piece out of its row
  steal: ({ ink }) => (
    <Path
      fill={ink}
      d="M21 0h6v6h11v12h-6v-6H16v6h-6V6h11ZM17 17h14v13H17ZM0 28h12v14H0ZM36 28h12v14H36ZM0 42h48v5H0Z"
    />
  ),
  // One becomes three
  contagion: ({ ink }) => (
    <>
      <Path fill="none" stroke={ink} strokeWidth={6} d="M10 24h28M14 24 27 8h11M14 24l13 16h11" />
      <Path fill={ink} d="M0 15h18v18H0zM36 1h12v13H36zM36 17.500h12v13H36zM36 34h12v13H36z" />
    </>
  ),
  // Unplugged
  forceDiscard: ({ ink }) => (
    <Path
      fill={ink}
      d="M0 21h7v-8h14v22H7v-8H0zM21 15h9v5.500h-9zM21 27.500h9V33h-9zM36 5h12v38H36v-9h5v-6h-5v-8h5v-6h-5z"
    />
  ),
  // Two whole rows trade places
  swapSystems: ({ ink }) => (
    <>
      <Path stroke={ink} strokeWidth={5} d="M4 8h40M4 40h40" />
      <Path fill={ink} d="M3 2h11v12H3zM18.500 2h11v12h-11zM34 2h11v12H34zM3 34h11v12H3zM18.500 34h11v12h-11zM34 34h11v12H34z" />
      <Path fill={ink} d="M12 17h6v6h5l-8 8.500L7 23h5zM30 31h6v-6h5l-8-8.500L25 25h5z" />
    </>
  ),
};

type Props = Inks & { of: Drawing; size: number };

/** Decorative: label the element around it. */
export const Pictogram = memo(function Pictogram({ of, size, ink, gap }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      {DRAWINGS[of]({ ink, gap })}
    </Svg>
  );
});

/** The rat carries the module it goes for, cut out of its body: color never stands alone. */
export const MalwarePictogram = memo(function MalwarePictogram({ color, size, ink, gap }: Inks & { color: Color; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      {DRAWINGS.malware({ ink, gap })}
      <G x={19.5} y={16.5} scale={0.38}>
        {DRAWINGS[color]({ ink: gap, gap: ink })}
      </G>
    </Svg>
  );
});
