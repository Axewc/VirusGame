import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { HUMAN } from '../../game/turn.ts';
import type { Turns } from '../../game/useGame.ts';
import { gameNow, namesAt } from '../../online/feed.ts';
import type { RoomState, Table, Trouble } from '../../online/link.ts';
import { useOnline } from '../../online/useOnline.ts';
import type { Action } from '../../engine/types.ts';
import type { Command } from '../../room/room.ts';
import { Button } from '../Button.tsx';
import { CastContext, castOf } from '../cast.ts';
import { GameScreen } from '../GameScreen.tsx';
import { Live } from '../Live.tsx';
import { Sheet, SheetNoteContext } from '../Sheet.tsx';
import { useSkin } from '../skin.ts';
import { rem, usePalette, useType } from '../theme.ts';
import { Clock, HURRY_UP, useSeconds } from './Clock.tsx';
import { useRequest } from './useRequest.ts';
import { WHY } from './words.ts';

type Props = {
  state: RoomState;
  table: Table;
  ask: (command: Command) => Promise<Trouble | null>;
  play: (turn: number, action: Action) => void;
  onSlow: (slow: boolean) => void;
  onLeave: () => void;
};

/** The usual table, with other people at it. */
export function OnlineGame({ state, table, ask, play, onSlow, onLeave }: Props) {
  const skin = useSkin();
  const type = useType();
  const palette = usePalette();
  const { room, deadline, gone } = state;
  const { feed, mates } = table;
  const now = gameNow(feed);
  const playing = room.phase === 'playing' && now.winner === null;
  const cast = useMemo(() => castOf(mates), [mates]);
  const [asking, setAsking] = useState(false);
  const { request, text: trouble } = useRequest(state, ask);
  const covered = asking && playing;

  const turn = playing ? now.current : null;
  const waited = turn !== null && mates[turn]!.kind === 'person' && !mates[turn]!.away;
  const most = room.limit * (room.slow && turn === HUMAN ? 2 : 1);
  const mine = turn === HUMAN;
  // Somebody else may have asked for more time. That is their business: their clock just takes longer to start.
  const timed = waited && deadline !== null;
  const clock =
    room.limit === 0 && !timed ? null : (
      <Clock deadline={timed ? deadline : null} most={most || Infinity} name={mine || turn === null ? '' : namesAt(mates, skin)[turn]!} />
    );

  // The tab may not be the one in sight.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.title = mine ? 'Tu turno' : skin.title;
    return () => {
      document.title = skin.title;
    };
  }, [mine, skin]);

  const banner = ({ late, canPlay, game }: Turns, behindSheet: boolean) => {
    const away = playing && mates[HUMAN]!.away;
    const text =
      gone && gone !== 'noRoom'
        ? WHY[gone]
        : gone && playing
          ? 'Ya no estás en esta partida.'
          : trouble
            ? trouble
            : away
              ? 'Estás ausente y un bot juega por ti.'
              : late && game.winner === null
                ? 'No jugaste a tiempo y un bot lo hizo por ti.'
                : '';
    return (
      <>
        <Live text={text} />
        {mine && deadline !== null && !behindSheet && !covered && <Warning key={room.turn} deadline={deadline} most={most || Infinity} canPlay={canPlay} />}
        {text !== '' && (
          <View style={[styles.banner, { backgroundColor: palette.surface, borderColor: palette.text }]}>
            <Text aria-hidden style={[styles.text, type.strong, { color: palette.text }]}>
              {text}
            </Text>
            {/* Also when it has just failed: there is no other way back. */}
            {away && !gone && <Button label="Volver" onPress={() => void request({ type: 'back' })} />}
          </View>
        )}
      </>
    );
  };

  return (
    <CastContext value={cast}>
      <SheetNoteContext
        value={
          mine && timed ? (
            <View style={styles.note}>
              {clock}
              {/* What is behind a sheet may not be read, and with it open the turn may not even have been shown yet. */}
              <Warning key={room.turn} deadline={deadline} most={most || Infinity} canPlay />
            </View>
          ) : null
        }
      >
        <GameScreen
          useTurns={(options) => useOnline(table, play, skin, { ...options, held: options.held || covered })}
          onExit={() => (playing && !gone ? setAsking(true) : onLeave())}
          onAgain={() => void request({ type: 'again' })}
          online={{ clock, banner, covered, settings: { slow: room.limit === 0 ? null : { on: room.slow, onChange: onSlow } } }}
        />
        <Sheet
          visible={covered}
          onClose={() => setAsking(false)}
          title="¿Salir de la partida?"
          done="Seguir jugando"
          footer={<Button label="Salir" kind="secondary" onPress={onLeave} />}
        >
          <Text style={[styles.text, type.regular, { color: palette.text }]}>Un bot ocupará tu lugar hasta el final y no podrás volver.</Text>
        </Sheet>
      </SheetNoteContext>
    </CastContext>
  );
}

/** Said once, when there is little time left: the time that there really is, which may be less if plays were still being shown. */
function Warning({ deadline, most, canPlay }: { deadline: number; most: number; canPlay: boolean }) {
  const left = useSeconds(deadline, most);
  const [text, setText] = useState('');
  const due = canPlay && left !== null && left > 0 && left <= HURRY_UP;
  useEffect(() => {
    if (due) setText((said) => said || (left === 1 ? 'Te queda 1 segundo' : `Te quedan ${left} segundos`));
  }, [due]);
  return <Live text={text} />;
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 14,
    rowGap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: 2,
    borderBottomWidth: 2,
  },
  text: { fontSize: rem(16), lineHeight: rem(22), flexShrink: 1 },
  note: { alignItems: 'center' },
});
