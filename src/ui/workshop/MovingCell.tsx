import type { ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { Module } from '../../engine/types.ts';
import type { Effect } from '../../game/record.ts';
import { useOnce } from '../motion.ts';
import { Blank, Cell, EmptyCell, malwareColor, Seal } from './Cell.tsx';
import { INK, usePaper } from './colors.ts';
import { Bug, Part } from './Part.tsx';
import { MOVES, STAGGER } from './timing.ts';

type Props = {
  module: Module;
  effect: Effect;
  leaving: boolean;
  /** The marks it carries, which move with it. */
  changed: boolean;
  broken: boolean;
  /** The shorter side, and the whole of it. */
  size: number;
  width: number;
  height: number;
};

/** A place on an order while something happens to it. Only position, scale and opacity change. */
export function MovingCell({ module, effect, leaving, changed, broken, size, width, height }: Props) {
  const paper = usePaper().on;
  const { type, before, step } = effect;
  // What falls or is stamped gathers speed and stops dead. The rest settles into place.
  const heavy = leaving || type === 'install' || type === 'protect' || type === 'immunize' || type === 'unprotect';
  const progress = useOnce(MOVES[type], step * STAGGER, heavy ? Easing.in(Easing.quad) : Easing.out(Easing.quad));
  const along = (inputRange: number[], outputRange: number[]) => progress.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const layer = (style: object, child: ReactNode, centered = true) => (
    <Animated.View style={[styles.cover, centered && styles.center, style]}>{child}</Animated.View>
  );
  const cell = (of: Module) => <Cell color={of.color} status={of.status} malware={malwareColor(of)} size={size} changed={changed} broken={broken && of.status === 'healthy'} />;
  /** It walks on paper, before it is all black or after. */
  const bug = (of: Module, translateX: Animated.AnimatedInterpolation<number>, opacity: Animated.AnimatedInterpolation<number>) =>
    layer(
      { opacity, transform: [{ translateX }] },
      <View style={{ width: size, height: size }}>
        <View style={{ position: 'absolute', right: size * 0.03, bottom: size * 0.03 }}>
          <Bug color={malwareColor(of)} size={Math.round(size * 0.58)} line={INK} />
        </View>
      </View>,
    );

  const scene = () => {
    switch (type) {
      case 'install':
        return (
          <>
            <Blank />
            {layer(
              { transform: [{ translateY: along([0, 1], [-height, 0]) }] },
              <Part of={module.color} size={Math.round(size * 0.76)} line={INK} hollow={paper} />,
            )}
          </>
        );
      case 'infect':
        return (
          <>
            <Cell color={module.color} status="healthy" size={size} changed={changed} />
            {bug(module, along([0, 0.7], [width, 0]), along([0, 1], [1, 1]))}
            {layer({ opacity: along([0.7, 0.71], [0, 1]) }, cell(module), false)}
          </>
        );
      case 'cure': {
        const sick = before ?? module;
        return (
          <>
            {cell(module)}
            {bug(sick, along([0.25, 1], [0, width]), along([0, 1], [1, 1]))}
            {layer({ opacity: along([0.24, 0.25], [1, 0]) }, cell(sick), false)}
          </>
        );
      }
      case 'protect':
      case 'immunize': {
        const corner = type === 'protect' ? 'start' : 'end';
        return (
          <>
            <Cell color={module.color} status={module.status} size={size} changed={changed} without={corner} />
            {layer({ opacity: along([0, 0.4], [0, 1]), transform: [{ scale: along([0, 1], [1.7, 1]) }] }, <Seal size={size} corner={corner} />, false)}
          </>
        );
      }
      case 'unprotect':
        return (
          <>
            <Cell color={module.color} status={module.status} size={size} changed={changed} broken={broken} />
            {layer({ opacity: along([0.3, 0.8], [1, 0]) }, <Seal size={size} corner="start" half="upper" />, false)}
            {layer({ transform: [{ translateY: along([0.15, 1], [0, height]) }] }, <Seal size={size} corner="start" half="lower" />, false)}
          </>
        );
      case 'destroy':
        // It comes loose, and falls.
        return (
          <>
            <EmptyCell size={size} />
            {layer({ transform: [{ translateY: along([0, 0.2, 1], [0, 4, height]) }] }, cell(module), false)}
          </>
        );
      case 'move':
        return (
          <>
            <EmptyCell size={size} />
            {layer({ transform: [{ translateY: leaving ? along([0, 1], [0, -height]) : along([0, 1], [-height, 0]) }] }, cell(module), false)}
          </>
        );
    }
  };
  return <View style={styles.window}>{scene()}</View>;
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
  cover: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
