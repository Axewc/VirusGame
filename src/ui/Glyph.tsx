import { memo, type ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Card, Color, Operation } from '../engine/types.ts';
import type { SkinId } from '../game/skins.ts';
import { useSkin } from './skin.ts';
import { SIGN } from './theme.ts';

// Every glyph is drawn on a 48 × 48 grid with heavy, rounded shapes, like a station sign.

type ShapeProps = { skin: SkinId; color: Color; ink: string; fill: string };

function ModuleShape(props: ShapeProps): ReactNode {
  const { skin, color, ink, fill } = props;
  if (skin === 'body' && color !== 'wild') return <OrganShape {...props} />;
  switch (color) {
    case 'blue': // cloud
      return <Path fill={ink} d="M14 37a9 9 0 0 1-1.6-17.9A12.5 12.5 0 0 1 36 17.6 9.8 9.8 0 0 1 35 37Z" />;
    case 'red': // processor
      return (
        <>
          <Path
            stroke={ink}
            strokeWidth={4}
            strokeLinecap="round"
            d="M18 7v34M30 7v34M7 18h34M7 30h34"
          />
          <Rect x={11} y={11} width={26} height={26} rx={5} fill={ink} />
          <Rect x={18.5} y={18.5} width={11} height={11} rx={2} fill={fill} />
        </>
      );
    case 'green': // disk
      return (
        <>
          <Path fill={ink} d="M9 13v22c0 4 6.7 7 15 7s15-3 15-7V13Z" />
          <Ellipse cx={24} cy={13} rx={15} ry={7} fill={ink} />
          <Path
            stroke={fill}
            strokeWidth={3}
            fill="none"
            d="M9 14c0 4 6.7 7 15 7s15-3 15-7M9 25c0 4 6.7 7 15 7s15-3 15-7"
          />
        </>
      );
    case 'yellow': // power
      return <Path fill={ink} stroke={ink} strokeWidth={3} strokeLinejoin="round" d="M27 6 11 27h11l-2 15 17-22H25Z" />;
    case 'wild': // four pieces that make a whole
      return (
        <G rotation={45} origin="24, 24">
          <Rect x={9.5} y={9.5} width={13} height={13} rx={3.5} fill={ink} />
          <Rect x={25.5} y={9.5} width={13} height={13} rx={3.5} fill={ink} />
          <Rect x={9.5} y={25.5} width={13} height={13} rx={3.5} fill={ink} />
          <Rect x={25.5} y={25.5} width={13} height={13} rx={3.5} fill={ink} />
        </G>
      );
  }
}

function OrganShape({ color, ink, fill }: ShapeProps): ReactNode {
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
    default: // brain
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
function CutOut({ skin, color, ink, fill, y }: ShapeProps & { y: number }) {
  return (
    <G x={24 - 24 * 0.46} y={y - 24 * 0.46} scale={0.46}>
      <ModuleShape skin={skin} color={color} ink={fill} fill={ink} />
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
  if (props.skin === 'body') {
    return (
      <>
        <Spikes ink={props.ink} reach={19.5} knob={3.2} />
        <Circle cx={24} cy={24} r={14.5} fill={props.ink} />
        <CutOut {...props} y={24} />
      </>
    );
  }
  return (
    <>
      <Path
        stroke={props.ink}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        d="M12 19 6 14M10 27H3.5M12 34l-6 6M36 19l6-5M38 27h6.5M36 34l6 6M19 12l-4-7M29 12l4-7"
      />
      <Ellipse cx={24} cy={27} rx={14.5} ry={16.5} fill={props.ink} />
      <CutOut {...props} y={27.5} />
    </>
  );
}

function DefenseShape(props: ShapeProps) {
  if (props.skin === 'body') {
    // medicine bottle
    return (
      <>
        <Rect x={13} y={3} width={22} height={8.5} rx={3} fill={props.ink} />
        <Path fill={props.ink} d="M16 14h16c5 2 7 5 7 10v15a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6V24c0-5 2-8 7-10Z" />
        <CutOut {...props} y={29.5} />
      </>
    );
  }
  return (
    <>
      <Path
        fill={props.ink}
        stroke={props.ink}
        strokeWidth={3}
        strokeLinejoin="round"
        d="M24 5 41 10.5V23c0 10-7 16.5-17 20.5C14 39.5 7 33 7 23V10.5Z"
      />
      <CutOut {...props} y={23.5} />
    </>
  );
}

function OperationShape({ skin, operation, ink, fill }: { skin: SkinId; operation: Operation; ink: string; fill: string }): ReactNode {
  const line = { stroke: ink, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  if (skin === 'body') {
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
    }
  }
  switch (operation) {
    case 'transplant':
      return <Path {...line} d="M8 17h30M30 8l9 9-9 9M40 32H10M18 23l-9 9 9 9" />;
    case 'steal': // magnet
      return (
        <>
          <Path stroke={ink} strokeWidth={9} fill="none" d="M13 41V21a11 11 0 0 1 22 0v20" />
          <Path stroke={fill} strokeWidth={3} d="M7 32h12M29 32h12" />
        </>
      );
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
    case 'forceDiscard': // power switch
      return <Path {...line} d="M24 6v17M14 13a16 16 0 1 0 20 0" />;
    case 'swapSystems': // two whole lines trading places
      return (
        <>
          <Path {...line} strokeWidth={4} d="M9 14h30M9 34h30M24 20v8" />
          {[9, 24, 39].flatMap((x) => [14, 34].map((y) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill={ink} />))}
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
  const skin = useSkin().id;
  return (
    <Svg width={props.size} height={props.size} viewBox="0 0 48 48" aria-hidden>
      {shape(props, skin)}
    </Svg>
  );
});

function shape(props: Props, skin: SkinId): ReactNode {
  if ('module' in props) {
    const { fill, ink } = SIGN[props.module];
    return <ModuleShape skin={skin} color={props.module} ink={props.color ?? ink} fill={fill} />;
  }
  if ('symbol' in props) {
    const ink = props.color ?? '#FFFFFF';
    if (skin === 'body' && props.symbol === 'shield') {
      return <Path stroke={ink} strokeWidth={13} strokeLinecap="round" d="M24 9v30M9 24h30" />;
    }
    if (skin === 'body' && props.symbol === 'malware') {
      return (
        <>
          <Spikes ink={ink} reach={19} knob={4} />
          <Circle cx={24} cy={24} r={13} fill={ink} />
        </>
      );
    }
    if (props.symbol === 'shield') {
      return <Path fill={ink} d="M24 4 42 10v13c0 11-7.5 17-18 22C13.5 40 6 34 6 23V10Z" />;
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
        <Path
          stroke={ink}
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
          d="M12 18 5 12M10 27H3M12 35l-7 6M36 18l7-6M38 27h7M36 35l7 6"
        />
        <Ellipse cx={24} cy={26} rx={13} ry={17} fill={ink} />
      </>
    );
  }
  const { card } = props;
  const { fill, ink } = card.kind === 'operation' ? SIGN.operation : SIGN[card.color];
  switch (card.kind) {
    case 'module':
      return <ModuleShape skin={skin} color={card.color} ink={ink} fill={fill} />;
    case 'malware':
      return <MalwareShape skin={skin} color={card.color} ink={ink} fill={fill} />;
    case 'defense':
      return <DefenseShape skin={skin} color={card.color} ink={ink} fill={fill} />;
    case 'operation':
      return <OperationShape skin={skin} operation={card.operation} ink={ink} fill={fill} />;
  }
}
