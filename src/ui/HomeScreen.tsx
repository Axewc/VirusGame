import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Color } from '../engine/types.ts';
import { SKIN_IDS, SKINS, type SkinId } from '../game/skins.ts';
import { MAX_BOTS } from '../game/useGame.ts';
import { useInstall } from '../install/useInstall';
import { Button } from './Button.tsx';
import { Choice } from './Choice.tsx';
import { Glyph } from './Glyph.tsx';
import { HelpSheet } from './HelpSheet.tsx';
import { SkinContext, useSkin } from './skin.ts';
import { keepColors, rem, ROUNDNESS, SIGN, usePalette } from './theme.ts';

const LINE: Color[] = ['blue', 'red', 'green', 'yellow'];

type Props = {
  canResume: boolean;
  onResume: () => void;
  onStart: (bots: number) => void;
  onSkin: (skin: SkinId) => void;
};

export function HomeScreen({ canResume, onResume, onStart, onSkin }: Props) {
  const palette = usePalette();
  const skin = useSkin();
  const [bots, setBots] = useState(2);
  const [helpVisible, setHelpVisible] = useState(false);
  const install = useInstall();

  return (
    <ScrollView role="main" contentContainerStyle={styles.content}>
      <View aria-hidden style={styles.line}>
        <View style={[styles.track, { backgroundColor: palette.accent }]} />
        {LINE.map((color) => (
          <Sign key={color} color={color} size={60} skin={skin.id} />
        ))}
      </View>
      <View style={styles.intro}>
        <Text role="heading" aria-level={1} style={[styles.title, { color: palette.text }]}>
          {skin.title}
        </Text>
        <Text style={[styles.lead, { color: palette.muted }]}>{skin.lead}</Text>
      </View>

      <Choice
        label="Tema"
        value={skin.id}
        onChange={onSkin}
        options={SKIN_IDS.map((id) => ({
          value: id,
          label: SKINS[id].name,
          content: (
            <View style={styles.skin}>
              <View aria-hidden style={styles.sample}>
                {LINE.slice(0, 3).map((color) => (
                  <Sign key={color} color={color} size={30} skin={id} />
                ))}
              </View>
              <Text style={[styles.skinName, { color: palette.text }]}>{SKINS[id].name}</Text>
            </View>
          ),
        }))}
      />
      <Choice
        label="Rivales"
        value={bots}
        onChange={setBots}
        options={Array.from({ length: MAX_BOTS }, (_, i) => ({
          value: i + 1,
          label: i === 0 ? '1 rival' : `${i + 1} rivales`,
          content: <Text style={[styles.count, { color: palette.text }]}>{i + 1}</Text>,
        }))}
      />

      <View style={styles.actions}>
        {canResume && <Button label="Continuar partida" onPress={onResume} />}
        <Button label={canResume ? 'Partida nueva' : 'Jugar'} kind={canResume ? 'secondary' : 'primary'} onPress={() => onStart(bots)} />
        <Button label="Cómo se juega" kind="secondary" onPress={() => setHelpVisible(true)} />
        {install.prompt && <Button label="Instalar en este dispositivo" kind="secondary" onPress={install.prompt} />}
        {install.hint && <Text style={[styles.hint, { color: palette.muted }]}>{install.hint}</Text>}
      </View>
      <HelpSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </ScrollView>
  );
}

function Sign({ color, size, skin }: { color: Color; size: number; skin: SkinId }) {
  return (
    <SkinContext value={SKINS[skin]}>
      <View
        {...keepColors}
        style={[
          styles.sign,
          { width: size, height: size, borderRadius: size * ROUNDNESS[skin], backgroundColor: SIGN[color].fill },
        ]}
      >
        <Glyph module={color} size={size * 0.64} />
      </View>
    </SkinContext>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28, width: '100%', maxWidth: 460, alignSelf: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { position: 'absolute', left: 30, right: 30, top: 26, height: 8 },
  sign: { alignItems: 'center', justifyContent: 'center' },
  intro: { gap: 8 },
  title: { fontSize: rem(40), lineHeight: rem(44), fontWeight: '800', letterSpacing: -0.8 },
  lead: { fontSize: rem(18), lineHeight: rem(26) },
  skin: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  sample: { flexDirection: 'row', gap: 5 },
  skinName: { fontSize: rem(16), fontWeight: '700', userSelect: 'none' },
  count: { fontSize: rem(19), fontWeight: '700', userSelect: 'none' },
  actions: { gap: 12 },
  hint: { fontSize: rem(15), lineHeight: rem(22), textAlign: 'center' },
});
