import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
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
import { usePalette } from './theme.ts';

type Selection =
  | { mode: 'none' }
  | { mode: 'play'; card: number; picked: readonly Target[] }
  | { mode: 'discard'; cards: readonly number[] };

const NOTHING: Selection = { mode: 'none' };

type Props = { initial: Session; onExit: () => void; onRestart: (bots: number) => void };

export function GameScreen({ initial, onExit, onRestart }: Props) {
  const palette = usePalette();
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { session, act, canPlay } = useGame(initial);
  const { game, notes } = session;
  const [selection, setSelection] = useState<Selection>(NOTHING);
  const [helpVisible, setHelpVisible] = useState(false);

  const me = game.players[HUMAN]!;
  const rivals = game.players.slice(1);
  const wide = width >= 820;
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

  const commit = (action: Action) => {
    tick();
    setSelection(NOTHING);
    act(action);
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

  const cardSize = Math.min(wide ? 132 : 112, (width - 72) / 3, height * 0.15);
  const ownStation = Math.min(68, (width - 130) / 5);
  // Many rivals on a phone: one row each, with the name beside the line.
  const compact = !wide && rivals.length > 2;
  const rivalStation = compact ? 34 : 44;
  const line = { options: targeting.options, picked, reducedMotion, onPick: pick };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <HeaderButton label="Salir" onPress={onExit} />
        <Text style={[styles.deck, { color: palette.muted }]}>
          Mazo {game.deck.length} · Descarte {game.discardPile.length}
        </Text>
        <HeaderButton label="Ayuda" onPress={() => setHelpVisible(true)} />
      </View>

      <ScrollView ref={rivalsRef} contentContainerStyle={[styles.rivals, wide && styles.rivalsWide]}>
        {rivals.map((player, i) => {
          const index = i + 1;
          const target: Target = `player:${index}`;
          return (
            <Seat
              key={player.name}
              player={player}
              note={notes[index]!}
              active={game.current === index && game.winner === null}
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
        })}
      </ScrollView>

      <View style={styles.own}>
        <Seat player={me} note={notes[HUMAN]!} active={canPlay} own>
          <SystemLine system={me.system} owner="ti" size={ownStation} {...line} />
        </Seat>

        {game.winner !== null ? (
          <View style={styles.end}>
            <Text role="heading" aria-live="polite" style={[styles.endTitle, { color: palette.text }]}>
              {game.winner === HUMAN ? '¡Completaste tu línea!' : `Ganó ${game.players[game.winner]!.name}`}
            </Text>
            <View style={styles.buttons}>
              <Button label="Otra partida" onPress={() => onRestart(rivals.length)} />
              <Button label="Inicio" kind="secondary" onPress={onExit} />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.hand}>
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
            <View style={styles.actions}>{renderActions()}</View>
          </>
        )}
      </View>
      <HelpSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </View>
  );

  function renderActions() {
    const message = (text: string) => (
      <Text aria-live="polite" style={[styles.message, { color: palette.text }]}>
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
          <Button label="Cancelar" kind="secondary" onPress={() => setSelection(NOTHING)} />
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
              ? cardHint(selectedCard)
              : picked.length > 0
                ? 'Ahora toca el otro módulo.'
                : `${cardHint(selectedCard)} Toca uno marcado.`,
        )}
        <View style={styles.buttons}>
          {action && <Button label="Jugar" onPress={() => commit(action)} />}
          <Button
            label="Descartar"
            kind="secondary"
            onPress={() => setSelection({ mode: 'discard', cards: [selectedCard.id] })}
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
  const content = (
    <>
      <View style={compact ? styles.seatSide : styles.seatHeader}>
        <Text style={[styles.name, { color: palette.text }]}>{player.name}</Text>
        <Text
          style={compact ? [styles.noteCompact, { color: palette.muted }] : [styles.note, { color: palette.muted }]}
          numberOfLines={compact ? 2 : 1}
        >
          {note}
        </Text>
        {!compact && (
          <Text
            aria-label={`${healthyCount(player.system)} de ${MODULES_TO_WIN} módulos sanos`}
            style={[styles.count, { color: palette.text }]}
          >
            {healthyCount(player.system)}/{MODULES_TO_WIN}
          </Text>
        )}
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
  if (!onPress) return <View style={style} onLayout={onLayout}>{content}</View>;
  return (
    <Pressable role="button" aria-label={`Elegir a ${player.name}`} onPress={onPress} onLayout={onLayout} style={style}>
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  headerButton: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  headerLabel: { fontSize: 16, fontWeight: '600', userSelect: 'none' },
  deck: { fontSize: 14, fontVariant: ['tabular-nums'] },
  rivals: { padding: 12, paddingTop: 4, gap: 8 },
  rivalsWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  seat: { borderRadius: 18, borderWidth: 3, paddingHorizontal: 14, paddingTop: 7, paddingBottom: 11, gap: 9 },
  seatOwn: { paddingBottom: 14 },
  seatCompact: { flexDirection: 'row', alignItems: 'center', paddingTop: 6, paddingBottom: 5, minHeight: 62 },
  seatSide: { width: 104 },
  flexible: { flex: 1 },
  noteCompact: { fontSize: 12.5, lineHeight: 15 },
  seatHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { fontSize: 16, fontWeight: '700' },
  note: { flex: 1, fontSize: 14 },
  count: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  own: { padding: 12, paddingTop: 4, gap: 22, width: '100%', maxWidth: 620, alignSelf: 'center' },
  hand: { flexDirection: 'row', justifyContent: 'center', gap: 16, minHeight: 120 },
  actions: { minHeight: 104, gap: 10, alignItems: 'center', justifyContent: 'center' },
  message: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  end: { gap: 18, paddingVertical: 28, alignItems: 'center' },
  endTitle: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
});
