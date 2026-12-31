import { memo, type ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { Card, Color, Operation } from '../../engine/types.ts';
import { SIGN } from './colors.ts';

// Every glyph is drawn on a 48 × 48 grid with heavy, rounded shapes, like a sign.

type ShapeProps = { color: Color; ink: string; fill: string };

function ModuleShape({ color, ink, fill }: ShapeProps): ReactNode {
  switch (color) {
    case 'blue': // lungs
      return (
        <>
          <Path stroke={ink} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" d="M24 6v14M16 27l8-7 8 7" />
          <Path fill={ink} d="M19 14c-6 0-13 11-13 22 0 5 3 7 7 6 5-1 8-3 8-8V17c0-2-.7-3-2-3Z" />
          <Path fill={ink} d="M29 14c6 0 13 11 13 22 0 5-3 7-7 6-5-1-8-3-8-8V17c0-2 .7-3 2-3Z" />
        </>
      );
    case 'red': // heart
      return <Path fill={ink} d="M24 42C10 32 5 25 5 17.5a10 10 0 0 1 19-4.5 10 10 0 0 1 19 4.5C43 25 38 32 24 42Z" />;
    case 'green': // kidney
      return (
        <>
          <Path fill={ink} d="M22 5C11 5 7 15 7 24s5 19 14 19c7 0 11-5 10-10-.8-4-5-5-5-9s4-4 5.5-8C33.5 10 29 5 22 5Z" />
          <Path stroke={ink} strokeWidth={4.5} strokeLinecap="round" fill="none" d="M27 24h6c5 0 7 4 7 9v8" />
        </>
      );
    case 'wild': // four pieces that make a whole
      return (
        <G rotation={45} origin="24, 24">
          <Rect x={9.5} y={9.5} width={13} height={13} rx={3.5} fill={ink} />
          <Rect x={25.5} y={9.5} width={13} height={13} rx={3.5} fill={ink} />
          <Rect x={9.5} y={25.5} width={13} height={13} rx={3.5} fill={ink} />
          <Rect x={25.5} y={25.5} width={13} height={13} rx={3.5} fill={ink} />
        </G>
      );
    case 'yellow': // brain
      return (
        <>
          <Path
            fill={ink}
            d="M22.5 8.5C20 4 13 5.5 12.5 11 7 12 5 18 8 22c-4 4-2 11 3 12.5C12 41 19.5 43 22.5 39ZM25.5 8.5C28 4 35 5.5 35.5 11 41 12 43 18 40 22c4 4 2 11-3 12.5C36 41 28.5 43 25.5 39Z"
          />
          <Path
            stroke={fill}
            strokeWidth={2.8}
            strokeLinecap="round"
            fill="none"
            d="M13.5 19c3 0 5 1.5 5 4.5M12.5 31c2.5.5 5-.5 6-3M34.5 19c-3 0-5 1.5-5 4.5M35.5 31c-2.5.5-5-.5-6-3"
          />
        </>
      );
  }
}

/** The module a malware or defense works on, cut out of its glyph: colors never stand alone. */
function CutOut({ color, ink, fill, y }: ShapeProps & { y: number }) {
  return (
    <G x={24 - 24 * 0.46} y={y - 24 * 0.46} scale={0.46}>
      <ModuleShape color={color} ink={fill} fill={ink} />
    </G>
  );
}

/** Eight spikes around a round germ, each with a knob. */
function Spikes({ ink, reach, knob }: { ink: string; reach: number; knob: number }) {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const x = 24 + reach * Math.cos((i * Math.PI) / 4);
        const y = 24 + reach * Math.sin((i * Math.PI) / 4);
        return (
          <G key={i}>
            <Path stroke={ink} strokeWidth={knob * 1.1} d={`M24 24L${x} ${y}`} />
            <Circle cx={x} cy={y} r={knob} fill={ink} />
          </G>
        );
      })}
    </>
  );
}

function MalwareShape(props: ShapeProps) {
  return (
    <>
      <Spikes ink={props.ink} reach={19.5} knob={3.2} />
      <Circle cx={24} cy={24} r={14.5} fill={props.ink} />
      <CutOut {...props} y={24} />
    </>
  );
}

