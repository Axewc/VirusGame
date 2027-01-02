import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewInstance, type ViewStyle } from 'react-native';
import { HAND_SIZE } from '../../engine/game.ts';
import { healthyCount } from '../../engine/rules.ts';
import type { Player } from '../../engine/types.ts';
import { HUMAN, sentence } from '../../game/turn.ts';
import { hits } from '../../game/record.ts';
import { useCast } from '../cast.ts';
import { easeIn, easeOut, travel } from '../curves.ts';
import { type Clock, along, rocking, useClock, useSway } from '../feel.ts';
import { Live } from '../Live.tsx';
import { useToggle } from '../motion.ts';
import { Scroller } from '../Scroller.tsx';
import { useSkin } from '../skin.ts';
import { CardSlot, playerTarget, SeatSlot } from '../slots.tsx';
import type { HandCard, TableProps } from '../table.ts';
import { PaletteContext, rem, useTextScale, useType } from '../theme.ts';
import { Air } from './Air.tsx';
import { CardPlate, CardRow } from './CardFace.tsx';
import { useFinale } from './Finale.tsx';
import { useGround } from './ground.ts';
import { CARD_GAP, COLUMN_GAP, HAND_BOTTOM, HAND_TOP, houseIn, layoutOf, SIDE, type Layout } from './layout.ts';
import { Lot } from './Lot.tsx';
import { Message } from './Message.tsx';
import type { Scene } from './MovingHouse.tsx';
import { closingOf, promptOf } from './prompt.ts';
import { FALL, leadOf, timingOf } from './timing.ts';
import { lineOf, NOTHING_SAID, voiceOf, type Voice } from './voices.ts';

/** How long a line stays, in ms. */
const VOICE = 2600;
/** The hand sways when it is the turn of the person, and then it stays still. */
const SWAY = { period: 2000, times: 2 } as const;

