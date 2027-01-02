import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { legalMoves } from '../engine/moves.ts';
import type { Action, Card } from '../engine/types.ts';
import { HURRY, paceOf } from '../game/pace.ts';
import { narrow, targetsOf, type Target } from '../game/targeting.ts';
import { buttonOf, describe, effectOf, shortfall, whyNot, whyNotHere } from '../game/text.ts';
import { HUMAN } from '../game/turn.ts';
import type { Turns } from '../game/useGame.ts';
import type { Options } from '../game/useShow.ts';
import { cuesOf, isAttack } from '../sound/cues.ts';
import { hush, play } from '../sound/player';
import { Button } from './Button.tsx';
import { CountSheet } from './CountSheet.tsx';
import { Flight } from './Flight.tsx';
import { Gear } from './Gear.tsx';
import { Ghost } from './Ghost.tsx';
import { HelpSheet } from './HelpSheet.tsx';
import { targetAt, type Point } from './hit.ts';
import { Live } from './Live.tsx';
import { buzz, Speed, tick, useReducedMotion, useScreenReader } from './motion.ts';
import { usePieces } from './pieces.ts';
import { cardsIn, endWithNode, PlacesContext, targetsIn, type Places } from './places.ts';
import { needsTour, usePause } from './settings.ts';
import { SettingsSheet } from './SettingsSheet.tsx';
import { useSkin } from './skin.ts';
import type { Step } from './table.ts';
import { Tutorial } from './Tutorial.tsx';
import { HEADER_WIDTH, rem, usePalette, useTextScale, useType } from './theme.ts';
import { useDrag, type Hit } from './useDrag.ts';
import { useKeptFocus } from './useKeptFocus.ts';
import { useKeys } from './useKeys.ts';

type Selection =
  | { mode: 'none' }
  | { mode: 'play'; card: number; picked: readonly Target[] }
  | { mode: 'discard'; cards: readonly number[] };

const NOTHING: Selection = { mode: 'none' };
const NO_REFUSAL = { target: null, times: 0, why: '' } as const;

/** The first taps of a turn were meant for whatever was there before: nothing is played with them. In ms. */
const SETTLING = 400;
/** Holding the table this long hurries the rivals, in ms. */
const HOLD = 300;

/** Time for a screen reader to say a play. On the web there is no way to know if there is one. */
const LISTENING = 3500;

/** From this width the clock fits over the deck, with letters of the usual size. */
const CLOCK_FITS = 360;

/** What a game with other people adds to the same table. */
export type Online = {
  /** Above what is left in the deck. Null if this room has no limit: otherwise its place is kept, so that nothing jumps. */
  readonly clock: ReactNode;
  /** Under the header, only when there is something to say. */
  readonly banner: (turns: Turns, behindSheet: boolean) => ReactNode;
  /** Something else is over the table. */
  readonly covered: boolean;
  readonly settings: { slow: { on: boolean; onChange: (on: boolean) => void } | null };
};

type Props = {
  /** Where the turns come from. A hook: always the same one for as long as the screen is there. */
  useTurns: (options: Options) => Turns;
  onExit: () => void;
  onAgain: () => void;
  online?: Online;
};

