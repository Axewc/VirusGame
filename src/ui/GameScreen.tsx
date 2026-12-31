import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { legalMoves } from '../engine/moves.ts';
import type { Action, Card } from '../engine/types.ts';
import type { PlayRecord } from '../game/record.ts';
import { narrow, type Target } from '../game/targeting.ts';
import { buttonOf, describe, effectOf, shortfall, whyNot } from '../game/text.ts';
import { HUMAN, type Session } from '../game/turn.ts';
import { useGame } from '../game/useGame.ts';
import { cuesOf, isAttack } from '../sound/cues.ts';
import { hush, play } from '../sound/player';
import { Button } from './Button.tsx';
import { HelpSheet } from './HelpSheet.tsx';
import { Live } from './Live.tsx';
import { buzz, tick, useReducedMotion, useScreenReader } from './motion.ts';
import { usePieces } from './pieces.ts';
import { useSkin } from './skin.ts';
import type { Step } from './table.ts';
import { HEADER_WIDTH, rem, usePalette, useType } from './theme.ts';

type Selection =
  | { mode: 'none' }
  | { mode: 'play'; card: number; picked: readonly Target[] }
  | { mode: 'discard'; cards: readonly number[] };

const NOTHING: Selection = { mode: 'none' };

/** Time for a screen reader to say a play. On the web there is no way to know if there is one. */
const LISTENING = 3500;

type Props = { initial: Session; onExit: () => void; onRestart: (bots: number) => void };

