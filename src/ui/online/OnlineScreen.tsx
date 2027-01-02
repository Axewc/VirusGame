import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import type { SkinId } from '../../game/skins.ts';
import { loadLeaving, loadName, loadRoom, loadSlow, saveLeaving, saveName, saveRoom, saveSlow } from '../../game/storage.ts';
import { farewells } from '../../online/farewells.ts';
import { gameNow } from '../../online/feed.ts';
import { isPassing, openLink, type Ask, type Link, type Trouble } from '../../online/link.ts';
import { service } from '../../online/service.ts';
import type { Snapshot } from '../../room/room.ts';
import { Button } from '../Button.tsx';
import { rem, usePalette, useType } from '../theme.ts';
import { invitedByAddress, roomInAddress, showInAddress } from './address.ts';
import { Entry } from './Entry.tsx';
import { Lobby } from './Lobby.tsx';
import { OnlineGame } from './OnlineGame.tsx';
import { Page } from './Page.tsx';
import { BAD_CODE, INSIDE, WHY } from './words.ts';

type Props = { onExit: () => void; onSkin: (skin: SkinId) => void };

type Stage =
  | { name: 'looking' }
  | { name: 'entry'; nick: string; invited: string | null; leaving: string | null; notice: string }
  /** There is a room to go back to, and no way to get there yet. */
  | { name: 'cut'; why: 'offline' | 'outdated' | 'tooMany' }
  | { name: 'room'; link: Link };

const { leave: sayGoodbye, back: comeBack } = farewells(service, (codes) => void saveLeaving(codes));
/** What could not be said the last time. Without anything pending, nothing is downloaded. */
export const finishLeaving = async () => (await loadLeaving()).forEach(sayGoodbye);

/** The last thing that was asked for, also from a screen that is no longer there. */
let latest: { readonly code: string | null } = { code: null };

