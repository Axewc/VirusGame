import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { useSkin } from './skin.ts';
import { BUTTON, rem, usePalette, useType } from './theme.ts';

type Option<T> = { value: T; label: string; content: ReactNode };
type Props<T> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** One below the other, each as wide as there is. */
  stacked?: boolean;
};

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Pick one of a few. With a keyboard it is a single stop, and the arrows move inside it. */
export function Choice<T extends string | number>({ label, options, value, onChange, stacked = false }: Props<T>) {
  const palette = usePalette();
  const type = useType();
  const { radius } = BUTTON[useSkin().id];
  const buttons = useRef<(ViewInstance | null)[]>([]);

  const onKeyDown = (index: number) => (event: { nativeEvent: { key: string }; preventDefault: () => void }) => {
    const step = STEPS[event.nativeEvent.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next]!.value);
    buttons.current[next]?.focus();
  };

  return (
    <View style={styles.group}>
      <Text aria-hidden style={[styles.label, type.strong, { color: palette.text }]}>
        {label}
      </Text>
      <View role="radiogroup" aria-label={label} style={stacked ? styles.stack : styles.options}>
        {options.map((option, i) => {
          const chosen = option.value === value;
          return (
            <Pressable
              key={option.value}
              ref={(button) => {
                buttons.current[i] = button;
              }}
              role="radio"
              aria-checked={chosen}
              aria-label={option.label}
              tabIndex={chosen ? 0 : -1}
              onPress={() => onChange(option.value)}
              {...{ onKeyDown: onKeyDown(i) }}
              style={[
                styles.option,
                stacked && styles.wide,
                { borderRadius: radius },
                { backgroundColor: palette.surface, borderColor: chosen ? palette.chosen : palette.track },
                chosen ? styles.chosen : styles.other,
              ]}
            >
              {option.content}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  label: { fontSize: rem(17) },
  options: { flexDirection: 'row', gap: 8 },
  stack: { gap: 8 },
  wide: { alignItems: 'stretch', flexGrow: 0, flexBasis: 'auto' },
  option: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  // Same size either way: the thicker border takes the place of the padding.
  chosen: { borderWidth: 4, padding: 4 },
  other: { borderWidth: 1, padding: 7 },
});
