import { useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { healthyCount, MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Module, Player } from '../../engine/types.ts';
import { HUMAN } from '../../game/turn.ts';
import { shake } from '../curves.ts';
import { along, rocking, useSway, type Clock } from '../feel.ts';
import { useRole } from '../cast.ts';
import { usePulse } from '../motion.ts';
import { SeatMark } from '../SeatMark.tsx';
import { EmptySlot, ModuleSlot, playerTarget } from '../slots.tsx';
import type { Picking } from '../table.ts';
import { keepColors, rem, useTextScale, useType } from '../theme.ts';
import { INK, PAPER } from './colors.ts';
import { GreatRoof, jumpOf } from './Finale.tsx';
import { useGround } from './ground.ts';
import { House, Plot, stoneIn } from './House.tsx';
import { ABOVE, houseIn, STONE, type Layout } from './layout.ts';
import { MovingHouse, type Scene } from './MovingHouse.tsx';
import { TALL } from './sizes.ts';
import { Stone } from './Stone.tsx';
import { blowOn } from './timing.ts';

type Props = {
  player: Player;
  index: number;
  /** Its strip turns to paper. */
  active: boolean;
  picking: Picking;
  layout: Layout;
  changed: readonly number[];
  broken: readonly number[];
  /** What is happening, unless motion is reduced. */
  scene: Scene | null;
  /** Modules a stone is about to fall on. */
  threatened: readonly number[];
  /** Plants a rival took or squashed since the person last played. */
  lost: number;
  /** What its owner has just said. */
  says: string;
  /** It has won: the clock of the end, or null if it is already over. */
  won: { clock: Clock | null } | null;
  reducedMotion: boolean;
};

/** A row of greenhouses on the soil, and whose they are. */
export function Lot({ player, index, active, picking, layout, changed, broken, scene, threatened, lost, says, won, reducedMotion }: Props) {
  const { outline, lit } = useGround();
  const { system } = player;
  const mine = index === HUMAN;
  const places = Math.max(MODULES_TO_WIN, system.length);
  const row = mine ? layout.ownLot : layout.lot;
  const tallest = mine ? layout.own : layout.rival;
  const width = houseIn(row, tallest, system.length);
  const options = [...picking.options];
  const offered = picking.options.has(playerTarget(index));
  // A card may be for whole lots: the ones it cannot take go dim too.
  const off = options.some((option) => option.startsWith('player:')) && !offered;
  const choosing = off || options.some((option) => option.startsWith('module:'));
  // On the slope of the roof, or in the corner if there are two.
  const corner = ({ status }: Module) =>
    status === 'protected' ? 0 : (tallest - width) * TALL + ABOVE + Math.max(0, width * 0.5 - 14);
  const trembling = useSway(threatened.length > 0 && !reducedMotion && system.some(({ id }) => threatened.includes(id)), 130);
  const blow = scene && blowOn(scene.record, index, scene.leaving);
  const quake = scene && blow !== null && { transform: [{ translateX: along(scene.clock, [[0, 0], ...shake(blow, 260, mine ? 4 : 2)]) }] };
  // What is said goes next to the name, or else over the plots with nothing. It never covers a plant.
  const [line, setLine] = useState<Line>({ text: '', width: 0, fits: false });
  // Not drawn anywhere until it has been measured.
  const measured = says !== '' && line.text === says;
  const textScale = useTextScale();
  const free = ((places - system.length) * row) / places - BUBBLE - 6;
  const lines = Math.min(3, Math.floor((tallest * TALL + ABOVE - 4) / (16 * textScale)));
  // Words do not fill every line to its end. If it does not fit there either, it is not said.
  const roomy = free >= 80 * textScale && (line.width - BUBBLE) * 1.25 <= free * lines;
  const houseOf = (module: Module) => {
    const chipped = broken.includes(module.id);
    const effect = scene?.record.effects.find(({ module: id, type }) => id === module.id && (type === 'move' || (type === 'destroy') === scene.leaving));
    if (scene && effect) return <MovingHouse key={`${scene.leaving}`} {...{ module, effect, scene, chipped, width }} />;
    const house = <House color={module.color} status={module.status} malware={stoneIn(module)} chipped={chipped} width={width} />;
    if (threatened.includes(module.id)) return <Animated.View style={[styles.onSoil, { transform: [{ rotate: rocking(trembling, 2) }] }]}>{house}</Animated.View>;
    const order = healthy.indexOf(module);
    return won?.clock && order >= 0 ? <Animated.View style={jumpOf(won.clock, order)}>{house}</Animated.View> : house;
  };
  const healthy = system.filter(({ status }) => status !== 'infected').slice(0, MODULES_TO_WIN);
  return (
    <View>
      {offered && <View style={[styles.mark, { borderColor: outline, backgroundColor: lit }]} />}
      <Animated.View style={[styles.houses, { maxWidth: row, height: tallest * TALL + ABOVE }, quake]}>
        {system.map((module) => (
          <ModuleSlot
            key={module.id}
            module={module}
            owner={mine ? 'ti' : player.name}
            picking={picking}
            changed={changed.includes(module.id)}
            broken={broken.includes(module.id)}
            style={styles.place}
          >
            {({ available, picked, dimmed }) => (
              <>
                {(available || picked) && (
                  <View style={[styles.mark, { borderColor: outline, backgroundColor: picked ? PAPER : lit }]} />
                )}
                <View {...keepColors} style={(dimmed || off) && styles.dim}>
                  {houseOf(module)}
                </View>
                {picked ? <Badge text="✓" top={corner(module)} /> : !won && changed.includes(module.id) && <Badge text="!" top={corner(module)} />}
              </>
            )}
          </ModuleSlot>
        ))}
        {Array.from({ length: places - system.length }, (_, i) => (
          <EmptySlot key={`empty-${i}`} seat={i === 0 ? index : null} style={[styles.place, choosing && styles.dim]}>
            <Plot width={width} remains={i < lost} />
          </EmptySlot>
        ))}
        {won && <GreatRoof clock={won.clock} house={width} />}
        {measured && !line.fits && roomy && (
          <View aria-hidden style={[styles.over, { left: `${(system.length / places) * 100}%` }]}>
            <Bubble key={says} text={says} lines={lines} reducedMotion={reducedMotion} />
          </View>
        )}
      </Animated.View>
      <Strip says={says} fits={measured && line.fits} onMeasure={setLine} thinking={active && !mine && !scene} reducedMotion={reducedMotion} player={player} index={index} active={active} height={layout.strip} width={Math.max(row, layout.label)} />
    </View>
  );
}

/** In a corner, so that it covers neither the plant nor the stone. */
function Badge({ text, top }: { text: string; top: number }) {
  return (
    <View {...keepColors} aria-hidden style={[styles.badge, { top }]}>
      <Text style={styles.badgeText}>{text}</Text>
    </View>
  );
}

/** What is said, how wide it is in one line, and whether that fits next to the name. */
type Line = { readonly text: string; readonly width: number; readonly fits: boolean };

/** Its sides and its border, in px. */
const BUBBLE = 18;

/** What a stone says. It is not read aloud: nothing in it is needed to play. */
function Bubble({ text, lines, reducedMotion }: { text: string; lines: number; reducedMotion: boolean }) {
  const type = useType();
  const scale = usePulse(text, reducedMotion);
  return (
    <Animated.View {...keepColors} style={[styles.bubble, { transform: [{ scale }] }]}>
      <Text numberOfLines={lines} style={[styles.said, type.medium]}>
        {text}
      </Text>
    </Animated.View>
  );
}

type StripProps = {
  player: Player;
  index: number;
  active: boolean;
  height: number;
  /** Of the houses above. */
  width: number;
  says: string;
  fits: boolean;
  onMeasure: (line: Line) => void;
  /** It is about to play. */
  thinking: boolean;
  reducedMotion: boolean;
};

function Strip({ player, index, active, height, width, says, fits, onMeasure, thinking, reducedMotion }: StripProps) {
  const { stone } = useRole(index);
  const sway = useSway(thinking && !reducedMotion, 620);
  const [room, setRoom] = useState(0);
  const type = useType();
  const { soil, outline } = useGround();
  const [back, front] = active ? [PAPER, INK] : [soil.background, PAPER];
  const healthy = Math.min(healthyCount(player.system), MODULES_TO_WIN);
  // Turns inside out when one plant away from winning.
  const pulse = usePulse(`${healthy}`, reducedMotion);
  const close = healthy >= MODULES_TO_WIN - 1;
  return (
    <View {...keepColors} style={[styles.strip, { minHeight: height, backgroundColor: back, borderColor: active ? outline : back }]}>
      <View style={[styles.whose, { maxWidth: width }]}>
      <Animated.View style={{ transform: [{ rotate: rocking(sway, 13) }] }}>
        <Stone seat={stone} size={Math.min(STONE, height - 2)} />
      </Animated.View>
      <Text numberOfLines={1} style={[styles.name, type.title, { color: front, fontSize: rem(player.name.length > 9 ? 13 : 16) }]}>
        {player.name}
      </Text>
      <SeatMark seat={index} color={front} />
      <View aria-hidden style={styles.room} onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
        {says !== '' && (
          <>
            {/* As wide as it wants, to know if there is room for it. */}
            <View key={says} style={styles.measure}>
              <View onLayout={(event) => onMeasure({ text: says, width: event.nativeEvent.layout.width, fits: event.nativeEvent.layout.width <= room })} style={styles.bubble}>
                <Text numberOfLines={1} style={[styles.said, type.medium]}>
                  {says}
                </Text>
              </View>
            </View>
            {fits && <Bubble key={says} text={says} lines={1} reducedMotion={reducedMotion} />}
          </>
        )}
      </View>
      <Animated.View style={[styles.count, close && { backgroundColor: front }, { transform: [{ scale: pulse }] }]}>
        <Text style={[styles.countText, type.title, { color: close ? back : front }]}>
          {healthy}/{MODULES_TO_WIN}
        </Text>
      </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  houses: { flexDirection: 'row', alignSelf: 'center', width: '100%' },
  place: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  dim: { opacity: 0.5 },
  onSoil: { transformOrigin: '50% 100%' },
  over: { position: 'absolute', top: 0, bottom: 0, right: 0, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3, pointerEvents: 'none' },
  room: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, alignItems: 'flex-start', justifyContent: 'center', pointerEvents: 'none' },
  measure: { position: 'absolute', left: 0, width: 2000, flexDirection: 'row', opacity: 0 },
  bubble: { paddingHorizontal: 7, borderWidth: 2, borderRadius: 9, borderColor: INK, backgroundColor: PAPER },
  said: { color: INK, fontSize: rem(13), lineHeight: rem(16) },
  mark: { position: 'absolute', top: 0, bottom: 0, left: 1, right: 1, borderWidth: 3, borderRadius: 4 },
  badge: {
    position: 'absolute',
    right: 1,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 10,
    borderColor: PAPER,
    backgroundColor: INK,
  },
  badgeText: { color: PAPER, fontSize: 12, lineHeight: 15, fontWeight: '800' },
  strip: { justifyContent: 'center', borderTopWidth: 2 },
  whose: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 5, width: '100%', paddingHorizontal: 6 },
  name: { flexShrink: 1, fontSize: rem(16), lineHeight: rem(20) },
  count: { paddingHorizontal: 5, borderRadius: 3 },
  countText: { fontSize: rem(16), lineHeight: rem(20), fontVariant: ['tabular-nums'] },
});
