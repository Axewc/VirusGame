import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { Color, Module, ModuleStatus } from '../../engine/types.ts';
import { EDGE, INK, PAPER, POT } from './colors.ts';
import { useGround } from './ground.ts';
import { Potted, Rock } from './Plant.tsx';
import { line, shape } from './shapes.ts';
import { TALL } from './sizes.ts';

// On a 100 × 130 box: walls, where the roof starts, its tip and the ground.
const [LEFT, RIGHT, EAVES, TIP, GROUND] = [13, 87, 62, 33, 130];
const WHOLE = [[LEFT, GROUND], [LEFT, EAVES], [50, TIP], [RIGHT, EAVES], [RIGHT, GROUND]] as const;
const SMASHED = [[LEFT, GROUND], [LEFT, EAVES], [45, 35.5], [52, 60], [43, 72], [66, 92], [RIGHT, 80], [RIGHT, GROUND]] as const;
/** The middle of a thick frame around the house. */
const IRON = [[9, GROUND], [9, 60], [50, 27.8], [91, 60], [91, GROUND]] as const;
const RIVETS = [[9, 72], [9, 96], [9, 119], [91, 72], [91, 96], [91, 119], [29.5, 43.5], [70.5, 43.5], [50, 29]] as const;

type Props = {
  color: Color;
  status: ModuleStatus;
  /** The stone that broke it. */
  malware?: Color | null;
  /** It has just lost its second roof. */
  chipped?: boolean;
  width: number;
};

/** The color of the stone in a broken house. */
export function stoneIn(module: Module): Color | null {
  const card = module.attached.find(({ kind }) => kind === 'malware');
  return card?.kind === 'malware' ? card.color : null;
}

/** A plant in its greenhouse. Each state has an outline of its own. */
export const House = memo(({ color, status, malware, chipped = false, width }: Props) => {
  const { glass, outline } = useGround();
  const bars = (d: string) => <Path d={d} stroke={EDGE} strokeWidth={3} fill="none" />;
  const roof = (ink: string, edge: string) => (
    <>
      <Path d={ink} stroke={outline} strokeWidth={12.5} fill="none" />
      <Path d={edge} stroke={EDGE} strokeWidth={6.5} fill="none" />
    </>
  );
  const box = { width, height: width * TALL, viewBox: '0 0 100 130', 'aria-hidden': true } as const;

  if (status === 'infected') {
    const other = malware != null && malware !== color;
    const size = other ? 19 : 17.5;
    return (
      <Svg {...box}>
        <Path d={shape(SMASHED)} fill={glass} />
        {bars(`M37 ${GROUND}V46M${LEFT} ${EAVES}H45M63 ${GROUND}V90`)}
        <Path d={line(SMASHED)} stroke={outline} strokeWidth={3.6} strokeLinejoin="round" fill="none" />
        <Potted of={color} x={38} y={GROUND - 1} size={other ? 47 : 52} turn={-13} />
        <Rock of={malware ?? color} x={70} y={GROUND - size} r={size} sign={other} />
      </Svg>
    );
  }
  if (status === 'immunized') {
    return (
      <Svg {...box}>
        <Path d={line(IRON)} stroke={outline} strokeWidth={20} fill="none" />
        <Path d={shape(WHOLE)} fill={glass} />
        {bars(`M37 ${GROUND}V52M63 ${GROUND}V52`)}
        <Path d={`M${LEFT} ${EAVES + 2}H${RIGHT}`} stroke={INK} strokeWidth={7} />
        <Path d={line(IRON)} stroke={INK} strokeWidth={15} fill="none" />
        <Potted of={color} x={50} y={GROUND - 1} size={56} />
        {RIVETS.map(([cx, cy]) => (
          <Circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={2.9} fill={PAPER} />
        ))}
      </Svg>
    );
  }
  return (
    <Svg {...box}>
      <Path d={shape(WHOLE)} fill={glass} />
      {bars(`M37 ${GROUND}V52M63 ${GROUND}V52M${LEFT} ${EAVES}H${RIGHT}`)}
      <Path d={shape(WHOLE)} stroke={outline} strokeWidth={3.2} strokeLinejoin="round" fill="none" />
      <Potted of={color} x={50} y={GROUND - 1} size={60} />
      {status === 'protected' && roof('M1 53.5L50 15L99 53.5', 'M3.4 51.6L50 15L96.6 51.6')}
      {/* What is left of it. */}
      {status === 'healthy' && chipped && roof('M1 53.5L15 42.5M99 53.5L88 45', 'M3.4 51.6L13 44M96.6 51.6L90 46.6')}
    </Svg>
  );
});

/** Where the next plant goes. With a broken pot, if there was one and a rival took it. */
export function Plot({ width, remains = false }: { width: number; remains?: boolean }) {
  return (
    <Svg width={width} height={width * TALL} viewBox="0 0 100 130" aria-hidden>
      <Path d="M16 118V128.5H84V118" stroke={useGround().outline} strokeWidth={3.4} fill="none" />
      {remains && <Path d="M26 127L30 108L39 114L44 104L50 127ZM57 127L61 113L70 118L75 127Z" fill={POT} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />}
    </Svg>
  );
}
