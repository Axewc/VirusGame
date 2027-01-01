import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { HAND_SIZE } from '../../engine/game.ts';
import type { Player } from '../../engine/types.ts';
import { HUMAN, sentence } from '../../game/turn.ts';
import { Live } from '../Live.tsx';
import { useToggle } from '../motion.ts';
import { Scroller } from '../Scroller.tsx';
import { useSkin } from '../skin.ts';
import { CardSlot, playerTarget, SeatSlot } from '../slots.tsx';
import type { HandCard, TableProps } from '../table.ts';
import { rem, usePalette, useTextScale, useType } from '../theme.ts';
import { CardPlate, CardRow } from './CardFace.tsx';
import { usePaper } from './colors.ts';
import { ACTIONS, CARD_GAP, HAND_BOTTOM, HAND_TOP, layoutOf, type Layout } from './layout.ts';
import { Order } from './Order.tsx';
import { promptOf } from './prompt.ts';
import { Sign } from './Sign.tsx';
import { CARD_OUT } from './timing.ts';

/** Paper orders on a cutting mat, and a counter with the sign and your hand. */
export function Table(props: TableProps) {
  const { players, notes, current, winner, step, shortfall, picking, hand, canPlay, reducedMotion, onCard, restRef, buttons } = props;
  const { record, phase, changed, broken } = props;
  const motion = useMemo(() => (record && !reducedMotion ? { record, phase } : null), [record, phase, reducedMotion]);
  const palette = usePalette();
  const paper = usePaper();
  const skin = useSkin();
  const type = useType();
  const textScale = useTextScale();
  const window = useWindowDimensions();
  // The room there really is, without notches or the header.
  const [room, setRoom] = useState({ width: window.width, height: window.height - 44 });
  const layout = layoutOf({ ...room, rivals: players.length - 1, textScale });
  const { split, page } = layout;
  const over = winner !== null;
  // Missing cards leave their room, so that nothing jumps when a hand is emptied.
  const [fullHand, setFullHand] = useState({ width: 0, height: 0 });

  // Closes by itself as soon as the turn goes on.
  const [historyOpen, setHistoryOpen] = useState(false);
  if (historyOpen && step !== 'idle') setHistoryOpen(false);
  const plays = players.map((_, i) => sentence(i, props, notes)).filter(Boolean);

  const scroll = useRef<ScrollViewInstance>(null);
  const seats = useRef<{ y: number; height: number }[]>([]);
  const view = useRef({ y: 0, height: 0 });
  const dockTop = useRef(0);
  // Bring into view whoever is playing, or the first thing that can be chosen.
  const { options } = picking;
  const affected = record?.effects.at(-1);
  const seat =
    options.size > 0
      ? players.findIndex(
          (player, i) => options.has(playerTarget(i)) || player.system.some((m) => options.has(`module:${m.id}`)),
        )
      : (winner ?? (!affected ? current : phase === 'showing' || phase === 'leaving' ? affected.from : affected.to));
  // Where the hand scrolls too, the sign stays in sight while it says what to choose or what happened.
  const signFixed = !over && layout.loose && (options.size > 0 || record !== null);
  const toDock = page && !split && canPlay && options.size === 0;
  useEffect(() => {
    const place = seats.current[seat];
    // On its side, you are at the top of your half, and the order that won has just gone up.
    const atTop = split && (over || seat === HUMAN);
    const top = toDock ? dockTop.current : atTop ? 0 : place?.y;
    if (top === undefined) return;
    const { y, height } = view.current;
    // A sign that has just been fixed takes room that is not measured yet.
    if (!toDock && !signFixed && !(split && over) && place && place.y >= y && place.y + place.height <= y + height) return;
    scroll.current?.scrollTo({ y: Math.max(0, top - 8), animated: !reducedMotion && !record });
  }, [seat, step, over, toDock, signFixed, split, record, reducedMotion]);

  // Where the counter scrolls, the plays push the sign down: the table goes along, so that it stays under the finger.
  const playsHeight = useRef(0);
  const onPlaysHeight = (height: number) => {
    if (page) scroll.current?.scrollTo({ y: view.current.y + height - playsHeight.current, animated: false });
    playsHeight.current = height;
  };
  useEffect(() => {
    if (historyOpen || playsHeight.current === 0) return;
    if (page && step === 'idle') {
      scroll.current?.scrollTo({ y: Math.max(0, view.current.y - playsHeight.current), animated: false });
    }
    playsHeight.current = 0;
  }, [historyOpen, page, step]);

  const seatOf = (player: Player, index: number) => {
    const active = over ? index === winner : index === HUMAN ? canPlay : current === index;
    return (
      <SeatSlot
        key={player.name}
        player={player}
        index={index}
        active={active && !over}
        picking={picking}
        onLayout={(event) => {
          const place = event.nativeEvent.layout;
          seats.current[index] = place;
          // The stamp takes room, and the order may not fit any more.
          const { y, height } = view.current;
          if (index === winner && !split && (place.y < y || place.y + place.height > y + height)) {
            scroll.current?.scrollTo({ y: Math.max(0, place.y - 8), animated: false });
          }
        }}
        style={[styles.seat, { maxWidth: layout.orderWidth, paddingVertical: layout.margin }]}
      >
        <Order
          player={player}
          index={index}
          active={active}
          picking={picking}
          layout={layout}
          changed={changed}
          broken={broken}
          motion={motion}
          won={index === winner}
          reducedMotion={reducedMotion}
        />
      </SeatSlot>
    );
  };
  const rivals = players.slice(1).map((player, i) => seatOf(player, i + 1));
  // On its side there is no room to go down to the order that won: it comes up.
  if (split && winner) rivals.unshift(...rivals.splice(winner - 1, 1));
  const mine = seatOf(players[HUMAN]!, HUMAN);

  const prompt = promptOf(props, skin);
  const sign = over ? (
    <Sign
      heading
      tag="Entrega"
      name={players[winner]!.name}
      title={winner === HUMAN ? skin.won : skin.rivalWon.join(players[winner]!.name)}
      detail={winner === HUMAN ? skin.epilogue : shortfall || prompt.detail}
      // On its side with large text, one more line would push the order that won out of sight.
      note={split && layout.above ? '' : shortfall && prompt.detail}
      lines={2}
    />
  ) : (
    <Sign
      {...prompt}
      tag="Turno"
      name={players[current]!.name}
      closed={record?.action === 'forceDiscard' && phase !== 'leaving' && phase !== 'showing' && (reducedMotion ? 'still' : 'turning')}
      lines={layout.signLines}
      plays={historyOpen ? plays : undefined}
      room={layout.history}
      onPlaysHeight={onPlaysHeight}
      onToggle={step === 'idle' && plays.length > 0 ? () => setHistoryOpen(!historyOpen) : undefined}
    />
  );
  const counter = [styles.counter, { backgroundColor: palette.surface, borderColor: paper.on }];

  const dock = over ? (
    <View ref={restRef} tabIndex={-1} style={counter}>
      <View style={styles.inner}>
        {sign}
        <View style={styles.end}>{buttons}</View>
      </View>
    </View>
  ) : (
    <View style={counter}>
      <View style={styles.inner}>
        {!signFixed && sign}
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
              drag={split ? 'sideways' : page ? 'none' : 'any'}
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
    </View>
  );

  return (
    <View
      style={styles.room}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setRoom((old) => (old.width === width && old.height === height ? old : { width, height }));
      }}
    >
      {/* What the sign says, read aloud from a place that never goes away. */}
      <Live text={!canPlay ? '' : step === 'idle' ? prompt.title : `${prompt.title}. ${prompt.detail}`} />
      <Scroller
        ref={scroll}
        role="region"
        aria-label="Mesa"
        tabIndex={0}
        style={styles.room}
        contentContainerStyle={styles.fill}
        onLayout={(event) => {
          view.current.height = event.nativeEvent.layout.height;
        }}
        scrollEventThrottle={32}
        onScroll={(event) => {
          view.current.y = event.nativeEvent.contentOffset.y;
        }}
      >
        {split ? (
          <View style={styles.split}>
            <View style={[styles.half, styles.spread]}>{rivals}</View>
            <View style={[styles.half, !over && styles.apart]}>
              {mine}
              {dock}
            </View>
          </View>
        ) : (
          <>
            <View style={styles.spread}>
              {rivals}
              {mine}
            </View>
            {page && (
              <View
                onLayout={(event) => {
                  dockTop.current = event.nativeEvent.layout.y;
                }}
              >
                {dock}
              </View>
            )}
          </>
        )}
      </Scroller>
      {signFixed && (
        <View style={counter}>
          <View style={styles.inner}>{sign}</View>
        </View>
      )}
      {!page && dock}
    </View>
  );
}

