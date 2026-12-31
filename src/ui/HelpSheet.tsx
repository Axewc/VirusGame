import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Card, Color, Operation } from '../engine/types.ts';
import { cardHint, cardTitle, COLOR_NAME } from '../game/text.ts';
import { Button } from './Button.tsx';
import { Glyph } from './Glyph.tsx';
import { SIGN, usePalette } from './theme.ts';

const COLORS: Color[] = ['blue', 'red', 'green', 'yellow', 'wild'];
const OPERATIONS: Operation[] = ['transplant', 'steal', 'contagion', 'forceDiscard', 'swapSystems'];

const MARKS = [
  { symbol: 'malware', name: 'Infectado' },
  { symbol: 'shield', name: 'Protegido' },
  { symbol: 'lock', name: 'Inmune' },
] as const;

export function HelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const palette = usePalette();
  const text = [styles.text, { color: palette.text }];
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="slide">
      <SafeAreaView style={[styles.sheet, { backgroundColor: palette.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text role="heading" style={[styles.title, { color: palette.text }]}>
            Cómo se juega
          </Text>
          <Text style={text}>
            Gana quien complete primero su línea: cuatro módulos de distinto color y sin infectar.
          </Text>
          <Text style={text}>
            En tu turno juegas una carta o descartas de una a tres. Después robas hasta tener tres otra vez.
          </Text>

          <Heading>Módulos</Heading>
          <View style={styles.modules}>
            {COLORS.map((color) => (
              <View key={color} style={styles.module}>
                <Sign fill={SIGN[color].fill}>
                  <Glyph module={color} size={32} />
                </Sign>
                <Text style={[styles.caption, { color: palette.text }]}>{COLOR_NAME[color]}</Text>
              </View>
            ))}
          </View>
          <Text style={text}>El comodín cuenta como cualquier color. No puedes tener dos módulos del mismo color.</Text>

          <Heading>Malware y defensas</Heading>
          <Row card={{ id: 0, kind: 'malware', color: 'red' }}>
            Infecta un módulo sano, destruye uno infectado o quita una protección.
          </Row>
          <Row card={{ id: 0, kind: 'defense', color: 'blue' }}>
            Cura un módulo infectado, protege uno sano o vuelve inmune uno protegido.
          </Row>
          <Text style={text}>
            Solo sirven en módulos de su color, que es el que llevan dibujado. A un módulo inmune ya no le afecta nada,
            salvo una migración.
          </Text>

          <View style={styles.marks}>
            {MARKS.map(({ symbol, name }) => (
              <View key={symbol} style={styles.mark}>
                <Glyph symbol={symbol} size={22} color={palette.text} />
                <Text style={[styles.caption, { color: palette.text }]}>{name}</Text>
              </View>
            ))}
          </View>

          <Heading>Operaciones</Heading>
          {OPERATIONS.map((operation) => {
            const card: Card = { id: 0, kind: 'operation', operation };
            return (
              <Row key={operation} card={card}>
                <Text style={styles.strong}>{cardTitle(card).name}. </Text>
                {cardHint(card)}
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
  return <View style={[styles.sign, { backgroundColor: fill }]}>{children}</View>;
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  content: { padding: 24, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' },
  title: { fontSize: 30, fontWeight: '800' },
  heading: { fontSize: 20, fontWeight: '800', marginTop: 14 },
  text: { fontSize: 17, lineHeight: 25 },
  strong: { fontWeight: '700' },
  modules: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  module: { alignItems: 'center', gap: 6, minWidth: 74 },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  caption: { fontSize: 14, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowText: { flex: 1 },
  sign: { width: 52, height: 52, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 16, width: '100%', maxWidth: 620, alignSelf: 'center' },
});
