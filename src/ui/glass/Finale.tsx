import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { easeIn, settle, travel } from '../curves.ts';
import { along, useClock, type Clock } from '../feel.ts';
import { EDGE } from './colors.ts';
import { useGround } from './ground.ts';
import { FINALE } from './timing.ts';

/** From the moment the game ends. Not when motion is reduced: then everything is already in place. */
export const useFinale = (over: boolean, reducedMotion: boolean): Clock | null => {
  // Never in a hurry: what is heard is a single wave.
  const clock = useClock([over], over && !reducedMotion ? FINALE.ends : 0, 1);
  return over && !reducedMotion ? clock : null;
};

/** Each house of whoever won jumps in turn, and all of them when the roof lands. */
export const jumpOf = (clock: Clock, order: number) => ({
  transformOrigin: '50% 100%',
  transform: [
    { scale: along(clock, [[0, 1], ...settle(order * FINALE.each, 200, 1.16, 1), [FINALE.lands - 1, 1], ...settle(FINALE.lands, 300, 0.9, 1)]) },
  ],
});

/** One roof over all of them. */
export function GreatRoof({ clock, house }: { clock: Clock | null; /** How wide each house is. */ house: number }) {
  const [width, setWidth] = useState(0);
  const { outline } = useGround();
  const height = house * 0.72;
  const line = `M6 ${height - 7}L${width / 2} 9L${width - 6} ${height - 7}`;
  return (
    <Animated.View
      aria-hidden
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[
        styles.roof,
        { top: -house * 0.2 },
        clock && {
          opacity: along(clock, [[0, 0], [FINALE.roof - 1, 0], [FINALE.roof, 1]]),
          transform: [{ translateY: along(clock, [[0, -house * 2.4], ...travel(FINALE.roof, FINALE.lands - FINALE.roof, -house * 2.4, 0, { ease: easeIn }), ...settle(FINALE.lands + 1, 260, 5, 0)]) }],
        },
      ]}
    >
      {width > 0 && (
        <View>
          <Svg width={width} height={height}>
            <Path d={line} stroke={outline} strokeWidth={14} strokeLinejoin="round" fill="none" />
            <Path d={line} stroke={EDGE} strokeWidth={7} strokeLinejoin="round" fill="none" />
          </Svg>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ roof: { position: 'absolute', left: 0, right: 0, pointerEvents: 'none' } });
