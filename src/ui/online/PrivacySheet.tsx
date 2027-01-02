import { StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../Sheet.tsx';
import { rem, usePalette, useType } from '../theme.ts';
import { NOTICE, UPDATED } from './privacy.ts';

export function PrivacySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const palette = usePalette();
  const type = useType();
  return (
    <Sheet visible={visible} onClose={onClose} title="Aviso de privacidad" done="Entendido">
      <Text style={[styles.text, type.regular, { color: palette.muted }]}>{`Jugar en línea. ${UPDATED}.`}</Text>
      {NOTICE.map(({ title, text }) => (
        <View key={title} style={styles.part}>
          <Text role="heading" aria-level={2} style={[styles.title, type.strong, { color: palette.text }]}>
            {title}
          </Text>
          {text.map((one) => (
            <Text key={one} style={[styles.text, type.regular, { color: palette.text }]}>
              {one}
            </Text>
          ))}
        </View>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  part: { gap: 6 },
  title: { fontSize: rem(18), lineHeight: rem(24) },
  text: { fontSize: rem(16), lineHeight: rem(24) },
});
