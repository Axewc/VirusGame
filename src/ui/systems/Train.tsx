import type { ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useOnce } from '../motion.ts';
import { keepColors, onDark, rem, usePalette, useType } from '../theme.ts';
import { PIT, PLATE, TRAIN } from './colors.ts';
import { BLACKOUT } from './timing.ts';

type Props = {
  title: string;
  detail: string;
  compact: boolean;
  /** Room for the sentence, however short it is. */
  lines: 1 | 2;
  /** Its windows go out, one after another. */
  blackout: boolean;
  /** Runs in from the left as this goes from 0 to 1, over so many px. */
  arrival?: { progress: Animated.Value; distance: number };
  /** What the sign opens, if it can be opened now. */
  onToggle?: (() => void) | undefined;
  expanded?: boolean;
  children?: ReactNode;
};

/** The pit between the rivals and you, with the only train: its sign says whose turn it is. */
export function Train({ title, detail, compact, lines, blackout, arrival, onToggle, expanded = false, children }: Props) {
  const { muted } = usePalette();
  const type = useType();
  const words = (
    <>
      <View style={styles.words}>
        <Text style={[styles.title, type.strong]}>{title}</Text>
        {detail !== '' && <Text style={[styles.detail, type.regular]}>{detail}</Text>}
      </View>
      {onToggle && (
        <Svg width={16} height={16} viewBox="0 0 16 16" aria-hidden>
          <Path d={expanded ? 'M2 11 8 5l6 6' : 'M2 5l6 6 6-6'} stroke={PLATE} strokeWidth={2.5} fill="none" />
        </Svg>
      )}
    </>
  );
  const run = arrival && {
    transform: [
      { translateX: arrival.progress.interpolate({ inputRange: [0, 1], outputRange: [-arrival.distance, 0] }) },
    ],
  };
  return (
    <View {...keepColors} style={[styles.pit, compact && styles.pitTight, { borderColor: muted }]}>
      <Animated.View style={[styles.train, run, { minHeight: !compact ? 60 : lines === 2 ? 68 : 50 }]}>
        <View style={[styles.tail, TRAIN.shape === 'round' && styles.tailRound]} />
        <View style={styles.car}>
          {onToggle ? (
            <Pressable {...onDark} role="button" aria-expanded={expanded} onPress={onToggle} style={styles.sign}>
              {words}
            </Pressable>
          ) : (
            <View style={styles.sign}>{words}</View>
          )}
        </View>
        <Cab blackout={blackout} />
      </Animated.View>
      <View style={[styles.rails, compact && styles.railsTight]} />
      {children}
    </View>
  );
}

function Cab({ blackout }: { blackout: boolean }) {
  return (
    <View style={styles.cab}>
      <Svg style={styles.cabDrawing} width="100%" height="100%" viewBox="0 0 64 60" preserveAspectRatio="none" aria-hidden>
        {TRAIN.shape === 'wedge' ? (
          <>
            <Path fill={TRAIN.fill} d="M0 0h36l28 26v34H0Z" />
            <Path fill={PIT} d="M5 10h22v21H5zM33 10h1l19 18v3H33z" />
          </>
        ) : (
          <>
            <Path fill={TRAIN.fill} d="M0 0h34c18 0 30 13 30 30S52 60 34 60H0Z" />
            <Path fill={PIT} d="M5 10h15v24H5zM26 10h8c10 0 17 8 19 18v6H26z" />
            <Circle cx={48} cy={46} r={4} fill={PLATE} />
          </>
        )}
      </Svg>
      {blackout && <Lights />}
    </View>
  );
}

/** Lit for an instant, only to go out. */
function Lights() {
  const progress = useOnce(BLACKOUT, 0, Easing.linear);
  const off = (at: number) => progress.interpolate({ inputRange: [0, at, at + 0.01, 1], outputRange: [1, 1, 0, 0] });
  return (
    <>
      <Animated.View style={[styles.light, { left: 5, width: 22, opacity: off(0.45) }]} />
      <Animated.View style={[styles.light, { left: 33, width: 8, opacity: off(0.9) }]} />
    </>
  );
}

const styles = StyleSheet.create({
  pit: { backgroundColor: PIT, borderTopWidth: 2, borderBottomWidth: 2, paddingTop: 5, overflow: 'hidden' },
  pitTight: { paddingTop: 3 },
  train: { flexDirection: 'row', width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 12 },
  tail: { width: 8, backgroundColor: TRAIN.fill },
  tailRound: { width: 14, borderTopLeftRadius: 14, borderBottomLeftRadius: 14 },
  car: { flex: 1, backgroundColor: TRAIN.fill, paddingVertical: 6 },
  sign: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    minHeight: 38,
    backgroundColor: PIT,
  },
  words: { flex: 1 },
  title: { color: PLATE, fontSize: rem(15), lineHeight: rem(18) },
  detail: { color: PLATE, fontSize: rem(13), lineHeight: rem(16) },
  cab: { width: 64 },
  // Out of the flow: the sign sets the height.
  cabDrawing: { position: 'absolute', top: 0, left: 0 },
  light: { position: 'absolute', top: '17%', height: '34%', backgroundColor: PLATE },
  rails: { height: 9, marginTop: 3, borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#6B7271', marginBottom: 3 },
  railsTight: { height: 6, marginTop: 2, marginBottom: 1 },
});
