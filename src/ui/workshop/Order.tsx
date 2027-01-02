import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { healthyCount, MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Player } from '../../engine/types.ts';
import { HUMAN } from '../../game/turn.ts';
import { useOnce } from '../motion.ts';
import { nameSize, SeatMark } from '../SeatMark.tsx';
import { EmptySlot, ModuleSlot, playerTarget } from '../slots.tsx';
import type { Picking } from '../table.ts';
import { keepColors, rem, usePalette, useType } from '../theme.ts';
import { effectNow, type Motion } from '../timing.ts';
import { Cell, EmptyCell, malwareColor, Tick } from './Cell.tsx';
import { INK, PINK, usePaper } from './colors.ts';
import { Frame } from './Frame.tsx';
import { EDGE, TORN, type Layout } from './layout.ts';
import { MovingCell } from './MovingCell.tsx';
import { STAMPED } from './timing.ts';

type Props = {
  player: Player;
  index: number;
  /** Its stub comes off and turns inside out. */
  active: boolean;
  picking: Picking;
  layout: Layout;
  changed: readonly number[];
  broken: readonly number[];
  motion: Motion | null;
  /** It has been handed in. */
  won: boolean;
  reducedMotion: boolean;
};

/** A repair order: a stub with whose it is, and a place for each part. */
export function Order({ player, index, active, picking, layout, changed, broken, motion, won, reducedMotion }: Props) {
  const { above, stub, orderWidth } = layout;
  const height = index === HUMAN ? layout.own : layout.rival;
  const { system } = player;
  const places = Math.max(MODULES_TO_WIN, system.length);
  const room = orderWidth - 2 * EDGE - (above ? 0 : stub + TORN);
  const size = Math.min(height, Math.floor(room / places));
  const options = [...picking.options];
  // A card may be for whole orders: the ones it cannot take go dim too.
  const off = options.some((option) => option.startsWith('player:')) && !picking.options.has(playerTarget(index));
  const choosing = off || options.some((option) => option.startsWith('module:'));
  const isFramed = (id: number) => picking.options.has(`module:${id}`) || picking.picked.includes(`module:${id}`);
  return (
    <View style={[styles.order, !above && styles.beside, !(active && !above) && styles.inset, won && { marginBottom: STAMP - overlapOf(height) - 2 }]}>
      <Stub player={player} index={index} active={active} above={above} width={above ? undefined : stub + (active ? EDGE : 0)} />
      {active ? <View style={styles.torn} /> : !above && !(system[0] && isFramed(system[0].id)) && <Perforation />}
      <View style={[!above && styles.cells, styles.places, { height }]}>
        {system.map((module) => {
          const framed = isFramed(module.id);
          const effect = effectNow(motion, module.id);
          return (
            <ModuleSlot
              key={module.id}
              module={module}
              owner={index === HUMAN ? 'ti' : player.name}
              picking={picking}
              changed={changed.includes(module.id)}
              broken={broken.includes(module.id)}
              // Its frame goes over the neighbors.
              style={[styles.slot, framed && styles.front]}
            >
              {({ picked, dimmed }) => (
                <>
                  {effect ? (
                    <MovingCell
                      key={motion?.phase}
                      module={module}
                      effect={effect}
                      leaving={motion?.phase === 'leaving'}
                      changed={changed.includes(module.id)}
                      broken={broken.includes(module.id)}
                      size={size}
                      width={room / places}
                      height={height}
                    />
                  ) : (
                    <Cell
                      color={module.color}
                      status={module.status}
                      malware={malwareColor(module)}
                      size={size}
                      dimmed={dimmed || off}
                      changed={changed.includes(module.id)}
                      broken={broken.includes(module.id)}
                    />
                  )}
                  {framed && <Frame />}
                  {picked && <Tick />}
                </>
              )}
            </ModuleSlot>
          );
        })}
        {Array.from({ length: places - system.length }, (_, i) => (
          <EmptySlot key={`empty-${i}`} seat={i === 0 ? index : null} style={styles.slot}>
            <EmptyCell size={size} dimmed={choosing} />
          </EmptySlot>
        ))}
      </View>
      {picking.options.has(playerTarget(index)) && <Frame />}
      {won && <Stamp overlap={overlapOf(height)} still={reducedMotion} />}
    </View>
  );
}

