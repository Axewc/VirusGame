import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, type TextInstance } from 'react-native';
import { useSpoken } from '../Live.tsx';
import { rem, usePalette, useType } from '../theme.ts';
import { useKeptFocus } from '../useKeptFocus.ts';

const isWeb = Platform.OS === 'web';

/** A screen before the game. Its title takes the focus, so that a screen reader starts there. */
export function Page({ title, label, children }: { title: string; /** How to say it, if it is not as it is written. */ label?: string; children: ReactNode }) {
  const palette = usePalette();
  const type = useType();
  const heading = useRef<TextInstance>(null);
  useEffect(() => {
    if (isWeb) heading.current?.focus();
  }, []);

  useKeptFocus(() => (heading.current as unknown as HTMLElement | null)?.focus({ preventScroll: true }));

  return (
    <ScrollView role="main" contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text
        ref={heading}
        role="heading"
        aria-level={1}
        aria-label={label}
        {...({ tabIndex: -1 } as object)}
        style={[styles.title, type.title, { color: palette.text }]}
      >
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

/** Something to know now. Its place is always there, and is filled a moment later: a screen reader only reads what changes. */
export function Notice({ text }: { text: string }) {
  const palette = usePalette();
  const type = useType();
  const [said, setSaid] = useState('');
  useSpoken(said);
  useEffect(() => {
    const timer = setTimeout(() => setSaid(text), text ? 120 : 0);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <View aria-live="assertive" style={said === '' && styles.empty}>
      {said !== '' && <Text style={[styles.notice, type.strong, { color: palette.text, borderColor: palette.text }]}>{said}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24, width: '100%', maxWidth: 460, alignSelf: 'center' },
  title: { fontSize: rem(30), lineHeight: rem(36), outlineStyle: 'none' } as object,
  /** It takes no room among the rest. */
  empty: { position: 'absolute' },
  notice: { fontSize: rem(16), lineHeight: rem(23), borderLeftWidth: 4, paddingLeft: 12 },
});
