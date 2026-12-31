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
  disabled: boolean;
  reducedMotion: boolean;
  onPress: () => void;
};

/** A card in hand: one icon on a solid sign, with its name underneath. */
export function CardView({ item, size, disabled, reducedMotion, onPress }: Props) {
  const { card, selected } = item;
  const palette = usePalette();
  const lift = useToggle(selected, reducedMotion);
  const deal = usePulse(String(card.id), reducedMotion);
  const { type, name } = cardTitle(card, useSkin());
  const { fill } = card.kind === 'operation' ? SIGN.operation : SIGN[card.color];

  return (
    <CardSlot item={item} disabled={disabled} onPress={onPress} style={[styles.card, { opacity: disabled ? 0.6 : 1 }]}>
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
              backgroundColor: fill,
              outlineColor: palette.text,
              outlineWidth: selected ? 4 : 0,
            },
          ]}
        >
          <Glyph card={card} size={size * 0.68} />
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
  sign: { alignItems: 'center', justifyContent: 'center', outlineStyle: 'solid', outlineOffset: 3 },
  type: { marginTop: 9, fontSize: rem(13), textAlign: 'center', userSelect: 'none' },
  name: { fontSize: rem(16), fontWeight: '700', textAlign: 'center', userSelect: 'none' },
});
