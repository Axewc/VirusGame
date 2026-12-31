import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Color, ModuleStatus } from '../../engine/types.ts';
import type { Pieces } from '../table.ts';
import { keepColors } from '../theme.ts';
import { Picture, Shape } from './CardFace.tsx';
import { Cell } from './Cell.tsx';
import { INK } from './colors.ts';
import { Table } from './Table.tsx';
import { SOUND, timingOf } from './timing.ts';

type Piece = readonly [Color, ModuleStatus];

/** Cells side by side, only to be looked at. */
function Strip({ pieces, size }: { pieces: readonly Piece[]; size: number }) {
  return (
    <View aria-hidden style={[styles.strip, { height: size }]}>
      {pieces.map(([color, status], i) => (
        <View key={color} style={[styles.piece, i > 0 && styles.joint]}>
          <Cell color={color} status={status} size={size} />
        </View>
      ))}
    </View>
  );
}

const single = (color: Color, status: ModuleStatus, size: number) => (
  <View style={{ width: size }}>
    <Strip pieces={[[color, status]]} size={size} />
  </View>
);

const HEIGHT = 96;

/** The game in one look: what works, what is infested, and what is under warranty. */
function Banner() {
  const [width, setWidth] = useState(HEIGHT * 4);
  return (
    <View style={styles.banner} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={{ height: HEIGHT }}>
        <Strip
          pieces={[
            ['blue', 'healthy'],
            ['red', 'infected'],
            ['green', 'protected'],
            ['yellow', 'immunized'],
          ]}
          size={Math.min(HEIGHT, width / 4)}
        />
      </View>
    </View>
  );
}

const CARD = { width: 60, height: 64 };

export const workshopPieces: Pieces = {
  Table,
  timing: timingOf,
  sound: SOUND,
  Banner,
  // No bugs here: some people would rather not see them before choosing.
  Sample: () => (
    <View style={styles.sample}>
      <Strip
        pieces={[
          ['blue', 'healthy'],
          ['red', 'healthy'],
          ['green', 'healthy'],
        ]}
        size={36}
      />
    </View>
  ),
  ModuleSign: ({ color }) => single(color, 'healthy', 60),
  CardSign: ({ card }) => (
    <View {...keepColors} style={[styles.card, card.kind === 'operation' && styles.tag]}>
      <Shape kind={card.kind} {...CARD} />
      <View>
        <Picture card={card} size={card.kind === 'operation' ? 40 : 44} />
      </View>
    </View>
  ),
  StatusMark: ({ status }) => single('blue', status, 52),
};

const styles = StyleSheet.create({
  strip: { flexDirection: 'row' },
  piece: { flex: 1 },
  joint: { borderLeftWidth: 1.5, borderColor: INK },
  // Edge to edge on a phone: the home screen has a margin of 24.
  banner: { marginHorizontal: -24 },
  sample: { width: 108 },
  card: { ...CARD, alignItems: 'center', justifyContent: 'center' },
  tag: { paddingTop: 10 },
});
