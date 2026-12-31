import { useId } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion, useToggle } from './motion.ts';
import { useSkin } from './skin.ts';
import { BUTTON, rem, usePalette, useType } from './theme.ts';

type Props = { label: string; hint: string; on: boolean; onChange: (on: boolean) => void };

const TRAVEL = 24;

/** On or off. It says which in words too, not only by where the knob is. */
export function Switch({ label, hint, on, onChange }: Props) {
  const palette = usePalette();
  const type = useType();
  const radius = Math.min(16, BUTTON[useSkin().id].radius);
  const hintId = useId();
  // On the web only Enter comes with `onPress`, and a switch is moved with Space.
  const onKeyDown = (event: { nativeEvent: { key: string; repeat?: boolean }; preventDefault: () => void }) => {
    if (event.nativeEvent.key !== ' ') return;
    event.preventDefault();
    if (!event.nativeEvent.repeat) onChange(!on);
  };
  const slide = useToggle(on, useReducedMotion());
  return (
    <Pressable
      role="switch"
      aria-checked={on}
      aria-label={label}
      {...(Platform.OS === 'web' ? { 'aria-describedby': hintId, onKeyDown } : { accessibilityHint: hint })}
      onPress={() => onChange(!on)}
      style={[styles.row, { borderColor: palette.track }]}
    >
      <View style={styles.words}>
        <Text style={[styles.label, type.strong, { color: palette.text }]}>{label}</Text>
        <Text id={hintId} style={[styles.hint, type.regular, { color: palette.muted }]}>{hint}</Text>
      </View>
      <View style={styles.state}>
        <Text style={[styles.hint, type.strong, { color: palette.text }]}>{on ? 'Sí' : 'No'}</Text>
        <View style={[styles.track, { borderRadius: radius, borderColor: palette.text, backgroundColor: on ? palette.text : palette.background }]}>
          <Animated.View
            style={[
              styles.knob,
              { borderRadius: Math.max(0, radius - 4), borderColor: on ? palette.background : palette.text },
              { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) }] },
            ]}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1 },
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 180, gap: 2 },
  label: { fontSize: rem(17), lineHeight: rem(23), userSelect: 'none' },
  hint: { fontSize: rem(15), lineHeight: rem(21), userSelect: 'none' },
  state: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { width: 28 + TRAVEL, height: 28, borderWidth: 2, padding: 2 },
  // All border: high contrast modes take backgrounds away.
  knob: { width: 20, height: 20, borderWidth: 10 },
});
