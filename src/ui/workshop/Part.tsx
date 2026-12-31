import { memo, type ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { Color, Operation } from '../../engine/types.ts';
import { INK, PAINT } from './colors.ts';

// Objects on a 48 × 48 grid, painted and outlined. All original.

/** `line` outlines, `hollow` is what shows through: ink on paper, or paper on ink. */
type Inks = { line: string; hollow: string };

const PARTS: Record<Color, (inks: Inks) => ReactNode> = {
  // A screen on its stand
  blue: ({ line, hollow }) => (
    <>
      <Path d="M3 8h42v27H3z" fill={PAINT.blue} stroke={line} strokeWidth={3.5} />
      <Path d="M10 15h28v13H10z" fill={hollow} />
      <Path d="M15 43.5h18M24 35v8" stroke={line} strokeWidth={5} />
    </>
  ),
  // A battery
  red: ({ line, hollow }) => (
    <>
      <Path d="M19 3h10v7H19z" fill={line} />
      <Path d="M12 10h24v35H12z" fill={PAINT.red} stroke={line} strokeWidth={3.5} />
      <Path d="M24 17v14M17 24h14" stroke={hollow} strokeWidth={5} />
      <Path d="M18 38h12" stroke={hollow} strokeWidth={4} />
    </>
  ),
  // A fan
  green: ({ line, hollow }) => (
    <>
      {[0, 120, 240].map((turn) => (
        <Path
          key={turn}
          transform={`rotate(${turn} 24 25)`}
          d="M24 25C13 20 13 5 25 2.500 35 4 34 15 24 25Z"
          fill={PAINT.green}
          stroke={line}
          strokeWidth={3.2}
          strokeLinejoin="round"
        />
      ))}
      <Circle cx={24} cy={25} r={5.5} fill={hollow} stroke={line} strokeWidth={3} />
    </>
  ),
  // A speaker
  yellow: ({ line }) => (
    <>
      <Path d="M4 17h10L29 5v38L14 31H4z" fill={PAINT.yellow} stroke={line} strokeWidth={3.5} strokeLinejoin="round" />
      <Path d="M35 17q5 7 0 14M40.500 11q9 13 0 26" fill="none" stroke={line} strokeWidth={4} />
    </>
  ),
  // Fits anywhere: the four colors, held by a screw
  wild: ({ line, hollow }) => (
    <>
      <Path d="M5 5h19v19H5z" fill={PAINT.blue} />
      <Path d="M24 5h19v19H24z" fill={PAINT.red} />
      <Path d="M5 24h19v19H5z" fill={PAINT.yellow} />
      <Path d="M24 24h19v19H24z" fill={PAINT.green} />
      <Path d="M5 5h38v38H5z" fill="none" stroke={line} strokeWidth={3.5} />
      <Circle cx={24} cy={24} r={9} fill={hollow} stroke={line} strokeWidth={3.5} />
      <Path d="M19 29l10-10" stroke={line} strokeWidth={3.5} />
    </>
  ),
};

type PartProps = { of: Color; size: number } & Inks;

export const Part = memo(({ of, size, line, hollow }: PartProps) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
    {PARTS[of]({ line, hollow })}
  </Svg>
));

/** A beetle made of plain shapes: it should be funny, not revolting. */
function Beetle({ color, line }: { color: Color | null; line: string }) {
  return (
    <>
      <Path
        d="M20 11Q17 3 8 3M28 11Q31 3 40 3M15 21 6 16M33 21l9-5M14 29H4M34 29h10M16 36 8 44M32 36l8 8"
        stroke={line}
        strokeWidth={3}
        strokeLinecap="square"
        fill="none"
      />
      <Ellipse
        cx={24}
        cy={29}
        rx={10.5}
        ry={16}
        fill={color === null || color === 'wild' ? 'none' : PAINT[color]}
        stroke={line}
        strokeWidth={3}
      />
      {color === 'wild' && (
        <>
          <Path d="M24 15a9 14 0 0 0-9 14h9z" fill={PAINT.blue} />
          <Path d="M24 15a9 14 0 0 1 9 14h-9z" fill={PAINT.red} />
          <Path d="M15 29a9 14 0 0 0 9 14V29z" fill={PAINT.yellow} />
          <Path d="M33 29a9 14 0 0 1-9 14V29z" fill={PAINT.green} />
        </>
      )}
      <Path d="M15 20Q24 26 33 20M24 24v20" stroke={line} strokeWidth={3} fill="none" />
      <Ellipse cx={24} cy={13} rx={6} ry={4} fill={line} />
    </>
  );
}

type BugProps = { color: Color; size: number; line: string };

export const Bug = memo(({ color, size, line }: BugProps) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
    <Beetle color={color} line={line} />
  </Svg>
));

/** A whole order, small: its stub and its places. */
const strip = (y: number, paper: string) => (
  <>
    <Path d={`M2 ${y}h44v11H2z`} fill={paper} stroke={INK} strokeWidth={3} />
    <Path d={`M2 ${y}h12v11H2z`} fill={INK} />
    <Path d={`M22 ${y}v11M30 ${y}v11M38 ${y}v11`} stroke={INK} strokeWidth={2} />
  </>
);

const arrow = (d: string) => <Path d={d} fill="none" stroke={INK} strokeWidth={3.6} />;

const SERVICES: Record<Operation, (paper: string) => ReactNode> = {
  // Two different things change places
  transplant: (paper) => (
    <>
      <Circle cx={12} cy={12} r={9} fill={INK} />
      <Path d="M36 26 47 45H25z" fill={paper} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      {arrow('M26 11h12v9M32.500 15l5.500 6 5.500-6M22 37H10v-9M4.500 33l5.500-6 5.500 6')}
    </>
  ),
  // Tongs lift something away
  steal: (paper) => (
    <>
      <Path d="M24 0v9" stroke={INK} strokeWidth={4} />
      <Path d="M8 24V15q0-6 6-6h20q6 0 6 6v9" fill="none" stroke={INK} strokeWidth={4.5} />
      {arrow('M4 21l5 7 6-5M44 21l-5 7-6-5')}
      <Path d="M13 27h22v18H13z" fill={paper} stroke={INK} strokeWidth={3} />
      {arrow('M24 41V31M19.500 35l4.500-5 4.500 5')}
    </>
  ),
  // A bug moves on
  contagion: () => (
    <>
      <G transform="translate(-2 9) scale(0.62)">
        <Beetle color={null} line={INK} />
      </G>
      {arrow('M30 24h13M37 17l7 7-7 7')}
    </>
  ),
  // The sign on the door, and three cards crossed out
  forceDiscard: (paper) => (
    <>
      {arrow('M13 15 24 4l11 11')}
      <Path d="M2 15h44v17H2z" fill={INK} />
      <Path d="M10 23.500h28" stroke={paper} strokeWidth={5} />
      <Path d="M6 36h9v10H6zM19.500 36h9v10h-9zM33 36h9v10h-9z" fill={paper} stroke={INK} strokeWidth={3} />
      <Path d="M6 46l9-10M19.500 46l9-10M33 46l9-10" stroke={INK} strokeWidth={2.5} />
    </>
  ),
  // Two whole orders change places
  swapSystems: (paper) => (
    <>
      {strip(2, paper)}
      {strip(35, paper)}
      {arrow('M15 16v14M9.500 25l5.500 6 5.500-6M33 32V18M27.500 23l5.500-6 5.500 6')}
    </>
  ),
};

type ServiceProps = { of: Operation; size: number; paper: string };

export const Service = memo(({ of, size, paper }: ServiceProps) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
    {SERVICES[of](paper)}
  </Svg>
));