export function GameScreen({ initial, onExit, onRestart }: Props) {
  const palette = usePalette();
  const skin = useSkin();
  const type = useType();
  const { Table, timing, sound } = usePieces();
  const reducedMotion = useReducedMotion();
  const [selection, setSelection] = useState<Selection>(NOTHING);
  const [helpVisible, setHelpVisible] = useState(false);
  const { game, notes, changed, broken, record, phase, told, act, skip, canPlay } = useGame(initial, skin, {
    timing,
    reducedMotion,
    held: helpVisible,
    reading: useScreenReader() ? LISTENING : 0,
  });

  const me = game.players[HUMAN]!;
  const selectedCard = selection.mode === 'play' ? me.hand.find((c) => c.id === selection.card) : undefined;

  const moves = useMemo(() => (canPlay ? legalMoves(game) : []), [game, canPlay]);
  const playsOf = (card: Card) => moves.filter((move) => 'card' in move && move.card === card.id);
  const plays = selectedCard ? playsOf(selectedCard) : [];
  const picked = selection.mode === 'play' ? selection.picked : [];
  const targeting = narrow(plays, picked);

  // Keyboards and screen readers: buttons go away as they are used, so focus waits at the hand.
  const restRef = useRef<ViewInstance>(null);
  const focusHand = () => {
    if (Platform.OS === 'web') restRef.current?.focus();
  };
  const over = game.winner !== null;
  useEffect(focusHand, [over]);

  // Say aloud each play as it starts. At the end the web moves the focus to the result; elsewhere it has to be said.
  const [news, setNews] = useState('');
  useEffect(() => {
    if (record) setNews(told);
  }, [record, told]);
  const lost = over && game.winner !== HUMAN ? shortfall(me.system, skin) : '';
  const result = !over ? '' : game.winner === HUMAN ? skin.won : `${skin.rivalWon.join(game.players[game.winner!]!.name)}. ${lost}`;
  useEffect(() => {
    if (result && Platform.OS !== 'web') setNews(result);
  }, [result]);

  // Whatever was still being heard belongs to a play that is over, or to a game that was left.
  useEffect(() => hush, [record]);
  useEffect(() => {
    if (!record) return;
    if (phase === 'leaving' && isAttack(record)) buzz(40);
    for (const cue of cuesOf(record, phase, sound, reducedMotion)) play(cue.sound, cue.at);
  }, [record, phase]);
  useEffect(() => {
    if (!over) return;
    if (reducedMotion) play(sound.stillEnd);
    else play(sound.end.sound, sound.end.at);
    buzz(200);
  }, [over]);
  // Not when the game opens: the person has just come in.
  const opened = useRef(false);
  useEffect(() => {
    if (canPlay && opened.current) play(sound.turn);
    opened.current = true;
  }, [canPlay]);

  // While a play is shown, a tap or a key goes on to the next one. It never plays anything.
  const tapped = useRef<PlayRecord | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !record || helpVisible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      const { target } = event;
      if (target instanceof Element && target.closest('button:not(:disabled), [role=button]:not([aria-disabled=true])')) return;
      event.preventDefault();
      skip(record);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [record, helpVisible, skip]);

  // The last tap to skip a play must not land on the buttons that take its place.
  const endedAt = useRef(0);
  useEffect(() => {
    if (over) endedAt.current = Date.now();
  }, [over]);
  const afterEnd = (go: () => void) => () => {
    if (Date.now() - endedAt.current > 400) go();
  };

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
      choose({ ...selection, picked: next });
    }
  };

  const effectOfTap = (target: Target) => {
    const { action } = narrow(plays, [...picked, target]);
    return action ? effectOf(action, game, skin) : 'Elegir';
  };

  const step: Step = over
    ? 'over'
    : !canPlay
      ? 'waiting'
      : selection.mode === 'discard'
        ? 'discard'
        : !selectedCard
          ? 'idle'
          : plays.length === 0
            ? 'stuck'
            : targeting.action || targeting.options.size === 0
              ? 'ready'
              : picked.length > 0
                ? 'second'
                : 'target';

  return (
    <View role="main" style={styles.screen}>
      <Text role="heading" aria-level={1} style={styles.hidden}>
        {skin.title}
      </Text>
      <Live text={news} />
      <View style={[styles.header, { maxWidth: HEADER_WIDTH[skin.id] }]}>
        <HeaderButton label="Salir" onPress={onExit} />
        <Text style={[styles.deck, type.regular, { color: palette.muted }]}>
          Mazo {game.deck.length} · Descarte {game.discardPile.length}
        </Text>
        <HeaderButton label="Ayuda" onPress={() => setHelpVisible(true)} />
      </View>
      {/* A drag still scrolls: only a tap that nothing else takes gets here. */}
      <View
        style={styles.table}
        onStartShouldSetResponder={() => record !== null}
        onResponderGrant={() => {
          tapped.current = record;
        }}
        onResponderRelease={() => {
          if (tapped.current) skip(tapped.current);
        }}
      >
        <Table
          players={game.players}
          notes={notes}
          current={game.current}
          winner={game.winner}
          record={record}
          phase={phase}
          told={told}
          changed={changed}
          broken={broken}
          step={step}
          selectedCard={selectedCard}
          proposal={targeting.action ? describe(targeting.action, game, HUMAN, skin, true) : ''}
          reason={step === 'stuck' ? whyNot(selectedCard!, game, skin) : ''}
          shortfall={lost}
          picking={{ options: targeting.options, picked, effect: effectOfTap, onPick: pick }}
          hand={me.hand.map((card) => ({
            card,
            selected: selection.mode === 'discard' ? selection.cards.includes(card.id) : selectedCard?.id === card.id,
            playable: playsOf(card).length > 0,
          }))}
          canPlay={canPlay}
          reducedMotion={reducedMotion}
          onCard={tapCard}
          restRef={restRef}
          buttons={buttons()}
        />
      </View>
      <HelpSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </View>
  );

  function buttons() {
    if (over) {
      return (
        <View style={styles.buttons}>
          <Button label="Otra partida" onPress={afterEnd(() => onRestart(game.players.length - 1))} />
          <Button label="Inicio" kind="secondary" onPress={afterEnd(onExit)} />
        </View>
      );
    }
    if (!canPlay) return null;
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
    if (!selectedCard) return null;
    const { action } = targeting;
    return (
      <View style={styles.buttons}>
        {action && <Button label={buttonOf(action, game, skin)} onPress={() => commit(action)} />}
        <Button
          label="Descartar"
          kind="secondary"
          onPress={() => choose({ mode: 'discard', cards: [selectedCard.id] })}
        />
      </View>
    );
  }
}

function HeaderButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="button" onPress={onPress} hitSlop={8} style={styles.headerButton}>
      <Text style={[styles.headerLabel, useType().medium, { color: usePalette().text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  table: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 8,
    width: '100%',
    alignSelf: 'center',
  },
  headerButton: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  headerLabel: { fontSize: rem(16), userSelect: 'none' },
  deck: { flexShrink: 1, textAlign: 'center', fontSize: rem(14), fontVariant: ['tabular-nums'] },
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
});
