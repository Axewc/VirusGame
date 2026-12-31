import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import type { Card } from '../../engine/types.ts';
import { cardTitle } from '../../game/text.ts';
import { useSkin } from '../skin.ts';
import { keepColors, rem, useType } from '../theme.ts';
import { INK, PINK, usePaper } from './colors.ts';
import { Frame } from './Frame.tsx';
import { Bug, Part, Service } from './Part.tsx';

/** How deep the teeth of a torn or sawn edge go, and the cut corners of a tag. */
const TORN_EDGE = 7;
const SAW = 4;
const CUT = 16;

/** Each kind of card has its own outline: it is told apart before it is read. */
function outline(kind: Card['kind'], w: number, h: number): string {
  const points: [number, number][] = [];
  switch (kind) {
    case 'module':
      points.push([0, 0], [w, 0], [w, h], [0, h]);
      break;
    case 'malware': {
      const teeth = 8;
      points.push([0, 0], [w, 0], [w, h - TORN_EDGE]);
      for (let i = teeth - 1; i >= 0; i--) points.push([(w * (i + 0.5)) / teeth, h], [(w * i) / teeth, h - TORN_EDGE]);
      break;
    }
    case 'defense': {
      const teeth = Math.max(4, Math.round(h / 16));
      points.push([SAW, 0], [w - SAW, 0]);
      for (let i = 0; i < teeth; i++) points.push([w, (h * (i + 0.5)) / teeth], [w - SAW, (h * (i + 1)) / teeth]);
      points.push([SAW, h]);
      for (let i = teeth; i > 0; i--) points.push([0, (h * (i - 0.5)) / teeth], [SAW, (h * (i - 1)) / teeth]);
      break;
    }
    case 'operation': {
      const cut = Math.min(CUT, w * 0.24);
      points.push([cut, 0], [w - cut, 0], [w, cut], [w, h], [0, h], [0, cut]);
    }
  }
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function useInks(kind: Card['kind']): { back: string; front: string } {
  const paper = usePaper().on;
  if (kind === 'malware') return { back: INK, front: paper };
  return { back: kind === 'defense' ? PINK : paper, front: INK };
}

/** The outline of a card, `hole` included, filling the space behind what goes on it. */
export function Shape({ kind, width, height }: { kind: Card['kind']; width: number; height: number }) {
  const { back, front } = useInks(kind);
  return (
    <View style={styles.shape}>
      <Svg width={width + 2} height={height + 2} viewBox={`-1 -1 ${width + 2} ${height + 2}`} aria-hidden>
        <Polygon points={outline(kind, width, height)} fill={back} stroke={front} strokeWidth={2} strokeLinejoin="round" />
        {kind === 'operation' && <Circle cx={width / 2} cy={width < 80 ? 6 : 9} r={width < 80 ? 2.5 : 4} fill={INK} />}
      </Svg>
    </View>
  );
}

/** What a card is about. A seal shows on a label which part it is for. */
export function Picture({ card, size, label = true }: { card: Card; size: number; label?: boolean }) {
  const paper = usePaper().on;
  switch (card.kind) {
    case 'operation':
      return <Service of={card.operation} size={size} paper={paper} />;
    case 'malware':
      return <Bug color={card.color} size={size} line={paper} />;
    case 'module':
      return <Part of={card.color} size={size} line={INK} hollow={paper} />;
    case 'defense':
      return label ? (
        <View style={[styles.label, { backgroundColor: paper }]}>
          <Part of={card.color} size={size - 12} line={INK} hollow={paper} />
        </View>
      ) : (
        <Part of={card.color} size={size - 4} line={INK} hollow={PINK} />
      );
  }
}

type Props = { card: Card; selected: boolean; faded: boolean };

export function CardPlate({ card, selected, faded, width, height, picture }: Props & { width: number; height: number; picture: number }) {
  const { type, name } = cardTitle(card, useSkin());
  const letters = useType();
  const { front } = useInks(card.kind);
  return (
    <View {...keepColors} style={[styles.plate, { width, height }, card.kind === 'operation' && styles.tag]}>
      <Shape kind={card.kind} width={width} height={height} />
      <Text style={[styles.type, letters.strong, { color: front }]}>{type}</Text>
      <View style={faded && styles.faded}>
        <Picture card={card} size={picture} />
      </View>
      <Text style={[styles.name, letters.strong, { color: front }]}>{name}</Text>
      {selected && <Frame />}
    </View>
  );
}

/** How much of a row its outline takes. */
const TILE = 44;

/** The same card as a row, for narrow screens and large text. */
export function CardRow({ card, selected, faded, height }: Props & { height: number }) {
  const { type, name } = cardTitle(card, useSkin());
  const letters = useType();
  const paper = usePaper().on;
  return (
    <View {...keepColors} style={[styles.row, { minHeight: height, backgroundColor: paper }]}>
      <View style={[styles.tile, { height }]}>
        <Shape kind={card.kind} width={TILE} height={height} />
        <View style={[card.kind === 'operation' && styles.underHole, faded && styles.faded]}>
          <Picture card={card} size={28} label={false} />
        </View>
      </View>
      <View style={styles.words}>
        <Text style={[styles.name, letters.strong, styles.onPaper]}>{name}</Text>
        <Text style={[styles.type, letters.strong, styles.onPaper]}>{type}</Text>
      </View>
      {selected && <Frame />}
    </View>
  );
}

const styles = StyleSheet.create({
  shape: { position: 'absolute', left: -1, top: -1 },
  label: { borderWidth: 2, borderColor: INK, padding: 4 },
  faded: { opacity: 0.4 },
  plate: { alignItems: 'center', justifyContent: 'space-between', paddingTop: 7, paddingBottom: 9 },
  tag: { paddingTop: 15 },
  type: { fontSize: rem(13), lineHeight: rem(14), userSelect: 'none' },
  name: { fontSize: rem(16), lineHeight: rem(18), userSelect: 'none' },
  onPaper: { color: INK },
  row: { flexDirection: 'row', alignItems: 'center' },
  tile: { width: TILE, alignItems: 'center', justifyContent: 'center' },
  underHole: { marginTop: 8 },
  words: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 10,
    paddingHorizontal: 12,
    paddingVertical: 3,
  },
});