/** Lots with greenhouses against the sky, and the soil with the message and your hand. */
export function Table(props: TableProps) {
  const { players, notes, current, winner, step, shortfall, picking, hand, canPlay, reducedMotion, onCard, restRef, buttons } = props;
  const { record, phase, changed, broken, launch, pelted, last, round } = props;
  const { soil, outline } = useGround();
  const skin = useSkin();
  const type = useType();
  const textScale = useTextScale();
  const window = useWindowDimensions();
  // The room there really is, without notches or the header.
  const [room, setRoom] = useState({ width: window.width, height: window.height - 44 });
  const layout = layoutOf({ ...room, rivals: players.length - 1, textScale });
  const { split, page, columns } = layout;
  const over = winner !== null;
  const moving = record !== null && (phase === 'leaving' || phase === 'arriving') && !reducedMotion;
  const clock = useClock([record, phase], moving ? timingOf(record)[phase === 'leaving' ? 'leave' : 'arrive'] : 0);
  const scene: Scene | null = moving ? { record, leaving: phase === 'leaving', clock } : null;
  const finale = useFinale(over, reducedMotion);
  const before = phase === 'showing' || phase === 'leaving';
  const threatened = phase === 'showing' && record?.action === 'attack' ? record.effects.map(({ module }) => module) : [];

  // Somebody speaks once the play has been seen, and until the next one. The end has a line of its own.
  const cast = useCast();
  const botAt = (seat: number) => (cast ? cast[seat]!.bot : seat);
  const said = useRef(NOTHING_SAID);
  const [voice, setVoice] = useState<Voice | null>(null);
  const seen = before ? null : last;
  useEffect(() => {
    if (!seen) return;
    const next = voiceOf(seen, players, said.current, botAt);
    said.current = next.said;
    setVoice(next.voice);
  }, [seen]);
  useEffect(() => {
    if (!voice || over) return;
    const timer = setTimeout(() => setVoice(null), VOICE);
    return () => clearTimeout(timer);
  }, [voice, over]);
  useEffect(() => {
    if (over) setVoice(winner === HUMAN || botAt(winner) === 0 ? null : { seat: winner, text: lineOf(botAt(winner), 'won') });
  }, [over]);

  // Missing cards leave their room, so that nothing jumps when a hand is emptied.
  const [fullHand, setFullHand] = useState({ width: 0, height: 0 });

  // Closes by itself as soon as the turn goes on.
  const [playsOpen, setPlaysOpen] = useState(false);
  if (playsOpen && step !== 'idle') setPlaysOpen(false);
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
  // Where the hand scrolls too, the message stays in sight while it says what to choose or what happened.
  const messageFixed = !over && layout.loose && (options.size > 0 || record !== null);
  const toDock = page && !split && canPlay && options.size === 0;
  const follow = () => {
    const place = seats.current[seat];
    // On its side, you are at the top of your half.
    const top = toDock ? dockTop.current : split && seat === HUMAN ? 0 : place?.y;
    if (top === undefined) return;
    const { y, height } = view.current;
    // A message that has just been fixed takes room that is not measured yet.
    if (!toDock && !messageFixed && place && place.y >= y && place.y + place.height <= y + height) return;
    scroll.current?.scrollTo({ y: Math.max(0, top - 8), animated: !reducedMotion && !record });
  };

  const widthOf = (player: number) => {
    const [row, tallest] = player === HUMAN ? [layout.ownLot, layout.own] : [layout.lot, layout.rival];
    return houseIn(row, tallest, players[player]!.system.length);
  };
  const placed = (index: number) => (event: LayoutChangeEvent) => {
    seats.current[index] = event.nativeEvent.layout;
  };
  const seatOf = (player: Player, index: number) => {
    const active = over ? index === winner : index === HUMAN ? canPlay : current === index;
    return (
      <SeatSlot
        key={player.name}
        player={player}
        index={index}
        active={active && !over}
        picking={picking}
        {...(index !== HUMAN && { onLayout: placed(index) })}
        style={[styles.seat, index !== HUMAN && columns === 2 && half(index, players.length - 1)]}
      >
        <Lot player={player} index={index} active={active} picking={picking} layout={layout} changed={changed} broken={broken}
          scene={scene}
          threatened={threatened}
          lost={index === HUMAN ? round.lost : 0}
          says={voice?.seat === index && !before ? voice.text : ''}
          won={index === winner ? { clock: finale } : null}
          reducedMotion={reducedMotion}
        />
      </SeatSlot>
    );
  };
  const rivals = <View {...inset} style={[styles.rivals, columns === 2 && styles.grid]}>{players.slice(1).map((player, i) => seatOf(player, i + 1))}</View>;
  const mine = (
    <View {...inset} onLayout={placed(HUMAN)}>
      {seatOf(players[HUMAN]!, HUMAN)}
    </View>
  );

  const prompt = promptOf(
    {
      ...props,
      // It is told when it happens, not while the card is on its way.
      told: scene?.leaving && record!.players[0] === HUMAN ? '' : props.told,
      aimed: threatened.length > 0 && hits(record!, HUMAN),
      round: { stones: round.stones, roofs: healthyCount(players[HUMAN]!.system) },
    },
    skin,
  );
  const message = over ? (
    <Message
      heading
      title={winner === HUMAN ? skin.won : skin.rivalWon.join(players[winner]!.name)}
      detail={winner === HUMAN ? skin.epilogue : shortfall || prompt.detail}
      note={winner === HUMAN ? closingOf(pelted) : shortfall && prompt.detail}
    />
  ) : (
    <Message
      {...prompt}
      plays={playsOpen ? plays : undefined}
      room={page ? undefined : layout.history}
      onToggle={step === 'idle' && plays.length > 0 ? () => setPlaysOpen(!playsOpen) : undefined}
    />
  );
  const ground = [styles.dock, { backgroundColor: soil.background, borderColor: outline }];

  const dock = over ? (
    <View ref={restRef} tabIndex={-1} style={ground}>
      <View style={styles.inner}>
        {message}
        <View style={styles.end}>{buttons}</View>
      </View>
    </View>
  ) : (
    <View style={ground}>
      <View style={styles.inner}>
        {!messageFixed && message}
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
          {hand.map((item, i) => (
            <HandItem
              key={item.card.id}
              item={item}
              tilt={(i - 1) * 2}
              layout={layout.hand}
              drag={split ? 'sideways' : page ? 'none' : 'any'}
              reducedMotion={reducedMotion}
              yours={canPlay}
              leaving={scene?.leaving && record?.players[0] === HUMAN && record.cards.some(({ id }) => id === item.card.id) ? { clock, thrown: leadOf(record) > 0 } : null}
              onPress={() => onCard(item.card)}
            />
          ))}
        </View>
        <View style={[styles.actions, { minHeight: layout.actions }]}>
          {step === 'idle' && <Text style={[styles.hint, type.medium, { color: soil.text }]}>Elige una carta</Text>}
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
      {/* What the message says, read aloud from a place that never goes away. */}
      <Live text={!canPlay ? '' : step === 'idle' && round.stones < 2 ? prompt.title : `${prompt.title}. ${prompt.detail}`} />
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
            <View style={styles.half}>{rivals}</View>
            <View style={[styles.half, styles.apart]}>
              {mine}
              <PaletteContext value={soil}>{dock}</PaletteContext>
            </View>
          </View>
        ) : (
          <>
            {rivals}
            {mine}
            {page && (
              <View
                style={[styles.rest, { backgroundColor: soil.background }]}
                onLayout={(event) => {
                  dockTop.current = event.nativeEvent.layout.y;
                }}
              >
                <PaletteContext value={soil}>{dock}</PaletteContext>
              </View>
            )}
          </>
        )}
      </Scroller>
      <PaletteContext value={soil}>
        {messageFixed && (
          <View style={ground}>
            <View style={styles.inner}>{message}</View>
          </View>
        )}
        {!page && dock}
      </PaletteContext>
      <Before run={follow} when={[seat, step, toDock, messageFixed, split, record, reducedMotion]} />
      {scene && <Air scene={scene} players={players} widthOf={widthOf} launch={launch} />}
    </View>
  );
}

