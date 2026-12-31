import { StyleSheet, View } from 'react-native';
import { INK, usePaper } from './colors.ts';

/** How far it sticks out. */
export const FRAME = 6;

/** The double frame around what can be chosen, outside of it: it shows on paper, on ink and on the mat. */
export function Frame() {
  return (
    <View style={[styles.outer, { borderColor: usePaper().on }]}>
      <View style={styles.inner} />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: -FRAME,
    right: -FRAME,
    top: -FRAME,
    bottom: -FRAME,
    borderWidth: 3,
    pointerEvents: 'none',
  },
  inner: { flex: 1, borderWidth: 3, borderColor: INK },
});
