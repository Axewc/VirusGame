import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { HAND_SIZE } from '../../engine/game.ts';
import { healthyCount, MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Player } from '../../engine/types.ts';
import { HUMAN, sentence } from '../../game/turn.ts';
import { hush } from '../../sound/player';
import { Live } from '../Live.tsx';
import { useToggle } from '../motion.ts';
import { Scroller } from '../Scroller.tsx';
import { nameSize, SeatMark } from '../SeatMark.tsx';
import { useSkin } from '../skin.ts';
import { CardSlot, playerTarget, SeatSlot } from '../slots.tsx';
import type { HandCard, Picking, TableProps } from '../table.ts';
import { rem, usePalette, useTextScale, useType } from '../theme.ts';
import type { Motion } from '../timing.ts';
import { Band } from './Band.tsx';
import { CardPlate, CardRow } from './CardFace.tsx';
import { PLATE } from './colors.ts';
import { Frame } from './Frame.tsx';
import { layoutOf, NAME_WIDTH, SEAT_MARGIN, type Layout } from './layout.ts';
import { promptOf } from './prompt.ts';
import { CARD_OUT } from './timing.ts';
import { Train } from './Train.tsx';
import { WinningLine } from './WinningLine.tsx';

/** Painted bands on a wall, a pit with a train in between, and the hand below. */
export function Table(props: TableProps) {
  const { players, notes, current, winner, step, shortfall, picking, hand, canPlay, reducedMotion, onCard, restRef, buttons } = props;
  const palette = usePalette();
  const skin = useSkin();
  const type = useType();
  const textScale = useTextScale();
  const window = useWindowDimensions();
  // The room there really is, without notches or the header.
  const [room, setRoom] = useState({ width: window.width, height: window.height - 44 });
  const layout = layoutOf({ ...room, rivals: players.length - 1, textScale });
  const over = winner !== null;
  // The last train is in its place: it got there, or a tap took it. Not the second tap of a double one.
  const [arrived, setArrived] = useState(false);
  const endedAt = useRef(0);
  useEffect(() => {
    if (over) endedAt.current = Date.now();
  }, [over]);
  const hurry = () => {
    if (Date.now() - endedAt.current <= 400) return;
    setArrived(true);
    hush();
  };
  // Missing cards leave their room, so that nothing jumps when a hand is emptied.
  const [fullHand, setFullHand] = useState({ width: 0, height: 0 });

  // Everybody's last play, under the train. Closes by itself as soon as the turn goes on.
  const [historyOpen, setHistoryOpen] = useState(false);
  if (historyOpen && step !== 'idle') setHistoryOpen(false);
  const plays = players.map((_, i) => sentence(i, props, notes)).filter(Boolean);

  const scroll = useRef<ScrollViewInstance>(null);
  const seats = useRef<{ y: number; height: number }[]>([]);
  const view = useRef({ y: 0, height: 0 });
  // Bring into view whoever is playing, or the first thing that can be chosen.
  const { options } = picking;
  const { record, phase, changed } = props;
  const motion = useMemo(
    () => (record && !reducedMotion ? { record, phase } : null),
    [record, phase, reducedMotion],
  );
  const affected = record?.effects.at(-1);
  const busySeat = !affected ? current : phase === 'showing' || phase === 'leaving' ? affected.from : affected.to;
  const seat =
    options.size > 0
      ? players.findIndex(
          (player, i) => options.has(playerTarget(i)) || player.system.some((m) => options.has(`module:${m.id}`)),
        )
      : (winner ?? busySeat);
  // Where everything scrolls, the train comes along with the hand it speaks about.
  // While a play is shown its sign stays in sight, below what scrolls.
  const trainFixed = layout.page && !layout.split && record !== null;
  const trainTop = useRef<number | undefined>(undefined);
  const toTrain = layout.page && !layout.split && canPlay && options.size === 0;
  useEffect(() => {
    // On its side, the train and you are at the top of your half.
    const place = seats.current[seat];
    const top = toTrain ? trainTop.current : layout.split && (over || seat === HUMAN) ? 0 : place?.y;
    if (top === undefined) return;
    const { y, height } = view.current;
    const inSight = !toTrain && !layout.page && place && place.y >= y && place.y + place.height <= y + height;
    if (inSight) return;
    // A play starts to move at once: the table has to be there already.
    scroll.current?.scrollTo({ y: Math.max(0, top - 8), animated: !reducedMotion && !record });
  }, [seat, step, over, toTrain, layout.split, layout.page, record, reducedMotion]);

  const words = promptOf(props, skin);
  // The train that comes to your line brings the end of the story.
  const prompt = winner === HUMAN ? { ...words, detail: skin.epilogue } : words;
  // The longest word of the result has to fit, however large the text.
  const side = layout.split ? room.width / 2 : Math.min(room.width, 500);
  // As tall as it can be before the pictograms touch.
  const endHeight = Math.round(Math.max(72, Math.min(layout.own * 1.25, side * 0.34)));
  const endSize = Math.min(30, (side - 32) / 8.6 / textScale);
  const seatOf = (player: Player, index: number) => (
    <Seat
      key={player.name}
      player={player}
      index={index}
      active={index === HUMAN ? canPlay : current === index && !over}
      picking={picking}
      layout={layout}
      motion={motion}
      changed={changed}
      ending={index === winner ? { sign: prompt, height: endHeight, arrived: reducedMotion || arrived, onArrive: () => setArrived(true) } : null}
      onPlace={(place) => {
        seats.current[index] = place;
        // The line that won has just grown, and may not fit any more.
        const { y, height } = view.current;
        if (index === winner && !layout.split && (place.y < y || place.y + place.height > y + height)) {
          scroll.current?.scrollTo({ y: Math.max(0, place.y - 8), animated: false });
        }
      }}
    />
  );

  const rivals = players.slice(1).map((player, i) => seatOf(player, i + 1));
  // On its side there is no room to go down to the line that won: it comes up.
  if (layout.split && winner) rivals.unshift(...rivals.splice(winner - 1, 1));
  // At the end there is no train in the pit: it is at the line that won.
  const train = !over && (
    <Train
      {...prompt}
      compact={layout.compact}
      lines={layout.trainLines}
      blackout={motion?.phase === 'arriving' && motion.record.action === 'forceDiscard'}
      expanded={historyOpen}
      onToggle={step === 'idle' && plays.length > 0 ? () => setHistoryOpen(!historyOpen) : undefined}
    >
      {historyOpen && (
        <View style={styles.history}>
          {plays.map((play) => (
            <Text key={play} style={[styles.play, type.regular]}>
              {play}
            </Text>
          ))}
        </View>
      )}
    </Train>
  );

  const dock = over ? (
    <View ref={restRef} tabIndex={-1} style={[styles.end, !layout.split && room.width >= 700 && styles.endWide]}>
      <View style={styles.result}>
        <Text role="heading" aria-level={2} style={[type.title, { color: palette.text, fontSize: rem(endSize), lineHeight: rem(endSize * 1.15) }]}>
          {winner === HUMAN ? skin.won : `Ganó ${players[winner]!.name}`}
        </Text>
        {shortfall !== '' && <Text style={[styles.missing, type.strong, { color: palette.text }]}>{shortfall}</Text>}
      </View>
      {buttons}
    </View>
  ) : (
    <View style={styles.dock}>
      <View
        ref={restRef}
        tabIndex={-1}
        role="group"
        aria-label="Tu mano"
        onLayout={(event) => {
          if (hand.length === HAND_SIZE) setFullHand({ width: room.width, height: event.nativeEvent.layout.height });
        }}
        style={[
          layout.hand.rows ? styles.rows : styles.cards,
          hand.length < HAND_SIZE && fullHand.width === room.width && { minHeight: fullHand.height },
        ]}
      >
        {hand.map((item) => (
          <HandItem
            key={item.card.id}
            item={item}
            layout={layout.hand}
            drag={layout.split ? 'sideways' : layout.page ? 'none' : 'any'}
            // Cards with nowhere to go sit lower. They can still be tapped, and discarded.
            faded={!item.playable}
            leaving={motion?.phase === 'leaving' && motion.record.cards.some((card) => card.id === item.card.id)}
            reducedMotion={reducedMotion}
            onPress={() => onCard(item.card)}
          />
        ))}
      </View>
      <View style={styles.actions}>
        {step === 'idle' && <Text style={[styles.message, type.strong, { color: palette.text }]}>Elige una carta</Text>}
        {buttons}
      </View>
    </View>
  );

  const measure = (event: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = event.nativeEvent.layout;
    setRoom((old) => (old.width === width && old.height === height ? old : { width, height }));
  };

  // The end stays in place, so that its buttons are never below what scrolls, if that leaves room for the line that won.
  const endDock = 64 + textScale * (2.3 * endSize + 23) + Math.max(50, 20 + 23 * textScale) * (textScale < 1.3 ? 1 : 2);
  const endFits = endDock + 31 * textScale + endHeight <= room.height;
  const dockScrolls = layout.page && (!over || layout.split || !endFits);
  return (
    <View
      style={styles.room}
      onLayout={measure}
      onStartShouldSetResponder={() => over && !arrived}
      onResponderRelease={hurry}
    >
      {/* What the train says, read aloud from a place that never goes away. */}
      <Live text={!canPlay ? '' : step === 'idle' ? prompt.title : `${prompt.title}. ${prompt.detail}`} />
      <Scroller
        ref={scroll}
        role="region"
        aria-label="Mesa"
        tabIndex={0}
        style={styles.room}
        onLayout={(event) => {
          view.current.height = event.nativeEvent.layout.height;
        }}
        scrollEventThrottle={32}
        onScroll={(event) => {
          view.current.y = event.nativeEvent.contentOffset.y;
        }}
      >
        {layout.split ? (
          <View style={styles.split}>
            <View style={[styles.half, styles.rivals]}>{rivals}</View>
            <View style={styles.half}>
              {train}
              {seatOf(players[HUMAN]!, HUMAN)}
              {dock}
            </View>
          </View>
        ) : (
          <>
            <View style={styles.rivals}>{rivals}</View>
            {!layout.trainByHand && !trainFixed && train}
            {seatOf(players[HUMAN]!, HUMAN)}
          </>
        )}
        {dockScrolls && !layout.split && (
          <View
            onLayout={(event) => {
              trainTop.current = event.nativeEvent.layout.y;
            }}
          >
            {layout.trainByHand && !trainFixed && train}
            {dock}
          </View>
        )}
      </Scroller>
      {((!layout.page && layout.trainByHand) || trainFixed) && train}
      {!dockScrolls && dock}
    </View>
  );
}

