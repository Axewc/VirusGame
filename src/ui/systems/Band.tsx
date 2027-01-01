import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Color, Module, ModuleStatus } from '../../engine/types.ts';
import { EmptySlot, ModuleSlot } from '../slots.tsx';
import type { Picking } from '../table.ts';
import { keepColors, usePalette } from '../theme.ts';
import type { Motion } from '../timing.ts';
import { INK, PAINT, PLATE, STRIPES } from './colors.ts';
import { Frame } from './Frame.tsx';
import { MovingStretch } from './MovingStretch.tsx';
import { Pictogram } from './Pictogram.tsx';

type BandProps = {
  system: readonly Module[];
  /** Whose it is, by where they sit and by name. */
  seat: number;
  owner: string;
  height: number;
  picking: Picking;
  motion: Motion | null;
  changed: readonly number[];
};

/** A player's system: a painted band, one stretch per module. */
export function Band({ system, seat, owner, height, picking, motion, changed }: BandProps) {
  const { text } = usePalette();
  const [width, setWidth] = useState(0);
  const empty = Math.max(0, MODULES_TO_WIN - system.length);
  const last = system.length + empty - 1;
  const choosing = [...picking.options].some((option) => option.startsWith('module:'));
  return (
    <View style={[styles.band, { height }]} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {system.map((module, i) => (
        <ModuleSlot
          key={module.id}
          module={module}
          owner={owner}
          picking={picking}
          changed={changed.includes(module.id)}
          style={[
            styles.slot,
            i > 0 && styles.joint,
            // Its frame goes over the neighbors.
            (picking.options.has(`module:${module.id}`) || picking.picked.includes(`module:${module.id}`)) && styles.front,
          ]}
        >
          {({ available, picked, dimmed }) => (
            <>
              <View style={[styles.fill, dimmed && styles.dimmed]}>
                <MovingStretch module={module} motion={motion} width={width / (last + 1)} height={height - 4} />
              </View>
              {(available || picked) && <Frame left={i === 0 ? 0 : -5} right={i === last ? 0 : -5} top={-3} bottom={-3} />}
              {picked ? <Tick /> : changed.includes(module.id) && <Notch />}
            </>
          )}
        </ModuleSlot>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <EmptySlot
          key={`empty-${i}`}
          seat={i === 0 ? seat : null}
          style={[styles.slot, system.length + i > 0 && styles.joint]}
        >
          <Empty dimmed={choosing} />
        </EmptySlot>
      ))}
      <View style={[styles.rule, { top: 0, backgroundColor: text }]} />
      <View style={[styles.rule, { bottom: 0, backgroundColor: text }]} />
    </View>
  );
}

/** The color of the malware on a module: it decides where a contagion can go. */
export function malwareColor(module: Module): Color {
  const card = module.attached.find((c) => c.kind === 'malware');
  return card && card.kind === 'malware' ? card.color : module.color;
}

/** A bar on its way in or out, from its place to the side. */
export type SlidingBar = { edge: 'top' | 'bottom'; translateX: Animated.AnimatedInterpolation<number> };

type StretchProps = { color: Color; status: ModuleStatus; malware?: Color; height: number; sliding?: SlidingBar | undefined };

/** One module, filling the space it is given. */
export function Stretch({ color, status, malware = color, height, sliding }: StretchProps) {
  const { fill, ink } = PAINT[color];
  const bar = Math.max(5, Math.round(height * 0.13));
  const size = Math.round(height * (status === 'infected' ? 0.56 : status === 'immunized' ? 0.52 : 0.62));

  if (status === 'infected') {
    const strip = Math.max(7, Math.round(height * 0.2));
    return (
      <View {...keepColors} style={[styles.fill, { backgroundColor: PLATE }]}>
        <View style={styles.shutter}>
          <Slats />
          <View style={styles.center}>
            {color === 'wild' ? (
              <WildDisc size={size} />
            ) : (
              <Pictogram of={color} size={size} ink={color === 'yellow' ? INK : fill} gap={PLATE} />
            )}
          </View>
          <Slats />
        </View>
        <View style={[styles.strip, { height: strip }]}>
          {(malware === 'wild' ? STRIPES : [PAINT[malware].fill]).map((paint) => (
            <View key={paint} style={[styles.grow, { backgroundColor: paint }]} />
          ))}
        </View>
        {malware !== color && <Origin color={malware} size={Math.max(17, Math.round(height * 0.34))} />}
      </View>
    );
  }

  // Bars are light on dark paint and dark on yellow. On the four stripes they need an edge.
  const bars = [styles.bar, { height: bar, backgroundColor: ink }, color === 'wild' && styles.edged];
  const slide = (edge: SlidingBar['edge']) =>
    sliding?.edge === edge && { transform: [{ translateX: sliding.translateX }] };
  const inset = Math.max(3, Math.round(height * 0.07));
  return (
    <View {...keepColors} style={[styles.fill, styles.center, { backgroundColor: fill }]}>
      {color === 'wild' ? (
        <>
          <Stripes />
          <WildDisc size={size} />
        </>
      ) : (
        <View style={status === 'protected' && { marginBottom: bar + inset }}>
          <Pictogram of={color} size={size} ink={ink} gap={fill} />
        </View>
      )}
      {status === 'immunized' && <Animated.View style={[bars, { top: inset }, slide('top')]} />}
      {status !== 'healthy' && <Animated.View style={[bars, { bottom: inset }, slide('bottom')]} />}
    </View>
  );
}

