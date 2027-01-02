import { useEffect, useRef, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import { healthyCount, MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Player } from '../../engine/types.ts';
import { cardHint } from '../../game/text.ts';
import { HUMAN } from '../../game/turn.ts';
import { useSpoken } from '../Live.tsx';
import { Scroller } from '../Scroller.tsx';
import { useSkin } from '../skin.ts';
import { nameSize, SeatMark } from '../SeatMark.tsx';
import { playerTarget, SeatSlot } from '../slots.tsx';
import type { Picking, TableProps } from '../table.ts';
import { rem, usePalette, useTextScale } from '../theme.ts';
import { CardView } from './CardView.tsx';
import { SystemLine } from './Station.tsx';

export function Table(props: TableProps) {
  const { players, notes, current, winner, step, picking, hand, canPlay, reducedMotion, onCard, restRef, buttons } = props;
  const palette = usePalette();
  const skin = useSkin();
  const textScale = useTextScale();
  const { width, height } = useWindowDimensions();
  const me = players[HUMAN]!;
  const rivals = players.slice(1);
  const over = winner !== null;
  // On its side a phone has no height to stack the table, so rivals go to the left.
  const split = width >= 640 && height < 520;
  // With large text or a tiny window nothing would fit: then everything scrolls as one page.
  const page = !split && height < 540 * textScale;
  const wide = !split && width >= 820;

  // Bring whoever is playing into view.
  const rivalsRef = useRef<ScrollViewInstance>(null);
  const rivalTops = useRef<number[]>([]);
  useEffect(() => {
    const top = rivalTops.current[current];
    if (top !== undefined) rivalsRef.current?.scrollTo({ y: top - 8, animated: !reducedMotion });
  }, [current, reducedMotion]);

  useSpoken(canPlay && step !== 'discard' ? message() : '');

  const cardSize = split ? 66 : Math.max(64, Math.min(wide ? 132 : 112, (width - 90) / 3, height * 0.15));
  const ownStation = split ? 44 : Math.min(68, (width - 130) / 5);
  // Many rivals on a phone: one row each, with the name beside the line.
  const compact = !wide && rivals.length > 2 && textScale < 1.3;
  const rivalStation = compact ? Math.min(34, (width - 171) / 4 - 8) : 44;

  const rivalSeats = rivals.map((player, i) => {
    const index = i + 1;
    return (
      <Seat
        key={player.name}
        player={player}
        index={index}
        picking={picking}
        note={notes[index]!}
        active={current === index && !over}
        compact={compact}
        basis={wide ? (rivals.length > 2 ? '30%' : '45%') : undefined}
        onLayout={(event) => {
          rivalTops.current[index] = event.nativeEvent.layout.y;
        }}
      >
        <SystemLine
          system={player.system}
          seat={index}
          owner={player.name}
          size={rivalStation}
          picking={picking}
          reducedMotion={reducedMotion}
        />
      </Seat>
    );
  });

  const own = (
    <View style={[styles.own, { gap: split ? 14 : height < 700 ? 18 : 22 }]}>
      <Seat player={me} index={HUMAN} picking={picking} note={notes[HUMAN]!} active={canPlay} own>
        <SystemLine system={me.system} seat={HUMAN} owner="ti" size={ownStation} picking={picking} reducedMotion={reducedMotion} />
      </Seat>

      {over ? (
        <View ref={restRef} tabIndex={-1} style={styles.end}>
          <Text role="heading" aria-level={2} style={[styles.endTitle, { color: palette.text }]}>
            {winner === HUMAN ? skin.won : `Ganó ${players[winner]!.name}`}
          </Text>
          <Text style={[styles.message, { color: palette.text }]}>{winner === HUMAN ? skin.epilogue : props.shortfall}</Text>
          {buttons}
        </View>
      ) : (
        <>
          <View ref={restRef} tabIndex={-1} role="group" aria-label="Tu mano" style={styles.hand}>
            {hand.map((item) => (
              <CardView
                key={item.card.id}
                item={item}
                size={cardSize}
                drag={split ? 'sideways' : page ? 'none' : 'any'}
                reducedMotion={reducedMotion}
                onPress={() => onCard(item.card)}
              />
            ))}
          </View>
          <View style={[styles.actions, split && styles.actionsShort]}>
            {step !== 'discard' && (
              <View aria-live={canPlay ? 'polite' : 'off'}>
                <Text style={[styles.message, { color: palette.text }]}>{message()}</Text>
              </View>
            )}
            {buttons}
          </View>
        </>
      )}
    </View>
  );

  const rivalsStyle = [styles.rivals, wide && styles.rivalsWide];
  const rivalsScroll = (
    <Scroller
      ref={rivalsRef}
      id="rivals"
      role="region"
      aria-label="Rivales"
      tabIndex={0}
      style={split && styles.flexible}
      contentContainerStyle={rivalsStyle}
    >
      {rivalSeats}
    </Scroller>
  );

  return (
    <View style={styles.table}>
      {page ? (
        <Scroller>
          <View style={rivalsStyle}>{rivalSeats}</View>
          {own}
        </Scroller>
      ) : split ? (
        <View style={styles.split}>
          {rivalsScroll}
          <Scroller style={styles.flexible}>{own}</Scroller>
        </View>
      ) : (
        <>
          {rivalsScroll}
          {own}
        </>
      )}
    </View>
  );

  function message(): string {
    const hint = props.selectedCard ? cardHint(props.selectedCard, skin) : '';
    switch (step) {
      case 'waiting':
        if (current !== HUMAN) return props.told || `Turno de ${players[current]!.name}`;
        if (props.record && props.record.action !== 'pass') return props.told;
        return me.hand.length > 0 && !props.record ? 'Tu turno' : 'Te quedaste sin cartas';
      case 'idle':
        return 'Tu turno: elige una carta';
      case 'stuck':
        return `Ahora no sirve: ${props.reason[0]!.toLowerCase()}${props.reason.slice(1)}.`;
      case 'second':
        if (props.aside) return `${props.aside}.`;
        if (props.selectedCard?.kind === 'operation' && props.selectedCard.operation === 'contagion') {
          return picking.picked.length % 2 === 1 ? 'Ahora toca a quién pasarlo.' : 'Ahora toca otro infectado.';
        }
        return `Ahora toca el otro ${skin.kinds.module.toLowerCase()}.`;
      case 'target':
        return props.aside ? `${props.aside}.` : `${hint} Toca uno marcado.`;
      default:
        return props.aside ? `${props.aside}.` : hint;
    }
  }
}

type SeatProps = {
  player: Player;
  index: number;
  picking: Picking;
  note: string;
  active: boolean;
  own?: boolean;
  compact?: boolean;
  basis?: `${number}%` | undefined;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
};

function Seat({ player, index, picking, note, active, own = false, compact = false, basis, onLayout, children }: SeatProps) {
  const palette = usePalette();
  const textScale = useTextScale();
  const selectable = picking.options.has(playerTarget(index));
  const count = (
    <Text style={[styles.count, { color: palette.text }]}>
      {Math.min(healthyCount(player.system), MODULES_TO_WIN)}/{MODULES_TO_WIN}
    </Text>
  );
  return (
    <SeatSlot
      player={player}
      index={index}
      active={active}
      picking={picking}
      onLayout={onLayout}
      style={[
        styles.seat,
        own && styles.seatOwn,
        compact && styles.seatCompact,
        basis && { flexGrow: 1, flexBasis: basis },
        {
          backgroundColor: palette.surface,
          borderColor: selectable ? palette.text : active ? palette.accent : palette.surface,
        },
      ]}
    >
      <View style={compact ? styles.seatSide : styles.seatHeader}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: palette.text }, compact && { fontSize: rem(nameSize(player.name, 72, 16, 0.58)) }]}>{player.name}</Text>
          {compact && count}
        </View>
        <SeatMark seat={index} color={palette.muted} />
        <Text
          style={compact ? [styles.noteCompact, { color: palette.muted }] : [styles.note, { color: palette.muted }]}
          numberOfLines={compact ? 3 : textScale < 1.3 ? 1 : 3}
        >
          {note}
        </Text>
        {!compact && count}
      </View>
      <View style={compact && styles.flexible}>{children}</View>
    </SeatSlot>
  );
}