type SeatProps = {
  player: Player;
  index: number;
  active: boolean;
  picking: Picking;
  layout: Layout;
  motion: Motion | null;
  changed: readonly number[];
  /** Only for whoever won. */
  ending: { sign: { title: string; detail: string }; height: number; arrived: boolean; onArrive: () => void } | null;
  onPlace: (place: { y: number; height: number }) => void;
};

function Seat({ player, index, active, picking, layout, motion, changed, ending, onPlace }: SeatProps) {
  const palette = usePalette();
  const type = useType();
  const mine = index === HUMAN;
  const compact = layout.compact && !ending;
  // Rivals have names that fit. People may not.
  const long = compact && nameSize(player.name, NAME_WIDTH - NAME_LEFT, 14, 0.7) < 14;
  return (
    <SeatSlot
      player={player}
      index={index}
      active={active}
      picking={picking}
      onLayout={(event) => onPlace(event.nativeEvent.layout)}
      style={[styles.seat, compact && styles.seatBeside]}
    >
      <View style={compact ? styles.nameBeside : styles.nameAbove}>
        <Text
          style={[
            compact ? styles.nameSmall : styles.name,
            long ? [type.strong, { fontSize: rem(nameSize(player.name, NAME_WIDTH - NAME_LEFT, 14, 0.58)) }] : type.title,
            { color: palette.text },
          ]}
        >
          {player.name}
        </Text>
        <View style={styles.state}>
          <SeatMark seat={index} color={palette.text} />
          <Count healthy={healthyCount(player.system)} />
        </View>
      </View>
      <View style={compact && styles.room}>
        {ending ? (
          <WinningLine
            {...ending}
            system={player.system}
            owner={mine ? 'ti' : player.name}
            picking={picking}
          />
        ) : (
          <Band
            system={player.system}
            seat={index}
            owner={mine ? 'ti' : player.name}
            height={mine ? layout.own : layout.rival}
            picking={picking}
            motion={motion}
            changed={changed}
          />
        )}
      </View>
      {picking.options.has(playerTarget(index)) && <Frame left={0} right={0} top={1} bottom={0} />}
    </SeatSlot>
  );
}

