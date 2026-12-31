import { Animated, Pressable, StyleSheet, View } from 'react-native';
import type { Module } from '../engine/types.ts';
import { MODULES_TO_WIN } from '../engine/rules.ts';
import type { Target } from '../game/targeting.ts';
import { moduleLabel } from '../game/text.ts';
import { Glyph } from './Glyph.tsx';
import { usePulse } from './motion.ts';
import { SIGN, usePalette, type Palette } from './theme.ts';

type Props = {
  system: readonly Module[];
  owner: string;
  size: number;
  options: ReadonlySet<Target>;
  picked: readonly Target[];
  reducedMotion: boolean;
  onPick: (target: Target) => void;
};

/** A player's system drawn as a metro line: each module is a station. */
export function SystemLine({ system, owner, size, options, picked, reducedMotion, onPick }: Props) {
  const palette = usePalette();
  const empty = Math.max(0, MODULES_TO_WIN - system.length);
  return (
    <View style={styles.line}>
      <View style={[styles.track, { top: size / 2 - 3, left: size / 2, right: size / 2, backgroundColor: palette.track }]} />
      {system.map((module) => {
        const target: Target = `module:${module.id}`;
        return (
          <Station
            key={module.id}
            module={module}
            owner={owner}
            size={size}
            available={options.has(target)}
            picked={picked.includes(target)}
            reducedMotion={reducedMotion}
            palette={palette}
            onPress={() => onPick(target)}
          />
        );
      })}
      {Array.from({ length: empty }, (_, i) => (
        <View key={`empty-${i}`} style={[styles.slot, { width: size, height: size }]}>
          <View
            style={{
              width: size * 0.42,
              height: size * 0.42,
              borderRadius: size,
              borderWidth: 4,
              borderColor: palette.track,
              backgroundColor: palette.surface,
            }}
          />
        </View>
      ))}
    </View>
  );
}

type StationProps = {
  module: Module;
  owner: string;
  size: number;
  available: boolean;
  picked: boolean;
  reducedMotion: boolean;
  palette: Palette;
  onPress: () => void;
};

function Station({ module, owner, size, available, picked, reducedMotion, palette, onPress }: StationProps) {
  const pulse = usePulse(module.status, reducedMotion);
  const { fill } = SIGN[module.color];
  const infected = module.status === 'infected';
  const symbol = ({ healthy: null, infected: 'malware', protected: 'shield', immunized: 'lock' } as const)[module.status];
  const badge = size * 0.4;

  return (
    <Pressable
      role="button"
      aria-label={`${moduleLabel(module)}, de ${owner}`}
      aria-disabled={!available}
      disabled={!available}
      hitSlop={6}
      onPress={onPress}
    >
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <View
          style={[
            styles.station,
            {
              width: size,
              height: size,
              borderRadius: size * 0.24,
              backgroundColor: infected ? palette.surface : fill,
              borderColor: fill,
              borderWidth: infected ? 4 : 0,
              outlineColor: picked ? palette.accent : palette.text,
              outlineWidth: available || picked ? 3 : 0,
            },
          ]}
        >
          <Glyph module={module.color} size={size * 0.62} color={infected ? palette.muted : undefined} />
        </View>
        {symbol && (
          <View
            style={[
              styles.badge,
              {
                width: badge,
                height: badge,
                borderRadius: badge,
                top: -badge * 0.32,
                right: -badge * 0.3,
                backgroundColor: infected ? palette.text : palette.surface,
                borderColor: palette.surface,
              },
            ]}
          >
            <Glyph symbol={symbol} size={badge * 0.7} color={infected ? palette.surface : palette.text} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { position: 'absolute', height: 6, borderRadius: 3 },
  slot: { alignItems: 'center', justifyContent: 'center' },
  station: { alignItems: 'center', justifyContent: 'center', outlineStyle: 'solid', outlineOffset: 2 },
  badge: { position: 'absolute', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