const styles = StyleSheet.create({
  table: { flex: 1, width: '100%', maxWidth: 1040, alignSelf: 'center' },
  rivals: { padding: 12, paddingTop: 4, gap: 8 },
  rivalsWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  seat: { borderRadius: 18, borderWidth: 3, paddingHorizontal: 14, paddingTop: 7, paddingBottom: 11, gap: 9 },
  seatOwn: { paddingBottom: 14 },
  seatCompact: { flexDirection: 'row', alignItems: 'center', paddingTop: 6, paddingBottom: 5, minHeight: 62 },
  seatSide: { width: rem(104) },
  nameRow: { flexDirection: 'row', gap: 4, alignItems: 'baseline', justifyContent: 'space-between' },
  flexible: { flex: 1 },
  noteCompact: { fontSize: rem(13), lineHeight: rem(16) },
  seatHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { flexShrink: 1, fontSize: rem(16), fontWeight: '700' },
  note: { flex: 1, fontSize: rem(14) },
  count: { fontSize: rem(15), fontWeight: '700', fontVariant: ['tabular-nums'] },
  own: { padding: 12, paddingTop: 4, width: '100%', maxWidth: 620, alignSelf: 'center' },
  hand: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, borderRadius: 12 },
  actions: { minHeight: 104, gap: 10, alignItems: 'center', justifyContent: 'center' },
  actionsShort: { minHeight: 82 },
  split: { flex: 1, flexDirection: 'row' },
  message: { fontSize: rem(16), lineHeight: rem(22), textAlign: 'center' },
  end: { gap: 18, paddingVertical: 28, alignItems: 'center' },
  endTitle: { fontSize: rem(28), fontWeight: '800', textAlign: 'center' },
});
