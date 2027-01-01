import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type ViewInstance } from 'react-native';
import { aimOf, type PlayRecord } from '../game/record.ts';
import { AIR, AirCard } from './AirCard.tsx';
import type { Point } from './hit.ts';
import { Speed, useNativeDriver, useOnce, useToggle } from './motion.ts';
import { PlacesContext, rectOf } from './places.ts';
import { useSkin } from './skin.ts';
import { BUTTON, usePalette } from './theme.ts';

const ENTER = 120;
const TRAVEL = 190;
const GONE = 120;
/** From the left edge of a seat, over the name of whoever plays: what they have stays in sight. */
const OVER_NAME = 44;

type Props = {
  record: PlayRecord;
  /** Its card is being shown. Once it is not, it goes away. */
  showing: boolean;
  /** For how long, in ms. */
  duration: number;
  reducedMotion: boolean;
};

/** The card of a rival: it comes out of their seat, can be read, and goes to what it is about to change. */
export function Flight({ record, showing, duration, reducedMotion }: Props) {
  const places = useContext(PlacesContext);
  const speed = useContext(Speed);
  const layer = useRef<ViewInstance>(null);
  const [path, setPath] = useState<{ from: Point; to: Point | null } | null>(null);
  const enter = useOnce(ENTER, 0, Easing.out(Easing.back(1.6)));
  const travel = useRef(new Animated.Value(0)).current;
  const gone = useToggle(!showing, false, GONE);

  // After the table: by then it has scrolled to where the play is.
  useEffect(() => {
    const seat = places.get(`seat:${record.players[0]!}`)?.view;
    if (!seat || !layer.current) return;
    const box = rectOf(layer.current);
    const inside = (value: number, size: number) => Math.min(size - AIR / 2 - 4, Math.max(AIR / 2 + 4, value));
    const at = (x: number, y: number): Point => ({ x: inside(x - box.x, box.width), y: inside(y - box.y, box.height) });
    const from = rectOf(seat);
    const spot = aimOf(record);
    const view = spot && !reducedMotion ? places.get(spot)?.view : undefined;
    const to = view && rectOf(view);
    setPath({
      from: at(from.x + Math.min(OVER_NAME, from.width / 2), from.y + from.height / 2),
      to: to ? at(to.x + to.width / 2, to.y + to.height / 2) : null,
    });
    if (!to) return;
    const animation = Animated.timing(travel, {
      toValue: 1,
      duration: TRAVEL / speed,
      delay: Math.max(0, duration - TRAVEL / speed),
      easing: Easing.in(Easing.quad),
      useNativeDriver,
    });
    animation.start();
    return () => animation.stop();
    // Only once: each play has its own.
  }, []);

  const between = (from: number, to: number) => travel.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const away = gone.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const motion = path && !reducedMotion && {
    transform: [
      { translateX: between(0, path.to ? path.to.x - path.from.x : 0) },
      { translateY: between(0, path.to ? path.to.y - path.from.y : 0) },
      // It leans back, and falls on what it hits.
      { rotate: travel.interpolate({ inputRange: [0, 0.3, 1], outputRange: ['-4deg', '-10deg', '5deg'] }) },
      { scale: Animated.multiply(enter, travel.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.16, 0.82] })) },
    ],
  };
  return (
    <View ref={layer} aria-hidden style={styles.layer}>
      {path && (
        <Animated.View style={[styles.card, { left: path.from.x - AIR / 2, top: path.from.y - AIR / 2, opacity: away }, motion]}>
          {record.action === 'discard' ? (
            // Face down: nobody gets to know what was thrown away.
            <View style={styles.fan}>
              {record.cards.map(({ id }) => (
                <CardBack key={id} />
              ))}
            </View>
          ) : (
            <AirCard card={record.cards[0]!} />
          )}
        </Animated.View>
      )}
    </View>
  );
}

function CardBack() {
  const { text, background } = usePalette();
  const radius = Math.min(6, BUTTON[useSkin().id].radius);
  return (
    <View style={[styles.back, { borderRadius: radius, backgroundColor: text, borderColor: background }]}>
      <View style={[styles.backMark, { backgroundColor: background }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, pointerEvents: 'none', overflow: 'hidden' },
  card: { position: 'absolute', width: AIR, height: AIR, alignItems: 'center', justifyContent: 'center' },
  fan: { flexDirection: 'row' },
  back: { width: 34, height: 46, marginHorizontal: -6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  backMark: { width: 14, height: 3 },
});
