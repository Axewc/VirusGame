import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';

/** Says a text aloud each time it changes. iOS has no live regions: there it is announced by hand. */
export function useSpoken(text: string) {
  useEffect(() => {
    if (Platform.OS === 'ios' && text) AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
  }, [text]);
}

/** Only for screen readers. Always on screen, even when empty: a region that comes and goes is not read. */
export function Live({ text }: { text: string }) {
  useSpoken(text);
  // On a View: React Native ignores `aria-live` in a Text.
  return (
    <View aria-live="polite" style={styles.hidden}>
      <Text>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
});