/** Which malware it is, when it is not the module's own: its color alone would not tell. */
function Origin({ color, size }: { color: Color; size: number }) {
  const { fill, ink } = PAINT[color];
  return (
    <View style={[styles.origin, styles.center, { width: size, height: size, backgroundColor: fill }]}>
      <Pictogram of={color} size={size - 6} ink={ink} gap={fill} />
    </View>
  );
}

export function Stripes() {
  return (
    <View style={styles.cover}>
      {STRIPES.map((paint) => (
        <View key={paint} style={[styles.grow, { backgroundColor: paint }]} />
      ))}
    </View>
  );
}

export function WildDisc({ size }: { size: number }) {
  const disc = Math.round(size * 1.12);
  return (
    <View style={[styles.center, { width: disc, height: disc, borderRadius: disc, backgroundColor: INK }]}>
      <Pictogram of="wild" size={Math.round(disc * 0.66)} ink={PLATE} gap={INK} />
    </View>
  );
}

/** The slats of a shutter that came down. */
function Slats() {
  return (
    <View style={styles.slats}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={styles.slat} />
      ))}
    </View>
  );
}

export function Empty({ dimmed = false }: { dimmed?: boolean }) {
  return (
    <View {...keepColors} style={[styles.fill, styles.center, { backgroundColor: PLATE }, dimmed && styles.dimmed]}>
      <View style={styles.dashes}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.dash} />
        ))}
      </View>
    </View>
  );
}

/** A corner folded over what a rival changed since you last played. */
function Notch() {
  return (
    <View {...keepColors} style={styles.notch}>
      <Svg width={16} height={16} viewBox="0 0 16 16" aria-hidden>
        <Path d="M2 1.25h12.75V14Z" fill={PLATE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

function Tick() {
  return (
    <View {...keepColors} style={styles.tick}>
      <Svg width={12} height={12} viewBox="0 0 12 12" aria-hidden>
        <Path d="M1.500 6.500 4.700 9.700 10.500 2.500" stroke={PLATE} strokeWidth={2.4} fill="none" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { flexDirection: 'row' },
  // The whole height takes the tap: the rules are painted over it.
  slot: { flex: 1, paddingVertical: 2 },
  joint: { borderLeftWidth: 2, borderColor: INK },
  rule: { position: 'absolute', left: 0, right: 0, height: 2, pointerEvents: 'none' },
  front: { zIndex: 1 },
  fill: { flex: 1, overflow: 'hidden' },
  // Bars and shutters must still be readable.
  dimmed: { opacity: 0.75 },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  cover: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  shutter: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  slats: { flex: 1, height: '100%', justifyContent: 'space-evenly' },
  slat: { height: 2, backgroundColor: INK },
  strip: { flexDirection: 'row', borderTopWidth: 2, borderColor: INK },
  origin: { position: 'absolute', right: 0, bottom: 0, borderTopWidth: 2, borderLeftWidth: 2, borderColor: INK },
  bar: { position: 'absolute', left: 0, right: 0 },
  edged: { borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: INK, minHeight: 7 },
  dashes: { flexDirection: 'row', width: '64%', justifyContent: 'space-between' },
  dash: { width: '16%', height: 2, backgroundColor: INK },
  notch: { position: 'absolute', top: 3, right: 2 },
  tick: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: INK,
    borderWidth: 2,
    borderColor: PLATE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
