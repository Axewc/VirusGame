import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Card } from '../engine/types.ts';
import { censusOf, type CensusRow } from '../game/census.ts';
import { cardName } from '../game/text.ts';
import type { Session } from '../game/turn.ts';
import { usePieces } from './pieces.ts';
import { Sheet } from './Sheet.tsx';
import { useSkin } from './skin.ts';
import { rem, usePalette, useTextScale, useType } from './theme.ts';

const KINDS: readonly Card['kind'][] = ['module', 'malware', 'defense', 'operation'];
/** Every kind has five different cards, side by side. */
const COLUMNS = 5;
const GAP = 6;
/** How wide the themes draw a card. */
const PICTURE = 64;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The cards that can still come out, as anybody at the table could count them. */
export function CountSheet({ visible, onClose, session }: { visible: boolean; onClose: () => void; session: Session }) {
  const palette = usePalette();
  const type = useType();
  const skin = useSkin();
  const scale = useTextScale();
  const { width } = useWindowDimensions();
  const [chosen, setChosen] = useState<number | null>(null);
  const { rows, deck, hands, tossed } = useMemo(() => censusOf(session), [session]);
  const room = Math.min(width, 620) - 48;
  // Very large text leaves no room for five.
  const columns = scale >= 1.6 ? 3 : COLUMNS;
  const tile = Math.floor((room - GAP * (columns - 1)) / columns);
  const text = [styles.text, type.regular, { color: palette.text }];
  const labelOf = ({ card, left, total }: CensusRow) =>
    `${cardName(card, skin)}: ${left === 1 ? 'falta' : 'faltan'} ${left} de ${total}`;
  const detail = rows.find(({ card }) => card.id === chosen);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Cartas por ver"
      done="Volver a la partida"
      footer={
        <View aria-live="polite">
          <Text style={[text, type.strong, styles.detail]}>{detail ? labelOf(detail) : 'Toca una carta para ver su nombre'}</Text>
        </View>
      }
    >
      <Text style={text}>
        {`${count(deck, 'está', 'están')} en el mazo y ${hands} en manos rivales. No se sabe cuáles.`}
        {tossed > 0 && ` Además, los rivales tiraron ${tossed} sin enseñar.`}
      </Text>
      {KINDS.map((kind) => (
        <View key={kind} style={styles.kind}>
          <Text role="heading" aria-level={2} style={[styles.heading, type.title, { color: palette.text }]}>
            {skin.plurals[kind]}
          </Text>
          <View style={styles.tiles}>
            {rows
              .filter(({ card }) => card.kind === kind)
              .map((row) => (
                <Tile
                  key={row.card.id}
                  row={row}
                  width={tile}
                  label={labelOf(row)}
                  chosen={chosen === row.card.id}
                  onPress={() => setChosen(row.card.id)}
                />
              ))}
          </View>
        </View>
      ))}
    </Sheet>
  );
}

type TileProps = { row: CensusRow; width: number; label: string; chosen: boolean; onPress: () => void };

/** One card, with a mark for each copy: full if it has not been seen, hollow if it has. */
function Tile({ row: { card, total, left }, width, label, chosen, onPress }: TileProps) {
  const { CardSign } = usePieces();
  const palette = usePalette();
  const type = useType();
  const shrink = Math.min(1, (width - 8) / PICTURE);
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-pressed={chosen}
      onPress={onPress}
      style={[styles.tile, { width, borderColor: chosen ? palette.chosen : 'transparent' }]}
    >
      <View aria-hidden style={[styles.picture, { height: PICTURE * shrink, opacity: left === 0 ? 0.35 : 1 }]}>
        <View style={{ transform: [{ scale: shrink }] }}>
          <CardSign card={card} />
        </View>
      </View>
      <View aria-hidden style={styles.pips}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.pip, { borderColor: palette.text }, i < left && { backgroundColor: palette.text }]} />
        ))}
      </View>
      <Text aria-hidden style={[styles.number, type.strong, { color: palette.text }]}>
        {`${left} de ${total}`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: rem(16), lineHeight: rem(23) },
  detail: { textAlign: 'center' },
  kind: { gap: 4 },
  heading: { fontSize: rem(18), lineHeight: rem(24) },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { alignItems: 'center', gap: 4, paddingVertical: 4, borderWidth: 2 },
  picture: { alignItems: 'center', justifyContent: 'center' },
  pips: { flexDirection: 'row', gap: 2 },
  pip: { width: 8, height: 8, borderWidth: 1.5 },
  number: { fontSize: rem(14), lineHeight: rem(18), fontVariant: ['tabular-nums'], userSelect: 'none' },
});
