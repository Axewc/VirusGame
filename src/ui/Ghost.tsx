import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View, type ViewInstance } from 'react-native';
import type { Card } from '../engine/types.ts';
import { AIR, AirCard } from './AirCard.tsx';
import type { Point } from './hit.ts';
import { useToggle } from './motion.ts';
import { rectOf } from './places.ts';
import type { Ghost as Air } from './useDrag.ts';

type Props = { card: Card; ghost: Air; /** Over something it can be played on. */ aimed: boolean; reducedMotion: boolean };

/** A card in the air, under the finger. It gets smaller over its target, to let it be seen. */
export function Ghost({ card, ghost, aimed, reducedMotion }: Props) {
  const layer = useRef<ViewInstance>(null);
  const [origin, setOrigin] = useState<Point | null>(null);
  useEffect(() => {
    if (layer.current) setOrigin(rectOf(layer.current));
  }, []);
  const small = useToggle(aimed, reducedMotion, 110);
  return (
    <View ref={layer} aria-hidden style={styles.layer}>
      {origin && (
        <Animated.View
          style={[
            styles.card,
            { left: -origin.x - AIR / 2, top: -origin.y - AIR / 2 },
            {
              transform: [
                { translateX: ghost.at.x },
                { translateY: ghost.at.y },
                { rotate: ghost.tilt.interpolate({ inputRange: [-45, 45], outputRange: ['-45deg', '45deg'] }) },
                { scale: small.interpolate({ inputRange: [0, 1], outputRange: [1.12, 0.74] }) },
              ],
            },
          ]}
        >
          <AirCard card={card} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, pointerEvents: 'none', overflow: 'hidden' },
  card: { position: 'absolute', width: AIR, height: AIR, alignItems: 'center', justifyContent: 'center' },
});
