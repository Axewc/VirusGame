import { Pressable, StyleSheet, Text } from 'react-native';
import { useSkin } from './skin.ts';
import { BUTTON, rem, usePalette, useType } from './theme.ts';

type Props = {
  label: string;
  /** Said instead, when the label alone is not enough. It has to contain it. */
  about?: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  /** Only for what stays on or off. */
  pressed?: boolean;
  disabled?: boolean;
};

export function Button({ label, about, onPress, kind = 'primary', pressed: on, disabled = false }: Props) {
  const palette = usePalette();
  const type = useType();
  const { radius, outlined } = BUTTON[useSkin().id];
  const primary = kind === 'primary' || on === true;
  return (
    <Pressable
      role="button"
      aria-label={about}
      aria-pressed={on}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { borderRadius: radius },
        primary && { backgroundColor: palette.accent },
        outlined || !primary ? { borderColor: palette.edge, borderWidth: 2 } : [styles.filled, { borderColor: palette.accent }],
        { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[styles.label, type.strong, { color: primary ? palette.onAccent : palette.text }]}>
        {/* On or off cannot be told only by color. */}
        {on && <Text aria-hidden>✓ </Text>}
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    paddingVertical: 10,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Not seen until a high contrast mode takes the fill away. It takes no more room than without it.
  filled: { borderWidth: 2, paddingVertical: 8, paddingHorizontal: 20 },
  label: { fontSize: rem(17), textAlign: 'center', userSelect: 'none' },
});
