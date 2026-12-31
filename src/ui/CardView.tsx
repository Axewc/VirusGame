import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Card } from '../engine/types.ts';
import { cardTitle } from '../game/text.ts';
import { Glyph } from './Glyph.tsx';
import { usePulse, useToggle } from './motion.ts';
import { useSkin } from './skin.ts';
import { keepColors, rem, SIGN, usePalette } from './theme.ts';

type Props = {
  card: Card;
  size: number;
  selected: boolean;
  dimmed: boolean;
  disabled: boolean;
  reducedMotion: boolean;
  onPress: () => void;
};

/** A card in hand: one icon on a solid sign, with its name underneath. */
export function CardView({ card, size, selected, dimmed, disabled, reducedMotion, onPress }: Props) {
  const palette = usePalette();
  const lift = useToggle(selected, reducedMotion);
  const deal = usePulse(String(card.id), reducedMotion);
  const { type, name } = cardTitle(card, useSkin());
  const { fill } = card.kind === 'operation' ? SIGN.operation : SIGN[card.color];

  return (
    <Pressable
      role="button"
      aria-pressed={selected}
      disabled={disabled}
      onPress={onPress}
      style={[styles.card, { opacity: dimmed ? 0.6 : 1 }]}
    >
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: rem(92), maxWidth: 148, alignItems: 'center' },
  sign: { alignItems: 'center', justifyContent: 'center', outlineStyle: 'solid', outlineOffset: 3 },
  type: { marginTop: 9, fontSize: rem(13), textAlign: 'center', userSelect: 'none' },
  name: { fontSize: rem(16), fontWeight: '700', textAlign: 'center', userSelect: 'none' },
});
