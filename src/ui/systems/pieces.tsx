import { StyleSheet, View } from 'react-native';
import type { Color, ModuleStatus } from '../../engine/types.ts';
import type { Pieces } from '../table.ts';
import { keepColors, usePalette } from '../theme.ts';
import { Stretch } from './Band.tsx';
import { Picture } from './CardFace.tsx';
import { INK } from './colors.ts';
import { Table } from './Table.tsx';
import { SOUND, STAGGER, timingOf } from './timing.ts';

type Piece = { color: Color; status: ModuleStatus };

const line = (...statuses: ModuleStatus[]): Piece[] =>
  (['blue', 'red', 'green', 'yellow'] as const).slice(0, statuses.length).map((color, i) => ({ color, status: statuses[i]! }));

/** A band that is only looked at. */
function Mural({ pieces, height, width }: { pieces: readonly Piece[]; height: number; width: number | '100%' }) {
  const { text } = usePalette();
  return (
    <View aria-hidden style={[styles.mural, { width, height, borderColor: text }]}>
      {pieces.map(({ color, status }, i) => (
        <View key={color} style={[styles.piece, i > 0 && styles.joint]}>
          <Stretch color={color} status={status} height={height - 4} />
        </View>
      ))}
    </View>
  );
}

const boxed = { borderLeftWidth: 2, borderRightWidth: 2 } as const;

export const systemsPieces: Pieces = {
  Table,
  timing: timingOf,
  sound: { ...SOUND, stagger: STAGGER },
  // The game in one look: four stretches, one lost to a shutter and one behind a bar.
  Banner: () => (
    <View style={styles.banner}>
      <Mural pieces={line('healthy', 'infected', 'protected', 'healthy')} height={112} width="100%" />
    </View>
  ),
  Sample: () => (
    <View style={boxed}>
      <Mural pieces={line('healthy', 'healthy', 'healthy')} height={34} width={108} />
    </View>
  ),
  ModuleSign: ({ color }) => <Mural pieces={[{ color, status: 'healthy' }]} height={52} width={74} />,
  CardSign: ({ card }) => (
    <View {...keepColors} style={[styles.card, { borderColor: usePalette().text }]}>
      <Picture card={card} width={60} height={52} />
    </View>
  ),
  StatusMark: ({ status }) => <Mural pieces={[{ color: 'blue', status }]} height={46} width={66} />,
};

const styles = StyleSheet.create({
  mural: { flexDirection: 'row', borderTopWidth: 2, borderBottomWidth: 2 },
  piece: { flex: 1 },
  joint: { borderLeftWidth: 2, borderColor: INK },
  // Edge to edge on a phone: the home screen has a margin of 24.
  banner: { marginHorizontal: -24 },
  card: { width: 64, borderWidth: 2, borderRadius: 4, overflow: 'hidden' },
});