function Stub({ player, index, active, above, width }: { player: Player; index: number; active: boolean; above: boolean; width: number | undefined }) {
  const paper = usePaper();
  const type = useType();
  const [back, front] = active ? [INK, paper.on] : [paper.on, INK];
  const healthy = Math.min(healthyCount(player.system), MODULES_TO_WIN);
  // Turns inside out when one part away from winning.
  const close = healthy === MODULES_TO_WIN - 1;
  return (
    <View
      {...keepColors}
      style={[
        styles.stub,
        above ? styles.stubAbove : [{ width }, active && styles.stubOut],
        { backgroundColor: back, borderColor: active ? paper.on : back },
      ]}
    >
      <Text style={[styles.name, type.title, { color: front }, width !== undefined && { fontSize: rem(nameSize(player.name, width - 20, 17, 0.44)) }]}>{player.name}</Text>
      <SeatMark seat={index} color={front} />
      <View style={[styles.count, close && [styles.close, { backgroundColor: front }]]}>
        <Text style={[styles.countText, type.strong, { color: close ? back : front }]}>
          {healthy}/{MODULES_TO_WIN}
        </Text>
      </View>
    </View>
  );
}

/** Where the stub will come off. */
function Perforation() {
  return (
    <View style={styles.perforation}>
      {/* Out of the flow: the parts set the height. */}
      <Svg style={styles.dots} width={3} height="100%" aria-hidden>
        <Line
          x1={1.5}
          y1={2}
          x2={1.5}
          y2="100%"
          stroke={usePalette().background}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="0.1 6"
        />
      </Svg>
    </View>
  );
}

/** How tall the stamp is. */
const STAMP = 44;

/** How much of the stamp is over the order: only what is free below the parts, which is next to nothing on a short one. */
const overlapOf = (height: number) => Math.max(0, Math.min(12, (height - STAMP) * 0.2));

/** Falls on the lower edge, so that it does not cover the parts. */
function Stamp({ overlap, still }: { overlap: number; still: boolean }) {
  // It hangs over the order, and falls once, without bouncing.
  const progress = useOnce(STAMPED, 0, Easing.linear);
  const falls = !still && {
    opacity: progress.interpolate({ inputRange: [0, 0.35, 0.5], outputRange: [0, 0, 1], extrapolate: 'clamp' }),
  };
  const scale = still ? 1 : progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1.5, 1.5, 1], easing: Easing.in(Easing.quad) });
  return (
    <Animated.View
      {...keepColors}
      aria-hidden
      style={[styles.stamp, { bottom: overlap - STAMP }, falls, { transform: [{ rotate: '-4deg' }, { scale }] }]}
    >
      <View style={styles.stampEdge}>
        <Text style={[styles.stampText, useType().title]}>ENTREGADO</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  order: { marginRight: EDGE },
  beside: { flexDirection: 'row' },
  inset: { marginLeft: EDGE },
  stub: { justifyContent: 'center', paddingLeft: 7, paddingRight: 2, borderWidth: 2 },
  stubOut: { paddingLeft: 12 },
  stubAbove: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 7,
    borderBottomWidth: 2,
  },
  name: { fontSize: rem(17), lineHeight: rem(19) },
  count: { alignSelf: 'flex-start' },
  close: { paddingHorizontal: 5 },
  countText: { fontSize: rem(14), lineHeight: rem(17), fontVariant: ['tabular-nums'] },
  torn: { width: TORN, height: 4 },
  perforation: { width: 3, marginLeft: -1.5, marginRight: -1.5, zIndex: 1 },
  cells: { flex: 1 },
  dots: { position: 'absolute', top: 0, left: 0 },
  places: { flexDirection: 'row' },
  slot: { flex: 1, borderLeftWidth: 1.5, borderColor: INK },
  front: { zIndex: 1 },
  stamp: { position: 'absolute', right: 12, padding: 3, backgroundColor: PINK, zIndex: 2 },
  stampEdge: { borderWidth: 3, borderColor: INK, paddingHorizontal: 10 },
  // Not in rem: the table keeps room for just this much.
  stampText: { color: INK, fontSize: 28, lineHeight: 32, letterSpacing: 1 },
});
