import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Card, Color, Operation } from '../engine/types.ts';
import { cardHint, cardTitle } from '../game/text.ts';
import { Button } from './Button.tsx';
import { Glyph } from './Glyph.tsx';
import { useReducedMotion } from './motion.ts';
import { useSkin } from './skin.ts';
import { keepColors, rem, ROUNDNESS, SIGN, usePalette } from './theme.ts';

const COLORS: Color[] = ['blue', 'red', 'green', 'yellow', 'wild'];
const OPERATIONS: Operation[] = ['transplant', 'steal', 'contagion', 'forceDiscard', 'swapSystems'];

const MARKS = [
  { symbol: 'malware', status: 'infected' },
  { symbol: 'shield', status: 'protected' },
  { symbol: 'lock', status: 'immunized' },
] as const;

export function HelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const palette = usePalette();
  const skin = useSkin();
  const reducedMotion = useReducedMotion();
  const text = [styles.text, { color: palette.text }];
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType={reducedMotion ? 'none' : 'slide'} aria-label="Cómo se juega">
      <SafeAreaView style={[styles.sheet, { backgroundColor: palette.background }]}>
        <ScrollView tabIndex={0} role="region" aria-label="Reglas" contentContainerStyle={styles.content}>
          <Text role="heading" aria-level={1} style={[styles.title, { color: palette.text }]}>
            Cómo se juega
          </Text>
          <Text style={text}>{skin.help.goal}</Text>
          <Text style={text}>
            En tu turno juegas una carta o descartas de una a tres. Después robas hasta tener tres otra vez.
          </Text>

          <Heading>{skin.help.modulesTitle}</Heading>
          <View style={styles.modules}>
            {COLORS.map((color) => (
              <View key={color} style={styles.module}>
                <Sign fill={SIGN[color].fill}>
                  <Glyph module={color} size={32} />
                </Sign>
                <Text style={[styles.caption, { color: palette.text }]}>{skin.colors[color]}</Text>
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
            {MARKS.map(({ symbol, status }) => (
              <View key={symbol} style={styles.mark}>
                <Glyph symbol={symbol} size={22} color={palette.text} />
                <Text style={[styles.caption, { color: palette.text }]}>{capitalized(skin.status[status])}</Text>
              </View>
            ))}
          </View>

          <Heading>{skin.help.operationsTitle}</Heading>
          {OPERATIONS.map((operation) => {
            const card: Card = { id: 0, kind: 'operation', operation };
            return (
              <Row key={operation} card={card}>
                <Text style={styles.strong}>{cardTitle(card, skin).name}. </Text>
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
    <Text role="heading" aria-level={2} style={[styles.heading, { color: usePalette().text }]}>
      {children}
    </Text>
  );
}

function Row({ card, children }: { card: Card; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <Sign fill={(card.kind === 'operation' ? SIGN.operation : SIGN[card.color]).fill}>
        <Glyph card={card} size={34} />
      </Sign>
      <Text style={[styles.text, styles.rowText, { color: palette.text }]}>{children}</Text>
    </View>
  );
}

function Sign({ fill, children }: { fill: string; children: ReactNode }) {
  const roundness = ROUNDNESS[useSkin().id];
  return (
    <View {...keepColors} style={[styles.sign, { backgroundColor: fill, borderRadius: 52 * roundness }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  content: { padding: 24, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' },
  title: { fontSize: rem(30), fontWeight: '800' },
  heading: { fontSize: rem(20), fontWeight: '800', marginTop: 14 },
  text: { fontSize: rem(17), lineHeight: rem(25) },
  strong: { fontWeight: '700' },
  modules: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  module: { alignItems: 'center', gap: 6, minWidth: 74 },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  caption: { fontSize: rem(14), fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowText: { flex: 1 },
  sign: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 16, width: '100%', maxWidth: 620, alignSelf: 'center' },
});
