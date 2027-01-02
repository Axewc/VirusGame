import { createContext, useContext, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from './Button.tsx';
import { useReducedMotion } from './motion.ts';
import { rem, usePalette, useType } from './theme.ts';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** What closes it. */
  done: string;
  /** Always in sight, above the button. */
  footer?: ReactNode;
  children: ReactNode;
};

/** What has to stay in sight when the game does not stop: the time that is left. */
export const SheetNoteContext = createContext<ReactNode>(null);

/** A page over the game. Against the machine, it stops while this is open. */
export function Sheet({ visible, onClose, title, done, footer, children }: Props) {
  const palette = usePalette();
  const type = useType();
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType={useReducedMotion() ? 'none' : 'slide'} aria-label={title}>
      <SafeAreaView style={[styles.sheet, { backgroundColor: palette.background }]}>
        <ScrollView tabIndex={0} role="region" aria-label={title} contentContainerStyle={styles.content}>
          <Text role="heading" aria-level={1} style={[styles.title, type.title, { color: palette.text }]}>
            {title}
          </Text>
          {children}
        </ScrollView>
        <View style={[styles.footer, { borderColor: palette.track }]}>
          {useContext(SheetNoteContext)}
          {footer}
          <Button label={done} onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  content: { padding: 24, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' },
  title: { fontSize: rem(30) },
  footer: { paddingHorizontal: 16, paddingVertical: 12, gap: 8, width: '100%', maxWidth: 620, alignSelf: 'center' },
});
