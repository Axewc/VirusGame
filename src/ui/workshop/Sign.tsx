import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useOnce } from '../motion.ts';
import { keepColors, onDark, rem, usePalette, useType } from '../theme.ts';
import { INK, usePaper } from './colors.ts';
import { FLIP } from './timing.ts';

type Props = {
  /** What the tag says: whose turn it is, or who won. */
  tag: string;
  name: string;
  /** The tag has turned to say that everybody else is closed. */
  closed?: 'turning' | 'still' | false;
  title: string;
  detail: string;
  /** One more thing to tell, below. */
  note?: string;
  lines: 2 | 3;
  /** The title is the result of the game. */
  heading?: boolean;
  /** Everybody's last play, while it is open. */
  plays?: readonly string[] | undefined;
  /** The most they can take, and what they did take. */
  room?: number;
  onPlaysHeight?: (height: number) => void;
  /** Opens and closes them, if it can be done now. */
  onToggle?: (() => void) | undefined;
};

/** The sign on the counter, right above the hand. */
export function Sign({ tag, name, closed = false, title, detail, note = '', lines, heading = false, plays, room, onPlaysHeight, onToggle }: Props) {
  const paper = usePaper().on;
  const { muted } = usePalette();
  const type = useType();
  const words = (
    <>
      {closed ? (
        <Closed key={closed} turning={closed === 'turning'} />
      ) : (
        <View style={[styles.tag, { backgroundColor: paper }]}>
          <Text style={[styles.tagWord, type.strong]}>{tag}</Text>
          <Text style={[styles.tagName, type.title]}>{name}</Text>
        </View>
      )}
      <View style={styles.words}>
        <Text
          {...(heading && ({ role: 'heading', 'aria-level': 2 } as const))}
          style={[styles.title, type.strong, { color: paper }]}
        >
          {title}
        </Text>
        {detail !== '' && <Text style={[styles.detail, type.regular, { color: heading ? paper : muted }]}>{detail}</Text>}
        {note !== '' && <Text style={[styles.detail, type.regular, { color: muted }]}>{note}</Text>}
      </View>
      {onToggle && (
        <Svg width={16} height={16} viewBox="0 0 16 16" aria-hidden>
          <Path d={plays ? 'M2 5l6 6 6-6' : 'M2 11 8 5l6 6'} stroke={paper} strokeWidth={3} fill="none" />
        </Svg>
      )}
    </>
  );
  const box = [styles.box, { minHeight: rem(lines * 20 + 14) }];
  return (
    // The plays open upwards, and are read after the button that opens them.
    <View {...keepColors} style={[styles.sign, { borderColor: paper }]}>
      {onToggle ? (
        <Pressable {...onDark} role="button" aria-expanded={plays !== undefined} onPress={onToggle} style={box}>
          {words}
        </Pressable>
      ) : (
        <View style={box}>{words}</View>
      )}
      {plays && (
        <ScrollView
          role="region"
          aria-label="Últimas jugadas"
          tabIndex={0}
          style={[styles.list, { maxHeight: room, borderColor: muted }]}
          contentContainerStyle={styles.plays}
          onLayout={(event) => onPlaysHeight?.(event.nativeEvent.layout.height)}
        >
          {plays.map((play) => (
            <Text key={play} style={[styles.detail, type.regular, { color: paper }]}>
              {play}
            </Text>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

/** The sign on the door, turned over: first its back goes edge-on, and then this side comes. */
function Closed({ turning }: { turning: boolean }) {
  const paper = usePaper().on;
  const type = useType();
  const progress = useOnce(FLIP, 0, Easing.inOut(Easing.quad));
  const scaleY = (from: number, to: number) =>
    turning ? progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [from, 0, to] }) : to;
  return (
    <View>
      <Animated.View style={[styles.tag, styles.plate, { backgroundColor: paper, transform: [{ scaleY: scaleY(0, 1) }] }]}>
        <Text style={[styles.tagName, type.title]}>Cerrado</Text>
      </Animated.View>
      {turning && (
        <Animated.View aria-hidden style={[styles.back, { backgroundColor: paper, transform: [{ scaleY: scaleY(1, 0) }] }]}>
          <Text style={[styles.tagName, type.title]}>Abierto</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sign: { flexDirection: 'column-reverse', backgroundColor: INK, borderWidth: 3, borderTopWidth: 0 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 10, paddingVertical: 6 },
  tag: { alignItems: 'center', paddingHorizontal: 6, paddingVertical: 4 },
  plate: { minHeight: rem(39), justifyContent: 'center' },
  back: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  tagWord: { color: INK, fontSize: rem(12), lineHeight: rem(13) },
  tagName: { color: INK, fontSize: rem(17), lineHeight: rem(18) },
  words: { flex: 1 },
  title: { fontSize: rem(18), lineHeight: rem(21) },
  detail: { fontSize: rem(14), lineHeight: rem(18) },
  plays: { gap: 6, paddingHorizontal: 12, paddingVertical: 10 },
  list: { flexGrow: 0, borderBottomWidth: 1 },
});
