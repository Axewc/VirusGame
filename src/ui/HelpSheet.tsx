import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Card, Color, Operation } from '../engine/types.ts';
import { agree, cardHint, cardTitle } from '../game/text.ts';
import { hasSound, setSound, useSound } from '../sound/player';
import { Button } from './Button.tsx';
import { useReducedMotion } from './motion.ts';
import { usePieces } from './pieces.ts';
import { useSkin } from './skin.ts';
import { Switch } from './Switch.tsx';
import { rem, usePalette, useType } from './theme.ts';

const COLORS: Color[] = ['blue', 'red', 'green', 'yellow', 'wild'];
const OPERATIONS: Operation[] = ['transplant', 'steal', 'contagion', 'forceDiscard', 'swapSystems'];

const MARKS = ['infected', 'protected', 'immunized'] as const;

export function HelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const palette = usePalette();
  const skin = useSkin();
  const sound = useSound();
  const reducedMotion = useReducedMotion();
  const type = useType();
  const { ModuleSign, StatusMark, sound: heard } = usePieces();
  const text = [styles.text, type.regular, { color: palette.text }];
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType={reducedMotion ? 'none' : 'slide'} aria-label="Cómo se juega">
      <SafeAreaView style={[styles.sheet, { backgroundColor: palette.background }]}>
        <ScrollView tabIndex={0} role="region" aria-label="Reglas" contentContainerStyle={styles.content}>
          <Text role="heading" aria-level={1} style={[styles.title, type.title, { color: palette.text }]}>
            Cómo se juega
          </Text>
          {hasSound && (
            <Switch label="Sonidos" hint="Cortos, y nunca hacen falta para jugar." on={sound} onChange={(on) => setSound(on, heard.turn)} />
          )}
          <Text style={text}>{skin.help.goal}</Text>
          <Text style={text}>
            En tu turno juegas una carta o descartas de una a tres. Después robas hasta tener tres otra vez.
          </Text>

          <Heading>{skin.help.modulesTitle}</Heading>
          <View style={styles.modules}>
            {COLORS.map((color) => (
              <View key={color} style={styles.module}>
                <ModuleSign color={color} />
                <Text style={[styles.caption, type.medium, { color: palette.text }]}>{skin.colors[color]}</Text>
              </View>
            ))}
          </View>
          <Text style={text}>{skin.help.modules}</Text>

          <Heading>{skin.help.malwareTitle}</Heading>
          <Row card={{ id: 0, kind: 'malware', color: 'red' }}>
            {skin.help.malware}
          </Row>
          <Row card={{ id: 0, kind: 'defense', color: 'blue' }}>
            {skin.help.defense}
          </Row>
          <Text style={text}>{skin.help.match}</Text>

          <View style={styles.marks}>
            {MARKS.map((status) => (
              <View key={status} style={styles.mark}>
                <StatusMark status={status} />
                <Text style={[styles.caption, type.medium, { color: palette.text }]}>{capitalized(agree(skin.status[status], skin))}</Text>
              </View>
            ))}
          </View>

          <Heading>{skin.help.operationsTitle}</Heading>
          {OPERATIONS.map((operation) => {
            const card: Card = { id: 0, kind: 'operation', operation };
            return (
              <Row key={operation} card={card}>
                <Text style={type.strong}>{cardTitle(card, skin).name}. </Text>
                {cardHint(card, skin)}
              </Row>
            );
          })}
        </ScrollView>
        <View style={styles.footer}>
          <Button label="Entendido" onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const capitalized = (text: string) => text[0]!.toUpperCase() + text.slice(1);

function Heading({ children }: { children: string }) {
  return (
    <Text role="heading" aria-level={2} style={[styles.heading, useType().title, { color: usePalette().text }]}>
      {children}
    </Text>
  );
}

function Row({ card, children }: { card: Card; children: ReactNode }) {
  const palette = usePalette();
  const type = useType();
  const { CardSign } = usePieces();
  return (
    <View style={styles.row}>
      <CardSign card={card} />
      <Text style={[styles.text, styles.rowText, type.regular, { color: palette.text }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  content: { padding: 24, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' },
  title: { fontSize: rem(30) },
  heading: { fontSize: rem(20), marginTop: 14 },
  text: { fontSize: rem(17), lineHeight: rem(25) },
  modules: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  module: { alignItems: 'center', gap: 6, minWidth: 74 },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  caption: { fontSize: rem(14) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowText: { flex: 1 },
  footer: { padding: 16, width: '100%', maxWidth: 620, alignSelf: 'center' },
});
