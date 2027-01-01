import { StyleSheet, View } from 'react-native';
import type { Card } from '../engine/types.ts';
import { usePieces } from './pieces.ts';
import { useSkin } from './skin.ts';
import { BUTTON, usePalette } from './theme.ts';

/** How much room a card takes while it is in the air. */
export const AIR = 76;

/** A card that is not in a hand nor on the table: its frame tells it apart from whatever it goes over. */
export function AirCard({ card }: { card: Card }) {
  const { CardSign } = usePieces();
  const { text, background } = usePalette();
  return (
    <View style={[styles.frame, { borderRadius: BUTTON[useSkin().id].radius, borderColor: text, backgroundColor: background }]}>
      <CardSign card={card} />
    </View>
  );
}

const styles = StyleSheet.create({ frame: { padding: 3, borderWidth: 2 } });
