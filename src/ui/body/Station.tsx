import { Animated, StyleSheet, View } from 'react-native';
import { MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Module } from '../../engine/types.ts';
import { usePulse } from '../motion.ts';
import { EmptySlot, ModuleSlot, type ModuleState } from '../slots.tsx';
import type { Picking } from '../table.ts';
import { keepColors, usePalette } from '../theme.ts';
import { SIGN } from './colors.ts';
import { Glyph } from './Glyph.tsx';

type Props = {
  system: readonly Module[];
  /** Whose it is, by where they sit and by name. */
  seat: number;
  owner: string;
  size: number;
  picking: Picking;
  reducedMotion: boolean;
};

/** A player's organs on one line. */
export function SystemLine({ system, seat, owner, size, picking, reducedMotion }: Props) {
  const palette = usePalette();
  const empty = Math.max(0, MODULES_TO_WIN - system.length);
  const edge = `${50 / (system.length + empty)}%` as const;
  return (
    <View style={styles.line}>
      <View style={[styles.track, { left: edge, right: edge, backgroundColor: palette.track }]} />
      {system.map((module) => (
        <Stop key={module.id} module={module} owner={owner} size={size} picking={picking} reducedMotion={reducedMotion} />
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <EmptySlot key={`empty-${i}`} seat={i === 0 ? seat : null} style={[styles.slot, { minHeight: size }]}>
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
        </EmptySlot>
      ))}
    </View>
  );
}

type StopProps = Omit<Props, 'system' | 'seat'> & { module: Module };

/** Holds the pulse, outside what changes when a module can be chosen: only a new status makes it jump. */
function Stop({ module, owner, size, picking, reducedMotion }: StopProps) {
  const pulse = usePulse(module.status, reducedMotion);
  return (
    // The whole slot takes the tap, not just the sign.
    <ModuleSlot module={module} owner={owner} picking={picking} style={[styles.slot, { minHeight: Math.max(44, size) }]}>
      {(state) => <Station module={module} size={size} state={state} pulse={pulse} />}
    </ModuleSlot>
  );
}

type StationProps = { module: Module; size: number; state: ModuleState; pulse: Animated.Value };

function Station({ module, size, state: { available, picked, dimmed }, pulse }: StationProps) {
  const palette = usePalette();
  const { fill } = SIGN[module.color];
  const infected = module.status === 'infected';
  const symbol = ({ healthy: null, infected: 'malware', protected: 'shield', immunized: 'lock' } as const)[module.status];
  const badge = size * 0.4;
  const radius = size / 2;
  return (
    // The solid back keeps the line from showing through a dimmed station.
    <View style={{ backgroundColor: palette.surface, borderRadius: radius }}>
      <Animated.View style={{ opacity: dimmed ? 0.35 : 1, transform: [{ scale: pulse }] }}>
        <View
          {...keepColors}
          style={[
            styles.station,
            {
              width: size,
              height: size,
              borderRadius: radius,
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
            {...keepColors}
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
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  track: { position: 'absolute', height: 6, borderRadius: 3 },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  station: { alignItems: 'center', justifyContent: 'center', outlineStyle: 'solid', outlineOffset: 2 },
  badge: { position: 'absolute', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