export function GameScreen({ useTurns, onExit, onAgain, online }: Props) {
  const palette = usePalette();
  const skin = useSkin();
  const type = useType();
  const { Table, timing, sound } = usePieces();
  const reducedMotion = useReducedMotion();
  const [selection, setSelection] = useState<Selection>(NOTHING);
  /** `asked` is the count, waiting for the table to be still. The tutorial never opens by itself with the clock of a room running. */
  const [sheet, setSheet] = useState<'tour' | 'help' | 'settings' | 'asked' | 'count' | null>(() => (!online && needsTour() ? 'tour' : null));
  const close = () => setSheet(null);
  /** For the rest of the round, with the button; or for as long as the table is held down. */
  const [hurry, setHurry] = useState(false);
  const [holding, setHolding] = useState(false);
  const hurried = hurry || holding;
  const speed = hurried ? HURRY : 1;
  const turns = useTurns({
    timing,
    reducedMotion,
    held: sheet === 'tour' || sheet === 'help' || sheet === 'settings',
    stop: sheet === 'asked' || sheet === 'count',
    pause: usePause(),
    hurried,
    reading: useScreenReader() ? LISTENING : 0,
  });
  const { game, session, notes, changed, broken, record, last, round, phase, told, act, skip, canPlay } = turns;
  // The count has to match the table, so it opens once the play being shown is over. It never covers the end of the game.
  const still = phase === 'settled';
  const won = game.winner !== null;
  useLayoutEffect(() => {
    if (sheet === 'asked' && still) setSheet(won ? null : 'count');
  }, [sheet, still, won]);
  // On a narrow screen, or with large letters, the clock has a line for itself.
  const { width } = useWindowDimensions();
  const clockApart = width < CLOCK_FITS * useTextScale();
  const places = useRef<Places>(new Map()).current;

  const me = game.players[HUMAN]!;
  const selectedCard = selection.mode === 'play' ? me.hand.find((c) => c.id === selection.card) : undefined;

  const moves = useMemo(() => (canPlay ? legalMoves(game) : []), [game, canPlay]);
  const playsOf = (card: Card) => moves.filter((move) => 'card' in move && move.card === card.id);
  const plays = selectedCard ? playsOf(selectedCard) : [];
  const picked = selection.mode === 'play' ? selection.picked : [];
  const targeting = narrow(plays, picked);
  /** The play that is left, when it points at nothing: it has a button. The rest are played on what they point at. */
  const direct = targeting.action && targetsOf(targeting.action).length === 0 ? targeting.action : null;
  /** What the card can be dropped on. Without a target it goes to whoever it is about: you, or everybody. */
  const droppable: ReadonlySet<Target> = !direct
    ? targeting.options
    : new Set(game.players.flatMap((_, i): Target[] => (direct.type !== 'install' || i === HUMAN ? [`player:${i}`] : [])));
  const [aim, setAim] = useState<Target | null>(null);
  const [refusal, setRefusal] = useState<{ target: Target | null; times: number; why: string }>(NO_REFUSAL);

  // Keyboards and screen readers: buttons go away as they are used, so focus waits at the hand.
  const restRef = useRef<ViewInstance>(null);
  const focusHand = () => {
    if (Platform.OS === 'web') restRef.current?.focus();
  };
  const over = game.winner !== null;
  // Not behind the tutorial, which keeps it until it closes.
  useEffect(() => {
    if (sheet !== 'tour') focusHand();
  }, [over]);
  // With other people, buttons also go away in the turns of the others.
  useKeptFocus(focusHand, online !== undefined);

  const turnAt = useRef(0);
  useLayoutEffect(() => {
    if (canPlay) turnAt.current = Date.now();
  }, [canPlay]);
  const tooSoon = () => Date.now() - turnAt.current < SETTLING;
  useEffect(() => {
    if (!canPlay && !over) return;
    setHurry(false);
    setHolding(false);
    // «Adelantar» goes away with the focus it may have had.
    if (Platform.OS === 'web' && document.activeElement === document.body) focusHand();
  }, [canPlay, over]);

  // A card chosen ahead of time may be gone by the time it could be played.
  const gone = selection.mode === 'play' && !selectedCard;
  useEffect(() => {
    if (gone) setSelection(NOTHING);
  }, [gone]);

  // With other people a turn can end without the person having played. What they had half chosen is of no use in the next one:
  // the table and the hand are others. Only the card stays.
  useEffect(() => {
    if (canPlay) return;
    setSelection((old) => (old.mode === 'discard' ? NOTHING : old.mode === 'play' && old.picked.length > 0 ? { ...old, picked: [] } : old));
  }, [canPlay]);

  // Say aloud each play as it starts. At the end the web moves the focus to the result; elsewhere it has to be said.
  const [news, setNews] = useState('');
  useEffect(() => {
    if (record && phase !== 'showing') setNews(told);
  }, [record, phase, told]);
  const lost = over && game.winner !== HUMAN ? shortfall(me.system, skin) : '';
  const result = !over ? '' : game.winner === HUMAN ? `${skin.won} ${skin.epilogue}` : `${skin.rivalWon.join(game.players[game.winner!]!.name)}. ${lost}`;
  useEffect(() => {
    if (result && Platform.OS !== 'web') setNews(result);
  }, [result]);

  // Whatever was still being heard belongs to a play that is over, or to a game that was left.
  useEffect(() => hush, [record]);
  useEffect(() => {
    if (!record) return;
    if (phase === 'leaving' && isAttack(record)) buzz(40);
    for (const cue of cuesOf(record, phase, sound, reducedMotion)) play(cue.sound, cue.at / speed);
  }, [record, phase]);
  useEffect(() => {
    if (!over) return;
    if (game.winner !== HUMAN && sound.lost) play(sound.lost);
    else if (reducedMotion) play(sound.stillEnd);
    else play(sound.end.sound, sound.end.at);
    buzz(200);
  }, [over]);
  // Not when the game opens: the person has just come in.
  const opened = useRef(false);
  useEffect(() => {
    if (canPlay && opened.current) play(sound.turn);
    opened.current = true;
  }, [canPlay]);

  // While rivals play, a tap or a key goes on to the next one. It never plays anything.
  const rivalsTurn = !canPlay && !over;
  useEffect(() => {
    if (Platform.OS !== 'web' || !rivalsTurn || sheet || online?.covered) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      const { target } = event;
      if (target instanceof Element && target.closest('button:not(:disabled), [role=button]:not([aria-disabled=true])')) return;
      event.preventDefault();
      skip();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [rivalsTurn, sheet, online?.covered, skip]);

  // The last tap to skip a play must not land on the buttons that take its place.
  const endedAt = useRef(0);
  useEffect(() => {
    if (over) endedAt.current = Date.now();
  }, [over]);
  const afterEnd = (go: () => void) => () => {
    if (Date.now() - endedAt.current > 400) go();
  };

  const launch = useRef<Point | null>(null);
  const commit = (action: Action, from?: Point): boolean => {
    if (tooSoon()) return false;
    const held = 'card' in action ? cardsIn(places).get(action.card) : undefined;
    launch.current = from ?? (held ? { x: held.x + held.width / 2, y: held.y + held.height / 2 } : null);
    tick();
    select(NOTHING);
    focusHand();
    act(action);
    return true;
  };

  const select = (next: Selection) => {
    setSelection(next);
    setRefusal(NO_REFUSAL);
  };

  const choose = (next: Selection) => {
    select(next);
    focusHand();
  };

  const tapCard = (card: Card) => {
    if (drag.justEnded()) return;
    tick();
    if (sound.lift) play(sound.lift);
    if (selection.mode === 'discard') {
      const { cards } = selection;
      const next = cards.includes(card.id) ? cards.filter((id) => id !== card.id) : [...cards, card.id];
      select(next.length > 0 ? { mode: 'discard', cards: next } : NOTHING);
    } else {
      if (canPlay) keys.chosen();
      select(card.id === selectedCard?.id ? NOTHING : { mode: 'play', card: card.id, picked: [] });
    }
  };

  /** Whether that was all it took to play it. */
  const pick = (target: Target, from?: Point): boolean => {
    if (selection.mode !== 'play' || tooSoon()) return false;
    const next = [...selection.picked, target];
    const { action } = narrow(plays, next);
    if (action) return commit(action, from);
    tick();
    keys.chosen();
    choose({ ...selection, picked: next });
    return false;
  };

  const refuse = (target: Target) => {
    if (!selectedCard || !target.startsWith('module:')) return;
    tick();
    setRefusal(({ times }) => ({ target, times: times + 1, why: whyNotHere(selectedCard, Number(target.slice('module:'.length)), game, skin) }));
  };

  const beforeDrag = useRef<Selection>(NOTHING);
  const { drag, ghost } = useDrag(places, {
    options: () => droppable,
    onLift: (card) => {
      tick();
      if (sound.lift) play(sound.lift);
      beforeDrag.current = selection;
      // The focus stays on the card: on the web, moving it here would end the drag.
      // A card that takes two targets keeps the first one.
      if (selection.mode !== 'play' || selection.card !== card) select({ mode: 'play', card, picked: [] });
    },
    onAim: (hit) => {
      setRefusal(NO_REFUSAL);
      setAim(hit?.allowed ? hit.target : null);
    },
    onDrop: (hit, at) => dropOn(hit, at),
    onCancel: () => select(beforeDrag.current),
    reducedMotion,
  });
  /** Letting go over nothing is changing one's mind. In the turn of somebody else, the card stays chosen. */
  const dropOn = (hit: Hit, at: Point): boolean => {
    if (!canPlay || tooSoon()) return false;
    if (hit?.allowed) return direct ? commit(direct, at) : pick(hit.target, at);
    if (hit) refuse(hit.target);
    else if (picked.length === 0) select(NOTHING);
    return false;
  };

  const choosing = canPlay && selection.mode === 'play';
  const keys = useKeys(places, {
    options: targeting.options,
    choice: choosing ? [selection.card, ...picked].join(' ') : null,
    hand: restRef,
    onBack: () => select(NOTHING),
  });
  const hold = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> | undefined; long: boolean } | null>(null);
  const letGo = () => {
    clearTimeout(hold.current?.timer);
    const was = hold.current;
    hold.current = null;
    setHolding(false);
    return was;
  };
  useEffect(() => () => clearTimeout(hold.current?.timer), []);

  const aimed = aim && targeting.options.has(aim) ? narrow(plays, [...picked, aim]).action : null;
  const aside = refusal.why || (aimed ? describe(aimed, game, HUMAN, skin, true) : '');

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
            : direct || targeting.options.size === 0
              ? 'ready'
              : picked.length > 0
                ? 'second'
                : 'target';

  const lifted = ghost && me.hand.find((card) => card.id === ghost.card);
  return (
    <View role="main" style={styles.screen}>
      <Text role="heading" aria-level={1} style={styles.hidden}>
        {skin.title}
      </Text>
      <Live text={news} />
      <View style={[styles.header, { maxWidth: HEADER_WIDTH[skin.id] }]}>
        <HeaderButton label="Salir" onPress={onExit} />
        <View style={styles.middle}>
          <Pressable
            role="button"
            aria-label={`Mazo ${game.deck.length}, descarte ${game.discardPile.length}. Ver qué cartas faltan`}
            onPress={() => setSheet(still ? 'count' : 'asked')}
            style={[styles.deck, online?.clock != null && !clockApart && styles.deckBelow]}
          >
            <Text style={[styles.deckText, type.medium, { color: palette.text }]}>
              {sheet === 'asked' ? 'Abriendo…' : `Mazo ${game.deck.length} · Descarte ${game.discardPile.length}`}
            </Text>
          </Pressable>
          {online?.clock != null && !clockApart && <View style={styles.clock}>{online.clock}</View>}
        </View>
        <View style={styles.tools}>
          <HeaderButton label="Ayuda" onPress={() => setSheet('help')} />
          <Gear onPress={() => setSheet('settings')} />
        </View>
      </View>
      {online?.clock != null && clockApart && <View style={styles.clockApart}>{online.clock}</View>}
      {online?.banner(turns, sheet !== null && sheet !== 'asked')}
      <PlacesContext value={places}>
        <Speed value={speed}>
          {/* A scroll still scrolls: only a tap that nothing else takes gets here. And a card that is dragged. */}
          <View
            style={styles.table}
            onStartShouldSetResponderCapture={(event) => {
              endWithNode(event);
              drag.press(event);
              return false;
            }}
            onMoveShouldSetResponderCapture={(event) => !over && selection.mode !== 'discard' && drag.wants(event)}
            // On a phone app, taking the touch here would stop the lists inside from scrolling.
            onStartShouldSetResponder={() => rivalsTurn || (choosing && Platform.OS === 'web')}
            // Nor does the menu of a long press take it away.
            onResponderTerminationRequest={() => !drag.active() && !hold.current?.long}
            onResponderGrant={(event) => {
              if (drag.wants(event)) return drag.start(event);
              const { pageX: x, pageY: y } = event.nativeEvent;
              const press = { x, y, timer: undefined as ReturnType<typeof setTimeout> | undefined, long: false };
              if (rivalsTurn) {
                press.timer = setTimeout(() => {
                  press.long = true;
                  setHolding(true);
                }, HOLD);
              }
              hold.current = press;
            }}
            onResponderMove={drag.move}
            {...({
              onContextMenu: (event: { preventDefault: () => void }) => {
                if (hold.current || drag.active()) event.preventDefault();
              },
            } as object)}
            // A touch the system takes away also ends, with no fingers left: that one must not play the card.
            onResponderEnd={(event) => {
              if (event.nativeEvent.touches.length > 0) drag.drop(event);
            }}
            onResponderRelease={(event) => {
              drag.drop(event);
              const press = letGo();
              if (!press || press.long) return;
              if (rivalsTurn) return skip();
              // The last tap to skip may come when it is already the person's turn.
              if (!choosing || tooSoon()) return;
              // Something that is no use says why; anywhere else, the card goes back.
              const hit = targetAt({ x: press.x, y: press.y }, targetsIn(places), new Set());
              if (hit && targeting.options.size > 0) refuse(hit.target);
              else select(NOTHING);
            }}
            onResponderTerminate={() => {
              letGo();
              drag.cancel();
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
              proposal={direct ? describe(direct, game, HUMAN, skin, true) : ''}
              reason={step === 'stuck' ? whyNot(selectedCard!, game, skin) : ''}
              aside={aside}
              shortfall={lost}
              picking={{ options: targeting.options, picked, effect: effectOfTap, onPick: (target) => pick(target), refused: refusal }}
              hand={me.hand.map((card) => ({
                card,
                selected: selection.mode === 'discard' ? selection.cards.includes(card.id) : selectedCard?.id === card.id,
                playable: !canPlay || playsOf(card).length > 0,
                lifted: ghost?.card === card.id,
              }))}
              last={last}
              round={round}
              pelted={session.pelted}
              launch={launch}
              canPlay={canPlay}
              reducedMotion={reducedMotion}
              onCard={tapCard}
              restRef={restRef}
              buttons={buttons()}
            />
            {record && record.players[0] !== HUMAN && record.cards.length > 0 && (
              <Flight
                key={`${record.players[0]} ${record.cards[0]!.id}`}
                record={record}
                showing={phase === 'showing'}
                duration={paceOf(record, timing(record), { rivals: game.players.length - 1, reducedMotion }).show / speed}
                reducedMotion={reducedMotion}
              />
            )}
          </View>
        </Speed>
      </PlacesContext>
      {lifted && <Ghost key={lifted.id} card={lifted} ghost={ghost} aimed={aim !== null} reducedMotion={reducedMotion} />}
      <Tutorial visible={sheet === 'tour'} onClose={close} onGone={focusHand} />
      <HelpSheet visible={sheet === 'help'} onClose={close} />
      <SettingsSheet visible={sheet === 'settings'} onClose={close} online={online?.settings} />
      <CountSheet visible={sheet === 'count'} onClose={close} session={session} />
    </View>
  );

  function buttons() {
    if (over) {
      return (
        <View style={styles.buttons}>
          <Button label={online ? 'Revancha' : 'Otra partida'} onPress={afterEnd(onAgain)} />
          <Button label="Inicio" kind="secondary" onPress={afterEnd(onExit)} />
        </View>
      );
    }
    if (!canPlay) {
      // Not after your own play: the second tap of a double one would land on it.
      if (game.current === HUMAN) return null;
      // Nobody can hurry a person: only what has already happened.
      if (online && !turns.behind && !hurry) return null;
      return (
        <View style={styles.buttons}>
          <Button label="Adelantar" kind="secondary" pressed={hurry} onPress={() => setHurry(!hurry)} />
        </View>
      );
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
    if (!selectedCard) return null;
    return (
      <View style={styles.buttons}>
        {direct && <Button label={buttonOf(direct, game, skin)} onPress={() => commit(direct)} />}
        <Button
          label="Descartar"
          kind="secondary"
          onPress={() => !tooSoon() && choose({ mode: 'discard', cards: [selectedCard.id] })}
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
  table: { flex: 1, userSelect: 'none' } as object,
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 8,
    width: '100%',
    alignSelf: 'center',
  },
  headerButton: { minHeight: 44, minWidth: 56, alignItems: 'center', justifyContent: 'center' },
  headerLabel: { fontSize: rem(16), userSelect: 'none' },
  tools: { flexDirection: 'row', alignItems: 'center' },
  middle: { flexShrink: 1 },
  /** Over the top of the button, which stays as tall as a finger needs. */
  clock: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', pointerEvents: 'none' },
  deckBelow: { paddingTop: rem(21), paddingBottom: 2 },
  clockApart: { minHeight: rem(22), alignItems: 'center' },
  deck: { flexShrink: 1, minHeight: 44, paddingHorizontal: 6, paddingVertical: 4, justifyContent: 'center' },
  // Underlined: it opens something, and does not look like the other buttons.
  deckText: { textAlign: 'center', fontSize: rem(14), fontVariant: ['tabular-nums'], textDecorationLine: 'underline', userSelect: 'none' },
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
});