/** A medicine bottle. */
function DefenseShape(props: ShapeProps) {
  return (
    <>
      <Rect x={13} y={3} width={22} height={8.5} rx={3} fill={props.ink} />
      <Path fill={props.ink} d="M16 14h16c5 2 7 5 7 10v15a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6V24c0-5 2-8 7-10Z" />
      <CutOut {...props} y={29.5} />
    </>
  );
}

function OperationShape({ operation, ink, fill }: { operation: Operation; ink: string; fill: string }): ReactNode {
  const line = { stroke: ink, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  switch (operation) {
    case 'steal': // syringe
      return (
        <G rotation={45} origin="24, 24">
          <Path {...line} strokeWidth={4} d="M17 3h14M24 3v9M24 38v9" />
          <Rect x={15} y={11} width={18} height={27} rx={4} fill={ink} />
          <Path stroke={fill} strokeWidth={3} strokeLinecap="round" d="M20 18h8M20 24.5h8M20 31h8" />
        </G>
      );
    case 'forceDiscard': // behind a closed door
      return (
        <>
          <Rect x={10} y={4} width={28} height={40} rx={5} fill={ink} />
          <Path stroke={fill} strokeWidth={5} strokeLinecap="round" d="M18 24h12" />
        </>
      );
    case 'swapSystems': // two people trading places
      return (
        <>
          {[13, 35].map((x) => (
            <G key={x}>
              <Circle cx={x} cy={11} r={6} fill={ink} />
              <Path fill={ink} d={`M${x - 9} 31v-3a9 9 0 0 1 18 0v3Z`} />
            </G>
          ))}
          <Path {...line} strokeWidth={4} d="M10 40h28M33 35.5l5 4.5-5 4.5M15 35.5 10 40l5 4.5" />
        </>
      );
    case 'transplant':
      return <Path {...line} d="M8 17h30M30 8l9 9-9 9M40 32H10M18 23l-9 9 9 9" />;
    case 'contagion':
      return (
        <>
          <Path {...line} strokeWidth={4} d="M24 25 10 11M24 25l15-11M24 25l1 15" />
          <Circle cx={24} cy={25} r={8.5} fill={ink} />
          <Circle cx={9.5} cy={10.5} r={5} fill={ink} />
          <Circle cx={39} cy={13.5} r={5} fill={ink} />
          <Circle cx={25} cy={40.5} r={5} fill={ink} />
        </>
      );
  }
}

type Props = { size: number; color?: string } & (
  | { card: Card }
  | { module: Color }
  | { symbol: 'malware' | 'shield' | 'lock' }
);

/** The icon alone, on whatever is behind it. Decorative: label the element around it. */
export const Glyph = memo(function Glyph(props: Props) {
  return (
    <Svg width={props.size} height={props.size} viewBox="0 0 48 48" aria-hidden>
      {shape(props)}
    </Svg>
  );
});

function shape(props: Props): ReactNode {
  if ('module' in props) {
    const { fill, ink } = SIGN[props.module];
    return <ModuleShape color={props.module} ink={props.color ?? ink} fill={fill} />;
  }
  if ('symbol' in props) {
    const ink = props.color ?? '#FFFFFF';
    if (props.symbol === 'shield') {
      return <Path stroke={ink} strokeWidth={13} strokeLinecap="round" d="M24 9v30M9 24h30" />;
    }
    if (props.symbol === 'lock') {
      return (
        <>
          <Path stroke={ink} strokeWidth={6} fill="none" d="M14 24v-7a10 10 0 0 1 20 0v7" />
          <Rect x={7} y={21} width={34} height={23} rx={6} fill={ink} />
        </>
      );
    }
    return (
      <>
        <Spikes ink={ink} reach={19} knob={4} />
        <Circle cx={24} cy={24} r={13} fill={ink} />
      </>
    );
  }
  const { card } = props;
  const { fill, ink } = card.kind === 'operation' ? SIGN.operation : SIGN[card.color];
  switch (card.kind) {
    case 'module':
      return <ModuleShape color={card.color} ink={ink} fill={fill} />;
    case 'malware':
      return <MalwareShape color={card.color} ink={ink} fill={fill} />;
    case 'defense':
      return <DefenseShape color={card.color} ink={ink} fill={fill} />;
    case 'operation':
      return <OperationShape operation={card.operation} ink={ink} fill={fill} />;
  }
}