/** Turns inside out when one module away from winning. */
function Count({ healthy }: { healthy: number }) {
  const palette = usePalette();
  const type = useType();
  const close = healthy === MODULES_TO_WIN - 1;
  return (
    <View style={[styles.count, close && [styles.close, { backgroundColor: palette.text, borderColor: palette.text }]]}>
      <Text style={[styles.countText, type.strong, { color: close ? palette.background : palette.text }]}>
        {Math.min(healthy, MODULES_TO_WIN)}/{MODULES_TO_WIN}
      </Text>
    </View>
  );
}

type HandItemProps = {
  item: HandCard;
  layout: Layout['hand'];
  drag: 'any' | 'sideways' | 'none';
  faded: boolean;
  /** It is being played or discarded. */
  leaving: boolean;
  reducedMotion: boolean;
  onPress: () => void;
};

function HandItem({ item, layout, drag, faded, leaving, reducedMotion, onPress }: HandItemProps) {
  const { card, selected } = item;
  const low = useToggle(faded, reducedMotion);
  const out = useToggle(leaving, reducedMotion, CARD_OUT);
  const opacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const lift = out.interpolate({ inputRange: [0, 1], outputRange: [0, -36] });
  const drop = low.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });
  if (layout.rows) {
    return (
      <CardSlot item={item} drag={drag} onPress={onPress} style={selected && styles.front}>
        <Animated.View style={{ opacity, transform: [{ translateY: lift }] }}>
          <CardRow card={card} selected={selected} faded={faded} />
        </Animated.View>
      </CardSlot>
    );
  }
  return (
    <CardSlot item={item} drag={drag} onPress={onPress} style={selected && styles.front}>
      <Animated.View style={{ opacity, transform: [{ translateY: Animated.add(drop, lift) }] }}>
        <CardPlate card={card} selected={selected} faded={faded} width={layout.width} picture={layout.picture} />
      </Animated.View>
    </CardSlot>
  );
}

