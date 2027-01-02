import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_PLAYERS } from '../../engine/game.ts';
import type { SkinId } from '../../game/skins.ts';
import { list } from '../../game/text.ts';
import { namesOf } from '../../online/feed.ts';
import type { RoomState, Trouble } from '../../online/link.ts';
import { LIMITS, type Command, type PublicSeat } from '../../room/room.ts';
import { Button } from '../Button.tsx';
import { Choice } from '../Choice.tsx';
import { HelpSheet } from '../HelpSheet.tsx';
import { Live } from '../Live.tsx';
import { needsTour } from '../settings.ts';
import { useSkin } from '../skin.ts';
import { ThemeChoice } from '../ThemeChoice.tsx';
import { Tutorial } from '../Tutorial.tsx';
import { rem, usePalette, useType } from '../theme.ts';
import { share } from './address.ts';
import { Notice, Page } from './Page.tsx';
import { useRequest } from './useRequest.ts';
import { spaced } from './words.ts';

type Props = {
  state: RoomState;
  ask: (command: Command) => Promise<Trouble | null>;
  onLeave: () => void;
  onSkin: (skin: SkinId) => void;
};

const limitWords = (limit: number) => (limit === 0 ? 'Sin límite' : `${limit} segundos`);

/** Who is in the room, until somebody starts the game. */
export function Lobby({ state, ask, onLeave, onSkin }: Props) {
  const { room, lost } = state;
  const palette = usePalette();
  const type = useType();
  const skin = useSkin();
  const { seats, you, host, silent, limit, code } = room;
  const names = namesOf(seats, skin);
  const mine = you === host;
  const ready = seats[you]!.ready;
  const people = seats.filter(({ kind, ready: here }, i) => kind === 'person' && (here || i === you) && !silent[i]).length;
  const { request, text } = useRequest(state, ask);
  /** What was chosen, until the server says so too. */
  const [wanted, setWanted] = useState<(typeof LIMITS)[number] | null>(null);
  const [shared, setShared] = useState('');
  /** Somebody about to be taken out: it takes a second tap. */
  const [leaving, setLeaving] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [tour, setTour] = useState(false);
  // Once the title has the focus, so that it goes back there.
  useEffect(() => setTour(needsTour()), []);

  const send = (command: Command) => {
    setLeaving(null);
    return request(command);
  };
  const choose = async (next: (typeof LIMITS)[number]) => {
    setWanted(next);
    await send({ type: 'limit', limit: next });
    setWanted((now) => (now === next ? null : now));
  };

  // Who comes and goes, for whoever does not see it.
  const led = useRef(mine);
  const before = useRef(new Map(seats.map(({ id }, i) => [id, names[i]!])));
  const [news, setNews] = useState('');
  const everybody = seats.map(({ id }) => id).join(' ');
  useEffect(() => {
    const now = new Map(seats.map(({ id }, i) => [id, names[i]!]));
    const came = [...now].filter(([id]) => !before.current.has(id)).map(([, name]) => name);
    const left = [...before.current].filter(([id]) => !now.has(id)).map(([, name]) => name);
    before.current = now;
    const say = (who: string[], one: string, many: string) => (who.length === 0 ? [] : [`${list(who)} ${who.length === 1 ? one : many}`]);
    const mineNow = mine && !led.current ? ['Ahora tú llevas la sala'] : [];
    led.current = mine;
    setNews([...say(came, 'entró', 'entraron'), ...say(left, 'salió', 'salieron'), ...mineNow].join('. '));
  }, [everybody, mine]);

  const detailOf = (seat: PublicSeat, i: number) =>
    [
      i === you ? 'tú' : '',
      i === host ? 'lleva la sala' : '',
      seat.kind === 'bot' ? 'bot' : '',
      seat.kind === 'person' && !seat.ready && i !== you ? 'aún no regresa' : '',
      silent[i] ? 'sin señal' : '',
    ]
      .filter(Boolean)
      .join(' · ');

  const free = MAX_PLAYERS - seats.length;
  const words = [styles.text, type.regular, { color: palette.muted }];
  return (
    <Page title={`Sala ${spaced(code)}`} label={`Sala ${[...code].join(' ')}`}>
      <Live text={news} />
      <View style={styles.block}>
        <Button
          label="Compartir enlace"
          kind={mine && people > 1 ? 'secondary' : 'primary'}
          onPress={() => void share(code, skin.title).then((done) => setShared(done ?? ''))}
        />
        <View aria-live="polite" style={shared === '' && styles.empty}>{shared !== '' && <Text style={words}>{shared}</Text>}</View>
      </View>

      <View role="list" aria-label="En la sala">
        {seats.map((seat, i) => (
          <View key={seat.id} role="listitem" style={[styles.seat, { borderColor: palette.track }]}>
            <Text style={[styles.number, type.strong, { color: palette.muted }]}>{i + 1}</Text>
            <View style={styles.who}>
              <Text style={[styles.name, type.strong, { color: palette.text }]}>{names[i]}</Text>
              {detailOf(seat, i) !== '' && <Text style={[styles.detail, type.regular, { color: palette.muted }]}>{detailOf(seat, i)}</Text>}
            </View>
            {mine && i !== you && (
              <Small
                label={seat.kind === 'bot' ? 'Quitar' : leaving === seat.id ? '¿Sacar?' : 'Sacar'}
                about={seat.kind === 'bot' ? `Quitar a ${names[i]}` : leaving === seat.id ? `¿Sacar? Toca otra vez para sacar a ${names[i]}` : `Sacar a ${names[i]}`}
                onPress={() => (seat.kind === 'bot' || leaving === seat.id ? void send({ type: 'remove', seat: seat.id }) : setLeaving(seat.id))}
              />
            )}
          </View>
        ))}
        {free > 0 && (
          <View role="listitem" style={[styles.seat, { borderColor: palette.track }]}>
            <Text style={[styles.detail, styles.who, type.regular, { color: palette.muted }]}>
              {free === 1 ? 'Queda 1 lugar' : `Quedan ${free} lugares`}
            </Text>
            {mine && <Small label="Añadir bot" onPress={() => void send({ type: 'addBot' })} />}
          </View>
        )}
      </View>

      {mine ? (
        <Choice
          label="Límite por turno"
          value={wanted ?? limit}
          onChange={(next) => void choose(next)}
          options={LIMITS.map((value) => ({
            value,
            label: limitWords(value),
            content: <Text style={[styles.name, type.strong, styles.still, { color: palette.text }]}>{value === 0 ? 'Sin' : `${value} s`}</Text>,
          }))}
        />
      ) : (
        <Text style={words}>{`Límite por turno: ${limitWords(limit).toLowerCase()}`}</Text>
      )}

      <View style={styles.block}>
        <Notice text={text} />
        {!ready && <Text style={words}>La partida terminó mientras no estabas.</Text>}
        {mine && <Button label="Empezar" disabled={people < 2 || lost} onPress={() => void send({ type: 'start' })} />}
        {!mine && !ready && <Button label="Quiero la revancha" onPress={() => void send({ type: 'again' })} />}
        {mine ? people < 2 && <Text style={[words, styles.center]}>Falta al menos otra persona.</Text> : ready && <Text style={[words, styles.center]}>{`Empieza cuando ${names[host] ?? 'alguien'} quiera.`}</Text>}
        <Button label="Cómo se juega" kind="secondary" onPress={() => setHelp(true)} />
        <Button label="Salir de la sala" kind="secondary" onPress={onLeave} />
      </View>
      <ThemeChoice onSkin={onSkin} />
      <Tutorial visible={tour} onClose={() => setTour(false)} />
      <HelpSheet visible={help} onClose={() => setHelp(false)} />
    </Page>
  );
}

/** A button beside what it is about. */
function Small({ label, about, onPress }: { label: string; about?: string; onPress: () => void }) {
  return (
    <View style={styles.small}>
      <Button label={label} {...(about && { about })} kind="secondary" onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 12 },
  empty: { position: 'absolute' },
  text: { fontSize: rem(16), lineHeight: rem(23) },
  center: { textAlign: 'center' },
  seat: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 7, borderBottomWidth: 1 },
  number: { fontSize: rem(16), minWidth: 16, fontVariant: ['tabular-nums'] },
  who: { flexGrow: 1, flexShrink: 1, flexBasis: 110 },
  name: { fontSize: rem(18), lineHeight: rem(24) },
  still: { userSelect: 'none' },
  detail: { fontSize: rem(15), lineHeight: rem(20) },
  small: { flexShrink: 0 },
});
