import { useRef } from 'react';
import { Platform, StyleSheet, Text, View, type GestureResponderEvent, type ViewInstance } from 'react-native';
import { useSkin } from './skin.ts';
import { BUTTON, rem, usePalette, useType } from './theme.ts';

type Props = {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** The value in words: on screen, and for screen readers. */
  words: (value: number) => string;
  onChange: (value: number) => void;
};

const KNOB = 28;
/** What a finger moves before it means to slide, in px. */
const SLOP = 6;

/** Picks a number from a range, by dragging, tapping or with the arrows. */
export function Slider({ label, hint, value, min, max, step, words, onChange }: Props) {
  const palette = usePalette();
  const type = useType();
  const radius = Math.min(KNOB / 2, BUTTON[useSkin().id].radius);
  const rail = useRef<ViewInstance>(null);
  const part = `${((value - min) / (max - min)) * 100}%` as const;

  const set = (next: number) => {
    const fixed = Math.min(max, Math.max(min, min + Math.round((next - min) / step) * step));
    if (fixed !== value) onChange(fixed);
  };
  // Until it goes sideways, or lifts where it was, the finger may only want to scroll.
  const press = useRef({ x: 0, y: 0, value, sliding: false });
  const onGrant = ({ nativeEvent: { pageX: x, pageY: y } }: GestureResponderEvent) => {
    press.current = { x, y, value, sliding: false };
  };
  const onMove = (event: GestureResponderEvent) => {
    const { x, y } = press.current;
    const across = Math.abs(event.nativeEvent.pageX - x);
    if (across > SLOP && across > Math.abs(event.nativeEvent.pageY - y)) press.current.sliding = true;
    if (press.current.sliding) point(event);
  };
  const onRelease = (event: GestureResponderEvent) => {
    const { x, y, sliding } = press.current;
    if (sliding || Math.hypot(event.nativeEvent.pageX - x, event.nativeEvent.pageY - y) <= SLOP) point(event);
  };
  const point = (event: GestureResponderEvent) => {
    if (!rail.current) return;
    const { x, width } = rail.current.getBoundingClientRect();
    if (width > 0) set(min + ((event.nativeEvent.pageX - x) / width) * (max - min));
  };
  const onKeyDown = (event: { nativeEvent: { key: string }; preventDefault: () => void }) => {
    const next = { ArrowRight: value + step, ArrowUp: value + step, ArrowLeft: value - step, ArrowDown: value - step, Home: min, End: max }[
      event.nativeEvent.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };

  return (
    <View style={[styles.box, { borderColor: palette.track }]}>
      <View style={styles.words}>
        <Text style={[styles.label, type.strong, { color: palette.text }]}>{label}</Text>
        <Text style={[styles.label, type.strong, { color: palette.text }]}>{words(value)}</Text>
      </View>
      <Text style={[styles.hint, type.regular, { color: palette.muted }]}>{hint}</Text>
      <View
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={words(value)}
        tabIndex={0}
        {...(Platform.OS === 'web'
          ? { onKeyDown }
          : {
              accessible: true,
              accessibilityHint: hint,
              accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
              onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) =>
                set(value + (event.nativeEvent.actionName === 'increment' ? step : -step)),
            })}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => Platform.OS === 'web' && !press.current.sliding}
        onResponderGrant={onGrant}
        onResponderMove={onMove}
        onResponderRelease={onRelease}
        onResponderTerminate={() => set(press.current.value)}
        // Sideways it is the slider's; up and down, the page's.
        style={[styles.slider, { touchAction: 'pan-y' } as object]}
      >
        <View ref={rail} style={[styles.rail, { backgroundColor: palette.track }]}>
          <View style={[styles.filled, { width: part, backgroundColor: palette.text }]} />
          <View style={[styles.knob, { left: part, borderRadius: radius, borderColor: palette.text, backgroundColor: palette.background }]} />
        </View>
      </View>
      <View aria-hidden style={styles.words}>
        <Text style={[styles.hint, type.regular, { color: palette.muted }]}>{words(min)}</Text>
        <Text style={[styles.hint, type.regular, { color: palette.muted }]}>{words(max)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderTopWidth: 1, paddingTop: 12, gap: 2 },
  words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 },
  label: { fontSize: rem(17), lineHeight: rem(23), userSelect: 'none' },
  hint: { fontSize: rem(15), lineHeight: rem(21), userSelect: 'none' },
  // The knob goes half out of the rail at each end.
  slider: { height: 48, justifyContent: 'center', paddingHorizontal: KNOB / 2 },
  rail: { height: 6 },
  filled: { height: 6 },
  // Mostly border: high contrast modes take backgrounds away.
  knob: { position: 'absolute', top: (6 - KNOB) / 2, width: KNOB, height: KNOB, marginLeft: -KNOB / 2, borderWidth: 8 },
});
