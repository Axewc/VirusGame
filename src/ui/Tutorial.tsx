import { useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import type { Card, Color } from '../engine/types.ts';
import { agree, capitalized } from '../game/text.ts';
import { Button } from './Button.tsx';
import { Live } from './Live.tsx';
import { useReducedMotion } from './motion.ts';
import { usePieces } from './pieces.ts';
import { setToured } from './settings.ts';
import { SheetNoteContext } from './Sheet.tsx';
import { useSkin } from './skin.ts';
import { BUTTON, rem, usePalette, useType } from './theme.ts';

const PAIRS: readonly (readonly Color[])[] = [
  ['blue', 'red'],
  ['green', 'yellow'],
];
const HAND: readonly Card[] = [
  { id: 0, kind: 'module', color: 'red' },
  { id: 1, kind: 'defense', color: 'green' },
  { id: 2, kind: 'malware', color: 'yellow' },
];

const CLASHES = [
  ['malware', 'infected'],
  ['defense', 'protected'],
] as const;

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Once it is off the screen. When it opened by itself there was no focus to give back: it has to go somewhere. */
  onGone?: () => void;
};

/** The least to start playing, in three steps, over whatever is behind. Closing it in any way counts as seen. */
export function Tutorial({ visible, onClose, onGone }: Props) {
  const close = () => {
    setToured();
    onClose();
  };
  return (
    <Modal visible={visible} transparent onRequestClose={close} {...(onGone && { onDismiss: onGone })} animationType={useReducedMotion() ? 'none' : 'fade'} aria-label="Tutorial">
      {/* Inside, so that it always starts from the first step. */}
      <Steps onClose={close} />
    </Modal>
  );
}

function Steps({ onClose }: { onClose: () => void }) {
  const palette = usePalette();
  const type = useType();
  const skin = useSkin();
  const note = useContext(SheetNoteContext);
  const { ModuleSign, CardSign, StatusMark } = usePieces();
  const [at, setAt] = useState(0);
  const [news, setNews] = useState('');

  const steps: readonly { title: string; text: string; picture: ReactNode }[] = [
    {
      title: 'Junta cuatro',
      text: skin.help.goal,
      picture: PAIRS.map((pair) => (
        <View key={pair[0]} style={styles.row}>
          {pair.map((color) => (
            <ModuleSign key={color} color={color} />
          ))}
        </View>
      )),
    },
    {
      title: 'Una jugada por turno',
      text: 'Toca una carta y verás dónde puedes usarla. Si no te sirve, descarta de una a tres.',
      picture: (
        <View style={styles.row}>
          {HAND.map((card) => (
            <CardSign key={card.id} card={card} />
          ))}
        </View>
      ),
    },
    {
      title: 'Ataca y defiende',
      text: skin.help.clash,
      picture: (
        <>
          {CLASHES.map(([kind, status]) => (
            <View key={kind} style={[styles.row, styles.clash]}>
              <CardSign card={{ id: 0, kind, color: 'blue' }} />
              <Arrow color={palette.text} />
              <StatusMark status={status} />
              {/* Some marks are too small to tell by themselves. */}
              <Text style={[styles.caption, type.medium, { color: palette.text }]}>{capitalized(agree(skin.status[status], skin))}</Text>
            </View>
          ))}
        </>
      ),
    },
  ];
  const { title, text, picture } = steps[at]!;
  const last = at === steps.length - 1;
  const go = (next: number) => {
    setAt(next);
    setNews(`${next + 1} de ${steps.length}. ${steps[next]!.title}. ${steps[next]!.text}`);
  };

  return (
    <SafeAreaView style={styles.screen}>
      {/* Not a button: the cross says the same to whoever does not point. */}
      <View style={styles.around} onStartShouldSetResponder={() => true} onResponderRelease={onClose} />
      <View style={[styles.box, { backgroundColor: palette.background, borderColor: palette.edge, borderRadius: BUTTON[skin.id].radius }]}>
        <Live text={news} />
        <ScrollView tabIndex={0} role="region" aria-label={title} style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={[styles.count, type.medium, { color: palette.muted }]}>{`${at + 1} de ${steps.length}`}</Text>
          <Text role="heading" aria-level={2} style={[styles.title, type.title, { color: palette.text }]}>
            {title}
          </Text>
          <View aria-hidden style={styles.picture}>
            {picture}
          </View>
          <Text style={[styles.text, type.regular, { color: palette.text }]}>{text}</Text>
        </ScrollView>
        <Pressable role="button" aria-label="Cerrar tutorial" onPress={onClose} style={styles.cross}>
          <Svg width={20} height={20} viewBox="0 0 20 20" aria-hidden>
            <Path d="M3 3 17 17M17 3 3 17" stroke={palette.text} strokeWidth={3} />
          </Svg>
        </Pressable>
        <View style={styles.footer}>
          {note}
          <View style={styles.buttons}>
            {/* The same button all along: the focus stays on it. */}
            <View key="next" style={styles.grow}>
              <Button label={last ? 'Entendido' : 'Siguiente'} onPress={() => (last ? onClose() : go(at + 1))} />
            </View>
            {at > 0 && (
              <View key="back" style={styles.grow}>
                <Button label="Atrás" kind="secondary" onPress={() => go(at - 1)} />
              </View>
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

function Arrow({ color }: { color: string }) {
  return (
    <Svg width={28} height={20} viewBox="0 0 28 20" style={styles.arrow} aria-hidden>
      <Path d="M1 10h23M16 2l8 8-8 8" stroke={color} strokeWidth={3} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  around: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  box: { width: '100%', maxWidth: 380, maxHeight: '100%', borderWidth: 2, overflow: 'hidden' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4, gap: 10 },
  // Clear of the cross.
  count: { fontSize: rem(15), marginRight: 40 },
  title: { fontSize: rem(25) },
  // As tall in every step, so that the buttons stay under the finger.
  picture: { minHeight: 172, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  clash: { width: '100%', justifyContent: 'flex-start', flexWrap: 'wrap' },
  caption: { flexGrow: 1, flexShrink: 1, flexBasis: rem(84), fontSize: rem(16) },
  arrow: { flexShrink: 0 } as object,
  text: { fontSize: rem(17), lineHeight: rem(25), minHeight: rem(75) },
  cross: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 16, gap: 8 },
  buttons: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  // With very large letters each one takes a line.
  grow: { flexGrow: 1, flexBasis: rem(120) },
});
