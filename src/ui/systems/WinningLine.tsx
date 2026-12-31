import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import type { Module } from '../../engine/types.ts';
import { ModuleSlot } from '../slots.tsx';
import type { Picking } from '../table.ts';
import { usePalette } from '../theme.ts';
import { malwareColor, Stretch } from './Band.tsx';
import { INK } from './colors.ts';
import { LAST_RUN } from './timing.ts';
import { Train } from './Train.tsx';

type Props = {
  system: readonly Module[];
  owner: string;
  height: number;
  /** What the train says. */
  sign: { title: string; detail: string };
  picking: Picking;
  /** The train is already there: motion is reduced, or the person has tapped. */
  arrived: boolean;
  onArrive: () => void;
};

/** Until the line is measured, the train waits further than any screen. */
const OUT_OF_SIGHT = 4000;

/** The line that won, in one piece. The train runs along it, and each stretch lights up as it goes by. */
export function WinningLine({ system, owner, height, sign, picking, arrived, onArrive }: Props) {
  const { text } = usePalette();
  const [width, setWidth] = useState(0);
  const progress = useRef(new Animated.Value(arrived ? 1 : 0)).current;
  const measured = width > 0;
  const done = useRef(onArrive);
  done.current = onArrive;
  useEffect(() => {
    if (arrived) progress.setValue(1);
    if (arrived || !measured) return;
    const run = Animated.timing(progress, {
      toValue: 1,
      duration: LAST_RUN,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    run.start(({ finished }) => {
      if (finished) done.current();
    });
    return () => run.stop();
  }, [arrived, measured, progress]);

  const line = system.filter((module) => module.status !== 'infected');
  const apart = system.filter((module) => module.status === 'infected');
  const stretch = (module: Module) => (
    <Stretch color={module.color} status={module.status} malware={malwareColor(module)} height={height - 4} />
  );
  const rule = { height, borderColor: text };
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.row}>
        <View style={[styles.line, rule]}>
          {line.map((module, i) => (
            <ModuleSlot key={module.id} module={module} owner={owner} picking={picking} style={styles.slot}>
              {() => (
                <Animated.View
                  style={[
                    styles.slot,
                    {
                      opacity: progress.interpolate({
                        inputRange: [i / line.length, (i + 1) / line.length],
                        outputRange: [0.35, 1],
                        extrapolate: 'clamp',
                      }),
                    },
                  ]}
                >
                  {stretch(module)}
                </Animated.View>
              )}
            </ModuleSlot>
          ))}
        </View>
        {/* It does not count, so the train does not reach it. */}
        {apart.map((module) => (
          <ModuleSlot key={module.id} module={module} owner={owner} picking={picking} style={[styles.apart, rule]}>
            {() => stretch(module)}
          </ModuleSlot>
        ))}
      </View>
      <Train {...sign} compact={false} lines={1} blackout={false} arrival={{ progress, distance: width || OUT_OF_SIGHT }} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  line: { flex: 1, flexDirection: 'row', borderTopWidth: 2, borderBottomWidth: 2, backgroundColor: INK },
  slot: { flex: 1 },
  apart: { width: '16%', borderTopWidth: 2, borderBottomWidth: 2 },
});
