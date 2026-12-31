import { StyleSheet, Text, View } from 'react-native';
import type { Card } from '../../engine/types.ts';
import { cardTitle } from '../../game/text.ts';
import { useSkin } from '../skin.ts';
import { keepColors, rem, usePalette, useType } from '../theme.ts';
import { Stripes, WildDisc } from './Band.tsx';
import { INK, PAINT, PLATE } from './colors.ts';
import { Frame } from './Frame.tsx';
import { MalwarePictogram, Pictogram } from './Pictogram.tsx';

/** What a card shows: its paint and its drawing. */
export function Picture({ card, width, height }: { card: Card; width: number; height: number }) {
  const size = Math.round(Math.min(width * 0.8, height * 0.76));
  if (card.kind === 'operation') {
    return (
      <View style={[styles.center, { height, backgroundColor: PLATE }]}>
        <Pictogram of={card.operation} size={size} ink={INK} gap={PLATE} />
      </View>
    );
  }
  const { fill, ink } = PAINT[card.color];
  const wild = card.color === 'wild';
  const bar = Math.max(6, Math.round(height * 0.13));
  return (
    <View style={[styles.center, styles.clip, { height, backgroundColor: fill }]}>
      {wild && card.kind !== 'malware' && <Stripes />}
      {card.kind === 'malware' ? (
        <MalwarePictogram color={card.color} size={Math.round(size * 1.08)} ink={ink} gap={fill} />
      ) : (
        <View style={card.kind === 'defense' && { marginBottom: bar + 4 }}>
          {wild ? (
            <WildDisc size={size * 0.8} />
          ) : (
            <Pictogram of={card.color} size={Math.round(card.kind === 'defense' ? size * 0.8 : size)} ink={ink} gap={fill} />
          )}
        </View>
      )}
      {card.kind === 'defense' && (
        <View style={[styles.bar, { height: bar, backgroundColor: ink }, wild && styles.edged]} />
      )}
    </View>
  );
}

/** The plate tells the kind apart: ink for attacks and operations, light for defenses, all paint for modules. */
function plateOf(card: Card): { back: string; front: string } {
  if (card.kind === 'defense') return { back: PLATE, front: INK };
  if (card.kind === 'module' && card.color !== 'wild') return { back: PAINT[card.color].fill, front: PAINT[card.color].ink };
  return { back: INK, front: PLATE };
}

type Props = { card: Card; selected: boolean; faded: boolean };

/** A card as a plate: its kind above, its name below. */
export function CardPlate({ card, selected, faded, width, picture }: Props & { width: number; picture: number }) {
  const { type, name } = cardTitle(card, useSkin());
  const letters = useType();
  const { back, front } = plateOf(card);
  return (
    <View>
      <View {...keepColors} style={[styles.plate, { width, backgroundColor: back, borderColor: usePalette().text }]}>
        <Text style={[styles.type, letters.strong, { color: front }]}>{type}</Text>
        <View style={faded && styles.faded}>
          <Picture card={card} width={width - 4} height={picture} />
        </View>
        <Text style={[styles.name, letters.strong, { color: front }]}>{name}</Text>
      </View>
      {selected && <Frame left={-6} right={-6} top={-6} bottom={-6} />}
    </View>
  );
}

/** The same card as a row, for narrow screens and large text. */
export function CardRow({ card, selected, faded }: Props) {
  const { type, name } = cardTitle(card, useSkin());
  const letters = useType();
  const { back, front } = plateOf(card);
  return (
    <View>
      <View {...keepColors} style={[styles.row, { backgroundColor: back, borderColor: usePalette().text }]}>
        <View style={[styles.rowPicture, faded && styles.faded]}>
          <Picture card={card} width={56} height={40} />
        </View>
        <View style={styles.rowWords}>
          <Text style={[styles.rowType, letters.regular, { color: front }]}>{type}</Text>
          <Text style={[styles.rowName, letters.strong, { color: front }]}>{name}</Text>
        </View>
      </View>
      {selected && <Frame />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 6 },
  edged: { borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: INK },
  faded: { opacity: 0.75 },
  plate: { borderWidth: 2, borderRadius: 4, overflow: 'hidden' },
  type: { paddingHorizontal: 8, paddingTop: 5, paddingBottom: 4, fontSize: rem(12.5), lineHeight: rem(15), userSelect: 'none' },
  name: { paddingHorizontal: 8, paddingTop: 5, paddingBottom: 6, fontSize: rem(15), lineHeight: rem(18), userSelect: 'none' },
  row: { minHeight: 44, borderWidth: 2, borderRadius: 4, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowPicture: { width: 56 },
  rowType: { fontSize: rem(14), userSelect: 'none' },
  rowWords: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 10,
    paddingRight: 10,
    paddingVertical: 3,
  },
  rowName: { fontSize: rem(16), userSelect: 'none' },
});
