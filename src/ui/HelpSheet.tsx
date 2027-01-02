import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Card, Color, Operation } from '../engine/types.ts';
import { agree, capitalized, cardHint, cardTitle } from '../game/text.ts';
import { Button } from './Button.tsx';
import { usePieces } from './pieces.ts';
import { Sheet } from './Sheet.tsx';
import { useSkin } from './skin.ts';
import { rem, usePalette, useType } from './theme.ts';
import { Tutorial } from './Tutorial.tsx';

const COLORS: Color[] = ['blue', 'red', 'green', 'yellow', 'wild'];
const OPERATIONS: Operation[] = ['transplant', 'steal', 'contagion', 'forceDiscard', 'swapSystems'];

const MARKS = ['infected', 'protected', 'immunized'] as const;

export function HelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const palette = usePalette();
  const skin = useSkin();
  const type = useType();
  const { ModuleSign, StatusMark } = usePieces();
  const [tour, setTour] = useState(false);
  const text = [styles.text, type.regular, { color: palette.text }];
  return (
    <Sheet visible={visible} onClose={onClose} title="Cómo se juega" done="Entendido">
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
      <View style={styles.tour}>
        <Button label="Ver el tutorial" kind="secondary" onPress={() => setTour(true)} />
      </View>
      <Tutorial visible={tour} onClose={() => setTour(false)} />
    </Sheet>
  );
}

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
  heading: { fontSize: rem(20), marginTop: 14 },
  text: { fontSize: rem(17), lineHeight: rem(25) },
  modules: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  module: { alignItems: 'center', gap: 6, minWidth: 74 },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  caption: { fontSize: rem(14) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowText: { flex: 1 },
  tour: { marginTop: 14 },
});
