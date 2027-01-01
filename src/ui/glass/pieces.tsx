import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Color, ModuleStatus } from '../../engine/types.ts';
import type { Pieces } from '../table.ts';
import { keepColors } from '../theme.ts';
import { CardSign } from './CardFace.tsx';
import { useGround } from './ground.ts';
import { House } from './House.tsx';
import { Table } from './Table.tsx';
import { SOUND, timingOf } from './timing.ts';

const ROW: readonly (readonly [Color, ModuleStatus])[] = [
  ['blue', 'protected'],
  ['red', 'healthy'],
  ['yellow', 'infected'],
  ['green', 'immunized'],
];

/** The game in one look: a second roof, a roof, a stone, and ironwork. */
function Banner() {
  const [width, setWidth] = useState(320);
  const house = Math.min(84, width / 4 - 2);
  return (
    <View {...keepColors} aria-hidden onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={[styles.row, { borderColor: useGround().outline }]}>
        {ROW.map(([color, status]) => (
          <House key={color} color={color} status={status} width={house} />
        ))}
      </View>
    </View>
  );
}

export const glassPieces: Pieces = {
  Table,
  timing: timingOf,
  sound: SOUND,
  Banner,
  Sample: () => (
    <View {...keepColors} aria-hidden style={styles.sample}>
      {(['blue', 'red', 'green'] as const).map((color) => (
        <House key={color} color={color} status="healthy" width={35} />
      ))}
    </View>
  ),
  ModuleSign: ({ color }) => (
    <View {...keepColors}>
      <House color={color} status="healthy" width={58} />
    </View>
  ),
  CardSign: ({ card }) => <CardSign card={card} height={62} />,
  StatusMark: ({ status }) => (
    <View {...keepColors}>
      <House color="blue" status={status} width={50} />
    </View>
  ),
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 3 },
  sample: { flexDirection: 'row', gap: 3 },
});
