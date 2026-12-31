import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Color } from '../engine/types.ts';
import { MAX_BOTS } from '../game/useGame.ts';
import { useInstall } from '../install/useInstall';
import { Button } from './Button.tsx';
import { Glyph } from './Glyph.tsx';
import { HelpSheet } from './HelpSheet.tsx';
import { SIGN, usePalette } from './theme.ts';

const LINE: Color[] = ['blue', 'red', 'green', 'yellow'];

type Props = { canResume: boolean; onResume: () => void; onStart: (bots: number) => void };

export function HomeScreen({ canResume, onResume, onStart }: Props) {
  const palette = usePalette();
  const [bots, setBots] = useState(2);
  const [helpVisible, setHelpVisible] = useState(false);
  const install = useInstall();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View aria-hidden style={styles.line}>
        <View style={[styles.track, { backgroundColor: palette.accent }]} />
        {LINE.map((color) => (
          <View key={color} style={[styles.station, { backgroundColor: SIGN[color].fill }]}>
            <Glyph module={color} size={38} />
          </View>
        ))}
      </View>
      <View style={styles.intro}>
        <Text role="heading" style={[styles.title, { color: palette.text }]}>
          Cyber Systems
        </Text>
        <Text style={[styles.lead, { color: palette.muted }]}>
          Completa tu línea de cuatro módulos antes de que te la infecten.
        </Text>
      </View>

      <View style={styles.rivals}>
        <Text style={[styles.label, { color: palette.text }]}>Rivales</Text>
        <View role="radiogroup" aria-label="Rivales" style={styles.choices}>
          {Array.from({ length: MAX_BOTS }, (_, i) => i + 1).map((count) => {
            const chosen = count === bots;
            return (
              <Pressable
                key={count}
                role="radio"
                aria-checked={chosen}
                aria-label={count === 1 ? '1 rival' : `${count} rivales`}
                onPress={() => setBots(count)}
                style={[styles.choice, { backgroundColor: chosen ? palette.text : palette.surface }]}
              >
                <Text style={[styles.choiceText, { color: chosen ? palette.background : palette.text }]}>{count}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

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

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 32, width: '100%', maxWidth: 460, alignSelf: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { position: 'absolute', left: 30, right: 30, top: 26, height: 8 },
  station: { width: 60, height: 60, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  intro: { gap: 8 },
  title: { fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -0.8 },
  lead: { fontSize: 18, lineHeight: 26 },
  rivals: { gap: 10 },
  label: { fontSize: 17, fontWeight: '700' },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 19, fontWeight: '700', userSelect: 'none' },
  actions: { gap: 12 },
  hint: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
});
