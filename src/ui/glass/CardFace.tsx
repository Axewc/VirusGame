import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import type { Card, Operation } from '../../engine/types.ts';
import { cardTitle } from '../../game/text.ts';
import { useSkin } from '../skin.ts';
import { keepColors, rem, usePalette, useType } from '../theme.ts';
import { EDGE, INK, onStone, PAINT, PAPER } from './colors.ts';
import { useGround } from './ground.ts';
import { Plant, Potted, Rock } from './Plant.tsx';
import { arrow, shape } from './shapes.ts';

const ROUND = { strokeLinejoin: 'round' } as const;
const STONE = [[9, 112], [3, 58], [17, 20], [44, 4], [80, 9], [103, 36], [105, 92], [92, 134], [60, 149], [24, 142]] as const;

/** Four kinds, four outlines: a house, a cut stone, two panes and somebody talking. */
function Outline({ card, width, height }: { card: Card; width: number; height: number }) {
  const { glass } = useGround();
  const OUTLINES: Record<Card['kind'], () => ReactNode> = {
    module: () => (
      <>
        <Path d="M3 149V31L54 3L105 31V149Z" fill={glass} stroke={INK} strokeWidth={3} {...ROUND} />
        <Path d="M8 146V34L54 8.6L100 34V146" stroke={EDGE} strokeWidth={3} fill="none" />
      </>
    ),
    malware: () =>
      card.kind === 'malware' && (
        <>
          <Path d={shape(STONE)} fill={PAINT[card.color]} stroke={PAPER} strokeWidth={3} {...ROUND} />
          <Path
            d="M17 20L21 42L3 58M103 36L93 50L105 92M9 112L20 118L24 142"
            stroke={onStone(card.color)}
            strokeWidth={1.6}
            strokeOpacity={0.55}
            fill="none"
          />
        </>
      ),
    defense: () => (
      <>
        <Path d="M14 3H105V138H14Z" fill={EDGE} stroke={INK} strokeWidth={3} {...ROUND} />
        <Path d="M3 14H95V149H3Z" fill={glass} stroke={INK} strokeWidth={3} {...ROUND} />
        <Path d="M8 144H90V20" stroke={EDGE} strokeWidth={4.5} fill="none" />
        <Path d="M12 38L28 22M12 50L22 40" stroke={EDGE} strokeWidth={3} />
      </>
    ),
    operation: () => (
      <Path
        d="M11 3H97Q105 3 105 11V122Q105 130 97 130H50L22 149V130H11Q3 130 3 122V11Q3 3 11 3Z"
        fill={PAPER}
        stroke={INK}
        strokeWidth={3}
        {...ROUND}
      />
    ),
  };
  return (
    <Svg style={styles.outline} width={width} height={height} viewBox="0 0 108 152" preserveAspectRatio="none" aria-hidden>
      {OUTLINES[card.kind]()}
    </Svg>
  );
}

function Arrow({ along, wide = 7, head = 12 }: { along: readonly (readonly [number, number])[]; wide?: number; head?: number }) {
  const drawn = arrow(along, head);
  return (
    <>
      <Path d={drawn.shaft} stroke={INK} strokeWidth={wide} fill="none" />
      <Path d={drawn.head} fill={INK} />
    </>
  );
}

const small = (of: 'red' | 'yellow', x: number, y: number, size: number, detail?: string) => (
  <G transform={`translate(${x - size / 2} ${y - size}) scale(${size / 100})`}>
    <Plant of={of} flat={detail ? { color: INK, detail } : { color: INK }} />
  </G>
);

/** A row of roofs. */
const ROOFS = (y: number) => `M8 ${y + 28}V${y + 12}L22 ${y}L36 ${y + 12}L50 ${y}L64 ${y + 12}L78 ${y}L92 ${y + 12}V${y + 28}Z`;

const TRICKS: Record<Operation, () => ReactNode> = {
  // Two plants that change places
  transplant: () => (
    <>
      {small('red', 25, 78, 46)}
      {small('yellow', 75, 78, 46, PAPER)}
      <Arrow along={[[20, 14], [70, 14]]} />
      <Arrow along={[[80, 92], [30, 92]]} />
    </>
  ),
  // A plant that comes out with its roots, and the hole
  steal: () => (
    <>
      {small('red', 50, 60, 58)}
      <Path d="M50 58V78M50 62C44 66 38 66 34 74M50 62C56 66 62 66 66 74" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d="M2 82H24L34 96H66L76 82H98" stroke={INK} strokeWidth={6} fill="none" {...ROUND} />
      <Arrow along={[[90, 58], [90, 24]]} wide={6} head={10} />
      <Arrow along={[[10, 58], [10, 24]]} wide={6} head={10} />
    </>
  ),
  // A stone that bounces from a broken roof to a whole one
  contagion: () => (
    <>
      <Path d="M3 98V66L18 54L22 74L30 70L37 80V98Z" fill={INK} />
      <Path d="M63 98V70.3L80 56L97 70.3V98Z" fill={INK} />
      <Path d="M24 48C28 12 52 2 66 22" stroke={INK} strokeWidth={6} strokeLinecap="round" strokeDasharray="1 11" fill="none" />
      <Rock of="wild" x={77} y={37} r={15} />
    </>
  ),
  // A hand that froze
  forceDiscard: () => (
    <>
      {[-24, 24].map((turn) => (
        <Rect key={turn} transform={`rotate(${turn} 50 104)`} x={29} y={18} width={42} height={62} rx={3} fill={PAPER} stroke={INK} strokeWidth={5} />
      ))}
      <Rect x={25} y={14} width={50} height={74} rx={3} fill={PAPER} stroke={INK} strokeWidth={5} />
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <Path key={turn} transform={`rotate(${turn} 50 51)`} d="M50 51V29M43 33L50 40L57 33" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" {...ROUND} />
      ))}
    </>
  ),
  // Two rows of houses that change places
  swapSystems: () => (
    <>
      <Path d={ROOFS(4)} fill={INK} stroke={INK} strokeWidth={5} {...ROUND} />
      <Path d={ROOFS(68)} fill={PAPER} stroke={INK} strokeWidth={5} {...ROUND} />
      <Arrow along={[[34, 38], [34, 50]]} head={11} />
      <Arrow along={[[66, 62], [66, 50]]} head={11} />
    </>
  ),
};

