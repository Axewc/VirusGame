import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SKIN_IDS, SKINS, type SkinId } from '../game/skins.ts';
import { MAX_BOTS } from '../game/turn.ts';
import { useInstall } from '../install/useInstall';
import { Button } from './Button.tsx';
import { Choice } from './Choice.tsx';
import { Gear } from './Gear.tsx';
import { HelpSheet } from './HelpSheet.tsx';
import { PIECES, usePieces } from './pieces.ts';
import { SettingsSheet } from './SettingsSheet.tsx';
import { Sheet } from './Sheet.tsx';
import { useSkin } from './skin.ts';
import { rem, usePalette, useTextScale, useType } from './theme.ts';

type Props = {
  canResume: boolean;
  onResume: () => void;
  onStart: (bots: number) => void;
  onSkin: (skin: SkinId) => void;
};

export function HomeScreen({ canResume, onResume, onStart, onSkin }: Props) {
  const palette = usePalette();
  const skin = useSkin();
  const type = useType();
  const { Banner } = usePieces();
  const [bots, setBots] = useState(2);
  const [helpVisible, setHelpVisible] = useState(false);
  const [storyVisible, setStoryVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const install = useInstall();
  // Very large text must not cut a word in two.
  const { width } = useWindowDimensions();
  const titleSize = Math.min(40, (width - 48 - 52) / 5 / useTextScale());

  return (
    <ScrollView role="main" contentContainerStyle={styles.content}>
      <Banner />
      <View style={styles.intro}>
        <View style={styles.top}>
          <Text role="heading" aria-level={1} style={[styles.title, type.title, { color: palette.text, fontSize: rem(titleSize), lineHeight: rem(titleSize * 1.1) }]}>
            {skin.title}
          </Text>
          <Gear onPress={() => setSettingsVisible(true)} />
        </View>
        <Text style={[styles.lead, type.regular, { color: palette.muted }]}>{skin.lead}</Text>
      </View>

      <Choice
        label="Tema"
        stacked
        value={skin.id}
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
                <View style={styles.skinWords}>
                  <Text style={[styles.skinName, type.strong, { color: palette.text }]}>{name}</Text>
                  {notice && <Text style={[styles.notice, type.regular, { color: palette.muted }]}>{notice}</Text>}
                </View>
              </View>
            ),
          };
        })}
      />
      <Choice
        label="Rivales"
        value={bots}
        onChange={setBots}
        options={Array.from({ length: MAX_BOTS }, (_, i) => ({
          value: i + 1,
          label: i === 0 ? '1 rival' : `${i + 1} rivales`,
          content: <Text style={[styles.count, type.strong, { color: palette.text }]}>{i + 1}</Text>,
        }))}
      />

      <View style={styles.actions}>
        {canResume && <Button label="Continuar partida" onPress={onResume} />}
        <Button label={canResume ? 'Partida nueva' : 'Jugar'} kind={canResume ? 'secondary' : 'primary'} onPress={() => onStart(bots)} />
        <Button label="Cómo se juega" kind="secondary" onPress={() => setHelpVisible(true)} />
        <Button label="La historia" kind="secondary" onPress={() => setStoryVisible(true)} />
        {install.prompt && <Button label="Instalar en este dispositivo" kind="secondary" onPress={install.prompt} />}
        {install.hint && <Text style={[styles.hint, type.regular, { color: palette.muted }]}>{install.hint}</Text>}
      </View>
      <SettingsSheet visible={settingsVisible} onClose={() => setSettingsVisible(false)} />
      <Sheet visible={storyVisible} onClose={() => setStoryVisible(false)} title={skin.title} done="Cerrar">
        <Text style={[styles.lead, type.regular, { color: palette.text }]}>{skin.story}</Text>
      </Sheet>
      <HelpSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28, width: '100%', maxWidth: 460, alignSelf: 'center' },
  intro: { gap: 8 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginRight: -9 },
  title: { flexShrink: 1, letterSpacing: -0.8 },
  lead: { fontSize: rem(18), lineHeight: rem(26) },
  skin: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 6, minHeight: 40 },
  sample: { width: 112 },
  skinWords: { flex: 1 },
  notice: { fontSize: rem(14), lineHeight: rem(18), userSelect: 'none' },
  skinName: { fontSize: rem(16), userSelect: 'none' },
  count: { fontSize: rem(19), userSelect: 'none' },
  actions: { gap: 12 },
  hint: { fontSize: rem(15), lineHeight: rem(22), textAlign: 'center' },
});
