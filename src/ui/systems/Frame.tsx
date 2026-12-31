import { StyleSheet, useColorScheme, View } from 'react-native';
import { INK, PLATE } from './colors.ts';

type Props = { left?: number; right?: number; top?: number; bottom?: number };

/** The double frame around what can be chosen: it stands out on any paint, on light and dark walls. */
export function Frame({ left = -4, right = -4, top = -4, bottom = -4 }: Props) {
  const onDark = useColorScheme() === 'dark';
  return (
    <View style={[styles.outer, { left, right, top, bottom, borderColor: onDark ? PLATE : INK }]}>
      <View style={[styles.inner, { borderColor: onDark ? INK : PLATE }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { position: 'absolute', borderWidth: 3, pointerEvents: 'none' },
  inner: { flex: 1, borderWidth: 2 },
});