/** Everything about playing with other people, from the nickname to the rematch. */
export function OnlineScreen({ onExit, onSkin }: Props) {
  const [stage, setStage] = useState<Stage>({ name: 'looking' });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const show = (room: Snapshot) => {
    void saveRoom(room.code);
    showInAddress(room.code);
    const link = openLink(service, room);
    setStage({ name: 'room', link });
    if (!room.slow) void loadSlow().then((slow) => void (slow && link.ask({ type: 'slow', slow })));
  };
  /** Null if it worked, or if nobody is waiting for it any more. */
  const open = async (command: Ask, code: string | null): Promise<Trouble | null> => {
    const attempt = (latest = { code });
    const wasLeaving = code !== null && (await comeBack(code));
    const kept = await loadRoom();
    const answer = await service.ask(command, code, null);
    const room = answer.ok ? answer.room : null;
    if (wasLeaving && !answer.ok && isPassing(answer.why)) sayGoodbye(code);
    if (!mounted.current) {
      // They went back to the start meanwhile: nobody should wait for them. Unless they have asked again for the same room.
      const again = latest !== attempt && latest.code === room?.code;
      if (room && !again && command.type !== 'sync' && room.code !== kept) sayGoodbye(room.code);
      return null;
    }
    if (!answer.ok) return answer.why;
    if (!room) return 'noRoom';
    if (kept && kept !== room.code) sayGoodbye(kept);
    show(room);
    return null;
  };
  const toEntry = async (notice: string, invited: string | null = null, leaving: string | null = null) => {
    const nick = await loadName();
    if (mounted.current) setStage({ name: 'entry', nick, invited, leaving, notice });
  };
  /** They were in a room, and can no longer be. */
  const toldOut = (why: Trouble, invited: string | null) => {
    // Their place is still there, for when they have the new version.
    if (why === 'outdated') return setStage({ name: 'cut', why });
    void saveRoom('');
    void toEntry(INSIDE[why] ?? WHY[why], invited);
  };

  /** Back to the room they were in, or to the one of the link. */
  const look = async () => {
    setStage({ name: 'looking' });
    const invited = roomInAddress();
    const kept = await loadRoom();
    if (!invited && invitedByAddress()) {
      showInAddress(null);
      return toEntry(BAD_CODE, null, kept || null);
    }
    if (!kept || (invited && invited !== kept)) return toEntry('', invited, kept || null);
    const why = await open({ type: 'sync' }, kept);
    if (!why || !mounted.current) return;
    if (isPassing(why)) return setStage({ name: 'cut', why: why === 'tooMany' ? why : 'offline' });
    // A link they have used is still good, if the game has not begun.
    toldOut(why, invited);
  };
  useEffect(() => void look(), []);

  const goHome = () => {
    showInAddress(null);
    onExit();
  };

  switch (stage.name) {
    case 'looking':
      return <Waiting text="Conectando…" />;
    case 'cut':
      return stage.why === 'outdated' ? (
        <Waiting text={WHY.outdated}>
          {Platform.OS === 'web' && <Button label="Recargar" onPress={() => location.reload()} />}
          <Button label="Inicio" kind="secondary" onPress={goHome} />
        </Waiting>
      ) : (
        <Waiting text={stage.why === 'tooMany' ? WHY.tooMany : 'No hay conexión con el servicio.'}>
          <Button label="Reintentar" onPress={() => void look()} />
          <Button label="Inicio" kind="secondary" onPress={goHome} />
        </Waiting>
      );
    case 'entry': {
      const enter = (command: 'create' | 'join') => async (nick: string, code: string | null = null) => {
        void saveName(nick.trim());
        return open({ type: command, name: nick }, code);
      };
      return (
        <Entry
          name={stage.nick}
          invited={stage.invited}
          leaving={stage.leaving}
          notice={stage.notice}
          onCreate={enter('create')}
          onJoin={enter('join')}
          // The room they may still be in is not touched: they have not said that they leave it.
          onExit={goHome}
        />
      );
    }
    case 'room': {
      const { link } = stage;
      const leave = () => {
        sayGoodbye(link.get().room.code);
        void saveRoom('').then(goHome);
      };
      const out = (why: Trouble) => {
        // Reloading has to bring them back here.
        if (why !== 'outdated') showInAddress(null);
        toldOut(why, null);
      };
      return <Room link={link} onLeave={leave} onGone={out} onSkin={onSkin} />;
    }
  }
}

function Waiting({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <Page title="Jugar en línea">
      <Text aria-live="polite" style={[styles.text, useType().regular, { color: usePalette().text }]}>
        {text}
      </Text>
      {children}
    </Page>
  );
}

const styles = StyleSheet.create({ text: { fontSize: rem(17), lineHeight: rem(25) } });

type RoomProps = { link: Link; onLeave: () => void; onGone: (why: Trouble) => void; onSkin: (skin: SkinId) => void };

function Room({ link, onLeave, onGone, onSkin }: RoomProps) {
  const state = useSyncExternalStore(link.subscribe, link.get);
  const { room, table, gone } = state;
  useEffect(() => () => link.close(), [link]);

  // A device that was asleep asks as soon as it is back.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const wake = () => document.visibilityState === 'visible' && link.wake();
    addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [link]);

  // Until they ask for another game, they can look at how the last one ended. If they did not see it end, there is nothing to look at.
  const ended = table !== null && gameNow(table.feed).winner !== null;
  const atTable = table !== null && (room.phase !== 'lobby' || (ended && !room.seats[room.you]!.ready));
  // With an old version nothing more can be done at the table, and their place has to be kept.
  const out = gone !== null && (!atTable || (gone === 'outdated' && room.phase === 'playing'));
  useEffect(() => {
    if (out) onGone(gone);
  }, [out]);

  if (atTable) {
    return (
      <OnlineGame
        state={state}
        table={table}
        ask={link.ask}
        play={link.play}
        onSlow={(slow) => {
          void saveSlow(slow);
          void link.ask({ type: 'slow', slow });
        }}
        onLeave={onLeave}
      />
    );
  }
  return <Lobby state={state} ask={link.ask} onLeave={onLeave} onSkin={onSkin} />;
}