type HandItemProps = {
  item: HandCard;
  layout: Layout['hand'];
  drag: 'any' | 'sideways' | 'none';
  /** It is being played or discarded. */
  leaving: boolean;
  reducedMotion: boolean;
  onPress: () => void;
};

function HandItem({ item, layout, drag, leaving, reducedMotion, onPress }: HandItemProps) {
  const { card, selected, playable } = item;
  // Cards with nowhere to go sit lower. They can still be tapped, and discarded.
  const stuck = !playable;
  const up = useToggle(selected, reducedMotion);
  const low = useToggle(stuck && !selected, reducedMotion);
  const out = useToggle(leaving, reducedMotion, CARD_OUT);
  const by = (progress: Animated.Value, distance: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [0, distance] });
  const place = layout.rows ? by(out, -36) : Animated.add(Animated.add(by(up, -8), by(low, 7)), by(out, -36));
  const face = { card, selected, faded: stuck };
  return (
    <Animated.View
      style={[
        selected && styles.front,
        { opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: place }] },
      ]}
    >
      <CardSlot item={item} drag={drag} onPress={onPress} style={undefined}>
        {layout.rows ? (
          <CardRow {...face} height={layout.height} />
        ) : (
          <CardPlate {...face} width={layout.width} height={layout.height} picture={layout.picture} />
        )}
      </CardSlot>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1 },
  fill: { flexGrow: 1 },
  split: { flexGrow: 1, flexDirection: 'row' },
  half: { flex: 1 },
  spread: { flexGrow: 1, justifyContent: 'space-evenly' },
  apart: { justifyContent: 'space-between' },
  seat: { width: '100%', alignSelf: 'center' },
  counter: { borderTopWidth: 3 },
  inner: { width: '100%', maxWidth: 500, alignSelf: 'center', paddingHorizontal: 12 },
  cards: { flexDirection: 'row', justifyContent: 'center', gap: CARD_GAP, paddingTop: HAND_TOP, paddingBottom: HAND_BOTTOM },
  rows: { gap: 7, paddingTop: HAND_TOP },
  front: { zIndex: 1 },
  actions: { minHeight: ACTIONS, paddingVertical: 9, alignItems: 'center', justifyContent: 'center' },
  message: { fontSize: rem(16), lineHeight: rem(22), textAlign: 'center' },
  end: { paddingVertical: 14, alignItems: 'flex-start' },
});