/** What a card is about, in a square. */
export function Picture({ card, size }: { card: Card; size: number }) {
  const draw = () => {
    if (card.kind === 'operation') return TRICKS[card.operation]();
    if (card.kind === 'module') return <Potted of={card.color} x={50} y={99} size={78} />;
    const flat = card.kind === 'malware' && card.color !== 'wild' ? { color: onStone(card.color), detail: PAINT[card.color] } : undefined;
    return <Plant of={card.color} flat={flat} />;
  };
  return (
    <Svg width={size} height={size} viewBox="-2 -2 104 104" aria-hidden>
      {draw()}
    </Svg>
  );
}

const inkOf = (card: Card) => (card.kind === 'malware' ? onStone(card.color) : INK);

/** Where its words go, as parts of the height of a card: each outline leaves its own room. */
const ROOM: Record<Card['kind'], { top: number; bottom: number; left: number; right: number }> = {
  module: { top: 0.16, bottom: 0.035, left: 0, right: 0 },
  malware: { top: 0.13, bottom: 0.1, left: 0, right: 0 },
  defense: { top: 0.13, bottom: 0.06, left: 0, right: 0.07 },
  operation: { top: 0.06, bottom: 0.17, left: 0, right: 0 },
};

type PlateProps = { card: Card; faded: boolean; width: number; height: number; picture: number; /** Its kind, where there is room: its outline says it too. */ kind: boolean };

/** A card in hand. */
export function CardPlate({ card, faded, width, height, picture, kind }: PlateProps) {
  const { type: word, name } = cardTitle(card, useSkin());
  const type = useType();
  const color = inkOf(card);
  const { top, bottom, left, right } = ROOM[card.kind];
  // Nothing may stick out of a card: the longest name has nine letters.
  const letters = Math.min(17, width * 0.17);
  return (
    <View
      {...keepColors}
      style={[styles.plate, { width, height, paddingTop: top * height, paddingBottom: bottom * height, paddingLeft: left * width, paddingRight: right * width }]}
    >
      <Outline card={card} width={width} height={height} />
      <Text style={[styles.kind, type.medium, { color }, !kind && styles.unseen]}>{word}</Text>
      <View style={faded && styles.faded}>
        <Picture card={card} size={picture} />
      </View>
      <Text style={[type.title, { color, fontSize: rem(letters), lineHeight: rem(letters * 1.2) }]}>{name}</Text>
    </View>
  );
}

/** A card as wide as there is, for large text. */
export function CardRow({ card, faded, height }: { card: Card; faded: boolean; height: number }) {
  const { type: word, name } = cardTitle(card, useSkin());
  const type = useType();
  const { text, muted } = usePalette();
  return (
    <View style={[styles.row, { minHeight: height, borderColor: muted }]}>
      <CardSign card={card} height={height - 12} faded={faded} />
      <Text style={[styles.rowName, type.title, { color: text }]}>{name}</Text>
      <Text style={[styles.rowKind, type.medium, { color: muted }]}>{word}</Text>
    </View>
  );
}

/** A card without words. */
export function CardSign({ card, height, faded = false }: { card: Card; height: number; faded?: boolean }) {
  const width = height * 0.82;
  const { top, bottom, right } = ROOM[card.kind];
  const low = card.kind === 'module' ? 0.08 : 0;
  return (
    <View {...keepColors} style={[styles.sign, { width, height, paddingTop: (top - 0.06) * height + low * height, paddingBottom: (bottom - 0.03) * height, paddingRight: right * width }]}>
      <Outline card={card} width={width} height={height} />
      <View style={faded && styles.faded}>
        <Picture card={card} size={height * 0.6} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outline: { position: 'absolute', top: 0, left: 0 },
  plate: { alignItems: 'center', justifyContent: 'space-between' },
  kind: { fontSize: rem(13), lineHeight: rem(15) },
  // Still read aloud.
  unseen: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  faded: { opacity: 0.35 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 2, borderRadius: 5 },
  rowName: { flex: 1, fontSize: rem(17), lineHeight: rem(21) },
  rowKind: { fontSize: rem(13), lineHeight: rem(17) },
  sign: { alignItems: 'center', justifyContent: 'center' },
});
