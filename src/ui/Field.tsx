import { useEffect, useId, useRef } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { useSpoken } from './Live.tsx';
import { useSkin } from './skin.ts';
import { BUTTON, rem, usePalette, useType } from './theme.ts';

type Props = {
  label: string;
  /** What is wrong with what was written. The field takes the focus each time there is a new one, even if it says the same. */
  error?: { readonly text: string } | null;
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  /** Letters apart, for a code. */
  wide?: boolean;
} & Pick<TextInputProps, 'maxLength' | 'autoCapitalize' | 'autoComplete'>;

/** One line to write in. */
export function Field({ label, error: problem = null, value, onChange, onSubmit, wide = false, ...input }: Props) {
  const palette = usePalette();
  const type = useType();
  const { radius } = BUTTON[useSkin().id];
  const errorId = useId();
  const box = useRef<TextInputInstance>(null);
  const error = problem?.text ?? '';
  useSpoken(error);
  useEffect(() => {
    if (problem) box.current?.focus();
  }, [problem]);
  return (
    <View style={styles.field}>
      <Text aria-hidden style={[styles.label, type.strong, { color: palette.text }]}>
        {label}
      </Text>
      <TextInput
        {...input}
        ref={box}
        aria-label={label}
        {...(error !== '' && Platform.OS === 'web' && { 'aria-describedby': errorId, 'aria-invalid': true })}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        // If something is wrong, it is corrected here: neither the focus nor the keyboard of a phone go away.
        submitBehavior="submit"
        {...(Platform.OS === 'web' && { blurOnSubmit: false })}
        autoCorrect={false}
        spellCheck={false}
        enterKeyHint="go"
        style={[
          styles.input,
          type.medium,
          wide && styles.wide,
          {
            borderRadius: Math.min(radius, 8),
            borderColor: error ? palette.text : palette.track,
            backgroundColor: palette.surface,
            color: palette.text,
          },
        ]}
      />
      <View aria-live="polite" style={error === '' && styles.empty}>
        {error !== '' && (
          <Text id={errorId} style={[styles.error, type.strong, { color: palette.text, borderColor: palette.text }]}>
            {error}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: rem(17), lineHeight: rem(23) },
  input: { minHeight: 50, borderWidth: 2, paddingHorizontal: 14, paddingVertical: 10, fontSize: rem(18) },
  wide: { letterSpacing: 3 },
  /** It takes no room among the rest. */
  empty: { position: 'absolute' },
  error: { fontSize: rem(16), lineHeight: rem(23), borderLeftWidth: 4, paddingLeft: 12 },
});
