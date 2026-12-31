import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { legalMoves } from '../engine/moves.ts';
import { healthyCount, MODULES_TO_WIN } from '../engine/rules.ts';
import type { Action, Card, Player } from '../engine/types.ts';
import { narrow, type Target } from '../game/targeting.ts';
import { cardHint } from '../game/text.ts';
import { HUMAN, useGame, type Session } from '../game/useGame.ts';
import { Button } from './Button.tsx';
import { CardView } from './CardView.tsx';
import { HelpSheet } from './HelpSheet.tsx';
import { tick, useReducedMotion } from './motion.ts';
import { SystemLine } from './SystemLine.tsx';
import { useSkin } from './skin.ts';
import { rem, usePalette, useTextScale } from './theme.ts';

type Selection =
  | { mode: 'none' }
  | { mode: 'play'; card: number; picked: readonly Target[] }
  | { mode: 'discard'; cards: readonly number[] };

const NOTHING: Selection = { mode: 'none' };

type Props = { initial: Session; onExit: () => void; onRestart: (bots: number) => void };

export function GameScreen({ initial, onExit, onRestart }: Props) {
  const palette = usePalette();
  const skin = useSkin();
  const textScale = useTextScale();
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { session, act, canPlay } = useGame(initial, skin);
  const { game, notes } = session;
  const [selection, setSelection] = useState<Selection>(NOTHING);
  const [helpVisible, setHelpVisible] = useState(false);

  const me = game.players[HUMAN]!;
  const rivals = game.players.slice(1);
  // On its side a phone has no height to stack the table, so rivals go to the left.
  const split = width >= 640 && height < 520;
  // With large text or a tiny window nothing would fit: then everything scrolls as one page.
  const page = !split && height < 540 * textScale;
  const wide = !split && width >= 820;
  const selectedCard = selection.mode === 'play' ? me.hand.find((c) => c.id === selection.card) : undefined;

  const plays = useMemo(
    () => (selectedCard ? legalMoves(game).filter((move) => 'card' in move && move.card === selectedCard.id) : []),
    [game, selectedCard],
  );
  const picked = selection.mode === 'play' ? selection.picked : [];
  const targeting = narrow(plays, picked);

  // Bring whoever is playing into view.
  const rivalsRef = useRef<ScrollViewInstance>(null);
  const rivalTops = useRef<number[]>([]);
  useEffect(() => {
    const top = rivalTops.current[game.current];
    if (top !== undefined) rivalsRef.current?.scrollTo({ y: top - 8, animated: !reducedMotion });
  }, [game.current, reducedMotion]);

  // Keyboards and screen readers: buttons go away as they are used, so focus waits at the hand.
  const handRef = useRef<ViewInstance>(null);
  const focusHand = () => {
    if (Platform.OS === 'web') handRef.current?.focus();
  };
  const over = game.winner !== null;
  useEffect(focusHand, [over]);

  // Say aloud what each player did.
  const [news, setNews] = useState('');
  const lastPlayer = useRef(game.current);
  useEffect(() => {
    const player = lastPlayer.current;
    lastPlayer.current = game.current;
    const note = notes[player];
    if (!note || session === initial) return;
    const text = player === HUMAN ? note : `${game.players[player]!.name}: ${note}`;
    setNews(text);
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [session, initial, game, notes]);

  const commit = (action: Action) => {
    tick();
    setSelection(NOTHING);
    focusHand();
    act(action);
  };

  const choose = (next: Selection) => {
    setSelection(next);
    focusHand();
  };

  const tapCard = (card: Card) => {
    tick();
    if (selection.mode === 'discard') {
      const { cards } = selection;
      const next = cards.includes(card.id) ? cards.filter((id) => id !== card.id) : [...cards, card.id];
      setSelection(next.length > 0 ? { mode: 'discard', cards: next } : NOTHING);
    } else {
      setSelection(card.id === selectedCard?.id ? NOTHING : { mode: 'play', card: card.id, picked: [] });
    }
  };

  const pick = (target: Target) => {
    if (selection.mode !== 'play') return;
    const next = [...selection.picked, target];
    const { action } = narrow(plays, next);
    if (action) {
      commit(action);
    } else {
      tick();
      setSelection({ ...selection, picked: next });
    }
  };

  const cardSize = split ? 66 : Math.max(64, Math.min(wide ? 132 : 112, (width - 90) / 3, height * 0.15));
  const ownStation = split ? 44 : Math.min(68, (width - 130) / 5);
  // Many rivals on a phone: one row each, with the name beside the line.
  const compact = !wide && rivals.length > 2 && textScale < 1.3;
  const rivalStation = compact ? Math.min(34, (width - 171) / 4 - 8) : 44;
  const line = { options: targeting.options, picked, reducedMotion, onPick: pick };

  const rivalSeats = rivals.map((player, i) => {
    const index = i + 1;
    const target: Target = `player:${index}`;
    return (
      <Seat
        key={player.name}
        player={player}
        note={notes[index]!}
        active={game.current === index && !over}
        compact={compact}
        basis={wide ? (rivals.length > 2 ? '30%' : '45%') : undefined}
        onLayout={(event) => {
          rivalTops.current[index] = event.nativeEvent.layout.y;
        }}
        onPress={targeting.options.has(target) ? () => pick(target) : undefined}
      >
        <SystemLine system={player.system} owner={player.name} size={rivalStation} {...line} />
      </Seat>
    );
  });

  const own = (
    <View style={[styles.own, { gap: split ? 14 : height < 700 ? 18 : 22 }]}>
      <Seat player={me} note={notes[HUMAN]!} active={canPlay} own>
        <SystemLine system={me.system} owner="ti" size={ownStation} {...line} />
      </Seat>

      {over ? (
        <View ref={handRef} tabIndex={-1} style={styles.end}>
          <Text role="heading" aria-level={2} style={[styles.endTitle, { color: palette.text }]}>
            {game.winner === HUMAN ? skin.won : `Ganó ${game.players[game.winner!]!.name}`}
          </Text>
          <View style={styles.buttons}>
            <Button label="Otra partida" onPress={() => onRestart(rivals.length)} />
            <Button label="Inicio" kind="secondary" onPress={onExit} />
          </View>
        </View>
      ) : (
        <>
          <View ref={handRef} tabIndex={-1} role="group" aria-label="Tu mano" style={styles.hand}>
            {me.hand.map((card) => {
              const selected =
                selection.mode === 'discard' ? selection.cards.includes(card.id) : selectedCard?.id === card.id;
              return (
                <CardView
                  key={card.id}
                  card={card}
                  size={cardSize}
                  selected={selected}
                  dimmed={!canPlay}
                  disabled={!canPlay}
                  reducedMotion={reducedMotion}
                  onPress={() => tapCard(card)}
                />
              );
            })}
          </View>
          <View style={[styles.actions, split && styles.actionsShort]}>{renderActions()}</View>
        </>
      )}
    </View>
  );

  const rivalsStyle = [styles.rivals, wide && styles.rivalsWide];
  const rivalsScroll = (
    <ScrollView
      ref={rivalsRef}
      id="rivals"
      role="region"
      aria-label="Rivales"
      tabIndex={0}
      style={split && styles.flexible}
      contentContainerStyle={rivalsStyle}
    >
      {rivalSeats}
    </ScrollView>
  );

  return (
    <View role="main" style={styles.screen}>
      <Text role="heading" aria-level={1} style={styles.hidden}>
        {skin.title}
      </Text>
      <Text aria-live="polite" style={styles.hidden}>
        {news}
      </Text>
      <View style={styles.header}>
        <HeaderButton label="Salir" onPress={onExit} />
        <Text style={[styles.deck, { color: palette.muted }]}>
          Mazo {game.deck.length} · Descarte {game.discardPile.length}
        </Text>
        <HeaderButton label="Ayuda" onPress={() => setHelpVisible(true)} />
      </View>

      {page ? (
        <ScrollView>
          <View style={rivalsStyle}>{rivalSeats}</View>
          {own}
        </ScrollView>
      ) : split ? (
        <View style={styles.split}>
          {rivalsScroll}
          <ScrollView style={styles.flexible}>{own}</ScrollView>
        </View>
      ) : (
        <>
          {rivalsScroll}
          {own}
        </>
      )}
      <HelpSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </View>
  );

  function renderActions() {
    const message = (text: string) => (
      <Text aria-live={canPlay ? 'polite' : 'off'} style={[styles.message, { color: palette.text }]}>
        {text}
      </Text>
    );
    if (!canPlay) {
      return message(game.current === HUMAN ? 'Te quedaste sin cartas' : `Turno de ${game.players[game.current]!.name}`);
    }
    if (selection.mode === 'discard') {
      const { cards } = selection;
      return (
        <View style={styles.buttons}>
          <Button
            label={cards.length === 1 ? 'Descartar 1 carta' : `Descartar ${cards.length} cartas`}
            onPress={() => commit({ type: 'discard', cards })}
          />
          <Button label="Cancelar" kind="secondary" onPress={() => choose(NOTHING)} />
        </View>
      );
    }
    if (!selectedCard) return message('Tu turno: elige una carta');

    const { action, options } = targeting;
    return (
      <>
        {message(
          plays.length === 0
            ? 'Ahora no puedes jugar esta carta.'
            : action || options.size === 0
              ? cardHint(selectedCard, skin)
              : picked.length > 0
                ? `Ahora toca el otro ${skin.kinds.module.toLowerCase()}.`
                : `${cardHint(selectedCard, skin)} Toca uno marcado.`,
        )}
        <View style={styles.buttons}>
          {action && <Button label="Jugar" onPress={() => commit(action)} />}
          <Button
            label="Descartar"
            kind="secondary"
            onPress={() => choose({ mode: 'discard', cards: [selectedCard.id] })}
          />
        </View>
      </>
    );
  }
}

type SeatProps = {
  player: Player;
  note: string;
  active: boolean;
  own?: boolean;
  compact?: boolean;
  basis?: `${number}%` | undefined;
  onLayout?: (event: LayoutChangeEvent) => void;
  onPress?: (() => void) | undefined;
  children: React.ReactNode;
};

/** A player's place at the table. Can be tapped only when a card targets the whole player. */
function Seat({ player, note, active, own = false, compact = false, basis, onLayout, onPress, children }: SeatProps) {
  const palette = usePalette();
  const textScale = useTextScale();
  const healthy = healthyCount(player.system);
  const things = useSkin().kinds.module.toLowerCase();
  const label = `${player.name}, ${healthy} de ${MODULES_TO_WIN} ${things}s sanos${active ? ', tiene el turno' : ''}`;
  const count = (
    <Text style={[styles.count, { color: palette.text }]}>
      {healthy}/{MODULES_TO_WIN}
    </Text>
  );
  const content = (
    <>
      <View style={compact ? styles.seatSide : styles.seatHeader}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: palette.text }]}>{player.name}</Text>
          {compact && count}
        </View>
        <Text
          style={compact ? [styles.noteCompact, { color: palette.muted }] : [styles.note, { color: palette.muted }]}
          numberOfLines={compact ? 3 : textScale < 1.3 ? 1 : 3}
        >
          {note}
        </Text>
        {!compact && count}
      </View>
      <View style={compact && styles.flexible}>{children}</View>
    </>
  );
  const style = [
    styles.seat,
    own && styles.seatOwn,
    compact && styles.seatCompact,
    basis && { flexGrow: 1, flexBasis: basis },
    {
      backgroundColor: palette.surface,
      borderColor: onPress ? palette.text : active ? palette.accent : palette.surface,
    },
  ];
  if (!onPress) {
    return (
      <View role="group" aria-label={label} style={style} onLayout={onLayout}>
        {content}
      </View>
    );
  }
  return (
    <Pressable role="button" aria-label={`Elegir a ${label}`} onPress={onPress} onLayout={onLayout} style={style}>
      {content}
    </Pressable>
  );
}

function HeaderButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="button" onPress={onPress} hitSlop={8} style={styles.headerButton}>
      <Text style={[styles.headerLabel, { color: usePalette().text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 1040, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 8 },
  headerButton: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  headerLabel: { fontSize: rem(16), fontWeight: '600', userSelect: 'none' },
  deck: { flexShrink: 1, textAlign: 'center', fontSize: rem(14), fontVariant: ['tabular-nums'] },
  rivals: { padding: 12, paddingTop: 4, gap: 8 },
  rivalsWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  seat: { borderRadius: 18, borderWidth: 3, paddingHorizontal: 14, paddingTop: 7, paddingBottom: 11, gap: 9 },
  seatOwn: { paddingBottom: 14 },
  seatCompact: { flexDirection: 'row', alignItems: 'center', paddingTop: 6, paddingBottom: 5, minHeight: 62 },
  seatSide: { width: rem(104) },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  flexible: { flex: 1 },
  noteCompact: { fontSize: rem(13), lineHeight: rem(16) },
  seatHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { fontSize: rem(16), fontWeight: '700' },
  note: { flex: 1, fontSize: rem(14) },
  count: { fontSize: rem(15), fontWeight: '700', fontVariant: ['tabular-nums'] },
  own: { padding: 12, paddingTop: 4, width: '100%', maxWidth: 620, alignSelf: 'center' },
  hand: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, borderRadius: 12 },
  actions: { minHeight: 104, gap: 10, alignItems: 'center', justifyContent: 'center' },
  actionsShort: { minHeight: 82 },
  split: { flex: 1, flexDirection: 'row' },
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
  message: { fontSize: rem(16), lineHeight: rem(22), textAlign: 'center' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  end: { gap: 18, paddingVertical: 28, alignItems: 'center' },
  endTitle: { fontSize: rem(28), fontWeight: '800', textAlign: 'center' },
});
