import { Animated, StyleSheet, Text, View } from 'react-native';
import { cardTitle } from '../../game/text.ts';
import { usePulse, useToggle } from '../motion.ts';
import { useSkin } from '../skin.ts';
import { CardSlot } from '../slots.tsx';
import type { HandCard } from '../table.ts';
import { keepColors, rem, usePalette } from '../theme.ts';
import { SIGN } from './colors.ts';
import { Glyph } from './Glyph.tsx';

type Props = {
  item: HandCard;
  size: number;
  drag: 'any' | 'sideways' | 'none';
  reducedMotion: boolean;
  onPress: () => void;
};

/** How the sign of a card with nowhere to go fades. Its name stays as it is: it can still be tapped, and discarded. */
const STUCK = 0.5;

/** A card in hand: one icon on a solid sign, with its name underneath. */
export function CardView({ item, size, drag, reducedMotion, onPress }: Props) {
  const { card, selected } = item;
  const palette = usePalette();
  const lift = useToggle(selected, reducedMotion);
  const deal = usePulse(String(card.id), reducedMotion);
  const { type, name } = cardTitle(card, useSkin());
  const { fill } = card.kind === 'operation' ? SIGN.operation : SIGN[card.color];

  return (
    <CardSlot item={item} drag={drag} onPress={onPress} style={styles.card}>
      <Animated.View
        style={{
          transform: [
            { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
            { scale: deal },
          ],
        }}
      >
        <View
          {...keepColors}
          style={[
            styles.sign,
            {
              width: size,
              height: size * 1.12,
              borderRadius: size * 0.2,
              outlineColor: palette.text,
              outlineWidth: selected ? 4 : 0,
            },
          ]}
        >
          {/* The frame around it says that it is chosen: that does not fade. */}
          <View style={[styles.face, { borderRadius: size * 0.2, backgroundColor: fill, opacity: item.playable ? 1 : STUCK }]}>
            <Glyph card={card} size={size * 0.68} />
          </View>
        </View>
      </Animated.View>
      <Text style={[styles.type, { color: palette.muted }]}>{type}</Text>
      <Text style={[styles.name, { color: palette.text }]}>
        {name}
      </Text>
    </CardSlot>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: rem(92), maxWidth: 148, alignItems: 'center' },
  sign: { outlineStyle: 'solid', outlineOffset: 3 },
  face: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  type: { marginTop: 9, fontSize: rem(13), textAlign: 'center', userSelect: 'none' },
  name: { fontSize: rem(16), fontWeight: '700', textAlign: 'center', userSelect: 'none' },
});