/** In parts of the width, which a scrollbar may take some of. An odd last one goes in the middle. */
const half = (index: number, rivals: number): ViewStyle => {
  const alone = index === rivals && rivals % 2 === 1;
  const gap = COLUMN_GAP / 2;
  return { width: '50%', paddingLeft: alone || index % 2 === 0 ? gap : 0, paddingRight: alone || index % 2 === 1 ? gap : 0 };
};

/** Houses touch each other and the edge of the screen, so their focus ring goes inside. See public/index.html. */
const inset = Platform.OS === 'web' ? { dataSet: { insetRing: '' } } : {};

const DEAL = 260;

/** Runs something once the table is drawn, but before what comes after this one measures it. */
function Before({ run, when }: { run: () => void; when: readonly unknown[] }) {
  useLayoutEffect(run, [...when]);
  return null;
}

type HandItemProps = {
  item: HandCard;
  /** In degrees: a hand is not a grid. */
  tilt: number;
  layout: Layout['hand'];
  drag: 'any' | 'sideways' | 'none';
  reducedMotion: boolean;
  /** It is the turn of the person. */
  yours: boolean;
  /** It has just been played: something else draws it if it was thrown, and if not it falls. */
  leaving: { clock: Clock; thrown: boolean } | null;
  onPress: () => void;
};

function HandItem({ item, tilt, layout, drag, reducedMotion, yours, leaving, onPress }: HandItemProps) {
  const { card, selected, playable } = item;
  const up = useToggle(selected, reducedMotion);
  const { soil } = useGround();
  const flat = layout.rows || selected;
  const sway = useSway(yours && !flat && !reducedMotion, SWAY.period, SWAY.times);
  // A new one comes from below.
  const dealt = useClock([card.id], reducedMotion ? 0 : DEAL);
  const moves = [
    ...(reducedMotion ? [] : [{ translateY: along(dealt, travel(0, DEAL, 70, 0, { ease: easeOut })) }]),
    { translateY: up.interpolate({ inputRange: [0, 1], outputRange: [0, layout.rows ? 0 : -8] }) },
    { rotate: rocking(sway, 1.4, flat ? 0 : tilt) },
    { scale: up.interpolate({ inputRange: [0, 1], outputRange: [1, layout.rows ? 1 : 1.07] }) },
  ];
  const falls = leaving && {
    opacity: leaving.thrown ? 0 : along(leaving.clock, [[0, 1], [FALL, 0]]),
    transform: [{ translateY: along(leaving.clock, travel(0, FALL, 0, 90, { ease: easeIn })) }, { rotate: `${tilt * 3}deg` }],
  };
  // Cards with nowhere to go fade. They can still be tapped, and discarded.
  const face = { card, faded: !playable && !selected };
  return (
    <Animated.View style={[selected && styles.front, { transform: moves }, falls]}>
      <CardSlot item={item} drag={drag} onPress={onPress} style={undefined}>
        {layout.rows ? <CardRow {...face} height={layout.height} /> : <CardPlate {...face} {...layout} />}
        {selected && <View style={[styles.chosen, { borderColor: soil.text }]} />}
      </CardSlot>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1 },
  fill: { flexGrow: 1 },
  split: { flexGrow: 1, flexDirection: 'row' },
  half: { flex: 1 },
  apart: { justifyContent: 'space-between' },
  rest: { flexGrow: 1 },
  rivals: { flexGrow: 1, justifyContent: 'space-evenly' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'space-evenly' },
  seat: { width: '100%' },
  dock: { flexGrow: 0, borderTopWidth: 2, zIndex: 1 },
  inner: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: SIDE },
  cards: { flexDirection: 'row', justifyContent: 'center', gap: CARD_GAP, paddingTop: HAND_TOP, paddingBottom: HAND_BOTTOM },
  rows: { gap: 7, paddingTop: HAND_TOP },
  front: { zIndex: 1 },
  // Around its box, whatever its outline: it is the same for the four kinds.
  chosen: { position: 'absolute', top: -5, bottom: -5, left: -5, right: -5, borderWidth: 3, borderRadius: 6, pointerEvents: 'none' },
  actions: { paddingVertical: 7, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: rem(16), lineHeight: rem(22), textAlign: 'center' },
  end: { paddingVertical: 14, alignItems: 'flex-start' },
});
