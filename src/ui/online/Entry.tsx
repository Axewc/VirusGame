import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { Trouble } from '../../online/link.ts';
import { codeFrom } from '../../room/request.ts';
import { nameFrom } from '../../room/room.ts';
import { Button } from '../Button.tsx';
import { Field } from '../Field.tsx';
import { rem, usePalette, useType } from '../theme.ts';
import { Notice, Page } from './Page.tsx';
import { PrivacySheet } from './PrivacySheet.tsx';
import { BAD_CODE, spaced, WHY } from './words.ts';

type Props = {
  name: string;
  /** From the link that brought them here. */
  invited: string | null;
  /** Another room they are still in, and would leave. */
  leaving: string | null;
  /** Why they are here again. */
  notice: string;
  /** Null if it worked. */
  onCreate: (name: string) => Promise<Trouble | null>;
  onJoin: (name: string, code: string) => Promise<Trouble | null>;
  onExit: () => void;
};

type Problem = { at: 'name' | 'code' | 'all'; text: string; why?: Trouble };

const AT: Partial<Record<Trouble, Problem['at']>> = { badName: 'name', nameTaken: 'name', noRoom: 'code', started: 'code', full: 'code', removed: 'code' };

/** Choose a nickname, and create a room or come into one. */
export function Entry({ name: saved, invited, leaving, notice, onCreate, onJoin, onExit }: Props) {
  const palette = usePalette();
  const type = useType();
  const [name, setName] = useState(saved);
  const [code, setCode] = useState('');
  const [guest, setGuest] = useState(invited);
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [privacy, setPrivacy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(notice ? { at: 'all', text: notice } : null);

  const go = async (what: 'create' | 'join') => {
    if (busy) return;
    const wanted = what === 'join' ? (guest ?? codeFrom(code)) : null;
    if (!nameFrom(name)) return setProblem({ at: 'name', text: WHY.badName });
    if (what === 'join' && !wanted) return setProblem({ at: 'code', text: BAD_CODE });
    setProblem(null);
    setBusy(what);
    const why = await (wanted ? onJoin(name, wanted) : onCreate(name));
    // If it worked, this screen is no longer there.
    if (!why) return;
    setBusy(null);
    const at = AT[why] ?? 'all';
    // With a link there is no code to correct.
    setProblem({ at: at === 'code' && guest ? 'all' : at, text: WHY[why], why });
  };
  const errorAt = (at: Problem['at']) => (problem?.at === at ? problem : null);

  const words = [styles.small, type.regular, { color: palette.muted }];
  // While it waits, the button says so and does nothing more. It is not disabled: that would take the focus away.
  return (
    <Page title={guest ? `Sala ${spaced(guest)}` : 'Jugar en línea'} {...(guest && { label: `Sala ${[...guest].join(' ')}` })}>
      <Notice text={errorAt('all')?.text ?? ''} />
      {problem?.why === 'outdated' && Platform.OS === 'web' && <Button label="Recargar" onPress={() => location.reload()} />}
      {problem?.why === 'offline' && <Button label="Jugar contra la máquina" onPress={onExit} />}
      <Field
        label="Tu apodo"
        error={errorAt('name')}
        value={name}
        onChange={setName}
        onSubmit={() => void go(guest ? 'join' : 'create')}
        maxLength={12}
        autoComplete="off"
        autoCapitalize="words"
      />
      {leaving && <Text style={words}>{`Si entras, dejas la sala ${spaced(leaving)}.`}</Text>}
      {guest ? (
        <View style={styles.actions}>
          <Button label={busy ? 'Entrando…' : 'Entrar'} onPress={() => void go('join')} />
          <Button
            label="Otra sala"
            kind="secondary"
            onPress={() => {
              if (busy) return;
              setGuest(null);
              setProblem(null);
            }}
          />
        </View>
      ) : (
        <>
          <Button label={busy === 'create' ? 'Creando…' : 'Crear sala'} onPress={() => void go('create')} />
          <View style={styles.actions}>
            <Field
              label="O entra con un código"
              error={errorAt('code')}
              value={code}
              onChange={setCode}
              onSubmit={() => void go('join')}
              maxLength={8}
              autoComplete="off"
              autoCapitalize="characters"
              wide
            />
            <Button label={busy === 'join' ? 'Entrando…' : 'Entrar'} kind="secondary" onPress={() => void go('join')} />
          </View>
        </>
      )}
      <View style={styles.stored}>
        <Text role="heading" aria-level={2} style={[styles.small, type.strong, { color: palette.text }]}>
          Qué se guarda
        </Text>
        <Text style={words}>
          Tu apodo, tus jugadas y una identidad al azar, sin correo. Supabase, el servicio de las salas, guarda con ella tu dirección IP y qué navegador usas.
        </Text>
        <Text style={words}>
          La sala se borra una hora después de terminar o tras 24 horas sin uso. La identidad, cuando pasan 30 días y ya no la usas.
        </Text>
      </View>
      <Button label="Aviso de privacidad" kind="secondary" onPress={() => setPrivacy(true)} />
      <Button label="Inicio" kind="secondary" onPress={onExit} />
      <PrivacySheet visible={privacy} onClose={() => setPrivacy(false)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 12 },
  stored: { gap: 6 },
  small: { fontSize: rem(15), lineHeight: rem(21) },
});
