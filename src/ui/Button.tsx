import { Pressable, StyleSheet, Text } from 'react-native';
import { rem, usePalette } from './theme.ts';

type Props = { label: string; onPress: () => void; kind?: 'primary' | 'secondary'; disabled?: boolean };

export function Button({ label, onPress, kind = 'primary', disabled = false }: Props) {
  const palette = usePalette();
  const primary = kind === 'primary';
  return (
    <Pressable
      role="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: palette.accent } : { borderColor: palette.track, borderWidth: 2 },
        { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[styles.label, { color: primary ? palette.onAccent : palette.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: rem(17), fontWeight: '700', textAlign: 'center', userSelect: 'none' },
});
