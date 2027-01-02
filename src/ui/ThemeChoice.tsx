import { StyleSheet, Text, View } from 'react-native';
import { SKIN_IDS, SKINS, type SkinId } from '../game/skins.ts';
import { Choice } from './Choice.tsx';
import { PIECES } from './pieces.ts';
import { useSkin } from './skin.ts';
import { rem, usePalette, useType } from './theme.ts';

/** What the game looks like, for whoever chooses it and nobody else. */
export function ThemeChoice({ onSkin }: { onSkin: (skin: SkinId) => void }) {
  const palette = usePalette();
  const type = useType();
  return (
    <Choice
      label="Tema"
      stacked
      value={useSkin().id}
      onChange={onSkin}
      options={SKIN_IDS.map((id) => {
        const { Sample } = PIECES[id];
        const { name, notice } = SKINS[id];
        return {
          value: id,
          label: notice ? `${name}, ${notice.toLowerCase()}` : name,
          content: (
            <View style={styles.skin}>
              <View style={styles.sample}>
                <Sample />
              </View>
              <View style={styles.words}>
                <Text style={[styles.name, type.strong, { color: palette.text }]}>{name}</Text>
                {notice && <Text style={[styles.notice, type.regular, { color: palette.muted }]}>{notice}</Text>}
              </View>
            </View>
          ),
        };
      })}
    />
  );
}

const styles = StyleSheet.create({
  skin: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 6, minHeight: 40 },
  sample: { width: 112 },
  words: { flex: 1 },
  notice: { fontSize: rem(14), lineHeight: rem(18), userSelect: 'none' },
  name: { fontSize: rem(16), userSelect: 'none' },
});
