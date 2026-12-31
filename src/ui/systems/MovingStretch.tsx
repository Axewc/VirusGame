import type { ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { Module } from '../../engine/types.ts';
import type { Effect, PlayRecord } from '../../game/record.ts';
import type { Phase } from '../../game/useGame.ts';
import { useOnce } from '../motion.ts';
import { Empty, malwareColor, Stretch, type SlidingBar } from './Band.tsx';
import { MOVES, STAGGER } from './timing.ts';

export type Motion = { readonly record: PlayRecord; readonly phase: Phase };

type Props = { module: Module; height: number };

/** A stretch of the band, with whatever is happening to it right now. */
export function MovingStretch({ module, width, height, motion }: Props & { width: number; motion: Motion | null }) {
  const effect = motion?.record.effects.find((e) => e.module === module.id);
  // What goes away does it on the table as it was; the rest, on the table as it is.
  const goes = effect?.type === 'destroy' || effect?.type === 'move';
  const now = effect && (motion?.phase === 'leaving' ? goes : motion?.phase === 'arriving' && effect.type !== 'destroy');
  if (!now) return <Still module={module} height={height} />;
  const leaving = motion?.phase === 'leaving';
  return (
    <Moving
      key={`${module.id} ${motion?.phase}`}
      module={module}
      width={width}
      height={height}
      effect={effect}
      leaving={leaving}
    />
  );
}

const Still = ({ module, height, sliding }: Props & { sliding?: SlidingBar }) => (
  <Stretch color={module.color} status={module.status} malware={malwareColor(module)} height={height} sliding={sliding} />
);

/** Only position moves, which never drops frames. In px: phones do not animate percentages. */
function Moving({ module, width, height, effect, leaving }: Props & { width: number; effect: Effect; leaving: boolean }) {
  const { type, before, step } = effect;
  // Shutters and falling pieces gather speed and stop dead. The rest settles into place.
  const heavy = type === 'infect' || type === 'destroy' || leaving;
  const progress = useOnce(MOVES[type], step * STAGGER, heavy ? Easing.in(Easing.quad) : Easing.out(Easing.cubic));
  const y = (from: number, to: number) => ({
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }],
  });
  const across = (from: number, to: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const over = (style: object, piece: ReactNode, below: ReactNode) => (
    <View style={styles.fill}>
      {below}
      <Animated.View style={[styles.cover, style]}>{piece}</Animated.View>
    </View>
  );
  const still = <Still module={module} height={height} />;
  const healthy = <Stretch color={module.color} status="healthy" height={height} />;

  switch (type) {
    case 'infect':
      return over(y(-height, 0), still, healthy);
    case 'cure':
      return over(y(0, -height), <Still module={before ?? module} height={height} />, still);
    case 'protect':
      return <Still module={module} height={height} sliding={{ edge: 'bottom', translateX: across(-width, 0) }} />;
    case 'immunize':
      return <Still module={module} height={height} sliding={{ edge: 'top', translateX: across(-width, 0) }} />;
    case 'unprotect':
      return <Still module={before ?? module} height={height} sliding={{ edge: 'bottom', translateX: across(0, width) }} />;
    case 'install':
      return over({ transform: [{ translateX: across(-width, 0) }] }, still, <Empty />);
    case 'destroy':
      // It hangs for a moment, and falls.
      return over(
        { transform: [{ translateY: progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 3, height] }) }] },
        still,
        <Empty />,
      );
    case 'move':
      return over(leaving ? y(0, -height) : y(-height, 0), still, <Empty />);
  }
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  cover: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
});