const NAME_LEFT = 12;

const styles = StyleSheet.create({
  room: { flex: 1 },
  split: { flexDirection: 'row' },
  half: { flex: 1 },
  rivals: { paddingBottom: SEAT_MARGIN },
  // Frames stick out of the bands: seats leave them room.
  seat: { paddingVertical: SEAT_MARGIN },
  seatBeside: { flexDirection: 'row', alignItems: 'center' },
  nameAbove: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 5,
  },
  nameBeside: { width: NAME_WIDTH, paddingLeft: NAME_LEFT, alignItems: 'flex-start' },
  state: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  name: { fontSize: rem(17), lineHeight: rem(22) },
  nameSmall: { maxWidth: '100%', fontSize: rem(14), lineHeight: rem(18) },
  count: { borderRadius: 2, paddingHorizontal: 5, marginHorizontal: -5 },
  // The border stays where high contrast modes take the background away.
  close: { borderWidth: 1, paddingHorizontal: 4 },
  countText: { fontSize: rem(14), lineHeight: rem(19), fontVariant: ['tabular-nums'] },
  history: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, gap: 6 },
  play: { color: PLATE, fontSize: rem(15), lineHeight: rem(20) },
  dock: { width: '100%', maxWidth: 500, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 10 },
  cards: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 8 },
  rows: { gap: 6 },
  front: { zIndex: 1 },
  actions: { minHeight: 74, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  message: { fontSize: rem(16), lineHeight: rem(22), textAlign: 'center' },
  end: { width: '100%', maxWidth: 500, alignSelf: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 20, alignItems: 'flex-start' },
  // Beside each other, they leave the lines the room they need.
  endWide: { maxWidth: 700, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  result: { gap: 12, flexShrink: 1 },
  missing: { fontSize: rem(17), lineHeight: rem(23) },
});
