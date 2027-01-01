import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { onDark, rem, usePalette, useType } from '../theme.ts';
import { INK, PAPER } from './colors.ts';
import { useGround } from './ground.ts';

type Props = {
  title: string;
  detail: string;
  /** One more thing to tell, below. */
  note?: string;
  /** The title is the result of the game. */
  heading?: boolean;
  /** Everybody's last play, while it is open. */
  plays?: readonly string[] | undefined;
  /** The most they can take above the message. Without it they go below, where everything scrolls. */
  room?: number | undefined;
  /** Opens and closes them, if it can be done now. */
  onToggle?: (() => void) | undefined;
};

/** What to do now, or what has just happened, on the soil above the hand. */
export function Message({ title, detail, note = '', heading = false, plays, room, onToggle }: Props) {
  const { text, muted } = usePalette();
  const type = useType();
  const { outline } = useGround();
  return (
    <View style={styles.message}>
      <View>
        <Text
          {...(heading && ({ role: 'heading', 'aria-level': 2 } as const))}
          style={[heading ? styles.result : styles.title, type.title, { color: text }, onToggle && styles.beside]}
        >
          {title}
        </Text>
        {detail !== '' && <Text style={[styles.detail, type.medium, { color: muted }]}>{detail}</Text>}
        {note !== '' && <Text style={[styles.detail, type.medium, { color: muted }]}>{note}</Text>}
      </View>
      {onToggle && (
        <Pressable {...onDark} role="button" aria-expanded={plays !== undefined} onPress={onToggle} style={styles.toggle}>
          <Text style={[styles.toggleText, type.strong, { color: text }]}>Qué pasó</Text>
        </Pressable>
      )}
      {plays && (
        <ScrollView
          role="region"
          aria-label="Últimas jugadas"
          tabIndex={0}
          style={[styles.plays, room !== undefined && [styles.above, { maxHeight: room }], { borderColor: outline }]}
          contentContainerStyle={styles.list}
        >
          {plays.map((play) => (
            <Text key={play} style={[styles.play, type.medium]}>
              {play}
            </Text>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { minHeight: rem(52), paddingTop: 6, zIndex: 2 },
  /** Leaves room for the button. */
  beside: { paddingRight: rem(80) },
  title: { fontSize: rem(19), lineHeight: rem(23) },
  result: { fontSize: rem(26), lineHeight: rem(31) },
  detail: { fontSize: rem(14), lineHeight: rem(18) },
  toggle: { position: 'absolute', top: 0, right: 0, minHeight: 44, paddingTop: 8, paddingLeft: 12 },
  toggleText: { fontSize: rem(14), textDecorationLine: 'underline', userSelect: 'none' },
  above: { position: 'absolute', bottom: '100%', left: 0, right: 0 },
  list: { gap: 4, paddingHorizontal: 14, paddingVertical: 10 },
  plays: { flexGrow: 0, borderWidth: 2, borderRadius: 5, backgroundColor: PAPER },
  play: { color: INK, fontSize: rem(15), lineHeight: rem(20) },
});
