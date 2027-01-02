import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rem, usePalette, useType } from '../theme.ts';

/** From here on it is said aloud too. In seconds. */
export const HURRY_UP = 10;

/** Whole seconds until `deadline`, by the clock of this device. */
export function useSeconds(deadline: number | null, most: number): number | null {
  const read = () => (deadline === null ? null : Math.min(most, Math.max(0, Math.ceil((deadline - Date.now()) / 1000))));
  const [, beat] = useState(0);
  const left = read();
  useEffect(() => {
    if (deadline === null || left === 0) return;
    // Right after the next second begins, and not a second from now: it would skip one now and then.
    const timer = setTimeout(() => beat((n) => n + 1), Math.max(50, (deadline - Date.now()) % 1000 + 15));
    return () => clearTimeout(timer);
  });
  return left;
}

type Props = {
  deadline: number | null;
  /** The whole turn. The server also gives time to see what was played before, which is not counted here. */
  most: number;
  /** Who has the turn. Empty if it is the person. */
  name: string;
};

/** The time that is left. Near the end it also changes its shape, and not only its color. */
export function Clock({ deadline, most, name }: Props) {
  const palette = usePalette();
  const type = useType();
  const left = useSeconds(deadline, most);
  if (left === null) return null;
  const close = name === '' && left <= HURRY_UP;
  const color = close ? palette.background : palette.text;
  return (
    <View role="timer" aria-live="off" style={[styles.clock, close && { backgroundColor: palette.text, borderColor: palette.text }]}>
      {/* A long name gives way, and never the time. */}
      <Text numberOfLines={1} style={[styles.text, styles.name, type.strong, { color }]}>
        {name || 'Te quedan'}
      </Text>
      <Text numberOfLines={1} style={[styles.text, styles.time, type.strong, { color }]}>{`${name ? ':' : ''}\u00a0${left} s`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { flexDirection: 'row', maxWidth: '100%', borderWidth: 1, borderColor: 'transparent', borderRadius: 3, paddingHorizontal: 6, marginTop: 2 },
  name: { flexShrink: 1 },
  time: { flexShrink: 0 },
  text: { fontSize: rem(14), lineHeight: rem(17), fontVariant: ['tabular-nums'], textAlign: 'center', userSelect: 'none' },
});
