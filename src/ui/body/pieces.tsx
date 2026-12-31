import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Color } from '../../engine/types.ts';
import { SOUND } from '../systems/timing.ts';
import type { Pieces } from '../table.ts';
import { keepColors, usePalette } from '../theme.ts';
import { SIGN } from './colors.ts';
import { Glyph } from './Glyph.tsx';
import { Table } from './Table.tsx';

const LINE: Color[] = ['blue', 'red', 'green', 'yellow'];

function Sign({ fill, size, children }: { fill: string; size: number; children: ReactNode }) {
  return (
    <View {...keepColors} style={[styles.sign, { width: size, height: size, borderRadius: size / 2, backgroundColor: fill }]}>
      {children}
    </View>
  );
}

const organ = (color: Color, size: number) => (
  <Sign key={color} fill={SIGN[color].fill} size={size}>
    <Glyph module={color} size={size * 0.64} />
  </Sign>
);

function Banner() {
  return (
    <View aria-hidden style={styles.line}>
      <View style={[styles.track, { backgroundColor: usePalette().accent }]} />
      {LINE.map((color) => organ(color, 60))}
    </View>
  );
}

const SYMBOLS = { infected: 'malware', protected: 'shield', immunized: 'lock' } as const;

export const bodyPieces: Pieces = {
  Table,
  // Nothing travels here: icons jump as they change.
  timing: () => ({ leave: 0, arrive: 0 }),
  sound: { ...SOUND, stagger: 0, end: { sound: 'turn', at: 0 } },
  Banner,
  Sample: () => (
    <View aria-hidden style={styles.sample}>
      {LINE.slice(0, 3).map((color) => organ(color, 30))}
    </View>
  ),
  ModuleSign: ({ color }) => (
    <Sign fill={SIGN[color].fill} size={52}>
      <Glyph module={color} size={32} />
    </Sign>
  ),
  CardSign: ({ card }) => (
    <Sign fill={(card.kind === 'operation' ? SIGN.operation : SIGN[card.color]).fill} size={52}>
      <Glyph card={card} size={34} />
    </Sign>
  ),
  StatusMark: ({ status }) => <Glyph symbol={SYMBOLS[status]} size={22} color={usePalette().text} />,
};

const styles = StyleSheet.create({
  sign: { alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { position: 'absolute', left: 30, right: 30, top: 26, height: 8 },
  sample: { flexDirection: 'row', gap: 5 },
});
